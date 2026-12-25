import type { Layout } from './geometry'
import { snap } from './geometry'
import { allowed } from './nutrition'
import { CARB, colorGap } from './swaps'
import type { Lookup, Placement, Prefs, SizeOf, Sticker } from './types'

/**
 * Make someone else's box fit this person. Anything they can't eat becomes the closest-looking
 * sticker they can, same role and cooking style where possible, favouring ones they own. With nothing suitable, it is left out.
 */
export function adapt(items: Placement[], get: Lookup, all: Sticker[], owned: string[], p: Pick<Prefs, 'diet' | 'allergies'>, sizeOf: SizeOf, layout: Layout): { items: Placement[]; changed: number } {
  const used = new Set(items.map(i => i.sid)), picks = new Map<string, Sticker | undefined>()
  let changed = 0
  const out = items.flatMap((i): Placement[] => {
    const s = get(i.sid)
    if (!s || allowed(s, p)) return [i]
    changed++
    if (!picks.has(i.sid)) {
      const score = (x: Sticker) => colorGap(x.color, s.color) + (owned.includes(x.id) ? 0 : 0.5) + (x.method === s.method ? 0 : 0.3) + (CARB.has(x.id) === CARB.has(s.id) ? 0 : 0.6)
      const best = all.filter(x => x.cat === s.cat && x.pack !== 'secret' && !used.has(x.id) && allowed(x, p)).sort((a, b) => score(a) - score(b))[0]
      picks.set(i.sid, best)
      if (best) used.add(best.id)
    }
    const to = picks.get(i.sid)
    if (!to) return []
    const put = snap({ ...i, sid: to.id, rot: 0, scale: 1 }, sizeOf(to.id), layout)
    // keep roughly the footprint the original had
    return put ? [{ ...put, want: undefined, scale: Math.min(put.scale, (sizeOf(i.sid)[0] * i.scale) / sizeOf(to.id)[0]) }] : []
  })
  return { items: out, changed }
}
