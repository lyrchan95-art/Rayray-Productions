import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { RIVALS } from '../data/rivals';
import { SPECIES, SPECIES_LIST } from '../data/companions';
import { DECOR_BY_ID } from '../data/decor';
import { ACHIEVEMENTS, DAILY_GIFTS, QUEST_BONUS, QUEST_LIST, type AchievementDef } from '../data/goals';
import { ITEMS } from '../data/items';
import { KEEPSAKE_WINS, STARLING, ZONE_BY_ID, ZONES } from '../data/zones';
import * as care from '../systems/care';
import { breezeFor, dayKey, questsFor } from '../systems/daily';
import { explore, type ExploreResult } from '../systems/encounter';
import { coinsForCatch, coinsForWin, NEW_SPECIES_REWARD, rollDrop } from '../systems/rewards';
import { cleanName, MAX_COINS, MAX_STACK, newSave, PARTY_SIZE, sanitize, SAVE_VERSION, speciesCaught, topLevel, zeroCounters, type SaveData } from '../systems/save';
import { canEvolve, defaultMoves, ensureUsable, knownMoves, MAX_EQUIPPED_MOVES, maxHp } from '../systems/stats';
import { combined } from '../systems/combine';
import { addTraining, noTraining, pointsFor } from '../systems/training';
import { addXp, careXpBonus, FRIEND_SHARE, LOSS_SHARE, PARTED_SHARE, SIDELINE_SHARE, xpForBattle, xpForTraining } from '../systems/xpCurve';
import type { Companion, CounterId, DecorId, ItemId, MoveId, Reward, SpeciesId, StatId, ZoneId } from '../types';

export type ActionResult = { ok: true } | { ok: false; reason: string };
const OK: ActionResult = { ok: true };
const no = (reason: string): ActionResult => ({ ok: false, reason });

export interface XpGain { uid: string; name: string; speciesId: SpeciesId; gained: number; fromLevel: number; toLevel: number; learned: MoveId[]; canEvolve: boolean }
/** How a meeting in the wild ended. */
export interface MeetingReport { outcome: 'caught' | 'parted'; zoneId: ZoneId; speciesId: SpeciesId; level: number; shiny: boolean }
/** How a bout in the ring ended. */
export interface BoutReport {
  outcome: 'won' | 'lost' | 'fled';
  zoneId: ZoneId;
  /** which rival of that age, or null for an open bout */
  rung: number | null;
  /** levels of everyone the rival brought */
  foes: number[];
  /** hp left for each party member who was in the battle */
  hp: Record<string, number>;
  activeUid: string;
}
export interface TrainResult { stat: StatId; gained: number; gain: XpGain }
export interface BattleSummary {
  coins: number; gems: number; drop: ItemId | null; xp: XpGain[]; isNew: boolean;
  caughtUid: string | null; wentToDen: boolean; keepsake: ZoneId | null; unlocked: ZoneId | null;
}

interface Actions {
  adoptStarter: (speciesId: SpeciesId, name: string) => void;
  tick: (now?: number) => void;
  feed: (uid: string, item: ItemId | 'porridge') => ActionResult;
  play: (uid: string, toy: ItemId) => ActionResult;
  groom: (uid: string) => ActionResult;
  train: (uid: string, stat: StatId, score: number) => { ok: true; result: TrainResult } | { ok: false; reason: string };
  restParty: () => void;
  healWith: (uid: string, item: ItemId) => ActionResult;
  useHourglass: () => ActionResult;
  explore: (zone: ZoneId) => { ok: true; result: ExploreResult } | { ok: false; reason: string };
  markSeen: (speciesId: SpeciesId) => void;
  /** takes one item out of the bag; false if there is none */
  useItem: (item: ItemId) => boolean;
  finishMeeting: (r: MeetingReport) => BattleSummary;
  finishBout: (r: BoutReport) => BattleSummary;
  /** clears a companion's drills so it can learn another style. Free. */
  retrain: (uid: string) => void;
  evolve: (uid: string) => SpeciesId | null;
  /** two of the same companion become one of the next form; the first keeps its name and place */
  combine: (uid: string, withUid: string) => SpeciesId | null;
  rename: (uid: string, name: string) => void;
  setLead: (uid: string) => void;
  moveToParty: (uid: string) => ActionResult;
  moveToDen: (uid: string) => ActionResult;
  swapWithDen: (partyUid: string, denUid: string) => ActionResult;
  toggleMove: (uid: string, move: MoveId) => ActionResult;
  buy: (item: ItemId, currency: 'coins' | 'gems', count: number) => ActionResult;
  buyDecor: (id: DecorId) => ActionResult;
  claimGift: () => Reward | null;
  claimQuest: (id: string) => Reward | null;
  claimQuestBonus: () => Reward | null;
  claimAchievement: (id: string) => Reward | null;
  toggleMute: () => void;
  setDrawer: (shut: boolean) => void;
  exportSave: () => string;
  importSave: (text: string) => ActionResult;
  reset: () => void;
}
export type GameState = SaveData & Actions;

/** localStorage can be missing or full (private windows, sandboxed frames). The game then runs from memory. */
const memory = new Map<string, string>();
export const safeStorage: StateStorage = {
  getItem: (k) => { try { return localStorage.getItem(k) ?? memory.get(k) ?? null; } catch { return memory.get(k) ?? null; } },
  setItem: (k, v) => { memory.set(k, v); try { localStorage.setItem(k, v); } catch { /* memory copy is enough for this visit */ } },
  removeItem: (k) => { memory.delete(k); try { localStorage.removeItem(k); } catch { /* nothing stored */ } },
};
export const SAVE_KEY = 'snuglings-save';

export function dataOf(s: GameState): SaveData {
  const { started, nextUid, coins, gems, companions, party, den, inventory, book, zoneWins, zonesSeen, keepsakes, decor, sinceStarling, counters, gift, quests, achievements, muted, drawerShut, lastTick } = s;
  return { started, nextUid, coins, gems, companions, party, den, inventory, book, zoneWins, zonesSeen, keepsakes, decor, sinceStarling, counters, gift, quests, achievements, muted, drawerShut, lastTick };
}

const bump = (s: SaveData, id: CounterId, by = 1): Pick<SaveData, 'counters' | 'quests'> => ({
  counters: { ...s.counters, [id]: s.counters[id] + by },
  quests: { ...s.quests, progress: { ...s.quests.progress, [id]: s.quests.progress[id] + by } },
});
const addItem = (inv: SaveData['inventory'], id: ItemId, n: number): SaveData['inventory'] => ({ ...inv, [id]: Math.min(ITEMS[id].permanent ? 1 : MAX_STACK, Math.max(0, (inv[id] ?? 0) + n)) });
const put = (s: SaveData, c: Companion): Pick<SaveData, 'companions'> => ({ companions: { ...s.companions, [c.uid]: c } });
function pay(s: SaveData, r: Reward): Pick<SaveData, 'coins' | 'gems' | 'inventory'> {
  let inventory = s.inventory;
  for (const [id, n] of Object.entries(r.items ?? {}) as [ItemId, number][]) inventory = addItem(inventory, id, n);
  return { coins: Math.min(MAX_COINS, s.coins + r.coins), gems: Math.min(MAX_COINS, s.gems + r.gems), inventory };
}

function gainXp(c: Companion, amount: number): { companion: Companion; gain: XpGain } {
  const gained = Math.round(amount * careXpBonus(c));
  const r = addXp(c.level, c.xp, gained);
  const before = knownMoves(c.speciesId, c.level);
  const learned = knownMoves(c.speciesId, r.level).filter((m) => !before.includes(m));
  const moves = [...c.moves];
  for (const m of learned) if (moves.length < MAX_EQUIPPED_MOVES) moves.push(m);
  const next: Companion = { ...c, level: r.level, xp: r.xp, moves };
  // growing up also adds the new health, but it never wakes a napper
  if (r.levelsGained > 0 && c.hp >= 1) next.hp = Math.min(maxHp(next), c.hp + maxHp(next) - maxHp(c));
  return { companion: next, gain: { uid: c.uid, name: c.nickname, speciesId: c.speciesId, gained, fromLevel: c.level, toLevel: r.level, learned, canEvolve: canEvolve(next) } };
}

const emptySummary = (): BattleSummary => ({ coins: 0, gems: 0, drop: null, xp: [], isNew: false, caughtUid: null, wentToDen: false, keepsake: null, unlocked: null });
/** The one who did the work gets it all, the rest of the party learns by watching. */
function share(s: SaveData, companions: Record<string, Companion>, summary: BattleSummary, amount: number, activeUid: string): void {
  for (const uid of s.party) {
    const c = companions[uid];
    if (!c) continue;
    const { companion, gain } = gainXp(c, amount * (uid === activeUid ? 1 : SIDELINE_SHARE));
    companions[uid] = companion;
    summary.xp.push(gain);
  }
}
const opened = (before: number, companions: Record<string, Companion>): ZoneId | null => ZONES.find((z) => z.unlockLevel > before && z.unlockLevel <= topLevel({ companions }))?.id ?? null;
/** Rivals beaten in an age, and so the number of the next one. */
export const rungOf = (s: Pick<SaveData, 'zoneWins'>, zoneId: ZoneId): number => Math.min(RIVALS[zoneId].length, s.zoneWins[zoneId] ?? 0);

export function achievementValue(s: SaveData, a: AchievementDef): number {
  switch (a.metric) {
    case 'species': return speciesCaught(s);
    case 'level': return topLevel(s);
    case 'zones': return ZONES.filter((z) => z.unlockLevel <= topLevel(s)).length;
    case 'keepsakes': return s.keepsakes.length;
    default: return s.counters[a.metric];
  }
}
export const giftReady = (s: SaveData, now = Date.now()): boolean => s.started && s.gift.lastDay !== dayKey(now);
export const claimableCount = (s: SaveData, now = Date.now()): number =>
  (giftReady(s, now) ? 1 : 0)
  + s.quests.ids.filter((id) => { const q = QUEST_LIST.find((x) => x.id === id); return q !== undefined && !s.quests.claimed.includes(id) && s.quests.progress[q.counter] >= q.goal; }).length
  + (s.quests.ids.length === 3 && s.quests.claimed.length === 3 && !s.quests.bonus ? 1 : 0)
  + ACHIEVEMENTS.filter((a) => !s.achievements.includes(a.id) && achievementValue(s, a) >= a.goal).length;

const FOODS: ItemId[] = ['berry-snack', 'veggie-bento', 'honey-cake', 'star-fruit'];
export const pantryEmpty = (s: SaveData): boolean => FOODS.every((f) => (s.inventory[f] ?? 0) === 0);

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      const companionOf = (uid: string): Companion | null => get().companions[uid] ?? null;

      return {
        ...newSave(Date.now()),

        adoptStarter: (speciesId, name) => {
          const s = get();
          if (s.started) return;
          const level = 3;
          const uid = `c${s.nextUid}`;
          const c: Companion = {
            uid, speciesId, nickname: cleanName(name, SPECIES[speciesId].name), level, xp: 0, hp: maxHp({ speciesId, level }),
            hunger: 35, happiness: 55, energy: 100, shiny: false, moves: defaultMoves(speciesId, level), training: noTraining(), metZone: 'home', metAt: Date.now(),
          };
          set({ started: true, nextUid: s.nextUid + 1, companions: { [uid]: c }, party: [uid], den: [], book: { [speciesId]: { seen: true, caught: 1, shiny: false } }, lastTick: Date.now() });
          get().tick();
        },

        tick: (now = Date.now()) => {
          const s = get();
          if (!s.started) return;
          const elapsed = now - s.lastTick;
          const patch: Partial<SaveData> = {};
          if (elapsed > 0) {
            patch.companions = Object.fromEntries(Object.entries(s.companions).map(([k, c]) => [k, care.passTime(c, elapsed)]));
            patch.lastTick = now;
          } else if (elapsed < 0) patch.lastTick = now;
          const day = dayKey(now);
          if (s.quests.day !== day) patch.quests = { day, ids: questsFor(day, topLevel(s)).map((q) => q.id), progress: zeroCounters(), claimed: [], bonus: false };
          set(patch);
        },

        feed: (uid, item) => {
          const s = get();
          const c = companionOf(uid);
          if (!c) return no('That companion is not here.');
          if (c.hunger >= 100 && (item === 'porridge' || (c.happiness >= 100 && c.energy >= 100))) return no(`${c.nickname} is full to the ears.`);
          if (item === 'porridge') {
            if (!pantryEmpty(s)) return no('Porridge is for empty pantries.');
            set({ ...put(s, care.feedPorridge(c)), ...bump(s, 'feed') });
            return OK;
          }
          if (ITEMS[item].type !== 'food' || (s.inventory[item] ?? 0) < 1) return no('None left. The shop has more.');
          set({ ...put(s, care.feed(c, item)), inventory: addItem(s.inventory, item, -1), ...bump(s, 'feed') });
          return OK;
        },

        play: (uid, toy) => {
          const s = get();
          const c = companionOf(uid);
          const e = ITEMS[toy].effect;
          if (!c || e.kind !== 'toy') return no('That is not a toy.');
          if ((s.inventory[toy] ?? 0) < 1) return no('You do not own this toy yet.');
          if (care.isNapping(c)) return no(`${c.nickname} is napping. Try Rest first.`);
          if (c.energy < e.energy) return no(`${c.nickname} is too sleepy to play. Try Rest.`);
          if (c.happiness >= 100) return no(`${c.nickname} could not be any happier.`);
          set({ ...put(s, care.play(c, toy)), ...bump(s, 'play') });
          return OK;
        },

        groom: (uid) => {
          const s = get();
          const c = companionOf(uid);
          if (!c) return no('That companion is not here.');
          if (c.happiness >= 100) return no(`${c.nickname} is already perfectly fluffy.`);
          set({ ...put(s, care.groom(c)), ...bump(s, 'groom') });
          return OK;
        },

        train: (uid, stat, score) => {
          const s = get();
          const c = companionOf(uid);
          if (!c) return { ok: false, reason: 'That companion is not here.' };
          if (care.isNapping(c)) return { ok: false, reason: `${c.nickname} is napping. Try Rest first.` };
          if (c.energy < care.TRAIN_ENERGY) return { ok: false, reason: `${c.nickname} is too sleepy to train. Try Rest.` };
          const t = addTraining(c, stat, pointsFor(score));
          const { companion, gain } = gainXp({ ...c, training: t.training, energy: c.energy - care.TRAIN_ENERGY, hunger: Math.max(0, c.hunger - 4) }, xpForTraining(c.level, score));
          set({ ...put(s, companion), ...bump(s, 'train') });
          return { ok: true, result: { stat, gained: t.gained, gain } };
        },
        retrain: (uid) => { const s = get(); const c = companionOf(uid); if (c) set(put(s, { ...c, training: noTraining() })); },

        restParty: () => {
          const s = get();
          const companions = { ...s.companions };
          for (const uid of s.party) { const c = companions[uid]; if (c) companions[uid] = care.rest(c); }
          set({ companions, ...bump(s, 'rest') });
        },

        healWith: (uid, item) => {
          const s = get();
          const c = companionOf(uid);
          const e = ITEMS[item].effect;
          if (!c) return no('That companion is not here.');
          if ((s.inventory[item] ?? 0) < 1) return no('None left. The shop has more.');
          const max = maxHp(c);
          if (e.kind === 'revive') {
            if (!care.isNapping(c)) return no(`${c.nickname} is already awake.`);
            set({ ...put(s, { ...c, hp: max * e.pct }), inventory: addItem(s.inventory, item, -1) });
            return OK;
          }
          if (e.kind === 'heal') {
            if (care.isNapping(c)) return no('A napping companion needs a Wake-up Feather or some Rest.');
            if (c.hp >= max) return no(`${c.nickname} already feels great.`);
            set({ ...put(s, { ...c, hp: Math.min(max, c.hp + max * e.pct) }), inventory: addItem(s.inventory, item, -1) });
            return OK;
          }
          return no('That does not heal.');
        },

        useHourglass: () => {
          const s = get();
          if ((s.inventory['pocket-hourglass'] ?? 0) < 1) return no('None left. The shop has more.');
          const companions = { ...s.companions };
          for (const uid of s.party) { const c = companions[uid]; if (c) companions[uid] = care.refresh(c); }
          set({ companions, inventory: addItem(s.inventory, 'pocket-hourglass', -1) });
          return OK;
        },

        explore: (zoneId) => {
          const s = get();
          const zone = ZONE_BY_ID[zoneId];
          const lead = s.party.map((u) => s.companions[u]).find((c): c is Companion => c !== undefined && !care.isNapping(c));
          if (topLevel(s) < zone.unlockLevel) return { ok: false, reason: `Reach Lv ${zone.unlockLevel} to visit ${zone.name}.` };
          if (!lead) return { ok: false, reason: 'Everyone is napping.' };
          if (lead.energy < care.EXPLORE_ENERGY) return { ok: false, reason: `${lead.nickname} is too sleepy to explore.` };
          const breeze = breezeFor(dayKey(Date.now()), topLevel(s));
          const result = explore({ zone, leadLevel: lead.level, sinceStarling: s.sinceStarling, totalExplores: s.counters.explore, leadTypes: SPECIES[lead.speciesId].types, met: SPECIES_LIST.filter((x) => s.book[x.id]).map((x) => x.id), breeze: breeze.zoneId === zoneId ? breeze.speciesId : null }, Math.random);
          set({
            ...put(s, { ...lead, energy: lead.energy - care.EXPLORE_ENERGY, hunger: Math.max(0, lead.hunger - 3) }),
            ...bump(s, 'explore'),
            zonesSeen: s.zonesSeen.includes(zoneId) ? s.zonesSeen : [...s.zonesSeen, zoneId],
            ...(result.kind === 'find' ? { inventory: addItem(s.inventory, result.item, result.count) } : { sinceStarling: result.speciesId === STARLING ? 0 : s.sinceStarling + 1 }),
          });
          return { ok: true, result };
        },

        markSeen: (speciesId) => {
          const s = get();
          if (!s.book[speciesId]) set({ book: { ...s.book, [speciesId]: { seen: true, caught: 0, shiny: false } } });
        },

        useItem: (item) => {
          const s = get();
          if ((s.inventory[item] ?? 0) < 1) return false;
          set({ inventory: addItem(s.inventory, item, -1) });
          return true;
        },

        finishMeeting: (r) => {
          const s = get();
          const companions = { ...s.companions };
          const summary = emptySummary();
          const levelBefore = topLevel(s);
          const caught = r.outcome === 'caught';
          share(s, companions, summary, xpForBattle(r.level) * (caught ? FRIEND_SHARE : PARTED_SHARE), s.party[0] ?? '');
          let patch: Partial<SaveData> = {};
          if (caught) {
            const uid = `c${s.nextUid}`;
            const entry = s.book[r.speciesId];
            summary.isNew = (entry?.caught ?? 0) === 0;
            summary.coins = coinsForCatch(r.level) + (summary.isNew ? NEW_SPECIES_REWARD.coins : 0);
            summary.gems = summary.isNew ? NEW_SPECIES_REWARD.gems : 0;
            summary.caughtUid = uid;
            summary.wentToDen = s.party.length >= PARTY_SIZE;
            companions[uid] = {
              uid, speciesId: r.speciesId, nickname: SPECIES[r.speciesId].name, level: r.level, xp: 0, hp: maxHp({ speciesId: r.speciesId, level: r.level }),
              hunger: 60, happiness: 65, energy: 80, shiny: r.shiny, moves: defaultMoves(r.speciesId, r.level), training: noTraining(), metZone: r.zoneId, metAt: Date.now(),
            };
            let counters = bump(s, 'catch');
            if (r.shiny) counters = bump({ ...s, ...counters }, 'shiny');
            patch = {
              nextUid: s.nextUid + 1, ...counters,
              book: { ...s.book, [r.speciesId]: { seen: true, caught: (entry?.caught ?? 0) + 1, shiny: (entry?.shiny ?? false) || r.shiny } },
              ...(summary.wentToDen ? { den: [...s.den, uid] } : { party: [...s.party, uid] }),
            };
          }
          summary.unlocked = opened(levelBefore, companions);
          set({ companions, coins: Math.min(MAX_COINS, s.coins + summary.coins), gems: Math.min(MAX_COINS, s.gems + summary.gems), ...patch });
          return summary;
        },

        finishBout: (r) => {
          const s = get();
          const companions = { ...s.companions };
          const summary = emptySummary();
          const levelBefore = topLevel(s);
          for (const [uid, hp] of Object.entries(r.hp)) { const c = companions[uid]; if (c) companions[uid] = { ...c, hp: Math.max(0, Math.min(maxHp(c), hp)) }; }
          if (r.outcome === 'fled') { set({ companions }); return summary; }
          const won = r.outcome === 'won';
          const patch: Partial<SaveData> = {};
          share(s, companions, summary, r.foes.reduce((n, lv) => n + xpForBattle(lv), 0) * (won ? 1 : LOSS_SHARE), r.activeUid);
          if (won) {
            // A win lifts everyone a little.
            for (const uid of s.party) { const c = companions[uid]; if (c && !care.isNapping(c)) companions[uid] = { ...c, hp: Math.min(maxHp(c), c.hp + maxHp(c) * 0.25) }; }
            summary.coins = r.foes.reduce((n, lv) => n + coinsForWin(lv), 0);
            summary.drop = rollDrop(Math.random);
            if (summary.drop) patch.inventory = addItem(s.inventory, summary.drop, 1);
            Object.assign(patch, bump(s, 'win'));
            const beaten = rungOf(s, r.zoneId);
            // Only the next rival in line moves you up. Rematches and open bouts are for practice.
            if (r.rung === beaten && beaten < RIVALS[r.zoneId].length) {
              patch.zoneWins = { ...s.zoneWins, [r.zoneId]: beaten + 1 };
              if (beaten + 1 >= KEEPSAKE_WINS && !s.keepsakes.includes(r.zoneId)) { summary.keepsake = r.zoneId; patch.keepsakes = [...s.keepsakes, r.zoneId]; }
            }
          }
          summary.unlocked = opened(levelBefore, companions);
          set({ companions, coins: Math.min(MAX_COINS, s.coins + summary.coins), ...patch });
          return summary;
        },

        evolve: (uid) => {
          const s = get();
          const c = companionOf(uid);
          if (!c || !canEvolve(c)) return null;
          const from = SPECIES[c.speciesId];
          const to = from.evolvesTo?.species;
          if (!to) return null;
          const next: Companion = { ...c, speciesId: to, nickname: c.nickname === from.name ? SPECIES[to].name : c.nickname, happiness: 100, energy: Math.min(100, c.energy + 45) };
          // A new form wakes up well, so it can be tried out right away.
          next.hp = maxHp(next);
          const e = s.book[to];
          set({ ...put(s, next), ...bump(s, 'evolve'), book: { ...s.book, [to]: { seen: true, caught: (e?.caught ?? 0) + 1, shiny: (e?.shiny ?? false) || c.shiny } } });
          return to;
        },

        combine: (uid, withUid) => {
          const s = get();
          const a = companionOf(uid); const b = companionOf(withUid);
          const next = a && b ? combined(a, b) : null;
          if (!next) return null;
          const companions = { ...s.companions, [uid]: next };
          delete companions[withUid];
          // If either one travelled with you, the new one does too, in the best place they had.
          const spot = s.party.findIndex((u) => u === uid || u === withUid);
          const party = s.party.filter((u) => u !== uid && u !== withUid);
          if (spot >= 0) party.splice(spot, 0, uid);
          const den = s.den.filter((u) => u !== withUid && (u !== uid || spot < 0));
          const e = s.book[next.speciesId];
          const once = bump(s, 'combine');
          set({ companions, party, den, ...bump({ ...s, ...once }, 'evolve'), book: { ...s.book, [next.speciesId]: { seen: true, caught: (e?.caught ?? 0) + 1, shiny: (e?.shiny ?? false) || next.shiny } } });
          return next.speciesId;
        },

        rename: (uid, name) => { const s = get(); const c = companionOf(uid); if (c) set(put(s, { ...c, nickname: cleanName(name, SPECIES[c.speciesId].name) })); },
        setLead: (uid) => { const s = get(); if (s.party.includes(uid)) set({ party: [uid, ...s.party.filter((u) => u !== uid)] }); },
        moveToParty: (uid) => {
          const s = get();
          if (!s.den.includes(uid)) return no('Already in your party.');
          if (s.party.length >= PARTY_SIZE) return no('Your party is full. Pick someone to swap.');
          set({ party: [...s.party, uid], den: s.den.filter((u) => u !== uid) });
          return OK;
        },
        moveToDen: (uid) => {
          const s = get();
          if (!s.party.includes(uid)) return no('Already in the den.');
          if (s.party.length <= 1) return no('Someone has to keep you company.');
          set({ party: s.party.filter((u) => u !== uid), den: [...s.den, uid] });
          return OK;
        },
        swapWithDen: (partyUid, denUid) => {
          const s = get();
          if (!s.party.includes(partyUid) || !s.den.includes(denUid)) return no('Those two cannot swap.');
          set({ party: s.party.map((u) => (u === partyUid ? denUid : u)), den: s.den.map((u) => (u === denUid ? partyUid : u)) });
          return OK;
        },
        toggleMove: (uid, move) => {
          const s = get();
          const c = companionOf(uid);
          if (!c || !knownMoves(c.speciesId, c.level).includes(move)) return no('Not learned yet.');
          if (c.moves.includes(move)) {
            const left = c.moves.filter((m) => m !== move);
            if (left.length === 0 || ensureUsable(left, c.speciesId) !== left) return no('Keep one starter move, so there is always something to do.');
            set(put(s, { ...c, moves: left }));
            return OK;
          }
          if (c.moves.length >= MAX_EQUIPPED_MOVES) return no('Four moves at most. Tap one to put it away first.');
          set(put(s, { ...c, moves: [...c.moves, move] }));
          return OK;
        },

        buy: (id, currency, count) => {
          const s = get();
          const item = ITEMS[id];
          const price = currency === 'coins' ? item.priceCoins : item.priceGems;
          if (price === null || !Number.isInteger(count) || count < 1) return no('Not for sale that way.');
          const owned = s.inventory[id] ?? 0;
          if (item.permanent && owned > 0) return no('You already own this one.');
          if (owned + count > MAX_STACK) return no(`You can carry ${MAX_STACK} of these.`);
          const total = price * count;
          const wallet = currency === 'coins' ? s.coins : s.gems;
          if (wallet < total) return no(`You need ${total - wallet} more ${currency}.`);
          set({ ...(currency === 'coins' ? { coins: s.coins - total } : { gems: s.gems - total }), inventory: addItem(s.inventory, id, count), ...bump(s, 'spend') });
          return OK;
        },

        buyDecor: (id) => {
          const s = get();
          const d = DECOR_BY_ID[id];
          if (s.decor.includes(id)) return no('Already in your room.');
          if (topLevel(s) < ZONE_BY_ID[d.zoneId].unlockLevel) return no(`Arrives when ${ZONE_BY_ID[d.zoneId].name} opens.`);
          if (s.coins < d.priceCoins) return no(`You need ${d.priceCoins - s.coins} more coins.`);
          set({ coins: s.coins - d.priceCoins, decor: [...s.decor, id], ...bump(s, 'spend') });
          return OK;
        },

        claimGift: () => {
          const s = get();
          const r = DAILY_GIFTS[s.gift.index];
          if (!giftReady(s) || !r) return null;
          set({ ...pay(s, r), gift: { lastDay: dayKey(Date.now()), index: (s.gift.index + 1) % DAILY_GIFTS.length } });
          return r;
        },
        claimQuest: (id) => {
          const s = get();
          const q = QUEST_LIST.find((x) => x.id === id);
          if (!q || !s.quests.ids.includes(id) || s.quests.claimed.includes(id) || s.quests.progress[q.counter] < q.goal) return null;
          set({ ...pay(s, q.reward), quests: { ...s.quests, claimed: [...s.quests.claimed, id] } });
          return q.reward;
        },
        claimQuestBonus: () => {
          const s = get();
          if (s.quests.ids.length !== 3 || s.quests.claimed.length !== 3 || s.quests.bonus) return null;
          set({ ...pay(s, QUEST_BONUS), quests: { ...s.quests, bonus: true } });
          return QUEST_BONUS;
        },
        claimAchievement: (id) => {
          const s = get();
          const a = ACHIEVEMENTS.find((x) => x.id === id);
          if (!a || s.achievements.includes(id) || achievementValue(s, a) < a.goal) return null;
          set({ ...pay(s, a.reward), achievements: [...s.achievements, id] });
          return a.reward;
        },

        setDrawer: (drawerShut) => set({ drawerShut }),
        toggleMute: () => set({ muted: !get().muted }),
        exportSave: () => JSON.stringify({ snuglings: SAVE_VERSION, data: dataOf(get()) }),
        importSave: (text) => {
          try {
            const raw: unknown = JSON.parse(text.trim());
            if (typeof raw !== 'object' || raw === null || !('snuglings' in raw) || !('data' in raw)) return no('That does not look like a Snuglings save.');
            const data = sanitize(raw.data, Date.now());
            if (!data.started) return no('That save has no companions in it.');
            set(data);
            get().tick();
            return OK;
          } catch { return no('That does not look like a Snuglings save.'); }
        },
        reset: () => set({ ...newSave(Date.now()), muted: get().muted }),
      };
    },
    {
      name: SAVE_KEY,
      version: SAVE_VERSION,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => dataOf(s),
      migrate: (old) => old as SaveData, // sanitize() in merge upgrades any older shape
      merge: (saved, current) => ({ ...current, ...sanitize(saved, Date.now()) }),
    },
  ),
);
