import type { SpeciesId, Zone, ZoneId } from '../types';

/** Starling can appear in any zone. The chance climbs with every encounter that is not one, so it always turns up. */
export const STARLING: SpeciesId = 'starling';
export const STARLING_BASE = 0.01;
export const STARLING_STEP = 0.0005;

export const ZONES: readonly Zone[] = [
  {
    id: 'sunpetal-meadow', name: 'Sunpetal Meadow', assetId: 'sunpetal-meadow', badgeAssetId: 'sunpetal-meadow-badge',
    era: 'The Harvest Age', tagline: 'It has been the same golden afternoon here for four hundred years.',
    minLevel: 1, maxLevel: 5, unlockLevel: 1,
    wild: [{ species: 'petalit', weight: 50 }, { species: 'sparkit', weight: 40 }, { species: 'emberbee', weight: 10 }],
    keepsake: { name: 'The Miller\'s Noon', story: 'A brass hand, warm to the touch. The miller stopped it at noon so that lunch would never end. It worked.' },
  },
  {
    id: 'ember-ridge', name: 'Ember Ridge', assetId: 'ember-ridge', badgeAssetId: 'ember-ridge-badge',
    era: 'The Kiln Age', tagline: 'Every teacup in the world was baked on this hill. Some still steam.',
    minLevel: 6, maxLevel: 10, unlockLevel: 6,
    wild: [{ species: 'flinty', weight: 40 }, { species: 'cindermole', weight: 36 }, { species: 'sparkit', weight: 17 }, { species: 'emberkit', weight: 7 }],
    keepsake: { name: 'The Potter\'s Dusk', story: 'A clay numeral, thumbprint still in the back. The potter only ever finished evenings.' },
  },
  {
    id: 'whisper-woods', name: 'Whisper Woods', assetId: 'whisper-woods', badgeAssetId: 'whisper-woods-badge',
    era: 'The Lantern Age', tagline: 'The lanterns are lit each night. No one has met whoever lights them.',
    minLevel: 11, maxLevel: 15, unlockLevel: 11,
    wild: [{ species: 'shroomie', weight: 42 }, { species: 'leafdeer', weight: 36 }, { species: 'shadowmoth', weight: 10 }, { species: 'sproutle', weight: 12 }],
    keepsake: { name: 'The Lamplighter\'s Hour', story: 'A tiny wick that never burns down. A note is wrapped around it: "Back soon. Leave them on."' },
  },
  {
    id: 'dewdrop-shores', name: 'Dewdrop Shores', assetId: 'dewdrop-shores', badgeAssetId: 'dewdrop-shores-badge',
    era: 'The Sail Age', tagline: 'One old ship never left. It says it is waiting for the right wave.',
    minLevel: 16, maxLevel: 20, unlockLevel: 16,
    wild: [{ species: 'bubble', weight: 34 }, { species: 'tidepup', weight: 32 }, { species: 'voltjelly', weight: 22 }, { species: 'bubblit', weight: 12 }],
    keepsake: { name: 'The Captain\'s Dawn', story: 'A shell that ticks. Hold it to your ear and you hear someone counting down to sunrise.' },
  },
  {
    id: 'starlight-peaks', name: 'Starlight Peaks', assetId: 'starlight-peaks', badgeAssetId: 'starlight-peaks-badge',
    era: 'The First Winter', tagline: 'Time began up here, on a Tuesday. It was snowing.',
    minLevel: 21, maxLevel: 28, unlockLevel: 21,
    wild: [{ species: 'frostnip', weight: 40 }, { species: 'crystalcrab', weight: 32 }, { species: 'snowowl', weight: 28 }],
    keepsake: { name: 'The First Midnight', story: 'The very first tick, folded into a snowflake. It is still deciding what comes next.' },
  },
];

export const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z])) as Record<ZoneId, Zone>;
/** Wins in a zone before its keepsake (a lost hour of the home clock) turns up. */
export const KEEPSAKE_WINS = 5;
