import { isSpeciesId, SPECIES } from '../data/companions';
import { isDecorId } from '../data/decor';
import { ACHIEVEMENTS, DAILY_GIFTS, QUEST_LIST } from '../data/goals';
import { isItemId, ITEMS, STARTING_COINS, STARTING_GEMS, STARTING_INVENTORY } from '../data/items';
import { MOVES } from '../data/moves';
import { ZONE_BY_ID } from '../data/zones';
import type { Companion, CounterId, Counters, Training, DecorId, ItemId, MoveId, SpeciesId, ZoneId } from '../types';
import { clamp } from './rng';
import { clampLevel, defaultMoves, ensureUsable, knownMoves, MAX_EQUIPPED_MOVES, maxHp } from './stats';
import { addTraining, noTraining, STATS } from './training';
import { MAX_LEVEL, xpToNext } from './xpCurve';

export const SAVE_VERSION = 1;
export const PARTY_SIZE = 4;
export const NICKNAME_MAX = 12;
export const MAX_STACK = 99;
export const MAX_COINS = 999_999;

export interface BookEntry { seen: boolean; caught: number; shiny: boolean }
export interface SaveData {
  started: boolean;
  nextUid: number;
  coins: number;
  gems: number;
  companions: Record<string, Companion>;
  /** 1 to 4 uids. The first one is your lead. */
  party: string[];
  den: string[];
  inventory: Partial<Record<ItemId, number>>;
  book: Partial<Record<SpeciesId, BookEntry>>;
  zoneWins: Partial<Record<ZoneId, number>>;
  zonesSeen: ZoneId[];
  keepsakes: ZoneId[];
  decor: DecorId[];
  sinceStarling: number;
  counters: Counters;
  gift: { lastDay: string; index: number };
  quests: { day: string; ids: string[]; progress: Counters; claimed: string[]; bonus: boolean };
  achievements: string[];
  muted: boolean;
  /** the care drawer at home is folded away */
  drawerShut: boolean;
  /** bouts wait for you: no countdowns, and every strike lands well */
  calm: boolean;
  lastTick: number;
}

export const COUNTER_IDS: readonly CounterId[] = ['feed', 'play', 'groom', 'train', 'rest', 'win', 'catch', 'explore', 'evolve', 'combine', 'shiny', 'spend'];
export const zeroCounters = (): Counters => ({ feed: 0, play: 0, groom: 0, train: 0, rest: 0, win: 0, catch: 0, explore: 0, evolve: 0, combine: 0, shiny: 0, spend: 0 });

export const newSave = (now: number): SaveData => ({
  started: false, nextUid: 1, coins: STARTING_COINS, gems: STARTING_GEMS, companions: {}, party: [], den: [],
  inventory: { ...STARTING_INVENTORY }, book: {}, zoneWins: {}, zonesSeen: ['sunpetal-meadow'], keepsakes: [], decor: [], sinceStarling: 0,
  counters: zeroCounters(), gift: { lastDay: '', index: 0 },
  quests: { day: '', ids: [], progress: zeroCounters(), claimed: [], bonus: false },
  achievements: [], muted: false, drawerShut: false, calm: false, lastTick: now,
});

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);
const dict = (v: unknown): Dict => (isDict(v) ? v : {});
const num = (v: unknown, fallback: number, min: number, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fallback);
const int = (v: unknown, fallback: number, min: number, max: number): number => Math.floor(num(v, fallback, min, max));
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const unique = <T,>(l: T[]): T[] => [...new Set(l)];
const isZoneId = (id: string): id is ZoneId => Object.hasOwn(ZONE_BY_ID, id);
const isMoveId = (id: string): id is MoveId => Object.hasOwn(MOVES, id);

export function cleanName(text: string, fallback: string): string {
  const t = text.replace(/\s+/g, ' ').trim().slice(0, NICKNAME_MAX).trim();
  return t.length > 0 ? t : fallback;
}

function readCounters(v: unknown): Counters {
  const d = dict(v);
  const out = zeroCounters();
  for (const k of COUNTER_IDS) out[k] = int(d[k], 0, 0, 1e9);
  return out;
}

/** Older saves have none. Points past a cap are dropped. */
function readTraining(level: number, v: unknown): Training {
  const d = dict(v);
  return STATS.reduce((training, id) => addTraining({ level, training }, id, int(d[id], 0, 0, 99)).training, noTraining());
}

export function readCompanion(uid: string, v: unknown): Companion | null {
  const d = dict(v);
  if (typeof d.speciesId !== 'string' || !isSpeciesId(d.speciesId)) return null;
  const speciesId = d.speciesId;
  const level = clampLevel(num(d.level, 1, 1, MAX_LEVEL));
  const known = knownMoves(speciesId, level);
  const moves = unique(strings(d.moves).filter(isMoveId).filter((m) => known.includes(m))).slice(0, MAX_EQUIPPED_MOVES);
  return {
    uid, speciesId, level,
    nickname: cleanName(typeof d.nickname === 'string' ? d.nickname : '', SPECIES[speciesId].name),
    xp: level >= MAX_LEVEL ? 0 : int(d.xp, 0, 0, xpToNext(level) - 1),
    hp: num(d.hp, 1e9, 0, maxHp({ speciesId, level })),
    hunger: num(d.hunger, 60, 0, 100), happiness: num(d.happiness, 60, 0, 100), energy: num(d.energy, 100, 0, 100),
    shiny: d.shiny === true,
    moves: moves.length > 0 ? ensureUsable(moves, speciesId) : defaultMoves(speciesId, level),
    training: readTraining(level, d.training),
    metZone: typeof d.metZone === 'string' && isZoneId(d.metZone) ? d.metZone : 'home',
    metAt: num(d.metAt, 0, 0, 8.64e15),
  };
}

/**
 * Turns anything (an old save, a hand-edited one, garbage) into a playable state.
 * Every rule QA listed as an "impossible state" is enforced here, in one place.
 */
export function sanitize(raw: unknown, now: number): SaveData {
  const base = newSave(now);
  const d = dict(raw);

  const companions: Record<string, Companion> = {};
  for (const [uid, value] of Object.entries(dict(d.companions))) {
    const c = readCompanion(uid, value);
    if (c) companions[uid] = c;
  }
  const uids = Object.keys(companions);
  // No companions means there is no game to continue: start again but keep the sound setting.
  if (d.started !== true || uids.length === 0) return { ...base, muted: d.muted === true };

  // Each companion lives in exactly one place, the party holds 1-4, and nobody gets lost.
  let party = unique(strings(d.party)).filter((u) => companions[u]).slice(0, PARTY_SIZE);
  if (party.length === 0) party = uids.slice(0, 1);
  const den = uids.filter((u) => !party.includes(u));

  const inventory: SaveData['inventory'] = {};
  for (const [id, n] of Object.entries(dict(d.inventory))) if (isItemId(id)) inventory[id] = int(n, 0, 0, ITEMS[id].permanent ? 1 : MAX_STACK);
  inventory['yarn-ball'] = 1;
  inventory.brush = 1;

  const book: SaveData['book'] = {};
  for (const [id, v] of Object.entries(dict(d.book))) if (isSpeciesId(id)) {
    const e = dict(v);
    book[id] = { seen: true, caught: int(e.caught, 0, 0, 1e6), shiny: e.shiny === true };
  }
  for (const c of Object.values(companions)) {
    const e = book[c.speciesId];
    book[c.speciesId] = { seen: true, caught: Math.max(1, e?.caught ?? 0), shiny: (e?.shiny ?? false) || c.shiny };
  }

  const zoneWins: SaveData['zoneWins'] = {};
  for (const [id, n] of Object.entries(dict(d.zoneWins))) if (isZoneId(id)) zoneWins[id] = int(n, 0, 0, 1e6);
  const gift = dict(d.gift);
  const quests = dict(d.quests);
  const questIds = strings(quests.ids).filter((id) => QUEST_LIST.some((q) => q.id === id));
  const maxUid = uids.reduce((m, u) => Math.max(m, Number(/^c(\d+)$/.exec(u)?.[1] ?? 0)), 0);

  return {
    started: true,
    nextUid: Math.max(maxUid + 1, int(d.nextUid, 1, 1, 1e9)),
    coins: int(d.coins, base.coins, 0, MAX_COINS), gems: int(d.gems, base.gems, 0, MAX_COINS),
    companions, party, den, inventory, book, zoneWins,
    zonesSeen: unique(['sunpetal-meadow' as ZoneId, ...strings(d.zonesSeen).filter(isZoneId)]),
    keepsakes: unique(strings(d.keepsakes).filter(isZoneId)),
    decor: unique(strings(d.decor).filter(isDecorId)),
    sinceStarling: int(d.sinceStarling, 0, 0, 1e6),
    counters: readCounters(d.counters),
    gift: { lastDay: typeof gift.lastDay === 'string' ? gift.lastDay : '', index: int(gift.index, 0, 0, DAILY_GIFTS.length - 1) },
    quests: {
      day: questIds.length === 3 && typeof quests.day === 'string' ? quests.day : '',
      ids: questIds, progress: readCounters(quests.progress),
      claimed: strings(quests.claimed).filter((id) => questIds.includes(id)), bonus: quests.bonus === true,
    },
    achievements: unique(strings(d.achievements).filter((id) => ACHIEVEMENTS.some((a) => a.id === id))),
    muted: d.muted === true,
    drawerShut: d.drawerShut === true,
    calm: d.calm === true,
    // A clock set back must not freeze time, and a clock set forward must not bank it.
    lastTick: num(d.lastTick, now, 0, now),
  };
}

export const topLevel = (s: Pick<SaveData, 'companions'>): number => Object.values(s.companions).reduce((m, c) => Math.max(m, c.level), 1);
export const speciesCaught = (s: Pick<SaveData, 'book'>): number => Object.values(s.book).filter((e) => e.caught > 0).length;
