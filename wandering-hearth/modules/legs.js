// 7. Mechanical limbs: four legs outside the windows with analytic two-bone IK, joints,
// foot pads, telescoping pistons and cables. Feet come from the gait system, hips from the
// tilted body, so the legs visibly carry the house.
import * as THREE from 'three';
import { LEGS } from './config.js';
import { LEG_NAMES } from './gait.js';

const Y = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _h = new THREE.Vector3();

function setBetween(mesh, a, b, fixedLen = 0) {
  _d.subVectors(b, a); const len = _d.length();
  if (len < 1e-5) return;
  _d.divideScalar(len);
  const L = fixedLen || len;
  mesh.position.copy(a).addScaledVector(_d, L / 2);
  mesh.quaternion.setFromUnitVectors(Y, _d);
  mesh.scale.set(1, L, 1);
}

export class Legs {
  constructor(scene, rig, M) {
    this.rig = rig; this.group = new THREE.Group(); scene.add(this.group);
    const cyl = (r0, r1, seg = 12) => new THREE.CylinderGeometry(r1, r0, 1, seg, 1);
    const G = {
      thigh: cyl(0.95, 0.7, 12), shin: cyl(0.75, 0.5, 12), sphere: new THREE.SphereGeometry(1, 20, 14),
      piston: cyl(0.24, 0.24, 10), rod: cyl(0.12, 0.12, 8), cable: cyl(0.07, 0.07, 6),
      band: new THREE.TorusGeometry(1, 0.08, 6, 20), cog: new THREE.TorusGeometry(1, 0.22, 6, 12),
      pad: new THREE.CylinderGeometry(1.5, 1.8, 0.7, 16), toe: new THREE.BoxGeometry(0.7, 0.5, 1.6),
    };
    const mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; this.group.add(m); return m; };
    this.legs = {};
    for (const name of LEG_NAMES) {
      const L = {
        hip: mk(G.sphere, M.joint), knee: mk(G.sphere, M.joint), ankle: mk(G.sphere, M.joint),
        kneeCog: mk(G.cog, M.brass),
        thigh: mk(G.thigh, M.hull), shin: mk(G.shin, M.hull),
        thighBands: [mk(G.band, M.iron), mk(G.band, M.iron)], shinBands: [mk(G.band, M.iron), mk(G.band, M.iron)],
        pistonA: mk(G.piston, M.piston), rodA: mk(G.rod, M.piston),
        pistonB: mk(G.piston, M.piston), rodB: mk(G.rod, M.piston),
        cables: [mk(G.cable, M.joint), mk(G.cable, M.joint)],
        foot: new THREE.Group(),
        kneeWorld: new THREE.Vector3(), footWorld: new THREE.Vector3(), hipWorld: new THREE.Vector3(),
      };
      L.hip.scale.setScalar(1.25); L.knee.scale.setScalar(1.0); L.ankle.scale.setScalar(0.7);
      const pad = new THREE.Mesh(G.pad, M.footPad); pad.position.y = 0.35; pad.castShadow = true; L.foot.add(pad);
      for (let i = -1; i <= 1; i++) {
        const toe = new THREE.Mesh(G.toe, M.footPad); toe.position.set(i * 0.9, 0.25, -1.5); toe.rotation.y = i * 0.35; toe.castShadow = true; L.foot.add(toe);
      }
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.3, 0.9, 14), M.joint);
      shroud.position.y = 1.0; shroud.castShadow = true; L.foot.add(shroud);
      this.group.add(L.foot);
      // Hip mounting: a riveted bracket from the hull wall out to the socket (body frame).
      const hb = LEGS.hips[name]; const wallX = hb.x < 5 ? -5.3 : 15.3;
      const br = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(hb.x - wallX) + 0.4, 1.4, 1.6), M.hullDark);
      br.position.set((hb.x + wallX) / 2, hb.y - 0.2, hb.z); br.castShadow = true; rig.body.add(br);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 0.4), M.joint);
      strut.position.set((hb.x + wallX) / 2, hb.y - 1.6, hb.z); strut.rotation.z = (hb.x < 5 ? 1 : -1) * 0.5; rig.body.add(strut);
      this.legs[name] = L;
    }
  }

  update() {
    const rig = this.rig;
    for (const name of LEG_NAMES) {
      const G = rig.legs[name]; const L = this.legs[name];
      const hip = rig.hipWorld(G, L.hipWorld);
      const foot = L.footWorld.copy(G.foot); foot.y += 1.4;          // ankle sits above the pad
      // Two-bone IK in the plane containing hip, foot and an outward-and-up knee hint.
      const a = LEGS.thigh, b = LEGS.shin;
      _d.subVectors(foot, hip); let d = _d.length();
      d = THREE.MathUtils.clamp(d, Math.abs(a - b) + 0.01, a + b - 0.01);
      _d.normalize();
      const cosA = (a * a + d * d - b * b) / (2 * a * d);
      const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
      _h.set(G.side * 0.6, 1.0, G.front ? -0.15 : 0.15);           // knees arch up and out
      _h.addScaledVector(_d, -_h.dot(_d)).normalize();
      const knee = L.kneeWorld.copy(hip).addScaledVector(_d, a * cosA).addScaledVector(_h, a * sinA);
      // place meshes
      L.hip.position.copy(hip); L.knee.position.copy(knee); L.ankle.position.copy(foot);
      setBetween(L.thigh, hip, knee); setBetween(L.shin, knee, foot);
      L.kneeCog.position.copy(knee); L.kneeCog.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _a.crossVectors(_b.subVectors(knee, hip), _d).normalize());
      L.kneeCog.scale.setScalar(0.85);
      for (let i = 0; i < 2; i++) {
        const tb = L.thighBands[i]; tb.position.lerpVectors(hip, knee, 0.35 + i * 0.35);
        tb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _a.subVectors(knee, hip).normalize()); tb.scale.setScalar(0.92 - i * 0.12);
        const sb = L.shinBands[i]; sb.position.lerpVectors(knee, foot, 0.3 + i * 0.4);
        sb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _a.subVectors(foot, knee).normalize()); sb.scale.setScalar(0.72 - i * 0.12);
      }
      // Pistons bridge the knee on both sides: cylinder from the thigh, rod from the shin.
      for (const [k, piston, rod] of [[1, L.pistonA, L.rodA], [-1, L.pistonB, L.rodB]]) {
        const side = _b.crossVectors(_a.subVectors(knee, hip), _h).normalize().multiplyScalar(0.85 * k);
        const A = new THREE.Vector3().lerpVectors(hip, knee, 0.3).add(side).addScaledVector(_h, -0.4);
        const B = new THREE.Vector3().lerpVectors(knee, foot, 0.45).add(side);
        setBetween(piston, A, B, Math.min(A.distanceTo(B) * 0.62, 4.6));
        setBetween(rod, B, A, A.distanceTo(B) * 0.55);
      }
      for (let i = 0; i < 2; i++) {
        const off = new THREE.Vector3(0, 0, i ? 0.6 : -0.6);
        setBetween(L.cables[i], _a.copy(hip).add(off).addScaledVector(_h, -0.7), _b.copy(knee).add(off).addScaledVector(_h, -0.5));
      }
      L.foot.position.set(G.foot.x, G.foot.y, G.foot.z);
      L.foot.rotation.set(G.stance ? 0 : -G.swing * 0.25, 0, G.side * -0.05);
    }
  }
}
