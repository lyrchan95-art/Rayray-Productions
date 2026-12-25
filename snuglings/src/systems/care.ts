import { ITEMS } from '../data/items';
import type { Companion, ItemId } from '../types';
import { clamp } from './rng';
import { maxHp } from './stats';

const HOUR = 3_600_000;
export const OFFLINE_CAP_HOURS = 8;
/** Needs drift down but stop here. A companion gets peckish, never miserable. */
export const NEED_FLOOR = 20;
export const HUNGER_PER_HOUR = 7;
export const HAPPINESS_PER_HOUR = 5;
export const ENERGY_PER_HOUR = 25;
/** share of full health per hour: an hour away heals completely */
export const HP_PCT_PER_HOUR = 1;

export const EXPLORE_ENERGY = 8;
export const TRAIN_ENERGY = 15;
export const REST_ENERGY = 45;
export const REST_HP = 1;
/** below this share of health a companion is worn out: the game suggests a nap before another trip */
export const WORN_OUT = 0.4;
/** a napper left alone wakes by itself after an hour, fully healed */
export const NAP_WAKE_HP = 1;

const drift = (value: number, loss: number): number => (value <= NEED_FLOOR ? value : Math.max(NEED_FLOOR, value - loss));

/** Applies real time passing. Capped, floored, and it heals: coming back is always good news. */
export function passTime(c: Companion, elapsedMs: number): Companion {
  const hours = clamp(elapsedMs, 0, OFFLINE_CAP_HOURS * HOUR) / HOUR;
  if (hours <= 0) return c;
  const max = maxHp(c);
  return {
    ...c,
    hunger: drift(c.hunger, HUNGER_PER_HOUR * hours),
    happiness: drift(c.happiness, HAPPINESS_PER_HOUR * hours),
    energy: Math.min(100, c.energy + ENERGY_PER_HOUR * hours),
    // Below 1 health the number counts the hours napped, so nobody ever wakes up at 1 health.
    hp: isNapping(c) ? (c.hp + hours >= 1 ? max * NAP_WAKE_HP : c.hp + hours) : Math.min(max, c.hp + max * HP_PCT_PER_HOUR * hours),
  };
}

const up = (v: number, by: number): number => clamp(v + by, 0, 100);

export function feed(c: Companion, itemId: ItemId): Companion {
  const e = ITEMS[itemId].effect;
  if (e.kind !== 'food') return c;
  return { ...c, hunger: up(c.hunger, e.hunger), happiness: up(c.happiness, e.happiness), energy: up(c.energy, e.energy) };
}
/** Free porridge, offered only when the pantry is empty, so nobody is ever stuck hungry. */
export const feedPorridge = (c: Companion): Companion => ({ ...c, hunger: up(c.hunger, 20) });

export function play(c: Companion, toy: ItemId): Companion {
  const e = ITEMS[toy].effect;
  if (e.kind !== 'toy') return c;
  return { ...c, happiness: up(c.happiness, e.happiness), energy: up(c.energy, -e.energy) };
}
export function groom(c: Companion): Companion {
  const e = ITEMS.brush.effect;
  return e.kind === 'groom' ? { ...c, happiness: up(c.happiness, e.happiness) } : c;
}
/** Free, always available, wakes nappers. This is what makes a dead end impossible. */
export function rest(c: Companion): Companion {
  const max = maxHp(c);
  return { ...c, energy: up(c.energy, REST_ENERGY), hp: Math.min(max, Math.max(0, c.hp) + max * REST_HP) };
}
export const refresh = (c: Companion): Companion => ({ ...c, energy: 100, hp: maxHp(c) });

export const isNapping = (c: Pick<Companion, 'hp'>): boolean => c.hp < 1;
export const isWornOut = (c: Companion): boolean => c.hp < maxHp(c) * WORN_OUT;
export const isCozy = (c: Pick<Companion, 'hunger' | 'happiness' | 'energy'>): boolean => c.hunger >= 70 && c.happiness >= 70 && c.energy >= 40;

export type Mood = 'napping' | 'hungry' | 'sleepy' | 'bored' | 'cozy' | 'content';
export function moodOf(c: Companion): Mood {
  if (isNapping(c)) return 'napping';
  if (c.hunger < 40) return 'hungry';
  if (c.energy < 25 || isWornOut(c)) return 'sleepy';
  if (c.happiness < 40) return 'bored';
  return isCozy(c) ? 'cozy' : 'content';
}
