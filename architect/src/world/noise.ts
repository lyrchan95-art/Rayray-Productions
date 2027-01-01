import { createNoise2D } from 'simplex-noise'
export function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const simplex = createNoise2D(rng(1911))
/** Tileable value noise on a wrapped lattice: what lets every texture repeat without a seam. */
const LAT = new Float32Array(256 * 256)
{ const r = rng(77); for (let i = 0; i < LAT.length; i++) LAT[i] = r() }
export function vnoise(x: number, y: number, p: number, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  const x0 = ((xi % p) + p) % p, x1 = (x0 + 1) % p, y0 = ((yi % p) + p) % p, y1 = (y0 + 1) % p
  const g = (a: number, b: number) => LAT[(((b + s * 37) & 255) << 8) | ((a + s * 91) & 255)]
  const a = g(x0, y0), b = g(x1, y0), c = g(x0, y1), d = g(x1, y1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
/** u, v in 0..1 */
export function fbm(u: number, v: number, p: number, oct: number, s = 0) {
  let sum = 0, amp = 0.5, n = 0
  for (let o = 0; o < oct && p <= 256; o++) { sum += amp * vnoise(u * p, v * p, p, s + o); n += amp; amp *= 0.5; p *= 2 }
  return sum / n
}
/** Tileable Worley: [distance to cell, distance to edge, cell id] */
export function worley(u: number, v: number, p: number, s = 0): [number, number, number] {
  const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y)
  let d1 = 9, d2 = 9, id = 0
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = (((xi + i) % p) + p) % p, cy = (((yi + j) % p) + p) % p
    const a = LAT[(((cy + s * 13) & 255) << 8) | (cx & 255)], b = LAT[(((cy + s * 13 + 101) & 255) << 8) | ((cx + 57) & 255)]
    const dx = xi + i + 0.15 + a * 0.7 - x, dy = yi + j + 0.15 + b * 0.7 - y, d = Math.hypot(dx, dy)
    if (d < d1) { d2 = d1; d1 = d; id = a } else if (d < d2) d2 = d
  }
  return [d1, d2 - d1, id]
}
