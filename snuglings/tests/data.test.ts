import { rank } from '../src/assets';
import { describe, expect, it } from 'vitest';
import { SPECIES, SPECIES_LIST, STARTERS } from '../src/data/companions';
import { DAILY_GIFTS } from '../src/data/goals';
import { ITEM_LIST } from '../src/data/items';
import { MOVE_LIST, MOVES } from '../src/data/moves';
import { STARLING, ZONES } from '../src/data/zones';
import { nextForm } from '../src/systems/combine';
import type { SpeciesId } from '../src/types';
import { questsFor, breezeFor } from '../src/systems/daily';
import { defaultMoves, statsAt } from '../src/systems/stats';
import { TYPES, strongAgainst, weakAgainst } from '../src/systems/typeChart';
import { MAX_LEVEL, xpForBattle, xpToNext } from '../src/systems/xpCurve';

describe('data model: impossible states', () => {
  it('has the counts in the brief', () => {
    expect(SPECIES_LIST).toHaveLength(39); expect(MOVE_LIST).toHaveLength(30); expect(ZONES).toHaveLength(5); expect(ITEM_LIST).toHaveLength(18); expect(TYPES).toHaveLength(8);
    expect(new Set(SPECIES_LIST.map((s) => s.id)).size).toBe(39); expect(new Set(MOVE_LIST.map((s) => s.id)).size).toBe(30);
  });
  it('every species can be obtained, so the book can reach 100%', () => {
    const got = new Set<string>([STARLING, ...ZONES.flatMap((z) => z.wild.map((w) => w.species))]);
    for (let i = 0; i < 3; i++) for (const id of [...got]) { const e = nextForm(id as SpeciesId); if (e) got.add(e); }
    expect([...got].sort()).toEqual(SPECIES_LIST.map((s) => s.id).sort());
  });
  it('every companion at every level has a usable move and no more than four', () => {
    for (const s of SPECIES_LIST) for (let l = 1; l <= MAX_LEVEL; l++) {
      const m = defaultMoves(s.id, l);
      expect(m.length).toBeGreaterThan(0); expect(m.length).toBeLessThanOrEqual(4); expect(new Set(m).size).toBe(m.length);
      expect(m.some((x) => MOVES[x].cooldown === 0 && MOVES[x].power > 0)).toBe(true);
    }
  });
  it('every move is taught to someone', () => {
    const taught = new Set(SPECIES_LIST.flatMap((s) => s.learnset.map((l) => l.move)));
    expect(MOVE_LIST.filter((m) => !taught.has(m.id)).map((m) => m.id)).toEqual([]);
  });
  it('evolution never lowers a stat and first happens at Lv 8-10', () => {
    for (const s of SPECIES_LIST) if (s.evolvesTo) {
      const a = statsAt(s.id, s.evolvesTo.level); const b = statsAt(s.evolvesTo.species, s.evolvesTo.level);
      expect(b.hp).toBeGreaterThan(a.hp); expect(b.atk).toBeGreaterThan(a.atk); expect(b.def).toBeGreaterThan(a.def); expect(b.spd).toBeGreaterThan(a.spd);
      if (s.stage === 1) { expect(s.evolvesTo.level).toBeGreaterThanOrEqual(8); expect(s.evolvesTo.level).toBeLessThanOrEqual(10); }
    }
    expect(STARTERS.every((s) => SPECIES[s].evolvesTo)).toBe(true);
  });
  it('type chart: every type has two strengths, two weaknesses and no contradiction', () => {
    for (const t of TYPES) { expect(strongAgainst(t)).toHaveLength(2); expect(weakAgainst(t)).toHaveLength(2); expect(strongAgainst(t).some((x) => weakAgainst(t).includes(x))).toBe(false); }
    for (const t of TYPES) expect(TYPES.some((a) => strongAgainst(a).includes(t))).toBe(true);
  });
  it('zones join up with no level gap, and each can be levelled out of', () => {
    ZONES.forEach((z, i) => { const p = ZONES[i - 1]; if (p) { expect(z.unlockLevel).toBe(p.maxLevel + 1); } });
    for (const z of ZONES) if (z.maxLevel < 20) for (let l = z.minLevel; l <= z.maxLevel; l++) expect(xpToNext(l) / xpForBattle(l)).toBeLessThanOrEqual(5);
  });
  it('early game never asks for more than 5 battles per level', () => { for (let l = 1; l <= 20; l++) expect(xpToNext(l) / xpForBattle(l)).toBeLessThanOrEqual(5); });
  it('everything for sale has a sane price', () => { for (const i of ITEM_LIST) { expect(i.priceCoins !== null || i.priceGems !== null).toBe(true); expect(i.priceCoins ?? 1).toBeGreaterThan(0); expect(i.priceGems ?? 1).toBeGreaterThan(0); } });
  it('daily picks are always three different, possible quests and a reachable breeze', () => {
    for (let d = 1; d <= 400; d++) { const q = questsFor(`day-${d}`, 3); expect(new Set(q.map((x) => x.id)).size).toBe(3); expect(new Set(q.map((x) => x.counter)).size).toBe(3); expect(q.every((x) => x.minLevel <= 3)).toBe(true); expect(breezeFor(`day-${d}`, 3).zoneId).toBe('sunpetal-meadow'); }
    expect(DAILY_GIFTS).toHaveLength(7);
  });
});

describe('replacing art', () => {
  it('lets a dropped-in PNG win over the WebP and the SVG', () => {
    expect(['a.png', 'a.svg', 'a.webp'].sort((a, b) => rank(a) - rank(b))).toEqual(['a.svg', 'a.webp', 'a.png']);
  });
});
