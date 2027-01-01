import * as THREE from 'three'
import type { Surfaces } from './textures'
import { AWNINGS, makeAwning, makeIron, makeLeaves, makePanes, makePress, makeShops, makeSigns, makeSkyline } from './textures'

/**
 * Every material in the city shares these uniforms. The blueprint, the dive, Architect Vision,
 * the bending skyline and the collapse are one shader patch rather than five sets of assets.
 */
export const U = {
  uTime: { value: 0 }, uReveal: { value: -20 }, uCenter: { value: new THREE.Vector3() }, uVision: { value: 0 },
  uBend: { value: 0 }, uCollapse: { value: 0 }, uCrack: { value: 0 }, uCam: { value: new THREE.Vector3() },
  uPaper: { value: new THREE.Color(1.32, 1.17, 0.9) }, uInk: { value: new THREE.Color(0.035, 0.10, 0.36) },
}
const VERT_HEAD = /* glsl */`
uniform float uTime,uBend,uCollapse; uniform vec3 uCam;
varying vec3 vWP; varying vec3 vLP; varying float vSheet;
vec3 dreamWarp(vec3 p){
  if(p.y<-20.||p.x>200.) return p;
  float far=smoothstep(34.,130.,length(p.xz-uCam.xz)), h=clamp(p.y,0.,26.);
  p.x+=sin(p.y*.06+uTime*.7+p.z*.03)*far*uBend*h*.10;
  p.z+=cos(p.y*.05+uTime*.5+p.x*.03)*far*uBend*h*.05;
  float s=clamp(p.x/12.,-1.,1.);
  p.x-=s*uCollapse*h*h*.018; p.y-=uCollapse*h*h*.006;
  return p;
}
`
const FRAG_HEAD = /* glsl */`
uniform float uTime,uReveal,uVision,uCrack,uCollapse; uniform vec3 uCenter,uPaper,uInk;
varying vec3 vWP; varying vec3 vLP; varying float vSheet;
float dh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float dn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+vec2(1,1)),f.x),f.y); }
float dfbm(vec2 p){ return dn(p)*.5+dn(p*2.1+7.)*.28+dn(p*4.3+3.)*.15+dn(p*9.1)*.07; }
float edgeCell(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=vec2(dh(i+g),dh(i+g+17.)); float d=length(g+o-f); if(d<a){b=a;a=d;}else b=min(b,d);} return b-a; }
`
export type Skin = 'stone' | 'ground' | 'glass' | 'plain' | 'water'
/** Wraps a standard material with the dream shader. */
export function dream<T extends THREE.Material>(m: T, skin: Skin = 'plain'): T {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <project_vertex>', /* glsl */`
        vec4 mvPosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          mvPosition=instanceMatrix*mvPosition;
        #endif
        vLP=mvPosition.xyz; vec4 dWorld=modelMatrix*mvPosition; vWP=dWorld.xyz; vSheet=step(57.5,-modelMatrix[3].z); dWorld.xyz=dreamWarp(dWorld.xyz);
        mvPosition=viewMatrix*dWorld; gl_Position=projectionMatrix*mvPosition;`)
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
    if (skin === 'stone') f = f.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { // rain streaks under ledges, soot near the pavement, and a slow drift of tone that hides the tile
        vec2 q=vec2(vLP.x+vLP.z,vLP.y);
        float streak=dfbm(vec2(q.x*2.3,q.y*.16)), tone=dfbm(q*.13+vLP.x*.02), foot=1.-smoothstep(.0,2.2,vLP.y+tone);
        diffuseColor.rgb*=mix(1.,.72,smoothstep(.48,.80,streak))*mix(.84,1.12,tone)*mix(1.,.70,foot);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.93,.96,1.),smoothstep(.55,.75,tone)*.5);
      }`)
    if (skin === 'ground') f = f.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { float t=dfbm(vLP.xz*.21), o=smoothstep(.62,.8,dfbm(vLP.xz*.9+31.)); diffuseColor.rgb*=mix(.78,1.2,t)*(1.-o*.28);
        if(uCrack>.001){ float w=dfbm(vLP.xz*.6)*1.4; float e=edgeCell(vLP.xz*.17+w*.25); float c=1.-smoothstep(uCrack*.035,uCrack*.05+.004,e); diffuseColor.rgb*=1.-c*.97; } }`)
    if (skin === 'glass') f = f.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { vec2 q=vec2(vLP.x+vLP.z,vLP.y)*1.9; float on=step(1.-uCrack*.9,dh(floor(q*.3)+3.)); float e=edgeCell(q+dn(q*3.)*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.9,.95),on*(1.-smoothstep(.0,.035,e))); }`)
    f = f.replace('#include <opaque_fragment>', /* glsl */`
      if(vSheet>.5){ // 1900 survives as a hand-tinted engraving
        // line spacing follows distance in octaves, so the burin stays the same width on screen
        float l=dot(outgoingLight,vec3(.3,.59,.11)), vd=max(length(vViewPosition),1.), L=log2(vd), k=exp2(6.2-floor(L)), nearK=1.-smoothstep(60.,150.,vd), g=vLP.x+vLP.y-vLP.z, e=vLP.x-vLP.y+vLP.z, fl=smoothstep(.6,1.,fract(L));
        float h1=mix(smoothstep(.28,.42,abs(fract(g*k)-.5)),smoothstep(.28,.42,abs(fract(g*k*.5)-.5)),fl), h2=mix(smoothstep(.28,.42,abs(fract(e*k)-.5)),smoothstep(.28,.42,abs(fract(e*k*.5)-.5)),fl);
        float ink=h1*(1.-smoothstep(.10,.42,l))*.6+h2*(1.-smoothstep(.03,.17,l))*.5;
        vec3 wash=mix(vec3(.15,.125,.13),vec3(1.5,1.22,.82),smoothstep(0.,.85,l));
        outgoingLight=mix(outgoingLight*vec3(1.05,1.,.9),wash,.55)*(1.-ink*mix(.15,1.,nearK)*.6);
      }
      { vec3 wn=inverseTransformDirection(normal,viewMatrix);
        float edge=dfbm(vWP.xz*.35)*9., d=distance(vWP,uCenter)+edge;
        float un=smoothstep(uReveal,uReveal+2.5,d), pm=max(un,uVision*.55);
        float shade=.80+.20*clamp(wn.y*.55+wn.x*-.35+wn.z*.45+.45,0.,1.);
        float hat=smoothstep(.42,.5,abs(fract((vLP.x+vLP.y+vLP.z)*1.4)-.5))*(1.-smoothstep(.84,.93,shade))*(1.-smoothstep(60.,190.,length(vViewPosition)));
        vec3 paper=mix(uPaper*shade,uInk,hat*.2);
        ${skin === 'ground' ? 'vec2 gq=abs(fract(vLP.xz/10.-.5)-.5)*10./max(fwidth(vLP.xz),vec2(1e-4)); vec2 gm=abs(fract(vLP.xz/2.-.5)-.5)*2./max(fwidth(vLP.xz),vec2(1e-4)); paper=mix(paper,uInk*3.,max(.34*(1.-clamp(min(gq.x,gq.y),0.,1.)),.10*(1.-clamp(min(gm.x,gm.y),0.,1.))));' : ''}
        ${skin === 'water' ? 'paper=mix(uPaper,vec3(.38,.62,1.1),.5+.25*step(.5,fract((vLP.x+vLP.z)*.5)));' : ''}
        float ring=(1.-smoothstep(0.,3.5,abs(d-uReveal)))*step(.01,uReveal);
        outgoingLight=mix(outgoingLight,paper,pm)+vec3(.15,.35,1.)*ring*.9*(1.-uVision);
      }
      #include <opaque_fragment>`)
    s.fragmentShader = f
  }
  m.customProgramCacheKey = () => 'dream-' + skin
  return m
}
const std = (p: THREE.MeshStandardMaterialParameters, skin?: Skin) => dream(new THREE.MeshStandardMaterial(p), skin)

export function makeMaterials(s: Surfaces, low: boolean) {
  const pbr = (k: keyof Surfaces, p: THREE.MeshStandardMaterialParameters, skin?: Skin) =>
    std({ map: s[k].map, normalMap: s[k].normalMap, roughnessMap: s[k].orm, aoMap: s[k].orm, ...p }, skin)
  const iron = [0, 1, 2].map(k => { const t = makeIron(k); return std({ color: 0x1b2126, alphaMap: t, map: null, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.55 }) })
  iron.forEach(m => { // alphaMap reads green; the canvas is white on transparent, so sample it premultiplied
    m.alphaMap!.premultiplyAlpha = true; m.alphaMap!.needsUpdate = true })
  return {
    stone: pbr('stone', { vertexColors: true, normalScale: new THREE.Vector2(0.8, 0.8) }, 'stone'),
    rustic: pbr('rustic', { vertexColors: true, normalScale: new THREE.Vector2(1.2, 1.2) }, 'stone'),
    trim: pbr('plain', { vertexColors: true, normalScale: new THREE.Vector2(0.4, 0.4) }, 'stone'),
    trimI: pbr('plain', { normalScale: new THREE.Vector2(0.4, 0.4) }, 'stone'),
    zinc: pbr('zinc', { metalness: 0.35, vertexColors: true }, 'plain'),
    slate: pbr('slate', { metalness: 0.05, vertexColors: true }, 'plain'),
    asphalt: pbr('asphalt', {}, 'ground'), cobble: pbr('cobble', { normalScale: new THREE.Vector2(1.3, 1.3) }, 'ground'), paving: pbr('paving', {}, 'ground'),
    bark: pbr('bark', {}), iron,
    ironSolid: std({ color: 0x1a1f22, roughness: 0.48, metalness: 0.6 }),
    green: std({ color: 0x12362a, roughness: 0.38, metalness: 0.35 }),
    /** vertex-coloured catch-all for small props */
    prop: std({ vertexColors: true, roughness: 0.62, metalness: 0.04 }),
    gloss: std({ vertexColors: true, roughness: 0.22, metalness: 0.25 }),
    paint: dream(low ? new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.4 }) : new THREE.MeshPhysicalMaterial({ roughness: 0.38, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.06 })),
    carGlass: std({ color: 0x0b1013, roughness: 0.05, metalness: 0.7 }, 'glass'),
    frame: std({ roughness: 0.55 }),
    pane: std({ map: makePanes(), roughness: 0.07, metalness: 0.28, envMapIntensity: 1.5 }, 'glass'),
    shop: std({ map: makeShops(), emissiveMap: null, roughness: 0.12, metalness: 0.15, envMapIntensity: 1.1 }, 'glass'),
    sign: std({ map: makeSigns(), roughness: 0.42 }),
    awning: std({ map: makeAwning(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }),
    press: std({ map: makePress(), roughness: 0.5 }),
    leaves: std({ map: makeLeaves(), alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.75, emissive: 0x2b3a10, emissiveIntensity: 0.22 }),
    skyline: std({ map: makeSkyline(), roughness: 0.9 }),
    lamp: std({ color: 0xfff0cc, emissive: 0xffc878, emissiveIntensity: 1.6, roughness: 0.4 }),
    white: std({ color: 0xe9e5da, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 'ground'),
    gold: std({ color: 0xb78a3c, roughness: 0.32, metalness: 0.85 }),
    wood: pbr('plain', { color: 0x5a3820, roughness: 1 }),
  }
}
export type Mats = ReturnType<typeof makeMaterials>
export const AWNING_COUNT = AWNINGS.length
