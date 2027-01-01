import * as THREE from 'three'
import { Kit } from './geo'
import { rng } from './noise'
type T3 = [number, number, number]

/* Every generator returns geometry only; City decides how many and where, and instances them. */
export function lampGeo() {
  const iron = new Kit().lathe([[0.24, 0], [0.24, 0.12], [0.18, 0.2], [0.2, 0.5], [0.12, 0.62], [0.075, 0.9], [0.06, 2.6], [0.085, 2.66], [0.05, 2.74], [0.042, 3.5], [0.08, 3.56], [0.05, 3.62]], 0x1c2a25, [0, 0, 0], 12)
  iron.tube([[-0.26, 3.3, 0], [0, 3.38, 0], [0.26, 3.3, 0]], 0.018, 0x1c2a25, 8); for (const s of [-1, 1]) iron.ring(0.1, 0.014, 0x1c2a25, [s * 0.13, 3.24, 0], [0, 0, s > 0 ? 2.4 : -0.7], 4.6, 12)
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; iron.tube([[Math.cos(a) * 0.1, 3.62, Math.sin(a) * 0.1], [Math.cos(a) * 0.19, 4.12, Math.sin(a) * 0.19]], 0.012, 0x1c2a25, 2, 5) }
  iron.lathe([[0.22, 4.12], [0.23, 4.16], [0.13, 4.3], [0.06, 4.34], [0.07, 4.42], [0.01, 4.56]], 0x1c2a25, [0, 0, 0], 8)
  return { iron: iron.done(), glass: new Kit().cyl(0.165, 0.09, 0.48, 0xffffff, [0, 3.88, 0], undefined, 4).done() }
}
export function treeGeo(seed: number) {
  const r = rng(seed), wood = new Kit(), tips: T3[] = []
  const limb = (a: THREE.Vector3, d: THREE.Vector3, len: number, rad: number, lv: number) => {
    const b = a.clone().addScaledVector(d, len), m = a.clone().lerp(b, 0.5).add(new THREE.Vector3(r() - 0.5, 0, r() - 0.5).multiplyScalar(len * 0.16))
    const c = new THREE.CatmullRomCurve3([a, m, b]), g = new THREE.TubeGeometry(c, lv ? 4 : 8, rad, lv ? 5 : 9), p = g.attributes.position, seg = lv ? 4 : 8, sd = lv ? 5 : 9, v = new THREE.Vector3(), q = new THREE.Vector3()
    for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); const k = 1 - 0.42 * (i / seg) + (lv ? 0 : 0.5 * Math.max(0, 1 - i * 0.9)); for (let j = 0; j <= sd; j++) { const n = i * (sd + 1) + j; v.fromBufferAttribute(p, n).sub(q).multiplyScalar(k).add(q); p.setXYZ(n, v.x, v.y, v.z) } }
    const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * (lv ? 1 : 2), u.getX(i) * len * 0.6)
    wood.add(g, 0xffffff); if (lv >= 2) { tips.push([b.x, b.y, b.z], [m.x, m.y + 0.2, m.z]); return }
    for (let i = 0, n = lv ? 3 : 5; i < n; i++) { const t = (i / n) * 6.28 + r() * 1.2, o = new THREE.Vector3(Math.cos(t), 0.75 + r() * 0.6, Math.sin(t)).normalize(); limb(b.clone().addScaledVector(d, -r() * len * 0.2), d.clone().multiplyScalar(0.45).add(o).normalize(), len * (0.5 + r() * 0.2), rad * 0.5, lv + 1) }
  }
  limb(new THREE.Vector3(), new THREE.Vector3((r() - 0.5) * 0.08, 1, (r() - 0.5) * 0.08).normalize(), 3.5, 0.2, 0)
  // leaf cards borrow a spherical normal, which lights the crown as one soft volume
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), ctr = new THREE.Vector3(0, 5.9, 0)
  for (const t of tips) for (let c = 0; c < 4; c++) {
    const s = 0.75 + r() * 0.55, o = new THREE.Vector3(t[0] + (r() - 0.5) * 1.1, t[1] + (r() - 0.3) * 0.8, t[2] + (r() - 0.5) * 1.1), k = pos.length / 3; q.setFromEuler(e.set(r() * 6.28, r() * 6.28, r() * 6.28))
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x * s, y * s, 0).applyQuaternion(q).add(o); pos.push(v.x, v.y, v.z); v.sub(ctr).normalize(); nor.push(v.x, v.y * 0.7 + 0.5, v.z); uv.push((x + 1) / 2, (y + 1) / 2) }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const leaves = new THREE.BufferGeometry(); leaves.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaves.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); leaves.setIndex(idx)
  return { wood: wood.done(), leaves }
}
export function grateGeo() { const k = new Kit(); for (let i = 1; i < 6; i++) k.ring(0.16 + i * 0.11, 0.014, 0x2a2d2c, [0, 0.01, 0], [Math.PI / 2, 0, 0], 6.3, 22); for (let i = 0; i < 12; i++) k.box(0.62, 0.016, 0.02, 0x2a2d2c, [Math.cos(i * 0.5236) * 0.48, 0.01, Math.sin(i * 0.5236) * 0.48], [0, -i * 0.5236, 0]); return k.done() }
/** Bentwood-and-cane terrace chair. Seat height 0.45, faces +z. */
export function chairGeo() {
  const k = new Kit(), w = 0xa8743c, c = 0xd9c79a
  for (const x of [-0.19, 0.19]) { k.tube([[x, 0, 0.19], [x, 0.44, 0.18]], 0.014, w, 2); k.tube([[x * 1.05, 0, -0.22], [x, 0.44, -0.18], [x * 0.98, 0.72, -0.22], [x * 0.7, 0.88, -0.25], [0, 0.92, -0.26]], 0.014, w, 10) }
  k.add(new THREE.CylinderGeometry(0.225, 0.215, 0.03, 18), c, [0, 0.45, 0]).ring(0.222, 0.014, 0x1f4a38, [0, 0.455, 0], [Math.PI / 2, 0, 0])
  k.tube([[-0.18, 0.22, 0.19], [0.18, 0.22, 0.19]], 0.009, w, 1).tube([[-0.19, 0.2, -0.2], [-0.19, 0.2, 0.19]], 0.009, w, 1).tube([[0.19, 0.2, -0.2], [0.19, 0.2, 0.19]], 0.009, w, 1)
  for (let i = 0; i < 5; i++) { k.box(0.34, 0.03, 0.008, i % 2 ? 0x1f4a38 : c, [0, 0.55 + i * 0.062, -0.205 - i * 0.008], [0.1, 0, 0]); k.box(0.022, 0.3, 0.01, c, [-0.13 + i * 0.065, 0.67, -0.212], [0.1, 0, 0]) }
  return k.done()
}
export const tableGeo = () => new Kit().lathe([[0, 0.72], [0.33, 0.72], [0.34, 0.735], [0.33, 0.75], [0, 0.75]], 0xe8e2d4, [0, 0, 0], 24).ring(0.338, 0.012, 0xb78a3c, [0, 0.735, 0], [Math.PI / 2, 0, 0], 6.3, 24).lathe([[0.05, 0.72], [0.03, 0.66], [0.028, 0.3], [0.05, 0.16], [0.06, 0.1]], 0x1c1f20, [0, 0, 0], 10)
  .tube([[0, 0.14, 0], [0.16, 0.1, 0], [0.27, 0.01, 0]], 0.02, 0x1c1f20, 6).tube([[0, 0.14, 0], [-0.08, 0.1, 0.14], [-0.14, 0.01, 0.24]], 0.02, 0x1c1f20, 6).tube([[0, 0.14, 0], [-0.08, 0.1, -0.14], [-0.14, 0.01, -0.24]], 0.02, 0x1c1f20, 6).done()
export const cupGeo = () => new Kit().lathe([[0, 0], [0.065, 0.004], [0.075, 0.014], [0.03, 0.01]], 0xf3efe4, [0, 0, 0], 16).lathe([[0.022, 0.01], [0.034, 0.03], [0.04, 0.066], [0.036, 0.066], [0.03, 0.03]], 0xf3efe4, [0, 0, 0], 16).lathe([[0, 0.055], [0.036, 0.055]], 0x2a150a, [0, 0, 0], 14).ring(0.016, 0.005, 0xf3efe4, [0.048, 0.038, 0], [0, 0, 0], 6.3, 10).done()
export const fruitGeo = () => new Kit().ball(0.045, 0xdb7a1c, [0, 0, 0], [1, 0.94, 1], 12).cyl(0.006, 0.006, 0.008, 0x35501c, [0, 0.043, 0], undefined, 5).done()
export const crateGeo = () => { const k = new Kit(); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box(0.7, 0.07, 0.014, 0x9b7546, [0, 0.05 + i * 0.1, s * 0.22]).box(0.014, 0.07, 0.44, 0x8d693d, [s * 0.35, 0.05 + i * 0.1, 0]); k.box(0.7, 0.02, 0.44, 0x7d5c34, [0, 0.01, 0]); for (let i = 0; i < 28; i++) k.ball(0.046, [0xdb7a1c, 0xe08a22, 0xc96512][i % 3], [-0.29 + (i % 7) * 0.097, 0.27 + (i % 2) * 0.03, -0.15 + Math.floor(i / 7) * 0.1], [1, 1, 1], 8); return k.done() }

export function carGeo(kind: 'hatch' | 'saloon' | 'bus') {
  const body = new Kit(), dark = new Kit(), W = kind === 'bus' ? 2.5 : 1.72
  const wheel = (z: number, R: number) => { for (const s of [-1, 1]) { const x = s * (W / 2 - 0.1); dark.ring(R * 0.76, R * 0.25, 0x121314, [x, R, z], [0, Math.PI / 2, 0], 6.3, 22).cyl(R * 0.62, R * 0.62, 0.15, 0x9a9da0, [x, R, z], [0, 0, Math.PI / 2], 18).cyl(R * 0.16, R * 0.16, 0.19, 0x44474a, [x, R, z], [0, 0, Math.PI / 2], 8); for (let i = 0; i < 6; i++) dark.box(0.17, R * 0.3, 0.035, 0x35383a, [x, R + Math.cos(i * 1.047) * R * 0.38, z + Math.sin(i * 1.047) * R * 0.38], [i * 1.047, 0, 0]) } }
  if (kind === 'bus') {
    body.extrude([[-5.4, 0.42], [5.3, 0.42], [5.5, 0.7], [5.45, 1.35], [-5.5, 1.35], [-5.5, 0.6]], W, 0.1, 0xffffff).extrude([[-5.46, 2.55], [5.2, 2.55], [5.1, 2.86], [4.8, 2.98], [-5.2, 2.98], [-5.44, 2.85]], W, 0.1, 0xe9e3d2)
    dark.extrude([[-5.4, 1.25], [5.42, 1.25], [5.24, 2.6], [-5.42, 2.6]], W - 0.05, 0.03, 0x0d1316)
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) body.box(0.05, 1.28, 0.1, 0xe9e3d2, [s * (W / 2 - 0.005), 1.95, -4.9 + i * 1.4])
    dark.box(1.5, 0.26, 0.05, 0xf2c14a, [0, 2.72, 5.16]); for (const s of [-1, 1]) dark.ball(0.13, 0xfff3d4, [s * 0.95, 0.78, 5.44], [1, 0.8, 0.5]).box(0.26, 0.14, 0.04, 0x9c1414, [s * 1.0, 0.85, -5.5]); wheel(3.3, 0.48); wheel(-3.2, 0.48)
  } else {
    const sal = kind === 'saloon', f = sal ? 2.15 : 1.78, b = sal ? -2.15 : -1.72
    const arch = (z: number): [number, number][] => Array.from({ length: 9 }, (_, i) => { const a = Math.PI - (i / 8) * Math.PI; return [z + Math.cos(a) * 0.37, 0.27 + Math.sin(a) * 0.39] as [number, number] })
    const fz = f - 0.72, bz = b + 0.7
    body.extrude([[b + 0.05, 0.27], ...arch(bz), ...arch(fz), [f - 0.02, 0.27], [f + 0.04, 0.5], [f - 0.05, 0.7], [f - 0.45, 0.84], [f - 1.05, 0.93], [b + (sal ? 0.95 : 0.3), 0.97], [b + 0.12, 0.92], [b, 0.72]], W, 0.1, 0xffffff, [0, 0, 0], 4)
    const g: [number, number][] = sal ? [[f - 1.15, 0.86], [f - 1.82, 1.38], [b + 1.45, 1.42], [b + 0.7, 0.9]] : [[f - 0.95, 0.86], [f - 1.55, 1.42], [b + 0.5, 1.47], [b + 0.08, 0.92]]
    dark.extrude(g, W - 0.22, 0.09, 0x0c1114, [0, 0, 0], 3); const roof: [number, number][] = [[g[1][0] - 0.02, g[1][1] - 0.035], [g[1][0] - 0.16, g[1][1] + 0.035], [g[2][0] + 0.12, g[2][1] + 0.035], [g[2][0], g[2][1] - 0.035]]; body.extrude(roof, W - 0.24, 0.05, 0xffffff)
    const mid = (g[1][0] + g[2][0]) / 2; for (const s of [-1, 1]) {
      body.add(new THREE.BoxGeometry(0.03, 0.56, 0.08), 0xffffff, [s * (W / 2 - 0.13), 1.15, mid - 0.05], [0, 0, s * 0.03]); dark.box(0.012, 0.02, 0.16, 0x8b8f92, [s * (W / 2 + 0.004), 0.8, mid - 0.25]).ball(0.09, 0x15181a, [s * (W / 2 + 0.07), 0.97, g[0][0] - 0.25], [0.8, 0.62, 0.5])
      dark.ball(0.14, 0xf4f2e6, [s * (W / 2 - 0.27), 0.64, f - 0.05], [1.15, 0.72, 0.5], 12).box(0.2, 0.17, 0.05, 0x8e1210, [s * (W / 2 - 0.2), 0.74, b + 0.02]).box(0.02, 0.012, 1.5, 0x0c0d0e, [s * (W / 2 + 0.001), 0.48, 0])
    }
    dark.box(0.52, 0.11, 0.02, 0xe9e7dc, [0, 0.45, f + 0.045]).box(0.52, 0.11, 0.02, 0xd8b32c, [0, 0.52, b - 0.01]).box(0.9, 0.1, 0.03, 0x131516, [0, 0.58, f + 0.01]).box(W - 0.25, 0.13, 0.06, 0x202325, [0, 0.33, f + 0.01]).box(W - 0.25, 0.13, 0.06, 0x202325, [0, 0.33, b - 0.01])
    wheel(fz, 0.3); wheel(bz, 0.3)
  }
  return { body: body.done(), dark: dark.done() }
}
/** A 1900 fiacre with its horse, facing +z. */
export function fiacreGeo() {
  const k = new Kit(), coat = 0x4a2a17, blk = 0x17181a, body = 0x1f2f3c
  const wh = (R: number, x: number, z: number) => { k.ring(R, 0.032, blk, [x, R, z], [0, Math.PI / 2, 0], 6.3, 26).cyl(0.07, 0.07, 0.16, 0xa97c32, [x, R, z], [0, 0, Math.PI / 2], 8); for (let i = 0; i < 10; i++) k.add(new THREE.CylinderGeometry(0.014, 0.018, R, 5), 0x7e2b20, [x, R + Math.cos(i * 0.628) * R / 2, z + Math.sin(i * 0.628) * R / 2], [i * 0.628, 0, 0]) }
  for (const s of [-1, 1]) { wh(0.56, s * 0.78, -1.5); wh(0.42, s * 0.7, 0.15); k.tube([[s * 0.42, 0.75, 0.3], [s * 0.45, 0.95, 1.6], [s * 0.38, 1.05, 2.9]], 0.03, 0x6b4a25, 6); k.ball(0.09, 0xffdf9a, [s * 0.68, 1.55, -0.3]).cyl(0.02, 0.06, 0.14, 0xa97c32, [s * 0.68, 1.69, -0.3]) }
  k.extrude([[-1.95, 0.9], [-1.5, 0.58], [-0.6, 0.55], [-0.35, 0.95], [-0.38, 2.05], [-0.7, 2.2], [-1.85, 2.16], [-2.0, 1.9]], 1.24, 0.08, body).extrude([[-1.6, 1.25], [-0.62, 1.25], [-0.62, 1.95], [-1.6, 1.95]], 1.28, 0.02, 0x0c1013).box(1.0, 0.1, 0.55, blk, [0, 1.3, 0.12]).extrude([[-0.3, 0.7], [0.45, 0.62], [0.72, 0.95], [0.3, 1.25], [-0.3, 1.25]], 1.0, 0.05, body)
  // coachman
  k.lathe([[0.001, 2.12], [0.17, 2.05], [0.2, 1.75], [0.24, 1.35]], 0x22201f, [0, 0, 0.05], 10).ball(0.11, 0xc98f6b, [0, 2.25, 0.07], [0.85, 1.1, 0.95]).lathe([[0, 2.58], [0.11, 2.58], [0.1, 2.36], [0.17, 2.34], [0.1, 2.33]], 0x111111, [0, 0, 0.06], 12).tube([[0.2, 1.95, 0.05], [0.24, 1.65, 0.3], [0.1, 1.6, 0.52]], 0.05, 0x22201f, 6).tube([[-0.2, 1.95, 0.05], [-0.24, 1.65, 0.3], [-0.1, 1.6, 0.52]], 0.05, 0x22201f, 6).tube([[0, 1.6, 0.52], [0, 1.45, 1.7], [0, 1.62, 3.0]], 0.01, 0x3c2513, 8)
  // horse
  k.ball(0.36, coat, [0, 1.2, 2.55], [0.82, 0.95, 0.95], 14).ball(0.37, coat, [0, 1.22, 1.75], [0.86, 0.98, 1.0], 14).lathe([[0.3, -0.45], [0.33, 0], [0.3, 0.45]], coat, [0, 0, 0], 14); const g = k.list.pop()!; g.rotateX(Math.PI / 2); g.translate(0, 1.2, 2.15); k.list.push(g)
  k.tube([[0, 1.35, 2.7], [0, 1.72, 2.98], [0, 1.98, 3.12]], 0.15, coat, 8, 10).ball(0.12, coat, [0, 2.0, 3.18], [0.8, 1, 1.15]).add(new THREE.CylinderGeometry(0.062, 0.1, 0.42, 10), coat, [0, 1.86, 3.38], [-0.95 + Math.PI, 0, 0]).tube([[0, 2.12, 3.1], [0, 1.9, 2.88], [0, 1.55, 2.65]], 0.05, 0x120c08, 8).tube([[0, 1.35, 1.4], [0, 1.1, 1.24], [0, 0.65, 1.2]], 0.055, 0x120c08, 8)
  for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.035, 0.13, 6), coat, [s * 0.06, 2.15, 3.14]); for (const [z, o] of [[2.72, 0.12 * s], [1.6, -0.14 * s]]) k.tube([[s * 0.17, 1.15, z], [s * 0.17, 0.62, z + o * 0.6], [s * 0.17, 0.08, z + o]], 0.058, coat, 8, 7).cyl(0.05, 0.075, 0.09, 0x141210, [s * 0.17, 0.045, z + o]) }
  k.ring(0.3, 0.035, 0x2a160c, [0, 1.38, 2.72], [0.5, 0, 0])
  return k.done()
}
export function bikeGeo() {
  const k = new Kit(), c = 0x2f5d57
  for (const z of [-0.52, 0.52]) { k.ring(0.33, 0.016, 0x141414, [0, 0.34, z], [0, Math.PI / 2, 0], 6.3, 26); for (let i = 0; i < 9; i++) k.add(new THREE.CylinderGeometry(0.003, 0.003, 0.64, 3), 0xb9bcbf, [0, 0.34, z], [i * 0.349, 0, 0]) }
  const t = (a: T3, b: T3, r = 0.014) => k.tube([a, b], r, c, 1); t([0, 0.34, -0.52], [0, 0.3, -0.06]); t([0, 0.34, -0.52], [0, 0.78, -0.17]); t([0, 0.3, -0.06], [0, 0.84, -0.19], 0.017); t([0, 0.3, -0.06], [0, 0.74, 0.34], 0.018); t([0, 0.78, -0.17], [0, 0.82, 0.32], 0.016); t([0, 0.9, 0.3], [0, 0.34, 0.52])
  k.tube([[-0.25, 0.97, 0.12], [-0.22, 0.99, 0.26], [0, 0.94, 0.32], [0.22, 0.99, 0.26], [0.25, 0.97, 0.12]], 0.012, 0xa9acae, 12).ball(0.1, 0x3a2112, [0, 0.88, -0.2], [0.75, 0.35, 1.25]).ring(0.09, 0.008, 0x8d9092, [0.03, 0.3, -0.06], [0, Math.PI / 2, 0]).box(0.32, 0.2, 0.24, 0x9f7a4a, [0, 0.84, 0.52])
  return k.done()
}
export function kioskGeo() {
  const g = new Kit(), N = 8; g.lathe([[1.25, 0], [1.25, 0.18], [1.18, 0.24], [1.18, 0.95], [1.22, 1.0]], 0xffffff, [0, 0, 0], N).lathe([[1.3, 2.5], [1.75, 2.45], [1.78, 2.55], [1.35, 2.85], [1.05, 3.15], [0.75, 3.75], [0.32, 4.1], [0.3, 4.3], [0.36, 4.35], [0.08, 4.6], [0.03, 5.1]], 0xffffff, [0, 0, 0], 24).cyl(1.18, 1.18, 0.35, 0xffffff, [0, 2.45, 0], undefined, N)
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.283; g.cyl(0.055, 0.055, 1.6, 0xffffff, [Math.cos(a) * 1.15, 1.7, Math.sin(a) * 1.15], undefined, 6).ball(0.06, 0xffffff, [Math.cos(a) * 1.7, 2.66, Math.sin(a) * 1.7]) }
  const press = new Kit(); for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / N) * 6.283; press.add(new THREE.PlaneGeometry(0.84, 1.45), 0xffffff, [Math.sin(a + 0.4) * 1.08, 1.75, Math.cos(a + 0.4) * 1.08], [0, a + 0.4, 0]) }
  return { green: g.done(), press: press.done() }
}
/** Cast-iron drinking fountain of our own design: a compass rose on a fluted stem. */
export const fountainGeo = () => { const k = new Kit().lathe([[1.1, 0], [1.1, 0.25], [0.95, 0.32], [0.9, 0.62], [1.02, 0.7], [0.96, 0.72], [0.82, 0.55], [0.2, 0.5], [0.24, 0.9], [0.13, 1.1], [0.12, 1.7], [0.3, 1.85], [0.62, 2.0], [0.66, 2.06], [0.1, 2.0], [0.09, 2.3], [0.16, 2.36]], 0xffffff, [0, 0, 0], 28); for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(0.06, i % 2 ? 0.3 : 0.55, 4), 0xffffff, [Math.sin(i * 0.785) * 0.2, 2.72 + Math.cos(i * 0.785) * 0.2, 0], [0, 0, -i * 0.785]); return k.ring(0.17, 0.03, 0xffffff, [0, 2.72, 0]).done() }
export const bollardGeo = () => new Kit().lathe([[0.07, 0], [0.07, 0.08], [0.05, 0.12], [0.045, 0.8], [0.07, 0.84], [0.06, 0.92], [0.01, 0.98]], 0x1c2a25, [0, 0, 0], 10).done()
