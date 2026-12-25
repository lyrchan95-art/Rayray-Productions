import type { TypeId, ZoneId } from '../types';

export const UI_ICONS = [
  'home', 'map', 'party', 'collection', 'shop',
  'heart', 'carrot', 'moon', 'star', 'coin', 'gem',
  'feed', 'play', 'train', 'rest', 'groom', 'explore',
  'fight', 'catch', 'item', 'run',
  'fire', 'water', 'grass', 'electric', 'ice', 'earth', 'shadow', 'light',
  'lock', 'check', 'close', 'back', 'plus', 'sparkle', 'evolution-arrow',
  'gift', 'gear', 'sound-on', 'sound-off',
  'drill', 'bout', 'guard', 'dash', 'still',
] as const;
export type UiIconId = (typeof UI_ICONS)[number];

export const TYPE_INFO: Record<TypeId, { name: string; assetId: UiIconId; tint: string }> = {
  fire: { name: 'Fire', assetId: 'fire', tint: '#FFC9AE' },
  water: { name: 'Water', assetId: 'water', tint: '#BBDCF7' },
  grass: { name: 'Grass', assetId: 'grass', tint: '#C3E8CF' },
  electric: { name: 'Electric', assetId: 'electric', tint: '#FFE4A1' },
  ice: { name: 'Ice', assetId: 'ice', tint: '#D3ECFA' },
  earth: { name: 'Earth', assetId: 'earth', tint: '#EAD3BE' },
  shadow: { name: 'Shadow', assetId: 'shadow', tint: '#D6C9F5' },
  light: { name: 'Light', assetId: 'light', tint: '#FFEFC6' },
};

/** A full turn of each companion is one sheet: 24 pictures, 6 across and 4 down, starting from the front. */
export const SPIN = { frames: 24, across: 6, down: 4 } as const;

export type HomeArtId = 'cozy-room-day' | 'cozy-room-evening' | 'cozy-room-night';
export const HOME_ART: Record<'day' | 'evening' | 'night', HomeArtId> = {
  day: 'cozy-room-day', evening: 'cozy-room-evening', night: 'cozy-room-night',
};

export const EFFECTS = {
  heartBurst: { assetId: 'heart-burst', ms: 800 },
  zzz: { assetId: 'zzz-float', ms: 1600 },
  levelUp: { assetId: 'level-up-ring', ms: 900 },
  evolution: { assetId: 'evolution-glow', ms: 2500 },
  catchShake: { assetId: 'catch-shake', ms: 700 },
  hitFlash: { assetId: 'hit-flash', ms: 200 },
  heal: { assetId: 'heal-sparkle', ms: 800 },
  shiny: { assetId: 'shiny-sparkle', ms: 2400 },
} as const;
export type EffectId = keyof typeof EFFECTS;

/** The one illustrated map. Spots are percent of the picture, printed by art3d/worldmap.py and nudged clear of the edges. */
export const MAP_ART = 'world-map';
export const MAP_SPOTS: Record<ZoneId, { x: number; y: number; ink: string }> = {
  'sunpetal-meadow': { x: 29, y: 31, ink: '#33753d' }, 'ember-ridge': { x: 73, y: 32.5, ink: '#b34a1f' }, 'whisper-woods': { x: 28, y: 48, ink: '#53408c' },
  'dewdrop-shores': { x: 73, y: 55, ink: '#1c6aa3' }, 'starlight-peaks': { x: 28, y: 68, ink: '#8a4a98' },
};
