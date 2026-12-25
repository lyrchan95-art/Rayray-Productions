import type { Category, Placement } from './types'

/**
 * Sticker engine maths. No DOM, no pixels: everything is in box units, so the same
 * placement renders in the builder, a thumbnail, the "real" photo or a native view.
 */
export type Rect = [x0: number, y0: number, x1: number, y1: number]
export interface Layout { wells: Rect[]; pad: number }

const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)))
/** Food may rise over the back wall and lean on a divider a little; this is how much. */
const SLACK = { x: 0.12, top: 0.35, bottom: 0.1 }
export const DROP_MARGIN = 0.9
export const MIN_SCALE = 0.45
export const MAX_SCALE = 1.7

export function wellAt(x: number, y: number, { wells }: Layout, margin = DROP_MARGIN): number {
  let best = -1, dist = Infinity
  wells.forEach(([x0, y0, x1, y1], i) => {
    const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1))
    if (d < dist) { dist = d; best = i }
  })
  return dist <= margin ? best : -1
}

/** Axis-aligned half extents after rotation, ignoring the transparent padding. */
export function extents([w, h]: [number, number], scale: number, rot: number, pad: number): [number, number] {
  const a = (rot * Math.PI) / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a))
  const W = (w - 2 * pad) * scale, H = (h - 2 * pad) * scale
  return [(W * c + H * s) / 2, (W * s + H * c) / 2]
}

export function fitScale(size: [number, number], well: number, layout: Layout, rot = 0): number {
  const [x0, y0, x1, y1] = layout.wells[well]
  const [hw, hh] = extents(size, 1, rot, layout.pad)
  return Math.min(MAX_SCALE, (x1 - x0 + 2 * SLACK.x) / (2 * hw), (y1 - y0 + SLACK.top + SLACK.bottom) / (2 * hh))
}

/** Snap a dropped sticker into the nearest compartment. Null means it missed the box. */
export function snap<T extends Pick<Placement, 'x' | 'y' | 'rot' | 'scale' | 'want'>>(p: T, size: [number, number], layout: Layout): (T & { well: number }) | null {
  const well = wellAt(p.x, p.y, layout)
  if (well < 0) return null
  const goal = p.want ?? p.scale, scale = Math.min(goal, Math.max(MIN_SCALE, fitScale(size, well, layout, p.rot)))
  const [x0, y0, x1, y1] = layout.wells[well]
  const [hw, hh] = extents(size, scale, p.rot, layout.pad)
  return {
    ...p, well, scale, want: scale < goal ? goal : undefined,
    x: clamp(p.x, x0 - SLACK.x + hw, x1 + SLACK.x - hw),
    y: clamp(p.y, y0 - SLACK.top + hh, y1 + SLACK.bottom - hh),
  }
}

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))

/** Tap-to-add: find the compartment and spot where the sticker covers the least food. */
export function autoPlace(sid: string, cat: Category, items: Placement[], layout: Layout, sizeOf: (sid: string) => [number, number]): Omit<Placement, 'uid'> {
  const size = sizeOf(sid)
  const boxes = items.map((i): Rect => {
    const [w, h] = extents(sizeOf(i.sid), i.scale, i.rot, layout.pad)
    return [i.x - w, i.y - h, i.x + w, i.y + h]
  })
  let best: Omit<Placement, 'uid'> | null = null, score = Infinity
  layout.wells.forEach(([x0, y0, x1, y1], w) => {
    const fit = Math.min(1.15, fitScale(size, w, layout))
    for (const k of cat === 'extras' || cat === 'sauces' ? [0.87, 0.7] : [1, 0.87, 0.7]) {
      const scale = fit * k
      const [hw, hh] = extents(size, scale, 0, layout.pad)
      for (let gx = 0; gx <= 4; gx++) for (let gy = 0; gy <= 4; gy++) {
        const s = snap({ x: x0 + ((x1 - x0) * gx) / 4, y: y0 + ((y1 - y0) * gy) / 4, rot: 0, scale }, size, layout)
        if (!s || s.well !== w) continue
        const r: Rect = [s.x - hw, s.y - hh, s.x + hw, s.y + hh]
        const cover = boxes.reduce((n, b) => n + overlap(r, b), 0) / (4 * hw * hh)
        const mid = Math.hypot(s.x - (x0 + x1) / 2, s.y - (y0 + y1) / 2)
        const sc = cover * 4 + Math.max(0, 1 - scale) * 2.2 + mid * 0.05 + w * 0.01
        if (sc < score) { score = sc; best = { sid, x: s.x, y: s.y, rot: 0, scale: s.scale, well: w } }
      }
    }
  })
  return best!
}
