import type { SpeciesId, ZoneId } from '../types';

export interface Foe { species: SpeciesId; level: number }
/** Three ways to answer: needle them, be kind, or say nothing. One works on each rival, and what they are like gives it away. */
export type Manner = 'needle' | 'charm' | 'quiet';
export interface Talk { ask: string; needle: string; charm: string; works: Manner; won: string; lost: string }
export interface Rival { name: string; title: string; line: string; team: readonly Foe[]; talk: Talk; beaten: string }
const foe = (species: SpeciesId, level: number): Foe => ({ species, level });

/** Five keepers wait in the ring of each age. Later ones bring more than one companion, and the fifth holds that age's lost hour. From the third age on, the fifth has combined one too. */
export const RIVALS: Record<ZoneId, readonly Rival[]> = {
  'sunpetal-meadow': [
    { name: 'Wren Barley', talk: { ask: 'You look like you were up all night.', needle: 'You look like you slept through harvest.', charm: 'The field looks good. Yours?', works: 'charm', won: 'Well. Yes. Thank you.', lost: 'That is no way to talk to a gleaner.' }, beaten: 'Fine. You can have the afternoon.',
      title: 'Gleaner', line: 'I only fight in the afternoon. You are in luck.', team: [foe('petalit', 2)] },
    { name: 'Osk Tallow', talk: { ask: 'The bees say you are nervous.', needle: 'The bees say you need a bath.', charm: 'What do they say about the weather?', works: 'charm', won: 'Rain, by the smell. You ask good questions.', lost: 'They heard that.' }, beaten: 'The bees owe you an apology.',
      title: 'Beekeeper', line: 'Mind the stripes. They are load-bearing.', team: [foe('emberbee', 3)] },
    { name: 'Marrow Finch', talk: { ask: 'See this fence? Never had a gap.', needle: 'There is one behind you.', charm: 'It is a very good fence.', works: 'needle', won: 'Where? Where!', lost: 'I know it is. That is why I said it.' }, beaten: 'So it does have a gap. It is me.',
      title: 'Fence mender', line: 'I have never lost to anyone standing on that side.', team: [foe('sparkit', 4)] },
    { name: 'Dame Oatley', talk: { ask: 'I can smell my loaves from here. Hurry up.', needle: 'They are burning.', charm: 'They smell wonderful.', works: 'needle', won: 'They are not. Are they?', lost: 'Flattery does not turn the oven off.' }, beaten: 'Take a loaf. Take two. Go away.',
      title: 'Baker', line: 'Quickly, please. I have loaves in.', team: [foe('sparkit', 4), foe('petalit', 5)] },
    { name: 'The Miller', talk: { ask: 'You are ruining a perfectly good lunch.', needle: 'It went cold in the last century.', charm: 'Then let us sit down after.', works: 'quiet', won: '...Say something. The quiet makes me chew.', lost: 'I have heard better from the soup.' }, beaten: 'One o\'clock, then. I had forgotten what it looks like.',
      title: 'Holds the noon', line: 'Lunch has lasted four hundred years. Why would I end it for you?', team: [foe('sparkit', 5), foe('emberbee', 6)] },
  ],
  'ember-ridge': [
    { name: 'Coll Ashby', talk: { ask: 'Warm enough for you?', needle: 'I was about to fetch a blanket.', charm: 'It is. You keep a good fire.', works: 'needle', won: 'A BLANKET?', lost: 'I know. Now watch it work.' }, beaten: 'You let the fire out. Nobody does that.',
      title: 'Stoker', line: 'It gets hotter the longer you stand there.', team: [foe('cindermole', 6)] },
    { name: 'Tamsin Clay', talk: { ask: 'Careful. That window took me a year.', needle: 'Shame about the view.', charm: 'You can see it in the corners.', works: 'charm', won: 'Nobody ever looks at the corners.', lost: 'I have thrown people out for less.' }, beaten: 'Not a pane broken. You are politer than you look.',
      title: 'Glazier', line: 'Everything I own is fragile, except this one.', team: [foe('flinty', 7)] },
    { name: 'Brother Slag', talk: { ask: 'Hmm hmm hmm. You do not mind the tune?', needle: 'Is that what it is?', charm: 'Teach me the second verse.', works: 'quiet', won: 'You are listening. Now I have lost my place.', lost: 'Everybody is a critic.' }, beaten: 'I will need a sadder tune.',
      title: 'Bell founder', line: 'I will hum while you lose. It is a habit.', team: [foe('flinty', 7), foe('sparkit', 8)] },
    { name: 'Ina Crucible', talk: { ask: 'Under pressure, most things crack.', needle: 'You first.', charm: 'You must have seen some rare ones.', works: 'quiet', won: 'No reaction at all. How annoying.', lost: 'Noted. And written down.' }, beaten: 'Pure. All the way through. I hate being surprised.',
      title: 'Assayer', line: 'Let me see what you are made of. Professionally.', team: [foe('cindermole', 8), foe('emberlynx', 9)] },
    { name: 'The Potter', talk: { ask: 'Ten thousand evenings. Do you know what they had in common?', needle: 'You were alone for them.', charm: 'No. Tell me.', works: 'charm', won: '...Nobody has asked before. They ended.', lost: 'I had my work. I have my work.' }, beaten: 'Take the dusk. It was only ever borrowed clay.',
      title: 'Holds the dusk', line: 'I threw ten thousand evenings. I kept one.', team: [foe('cindermole', 9), foe('flinty', 9), foe('emberlynx', 10)] },
  ],
  'whisper-woods': [
    { name: 'Lisk', talk: { ask: 'Shh. The dark is listening.', needle: 'It is bored.', charm: 'Then I will whisper too.', works: 'quiet', won: 'Yes. Just like that. Now I feel watched.', lost: 'Shh!' }, beaten: 'You put me out. Gently, at least.',
      title: 'Wick trimmer', line: 'Speak softly. Swing however you like.', team: [foe('leafdeer', 11)] },
    { name: 'Orrin Vell', talk: { ask: 'Nobody passes. Nobody ever has.', needle: 'Has anyone ever tried?', charm: 'It must be a quiet post.', works: 'needle', won: 'Of course they have. One did. Once.', lost: 'It is a quiet post because I am good at it.' }, beaten: 'You are the first through. I have no idea what to do now.',
      title: 'Toll keeper', line: 'There is no toll. There is only me.', team: [foe('mossback', 12)] },
    { name: 'Nan Hollow', talk: { ask: 'Nine years of second prize. Go on, laugh.', needle: 'I heard it was third.', charm: 'The judges were fools.', works: 'charm', won: 'I have been saying so for NINE years.', lost: 'Who told you that?' }, beaten: 'First prize. Do not let it change you.',
      title: 'Mushroom judge', line: 'Second prize, nine years running. Not tonight.', team: [foe('leafdeer', 12), foe('shroomie', 13)] },
    { name: 'Quill Dusk', talk: { ask: 'This spot is not on any map. I made sure.', needle: 'You spelled it wrong.', charm: 'Then I am glad I found it.', works: 'needle', won: 'I did not. Let me see. I did NOT.', lost: 'Found it? I led you here.' }, beaten: 'Fine. I will draw you in. Small.',
      title: 'Map forger', line: 'You are not lost. I drew it that way.', team: [foe('leafdeer', 12), foe('shadowmoth', 14)] },
    { name: 'The Lamplighter', talk: { ask: 'Every lamp you walked past, I lit. Did you ever wonder why?', needle: 'You are afraid of the dark.', charm: 'So people could get home.', works: 'charm', won: 'Yes. Yes. That was all it ever was.', lost: 'And you are not? Look behind you.' }, beaten: 'Put it back in the clock. I will leave one lamp on.',
      title: 'Holds the hour of lamps', line: 'So you are the one who has been following my lights.', team: [foe('shadowmoth', 13), foe('sporewarden', 14)] },
  ],
  'dewdrop-shores': [
    { name: 'Jory Kelp', talk: { ask: 'I could tie you up from here.', needle: 'You have tied your own bootlaces together.', charm: 'Which knot would you use?', works: 'needle', won: 'I have... oh, very good.', lost: 'One I do not teach.' }, beaten: 'Knot four hundred and one. Yours.',
      title: 'Rope maker', line: 'I know four hundred knots. This one is called losing.', team: [foe('tidepup', 16)] },
    { name: 'Sable Marsh', talk: { ask: 'Whatever you think you saw, you did not.', needle: 'I saw all of it.', charm: 'I never see anything. Bad eyes.', works: 'charm', won: 'I like you. This is going to be awkward.', lost: 'Then you are a problem.' }, beaten: 'You were never here. Neither was I.',
      title: 'Smuggler', line: 'You did not see me. You will not see this either.', team: [foe('bubble', 17)] },
    { name: 'Piers Brine', talk: { ask: 'That looked painful. I would know.', needle: 'Your stitching looks worse.', charm: 'You have steady hands.', works: 'quiet', won: 'Most people groan. You are putting me off.', lost: 'They are steady when I am annoyed, too.' }, beaten: 'Sit. Let me see that. No charge.',
      title: 'Ship surgeon', line: 'I can fix whatever I break. That is the arrangement.', team: [foe('bubble', 17), foe('voltjelly', 18)] },
    { name: 'Old Neap', talk: { ask: 'It is five fifty-eight, by the way.', needle: 'Your watch stopped years ago.', charm: 'I will be quick, then.', works: 'needle', won: 'It has not. It has. How long has it...', lost: 'Quick is what the last one said.' }, beaten: 'High water. Right on time.',
      title: 'Tide clerk', line: 'High water at six. You will be done by then.', team: [foe('tidepup', 18), foe('puddlefin', 19)] },
    { name: 'The Captain', talk: { ask: 'Do you know how long I have stood at this rail?', needle: 'Long enough to rust.', charm: 'You were waiting for someone.', works: 'charm', won: '...She said sunrise. So I kept it ready.', lost: 'Sailors have drowned for less.' }, beaten: 'Let it rise, then. She would have hated the fuss.',
      title: 'Holds the dawn', line: 'I said I would sail at sunrise. So I kept the sunrise.', team: [foe('tidepup', 18), foe('stormbell', 20)] },
  ],
  'starlight-peaks': [
    { name: 'Hale Rime', talk: { ask: 'Your left foot drags. Tired?', needle: 'You are reading your own tracks.', charm: 'You are good at that.', works: 'needle', won: 'I am not. Turn around. Turn AROUND.', lost: 'I know I am. It is all there is to do up here.' }, beaten: 'Your footprints say you are leaving. Good ones.',
      title: 'Snow reader', line: 'Your footprints say you are nervous.', team: [foe('frostnip', 21)] },
    { name: 'Edda Cairn', talk: { ask: 'One wrong step and it all comes down.', needle: 'I already moved one.', charm: 'Did you stack all of these alone?', works: 'needle', won: 'Which one? WHICH ONE?', lost: 'Who else is there?' }, beaten: 'It held. So did you.',
      title: 'Stone stacker', line: 'I built the ring. I know which stones are loose.', team: [foe('crystalcrab', 23)] },
    { name: 'Vigil', talk: { ask: 'I have watched every night there has been. You blink a lot.', needle: 'You missed one. Tuesday.', charm: 'Close your eyes. I will watch.', works: 'charm', won: 'I... could I? Just for a moment?', lost: 'I do not miss.' }, beaten: 'Wake me if anything happens. Anything at all.',
      title: 'Night watch', line: 'I have been awake since time began. Do go on.', team: [foe('frostnip', 23), foe('snowowl', 24)] },
    { name: 'Sister Glass', talk: { ask: 'I already know what you are going to say.', needle: 'Then you know it is rude.', charm: 'Then I hope I said it kindly.', works: 'quiet', won: 'You said nothing. That is not what I saw.', lost: 'Word for word.' }, beaten: 'I was wrong. How lovely. I have not been wrong in years.',
      title: 'Lens grinder', line: 'I saw this bout last week. You were good.', team: [foe('crystalcrab', 25), foe('starling', 26)] },
    { name: 'The First Keeper', talk: { ask: 'I kept the first clock. I heard the first second. Did you think you could take midnight from me?', needle: 'You kept it too long.', charm: 'I think you are tired of holding it.', works: 'quiet', won: 'That silence. That was what it sounded like. Before.', lost: 'I have been insulted by empires. Try harder.' }, beaten: 'There. Listen. It is striking.',
      title: 'Holds midnight', line: 'Before me there was no before. Shall we?', team: [foe('crystalcrab', 26), foe('winterhorn', 28)] },
  ],
};

export const PASSING_LINES = ['One bout, no names, then I have a road to walk.', 'You look like you need the practice. So do I.', 'Loser sweeps the ring. That is the only rule.', 'I heard someone here was good. Is that you?'] as const;
/** What an unnamed keeper says. Short, since you only meet once. */
export const PASSING_TALK: readonly Talk[] = [
  { ask: 'You fight like you have somewhere to be.', needle: 'Anywhere but here.', charm: 'I like it here, actually.', works: 'charm', won: 'Huh. So do I.', lost: 'Then I will not keep you.' },
  { ask: 'I have beaten bigger ones than you.', needle: 'Name one.', charm: 'I believe you.', works: 'needle', won: 'There was... it was dark. It looked big.', lost: 'You should.' },
  { ask: 'You are very quiet. It is a bit much.', needle: 'You talk enough for two.', charm: 'Sorry. Nice weather.', works: 'quiet', won: 'Oh, now I cannot think.', lost: 'That is better. Now I can concentrate.' },
];
/** Things a rival mutters as the bout turns. */
export const BARKS = {
  read: ['How did you see that?', 'Lucky. That was lucky.', 'You have done this before.', 'Hm.'],
  fooled: ['Too slow.', 'You believed that?', 'Everyone falls for it.', 'Eyes up.'],
  perfect: ['Ow. Respectfully.', 'That one I felt.', 'All right. All right.'],
  signature: ['What was THAT?', 'Nobody told me about that.', 'I need to sit down.'],
  stand: ['No. Not yet.', 'Get up. We are not finished.', 'I have not kept this so long to lose it now.'],
} as const;
