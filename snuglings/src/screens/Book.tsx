import { useState } from 'react';
import { AssetImage, Icon } from '../components/AssetImage';
import { CompanionSprite } from '../components/CompanionSprite';
import { Button, Page, PartyTabs, Sheet, Tabs, TypeBadge, Presence } from '../components/ui';
import { SPECIES, SPECIES_LIST } from '../data/companions';
import { TYPE_INFO } from '../data/ui';
import { ZONES, STARLING } from '../data/zones';
import { useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { nextForm } from '../systems/combine';
import { speciesCaught, topLevel } from '../systems/save';
import { sound } from '../systems/sound';
import { strongAgainst, TYPES, weakAgainst } from '../systems/typeChart';
import type { SpeciesId, TypeId } from '../types';

const NOTES = [[0, 'Every sofa starts with one cushion.'], [4, 'The kettle is on more often now.'], [8, 'Somebody has started a queue for the brush.'], [14, 'You need more mugs.'], [20, 'The house hums when they all sleep at once.'], [27, 'The big ones have started leaning on the furniture.'], [39, 'Everyone is here. Listen: the clock is ticking.']] as const;

export function Book() {
  const g = useGame();
  const ui = useUi();
  const [tab, setTab] = useState<'friends' | 'types'>('friends');
  const [only, setOnly] = useState<TypeId | 'all'>('all');
  const [open, setOpen] = useState<SpeciesId | null>(null);
  const n = speciesCaught(g);
  const pct = Math.round((n / SPECIES_LIST.length) * 100);
  const note = [...NOTES].reverse().find(([min]) => n >= min)?.[1];
  const sp = open ? SPECIES[open] : null;
  const entry = open ? g.book[open] : undefined;
  const homes = open ? ZONES.filter((z) => z.wild.some((w) => w.species === open)) : [];
  const parent = open ? SPECIES_LIST.find((x) => nextForm(x.id) === open) : undefined;
  const home = homes[0];
  return (
    <Page top={<PartyTabs value="book" />} title="Collection book" note={`${n} of ${SPECIES_LIST.length} discovered`} side={<span className="mb-2 flex w-32 shrink-0" role="meter" aria-label="Collection" aria-valuenow={n} aria-valuemin={0} aria-valuemax={SPECIES_LIST.length}><span className="block h-2.5 w-full overflow-hidden rounded-full bg-ink/10"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#ff8f86,#b27be6_60%,#6d9df0)]" style={{ width: `${pct}%` }} /></span></span>}>
      <p className="mt-1 text-[14px] font-semibold text-ink-soft">{note}</p>
      <div className="mt-3"><Tabs label="Book pages" value={tab} onChange={setTab} options={[{ id: 'friends', label: 'Companions' }, { id: 'types', label: 'Type guide' }]} /></div>
      {tab === 'friends' ? <><div role="group" aria-label="Show" className="no-bar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1">{(['all', ...TYPES] as const).map((t) => <button key={t} type="button" aria-pressed={only === t} onClick={() => { sound('tap'); setOnly(t); }} className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-bold ${only === t ? 'g-plum shadow-soft' : 'bg-white shadow-soft'}`}>{t === 'all' ? 'All' : <><Icon id={TYPE_INFO[t].assetId} className="size-5" />{TYPE_INFO[t].name}</>}</button>)}</div>
        <ul className="mt-2 grid grid-cols-2 gap-2.5">{SPECIES_LIST.filter((s) => only === 'all' || s.types.includes(only)).map((s) => { const e = g.book[s.id]; const got = (e?.caught ?? 0) > 0; const best = Object.values(g.companions).reduce((m, c) => (c.speciesId === s.id ? Math.max(m, c.level) : m), 0); const tint = TYPE_INFO[s.types[0]].tint; return (
        <li key={s.id}><button type="button" onClick={() => { sound('tap'); setOpen(s.id); }} aria-label={got ? s.name : e ? `${s.name}, seen` : 'Not met yet'} className="press relative flex h-28 w-full items-center gap-1 rounded-card pr-2 text-left" style={{ background: got ? `linear-gradient(135deg, color-mix(in srgb, ${tint} 72%, white), ${tint})` : 'linear-gradient(135deg, #ddd4ec, #c9bddf)' }}>
          <span className="block w-[54%] shrink-0 max-[359px]:w-[44%]" style={got ? undefined : { filter: 'brightness(0) invert(.32) sepia(1) saturate(2.2) hue-rotate(222deg)', opacity: e ? 0.85 : 0.55 }}><CompanionSprite speciesId={s.id} plain /></span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">{!got && <Icon id="lock" className="size-6" />}<b className="truncate font-display text-[16px] font-semibold leading-tight max-[359px]:text-[14px]">{e ? s.name : '???'}</b><span className="text-[12px] font-bold leading-tight text-ink/75">{got ? `${TYPE_INFO[s.types[0]].name} · Lv ${best || '-'}` : e ? 'Seen, not a friend yet' : 'Not met yet'}</span></span>
          {e?.shiny && <Icon id="sparkle" alt="Sparkling one found" className="absolute right-2 top-2 size-5" />}</button></li>); })}</ul></>
        : <div className="mt-3 space-y-2.5"><p className="text-[15px] font-semibold text-ink-soft">Strong moves hit 20% harder. Moves that match their owner's type get a 15% bonus.</p>
          {TYPES.map((t) => <div key={t} className="rounded-card bg-white p-3"><TypeBadge type={t} /><div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-sm font-bold"><span>Strong on</span><span className="flex flex-wrap gap-1">{strongAgainst(t).map((x) => <TypeBadge key={x} type={x} small />)}</span><span>Shrugged off by</span><span className="flex flex-wrap gap-1">{weakAgainst(t).map((x) => <TypeBadge key={x} type={x} small />)}</span></div></div>)}</div>}
      <Presence>{sp && <Sheet key="entry" title={entry ? sp.name : '???'} onClose={() => setOpen(null)}>
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-48 rounded-sheet p-3" style={{ backgroundColor: entry ? TYPE_INFO[sp.types[0]].tint : 'rgb(74 53 90 / .08)' }}><div style={(entry?.caught ?? 0) > 0 ? undefined : { filter: 'brightness(0)', opacity: entry ? 0.4 : 0.15 }}><CompanionSprite speciesId={sp.id} idle /></div></div>
          {entry && <div className="flex gap-1.5">{sp.types.map((t) => <TypeBadge key={t} type={t} />)}</div>}
          <p className="text-[17px] font-semibold">{(entry?.caught ?? 0) > 0 ? sp.description : entry ? 'You have met, but it has not joined you yet.' : 'Someone you have not met.'}</p>
          <p className="flex items-center gap-2 rounded-card bg-white px-4 py-2.5 text-[15px] font-bold">{home && <AssetImage kind="zones" id={home.badgeAssetId} className="size-9" eager />}{sp.id === STARLING ? 'Turns up anywhere, once in a while. The longer you look, the likelier it gets.' : home ? `Lives in ${home.name}, Lv ${home.minLevel}-${home.maxLevel}${sp.rarity === 'rare' ? '. A rare sight.' : ''}` : parent?.evolvesTo ? `Raise ${g.book[parent.id] ? parent.name : 'someone small'} to Lv ${parent.evolvesTo.level}, or combine two` : parent ? `Combine two ${g.book[parent.id] ? parent.name : 'of the same companion'}` : sp.habitat}</p>
          {(entry?.caught ?? 0) > 0 && <p className="text-sm font-bold text-ink-soft">Welcomed {entry?.caught} time{entry?.caught === 1 ? '' : 's'}</p>}
          {home && home.unlockLevel <= topLevel(g) && <Button tone="plum" big icon="map" className="w-full" onClick={() => { ui.setZone(home.id); ui.setTab('map'); }}>Show on map</Button>}
        </div></Sheet>}</Presence>
    </Page>
  );
}
