/** One level, in metres. North is -z. Everything the plan and the city agree on lives here. */
export type V2 = [number, number]
export interface Rect { x0: number; x1: number; z0: number; z1: number }
const R = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0, x1, z0, z1 })

/** The crease. Ground beyond this line belongs to 1900 and is a separate rigid sheet. */
export const HINGE_Z = -58
export const CANAL = R(-95, 95, -24, -6)
export const WATER_Y = -3.2
export const BRIDGE_W = 10
export const BRIDGE_RANGE: V2 = [-32, 32]

/** City blocks (building footprints), near half in world coords. */
export const NEAR_BLOCKS: Rect[] = [
  R(12, 28, 4, 40), R(-28, -12, 4, 40),
  R(37, 53, 4, 40), R(-53, -37, 4, 40),
  R(12, 28, 54, 92), R(-28, -12, 54, 92),
  R(37, 53, 54, 92), R(-53, -37, 54, 92),
  R(-12, 12, 92, 106), R(28, 53, 92, 106), R(-53, -28, 92, 106),
  R(62, 76, 34, 60), R(-76, -62, 34, 60),
  R(37, 53, -54, -34), R(-53, -37, -54, -34),
]
/** Far half, in sheet coords (z = 0 on the crease, negative = away). */
export const FAR_BLOCKS: Rect[] = [
  R(12, 28, -62, -26), R(-28, -12, -62, -26),
  R(37, 53, -62, -26), R(-53, -37, -62, -26),
  R(12, 28, -98, -74), R(-28, -12, -98, -74),
  R(37, 53, -98, -74), R(-53, -37, -98, -74),
]
/** Raised pavements. */
export const NEAR_ISLANDS: Rect[] = [
  R(7, 29.6, 1, 43), R(-29.6, -7, 1, 43),
  R(35.4, 66, 1, 43), R(-66, -35.4, 1, 43),
  R(7, 29.6, 51, 94), R(-29.6, -7, 51, 94),
  R(35.4, 60, 51, 94), R(-60, -35.4, 51, 94),
  R(-35.5, 35.5, -58, -32), R(35.5, 60, -58, -32), R(-60, -35.5, -58, -32),
]
export const FAR_ISLANDS: Rect[] = [
  R(-35.5, 35.5, -23, 0), R(35.5, 60, -23, 0), R(-60, -35.5, -23, 0),
  R(7, 29.6, -65, -23), R(-29.6, -7, -65, -23),
  R(35.4, 60, -65, -23), R(-60, -35.4, -65, -23),
  R(7, 29.6, -102, -71), R(-29.6, -7, -102, -71),
  R(35.4, 60, -102, -71), R(-60, -35.4, -102, -71),
]
export const SPAWN = { x: -9.2, z: 53, yaw: -0.32 }

/* ---------- Architect pieces ---------- */
export type PieceId = 'bridge' | 'mirrors' | 'stair' | 'vault' | 'shortcut' | 'deadend'
export interface Piece { x: number; z: number; rot: number }
export type Plan = Record<PieceId, Piece>

export interface Cafe { name: string; x: number; z: number; nx: number; guard: number }
/** Addresses the Archive can hide behind. Nearer the canal means a shorter escape but a nosier street. */
export const CAFES: Cafe[] = [
  { name: 'Café de l’Équerre', x: -12, z: 34, nx: 1, guard: 0 },
  { name: 'Café du Compas', x: 12, z: 22, nx: -1, guard: 5 },
  { name: 'Café du Quai', x: -12, z: 10, nx: 1, guard: 10 },
]
/** Front doors the endless stair can be hung behind: [x, z, outward nx]. */
export const STAIR_SLOTS: { x: number; z: number; nx: number }[] = [
  { x: 12, z: 34, nx: -1 }, { x: 12, z: 10, nx: -1 }, { x: -12, z: 22, nx: 1 },
  { x: 28, z: 34, nx: 1 }, { x: -28, z: 16, nx: -1 },
]
export const DEFAULT_PLAN: Plan = {
  bridge: { x: 0, z: -15, rot: 0 },
  mirrors: { x: 32.5, z: 22, rot: 0 },
  stair: { x: 12, z: 34, rot: 0 },
  vault: { x: 12, z: 22, rot: 0 },
  shortcut: { x: 20, z: 28, rot: 0 },
  deadend: { x: -32.5, z: 24, rot: 0 },
}
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const nearest = <T extends { x: number; z: number }>(list: T[], x: number, z: number) =>
  list.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) <= Math.hypot(b.x - x, b.z - z) ? a : b))

/** Constrains a drag so that every plan the player can draw is also a plan that can be solved. */
export function snap(id: PieceId, x: number, z: number, rot: number, plan: Plan): Piece {
  const grid = (v: number) => Math.round(v * 2) / 2
  switch (id) {
    case 'bridge': return { x: grid(clamp(x, ...BRIDGE_RANGE)), z: -15, rot: 0 }
    case 'mirrors': return { x: x < 0 ? -32.5 : 32.5, z: grid(clamp(z, 9, 35)), rot: rot % 2 }
    case 'stair': {
      const free = STAIR_SLOTS.filter(s => !(s.x === plan.vault.x && s.z === plan.vault.z))
      const s = nearest(free, x, z); return { x: s.x, z: s.z, rot: 0 }
    }
    case 'vault': { const c = nearest(CAFES, x, z); return { x: c.x, z: c.z, rot: 0 } }
    case 'shortcut': return { x: x < 0 ? -20 : 20, z: clamp(Math.round((z - 16) / 12) * 12 + 16, 16, 28), rot: 0 }
    case 'deadend': {
      const rue = Math.abs(x) > 20
      return { x: rue ? Math.sign(x || 1) * 32.5 : Math.sign(x || 1) * 9.4, z: grid(clamp(z, 7, 38)), rot: rot % 2 }
    }
  }
}
export const cafeOf = (p: Plan) => CAFES.find(c => c.x === p.vault.x && c.z === p.vault.z) ?? CAFES[1]
export const stairOf = (p: Plan) => STAIR_SLOTS.find(s => s.x === p.stair.x && s.z === p.stair.z) ?? STAIR_SLOTS[0]
/** Walking distance from the Archive's street door to the middle of the bridge. */
export function escapeDistance(p: Plan) {
  const c = cafeOf(p), x = c.x + c.nx * 2
  return Math.hypot(x - p.bridge.x, c.z + 6) + 9
}
/** The door to 1900's Archive, in sheet coords. */
export const DOOR_1900 = { x: 12, z: -44, nx: -1 }
/** Interiors float far from the city; doors are cuts, as in an editing room. */
export const ROOMS = {
  stair: { x: 400, y: 0, z: 0 }, passage: { x: 470, y: 0, z: 0 },
  archive: { x: 540, y: 0, z: 0 }, margin: { x: 1100, y: 0, z: 0 },
}
