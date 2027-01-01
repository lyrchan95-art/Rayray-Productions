import * as THREE from 'three'
import { U } from './materials'
import { rng } from './noise'
/** Leaves and loose drawings. They lie in the gutter until the street becomes unsure of itself, then rise. All motion is in the vertex shader. */
export class Drift {
  mesh: THREE.InstancedMesh; u = { ...U, uLift: { value: 0 } }; private lift = 0
  constructor(n: number) {
    const g = new THREE.PlaneGeometry(0.16, 0.22, 2, 1), r = rng(21), s = new Float32Array(n * 4), m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: 'attribute vec4 aS; uniform float uTime,uLift; varying vec3 c; varying float l; void main(){ float t=uTime*(.25+aS.w*.4)+aS.w*40.; float h=uLift*(1.+14.*fract(aS.w*7.3+uTime*.03*(1.+aS.w))); vec3 p=position*(aS.w>.6?vec3(1.5):vec3(.8)); p.z+=sin(p.x*9.)*.03; float a=t*2.*min(1.,uLift*3.)+aS.w*6.,b=t*1.4*min(1.,uLift*3.); p.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.yz; if(uLift<.02) p.yz=vec2(.01,p.y); p.xz=mat2(cos(b+aS.w*9.),-sin(b+aS.w*9.),sin(b+aS.w*9.),cos(b+aS.w*9.))*p.xz; vec3 w=vec3(aS.x+sin(t)*uLift*2.6,.18+h,aS.z+cos(t*.8)*uLift*2.6)+p; c=aS.w>.6?vec3(.92,.86,.70):mix(vec3(.34,.24,.07),vec3(.42,.36,.10),fract(aS.w*13.)); l=.75+.25*sin(a); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: 'varying vec3 c; varying float l; uniform float uReveal; void main(){ if(uReveal<40.) discard; gl_FragColor=vec4(c*l,1.); }' })
    for (let i = 0; i < n; i++) { const side = r() < 0.5 ? -1 : 1; s.set([side * (6.4 + r() * 5.4), 0, -56 + r() * 146, r()], i * 4); if (s[i * 4 + 2] > -28 && s[i * 4 + 2] < -2) s[i * 4 + 2] += 30 }
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.frustumCulled = false
  }
  update(instability: number, collapse: number) { this.lift = THREE.MathUtils.lerp(this.lift, Math.max(collapse, THREE.MathUtils.clamp((instability - 28) / 60, 0, 1)), 0.03); this.u.uLift.value = this.lift }
}
