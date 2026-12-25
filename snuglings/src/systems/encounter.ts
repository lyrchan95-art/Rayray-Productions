import { STARLING, STARLING_BASE, STARLING_STEP } from '../data/zones';
import type { ItemId, SpeciesId, Zone } from '../types';
import { clamp, pickWeighted, randInt, type Rng } from './rng';

export const SHINY_CHANCE = 1 / 48;
export const FIND_CHANCE = 0.14;
export const BREEZE_MULT = 2.5;

export interface EncounterContext {
  zone: Zone;
  leadLevel: number;
  sinceStarling: number;
  totalExplores: number;
  /** today's featured species, if it lives here */
  breeze: SpeciesId | null;
}
export type ExploreResult =
  | { kind: 'encounter'; speciesId: SpeciesId; level: number; shiny: boolean }
  | { kind: 'find'; item: ItemId; count: number };

export const starlingChance = (since: number): number => Math.min(0.15, STARLING_BASE + STARLING_STEP * Math.max(0, since - 20));

/** Wild levels sit just under or at your lead's level, inside the zone's band. */
export function wildLevel(zone: Zone, leadLevel: number, rng: Rng): number {
  return clamp(leadLevel + randInt(rng, -2, 0), zone.minLevel, zone.maxLevel);
}

export function explore(ctx: EncounterContext, rng: Rng): ExploreResult {
  // The first two trips are always friendly faces, and the very first one is an easy one.
  if (ctx.totalExplores >= 2 && rng() < FIND_CHANCE) {
    const item = pickWeighted<ItemId>(rng, [
      { value: 'berry-snack', weight: 35 }, { value: 'cozy-orb', weight: 30 }, { value: 'mini-potion', weight: 15 },
      { value: 'swift-candy', weight: 8 }, { value: 'great-orb', weight: 8 }, { value: 'honey-cake', weight: 4 },
    ]);
    return { kind: 'find', item, count: item === 'cozy-orb' || item === 'berry-snack' ? 2 : 1 };
  }
  if (ctx.totalExplores === 0) return { kind: 'encounter', speciesId: ctx.zone.wild[0]?.species ?? 'petalit', level: ctx.zone.minLevel, shiny: false };
  const shiny = rng() < SHINY_CHANCE;
  const level = wildLevel(ctx.zone, ctx.leadLevel, rng);
  if (rng() < starlingChance(ctx.sinceStarling)) return { kind: 'encounter', speciesId: STARLING, level, shiny };
  const speciesId = pickWeighted(rng, ctx.zone.wild.map((w) => ({ value: w.species, weight: w.weight * (w.species === ctx.breeze ? BREEZE_MULT : 1) })));
  return { kind: 'encounter', speciesId, level, shiny };
}
