import { SPECIES } from '../data/companions';
import type { BaseStats, Companion, MoveId, Species, SpeciesId } from '../types';
import { MAX_LEVEL } from './xpCurve';

export const BLOOM_LEVELS = [12, 22] as const;
export const GROWTH_PER_LEVEL = 0.11;
export const MAX_EQUIPPED_MOVES = 4;

/** Companions that never evolve bloom instead, so a first catch stays useful to the end. */
export function bloomMultiplier(species: Species, level: number): number {
  if (species.evolutionLine) return 1;
  if (level >= BLOOM_LEVELS[1]) return 1.3;
  if (level >= BLOOM_LEVELS[0]) return 1.14;
  return 1;
}

export function statsAt(speciesId: SpeciesId, level: number): BaseStats {
  const sp = SPECIES[speciesId];
  const g = (1 + GROWTH_PER_LEVEL * (level - 1)) * bloomMultiplier(sp, level);
  return {
    hp: Math.round(sp.base.hp * g),
    atk: Math.round(sp.base.atk * g * 10) / 10,
    def: Math.round(sp.base.def * g * 10) / 10,
    spd: Math.round(sp.base.spd * g * 10) / 10,
  };
}

export const maxHp = (c: Pick<Companion, 'speciesId' | 'level'>): number => statsAt(c.speciesId, c.level).hp;

export const knownMoves = (speciesId: SpeciesId, level: number): MoveId[] =>
  SPECIES[speciesId].learnset.filter((l) => l.level <= level).map((l) => l.move);

/** The moves a freshly met companion arrives with: its newest four. */
export function defaultMoves(speciesId: SpeciesId, level: number): MoveId[] {
  return ensureUsable(knownMoves(speciesId, level).slice(-MAX_EQUIPPED_MOVES), speciesId);
}

/** Guarantees one no-cooldown move, so a battle can never lock up. */
export function ensureUsable(moves: MoveId[], speciesId: SpeciesId): MoveId[] {
  const basics = SPECIES[speciesId].learnset.filter((l) => l.level === 1).map((l) => l.move);
  if (moves.some((m) => basics.includes(m))) return moves;
  const best = basics[basics.length - 1];
  if (!best) return moves;
  return [best, ...moves.slice(-(MAX_EQUIPPED_MOVES - 1))];
}

export function canEvolve(c: Pick<Companion, 'speciesId' | 'level'>): boolean {
  const e = SPECIES[c.speciesId].evolvesTo;
  return e !== undefined && c.level >= e.level;
}

export const clampLevel = (level: number): number => Math.min(MAX_LEVEL, Math.max(1, Math.floor(level)));
