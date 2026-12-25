export type TypeId = 'fire' | 'water' | 'grass' | 'electric' | 'ice' | 'earth' | 'shadow' | 'light';
export type StatId = 'atk' | 'def' | 'spd';
export type Training = Record<StatId, number>;
export type StatusId = 'toasty' | 'drowsy';
export type ZoneId = 'sunpetal-meadow' | 'ember-ridge' | 'whisper-woods' | 'dewdrop-shores' | 'starlight-peaks';
export type AssetKind = 'companions' | 'spins' | 'zones' | 'home' | 'items' | 'ui' | 'effects';

export type SpeciesId =
  | 'emberkit' | 'emberlynx' | 'emberlord' | 'sproutle' | 'mossback' | 'elderoot' | 'bubblit' | 'puddlefin' | 'tidequeen'
  | 'petalit' | 'flinty' | 'bubble' | 'sparkit' | 'shroomie' | 'frostnip' | 'shadowmoth' | 'crystalcrab' | 'cindermole'
  | 'leafdeer' | 'voltjelly' | 'snowowl' | 'emberbee' | 'tidepup' | 'starling'
  // grown forms: two of the same wild companion, combined
  | 'thornhare' | 'stormane' | 'pyrewasp' | 'basalthorn' | 'forgeclaw' | 'sporewarden' | 'grovestag' | 'duskmantle'
  | 'lanternmaw' | 'stormbell' | 'tidetusk' | 'frosthowl' | 'geodeclaw' | 'winterhorn' | 'constellark';

export type ItemId =
  | 'berry-snack' | 'honey-cake' | 'veggie-bento' | 'star-fruit'
  | 'cozy-orb' | 'great-orb' | 'ultra-orb'
  | 'mini-potion' | 'full-tonic' | 'revive-feather'
  | 'yarn-ball' | 'bubble-wand' | 'brush' | 'music-box'
  | 'power-snack' | 'guard-cookie' | 'swift-candy' | 'pocket-hourglass';

/** Room keepsakes bought with coins */
export type DecorId = 'sunflower-jug' | 'warm-kiln' | 'lamplighter-lantern' | 'bottle-ship' | 'first-snow-globe';
/** Extra expressions. `emberkit-happy.svg` sits next to `emberkit.svg`. */
export type Face = 'happy' | 'asleep' | 'hurt';

export type MoveId =
  | 'nuzzle-bump' | 'tail-twirl' | 'pillow-toss' | 'warm-hug' | 'puff-up' | 'cheer-up'
  | 'ember-puff' | 'toasty-breath' | 'hearth-burst'
  | 'bubble-pop' | 'splashy-slide' | 'tidal-lullaby' | 'moonlit-wave'
  | 'leaf-flick' | 'petal-sip' | 'pollen-yawn' | 'old-oak-slam'
  | 'static-tickle' | 'zip-zap' | 'thunder-purr'
  | 'snow-boop' | 'frosty-mist' | 'aurora-chime'
  | 'pebble-toss' | 'crystal-guard' | 'burrow-rumble'
  | 'dusk-flutter' | 'midnight-cloak'
  | 'sunbeam-wink' | 'star-parade';

export type MoveEffect =
  | { kind: 'boost'; stat: StatId; stages: number }
  | { kind: 'lower'; stat: StatId; stages: number }
  | { kind: 'heal'; pct: number }
  | { kind: 'drain'; pct: number }
  | { kind: 'status'; status: StatusId; chance: number };

export interface Move {
  id: MoveId;
  name: string;
  /** null = neutral: never strong, never weak, no same-type bonus */
  type: TypeId | null;
  power: number;
  accuracy: number;
  /** turns the move rests after use. 0 = always available */
  cooldown: number;
  effect?: MoveEffect;
  description: string;
}

export interface BaseStats { hp: number; atk: number; def: number; spd: number }

export interface Species {
  id: SpeciesId;
  name: string;
  assetId: SpeciesId;
  types: [TypeId] | [TypeId, TypeId];
  base: BaseStats;
  catchRate: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'very-rare';
  learnset: { level: number; move: MoveId }[];
  evolvesTo?: { species: SpeciesId; level: number };
  /** for companions that never evolve by level: what two of them become */
  combinesTo?: SpeciesId;
  /** true for evolution lines, which grow by evolving instead of blooming */
  evolutionLine: boolean;
  stage: 1 | 2 | 3;
  /** how large it is drawn next to the others */
  size: number;
  habitat: string;
  description: string;
}

export interface Zone {
  id: ZoneId;
  name: string;
  assetId: ZoneId;
  badgeAssetId: `${ZoneId}-badge`;
  era: string;
  tagline: string;
  minLevel: number;
  maxLevel: number;
  unlockLevel: number;
  wild: { species: SpeciesId; weight: number }[];
  keepsake: { name: string; story: string };
}

export type ItemEffect =
  | { kind: 'food'; hunger: number; happiness: number; energy: number }
  | { kind: 'orb'; multiplier: number }
  | { kind: 'heal'; pct: number }
  | { kind: 'revive'; pct: number }
  | { kind: 'toy'; happiness: number; energy: number }
  | { kind: 'groom'; happiness: number }
  | { kind: 'battle'; stat: StatId; stages: number }
  | { kind: 'refresh' };

export interface Item {
  id: ItemId;
  name: string;
  assetId: ItemId;
  type: 'food' | 'orb' | 'healing' | 'care' | 'battle';
  /** permanent items are owned once and never used up */
  permanent: boolean;
  priceCoins: number | null;
  priceGems: number | null;
  effect: ItemEffect;
  description: string;
}

export interface Companion {
  uid: string;
  speciesId: SpeciesId;
  nickname: string;
  level: number;
  /** xp gathered toward the next level */
  xp: number;
  hp: number;
  hunger: number;
  happiness: number;
  energy: number;
  shiny: boolean;
  moves: MoveId[];
  /** permanent points from drills */
  training: Training;
  metZone: ZoneId | 'home';
  metAt: number;
}

export type CounterId =
  | 'feed' | 'play' | 'groom' | 'train' | 'rest' | 'win' | 'catch' | 'explore' | 'evolve' | 'combine' | 'shiny' | 'spend';

export type Counters = Record<CounterId, number>;
export interface Reward { coins: number; gems: number; items?: Partial<Record<ItemId, number>> }
