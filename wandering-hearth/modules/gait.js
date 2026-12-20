// 4. Castle gait system.
//
// A sine-driven lateral-sequence walk moves four feet. The body's heave, pitch and roll are
// not keyframed: they come from which legs are holding it up. A corner whose leg is in the air
// sags toward it; every footfall kicks the body down, and a spring-damper settles it with a
// little overshoot. That motion goes onto castleRig.tilt, the parent of all interior geometry,
// so the whole home sways and heaves with each step.
import * as THREE from 'three';
import { GAIT, LEGS, BODY_CENTER } from './config.js';

export const LEG_NAMES = ['LF', 'RF', 'LB', 'RB'];

class Spring {
  constructor() { this.x = 0; this.v = 0; }
  step(target, dt, k = GAIT.spring, c = GAIT.damping) {
    const a = k * (target - this.x) - c * this.v;
    this.v += a * dt; this.x += this.v * dt;
    return this.x;
  }
}

export class CastleRig {
  constructor(scene) {
    this.root = new THREE.Group();     // world: parked over the origin at body height
    this.tilt = new THREE.Group();     // pivots at the body centre: heave + pitch + roll
    this.body = new THREE.Group();     // body frame: interior coordinates
    this.root.position.set(0, GAIT.bodyHeight, 0);
    this.body.position.set(-BODY_CENTER.x, 0, -BODY_CENTER.z);
    this.root.add(this.tilt); this.tilt.add(this.body);
    scene.add(this.root);

    this.phase = 0;            // global cycle phase 0..1
    this.speedScale = 1;       // era jumps quicken the stride
    this.distance = 0;         // metres walked (drives the landscape scroll)
    this.pulse = 0;            // 0..1, spikes on each footfall (pipes, steam, audio)
    this.pitch = new Spring(); this.roll = new Spring(); this.heave = new Spring(); this.yaw = new Spring();
    this.angularSpeed = 0;
    this.listeners = { footfall: [], liftoff: [] };

    this.legs = {};
    for (const name of LEG_NAMES) {
      const hip = LEGS.hips[name];
      const side = name[0] === 'L' ? -1 : 1;
      const front = name[1] === 'F';
      const restWorld = new THREE.Vector3(
        hip.x - BODY_CENTER.x + side * LEGS.footSplay, 0, hip.z - BODY_CENTER.z);
      this.legs[name] = {
        name, side, front,
        hipBody: new THREE.Vector3(hip.x, hip.y, hip.z),
        rest: restWorld,
        foot: restWorld.clone(),
        p: 0, stance: true, swing: 0, offset: GAIT.phaseOffsets[name],
      };
    }
    this._prevQ = new THREE.Quaternion();
  }

  on(evt, fn) { this.listeners[evt].push(fn); }
  emit(evt, ...a) { for (const fn of this.listeners[evt]) fn(...a); }

  update(dt) {
    const scale = this.speedScale;
    this.phase = (this.phase + (dt / GAIT.period) * scale) % 1;
    this.distance += GAIT.speed * scale * dt;
    this.pulse = Math.max(0, this.pulse - dt * 1.6);

    let pitchT = 0, rollT = 0, sag = 0;
    for (const name of LEG_NAMES) {
      const L = this.legs[name];
      const p = (this.phase + L.offset) % 1;
      const wasStance = L.stance;
      L.stance = p < GAIT.duty;
      if (L.stance) {
        const t = p / GAIT.duty;
        L.foot.set(L.rest.x, 0, L.rest.z - GAIT.stride / 2 + GAIT.stride * t);
        L.swing = 0;
      } else {
        const s = (p - GAIT.duty) / (1 - GAIT.duty);
        const e = s * s * (3 - 2 * s);
        L.foot.set(L.rest.x + L.side * Math.sin(Math.PI * s) * 0.6,
          Math.sin(Math.PI * s) * GAIT.liftHeight * (0.7 + 0.3 * scale),
          L.rest.z + GAIT.stride / 2 - GAIT.stride * e);
        L.swing = Math.sin(Math.PI * s);
      }
      if (!wasStance && L.stance) {                     // touchdown
        this.heave.v -= GAIT.impact * (0.8 + 0.4 * scale);
        this.pitch.v += (L.front ? -1 : 1) * 0.02;
        this.roll.v += L.side * -0.02;
        this.pulse = 1;
        this.emit('footfall', L);
      } else if (wasStance && !L.stance) this.emit('liftoff', L);
      L.p = p;
      // An unsupported corner sinks: front legs (−z) tip the nose down, left legs roll left down.
      pitchT += -L.swing * (L.front ? 1 : -1) * GAIT.pitchGain;
      rollT += L.swing * (L.side < 0 ? 1 : -1) * GAIT.rollGain;
      sag += L.swing;
    }
    const pitch = this.pitch.step(pitchT, dt);
    const roll = this.roll.step(rollT, dt);
    const heave = this.heave.step(-sag * GAIT.heaveSag, dt);
    const yaw = this.yaw.step(Math.sin(this.phase * Math.PI * 4) * 0.006, dt, 10, 4);

    this.tilt.position.set(0, heave, 0);
    this.tilt.rotation.set(pitch, yaw, roll, 'YXZ');
    this.tilt.updateMatrixWorld(true);

    const q = this.tilt.quaternion;
    this.angularSpeed = this._prevQ.angleTo(q) / Math.max(dt, 1e-4);
    this._prevQ.copy(q);
  }

  /** World position of a hip socket after the current tilt. */
  hipWorld(L, out) { return out.copy(L.hipBody).applyMatrix4(this.body.matrixWorld); }

  /** Down vector in body frame (for pendulums). */
  gravityInBody(out) {
    const q = new THREE.Quaternion();
    this.body.getWorldQuaternion(q).invert();
    return out.set(0, -1, 0).applyQuaternion(q);
  }
}
