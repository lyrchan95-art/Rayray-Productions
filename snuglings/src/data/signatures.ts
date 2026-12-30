import type { TypeId } from '../types';

/** One per type. The line is shown as the lights go down. */
export const SIGNATURES: Record<TypeId, { name: string; line: string }> = {
  fire: { name: 'The Last Kiln', line: 'It was lit before there were cities.' },
  water: { name: 'Drowned Bells', line: 'Somewhere below, a whole town is ringing.' },
  grass: { name: 'The First Forest', line: 'It remembers being everywhere.' },
  electric: { name: 'Every Storm at Once', line: 'A thousand summers, all in one second.' },
  ice: { name: 'The Long Winter', line: 'It lasted an age. This is the short version.' },
  earth: { name: 'Old Mountain', line: 'It has not moved since the world was new. Until now.' },
  shadow: { name: 'Before the Lamps', line: 'This is how dark it used to be.' },
  light: { name: 'First Morning', line: 'Nobody had seen one yet.' },
};
