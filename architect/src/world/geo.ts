import * as THREE from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Growable indexed mesh used for everything that is merged rather than instanced. */
export class Soup {
  p: number[] = []; n: number[] = []; t: number[] = []; c: number[] = []; i: number[] = []
  get empty() { return this.i.length === 0 }
  quad(a: number[], b: number[], c: number[], d: number[], uv: number[], col: THREE.Color) {
    const k = this.p.length / 3
    // diagonals, not edges: a quad with two corners together is still a valid triangle
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l
    this.p.push(...a, ...b, ...c, ...d)
    for (let j = 0; j < 4; j++) { this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b) }
    this.t.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  /** Axis-aligned slab with world-scaled UVs. */
  slab(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: THREE.Color, s: number, topOnly = false) {
    const q = (a: number[], b: number[], c: number[], d: number[], uv: number[]) => this.quad(a, b, c, d, uv.map(v => v / s), col)
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0, -z1, x1, -z1, x1, -z0, x0, -z0])
    if (topOnly) return
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, x1, y0, x1, y1, x0, y1])
    q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [-x1, y0, -x0, y0, -x0, y1, -x1, y1])
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [-z1, y0, -z0, y0, -z0, y1, -z1, y1])
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0, y0, z1, y0, z1, y1, z0, y1])
  }
  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i)
    return g
  }
}
/** Lathes come out inside-out when their profile runs downwards; this settles it by measurement. */
export function outward(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal; let s = 0
  for (let i = 0; i < p.count; i++) s += p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)
  if (s < 0) { for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const x = g.index!; for (let i = 0; i < x.count; i += 3) { const a = x.getX(i); x.setX(i, x.getX(i + 2)); x.setX(i + 2, a) } }
  return g
}
const M = new THREE.Matrix4(), E = new THREE.Euler(), Qn = new THREE.Quaternion(), VP = new THREE.Vector3(), VS = new THREE.Vector3()
type T3 = [number, number, number]
/** Small vertex-coloured models assembled from shaped primitives and merged once. */
export class Kit {
  list: THREE.BufferGeometry[] = []
  add(g: THREE.BufferGeometry, color: number | string, at: T3 = [0, 0, 0], rot: T3 = [0, 0, 0], sc: T3 = [1, 1, 1], limb?: number, slot?: number) {
    let k = g.index ? g.toNonIndexed() : g
    for (const a of Object.keys(k.attributes)) if (!['position', 'normal', 'uv'].includes(a)) k.deleteAttribute(a)
    k = k.applyMatrix4(M.compose(VP.set(...at), Qn.setFromEuler(E.set(...rot)), VS.set(...sc)))
    const n = k.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
    k.setAttribute('color', new THREE.BufferAttribute(a, 3))
    if (limb !== undefined) {
      k.setAttribute('aLimb', new THREE.BufferAttribute(new Float32Array(n).fill(limb), 1)); k.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(n).fill(slot ?? 0), 1))
    }
    this.list.push(k); return this
  }
  box(w: number, h: number, d: number, c: number | string, at: T3, rot?: T3) { return this.add(new THREE.BoxGeometry(w, h, d), c, at, rot) }
  cyl(r0: number, r1: number, h: number, c: number | string, at: T3, rot?: T3, seg = 10) { return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), c, at, rot) }
  ball(r: number, c: number | string, at: T3, sc?: T3, seg = 10) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), c, at, undefined, sc) }
  ring(r: number, t: number, c: number | string, at: T3, rot?: T3, arc = Math.PI * 2, seg = 20) { return this.add(new THREE.TorusGeometry(r, t, 6, seg, arc), c, at, rot) }
  lathe(pts: [number, number][], c: number | string, at: T3 = [0, 0, 0], seg = 14, sc?: T3) { return this.add(outward(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg)), c, at, undefined, sc) }
  tube(pts: T3[], r: number, c: number | string, seg = 14, sides = 6) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, sides), c) }
  /** Side silhouette in (z, y), extruded across x with a rounded edge. */
  extrude(pts: [number, number][], width: number, bevel: number, c: number | string, at: T3 = [0, 0, 0], seg = 3) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])))
    const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 8 })
    g.translate(0, 0, -(width - bevel * 2) / 2)
    return this.add(toCreasedNormals(g, 0.62), c, at, [0, -Math.PI / 2, 0])
  }
  done() { const g = mergeGeometries(this.list, false)!; g.computeBoundingSphere(); return g }
}
export const WHITE = new THREE.Color(1, 1, 1)
