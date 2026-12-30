import { AssetImage, Icon, Tick } from '../components/AssetImage';
import { CompanionSprite } from '../components/CompanionSprite';
import { Button, hpTone, Meter, Page, TypeBadge } from '../components/ui';
import { SPECIES } from '../data/companions';
import { RIVALS } from '../data/rivals';
import { ZONE_BY_ID, ZONES } from '../data/zones';
import { rungOf, useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { isNapping } from '../systems/care';
import { topLevel } from '../systems/save';
import { sound } from '../systems/sound';
import { maxHp } from '../systems/stats';
import type { Companion, ZoneId } from '../types';

/** Brings the chosen age into the row of chips without moving the page. */
const inView = (el: HTMLButtonElement | null): void => { const row = el?.parentElement; if (el && row) row.scrollLeft = el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2; };

/** The Fight section. Five named rivals in each age, then open bouts for practice. */
export function Ring({ zoneId }: { zoneId: ZoneId }) {
  const s = useGame();
  const ui = useUi();
  const top = topLevel(s);
  // A closed age can be picked on the map; the ring falls back to the newest one you can enter.
  const open = ZONES.filter((z) => z.unlockLevel <= top);
  const zone = open.find((z) => z.id === zoneId) ?? open[open.length - 1] ?? ZONE_BY_ID['sunpetal-meadow'];
  const rivals = RIVALS[zone.id];
  const beaten = rungOf(s, zone.id);
  const next = rivals[beaten];
  const party = s.party.map((u) => s.companions[u]).filter((c): c is Companion => c !== undefined);
  const lead = party[0];
  const hurt = party.some((c) => c.hp < maxHp(c) * 0.7);
  const low = next && lead && Math.max(...next.team.map((f) => f.level)) > lead.level + 1;
  const shown = next ?? rivals[rivals.length - 1];

  return (
    <Page title="Fight" note="Five rivals hold each age. The last one keeps a lost hour.">
      <div className="no-bar relative -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Choose an age">
        {ZONES.map((z) => { const shut = z.unlockLevel > top; const on = z.id === zone.id; return (
          <button key={z.id} ref={on ? inView : undefined} type="button" aria-pressed={on} aria-disabled={shut} onClick={() => { if (shut) { ui.toast(`${z.name} opens at Lv ${z.unlockLevel}.`); return; } sound('tap'); ui.setZone(z.id); }} className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-left shadow-soft ${on ? 'g-plum' : 'bg-white'} ${shut ? 'opacity-55' : ''}`}>
            <AssetImage kind="zones" id={z.badgeAssetId} className="size-10" eager /><span><span className="block font-display text-[15px] font-semibold leading-tight">{z.name}</span><span className={`block text-[12px] font-bold leading-tight ${on ? 'text-white/85' : 'text-ink-soft'}`}>{shut ? `Opens at Lv ${z.unlockLevel}` : `${rungOf(s, z.id)} of 5 beaten`}</span></span>
          </button>); })}
      </div>

      {shown && <section aria-label={next ? 'Next rival' : 'This age is cleared'} className="mt-3 overflow-hidden rounded-card bg-white shadow-lift">
        <div className="relative h-54 overflow-hidden short:h-40">
          <AssetImage kind="zones" id={zone.assetId} className="absolute inset-x-0 bottom-0 w-full brightness-[0.7] saturate-[0.9]" eager />
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgb(30_18_44/0.72),rgb(30_18_44/0.12)_52%,rgb(30_18_44/0.5))]" />
          <div className="absolute inset-x-4 top-3 text-white"><p className="text-[13px] font-bold text-gold">{next ? `Rival ${beaten + 1} of 5` : 'All five beaten'}</p><h2 className="text-[25px]">{next ? next.name : `${zone.name} is yours`}</h2><p className="text-[14px] font-semibold text-white/85">{next ? next.title : 'Open bouts are still on.'}</p></div>
          <div className="absolute -bottom-3 right-1 flex items-end">{shown.team.map((f, i) => <CompanionSprite key={f.species} speciesId={f.species} idle flip className={`${i === shown.team.length - 1 ? 'w-40 short:w-32' : '-mr-12 w-30 short:w-24'}`} />)}</div>
        </div>
        <div className="p-3.5">
          {next && <><p className="text-[15px] font-semibold italic leading-snug">“{next.line}”</p>
            <ul className="mt-2.5 space-y-1.5">{next.team.map((f) => <li key={f.species} className="flex flex-wrap items-center gap-1.5 text-[14px] font-bold"><span className="font-display text-base font-semibold">{SPECIES[f.species].name}</span><span className="mr-auto text-ink-soft">Lv {f.level}</span>{SPECIES[f.species].types.map((t) => <TypeBadge key={t} type={t} small />)}</li>)}</ul></>}
          {low && <button type="button" onClick={() => ui.setTab('map')} className="mt-2.5 flex min-h-11 w-full items-center gap-2 rounded-pill bg-gold-soft px-3 text-left text-[14px] font-bold leading-tight"><Icon id="map" className="size-5" />Tough for {lead?.nickname}. Win an open bout first, or go and find more company.</button>}
          <Button tone="plum" big icon="bout" className="mt-3 w-full" onClick={() => ui.fight(zone.id, next ? beaten : null)}>{next ? 'Step into the ring' : 'Open bout'}</Button>
          {next && <Button className="mt-2 w-full" onClick={() => ui.fight(zone.id, null)}>Open bout, for practice</Button>}
        </div>
      </section>}

      <section aria-label="Your corner" className="mt-4 rounded-card bg-white p-3.5 shadow-soft">
        <div className="flex min-h-9 items-center justify-between"><h2 className="text-lg">Your corner</h2>{hurt && <Button tone="sky" icon="rest" className="min-h-9 px-3 text-[14px]" onClick={() => { s.restParty(); ui.toast('Everyone is rested and ready.', 'good'); }}>Rest</Button>}</div>
        <ul className="mt-1.5 grid grid-cols-4 gap-2">{party.map((c, i) => <li key={c.uid}><button type="button" aria-label={i === 0 ? `${c.nickname} goes first` : `Send ${c.nickname} first`} onClick={() => { sound('tap'); s.setLead(c.uid); }} className={`flex w-full flex-col items-center rounded-pill p-1 pb-1.5 ${i === 0 ? 'bg-lavender-soft ring-2 ring-plum' : 'bg-cream'}`}><CompanionSprite speciesId={c.speciesId} shiny={c.shiny} napping={isNapping(c)} plain className="w-full max-w-18" /><span className="w-full truncate text-center text-[13px] font-bold leading-tight">{c.nickname}</span><span className="mt-1 flex w-4/5"><Meter slim value={c.hp} max={maxHp(c)} tone={hpTone(c.hp, maxHp(c))} label="Health" /></span></button></li>)}</ul>
        <p className="mt-2 text-[13px] font-semibold text-ink-soft">The first one steps in. Tap another to change.</p>
      </section>

      <h2 className="mt-5 text-lg">Rivals of {zone.era.replace(/^The/, 'the')}</h2>
      <ol className="mt-2 space-y-2">{rivals.map((r, i) => { const won = i < beaten; const now = i === beaten; return (
        <li key={r.name} className={`flex items-center gap-3 rounded-pill bg-white p-2 pr-3 shadow-soft ${won || now ? '' : 'opacity-60'}`}>
          <span className="relative size-12 shrink-0 rounded-full bg-lavender-soft"><span className="block" style={won || now ? undefined : { filter: 'brightness(0) opacity(.28)' }}><CompanionSprite speciesId={r.team[r.team.length - 1]?.species ?? 'petalit'} plain /></span>{won && <Tick alt="Beaten" className="absolute -bottom-0.5 -right-0.5 size-4.5 ring-1" />}</span>
          <span className="min-w-0 flex-1"><b className="block truncate font-display text-base font-semibold leading-tight">{r.name}</b><span className="block truncate text-[13px] font-semibold text-ink-soft">{r.title}, Lv {Math.max(...r.team.map((f) => f.level))}</span></span>
          {won ? <Button className="min-h-10 shrink-0 bg-lavender-soft px-3 text-[14px]" aria-label={`Rematch ${r.name}`} onClick={() => ui.fight(zone.id, i)}>Rematch</Button> : now ? <span className="shrink-0 text-[13px] font-extrabold text-plum-deep">Next</span> : <Icon id="lock" className="size-5" />}
        </li>); })}</ol>
    </Page>
  );
}
