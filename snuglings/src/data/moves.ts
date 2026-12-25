import type { Move, MoveId } from '../types';

const m = (id: MoveId, name: string, type: Move['type'], power: number, accuracy: number, cooldown: number, description: string, effect?: Move['effect']): Move =>
  effect ? { id, name, type, power, accuracy, cooldown, description, effect } : { id, name, type, power, accuracy, cooldown, description };

const list: Move[] = [
  // Neutral
  m('nuzzle-bump', 'Nuzzle Bump', null, 38, 1, 0, 'A friendly forehead bonk. Heals a quarter of the damage dealt.', { kind: 'drain', pct: 0.25 }),
  m('tail-twirl', 'Tail Twirl', null, 34, 1, 0, 'A dizzy spin that lowers defense.', { kind: 'lower', stat: 'def', stages: 1 }),
  m('pillow-toss', 'Pillow Toss', null, 64, 0.95, 1, 'Fluffy, but surprisingly heavy.'),
  m('warm-hug', 'Warm Hug', null, 0, 1, 3, 'Hugs itself better. Restores 35% health.', { kind: 'heal', pct: 0.35 }),
  m('puff-up', 'Puff Up', null, 0, 1, 2, 'Gets very round. Raises defense.', { kind: 'boost', stat: 'def', stages: 2 }),
  m('cheer-up', 'Cheer Up', null, 0, 1, 2, 'A little pep talk. Raises attack.', { kind: 'boost', stat: 'atk', stages: 2 }),
  // Fire
  m('ember-puff', 'Ember Puff', 'fire', 42, 1, 0, 'A small cough of warm sparks.'),
  m('toasty-breath', 'Toasty Breath', 'fire', 52, 0.95, 1, 'May leave the other one toasty.', { kind: 'status', status: 'toasty', chance: 0.4 }),
  m('hearth-burst', 'Hearth Burst', 'fire', 74, 0.95, 2, 'A whole fireplace in one breath.'),
  // Water
  m('bubble-pop', 'Bubble Pop', 'water', 42, 1, 0, 'Pop! Right on the nose.'),
  m('splashy-slide', 'Splashy Slide', 'water', 58, 0.95, 1, 'Belly first, brakes never.'),
  m('tidal-lullaby', 'Tidal Lullaby', 'water', 46, 0.95, 1, 'Soft waves that may cause drowsiness.', { kind: 'status', status: 'drowsy', chance: 0.35 }),
  m('moonlit-wave', 'Moonlit Wave', 'water', 74, 0.95, 2, 'The tide owes the moon a favour.'),
  // Grass
  m('leaf-flick', 'Leaf Flick', 'grass', 42, 1, 0, 'A crisp leaf to the cheek.'),
  m('petal-sip', 'Petal Sip', 'grass', 44, 1, 1, 'Heals for half the damage dealt.', { kind: 'drain', pct: 0.5 }),
  m('pollen-yawn', 'Pollen Yawn', 'grass', 0, 0.85, 3, 'Yawns are contagious. Causes drowsiness.', { kind: 'status', status: 'drowsy', chance: 1 }),
  m('old-oak-slam', 'Old Oak Slam', 'grass', 74, 0.95, 2, 'Three hundred rings of oak.'),
  // Electric
  m('static-tickle', 'Static Tickle', 'electric', 42, 1, 0, 'Like touching a wool jumper.'),
  m('zip-zap', 'Zip Zap', 'electric', 48, 1, 1, 'Quick hop that raises speed.', { kind: 'boost', stat: 'spd', stages: 1 }),
  m('thunder-purr', 'Thunder Purr', 'electric', 74, 0.95, 2, 'You feel it in the floorboards.'),
  // Ice
  m('snow-boop', 'Snow Boop', 'ice', 42, 1, 0, 'A cold paw on a warm nose.'),
  m('frosty-mist', 'Frosty Mist', 'ice', 48, 1, 1, 'Chilly fog that lowers speed.', { kind: 'lower', stat: 'spd', stages: 1 }),
  m('aurora-chime', 'Aurora Chime', 'ice', 74, 0.95, 2, 'The sky rings like a glass bell.'),
  // Earth
  m('pebble-toss', 'Pebble Toss', 'earth', 42, 1, 0, 'It picked this one out for you.'),
  m('crystal-guard', 'Crystal Guard', 'earth', 40, 1, 1, 'Bumps, then hides. Raises defense.', { kind: 'boost', stat: 'def', stages: 1 }),
  m('burrow-rumble', 'Burrow Rumble', 'earth', 74, 0.95, 2, 'Something large turns over below.'),
  // Shadow
  m('dusk-flutter', 'Dusk Flutter', 'shadow', 44, 1, 0, 'Soft wings, long shadows.'),
  m('midnight-cloak', 'Midnight Cloak', 'shadow', 72, 0.95, 2, 'Wraps the room in blanket dark.'),
  // Light
  m('sunbeam-wink', 'Sunbeam Wink', 'light', 44, 1, 0, 'A wink you can feel from here.'),
  m('star-parade', 'Star Parade', 'light', 72, 0.95, 2, 'Tiny stars, marching in step.'),
];

export const MOVES = Object.fromEntries(list.map((x) => [x.id, x])) as Record<MoveId, Move>;
export const MOVE_LIST: readonly Move[] = list;
