import { MOVES } from '../data/moves';
import { SPECIES } from '../data/companions';
import { SIGNATURES } from '../data/signatures';
import type { Companion, Move, MoveId, SpeciesId, StatId, StatusId, TypeId } from '../types';
import { clamp, pick, type Rng } from './rng';
import { defaultMoves, statsAt } from './stats';
import { statsOf } from './training';
import { typeMultiplier } from './typeChart';

/** 'wild' is the other side of the ring: a rival's companion. */
export type Side = 'player' | 'wild';

export interface Fighter {
  uid: string;
  speciesId: SpeciesId;
  name: string;
  level: number;
  types: readonly TypeId[];
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  moves: MoveId[];
  shiny: boolean;
  /** all three needs at 70+: a small attack bonus */
  cozy: boolean;
  stages: Record<StatId, number>;
  status: { id: StatusId; turns: number } | null;
  cooldowns: Partial<Record<MoveId, number>>;
  lastMove: MoveId | null;
  /** different moves in a row. Only your side keeps rhythm, so its bonus is always yours. */
  rhythm: number;
  keepsRhythm: boolean;
  /** shows one thing and does another, some of the time */
  feints: boolean;
  /** the last companion of an age's fifth rival fights harder once it is nearly beaten */
  boss: boolean;
  stood: boolean;
}

/** What a coming blow looks like. "Still" is no blow at all: it is healing or bracing, and open to you. */
export type Read = 'quick' | 'heavy' | 'trick' | 'still';
export type Reaction = 'counter' | 'dodge' | 'brace';
export type Timing = 'plain' | 'good' | 'perfect';
/** The rival decides before you do, and it shows. `shown` differs from `read` when it is bluffing. */
export interface Intent { move: MoveId; read: Read; shown: Read }

export interface BattleState { player: Fighter; wild: Fighter; turn: number; over: 'won' | 'lost' | null; intent: Intent; /** 0 to 100. Full lets your side use its signature. Shared by the whole party. */ spark: number }
export interface Step { state: BattleState; events: BattleEvent[] }

export type BattleAction =
  | { kind: 'move'; move: MoveId }
  | { kind: 'signature' }
  | { kind: 'heal'; pct: number }
  | { kind: 'boost'; stat: StatId; stages: number }
  | { kind: 'switch'; to: Fighter };

export type BattleEvent =
  | { t: 'move'; side: Side; move: MoveId; rhythm: number; timing: Timing }
  | { t: 'signature'; name: string; type: TypeId }
  | { t: 'answer'; reaction: Reaction; right: boolean }
  | { t: 'dodged'; side: Side }
  | { t: 'spark'; value: number }
  | { t: 'stand' }
  | { t: 'miss'; side: Side }
  | { t: 'hit'; side: Side; amount: number; multiplier: number; crit: boolean; hp: number; type: TypeId | null; counter?: true }
  | { t: 'heal'; side: Side; amount: number; hp: number }
  | { t: 'stage'; side: Side; stat: StatId; delta: number }
  | { t: 'status'; side: Side; status: StatusId }
  | { t: 'asleep'; side: Side }
  | { t: 'toast'; side: Side; amount: number; hp: number }
  | { t: 'cured'; side: Side; status: StatusId }
  | { t: 'switch'; to: Fighter }
  | { t: 'faint'; side: Side };

export const SAME_TYPE_BONUS = 1.15;
export const DAMAGE_SCALE = 1.05;
export const CRIT_CHANCE = 0.1;
export const CRIT_MULT = 1.5;
export const COZY_ATTACK = 1.1;
export const MAX_STAGE = 3;
export const STAGE_STEP = 0.2;
/** turns after which both sides hit harder, so a stall always ends */
export const TIRED_TURN = 12;
/** each different move in a row adds this much damage; repeating a move starts over */
export const RHYTHM_STEP = 0.2;
export const MAX_RHYTHM = 3;
export const WILD_SMART_CHANCE = 0.5;
/** Rivals are sturdier and hit harder than their stats, because you can answer their blows and they cannot answer yours. */
export const WILD_ATTACK = 1.5;
export const WILD_HEALTH = 1.6;

export const ANSWER_TO: Record<Exclude<Read, 'still'>, Reaction> = { quick: 'counter', heavy: 'dodge', trick: 'brace' };
export const TIMING_BONUS: Record<Timing, number> = { plain: 1, good: 1.1, perfect: 1.25 };
/** extra damage while the rival is healing or bracing */
export const OPENING_BONUS = 1.25;
/** what still gets through a right counter or brace. A right dodge lets nothing through. */
export const RIGHT_SHIELD = 0.4;
/** share of the full blow a counter sends back */
export const COUNTER_SHARE = 0.4;
export const FULL_SPARK = 100;
export const SPARK_FOR: Record<Timing | 'answer' | 'talk', number> = { plain: 8, good: 14, perfect: 22, answer: 24, talk: 35 };
export const SIGNATURE_POWER = 96;
export const FEINT_CHANCE = 0.25;
export const STAND_AT = 0.35;

export function makeFighter(c: Pick<Companion, 'uid' | 'speciesId' | 'nickname' | 'level' | 'hp' | 'moves' | 'training' | 'shiny' | 'hunger' | 'happiness' | 'energy'>): Fighter {
  const st = statsOf(c);
  return {
    uid: c.uid, speciesId: c.speciesId, name: c.nickname, level: c.level, types: SPECIES[c.speciesId].types,
    hp: clamp(Math.round(c.hp), 0, st.hp), maxHp: st.hp, atk: st.atk, def: st.def, spd: st.spd,
    moves: [...c.moves], shiny: c.shiny, cozy: c.hunger >= 70 && c.happiness >= 70 && c.energy >= 40,
    stages: { atk: 0, def: 0, spd: 0 }, status: null, cooldowns: {}, lastMove: null, rhythm: 0, keepsRhythm: true, feints: false, boss: false, stood: false,
  };
}

export function makeWild(speciesId: SpeciesId, level: number, how: { feints?: boolean; boss?: boolean } = {}): Fighter {
  const st = statsAt(speciesId, level);
  return {
    uid: 'wild', speciesId, name: SPECIES[speciesId].name, level, types: SPECIES[speciesId].types,
    hp: Math.round(st.hp * WILD_HEALTH), maxHp: Math.round(st.hp * WILD_HEALTH), atk: Math.round(st.atk * WILD_ATTACK * 10) / 10, def: st.def, spd: st.spd,
    moves: defaultMoves(speciesId, level), shiny: false, cozy: false,
    stages: { atk: 0, def: 0, spd: 0 }, status: null, cooldowns: {}, lastMove: null, rhythm: 0, keepsRhythm: false, feints: how.feints ?? false, boss: how.boss ?? false, stood: false,
  };
}

/** How a move looks when it is coming. */
export function readOf(id: MoveId): Read {
  const m = MOVES[id];
  if (m.power === 0) return m.effect?.kind === 'status' ? 'trick' : 'still';
  if (m.power >= 60) return 'heavy';
  return m.effect?.kind === 'status' || m.effect?.kind === 'lower' || m.effect?.kind === 'drain' ? 'trick' : 'quick';
}

function intend(wild: Fighter, player: Fighter, rng: Rng): Intent {
  const move = wildMove(wild, player, rng);
  const read = readOf(move);
  const bluff = wild.feints && read !== 'still' && rng() < FEINT_CHANCE;
  return { move, read, shown: bluff ? pick(rng, (['quick', 'heavy', 'trick'] as const).filter((r) => r !== read)) : read };
}

export const createBattle = (player: Fighter, wild: Fighter, rng: Rng = Math.random): BattleState => ({ player, wild, turn: 1, over: null, intent: intend(wild, player, rng), spark: 0 });

export const stageMultiplier = (stage: number): number => (stage >= 0 ? 1 + STAGE_STEP * stage : 1 / (1 - STAGE_STEP * stage));
const stat = (f: Fighter, s: StatId): number => f[s] * stageMultiplier(f.stages[s]);

export const availableMoves = (f: Fighter): MoveId[] => f.moves.filter((m) => (f.cooldowns[m] ?? 0) <= 0);

/** The rhythm a fighter would have after using this move. */
export const rhythmAfter = (f: Fighter, id: MoveId | null): number => (id === null ? 0 : !f.keepsRhythm || f.lastMove === null || f.lastMove === id ? 0 : Math.min(MAX_RHYTHM, f.rhythm + 1));

/** Average damage, before luck. */
export function expectedDamage(a: Fighter, d: Fighter, move: Pick<Move, 'power' | 'type'> & { id: MoveId | null }, turn = 1): number {
  if (move.power === 0) return 0;
  const atk = stat(a, 'atk');
  const def = stat(d, 'def');
  const same = move.type !== null && a.types.includes(move.type) ? SAME_TYPE_BONUS : 1;
  const tired = 1 + 0.15 * Math.max(0, turn - TIRED_TURN);
  return (move.power / 40) * atk * (atk / (atk + def)) * DAMAGE_SCALE * same * typeMultiplier(move.type, d.types) * (a.cozy ? COZY_ATTACK : 1) * tired * (1 + RHYTHM_STEP * rhythmAfter(a, move.id));
}

/** Best sensible move. Shared by the wild AI, the balance simulations and the "nice pick" hint. */
export function bestMove(a: Fighter, d: Fighter): MoveId {
  let best: MoveId | null = null;
  let bestScore = -1;
  for (const id of availableMoves(a)) {
    const mv = MOVES[id];
    let score = Math.min(expectedDamage(a, d, mv), d.hp) * mv.accuracy;
    if (mv.effect?.kind === 'heal') score = a.hp / a.maxHp < 0.45 ? a.maxHp * 0.3 : 0;
    if (mv.effect?.kind === 'drain') score *= a.hp < a.maxHp ? 1.3 : 1;
    if (mv.effect?.kind === 'status' && d.status === null) score += d.maxHp * 0.09 * mv.effect.chance * mv.accuracy;
    if (mv.effect?.kind === 'boost' && mv.power === 0) score = a.stages[mv.effect.stat] === 0 && d.hp / d.maxHp > 0.7 ? a.maxHp * 0.12 : 0;
    if (score > bestScore) { bestScore = score; best = id; }
  }
  return best ?? 'nuzzle-bump';
}

export function wildMove(wild: Fighter, player: Fighter, rng: Rng): MoveId {
  const options = availableMoves(wild);
  if (options.length === 0) return 'nuzzle-bump';
  return rng() < WILD_SMART_CHANCE ? bestMove(wild, player) : pick(rng, options);
}

/** The big one. It is not a move you learn: it comes from what your companion is made of. */
type Blow = Omit<Move, 'id'> & { id: MoveId | null };
const signatureOf = (f: Fighter): Blow => { const type = f.types[0] ?? 'light'; return { id: null, name: SIGNATURES[type].name, type, power: SIGNATURE_POWER, accuracy: 1, cooldown: 0, description: '' }; };

const copy = (s: BattleState): BattleState => ({ ...s, player: clone(s.player), wild: clone(s.wild), intent: { ...s.intent } });
const clone = (f: Fighter): Fighter => ({ ...f, stages: { ...f.stages }, status: f.status ? { ...f.status } : null, cooldowns: { ...f.cooldowns }, moves: [...f.moves] });

function shiftStage(f: Fighter, side: Side, statId: StatId, delta: number, events: BattleEvent[]): void {
  const before = f.stages[statId];
  f.stages[statId] = clamp(before + delta, -MAX_STAGE, MAX_STAGE);
  events.push({ t: 'stage', side, stat: statId, delta: f.stages[statId] - before });
}

/** Always sleeps the first turn, then may wake early. */
function sleeps(a: Fighter, side: Side, rng: Rng, events: BattleEvent[]): boolean {
  if (a.status?.id !== 'drowsy') return false;
  a.status.turns -= 1;
  const wakes = a.status.turns <= 0;
  if (wakes) a.status = null;
  const asleep = !wakes || rng() < 0.5;
  if (asleep) events.push({ t: 'asleep', side });
  if (wakes) events.push({ t: 'cured', side, status: 'drowsy' });
  return asleep;
}

/** Returns false when the companion slept through it. */
function performMove(a: Fighter, aSide: Side, d: Fighter, dSide: Side, mv: Blow, how: { turn: number; bonus: number; timing: Timing; shield: number }, rng: Rng, events: BattleEvent[]): boolean {
  if (sleeps(a, aSide, rng, events)) return false;
  const { id } = mv;
  // A signature stands outside the rhythm: it neither uses it up nor adds to it.
  const rhythm = id === null ? a.rhythm : rhythmAfter(a, id);
  if (id === null) events.push({ t: 'signature', name: mv.name, type: mv.type ?? 'light' });
  else events.push({ t: 'move', side: aSide, move: id, rhythm, timing: how.timing });
  if (id !== null && mv.cooldown > 0) a.cooldowns[id] = mv.cooldown + 1;
  const missed = rng() >= mv.accuracy;
  if (missed) { a.rhythm = rhythm; a.lastMove = id; events.push({ t: 'miss', side: aSide }); return true; }

  let dealt = 0;
  if (mv.power > 0) {
    const crit = rng() < CRIT_CHANCE;
    const raw = expectedDamage(a, d, mv, how.turn) * how.bonus * how.shield * (crit ? CRIT_MULT : 1) * (0.7 + rng() * 0.6);
    dealt = Math.min(d.hp, Math.max(1, Math.round(raw)));
    d.hp -= dealt;
    events.push({ t: 'hit', side: dSide, amount: dealt, multiplier: typeMultiplier(mv.type, d.types), crit, hp: d.hp, type: mv.type });
  }
  a.rhythm = rhythm;
  if (id !== null) a.lastMove = id;
  const e = mv.effect;
  if (e) {
    if (e.kind === 'boost') shiftStage(a, aSide, e.stat, e.stages, events);
    else if (e.kind === 'heal' || e.kind === 'drain') {
      const amount = Math.min(a.maxHp - a.hp, Math.round(e.kind === 'heal' ? a.maxHp * e.pct : dealt * e.pct));
      if (amount > 0 || e.kind === 'heal') { a.hp += amount; events.push({ t: 'heal', side: aSide, amount, hp: a.hp }); }
    } else if (d.hp > 0 && how.shield === 1) {
      if (e.kind === 'lower') shiftStage(d, dSide, e.stat, -e.stages, events);
      else if (d.status === null && rng() < e.chance) {
        d.status = { id: e.status, turns: e.status === 'toasty' ? 3 : 2 };
        events.push({ t: 'status', side: dSide, status: e.status });
      }
    }
  }
  if (d.hp <= 0) events.push({ t: 'faint', side: dSide });
  return true;
}

function endOfTurn(f: Fighter, side: Side, events: BattleEvent[]): void {
  for (const m of f.moves) {
    const left = f.cooldowns[m];
    if (left !== undefined && left > 0) f.cooldowns[m] = left - 1;
  }
  if (f.hp > 0 && f.status?.id === 'toasty') {
    const amount = Math.min(f.hp, Math.max(1, Math.round(f.maxHp * 0.06)));
    f.hp -= amount;
    f.status.turns -= 1;
    events.push({ t: 'toast', side, amount, hp: f.hp });
    if (f.hp <= 0) events.push({ t: 'faint', side });
    else if (f.status.turns <= 0) { f.status = null; events.push({ t: 'cured', side, status: 'toasty' }); }
  }
}

/** Speed decides who goes first; ties are a coin flip. Items and swaps always go before the rival. */
export function playerGoesFirst(s: BattleState, rng: Rng): boolean {
  const p = stat(s.player, 'spd');
  const w = stat(s.wild, 'spd');
  return p === w ? rng() < 0.5 : p > w;
}

/** Everything before the first blow: items, swaps, and who goes first. */
export function openTurn(prev: BattleState, action: BattleAction, rng: Rng): { state: BattleState; events: BattleEvent[]; order: readonly Side[] } {
  const s = copy(prev);
  const events: BattleEvent[] = [];
  if (action.kind === 'move' || action.kind === 'signature') return { state: s, events, order: playerGoesFirst(s, rng) ? ['player', 'wild'] : ['wild', 'player'] };
  if (action.kind === 'heal') {
    const amount = Math.min(s.player.maxHp - s.player.hp, Math.round(s.player.maxHp * action.pct));
    s.player.hp += amount;
    events.push({ t: 'heal', side: 'player', amount, hp: s.player.hp });
  } else if (action.kind === 'boost') shiftStage(s.player, 'player', action.stat, action.stages, events);
  else { s.player = clone(action.to); events.push({ t: 'switch', to: clone(action.to) }); }
  return { state: s, events, order: ['wild'] };
}

const charge = (s: BattleState, by: number, events: BattleEvent[]): void => {
  const before = s.spark;
  s.spark = clamp(s.spark + by, 0, FULL_SPARK);
  if (s.spark !== before) events.push({ t: 'spark', value: s.spark });
};

/** Your side of the turn. Good timing adds damage and spark, and no timing at all costs nothing. */
export function playerStrike(prev: BattleState, action: BattleAction, timing: Timing, rng: Rng): Step {
  const s = copy(prev);
  const events: BattleEvent[] = [];
  if (s.player.hp <= 0 || s.wild.hp <= 0) return { state: s, events };
  const bonus = TIMING_BONUS[timing] * (s.intent.read === 'still' ? OPENING_BONUS : 1);
  if (action.kind === 'signature' && s.spark >= FULL_SPARK) {
    const landed = performMove(s.player, 'player', s.wild, 'wild', signatureOf(s.player), { turn: s.turn, bonus, timing, shield: 1 }, rng, events);
    if (landed) { s.spark = 0; events.push({ t: 'spark', value: 0 }); }
    return { state: s, events };
  }
  // A resting or unknown move falls back to a safe one instead of wasting the turn.
  const open = availableMoves(s.player);
  const id = action.kind === 'move' && open.includes(action.move) ? action.move : open[0] ?? 'nuzzle-bump';
  if (performMove(s.player, 'player', s.wild, 'wild', MOVES[id], { turn: s.turn, bonus, timing, shield: 1 }, rng, events) && MOVES[id].power > 0) charge(s, SPARK_FOR[timing], events);
  return { state: s, events };
}

/** Drowsy, but about to stir: it may strike after all, so you still get to answer. */
export const stirring = (f: Fighter): boolean => f.status?.id === 'drowsy' && f.status.turns <= 1;
/** True when a blow may be coming that you can answer. A sleeping or resting rival has nothing to answer. */
export const blowComing = (s: BattleState): boolean => s.wild.hp > 0 && s.player.hp > 0 && (s.wild.status?.id !== 'drowsy' || stirring(s.wild)) && s.intent.read !== 'still';

/** Their side of the turn, and your answer to it. */
export function wildStrike(prev: BattleState, reaction: Reaction | null, rng: Rng): Step {
  const s = copy(prev);
  const events: BattleEvent[] = [];
  if (s.player.hp <= 0 || s.wild.hp <= 0) return { state: s, events };
  // Whether it wakes comes first, so an answer is never spent on a sleeping rival.
  if (sleeps(s.wild, 'wild', rng, events)) return { state: s, events };
  const read = s.intent.read;
  const answered = reaction !== null && blowComing(s) && read !== 'still';
  const right = answered && ANSWER_TO[read] === reaction;
  if (answered) events.push({ t: 'answer', reaction, right });
  if (right) charge(s, SPARK_FOR.answer, events);
  if (right && reaction === 'dodge') { const mv = MOVES[s.intent.move]; if (mv.cooldown > 0) s.wild.cooldowns[mv.id] = mv.cooldown + 1; events.push({ t: 'move', side: 'wild', move: mv.id, rhythm: 0, timing: 'plain' }, { t: 'dodged', side: 'player' }); return { state: s, events }; }
  const before = s.player.hp;
  performMove(s.wild, 'wild', s.player, 'player', MOVES[s.intent.move], { turn: s.turn, bonus: 1, timing: 'plain', shield: right ? RIGHT_SHIELD : 1 }, rng, events);
  if (right && reaction === 'counter' && s.player.hp > 0 && s.wild.hp > 0) {
    // What it throws comes back at it, so countering a strong rival pays the most.
    const amount = Math.min(s.wild.hp, Math.max(1, Math.round((before - s.player.hp) / RIGHT_SHIELD * COUNTER_SHARE)));
    s.wild.hp -= amount;
    events.push({ t: 'hit', side: 'wild', amount, multiplier: 1, crit: false, hp: s.wild.hp, type: null, counter: true });
    if (s.wild.hp <= 0) events.push({ t: 'faint', side: 'wild' });
  }
  return { state: s, events };
}

/** Smoulder, cooldowns, a boss refusing to fall, and what the rival will try next. */
export function closeTurn(prev: BattleState, rng: Rng): Step {
  const s = copy(prev);
  const events: BattleEvent[] = [];
  if (s.wild.hp > 0 && s.player.hp > 0) {
    endOfTurn(s.player, 'player', events);
    if (s.player.hp > 0) endOfTurn(s.wild, 'wild', events);
  }
  if (s.wild.boss && !s.wild.stood && s.wild.hp > 0 && s.wild.hp < s.wild.maxHp * STAND_AT) {
    s.wild.stood = true;
    events.push({ t: 'stand' });
    shiftStage(s.wild, 'wild', 'atk', 1, events);
  }
  s.turn += 1;
  // A knocked-out player companion only ends the battle if nobody else can step in; the caller checks the party.
  s.over = s.wild.hp <= 0 ? 'won' : s.player.hp <= 0 ? 'lost' : null;
  if (!s.over) s.intent = intend(s.wild, s.player, rng);
  return { state: s, events };
}

/** A whole turn at once, for tests and simulations. The ring screen plays the same steps one by one. */
export function takeTurn(prev: BattleState, action: BattleAction, rng: Rng, how: { timing?: Timing; reaction?: Reaction | null } = {}): Step {
  if (prev.over) return { state: copy(prev), events: [] };
  const opened = openTurn(prev, action, rng);
  let s = opened.state;
  const events = [...opened.events];
  const step = (r: Step): void => { s = r.state; events.push(...r.events); };
  for (const side of opened.order) step(side === 'player' ? playerStrike(s, action, how.timing ?? 'plain', rng) : wildStrike(s, how.reaction ?? null, rng));
  step(closeTurn(s, rng));
  return { state: s, events };
}

/** Reading a rival's mood mid-bout. The right reply rattles it, the wrong one fires it up. */
export function answerRival(prev: BattleState, right: boolean): Step {
  const s = copy(prev);
  const events: BattleEvent[] = [];
  if (right) { shiftStage(s.wild, 'wild', 'def', -1, events); charge(s, SPARK_FOR.talk, events); } else shiftStage(s.wild, 'wild', 'atk', 1, events);
  return { state: s, events };
}

/** The rival sends in their next companion. Yours keeps its health and rhythm. */
export const nextFoe = (prev: BattleState, foe: Fighter, rng: Rng = Math.random): BattleState => ({ ...prev, wild: clone(foe), over: prev.player.hp <= 0 ? 'lost' : null, intent: intend(foe, prev.player, rng) });

/** Send in a fresh companion after a faint. Free: the rival does not get a turn. */
export function replaceFainted(prev: BattleState, to: Fighter, rng: Rng = Math.random): BattleState {
  return { ...prev, player: clone(to), over: prev.wild.hp <= 0 ? 'won' : null, intent: prev.wild.hp > 0 ? intend(prev.wild, to, rng) : prev.intent };
}
