import * as THREE from 'three'
import { CAFES, CANAL, DOOR_1900, FAR_BLOCKS, FAR_ISLANDS, HINGE_Z, NEAR_BLOCKS, NEAR_ISLANDS, STAIR_SLOTS, WATER_Y, type Rect } from '../game/layout'
import { blockPoly, Chunk, designBlock, haussmann } from './building'
import { Soup, WHITE } from './geo'
import { dream, makeMaterials, U, type Mats } from './materials'
import { rng } from './noise'
import * as P from './props'
import { box, buildSight, prism } from './solids'
import { buildSurfaces, setAniso, type Surfaces } from './textures'
import { Pieces } from './pieces'
import { Rooms } from './rooms'

const GRANITE = new THREE.Color('#b9b2a4'), ROAD = new THREE.Color(1, 1, 1)
type Spot = { x: number; z: number; y?: number; r?: number; s?: number; c?: number }

export class City {
  low = false; root = new THREE.Group(); near = new THREE.Group(); far = new THREE.Group(); sky!: THREE.Mesh
  /** Blueprint linework, drawn through walls in Architect Vision. */
  lines = new THREE.Group(); lineMat!: THREE.LineBasicMaterial; pencil!: THREE.LineBasicMaterial
  mats!: Mats; surf!: Surfaces; pieces!: Pieces; rooms!: Rooms; water!: THREE.MeshStandardMaterial
  chunks: { g: THREE.Group; c: THREE.Vector3; far: boolean; fine: THREE.Object3D[] }[] = []
  survey!: THREE.Object3D; parked: Spot[] = []; trees: Spot[] = []; stats = { buildings: 0 }

  async load(quality: 'high' | 'medium' | 'low', aniso: number, progress: (p: number, what: string) => void) {
    const low = this.low = quality === 'low', tick = () => new Promise<void>(r => setTimeout(r))
    setAniso(Math.min(aniso, low ? 4 : 16))
    await Promise.all(['92px "Federo"', '700 48px "Old Standard TT"', '30px "B612 Mono"'].map(f => document.fonts.load(f).catch(() => 0)))
    const steps = buildSurfaces(low ? 512 : 1024), surf = {} as Surfaces
    for (let i = 0; i < steps.length; i++) { progress(i / steps.length * 0.5, `Grinding pigment: ${steps[i][0]}`); await tick(); surf[steps[i][0] as keyof Surfaces] = steps[i][1]() }
    this.surf = surf; this.mats = makeMaterials(surf, low)
    this.root.add(this.near, this.far); this.far.position.z = HINGE_Z
    this.lineMat = new THREE.LineBasicMaterial({ color: 0x0a2a86 })
    this.pencil = new THREE.LineBasicMaterial({ color: 0x5f78b8 }); this.pencil.onBeforeCompile = this.lineMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position=projectionMatrix*vec4(mvPosition.xyz*.994,1.);') } // sit just in front of the walls they outline

    const hot = [...CAFES, ...STAIR_SLOTS, ...[16, 28].flatMap(z => [12, 28, -12, -28].map(x => ({ x, z }))), { x: 28, z: 22 }, { x: 37, z: 22 }, { x: -28, z: 22 }, { x: -37, z: 22 }]
    const clear = (x: number, z: number) => hot.some(h => Math.abs(h.x - x) < 1 && Math.abs(h.z - z) < 4.6) || (Math.abs(Math.abs(x) - 32.5) < 5 && z > 5 && z < 39)
    const clearFar = (x: number, z: number) => Math.abs(x - 12) < 1 && Math.abs(z - DOOR_1900.z) < 4.6
    const all = [...NEAR_BLOCKS.map(b => ({ b, far: false })), ...FAR_BLOCKS.map(b => ({ b, far: true }))]
    for (let i = 0; i < all.length; i++) {
      progress(0.5 + i / all.length * 0.35, all[i].far ? 'Inking 1900' : 'Raising limestone'); await tick()
      const { b, far } = all[i], ch = new Chunk()
      for (const d of designBlock(b, i + 1, !far, !far && b.z1 < -30 ? 4 : 5)) { haussmann(ch, d, far ? clearFar : clear); this.stats.buildings++ }
      const g = ch.build(this.mats), c = new THREE.Vector3((b.x0 + b.x1) / 2, 10, (b.z0 + b.z1) / 2); (far ? this.far : this.near).add(g)
      this.chunks.push({ g, c, far, fine: g.userData.fine }); prism(far ? 'far' : 'near', blockPoly(b), -1, 25)
      this.addLines(ch.lines, far); this.addLines(ch.detail, far, true)
    }
    progress(0.86, 'Paving the avenue'); await tick(); this.streets(low)
    progress(0.9, 'Planting plane trees'); await tick(); this.furniture(low)
    this.skyline(); this.makeSky()
    progress(0.94, 'Hanging mirrors'); await tick()
    this.pieces = new Pieces(this); this.near.add(this.pieces.root); this.far.add(this.pieces.door1900)
    this.rooms = new Rooms(this.mats, this.lineMat); this.root.add(this.rooms.root)
    buildSight(); this.root.traverse(o => { if (!(o as any).isSkyline && o.type !== 'Group' && !o.userData.moves) { o.updateMatrix(); } })
    progress(1, 'Ready')
  }
  addLines(a: number[], far: boolean, detail = false) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); const l = new THREE.LineSegments(g, detail ? this.pencil : this.lineMat); l.renderOrder = 5; l.userData.line = true; l.userData.detail = detail
    ;(far ? this.far : this.near).add(l); this.lines.userData.list = [...(this.lines.userData.list ?? []), l]
  }
  private streets(_low: boolean) {
    const mk = () => ({ asphalt: new Soup(), cobble: new Soup(), paving: new Soup(), trim: new Soup(), white: new Soup(), stone: new Soup() })
    const near = mk(), far = mk(), W = 95
    const tile = (S: Soup, r: Rect, y: number, s: number) => S.slab(r.x0, r.x1, y, y, r.z0, r.z1, ROAD, s, true)
    const R = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0, x1, z0, z1 })
    const island = (S: ReturnType<typeof mk>, r: Rect, sp: 'near' | 'far', plaza: boolean) => {
      tile(plaza ? S.cobble : S.paving, r, 0.15, plaza ? 2.4 : 2.7); const k = 0.3
      S.trim.slab(r.x0 - 0.02, r.x1 + 0.02, 0, 0.158, r.z0 - 0.02, r.z0 + k, GRANITE, 1); S.trim.slab(r.x0 - 0.02, r.x1 + 0.02, 0, 0.158, r.z1 - k, r.z1 + 0.02, GRANITE, 1)
      S.trim.slab(r.x0 - 0.02, r.x0 + k, 0, 0.158, r.z0, r.z1, GRANITE, 1); S.trim.slab(r.x1 - k, r.x1 + 0.02, 0, 0.158, r.z0, r.z1, GRANITE, 1)
      box(sp, r.x0, r.x1, -0.4, 0.15, r.z0, r.z1, false)
    }
    tile(near.asphalt, R(-W, W, CANAL.z1, 118), 0, 4.2); tile(near.asphalt, R(-W, W, HINGE_Z, CANAL.z0), 0, 4.2); tile(far.asphalt, R(-W, W, -108, 0), 0, 4.2)
    box('near', -W, W, -2, 0, CANAL.z1, 118); box('near', -W, W, -2, 0, HINGE_Z, CANAL.z0); box('far', -W, W, -1.5, 0, -108, 0)
    for (const s of [-1, 1]) { for (const [a, b] of [[1, 43], [51, 94]]) tile(near.cobble, R(Math.min(s * 29.6, s * 35.4), Math.max(s * 29.6, s * 35.4), a, b), 0.012, 2.4); tile(far.cobble, R(Math.min(s * 29.6, s * 35.4), Math.max(s * 29.6, s * 35.4), -102, -23), 0.012, 2.4) }
    tile(near.cobble, R(-W, W, -3, 1), 0.012, 2.4); tile(near.cobble, R(-W, W, -32, -27), 0.012, 2.4); tile(far.cobble, R(-7, 7, -102, -23), 0.012, 2.4)
    NEAR_ISLANDS.forEach((r, i) => island(near, r, 'near', i >= 8)); FAR_ISLANDS.forEach((r, i) => island(far, r, 'far', i < 3))
    for (const z of [[-6, -3], [-27, -24]]) { tile(near.paving, R(-W, W, z[0], z[1]), 0.1, 2.7); near.trim.slab(-W, W, 0, 0.1, z[0] === -6 ? z[1] - 0.25 : z[0], z[0] === -6 ? z[1] : z[0] + 0.25, GRANITE, 1); box('near', -W, W, -0.4, 0.1, z[0], z[1], false) }
    // canal walls
    near.stone.quad([-W, -5, CANAL.z0], [W, -5, CANAL.z0], [W, 0.1, CANAL.z0], [-W, 0.1, CANAL.z0], [0, 0, 63, 0, 63, 1.7, 0, 1.7], WHITE.clone().multiplyScalar(0.62)); near.stone.quad([W, -5, CANAL.z1], [-W, -5, CANAL.z1], [-W, 0.1, CANAL.z1], [W, 0.1, CANAL.z1], [0, 0, 63, 0, 63, 1.7, 0, 1.7], WHITE.clone().multiplyScalar(0.62))
    // markings
    const zebra = (x0: number, x1: number, z0: number, z1: number, along: boolean) => { const n = Math.floor((along ? x1 - x0 : z1 - z0) / 1); for (let i = 0; i < n; i++) along ? tile(near.white, R(x0 + i + 0.25, x0 + i + 0.75, z0, z1), 0.014, 2) : tile(near.white, R(x0, x1, z0 + i + 0.25, z0 + i + 0.75), 0.014, 2) }
    zebra(-7, 7, 38.4, 41.6, true); zebra(-7, 7, 52.4, 55.6, true); zebra(-7, 7, 2.4, 5.4, true); zebra(8.6, 11.8, 43, 51, false); zebra(-11.8, -8.6, 43, 51, false)
    for (let z = 8; z < 36; z += 4) tile(near.white, R(-0.07, 0.07, z, z + 2), 0.014, 2); for (let z = 58; z < 90; z += 4) tile(near.white, R(-0.07, 0.07, z, z + 2), 0.014, 2)
    for (let x = 14; x < 60; x += 4) for (const s of [-1, 1]) tile(near.white, R(s * x, s * x + 2, 46.93, 47.07), 0.014, 2)
    for (const [S, g] of [[near, this.near], [far, this.far]] as const) for (const k of ['asphalt', 'cobble', 'paving', 'trim', 'white', 'stone'] as const) { if (S[k].empty) continue; const m = new THREE.Mesh(S[k].build(), this.mats[k]); m.receiveShadow = true; g.add(m) }
    for (const [L, f] of [[NEAR_ISLANDS, false], [FAR_ISLANDS, true]] as const) this.addLines(L.flatMap(r => [r.x0, 0.2, r.z0, r.x1, 0.2, r.z0, r.x1, 0.2, r.z0, r.x1, 0.2, r.z1, r.x1, 0.2, r.z1, r.x0, 0.2, r.z1, r.x0, 0.2, r.z1, r.x0, 0.2, r.z0]), f)
    this.addLines([-W, 0.2, CANAL.z0, W, 0.2, CANAL.z0, -W, 0.2, CANAL.z1, W, 0.2, CANAL.z1, ...Array.from({ length: 48 }, (_, i) => [-W + i * 4, 0.3, HINGE_Z, -W + i * 4 + 2.4, 0.3, HINGE_Z]).flat()], false)
    // the far street is a sheet: cream paper on its cut edge and its underside
    const paper = dream(new THREE.MeshStandardMaterial({ color: 0xefe4c8, roughness: 0.95 })), sheet = new THREE.Mesh(new THREE.BoxGeometry(W * 2, 1.4, 108), paper); sheet.position.set(0, -0.73, -54); sheet.receiveShadow = true; this.far.add(sheet)
    const grid = new THREE.GridHelper(190, 95, 0x2b57b5, 0x86a3d8); grid.position.set(0, -1.46, -54); grid.scale.z = 108 / 190; this.far.add(grid)
    this.water = dream(new THREE.MeshStandardMaterial({ color: 0x23352f, roughness: 0.1, metalness: 0.25, normalMap: this.surf.plain.normalMap.clone(), normalScale: new THREE.Vector2(0.7, 0.7) }), 'water'); this.water.normalMap!.repeat.set(40, 5); this.water.normalMap!.needsUpdate = true
    const w = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 18).rotateX(-Math.PI / 2), this.water); w.position.set(0, WATER_Y, -15); w.receiveShadow = true; this.near.add(w)
  }
  scatter(geo: THREE.BufferGeometry, mat: THREE.Material, at: Spot[], far = false, cast = true) {
    const m = new THREE.InstancedMesh(geo, mat, at.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color()
    at.forEach((s, i) => { M.compose(new THREE.Vector3(s.x, s.y ?? 0.15, s.z), q.setFromAxisAngle(up, s.r ?? 0), new THREE.Vector3().setScalar(s.s ?? 1)); m.setMatrixAt(i, M); if (s.c !== undefined) m.setColorAt(i, c.set(s.c)) })
    m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); (far ? this.far : this.near).add(m); return m
  }
  private furniture(low: boolean) {
    const r = rng(404), M = this.mats, T = [P.treeGeo(1), P.treeGeo(2), P.treeGeo(3)], lamp = P.lampGeo()
    for (const far of [false, true]) {
      const trees: Spot[][] = [[], [], []], lamps: Spot[] = [], sp = far ? 'far' : 'near'
      const tree = (x: number, z: number) => { trees[Math.floor(r() * 3)].push({ x, z, r: r() * 6, s: 0.86 + r() * 0.3 }); box(sp, x - 0.2, x + 0.2, 0, 4, z - 0.2, z + 0.2, false); this.trees.push({ x, z }) }
      const rows = far ? [[-60, -28], [-98, -76]] : [[6, 37], [58, 90]]
      for (const s of [-1, 1]) for (const [a, b] of rows) for (let z = a + 2; z < b; z += 8.6) { tree(s * 7.85, z); lamps.push({ x: s * 7.75, z: z + 4.3, r: Math.PI / 2 }); box(sp, s * 7.75 - 0.12, s * 7.75 + 0.12, 0, 3, z + 4.18, z + 4.42, false) }
      const pz = far ? [-18, -12] : [-50, -43, -36]; for (const s of [-1, 1]) for (const z of pz) for (const x of [15, 24, 32]) tree(s * x, z)
      T.forEach((t, i) => { if (!trees[i].length) return; this.scatter(t.wood, M.bark, trees[i], far); this.scatter(t.leaves, M.leaves, trees[i], far, !low); this.scatter(P.grateGeo(), M.prop, trees[i].map(t => ({ ...t, s: 1 })), far, false) })
      this.scatter(lamp.iron, M.prop, lamps, far); this.scatter(lamp.glass, M.lamp, lamps, far, false)
    }
    const k = P.kioskGeo(), ks = [{ x: 10.0, z: 57.5, r: 2.6 }, { x: -10.6, z: -38, r: 0.6 }]; this.scatter(k.green, M.green, ks); this.scatter(k.press, M.press, ks); ks.forEach(s => box('near', s.x - 1.1, s.x + 1.1, 0, 3, s.z - 1.1, s.z + 1.1, false))
    this.scatter(P.kioskGeo().green, M.green, [{ x: -10, z: -30 }], true); box('far', -11.1, -8.9, 0, 3, -31.1, -28.9, false)
    this.scatter(P.fountainGeo(), M.green, [{ x: 0, z: -45, s: 1.5 }]); box('near', -1.6, 1.6, 0, 1, -46.6, -43.4, false)
    const bol: Spot[] = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) bol.push({ x: s * (8 + i * 1.3), z: 42.4 }, { x: s * (8 + i * 1.3), z: 51.6 }); this.scatter(P.bollardGeo(), M.prop, bol)
    this.scatter(P.bikeGeo(), M.prop, Array.from({ length: 7 }, (_, i) => ({ x: 10.9, z: 62 + i * 0.75, r: Math.PI / 2 + 0.1, c: [0xffffff, 0xffb0a0, 0xa0c0ff][i % 3] })))
    // parked cars
    const paint = [0x1c2f46, 0x6e1b1e, 0xc9c8c0, 0x23272a, 0x39564a, 0xb7a06b, 0x7f8a92, 0x10161c], hatch: Spot[] = [], sal: Spot[] = []
    for (const s of [-1, 1]) for (const [a, b] of [[9, 35], [60, 88]]) for (let z = a; z < b; z += 5.1 + r() * 0.5) { if (r() < 0.24) continue; const sp = { x: s * 5.95, z, y: 0, r: s > 0 ? Math.PI : 0, c: paint[Math.floor(r() * 8)] }; (r() < 0.55 ? hatch : sal).push(sp); this.parked.push(sp); box('near', sp.x - 0.85, sp.x + 0.85, 0, 1.35, z - 2, z + 2, false) }
    for (const [g, l] of [[P.carGeo('hatch'), hatch], [P.carGeo('saloon'), sal]] as const) { this.scatter(g.body, M.paint, l); this.scatter(g.dark, M.gloss, l.map(s => ({ ...s, c: undefined }))) }
    // survey line along the crease: until you fold, 1900 is only a drawing
    const post: Spot[] = []; for (let x = -34; x <= 34; x += 2) post.push({ x, z: HINGE_Z + 0.9, s: 1.05 }); const a = this.scatter(P.bollardGeo(), M.prop, post), rope = new THREE.Mesh(new THREE.BoxGeometry(68, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0x2b62d9 })); rope.position.set(0, 0.95, HINGE_Z + 0.9)
    this.survey = new THREE.Group(); this.survey.add(a, rope); this.near.add(this.survey)
  }
  private skyline() {
    const S = new Soup(), Z = new Soup(), T = new Soup(), r = rng(8), tone = new THREE.Color()
    const put = (x: number, z: number, w: number, d: number, h: number) => { tone.setScalar(0.85 + r() * 0.25); S.slab(x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2, tone, 20); const ring = (i: number, y: number) => { const X = w / 2 - i, D = d / 2 - i; return [[x - X, y, z + D], [x + X, y, z + D], [x + X, y, z - D], [x - X, y, z - D]] }
      const tiers = [ring(-0.35, h), ring(-0.35, h + 0.35), ring(0.25, h + 0.35), ring(1.3, h + 3.1), ring(2.9, h + 4.1)]
      for (let t = 0; t < 4; t++) for (let k = 0; k < 4; k++) { const a = tiers[t], b = tiers[t + 1], n = (k + 1) % 4, L = (k % 2 ? d : w) / 3; (t < 2 ? T : Z).quad(a[k], a[n], b[n], b[k], [0, t, L, t, L, t + 1, 0, t + 1], tone) }
      const c = tiers[4]; Z.quad(c[0], c[1], c[2], c[3], [0, 0, 3, 0, 3, 2, 0, 2], tone)
      for (let k = 0; k < 2; k++) { const cx = x + (r() - 0.5) * (w - 5); T.slab(cx - 0.45, cx + 0.45, h + 1, h + 5.4 + r(), z - 1.1, z + 1.1, tone, 2) } }
    for (let i = 0; i < 30; i++) { const z = 118 - i * 8; for (const s of [-1, 1]) { if (z < 2 && z > -32) continue; put(s * (70 + r() * 3 + (Math.abs(z - 47) < 14 ? 16 : 0)), z, 20, 8, 17 + r() * 7); put(s * (100 + r() * 6), z, 20, 8, 19 + r() * 9) } }
    for (let i = 0; i < 20; i++) put(-95 + i * 10, 124, 10, 16, 18 + r() * 8)
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(s * 125, -6 - i * 9, 24, 9, 20 + r() * 8)
    const g = S.build(); for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setY(i, g.attributes.uv.getY(i) * 1.02)
    this.near.add(new THREE.Mesh(g, this.mats.skyline), new THREE.Mesh(Z.build(), this.mats.zinc), new THREE.Mesh(T.build(), this.mats.trim))
  }
  private makeSky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, uSun: { value: new THREE.Vector3(-34, 82, 76).normalize() }, uDark: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: /* glsl */`varying vec3 d; uniform vec3 uSun,uPaper; uniform float uTime,uReveal,uVision,uDark,uCollapse;
        float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float f(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.), s=max(dot(v,uSun),0.);
          vec3 c=mix(vec3(.95,.84,.66),vec3(.16,.38,.78),pow(y,.48)); c+=vec3(1.,.72,.38)*(pow(s,7.)*.22+pow(s,420.)*9.);
          vec2 q=v.xz/(y+.16)*1.1+uTime*.004; float k=smoothstep(.47,.78,f(q)+.22*f(q*3.1)-.06); c=mix(c,vec3(1.03,.98,.9)*(.82+.3*s),k*smoothstep(.02,.28,y)*.85);
          c=mix(c,vec3(.32,.24,.24)*(.5+y),uCollapse*.6); c=mix(c,vec3(.02,.03,.06),uDark);
          float p=max(step(uReveal,1.),uVision*.6); c=mix(c,uPaper,p); gl_FragColor=vec4(c,1.); }`,
    })
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), m); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.root.add(this.sky)
  }
  /** What a looking-glass bothers to show: fewer blocks, less ornament, one step coarser with every bounce. */
  mirrorLod = (level: number, cam: THREE.PerspectiveCamera) => {
    const main = level < 0, at = cam.position; this.far.visible = main || this.far.rotation.x > 0.01
    for (const c of this.chunks) { if (main) { c.g.visible = true; for (const f of c.fine) f.visible = f.userData.was; continue } const d = Math.hypot(c.c.x - at.x, c.c.z - at.z); c.g.visible = c.far || d < [120, 90, 70, 60][level]; for (const f of c.fine) f.visible = level === 0 && f.userData.was && d < 32 }
  }
  /** Distance LOD: ornament goes first, then whole blocks outside the city view. */
  lod(cam: THREE.Vector3, reach: number, tmp = new THREE.Vector3()) {
    for (const c of this.chunks) { tmp.copy(c.c); if (c.far) tmp.applyMatrix4(this.far.matrixWorld); const near = tmp.distanceTo(cam) < reach; const d = tmp.distanceTo(cam); for (const f of c.fine) f.visible = f.userData.was = f.userData.sash ? d < reach * (this.low ? 1.1 : 1.8) : near }
  }
}
