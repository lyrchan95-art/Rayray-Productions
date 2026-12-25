import type { ItemId, Reward, SpeciesId } from '../types';
import type { Rng } from './rng';

export const coinsForWin = (wildLevel: number): number => 12 + 3 * wildLevel;
export const coinsForCatch = (wildLevel: number): number => 8 + 2 * wildLevel;
export const NEW_SPECIES_REWARD: Reward = { coins: 25, gems: 1 };
export const ORB_DROP_CHANCE = 0.4;
export const rollDrop = (rng: Rng): ItemId | null => (rng() < ORB_DROP_CHANCE ? 'cozy-orb' : null);

export interface CatchRecord { speciesId: SpeciesId; isNew: boolean }
