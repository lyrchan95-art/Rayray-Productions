import type { BaseStats, Companion, StatId, Training } from '../types';
import { statsAt } from './stats';

export const STATS: readonly StatId[] = ['atk', 'def', 'spd'];
/** Each point is a permanent +2% to one stat. */
export const TRAIN_STEP = 0.02;
export const MAX_PER_STAT = 10;
/** Two stats can be finished, not three, so a companion ends up with a style. */
export const MAX_TRAINING = 20;
export const noTraining = (): Training => ({ atk: 0, def: 0, spd: 0 });

export const trainedPoints = (t: Training): number => t.atk + t.def + t.spd;
/** Every level makes room for one more point. */
export const trainingRoom = (level: number): number => Math.min(MAX_TRAINING, level);
export const pointsFor = (score: number): 1 | 2 => (score >= 0.75 ? 2 : 1);

export function addTraining(c: Pick<Companion, 'level' | 'training'>, stat: StatId, points: number): { training: Training; gained: number } {
  const gained = Math.max(0, Math.min(points, MAX_PER_STAT - c.training[stat], trainingRoom(c.level) - trainedPoints(c.training)));
  return { training: { ...c.training, [stat]: c.training[stat] + gained }, gained };
}

/** What a companion really brings to a bout: its species, its level and its training. */
export function statsOf(c: Pick<Companion, 'speciesId' | 'level' | 'training'>): BaseStats {
  const st = statsAt(c.speciesId, c.level);
  const up = (id: StatId): number => Math.round(st[id] * (1 + TRAIN_STEP * c.training[id]) * 10) / 10;
  return { hp: st.hp, atk: up('atk'), def: up('def'), spd: up('spd') };
}
