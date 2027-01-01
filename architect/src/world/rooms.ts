import * as THREE from 'three'
import { ROOMS } from '../game/layout'
import { Chunk, designBlock, haussmann } from './building'
import { Kit, Soup, WHITE } from './geo'
import type { Mats } from './materials'
import { rng } from './noise'
import { box, solids } from './solids'
import { makeTicket } from './textures'

export const LAP = 8, FLIGHT = 2, A = 4.1, SW = 1.1
const CORNERS: [number, number][] = [[-A, A], [A, A], [A, -A], [-A, -A]]
export const ARCH = { w: 8, h: 12, plinthY: 7.2 }
/** Interiors. Lit by their own lamps; the sun is switched off on the cut. */
export class Rooms {
  root = new THREE.Group(); stair = new THREE.Group(); passage = new THREE.Group(); archive = new THREE.Group(); margin = new THREE.Group(); seams: THREE.Object3D[] = []; ticket!: THREE.Mesh; sea!: THREE.Mesh
  constructor(private m: Mats, private ink: THREE.LineBasicMaterial) { this.buildStair(); this.buildPassage(); this.buildArchive(); this.buildMargin(); this.root.add(this.stair, this.passage, this.archive, this.margin); this.show(null) }
  show(r: string | null) { this.stair.visible = r === 'stair'; this.passage.visible = r === 'passage'; this.archive.visible = r === 'archive'; this.margin.visible = r === 'margin' }
  private mesh(g: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Group) { const o = new THREE.Mesh(g, mat); o.receiveShadow = true; to.add(o); return o }
  private lamp(to: THREE.Group, x: number, y: number, z: number, i = 30, c = 0xffc98a, d = 16) { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); to.add(l) }
  /** Five identical laps. The player only ever occupies the middle one: crossing its top or bottom edge moves her exactly one lap, which nothing in view can reveal. */
  private buildStair() {
    const o = ROOMS.stair, g = this.stair, S = new Soup(), T = new Soup(), k = new Kit(), rail = new Kit(), tone = new THREE.Color('#dccdae'), tr = new THREE.Color('#ece2cb'), red = new THREE.Color('#6b1f22'); g.position.set(o.x, o.y, o.z); const carpet = new Soup()
    for (let lap = -2; lap <= 2; lap++) for (let i = 0; i < 4; i++) {
      const [x, z] = CORNERS[i], [X, Z] = CORNERS[(i + 1) % 4], y = lap * LAP + i * FLIGHT, dx = Math.sign(X - x), dz = Math.sign(Z - z), n = 12, len = 2 * A - 2 * SW, solid = lap > -2 && lap < 2
      T.slab(x - SW, x + SW, y - 0.3, y, z - SW, z + SW, tr, 2); carpet.slab(x - 0.7, x + 0.7, y + 0.004, y + 0.012, z - 0.7, z + 0.7, red, 1); if (solid) box('rooms', o.x + x - SW, o.x + x + SW, y - 0.3, y, z - SW, z + SW)
      for (let s = 0; s < n; s++) { const a = SW + len * s / n, b = SW + len * (s + 1) / n, h = y + FLIGHT * (s + 1) / n, xs = [x + dx * a - Math.abs(dz) * SW, x + dx * b + Math.abs(dz) * SW].sort((p, q) => p - q), zs = [z + dz * a - Math.abs(dx) * SW, z + dz * b + Math.abs(dx) * SW].sort((p, q) => p - q); T.slab(xs[0], xs[1], h - 0.36, h, zs[0], zs[1], tr, 2); carpet.slab(xs[0] + Math.abs(dz) * 0.4, xs[1] - Math.abs(dz) * 0.4, h + 0.003, h + 0.011, zs[0] + Math.abs(dx) * 0.4, zs[1] - Math.abs(dx) * 0.4, red, 1)
        const ix = (x + dx * (a + b) / 2) - Math.sign(x + X) * Math.abs(dz) * (SW - 0.08), iz = (z + dz * (a + b) / 2) - Math.sign(z + Z) * Math.abs(dx) * (SW - 0.08); rail.cyl(0.015, 0.015, 0.95, 0x1c2023, [ix, h + 0.45, iz], undefined, 5); if (s % 2) rail.ring(0.11, 0.011, 0x1c2023, [ix, h + 0.45, iz], [0, dx ? 0 : Math.PI / 2, 0], 6.3, 12) }
      const inx = -Math.sign(x + X) * Math.abs(dz) * (SW - 0.08), inz = -Math.sign(z + Z) * Math.abs(dx) * (SW - 0.08); rail.tube([[x + dx * SW + inx, y + 1.0, z + dz * SW + inz], [x + dx * (SW + len) + inx, y + FLIGHT + 1.02, z + dz * (SW + len) + inz]], 0.035, 0x5a3820, 2, 8)
      if (solid) { const L = Math.hypot(len, FLIGHT), an = Math.atan2(FLIGHT, len), mx = x + dx * (SW + len / 2), mz = z + dz * (SW + len / 2), cy = y + FLIGHT / 2; solids.rooms.push({ c: [o.x + mx, cy - 0.11, mz], h: dx ? [L / 2, 0.15, SW] : [SW, 0.15, L / 2], rz: dx ? dx * an : 0, rx: dz ? -dz * an : 0 }); solids.rooms.push({ c: [o.x + mx + inx, cy + 0.5, mz + inz], h: dx ? [L / 2, 0.6, 0.06] : [0.06, 0.6, L / 2], rz: dx ? dx * an : 0, rx: dz ? -dz * an : 0, sight: false }) }
      // wall behind each flight: panel, tall window, sconce
      const ox = Math.sign(x + X) * Math.abs(dz), oz = Math.sign(z + Z) * Math.abs(dx), wx = ox * (A + SW), wz = oz * (A + SW), my = y + FLIGHT / 2; k.ball(0.14, 0xffe2a8, [(ox ? wx - ox * 0.2 : 0) + (oz ? 2.3 : 0), my + 2.6, (oz ? wz - oz * 0.2 : 0) + (ox ? 2.3 : 0)])
      k.box(ox ? 0.1 : 1.5, 2.9, ox ? 1.5 : 0.1, 0xcfe0ea, [wx * 0.995, my + 3.2, wz * 0.995]).box(ox ? 0.2 : 1.8, 0.16, ox ? 1.8 : 0.2, 0xece2cb, [wx * 0.99, my + 1.7, wz * 0.99]).box(ox ? 0.2 : 1.8, 0.16, ox ? 1.8 : 0.2, 0xece2cb, [wx * 0.99, my + 4.7, wz * 0.99]).box(ox ? 0.14 : 0.06, 2.9, ox ? 0.06 : 0.14, 0xece2cb, [wx * 0.99, my + 3.2, wz * 0.99])
      if (i === 0) { // the door that exists only for someone who has been here before
        const d = new THREE.Group(), dk = new Kit().box(0.1, 2.5, 1.3, 0x1d4fbf, [0, 1.25, 0]).box(0.16, 2.7, 0.1, 0xf3ecd8, [0.03, 1.32, -0.7]).box(0.16, 2.7, 0.1, 0xf3ecd8, [0.03, 1.32, 0.7]).box(0.16, 0.12, 1.5, 0xf3ecd8, [0.03, 2.66, 0]).ball(0.05, 0xf3ecd8, [0.1, 1.15, 0.45]); d.add(new THREE.Mesh(dk.done(), new THREE.MeshBasicMaterial({ vertexColors: true }))); d.position.set(-A - SW + 0.08, y, z); d.visible = false; this.seams.push(d); g.add(d)
      }
      if (i === 2) k.box(0.1, 2.5, 1.3, 0x1d3c78, [A + SW - 0.08, y + 1.25, z]).box(0.16, 2.7, 0.1, 0xece2cb, [A + SW - 0.1, y + 1.3, z - 0.7]).box(0.16, 2.7, 0.1, 0xece2cb, [A + SW - 0.1, y + 1.3, z + 0.7])
    }
    const R = A + SW, lo = -2 * LAP - 0.3, hi = 3 * LAP, W = (a: number[], b: number[], c: number[], d: number[]) => S.quad(a, b, c, d, [0, 0, R * 2 / 3, 0, R * 2 / 3, (hi - lo) / 3, 0, (hi - lo) / 3], tone)
    W([-R, lo, -R], [R, lo, -R], [R, hi, -R], [-R, hi, -R]); W([R, lo, R], [-R, lo, R], [-R, hi, R], [R, hi, R]); W([R, lo, -R], [R, lo, R], [R, hi, R], [R, hi, -R]); W([-R, lo, R], [-R, lo, -R], [-R, hi, -R], [-R, hi, R])
    for (const s of [-1, 1]) { box('rooms', o.x + s * R, o.x + s * (R + 1), -12, 22, -R - 1, R + 1); box('rooms', o.x - R - 1, o.x + R + 1, -12, 22, s * R, s * (R + 1)) }
    this.mesh(S.build(), this.m.trim, g); this.mesh(T.build(), this.m.trim, g); this.mesh(carpet.build(), this.m.prop, g); this.mesh(k.done(), this.m.prop, g); this.mesh(rail.done(), this.m.gloss, g)
    for (const y of [-5, 3, 11]) this.lamp(g, 0, y + 1, 0, 46, 0xffdcae, 17); this.lamp(g, 0, 7, 0, 30, 0xbfd6ff, 14)
  }
  private buildPassage() {
    const o = ROOMS.passage, g = this.passage, F = new Soup(), S = new Soup(), k = new Kit(), gl = new Kit(), rr = rng(77), L = 24, W = 1.7, H = 4.2, a = new THREE.Color('#e8e0cc'), b = new THREE.Color('#2b3f5c'), tone = new THREE.Color('#c9b78f'); g.position.set(o.x, o.y, o.z)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 28; j++) F.slab(-W + i * W / 2, -W + (i + 1) * W / 2, 0, 0, 1 - (j + 1) * 0.9, 1 - j * 0.9, (i + j) % 2 ? a : b, 1, true)
    for (const s of [-1, 1]) {
      const q = [[s * W, 0, 1], [s * W, 0, 1 - L], [s * W, H, 1 - L], [s * W, H, 1]]; s > 0 ? S.quad(q[1], q[0], q[3], q[2], [0, 0, 8, 0, 8, 1.4, 0, 1.4], tone) : S.quad(q[0], q[1], q[2], q[3], [0, 0, 8, 0, 8, 1.4, 0, 1.4], tone); box('rooms', o.x + s * W, o.x + s * (W + 1), -1, 6, -L, 2)
      for (let z = 0; z > -L + 2; z -= 3) { k.box(0.16, H, 0.34, 0xa9843f, [s * (W - 0.06), H / 2, z - 0.1]); gl.ball(0.13, 0xffffff, [s * (W - 0.3), 2.7, z - 0.1]); this.theatre(k, s, W, z - 1.6, rr) }
    }
    for (let z = 0.4; z > -L + 1; z -= 1.5) k.ring(W, 0.05, 0x1c2a25, [0, H - 0.3, z], [0, 0, 0], Math.PI, 18)
    S.quad([-W, H + 1.4, -L + 1], [W, H + 1.4, -L + 1], [W, H + 1.4, 1], [-W, H + 1.4, 1], [0, 0, 1, 0, 1, 8, 0, 8], new THREE.Color('#31424a')); S.quad([-W, 0, 1 - L], [W, 0, 1 - L], [W, H + 1.4, 1 - L], [-W, H + 1.4, 1 - L], [0, 0, 1, 0, 1, 2, 0, 2], tone); S.quad([W, 0, 1], [-W, 0, 1], [-W, H + 1.4, 1], [W, H + 1.4, 1], [0, 0, 1, 0, 1, 2, 0, 2], tone)
    k.box(1.6, 2.8, 0.12, 0x3a2416, [0, 1.4, 1.08 - L]).box(0.14, 3, 0.2, 0xa9843f, [-0.86, 1.5, 1.08 - L]).box(0.14, 3, 0.2, 0xa9843f, [0.86, 1.5, 1.08 - L]).box(1.9, 0.14, 0.2, 0xa9843f, [0, 2.95, 1.08 - L]).ball(0.06, 0xd0a850, [0.55, 1.2, 1.18 - L])
    this.mesh(F.build(), this.m.gloss, g); this.mesh(S.build(), this.m.trim, g); this.mesh(k.done(), this.m.prop, g); this.mesh(gl.done(), this.m.lamp, g)
    box('rooms', o.x - 3, o.x + 3, -1, 0, -L - 2, 3); box('rooms', o.x - 3, o.x + 3, -1, 6, 1, 2); box('rooms', o.x - 3, o.x + 3, -1, 6, -L, 1 - L); for (const z of [-2, -9, -16, -21]) this.lamp(g, 0, 3.2, z, 14, 0xffc27a, 11)
  }
  /** A shop window holding a paper theatre: one lost street per case, in four layers of cut card. */
  private theatre(k: Kit, s: number, W: number, z: number, r: () => number) {
    k.box(0.02, 2.5, 2.3, 0x9fb4c6, [s * (W - 0.01), 1.85, z]).box(0.34, 0.07, 2.36, 0x7a4a28, [s * (W - 0.17), 0.58, z]); for (const e of [-1, 1]) k.box(0.3, 2.5, 0.06, 0x7a4a28, [s * (W - 0.15), 1.85, z + e * 1.14])
    const card = [0xb9c4cf, 0xd9cba6, 0xefe2c0, 0x3c5a86]
    for (let l = 0; l < 4; l++) { const X = W - 0.05 - l * 0.065; let u = -1.08; while (u < 0.95) { const w = Math.min(1.08 - u, 0.26 + r() * 0.26), h = [1.75, 1.35, 0.9, 0.34][l] * (0.8 + r() * 0.3), c = z + u + w / 2, at = (y: number, d = 0, o = 0): [number, number, number] => [s * (X - o), 0.62 + y, c + d]; if (l < 3) { k.box(0.012, h, w - 0.01, card[l], at(h / 2)).box(0.012, h * 0.1, w * 0.78, 0x54667c, at(h * 1.05)).box(0.012, h * 0.07, w * 0.5, 0x54667c, at(h * 1.13)).box(0.012, 0.12, 0.04, 0xa4572f, at(h * 1.18, w * 0.16)); const n = Math.max(2, Math.floor(w / 0.1)), f = Math.floor(h / 0.17); for (let i = 0; i < n; i++) for (let j = 0; j < f; j++) k.box(0.004, 0.085, 0.036, r() < 0.3 ? 0xf0b85a : 0x2a3a52, at(0.11 + j * 0.165, (i + 0.5) / n * w - w / 2, 0.009)) } else k.add(new THREE.SphereGeometry(0.1, 7, 5), 0x4f6b3a, at(h * 0.8), [0, 0, 0], [0.12, 1.1, 1]).box(0.01, h * 0.7, 0.02, 0x4a3322, at(h * 0.35)); u += w + (l === 3 ? 0.14 : 0) } }
  }
  private buildArchive() {
    const o = ROOMS.archive, g = this.archive, F = new Soup(), S = new Soup(), P = new Soup(), k = new Kit(), { w: W, h: H } = ARCH, a = new THREE.Color('#ddd2b8'), b = new THREE.Color('#33475f'), tone = new THREE.Color('#cbb78d'), r = rng(31); g.position.set(o.x, o.y, o.z)
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) F.slab(-W + i, -W + i + 1, 0, 0, -W + j, -W + j + 1, (i + j) % 2 ? a : b, 1, true)
    // the east wall is paved like a floor, which is the hint
    for (let j = 0; j < 16; j++) for (let y = 0; y < 12; y++) { const z = -W + j; P.quad([W, y, z], [W, y, z + 1], [W, y + 1, z + 1], [W, y + 1, z], [0, 0, 1, 0, 1, 1, 0, 1], (j + y) % 2 ? a : b) }
    const q = (A: number[], B: number[], C: number[], D: number[]) => S.quad(A, B, C, D, [0, 0, 5, 0, 5, 4, 0, 4], tone); q([-W, 0, -W], [W, 0, -W], [W, H, -W], [-W, H, -W]); q([W, 0, W], [-W, 0, W], [-W, H, W], [W, H, W]); q([-W, 0, W], [-W, 0, -W], [-W, H, -W], [-W, H, W]); S.quad([-W, H, -W], [W, H, -W], [W, H, W], [-W, H, W], [0, 0, 5, 0, 5, 5, 0, 5], new THREE.Color('#5d7288'))
    // plan chests, floor to gallery
    const chest = (x: number, z: number, ry: number) => { const c = Math.cos(ry), s = Math.sin(ry), at = (u: number, v: number, y: number): [number, number, number] => [x + u * c + v * s, y, z - u * s + v * c]; k.box(2.5, 4.6, 0.8, 0x4a2e1a, at(0, 0.4, 2.3), [0, ry, 0]); for (let i = 0; i < 14; i++) { k.box(2.36, 0.27, 0.05, [0x6a4427, 0x734b2b, 0x5f3c22][i % 3], at(0, 0.82, 0.3 + i * 0.31), [0, ry, 0]); for (const u of [-0.7, 0.7]) k.box(0.2, 0.05, 0.05, 0xc29a4c, at(u, 0.87, 0.3 + i * 0.31), [0, ry, 0]) } for (let i = 0; i < 7; i++) k.add(new THREE.CylinderGeometry(0.05, 0.05, 0.9 + r(), 10), [0xefe4c8, 0xdccfa9, 0xbfd0e4][i % 3], at(-1 + i * 0.33, 0.4, 5.1), [0.1 - r() * 0.2, 0, 0.14 - r() * 0.28]) }
    for (const z of [-6, -3.2, -0.4, 2.4, 5.2]) chest(-W, z, Math.PI / 2); for (const x of [-5.5, -2.7, 0.1, 2.9]) chest(x, -W, 0)
    box('rooms', o.x - W, o.x - W + 0.9, 0, 5, -7.3, 6.5); box('rooms', o.x - 6.8, o.x + 4.2, 0, 5, -W, -W + 0.9)
    // draughtsman's table
    k.box(2.6, 0.08, 1.5, 0x7d5733, [-1.5, 1.05, 1.5], [0.16, 0, 0]).box(0.09, 1, 0.09, 0x4a2e1a, [-2.6, 0.5, 1]).box(0.09, 1, 0.09, 0x4a2e1a, [-0.4, 0.5, 1]).box(0.09, 0.9, 0.09, 0x4a2e1a, [-2.6, 0.45, 2]).box(0.09, 0.9, 0.09, 0x4a2e1a, [-0.4, 0.45, 2]).box(2.1, 0.01, 1.15, 0xf2e9d2, [-1.5, 1.1, 1.5], [0.16, 0, 0]).box(1.5, 0.02, 0.06, 0xb78a3c, [-1.5, 1.12, 1.35], [0.16, 0.2, 0]); box('rooms', o.x - 2.8, o.x - 0.2, 0, 1, 0.8, 2.2, false)
    // plinth, growing sideways out of the paved wall
    k.add(new THREE.CylinderGeometry(0.34, 0.5, 1.0, 20), 0xe8e0cc, [W - 0.5, ARCH.plinthY, 0], [0, 0, Math.PI / 2]).add(new THREE.CylinderGeometry(0.44, 0.38, 0.1, 20), 0xb78a3c, [W - 1.04, ARCH.plinthY, 0], [0, 0, Math.PI / 2]); box('rooms', o.x + W - 1.05, o.x + W, ARCH.plinthY - 0.4, ARCH.plinthY + 0.4, -0.4, 0.4, false)
    k.box(1.9, 3, 0.12, 0x3a2416, [3, 1.5, W - 0.06]).box(0.16, 3.2, 0.22, 0xa9843f, [2, 1.6, W - 0.1]).box(0.16, 3.2, 0.22, 0xa9843f, [4, 1.6, W - 0.1]).box(2.2, 0.16, 0.22, 0xa9843f, [3, 3.15, W - 0.1])
    this.ticket = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.6), [0, 1, 2, 3, 4, 5].map(i => i === 1 ? new THREE.MeshStandardMaterial({ map: makeTicket(), roughness: 0.8, emissive: 0xffe0a8, emissiveIntensity: 0.12 }) : new THREE.MeshStandardMaterial({ color: 0xd8b98a }))); this.ticket.position.set(W - 1.45, ARCH.plinthY, 0); g.add(this.ticket)
    const spot = new THREE.SpotLight(0xfff0d0, 240, 20, 0.34, 0.6, 1.8); spot.position.set(-4, 11, 0); spot.target = this.ticket; g.add(spot)
    this.mesh(F.build(), this.m.gloss, g); this.mesh(P.build(), this.m.gloss, g); this.mesh(S.build(), this.m.trim, g); this.mesh(k.done(), this.m.prop, g); this.lamp(g, -3, 6, 2, 60, 0xffcf96, 20); this.lamp(g, 4, 9, -3, 40, 0xbfd4f2, 18); this.lamp(g, 3, 3, 5, 24)
    box('rooms', o.x - W - 1, o.x + W + 1, -1, 0, -W - 1, W + 1); box('rooms', o.x - W - 1, o.x + W + 1, H, H + 1, -W - 1, W + 1); for (const s of [-1, 1]) { box('rooms', o.x + s * W, o.x + s * (W + 1), 0, H, -W, W); box('rooms', o.x - W, o.x + W, 0, H, s * W, s * (W + 1)) }
  }
  /** The Margin: the undrawn edge of the sheet. Half-finished façades stand in spilled ink. */
  private buildMargin() {
    const o = ROOMS.margin, g = this.margin, r = rng(66); g.position.set(o.x, o.y, o.z)
    const sm = new THREE.MeshStandardMaterial({ color: 0x05070d, roughness: 0.16, metalness: 0.55, normalMap: (this.m.trimI as THREE.MeshStandardMaterial).normalMap!.clone(), normalScale: new THREE.Vector2(0.5, 0.5) }); sm.normalMap!.repeat.set(34, 34); sm.normalMap!.needsUpdate = true; this.sea = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), sm); g.add(this.sea)
    const pg = new THREE.PlaneGeometry(70, 50, 60, 40).rotateX(-Math.PI / 2), p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.9 - (Math.max(0, -z - 4 + Math.sin(x * 0.3) * 2) * 0.16) + Math.sin(x * 0.8 + z) * 0.05) } pg.computeVertexNormals(); const shore = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: 0xe6dcc2, roughness: 1 })); shore.position.z = 16; g.add(shore)
    for (let i = 0; i < 9; i++) { const ch = new Chunk(), b = { x0: -8, x1: 8, z0: -7, z1: 7 }; for (const d of designBlock(b, 200 + i, false, 5)) haussmann(ch, { ...d, awning: null, weather: 1.6 }, () => true); const t = ch.build(this.m, false); for (const a of [ch.lines, ch.detail]) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); t.add(new THREE.LineSegments(lg, this.ink)) } t.position.set((i - 4) * 23 + r() * 8, -4 - r() * 9, -34 - r() * 46 - Math.abs(i - 4) * 3); t.rotation.set((r() - 0.5) * 0.34, r() * 3, (r() - 0.5) * 0.5); t.userData.sink = 0.05 + r() * 0.12; g.add(t) }
    const l = new THREE.DirectionalLight(0xbfcfee, 1.5); l.position.set(-20, 30, 20); g.add(l, l.target); void WHITE
  }
}
