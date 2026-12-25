import type { Placement, SavedBox, Sticker } from '../core/types'
import type { Layout } from '../core/geometry'
import raw from './stickers.json'
import geo from './geometry.json'
import community from './community.json'
import ready from './ready.json'

export const STICKERS = raw as Sticker[]
export const BY_ID = new Map(STICKERS.map(s => [s.id, s]))
export const LAYOUT: Layout = { wells: geo.wells as unknown as Layout['wells'], pad: geo.pad }
export const SCENES = { box: geo.box, table: geo.table }
export type SceneId = keyof typeof SCENES
const SIZES = geo.sizes as unknown as Record<string, [number, number]>
export const CUSTOM_SIZE: [number, number] = [2.3, 2.3]
export const baseSize = (sid: string): [number, number] => SIZES[sid] ?? CUSTOM_SIZE

export interface Post extends SavedBox { by: string; note: string; likes: number }
const [starter, ...posts] = community as unknown as Post[]
export const FEED = posts
export interface ReadyBox extends SavedBox { note: string; /** The box is only worth offering if every food stays no-cook. */ raw?: boolean }
export const READY = ready as ReadyBox[]
export const STARTER_BOX: Placement[] = starter.items
export const KITCHENS = [
  { id: 'soho', name: 'Soho Kitchen', eta: '11:30 AM', far: '4 min walk' },
  { id: 'campus', name: 'Campus Canteen', eta: '12:00 PM', far: '7 min walk' },
  { id: 'dock', name: 'Dockside Prep', eta: '12:15 PM', far: '9 min by bike' },
]
export const ALLERGENS = ['gluten', 'egg', 'dairy', 'soy', 'fish', 'shellfish', 'sesame', 'nuts']
const base = import.meta.env.BASE_URL
export const foodUrl = (sid: string, cut = false) => `${base}food/${sid}${cut ? '.cut' : ''}.webp`
export const sceneUrl = (s: string) => `${base}scene/${s}.webp`
