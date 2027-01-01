import * as THREE from 'three'
import { BRIDGE_W, CAFES, cafeOf, CANAL, DOOR_1900, stairOf, type Plan, type PieceId } from '../game/layout'
import type { City } from './city'
import { Kit, Soup, WHITE } from './geo'
import { MirrorPair } from './mirrors'
import { AWNING_COUNT } from './materials'
import { makeClock, SIGN_COLS, SIGN_ROWS } from './textures'

const signUV = (i: number) => { const x = (i % SIGN_COLS) / SIGN_COLS, y = 1 - (Math.floor(i / 2) + 1) / SIGN_ROWS; return [x, y, x + 0.5, y, x + 0.5, y + 1 / SIGN_ROWS, x, y + 1 / SIGN_ROWS] }
const cell = (q: number) => { const u = (q % 4) / 4, v = q < 4 ? 0.5 : 0; return [u + 0.004, v + 0.004, u + 0.246, v + 0.004, u + 0.246, v + 0.496, u + 0.004, v + 0.496] }
export const deckY = (z: number) => { const t = Math.min(1, Math.abs(z + 15) / 9.6); return 1.0 * (1 - t * t) + 0.1 * t }

/** The things the player draws. Each is real geometry that simply moves when its plan symbol is dragged. */
export class Pieces {
  root = new THREE.Group(); bridge = new THREE.Group(); stair = new THREE.Group(); shortcut = [new THREE.Group(), new THREE.Group()]; deadend = new THREE.Group(); mirrors: MirrorPair
  cafes: THREE.Group[] = []; door1900: THREE.Group; parapets = new THREE.Group(); hands: THREE.Object3D[] = []; key = new THREE.Group(); private rail!: (x0: number, x1: number, z: number) => THREE.Mesh
  constructor(private city: City) {
    const m = city.mats
    CAFES.forEach((c, i) => { const g = this.front([1, 0, 2][i], i === 0 ? 1 : i === 1 ? 0 : 2, 0x2a1a12 + i * 0x060a08, 7, true); g.position.set(c.x, 0.15, c.z); g.rotation.y = c.nx > 0 ? Math.PI / 2 : -Math.PI / 2; this.cafes.push(g); this.root.add(g) })
    this.door1900 = this.front(18, 2, 0x0f3a4a, 7, true); this.door1900.position.set(DOOR_1900.x, 0.15, DOOR_1900.z); this.door1900.rotation.y = -Math.PI / 2
    this.stair.add(this.porch(20, 0x1d3c78)); this.shortcut.forEach(g => g.add(this.porch(19, 0x2a3b33)))
    this.buildBridge(); this.mirrors = new MirrorPair(m)
    // dead end: a street that is only paint on canvas
    const S = new Soup(); S.quad([-3.6, 0.2, 0.06], [3.6, 0.2, 0.06], [3.6, 6.6, 0.06], [-3.6, 6.6, 0.06], [0, 0, 1, 0, 1, 1, 0, 1], WHITE); const cv = new THREE.Mesh(S.build(), new THREE.MeshStandardMaterial({ map: paintedStreet(), roughness: 0.95 })), back = new THREE.Mesh(new Kit().box(7.5, 0.16, 0.1, 0x6b4c2c, [0, 0.15, 0]).box(7.5, 0.16, 0.1, 0x6b4c2c, [0, 6.65, 0]).box(0.16, 6.6, 0.1, 0x6b4c2c, [-3.67, 3.4, 0]).box(0.16, 6.6, 0.1, 0x6b4c2c, [3.67, 3.4, 0]).box(7.2, 6.4, 0.03, 0xcbbd9c, [0, 3.4, 0]).box(0.12, 5, 0.12, 0x6b4c2c, [-2, 2.2, -1], [0.42, 0, 0]).box(0.12, 5, 0.12, 0x6b4c2c, [2, 2.2, -1], [0.42, 0, 0]).done(), m.prop); back.castShadow = true; this.deadend.add(cv, back)
    // the plan's vault symbol
    const km = new THREE.MeshBasicMaterial({ color: 0xa3271f }), kg = new Kit().ring(0.9, 0.2, 0xffffff, [0, 2.6, 0]).box(0.34, 2.6, 0.34, 0xffffff, [0, 0.5, 0]).box(0.9, 0.3, 0.3, 0xffffff, [0.5, -0.5, 0]).box(0.7, 0.3, 0.3, 0xffffff, [0.4, 0.1, 0]).done(); this.key.add(new THREE.Mesh(kg, km)); this.key.scale.setScalar(1.7)
    this.root.add(this.bridge, this.stair, ...this.shortcut, this.deadend, this.parapets, this.mirrors.root, this.key)
  }
  /** A café front: joinery, lettering, awning and a door, standing proud of the façade. Faces +z. */
  private front(sign: number, awn: number, paint: number, w: number, awning: boolean) {
    const g = new THREE.Group(), m = this.city.mats, k = new Kit(), h = w / 2, shop = new Soup(), sg = new Soup(), aw = new Soup(), d = 0.55
    k.box(w, 0.14, d + 0.14, 0x9a948a, [0, -0.05, d / 2]); for (const x of [-h + 0.12, -1.0, 1.0, h - 0.12]) k.box(0.24, 3.4, 0.2, paint, [x, 1.7, d - 0.08]).box(0.32, 0.5, 0.28, paint, [x, 0.25, d - 0.08]).box(0.34, 0.16, 0.3, paint, [x, 3.3, d - 0.08])
    for (const s of [-1, 1]) { const c = s * (h + 1) / 2, W = h - 1.12; k.box(W, 0.75, 0.1, paint, [c, 0.42, d - 0.06]).box(W, 0.08, 0.14, 0xb78a3c, [c, 0.82, d - 0.05]).box(W, 0.07, 0.08, paint, [c, 2.62, d - 0.06]); for (const t of [-0.25, 0.25]) k.box(0.05, 2.5, 0.07, paint, [c + t * W, 2.05, d - 0.06]); shop.quad([c - W / 2, 0.84, d - 0.1], [c + W / 2, 0.84, d - 0.1], [c + W / 2, 3.3, d - 0.1], [c - W / 2, 3.3, d - 0.1], cell((sign + (s > 0 ? 3 : 0)) % 8), WHITE); k.box(0.02, 3.4, d, paint, [s * h, 1.7, d / 2]) }
    k.box(1.76, 2.75, 0.08, 0x3a2416, [0, 1.38, d - 0.16]); for (const x of [-0.42, 0.42]) k.box(0.66, 0.7, 0.05, 0x59391f, [x, 0.5, d - 0.1]).ball(0.045, 0xd0a850, [x * 0.24, 1.15, d - 0.06]); for (const x of [-0.42, 0.42]) shop.quad([x - 0.3, 1.02, d - 0.11], [x + 0.3, 1.02, d - 0.11], [x + 0.3, 2.6, d - 0.11], [x - 0.3, 2.6, d - 0.11], cell(4), WHITE)
    k.box(w + 0.1, 0.92, 0.3, paint, [0, 3.86, d - 0.1]).box(w + 0.3, 0.12, 0.46, paint, [0, 4.36, d - 0.05]).box(w + 0.16, 0.05, 0.34, 0xb78a3c, [0, 3.42, d - 0.08]); sg.quad([-2.45, 3.45, d + 0.06], [2.45, 3.45, d + 0.06], [2.45, 4.27, d + 0.06], [-2.45, 4.27, d + 0.06], signUV(sign), WHITE)
    if (awning) { const v1 = 1 - awn / AWNING_COUNT, vh = 1 / AWNING_COUNT, y1 = v1 - vh * 0.74, y2 = v1 - vh * 0.998, n = 3, W = w / n; for (let i = 0; i < n; i++) { const a = -h + i * W, b = a + W; aw.quad([a, 2.55, d + 1.7], [b, 2.55, d + 1.7], [b, 3.4, d + 0.02], [a, 3.4, d + 0.02], [0, y1, 1, y1, 1, v1 - 0.002, 0, v1 - 0.002], WHITE); aw.quad([a, 2.28, d + 1.71], [b, 2.28, d + 1.71], [b, 2.55, d + 1.7], [a, 2.55, d + 1.7], [0, y2, 1, y2, 1, y1, 0, y1], WHITE) } for (const s of [-1, 1]) k.tube([[s * h * 0.98, 2.3, d + 0.05], [s * h * 0.98, 2.54, d + 1.66]], 0.014, 0x1c1f20, 2) }
    for (const [geo, mat] of [[k.done(), m.gloss], [shop.build(), m.shop], [sg.build(), m.sign], ...(awning ? [[aw.build(), m.awning]] : [])] as [THREE.BufferGeometry, THREE.Material][]) { const o = new THREE.Mesh(geo, mat); o.castShadow = mat === m.gloss || mat === m.awning; o.receiveShadow = true; g.add(o) }
    return g
  }
  private porch(sign: number, paint: number) {
    const g = new THREE.Group(), m = this.city.mats, k = new Kit(), sg = new Soup(), d = 0.7
    for (const x of [-1.35, 1.35]) k.box(0.5, 3.5, d, 0xcdbd9a, [x, 1.75, d / 2]).box(0.6, 0.5, d + 0.1, 0xbcab88, [x, 0.25, d / 2]).box(0.64, 0.18, d + 0.14, 0xd9cbaa, [x, 3.5, d / 2]).ball(0.13, 0xffe2a8, [x, 2.5, d + 0.22]).ring(0.1, 0.015, 0x1c2a25, [x, 2.66, d + 0.16], [0, Math.PI / 2, 0])
    k.box(3.4, 1.05, d, 0xcdbd9a, [0, 4.1, d / 2]).box(3.8, 0.2, d + 0.35, 0xd9cbaa, [0, 4.7, d / 2]).box(2.3, 3.5, 0.06, sign === 19 ? 0x050607 : paint, [0, 1.75, 0.16]); if (sign !== 19) for (const x of [-0.52, 0.52]) k.box(0.8, 1.1, 0.06, paint, [x, 0.8, 0.2]).box(0.8, 1.5, 0.06, paint, [x, 2.35, 0.2]).ball(0.05, 0xd0a850, [x * 0.2, 1.3, 0.26])
    sg.quad([-1.6, 3.84, d + 0.02], [1.6, 3.84, d + 0.02], [1.6, 4.37, d + 0.02], [-1.6, 4.37, d + 0.02], signUV(sign), WHITE)
    const a = new THREE.Mesh(k.done(), m.prop), b = new THREE.Mesh(sg.build(), m.sign); a.castShadow = a.receiveShadow = true; g.add(a, b); return g
  }
  private buildBridge() {
    const m = this.city.mats, W = BRIDGE_W / 2, road = new Soup(), pav = new Soup(), st = new Soup(), iron = new Kit(), N = 18, z0 = -24.6, L = 19.2, tone = new THREE.Color('#d8c9a6'), gr = new THREE.Color('#b9b2a4')
    for (let i = 0; i < N; i++) {
      const a = z0 + L * i / N, b = z0 + L * (i + 1) / N, ya = deckY(a), yb = deckY(b), ua = a / 2.4, ub = b / 2.4
      road.quad([-3, yb, b], [3, yb, b], [3, ya, a], [-3, ya, a], [0, -ub, 2.5, -ub, 2.5, -ua, 0, -ua], WHITE)
      for (const s of [-1, 1]) { const x0 = s > 0 ? 3 : -W, x1 = s > 0 ? W : -3; pav.quad([x0, yb + 0.12, b], [x1, yb + 0.12, b], [x1, ya + 0.12, a], [x0, ya + 0.12, a], [x0 / 2, -ub, x1 / 2, -ub, x1 / 2, -ua, x0 / 2, -ua], WHITE)
        const X = s * W, u = (z: number) => { const t = Math.abs(z + 15) / 9.6; return -3.4 + 3.5 * Math.sqrt(Math.max(0, 1 - t * t * 0.96)) - 0.2 }
        const q = [[X, u(a), a], [X, u(b), b], [X, yb + 0.1, b], [X, ya + 0.1, a]]; s > 0 ? st.quad(q[1], q[0], q[3], q[2], [b / 3, 0, a / 3, 0, a / 3, 1, b / 3, 1], tone) : st.quad(q[0], q[1], q[2], q[3], [a / 3, 0, b / 3, 0, b / 3, 1, a / 3, 1], tone)
        st.slab(s * 3 - 0.1, s * 3 + 0.1, Math.min(ya, yb) - 0.1, Math.max(ya, yb) + 0.13, a, b, gr, 1)
        for (const [dy, hh, th] of [[0.12, 0.16, 0.17], [0.92, 0.14, 0.2]]) { const y0 = ya + dy, y1 = yb + dy; for (const f of [-1, 1]) { const e = [[X + f * th, y0, a], [X + f * th, y1, b], [X + f * th, y1 + hh, b], [X + f * th, y0 + hh, a]]; f > 0 ? st.quad(e[1], e[0], e[3], e[2], [0, 0, 1, 0, 1, 0.2, 0, 0.2], tone) : st.quad(e[0], e[1], e[2], e[3], [0, 0, 1, 0, 1, 0.2, 0, 0.2], tone) } st.quad([X - th, y1 + hh, b], [X + th, y1 + hh, b], [X + th, y0 + hh, a], [X - th, y0 + hh, a], [0, 0, 0.3, 0, 0.3, 1, 0, 1], tone) }
        for (let j = 0; j < 3; j++) { const z = a + (b - a) * (j + 0.5) / 3; iron.lathe([[0.09, 0], [0.05, 0.08], [0.1, 0.26], [0.045, 0.48], [0.08, 0.64]], 0xd8c9a6, [X, deckY(z) + 0.28, z], 7) } }
    }
    const clock = makeClock()
    for (const x of [-W, W]) for (const z of [-24.6, -5.4]) {
      iron.lathe([[0.52, 0], [0.52, 0.4], [0.42, 0.5], [0.42, 2.3], [0.55, 2.42], [0.55, 2.55], [0.3, 2.65], [0.2, 2.9]], 0xcdbd9a, [x, 0.1, z], 4).ring(0.5, 0.07, 0xb78a3c, [x, 3.45, z], [0, 0, 0], 6.3, 30).cyl(0.46, 0.46, 0.2, 0x1c2a25, [x, 3.45, z], [Math.PI / 2, 0, 0], 30)
      for (const f of [-1, 1]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.46, 32), new THREE.MeshStandardMaterial({ map: clock, emissive: 0xffe6b0, emissiveMap: clock, emissiveIntensity: 0.35 })); d.position.set(x, 3.45, z + f * 0.11); if (f < 0) d.rotation.y = Math.PI; const h = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.36).translate(0, 0.16, 0.012), new THREE.MeshBasicMaterial({ color: 0x1c2b49 })); d.add(h); this.hands.push(h); this.bridge.add(d) }
    }
    for (const [g, mat] of [[road.build(), m.cobble], [pav.build(), m.paving], [st.build(), m.trim], [iron.done(), m.prop]] as [THREE.BufferGeometry, THREE.Material][]) { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; this.bridge.add(o) }
    this.rail = (x0, x1, z) => { const k = new Kit(), n = Math.round((x1 - x0) / 2.2); k.box(x1 - x0, 0.16, 0.34, 0xcdbd9a, [(x0 + x1) / 2, 1.0, z]).box(x1 - x0, 0.72, 0.2, 0xbfae8b, [(x0 + x1) / 2, 0.52, z]); for (let i = 0; i <= n; i++) k.box(0.34, 1.05, 0.38, 0xd2c3a1, [x0 + (x1 - x0) * i / n, 0.56, z]); const o = new THREE.Mesh(k.done(), m.prop); o.castShadow = o.receiveShadow = true; return o }
  }
  apply(p: Plan) {
    this.bridge.position.x = p.bridge.x; this.parapets.children.forEach(c => (c as THREE.Mesh).geometry.dispose()); this.parapets.clear()
    for (const z of [CANAL.z0 - 0.2, CANAL.z1 + 0.2]) this.parapets.add(this.rail(-95, p.bridge.x - BRIDGE_W / 2 - 0.3, z), this.rail(p.bridge.x + BRIDGE_W / 2 + 0.3, 95, z))
    const s = stairOf(p); this.stair.position.set(s.x, 0.15, s.z); this.stair.rotation.y = s.nx > 0 ? Math.PI / 2 : -Math.PI / 2
    const sx = Math.sign(p.shortcut.x); this.shortcut[0].position.set(sx * 12, 0.15, p.shortcut.z); this.shortcut[0].rotation.y = -sx * Math.PI / 2; this.shortcut[1].position.set(sx * 28, 0.15, p.shortcut.z); this.shortcut[1].rotation.y = sx * Math.PI / 2
    this.deadend.position.set(p.deadend.x, 0.02, p.deadend.z); this.deadend.rotation.y = p.deadend.rot ? Math.PI / 2 : 0
    this.mirrors.place(p.mirrors.x, p.mirrors.z, p.mirrors.rot); const c = cafeOf(p); this.key.position.set(c.x - c.nx * 6, 33, c.z)
  }
  /** Where a drag handle sits for each piece. */
  handle(id: PieceId, p: Plan, v: THREE.Vector3) { const q = p[id], h = { bridge: 1, mirrors: 7, stair: 4, vault: 30, shortcut: 29, deadend: 7 }[id]; return v.set(q.x, h, q.z) }
  setClock(t: number) { for (const h of this.hands) h.rotation.z = -t }
}
function paintedStreet() {
  const c = document.createElement('canvas'); c.width = 1152; c.height = 1024; const g = c.getContext('2d')!, hx = 576, hy = 620
  const s = g.createLinearGradient(0, 0, 0, hy); s.addColorStop(0, '#8fb2cf'); s.addColorStop(1, '#f0dcb4'); g.fillStyle = s; g.fillRect(0, 0, 1152, 1024); g.fillStyle = '#8d8474'; g.beginPath(); g.moveTo(hx - 24, hy); g.lineTo(hx + 24, hy); g.lineTo(980, 1024); g.lineTo(172, 1024); g.fill()
  for (const d of [-1, 1]) for (let i = 9; i >= 0; i--) { const t0 = Math.pow(0.72, 9 - i), t1 = Math.pow(0.72, 10 - i), x0 = hx + d * 590 * t0, x1 = hx + d * 590 * t1; g.fillStyle = `hsl(38 ${36 - i}% ${62 + (i % 3) * 5 + (d > 0 ? 9 : 0)}%)`; g.beginPath(); g.moveTo(x0, hy - 660 * t0); g.lineTo(x1, hy - 660 * t1); g.lineTo(x1, hy + 350 * t1); g.lineTo(x0, hy + 350 * t0); g.fill(); g.fillStyle = 'rgba(40,48,60,.75)'; for (let f = 0; f < 5; f++) for (let w = 0; w < 2; w++) { const u = 0.2 + w * 0.42, k = t0 + (t1 - t0) * u, k2 = t0 + (t1 - t0) * (u + 0.2), y = -0.86 + f * 0.24; g.beginPath(); g.moveTo(hx + d * 590 * k, hy + 660 * k * y); g.lineTo(hx + d * 590 * k2, hy + 660 * k2 * y); g.lineTo(hx + d * 590 * k2, hy + 660 * k2 * (y + 0.15)); g.lineTo(hx + d * 590 * k, hy + 660 * k * (y + 0.15)); g.fill() } }
  g.globalAlpha = 0.05; for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? '#fff' : '#322'; g.fillRect((i * 7919) % 1152, (i * 104729) % 1024, 3, 22) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
