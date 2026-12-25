import { beforeEach, describe, expect, it } from 'vitest';
import { SPECIES, SPECIES_LIST } from '../src/data/companions';
import { useGame } from '../src/store/gameStore';
import { combined, nextForm, partnersFor, powerOf, readyPairs } from '../src/systems/combine';
import { sanitize } from '../src/systems/save';
import { maxHp, statsAt } from '../src/systems/stats';
import { trainedPoints, trainingRoom } from '../src/systems/training';
import { MAX_LEVEL } from '../src/systems/xpCurve';
import type { Companion } from '../src/types';
import { companion } from './helpers';

const g = () => useGame.getState();
const put = (party: Companion[], den: Companion[] = []) => useGame.setState({ companions: Object.fromEntries([...party, ...den].map((c) => [c.uid, c])), party: party.map((c) => c.uid), den: den.map((c) => c.uid) });
const pet = (uid: string, level = 3, over: Partial<Companion> = {}) => companion('petalit', level, { uid, nickname: 'Petalit', ...over });
beforeEach(() => { g().reset(); g().adoptStarter('emberkit', 'Toast'); });

describe('combining two of a kind', () => {
  it('every companion that is not a final form becomes something stronger at every level', () => {
    for (const s of SPECIES_LIST) {
      const to = nextForm(s.id);
      if (!to) { expect(s.stage).toBeGreaterThan(1); continue; }
      for (let l = 1; l <= MAX_LEVEL; l++) {
        const a = companion(s.id, l, { uid: 'a' }); const next = combined(a, { ...a, uid: 'b' });
        expect(next?.speciesId).toBe(to); if (!next) continue;
        const x = statsAt(s.id, l); const y = statsAt(to, l);
        expect(y.hp).toBeGreaterThan(x.hp); expect(y.atk).toBeGreaterThan(x.atk); expect(y.def).toBeGreaterThan(x.def); expect(y.spd).toBeGreaterThan(x.spd);
        expect(powerOf(next)).toBeGreaterThan(powerOf(a) * 1.08); expect(next.hp).toBe(maxHp(next));
      }
    }
  });
  it('keeps the name, the higher level, the best drills within the limits, and the sparkle', () => {
    const a = pet('a', 4, { nickname: 'Biscuit', training: { atk: 4, def: 0, spd: 0 } }); const b = pet('b', 9, { xp: 7, shiny: true, training: { atk: 1, def: 8, spd: 0 } });
    const c = combined(a, b); if (!c) throw new Error('no result');
    expect(c).toMatchObject({ uid: 'a', nickname: 'Biscuit', speciesId: 'thornhare', level: 9, xp: 7, shiny: true });
    expect(c.training).toEqual({ atk: 1, def: 8, spd: 0 }); expect(trainedPoints(c.training)).toBeLessThanOrEqual(trainingRoom(9));
    expect(c.moves.length).toBeLessThanOrEqual(4); expect(new Set(c.moves).size).toBe(c.moves.length);
    expect(combined(pet('a'), pet('b'))?.nickname).toBe('Thornhare');
  });
  it('refuses itself, a different kind, a final form and anyone who is not here', () => {
    const a = pet('a'); expect(combined(a, a)).toBeNull(); expect(combined(a, companion('sparkit', 3, { uid: 'b' }))).toBeNull();
    expect(combined(companion('thornhare', 3, { uid: 'a' }), companion('thornhare', 3, { uid: 'b' }))).toBeNull(); expect(combined(companion('emberlord', 20, { uid: 'a' }), companion('emberlord', 20, { uid: 'b' }))).toBeNull();
    put([a]); expect(g().combine('a', 'a')).toBeNull(); expect(g().combine('a', 'zz')).toBeNull(); expect(Object.keys(g().companions)).toEqual(['a']);
  });
  it('always leaves someone in the party and nobody in two places', () => {
    const cases: [Companion[], Companion[], string, string, string[], string[]][] = [
      [[pet('a'), pet('b')], [], 'a', 'b', ['a'], []],
      [[pet('b')], [pet('a')], 'a', 'b', ['a'], []],
      [[pet('a')], [pet('b')], 'a', 'b', ['a'], []],
      [[companion('emberkit', 3, { uid: 'e' }), pet('b')], [pet('a')], 'a', 'b', ['e', 'a'], []],
      [[companion('emberkit', 3, { uid: 'e' })], [pet('a'), pet('b')], 'b', 'a', ['e'], ['b']],
    ];
    for (const [party, den, keep, other, p, d] of cases) { put(party, den); expect(g().combine(keep, other)).toBe('thornhare'); expect(g().party).toEqual(p); expect(g().den).toEqual(d); expect(Object.keys(g().companions).sort()).toEqual([...p, ...d].sort()); }
  });
  it('fills the book, counts once, and survives a save', () => {
    put([pet('a'), pet('b')]); g().combine('a', 'b');
    expect(g().book.thornhare?.caught).toBe(1); expect(g().counters.combine).toBe(1); expect(g().counters.evolve).toBe(1); expect(g().quests.progress.combine).toBe(1);
    expect(g().importSave(g().exportSave()).ok).toBe(true); expect(g().companions.a?.speciesId).toBe('thornhare'); expect(g().counters.combine).toBe(1);
  });
  it('offers the least raised partner first and one entry per kind', () => {
    put([pet('a', 5), pet('b', 9, { nickname: 'Biscuit' }), pet('d', 4)], [companion('sparkit', 3, { uid: 's' })]);
    expect(partnersFor(g().companions, 'a').map((c) => c.uid)).toEqual(['d', 'b']); expect(readyPairs(g().companions).map((c) => c.uid)).toEqual(['b']);
  });
  it('the three families also combine early, then still grow by level', () => {
    put([companion('emberkit', 4, { uid: 'a' }), companion('emberkit', 3, { uid: 'b' })]); expect(g().combine('a', 'b')).toBe('emberlynx'); expect(g().evolve('a')).toBeNull();
    const a = g().companions.a; if (!a) throw new Error('gone'); put([{ ...a, level: 18 }]); expect(g().evolve('a')).toBe('emberlord');
  });
  it('a save from before combining still loads', () => {
    const old: Record<string, unknown> = JSON.parse(JSON.stringify(g())); const counters = { ...g().counters } as Record<string, number>; delete counters.combine;
    expect(sanitize({ ...old, counters }, Date.now()).counters.combine).toBe(0); expect(SPECIES.petalit.combinesTo).toBe('thornhare');
  });
});
