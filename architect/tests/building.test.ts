import { expect, it } from 'vitest'
import { area, Chunk, designBlock, haussmann, insetPoly } from '../src/world/building'
import { FAR_BLOCKS, NEAR_BLOCKS } from '../src/game/layout'
const all = [...NEAR_BLOCKS, ...FAR_BLOCKS].flatMap((b, i) => designBlock(b, i + 1, true))
it('no two buildings share a recipe', () => {
  const keys = all.map(b => { const { seed: _s, poly, ...k } = b; return JSON.stringify([k, poly.map(p => p.map(v => v.toFixed(1)))]) }); expect(new Set(keys).size).toBe(all.length)
})
it('windings all face the street', () => { for (const b of all) expect(area(b.poly)).toBeLessThan(0) })
it('façade normals point out of the footprint', () => {
  const b = all[0], ch = new Chunk(); haussmann(ch, b, () => false)
  const cx = b.poly.reduce((a, p) => a + p[0], 0) / b.poly.length, cz = b.poly.reduce((a, p) => a + p[1], 0) / b.poly.length
  let out = 0, tot = 0; const s = ch.pane // glass only: every pane must look at the street
  for (let i = 0; i < s.p.length; i += 3) { if (Math.abs(s.n[i + 1]) > 0.9) continue; tot++; if (s.n[i] * (s.p[i] - cx) + s.n[i + 2] * (s.p[i + 2] - cz) > 0) out++ }
  expect(out / tot).toBeGreaterThan(0.9)
  expect(ch.stone.p.every(Number.isFinite)).toBe(true); expect(ch.inst.casement.m.length).toBeGreaterThan(16 * 20)
})
it('insets a square', () => { const q = insetPoly([[0, 0], [0, 10], [10, 10], [10, 0]], [1, 1, 1, 1]); expect(area(q)).toBeCloseTo(-64) })
