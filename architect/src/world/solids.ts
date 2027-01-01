import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'

/** One list of solids feeds both Rapier (what stops you) and a BVH (what the camera and the Witnesses can see past). */
export type Solid = { h: [number, number, number]; c: [number, number, number]; rx?: number; ry?: number; rz?: number; sight?: boolean } | { pts: number[]; sight?: boolean }
export type Space = 'near' | 'far' | 'rooms'
export const solids: Record<Space, Solid[]> = { near: [], far: [], rooms: [] }
export const box = (s: Space, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, sight = true) =>
  solids[s].push({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], sight })
export const prism = (s: Space, poly: [number, number][], y0: number, y1: number) => solids[s].push({ pts: poly.flatMap(([x, z]) => [x, y0, z, x, y1, z]), sight: true })

const E = new THREE.Euler(), Q = new THREE.Quaternion()
export const quatOf = (s: { rx?: number; ry?: number; rz?: number }) => Q.setFromEuler(E.set(s.rx ?? 0, s.ry ?? 0, s.rz ?? 0))
export const sight: Partial<Record<Space, MeshBVH>> = {}
export function buildSight() {
  for (const k of ['near', 'far', 'rooms'] as const) {
    const gs = solids[k].filter(s => s.sight !== false).map(s => {
      let g: THREE.BufferGeometry
      if ('pts' in s) { const v: THREE.Vector3[] = []; for (let i = 0; i < s.pts.length; i += 3) v.push(new THREE.Vector3(s.pts[i], s.pts[i + 1], s.pts[i + 2])); g = new ConvexGeometry(v) }
      else { g = new THREE.BoxGeometry(s.h[0] * 2, s.h[1] * 2, s.h[2] * 2).toNonIndexed(); g.applyQuaternion(quatOf(s)); g.translate(...s.c) }
      for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a)
      return g
    })
    if (gs.length) sight[k] = new MeshBVH(mergeGeometries(gs, false)!)
  }
}
const ray = new THREE.Ray(), inv = new THREE.Matrix4()
/** Distance to the first wall, or Infinity. `farM` is the folded sheet's matrix. */
export function look(from: THREE.Vector3, dir: THREE.Vector3, farM: THREE.Matrix4, room: boolean, max = Infinity) {
  let d = Infinity
  const cast = (k: Space) => { const h = sight[k]?.raycastFirst(ray, THREE.DoubleSide); if (h && h.distance < d) d = h.distance }
  ray.origin.copy(from); ray.direction.copy(dir)
  if (room) cast('rooms'); else { cast('near'); inv.copy(farM).invert(); ray.applyMatrix4(inv); cast('far') }
  return d <= max ? d : Infinity
}
