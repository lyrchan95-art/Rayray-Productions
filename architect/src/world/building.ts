import * as THREE from 'three'
import type { Rect } from '../game/layout'
import { Kit, Soup } from './geo'
import type { Mats } from './materials'
import { AWNING_COUNT } from './materials'
import { rng } from './noise'
import { SIGN_COLS, SIGN_ROWS, SIGNS } from './textures'

/* ------------------------------------------------------------------ *
 * Haussmann generator. A building is a polygon; every street-facing
 * edge gets a façade laid out bay by bay, so corners, chamfers and
 * party walls fall out of the same code.
 * ------------------------------------------------------------------ */
export interface BuildingParams {
  poly: [number, number][]; faces: boolean[]; floors: number; color: string
  windowStyle: 0 | 1 | 2; balconyStyle: 0 | 1 | 2; roofStyle: 'mansard' | 'zinc' | 'attic'
  shop: boolean; sign: number; awning: number | null; weather: number; seed: number; modern: boolean; dome: boolean
}
export const PARTS = ['casement', 'surround', 'pediment', 'arch', 'rail0', 'rail1', 'rail2', 'slab', 'shutter', 'flowers', 'ac', 'bracket', 'dormer', 'hood', 'pots', 'door'] as const
export type Part = typeof PARTS[number]
/** Parts that disappear first with distance. */
const FINE: Part[] = ['surround', 'pediment', 'arch', 'shutter', 'flowers', 'ac', 'bracket', 'pots']

let partGeo: Record<Part, THREE.BufferGeometry> | null = null
export function partGeometry() {
  if (partGeo) return partGeo
  const casement = new Kit()
  for (const x of [-0.54, 0.54]) casement.box(0.07, 2.25, 0.07, 0xffffff, [x, 1.125, 0])
  casement.box(1.15, 0.07, 0.07, 0xffffff, [0, 2.21, 0]).box(1.15, 0.1, 0.07, 0xffffff, [0, 0.05, 0]).box(0.1, 2.25, 0.09, 0xffffff, [0, 1.125, 0.01])
  for (const y of [0.62, 1.14, 1.66]) casement.box(1.1, 0.035, 0.045, 0xffffff, [0, y, 0])
  const surround = new Kit().box(0.17, 2.5, 0.1, 0xffffff, [-0.67, 1.2, 0.04]).box(0.17, 2.5, 0.1, 0xffffff, [0.67, 1.2, 0.04]).box(1.51, 0.2, 0.12, 0xffffff, [0, 2.38, 0.05]).box(1.7, 0.09, 0.22, 0xffffff, [0, 2.53, 0.08]).box(0.24, 0.34, 0.2, 0xffffff, [0, 2.38, 0.08]).box(1.6, 0.11, 0.22, 0xffffff, [0, -0.05, 0.08])
  const ped = new THREE.Shape(); ped.moveTo(-0.95, 0); ped.lineTo(0.95, 0); ped.lineTo(0.95, 0.07); ped.lineTo(0, 0.46); ped.lineTo(-0.95, 0.07)
  const arc = new THREE.Shape(); arc.moveTo(-0.95, 0); arc.lineTo(0.95, 0); arc.lineTo(0.95, 0.08); arc.quadraticCurveTo(0, 0.72, -0.95, 0.08)
  const ex = (s: THREE.Shape) => new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 10 })
  const consoles = (k: Kit) => { for (const x of [-0.78, 0.78]) k.box(0.15, 0.36, 0.2, 0xffffff, [x, -0.2, 0.1]); return k }
  const rail = () => { // front plus returns: the alpha texture spans exactly one bay
    const k = new Kit().add(new THREE.PlaneGeometry(1, 1), 0xffffff, [0, 0.5, 0.5])
    return k.add(new THREE.PlaneGeometry(1, 1), 0xffffff, [-0.5, 0.5, 0.25], [0, -Math.PI / 2, 0], [0.5, 1, 1]).add(new THREE.PlaneGeometry(1, 1), 0xffffff, [0.5, 0.5, 0.25], [0, Math.PI / 2, 0], [0.5, 1, 1]).done()
  }
  const slab = new Kit().box(1, 0.1, 0.62, 0xffffff, [0, -0.05, 0.31]).box(0.96, 0.09, 0.52, 0xffffff, [0, -0.145, 0.26])
  for (const x of [-0.36, 0.36]) slab.add(new THREE.CylinderGeometry(0.11, 0.05, 0.42, 8), 0xffffff, [x, -0.36, 0.2], [0.5, 0, 0], [0.7, 1, 1]).box(0.1, 0.3, 0.3, 0xffffff, [x, -0.32, 0.12])
  const shutter = new Kit().box(0.05, 2.25, 0.05, 0xffffff, [-0.25, 1.125, 0]).box(0.05, 2.25, 0.05, 0xffffff, [0.25, 1.125, 0])
  for (const y of [0.04, 1.1, 2.21]) shutter.box(0.5, 0.08, 0.05, 0xffffff, [0, y, 0])
  for (let i = 0; i < 20; i++) shutter.add(new THREE.PlaneGeometry(0.46, 0.13), 0xe4e4e0, [0, 0.13 + i * 0.106, 0.0], [-0.7, 0, 0])
  const flowers = new Kit().box(0.95, 0.17, 0.2, 0x7a4327, [0, 0.085, 0]); const r = rng(3)
  for (let i = 0; i < 26; i++) flowers.add(new THREE.IcosahedronGeometry(0.05 + r() * 0.06, 0), i % 3 ? [0x3c5a25, 0x4f6c2e][i % 2] : [0xb3262b, 0xd9667f, 0xe8d7c9][i % 9 % 3], [(r() - 0.5) * 0.95, 0.2 + r() * 0.17, (r() - 0.4) * 0.24])
  const ac = new Kit().box(0.8, 0.55, 0.3, 0xd8d6cc, [0, 0.28, 0.16]).ring(0.2, 0.014, 0x50534f, [-0.12, 0.28, 0.315]).ring(0.13, 0.012, 0x50534f, [-0.12, 0.28, 0.315]).cyl(0.2, 0.2, 0.01, 0x22262a, [-0.12, 0.28, 0.31], [Math.PI / 2, 0, 0]).box(0.05, 0.3, 0.3, 0x3a3d3d, [-0.3, -0.1, 0.1]).box(0.05, 0.3, 0.3, 0x3a3d3d, [0.3, -0.1, 0.1])
  const bracket = new Kit().box(0.16, 0.2, 0.34, 0xffffff, [0, -0.1, 0.17]).box(0.12, 0.16, 0.2, 0xffffff, [0, -0.26, 0.1])
  const dormer = new Kit().box(0.2, 1.9, 0.9, 0xffffff, [-0.66, 0.95, -0.35]).box(0.2, 1.9, 0.9, 0xffffff, [0.66, 0.95, -0.35]).box(1.52, 0.16, 0.95, 0xffffff, [0, 0.02, -0.33]).box(1.6, 0.18, 0.2, 0xffffff, [0, 1.84, 0.1])
  const hs = new THREE.Shape(); hs.moveTo(-0.88, 0); hs.lineTo(0.88, 0); hs.lineTo(0.88, 0.1); hs.quadraticCurveTo(0, 0.74, -0.88, 0.1)
  const hood = new Kit().add(new THREE.ExtrudeGeometry(hs, { depth: 1.7, bevelEnabled: false, curveSegments: 10 }), 0xffffff, [0, 1.92, -1.5])
  const pots = new Kit().box(0.55, 1.5, 1.9, 0xa9876a, [0, 0.75, 0]).box(0.67, 0.14, 2.02, 0xc4b394, [0, 1.52, 0])
  for (let i = 0; i < 5; i++) pots.cyl(0.085, 0.12, 0.55 + (i % 3) * 0.14, [0xb5603a, 0xa04f30, 0xc27a50][i % 3], [0, 1.86, -0.74 + i * 0.37], undefined, 8)
  const door = new Kit().box(1.5, 2.9, 0.12, 0xffffff, [0, 1.45, 0]).box(0.05, 2.9, 0.16, 0x999999, [0, 1.45, 0.01])
  for (const x of [-0.37, 0.37]) { door.box(0.5, 0.75, 0.16, 0xdddddd, [x, 0.55, 0.02]).box(0.5, 1.25, 0.16, 0xdddddd, [x, 1.75, 0.02]).ball(0.05, 0xd0a850, [x * 0.3, 1.15, 0.12]) }
  return partGeo = {
    casement: casement.done(), surround: surround.done(), pediment: consoles(new Kit().add(ex(ped), 0xffffff)).done(), arch: consoles(new Kit().add(ex(arc), 0xffffff)).done(),
    rail0: rail(), rail1: rail(), rail2: rail(), slab: slab.done(), shutter: shutter.done(), flowers: flowers.done(), ac: ac.done(), bracket: bracket.done(),
    dormer: dormer.done(), hood: hood.done(), pots: pots.done(), door: door.done(),
  }
}

const C = new THREE.Color()
export class Chunk {
  stone = new Soup(); rustic = new Soup(); trim = new Soup(); zinc = new Soup(); slate = new Soup(); pane = new Soup(); shop = new Soup(); sign = new Soup(); awning = new Soup()
  inst = Object.fromEntries(PARTS.map(p => [p, { m: [] as number[], c: [] as number[] }])) as Record<Part, { m: number[]; c: number[] }>
  /** Massing outlines for the blueprint. */
  lines: number[] = []; detail: number[] = []
  put(p: Part, m: THREE.Matrix4, color: string | number = 0xffffff) { m.toArray(this.inst[p].m, this.inst[p].m.length); C.set(color).toArray(this.inst[p].c, this.inst[p].c.length) }
  build(mats: Mats, shadows = true) {
    const g = new THREE.Group(), fine: THREE.Object3D[] = []
    for (const k of ['stone', 'rustic', 'trim', 'zinc', 'slate', 'pane', 'shop', 'sign', 'awning'] as const) {
      if (this[k].empty) continue
      const m = new THREE.Mesh(this[k].build(), mats[k]); m.castShadow = shadows && !['pane', 'shop', 'sign'].includes(k); m.receiveShadow = true; g.add(m)
    }
    const mat: Record<Part, THREE.Material> = { casement: mats.frame, surround: mats.trimI, pediment: mats.trimI, arch: mats.trimI, rail0: mats.iron[0], rail1: mats.iron[1], rail2: mats.iron[2], slab: mats.trimI, shutter: mats.frame, flowers: mats.prop, ac: mats.prop, bracket: mats.trimI, dormer: mats.trimI, hood: mats.zinc, pots: mats.prop, door: mats.frame }
    const geo = partGeometry()
    for (const p of PARTS) {
      const { m, c } = this.inst[p]; if (!m.length) continue
      const im = new THREE.InstancedMesh(geo[p], mat[p], m.length / 16)
      im.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(m), 16); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c), 3)
      im.castShadow = shadows && ['rail0', 'rail1', 'rail2', 'slab', 'dormer', 'hood', 'pots'].includes(p); im.receiveShadow = true; im.computeBoundingSphere()
      g.add(im); if (FINE.includes(p)) fine.push(im); else if (p === 'casement') { im.userData.sash = true; fine.push(im) }
    }
    g.userData.fine = fine
    return g
  }
}

const STONES = ['#e9d9b8', '#e3d0a9', '#eee2c9', '#dcc8a0', '#e6d6bd', '#d9c9ae', '#efe0bf', '#e0cdb0']
const SHOPS = ['#17352c', '#4c1719', '#1d2c47', '#3a2a1b', '#20201f', '#5d4426', '#31424a', '#54323f']

/** Offsets each polygon edge inwards by its own amount and re-intersects neighbours. */
export function insetPoly(poly: [number, number][], d: number[]): [number, number][] {
  const n = poly.length
  const L = poly.map((a, i) => { const b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; return { x: a[0] + tz * d[i], z: a[1] - tx * d[i], tx, tz } })
  return poly.map((p, i) => {
    const A = L[(i + n - 1) % n], B = L[i], det = A.tx * B.tz - A.tz * B.tx
    if (Math.abs(det) < 1e-4) return [B.x, B.z]
    const s = ((B.x - A.x) * B.tz - (B.z - A.z) * B.tx) / det
    return Number.isFinite(s) ? [A.x + A.tx * s, A.z + A.tz * s] : p
  })
}
export function area(poly: [number, number][]) { let a = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1] }); return a / 2 }

export function haussmann(ch: Chunk, p: BuildingParams, clear: (x: number, z: number) => boolean) {
  const r = rng(p.seed), stone = new THREE.Color(p.color).multiplyScalar(1 - p.weather * 0.16), white = new THREE.Color(0xffffff)
  const trim = stone.clone().lerp(white, 0.18), hex = '#' + trim.getHexString(), paint = new THREE.Color(SHOPS[Math.floor(r() * SHOPS.length)])
  const gf = 4.3, hs = Array.from({ length: p.floors }, (_, f) => (f === 0 ? 3.55 : f === 1 ? 3.25 : f === 2 ? 3.1 : 2.9)), top = gf + hs.reduce((a, b) => a + b, 0)
  const frame = r() > 0.25 ? '#efece2' : r() > 0.5 ? '#5f6d68' : '#d9d2bf', shut = ['#e8e4d8', '#8d9a96', '#6f7c70', '#dcd4c0'][Math.floor(r() * 4)], hasShutters = p.windowStyle === 2
  const n = p.poly.length, m = new THREE.Matrix4(), uo = r() * 9
  p.poly.forEach((a, i) => {
    const b = p.poly[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx
    const P = (s: number, y: number, o = 0) => [a[0] + tx * s + nx * o, y, a[1] + tz * s + nz * o]
    const wall = (S: Soup, s0: number, s1: number, y0: number, y1: number, o = 0, col = stone, k = 3) => S.quad(P(s0, y0, o), P(s1, y0, o), P(s1, y1, o), P(s0, y1, o), [(s0 + uo) / k, y0 / k, (s1 + uo) / k, y0 / k, (s1 + uo) / k, y1 / k, (s0 + uo) / k, y1 / k], col)
    const beam = (S: Soup, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, col = trim, k = 1) => {
      wall(S, s0, s1, y0, y1, o1, col, k)
      S.quad(P(s0, y1, o1), P(s1, y1, o1), P(s1, y1, o0), P(s0, y1, o0), [s0, 0, s1, 0, s1, o1, s0, o1], col); S.quad(P(s0, y0, o0), P(s1, y0, o0), P(s1, y0, o1), P(s0, y0, o1), [s0, 0, s1, 0, s1, o1, s0, o1], col)
      S.quad(P(s0, y0, o0), P(s0, y0, o1), P(s0, y1, o1), P(s0, y1, o0), [0, y0, o1, y0, o1, y1, 0, y1], col); S.quad(P(s1, y0, o1), P(s1, y0, o0), P(s1, y1, o0), P(s1, y1, o1), [0, y0, o1, y0, o1, y1, 0, y1], col)
    }
    const at = (s: number, y: number, o: number, sx = 1, sy = 1, sz = 1) => { const q = P(s, y, o); return m.set(tx * sx, 0, nx * sz, q[0], 0, sy, 0, q[1], tz * sx, 0, nz * sz, q[2], 0, 0, 0, 1) }
    // blueprint massing
    for (const y of [0.15, gf, top]) ch.lines.push(...P(0, y), ...P(L, y)); ch.lines.push(...P(0, 0.15), ...P(0, top))
    if (p.faces[i]) { let y = gf; for (const h of hs) { if (y > gf) ch.detail.push(...P(0, y), ...P(L, y)); const k = Math.max(1, Math.round((L - 1) / 2.7)); for (let j = 0; j < k; j++) { const s = (j + 0.5) * L / k, A = P(s - 0.5, y + 0.4), B = P(s + 0.5, y + 0.4), C = P(s + 0.5, y + h - 0.6), D = P(s - 0.5, y + h - 0.6); ch.detail.push(...A, ...B, ...B, ...C, ...C, ...D, ...D, ...A) } y += h } }
    if (!p.faces[i]) { wall(ch.stone, 0, L, 0, top); return }

    const single = L < 6, bays = single ? 1 : Math.max(2, Math.round(L / (2.25 + p.windowStyle * 0.16))), bw = L / bays, ww = Math.min(1.28, bw * 0.55)
    const hole = (S: Soup, s0: number, s1: number, y0: number, y1: number, c: number, w: number, b0: number, h: number, dep: number) => {
      const l = c - w / 2, q = c + w / 2, t = b0 + h
      wall(S, s0, l, y0, y1); wall(S, q, s1, y0, y1); if (b0 > y0) wall(S, l, q, y0, b0); wall(S, l, q, t, y1)
      const rv = (A: number[], B: number[], D: number[], E: number[]) => S.quad(A, B, D, E, [0, b0 / 3, dep / 3, b0 / 3, dep / 3, t / 3, 0, t / 3], stone)
      rv(P(l, b0, 0), P(l, b0, -dep), P(l, t, -dep), P(l, t, 0)); rv(P(q, b0, -dep), P(q, b0, 0), P(q, t, 0), P(q, t, -dep)); rv(P(l, b0, 0), P(q, b0, 0), P(q, b0, -dep), P(l, b0, -dep)); rv(P(l, t, -dep), P(q, t, -dep), P(q, t, 0), P(l, t, 0))
    }
    const room = (c: number, w: number, y: number, h: number, o: number) => { const k = [0, 0, 1, 2, 4, 5, 6, 7, 2, 3][Math.floor(r() * 10)], u = (k % 4) / 4, v = k < 4 ? 0.5 : 0, j = (r() - 0.5) * 0.03; ch.pane.quad(P(c - w / 2, y, o + j), P(c + w / 2, y, o - j), P(c + w / 2, y + h, o - j * 0.5), P(c - w / 2, y + h, o + j), [u + 0.004, v + 0.004, u + 0.246, v + 0.004, u + 0.246, v + 0.496, u + 0.004, v + 0.496], white) }

    /* ground floor */
    const doorBay = single ? -1 : Math.floor(r() * bays)
    for (let k = 0; k < bays; k++) {
      const s0 = k * bw, s1 = s0 + bw, c = (s0 + s1) / 2, mid = P(c, 0), free = !clear(mid[0], mid[2])
      if (k === doorBay) { hole(ch.rustic, s0, s1, 0, gf, c, 1.5, 0, 3.4, 0.45); ch.put('door', at(c, 0.15, -0.4), ['#2f4a3c', '#3e2a1c', '#1f2f45', '#5a2320'][Math.floor(r() * 4)]); room(c, 1.5, 3.05, 0.4, -0.38); continue }
      if (p.shop) {
        const w = bw - 0.62; hole(ch.rustic, s0, s1, 0, gf, c, w, 0, 3.3, 0.5)
        beam(ch.trim, c - w / 2, c + w / 2, 0.12, 0.72, -0.45, -0.12, paint); beam(ch.trim, c - w / 2, c + w / 2, 3.06, 3.3, -0.45, -0.1, paint); beam(ch.trim, c - w / 2, c + w / 2, 2.5, 2.57, -0.45, -0.2, paint)
        for (const x of [-1, 0, 1]) beam(ch.trim, c + x * (w / 2 - 0.05) - 0.045, c + x * (w / 2 - 0.05) + 0.045, 0.72, 3.06, -0.45, -0.16, paint)
        const q = (p.sign * 3 + k) % 8, u = (q % 4) / 4, v = q < 4 ? 0.5 : 0; ch.shop.quad(P(c - w / 2, 0.7, -0.4), P(c + w / 2, 0.7, -0.4), P(c + w / 2, 3.08, -0.4), P(c - w / 2, 3.08, -0.4), [u + 0.004, v + 0.004, u + 0.246, v + 0.004, u + 0.246, v + 0.496, u + 0.004, v + 0.496], white)
        if (p.awning !== null && free) {
          const A = p.awning % AWNING_COUNT, v1 = 1 - A / AWNING_COUNT, vh = 1 / AWNING_COUNT, y1 = v1 - vh * 0.74, y2 = v1 - vh * 0.998
          ch.awning.quad(P(s0 + 0.08, 2.62, 1.45), P(s1 - 0.08, 2.62, 1.45), P(s1 - 0.08, 3.32, 0.1), P(s0 + 0.08, 3.32, 0.1), [0, y1, 1, y1, 1, v1 - 0.002, 0, v1 - 0.002], white)
          ch.awning.quad(P(s0 + 0.08, 2.36, 1.46), P(s1 - 0.08, 2.36, 1.46), P(s1 - 0.08, 2.62, 1.45), P(s0 + 0.08, 2.62, 1.45), [0, y2, 1, y2, 1, y1, 0, y1], white)
        }
      } else { hole(ch.rustic, s0, s1, 0, gf, c, ww, 1.1, 2.3, 0.35); ch.put('casement', at(c, 1.1, -0.27, ww / 1.15, 2.3 / 2.25), frame); room(c, ww, 1.1, 2.3, -0.3) }
    }
    if (p.shop && L > 6) {
      const fw = Math.min(L - 1, 5.4), c = L / 2, mid = P(c, 0)
      if (!clear(mid[0], mid[2])) {
        beam(ch.trim, c - fw / 2, c + fw / 2, 3.38, 4.12, 0, 0.14, paint)
        const x = (p.sign % SIGN_COLS) / SIGN_COLS, y = 1 - (Math.floor(p.sign / 2) + 1) / SIGN_ROWS, w = Math.min(fw - 0.2, 4.1), h = w / 6
        ch.sign.quad(P(c - w / 2, 3.75 - h / 2, 0.155), P(c + w / 2, 3.75 - h / 2, 0.155), P(c + w / 2, 3.75 + h / 2, 0.155), P(c - w / 2, 3.75 + h / 2, 0.155), [x, y, x + 0.5, y, x + 0.5, y + 1 / SIGN_ROWS, x, y + 1 / SIGN_ROWS], white)
      }
    }
    beam(ch.trim, -0.16, L + 0.16, gf - 0.12, gf + 0.14, 0, 0.18); beam(ch.trim, -0.08, L + 0.08, gf - 0.26, gf - 0.12, 0, 0.09)

    /* storeys */
    let y = gf
    hs.forEach((fh, f) => {
      const long = f === 0 || f === p.floors - 1, h = fh * 0.71, sill = y + 0.3
      for (let k = 0; k < bays; k++) {
        const s0 = k * bw, c = s0 + bw / 2
        hole(ch.stone, s0, s0 + bw, y, y + fh, c, ww, sill, h, 0.27)
        ch.put('casement', at(c, sill, -0.2, ww / 1.15, h / 2.25), frame); room(c, ww, sill, h, -0.22)
        ch.put('surround', at(c, sill, 0, ww / 1.15, h / 2.25), hex)
        if (f === 0 && p.windowStyle !== 2) ch.put((k + p.windowStyle) % 2 ? 'arch' : 'pediment', at(c, sill + h * 1.17, 0, ww / 1.15, 0.72), hex)
        if (hasShutters && f > 0 && r() > 0.12) for (const d of [-1, 1]) ch.put('shutter', at(c + d * (ww / 2 + 0.3), sill, 0.06, 1, h / 2.25), shut)
        if (long && !single) { ch.put(`rail${p.balconyStyle}`, at(c, sill - 0.02, 0.12, bw, 0.98, 1.16)); ch.put('slab', at(c, sill, 0, bw, 1, 1.18), hex) }
        else if (p.windowStyle !== 1 || f % 2 === 1 || single) { ch.put(`rail${(p.balconyStyle + (f % 2)) % 3 as 0 | 1 | 2}`, at(c, sill, 0.0, ww + 0.34, 0.92, 0.75)); ch.put('slab', at(c, sill, 0, ww + 0.4, 1, 0.72), hex) }
        else ch.put(`rail${p.balconyStyle}`, at(c, sill, -0.14, ww, 0.8, 0.34))
        if (r() < 0.13) ch.put('flowers', at(c, sill + 0.02, long ? 0.5 : 0.24, 0.95))
        if (p.modern && r() < 0.035) ch.put('ac', at(c + ww / 2 + 0.45, sill + 0.2, 0, 0.8, 0.9, 0.9))
      }
      if (f) beam(ch.trim, -0.06, L + 0.06, y - 0.1, y + 0.06, 0, 0.1)
      y += fh
    })
    // corner chains
    for (const s of [0, L - 0.5]) for (let k = 0; k * 0.5 < top - gf - 0.5; k++) { const w = k % 2 ? 0.5 : 0.36; beam(ch.trim, s ? L - w : 0, s ? L : w, gf + 0.16 + k * 0.5, gf + 0.6 + k * 0.5, 0, 0.055) }
    /* cornice */
    beam(ch.trim, -0.1, L + 0.1, top - 0.5, top - 0.3, 0, 0.12); beam(ch.trim, -0.3, L + 0.3, top - 0.05, top + 0.14, 0, 0.5); beam(ch.trim, -0.42, L + 0.42, top + 0.14, top + 0.26, 0, 0.64)
    for (let s = 0.3, k = Math.floor(L / 0.62); k-- > 0; s += 0.62) ch.put('bracket', at(s, top - 0.05, 0), hex)
  })

  /* roof */
  const slate = p.roofStyle !== 'zinc', low = slate ? ch.slate : ch.zinc, tone = new THREE.Color().setScalar(0.86 + r() * 0.26), H1 = p.roofStyle === 'attic' ? 2.9 : 3.7
  const ring = (A: [number, number][], ya: number, B: [number, number][], yb: number, S: Soup, k: number) => A.forEach((a, i) => {
    const j = (i + 1) % n, L = Math.hypot(A[j][0] - a[0], A[j][1] - a[1]), h = Math.hypot(yb - ya, B[i][0] - a[0], B[i][1] - a[1])
    S.quad([a[0], ya, a[1]], [A[j][0], ya, A[j][1]], [B[j][0], yb, B[j][1]], [B[i][0], yb, B[i][1]], [0, 0, L / k, 0, L / k, h / k, 0, h / k], tone); ch.lines.push(B[i][0], yb, B[i][1], B[j][0], yb, B[j][1], a[0], ya, a[1], B[i][0], yb, B[i][1])
  })
  const y0 = top + 0.26, a = insetPoly(p.poly, p.faces.map(f => (f ? 0.1 : 0))), b = insetPoly(p.poly, p.faces.map(f => (f ? 1.3 : 0))), c = insetPoly(p.poly, p.faces.map(f => (f ? 4.2 : 0)))
  ring(a, y0, b, y0 + H1, low, 3); ring(b, y0 + H1, c, y0 + H1 + 1.15, ch.zinc, 2.4)
  for (let i = 1; i < n - 1; i++) { const q = y0 + H1 + 1.15; ch.zinc.quad([c[0][0], q, c[0][1]], [c[i][0], q, c[i][1]], [c[i + 1][0], q, c[i + 1][1]], [c[0][0], q, c[0][1]], [c[0][0] / 3, c[0][1] / 3, c[i][0] / 3, c[i][1] / 3, c[i + 1][0] / 3, c[i + 1][1] / 3, c[0][0] / 3, c[0][1] / 3], tone) }
  p.poly.forEach((q, i) => {
    const e = p.poly[(i + 1) % n], L = Math.hypot(e[0] - q[0], e[1] - q[1]), tx = (e[0] - q[0]) / L, tz = (e[1] - q[1]) / L, nx = -tz, nz = tx
    if (p.faces[i] && L > 6) {
      const bays = Math.max(2, Math.round(L / (2.25 + p.windowStyle * 0.16))), bw = L / bays, step = p.roofStyle === 'attic' ? 2 : 1
      for (let k = 0; k < bays; k += step) {
        const s = (k + 0.5) * bw; if (s < 1.6 || s > L - 1.6) continue
        const X = q[0] + tx * s - nx * 0.55, Z = q[1] + tz * s - nz * 0.55; m.set(tx, 0, nx, X, 0, 1, 0, y0 + 0.3, tz, 0, nz, Z, 0, 0, 0, 1)
        ch.put('dormer', m, hex); ch.put('hood', m, '#' + tone.getHexString()); m.elements[12] -= nx * 0.02; m.elements[13] += 0.05; m.elements[14] -= nz * 0.02; m.scale(new THREE.Vector3(0.98, 0.78, 1)); ch.put('casement', m, frame)
        const w = 0.55, u = (k % 4) / 4, yb = y0 + 0.36; ch.pane.quad([X - tx * w - nx * 0.06, yb, Z - tz * w - nz * 0.06], [X + tx * w - nx * 0.06, yb, Z + tz * w - nz * 0.06], [X + tx * w - nx * 0.06, yb + 1.75, Z + tz * w - nz * 0.06], [X - tx * w - nx * 0.06, yb + 1.75, Z - tz * w - nz * 0.06], [u + 0.004, 0.504, u + 0.246, 0.504, u + 0.246, 0.996, u + 0.004, 0.996], white)
      }
    }
    if (!p.faces[i]) for (const s of [0.28, 0.72]) { m.makeRotationY(Math.atan2(nx, nz)).setPosition(q[0] + tx * L * s - nx * 0.3, y0 + H1 - 0.6, q[1] + tz * L * s - nz * 0.3); const sc = 1.2 + r() * 0.4; m.scale(new THREE.Vector3(1, sc, 1)); ch.put('pots', m, ['#ffffff', '#e8d8c8', '#d8c0ac'][Math.floor(r() * 3)]) }
    if (p.dome && p.faces[i] && L < 6) { // the corner rotunda
      const cx = (q[0] + e[0]) / 2 - nx * 1.5, cz = (q[1] + e[1]) / 2 - nz * 1.5, prof: [number, number][] = [[2.15, 0], [2.3, 0.2], [2.12, 0.5], [2.0, 2.3], [1.5, 3.9], [0.8, 5.0], [0.28, 5.5], [0.2, 6.2], [0.05, 7.3]], N = 16
      for (let g = 0; g < prof.length - 1; g++) for (let k = 0; k < N; k++) { const A = (k / N) * Math.PI * 2, B = ((k + 1) / N) * Math.PI * 2, [r0, h0] = prof[g], [r1, h1] = prof[g + 1], S = g < 2 ? ch.trim : ch.slate, col = g < 2 ? trim : tone; S.quad([cx + Math.cos(B) * r0, y0 + h0, cz + Math.sin(B) * r0], [cx + Math.cos(A) * r0, y0 + h0, cz + Math.sin(A) * r0], [cx + Math.cos(A) * r1, y0 + h1, cz + Math.sin(A) * r1], [cx + Math.cos(B) * r1, y0 + h1, cz + Math.sin(B) * r1], [B * 0.7, h0 / 3, A * 0.7, h0 / 3, A * 0.7, h1 / 3, B * 0.7, h1 / 3], col) }
    }
  })
  return y0 + H1 + 1.15
}

const CH = 3
/** Footprint of a whole block, with its street corners cut back as the 1859 regulations liked them. */
export const blockPoly = (b: Rect): [number, number][] => [[b.x0 + CH, b.z0], [b.x0, b.z0 + CH], [b.x0, b.z1 - CH], [b.x0 + CH, b.z1], [b.x1 - CH, b.z1], [b.x1, b.z1 - CH], [b.x1, b.z0 + CH], [b.x1 - CH, b.z0]]
/** Cuts a block into unequal lots and designs each one. */
export function designBlock(b: Rect, seed: number, modern: boolean, maxFloors = 5): BuildingParams[] {
  const r = rng(seed * 7919 + 13), W = b.z1 - b.z0, count = Math.max(1, Math.round(W / (11 + r() * 2.5))), cuts = [b.z0]
  for (let i = 1; i < count; i++) cuts.push(b.z0 + (W * i) / count + (r() - 0.5) * 2.4); cuts.push(b.z1)
  let last = -1
  return cuts.slice(0, -1).map((z0, i) => {
    const z1 = cuts[i + 1], A = i === 0, Z = i === count - 1
    let poly: [number, number][] = [], faces: boolean[] = []
    const add = (x: number, z: number, f: boolean) => { poly.push([x, z]); faces.push(f) } // f = edge leaving this vertex
    if (A) { add(b.x0 + CH, z0, true); add(b.x0, z0 + CH, true) } else add(b.x0, z0, true)
    if (Z) { add(b.x0, z1 - CH, true); add(b.x0 + CH, z1, true); add(b.x1 - CH, z1, true); add(b.x1, z1 - CH, true) } else { add(b.x0, z1, false); add(b.x1, z1, true) }
    if (A) { add(b.x1, z0 + CH, true); add(b.x1 - CH, z0, true) } else add(b.x1, z0, false)
    if (area(poly) > 0) { poly = poly.reverse(); faces = [...faces.slice(0, -1).reverse(), faces[faces.length - 1]] }
    let color = Math.floor(r() * STONES.length); if (color === last) color = (color + 1) % STONES.length; last = color
    return {
      poly, faces, floors: maxFloors - (r() < 0.3 ? 1 : 0), color: STONES[color], windowStyle: Math.floor(r() * 3) as 0 | 1 | 2, balconyStyle: Math.floor(r() * 3) as 0 | 1 | 2,
      roofStyle: (['mansard', 'mansard', 'zinc', 'attic'] as const)[Math.floor(r() * 4)], shop: r() < 0.8, sign: 3 + Math.floor(r() * (SIGNS.length - 9)), awning: r() < 0.55 ? Math.floor(r() * 6) : null,
      weather: r(), seed: Math.floor(r() * 1e9), modern, dome: (A || Z) && r() < 0.75,
    }
  })
}
