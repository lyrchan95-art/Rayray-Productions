import type { Move, MoveId } from '../types';

const m = (id: MoveId, name: string, type: Move['type'], power: number, accuracy: number, cooldown: number, description: string, effect?: Move['effect']): Move =>
  effect ? { id, name, type, power, accuracy, cooldown, description, effect } : { id, name, type, power, accuracy, cooldown, description };

const list: Move[] = [
  // Neutral
  m('nuzzle-bump', 'Low Shoulder', null, 38, 1, 0, 'Leans in and takes something back. Heals a quarter of the damage.', { kind: 'drain', pct: 0.25 }),
  m('tail-twirl', 'Tail Sweep', null, 34, 1, 0, 'Takes the legs out. Lowers defense.', { kind: 'lower', stat: 'def', stages: 1 }),
  m('pillow-toss', 'Dead Weight', null, 64, 0.95, 1, 'Falls on you. On purpose.'),
  m('warm-hug', 'Second Wind', null, 0, 1, 3, 'Breathes out, stands up. Restores 35% health.', { kind: 'heal', pct: 0.35 }),
  m('puff-up', 'Dig In', null, 0, 1, 2, 'Plants its feet. Raises defense.', { kind: 'boost', stat: 'def', stages: 2 }),
  m('cheer-up', 'Cold Stare', null, 0, 1, 2, 'Says nothing. Raises attack.', { kind: 'boost', stat: 'atk', stages: 2 }),
  // Fire
  m('ember-puff', 'Cinder Spit', 'fire', 42, 1, 0, 'Small, hot and rude.'),
  m('toasty-breath', 'Kiln Breath', 'fire', 52, 0.95, 1, 'May leave the other one smouldering.', { kind: 'status', status: 'toasty', chance: 0.4 }),
  m('hearth-burst', 'Open Furnace', 'fire', 74, 0.95, 2, 'A whole fireplace in one breath.'),
  // Water
  m('bubble-pop', 'Cold Splash', 'water', 42, 1, 0, 'Straight in the face.'),
  m('splashy-slide', 'Undertow', 'water', 58, 0.95, 1, 'You notice it when your feet go.'),
  m('tidal-lullaby', 'Slack Tide', 'water', 46, 0.95, 1, 'Slow water. May cause drowsiness.', { kind: 'status', status: 'drowsy', chance: 0.35 }),
  m('moonlit-wave', 'Moon Tide', 'water', 74, 0.95, 2, 'The tide owes the moon a favour.'),
  // Grass
  m('leaf-flick', 'Leaf Edge', 'grass', 42, 1, 0, 'A crisp leaf to the cheek.'),
  m('petal-sip', 'Slow Root', 'grass', 44, 1, 1, 'Heals for half the damage dealt.', { kind: 'drain', pct: 0.5 }),
  m('pollen-yawn', 'Pollen Haze', 'grass', 0, 0.85, 3, 'Heavy summer air. Causes drowsiness.', { kind: 'status', status: 'drowsy', chance: 1 }),
  m('old-oak-slam', 'Old Oak', 'grass', 74, 0.95, 2, 'Three hundred rings, all at once.'),
  // Electric
  m('static-tickle', 'Static Snap', 'electric', 42, 1, 0, 'The door handle, but personal.'),
  m('zip-zap', 'Live Wire', 'electric', 48, 1, 1, 'Hits and keeps moving. Raises speed.', { kind: 'boost', stat: 'spd', stages: 1 }),
  m('thunder-purr', 'Rolling Thunder', 'electric', 74, 0.95, 2, 'You feel it in the floorboards.'),
  // Ice
  m('snow-boop', 'Black Ice', 'ice', 42, 1, 0, 'You never see it.'),
  m('frosty-mist', 'Frost Haze', 'ice', 48, 1, 1, 'Stiffens every joint. Lowers speed.', { kind: 'lower', stat: 'spd', stages: 1 }),
  m('aurora-chime', 'Glass Sky', 'ice', 74, 0.95, 2, 'The sky rings like a glass bell.'),
  // Earth
  m('pebble-toss', 'Flint Throw', 'earth', 42, 1, 0, 'It picked this one out for you.'),
  m('crystal-guard', 'Stone Guard', 'earth', 40, 1, 1, 'Hits, then closes up. Raises defense.', { kind: 'boost', stat: 'def', stages: 1 }),
  m('burrow-rumble', 'Deep Rumble', 'earth', 74, 0.95, 2, 'Something large turns over below.'),
  // Shadow
  m('dusk-flutter', 'Dusk Cut', 'shadow', 44, 1, 0, 'Soft wings, long shadows.'),
  m('midnight-cloak', 'Lights Out', 'shadow', 72, 0.95, 2, 'Every lamp in the room, at once.'),
  // Light
  m('sunbeam-wink', 'Hard Glare', 'light', 44, 1, 0, 'Noon, aimed.'),
  m('star-parade', 'Falling Stars', 'light', 72, 0.95, 2, 'Old light, arriving late.'),
];

export const MOVES = Object.fromEntries(list.map((x) => [x.id, x])) as Record<MoveId, Move>;
export const MOVE_LIST: readonly Move[] = list;
