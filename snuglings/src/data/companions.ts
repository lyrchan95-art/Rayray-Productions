import type { MoveId, Species, SpeciesId, TypeId } from '../types';

type Learn = [number, MoveId][];
const learn = (l: Learn): Species['learnset'] => l.map(([level, move]) => ({ level, move }));

// One learnset per evolution line, so evolving never makes a companion forget a move.
const EMBER = learn([[1, 'nuzzle-bump'], [1, 'ember-puff'], [4, 'cheer-up'], [7, 'toasty-breath'], [11, 'warm-hug'], [16, 'hearth-burst'], [22, 'star-parade']]);
const SPROUT = learn([[1, 'nuzzle-bump'], [1, 'leaf-flick'], [4, 'puff-up'], [7, 'petal-sip'], [11, 'pollen-yawn'], [16, 'old-oak-slam'], [22, 'burrow-rumble']]);
const BUBBLE_LINE = learn([[1, 'nuzzle-bump'], [1, 'bubble-pop'], [4, 'warm-hug'], [7, 'splashy-slide'], [11, 'tidal-lullaby'], [16, 'moonlit-wave'], [22, 'aurora-chime']]);

const one = (a: TypeId): [TypeId] => [a];
const two = (a: TypeId, b: TypeId): [TypeId, TypeId] => [a, b];
const s = (hp: number, atk: number, def: number, spd: number) => ({ hp, atk, def, spd });

/** A grown form is 18% stronger than the companion it came from, in every stat. */
export const GROWN = 1.18;
/** Placeholder rows, filled in below from the companion each one grows out of. */
type Row = Species | { from: SpeciesId; id: SpeciesId; name: string; description: string };
const grown = (from: SpeciesId, id: SpeciesId, name: string, description: string): Row => ({ from, id, name, description });

const rows: Row[] = [
  // Starter lines. Each stage multiplies the base; see BALANCE.md, "Growth".
  { id: 'emberkit', name: 'Emberkit', assetId: 'emberkit', types: one('fire'), base: s(47, 14.2, 12, 13), catchRate: 0.3, rarity: 'rare', learnset: EMBER, evolvesTo: { species: 'emberlynx', level: 8 }, evolutionLine: true, stage: 1, size: 1, habitat: 'Warm kilns on Ember Ridge', description: 'Sleeps in fireplaces and wakes up cleaner. The flame on its head leans toward whoever it likes best.' },
  { id: 'emberlynx', name: 'Emberlynx', assetId: 'emberlynx', types: one('fire'), base: s(54, 16.1, 13.4, 14.8), catchRate: 0.2, rarity: 'rare', learnset: EMBER, evolvesTo: { species: 'emberlord', level: 18 }, evolutionLine: true, stage: 2, size: 1.04, habitat: 'Raised with care', description: 'Walked out of the kilns one evening and has not hurried since. Still cannot ignore a loose thread.' },
  { id: 'emberlord', name: 'Emberlord', assetId: 'emberlord', types: two('fire', 'light'), base: s(62, 18.6, 15.5, 16.2), catchRate: 0.1, rarity: 'rare', learnset: EMBER, evolutionLine: true, stage: 3, size: 1.08, habitat: 'Raised with care', description: 'Kiln-keepers of the old age rang a bell like the one it wears to say that supper was ready.' },
  { id: 'sproutle', name: 'Sproutle', assetId: 'sproutle', types: one('grass'), base: s(53, 13, 13.5, 10), catchRate: 0.3, rarity: 'rare', learnset: SPROUT, evolvesTo: { species: 'mossback', level: 8 }, evolutionLine: true, stage: 1, size: 1, habitat: 'Lantern paths in Whisper Woods', description: 'The two leaves on its head turn to follow the sun, and also sandwiches.' },
  { id: 'mossback', name: 'Mossback', assetId: 'mossback', types: one('grass'), base: s(60, 15.2, 15.2, 11.6), catchRate: 0.2, rarity: 'rare', learnset: SPROUT, evolvesTo: { species: 'elderoot', level: 18 }, evolutionLine: true, stage: 2, size: 1.04, habitat: 'Raised with care', description: 'Ties its own leaf scarf each morning. It takes an hour and it is always worth it.' },
  { id: 'elderoot', name: 'Elderoot', assetId: 'elderoot', types: two('grass', 'earth'), base: s(72, 18, 19, 12.5), catchRate: 0.1, rarity: 'rare', learnset: SPROUT, evolutionLine: true, stage: 3, size: 1.08, habitat: 'Raised with care', description: 'Remembers the first summer. Tells the story slowly, with naps between the good parts.' },
  { id: 'bubblit', name: 'Bubblit', assetId: 'bubblit', types: one('water'), base: s(53, 13.9, 13.4, 12.4), catchRate: 0.3, rarity: 'rare', learnset: BUBBLE_LINE, evolvesTo: { species: 'puddlefin', level: 8 }, evolutionLine: true, stage: 1, size: 1, habitat: 'Tide pools at Dewdrop Shores', description: 'Blows one perfect bubble a day, then acts as if nothing happened.' },
  { id: 'puddlefin', name: 'Puddlefin', assetId: 'puddlefin', types: one('water'), base: s(58, 15.7, 14.4, 14), catchRate: 0.2, rarity: 'rare', learnset: BUBBLE_LINE, evolvesTo: { species: 'tidequeen', level: 18 }, evolutionLine: true, stage: 2, size: 1.04, habitat: 'Raised with care', description: 'Practises dramatic entrances in puddles. Rates each one out of ten.' },
  { id: 'tidequeen', name: 'Tidequeen', assetId: 'tidequeen', types: two('water', 'ice'), base: s(65, 17.8, 16.5, 15.2), catchRate: 0.1, rarity: 'rare', learnset: BUBBLE_LINE, evolutionLine: true, stage: 3, size: 1.08, habitat: 'Raised with care', description: 'Sailors once set their clocks by its song. It has never been late.' },

  // Wild companions. They bloom at Lv 12 and Lv 22, and two of the same kind combine into the form on the next line.
  { id: 'petalit', name: 'Petalit', assetId: 'petalit', types: one('grass'), base: s(48, 12.7, 12, 13.5), catchRate: 0.5, rarity: 'common', learnset: learn([[1, 'nuzzle-bump'], [1, 'leaf-flick'], [4, 'tail-twirl'], [6, 'petal-sip'], [12, 'pollen-yawn'], [17, 'old-oak-slam']]), combinesTo: 'thornhare', evolutionLine: false, stage: 1, size: 1, habitat: 'Sunpetal Meadow', description: 'Its ears smell of whichever flower it napped in last.' },
  grown('petalit', 'thornhare', 'Thornhare', 'Grew thorns the year someone picked the wrong flowers. Has accepted the apology. Has kept the thorns.'),
  { id: 'sparkit', name: 'Sparkit', assetId: 'sparkit', types: one('electric'), base: s(43, 13.5, 11, 15.5), catchRate: 0.45, rarity: 'common', learnset: learn([[1, 'nuzzle-bump'], [1, 'static-tickle'], [4, 'cheer-up'], [6, 'zip-zap'], [12, 'pillow-toss'], [16, 'thunder-purr']]), combinesTo: 'stormane', evolutionLine: false, stage: 1, size: 1, habitat: 'Sunpetal Meadow', description: 'A dandelion sprite that swallowed a storm once. Shaking its paw makes your hair stand up.' },
  grown('sparkit', 'stormane', 'Stormane', 'The storm it swallowed finally agreed to terms. The weather now asks it first.'),
  { id: 'emberbee', name: 'Emberbee', assetId: 'emberbee', types: two('fire', 'light'), base: s(44, 13.6, 11.2, 14.5), catchRate: 0.28, rarity: 'rare', learnset: learn([[1, 'nuzzle-bump'], [1, 'sunbeam-wink'], [5, 'ember-puff'], [8, 'cheer-up'], [12, 'toasty-breath'], [17, 'star-parade'], [22, 'hearth-burst']]), combinesTo: 'pyrewasp', evolutionLine: false, stage: 1, size: 1, habitat: 'Sunpetal Meadow', description: 'Makes honey that is already warm. Hums the harvest song without knowing the words.' },
  grown('emberbee', 'pyrewasp', 'Pyrewasp', 'Harvest crews left one row standing for it every year. Nobody remembers agreeing to that.'),
  { id: 'flinty', name: 'Flinty', assetId: 'flinty', types: two('fire', 'earth'), base: s(51, 13.5, 14, 10.5), catchRate: 0.45, rarity: 'common', learnset: learn([[1, 'nuzzle-bump'], [1, 'pebble-toss'], [5, 'ember-puff'], [8, 'crystal-guard'], [13, 'toasty-breath'], [18, 'burrow-rumble']]), combinesTo: 'basalthorn', evolutionLine: false, stage: 1, size: 1, habitat: 'Ember Ridge', description: 'A pebble that wanted to be a puppy. It has been fetching itself ever since.' },
  grown('flinty', 'basalthorn', 'Basalthorn', 'Slept under the first kiln for six hundred years. Woke up when somebody said it could not be moved.'),
  { id: 'cindermole', name: 'Cindermole', assetId: 'cindermole', types: one('fire'), base: s(53, 14, 12.7, 10.5), catchRate: 0.45, rarity: 'common', learnset: learn([[1, 'nuzzle-bump'], [1, 'ember-puff'], [5, 'puff-up'], [8, 'toasty-breath'], [13, 'pebble-toss'], [17, 'hearth-burst']]), combinesTo: 'forgeclaw', evolutionLine: false, stage: 1, size: 1, habitat: 'Ember Ridge', description: 'Digs with a glowing nose, so it always knows where it is going. It is usually wrong.' },
  grown('cindermole', 'forgeclaw', 'Forgeclaw', 'Made every hinge on the ridge by hand. It does not do repairs. It does replacements.'),
  { id: 'shroomie', name: 'Shroomie', assetId: 'shroomie', types: one('grass'), base: s(55, 13, 13.2, 10), catchRate: 0.45, rarity: 'common', learnset: learn([[1, 'nuzzle-bump'], [1, 'leaf-flick'], [5, 'pollen-yawn'], [9, 'petal-sip'], [13, 'warm-hug'], [18, 'old-oak-slam']]), combinesTo: 'sporewarden', evolutionLine: false, stage: 1, size: 1, habitat: 'Whisper Woods', description: 'Has been about to wake up since the Lantern Age.' },
  grown('shroomie', 'sporewarden', 'Sporewarden', 'Keeps the peace in Whisper Woods by standing in the path until people think again.'),
  { id: 'leafdeer', name: 'Leafdeer', assetId: 'leafdeer', types: one('grass'), base: s(49, 13.9, 12, 14.5), catchRate: 0.38, rarity: 'uncommon', learnset: learn([[1, 'nuzzle-bump'], [1, 'leaf-flick'], [5, 'tail-twirl'], [9, 'petal-sip'], [13, 'sunbeam-wink'], [17, 'old-oak-slam']]), combinesTo: 'grovestag', evolutionLine: false, stage: 1, size: 1, habitat: 'Whisper Woods', description: 'Its antlers turn gold every autumn. It pretends not to notice you noticing.' },
  grown('leafdeer', 'grovestag', 'Grovestag', 'The woods grew around it, not the other way about. Walks slowly, so the trees can keep up.'),
  { id: 'shadowmoth', name: 'Shadowmoth', assetId: 'shadowmoth', types: one('shadow'), base: s(47, 15, 11.8, 14.5), catchRate: 0.24, rarity: 'rare', learnset: learn([[1, 'nuzzle-bump'], [1, 'dusk-flutter'], [6, 'pollen-yawn'], [10, 'cheer-up'], [14, 'petal-sip'], [17, 'midnight-cloak']]), combinesTo: 'duskmantle', evolutionLine: false, stage: 1, size: 1, habitat: 'Whisper Woods', description: 'Carries a small piece of night under each wing, in case you need one for a nap.' },
  grown('shadowmoth', 'duskmantle', 'Duskmantle', 'Folds its wings and the evening arrives early. It has never once been asked to stop.'),
  { id: 'bubble', name: 'Bubble', assetId: 'bubble', types: one('water'), base: s(52, 12.8, 13.2, 11.5), catchRate: 0.45, rarity: 'common', learnset: learn([[1, 'nuzzle-bump'], [1, 'bubble-pop'], [5, 'puff-up'], [9, 'splashy-slide'], [13, 'warm-hug'], [18, 'moonlit-wave']]), combinesTo: 'lanternmaw', evolutionLine: false, stage: 1, size: 1, habitat: 'Dewdrop Shores', description: 'Wears a bubble so it can visit friends on land. Knocks politely from the inside.' },
  grown('bubble', 'lanternmaw', 'Lanternmaw', 'Outgrew the bubble, then the harbour. Ships follow its light home. Most of them.'),
  { id: 'voltjelly', name: 'Voltjelly', assetId: 'voltjelly', types: two('electric', 'water'), base: s(47, 14.2, 12, 13), catchRate: 0.36, rarity: 'uncommon', learnset: learn([[1, 'nuzzle-bump'], [1, 'static-tickle'], [5, 'bubble-pop'], [10, 'zip-zap'], [14, 'tidal-lullaby'], [18, 'thunder-purr']]), combinesTo: 'stormbell', evolutionLine: false, stage: 1, size: 1, habitat: 'Dewdrop Shores', description: 'Old harbours hung them in windows as night lights. They remember being thanked.' },
  grown('voltjelly', 'stormbell', 'Stormbell', 'Harbours rang it when the sky turned. These days it rings itself, and the sky turns.'),
  { id: 'tidepup', name: 'Tidepup', assetId: 'tidepup', types: one('water'), base: s(50, 13.8, 12.4, 12.8), catchRate: 0.42, rarity: 'common', learnset: learn([[1, 'nuzzle-bump'], [1, 'bubble-pop'], [5, 'tail-twirl'], [9, 'splashy-slide'], [14, 'tidal-lullaby'], [18, 'moonlit-wave']]), combinesTo: 'tidetusk', evolutionLine: false, stage: 1, size: 1, habitat: 'Dewdrop Shores', description: 'Collects one good shell a day. Will show you all of them, in order.' },
  grown('tidepup', 'tidetusk', 'Tidetusk', 'Traded its shells for a coastline. Drives a hard bargain and keeps it to the letter.'),
  { id: 'frostnip', name: 'Frostnip', assetId: 'frostnip', types: one('ice'), base: s(47, 14, 11.8, 14.8), catchRate: 0.38, rarity: 'common', learnset: learn([[1, 'nuzzle-bump'], [1, 'snow-boop'], [6, 'tail-twirl'], [11, 'frosty-mist'], [16, 'aurora-chime'], [23, 'dusk-flutter']]), combinesTo: 'frosthowl', evolutionLine: false, stage: 1, size: 1, habitat: 'Starlight Peaks', description: 'Leaves paw prints that are each a different snowflake.' },
  grown('frostnip', 'frosthowl', 'Frosthowl', 'One howl brought the first winter. It has been asked, politely, not to do it again.'),
  { id: 'crystalcrab', name: 'Crystalcrab', assetId: 'crystalcrab', types: two('earth', 'ice'), base: s(51, 13.2, 14.6, 10), catchRate: 0.36, rarity: 'uncommon', learnset: learn([[1, 'nuzzle-bump'], [1, 'pebble-toss'], [6, 'crystal-guard'], [11, 'snow-boop'], [16, 'burrow-rumble'], [23, 'aurora-chime']]), combinesTo: 'geodeclaw', evolutionLine: false, stage: 1, size: 1, habitat: 'Starlight Peaks', description: 'Polishes its claws until the stars can check their hair in them.' },
  grown('crystalcrab', 'geodeclaw', 'Geodeclaw', 'Left alone in a cave for an age, it became the cave. Then it left, and took the good part along.'),
  { id: 'snowowl', name: 'Snowowl', assetId: 'snowowl', types: two('ice', 'light'), base: s(49, 14, 12.4, 13.6), catchRate: 0.34, rarity: 'uncommon', learnset: learn([[1, 'nuzzle-bump'], [1, 'sunbeam-wink'], [6, 'snow-boop'], [11, 'frosty-mist'], [16, 'star-parade'], [23, 'aurora-chime']]), combinesTo: 'winterhorn', evolutionLine: false, stage: 1, size: 1, habitat: 'Starlight Peaks', description: 'Kept the star charts at the old observatory. Still corrects them, quietly.' },
  grown('snowowl', 'winterhorn', 'Winterhorn', 'Corrected the star charts so often that the stars gave in and moved.'),
  { id: 'starling', name: 'Starling', assetId: 'starling', types: one('light'), base: s(52, 15.5, 13, 16), catchRate: 0.22, rarity: 'very-rare', learnset: learn([[1, 'nuzzle-bump'], [1, 'sunbeam-wink'], [5, 'cheer-up'], [9, 'zip-zap'], [14, 'warm-hug'], [18, 'star-parade']]), combinesTo: 'constellark', evolutionLine: false, stage: 1, size: 1, habitat: 'Anywhere, once in a while', description: 'Flew out of a clock one midnight. No one has worked out which clock.' },
  grown('starling', 'constellark', 'Constellark', 'There is a gap in the northern sky, exactly this shape. It says it will go back when it is ready.'),
];

const up = (n: number): number => Math.round(n * GROWN * 10) / 10;
const list: readonly Species[] = rows.map((r): Species => {
  if (!('from' in r)) return r;
  const p = rows.find((x): x is Species => x.id === r.from && !('from' in x));
  if (!p) throw new Error(`${r.id} grows out of nothing`);
  return {
    id: r.id, name: r.name, assetId: r.id, types: p.types, base: { hp: Math.round(p.base.hp * GROWN), atk: up(p.base.atk), def: up(p.base.def), spd: up(p.base.spd) },
    catchRate: 0.1, rarity: 'rare', learnset: p.learnset, evolutionLine: false, stage: 2, size: 1.12, habitat: `Two ${p.name}, combined`, description: r.description,
  };
});

export const SPECIES = Object.fromEntries(list.map((x) => [x.id, x])) as Record<SpeciesId, Species>;
export const SPECIES_LIST: readonly Species[] = list;
export const STARTERS: readonly SpeciesId[] = ['emberkit', 'sproutle', 'bubblit'];
export const isSpeciesId = (id: string): id is SpeciesId => Object.hasOwn(SPECIES, id);
