/** Pure rules: no three.js, no React. Unit-tested in tests/. */
export type Power = 'fold' | 'gravity' | 'mirror' | 'stair' | 'vision'
export type Route = 'mirror' | 'stair' | 'fold'
export const COST: Record<Power, { suspicion: number; instability: number; paradox: number }> = {
  vision: { suspicion: 0, instability: 0, paradox: 0 },
  mirror: { suspicion: 5, instability: 4, paradox: 12 },
  stair: { suspicion: 16, instability: 9, paradox: 30 },
  gravity: { suspicion: 9, instability: 8, paradox: 14 },
  fold: { suspicion: 42, instability: 34, paradox: 24 },
}
export const ROUTE_NAME: Record<Route, string> = {
  mirror: 'The Mirror Door', stair: 'The Endless Stair', fold: 'The Folded Boulevard',
}
export type Mood = 'normal' | 'aware' | 'suspicious' | 'hostile'
/** `bias` is each Witness's own temperament (-12..12). */
export function moodOf(suspicion: number, bias: number): Mood {
  const s = suspicion + bias
  return s < 20 ? 'normal' : s < 42 ? 'aware' : s < 70 ? 'suspicious' : 'hostile'
}
/** Meters never fall below a floor, so a loud entrance is remembered. */
export function relax(value: number, peak: number, folded: boolean, dt: number, rate: number) {
  const floor = Math.max(peak * 0.45, folded ? 30 : 0)
  return value > floor ? Math.max(floor, value - rate * dt) : value
}
/* ---- The Twelfth Bell ---- */
export const ESCAPE_TIME = 56
export const BELL_GAP = 2.5
export const GRACE = 4
/** Bell n (1..12) rings so that the twelfth lands GRACE seconds before the sheet closes. */
export const bellTime = (n: number) => ESCAPE_TIME - GRACE - (12 - n) * BELL_GAP
export const bellsRung = (t: number) => {
  let n = 0
  while (n < 12 && t >= bellTime(n + 1)) n++
  return n
}
export type Jump = 'early' | 'perfect' | 'late'
export function judgeJump(t: number): Jump {
  if (t < bellTime(11)) return 'early'
  return t <= ESCAPE_TIME ? 'perfect' : 'late'
}
export interface Run {
  time: number; suspicionMade: number; peakSuspicion: number; stability: number
  paradox: number; folds: number; gravities: number; grabs: number; route: Route | null; jumpError: number
}
export interface Report { elegance: number; subtlety: number; paradox: number; stability: number; time: number; suspicion: number; rank: string }
const pct = (v: number) => Math.round(Math.min(100, Math.max(0, v)))
export function score(r: Run): Report {
  const elegance = pct(100 - (r.folds - 1 > 0 ? (r.folds - 1) * 6 : 0) - Math.max(0, r.gravities - 2) * 5 - r.grabs * 4
    - Math.max(0, r.time - 240) / 12 - Math.abs(r.jumpError) * 2)
  const subtlety = pct(100 - r.peakSuspicion * 0.9)
  const paradox = pct(r.paradox)
  const stability = pct(r.stability)
  const mean = (elegance + Math.max(subtlety, paradox) + stability) / 3
  const rank = mean > 82 ? 'Premier Prix' : mean > 66 ? 'Mention Très Bien' : mean > 48 ? 'Reçue' : 'Passable'
  return { elegance, subtlety, paradox, stability, time: r.time, suspicion: Math.round(r.suspicionMade), rank }
}
