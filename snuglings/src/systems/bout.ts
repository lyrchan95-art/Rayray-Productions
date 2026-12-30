import type { Foe } from '../data/rivals';
import { ZONES } from '../data/zones';
import type { ZoneId } from '../types';
import { blowComing, ANSWER_TO, makeWild, type BattleState, type Fighter } from './battleEngine';

/** Rivals learn to bluff from the second age on, and the keeper of each hour does not go down quietly. */
export function foeFighter(zoneId: ZoneId, rung: number | null, team: readonly Foe[], i: number): Fighter | null {
  const f = team[i];
  if (!f) return null;
  const age = ZONES.findIndex((z) => z.id === zoneId);
  return makeWild(f.species, f.level, { feints: rung !== null && (age >= 2 ? rung >= 2 : age === 1 && rung === 4), boss: rung === 4 && i === team.length - 1 });
}

/** Seconds to answer a blow. New keepers get longer, later ages give less. */
export function answerMs(zoneId: ZoneId, wins: number): number {
  const age = Math.max(0, ZONES.findIndex((z) => z.id === zoneId));
  return wins < 4 ? 4500 : 3000 - age * 250;
}

export interface BoutScore { answers: number; right: number; perfect: number; signature: boolean; fallen: number }
export const noScore = (): BoutScore => ({ answers: 0, right: 0, perfect: 0, signature: false, fallen: 0 });
/** Three ways to win well. Each one is worth a fifth more coins. */
export const FLAIR_BONUS = 0.2;
export const flairOf = (s: BoutScore): { id: string; label: string; done: boolean }[] => [
  { id: 'read', label: 'Read them well', done: s.right >= 2 && s.right * 2 > s.answers },
  { id: 'clean', label: 'Two perfect strikes', done: s.perfect >= 2 },
  { id: 'standing', label: 'Nobody fell', done: s.fallen === 0 },
];
export const answerKey = (s: BattleState) => (blowComing(s) && s.intent.read !== 'still' ? ANSWER_TO[s.intent.read] : null);
