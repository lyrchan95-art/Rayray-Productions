import { describe, expect, it } from 'vitest'
import { bellTime, bellsRung, COST, ESCAPE_TIME, judgeJump, moodOf, relax, score } from '../src/game/rules'
import { cafeOf, CAFES, DEFAULT_PLAN, escapeDistance, FAR_BLOCKS, NEAR_BLOCKS, snap, STAIR_SLOTS, stairOf } from '../src/game/layout'
import { useGame } from '../src/game/store'

describe('the meters', () => {
  it('orders the three routes by noise', () => {
    expect(COST.mirror.suspicion).toBeLessThan(COST.stair.suspicion)
    expect(COST.stair.suspicion).toBeLessThan(COST.fold.suspicion)
  })
  it('walks through all four moods', () => expect([0, 30, 55, 90].map(s => moodOf(s, 0))).toEqual(['normal', 'aware', 'suspicious', 'hostile']))
  it('never relaxes below its floor', () => {
    expect(relax(50, 80, false, 999, 1)).toBe(36)
    expect(relax(31, 31, true, 999, 1)).toBe(30)
    expect(relax(10, 80, false, 1, 1)).toBe(10)
  })
})
describe('the twelfth bell', () => {
  it('rings twelve times inside the escape', () => { expect(bellsRung(0)).toBe(0); expect(bellsRung(bellTime(1))).toBe(1); expect(bellsRung(ESCAPE_TIME)).toBe(12) })
  it('judges the jump', () => { expect(judgeJump(10)).toBe('early'); expect(judgeJump(bellTime(12))).toBe('perfect'); expect(judgeJump(ESCAPE_TIME + 1)).toBe('late') })
})
describe('the plan', () => {
  it('snaps any drag to a solvable place', () => {
    for (let i = 0; i < 400; i++) {
      const x = Math.sin(i * 7.1) * 120, z = Math.cos(i * 3.3) * 120
      const p = structuredClone(DEFAULT_PLAN)
      p.vault = snap('vault', x, z, 0, p); p.stair = snap('stair', z, x, 0, p)
      expect(CAFES).toContain(cafeOf(p)); expect(STAIR_SLOTS).toContain(stairOf(p))
      expect(p.vault.x === p.stair.x && p.vault.z === p.stair.z).toBe(false)
      expect(Math.abs(snap('bridge', x, z, 0, p).x)).toBeLessThanOrEqual(32)
      expect(Math.abs(snap('mirrors', x, z, 0, p).x)).toBe(32.5)
    }
  })
  it('lets every café reach the bridge before the bell', () => {
    for (const c of CAFES) for (const bx of [-32, 0, 32])
      expect(escapeDistance({ ...DEFAULT_PLAN, vault: { x: c.x, z: c.z, rot: 0 }, bridge: { x: bx, z: -15, rot: 0 } }) / 4).toBeLessThan(bellTime(12))
  })
  it('never leaves the stair where the archive moved in', () => {
    const g = useGame.getState(); g.movePiece('stair', -12, 22); g.movePiece('vault', -12, 34); g.rotatePiece('vault')
    const p = useGame.getState().plan; expect(`${p.stair.x},${p.stair.z}`).not.toBe(`${p.vault.x},${p.vault.z}`)
  })
})
it('blocks do not overlap within a sheet', () => {
  for (const L of [NEAR_BLOCKS, FAR_BLOCKS]) L.forEach((a, i) => L.forEach((b, j) => {
    if (i < j) expect(a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1).toBe(false)
  }))
})
it('scores a quiet run as subtle and a loud one as paradoxical', () => {
  const base = { time: 150, suspicionMade: 20, peakSuspicion: 15, stability: 85, paradox: 26, folds: 0, gravities: 1, grabs: 0, route: 'mirror' as const, jumpError: 0 }
  const loud = { ...base, peakSuspicion: 90, paradox: 80, folds: 1, stability: 40 }
  expect(score(base).subtlety).toBeGreaterThan(score(loud).subtlety); expect(score(loud).paradox).toBeGreaterThan(score(base).paradox)
})
