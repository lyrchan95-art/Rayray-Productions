import { ADVENTURE_QUESTS, CARE_QUESTS, type QuestDef } from '../data/goals';
import { SPECIES } from '../data/companions';
import { ZONES } from '../data/zones';
import type { SpeciesId, ZoneId } from '../types';
import { hashString, pick, seededRng } from './rng';

/** Local calendar day, e.g. 2030-01-31. */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function nextDayKey(ms: number): string {
  const d = new Date(ms);
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12).getTime());
}

export function questsFor(day: string, topLevel: number): QuestDef[] {
  const rng = seededRng(hashString(`quests-${day}`));
  const care = pick(rng, CARE_QUESTS);
  const adventurePool = ADVENTURE_QUESTS.filter((q) => q.minLevel <= topLevel);
  const adventure = pick(rng, adventurePool);
  const rest = [...CARE_QUESTS, ...adventurePool].filter((q) => q.counter !== care.counter && q.counter !== adventure.counter);
  return [care, adventure, pick(rng, rest)];
}

/** One species a day is carried in on the breeze and turns up more often. Only from zones you can visit. */
export function breezeFor(day: string, topLevel: number): { zoneId: ZoneId; speciesId: SpeciesId } {
  const rng = seededRng(hashString(`breeze-${day}`));
  const open = ZONES.filter((z) => z.unlockLevel <= topLevel);
  const zone = pick(rng, open.length > 0 ? open : ZONES.slice(0, 1));
  const special = zone.wild.filter((w) => SPECIES[w.species].rarity !== 'common');
  return { zoneId: zone.id, speciesId: pick(rng, special.length > 0 ? special : zone.wild).species };
}
