import type { Goal, Lookup, Placement, Prefs, Sticker } from './types'
import { allowed } from './nutrition'

export interface Swap { uid: string; from: Sticker; to: Sticker; delta: number; label: string }

const METRIC: Record<Exclude<Goal, 'balanced'>, { gain: (a: Sticker, b: Sticker) => number; scale: number; label: (d: number) => string }> = {
  protein: { gain: (a, b) => b.protein - a.protein, scale: 8, label: d => `+${Math.round(d)}g protein` },
  sugar: { gain: (a, b) => a.sugar - b.sugar, scale: 6, label: d => `${Math.round(d)}g less sugar` },
  sodium: { gain: (a, b) => a.sodium - b.sodium, scale: 250, label: d => `${Math.round(d)}mg less sodium` },
  cost: { gain: (a, b) => a.cost - b.cost, scale: 1, label: d => `Save $${d.toFixed(2)}` },
  time: { gain: (a, b) => a.min - b.min, scale: 6, label: d => `${Math.round(d)} min faster` },
}

const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
/** 0 = same colour, 1 = black vs white. Keeps a swap from wrecking the look of the box. */
export const colorGap = (a: string, b: string) => {
  const [p, q] = [rgb(a), rgb(b)]
  return Math.hypot(...p.map((v, i) => v - q[i])) / 441.7
}
export const CARB = new Set(['rice', 'multigrain', 'friedrice', 'onigiri', 'soba', 'kimbap', 'tteokbokki', 'toast', 'quinoa', 'japchae', 'pasta', 'sandwich', 'croissant', 'bagel', 'panda'])
const role = (s: Sticker) => (s.cat === 'mains' ? (CARB.has(s.id) ? 'carb' : 'main') : s.cat)

/** Rule-based stand-in for the Build 2 suggestions API; same input and output shape. */
export function swaps(items: Placement[], get: Lookup, pool: Sticker[], goal: Exclude<Goal, 'balanced'>, prefs: Pick<Prefs, 'diet' | 'allergies'>): Swap[] {
  const m = METRIC[goal], inBox = new Set(items.map(i => get(i.sid)?.id)), all: (Swap & { score: number })[] = []
  for (const i of items) {
    const from = get(i.sid)
    if (!from) continue
    for (const to of pool) {
      if (inBox.has(to.id) || role(to) !== role(from) || !allowed(to, prefs)) continue
      const delta = m.gain(from, to)
      if (delta / m.scale < 0.2) continue
      const score = delta / m.scale - colorGap(from.color, to.color) * 0.9 - Math.max(0, Math.abs(to.kcal - from.kcal) - 40) / 250
      all.push({ uid: i.uid, from, to, delta, label: m.label(delta), score })
    }
  }
  const seenU = new Set<string>(), seenT = new Set<string>()
  return all.sort((a, b) => b.score - a.score).filter(s => !seenU.has(s.uid) && !seenT.has(s.to.id) && (seenU.add(s.uid), seenT.add(s.to.id), true)).slice(0, 4).map(({ score: _, ...s }) => s)
}
