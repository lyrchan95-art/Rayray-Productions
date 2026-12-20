// Texture pipeline.
//
// Real art lives in /tex/{exterior,mech,interior,props,vfx}/<name>_{albedo,normal,roughness}.png.
// tex/manifest.json lists which files exist, so the browser never fires a wall of 404s.
// If the manifest is missing we probe each file instead.
//
// Missing maps fall back first to a procedural canvas texture drawn here (so the house still
// reads as patched iron, plaster and timber with zero art), then to the material's flat colour.
import * as THREE from 'three';

const SIZE = 512;
const loader = new THREE.TextureLoader();
let manifest = null;          // Set<string> of available relative paths, or null = unknown (probe)

export async function loadManifest(base = './tex/') {
  try {
    const res = await fetch(base + 'manifest.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const json = await res.json();
    manifest = new Set(json.files || []);
  } catch {
    manifest = null;
  }
}

function has(path) { return manifest === null ? true : manifest.has(path); }

function loadOptional(path, srgb) {
  return new Promise((resolve) => {
    if (!has(path)) return resolve(null);
    loader.load('./tex/' + path, (t) => {
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      resolve(t);
    }, undefined, () => resolve(null));
  });
}

function setupTex(t, repeat, anisotropy) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = anisotropy;
  return t;
}

/**
 * Build a MeshStandardMaterial from an albedo/normal/roughness triplet.
 * The material is returned at once with procedural (or flat) maps; real files swap in when loaded.
 *
 * spec: { cat, name, color, roughness, metalness, repeatMeters, proc, normalScale, emissive }
 *   proc: key of a procedural generator below, or null for flat colour.
 */
export function pbrMaterial(spec, anisotropy = 8) {
  const rep = 1 / (spec.repeatMeters || 2);
  const repeat = [rep, rep * (spec.aspect || 1)];
  const mat = new THREE.MeshStandardMaterial({
    color: spec.color ?? 0xffffff,
    roughness: spec.roughness ?? 0.8,
    metalness: spec.metalness ?? 0,
    emissive: spec.emissive ?? 0x000000,
  });
  if (spec.proc && GENERATORS[spec.proc]) {
    const { albedo, normal } = procedural(spec.proc);
    mat.map = setupTex(albedo, repeat, anisotropy);
    if (normal) {
      mat.normalMap = setupTex(normal, repeat, anisotropy);
      const ns = spec.normalScale ?? 1;
      mat.normalScale.set(ns, ns);
    }
  }
  if (spec.cat && spec.name) {
    const base = `${spec.cat}/${spec.name}`;
    Promise.all([
      loadOptional(base + '_albedo.png', true),
      loadOptional(base + '_normal.png', false),
      loadOptional(base + '_roughness.png', false),
    ]).then(([a, n, r]) => {
      if (a) { mat.map = setupTex(a, repeat, anisotropy); mat.color.set(0xffffff); }
      if (n) mat.normalMap = setupTex(n, repeat, anisotropy);
      if (r) { mat.roughnessMap = setupTex(r, repeat, anisotropy); mat.roughness = 1; }
      if (a || n || r) mat.needsUpdate = true;
    });
  }
  return mat;
}

/** Load a single optional texture (sprites, decals). Calls back only if the file exists. */
export function optionalTexture(path, srgb, cb) {
  loadOptional(path, srgb).then((t) => { if (t) cb(t); });
}

// ---------------------------------------------------------------- procedural fallbacks

const cache = new Map();
function procedural(key) {
  if (!cache.has(key)) {
    const out = GENERATORS[key]();
    const albedo = new THREE.CanvasTexture(out.albedo);
    albedo.colorSpace = THREE.SRGBColorSpace;
    const normal = out.height ? new THREE.CanvasTexture(heightToNormal(out.height, out.strength || 2.5)) : null;
    cache.set(key, { albedo, normal });
  }
  const c = cache.get(key);
  return { albedo: c.albedo.clone(), normal: c.normal ? c.normal.clone() : null };
}

function canvas(size = SIZE) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

// Deterministic PRNG so the house looks the same every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Tileable value noise on a period-p lattice.
function makeNoise(seed) {
  const r = rng(seed); const P = 256; const tbl = new Float32Array(P * P);
  for (let i = 0; i < tbl.length; i++) tbl[i] = r();
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (t) => t * t * (3 - 2 * t);
  return function noise(x, y, period) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = sm(x - xi), yf = sm(y - yi);
    const m = (v) => ((v % period) + period) % period;
    const g = (a, b) => tbl[(m(a) % P) * P + (m(b) % P)];
    return lerp(lerp(g(xi, yi), g(xi + 1, yi), xf), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), xf), yf);
  };
}
function fbm(noise, u, v, base, oct) {
  let a = 0, amp = 0.5, f = base;
  for (let i = 0; i < oct; i++) { a += amp * noise(u * f, v * f, f); f *= 2; amp *= 0.5; }
  return a;
}

// Fills a canvas per-pixel with fn(u, v) -> [r,g,b] (0..255) and optional height in fnH.
function paint(fn) {
  const c = canvas(); const ctx = c.getContext('2d');
  const img = ctx.createImageData(SIZE, SIZE);
  const h = canvas(); const hctx = h.getContext('2d'); const himg = hctx.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    const out = fn(x / SIZE, y / SIZE, x, y);
    img.data[i] = out[0]; img.data[i + 1] = out[1]; img.data[i + 2] = out[2]; img.data[i + 3] = 255;
    const hv = Math.max(0, Math.min(255, (out[3] ?? 0.5) * 255));
    himg.data[i] = himg.data[i + 1] = himg.data[i + 2] = hv; himg.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); hctx.putImageData(himg, 0, 0);
  return { albedo: c, height: h };
}

function heightToNormal(hc, strength) {
  const src = hc.getContext('2d').getImageData(0, 0, SIZE, SIZE).data;
  const c = canvas(); const ctx = c.getContext('2d'); const img = ctx.createImageData(SIZE, SIZE);
  const H = (x, y) => src[(((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)) * 4] / 255;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
    const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1);
    const i = (y * SIZE + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255;
    img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255;
    img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const clamp255 = (v) => Math.max(0, Math.min(255, v));
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Patched iron hull: random riveted plates in grey, slate-blue, copper and rust.
function genPatchwork(tint = 1, seed = 7) {
  const r = rng(seed); const n = makeNoise(seed + 1);
  // Build a plate layout on a 8x8 cell grid by greedy rectangle packing (tileable).
  const G = 8; const owner = new Int32Array(G * G).fill(-1); const plates = [];
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    if (owner[gy * G + gx] >= 0) continue;
    let w = 1 + Math.floor(r() * 3), h = 1 + Math.floor(r() * 3);
    w = Math.min(w, G - gx); h = Math.min(h, G - gy);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (owner[(gy + yy) * G + gx + xx] >= 0) { w = Math.min(w, xx || 1); }
    for (let yy = 0; yy < h; yy++) { let ok = true; for (let xx = 0; xx < w; xx++) if (owner[(gy + yy) * G + gx + xx] >= 0) ok = false; if (!ok) { h = yy || 1; break; } }
    const id = plates.length;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) owner[(gy + yy) * G + gx + xx] = id;
    const palette = [[120, 116, 110], [96, 104, 116], [134, 100, 74], [112, 84, 62], [148, 140, 126], [84, 92, 104], [126, 120, 98]];
    plates.push({ x0: gx / G, y0: gy / G, x1: (gx + w) / G, y1: (gy + h) / G, col: palette[Math.floor(r() * palette.length)], rust: r() });
  }
  return paint((u, v) => {
    const gx = Math.min(G - 1, Math.floor(u * G)), gy = Math.min(G - 1, Math.floor(v * G));
    const p = plates[owner[gy * G + gx]];
    const ex = Math.min(u - p.x0, p.x1 - u), ey = Math.min(v - p.y0, p.y1 - v);
    const edge = Math.min(ex, ey);
    const grime = fbm(n, u, v, 8, 5);
    let col = p.col.map((c) => c * (0.75 + grime * 0.5) * tint);
    // rust bloom concentrated toward plate edges
    const rust = Math.max(0, (p.rust * 0.9 + fbm(n, u + 3.1, v + 1.7, 16, 4) - 0.95) * 3) + Math.max(0, 0.02 - edge) * 25;
    col = mix3(col, [150, 74, 34], Math.min(1, rust * 0.8));
    let hgt = 0.6 + grime * 0.1;
    if (edge < 0.006) { col = col.map((c) => c * 0.45); hgt = 0.25; }
    // rivets along each plate's border
    const rv = 0.018;
    const along = (t, len) => { const k = Math.max(2, Math.round(len / 0.04)); const s = len / k; return Math.abs(((t + s / 2) % s) - s / 2); };
    const nearX = Math.abs(ex - rv) < 0.007 && along(v - p.y0, p.y1 - p.y0) < 0.007;
    const nearY = Math.abs(ey - rv) < 0.007 && along(u - p.x0, p.x1 - p.x0) < 0.007;
    if (nearX || nearY) { col = col.map((c) => c * 1.25); hgt = 0.95; }
    return [clamp255(col[0]), clamp255(col[1]), clamp255(col[2]), hgt];
  });
}

const GENERATORS = {
  patchwork: () => ({ ...genPatchwork(1, 7), strength: 3 }),
  patchworkDark: () => ({ ...genPatchwork(0.62, 19), strength: 3 }),
  planks: () => {
    const n = makeNoise(3); const r = rng(4); const rows = 8; const shade = Array.from({ length: rows }, () => 0.75 + r() * 0.4);
    return { ...paint((u, v) => {
      const row = Math.floor(v * rows); const fv = v * rows - row;
      const grain = fbm(n, u * 1, v * 24, 4, 4);
      const knot = Math.max(0, 1 - Math.hypot((u * 3 + row * 0.37) % 1 - 0.5, (fv - 0.5) * 0.4) * 12);
      let c = [112, 92, 72].map((x) => x * shade[row] * (0.7 + grain * 0.6) * (1 - knot * 0.5));
      let h = 0.6 + grain * 0.2;
      if (fv < 0.04 || fv > 0.96) { c = c.map((x) => x * 0.35); h = 0.2; }
      return [clamp255(c[0]), clamp255(c[1]), clamp255(c[2]), h];
    }), strength: 2 };
  },
  floor: () => {
    const n = makeNoise(5); const r = rng(6); const rows = 6; const off = Array.from({ length: rows }, () => r()); const shade = Array.from({ length: rows * 4 }, () => 0.7 + r() * 0.5);
    return { ...paint((u, v) => {
      const row = Math.floor(v * rows); const fv = v * rows - row;
      const seg = Math.floor(((u + off[row]) % 1) * 2); const fu = (((u + off[row]) % 1) * 2) % 1;
      const grain = fbm(n, u * 2, v * 30, 4, 4);
      let c = [150, 92, 50].map((x) => x * shade[row * 2 + seg] * (0.65 + grain * 0.6));
      let h = 0.6 + grain * 0.15;
      if (fv < 0.03 || fv > 0.97 || fu < 0.006 || fu > 0.994) { c = c.map((x) => x * 0.3); h = 0.15; }
      return [clamp255(c[0]), clamp255(c[1]), clamp255(c[2]), h];
    }), strength: 2 };
  },
  plaster: () => {
    const n = makeNoise(8);
    return { ...paint((u, v) => {
      const base = fbm(n, u, v, 4, 6);
      const crack = (Math.abs(fbm(n, u + 9, v + 4, 5, 4) - 0.5) < 0.0035 && fbm(n, u + 1, v + 3, 2, 2) > 0.52) ? 0.78 : 1;
      const stain = Math.max(0, fbm(n, u + 2, v + 7, 3, 3) - 0.55) * 1.6;
      const c = mix3([226, 210, 176], [170, 140, 96], stain).map((x) => x * (0.86 + base * 0.22) * crack);
      return [clamp255(c[0]), clamp255(c[1]), clamp255(c[2]), base * 0.6 + (crack < 1 ? 0 : 0.3)];
    }), strength: 1.5 };
  },
  stone: () => {
    const n = makeNoise(10); const r = rng(11); const rows = 5; const off = Array.from({ length: rows }, () => r());
    const tone = Array.from({ length: 40 }, () => 0.7 + r() * 0.5);
    return { ...paint((u, v) => {
      const row = Math.floor(v * rows); const fv = v * rows - row;
      const cols = 3; const uu = (u + off[row]) % 1; const col = Math.floor(uu * cols); const fu = uu * cols - col;
      const g = fbm(n, u, v, 8, 5);
      let c = [86, 74, 66].map((x) => x * tone[row * cols + col] * (0.65 + g * 0.7));
      let h = 0.65 + g * 0.3;
      const m = Math.min(fv, 1 - fv, fu * 0.6, (1 - fu) * 0.6);
      if (m < 0.035) { c = [38, 32, 28]; h = 0.1 + m * 4; }
      return [clamp255(c[0]), clamp255(c[1]), clamp255(c[2]), h];
    }), strength: 3.5 };
  },
  iron: () => {
    const n = makeNoise(12);
    return { ...paint((u, v) => {
      const g = fbm(n, u, v, 16, 5);
      const c = [44, 42, 40].map((x) => x * (0.7 + g * 0.6));
      return [clamp255(c[0]), clamp255(c[1]), clamp255(c[2]), g];
    }), strength: 2 };
  },
  joint: () => {
    const n = makeNoise(14);
    return { ...paint((u, v) => {
      const g = fbm(n, u, v, 4, 6); const s = fbm(n, u * 0.5, v * 4, 4, 3);
      const c = mix3([58, 54, 50], [96, 70, 48], Math.max(0, s - 0.5) * 2).map((x) => x * (0.7 + g * 0.6));
      return [clamp255(c[0]), clamp255(c[1]), clamp255(c[2]), g];
    }), strength: 2 };
  },
  brass: () => {
    const n = makeNoise(16);
    return { ...paint((u, v) => {
      const g = fbm(n, u, v, 8, 5);
      const c = mix3([196, 150, 78], [92, 110, 72], Math.max(0, g - 0.62) * 3).map((x) => x * (0.8 + g * 0.35));
      return [clamp255(c[0]), clamp255(c[1]), clamp255(c[2]), g];
    }), strength: 1 };
  },
  rug: () => {
    const n = makeNoise(18);
    return { ...paint((u, v) => {
      const du = Math.abs(u - 0.5), dv = Math.abs(v - 0.5); const d = Math.max(du, dv);
      const diamond = (du + dv) % 0.12 < 0.05;
      let c = [130, 34, 30];
      if (d > 0.44) c = [60, 26, 22]; else if (d > 0.4) c = [196, 150, 82]; else if (diamond) c = [40, 52, 86];
      if (du + dv < 0.16) c = [200, 160, 90];
      const f = 0.8 + fbm(n, u, v, 32, 3) * 0.4;
      return [clamp255(c[0] * f), clamp255(c[1] * f), clamp255(c[2] * f), f * 0.5];
    }), strength: 1.5 };
  },
  quilt: () => {
    const r = rng(20); const n = makeNoise(21); const pal = [[168, 62, 50], [214, 196, 160], [86, 112, 82], [190, 132, 66], [72, 84, 120]];
    const cells = Array.from({ length: 64 }, () => pal[Math.floor(r() * pal.length)]);
    return { ...paint((u, v) => {
      const gx = Math.floor(u * 8), gy = Math.floor(v * 8); const fu = u * 8 - gx, fv = v * 8 - gy;
      let c = cells[gy * 8 + gx];
      const stitch = (fu < 0.04 || fu > 0.96 || fv < 0.04 || fv > 0.96);
      const f = 0.8 + fbm(n, u, v, 32, 3) * 0.3;
      if (stitch) c = c.map((x) => x * 0.6);
      return [clamp255(c[0] * f), clamp255(c[1] * f), clamp255(c[2] * f), stitch ? 0.2 : 0.7];
    }), strength: 2 };
  },
  paint: () => {
    // Weathered painted cabinetry (sage green with chipped wood showing through)
    const n = makeNoise(22);
    return { ...paint((u, v) => {
      const g = fbm(n, u, v, 6, 5); const chip = fbm(n, u + 5, v + 2, 10, 4) > 0.62;
      const c = chip ? [104, 76, 52] : [92, 118, 88].map((x) => x * (0.8 + g * 0.35));
      return [clamp255(c[0]), clamp255(c[1]), clamp255(c[2]), chip ? 0.3 : 0.7];
    }), strength: 2 };
  },
};
