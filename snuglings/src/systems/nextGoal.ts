import { ZONES } from '../data/zones';
import { isNapping, isWornOut } from './care';
import { speciesCaught, topLevel, type SaveData } from './save';
import { canEvolve } from './stats';

export type GoalAction = 'feed' | 'rest' | 'map' | 'explore' | 'evolve' | 'book' | 'journal';
export interface Goal { text: string; action: GoalAction; uid?: string }

/** One gentle suggestion at a time. This is the whole tutorial. */
export function nextGoal(s: SaveData, claimable: number): Goal {
  const lead = s.companions[s.party[0] ?? ''];
  if (!lead) return { text: 'Welcome home', action: 'map' };
  const ready = Object.values(s.companions).find((c) => canEvolve(c));
  if (ready) return { text: `${ready.nickname} is glowing. Go and see!`, action: 'evolve', uid: ready.uid };
  if (s.counters.feed === 0) return { text: `${lead.nickname}'s tummy is rumbling. Share a snack`, action: 'feed' };
  if (s.party.every((u) => { const c = s.companions[u]; return !c || isNapping(c); })) return { text: 'Everyone is napping. A rest will wake them', action: 'rest' };
  if (s.counters.explore === 0) return { text: 'Something is rustling in the meadow. Explore!', action: 'explore' };
  if (s.counters.catch === 0) return { text: 'Make a wild friend: toss an orb in battle', action: 'explore' };
  if (isWornOut(lead)) return { text: `${lead.nickname} is worn out. A free rest fixes that`, action: 'rest' };
  const napper = s.party.map((u) => s.companions[u]).find((c) => c !== undefined && isNapping(c));
  if (napper) return { text: `${napper.nickname} is napping. Rest wakes everyone`, action: 'rest' };
  if (claimable > 0) return { text: claimable === 1 ? 'A present is waiting for you' : `${claimable} presents are waiting for you`, action: 'journal' };
  const top = topLevel(s);
  const locked = ZONES.find((z) => z.unlockLevel > top);
  if (locked) return { text: `Lv ${locked.unlockLevel} opens ${locked.name} (now Lv ${top})`, action: 'map' };
  const hour = ZONES.find((z) => !s.keepsakes.includes(z.id));
  if (hour) return { text: `A lost hour is still out in ${hour.name}`, action: 'map' };
  const n = speciesCaught(s);
  return n < 24 ? { text: `${n} of 24 friends found`, action: 'book' } : { text: 'Every friend is home. Well done, Keeper', action: 'book' };
}
