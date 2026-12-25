/** A function returning a number in [0, 1). Every system takes one so tests can be repeated exactly. */
export type Rng = () => number;

export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const randInt = (rng: Rng, min: number, max: number): number => min + Math.floor(rng() * (max - min + 1));

export function pick<T>(rng: Rng, list: readonly T[]): T {
  const value = list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  if (value === undefined) throw new Error('pick() needs a non-empty list');
  return value;
}

export function pickWeighted<T>(rng: Rng, list: readonly { value: T; weight: number }[]): T {
  const total = list.reduce((sum, e) => sum + e.weight, 0);
  let roll = rng() * total;
  for (const e of list) {
    roll -= e.weight;
    if (roll < 0) return e.value;
  }
  const last = list[list.length - 1];
  if (!last) throw new Error('pickWeighted() needs a non-empty list');
  return last.value;
}

export const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));
