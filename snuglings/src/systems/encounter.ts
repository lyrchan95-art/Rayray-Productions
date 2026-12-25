import { SPECIES } from '../data/companions';
import { STARLING, STARLING_BASE, STARLING_STEP } from '../data/zones';
import type { ItemId, SpeciesId, TypeId, Zone } from '../types';
import { clamp, pickWeighted, randInt, type Rng } from './rng';
import { typeMultiplier } from './typeChart';

export const SHINY_CHANCE = 1 / 48;
export const FIND_CHANCE = 0.14;
export const BREEZE_MULT = 2.5;

export interface EncounterContext {
  zone: Zone;
  leadLevel: number;
  sinceStarling: number;
  totalExplores: number;
  leadTypes: readonly TypeId[];
  /** species already in the book */
  met: readonly SpeciesId[];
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

/** Whoever is passing the ring today: a local companion near your lead's level. */
export function openFoe(zone: Zone, leadLevel: number, rng: Rng): { species: SpeciesId; level: number } {
  const locals = zone.wild.filter((w) => SPECIES[w.species].rarity !== 'rare');
  return { species: pickWeighted(rng, locals.map((w) => ({ value: w.species, weight: w.weight }))), level: wildLevel(zone, leadLevel, rng) };
}

/** For the first five trips: nobody your starter is weak against, and new faces before repeats. */
export const GENTLE_TRIPS = 5;
function wildFor(ctx: EncounterContext): Zone['wild'] {
  if (ctx.totalExplores >= GENTLE_TRIPS) return ctx.zone.wild;
  const fair = ctx.zone.wild.filter((w) => SPECIES[w.species].types.every((t) => typeMultiplier(t, ctx.leadTypes) <= 1));
  const fresh = fair.filter((w) => !ctx.met.includes(w.species));
  return fresh.length > 0 ? fresh : fair.length > 0 ? fair : ctx.zone.wild;
}
/** The first wild friend never shrugs off your starter's own moves. */
const easyFirst = (ctx: EncounterContext): SpeciesId =>
  (ctx.zone.wild.find((w) => ctx.leadTypes.every((t) => typeMultiplier(t, SPECIES[w.species].types) >= 1)) ?? ctx.zone.wild[0])?.species ?? 'petalit';

export function explore(ctx: EncounterContext, rng: Rng): ExploreResult {
  // The first two trips are always friendly faces, and the very first one is an easy one.
  if (ctx.totalExplores >= 2 && rng() < FIND_CHANCE) {
    const item = pickWeighted<ItemId>(rng, [
      { value: 'berry-snack', weight: 35 }, { value: 'cozy-orb', weight: 30 }, { value: 'mini-potion', weight: 15 },
      { value: 'swift-candy', weight: 8 }, { value: 'great-orb', weight: 8 }, { value: 'honey-cake', weight: 4 },
    ]);
    return { kind: 'find', item, count: item === 'cozy-orb' || item === 'berry-snack' ? 2 : 1 };
  }
  if (ctx.totalExplores === 0) return { kind: 'encounter', speciesId: easyFirst(ctx), level: ctx.zone.minLevel, shiny: false };
  const shiny = rng() < SHINY_CHANCE;
  const level = wildLevel(ctx.zone, ctx.leadLevel, rng);
  if (rng() < starlingChance(ctx.sinceStarling)) return { kind: 'encounter', speciesId: STARLING, level, shiny };
  const speciesId = pickWeighted(rng, wildFor(ctx).map((w) => ({ value: w.species, weight: w.weight * (w.species === ctx.breeze ? BREEZE_MULT : 1) })));
  return { kind: 'encounter', speciesId, level, shiny };
}
