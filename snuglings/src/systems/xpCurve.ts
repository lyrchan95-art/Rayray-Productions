import type { Companion } from '../types';

export const MAX_LEVEL = 40;

/** XP needed to go from `level` to `level + 1`. */
export const xpToNext = (level: number): number => Math.round(12 + 6 * level + 1.1 * level * level);

/** XP for beating a companion of this level in the ring. */
export const xpForBattle = (wildLevel: number): number => 8 + 6 * wildLevel;

/** Party members who watched from the sidelines learn this share. */
export const SIDELINE_SHARE = 0.5;
/** Making a friend teaches less than a bout, and a meeting that comes to nothing still teaches a little. */
export const FRIEND_SHARE = 0.6;
export const PARTED_SHARE = 0.2;
/** Losing still teaches something. */
export const LOSS_SHARE = 0.3;

export const xpForTraining = (level: number, score: number): number => Math.max(1, Math.round((3 + 1.3 * level) * (0.4 + 0.8 * score)));

/** A cared-for companion learns faster. Neglect never slows it below 1x. */
export function careXpBonus(c: Pick<Companion, 'happiness' | 'hunger' | 'energy'>): number {
  return 1 + (c.happiness >= 70 ? 0.15 : 0) + (c.hunger >= 70 ? 0.1 : 0);
}

export function addXp(level: number, xp: number, gained: number): { level: number; xp: number; levelsGained: number } {
  let l = level;
  let x = xp + Math.max(0, Math.round(gained));
  while (l < MAX_LEVEL && x >= xpToNext(l)) {
    x -= xpToNext(l);
    l += 1;
  }
  return { level: l, xp: l >= MAX_LEVEL ? 0 : x, levelsGained: l - level };
}
