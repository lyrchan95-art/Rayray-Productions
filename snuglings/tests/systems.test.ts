import { describe, expect, it } from 'vitest';
import { SPECIES_LIST } from '../src/data/companions';
import { MOVES } from '../src/data/moves';
import { ZONE_BY_ID } from '../src/data/zones';
import { availableMoves, createBattle, expectedDamage, makeFighter, makeWild, replaceFainted, takeTurn, type BattleState } from '../src/systems/battleEngine';
import { NEED_FLOOR, passTime, rest } from '../src/systems/care';
import { catchChance, throwOrb } from '../src/systems/catchRate';
import { explore, starlingChance } from '../src/systems/encounter';
import { pick, seededRng } from '../src/systems/rng';
import { canEvolve, maxHp } from '../src/systems/stats';
import { MAX_MULTIPLIER, STRONG, typeMultiplier, WEAK } from '../src/systems/typeChart';
import { addXp, MAX_LEVEL, xpToNext } from '../src/systems/xpCurve';
import { companion } from './helpers';

const HOUR = 3_600_000;

describe('care decay', () => {
  it('drifts down, never under the floor, and regenerates energy and health', () => {
    const c = companion('petalit', 5, { hunger: 60, happiness: 60, energy: 10, hp: 0 });
    const a = passTime(c, HOUR);
    expect(a.hunger).toBeCloseTo(53); expect(a.happiness).toBeCloseTo(55); expect(a.energy).toBeCloseTo(35); expect(a.hp).toBe(maxHp(c));
    expect(passTime({ ...c, hunger: 22 }, 8 * HOUR).hunger).toBe(NEED_FLOOR);
    expect(passTime({ ...c, hunger: 5 }, 8 * HOUR).hunger).toBe(5);
  });
  it('caps offline time at 8 hours and ignores a clock set back', () => {
    const c = companion('petalit', 5, { hunger: 100 });
    expect(passTime(c, 8 * HOUR).hunger).toBe(passTime(c, 9000 * HOUR).hunger);
    expect(passTime(c, -5 * HOUR)).toEqual(c);
  });
  it('rest always wakes a napping companion', () => { expect(rest(companion('petalit', 5, { hp: 0, energy: 0 })).hp).toBeGreaterThan(1); });
});

describe('type multipliers', () => {
  it('single, neutral and capped double', () => {
    expect(typeMultiplier('fire', ['grass'])).toBe(STRONG); expect(typeMultiplier('fire', ['water'])).toBe(WEAK);
    expect(typeMultiplier(null, ['water'])).toBe(1); expect(typeMultiplier('water', ['fire', 'earth'])).toBe(MAX_MULTIPLIER);
    expect(typeMultiplier('fire', ['grass', 'water'])).toBeCloseTo(STRONG * WEAK);
  });
});

describe('battle', () => {
  const start = (p = companion('emberkit', 5), lv = 5): BattleState => createBattle(makeFighter(p), makeWild('petalit', lv, false));
  it('faster companion acts first; a tie is a fair coin flip', () => {
    const s = start(); s.player.spd = 99; s.wild.spd = 1;
    expect(takeTurn(s, { kind: 'move', move: 'ember-puff' }, seededRng(1)).events[0]).toMatchObject({ t: 'move', side: 'player' });
    s.player.spd = 1; s.wild.spd = 99;
    expect(takeTurn(s, { kind: 'move', move: 'ember-puff' }, seededRng(1)).events[0]).toMatchObject({ side: 'wild' });
    s.player.spd = 50; s.wild.spd = 50; const rng = seededRng(3); let first = 0;
    for (let i = 0; i < 2000; i++) { const e = takeTurn(s, { kind: 'move', move: 'ember-puff' }, rng).events[0]; if (e && 'side' in e && e.side === 'player') first++; }
    expect(first / 2000).toBeGreaterThan(0.45); expect(first / 2000).toBeLessThan(0.55);
  });
  it('items and swaps go before the wild companion', () => {
    const s = start(); s.wild.spd = 999; s.player.hp = 5;
    expect(takeTurn(s, { kind: 'heal', pct: 0.5 }, seededRng(1)).events[0]?.t).toBe('heal');
    expect(takeTurn(s, { kind: 'switch', to: makeFighter(companion('bubblit', 5)) }, seededRng(1)).events[0]?.t).toBe('switch');
  });
  it('a fainted side never acts and the battle ends', () => {
    const s = start(); s.player.spd = 99; s.wild.hp = 1;
    const r = takeTurn(s, { kind: 'move', move: 'nuzzle-bump' }, seededRng(1));
    expect(r.state.over).toBe('won'); expect(r.events.some((e) => e.t === 'move' && e.side === 'wild')).toBe(false);
  });
  it('replacing a fainted companion continues the battle for free', () => {
    const s = start(); s.player.hp = 0; s.over = 'lost';
    const r = replaceFainted(s, makeFighter(companion('bubblit', 5)));
    expect(r.over).toBeNull(); expect(r.player.speciesId).toBe('bubblit');
  });
  it('cooldown moves rest for exactly the stated turns, then return', () => {
    const p = companion('emberkit', 16, { moves: ['hearth-burst', 'ember-puff'] });
    let s = createBattle(makeFighter(p), makeWild('elderoot', 40, false)); s.player.hp = s.player.maxHp = 9999;
    s = takeTurn(s, { kind: 'move', move: 'hearth-burst' }, seededRng(2)).state;
    for (let i = 0; i < 40 && s.player.status; i++) s = takeTurn(s, { kind: 'pass' }, seededRng(i)).state;
    s = createBattle(makeFighter(p), makeWild('bubble', 16, false)); s.wild.moves = ['nuzzle-bump']; s.player.hp = s.player.maxHp = s.wild.hp = s.wild.maxHp = 9999;
    s = takeTurn(s, { kind: 'move', move: 'hearth-burst' }, seededRng(2)).state; expect(availableMoves(s.player)).not.toContain('hearth-burst');
    s = takeTurn(s, { kind: 'move', move: 'ember-puff' }, seededRng(2)).state; expect(availableMoves(s.player)).not.toContain('hearth-burst');
    s = takeTurn(s, { kind: 'move', move: 'ember-puff' }, seededRng(2)).state; expect(availableMoves(s.player)).toContain('hearth-burst');
  });
  it('same-type and strong hits hurt more', () => {
    const s = start();
    expect(expectedDamage(s.player, s.wild, MOVES['ember-puff'])).toBeGreaterThan(expectedDamage(s.player, s.wild, MOVES['nuzzle-bump']));
  });
  it('2000 random battles across every pair always end, with hp in range', () => {
    const rng = seededRng(42);
    for (let i = 0; i < 2000; i++) {
      const lv = 1 + Math.floor(rng() * 40);
      let s = createBattle(makeFighter(companion(pick(rng, SPECIES_LIST).id, lv)), makeWild(pick(rng, SPECIES_LIST).id, lv, false));
      while (!s.over) {
        expect(s.turn).toBeLessThan(80);
        s = takeTurn(s, { kind: 'move', move: pick(rng, availableMoves(s.player)) }, rng).state;
        for (const f of [s.player, s.wild]) { expect(f.hp).toBeGreaterThanOrEqual(0); expect(f.hp).toBeLessThanOrEqual(f.maxHp); expect(Number.isInteger(f.hp)).toBe(true); }
      }
    }
  });
  it('does not mutate the state it was given', () => { const s = start(); const copy = structuredClone(s); takeTurn(s, { kind: 'move', move: 'ember-puff' }, seededRng(1)); expect(s).toEqual(copy); });
});

describe('catching', () => {
  const input = { speciesId: 'petalit' as const, hp: 50, maxHp: 100, orbMultiplier: 1, levelEdge: 0, failedThrows: 0, drowsy: false, firstEver: false };
  it('1000 throws land within 4 points of the formula', () => {
    for (const hp of [100, 60, 30]) for (const speciesId of ['petalit', 'shadowmoth', 'emberlord'] as const) {
      const chance = catchChance({ ...input, speciesId, hp }); const rng = seededRng(hp); let ok = 0;
      for (let i = 0; i < 1000; i++) if (throwOrb(chance, rng).caught) ok++;
      expect(Math.abs(ok / 1000 - chance)).toBeLessThan(0.04);
    }
  });
  it('lower health, better orbs and repeat throws always help; first throw is certain', () => {
    const b = catchChance({ ...input, speciesId: 'shadowmoth', hp: 100 });
    expect(catchChance({ ...input, speciesId: 'shadowmoth', hp: 20 })).toBeGreaterThan(b);
    expect(catchChance({ ...input, speciesId: 'shadowmoth', hp: 100, orbMultiplier: 2.4 })).toBeGreaterThan(b);
    expect(catchChance({ ...input, speciesId: 'shadowmoth', hp: 100, failedThrows: 1 })).toBeGreaterThan(b);
    expect(catchChance({ ...input, firstEver: true })).toBe(1);
  });
});

describe('levels and evolution', () => {
  it('evolves exactly at the listed level', () => { expect(canEvolve({ speciesId: 'emberkit', level: 7 })).toBe(false); expect(canEvolve({ speciesId: 'emberkit', level: 8 })).toBe(true); expect(canEvolve({ speciesId: 'emberlord', level: 40 })).toBe(false); expect(canEvolve({ speciesId: 'petalit', level: 40 })).toBe(false); });
  it('carries leftover xp over several levels and stops at the cap', () => {
    expect(addXp(1, 0, xpToNext(1) + xpToNext(2) + 3)).toEqual({ level: 3, xp: 3, levelsGained: 2 });
    expect(addXp(MAX_LEVEL - 1, 0, 1e9)).toEqual({ level: MAX_LEVEL, xp: 0, levelsGained: 1 });
  });
});

describe('encounters', () => {
  it('stay inside the zone band, and Starling is about 1% then always climbs', () => {
    const rng = seededRng(5); const zone = ZONE_BY_ID['ember-ridge']; let star = 0; const n = 20000;
    for (let i = 0; i < n; i++) { const r = explore({ zone, leadLevel: 30, sinceStarling: 0, leadTypes: ["fire"], met: [], totalExplores: 10, breeze: null }, rng); if (r.kind === 'encounter') { expect(r.level).toBeGreaterThanOrEqual(6); expect(r.level).toBeLessThanOrEqual(10); if (r.speciesId === 'starling') star++; } }
    expect(star / n).toBeGreaterThan(0.005); expect(star / n).toBeLessThan(0.013); expect(starlingChance(200)).toBeGreaterThan(0.08);
  });
});
