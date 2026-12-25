import type { TypeId } from '../types';

export const STRONG = 1.2;
export const WEAK = 0.85;
/** two-type companions never take more than this, so no matchup is hopeless */
export const MAX_MULTIPLIER = 1.3;

/** attacker -> types it is strong against */
const STRONG_VS: Record<TypeId, TypeId[]> = {
  fire: ['grass', 'ice'],
  water: ['fire', 'earth'],
  grass: ['water', 'earth'],
  electric: ['water', 'light'],
  ice: ['grass', 'electric'],
  earth: ['electric', 'fire'],
  shadow: ['ice', 'light'],
  light: ['shadow', 'ice'],
};

/** attacker -> types that shrug it off */
const WEAK_VS: Record<TypeId, TypeId[]> = {
  fire: ['water', 'earth'],
  water: ['grass', 'electric'],
  grass: ['fire', 'ice'],
  electric: ['earth', 'grass'],
  ice: ['fire', 'water'],
  earth: ['grass', 'shadow'],
  shadow: ['fire', 'electric'],
  light: ['fire', 'grass'],
};

export const TYPES: TypeId[] = ['fire', 'water', 'grass', 'electric', 'ice', 'earth', 'shadow', 'light'];

export function typeMultiplier(attack: TypeId | null, defender: readonly TypeId[]): number {
  if (attack === null) return 1;
  return Math.min(MAX_MULTIPLIER, defender.reduce((m, d) => {
    if (STRONG_VS[attack].includes(d)) return m * STRONG;
    if (WEAK_VS[attack].includes(d)) return m * WEAK;
    return m;
  }, 1));
}

export const strongAgainst = (t: TypeId): TypeId[] => STRONG_VS[t];
export const weakAgainst = (t: TypeId): TypeId[] => WEAK_VS[t];
