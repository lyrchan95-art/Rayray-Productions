import * as THREE from 'three'
import { Kit, outward } from './geo'
import { dream, U } from './materials'

/** Limb ids: 0 torso, 1/2 left thigh/shin, 3/4 right, 5/6 left arm/forearm, 7/8 right, 9 head, 10 skirt.
 *  Slots: 0 skin, 1 coat, 2 trousers, 3 hair/hat, 4 leather, 5 accent. One draw call per wardrobe. */
export type Wardrobe = 'coat' | 'dress' | 'tophat' | 'bustle' | 'odile'
export function personGeometry(w: Wardrobe) {
  const hero = w === 'odile', S = hero ? 20 : 10, k = new Kit(), fem = w === 'dress' || w === 'bustle' || hero
  const O: [number, number, number] = [0, 0, 0]
  const lat = (pts: [number, number][], limb: number, slot: number, at = O, sx = 1, sz = 1) => k.add(outward(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), S)), 0xffffff, at, O, [sx, 1, sz], limb, slot)
  const ball = (r: number, limb: number, slot: number, at: [number, number, number], sc: [number, number, number] = [1, 1, 1], rot = O) => k.add(new THREE.SphereGeometry(r, S, Math.ceil(S * 0.7)), 0xffffff, at, rot, sc, limb, slot)
  // head, with a brow, nose and jaw so silhouettes read as people
  ball(0.1, 9, 0, [0, 1.63, 0.01], [0.84, 1.14, 0.96]); ball(0.062, 9, 0, [0, 1.56, 0.032], [0.92, 0.8, 0.95]); ball(0.017, 9, 0, [0, 1.618, 0.108], [0.8, 1.5, 1.1])
  for (const d of [-1, 1]) { ball(0.02, 9, 0, [d * 0.083, 1.62, 0], [0.5, 1.2, 0.8]); if (hero) { ball(0.0125, 9, 5, [d * 0.034, 1.643, 0.094], [1.25, 0.75, 0.5]); ball(0.018, 9, 3, [d * 0.035, 1.668, 0.094], [1.3, 0.2, 0.5]) } }
  lat([[0.052, 1.42], [0.047, 1.5], [0.052, 1.56]], 9, 0)
  if (hero) ball(0.022, 9, 5, [0, 1.578, 0.094], [1.1, 0.35, 0.5])
  // hair and hats
  if (w === 'coat') { ball(0.105, 9, 3, [0, 1.662, -0.014], [0.88, 1, 1]) }
  if (w === 'dress') { ball(0.112, 9, 3, [0, 1.655, -0.022], [0.9, 1.04, 1]); ball(0.082, 9, 3, [0, 1.54, -0.07], [1.05, 1.4, 0.7]) }
  if (w === 'tophat') { ball(0.1, 9, 3, [0, 1.63, -0.02]); lat([[0, 1.95], [0.108, 1.95], [0.098, 1.84], [0.1, 1.73], [0.165, 1.715], [0.165, 1.7], [0.09, 1.7]], 9, 4, O, 0.92, 1.08) }
  if (w === 'bustle') { ball(0.11, 9, 3, [0, 1.655, -0.03]); ball(0.06, 9, 3, [0, 1.72, -0.07]); lat([[0, 1.84], [0.1, 1.82], [0.12, 1.75], [0.25, 1.735], [0.25, 1.722], [0.08, 1.72]], 9, 5); ball(0.055, 9, 1, [0.1, 1.8, 0.05]); ball(0.045, 9, 0, [0.05, 1.81, 0.1]) }
  if (hero) { // cloche hat with a ribbon, short dark bob
    ball(0.112, 9, 3, [0, 1.642, -0.016], [0.93, 1, 1]); for (const d of [-1, 1]) ball(0.05, 9, 3, [d * 0.076, 1.585, 0.006], [0.55, 1.35, 1.1]); ball(0.085, 9, 3, [0, 1.57, -0.055], [1.02, 1, 0.7])
    lat([[0, 1.79], [0.07, 1.782], [0.112, 1.745], [0.122, 1.69], [0.13, 1.668], [0.158, 1.648], [0.157, 1.642], [0.11, 1.66]], 9, 5, [0, 0, -0.008], 0.94, 1.03); k.add(new THREE.TorusGeometry(0.121, 0.01, 6, 28), 0xffffff, [0, 1.69, -0.008], [Math.PI / 2, 0, 0], [0.95, 1.04, 1.6], 9, 1)
  }
  // torso
  const wst = fem ? 0.125 : 0.152, ch = fem ? 0.165 : 0.19
  lat([[0.001, 1.47], [0.07, 1.468], [0.118, 1.452], [0.158, 1.42], [ch + 0.006, 1.36], [ch, 1.24], [wst, 1.08], [wst + 0.03, 0.95], [wst + 0.04, 0.86]], 0, 1, O, 1, 0.66)
  if (w === 'coat') { lat([[0.17, 1.02], [0.2, 0.86], [0.215, 0.7], [0.205, 0.7]], 10, 1, O, 1, 0.74); k.add(new THREE.BoxGeometry(0.07, 0.3, 0.02), 0xffffff, [0, 1.3, 0.125], [-0.1, 0, 0], [1, 1, 1], 0, 5) }
  if (w === 'dress') lat([[0.135, 1.06], [0.18, 0.9], [0.235, 0.68], [0.27, 0.52], [0.26, 0.52]], 10, 2, O, 1, 0.82)
  if (w === 'tophat') { lat([[0.165, 1.05], [0.2, 0.86], [0.2, 0.62], [0.19, 0.62]], 10, 1, [0, 0, -0.01], 1, 0.8); ball(0.05, 0, 0, [0, 1.38, 0.1], [1, 1.5, 0.5]) }
  if (w === 'bustle') { lat([[0.12, 1.08], [0.19, 0.95], [0.25, 0.6], [0.33, 0.06], [0.32, 0.05]], 10, 2, O, 1, 0.9); ball(0.15, 10, 2, [0, 0.93, -0.14], [1, 0.9, 1]) }
  if (hero) {
    lat([[0.14, 1.07], [0.175, 0.94], [0.225, 0.74], [0.27, 0.54], [0.283, 0.46], [0.27, 0.46]], 10, 1, O, 1, 0.84)
    k.add(new THREE.TorusGeometry(0.139, 0.02, 8, 28), 0xffffff, [0, 1.07, 0], [Math.PI / 2, 0, 0], [1, 0.69, 1.3], 0, 4); k.add(new THREE.BoxGeometry(0.045, 0.045, 0.012), 0xffffff, [0, 1.07, 0.112], O, [1, 1, 1], 0, 5)
    k.add(new THREE.TorusGeometry(0.083, 0.034, 8, 22), 0xffffff, [0, 1.462, 0.008], [Math.PI / 2 - 0.1, 0, 0], [1, 0.95, 1.1], 0, 5) // scarf
    k.add(new THREE.CylinderGeometry(0.05, 0.05, 0.78, 16), 0xffffff, [0.02, 1.16, -0.18], [0, 0, 0.55], [1, 1, 1], 0, 4) // drawing tube
    for (const d of [-1, 1]) k.add(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16), 0xffffff, [0.02 - d * 0.19, 1.16 + d * 0.31, -0.18], [0, 0, 0.55], [1, 1, 1], 0, 5)
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) ball(0.012, 0, 4, [d * 0.045, 1.36 - i * 0.085, 0.125 - i * 0.008])
    for (const d of [-1, 1]) k.add(new THREE.BoxGeometry(0.075, 0.17, 0.014), 0xffffff, [d * 0.052, 1.375, 0.119], [-0.13, 0, d * 0.4], [1, 1, 1], 0, 1) // lapels
  }
  // limbs
  for (const d of [-1, 1]) {
    const T = d < 0 ? 1 : 3, A = d < 0 ? 5 : 7, x = d * 0.088, ax = d * (fem ? 0.178 : 0.208), leg = w === 'dress' ? 0 : 2, tk = fem ? 0.86 : 1
    lat([[0.06 * tk, 0.47], [0.078 * tk, 0.7], [0.092 * tk, 0.92], [0.001, 0.98]], T, leg, [x, 0, 0]); ball(0.06 * tk, T, leg, [x, 0.49, 0])
    lat([[0.042 * tk, 0.08], [0.058 * tk, 0.33], [0.06 * tk, 0.5]], T + 1, hero ? 4 : leg, [x, 0, -0.004]); ball(0.055, T + 1, 4, [x, 0.04, 0.05], [0.82, 0.72, 2.05]); lat([[0.045, 0], [0.05, 0.12]], T + 1, 4, [x, 0, -0.01])
    lat([[0.042, 1.13], [0.05, 1.28], [0.055, 1.36], [0.052, 1.395], [0.038, 1.425], [0.001, 1.44]], A, 1, [ax, 0, 0]); ball(0.044, A, 1, [ax, 1.14, 0])
    lat([[0.033, 0.9], [0.045, 1.05], [0.042, 1.15]], A + 1, 1, [ax, 0, 0]); ball(0.036, A + 1, 0, [ax, 0.845, 0.008], [0.62, 1.45, 0.95]); ball(0.013, A + 1, 0, [ax - d * 0.014, 0.86, 0.036], [0.9, 2.1, 0.9])
  }
  return k.done()
}

const POSE = /* glsl */`
attribute float aLimb,aSlot; attribute vec4 aA,aB; // aA: phase, stride, sit, reach   aB: lookYaw, jump, lean, seed
vec3 rX(vec3 p,float py,float a){ float c=cos(a),s=sin(a); p.y-=py; p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); p.y+=py; return p; }
vec3 rXd(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); }
void pose(inout vec3 p,inout vec3 n){
  float ph=aA.x,A=aA.y,sit=aA.z,re=aA.w,J=aB.y; int L=int(aLimb+.5);
  if(L>=1&&L<=4){ float sd=L<=2?0.:3.14159; float sw=sin(ph+sd);
    float hip=-sw*.52*A-1.5*sit-(L<=2?.75:.1)*J, kn=max(0.,cos(ph+sd))*.95*A+.04+1.5*sit+(L<=2?1.1:.5)*J;
    if(L==2||L==4){ p=rX(p,.49,kn); n=rXd(n,kn);} p=rX(p,.92,hip); n=rXd(n,hip); }
  else if(L>=5&&L<=8){ float sd=L<=6?3.14159:0.; float sw=sin(ph+sd), side=L<=6?-1.:1.;
    float sh=-sw*.42*A-1.35*re-.55*sit-.5*J, el=-.16-.30*A-.25*re-.75*sit-.5*J;
    if(L==6||L==8){ p=rX(p,1.14,el); n=rXd(n,el);} p=rX(p,1.42,sh); n=rXd(n,sh); p.x+=side*(1.42-min(p.y,1.42))*(.10+J*.45); }
  else if(L==9){ float c=cos(aB.x),s=sin(aB.x); p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c); n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c); }
  else if(L==10){ float h=clamp((1.0-p.y)*1.3,0.,1.); p.z+=h*(sin(ph)*.05*A*sign(p.x)+.02*sin(ph*2.)*A); p.z+=h*sit*.42; p.y+=h*sit*.30; p.xz*=1.+h*(A*.06+J*.25); }
  float up=clamp(p.y-.9,0.,1.); p.z+=up*aB.z*.35; p.y+=abs(cos(ph))*.028*A-.43*sit;
  if(L==0) p.z+=sin(aB.w*9.+uTime2*1.6)*.0025;
}
`
const posed = (v: string) => v.replace('#include <common>', '#include <common>\nuniform float uTime2;\n' + POSE)
const DEPTH = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
DEPTH.onBeforeCompile = s => { s.uniforms.uTime2 = U.uTime; s.vertexShader = posed(s.vertexShader).replace('#include <begin_vertex>', 'vec3 transformed=position; vec3 dn_=vec3(0.,1.,0.); pose(transformed,dn_);') }

export function personMaterial() {
  const m = dream(new THREE.MeshStandardMaterial({ roughness: 0.78, side: THREE.DoubleSide })), base = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); s.uniforms.uTime2 = U.uTime
    s.vertexShader = posed(s.vertexShader).replace('#include <common>', '#include <common>\nattribute vec3 aTop,aBot,aHair,aSkin,aAcc; varying vec3 vCl; varying float vSl;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal; vec3 pp=position; pose(pp,objectNormal); vCl=aSlot<.5?aSkin:aSlot<1.5?aTop:aSlot<2.5?aBot:aSlot<3.5?aHair:aSlot<4.5?vec3(.055,.034,.022):aAcc; vSl=aSlot;')
      .replace('#include <begin_vertex>', 'vec3 transformed=pp;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCl; varying float vSl;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=vCl*(.9+.2*dn(vLP.xy*90.));').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vSl<.5?.52:(vSl>3.5&&vSl<4.5?.38:.88);')
  }
  m.customProgramCacheKey = () => 'person'
  return m
}
export class People {
  mesh: THREE.InstancedMesh; A: THREE.InstancedBufferAttribute; B: THREE.InstancedBufferAttribute
  constructor(w: Wardrobe, n: number, mat: THREE.Material, r: () => number) {
    const g = personGeometry(w); this.mesh = new THREE.InstancedMesh(g, mat, n)
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.A.setUsage(THREE.DynamicDrawUsage); this.B.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('aA', this.A); g.setAttribute('aB', this.B)
    const P: Record<string, string[]> = w === 'odile'
      ? { aTop: ['#b06f1c'], aBot: ['#2c2620'], aHair: ['#3b2315'], aSkin: ['#c98f6b'], aAcc: ['#0f5a63'] }
      : { aTop: w === 'tophat' || w === 'bustle' ? ['#1b1a1d', '#2b2430', '#3a2c22', '#4c2230', '#22323a', '#6b5a48'] : ['#2b3440', '#51493d', '#74695a', '#8c3b2e', '#31473b', '#a99b84', '#1e1f22', '#56617a', '#c7b899'], aBot: w === 'bustle' ? ['#5b2a3a', '#2d3c52', '#6d6048', '#3b3340', '#7c6a70'] : ['#22262e', '#3a3833', '#2d3a52', '#5d5344', '#161719', '#8a7c68'], aHair: ['#17100b', '#2f1d11', '#57371d', '#8b6b43', '#6f6a63', '#0c0a09'], aSkin: ['#d8a582', '#b97e5a', '#8c5837', '#5b3622', '#e3b899', '#a56b47'], aAcc: ['#7e2420', '#e3d9c2', '#25465a', '#b88b35'] }
    const c = new THREE.Color()
    for (const key in P) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(P[key][Math.floor(r() * P[key].length)]).toArray(a, i * 3); g.setAttribute(key, new THREE.InstancedBufferAttribute(a, 3)) }
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.customDepthMaterial = DEPTH; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  }
  flush() { this.mesh.instanceMatrix.needsUpdate = this.A.needsUpdate = this.B.needsUpdate = true }
}
