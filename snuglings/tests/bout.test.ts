import { describe, expect, it } from 'vitest';
import { MOVES } from '../src/data/moves';
import { BARKS, PASSING_TALK, RIVALS } from '../src/data/rivals';
import { SIGNATURES } from '../src/data/signatures';
import { REACTIONS, TELLS } from '../src/data/tells';
import { ZONES } from '../src/data/zones';
import { ANSWER_TO, answerRival, blowComing, closeTurn, createBattle, FEINT_CHANCE, FULL_SPARK, makeFighter, makeWild, nextFoe, openTurn, playerStrike, readOf, replaceFainted, SPARK_FOR, takeTurn, wildStrike, type BattleState, type Intent, type Reaction, type Timing } from '../src/systems/battleEngine';
import { answerMs, flairOf, foeFighter, noScore } from '../src/systems/bout';
import { seededRng, type Rng } from '../src/systems/rng';
import { timingAt } from '../src/components/BoutPrompts';
import type { MoveId } from '../src/types';
import { companion } from './helpers';

/** 0.5 lands every move, never crits and rolls the middle of the damage range */
const mid: Rng = () => 0.5;
const start = (level = 12): BattleState => createBattle(makeFighter(companion('emberkit', level)), makeWild('petalit', level), mid);
const aim = (s: BattleState, move: MoveId, shown?: Intent['shown']): BattleState => ({ ...s, intent: { move, read: readOf(move), shown: shown ?? readOf(move) } });
const find = (read: Intent['read']): MoveId => { const m = Object.values(MOVES).find((x) => readOf(x.id) === read && x.accuracy === 1) ?? Object.values(MOVES).find((x) => readOf(x.id) === read); if (!m) throw new Error(read); return m.id; };
const lost = (s: BattleState, r: Reaction | null) => s.player.hp - wildStrike(s, r, mid).state.player.hp;

describe('reading a blow', () => {
  it('every move reads as something, and all four kinds exist', () => { const kinds = new Set(Object.values(MOVES).map((m) => readOf(m.id))); expect([...kinds].sort()).toEqual(['heavy', 'quick', 'still', 'trick']); });
  it('the right answer always helps, and a wrong one costs nothing extra', () => {
    for (const read of ['quick', 'heavy', 'trick'] as const) {
      const s = aim(start(), find(read)); const plain = lost(s, null);
      for (const r of ['counter', 'dodge', 'brace'] as const) {
        const got = lost(s, r);
        if (ANSWER_TO[read] !== r) expect(got).toBe(plain); else if (plain > 0) expect(got).toBeLessThan(plain);
      }
    }
  });
  it('a dodge takes nothing, a counter hurts them back', () => {
    expect(lost(aim(start(), find('heavy')), 'dodge')).toBe(0);
    const s = aim(start(), find('quick')); expect(wildStrike(s, 'counter', mid).state.wild.hp).toBeLessThan(s.wild.hp); expect(wildStrike(s, null, mid).state.wild.hp).toBe(s.wild.hp);
  });
  it('a brace stops the nasty part as well', () => {
    const id = (Object.values(MOVES).find((m) => readOf(m.id) === 'trick' && m.effect?.kind === 'lower') ?? Object.values(MOVES).find((m) => readOf(m.id) === 'trick'))?.id ?? 'nuzzle-bump';
    const s = aim(start(), id); const p = wildStrike(s, 'brace', () => 0.01).state.player; expect(p.status).toBeNull(); expect(p.stages).toEqual(s.player.stages);
  });
  it('there is nothing to answer while it heals or sleeps', () => { const s = aim(start(), find('still')); expect(blowComing(s)).toBe(false); const e = wildStrike(s, 'dodge', mid).events; expect(e.some((x) => x.t === 'answer')).toBe(false); });
  it('does what it showed, unless it is one that bluffs', () => {
    const rng = seededRng(5); let bluffs = 0; let blows = 0; const n = 4000;
    for (let i = 0; i < n; i++) { const honest = createBattle(makeFighter(companion('emberkit', 20)), makeWild('starling', 20), rng).intent; expect(honest.shown).toBe(honest.read); expect(readOf(honest.move)).toBe(honest.read);
      const sly = createBattle(makeFighter(companion('emberkit', 20)), makeWild('starling', 20, { feints: true }), rng).intent; if (sly.read === 'still') expect(sly.shown).toBe('still'); else { blows++; if (sly.shown !== sly.read) bluffs++; } }
    expect(bluffs / blows).toBeGreaterThan(FEINT_CHANCE - 0.04); expect(bluffs / blows).toBeLessThan(FEINT_CHANCE + 0.04);
  });
});

describe('strikes and spark', () => {
  const hit = (s: BattleState, t: Timing) => s.wild.hp - playerStrike(s, { kind: 'move', move: 'nuzzle-bump' }, t, mid).state.wild.hp;
  it('better timing hits harder', () => { const s = aim(start(30), find('quick')); expect(hit(s, 'good')).toBeGreaterThan(hit(s, 'plain')); expect(hit(s, 'perfect')).toBeGreaterThan(hit(s, 'good')); });
  it('an opening is worth more', () => { expect(hit(aim(start(30), find('still')), 'plain')).toBeGreaterThan(hit(aim(start(30), find('quick')), 'plain')); });
  it('the tap window is fair and early taps never count as good', () => { expect(timingAt(0.74)).toBe('perfect'); expect(timingAt(0.6)).toBe('good'); expect(timingAt(0.3)).toBe('plain'); expect(timingAt(1)).toBe('plain'); });
  it('spark fills from good play, stops at full, and pays for one signature', () => {
    let s = aim(start(), find('heavy')); s = wildStrike(s, 'dodge', mid).state; expect(s.spark).toBe(SPARK_FOR.answer);
    s = playerStrike(s, { kind: 'move', move: 'nuzzle-bump' }, 'perfect', mid).state; expect(s.spark).toBe(SPARK_FOR.answer + SPARK_FOR.perfect);
    s = answerRival({ ...s, spark: 90 }, true).state; expect(s.spark).toBe(FULL_SPARK);
    const r = playerStrike(s, { kind: 'signature' }, 'plain', mid); expect(r.state.spark).toBe(0); expect(r.events.some((e) => e.t === 'signature')).toBe(true); expect(s.wild.hp - r.state.wild.hp).toBeGreaterThan(hit(s, 'perfect'));
  });
  it('a signature without spark is just a normal move', () => { const r = playerStrike(start(), { kind: 'signature' }, 'plain', mid); expect(r.events.some((e) => e.t === 'signature')).toBe(false); expect(r.events.some((e) => e.t === 'move')).toBe(true); });
  it('spark stays through a swap, a fall and a new rival', () => { const s = { ...start(), spark: 60 }; const f = makeFighter(companion('bubblit', 12)); expect(openTurn(s, { kind: 'switch', to: f }, mid).state.spark).toBe(60); expect(replaceFainted(s, f).spark).toBe(60); expect(nextFoe(s, makeWild('petalit', 5)).spark).toBe(60); });
});

describe('rivals', () => {
  it('the right reply rattles, the wrong one fires them up', () => { const s = start(); expect(answerRival(s, true).state.wild.stages.def).toBe(-1); expect(answerRival(s, false).state.wild.stages.atk).toBe(1); });
  it('a boss stands up once, and only a boss', () => {
    const boss = (b: boolean) => { const s = createBattle(makeFighter(companion('emberkit', 12)), makeWild('petalit', 12, { boss: b }), mid); return { ...s, wild: { ...s.wild, hp: Math.floor(s.wild.maxHp * 0.3) } }; };
    const once = closeTurn(boss(true), mid); expect(once.events.some((e) => e.t === 'stand')).toBe(true); expect(once.state.wild.stages.atk).toBe(1);
    expect(closeTurn(once.state, mid).events.some((e) => e.t === 'stand')).toBe(false); expect(closeTurn(boss(false), mid).events.some((e) => e.t === 'stand')).toBe(false);
  });
  it('only keepers bluff late and only the fifth has a boss', () => {
    const meadow = foeFighter('sunpetal-meadow', 4, RIVALS['sunpetal-meadow'][4]?.team ?? [], 0); expect(meadow?.feints).toBe(false);
    for (const z of ZONES) { const r = RIVALS[z.id]; r.forEach((x, rung) => x.team.forEach((_, i) => expect(foeFighter(z.id, rung, x.team, i)?.boss).toBe(rung === 4 && i === x.team.length - 1))); expect(foeFighter(z.id, null, r[0]?.team ?? [], 0)?.feints).toBe(false); }
  });
  it('everyone has something to say, short enough to fit, and every manner works on somebody', () => {
    const talks = [...Object.values(RIVALS).flat().map((r) => { expect(r.beaten.length).toBeLessThan(75); return r.talk; }), ...PASSING_TALK]; expect(talks).toHaveLength(28);
    for (const t of talks) { expect(t.ask.length).toBeLessThan(105); for (const line of [t.needle, t.charm]) { expect(line.length).toBeGreaterThan(3); expect(line.length).toBeLessThan(48); } for (const line of [t.won, t.lost]) expect(line.length).toBeLessThan(70); }
    const count = (m: string) => talks.filter((t) => t.works === m).length; for (const m of ['needle', 'charm', 'quiet']) expect(count(m)).toBeGreaterThanOrEqual(7);
    for (const lines of Object.values(BARKS)) for (const l of lines) expect(l.length).toBeLessThan(52);
    expect(Object.keys(SIGNATURES)).toHaveLength(8); for (const lines of Object.values(TELLS)) expect(lines.length).toBeGreaterThanOrEqual(3); expect(REACTIONS).toHaveLength(3);
  });
  it('time to answer shrinks with the ages, and new keepers get longest', () => { const ms = ZONES.map((z) => answerMs(z.id, 10)); expect([...ms].sort((a, b) => b - a)).toEqual(ms); expect(Math.min(...ms)).toBeGreaterThanOrEqual(2000); expect(answerMs('starlight-peaks', 0)).toBeGreaterThan(Math.max(...ms)); });
});

describe('the whole bout', () => {
  it('one turn at once equals the same turn played step by step', () => {
    for (let seed = 1; seed < 60; seed++) {
      const base = createBattle(makeFighter(companion('emberkit', 12)), makeWild('starling', 12), seededRng(seed)); const action = { kind: 'move', move: 'nuzzle-bump' } as const;
      const whole = takeTurn(base, action, seededRng(seed + 99), { timing: 'good', reaction: 'brace' });
      const rng = seededRng(seed + 99); const o = openTurn(base, action, rng); let s = o.state; const ev = [...o.events];
      for (const side of o.order) { const r = side === 'player' ? playerStrike(s, action, 'good', rng) : wildStrike(s, 'brace', rng); s = r.state; ev.push(...r.events); }
      const c = closeTurn(s, rng); expect(c.state).toEqual(whole.state); expect([...ev, ...c.events]).toEqual(whole.events);
    }
  });
  it('no step changes the state it was given', () => { const s = { ...aim(start(), find('quick')), spark: 100 }; const before = structuredClone(s); wildStrike(s, 'counter', mid); playerStrike(s, { kind: 'signature' }, 'perfect', mid); closeTurn(s, mid); answerRival(s, true); expect(s).toEqual(before); });
  it('hp and spark stay in range over many bouts', () => {
    const rng = seededRng(77); const T: Timing[] = ['plain', 'good', 'perfect']; const R: (Reaction | null)[] = ['counter', 'dodge', 'brace', null];
    for (let b = 0; b < 400; b++) { let s = createBattle(makeFighter(companion('bubblit', 15)), makeWild('starling', 15, { feints: true, boss: true }), rng); let n = 0;
      while (!s.over && n++ < 200) { s = takeTurn(s, s.spark >= 100 ? { kind: 'signature' } : { kind: 'move', move: 'nuzzle-bump' }, rng, { timing: T[Math.floor(rng() * 3)], reaction: R[Math.floor(rng() * 4)] }).state; for (const f of [s.player, s.wild]) { expect(f.hp).toBeGreaterThanOrEqual(0); expect(f.hp).toBeLessThanOrEqual(f.maxHp); } expect(s.spark).toBeGreaterThanOrEqual(0); expect(s.spark).toBeLessThanOrEqual(100); }
      expect(s.over).not.toBeNull(); }
  });
  it('winning well needs reading, timing and care', () => { expect(flairOf(noScore()).map((f) => f.done)).toEqual([false, false, true]); expect(flairOf({ answers: 5, right: 3, perfect: 2, signature: true, fallen: 1 }).map((f) => f.done)).toEqual([true, true, false]); });
});

describe('sleep and answers', () => {
  it('an answer is never spent on a rival that stays asleep, and one that wakes can still be met', () => {
    const drowsy = (turns: number) => { const s = aim(start(), find('heavy')); return { ...s, wild: { ...s.wild, status: { id: 'drowsy' as const, turns } } }; };
    expect(blowComing(drowsy(2))).toBe(false); expect(blowComing(drowsy(1))).toBe(true);
    const sleeps = wildStrike(drowsy(1), 'dodge', () => 0.1); expect(sleeps.events.map((e) => e.t)).toEqual(['asleep', 'cured']); expect(sleeps.state.spark).toBe(0);
    const wakes = wildStrike(drowsy(1), 'dodge', () => 0.9); expect(wakes.events.some((e) => e.t === 'dodged')).toBe(true); expect(wakes.state.player.hp).toBe(drowsy(1).player.hp);
  });
});
