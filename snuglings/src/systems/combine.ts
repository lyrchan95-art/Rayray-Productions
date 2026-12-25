import { SPECIES } from '../data/companions';
import type { Companion, SpeciesId, Training } from '../types';
import { knownMoves, MAX_EQUIPPED_MOVES, maxHp } from './stats';
import { addTraining, noTraining, STATS, statsOf, trainedPoints } from './training';

/** What a companion grows into: by level for the three families, by combining for everyone. */
export const nextForm = (id: SpeciesId): SpeciesId | null => SPECIES[id].evolvesTo?.species ?? SPECIES[id].combinesTo ?? null;

/** Everyone this companion could combine with. The least raised comes first, so nobody loses a favourite by accident. */
export function partnersFor(all: Readonly<Record<string, Companion>>, uid: string): Companion[] {
  const c = all[uid];
  if (!c || !nextForm(c.speciesId)) return [];
  const worth = (x: Companion): number => x.level + trainedPoints(x.training) + (x.shiny ? 50 : 0) + (x.nickname === SPECIES[x.speciesId].name ? 0 : 25);
  return Object.values(all).filter((x) => x.uid !== uid && x.speciesId === c.speciesId).sort((a, b) => worth(a) - worth(b));
}

/** One entry for each kind that can combine now, named by its highest-level member. */
export function readyPairs(all: Readonly<Record<string, Companion>>): Companion[] {
  const best = new Map<SpeciesId, Companion>();
  for (const c of Object.values(all)) {
    const top = best.get(c.speciesId);
    if (partnersFor(all, c.uid).length > 0 && (!top || c.level > top.level)) best.set(c.speciesId, c);
  }
  return [...best.values()].sort((a, b) => b.level - a.level);
}

/** Two of a kind become one of the next kind. The best of both is kept: level, drills and sparkle. */
export function combined(keep: Companion, other: Companion): Companion | null {
  const to = nextForm(keep.speciesId);
  if (!to || keep.uid === other.uid || keep.speciesId !== other.speciesId) return null;
  const ahead = other.level > keep.level || (other.level === keep.level && other.xp > keep.xp) ? other : keep;
  const { level, xp } = ahead;
  // The better score in each stat, within the usual limits. The higher-trained stats are filled first.
  const best = (id: keyof Training): number => Math.max(keep.training[id], other.training[id]);
  const training = [...STATS].sort((a, b) => best(b) - best(a)).reduce((t, id) => addTraining({ level, training: t }, id, best(id)).training, noTraining());
  const moves = [...keep.moves];
  for (const m of [...other.moves, ...knownMoves(to, level)]) if (moves.length < MAX_EQUIPPED_MOVES && !moves.includes(m)) moves.push(m);
  const next: Companion = {
    ...keep, speciesId: to, level, xp, training, moves, shiny: keep.shiny || other.shiny,
    nickname: keep.nickname === SPECIES[keep.speciesId].name ? SPECIES[to].name : keep.nickname,
    hunger: Math.max(keep.hunger, other.hunger), happiness: 100, energy: 100,
  };
  return { ...next, hp: maxHp(next) };
}

/** One number for how hard a companion is to beat. */
export function powerOf(c: Pick<Companion, 'speciesId' | 'level' | 'training'>): number {
  const s = statsOf(c);
  return Math.round(s.hp * 0.5 + s.atk * 2 + s.def * 2 + s.spd);
}
