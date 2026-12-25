import type { BuyLine, Kitchen, Lookup, Method, Placement, Sticker } from './types'
import { foods, list } from './nutrition'

export interface Step { id: string; title: string; how: string; min: number; tag: string; sids: string[] }

const TAG: Record<Method, string> = { pan: 'One pan', air: 'Air fryer', boil: 'One pot', raw: 'No cook', ahead: 'Make ahead' }
const ORDER: Record<Method, number> = { ahead: 0, air: 1, boil: 2, pan: 3, raw: 4 }

/** Slow things first, anything raw merges into one closing "slice and tuck" step. */
export function recipe(items: Placement[], get: Lookup, kitchen: Kitchen = 'full'): Step[] {
  const uniq = [...new Map(foods(items, get).map(s => [s.id, s])).values()]
  const hot = uniq.filter(s => s.method !== 'raw').sort((a, b) => ORDER[a.method] - ORDER[b.method] || b.min - a.min)
  const raw = uniq.filter(s => s.method === 'raw')
  const steps = hot.map((s): Step => {
    const micro = kitchen === 'microwave' && s.method !== 'ahead' && s.micro
    const noAir = kitchen === 'stove' && s.method === 'air'
    return {
      id: s.id, title: s.title, min: s.min, sids: [s.id],
      how: micro ? s.micro! : noAir ? `${s.how} No air fryer? Use a lightly oiled pan on medium, turning often.` : s.how,
      tag: micro ? 'Microwave' : noAir ? 'One pan' : TAG[s.method],
    }
  })
  if (raw.length) steps.push({
    id: 'raw', sids: raw.map(s => s.id), min: Math.max(2, Math.round(raw.length * 0.8)), tag: 'No cook',
    title: raw.length === 1 ? raw[0].title : `Tuck in ${list(raw.slice(0, 2).map(s => s.name.toLowerCase()))}${raw.length > 2 ? ` +${raw.length - 2}` : ''}`,
    how: raw.map(s => (raw.length > 1 ? `${s.name}: ${s.how}` : s.how)).join('\n'),
  })
  return steps
}

export interface Grocery extends BuyLine { have: boolean; cost: number }
/** Sum identical ingredients across boxes. `fridge` holds sticker ids the user already bought. */
export function groceries(boxes: Placement[][], get: Lookup, fridge: string[] = []): Grocery[] {
  const m = new Map<string, Grocery>()
  for (const s of boxes.flatMap(b => foods(b, get))) for (const b of s.buy) {
    const k = `${b.item}|${b.unit}`, g = m.get(k), cost = s.cost / s.buy.length, have = fridge.includes(s.id)
    if (g) { g.qty += b.qty; g.cost += cost; g.have ||= have } else m.set(k, { ...b, have, cost })
  }
  return [...m.values()].sort((a, b) => Number(a.have) - Number(b.have) || a.item.localeCompare(b.item))
}

const FRACTIONS: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾' }
export function qtyLabel({ qty, unit }: BuyLine): string {
  const near = Math.round(qty * 4) / 4, whole = Math.floor(near), rest = FRACTIONS[(near - whole).toFixed(2).replace(/0$/, '')] ?? ''
  if (unit === 'g' || unit === 'ml') return `${Math.round(qty)} ${unit}`
  const n = `${whole || ''}${rest}` || 'a bit'
  if (unit === 'leaf' && qty > 1) return `${n} leaves`
  return unit === 'pc' ? n : `${n} ${unit}${qty > 1 && !['tbsp', 'tsp'].includes(unit) ? (unit === 'pinch' ? 'es' : 's') : ''}`
}

export function autoName(items: Placement[], get: Lookup): string {
  const f = foods(items, get)
  if (!f.length) return 'Untitled bento'
  const rice = f.find(s => ['rice', 'multigrain', 'friedrice', 'onigiri', 'panda'].includes(s.id))
  const star = [...f].filter(s => s !== rice).sort((a, b) => rank(b) - rank(a))[0]
  const word = (s: Sticker) => s.name.split(' ').at(s.name.match(/^(Salmon|Shrimp|Avo|Mini)/) ? 0 : -1)!.replace(/^./, c => c.toUpperCase())
  return `${star ? word(star) : 'Plain'} ${rice ? 'Rice ' : ''}Bento`
}
const rank = (s: Sticker) => ({ mains: 500, protein: 300, extras: 60, sides: 40, fruits: 20, sauces: 0 })[s.cat] + s.kcal / 10
