// Lights + era controller.
// Light budget (fixed for the life of the page, so shaders compile once):
//   1 hemisphere + 1 directional sun/moon through the windows + Wick's point light (hearth.js)
//   + 2 warm fill lanterns. Lights are only ever dimmed (intensity → 0), never hidden.
import * as THREE from 'three';
import { ERAS, TIME_MIST } from './eras.js';

const KEYS_COLOR = ['skyTop', 'skyHorizon', 'skyBottom', 'sunColor', 'hemiSky', 'hemiGround', 'fogColor', 'tree', 'mountains'];
const KEYS_NUM = ['sunIntensity', 'sunElev', 'sunAz', 'hemiIntensity', 'fogDensity', 'stars', 'fill', 'exposure'];

function toParams(e) {
  const p = {}; for (const k of KEYS_COLOR) p[k] = new THREE.Color(e[k]); for (const k of KEYS_NUM) p[k] = e[k];
  return p;
}
function lerpParams(out, a, b, t) {
  for (const k of KEYS_COLOR) out[k].lerpColors(a[k], b[k], t);
  for (const k of KEYS_NUM) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

export class Atmosphere {
  constructor(scene, renderer, rig, exterior) {
    this.scene = scene; this.renderer = renderer; this.rig = rig; this.exterior = exterior;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const s = this.sun.shadow; s.mapSize.set(2048, 2048);
    Object.assign(s.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 240 });
    s.bias = -0.0004; s.normalBias = 0.03; s.camera.updateProjectionMatrix();
    this.sun.target.position.set(0, 8, 0);
    scene.add(this.sun, this.sun.target);

    // Two warm fills: kitchen ceiling lantern and the stair-landing lantern.
    this.fillKitchen = new THREE.PointLight(0xffc27a, 6, 0, 2);
    this.fillKitchen.position.set(-1.2, 3.3, 0.2);
    this.fillLanding = new THREE.PointLight(0xffc27a, 6, 0, 2);
    this.fillLanding.position.set(11.6, 5.8, -2.0);
    rig.body.add(this.fillKitchen, this.fillLanding);

    this.index = 0;
    this.cur = toParams(ERAS[0]);
    this.from = toParams(ERAS[0]); this.to = toParams(ERAS[0]);
    this.trans = null;     // { t, dur, swapped, next }
    this.sunDir = new THREE.Vector3();
    this.mist = new THREE.Color(TIME_MIST);
    this.onEraShown = () => {}; this.onTransition = () => {};
    exterior.setEra(ERAS[0]);
  }

  get era() { return ERAS[this.index]; }
  get busy() { return !!this.trans; }

  /** Step the house into the next age. */
  advance() {
    if (this.trans) return false;
    const next = (this.index + 1) % ERAS.length;
    this.from = lerpParams(toParams(ERAS[0]), this.cur, this.cur, 0);
    this.to = toParams(ERAS[next]);
    this.trans = { t: 0, dur: 6.5, swapped: false, next };
    this.onTransition(ERAS[next]);
    return true;
  }

  update(dt) {
    let mistAmt = 0;
    if (this.trans) {
      const tr = this.trans; tr.t += dt / tr.dur;
      const t = Math.min(1, tr.t);
      const e = t * t * (3 - 2 * t);
      lerpParams(this.cur, this.from, this.to, e);
      mistAmt = Math.pow(Math.sin(Math.PI * t), 1.5);
      // The house hurries through the mist between ages.
      this.rig.speedScale = 1 + 1.1 * Math.sin(Math.PI * t);
      if (!tr.swapped && t >= 0.5) {
        tr.swapped = true; this.index = tr.next;
        this.exterior.setEra(ERAS[this.index]);
      }
      if (tr.t >= 1) { this.trans = null; this.rig.speedScale = 1; this.onEraShown(this.era); }
    }
    const p = this.cur;
    // sun from the west (−x), so it pours through the kitchen's arch window
    const el = p.sunElev, az = p.sunAz;
    this.sunDir.set(-Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az)).normalize();
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 120);
    this.sun.color.copy(p.sunColor);
    this.sun.intensity = p.sunIntensity * (1 - mistAmt * 0.7);
    this.hemi.color.copy(p.hemiSky).lerp(this.mist, mistAmt * 0.6);
    this.hemi.groundColor.copy(p.hemiGround);
    this.hemi.intensity = p.hemiIntensity * (1 + mistAmt * 0.6);
    const fillFlicker = 1 + Math.sin(performance.now() * 0.004) * 0.03;
    this.fillKitchen.intensity = 4.5 * p.fill * fillFlicker;
    this.fillLanding.intensity = 9 * p.fill * fillFlicker;

    const fog = this.scene.fog;
    fog.color.copy(p.fogColor).lerp(this.mist, mistAmt);
    fog.density = p.fogDensity * (1 + mistAmt * 9);
    this.scene.background.copy(fog.color);
    this.renderer.toneMappingExposure = p.exposure * 1.05;
    this.exterior.applySky(p, mistAmt, this.mist, this.sunDir);
    this.mistAmt = mistAmt;
  }
}
