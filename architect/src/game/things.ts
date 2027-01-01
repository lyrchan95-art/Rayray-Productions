import * as THREE from 'three'
import type { RigidBody } from '@dimforge/rapier3d-compat'
import { CAFES, CANAL, HINGE_Z } from './layout'
import { groundY, type Player } from './player'
import { sim, UP } from './sim'
import { useGame } from './store'
import { rng } from '../world/noise'
import { People, personMaterial } from '../world/people'
import * as P from '../world/props'
import { quatOf, solids, type Solid } from '../world/solids'

const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3()

/* ---------- Rapier statics ---------- */
export class Statics {
  farBody!: RigidBody; bridge!: RigidBody; rails: RigidBody[] = []; survey!: RigidBody; dead!: RigidBody
  private add(s: Solid, b: RigidBody) { const { R, world } = sim; const d = 'pts' in s ? R.ColliderDesc.convexHull(new Float32Array(s.pts))! : R.ColliderDesc.cuboid(...s.h).setTranslation(...s.c).setRotation({ ...quatOf(s), x: quatOf(s).x, y: quatOf(s).y, z: quatOf(s).z, w: quatOf(s).w }); world.createCollider(d.setFriction(0.8), b) }
  init() {
    const { R, world } = sim, fixed = world.createRigidBody(R.RigidBodyDesc.fixed()); for (const k of ['near', 'rooms'] as const) for (const s of solids[k]) this.add(s, fixed)
    // Everything the plan moves is a fixed body that we re-place: on kinematic bodies Rapier's character controller takes its moving-platform path and freezes on slopes.
    this.farBody = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, 0, HINGE_Z)); for (const s of solids.far) this.add(s, this.farBody)
    this.bridge = world.createRigidBody(R.RigidBodyDesc.fixed()); const n = 12, L = 19.2, y = (z: number) => { const t = Math.min(1, Math.abs(z + 15) / 9.6); return 1.0 * (1 - t * t) + 0.1 * t }
    for (let i = 0; i < n; i++) { const a = -24.6 + L * i / n, b = a + L / n, m = (a + b) / 2, r = -Math.atan2(y(b) - y(a), b - a); for (const s of [-1, 1]) { this.add({ c: [s * 5, (y(a) + y(b)) / 2 + 0.52, m], h: [0.16, 0.5, L / n / 2 + 0.02], rx: r }, this.bridge) } }
    { // the walking surface is one strip: separate slabs leave lips that catch a capsule
      const V: number[] = [], I: number[] = [], N = 32, put = (z: number, h: number) => V.push(-5, h, z, 5, h, z); put(-25.4, -0.3); for (let i = 0; i <= N; i++) { const z = -24.6 + L * i / N; put(z, y(z) + 0.05) } put(-4.6, -0.3)
      for (let i = 0; i < V.length / 6 - 1; i++) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) } world.createCollider(R.ColliderDesc.trimesh(new Float32Array(V), new Uint32Array(I)).setFriction(0.8), this.bridge)
    }
    for (const x of [-5, 5]) for (const z of [-24.6, -5.4]) this.add({ c: [x, 1.5, z], h: [0.42, 1.5, 0.42] }, this.bridge)
    for (let i = 0; i < 4; i++) { const b = world.createRigidBody(R.RigidBodyDesc.fixed()); this.add({ c: [0, 0.55, 0], h: [60, 0.55, 0.17] }, b); this.rails.push(b) }
    this.survey = world.createRigidBody(R.RigidBodyDesc.fixed()); this.add({ c: [0, 4, HINGE_Z + 0.9], h: [95, 4, 0.1] }, this.survey)
    this.dead = world.createRigidBody(R.RigidBodyDesc.fixed()); this.add({ c: [0, 3.4, 0], h: [3.7, 3.4, 0.12] }, this.dead); this.add({ c: [-2, 0.8, -1], h: [0.1, 0.8, 0.8] }, this.dead); this.add({ c: [2, 0.8, -1], h: [0.1, 0.8, 0.8] }, this.dead)
  }
  apply() { // the plan, made solid
    const g = useGame.getState().plan, x = g.bridge.x; this.bridge.setTranslation({ x, y: 0, z: 0 }, true); [[x - 65.3, CANAL.z0 - 0.2], [x + 65.3, CANAL.z0 - 0.2], [x - 65.3, CANAL.z1 + 0.2], [x + 65.3, CANAL.z1 + 0.2]].forEach(([a, z], i) => this.rails[i].setTranslation({ x: a, y: 0, z }, true))
    this.dead.setTranslation({ x: g.deadend.x, y: 0, z: g.deadend.z }, true); this.dead.setRotation(q.setFromAxisAngle(UP, g.deadend.rot ? Math.PI / 2 : 0), true)
  }
  fold() { const a = sim.fold * Math.PI / 2; sim.city.far.rotation.x = a; sim.city.far.updateMatrixWorld(true); sim.farM.copy(sim.city.far.matrixWorld); this.farBody.setTranslation({ x: 0, y: 0, z: HINGE_Z }, true); this.farBody.setRotation(q.setFromAxisAngle(v.set(1, 0, 0), a), true); this.survey.setEnabled(sim.fold < 1); sim.city.survey.visible = sim.fold === 0 }
}

/* ---------- Loose café things ---------- */
interface Loose { b: RigidBody; mesh: THREE.InstancedMesh; i: number; home: THREE.Vector3; hq: THREE.Quaternion; light: boolean; pulled: boolean }
export const seats: { x: number; z: number; r: number }[] = []
export class Terrace {
  all: Loose[] = []; private burst = false
  init() {
    const { R, world, city } = sim, r = rng(55), m = city.mats, T: number[][] = [], C: number[][] = [], U: number[][] = [], F: number[][] = [], K: { x: number; z: number; y: number; r: number }[] = []
    CAFES.forEach(c => { const s = c.nx, x = c.x + s * 2.0; [-4.6, -2.6, 2.6, 4.6].forEach((o, i) => { const z = c.z + o; T.push([x, 0.15, z, 0]); C.push([x, 0.15, z + 0.72, Math.PI + (r() - 0.5) * 0.4]); if (i % 2) { const sx = x + s * 0.05, sz = z - 0.74; seats.push({ x: sx, z: sz, r: 0 }); K.push({ x: sx, z: sz - 0.02, y: 0.15, r: 0 }) } else C.push([x, 0.15, z - 0.72, (r() - 0.5) * 0.4]); U.push([x + 0.1, 0.91, z + 0.12, r() * 6], [x - 0.12, 0.91, z - 0.13, r() * 6]); for (let k = 0; k < 3; k++) F.push([x - 0.1 + k * 0.1, 0.96 + (k === 1 ? 0.03 : 0), z, 0]) }) })
    city.scatter(P.chairGeo(), m.prop, K); city.scatter(P.crateGeo(), m.prop, CAFES.map(c => ({ x: c.x + c.nx * 1.15, z: c.z + 3.0, r: Math.PI / 2, y: 0.15, s: 1.1 })))
    const make = (geo: THREE.BufferGeometry, mat: THREE.Material, list: number[][], shape: () => InstanceType<typeof R.ColliderDesc>, light: boolean) => { const mesh = new THREE.InstancedMesh(geo, mat, list.length); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.moves = true; city.near.add(mesh); list.forEach((a, i) => { const hq = new THREE.Quaternion().setFromAxisAngle(UP, a[3]), home = new THREE.Vector3(a[0], a[1] + 0.01, a[2]), b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(home.x, home.y, home.z).setRotation(hq).setLinearDamping(0.1).setAngularDamping(0.4).setCanSleep(true)); world.createCollider(shape().setFriction(0.7).setRestitution(light ? 0.25 : 0.05), b); b.sleep(); this.all.push({ b, mesh, i, home, hq, light, pulled: false }) }) }
    make(P.tableGeo(), m.prop, T, () => R.ColliderDesc.cylinder(0.375, 0.28).setTranslation(0, 0.375, 0).setDensity(60), false); make(P.chairGeo(), m.prop, C, () => R.ColliderDesc.cuboid(0.21, 0.45, 0.21).setTranslation(0, 0.45, 0).setDensity(28), false); make(P.cupGeo(), m.prop, U, () => R.ColliderDesc.cylinder(0.033, 0.06).setTranslation(0, 0.033, 0).setDensity(300), true); make(P.fruitGeo(), m.prop, F, () => R.ColliderDesc.ball(0.045).setDensity(400), true)
    this.draw()
  }
  reset() { this.burst = false; for (const o of this.all) { o.b.resetForces(false); o.b.setGravityScale(1, false); o.pulled = false; o.b.setTranslation(o.home, false); o.b.setRotation(o.hq, false); o.b.setLinvel({ x: 0, y: 0, z: 0 }, false); o.b.setAngvel({ x: 0, y: 0, z: 0 }, false); o.b.sleep() } this.draw() }
  /** Local gravity: only things inside the zone are told that down has moved. */
  pull() { const z = sim.zone; for (const o of this.all) { const t = o.b.translation(), inz = !!z && Math.hypot(t.x - z.c.x, t.y - z.c.y, t.z - z.c.z) < 26; if (inz && !o.pulled) { o.b.setGravityScale(0, true); o.b.resetForces(true); const m = o.b.mass() * 9.81; o.b.addForce({ x: z!.dir.x * m, y: z!.dir.y * m, z: z!.dir.z * m }, true); o.pulled = true } else if (!inz && o.pulled) { o.b.resetForces(true); o.b.setGravityScale(1, true); o.pulled = false } } }
  tick(dt: number, pl: Player) {
    const I = sim.instability; this.pull()
    if (I > 45 && Math.random() < dt * 14) for (const o of this.all) if (Math.random() < 0.3) { const m = o.b.mass() * (I - 40) * 0.006; o.b.applyImpulse({ x: (Math.random() - 0.5) * m, y: Math.random() * m * 1.6, z: (Math.random() - 0.5) * m }, true) }
    if (I > 72 && !this.burst) { this.burst = true; sim.slowT = 1.1; for (const o of this.all) if (o.light) { const m = o.b.mass(), t = o.b.translation(), s = Math.sign(-t.x) || 1; o.b.applyImpulse({ x: s * m * (2 + Math.random() * 4), y: m * (2 + Math.random() * 3.5), z: (Math.random() - 0.5) * m * 7 }, true); o.b.applyTorqueImpulse({ x: (Math.random() - 0.5) * m * 0.06, y: 0, z: (Math.random() - 0.5) * m * 0.06 }, true) } return true } void pl; return false
  }
  draw() { const s = new Set<THREE.InstancedMesh>(); for (const o of this.all) { const t = o.b.translation(), r = o.b.rotation(); o.mesh.setMatrixAt(o.i, M.compose(p.set(t.x, t.y, t.z), q.set(r.x, r.y, r.z, r.w), one)); s.add(o.mesh) } s.forEach(m => { m.instanceMatrix.needsUpdate = true }) }
}

/* ---------- Traffic ---------- */
interface Car { loop: number; s: number; v: number; max: number; kind: number; slot: number; len: number; x: number; z: number; h: number }
interface Loop { pts: [number, number][]; len: number; far: boolean }
export class Traffic {
  cars: Car[] = []; loops: Loop[] = []; body: THREE.InstancedMesh[] = []; dark: THREE.InstancedMesh[] = []; riders!: People; bikes!: THREE.InstancedMesh
  init(low: boolean) {
    const { city } = sim, m = city.mats, r = rng(8), H = P.carGeo('hatch'), S = P.carGeo('saloon'), B = P.carGeo('bus'), F = P.fiacreGeo(), bike = P.bikeGeo(), defs: [THREE.BufferGeometry, THREE.Material, THREE.BufferGeometry | null, number, boolean][] = [[H.body, m.paint, H.dark, 3, false], [S.body, m.paint, S.dark, 3, false], [B.body, m.paint, B.dark, 1, false], [F, m.gloss, null, low ? 2 : 4, true], [bike, m.prop, null, 3, false]], paint = [0x8a1f1d, 0xd8d4c6, 0x22354d, 0x2d2f31, 0x6f7d74, 0xb58d3d]
    for (const [b, mat, d, n, far] of defs) { const a = new THREE.InstancedMesh(b, mat, n), e = d ? new THREE.InstancedMesh(d, m.gloss, n) : null; for (const k of [a, e]) if (k) { k.castShadow = k.receiveShadow = true; k.frustumCulled = false; (far ? city.far : city.near).add(k) } for (let i = 0; i < n && mat === m.paint; i++) a.setColorAt(i, new THREE.Color(b === B.body ? 0x2f5b46 : paint[Math.floor(r() * 6)])); this.body.push(a); this.dark.push(e!) }
    this.bikes = this.body[4]; this.riders = new People('coat', 3, personMaterial(), r); city.near.add(this.riders.mesh); this.route()
    const put = (kind: number, slot: number, loop: number, f: number, max: number, len: number) => this.cars.push({ kind, slot, loop, s: f * this.loops[loop].len, v: max, max, len, x: 0, z: 0, h: 0 })
    put(0, 0, 0, 0.05, 7, 4); put(1, 0, 0, 0.3, 7.5, 4.6); put(0, 1, 0, 0.55, 6.5, 4); put(1, 1, 0, 0.8, 7, 4.6); put(0, 2, 1, 0.1, 7, 4); put(1, 2, 1, 0.45, 7, 4.6); put(2, 0, 1, 0.75, 5.5, 11); for (let i = 0; i < 3; i++) put(4, i, 3, 0.2 + i * 0.3, 3.8, 1.8); for (let i = 0; i < this.body[3].count; i++) put(3, i, 2, i / this.body[3].count, 2.4, 6)
  }
  /** Loops, not spawners: nothing ever pops in. The boulevard's loop crosses the canal only if the plan puts a bridge there. */
  route() {
    const over = Math.abs(useGame.getState().plan.bridge.x) < 1.2, mk = (x0: number, x1: number, za: number, zb: number, far = false, horiz = false): Loop => { const pts: [number, number][] = [], R = (x1 - x0) / 2, c = (x0 + x1) / 2; pts.push([x1, zb], [x1, za]); for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; pts.push([c + Math.cos(a) * R, za - Math.sin(a) * R]) } pts.push([x0, za], [x0, zb]); for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; pts.push([c - Math.cos(a) * R, zb + Math.sin(a) * R]) } const P2 = horiz ? pts.map(([x, z]) => [-z, x] as [number, number]) : pts; let len = 0; P2.forEach((a, i) => { const b = P2[(i + 1) % P2.length]; len += Math.hypot(a[0] - b[0], a[1] - b[1]) }); return { pts: P2, len, far } }
    this.loops = [mk(-2.3, 2.3, over ? -29 : 0.5, 88), mk(44.9, 49.1, -56, 56, false, true), mk(-2.8, 2.8, -96, -28, true), mk(-4.4, 4.4, 8, 86)]
    for (const c of this.cars) c.s %= this.loops[c.loop].len
  }
  at(L: Loop, s: number) { s = ((s % L.len) + L.len) % L.len; for (let i = 0; i < L.pts.length; i++) { const a = L.pts[i], b = L.pts[(i + 1) % L.pts.length], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (s <= l) { const t = s / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])] } s -= l } return [...L.pts[0], 0] }
  tick(dt: number, pl: Player) {
    const green = Math.floor(sim.t / 9) % 2, px = pl.pos.x, pf = pl.frame === 'far', pz = pf ? -pl.pos.y : pl.pos.z
    for (const c of this.cars) {
      const L = this.loops[c.loop]; let want = c.max; const fx = Math.sin(c.h), fz = Math.cos(c.h)
      const block = (x: number, z: number, r: number) => { const dx = x - c.x, dz = z - c.z, a = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); if (a > 0 && s < r) want = Math.min(want, Math.max(0, (a - c.len / 2 - 1.6) * 1.6)) }
      if (pf === L.far && pl.frame !== 'wall') block(px, pz, 1.7); for (const o of this.cars) if (o !== c && o.loop === c.loop && o.kind !== 4) block(o.x, o.z, 1.4)
      if (c.loop === 0 && green === 1) { if (fz < -0.9 && c.z > 56) block(c.x, 54.5, 1); if (fz > 0.9 && c.z < 38) block(c.x, 39.5, 1) } if (c.loop === 1 && green === 0) { if (fx < -0.9 && c.x > 12) block(10.5, c.z, 1); if (fx > 0.9 && c.x < -12) block(-10.5, c.z, 1) }
      if (sim.collapse > 0.15) want = 0; c.v = THREE.MathUtils.damp(c.v, want, want < c.v ? 5 : 1.3, dt); c.s += c.v * dt
      const [x, z] = this.at(L, c.s), a = this.at(L, c.s + c.len * 0.32), b = this.at(L, c.s - c.len * 0.32); c.x = x; c.z = z; c.h = Math.atan2(a[0] - b[0], a[1] - b[1])
      const ya = groundY(a[0], a[1], L.far) * +(!L.far && z < 1), yb = groundY(b[0], b[1], L.far) * +(!L.far && z < 1); q.setFromAxisAngle(UP, c.h).multiply(new THREE.Quaternion().setFromAxisAngle(v.set(1, 0, 0), -Math.atan2(ya - yb, c.len * 0.64))); M.compose(p.set(x, (ya + yb) / 2, z), q, one); this.body[c.kind].setMatrixAt(c.slot, M); this.dark[c.kind]?.setMatrixAt(c.slot, M)
      if (c.kind === 4) { this.riders.mesh.setMatrixAt(c.slot, M.multiply(new THREE.Matrix4().makeTranslation(0, 0.46, -0.2))); this.riders.A.setXYZW(c.slot, c.s * 1.7, 0.45, 0.62, 0.35); this.riders.B.setXYZW(c.slot, 0, 0, 0.5, 0) }
      if (pf === L.far && pl.frame !== 'wall' && c.kind !== 4) { const dx = px - c.x, dz = pz - c.z, al = dx * fx + dz * fz, sd = dx * fz - dz * fx, hw = c.kind === 2 ? 1.6 : 1.2, hl = c.len / 2 + 0.35; if (Math.abs(al) < hl && Math.abs(sd) < hw && (pf ? pl.pos.z - HINGE_Z : pl.pos.y) < 2) { const k = (hw - Math.abs(sd)) * Math.sign(sd || 1); if (pf) pl.pos.set(px + fz * k, pl.pos.y + fx * k, pl.pos.z); else pl.pos.set(px + fz * k, pl.pos.y, pz - fx * k) } }
    }
    for (const k of [...this.body, ...this.dark]) if (k) k.instanceMatrix.needsUpdate = true; this.riders.flush()
  }
}
