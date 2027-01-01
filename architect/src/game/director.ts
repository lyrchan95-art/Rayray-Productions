import * as THREE from 'three'
import gsap from 'gsap'
import { easing } from 'maath'
import { bellsRung, COST, ESCAPE_TIME, judgeJump, relax, score, type Power, type Route, bellTime } from './rules'
import { CAFES, cafeOf, CANAL, DOOR_1900, HINGE_Z, ROOMS, SPAWN, stairOf, type PieceId } from './layout'
import { Crowd } from './crowd'
import { input, poll } from './input'
import { Player } from './player'
import { sim, UP } from './sim'
import { sound } from './audio'
import { useGame, type Place } from './store'
import { seats, Statics, Terrace, Traffic } from './things'
import { U } from '../world/materials'
import { ARCH } from '../world/rooms'
import { look } from '../world/solids'

gsap.ticker.remove(gsap.updateRoot) // GSAP runs on the game's clock, so slow motion and tests both hold
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), E = new THREE.Euler()
const G = () => useGame.getState(), set = (p: Parameters<ReturnType<typeof useGame.getState>['set']>[0]) => useGame.getState().set(p)
interface Act { d: number; r: number; label: string; run: () => void; key?: string }
export const PIECES: { id: PieceId; name: string; note: string }[] = [
  { id: 'bridge', name: 'Bridge', note: 'Your way out. Drag it along the canal.' }, { id: 'vault', name: 'Archive', note: 'Hides behind one of three cafés.' },
  { id: 'mirrors', name: 'Facing mirrors', note: 'One is a door. Rotate to choose which.' }, { id: 'stair', name: 'Endless stair', note: 'Hangs behind any of five front doors.' },
  { id: 'shortcut', name: 'Covered passage', note: 'Joins the boulevard to the back street.' }, { id: 'deadend', name: 'Dead end', note: 'A painted street. Followers walk into it.' },
]

export class Director {
  player = new Player(); statics = new Statics(); terrace = new Terrace(); traffic = new Traffic(); crowd!: Crowd; cam!: THREE.PerspectiveCamera; sun!: THREE.DirectionalLight; hemi!: THREE.HemisphereLight; scene!: THREE.Scene
  orbit = { yaw: 0.5, pitch: 0.86, dist: 290, x: 10, z: -22 }; cine = { w: 0, p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 50 }; drag: PieceId | null = null; private hud = 0; private gt = 0; private open = false; private deckT = -9; private bells = 0; private acts: Act[] = []; private tilts = 0; labels: Partial<Record<PieceId, HTMLElement>> = {}
  init(low: boolean) {
    gsap.ticker.lagSmoothing(0); this.statics.init(); this.player.init(); sim.city.root.add(this.player.mesh.mesh); this.terrace.init(); this.traffic.init(low); this.crowd = new Crowd(low ? 30 : 62, seats); this.applyPlan(); useGame.subscribe((a, b) => { if (a.plan !== b.plan) { this.applyPlan(); sound.play('pen') } }); this.player.place(SPAWN.x, 1, SPAWN.z, SPAWN.yaw); sim.world.timestep = 1 / 60; sim.world.step(); this.visit('city')
  }
  applyPlan() { const p = G().plan; sim.city.pieces.apply(p); this.statics.apply(); this.traffic.cars.length && this.traffic.route() }
  say(line: string, secs = 5) { set({ line }); gsap.killTweensOf(this.say); gsap.delayedCall(secs, () => { if (G().line === line) set({ line: null }) }) }
  visit(p: Place) { const c = sim.city, out = p === 'city'; c.near.visible = c.far.visible = out; c.sky.visible = out || p === 'margin'; c.rooms.show(out ? null : p); set({ place: p }) }
  /** A door is a cut: blink, move, open your eyes. */
  cut(fn: () => void) { if (G().fade) return; set({ fade: true }); sim.lock = 0.7; gsap.delayedCall(0.32, () => { fn(); gsap.delayedCall(0.12, () => set({ fade: false })) }) }
  spend(p: Power, k = 1) { const c = COST[p], s0 = sim.suspicion; sim.suspicion = Math.min(100, sim.suspicion + c.suspicion * k); sim.made += sim.suspicion - s0; sim.instability += c.instability * k; sim.paradox += c.paradox * k; sim.peak = Math.max(sim.peak, sim.suspicion); sim.ipeak = Math.max(sim.ipeak, sim.instability) }

  /* ---------- phases ---------- */
  toTitle() { set({ phase: 'title', place: 'city' }); U.uReveal.value = 900 }
  toArchitect() {
    gsap.globalTimeline.clear(); Object.assign(sim, { fold: 0, folding: false, suspicion: 0, peak: 0, made: 0, instability: 0, ipeak: 0, composure: 100, paradox: 0, folds: 0, gravities: 0, grabs: 0, time: 0, clock: 0, collapse: 0, bell: 0, route: null, laps: 0, trapped: 0, lock: 0, held: 0, slow: 1, slowT: 0, zone: null, dark: 0 })
    this.cine.w = 0; this.bells = 0; this.open = false; const m = sim.city.pieces.mirrors; m.open(0, 0); m.open(1, 0); this.crowd.reset(); this.terrace.reset(); this.statics.fold(); this.visit('city'); this.player.place(SPAWN.x, 1, SPAWN.z, SPAWN.yaw); U.uReveal.value = -20; U.uCenter.value.set(SPAWN.x, 0, SPAWN.z); sim.city.rooms.ticket.visible = true
    set({ phase: 'architect', ticket: false, route: null, report: null, failure: '', folded: false, gravity: false, vision: false, prompt: null, line: null, preview: 0, bells: 0, paused: false, fade: false, suspicion: 0, instability: 0, composure: 100, selected: 'bridge' })
  }
  dive() {
    if (G().phase !== 'architect') return; set({ phase: 'dive', selected: null }); sound.play('mirror'); gsap.to(sim, { fold: 0, duration: 0.5 }); const o = this.orbit
    sim.suspicion = cafeOf(G().plan).guard; sim.peak = sim.suspicion
    const g = { k: 0 }, p0 = this.cam.position.clone(), q0 = this.cam.quaternion.clone(), f0 = this.cam.fov; this.cine.w = 1
    gsap.to(g, { k: 1, duration: 4.4, ease: 'power3.inOut', onUpdate: () => { this.player.camera(this.cam, 0.016, false); const e = this.cam.position.clone(), r = this.cam.quaternion.clone(); this.cam.position.lerpVectors(p0, e, g.k); this.cam.position.y += Math.sin(g.k * Math.PI) * 9; this.cam.quaternion.slerpQuaternions(q0, r, Math.min(1, g.k * 1.15)); this.cam.fov = f0 + (56 - f0) * g.k; this.cam.updateProjectionMatrix() }, onComplete: () => { this.cine.w = 0; U.uReveal.value = 5000; gsap.killTweensOf(U.uReveal); set({ phase: 'street' }); this.objective(); this.say('1911. The ink is still wet, and already there are buses.', 6) } })
    U.uReveal.value = 0; gsap.to(U.uReveal, { value: 420, duration: 3.4, delay: 0.9, ease: 'power2.in' }); void o
  }
  objective() { const s = G(), c = cafeOf(s.plan).name; set({ objective: s.phase === 'collapse' ? (s.place === 'archive' ? 'Leave by the Archive door.' : 'Reach the bridge. Jump on the twelfth bell.') : s.place === 'archive' ? 'The ticket is on the east wall. Make that wall a floor.' : s.place === 'passage' ? 'Follow the lamps to the far door.' : s.place === 'stair' ? (sim.laps ? 'You have been here before. Look with Architect Vision.' : 'Climb. Count the landings.') : `Find a way into the Archive behind the ${c}.` }) }
  enterArchive(r: Route) { sim.route ??= r; this.cut(() => { this.visit('archive'); const o = ROOMS.archive; this.player.place(o.x - 3, 0.9, o.z + 4.4, -Math.PI / 2); set({ route: sim.route, vision: false }); this.objective(); this.say('Every street they demolished is filed here. Mine too.', 6) }) }
  takeTicket() {
    if (G().ticket) return; sound.play('ticket'); sim.city.rooms.ticket.visible = false; set({ ticket: true, phase: 'collapse' }); this.say('Half fare, Bercy to the sea. I was seven. I had forgotten the sea.', 6); this.release(); sim.clock = 0; this.bells = 0
    gsap.to(sim, { collapse: 1, duration: ESCAPE_TIME, ease: 'power1.in' }); gsap.to(sim, { instability: '+=30', duration: 20 }); sim.cam.shake = 0.5; this.objective()
  }
  leaveArchive() { this.cut(() => { const c = cafeOf(G().plan); this.visit('city'); this.player.place(c.x + c.nx * 3.6, 1.1, c.z, 0); for (const o of this.crowd.near) if (Math.hypot(o.x - c.x, o.z - c.z) < 9) o.z += 12; this.objective() }) }
  finish() {
    const t = sim.clock, rep = score({ time: sim.time, suspicionMade: sim.made, peakSuspicion: sim.peak, stability: 100 - Math.min(100, sim.ipeak * 0.75), paradox: sim.paradox, folds: sim.folds, gravities: sim.gravities, grabs: sim.grabs, route: sim.route, jumpError: t - bellTime(12) })
    sound.play('mirror'); set({ report: rep, fade: true, prompt: null, line: null }); gsap.delayedCall(0.4, () => { gsap.globalTimeline.clear(); sim.collapse = 0; sim.fold = 0; sim.instability = 0; this.statics.fold(); this.visit('city'); this.player.place(SPAWN.x, 1, SPAWN.z, SPAWN.yaw); U.uReveal.value = -20; set({ phase: 'report', fade: false }) })
  }
  fail(why: string) {
    if (['margin', 'report'].includes(G().phase) || G().fade) return; sound.play('fail'); set({ failure: why, fade: true, prompt: null, line: null, vision: false })
    gsap.delayedCall(0.5, () => { gsap.globalTimeline.clear(); sim.collapse = 0; sim.zone = null; sim.held = 0; this.visit('margin'); const o = ROOMS.margin; this.player.place(o.x, 1.75, o.z + 7, 0); U.uCenter.value.set(o.x, 0, o.z); U.uReveal.value = 62; set({ phase: 'margin', fade: false, gravity: false }) })
  }

  /* ---------- powers ---------- */
  fold() {
    const s = G(); if (s.place !== 'city' || sim.folding) return s.place !== 'city' && this.say('There is no street in here to fold.')
    if (this.player.frame !== 'near') return this.say('Not while I am standing on the page.')
    const up = sim.fold < 0.5; sim.folding = true; sim.folds++; this.spend('fold', up ? 1 : 0.35); sound.play('fold'); set({ folded: up }); sim.cam.shake = 0.25
    const p = this.player.pos, far = p.z > -10, c = this.cine; c.p.set(far ? -3.5 : 6, far ? 2.6 : 2.2, far ? Math.max(p.z + 4, 30) : p.z + 9); c.l.set(0, 6, HINGE_Z); c.fov = 62
    gsap.timeline().to(c, { w: 1, duration: 1.1, ease: 'power2.inOut' }).to(c.l, { y: up ? 44 : 4, duration: 4.4, ease: 'power2.inOut' }, 0.5).to(c.p, { z: '-=5', duration: 5.4, ease: 'none' }, 0).to(c, { w: 0, duration: 1.1, ease: 'power2.inOut' }, 5.2)
    gsap.to(sim, { fold: up ? 1 : 0, duration: 5, delay: 0.5, ease: 'power2.inOut', onComplete: () => { sim.folding = false; sim.cam.shake = 0.4; if (up) this.say('1900 is standing at the end of the street. Walk to the crease and keep walking.', 8) } })
  }
  gravity() {
    const s = G(), P = this.player; if (sim.zone) { this.release(); return }
    if (s.place === 'stair' || s.place === 'passage' || s.place === 'margin') return this.say('This place already has its own opinion of down.')
    if (P.frame === 'far') return this.say('Down is busy. It is holding 1900 up.')
    const y = sim.cam.yaw; v.set(-Math.sin(y), 0, -Math.cos(y)); if (Math.abs(v.x) > Math.abs(v.z)) v.set(Math.sign(v.x), 0, 0); else v.set(0, 0, Math.sign(v.z))
    if (look(P.pos, v, sim.farM, s.place !== 'city', 30) === Infinity) return this.say('No wall that way to stand on. Face a façade.')
    sim.gravities++; this.spend('gravity', s.place === 'archive' ? 0.5 : 1); sound.play('gravity'); sim.zone = { c: P.pos.clone(), dir: v.clone() }; P.pos.addScaledVector(UP, 0.45); P.grounded = false; P.tilt(w.copy(v).negate(), 'wall'); sim.cam.yaw = Math.round(sim.cam.yaw / (Math.PI / 2)) * (Math.PI / 2); set({ gravity: true }); this.tilts++ }
  release() { if (!sim.zone) return; const P = this.player; sim.zone = null; sound.play('gravity'); P.pos.addScaledVector(v.copy(UP).applyQuaternion(P.q), 0.4); P.grounded = false; P.tilt(UP, 'near'); P.q.identity(); sim.cam.yaw = Math.round(sim.cam.yaw / (Math.PI / 2)) * (Math.PI / 2); set({ gravity: false }) }
  mirror() {
    const m = sim.city.pieces.mirrors, p = this.player.pos; if (G().place !== 'city' || this.player.frame !== 'near' || Math.hypot(p.x - m.x, p.z - m.z) > 6) return this.say('The mirrors are in the back street. Stand between them.')
    const side = p.x > m.x ? 1 : 0; if (side !== m.door) { this.ripple(side); return this.say('This one only reflects. The other one remembers.') }
    if (this.open) return; this.open = true; this.spend('mirror'); sound.play('mirror'); this.ripple(side); const a = { a: 0 }; gsap.to(a, { a: 1.75, duration: 1.7, delay: 0.35, ease: 'power2.inOut', onUpdate: () => m.open(side, a.a) }); this.say('There. Step through.') }
  private ripple(i: number) { const u = (sim.city.pieces.mirrors.glass[i].material as THREE.ShaderMaterial).uniforms.uTouch; gsap.fromTo(u, { value: 1 }, { value: 0, duration: 2.2 }); this.player.reach = 1 }

  /* ---------- doors ---------- */
  private near(x: number, z: number, r: number, label: string, run: () => void, far = false, key?: string) { const p = this.player.pos, fr = this.player.frame; if (fr !== (far ? 'far' : 'near')) return; const d = Math.hypot(p.x - x, (far ? -p.y : p.z) - z); if (d < r) this.acts.push({ d, r, label, run, key }) }
  private scan() {
    this.acts = []; const s = G(), P = this.player, pl = s.plan
    if (s.place === 'city') {
      const m = sim.city.pieces.mirrors, st = stairOf(pl), va = cafeOf(pl); m.doorPos(v); if (!this.open) this.near(v.x, v.z, 2.4, 'Open the looking-glass', () => this.mirror(), false, 'M'); m.doorPos(v); this.near(2 * m.x - v.x, v.z, 1.9, 'Touch the glass', () => this.mirror())
      if (!s.ticket) this.near(st.x + st.nx * 1.5, st.z, 1.9, 'Enter the stairwell', () => { const n = this.crowd.enterStair(P); this.spend('stair'); this.cut(() => { this.visit('stair'); const o = ROOMS.stair; P.place(o.x + 4.1, 4.9, o.z - 4.1, Math.PI / 2); sim.laps = 0; this.objective(); this.say(n ? `${n} of them followed me in. Let them climb.` : 'Up is the only direction this building knows.', 6) }) })
      const sx = Math.sign(pl.shortcut.x), a = { x: sx * 10.6, z: pl.shortcut.z }, b = { x: sx * 29.4, z: pl.shortcut.z }; for (const [f, t, yaw] of [[a, b, -sx * Math.PI / 2], [b, a, sx * Math.PI / 2]] as const) this.near(f.x, f.z, 1.7, 'Take the covered passage', () => this.cut(() => P.place(t.x, 1.1, t.z, yaw)))
      for (const c of CAFES) this.near(c.x + c.nx * 1.7, c.z, 1.7, c === va ? 'Try the Archive door' : 'Look inside', () => this.say(s.ticket ? 'No going back in.' : c === va ? 'Bolted from the other side. It opens outwards, for people leaving.' : 'Only a café. The coffee is well drawn.'))
      if (!s.ticket) this.near(DOOR_1900.x - 1.6, DOOR_1900.z, 2, 'Enter, in the year 1900', () => this.enterArchive('fold'), true)
    } else if (s.place === 'passage') { const o = ROOMS.passage; this.near(o.x, o.z - 21.8, 2, 'Open the Archive', () => this.enterArchive('mirror')); this.near(o.x, o.z + 0.4, 1, 'Back through the glass', () => this.cut(() => { this.visit('city'); const m = sim.city.pieces.mirrors; P.place(m.x, 1, m.z + 1, 0); this.objective() })) }
    else if (s.place === 'stair') { const o = ROOMS.stair, y = P.pos.y - 0.83; if (Math.abs(y) < 0.6 && sim.laps && sim.city.rooms.seams[0].visible) this.near(o.x - 4.6, o.z + 4.1, 1.7, 'Open the door that was not there', () => { this.say(''); this.enterArchive('stair') }); if (Math.abs(y - 4) < 0.6) this.near(o.x + 4.6, o.z - 4.1, 1.3, 'Back to the street', () => this.cut(() => { const st = stairOf(G().plan); this.visit('city'); P.place(st.x + st.nx * 2.2, 1.1, st.z, 0); this.objective() })) }
    else if (s.place === 'archive') { const o = ROOMS.archive; if (!s.ticket) { const d = P.pos.distanceTo(v.set(o.x + ARCH.w - 1.2, ARCH.plinthY, o.z)); if (d < 2) this.acts.push({ d, r: 2, label: 'Take the ticket', run: () => this.takeTicket() }) } this.near(o.x + 3, o.z + ARCH.w - 0.9, 1.9, s.ticket ? 'Out to the street' : 'The street door', () => s.ticket ? this.leaveArchive() : this.say('Not without the ticket.')) }
    this.acts.sort((a, b) => a.d - b.d); const t = this.acts[0], label = t ? `${t.key ?? 'E'}|${t.label}` : null; if (label !== s.prompt) set({ prompt: label })
  }
  interact() { this.acts[0]?.run() }

  /* ---------- the frame ---------- */
  tick(raw: number) {
    const s = G(), P = this.player; poll(); const real = Math.min(raw, 1 / 20); if (s.paused) { input.queue.length = 0; input.dx = input.dy = 0; return }
    sim.slowT = Math.max(0, sim.slowT - real); sim.lock = Math.max(0, sim.lock - real); const live = s.phase === 'street' || s.phase === 'collapse'; sim.slow = THREE.MathUtils.damp(sim.slow, sim.slowT > 0 ? 0.16 : s.vision ? 0.45 : 1, 9, real); const dt = real * sim.slow; sim.t += dt; this.gt += real; gsap.updateRoot(this.gt); U.uTime.value = sim.t
    while (input.queue.length) { const k = input.queue.shift()!; if (!live || sim.lock > 0) { if (s.phase === 'architect' && k === 'rotate' && s.selected) s.rotatePiece(s.selected); continue } if (k === 'fold') this.fold(); if (k === 'gravity') this.gravity(); if (k === 'mirror') this.mirror(); if (k === 'interact') this.interact(); if (k === 'jump') { input.jump = true; if (sim.held) this.crowd.shove(P) } }
    const vis = live && input.vision; if (vis !== s.vision) set({ vision: vis })
    if (s.phase === 'architect') sim.fold = THREE.MathUtils.damp(sim.fold, s.preview, 7, real)
    this.statics.fold(); if (live) { P.tick(dt); this.scan(); this.world(dt) } else if (s.phase === 'margin') { input.dx = input.dy = input.zoom = 0; for (const o of sim.city.rooms.margin.children) if (o.userData.sink) { o.position.y -= o.userData.sink * dt * 0.6; if (o.position.y < -30) o.position.y = -6 } const n = (sim.city.rooms.sea.material as THREE.MeshStandardMaterial).normalMap!; n.offset.y += dt * 0.006 } P.draw(live || s.phase === 'margin' || s.phase === 'dive' || s.phase === 'title')
    if (s.place === 'city') { this.traffic.tick(dt, P); sim.city.water.normalMap!.offset.x += dt * 0.012 } this.crowd.tick(dt, P)
    if (s.place === 'city') { if (live) { this.terrace.tick(dt, P); sim.world.timestep = Math.max(dt, 1e-4); sim.world.step(); this.terrace.draw() } } else if (live) { sim.world.timestep = Math.max(dt, 1e-4); sim.world.step() }
    this.look(real); this.hud -= real; if (this.hud < 0 && live) { this.hud = 0.12; set({ suspicion: Math.round(sim.suspicion), instability: Math.round(Math.min(100, sim.instability)), composure: Math.round(sim.composure), bells: this.bells, left: Math.max(0, ESCAPE_TIME - sim.clock) }) }
    sound.update(live ? sim.instability : 0, live ? P.speed : 0, P.grounded, dt)
  }
  private world(dt: number) {
    const s = G(), P = this.player, p = P.pos, m = sim.city.pieces.mirrors; sim.time += dt
    if (s.phase === 'street') { sim.suspicion = relax(sim.suspicion, sim.peak, sim.fold > 0.5, dt, 0.8); sim.instability = relax(sim.instability, sim.ipeak, sim.fold > 0.5, dt, 0.7) } if (sim.held) { if (this.deckT > -99 && Math.random() < dt) sim.grabs++ }
    if (s.place === 'city') {
      if (sim.zone && p.distanceTo(sim.zone.c) > 26) { this.release(); sim.instability += 3; this.say('Too far from where I bent it. Down came back.') }
      if (P.frame === 'near' && Math.abs(p.z - m.z) < 2.9 && Math.abs(p.x - m.x) < 4.6) { const dx = p.x - m.x, i = dx > 0 ? 1 : 0, through = this.open && i === m.door && m.swing[i] > 1 && Math.abs(p.z - m.z) < 2; if (!through && Math.abs(dx) > 2.95) p.x = m.x + Math.sign(dx) * 2.95; else if (through && Math.abs(dx) > 3.55) this.cut(() => { this.visit('passage'); const o = ROOMS.passage; P.place(o.x, 0.9, o.z - 0.8, 0); this.objective() }) }
      if (P.frame === 'near' && Math.abs(p.x - s.plan.bridge.x) < 6 && p.z < CANAL.z1 + 1 && p.z > CANAL.z0 - 1 && p.y > 0) this.deckT = sim.t
      if (P.wet) { P.wet = false; if (s.phase === 'collapse') { const j = judgeJump(sim.clock), ok = sim.t - this.deckT < 3; if (ok && j === 'perfect') this.finish(); else this.fail(!ok ? 'You jumped, but not from the bridge. The sheet has only one way out.' : 'You jumped before the eleventh bell. The water was still only ink.') } else { sim.instability += 5; const g = P.lastGround; this.cut(() => P.place(g.x, 1.1, g.z + (g.z > -15 ? 1.5 : -1.5), sim.cam.yaw)); this.say('Ink, not water. It lets go of me this time.') } }
    }
    if (s.place === 'stair') { const on = s.vision && sim.laps !== 0; for (const o of sim.city.rooms.seams) o.visible = on || (o.visible && sim.laps !== 0); if (s.objective.startsWith('Climb') && sim.laps) this.objective() }
    if (s.place === 'archive') { const k = sim.city.rooms.ticket; k.rotation.x = Math.sin(sim.t * 0.9) * 0.4; if (sim.zone === null && P.frame === 'wall') P.frame = 'near' }
    if (s.phase === 'collapse') { sim.clock += dt / Math.max(0.3, sim.slow) * 1; const b = bellsRung(sim.clock); if (b > this.bells) { this.bells = b; sound.play('bell'); sim.cam.shake = 0.12; if (b === 11) this.say('Now. Over the parapet.', 4) } if (sim.clock > ESCAPE_TIME) this.fail('The twelfth bell rang, and you were still on the page.') }
    sim.city.pieces.setClock(s.phase === 'collapse' ? -(1 - Math.min(1, sim.clock / bellTime(12))) * Math.PI * 2 : -2.1)
    if (sim.composure <= 0) this.fail('The Witnesses took you by the sleeves and walked you off the sheet.'); if (sim.instability >= 100 && s.phase === 'street') this.fail('Too much, too quickly. The paper tore along the fold.')
    if (sim.instability > 60 && Math.random() < dt * 0.22) sound.play('glass'); if (p.y < -30) P.place(SPAWN.x, 1, SPAWN.z, SPAWN.yaw)
  }
  private look(dt: number) {
    const s = G(), cam = this.cam, c = sim.city, I = THREE.MathUtils.clamp((sim.instability - 34) / 66, 0, 1), room = s.place !== 'city', arch = s.phase === 'architect' || s.phase === 'report', live = s.phase === 'street' || s.phase === 'collapse'
    easing.damp(U.uVision, 'value', s.vision ? 1 : 0, 0.16, dt); U.uBend.value = live ? I : 0; U.uCollapse.value = sim.collapse * 0.85; U.uCrack.value = live ? Math.max(sim.collapse, I * 0.55) : 0
    if (s.phase === 'title') { const t = this.gt * 0.05; cam.position.set(-1.2 + Math.sin(t) * 2.2, 2.35 + Math.sin(t * 1.3) * 0.5, 62 - Math.min(9, this.gt * 0.28)); cam.lookAt(1.5 + Math.sin(t * 0.7) * 2, 6.4, -10); cam.fov = 52; cam.updateProjectionMatrix() }
    else if (arch) { const o = this.orbit, port = cam.aspect < 1, fz = o.z - sim.fold * 22, D = o.dist * (port ? 1.5 : 1) * (1 + sim.fold * 0.2), pi = Math.max(0.3, o.pitch - sim.fold * 0.62); if (!this.drag) { o.yaw -= input.dx * 0.004; o.pitch = THREE.MathUtils.clamp(o.pitch + input.dy * 0.003, 0.35, 1.5); o.dist = THREE.MathUtils.clamp(o.dist * (1 + input.zoom * 0.25), 70, 340) } input.dx = input.dy = input.zoom = 0; w.set(o.x + Math.sin(o.yaw) * Math.cos(pi) * D, Math.sin(pi) * D, fz + Math.cos(o.yaw) * Math.cos(pi) * D); easing.damp3(cam.position, w, s.phase === 'report' ? 0.9 : 0.18, dt); cam.lookAt(o.x, sim.fold * 26, fz); if (cam.fov !== 32) { cam.fov = 32; cam.updateProjectionMatrix() } }
    else if (s.phase === 'margin') { const o = ROOMS.margin, t = this.gt * 0.05; cam.position.set(o.x + 3.4 + Math.sin(t) * 1.4, 2.7, o.z + 12.5); cam.lookAt(o.x - 2, 7, o.z - 30); cam.fov = 52; cam.updateProjectionMatrix() }
    else if (live) {
      this.player.camera(cam, dt, room); let f = 56 + Math.min(8, Math.max(0, this.player.speed - 4) * 1.8); const k = this.cine; if (k.w > 0.001) { v.copy(cam.position); q.copy(cam.quaternion); cam.position.copy(k.p); cam.lookAt(k.l); E.set(0, 0, 0); cam.position.lerpVectors(v, k.p, k.w); q.slerp(cam.quaternion, k.w); cam.quaternion.copy(q); f += (k.fov - f) * k.w } const nf = THREE.MathUtils.damp(cam.fov, f, 6, dt); if (Math.abs(nf - cam.fov) > 0.01) { cam.fov = nf; cam.updateProjectionMatrix() } }
    U.uPaper.value.setRGB(1.34, 1.16, 0.86).multiplyScalar(s.place === 'margin' ? 0.2 : 1); cam.updateMatrixWorld(); U.uCam.value.copy(cam.position)
    // light follows the room you are in
    sim.dark = room && s.place !== 'margin' ? 1 : 0; const sunI = s.place === 'margin' ? 0.5 : room ? 0 : 5.4 * (1 - sim.collapse * 0.45); this.sun.intensity = sunI; this.hemi.intensity = s.place === 'margin' ? 0.9 : room ? 0.55 : 1.5; this.scene.environmentIntensity = s.place === 'margin' ? 0.25 : room ? 0.28 : 1.0; (c.sky.material as THREE.ShaderMaterial).uniforms.uDark.value = s.place === 'margin' ? 0.9 : 0; c.sky.position.copy(cam.position)
    const fog = this.scene.fog as THREE.FogExp2; fog.density = arch || (s.phase === 'dive' && U.uReveal.value < 120) ? 0 : s.place === 'margin' ? 0.011 : room ? 0.0 : 0.0021 + sim.collapse * 0.006; fog.color.set(s.place === 'margin' ? 0x0c1322 : sim.collapse > 0.3 ? 0xb39a86 : 0xd9ccb4)
    const fx = s.phase === 'title' ? v.set(0, 0, 36) : this.player.show; w.set(Math.round(fx.x / 3) * 3, Math.round(Math.max(0, fx.y) / 3) * 3, Math.round((fx.z - (this.player.frame === 'near' ? 18 : 0)) / 3) * 3); this.sun.target.position.copy(w); this.sun.position.copy(w).add(v.set(-34, 82, 76)); this.sun.target.updateMatrixWorld()
    const lines = U.uReveal.value < 110 && !room; for (const l of c.lines.userData.list as THREE.Object3D[]) l.visible = lines || (s.vision && !room && !l.userData.detail); c.lineMat.depthTest = !s.vision; c.pieces.key.visible = arch; c.pieces.key.rotation.y = this.gt * 0.7
    c.lod(cam.position, arch ? 0 : s.quality === 'low' ? 42 : s.quality === 'medium' ? 64 : 92)
    if (arch) for (const p of PIECES) { const el = this.labels[p.id]; if (!el) continue; c.pieces.handle(p.id, s.plan, v).project(cam); el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${(-v.y * 0.5 + 0.5) * innerHeight}px)` }
  }
  /* ---------- drafting ---------- */
  pick(x: number, y: number): PieceId | null { let best: PieceId | null = null, bd = 34; for (const p of PIECES) { sim.city.pieces.handle(p.id, G().plan, v).project(this.cam); const d = Math.hypot((v.x * 0.5 + 0.5) * innerWidth - x, (-v.y * 0.5 + 0.5) * innerHeight - y); if (d < bd) { bd = d; best = p.id } } return best }
  dragTo(id: PieceId, x: number, y: number) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.cam); const h = sim.city.pieces.handle(id, G().plan, w).y, t = r.ray.intersectPlane(new THREE.Plane(UP, -h), v); if (t) { const a = G().plan[id], x0 = a.x, z0 = a.z; G().movePiece(id, t.x, t.z); void x0; void z0 } }
}
export const director = new Director()
