// Material library. Each entry names its /tex/ triplet plus a procedural fallback.
import * as THREE from 'three';
import { pbrMaterial } from './textures.js';

export function createMaterials(renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const m = (spec) => pbrMaterial(spec, aniso);
  const M = {
    // exterior / mech
    hull:      m({ cat: 'exterior', name: 'patchwork_metal', proc: 'patchwork', roughness: 0.62, metalness: 0.55, repeatMeters: 6, normalScale: 0.8 }),
    hullBelly: m({ cat: 'exterior', name: 'patchwork_metal', proc: 'patchwork', roughness: 0.62, metalness: 0.55, repeatMeters: 0.125, aspect: 0.4 }),
    hullDark:  m({ cat: 'exterior', name: 'sooted_chimney', proc: 'patchworkDark', roughness: 0.7, metalness: 0.5, repeatMeters: 5 }),
    joint:     m({ cat: 'mech', name: 'joint_metal', proc: 'joint', roughness: 0.55, metalness: 0.8, repeatMeters: 3 }),
    piston:    m({ cat: 'mech', name: 'piston_cable', proc: null, color: 0xb8b4aa, roughness: 0.28, metalness: 1 }),
    footPad:   m({ cat: 'mech', name: 'foot_pad_grime', proc: 'iron', color: 0x8a7d6c, roughness: 0.9, metalness: 0.4, repeatMeters: 2 }),
    // interior
    plaster:   m({ cat: 'interior', name: 'worn_plaster', proc: 'plaster', roughness: 0.92, repeatMeters: 3.5, normalScale: 0.6 }),
    planks:    m({ cat: 'interior', name: 'wood_plank', proc: 'planks', roughness: 0.82, repeatMeters: 3 }),
    floor:     m({ cat: 'interior', name: 'timber_floor', proc: 'floor', roughness: 0.6, repeatMeters: 3.2 }),
    stone:     m({ cat: 'interior', name: 'hearth_stone', proc: 'stone', roughness: 0.9, repeatMeters: 1.8, normalScale: 1.2 }),
    iron:      m({ cat: 'interior', name: 'cast_iron', proc: 'iron', roughness: 0.6, metalness: 0.85, repeatMeters: 1.5 }),
    beam:      m({ cat: 'interior', name: 'wood_plank', proc: 'planks', color: 0x8a6a50, roughness: 0.8, repeatMeters: 2 }),
    cabinet:   m({ cat: 'interior', name: 'painted_cabinet', proc: 'paint', roughness: 0.75, repeatMeters: 1.6 }),
    door:      m({ cat: 'interior', name: 'painted_door', proc: 'paint', color: 0x9fc6b8, roughness: 0.7, repeatMeters: 1.6 }),
    // props
    brass:     m({ cat: 'props', name: 'brass', proc: 'brass', roughness: 0.35, metalness: 1, repeatMeters: 0.6 }),
    copper:    new THREE.MeshStandardMaterial({ color: 0xc27a4e, roughness: 0.38, metalness: 1 }),
    pipe:      new THREE.MeshStandardMaterial({ color: 0x6f8a62, roughness: 0.5, metalness: 0.7 }),
    pipeBand:  new THREE.MeshStandardMaterial({ color: 0xc49a5a, roughness: 0.35, metalness: 1, emissive: 0x000000 }),
    rug:       m({ cat: 'props', name: 'rug', proc: 'rug', roughness: 1, repeatMeters: 3 }),
    quilt:     m({ cat: 'props', name: 'quilt', proc: 'quilt', roughness: 1, repeatMeters: 1.6 }),
    fabric:    new THREE.MeshStandardMaterial({ color: 0x8e3b32, roughness: 1 }),
    linen:     new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 1 }),
    glassJar:  new THREE.MeshStandardMaterial({ color: 0x9fb89a, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55 }),
    book:      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }),   // tinted per instance
    paper:     new THREE.MeshStandardMaterial({ color: 0xeadfc6, roughness: 0.95 }),
    porcelain: new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.25 }),
    leaf:      new THREE.MeshStandardMaterial({ color: 0x4e6b3a, roughness: 0.8 }),
    ember:     new THREE.MeshStandardMaterial({ color: 0x2a1408, emissive: 0xff5a14, emissiveIntensity: 1.6, roughness: 1 }),
    soot:      new THREE.MeshStandardMaterial({ color: 0x0d0a08, roughness: 1 }),
    glow:      new THREE.MeshBasicMaterial({ color: 0xffd28a }),
  };
  return M;
}
