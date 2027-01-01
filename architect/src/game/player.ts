import * as THREE from 'three'
import type { Collider, KinematicCharacterController, RigidBody } from '@dimforge/rapier3d-compat'
import { easing } from 'maath'
import { CANAL, FAR_ISLANDS, HINGE_Z, NEAR_ISLANDS, ROOMS } from './layout'
import { input } from './input'
import { FOLD_Q, sim, UP } from './sim'
import { sound } from './audio'
import { useGame } from './store'
import { deckY } from '../world/pieces'
import { People, personMaterial } from '../world/people'
import { LAP } from '../world/rooms'
import { look } from '../world/solids'

export type Frame = 'near' | 'far' | 'wall'
const WALK = 3.5, RUN = 7.4, JUMP = 5.4, G = 13.5, HALF = 0.83
const v = new THREE.Vector3(), w = new THREE.Vector3(), f = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4()

export class Player {
  pos = new THREE.Vector3(3.4, 1.1, 49); q = new THREE.Quaternion(); frame: Frame = 'near'; vy = 0; move = new THREE.Vector3(); grounded = true; air = 0; heading = Math.PI; speed = 0; phase = 0; jump = 0; reach = 0
  body!: RigidBody; col!: Collider; kcc!: KinematicCharacterController; mesh: People; show = new THREE.Vector3(); qShow = new THREE.Quaternion(); lastGround = new THREE.Vector3(3.4, 1, 49); wet = false; lapSide = 0
  constructor() { this.mesh = new People('odile', 1, personMaterial(), Math.random) }
  init() {
    const { R, world } = sim; this.body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()); this.col = world.createCollider(R.ColliderDesc.capsule(0.5, 0.32), this.body)
    const k = this.kcc = world.createCharacterController(0.02); k.enableAutostep(0.36, 0.12, false); k.enableSnapToGround(0.3); k.setMaxSlopeClimbAngle(0.95); k.setApplyImpulsesToDynamicBodies(true); k.setCharacterMass(60)
  }
  get up() { return w.copy(UP).applyQuaternion(this.q) }
  place(x: number, y: number, z: number, yaw: number, fr: Frame = 'near') { this.pos.set(x, y, z); this.frame = fr; this.q.copy(fr === 'far' ? FOLD_Q : q.identity()); this.vy = 0; this.move.set(0, 0, 0); this.heading = yaw + Math.PI; sim.cam.yaw = yaw; sim.cam.pitch = -0.08; sim.cam.q.copy(this.q); this.qShow.copy(this.q); this.show.copy(this.pos); sim.zone = null; this.lapSide = 0; this.sync() }
  sync() { this.body.setTranslation(this.pos, true); this.body.setRotation(this.q, true); sim.world.propagateModifiedBodyPositionsToColliders() }
  /** Turns the whole frame so that `up` is the new up, taking the camera's sense of "ahead" with it. */
  tilt(up: THREE.Vector3, fr: Frame) { q.setFromUnitVectors(v.copy(UP).applyQuaternion(this.q), up); this.q.premultiply(q); this.frame = fr; this.vy = 0 }
  tick(dt: number) {
    const s = useGame.getState(), city = s.place === 'city';
    const can = sim.lock <= 0 && !sim.folding, c = sim.cam
    c.yaw -= input.dx * 0.0042; c.pitch = THREE.MathUtils.clamp(c.pitch - input.dy * 0.0036, -1.1, 0.75); c.dist = THREE.MathUtils.clamp(c.dist + input.zoom, 2.2, 8); input.dx = input.dy = input.zoom = 0
    const slowed = sim.held > 0 ? 0.6 : 1, sp = (input.run ? RUN : WALK) * slowed, ix = can ? input.x : 0, iy = can ? input.y : 0
    v.set(ix * Math.cos(c.yaw) - iy * Math.sin(c.yaw), 0, -ix * Math.sin(c.yaw) - iy * Math.cos(c.yaw)).multiplyScalar(sp)
    easing.damp3(this.move, v, this.grounded ? 0.07 : 0.22, dt)
    this.speed = Math.hypot(this.move.x, this.move.z); if (this.speed > 0.25) { let d = Math.atan2(this.move.x, this.move.z) - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); this.heading += d * Math.min(1, dt * 11) }
    if (input.jump && this.grounded && can) { this.vy = JUMP; this.grounded = false; this.air = 0.2 } input.jump = false
    this.vy = Math.max(-32, this.vy - G * dt)
    this.kcc.setUp(v.copy(UP).applyQuaternion(this.q)); if (this.vy > 0) this.kcc.disableSnapToGround(); else this.kcc.enableSnapToGround(0.3)
    f.set(this.move.x, this.vy, this.move.z).multiplyScalar(dt).applyQuaternion(this.q)
    this.kcc.computeColliderMovement(this.col, f, sim.R.QueryFilterFlags.EXCLUDE_SENSORS); const mv = this.kcc.computedMovement(); this.pos.add(mv as THREE.Vector3)
    const g = this.kcc.computedGrounded(); if (g) { if (!this.grounded && this.vy < -7) { sound.play('land'); c.shake = Math.min(0.3, -this.vy * 0.014) } this.vy = Math.max(this.vy, -1.5); this.air = 0 } else this.air += dt
    this.grounded = g || this.air < 0.09; if (this.vy > 0 && mv.y * 0 === 0 && !g) this.grounded = false
    this.phase += this.speed * dt * (input.run ? 2.05 : 2.6); this.jump = THREE.MathUtils.damp(this.jump, this.grounded ? 0 : 1, 12, dt); this.reach = THREE.MathUtils.damp(this.reach, 0, 3, dt)
    if (city) this.borders(); else if (s.place === 'stair') this.lap()
    this.sync()
    if (this.grounded && this.frame === 'near' && city && !(this.pos.z < CANAL.z1 + 1 && this.pos.z > CANAL.z0 - 1)) this.lastGround.copy(this.pos)
    // what is drawn eases behind the truth, so a change of frame reads as a stride, not a cut
    if (this.show.distanceTo(this.pos) > 3) this.show.copy(this.pos); easing.damp3(this.show, this.pos, 0.035, dt); easing.dampQ(this.qShow, this.q, 0.14, dt); easing.dampQ(c.q, this.q, 0.3, dt)
    this.draw()
  }
  private borders() {
    const p = this.pos, ahead = v.set(this.move.x, 0, this.move.z).applyQuaternion(this.q)
    if (this.frame === 'near' && sim.fold >= 1 && !sim.folding && p.z < HINGE_Z + 0.62 && p.y < 2.4 && ahead.z < -0.3) { this.q.copy(FOLD_Q); this.frame = 'far'; p.set(p.x, 1.1, HINGE_Z + HALF + 0.2); this.vy = 0; useGame.getState().set({ line: 'The street stands up, and so does down.' }) }
    else if (this.frame === 'far' && p.y < 0.78 && ahead.y < -0.3) { this.q.identity(); this.frame = 'near'; p.set(p.x, HALF + 0.2, HINGE_Z + 1.1); this.vy = 0 }
    if (this.frame === 'near') p.x = THREE.MathUtils.clamp(p.x, -62, 62)
    if (p.y < -2.3 && this.frame !== 'far') this.wet = true
    if (this.frame === 'far' && (p.z > 30 || Math.abs(p.x) > 62)) { this.q.identity(); this.frame = 'near' }
  }
  private lap() {
    const p = this.pos, y = p.y - HALF, x = p.x - ROOMS.stair.x, a = Math.atan2(p.z, x)
    if (y > LAP * 0.875) { p.y -= LAP; this.show.y -= LAP; sim.laps++ } else if (y < -LAP * 0.125 - 0.02) { p.y += LAP; this.show.y += LAP; sim.laps-- } void a
  }
  draw(vis = true) {
    const im = this.mesh.mesh; im.visible = vis && this.arm > 1.05; q.setFromAxisAngle(UP, this.heading).premultiply(this.qShow); v.set(0, -HALF, 0).applyQuaternion(this.qShow).add(this.show); im.setMatrixAt(0, M.compose(v, q, w.set(1, 1, 1)))
    const A = THREE.MathUtils.clamp(this.speed / 4.6, 0, 1.45); this.mesh.A.setXYZW(0, this.phase, A, 0, this.reach); this.mesh.B.setXYZW(0, 0, this.jump, input.run && this.speed > 4 ? 0.5 : 0.08 * A, 0.3); this.mesh.flush()
  }
  camera(cam: THREE.PerspectiveCamera, dt: number, room: boolean) {
    const c = sim.cam, t = sim.t; c.shake = Math.max(0, c.shake - dt * 0.5); q.setFromEuler(new THREE.Euler(c.pitch, c.yaw, 0, 'YXZ')).premultiply(c.q)
    f.set(0.42, 0.78, 0).applyQuaternion(q).multiplyScalar(0.55).addScaledVector(v.set(0, 1, 0).applyQuaternion(c.q), 0.45).add(this.show); v.set(0, 0, 1).applyQuaternion(q)
    const want = room && useGame.getState().place !== 'archive' ? Math.min(c.dist, 3.1) : c.dist, hit = look(f, v, sim.farM, room, want + 0.35), d = Math.max(0.75, Math.min(want, hit - 0.3)); this.arm = d < this.arm ? d : THREE.MathUtils.damp(this.arm, d, 4, dt)
    const m = sim.city.pieces.mirrors; if (!room && this.frame === 'near' && Math.abs(f.z - m.z) < 7 && Math.abs(f.x - m.x) < 3) { const k = v.x > 0 ? 2.85 - (f.x - m.x) : 2.85 + (f.x - m.x), lim = Math.max(0.5, k / Math.max(0.05, Math.abs(v.x))); if (Math.abs(f.z + v.z * Math.min(lim, this.arm) - m.z) < 3.3) this.arm = Math.min(this.arm, lim) }
    cam.position.copy(f).addScaledVector(v, this.arm); const low = 0.35; if (this.frame === 'near' && !room && cam.position.y < low) cam.position.y = low
    const k = c.shake + sim.collapse * 0.035; cam.quaternion.copy(q).multiply(q.setFromEuler(new THREE.Euler(Math.sin(t * 31) * k * 0.12, Math.sin(t * 27 + 2) * k * 0.12, Math.sin(t * 23) * k * 0.1)))
  }
  arm = 4.4
}
/** Ground height on either sheet, for everything that walks without a physics body. */
export function groundY(x: number, z: number, far: boolean) {
  if (!far && z < CANAL.z1 + 0.6 && z > CANAL.z0 - 0.6) return deckY(z)
  for (const r of far ? FAR_ISLANDS : NEAR_ISLANDS) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return 0.15
  return 0
}
