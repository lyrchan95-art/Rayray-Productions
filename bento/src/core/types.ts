export type Category = 'mains' | 'protein' | 'sides' | 'fruits' | 'extras' | 'sauces'
export type PackId = 'starter' | 'kawaii' | 'seoul' | 'budget' | 'gym' | 'brunch' | 'secret'
export type Method = 'pan' | 'air' | 'boil' | 'raw' | 'ahead'
export type Diet = 'any' | 'pesc' | 'veg' | 'vegan'
export type Goal = 'balanced' | 'protein' | 'sugar' | 'sodium' | 'cost' | 'time'
export type BoxStyle = 'classic' | 'cedar' | 'lacquer' | 'tin' | 'tiers' | 'kitty'
export type Kitchen = 'full' | 'stove' | 'microwave'

export interface Macros { kcal: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number; sodium: number }
export interface BuyLine { item: string; qty: number; unit: string }

export interface Sticker extends Macros {
  id: string; name: string; cat: Category; pack: PackId
  cost: number; min: number; method: Method; color: string
  diet: 'meat' | 'pesc' | 'veg' | 'vegan'; allergens: string[]
  title: string; how: string; micro?: string; buy: BuyLine[]
}

/** A sticker cut from the user's own photo. Nutrition and recipe come from `base`. */
export interface CustomSticker { id: string; base: string; name: string; img: string }

/** Position is in box units measured from the rim centre, never pixels. */
export interface Placement { uid: string; sid: string; x: number; y: number; rot: number; scale: number; well: number; /** The size the person chose, kept while a small compartment forces it smaller. */ want?: number }

export interface SavedBox { id: string; name: string; items: Placement[]; createdAt: number; remixOf?: string; /** Which lunchbox it is packed in; classic when missing. */ style?: BoxStyle }
export interface Prefs { name: string; diet: Diet; allergies: string[]; budget: number; goal: Goal; kitchen: Kitchen; plus: boolean }

export type Lookup = (sid: string) => Sticker | undefined
export type SizeOf = (sid: string) => [number, number]
