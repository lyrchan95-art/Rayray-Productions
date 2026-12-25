import type { Item, ItemId } from '../types';

const list: Item[] = [
  { id: 'berry-snack', name: 'Berry Snack', assetId: 'berry-snack', type: 'food', permanent: false, priceCoins: 10, priceGems: null, effect: { kind: 'food', hunger: 25, happiness: 6, energy: 0 }, description: 'A bowl of red berries. Fills 25 hunger.' },
  { id: 'veggie-bento', name: 'Veggie Bento', assetId: 'veggie-bento', type: 'food', permanent: false, priceCoins: 25, priceGems: null, effect: { kind: 'food', hunger: 50, happiness: 6, energy: 20 }, description: 'Carrot stars and rice. Fills 50 hunger and 20 energy.' },
  { id: 'honey-cake', name: 'Honey Cake', assetId: 'honey-cake', type: 'food', permanent: false, priceCoins: 30, priceGems: null, effect: { kind: 'food', hunger: 35, happiness: 25, energy: 0 }, description: 'Three soft layers. Fills 35 hunger and 25 happiness.' },
  { id: 'star-fruit', name: 'Star Fruit', assetId: 'star-fruit', type: 'food', permanent: false, priceCoins: 110, priceGems: 2, effect: { kind: 'food', hunger: 100, happiness: 100, energy: 100 }, description: 'Glows faintly. Fills everything to the top.' },
  { id: 'cozy-orb', name: 'Cozy Orb', assetId: 'cozy-orb', type: 'orb', permanent: false, priceCoins: 15, priceGems: null, effect: { kind: 'orb', multiplier: 1 }, description: 'A pocket-sized blanket fort.' },
  { id: 'great-orb', name: 'Plush Orb', assetId: 'great-orb', type: 'orb', permanent: false, priceCoins: 40, priceGems: null, effect: { kind: 'orb', multiplier: 1.5 }, description: 'Extra pillows inside. 1.5x more inviting.' },
  { id: 'ultra-orb', name: 'Starlit Orb', assetId: 'ultra-orb', type: 'orb', permanent: false, priceCoins: 110, priceGems: 2, effect: { kind: 'orb', multiplier: 2.4 }, description: 'Has a tiny skylight. 2.4x more inviting.' },
  { id: 'mini-potion', name: 'Mini Potion', assetId: 'mini-potion', type: 'healing', permanent: false, priceCoins: 18, priceGems: null, effect: { kind: 'heal', pct: 0.5 }, description: 'Restores half of one companion\'s health.' },
  { id: 'full-tonic', name: 'Full Tonic', assetId: 'full-tonic', type: 'healing', permanent: false, priceCoins: 45, priceGems: null, effect: { kind: 'heal', pct: 1 }, description: 'Tastes of every colour. Restores all health.' },
  { id: 'revive-feather', name: 'Wake-up Feather', assetId: 'revive-feather', type: 'healing', permanent: false, priceCoins: 40, priceGems: null, effect: { kind: 'revive', pct: 0.6 }, description: 'Tickles a napping companion awake with 60% health.' },
  { id: 'yarn-ball', name: 'Yarn Ball', assetId: 'yarn-ball', type: 'care', permanent: true, priceCoins: 40, priceGems: null, effect: { kind: 'toy', happiness: 18, energy: 6 }, description: 'A classic. Gives 18 happiness each play.' },
  { id: 'bubble-wand', name: 'Bubble Wand', assetId: 'bubble-wand', type: 'care', permanent: true, priceCoins: 160, priceGems: null, effect: { kind: 'toy', happiness: 28, energy: 6 }, description: 'Yours forever. Gives 28 happiness each play.' },
  { id: 'music-box', name: 'Music Box', assetId: 'music-box', type: 'care', permanent: true, priceCoins: 380, priceGems: 8, effect: { kind: 'toy', happiness: 40, energy: 0 }, description: 'Yours forever. Gives 40 happiness and costs no energy.' },
  { id: 'brush', name: 'Soft Brush', assetId: 'brush', type: 'care', permanent: true, priceCoins: 40, priceGems: null, effect: { kind: 'groom', happiness: 12 }, description: 'One hundred strokes before bed.' },
  { id: 'power-snack', name: 'Power Snack', assetId: 'power-snack', type: 'battle', permanent: false, priceCoins: 22, priceGems: null, effect: { kind: 'battle', stat: 'atk', stages: 2 }, description: 'In battle: attack goes up a lot.' },
  { id: 'guard-cookie', name: 'Guard Cookie', assetId: 'guard-cookie', type: 'battle', permanent: false, priceCoins: 22, priceGems: null, effect: { kind: 'battle', stat: 'def', stages: 2 }, description: 'In battle: defense goes up a lot.' },
  { id: 'swift-candy', name: 'Swift Candy', assetId: 'swift-candy', type: 'battle', permanent: false, priceCoins: 18, priceGems: null, effect: { kind: 'battle', stat: 'spd', stages: 2 }, description: 'In battle: speed goes up a lot.' },
  { id: 'pocket-hourglass', name: 'Pocket Hourglass', assetId: 'pocket-hourglass', type: 'care', permanent: false, priceCoins: null, priceGems: 3, effect: { kind: 'refresh' }, description: 'Turns back a tired hour. Refills the whole party, naps included.' },
];

export const ITEMS = Object.fromEntries(list.map((x) => [x.id, x])) as Record<ItemId, Item>;
export const ITEM_LIST: readonly Item[] = list;
export const isItemId = (id: string): id is ItemId => Object.hasOwn(ITEMS, id);

export const STARTING_INVENTORY: Partial<Record<ItemId, number>> = {
  'berry-snack': 4, 'cozy-orb': 6, 'mini-potion': 2, 'yarn-ball': 1, brush: 1,
};
export const STARTING_COINS = 60;
export const STARTING_GEMS = 3;
