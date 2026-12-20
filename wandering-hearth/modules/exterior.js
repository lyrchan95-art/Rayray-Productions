// 8. Exterior backdrop: low-poly faceted hills on recycling chunks that scroll past at the
// castle's walking speed, a gradient sky dome, a distant mountain ring, drifting clouds and
// low valley mist, plus each era's landmarks (standing stones, keeps, windmills, factories,
// floating lanterns). Exponential fog blends the land into the sky.
import * as THREE from 'three';
import { WORLD } from './config.js';
import { Particles, softSprite } from './particles.js';

// ---------------------------------------------------------------- terrain height
function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z); let xf = x - xi, zf = z - zi;
  xf = xf * xf * (3 - 2 * xf); zf = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return a + (b - a) * xf + (c - a) * zf + (a - b - c + d) * xf * zf;
}
function fbm(x, z, o = 5) { let a = 0, w = 0.5, f = 1; for (let i = 0; i < o; i++) { a += w * vnoise(x * f, z * f); f *= 2.02; w *= 0.5; } return a; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function terrainHeight(x, z) {
  const ax = Math.abs(x);
  const valley = sstep(WORLD.pathHalfWidth, WORLD.pathHalfWidth + 220, ax);
  const hills = fbm(x * 0.0035 + 11, z * 0.0035) * 120 + Math.pow(fbm(x * 0.0012, z * 0.0012 + 7, 3), 2) * 260;
  const floor = (fbm(x * 0.02, z * 0.02, 2) - 0.5) * 1.2 * (1 - sstep(0, WORLD.pathHalfWidth, ax)) + valley * 2;
  return floor + valley * (hills - 30);
}

// x samples dense near the path, sparse toward the far hills
const XS = (() => {
  const xs = [0]; let x = 0, step = 14;
  while (x < WORLD.chunkWidth / 2) { x += step; xs.push(x); step *= 1.09; }
  return [...xs.slice(1).reverse().map((v) => -v), ...xs];
})();
const ZSEG = 22;

const SKY_VERT = /* glsl */`varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`;
const SKY_FRAG = /* glsl */`
  uniform vec3 uTop, uHorizon, uBottom, uSun, uSunColor, uMist; uniform float uStars, uMistAmt, uTime;
  varying vec3 vDir;
  float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
  void main(){
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = h > 0.0 ? mix(uHorizon, uTop, pow(smoothstep(0.0, 0.65, h), 0.7)) : mix(uHorizon, uBottom, smoothstep(0.0, -0.25, h));
    float s = max(dot(d, uSun), 0.0);
    col += uSunColor * (pow(s, 900.0) * 6.0 + pow(s, 24.0) * 0.35 + pow(s, 4.0) * 0.12);
    if (uStars > 0.0 && h > 0.0) {
      vec3 g = floor(d * 420.0); float r = hash(g);
      float tw = 0.6 + 0.4 * sin(uTime * 2.0 + r * 60.0);
      col += vec3(step(0.9975, r) * tw * uStars * smoothstep(0.0, 0.3, h));
      // a faint aurora ribbon for the lantern age
      float band = exp(-pow((h - 0.35 - 0.06 * sin(d.x * 6.0 + uTime * 0.1)) * 9.0, 2.0));
      col += vec3(0.1, 0.55, 0.45) * band * uStars * 0.35 * (0.6 + 0.4 * sin(d.z * 9.0 + uTime * 0.3));
    }
    col = mix(col, uMist, uMistAmt * (1.0 - abs(h) * 0.5));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

export class Exterior {
  constructor(scene, M, rig) {
    this.scene = scene; this.rig = rig; this.M = M;
    this.scroll = new THREE.Group(); scene.add(this.scroll);
    this.era = null;

    // Sky dome
    this.skyU = {
      uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() },
      uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() }, uStars: { value: 0 },
      uMist: { value: new THREE.Color() }, uMistAmt: { value: 0 }, uTime: { value: 0 },
    };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(3800, 48, 24),
      new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false }));
    sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

    // Terrain chunks
    this.landMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
    this.chunks = [];
    for (let i = 0; i < WORLD.chunkCount; i++) {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.landMat);
      mesh.receiveShadow = true; mesh.frustumCulled = false;
      this.scroll.add(mesh);
      this.chunks.push({ mesh, index: -999 });
    }

    // Distant mountain ring (doesn't scroll: it's effectively at infinity)
    this.mountainMat = new THREE.MeshBasicMaterial({ color: 0x7c7f98, fog: false });
    const mg = [];
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2 + hash2(i, 3) * 0.08;
      const r = 2600 + hash2(i, 5) * 600; const h = 180 + hash2(i, 9) * 420; const w = 260 + hash2(i, 1) * 380;
      const g = new THREE.ConeGeometry(w, h, 5 + Math.floor(hash2(i, 2) * 3), 1);
      g.translate(Math.cos(a) * r, h / 2 - 60, Math.sin(a) * r);
      mg.push(g);
    }
    this.mountains = new THREE.Mesh(mergeGeos(mg), this.mountainMat);
    this.mountains.renderOrder = -9; this.mountains.frustumCulled = false; scene.add(this.mountains);

    // Clouds + valley mist (persistent sprites recycled ahead of the castle)
    this.clouds = new Particles(this.scroll, { count: 70, map: softSprite('puff'), tint: 0xffffff, texPath: 'vfx/steam_albedo.png', renderOrder: 1 });
    for (let i = 0; i < 70; i++) this.placeCloud(i, -2800 + Math.random() * 3200 - 0);
    this.mist = new Particles(this.scroll, { count: 60, map: softSprite('puff'), tint: 0xffffff, renderOrder: 1 });
    for (let i = 0; i < 60; i++) this.placeMist(i, -1400 + Math.random() * 1700);

    this.buildLandmarkKinds();
  }

  placeCloud(i, zLocal) {
    const c = this.clouds; const big = Math.random() < 0.7;
    const x = (Math.random() - 0.5) * 3600, y = big ? 260 + Math.random() * 380 : 120 + Math.random() * 100;
    c.emit(x, y, zLocal - this.rig.distance, 0, 0, 0, { life: -1, size: big ? 260 + Math.random() * 300 : 120, alpha: 0.6, spin: 0 });
  }
  placeMist(i, zLocal) {
    const m = this.mist; const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (20 + Math.random() * 300);
    m.emit(x, 4 + Math.random() * 10, zLocal - this.rig.distance, 0, 0, 0, { life: -1, size: 60 + Math.random() * 90, alpha: 0.45, spin: 0 });
  }

  // ---------------------------------------------------------------- landmarks
  buildLandmarkKinds() {
    const M = this.M; const K = WORLD.chunkCount;
    const stone = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 1, flatShading: true });
    const keep = new THREE.MeshStandardMaterial({ color: 0xb0a48e, roughness: 1, flatShading: true });
    const roofRed = new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.9, flatShading: true });
    const pennant = new THREE.MeshStandardMaterial({ color: 0xc23a30, roughness: 0.9, side: THREE.DoubleSide });
    const millWhite = new THREE.MeshStandardMaterial({ color: 0xe2d8c4, roughness: 0.9, flatShading: true });
    const sailCloth = new THREE.MeshStandardMaterial({ color: 0xf2eadc, roughness: 1, side: THREE.DoubleSide });
    const brick = new THREE.MeshStandardMaterial({ color: 0x6a3a2c, roughness: 1, flatShading: true });
    const soot = new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 1, flatShading: true });
    const glowWin = new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffb050, emissiveIntensity: 2.2 });
    const lantern = new THREE.MeshStandardMaterial({ color: 0x331a08, emissive: 0xffa040, emissiveIntensity: 4 });
    const spire = new THREE.MeshStandardMaterial({ color: 0x2a3040, roughness: 0.6, metalness: 0.4, flatShading: true });
    this.treeMat = new THREE.MeshStandardMaterial({ color: 0x3f6b2e, roughness: 1, flatShading: true });
    const trunk = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 });

    const mtx = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) =>
      new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const cone4 = new THREE.ConeGeometry(0.75, 1, 4); cone4.rotateY(Math.PI / 4); cone4.translate(0, 0.5, 0);
    const cone = new THREE.ConeGeometry(1, 1, 7); cone.translate(0, 0.5, 0);
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 10); cyl.translate(0, 0.5, 0);
    const taper = new THREE.CylinderGeometry(0.7, 1, 1, 8); taper.translate(0, 0.5, 0);
    const ico = new THREE.IcosahedronGeometry(1, 0);
    const plane = new THREE.PlaneGeometry(1, 1); plane.translate(0.5, 0, 0);
    const prism = new THREE.CylinderGeometry(0.0, 0.75, 1, 3); prism.rotateZ(Math.PI / 2); prism.rotateY(Math.PI / 2);
    const prismG = new THREE.BufferGeometry().copy(new THREE.CylinderGeometry(0.72, 0.72, 1, 3)); prismG.rotateZ(Math.PI / 2); prismG.translate(0, 0.36, 0);

    const circle = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; circle.push(mtx(Math.cos(a) * 14, -1, Math.sin(a) * 14, 2.2, 6 + (i % 3), 1.3, -a)); }
    const lintels = []; for (let i = 0; i < 10; i += 2) { const a = ((i + 0.5) / 10) * Math.PI * 2; lintels.push(mtx(Math.cos(a) * 14, 5.6, Math.sin(a) * 14, 1.6, 1.2, 9.5, -a)); }
    const cottage = (mat, roof, extra = []) => [
      { geo: box, mat, locals: [mtx(0, -0.5, 0, 9, 5.5, 6)] },
      { geo: prismG, mat: roof, locals: [mtx(0, 5, 0, 9.4, 4, 7.6)] }, ...extra];

    // Each kind: parts, perChunk, |x| range. Parts' local matrices are instanced per placement.
    this.kinds = {
      stones: [
        { name: 'circle', perChunk: 1, xr: [110, 420], scale: [0.9, 1.3], parts: [{ geo: box, mat: stone, locals: circle }, { geo: box, mat: stone, locals: lintels }] },
        { name: 'menhir', perChunk: 5, xr: [80, 700], scale: [0.8, 1.8], parts: [{ geo: box, mat: stone, locals: [mtx(0, -1, 0, 2.4, 9, 1.6, 0, 0.05, 0.08)] }] },
        { name: 'pine', perChunk: 50, xr: [80, 900], scale: [0.8, 1.6], tree: true, parts: [{ geo: cone, mat: this.treeMat, locals: [mtx(0, 3, 0, 4, 16, 4)] }, { geo: cyl, mat: trunk, locals: [mtx(0, 0, 0, 0.6, 4, 0.6)] }] },
      ],
      banners: [
        { name: 'keep', perChunk: 1, xr: [180, 520], scale: [0.9, 1.4], parts: [
          { geo: box, mat: keep, locals: [mtx(0, -1, 0, 16, 30, 16), mtx(14, -1, 8, 7, 18, 7), mtx(-12, -1, -9, 8, 14, 20)] },
          { geo: box, mat: keep, locals: [-6, -2, 2, 6].flatMap((o) => [mtx(o, 29, -8, 2.4, 3, 2), mtx(o, 29, 8, 2.4, 3, 2), mtx(-8, 29, o, 2, 3, 2.4), mtx(8, 29, o, 2, 3, 2.4)]) },
          { geo: cone, mat: roofRed, locals: [mtx(14, 17, 8, 5, 9, 5)] },
          { geo: plane, mat: pennant, locals: [mtx(14, 27, 8, 6, 2.2, 1)], wave: true },
        ] },
        { name: 'cottage', perChunk: 4, xr: [90, 500], scale: [0.9, 1.2], parts: cottage(keep, roofRed) },
        { name: 'oak', perChunk: 45, xr: [80, 900], scale: [0.8, 1.5], tree: true, parts: [{ geo: ico, mat: this.treeMat, locals: [mtx(0, 9, 0, 6, 5.5, 6)] }, { geo: cyl, mat: trunk, locals: [mtx(0, 0, 0, 0.8, 6, 0.8)] }] },
      ],
      mills: [
        { name: 'windmill', perChunk: 2, xr: [100, 500], scale: [0.9, 1.3], parts: [
          { geo: taper, mat: millWhite, locals: [mtx(0, -1, 0, 4.5, 18, 4.5)] },
          { geo: cone, mat: roofRed, locals: [mtx(0, 16.5, 0, 3.6, 5, 3.6)] },
          { geo: box, mat: sailCloth, locals: [mtx(0, -0.5, 0, 0.3, 11, 2.6), mtx(0, -0.5, 0, 0.3, 11, 2.6, 0, Math.PI / 2), mtx(0, -0.5, 0, 0.3, 11, 2.6, 0, Math.PI), mtx(0, -0.5, 0, 0.3, 11, 2.6, 0, -Math.PI / 2)],
            pivot: new THREE.Vector3(0, 16, 0), spin: 0.9 },
        ] },
        { name: 'cottage', perChunk: 4, xr: [90, 520], scale: [0.9, 1.2], parts: cottage(millWhite, roofRed) },
        { name: 'poplar', perChunk: 45, xr: [80, 900], scale: [0.8, 1.4], tree: true, parts: [{ geo: ico, mat: this.treeMat, locals: [mtx(0, 10, 0, 2.6, 9, 2.6)] }, { geo: cyl, mat: trunk, locals: [mtx(0, 0, 0, 0.5, 3, 0.5)] }] },
      ],
      steam: [
        { name: 'factory', perChunk: 1, xr: [160, 480], scale: [0.9, 1.3], parts: [
          { geo: box, mat: brick, locals: [mtx(0, -1, 0, 34, 14, 20), mtx(26, -1, 4, 16, 20, 14)] },
          { geo: prismG, mat: soot, locals: [-12, -4, 4, 12].map((o) => mtx(o, 13, 0, 7, 4, 20)) },
          { geo: cyl, mat: brick, locals: [mtx(-14, 0, 12, 1.6, 40, 1.6), mtx(-6, 0, 12, 1.4, 34, 1.4), mtx(30, 0, -6, 1.8, 46, 1.8)] },
          { geo: box, mat: glowWin, locals: [-12, -6, 0, 6, 12].map((o) => mtx(o, 4, 10.05, 2.4, 4, 0.1)) },
        ] },
        { name: 'viaduct', perChunk: 1, xr: [240, 240], fixedSide: 1, fullLength: true, scale: [1, 1], parts: [
          { geo: box, mat: brick, locals: Array.from({ length: 9 }, (_, i) => mtx(0, -6, -130 + i * 32.5, 5, 30, 8)) },
          { geo: box, mat: brick, locals: [mtx(0, 23, 0, 7, 3.5, 260)] },
        ] },
        { name: 'snag', perChunk: 22, xr: [80, 900], scale: [0.7, 1.2], tree: true, parts: [{ geo: cone, mat: this.treeMat, locals: [mtx(0, 2, 0, 3, 10, 3)] }, { geo: cyl, mat: trunk, locals: [mtx(0, 0, 0, 0.5, 3, 0.5)] }] },
      ],
      lanterns: [
        { name: 'spire', perChunk: 2, xr: [150, 600], scale: [0.8, 1.5], parts: [
          { geo: taper, mat: spire, locals: [mtx(0, -1, 0, 3, 46, 3)] },
          { geo: ico, mat: lantern, locals: [mtx(0, 47, 0, 2.6, 3.4, 2.6)] },
        ] },
        { name: 'cottage', perChunk: 3, xr: [90, 500], scale: [0.9, 1.2], parts: cottage(spire, soot, [{ geo: box, mat: glowWin, locals: [mtx(-2.5, 1.2, 3.02, 1.6, 1.6, 0.1), mtx(2.5, 1.2, 3.02, 1.6, 1.6, 0.1)] }]) },
        { name: 'floater', perChunk: 26, xr: [40, 700], scale: [0.6, 1.4], float: true, parts: [{ geo: ico, mat: lantern, locals: [mtx(0, 0, 0, 0.9, 1.3, 0.9)] }] },
        { name: 'pine', perChunk: 40, xr: [80, 900], scale: [0.8, 1.6], tree: true, parts: [{ geo: cone, mat: this.treeMat, locals: [mtx(0, 3, 0, 4, 16, 4)] }, { geo: cyl, mat: trunk, locals: [mtx(0, 0, 0, 0.6, 4, 0.6)] }] },
      ],
    };

    // Create InstancedMeshes: one per (era, kind, part)
    for (const era of Object.keys(this.kinds)) for (const kind of this.kinds[era]) {
      kind.placements = new Array(K * kind.perChunk).fill(null);
      for (const part of kind.parts) {
        const count = K * kind.perChunk * part.locals.length;
        part.mesh = new THREE.InstancedMesh(part.geo, part.mat, count);
        part.mesh.castShadow = false; part.mesh.receiveShadow = true;
        part.mesh.frustumCulled = false; part.mesh.visible = false;
        part.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.scroll.add(part.mesh);
      }
    }
  }

  placeKindsForChunk(slot, index) {
    if (!this.era) return;
    const kinds = this.kinds[this.era.key];
    const zBase = -index * WORLD.chunkLength;
    const tmp = new THREE.Matrix4();
    for (let k = 0; k < kinds.length; k++) {
      const kind = kinds[k];
      for (let j = 0; j < kind.perChunk; j++) {
        const s = index * 131 + k * 17 + j * 3.1;
        const side = kind.fixedSide ?? (hash2(s, 1) < 0.5 ? -1 : 1);
        const ax = kind.xr[0] + (kind.xr[1] - kind.xr[0]) * Math.pow(hash2(s, 2), 1.4);
        const x = side * ax;
        const z = zBase - (kind.fullLength ? WORLD.chunkLength / 2 : hash2(s, 3) * WORLD.chunkLength);
        const sc = kind.scale[0] + (kind.scale[1] - kind.scale[0]) * hash2(s, 4);
        let y = terrainHeight(x, z);
        if (kind.float) y += 18 + hash2(s, 6) * 50;
        const ry = kind.fullLength ? 0 : (kind.name === 'windmill' ? (side > 0 ? Math.PI : 0) : hash2(s, 5) * Math.PI * 2);
        const base = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sc, sc, sc));
        const pi = slot * kind.perChunk + j;
        kind.placements[pi] = { base, phase: hash2(s, 7) * 6.28, y };
        for (const part of kind.parts) {
          for (let l = 0; l < part.locals.length; l++) {
            tmp.multiplyMatrices(base, part.locals[l]);
            part.mesh.setMatrixAt(pi * part.locals.length + l, tmp);
          }
          part.mesh.instanceMatrix.needsUpdate = true;
        }
      }
    }
  }

  buildChunk(slot, index) {
    const c = this.chunks[slot]; c.index = index;
    const L = WORLD.chunkLength; const z0 = -index * L;
    const nx = XS.length; const pos = []; const col = [];
    const H = (x, z) => terrainHeight(x, z);
    const pal = this.era.land.map((h) => new THREE.Color(h));
    const tmp = new THREE.Color();
    const colorFor = (y, x, z) => {
      const t = THREE.MathUtils.clamp(y / 160, 0, 1);
      tmp.copy(pal[0]).lerp(pal[1], Math.min(1, t * 2.2)).lerp(pal[2], Math.max(0, t - 0.5) * 1.6);
      const v = 0.86 + hash2(Math.floor(x / 9), Math.floor(z / 9)) * 0.22; tmp.multiplyScalar(v);
      return tmp;
    };
    for (let j = 0; j < ZSEG; j++) for (let i = 0; i < nx - 1; i++) {
      const xa = XS[i], xb = XS[i + 1];
      const za = z0 - (j / ZSEG) * L, zb = z0 - ((j + 1) / ZSEG) * L;
      const quad = [[xa, za], [xb, za], [xb, zb], [xa, za], [xb, zb], [xa, zb]];
      for (let tri = 0; tri < 2; tri++) {
        const pts = quad.slice(tri * 3, tri * 3 + 3).map(([x, z]) => [x, H(x, z), z]);
        const cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
        const cc = colorFor(cy, pts[0][0], pts[0][2]);
        for (const p of pts) { pos.push(p[0], p[1], p[2]); col.push(cc.r, cc.g, cc.b); }
      }
    }
    const g = c.mesh.geometry;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    this.placeKindsForChunk(slot, index);
  }

  /** Swap the landmark set + land palette (called at the peak of the time-mist). */
  setEra(era) {
    if (this.era) for (const kind of this.kinds[this.era.key]) for (const p of kind.parts) p.mesh.visible = false;
    this.era = era;
    for (const kind of this.kinds[era.key]) for (const p of kind.parts) p.mesh.visible = true;
    this.treeMat.color.set(era.tree);
    for (let s = 0; s < this.chunks.length; s++) if (this.chunks[s].index > -999) this.buildChunk(s, this.chunks[s].index);
  }

  /** Visual params blended by the lights/era controller. */
  applySky(p, mistAmt, mistColor, sunDir) {
    const u = this.skyU;
    u.uTop.value.copy(p.skyTop); u.uHorizon.value.copy(p.skyHorizon); u.uBottom.value.copy(p.skyBottom);
    u.uSunColor.value.copy(p.sunColor); u.uStars.value = p.stars; u.uSun.value.copy(sunDir);
    u.uMist.value.copy(mistColor); u.uMistAmt.value = mistAmt;
    this.mountainMat.color.copy(p.mountains).lerp(p.skyHorizon, 0.45).lerp(mistColor, mistAmt);
    this.clouds.uniforms.uTint.value.copy(p.sunColor).lerp(new THREE.Color(1, 1, 1), 0.5).multiplyScalar(p.stars > 0.5 ? 0.25 : 1);
    this.mist.uniforms.uTint.value.copy(p.fogColor).lerp(new THREE.Color(1, 1, 1), 0.4);
  }

  update(dt, t, camera, renderer) {
    const dist = this.rig.distance;
    this.scroll.position.z = dist;
    this.skyU.uTime.value = t;
    // Recycle chunks: we need indices from just behind the castle to far ahead.
    const first = Math.floor((dist - 300) / WORLD.chunkLength);
    const needed = new Set(); for (let i = 0; i < WORLD.chunkCount; i++) needed.add(first + i);
    const free = this.chunks.map((c, s) => (needed.has(c.index) ? -1 : s)).filter((s) => s >= 0);
    for (const idx of needed) {
      if (this.chunks.some((c) => c.index === idx)) continue;
      const s = free.shift(); if (s === undefined) break;
      this.buildChunk(s, idx);
    }
    // Animated landmark parts (windmill sails, pennants, floating lanterns)
    const tmp = new THREE.Matrix4(), rot = new THREE.Matrix4(), tr = new THREE.Matrix4(), tri = new THREE.Matrix4();
    for (const kind of this.kinds[this.era.key]) {
      for (const part of kind.parts) {
        if (!part.spin && !part.wave && !kind.float) continue;
        for (let pi = 0; pi < kind.placements.length; pi++) {
          const pl = kind.placements[pi]; if (!pl) continue;
          for (let l = 0; l < part.locals.length; l++) {
            if (part.spin) {
              tr.makeTranslation(part.pivot.x, part.pivot.y, part.pivot.z); tri.makeTranslation(0, 0, 0);
              rot.makeRotationX(t * part.spin + pl.phase);
              tmp.copy(pl.base).multiply(tr).multiply(rot).multiply(part.locals[l]);
            } else if (part.wave) {
              rot.makeRotationY(Math.sin(t * 3 + pl.phase) * 0.35);
              tmp.copy(pl.base).multiply(part.locals[l]).multiply(rot);
            } else {
              tmp.copy(pl.base); tmp.elements[13] += Math.sin(t * 0.6 + pl.phase) * 2.5;
              tmp.multiply(part.locals[l]);
            }
            part.mesh.setMatrixAt(pi * part.locals.length + l, tmp);
          }
        }
        part.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    // Recycle clouds/mist that fell behind
    const back = -dist + 700;
    for (const [sys, place, ahead] of [[this.clouds, (i, z) => this.placeCloud(i, z), 3000], [this.mist, (i, z) => this.placeMist(i, z), 1500]]) {
      for (let i = 0; i < sys.n; i++) {
        if (sys.pos[i * 3 + 2] > back) { sys.cursor = i; place(i, -ahead - Math.random() * 300); }
      }
      sys.update(dt, camera, renderer);
    }
  }
}

function mergeGeos(geos) {
  let n = 0; for (const g of geos) n += g.index ? g.index.count : g.attributes.position.count;
  const pos = new Float32Array(n * 3); let o = 0;
  for (const g0 of geos) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.set(g.attributes.position.array, o); o += g.attributes.position.array.length;
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return out;
}
