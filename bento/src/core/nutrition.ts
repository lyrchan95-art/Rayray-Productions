import type { Diet, Lookup, Macros, Placement, Prefs, Sticker } from './types'

export interface Totals extends Macros { cost: number }
const KEYS = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'sodium', 'cost'] as const

export function foods(items: Placement[], get: Lookup): Sticker[] {
  return items.map(i => get(i.sid)).filter((s): s is Sticker => !!s)
}

export function totals(items: Placement[], get: Lookup): Totals {
  const t: Totals = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0, cost: 0 }
  for (const s of foods(items, get)) for (const k of KEYS) t[k] += s[k]
  return t
}

/** The longest item sets the pace; everything else overlaps with it. */
export function prepMinutes(items: Placement[], get: Lookup): number {
  const m = [...new Map(foods(items, get).map(s => [s.id, s.min])).values()].sort((a, b) => b - a)
  return m.length ? Math.round(m[0] + m.slice(1).reduce((n, v) => n + v * 0.25, 0)) : 0
}

const RANK = { vegan: 0, veg: 1, pesc: 2, meat: 3 }
const LIMIT: Record<Diet, number> = { vegan: 0, veg: 1, pesc: 2, any: 3 }
export const allowed = (s: Sticker, p: Pick<Prefs, 'diet' | 'allergies'>) =>
  RANK[s.diet] <= LIMIT[p.diet] && !s.allergens.some(a => p.allergies.includes(a))

export type Verdict = 'Empty box' | 'Just starting' | 'Balanced' | 'High protein' | 'Needs greens' | 'Needs protein' | 'Needs carbs' | 'Snack box' | 'Big lunch'
export function verdict(items: Placement[], get: Lookup): Verdict {
  if (!items.length) return 'Empty box'
  const t = totals(items, get), f = foods(items, get)
  if (items.length < 3) return 'Just starting'
  if (t.kcal < 250) return 'Snack box'
  if (!f.some(s => s.cat === 'sides' || s.cat === 'fruits')) return 'Needs greens'
  if (t.protein < 15) return 'Needs protein'
  if (t.carbs < 20) return 'Needs carbs'
  if (t.kcal > 850) return 'Big lunch'
  if ((t.protein * 4) / t.kcal > 0.3) return 'High protein'
  return 'Balanced'
}

export interface Tip { tone: 'warn' | 'good' | 'idea'; text: string }
export function tips(items: Placement[], get: Lookup, p: Prefs): Tip[] {
  const t = totals(items, get), f = foods(items, get), out: Tip[] = []
  if (!f.length) return out
  const bad = f.filter(s => s.allergens.some(a => p.allergies.includes(a)))
  if (bad.length) out.push({ tone: 'warn', text: `${list(bad.map(s => s.name))} ${bad.length > 1 ? 'clash' : 'clashes'} with your allergies.` })
  const off = f.filter(s => !allowed(s, { diet: p.diet, allergies: [] }))
  if (off.length) out.push({ tone: 'warn', text: `${list(off.map(s => s.name))} ${off.length > 1 ? "don't" : "doesn't"} fit the way you eat.` })
  if (t.cost > p.budget) out.push({ tone: 'idea', text: `$${(t.cost - p.budget).toFixed(2)} over your $${p.budget} budget. A cheaper swap can fix that.` })
  if (t.protein >= 25) out.push({ tone: 'good', text: `${Math.round(t.protein)}g protein. That should carry you past the 3pm slump.` })
  else out.push({ tone: 'idea', text: `${Math.round(t.protein)}g protein. An egg or edamame would keep you full longer.` })
  if (t.fiber >= 8) out.push({ tone: 'good', text: `${Math.round(t.fiber)}g fiber, about a third of a day's worth.` })
  if (t.sodium > 1200) out.push({ tone: 'idea', text: 'On the salty side. Pack the sauce separately and use half.' })
  const hues = new Set(f.filter(s => s.cat === 'sides' || s.cat === 'fruits').map(s => s.id)).size
  if (hues >= 3) out.push({ tone: 'good', text: `${hues} different fruits and veggies in one box. Nice.` })
  return out.slice(0, 4)
}

export const list = (a: string[]) => {
  const u = [...new Set(a)]
  return u.length < 2 ? u.join('') : `${u.slice(0, -1).join(', ')} and ${u.at(-1)}`
}
