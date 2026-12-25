import { clamp, pick, type Rng } from './rng';

/** Meeting a wild companion: read its mood, answer it, earn trust, then invite it home. Nobody is hurt. */
export type Approach = 'snack' | 'play' | 'still';
export type WildMood = 'hungry' | 'curious' | 'wary';
export const APPROACHES: readonly Approach[] = ['snack', 'play', 'still'];
export const ANSWER: Record<WildMood, Approach> = { hungry: 'snack', curious: 'play', wary: 'still' };
/** What the mood looks like from where you stand. */
export const CUES: Record<WildMood, readonly string[]> = {
  hungry: ['Its nose is working. It can smell your bag.', 'It keeps glancing at your pockets.', 'Its stomach growls. It pretends that was the wind.'],
  curious: ['It nudges a pebble your way and waits.', 'It circles you once, ready to race.', 'It crouches, tail up. It wants a game.'],
  wary: ['It stops at the edge of the path and watches your hands.', 'One step back. Its ears are flat.', 'It has gone very quiet. So should you.'],
};
export const REPLIES: Record<Approach, { right: string; wrong: string }> = {
  snack: { right: 'It takes the food from your hand.', wrong: 'It sniffs the food and looks away.' },
  play: { right: 'It joins in, and it plays to win.', wrong: 'That was too sudden. It steps back.' },
  still: { right: 'You wait. It comes closer by itself.', wrong: 'You wait. It gets bored.' },
};

export const PATIENCE = 5;
export const SHINY_PATIENCE = 8;
export const RIGHT = 30;
/** a wrong read costs patience and earns nothing */
export const WRONG = 0;

export interface Meeting { trust: number; patience: number; mood: WildMood; cue: string }

/** A lead that is well looked after vouches for you. */
export const openingTrust = (cozyLead: boolean): number => (cozyLead ? 20 : 8);
const nextMood = (rng: Rng, last: WildMood | null, hasFood: boolean): WildMood => pick(rng, (['hungry', 'curious', 'wary'] as const).filter((m) => m !== last && (hasFood || m !== 'hungry')));
const withMood = (rng: Rng, m: Omit<Meeting, 'mood' | 'cue'>, last: WildMood | null, hasFood: boolean): Meeting => { const mood = nextMood(rng, last, hasFood); return { ...m, mood, cue: pick(rng, CUES[mood]) }; };

export const startMeeting = (rng: Rng, o: { cozyLead: boolean; shiny: boolean; hasFood: boolean }): Meeting =>
  withMood(rng, { trust: openingTrust(o.cozyLead), patience: o.shiny ? SHINY_PATIENCE : PATIENCE }, null, o.hasFood);

export function approach(m: Meeting, a: Approach, hasFood: boolean, rng: Rng): { meeting: Meeting; right: boolean; gained: number } {
  const right = ANSWER[m.mood] === a;
  const trust = clamp(m.trust + (right ? RIGHT : WRONG), 0, 100);
  return { right, gained: trust - m.trust, meeting: withMood(rng, { trust, patience: m.patience - 1 }, m.mood, hasFood) };
}
/** An invitation it was not ready for costs twice the patience, never trust. */
export const turnedDown = (m: Meeting): Meeting => ({ ...m, patience: m.patience - 2 });
