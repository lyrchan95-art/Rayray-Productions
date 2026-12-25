import { MOVES } from '../data/moves';
import { SPECIES } from '../data/companions';
import type { Companion, Move, MoveId, SpeciesId, StatId, StatusId, TypeId } from '../types';
import { clamp, pick, type Rng } from './rng';
import { defaultMoves, statsAt } from './stats';
import { typeMultiplier } from './typeChart';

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
  /** a sparkling wild friend stays on its feet once, so it cannot be tuckered out by accident */
  hangsOn: boolean;
}

export interface BattleState { player: Fighter; wild: Fighter; turn: number; over: 'won' | 'lost' | null }

export type BattleAction =
  | { kind: 'move'; move: MoveId }
  | { kind: 'heal'; pct: number }
  | { kind: 'boost'; stat: StatId; stages: number }
  | { kind: 'switch'; to: Fighter }
  /** an orb was thrown and missed, so the wild companion gets its turn */
  | { kind: 'pass' };

export type BattleEvent =
  | { t: 'move'; side: Side; move: MoveId; rhythm: number }
  | { t: 'miss'; side: Side }
  | { t: 'hit'; side: Side; amount: number; multiplier: number; crit: boolean; hp: number; type: TypeId | null }
  | { t: 'heal'; side: Side; amount: number; hp: number }
  | { t: 'stage'; side: Side; stat: StatId; delta: number }
  | { t: 'status'; side: Side; status: StatusId }
  | { t: 'asleep'; side: Side }
  | { t: 'toast'; side: Side; amount: number; hp: number }
  | { t: 'cured'; side: Side; status: StatusId }
  | { t: 'switch'; to: Fighter }
  | { t: 'hangOn'; side: Side }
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
export const WILD_ATTACK = 1.16;

export function makeFighter(c: Pick<Companion, 'uid' | 'speciesId' | 'nickname' | 'level' | 'hp' | 'moves' | 'shiny' | 'hunger' | 'happiness' | 'energy'>): Fighter {
  const st = statsAt(c.speciesId, c.level);
  return {
    uid: c.uid, speciesId: c.speciesId, name: c.nickname, level: c.level, types: SPECIES[c.speciesId].types,
    hp: clamp(Math.round(c.hp), 0, st.hp), maxHp: st.hp, atk: st.atk, def: st.def, spd: st.spd,
    moves: [...c.moves], shiny: c.shiny, cozy: c.hunger >= 70 && c.happiness >= 70 && c.energy >= 40,
    stages: { atk: 0, def: 0, spd: 0 }, status: null, cooldowns: {}, lastMove: null, rhythm: 0, keepsRhythm: true, hangsOn: false,
  };
}

export function makeWild(speciesId: SpeciesId, level: number, shiny: boolean): Fighter {
  const st = statsAt(speciesId, level);
  return {
    uid: 'wild', speciesId, name: SPECIES[speciesId].name, level, types: SPECIES[speciesId].types,
    hp: st.hp, maxHp: st.hp, atk: Math.round(st.atk * WILD_ATTACK * 10) / 10, def: st.def, spd: st.spd,
    moves: defaultMoves(speciesId, level), shiny, cozy: false,
    stages: { atk: 0, def: 0, spd: 0 }, status: null, cooldowns: {}, lastMove: null, rhythm: 0, keepsRhythm: false, hangsOn: shiny,
  };
}

export const createBattle = (player: Fighter, wild: Fighter): BattleState => ({ player, wild, turn: 1, over: null });

export const stageMultiplier = (stage: number): number => (stage >= 0 ? 1 + STAGE_STEP * stage : 1 / (1 - STAGE_STEP * stage));
const stat = (f: Fighter, s: StatId): number => f[s] * stageMultiplier(f.stages[s]);

export const availableMoves = (f: Fighter): MoveId[] => f.moves.filter((m) => (f.cooldowns[m] ?? 0) <= 0);

/** The rhythm a fighter would have after using this move. */
export const rhythmAfter = (f: Fighter, id: MoveId): number => (!f.keepsRhythm || f.lastMove === null || f.lastMove === id ? 0 : Math.min(MAX_RHYTHM, f.rhythm + 1));

/** Average damage, before luck. */
export function expectedDamage(a: Fighter, d: Fighter, move: Move, turn = 1): number {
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

const clone = (f: Fighter): Fighter => ({ ...f, stages: { ...f.stages }, status: f.status ? { ...f.status } : null, cooldowns: { ...f.cooldowns }, moves: [...f.moves] });

function shiftStage(f: Fighter, side: Side, statId: StatId, delta: number, events: BattleEvent[]): void {
  const before = f.stages[statId];
  f.stages[statId] = clamp(before + delta, -MAX_STAGE, MAX_STAGE);
  events.push({ t: 'stage', side, stat: statId, delta: f.stages[statId] - before });
}

function performMove(a: Fighter, aSide: Side, d: Fighter, dSide: Side, id: MoveId, turn: number, rng: Rng, events: BattleEvent[]): void {
  if (a.status?.id === 'drowsy') {
    a.status.turns -= 1;
    const wakes = a.status.turns <= 0;
    if (wakes) a.status = null;
    // always sleeps the first turn, then may wake early
    if (!wakes || rng() < 0.5) {
      events.push({ t: 'asleep', side: aSide });
      if (wakes) events.push({ t: 'cured', side: aSide, status: 'drowsy' });
      return;
    }
    events.push({ t: 'cured', side: aSide, status: 'drowsy' });
  }
  const mv = MOVES[id];
  const rhythm = rhythmAfter(a, id);
  events.push({ t: 'move', side: aSide, move: id, rhythm });
  if (mv.cooldown > 0) a.cooldowns[id] = mv.cooldown + 1;
  const missed = rng() >= mv.accuracy;
  if (missed) { a.rhythm = rhythm; a.lastMove = id; events.push({ t: 'miss', side: aSide }); return; }

  let dealt = 0;
  if (mv.power > 0) {
    const crit = rng() < CRIT_CHANCE;
    const raw = expectedDamage(a, d, mv, turn) * (crit ? CRIT_MULT : 1) * (0.7 + rng() * 0.6);
    dealt = Math.min(d.hp, Math.max(1, Math.round(raw)));
    const held = d.hangsOn && dealt >= d.hp;
    if (held) { dealt = Math.max(0, d.hp - 1); d.hangsOn = false; }
    d.hp -= dealt;
    events.push({ t: 'hit', side: dSide, amount: dealt, multiplier: typeMultiplier(mv.type, d.types), crit, hp: d.hp, type: mv.type });
    if (held) events.push({ t: 'hangOn', side: dSide });
  }
  a.rhythm = rhythm;
  a.lastMove = id;
  const e = mv.effect;
  if (e) {
    if (e.kind === 'boost') shiftStage(a, aSide, e.stat, e.stages, events);
    else if (e.kind === 'heal' || e.kind === 'drain') {
      const amount = Math.min(a.maxHp - a.hp, Math.round(e.kind === 'heal' ? a.maxHp * e.pct : dealt * e.pct));
      if (amount > 0 || e.kind === 'heal') { a.hp += amount; events.push({ t: 'heal', side: aSide, amount, hp: a.hp }); }
    } else if (d.hp > 0) {
      if (e.kind === 'lower') shiftStage(d, dSide, e.stat, -e.stages, events);
      else if (d.status === null && rng() < e.chance) {
        d.status = { id: e.status, turns: e.status === 'toasty' ? 3 : 2 };
        events.push({ t: 'status', side: dSide, status: e.status });
      }
    }
  }
  if (d.hp <= 0) events.push({ t: 'faint', side: dSide });
}

function endOfTurn(f: Fighter, side: Side, events: BattleEvent[]): void {
  for (const m of f.moves) {
    const left = f.cooldowns[m];
    if (left !== undefined && left > 0) f.cooldowns[m] = left - 1;
  }
  if (f.hp > 0 && f.status?.id === 'toasty') {
    const amount = Math.min(f.hangsOn ? f.hp - 1 : f.hp, Math.max(1, Math.round(f.maxHp * 0.06)));
    f.hp -= amount;
    f.status.turns -= 1;
    events.push({ t: 'toast', side, amount, hp: f.hp });
    if (f.hp <= 0) events.push({ t: 'faint', side });
    else if (f.status.turns <= 0) { f.status = null; events.push({ t: 'cured', side, status: 'toasty' }); }
  }
}

/** Speed decides who goes first; ties are a coin flip. Items, orbs and swaps always go before the wild companion. */
export function playerGoesFirst(s: BattleState, rng: Rng): boolean {
  const p = stat(s.player, 'spd');
  const w = stat(s.wild, 'spd');
  return p === w ? rng() < 0.5 : p > w;
}

export function takeTurn(prev: BattleState, action: BattleAction, rng: Rng): { state: BattleState; events: BattleEvent[] } {
  const s: BattleState = { ...prev, player: clone(prev.player), wild: clone(prev.wild) };
  const events: BattleEvent[] = [];
  if (s.over) return { state: s, events };

  const wildTurn = (): void => {
    if (s.wild.hp > 0 && s.player.hp > 0) performMove(s.wild, 'wild', s.player, 'player', wildMove(s.wild, s.player, rng), s.turn, rng, events);
  };

  if (action.kind === 'move') {
    // A resting or unknown move falls back to a safe one instead of wasting the turn.
    const id = availableMoves(s.player).includes(action.move) ? action.move : availableMoves(s.player)[0] ?? 'nuzzle-bump';
    const playerTurn = (): void => {
      if (s.wild.hp > 0 && s.player.hp > 0) performMove(s.player, 'player', s.wild, 'wild', id, s.turn, rng, events);
    };
    if (playerGoesFirst(s, rng)) { playerTurn(); wildTurn(); } else { wildTurn(); playerTurn(); }
  } else {
    if (action.kind === 'heal') {
      const amount = Math.min(s.player.maxHp - s.player.hp, Math.round(s.player.maxHp * action.pct));
      s.player.hp += amount;
      events.push({ t: 'heal', side: 'player', amount, hp: s.player.hp });
    } else if (action.kind === 'boost') shiftStage(s.player, 'player', action.stat, action.stages, events);
    else if (action.kind === 'switch') { s.player = clone(action.to); events.push({ t: 'switch', to: clone(action.to) }); }
    wildTurn();
  }

  if (s.wild.hp > 0 && s.player.hp > 0) {
    endOfTurn(s.player, 'player', events);
    if (s.player.hp > 0) endOfTurn(s.wild, 'wild', events);
  }
  s.turn += 1;
  // A knocked-out player companion only ends the battle if nobody else can step in; the caller checks the party.
  s.over = s.wild.hp <= 0 ? 'won' : s.player.hp <= 0 ? 'lost' : null;
  return { state: s, events };
}

/** Send in a fresh companion after a faint. Free: the wild companion does not get a turn. */
export function replaceFainted(prev: BattleState, to: Fighter): BattleState {
  return { ...prev, player: clone(to), over: prev.wild.hp <= 0 ? 'won' : null };
}
