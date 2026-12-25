import type { AssetKind, Face, SpeciesId } from '../types';

/**
 * Finds art by folder and file name. Drop `emberkit.png` next to `emberkit.svg` (or replace it)
 * and the PNG is used with no code change. Only the address is loaded here; the browser fetches
 * a picture when it is first shown, so zone backgrounds load on demand.
 */
const files = import.meta.glob<string>('./{companions,zones,home,items,ui,effects}/*.{svg,png,webp}', { eager: true, query: '?url', import: 'default' });

type Table = Record<string, string>;
const tables: Record<AssetKind, Table> = { companions: {}, zones: {}, home: {}, items: {}, ui: {}, effects: {} };
const paths: Record<AssetKind, Table> = { companions: {}, zones: {}, home: {}, items: {}, ui: {}, effects: {} };
const isKind = (k: string): k is AssetKind => Object.hasOwn(tables, k);
// .svg first, so a .png or .webp of the same name wins
for (const [path, url] of Object.entries(files).sort(([a], [b]) => Number(b.endsWith('.svg')) - Number(a.endsWith('.svg')))) {
  const m = /^\.\/([a-z]+)\/(.+)\.(svg|png|webp)$/.exec(path);
  if (m?.[1] && m[2] && isKind(m[1])) { tables[m[1]][m[2]] = url; paths[m[1]][m[2]] = path; }
}

export const companionAssets: Table = tables.companions;
/** The art id for an expression. If a species was repainted in another format, its everyday art is used until its faces are too. */
export function faceId(id: SpeciesId, face: Face | null): string {
  const base = paths.companions[id];
  const variant = face ? paths.companions[`${id}-${face}`] : undefined;
  return face && base && variant && base.split('.').pop() === variant.split('.').pop() ? `${id}-${face}` : id;
}
export const assetUrl = (kind: AssetKind, id: string): string | undefined => tables[kind][id];
