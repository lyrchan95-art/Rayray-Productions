import * as THREE from 'three'
import type { World } from '@dimforge/rapier3d-compat'
import type { useRapier } from '@react-three/rapier'
import type { City } from '../world/city'
import type { Route } from './rules'

type Rapier = ReturnType<typeof useRapier>['rapier']
/** Mutable per-frame truth. React only ever sees the throttled copy in the store. */
export const sim = {
  city: null as unknown as City, world: null as unknown as World, R: null as unknown as Rapier,
  t: 0, slow: 1, slowT: 0, fold: 0, folding: false, suspicion: 0, peak: 0, made: 0, instability: 0, ipeak: 0, composure: 100, paradox: 0,
  folds: 0, gravities: 0, grabs: 0, time: 0, clock: 0, collapse: 0, bell: 0, route: null as Route | null, laps: 0, trapped: 0, lock: 0, held: 0,
  cam: { yaw: 0, pitch: -0.08, dist: 5, q: new THREE.Quaternion(), shake: 0 }, zone: null as null | { c: THREE.Vector3; dir: THREE.Vector3 },
  farM: new THREE.Matrix4(), dark: 0,
}
export const UP = new THREE.Vector3(0, 1, 0)
export const FOLD_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)
