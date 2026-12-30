import type { Read, Reaction } from '../systems/battleEngine';
import type { UiIconId } from './ui';

/** What you see before a blow lands. Learn to read them. */
export const TELLS: Record<Read, readonly string[]> = {
  quick: ['It is up on its toes.', 'Small steps. Fast ones.', 'Its eyes flick to your left.', 'It cannot keep still.'],
  heavy: ['It sinks low and breathes in.', 'The ground creaks under it.', 'It is winding all the way back.', 'It is taking its time. That is worse.'],
  trick: ['It is smiling at something.', 'It circles you, humming.', 'It will not meet your eye.', 'Something in the air smells wrong.'],
  still: ['It has stopped to catch its breath. An opening.', 'It is fixing its stance, not watching you. An opening.', 'Its guard is down for a moment. An opening.'],
};
export const FEINT_LINES = ['No. It was bluffing.', 'Wait. That is not it.', 'It changes its mind halfway.'] as const;
export const REACTIONS: readonly { id: Reaction; label: string; note: string; icon: UiIconId; tone: string }[] = [
  { id: 'counter', label: 'Counter', note: 'Beats fast', icon: 'bout', tone: 'g-coral' },
  { id: 'dodge', label: 'Dodge', note: 'Beats heavy', icon: 'dash', tone: 'g-sky' },
  { id: 'brace', label: 'Brace', note: 'Beats tricky', icon: 'guard', tone: 'g-mint' },
];
