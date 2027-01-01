import * as THREE from 'three'
import { BRIDGE_W, CANAL, FAR_BLOCKS, HINGE_Z, NEAR_BLOCKS, ROOMS, type Rect } from './layout'
import { moodOf, type Mood } from './rules'
import { groundY, type Player } from './player'
import { sim, UP } from './sim'
import { useGame } from './store'
import { rng } from '../world/noise'
import { People, personMaterial, type Wardrobe } from '../world/people'
import { A as SA, FLIGHT, LAP } from '../world/rooms'
import { look } from '../world/solids'

interface Node { x: number; z: number; to: number[] }
/** Street corners become a walkable graph: round every block, and across wherever two corners face each other. */
export function graph(blocks: Rect[], far: boolean): Node[] {
  const N: Node[] = [], off = (x: number) => (Math.abs(x) === 12 ? 3.05 : 0.8)
  for (const b of blocks) { if (Math.abs(b.x0) > 60 || Math.abs(b.x1) > 60 || b.z0 >= 92) continue; const k = N.length, x0 = b.x0 - off(b.x0), x1 = b.x1 + off(b.x1); for (const [x, z] of [[x0, b.z0 - 1.5], [x1, b.z0 - 1.5], [x1, b.z1 + 1.5], [x0, b.z1 + 1.5]]) N.push({ x, z, to: [] }); for (let i = 0; i < 4; i++) { N[k + i].to.push(k + (i + 1) % 4, k + (i + 3) % 4) } }
  if (!far) { const k = N.length; for (const [x, z] of [[-34, -35], [-11, -35], [11, -35], [34, -35], [34, -54], [11, -54], [-11, -54], [-34, -54]]) N.push({ x, z, to: [] }); for (let i = 0; i < 8; i++) N[k + i].to.push(k + (i + 1) % 8, k + (i + 7) % 8) }
  N.forEach((a, i) => N.forEach((b, j) => { if (i === j || a.to.includes(j)) return; const dx = Math.abs(a.x - b.x), dz = Math.abs(a.z - b.z); if (Math.hypot(dx, dz) < 19 && (dx < 2 || dz < 2) && (far || (a.z > CANAL.z1) === (b.z > CANAL.z1))) a.to.push(j) }))
  return N.length ? N : []
}
interface W { x: number; z: number; h: number; sp: number; v: number; bias: number; kit: number; slot: number; from: number; to: number; off: number; sit: boolean; mood: Mood; phase: number; look: number; reach: number; lost: boolean; seen: number; turn: number; gone: boolean; talk: number; stun: number }
const KINDS: [Wardrobe, Wardrobe][] = [['coat', 'dress'], ['tophat', 'bustle']]
const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), d = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), eye = new THREE.Vector3()

/** The Witnesses: everyone who remembers the real street, and so notices when it changes. */
export class Crowd {
  near: W[] = []; far: W[] = []; kits: People[] = []; gN = graph(NEAR_BLOCKS, false); gF = graph(FAR_BLOCKS, true); climbers: { s: number; lag: number }[] = []; climb!: People; counts = { normal: 0, aware: 0, suspicious: 0, hostile: 0 }; private scan = 0
  constructor(n: number, seats: { x: number; z: number; r: number }[]) {
    const r = rng(1900), mat = personMaterial(), fill = (far: boolean, count: number) => {
      const G = far ? this.gF : this.gN, L = far ? this.far : this.near, cap = [0, 0]
      for (let i = 0; i < count; i++) {
        const sit = !far && i < seats.length, kit = Math.floor(r() * 2), a = Math.floor(r() * G.length), b = G[a].to[Math.floor(r() * G[a].to.length)], t = r()
        L.push({ x: sit ? seats[i].x : G[a].x + (G[b].x - G[a].x) * t, z: sit ? seats[i].z : G[a].z + (G[b].z - G[a].z) * t, h: sit ? seats[i].r : r() * 6, sp: 1.0 + r() * 0.65, v: 0, bias: (r() - 0.5) * 24, kit, slot: cap[kit]++, from: a, to: b, off: (r() - 0.5) * 0.9, sit, mood: 'normal', phase: r() * 6, look: 0, reach: 0, lost: false, seen: 0, turn: r() < 0.5 ? 1 : -1, gone: false, stun: 0, talk: !sit && r() < 0.16 ? 4 + r() * 20 : 0 })
      }
      KINDS[far ? 1 : 0].forEach((k, i) => { const P = new People(k, Math.max(1, cap[i]), mat, r); this.kits.push(P); (far ? sim.city.far : sim.city.near).add(P.mesh) })
    }
    fill(false, n); fill(true, Math.round(n * 0.4)); this.climb = new People('coat', 5, mat, r); this.climb.mesh.count = 0; sim.city.rooms.stair.add(this.climb.mesh)
  }
  reset() { for (const w of [...this.near, ...this.far]) { w.lost = w.gone = false; w.mood = 'normal'; w.seen = 0 } this.climbers = []; this.climb.mesh.count = 0 }
  tick(dt: number, P: Player) {
    const s = useGame.getState(), live = s.phase === 'street' || s.phase === 'collapse', inCity = s.place === 'city'
    sim.held = 0; this.counts = { normal: 0, aware: 0, suspicious: 0, hostile: 0 }
    if (inCity) { this.scan++; this.sheet(this.near, this.gN, false, dt, P, live); this.sheet(this.far, this.gF, true, dt, P, live); this.kits.forEach(k => k.flush()) }
    else if (s.place === 'stair') this.stair(dt)
    if (live) sim.composure = sim.held ? sim.composure - 9 * sim.held * dt : Math.min(100, sim.composure + 7 * dt)
  }
  private sheet(L: W[], G: Node[], far: boolean, dt: number, P: Player, live: boolean) {
    const same = live && (far ? P.frame === 'far' : P.frame === 'near'), px = P.pos.x, pz = far ? -(P.pos.y) : P.pos.z, blocks = far ? FAR_BLOCKS : NEAR_BLOCKS, plan = useGame.getState().plan, S = sim.suspicion
    L.forEach((w, i) => {
      let dx = px - w.x, dz = pz - w.z; const D = Math.hypot(dx, dz), mood: Mood = live ? (sim.collapse > 0 ? 'hostile' : moodOf(S + (D < 7 ? 5 : 0), w.bias)) : 'normal'; w.mood = mood; this.counts[mood]++
      // sight is checked round-robin through the BVH: architecture really does hide her
      if (same && D < 45 && (i + this.scan) % 9 === 0) { eye.set(w.x, 1.6, w.z); if (far) { eye.applyMatrix4(sim.farM) } d.copy(P.pos).sub(eye); const l = d.length(); d.divideScalar(l); if (look(eye, d, sim.farM, false, l) === Infinity) w.seen = 5 } w.seen -= dt
      let tx = w.x, tz = w.z, v = 0, reach = 0, lk = 0
      const face = () => { let a = Math.atan2(dx, dz) - w.h; a = Math.atan2(Math.sin(a), Math.cos(a)); return a }
      const alert = D < (far === (P.frame === 'far') ? 30 : 60) && live
      if (w.lost) { tx = plan.deadend.x + (i % 5 - 2) * 0.8; tz = plan.deadend.z + 1.1; const e = Math.hypot(tx - w.x, tz - w.z); v = e > 0.5 ? 1.6 : 0; if (!v) w.h += Math.sin(sim.t * 0.7 + i) * dt }
      else if (w.sit && mood !== 'hostile') { if (mood !== 'normal' && alert) lk = THREE.MathUtils.clamp(face(), -1.2, 1.2) }
      else if (mood === 'normal' || !alert || (mood !== 'aware' && !same && !sim.collapse)) {
        if (w.talk > 0 && !alert) { w.talk -= dt; lk = Math.sin(sim.t + i) * 0.5 } else if (w.talk > 0) { w.talk -= dt; lk = Math.sin(sim.t * 0.9 + i) * 0.6 }
        else { const n = G[w.to], m = G[w.from], l = Math.hypot(n.x - m.x, n.z - m.z) || 1; tx = n.x - (n.z - m.z) / l * w.off; tz = n.z + (n.x - m.x) / l * w.off; v = w.sp; if (Math.hypot(tx - w.x, tz - w.z) < 0.7) { const o = n.to.filter(k => k !== w.from), c = o[Math.floor((Math.sin(sim.t * 91 + i * 7) * 0.5 + 0.5) * o.length)] ?? w.from; w.from = w.to; w.to = c; if ((i * 7 + w.to) % 11 === 0) w.talk = 5 + (i % 7) } }
        if (mood !== 'normal' && alert) lk = THREE.MathUtils.clamp(face(), -1.2, 1.2)
      } else if (mood === 'aware') { w.h += face() * Math.min(1, dt * 2.5); lk = 0 }
      else {
        const host = mood === 'hostile'; w.sit = false; tx = px; tz = pz
        if (!far && (w.z < CANAL.z0) !== (pz < CANAL.z0) && (w.z < CANAL.z1) !== (pz < CANAL.z1 - 9)) { tx = plan.bridge.x + w.off * 3; tz = w.z > -15 ? (Math.abs(w.x - plan.bridge.x) < 4 ? -25 : -3.5) : (Math.abs(w.x - plan.bridge.x) < 4 ? -3.5 : -26.5) }
        if (host) { v = w.seen > 0 || D < 9 ? 4.5 + (i % 5) * 0.28 : 2.4; if (D < 1.15 && same) { v = 0; reach = 1; sim.held = Math.min(2, sim.held + 1) } else if (D < 3) reach = 0.7 } else v = D > 8 + (i % 4) ? w.sp * 1.5 : D < 5.5 ? -0.8 : 0
        if (!v) { w.h += face() * Math.min(1, dt * 4) }
        if (!far && live && Math.hypot(w.x - plan.deadend.x, w.z - plan.deadend.z) < 7.5 && D > 3.5) { w.lost = true; sim.suspicion = Math.max(0, sim.suspicion - 3) }
      }
      if (w.stun > 0) { w.stun -= dt; v = 0; reach = 0 }
      if (v) {
        dx = tx - w.x; dz = tz - w.z; let a = Math.atan2(dx, dz); const l = Math.hypot(dx, dz)
        for (const b of blocks) { // steer round footprints rather than into them
          const m = 0.55, nx = w.x + dx / l * 1.1, nz = w.z + dz / l * 1.1; if (nx > b.x0 - m && nx < b.x1 + m && nz > b.z0 - m && nz < b.z1 + m) { const inX = w.x > b.x0 - m && w.x < b.x1 + m; a = inX ? (dx * 1 > 0 || (Math.abs(dx) < 1 && w.turn > 0) ? Math.PI / 2 : -Math.PI / 2) : (dz > 1 || (Math.abs(dz) <= 1 && w.turn > 0) ? 0 : Math.PI); break }
        }
        let t = a - w.h; t = Math.atan2(Math.sin(t), Math.cos(t)); w.h += t * Math.min(1, dt * 6); w.x += Math.sin(a) * v * dt; w.z += Math.cos(a) * v * dt
      }
      // elbow room
      for (let j = i + 1; j < L.length; j++) { const o = L[j], ex = w.x - o.x, ez = w.z - o.z, e = ex * ex + ez * ez; if (e < 0.36 && e > 1e-4 && !w.sit && !o.sit) { const k = (0.6 - Math.sqrt(e)) * 0.5 / Math.sqrt(e); w.x += ex * k; w.z += ez * k; o.x -= ex * k; o.z -= ez * k } }
      for (const b of blocks) { const m = 0.4; if (w.x > b.x0 - m && w.x < b.x1 + m && w.z > b.z0 - m && w.z < b.z1 + m) { const a = [w.x - b.x0 + m, b.x1 + m - w.x, w.z - b.z0 + m, b.z1 + m - w.z], k = a.indexOf(Math.min(...a)); if (k === 0) w.x = b.x0 - m; if (k === 1) w.x = b.x1 + m; if (k === 2) w.z = b.z0 - m; if (k === 3) w.z = b.z1 + m } }
      if (!far) { const on = Math.abs(w.x - plan.bridge.x) < BRIDGE_W / 2 - 0.3; if (!on && w.z < CANAL.z1 + 0.7 && w.z > CANAL.z0 - 0.7) w.z = w.z > -15 ? CANAL.z1 + 0.7 : CANAL.z0 - 0.7; else if (on && w.z < CANAL.z1 && w.z > CANAL.z0) w.x = THREE.MathUtils.clamp(w.x, plan.bridge.x - 4.5, plan.bridge.x + 4.5); w.z = Math.max(HINGE_Z + 1, w.z) } else w.z = Math.min(-0.8, w.z)
      w.v = THREE.MathUtils.damp(w.v, Math.abs(v), 6, dt); w.phase += w.v * dt * 2.7; w.look = THREE.MathUtils.damp(w.look, lk, 4, dt); w.reach = THREE.MathUtils.damp(w.reach, reach, 6, dt)
      const K = this.kits[(far ? 2 : 0) + w.kit], sc = 0.94 + ((i * 37) % 13) / 100; K.mesh.setMatrixAt(w.slot, M.compose(p.set(w.x, groundY(w.x, w.z, far) + (w.sit ? 0.02 : 0), w.z), q.setFromAxisAngle(UP, w.h), d.copy(one).multiplyScalar(sc)))
      K.A.setXYZW(w.slot, w.phase, Math.min(1.3, w.v / 1.7), w.sit ? 1 : 0, w.reach); K.B.setXYZW(w.slot, w.look, 0, w.v > 3 ? 0.5 : 0, (i % 17) / 17)
    })
  }
  /** A jump while held breaks the grip and buys a few metres. */
  shove(P: Player) { const far = P.frame === 'far', pz = far ? -P.pos.y : P.pos.z; for (const w of far ? this.far : this.near) { const dx = w.x - P.pos.x, dz = w.z - pz, d = Math.hypot(dx, dz) || 1; if (d < 2.2) { w.x += dx / d * 2.6; w.z += dz / d * 2.6; w.stun = 1.6 } } }
  /** Anyone close behind her at the door follows her in, and keeps climbing for as long as the building lasts. */
  enterStair(P: Player) { const f = this.near.filter(w => (w.mood === 'suspicious' || w.mood === 'hostile') && !w.lost && Math.hypot(w.x - P.pos.x, w.z - P.pos.z) < 22).slice(0, 5); f.forEach(w => { w.lost = true }); this.climbers = f.map((_, i) => ({ s: -2 - i * 1.1, lag: i })); this.climb.mesh.count = f.length; sim.trapped += f.length; if (f.length) sim.suspicion = Math.max(0, sim.suspicion - f.length * 4); return f.length }
  private stair(dt: number) {
    const L = 2 * SA
    this.climbers.forEach((c, i) => { c.s += dt * (1.7 + i * 0.05); const u = (((c.s % (4 * L)) + 4 * L) % (4 * L)), k = Math.floor(u / L), t = u / L - k, C = [[-SA, SA], [SA, SA], [SA, -SA], [-SA, -SA]], a = C[k], b = C[(k + 1) % 4], f = THREE.MathUtils.clamp((t * L - 1.1) / (L - 2.2), 0, 1), y = k * FLIGHT + f * FLIGHT
      this.climb.mesh.setMatrixAt(i, M.compose(p.set(a[0] + (b[0] - a[0]) * t, y - (y > LAP * 0.875 ? LAP : 0), a[1] + (b[1] - a[1]) * t), q.setFromAxisAngle(UP, Math.atan2(b[0] - a[0], b[1] - a[1])), one)); this.climb.A.setXYZW(i, c.s * 2.7, 1, 0, 0); this.climb.B.setXYZW(i, Math.sin(sim.t + i) * 0.5, 0, 0.2, i / 5) })
    if (this.climbers.length) this.climb.flush(); void ROOMS
  }
}
