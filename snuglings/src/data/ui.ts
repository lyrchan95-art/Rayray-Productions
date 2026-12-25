import type { TypeId } from '../types';

export const UI_ICONS = [
  'home', 'map', 'party', 'collection', 'shop',
  'heart', 'carrot', 'moon', 'star', 'coin', 'gem',
  'feed', 'play', 'train', 'rest', 'groom', 'explore',
  'fight', 'catch', 'item', 'run',
  'fire', 'water', 'grass', 'electric', 'ice', 'earth', 'shadow', 'light',
  'lock', 'check', 'close', 'back', 'plus', 'sparkle', 'evolution-arrow',
  'gift', 'gear', 'sound-on', 'sound-off',
] as const;
export type UiIconId = (typeof UI_ICONS)[number];

export const TYPE_INFO: Record<TypeId, { name: string; assetId: UiIconId; tint: string }> = {
  fire: { name: 'Fire', assetId: 'fire', tint: '#FFC2B5' },
  water: { name: 'Water', assetId: 'water', tint: '#BFE3F8' },
  grass: { name: 'Grass', assetId: 'grass', tint: '#C0F0DC' },
  electric: { name: 'Electric', assetId: 'electric', tint: '#FFE7A3' },
  ice: { name: 'Ice', assetId: 'ice', tint: '#DDF3FB' },
  earth: { name: 'Earth', assetId: 'earth', tint: '#EBD5BD' },
  shadow: { name: 'Shadow', assetId: 'shadow', tint: '#D3C8F3' },
  light: { name: 'Light', assetId: 'light', tint: '#FFF0C2' },
};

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
