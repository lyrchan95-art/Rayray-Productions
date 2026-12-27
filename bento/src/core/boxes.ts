import { extents, snap, wellAt, type Layout, type Rect } from './geometry'
import type { BoxStyle, Placement, SizeOf } from './types'

/** Every style is drawn by the same camera at the same scale, so only the compartments differ. */
export const STYLES: { id: BoxStyle; name: string }[] = [
  { id: 'classic', name: 'Everyday' }, { id: 'cedar', name: 'Cedar oval' }, { id: 'lacquer', name: 'Red lacquer' },
  { id: 'tin', name: 'Steel tin' }, { id: 'tiers', name: 'Two-tier' }, { id: 'kitty', name: 'Sleepy cat' },
]

const ratio = (r: Rect, c: Rect) => [(c[2] - c[0]) / (r[2] - r[0]), (c[3] - c[1] + 0.3) / (r[3] - r[1])]
const area = ([a, b, c, d]: Rect) => (c - a) * (d - b)

/** The order of `cost` rows' columns with the lowest total. At most 6 groups, so trying each is cheap. */
function match(cost: number[][]): number[] {
  let best: number[] = [], low = Infinity
  const go = (row: number, used: number, sum: number, pick: number[]) => {
    if (sum >= low) return
    if (row === cost.length) { low = sum; best = pick; return }
    cost[row].forEach((c, k) => { if (!(used & (1 << k))) go(row + 1, used | (1 << k), sum + c, [...pick, k]) })
  }
  go(0, 0, 0, [])
  return best
}

/**
 * Repack a lunch into a box with other compartments. Food that shared a compartment stays together unless there is a spare one,
 * each group goes where it fits best, and no food is ever lost. With too few compartments, large ones are shared.
 */
export function refit(items: Placement[], from: Layout, to: Layout, sizeOf: SizeOf): Placement[] {
  const groups = new Map<number, Placement[]>()
  for (const i of items) { const w = wellAt(i.x, i.y, from, Infinity); groups.set(w, [...(groups.get(w) ?? []), i]) }
  const size = (i: Placement) => { const [w, h] = extents(sizeOf(i.sid), i.scale, 0, from.pad); return w * h }
  /** How much room a group needs. Garnishes tuck in around the food, so they don't count. */
  const bounds = (list: Placement[]) => {
    const main = Math.max(...list.map(size)) * 0.3
    const r: Rect = [Infinity, Infinity, -Infinity, -Infinity]
    for (const i of list) if (size(i) > main) {
      const [w, h] = extents(sizeOf(i.sid), i.scale, i.rot, from.pad)
      r[0] = Math.min(r[0], i.x - w); r[1] = Math.min(r[1], i.y - h); r[2] = Math.max(r[2], i.x + w); r[3] = Math.max(r[3], i.y + h)
    }
    return { list, r }
  }
  const packs = [...groups.values()].map(bounds)
  const cells = to.wells.map(w => [...w] as Rect)
  const best = (r: Rect) => Math.max(...cells.map(c => Math.min(...ratio(r, c))))
  // a spare compartment takes the overflow of the most squeezed one, but never a lone garnish
  while (packs.length && packs.length < cells.length) {
    const tight = packs.filter(p => best(p.r) < 0.85).sort((a, b) => best(a.r) - best(b.r)).find(p => {
      const [a, b] = p.list.map(size).sort((x, y) => y - x)
      return b > a * 0.3
    })
    if (!tight) break
    const second = [...tight.list].sort((a, b) => size(b) - size(a))[1]
    packs.splice(packs.indexOf(tight), 1, bounds(tight.list.filter(i => i !== second)), bounds([second]))
  }
  while (cells.length < packs.length) {
    cells.sort((a, b) => area(b) - area(a))
    const [a, b, c, d] = cells.shift()!
    if (c - a > d - b) cells.push([a, b, (a + c) / 2, d], [(a + c) / 2, b, c, d])
    else cells.push([a, b, c, (b + d) / 2], [a, (b + d) / 2, c, d])
  }
  const cost = packs.map(({ r }) => cells.map(c => {
    const f = Math.min(...ratio(r, c)), far = Math.hypot((r[0] + r[2] - c[0] - c[2]) / 2, (r[1] + r[3] - c[1] - c[3]) / 2)
    return (f < 1 ? -Math.log(f) * 4 : Math.log(f)) + far * 0.05
  }))
  const pick = match(cost), moved = new Map<string, Placement>()
  packs.forEach(({ list, r }, n) => {
    const c = cells[pick[n]], [rx, ry] = ratio(r, c), f = Math.min(rx, ry, 1.2)
    const at = (v: number, a: number, b: number, lo: number, hi: number, k: number) => (lo + hi) / 2 + (v - (a + b) / 2) * Math.min(k, f * 1.3)
    for (const i of list) {
      const [w, h] = extents(sizeOf(i.sid), i.scale * f, i.rot, to.pad), keep = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)))
      const goal = { ...i, x: keep(at(i.x, r[0], r[2], c[0], c[2], rx), c[0] + w, c[2] - w), y: keep(at(i.y, r[1], r[3], c[1], c[3], ry), c[1] + h - 0.3, c[3] - h), scale: i.scale * f, want: undefined }
      moved.set(i.uid, { ...snap(goal, sizeOf(i.sid), to)!, want: undefined })
    }
  })
  return items.map(i => moved.get(i.uid)!)
}
