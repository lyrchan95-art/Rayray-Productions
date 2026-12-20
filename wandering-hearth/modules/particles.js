// Lightweight GPU point-sprite particles (steam, sparks, dust). One draw call per system.
// CPU integrates; the vertex shader sizes sprites in world units so steam puffs keep scale.
import * as THREE from 'three';
import { optionalTexture } from './textures.js';

const VERT = /* glsl */`
  attribute float aSize; attribute float aAlpha; attribute float aRot; attribute vec3 aColor;
  uniform float uScale;
  varying float vAlpha; varying float vRot; varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale / max(0.05, -mv.z);
    vAlpha = aAlpha; vRot = aRot; vColor = aColor;
  }`;
const FRAG = /* glsl */`
  uniform sampler2D uMap; uniform vec3 uTint;
  varying float vAlpha; varying float vRot; varying vec3 vColor;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vRot), s = sin(vRot);
    p = mat2(c, -s, s, c) * p + 0.5;
    vec4 t = texture2D(uMap, p);
    float a = t.a * vAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(t.rgb * vColor * uTint, a);
    #include <colorspace_fragment>
  }`;

export function softSprite(kind = 'soft') {
  const S = 128; const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  if (kind === 'puff') {
    // a lumpy cloud made of overlapping soft blobs
    let seed = 3; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, d = r() * S * 0.22, rad = S * (0.12 + r() * 0.16);
      const x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    }
  } else {
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Particles {
  /**
   * opts: { count, map, blending, tint, texPath, gravity:[x,y,z], drag, grow }
   */
  constructor(parent, opts) {
    const n = this.n = opts.count;
    this.opts = { gravity: [0, 0, 0], drag: 0, wind: new THREE.Vector3(), ...opts };
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3);
    this.age = new Float32Array(n).fill(1e9); this.life = new Float32Array(n).fill(1);
    this.s0 = new Float32Array(n); this.s1 = new Float32Array(n);
    this.a0 = new Float32Array(n); this.rotV = new Float32Array(n);
    this.size = new Float32Array(n); this.alpha = new Float32Array(n); this.rot = new Float32Array(n);
    this.color = new Float32Array(n * 3).fill(1);
    this.cursor = 0;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aRot', new THREE.BufferAttribute(this.rot, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.color, 3).setUsage(THREE.DynamicDrawUsage));
    this.uniforms = {
      uMap: { value: opts.map || softSprite() },
      uTint: { value: new THREE.Color(opts.tint ?? 0xffffff) },
      uScale: { value: 400 },
    };
    if (opts.texPath) optionalTexture(opts.texPath, true, (t) => { this.uniforms.uMap.value = t; });
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms,
      transparent: true, depthWrite: false, blending: opts.blending ?? THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = opts.renderOrder ?? 2;
    parent.add(this.points);
  }

  emit(x, y, z, vx, vy, vz, { life = 2, size = 0.1, endSize = size, alpha = 1, color = null, spin = 0 } = {}) {
    const i = this.cursor; this.cursor = (this.cursor + 1) % this.n;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.age[i] = 0; this.life[i] = life; this.s0[i] = size; this.s1[i] = endSize; this.a0[i] = alpha;
    this.rot[i] = Math.random() * 6.28; this.rotV[i] = (Math.random() - 0.5) * spin;
    if (color) { this.color[i * 3] = color.r; this.color[i * 3 + 1] = color.g; this.color[i * 3 + 2] = color.b; }
  }

  update(dt, camera, renderer) {
    // world-unit sprite size -> pixels
    const h = renderer.domElement.height;
    this.uniforms.uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    const { gravity, drag, wind } = this.opts;
    const dk = Math.exp(-drag * dt);
    for (let i = 0; i < this.n; i++) {
      const L = this.life[i];
      if (L < 0) { this.alpha[i] = this.a0[i]; this.size[i] = this.s0[i]; continue; }   // persistent (clouds)
      const age = (this.age[i] += dt);
      if (age >= L) { this.alpha[i] = 0; this.size[i] = 0; continue; }
      const t = age / L; const j = i * 3;
      this.vel[j] = (this.vel[j] + gravity[0] * dt) * dk + wind.x * (1 - dk);
      this.vel[j + 1] = (this.vel[j + 1] + gravity[1] * dt) * dk + wind.y * (1 - dk);
      this.vel[j + 2] = (this.vel[j + 2] + gravity[2] * dt) * dk + wind.z * (1 - dk);
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * Math.sqrt(t);
      this.alpha[i] = this.a0[i] * Math.min(1, t * 8) * (1 - t) * (1 - t);
      this.rot[i] += this.rotV[i] * dt;
    }
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = a.aSize.needsUpdate = a.aAlpha.needsUpdate = a.aRot.needsUpdate = a.aColor.needsUpdate = true;
  }
}
