import { SPECIES, SPECIES_LIST } from '../data/companions';
import { KEEPSAKE_WINS, ZONES } from '../data/zones';
import type { ZoneId } from '../types';
import { isNapping, isWornOut } from './care';
import { readyPairs } from './combine';
import { speciesCaught, topLevel, type SaveData } from './save';
import { canEvolve } from './stats';

export type GoalAction = 'feed' | 'rest' | 'map' | 'explore' | 'evolve' | 'combine' | 'book' | 'journal' | 'train' | 'fight';
export interface Goal { text: string; action: GoalAction; uid?: string }

const rivalLeft = (s: SaveData, id: ZoneId): string => { const n = KEEPSAKE_WINS - Math.min(KEEPSAKE_WINS - 1, s.zoneWins[id] ?? 0); return n === 1 ? '1 rival left' : `${n} rivals left`; };

/** One gentle suggestion at a time. This is the whole tutorial. */
export function nextGoal(s: SaveData, claimable: number): Goal {
  const lead = s.companions[s.party[0] ?? ''];
  if (!lead) return { text: 'Welcome home', action: 'map' };
  const ready = Object.values(s.companions).find((c) => canEvolve(c));
  if (ready) return { text: `${ready.nickname} is ready to change. Go and see`, action: 'evolve', uid: ready.uid };
  if (s.counters.feed === 0) return { text: `${lead.nickname} has not eaten. Share a snack`, action: 'feed' };
  if (s.party.every((u) => { const c = s.companions[u]; return !c || isNapping(c); })) return { text: 'Everyone is worn out. A rest will fix that', action: 'rest' };
  if (s.counters.explore === 0) return { text: 'Something is rustling in the meadow. Go and look', action: 'explore' };
  if (s.counters.catch === 0) return { text: 'Read its mood, earn its trust, then invite it home', action: 'explore' };
  if (isWornOut(lead)) return { text: `${lead.nickname} is worn out. A free rest fixes that`, action: 'rest' };
  if (s.counters.win === 0) return { text: 'Wren Barley is waiting at the ring', action: 'fight' };
  if (s.counters.train === 0) return { text: `Drill ${lead.nickname} before the next bout`, action: 'train' };
  // Shown until it has been done once. After that the Party screen keeps count, and keeping both is fine too.
  const pair = s.counters.combine === 0 ? readyPairs(s.companions)[0] : undefined;
  if (pair) return { text: `Two ${SPECIES[pair.speciesId].name} can become one bigger one`, action: 'combine', uid: pair.uid };
  const napper = s.party.map((u) => s.companions[u]).find((c) => c !== undefined && isNapping(c));
  if (napper) return { text: `${napper.nickname} is out cold. Rest wakes everyone`, action: 'rest' };
  if (claimable > 0) return { text: claimable === 1 ? 'A present is waiting for you' : `${claimable} presents are waiting for you`, action: 'journal' };
  const top = topLevel(s);
  const locked = ZONES.find((z) => z.unlockLevel > top);
  if (locked) return { text: `Lv ${locked.unlockLevel} opens ${locked.name} (now Lv ${top})`, action: 'map' };
  const hour = ZONES.find((z) => !s.keepsakes.includes(z.id));
  if (hour) return { text: `${rivalLeft(s, hour.id)} at the ring in ${hour.name}`, action: 'fight' };
  const n = speciesCaught(s);
  return n < SPECIES_LIST.length ? { text: `${n} of ${SPECIES_LIST.length} companions found`, action: 'book' } : { text: 'Everyone is home. Well done, Keeper', action: 'book' };
}
