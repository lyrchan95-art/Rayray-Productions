import { describe, expect, it } from 'vitest';
import { STARTERS, SPECIES } from '../src/data/companions';
import { ZONE_BY_ID } from '../src/data/zones';
import { useGame } from '../src/store/gameStore';
import { createBattle, expectedDamage, makeFighter, makeWild, MAX_RHYTHM, rhythmAfter, takeTurn } from '../src/systems/battleEngine';
import { isNapping, moodOf, passTime } from '../src/systems/care';
import { nextGoal } from '../src/systems/nextGoal';
import { maxHp } from '../src/systems/stats';
import { explore } from '../src/systems/encounter';
import { seededRng } from '../src/systems/rng';
import { newSave, sanitize } from '../src/systems/save';
import { typeMultiplier } from '../src/systems/typeChart';
import { xpForBattle, xpForTraining } from '../src/systems/xpCurve';
import { MOVES } from '../src/data/moves';
import { companion } from './helpers';

describe('rhythm', () => {
  const start = () => { const s = createBattle(makeFighter(companion('emberkit', 5)), makeWild('petalit', 5, false)); s.player.hp = s.player.maxHp = s.wild.hp = s.wild.maxHp = 9999; s.wild.moves = ['nuzzle-bump']; return s; };
  it('builds on a different move each turn, stops at the cap, and resets on a repeat', () => {
    let s = start(); const rng = seededRng(1); const seen: number[] = [];
    for (const move of ['nuzzle-bump', 'ember-puff', 'nuzzle-bump', 'ember-puff', 'nuzzle-bump', 'nuzzle-bump'] as const) { s = takeTurn(s, { kind: 'move', move }, rng).state; seen.push(s.player.rhythm); }
    expect(seen).toEqual([0, 1, 2, MAX_RHYTHM, MAX_RHYTHM, 0]);
  });
  it('adds 20% damage per step and never helps the wild companion', () => {
    const s = start(); const base = expectedDamage(s.player, s.wild, MOVES['nuzzle-bump']);
    s.player.lastMove = 'ember-puff';
    expect(expectedDamage(s.player, s.wild, MOVES['nuzzle-bump']) / base).toBeCloseTo(1.2);
    s.wild.lastMove = 'leaf-flick';
    expect(rhythmAfter(s.wild, 'nuzzle-bump')).toBe(0);
  });
});

describe('first trip', () => {
  it('never opens with a wild friend that shrugs off the starter', () => {
    for (const id of STARTERS) {
      const r = explore({ zone: ZONE_BY_ID['sunpetal-meadow'], leadLevel: 3, leadTypes: SPECIES[id].types, met: [], sinceStarling: 0, totalExplores: 0, breeze: null }, seededRng(2));
      if (r.kind !== 'encounter') throw new Error('expected an encounter');
      for (const t of SPECIES[id].types) expect(typeMultiplier(t, SPECIES[r.speciesId].types)).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('training', () => {
  it('is always slower than battling', () => { for (let l = 1; l <= 40; l++) expect(xpForTraining(l, 1)).toBeLessThan(xpForBattle(l) * 0.5); });
});

describe('room keepsakes', () => {
  it('cost coins once, need their zone, and survive a save', () => {
    useGame.setState(newSave(Date.now())); useGame.getState().adoptStarter('emberkit', 'T'); useGame.setState({ coins: 500 });
    expect(useGame.getState().buyDecor('sunflower-jug')).toEqual({ ok: true });
    expect(useGame.getState().coins).toBe(350);
    expect(useGame.getState().buyDecor('sunflower-jug').ok).toBe(false);
    expect(useGame.getState().buyDecor('warm-kiln').ok).toBe(false);
    const { decor, companions, party, started } = useGame.getState();
    expect(sanitize({ started, companions, party, decor: [...decor, 'sunflower-jug', 'bogus'] }, Date.now()).decor).toEqual(['sunflower-jug']);
    expect(sanitize({ started, companions, party }, Date.now()).decor).toEqual([]);
  });
});

describe('naps and health', () => {
  it('nobody wakes from a nap at 1 health: minutes of 20-second ticks keep them asleep, an hour heals them', () => {
    let c = companion('sproutle', 6, { hp: 0 });
    for (let i = 0; i < 90; i++) c = passTime(c, 20_000);
    expect(isNapping(c)).toBe(true);
    for (let i = 0; i < 95; i++) c = passTime(c, 20_000);
    expect(c.hp).toBe(maxHp(c));
  });
  it('a worn-out lead looks sleepy and Home suggests a rest', () => {
    const c = companion('sproutle', 6, { hp: 3 });
    expect(moodOf(c)).toBe('sleepy');
    const s = { ...newSave(0), started: true, companions: { [c.uid]: c }, party: [c.uid] };
    s.counters = { ...s.counters, feed: 1, explore: 3, catch: 1 };
    expect(nextGoal(s, 3).action).toBe('rest');
  });
});

describe('sparkling friends', () => {
  it('hang on at 1 health once, then can be tuckered out', () => {
    let s = createBattle(makeFighter(companion('emberlord', 30)), makeWild('petalit', 3, true)); const rng = seededRng(4);
    const first = takeTurn(s, { kind: 'move', move: 'nuzzle-bump' }, rng); s = first.state;
    expect(s.over).toBeNull(); expect(s.wild.hp).toBeGreaterThan(0); expect(first.events.some((e) => e.t === 'hangOn')).toBe(true);
    expect(takeTurn(s, { kind: 'move', move: 'nuzzle-bump' }, rng).state.over).toBe('won');
  });
});

describe('the first five trips', () => {
  it('bring new faces and nobody who is strong against the starter', () => {
    for (const id of STARTERS) for (let seed = 0; seed < 60; seed++) for (let trip = 1; trip < 5; trip++) {
      const r = explore({ zone: ZONE_BY_ID['sunpetal-meadow'], leadLevel: 4, leadTypes: SPECIES[id].types, met: ['petalit'], sinceStarling: 0, totalExplores: trip, breeze: 'emberbee' }, seededRng(seed * 7 + trip));
      if (r.kind === 'encounter' && r.speciesId !== 'starling') { expect(r.speciesId).not.toBe('petalit'); for (const t of SPECIES[r.speciesId].types) expect(typeMultiplier(t, SPECIES[id].types)).toBeLessThanOrEqual(1); }
    }
  });
});
