import type { SpeciesId, ZoneId } from '../types';

export interface Foe { species: SpeciesId; level: number }
export interface Rival { name: string; title: string; line: string; team: readonly Foe[] }
const foe = (species: SpeciesId, level: number): Foe => ({ species, level });

/** Five keepers wait in the ring of each age. Later ones bring more than one companion, and the fifth holds that age's lost hour. From the third age on, the fifth has combined one too. */
export const RIVALS: Record<ZoneId, readonly Rival[]> = {
  'sunpetal-meadow': [
    { name: 'Wren Barley', title: 'Gleaner', line: 'I only fight in the afternoon. You are in luck.', team: [foe('petalit', 2)] },
    { name: 'Osk Tallow', title: 'Beekeeper', line: 'Mind the stripes. They are load-bearing.', team: [foe('emberbee', 3)] },
    { name: 'Marrow Finch', title: 'Fence mender', line: 'I have never lost to anyone standing on that side.', team: [foe('sparkit', 4)] },
    { name: 'Dame Oatley', title: 'Baker', line: 'Quickly, please. I have loaves in.', team: [foe('sparkit', 4), foe('petalit', 5)] },
    { name: 'The Miller', title: 'Holds the noon', line: 'Lunch has lasted four hundred years. Why would I end it for you?', team: [foe('sparkit', 5), foe('emberbee', 6)] },
  ],
  'ember-ridge': [
    { name: 'Coll Ashby', title: 'Stoker', line: 'It gets hotter the longer you stand there.', team: [foe('cindermole', 6)] },
    { name: 'Tamsin Clay', title: 'Glazier', line: 'Everything I own is fragile, except this one.', team: [foe('flinty', 7)] },
    { name: 'Brother Slag', title: 'Bell founder', line: 'I will hum while you lose. It is a habit.', team: [foe('flinty', 7), foe('sparkit', 8)] },
    { name: 'Ina Crucible', title: 'Assayer', line: 'Let me see what you are made of. Professionally.', team: [foe('cindermole', 8), foe('emberlynx', 9)] },
    { name: 'The Potter', title: 'Holds the dusk', line: 'I threw ten thousand evenings. I kept one.', team: [foe('cindermole', 9), foe('flinty', 9), foe('emberlynx', 10)] },
  ],
  'whisper-woods': [
    { name: 'Lisk', title: 'Wick trimmer', line: 'Speak softly. Swing however you like.', team: [foe('leafdeer', 11)] },
    { name: 'Orrin Vell', title: 'Toll keeper', line: 'There is no toll. There is only me.', team: [foe('mossback', 12)] },
    { name: 'Nan Hollow', title: 'Mushroom judge', line: 'Second prize, nine years running. Not tonight.', team: [foe('leafdeer', 12), foe('shroomie', 13)] },
    { name: 'Quill Dusk', title: 'Map forger', line: 'You are not lost. I drew it that way.', team: [foe('leafdeer', 12), foe('shadowmoth', 14)] },
    { name: 'The Lamplighter', title: 'Holds the hour of lamps', line: 'So you are the one who has been following my lights.', team: [foe('shadowmoth', 13), foe('sporewarden', 14)] },
  ],
  'dewdrop-shores': [
    { name: 'Jory Kelp', title: 'Rope maker', line: 'I know four hundred knots. This one is called losing.', team: [foe('tidepup', 16)] },
    { name: 'Sable Marsh', title: 'Smuggler', line: 'You did not see me. You will not see this either.', team: [foe('bubble', 17)] },
    { name: 'Piers Brine', title: 'Ship surgeon', line: 'I can fix whatever I break. That is the arrangement.', team: [foe('bubble', 17), foe('voltjelly', 18)] },
    { name: 'Old Neap', title: 'Tide clerk', line: 'High water at six. You will be done by then.', team: [foe('tidepup', 18), foe('puddlefin', 19)] },
    { name: 'The Captain', title: 'Holds the dawn', line: 'I said I would sail at sunrise. So I kept the sunrise.', team: [foe('tidepup', 18), foe('stormbell', 20)] },
  ],
  'starlight-peaks': [
    { name: 'Hale Rime', title: 'Snow reader', line: 'Your footprints say you are nervous.', team: [foe('frostnip', 21)] },
    { name: 'Edda Cairn', title: 'Stone stacker', line: 'I built the ring. I know which stones are loose.', team: [foe('crystalcrab', 23)] },
    { name: 'Vigil', title: 'Night watch', line: 'I have been awake since time began. Do go on.', team: [foe('frostnip', 23), foe('snowowl', 24)] },
    { name: 'Sister Glass', title: 'Lens grinder', line: 'I saw this bout last week. You were good.', team: [foe('crystalcrab', 25), foe('starling', 26)] },
    { name: 'The First Keeper', title: 'Holds midnight', line: 'Before me there was no before. Shall we?', team: [foe('crystalcrab', 26), foe('winterhorn', 28)] },
  ],
};

export const PASSING_LINES = ['One bout, no names, then I have a road to walk.', 'You look like you need the practice. So do I.', 'Loser sweeps the ring. That is the only rule.', 'I heard someone here was good. Is that you?'] as const;
