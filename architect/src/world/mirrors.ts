import * as THREE from 'three'
import { Kit } from './geo'
import { U, type Mats } from './materials'

const W = 4.4, H = 6.2, Y0 = 0.55
/**
 * Two facing looking-glasses. Each visible glass runs a chain of true planar reflections:
 * level k is the scene seen by the camera reflected k times, and it shows level k+1 in the
 * opposite glass. Resolution halves per level, so four bounces cost less than two full ones.
 */
export class MirrorPair {
  root = new THREE.Group(); glass: THREE.Mesh[] = []; hinge: THREE.Group[] = []; swing = [0, 0]; door = 0; rt: THREE.WebGLRenderTarget[][] = [[], []]; depth = 4; private cams = Array.from({ length: 6 }, () => new THREE.PerspectiveCamera()); private frame = 0; x = 0; z = 0
  constructor(m: Mats) {
    for (let i = 0; i < 2; i++) {
      const wall = new THREE.Group(), k = new Kit(), gold = 0xb58a3e
      k.box(W + 1.1, H + 1.3, 0.5, 0x241a12, [0, H / 2 + Y0, -0.62]).box(0.35, H + 1.2, 0.95, 0xcdbd9a, [-W / 2 - 0.5, H / 2 + Y0, -0.35]).box(0.35, H + 1.2, 0.95, 0xcdbd9a, [W / 2 + 0.5, H / 2 + Y0, -0.35]).box(W + 1.4, 0.4, 1.0, 0xcdbd9a, [0, H + Y0 + 0.55, -0.35]).box(W + 1.4, 0.5, 1.0, 0xbcab88, [0, 0.25, -0.35]).ball(0.3, 0xffdf9a, [-0.9, 4.6, -0.3]).ball(0.22, 0xffdf9a, [0.9, 4.2, -0.34])
      const box = new THREE.Mesh(k.done(), m.prop); box.castShadow = box.receiveShadow = true
      const leaf = new THREE.Group(), fr = new Kit(); leaf.position.set(-W / 2, 0, 0.16)
      for (const x of [0, W]) fr.box(0.26, H + 0.3, 0.2, gold, [x, H / 2 + Y0, 0]); for (const y of [Y0, H + Y0]) fr.box(W + 0.3, 0.26, 0.2, gold, [W / 2, y, 0]); for (let j = 0; j < 15; j++) for (const x of [0, W]) fr.ball(0.1, gold, [x, Y0 + 0.2 + j * (H - 0.4) / 14, 0.1], [1, 1, 0.6], 7); for (let j = 0; j < 7; j++) fr.ball(0.16 + 0.11 * Math.sin(j / 6 * Math.PI), gold, [W / 2 - 0.9 + j * 0.3, H + Y0 + 0.16 + 0.2 * Math.sin(j / 6 * Math.PI), 0.08], [1, 1, 0.45], 9)
      const f = new THREE.Mesh(fr.done(), m.gold); f.castShadow = true
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, H - 0.2), new THREE.ShaderMaterial({
        uniforms: { ...U, tMap: { value: null }, uVP: { value: new THREE.Matrix4() }, uOn: { value: 0 }, uTouch: { value: 0 } },
        vertexShader: 'uniform mat4 uVP; varying vec4 c; varying vec3 w; varying vec2 v; void main(){ v=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; c=uVP*p; gl_Position=projectionMatrix*viewMatrix*p; }',
        fragmentShader: 'uniform sampler2D tMap; uniform float uOn,uTouch,uTime,uReveal,uVision; uniform vec3 uCenter,uPaper,uInk; varying vec4 c; varying vec3 w; varying vec2 v; void main(){ vec2 q=c.xy/c.w*.5+.5; float r=length(v-vec2(.5,.28)); q+=normalize(v-vec2(.5,.28)+1e-4)*sin(r*46.-uTime*9.)*.012*uTouch*smoothstep(.55,0.,r); vec3 k=uOn>.5?texture2D(tMap,q).rgb:vec3(.42,.47,.48); float e=min(min(v.x,1.-v.x),min(v.y,1.-v.y)); k=k*vec3(.91,.945,.92)+.012+smoothstep(.02,.0,e)*.1; float pm=max(step(uReveal,distance(w,uCenter)),uVision*.5); gl_FragColor=vec4(mix(k,mix(uPaper,uInk,.25*step(.5,fract((v.x+v.y)*14.))),pm),1.); }',
      })); gl.position.set(W / 2, H / 2 + Y0, 0.03); leaf.add(f, gl); wall.add(box, leaf); this.root.add(wall); this.glass.push(gl); this.hinge.push(leaf)
      wall.userData.i = i; wall.position.x = i ? 3.55 : -3.55; wall.rotation.y = i ? -Math.PI / 2 : Math.PI / 2
    }
  }
  init(size: number, depth: number) { this.depth = depth; for (const i of [0, 1]) { this.rt[i].forEach(t => t.dispose()); this.rt[i] = Array.from({ length: depth }, (_, k) => new THREE.WebGLRenderTarget(size >> Math.min(k, 3), size >> Math.min(k, 3), { type: THREE.HalfFloatType, samples: k ? 0 : 2 })) } }
  /** rot chooses which of the two glasses is a door. */
  place(x: number, z: number, rot: number) { this.root.position.set(x, 0.0, z); this.x = x; this.z = z; this.door = rot }
  doorPos(v: THREE.Vector3) { return v.set(this.x + (this.door ? 1 : -1) * 2.9, 0.9, this.z) }
  open(i: number, a: number) { this.swing[i] = a; this.hinge[i].rotation.y = -a }
  private n = new THREE.Vector3(); private p = new THREE.Vector3(); private v = new THREE.Vector3(); private t = new THREE.Vector3(); private look = new THREE.Vector3(); private M = new THREE.Matrix4(); private pl = new THREE.Plane(); private q4 = new THREE.Vector4(); private c4 = new THREE.Vector4(); private fr = new THREE.Frustum()
  /** Standard reflected camera with an oblique near plane on the glass. */
  private reflect(src: THREE.PerspectiveCamera, dst: THREE.PerspectiveCamera, g: THREE.Mesh, vp: THREE.Matrix4) {
    const { n, p, v, t, look, M } = this; p.setFromMatrixPosition(g.matrixWorld); n.set(0, 0, 1).transformDirection(g.matrixWorld); v.setFromMatrixPosition(src.matrixWorld)
    if (t.copy(v).sub(p).dot(n) < 0.02) return false
    M.extractRotation(src.matrixWorld); look.set(0, 0, -1).applyMatrix4(M).add(v)
    dst.position.copy(t.copy(p).sub(v).reflect(n).negate().add(p)); t.copy(p).sub(look).reflect(n).negate().add(p); dst.up.set(0, 1, 0).applyMatrix4(M).reflect(n); dst.lookAt(t); dst.near = src.near; dst.far = 260; dst.updateMatrixWorld(); dst.matrixWorldInverse.copy(dst.matrixWorld).invert(); dst.projectionMatrix.copy(src.userData.P ?? src.projectionMatrix)
    dst.userData.P = (dst.userData.P ?? new THREE.Matrix4()).copy(dst.projectionMatrix); vp.multiplyMatrices(dst.projectionMatrix, dst.matrixWorldInverse)
    this.pl.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(dst.matrixWorldInverse); const c = this.c4.set(this.pl.normal.x, this.pl.normal.y, this.pl.normal.z, this.pl.constant), P = dst.projectionMatrix.elements, q = this.q4
    q.set((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1 - 0.003; P[14] = c.w
    dst.projectionMatrixInverse.copy(dst.projectionMatrix).invert(); return true
  }
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, active: boolean, detail: (level: number, c: THREE.PerspectiveCamera) => void) {
    const near = active && Math.hypot(cam.position.x - this.x, cam.position.z - this.z) < 30; this.frame++
    for (const i of [0, 1]) (this.glass[i].material as THREE.ShaderMaterial).uniforms.uOn.value = near ? 1 : 0
    if (!near) return 0
    this.fr.setFromProjectionMatrix(this.M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let passes = 0
    const old = gl.getRenderTarget(), sh = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false
    for (const i of [0, 1]) {
      const A = this.glass[i]; if (!this.fr.intersectsObject(A)) continue
      // far away, the two glasses take turns
      if (cam.position.distanceTo(this.p.setFromMatrixPosition(A.matrixWorld)) > 15 && (this.frame & 1) === i) continue
      const chain: { g: THREE.Mesh; cam: THREE.PerspectiveCamera; vp: THREE.Matrix4; rt: THREE.WebGLRenderTarget }[] = []; let src = cam
      for (let k = 0; k < this.depth; k++) { const g = this.glass[(i + k) % 2], c = this.cams[k], vp = new THREE.Matrix4(); if (!this.reflect(src, c, g, vp)) break; chain.push({ g, cam: c, vp, rt: this.rt[i][k] }); src = c }
      if (!chain.length) continue
      for (let k = chain.length - 1; k >= 0; k--) {
        const c = chain[k], nx = chain[k + 1], other = this.glass[(i + k + 1) % 2], ou = (other.material as THREE.ShaderMaterial).uniforms
        ou.uOn.value = nx ? 1 : 0; if (nx) { ou.tMap.value = nx.rt.texture; ou.uVP.value.copy(nx.vp) }
        c.g.visible = false; detail(k, c.cam); gl.setRenderTarget(c.rt); gl.clear(); gl.render(scene, c.cam); c.g.visible = true; passes++
      }
      A.userData.final = chain[0]
    }
    for (const i of [0, 1]) { const f = this.glass[i].userData.final, u = (this.glass[i].material as THREE.ShaderMaterial).uniforms; u.uOn.value = f ? 1 : 0; if (f) { u.tMap.value = f.rt.texture; u.uVP.value.copy(f.vp) } }
    detail(-1, cam); gl.setRenderTarget(old); gl.shadowMap.autoUpdate = sh; return passes
  }
}
