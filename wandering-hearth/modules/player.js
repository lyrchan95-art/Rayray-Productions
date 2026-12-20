// 2. Player controller: PointerLockControls, WASD + shift sprint, 1.7 m capsule, gravity, ground clamp.
//
// The player lives in the castle's body frame (child of castleRig.body), so the floor
// carries them through every heave and tilt. The head counter-rotates part of the tilt
// (PLAYER.headStabilize) the way a sailor's inner ear does: you feel the deck move but
// the horizon doesn't make you seasick.
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { PLAYER } from './config.js';

const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _q = new THREE.Quaternion();
const _id = new THREE.Quaternion();

export class Player {
  constructor(camera, rig, nav, domElement) {
    this.rig = rig; this.nav = nav; this.camera = camera;
    this.body = new THREE.Group();          // feet position, body frame
    this.head = new THREE.Group();          // eye height + partial tilt stabilisation
    this.head.position.y = PLAYER.eye;
    this.body.add(this.head); this.head.add(camera);
    rig.body.add(this.body);

    this.controls = new PointerLockControls(camera, domElement);
    this.controls.pointerSpeed = 0.8;
    this.vel = new THREE.Vector2();
    this.vy = 0; this.grounded = true;
    this.keys = new Set();
    this.bobT = 0;
    this.room = 'kitchen';

    const s = PLAYER.spawn;
    const start = nav.sample(s.x, s.z, 0);
    this.body.position.set(s.x, start ? start.floor : 0, s.z);
    camera.quaternion.setFromEuler(_e.set(-0.06, s.yaw, 0));

    addEventListener('keydown', (e) => { this.keys.add(e.code); if (e.code === 'Space') e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  get locked() { return this.controls.isLocked; }

  update(dt) {
    const k = this.keys; const locked = this.locked;
    let ix = 0, iz = 0;
    if (locked) {
      if (k.has('KeyW') || k.has('ArrowUp')) iz -= 1;
      if (k.has('KeyS') || k.has('ArrowDown')) iz += 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
    }
    const len = Math.hypot(ix, iz) || 1; ix /= len; iz /= len;
    _e.setFromQuaternion(this.camera.quaternion, 'YXZ');
    const yaw = _e.y; const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const speed = (k.has('ShiftLeft') || k.has('ShiftRight')) ? PLAYER.sprint : PLAYER.walk;
    const tx = (ix * cos + iz * sin) * speed, tz = (-ix * sin + iz * cos) * speed;
    const a = 1 - Math.exp(-PLAYER.accel * dt);
    this.vel.x += (tx - this.vel.x) * a; this.vel.y += (tz - this.vel.y) * a;

    // Horizontal move clamped to the nav union; gravity + ground clamp vertically.
    const p = this.body.position;
    const standY = this.grounded ? p.y : this.lastFloor ?? p.y;
    const r = this.nav.move(p.x, p.z, this.vel.x * dt, this.vel.y * dt, standY);
    if (r.x === p.x && r.z === p.z) this.vel.set(0, 0);
    p.x = r.x; p.z = r.z; this.lastFloor = r.floor;
    if (r.box) this.room = r.box.name.split(':')[0];

    if (locked && this.grounded && k.has('Space')) { this.vy = PLAYER.jump; this.grounded = false; }
    this.vy -= PLAYER.gravity * dt;
    p.y += this.vy * dt;
    if (p.y <= r.floor) {
      // On ramps going down, stick to the floor instead of skipping off it.
      p.y = r.floor; this.vy = 0; this.grounded = true;
    } else if (this.grounded && p.y - r.floor < PLAYER.step && this.vy <= 0) {
      p.y = r.floor; this.vy = 0;
    } else this.grounded = false;

    // Head bob and partial horizon stabilisation.
    const moving = Math.hypot(this.vel.x, this.vel.y);
    this.bobT += dt * moving * 2.4;
    const bob = this.grounded ? Math.sin(this.bobT) * 0.035 * Math.min(1, moving / PLAYER.walk) : 0;
    this.head.position.y = PLAYER.eye + bob;
    _q.copy(this.rig.tilt.quaternion).invert();
    this.head.quaternion.copy(_id).slerp(_q, PLAYER.headStabilize);
    this.speed = moving;
  }
}
