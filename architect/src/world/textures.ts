import * as THREE from 'three'
import { fbm, rng, vnoise, worley } from './noise'

export interface Maps { map: THREE.Texture; normalMap: THREE.Texture; orm: THREE.Texture }
type Px = { h: number; r: number; g: number; b: number; rough: number }

let ANISO = 8
export const setAniso = (n: number) => { ANISO = n }
function tex(data: Uint8ClampedArray, n: number, srgb: boolean) {
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true; t.anisotropy = ANISO
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}
/** Evaluates a surface once per texel, then derives the normal and the cavity (AO) from its height. */
function bake(n: number, strength: number, f: (u: number, v: number, p: Px) => void): Maps {
  const H = new Float32Array(n * n), col = new Uint8ClampedArray(n * n * 4), nor = new Uint8ClampedArray(n * n * 4), orm = new Uint8ClampedArray(n * n * 4)
  const p: Px = { h: 0, r: 0, g: 0, b: 0, rough: 0 }
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    f(x / n, y / n, p); H[i] = p.h
    col[i * 4] = p.r * 255; col[i * 4 + 1] = p.g * 255; col[i * 4 + 2] = p.b * 255; col[i * 4 + 3] = 255
    orm[i * 4 + 1] = p.rough * 255; orm[i * 4 + 3] = 255
  }
  const k = Math.max(2, n >> 7), at = (x: number, y: number) => H[((y + n) % n) * n + ((x + n) % n)]
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength * n / 512, dy = (at(x, y - 1) - at(x, y + 1)) * strength * n / 512
    const l = 1 / Math.hypot(dx, dy, 1)
    nor[i * 4] = (dx * l * 0.5 + 0.5) * 255; nor[i * 4 + 1] = (dy * l * 0.5 + 0.5) * 255; nor[i * 4 + 2] = (l * 0.5 + 0.5) * 255; nor[i * 4 + 3] = 255
    const cav = (at(x - k, y) + at(x + k, y) + at(x, y - k) + at(x, y + k)) / 4 - H[i]
    orm[i * 4] = THREE.MathUtils.clamp(1 - cav * 2.2, 0.35, 1) * 255
  }
  return { map: tex(col, n, true), normalMap: tex(nor, n, false), orm: tex(orm, n, false) }
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const set = (p: Px, r: number, g: number, b: number, k: number) => { p.r = r * k; p.g = g * k; p.b = b * k }

/** Coursed ashlar. `joint` is the groove half-width as a fraction of a course. */
function ashlar(n: number, rows: number, cols: number, joint: number, depth: number) {
  return bake(n, 5, (u, v, p) => {
    const row = Math.floor(v * rows), off = (row % 2) * 0.5
    const cx = u * cols + off, col = Math.floor(cx) % cols
    const fy = v * rows - row, fx = cx - Math.floor(cx)
    const ex = Math.min(fx, 1 - fx) * rows / cols * (cols === 2 ? 1.6 : 1), ey = Math.min(fy, 1 - fy)
    const groove = ss(0, joint, Math.min(ex, ey) + (fbm(u, v, 32, 2, 5) - 0.5) * joint * 0.5)
    const id = vnoise(col * 7.3 + 0.5, row * 3.7 + 0.5, 256, 3)
    const big = fbm(u, v, 4, 5, 1), fine = fbm(u, v, 64, 3, 2), pits = ss(0.74, 0.84, fbm(u, v, 96, 2, 9)) * 0.6
    p.h = groove * depth + fine * 0.10 - pits * 0.16
    const k = (0.86 + id * 0.13) * (0.86 + big * 0.24) * (0.92 + fine * 0.13) * mix(0.62, 1, groove) * (1 - pits * 0.18)
    set(p, 1, 0.965 - big * 0.02, 0.9 - big * 0.07, k * 0.95)
    p.rough = 0.8 + fine * 0.16
  })
}
export function buildSurfaces(n: number) {
  const steps: [string, () => Maps][] = [
    ['stone', () => ashlar(n, 6, 3, 0.022, 0.22)],
    ['rustic', () => ashlar(n, 6, 2, 0.085, 0.95)],
    ['zinc', () => bake(n, 5, (u, v, p) => { // standing seams, 4 per tile
      const x = u * 4, f = Math.abs(x - Math.floor(x) - 0.5) * 2, seam = ss(0.94, 0.985, f)
      const lap = ss(0.985, 1, Math.abs(v * 2 - Math.floor(v * 2) - 0.5) * 2)
      const st = fbm(u, v * 0.25, 32, 3, 4), b = fbm(u, v, 4, 5, 6)
      p.h = seam * 1.1 + lap * 0.25 + b * 0.10
      set(p, 0.47, 0.52, 0.56, 0.75 + st * 0.24 + b * 0.22 - lap * 0.1); p.rough = 0.36 + b * 0.3 })],
    ['slate', () => bake(n, 6, (u, v, p) => {
      const r = Math.floor(v * 14), x = u * 10 + (r % 2) * 0.5, f = x - Math.floor(x), g = v * 14 - r
      const id = vnoise((Math.floor(x) % 10) * 5.1 + 0.5, r * 2.3 + 0.5, 256, 8), e = ss(0, 0.05, Math.min(f, 1 - f))
      p.h = (1 - g) * 0.5 * e + id * 0.12 + fbm(u, v, 32, 3) * 0.1
      set(p, 0.27, 0.31, 0.37, (0.62 + id * 0.5) * mix(0.5, 1, e) * mix(0.6, 1, ss(0, 0.12, g))); p.rough = 0.5 + id * 0.25 })],
    ['asphalt', () => bake(n, 3.2, (u, v, p) => {
      const [d, , id] = worley(u, v, 128, 1), b = fbm(u, v, 4, 6, 11), patch = ss(0.56, 0.6, fbm(u, v, 3, 3, 12))
      const crack = 1 - ss(0, 0.03, Math.abs(fbm(u, v, 5, 5, 13) - 0.5)) ; const c = crack * ss(0.5, 0.62, fbm(u, v, 3, 2, 14))
      p.h = (1 - d) * 0.42 - c * 0.7 + patch * 0.15
      set(p, 1, 0.985, 0.96, (0.15 + id * 0.08 + b * 0.1 - patch * 0.035) * (1 - c * 0.5)); p.rough = 0.84 + id * 0.1 - b * 0.16 })],
    ['cobble', () => bake(n, 7, (u, v, p) => { // setts laid in running rows
      const r = Math.floor(v * 16), x = u * 12 + (r % 2) * 0.5 + (vnoise(u * 32, v * 32, 32, 6) - 0.5) * 0.14, f = x - Math.floor(x), g = v * 16 - r
      const id = vnoise(((Math.floor(x) + 12) % 12) * 3.1 + 0.5, r * 5.7 + 0.5, 256, 2)
      const e = ss(0, 0.17, Math.min(f, 1 - f, Math.min(g, 1 - g) * 0.85)), fine = fbm(u, v, 64, 3, 3)
      p.h = Math.sqrt(e) * 1.1 + fine * 0.14 + id * 0.15
      const moss = (1 - e) * ss(0.5, 0.7, fbm(u, v, 6, 3, 7))
      const k = (0.3 + id * 0.2 + fine * 0.1) * mix(0.34, 1, e)
      p.r = k * (1 - moss * 0.3); p.g = k * 0.975; p.b = k * mix(0.94, 0.6, moss); p.rough = mix(0.95, 0.58 + id * 0.2, e) })],
    ['paving', () => bake(n, 4, (u, v, p) => {
      const r = Math.floor(v * 4), x = u * 3 + (r % 2) * 0.5, f = x - Math.floor(x), g = v * 4 - r
      const id = vnoise((Math.floor(x) % 3) * 4.1 + 0.5, r * 9.7 + 0.5, 256, 4), e = ss(0, 0.014, Math.min(f, 1 - f, Math.min(g, 1 - g)))
      const b = fbm(u, v, 4, 6, 17), gum = 1 - ss(0.1, 0.16, worley(u, v, 9, 7)[0]), fine = fbm(u, v, 96, 2, 3)
      p.h = e * 0.35 + fine * 0.14
      set(p, 1, 0.98, 0.93, (0.43 + id * 0.1 + b * 0.16 + fine * 0.05) * mix(0.5, 1, e) * (1 - gum * 0.22)); p.rough = 0.78 + b * 0.16 })],
    ['bark', () => bake(n >> 1, 4, (u, v, p) => { // plane trees shed in plates
      const a = ss(0.48, 0.52, fbm(u, v, 5, 4, 21)), b = ss(0.54, 0.57, fbm(u, v, 7, 4, 22)), f = fbm(u, v, 32, 3, 1)
      p.h = a * 0.4 + b * 0.35 + f * 0.1
      p.r = mix(mix(0.62, 0.45, a), 0.33, b) * (0.8 + f * 0.3); p.g = mix(mix(0.6, 0.43, a), 0.31, b) * (0.8 + f * 0.3); p.b = mix(mix(0.44, 0.33, a), 0.24, b) * (0.8 + f * 0.3); p.rough = 0.9 })],
    ['plain', () => bake(n >> 1, 2.4, (u, v, p) => { const f = fbm(u, v, 32, 4, 3), b = fbm(u, v, 3, 4, 8); p.h = f * 0.4; set(p, 1, 1, 1, 0.84 + b * 0.14 + f * 0.08); p.rough = 0.82 + f * 0.2 })],
  ]
  return steps
}
export type Surfaces = Record<'stone' | 'rustic' | 'zinc' | 'slate' | 'asphalt' | 'cobble' | 'paving' | 'bark' | 'plain', Maps>

/* ---------------- Drawn textures ---------------- */
function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, opts: { repeat?: boolean } = {}) {
  const el = document.createElement('canvas'); el.width = w; el.height = h
  draw(el.getContext('2d', { willReadFrequently: false })!)
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
const grime = (c: CanvasRenderingContext2D, w: number, h: number, seed: number, a = 0.06, n = 260) => {
  const r = rng(seed)
  for (let i = 0; i < n; i++) { c.fillStyle = r() > 0.5 ? `rgba(20,14,8,${a * r()})` : `rgba(255,246,220,${a * 0.7 * r()})`; const s = 3 + r() * 46; c.fillRect(r() * w, r() * h, s, 1 + r() * s * 0.5) }
}
export const SIGNS = [
  ['CAFÉ DU COMPAS', '#5b1518', '#f0d9a2'], ['CAFÉ DE L’ÉQUERRE', '#12352c', '#efd9a0'], ['CAFÉ DU QUAI', '#14233f', '#ecdcb4'],
  ['BOULANGERIE', '#6d3b17', '#f5e3b6'], ['LIBRAIRIE ANCIENNE', '#1f3a2a', '#e7d3a1'], ['PHARMACIE', '#0f4a37', '#f3efdc'],
  ['FLEURISTE', '#39492f', '#f4e6d2'], ['FROMAGERIE', '#c9ab62', '#2b1c10'], ['TABAC · JOURNAUX', '#7c1d18', '#f6e6c4'],
  ['PAPETERIE', '#213a5c', '#eee2c6'], ['HORLOGERIE', '#191715', '#d9b767'], ['CHAPELLERIE', '#4a2037', '#ecd6b8'],
  ['CORDONNERIE', '#4b3420', '#ecd3a0'], ['PÂTISSERIE', '#d8c6b4', '#5b2a2a'], ['VINS & SPIRITUEUX', '#3d1220', '#e8cf9a'],
  ['QUINCAILLERIE', '#2c3a3b', '#e9dfc4'], ['ESTAMPES', '#23201c', '#e8dfca'], ['PRESSE', '#173a2d', '#f2e5c0'],
  ['CAFÉ DU MÉRIDIEN · 1900', '#0f3a4a', '#f4d98c'], ['PASSAGE COUVERT', '#2a3b33', '#e9d9a8'], ['ESCALIER', '#1d3c78', '#f6f3e6'],
  ['MERCERIE', '#5a4358', '#f0e2cb'], ['OPTICIEN', '#1a2a33', '#dfe6df'], ['ÉPICERIE', '#234a2c', '#f5e8c0'],
] as const
export const SIGN_COLS = 2, SIGN_ROWS = 12
export const makeSigns = () => canvas(2048, 2048, c => {
  const w = 1024, h = 2048 / SIGN_ROWS
  SIGNS.forEach(([t, bg, fg], i) => {
    const x = (i % 2) * w, y = Math.floor(i / 2) * h
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y)
    c.fillStyle = bg; c.fillRect(0, 0, w, h)
    c.strokeStyle = fg; c.globalAlpha = 0.75; c.lineWidth = 4; c.strokeRect(20, 18, w - 40, h - 36); c.lineWidth = 1.5; c.strokeRect(30, 28, w - 60, h - 56); c.globalAlpha = 1
    let s = 92; const f = i % 3 === 1 ? 'Old Standard TT' : 'Federo'
    do { c.font = `${f === 'Federo' ? 400 : 700} ${s}px "${f}", serif`; s -= 3 } while (c.measureText(t).width > w - 130)
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText(t, w / 2 + 4, h / 2 + 9); c.fillStyle = fg; c.fillText(t, w / 2, h / 2 + 4)
    grime(c, w, h, i + 3); c.restore()
  })
})
export const AWNINGS = ['#8d1f22', '#1f4a38', '#20345c', '#c58a2c', '#5e2d45', '#3b3b38']
export const makeAwning = () => canvas(1024, 1536, c => {
  AWNINGS.forEach((col, i) => {
    const y = i * 256
    for (let s = 0; s < 8; s++) { c.fillStyle = s % 2 ? '#efe6d2' : col; c.fillRect(s * 128, y, 128, 256) }
    // scalloped valance occupies the last quarter of every swatch
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, y + 190, 1024, 5)
    c.globalCompositeOperation = 'destination-out'
    for (let s = 0; s < 16; s++) { c.beginPath(); c.moveTo(s * 64, y + 256); c.arc(s * 64, y + 256, 32, -Math.PI / 2, 0); c.lineTo(s * 64, y + 256); c.fill(); c.beginPath(); c.moveTo(s * 64 + 64, y + 256); c.arc(s * 64 + 64, y + 256, 32, Math.PI, Math.PI * 1.5); c.lineTo(s * 64 + 64, y + 256); c.fill() }
    c.globalCompositeOperation = 'source-atop'
    c.save(); c.translate(0, y); grime(c, 1024, 256, i + 50, 0.1, 160); c.restore(); c.globalCompositeOperation = 'source-over'
  })
})
/** Wrought iron, one bay wide. Three patterns of our own drawing: lyre, lozenge, compass. */
export const makeIron = (k: number) => canvas(1024, 512, c => {
  c.strokeStyle = '#fff'; c.lineCap = 'round'
  const W = 1024, H = 512, line = (w: number, ...p: number[]) => { c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke() }
  const arc = (w: number, x: number, y: number, r: number, a = 0, b = 7) => { c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke() }
  line(24, 0, 12, W, 12); line(15, 0, 78, W, 78); line(15, 0, 440, W, 440); line(24, 0, 500, W, 500)
  const n = 4, s = W / n
  for (let i = 0; i < n; i++) {
    const x = i * s, m = x + s / 2
    line(20, x, 0, x, H); if (i === n - 1) line(20, W, 0, W, H)
    for (let j = 0; j < 4; j++) { arc(9, x + 32 + j * 64, 45, 22); arc(8, x + 32 + j * 64, 470, 19) }
    if (k === 0) { line(13, m, 78, m, 440); for (const d of [-1, 1]) { c.lineWidth = 13; c.beginPath(); c.moveTo(m, 420); c.bezierCurveTo(m + d * 130, 380, m + d * 120, 200, m + d * 44, 190); c.stroke(); arc(11, m + d * 62, 232, 34); arc(11, m + d * 74, 124, 30); arc(10, m + d * 46, 380, 24) } }
    if (k === 1) { line(13, m, 78, x + s - 12, 259, m, 440, x + 12, 259, m, 78); line(10, m, 150, x + s - 62, 259, m, 368, x + 62, 259, m, 150); arc(11, m, 259, 32); for (const d of [-1, 1]) for (const e of [-1, 1]) arc(9, m + d * 96, 259 + e * 142, 24) }
    if (k === 2) { arc(14, m, 259, 104); arc(9, m, 259, 82); for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4, r = a % 2 ? 60 : 104; line(a % 2 ? 7 : 12, m, 259, m + Math.cos(t) * r, 259 + Math.sin(t) * r) } line(13, m, 78, m, 155); line(13, m, 363, m, 440); for (const d of [-1, 1]) { arc(9, m + d * 92, 122, 27); arc(9, m + d * 92, 398, 27) } }
  }
}, { repeat: true })
/** 8 rooms seen through upper windows: curtains, blinds, lamplight, darkness. */
export const makePanes = () => canvas(2048, 1024, c => {
  const r = rng(5)
  for (let i = 0; i < 8; i++) {
    c.save(); c.translate((i % 4) * 512, Math.floor(i / 4) * 512); c.beginPath(); c.rect(0, 0, 512, 512); c.clip()
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, i === 3 ? '#8a6a3e' : '#232a2e'); g.addColorStop(1, i === 3 ? '#3a2815' : '#0d1012'); c.fillStyle = g; c.fillRect(0, 0, 512, 512)
    if (i === 3) { const l = c.createRadialGradient(330, 170, 8, 330, 170, 230); l.addColorStop(0, 'rgba(255,226,160,.95)'); l.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = l; c.fillRect(0, 0, 512, 512) }
    const cur = (x: number, w: number, col: string, a: number) => { for (let s = 0; s < w; s += 6) { const t = Math.sin(s * 0.23 + i) * 0.5 + 0.5; c.globalAlpha = a; c.fillStyle = col; c.fillRect(x + s, 0, 6, 512); c.globalAlpha = a * 0.5; c.fillStyle = `rgba(30,24,16,${0.55 * t})`; c.fillRect(x + s, 0, 6, 512) } c.globalAlpha = 1 }
    if (i === 0 || i === 4) cur(0, 512, '#e9e4d6', 0.72)
    if (i === 1 || i === 3) { cur(0, 130, '#d9cfb8', 0.95); cur(382, 130, '#d9cfb8', 0.95) }
    if (i === 2) { cur(0, 210, '#f0ebdf', 0.85); cur(330, 182, '#f0ebdf', 0.85) }
    if (i === 5) { c.fillStyle = '#d8d0bd'; c.fillRect(0, 0, 512, 290); for (let y = 0; y < 290; y += 14) { c.fillStyle = 'rgba(60,48,30,.25)'; c.fillRect(0, y, 512, 3) } }
    if (i === 6) { cur(0, 100, '#7d3630', 0.95); cur(412, 100, '#7d3630', 0.95) }
    c.globalAlpha = 0.16; c.fillStyle = '#bcd2e2'; c.beginPath(); c.moveTo(60 + r() * 200, 0); c.lineTo(300 + r() * 150, 0); c.lineTo(100 + r() * 100, 512); c.lineTo(-90, 512); c.fill(); c.restore()
  }
})
/** 8 shop interiors, drawn as shelves of goods in lamplight. */
export const makeShops = () => canvas(2048, 1024, c => {
  for (let i = 0; i < 8; i++) {
    const r = rng(i * 91 + 7); c.save(); c.translate((i % 4) * 512, Math.floor(i / 4) * 512); c.beginPath(); c.rect(0, 0, 512, 512); c.clip()
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#4b3017'); g.addColorStop(0.6, '#2b1a0d'); g.addColorStop(1, '#120b06'); c.fillStyle = g; c.fillRect(0, 0, 512, 512)
    for (let s = 0; s < 4; s++) {
      const y = 130 + s * 98; c.fillStyle = '#6d4a28'; c.fillRect(0, y, 512, 9); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, y + 9, 512, 12)
      for (let x = 8; x < 500;) {
        const hue = [[28, 60, 50], [r() * 360, 32, 38], [350, 45, 62], [95, 35, 34], [40, 40, 70], [210, 30, 40], [10, 55, 32], [r() * 60, 40, 45]][i], w = [44, 12, 34, 26, 40, 20, 16, 30][i] * (0.7 + r() * 0.7), h = 28 + r() * 46
        c.fillStyle = `hsl(${hue[0] + r() * 16} ${hue[1]}% ${hue[2] * (0.55 + r() * 0.5)}%)`
        if (i === 0 || i === 2 || i === 4) { c.beginPath(); c.ellipse(x + w / 2, y - h * 0.3, w / 2, h * 0.32, 0, 0, 7); c.fill() } else if (i === 6) { c.fillRect(x, y - h * 0.75, w, h * 0.75); c.fillRect(x + w * 0.33, y - h * 1.15, w * 0.34, h * 0.5) } else c.fillRect(x, y - h, w, h)
        c.fillStyle = 'rgba(255,235,190,.22)'; c.fillRect(x + w * 0.2, y - h * 0.7, 3, h * 0.5); x += w + 3 + r() * 9
      }
    }
    for (const x of [130, 380]) { const l = c.createRadialGradient(x, 44, 4, x, 44, 210); l.addColorStop(0, 'rgba(255,232,178,1)'); l.addColorStop(0.1, 'rgba(255,208,130,.6)'); l.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = l; c.fillRect(0, 0, 512, 400) }
    c.restore()
  }
})
/** A branchlet of plane leaves with alpha. */
export const makeLeaves = () => canvas(512, 512, c => {
  const r = rng(40)
  for (let i = 0; i < 74; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 205, s = 26 + r() * 24
    c.save(); c.translate(256 + Math.cos(a) * d, 256 + Math.sin(a) * d); c.rotate(r() * 6.28)
    c.fillStyle = `hsl(${74 + r() * 26} ${34 + r() * 18}% ${21 + r() * 22}%)`; c.beginPath()
    for (let k = 0; k <= 10; k++) { const t = -Math.PI * 0.95 + k * Math.PI * 0.19, R = s * (k % 2 ? 0.55 : 1) * (1 - Math.abs(k - 5) * 0.05); c.lineTo(Math.cos(t - Math.PI / 2 + Math.PI / 2) * R, Math.sin(t) * R) }
    c.closePath(); c.fill(); c.strokeStyle = 'rgba(220,225,150,.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 0.8); c.moveTo(0, 0); c.lineTo(s * 0.5, -s * 0.4); c.moveTo(0, 0); c.lineTo(-s * 0.5, -s * 0.4); c.stroke(); c.restore()
  }
})
export const makePress = () => canvas(1024, 512, c => {
  c.fillStyle = '#1b2a22'; c.fillRect(0, 0, 1024, 512); const r = rng(9), T = ['LE PLAN', 'PARIS-PAPIER', 'L’ARPENTEUR', 'LA CRUE', 'LE PLI', 'MODES', 'LE COMPAS', 'L’ENCRE']
  for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) {
    const X = 12 + x * 112, Y = 12 + y * 166, h = r() * 360
    c.fillStyle = `hsl(${h} ${20 + r() * 45}% ${45 + r() * 35}%)`; c.fillRect(X, Y, 102, 150); c.fillStyle = '#f5eedb'; c.fillRect(X + 5, Y + 5, 92, 27); c.fillStyle = '#1b1713'; c.font = '700 15px "Old Standard TT", serif'; c.textAlign = 'center'; c.fillText(T[(x + y * 3) % 8], X + 51, Y + 24, 86)
    c.fillStyle = `hsl(${h + 150} 35% ${25 + r() * 30}%)`; c.beginPath(); c.ellipse(X + 51, Y + 92, 20 + r() * 20, 26 + r() * 18, r(), 0, 7); c.fill()
  }
})
/** Cheap façade for the skyline that closes the horizon. */
export const makeSkyline = () => canvas(1024, 1024, c => {
  c.fillStyle = '#cdbb9a'; c.fillRect(0, 0, 1024, 1024); const r = rng(12); grime(c, 1024, 1024, 12, 0.08, 900)
  for (let y = 0; y < 6; y++) { const Y = y * 170; c.fillStyle = 'rgba(70,52,30,.35)'; c.fillRect(0, Y, 1024, 8); c.fillStyle = 'rgba(255,248,225,.5)'; c.fillRect(0, Y + 8, 1024, 5)
    for (let x = 0; x < 8; x++) { const X = 32 + x * 128; c.fillStyle = '#e4d5b6'; c.fillRect(X - 8, Y + 26, 80, 130); c.fillStyle = r() > 0.35 ? '#2a3034' : '#a79f8d'; c.fillRect(X, Y + 34, 64, 118); c.fillStyle = '#e9e4d8'; c.fillRect(X + 30, Y + 34, 4, 118); c.fillRect(X, Y + 72, 64, 3); c.fillStyle = '#1b1d1f'; for (let k = 0; k < 13; k++) c.fillRect(X - 7 + k * 6.3, Y + 122, 2, 32); c.fillRect(X - 9, Y + 120, 82, 4) } }
}, { repeat: true })
export const makeTicket = () => canvas(1024, 512, c => {
  c.fillStyle = '#d8b98a'; c.fillRect(0, 0, 1024, 512); grime(c, 1024, 512, 88, 0.14, 700); c.strokeStyle = c.fillStyle = '#3b2416'; c.lineWidth = 6; c.strokeRect(34, 34, 956, 444); c.lineWidth = 2; c.strokeRect(48, 48, 928, 416)
  c.textAlign = 'center'; c.font = '64px "Federo", serif'; c.fillText('CHEMIN DE FER DE CEINTURE', 512, 128, 880); c.font = '700 48px "Old Standard TT", serif'; c.fillText('DEMI-TARIF · ENFANT', 512, 202); c.font = '40px "Old Standard TT", serif'; c.fillText('PARIS-BERCY  à  LA MER', 512, 278); c.fillText('14 juillet 1900 · aller simple', 512, 342)
  c.font = '30px "B612 Mono", monospace'; c.fillStyle = '#8a2a1c'; c.fillText('No 001911', 512, 418); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(905, 256, 26, 0, 7); c.fill()
})
export const makeClock = () => canvas(512, 512, c => {
  c.fillStyle = '#f1e9d3'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#1c2b49'; c.lineWidth = 10; c.beginPath(); c.arc(256, 256, 236, 0, 7); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 48px "Old Standard TT", serif'
  ;['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i * Math.PI / 6 - Math.PI / 2; c.fillText(t, 256 + Math.cos(a) * 184, 256 + Math.sin(a) * 184) })
})
