import { defaultMoves, maxHp } from '../src/systems/stats';
import type { Companion, SpeciesId } from '../src/types';
export function companion(speciesId: SpeciesId, level: number, over: Partial<Companion> = {}): Companion {
  const c: Companion = { uid: `t-${speciesId}`, speciesId, nickname: speciesId, level, xp: 0, hp: 0, hunger: 60, happiness: 60, energy: 100, shiny: false, moves: defaultMoves(speciesId, level), training: { atk: 0, def: 0, spd: 0 }, metZone: 'home', metAt: 0 };
  return { ...c, hp: maxHp(c), ...over };
}
