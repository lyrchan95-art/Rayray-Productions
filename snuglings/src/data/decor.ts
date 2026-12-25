import type { DecorId, ZoneId } from '../types';

export interface Decor {
  id: DecorId;
  name: string;
  /** opens in the shop once this zone is open */
  zoneId: ZoneId;
  priceCoins: number;
  description: string;
  /** what you notice when you tap it at home */
  line: string;
  /** place in the room, in percent of the 9:16 art. `floor` is the distance from the bottom. */
  spot: { x: number; floor: number; width: number; front: boolean };
}

/** Room keepsakes, one from each age. They change nothing but the room: something to save for. */
export const DECOR: readonly Decor[] = [
  { id: 'sunflower-jug', name: 'Sunflower Jug', zoneId: 'sunpetal-meadow', priceCoins: 150, description: 'From the Harvest Age. The flowers turn to face whoever is hungriest.', line: 'All three flowers are looking at the snack drawer.', spot: { x: 87, floor: 11.5, width: 21, front: true } },
  { id: 'warm-kiln', name: 'Little Kiln', zoneId: 'ember-ridge', priceCoins: 350, description: 'From the Kiln Age. Bakes one invisible teacup a day.', line: 'Something inside went "clink". Probably a teacup.', spot: { x: 13, floor: 12.5, width: 23, front: true } },
  { id: 'lamplighter-lantern', name: 'Street Lantern', zoneId: 'whisper-woods', priceCoins: 600, description: 'From the Lantern Age. It has never once been blown out.', line: 'It got a tiny bit brighter when you came over.', spot: { x: 75, floor: 26.5, width: 20, front: false } },
  { id: 'bottle-ship', name: 'Ship in a Bottle', zoneId: 'dewdrop-shores', priceCoins: 900, description: 'From the Sail Age. Some mornings it faces the other way.', line: 'You can hear a very small captain humming.', spot: { x: 84, floor: 41, width: 17, front: false } },
  { id: 'first-snow-globe', name: 'First Snow Globe', zoneId: 'starlight-peaks', priceCoins: 1400, description: 'From the First Winter. Nobody has ever needed to shake it.', line: 'It is still snowing in there. It has been since Tuesday.', spot: { x: 27, floor: 27.5, width: 14, front: false } },
];
export const DECOR_BY_ID = Object.fromEntries(DECOR.map((d) => [d.id, d])) as Record<DecorId, Decor>;
export const isDecorId = (id: string): id is DecorId => Object.hasOwn(DECOR_BY_ID, id);
