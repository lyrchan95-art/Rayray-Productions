// 6. Wick, the hearth spirit: a shader-driven flame in the hearth (emissive, animated noise),
// a flickering point light, and sprite sparks.
//
// Wick is the house's own heart: an indigo-rooted, rose-gold flame with a crown of three
// tongues and a single great eye that follows you around the kitchen. When you come close
// it burns brighter; it blinks; at each heavy footfall of the house it gives a little start.
import * as THREE from 'three';
import { Particles, softSprite } from './particles.js';
import { optionalTexture } from './textures.js';

const VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const FRAG = /* glsl */`
  uniform float uTime; uniform float uIntensity; uniform vec2 uLook; uniform float uBlink; uniform float uStartle;
  uniform sampler2D uFace; uniform float uHasFace;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { a += w * noise(p); p *= 2.03; w *= 0.5; } return a; }
  void main() {
    vec2 uv = vUv;
    float t = uTime;
    // Upward-scrolling turbulence warps the flame silhouette.
    vec2 q = vec2(uv.x * 3.0, uv.y * 2.2 - t * 1.6);
    float n = fbm(q + fbm(q * 1.7 + t * 0.4));
    vec2 p = uv - vec2(0.5, 0.30);
    p.x += (n - 0.5) * 0.22 * smoothstep(0.0, 0.9, uv.y);
    // body: a round bulb that narrows into three tongues (Wick's crown)
    float width = mix(0.36, 0.06, smoothstep(0.0, 0.62, p.y)) * (1.0 + uStartle * 0.25);
    float crown = 0.5 + 0.5 * cos((uv.x - 0.5) * 18.85 + sin(t * 3.0) * 0.6);   // three peaks
    float height = 0.42 + crown * 0.24 * smoothstep(0.15, 0.6, uv.y) + (n - 0.5) * 0.2;
    float d = length(vec2(p.x / max(width, 0.02), (p.y < 0.0 ? p.y * 2.6 : p.y / height)));
    float flame = smoothstep(1.0, 0.55, d + (n - 0.5) * 0.45);
    float core = smoothstep(0.75, 0.0, d + (n - 0.5) * 0.3);
    // colour ramp: indigo root -> rose -> gold -> white core
    vec3 indigo = vec3(0.22, 0.12, 0.85), rose = vec3(1.0, 0.33, 0.30), gold = vec3(1.0, 0.72, 0.30), white = vec3(1.0, 0.95, 0.82);
    vec3 col = mix(indigo, rose, smoothstep(0.02, 0.35, uv.y + core * 0.3));
    col = mix(col, gold, core * 0.9);
    col = mix(col, white, pow(core, 3.0));
    float alpha = flame;
    // The single eye
    vec2 eyeC = vec2(0.5, 0.40) + uLook * vec2(0.05, 0.03);
    vec2 e = (uv - eyeC) / vec2(0.12, 0.12 * max(0.06, 1.0 - uBlink) * (1.0 + uStartle * 0.3));
    float eye = smoothstep(1.0, 0.85, length(e));
    vec2 pc = (uv - eyeC - uLook * vec2(0.035, 0.025)) / vec2(0.05, 0.055 * max(0.06, 1.0 - uBlink));
    float pupil = smoothstep(1.0, 0.7, length(pc));
    float glint = smoothstep(0.35, 0.0, length(pc - vec2(-0.35, 0.4)));
    col = mix(col, vec3(0.35, 0.08, 0.12), smoothstep(0.8, 1.0, length(e)) * smoothstep(1.25, 1.0, length(e)) * flame);   // dark rim
    col = mix(col, vec3(1.3, 1.18, 0.95), eye * flame);
    col = mix(col, vec3(0.05, 0.01, 0.08), pupil * eye);
    col += glint * eye * 0.9;
    if (uHasFace > 0.5) { vec4 f = texture2D(uFace, uv); col = mix(col, f.rgb * 1.6, f.a * flame); }
    gl_FragColor = vec4(col * uIntensity * (1.0 + core * 0.6), alpha);
    #include <colorspace_fragment>
  }`;

export class Hearth {
  constructor(body, anchors, M) {
    this.anchor = anchors.hearth.clone();
    this.embers = anchors.embers;
    this.uniforms = {
      uTime: { value: 0 }, uIntensity: { value: 1.6 }, uLook: { value: new THREE.Vector2() },
      uBlink: { value: 0 }, uStartle: { value: 0 },
      uFace: { value: new THREE.Texture() }, uHasFace: { value: 0 },
    };
    // Drop-in art: /tex/vfx/spirit_face_albedo.png (RGBA) is painted over the flame if present.
    optionalTexture('vfx/spirit_face_albedo.png', true, (t) => { this.uniforms.uFace.value = t; this.uniforms.uHasFace.value = 1; });
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.flame = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.55), mat);
    this.flame.position.copy(this.anchor).add(new THREE.Vector3(0, 0.2, 0));
    this.flame.renderOrder = 3;
    body.add(this.flame);

    // Calm glow halo behind the flame
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({
      map: softSprite(), color: 0xff7a3a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.copy(this.anchor).add(new THREE.Vector3(0, 0.1, -0.15));
    body.add(halo); this.halo = halo;

    this.light = new THREE.PointLight(0xff9a52, 26, 0, 2);
    this.light.position.copy(this.anchor).add(new THREE.Vector3(0, 0.25, 0.75));
    body.add(this.light);

    this.sparks = new Particles(body, { count: 160, blending: THREE.AdditiveBlending, tint: 0xffb066,
      gravity: [0, 0.6, 0], drag: 1.2, texPath: 'vfx/spark_albedo.png', renderOrder: 4 });
    this.sparkTimer = 0; this.blinkT = 3; this.blinkPhase = 0; this.startle = 0;
    this._v = new THREE.Vector3();
  }

  footfall() { this.startle = 1; for (let i = 0; i < 14; i++) this.spark(2.2); }

  spark(boost = 1) {
    const a = this.anchor;
    this.sparks.emit(a.x + (Math.random() - 0.5) * 0.6, a.y - 0.1, a.z + (Math.random() - 0.5) * 0.3,
      (Math.random() - 0.5) * 0.8 * boost, (1 + Math.random() * 1.6) * boost, 0.2 + Math.random() * 0.5,
      { life: 0.8 + Math.random() * 1.4, size: 0.035 + Math.random() * 0.03, endSize: 0.01, alpha: 1 });
  }

  /** camLocal: camera position in body frame. */
  update(dt, t, camLocal, camera, renderer) {
    const u = this.uniforms; u.uTime.value = t;
    // Face the player around the vertical axis only.
    this._v.copy(camLocal).sub(this.flame.position);
    const yaw = Math.atan2(this._v.x, this._v.z);
    this.flame.rotation.y = THREE.MathUtils.clamp(yaw, -1.2, 1.2);
    // Eye follows you; brighter when you are near.
    const dist = this._v.length();
    const lx = THREE.MathUtils.clamp(Math.sin(yaw - this.flame.rotation.y) * 2 + this._v.x / Math.max(dist, 1) * 0.6, -1, 1);
    const ly = THREE.MathUtils.clamp((camLocal.y - this.flame.position.y) / Math.max(dist, 1) * 1.5, -1, 1);
    u.uLook.value.lerp(new THREE.Vector2(lx, ly), 1 - Math.exp(-dt * 4));
    const near = THREE.MathUtils.smoothstep(6, 1.5, dist);
    // Blink every few seconds.
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkPhase = 1; this.blinkT = 2.5 + Math.random() * 4; }
    this.blinkPhase = Math.max(0, this.blinkPhase - dt * 6);
    u.uBlink.value = Math.sin(this.blinkPhase * Math.PI);
    this.startle = Math.max(0, this.startle - dt * 2.5);
    u.uStartle.value = this.startle;

    const flick = 0.82 + 0.1 * Math.sin(t * 13.1) + 0.06 * Math.sin(t * 23.7 + 1.3) + 0.05 * Math.sin(t * 5.3);
    u.uIntensity.value = (1.0 + near * 0.3 + this.startle * 0.35) * flick;
    this.light.intensity = (22 + near * 8 + this.startle * 14) * flick;
    this.halo.material.opacity = 0.25 + 0.12 * flick + near * 0.1;
    this.embers.material.emissiveIntensity = 1.2 + 0.6 * flick;

    this.sparkTimer -= dt;
    if (this.sparkTimer < 0) { this.spark(); this.sparkTimer = 0.05 + Math.random() * 0.15; }
    this.sparks.update(dt, camera, renderer);
  }
}
