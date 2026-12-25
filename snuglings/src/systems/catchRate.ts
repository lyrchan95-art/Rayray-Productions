import { SPECIES } from '../data/companions';
import type { SpeciesId } from '../types';
import { clamp, type Rng } from './rng';

export interface CatchInput {
  speciesId: SpeciesId;
  hp: number;
  maxHp: number;
  orbMultiplier: number;
  /** level of your active companion minus the wild one's */
  levelEdge: number;
  failedThrows: number;
  drowsy: boolean;
  /** the very first throw of a new game always works */
  firstEver: boolean;
}

export const MIN_CATCH = 0.08;
export const MAX_CATCH = 0.97;

export function catchChance(i: CatchInput): number {
  if (i.firstEver) return 1;
  const tired = 1 + 1.5 * (1 - clamp(i.hp / i.maxHp, 0, 1));
  const edge = clamp(1 + 0.03 * i.levelEdge, 0.7, 1.15);
  const base = SPECIES[i.speciesId].catchRate * tired * i.orbMultiplier * edge * (i.drowsy ? 1.25 : 1);
  return clamp(base + 0.08 * i.failedThrows, MIN_CATCH, MAX_CATCH);
}

/** Wobbles are only theatre: a near miss shows more of them. */
export function throwOrb(chance: number, rng: Rng): { caught: boolean; wobbles: 1 | 2 | 3 } {
  const roll = rng();
  if (roll < chance) return { caught: true, wobbles: 3 };
  const miss = (roll - chance) / Math.max(0.0001, 1 - chance);
  return { caught: false, wobbles: miss < 0.34 ? 3 : miss < 0.67 ? 2 : 1 };
}

export const catchLabel = (chance: number): string =>
  chance >= 0.8 ? 'Nearly certain' : chance >= 0.55 ? 'Good chance' : chance >= 0.3 ? 'Maybe' : 'Shy';
