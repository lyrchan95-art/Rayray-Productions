import { CompanionSprite } from '../components/CompanionSprite';
import { Icon } from '../components/AssetImage';
import { Button, EmptyState, hpTone, Meter, Page, PartyTabs } from '../components/ui';
import { SPECIES } from '../data/companions';
import { TYPE_INFO } from '../data/ui';
import { useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { isNapping } from '../systems/care';
import { nextForm, partnersFor, readyPairs } from '../systems/combine';
import { PARTY_SIZE } from '../systems/save';
import { canEvolve, maxHp } from '../systems/stats';
import type { Companion } from '../types';

export function Party() {
  const g = useGame();
  const ui = useUi();
  const party = g.party.map((u) => g.companions[u]).filter((c): c is Companion => c !== undefined);
  const den = g.den.map((u) => g.companions[u]).filter((c): c is Companion => c !== undefined).sort((a, b) => b.level - a.level);
  const pairs = readyPairs(g.companions);
  const hurt = party.some((c) => c.hp < maxHp(c) * 0.99 || c.energy < 60);
  return (
    <Page title="Your party" note={`${party.length} of ${PARTY_SIZE}. The first one leads.`} top={<PartyTabs value="party" />} side={hurt && <Button tone="sky" icon="rest" className="shrink-0" onClick={() => { g.restParty(); ui.toast('Everyone is rested and ready.', 'good'); }}>Rest</Button>}>
      {pairs.length > 0 && <ul aria-label="Ready to combine" className="mt-3 space-y-2">{pairs.map((c) => { const to = nextForm(c.speciesId); const many = partnersFor(g.companions, c.uid).length + 1; return to && (
        <li key={c.uid}><button type="button" onClick={() => ui.startCombine(c.uid)} className="press flex w-full items-center gap-2 rounded-card bg-[linear-gradient(120deg,#46306e,#6a4aa8)] p-2.5 pr-4 text-left text-white">
          <span className="flex w-24 shrink-0 max-[359px]:w-14"><CompanionSprite speciesId={c.speciesId} shiny={c.shiny} plain className="w-14" /><CompanionSprite speciesId={c.speciesId} flip plain className="-ml-4 w-14 max-[359px]:hidden" /></span>
          <span className="min-w-0 flex-1"><b className="block font-display text-[17px] leading-tight">{many} {SPECIES[c.speciesId].name}</b><span className="block text-[13px] font-semibold leading-snug text-white/85">Two combine into {g.book[to] ? SPECIES[to].name : 'something bigger'}</span></span>
          <span className="g-gold rounded-full px-3 py-1.5 font-display text-[14px] font-bold text-ink">Combine</span></button></li>); })}</ul>}
      <ul className="mt-3 space-y-3">
        {party.map((c, i) => (
          <li key={c.uid}><button type="button" onClick={() => ui.open({ kind: 'companion', uid: c.uid })} className="press flex w-full items-center gap-3 rounded-card bg-white p-2.5 text-left">
            <span className={`shrink-0 rounded-pill p-1 ${i === 0 ? 'w-28' : 'w-19'}`} style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${TYPE_INFO[SPECIES[c.speciesId].types[0]].tint} 60%, white), ${TYPE_INFO[SPECIES[c.speciesId].types[0]].tint})` }}><CompanionSprite speciesId={c.speciesId} shiny={c.shiny} napping={isNapping(c)} idle={i === 0} /></span>
            <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><b className="truncate font-display text-lg leading-tight">{c.nickname}</b><b className="shrink-0 text-sm">Lv {c.level}</b></span>
              <span className="mt-1 flex"><Meter value={c.hp} max={maxHp(c)} tone={hpTone(c.hp, maxHp(c))} label="Health" showNumber /></span>
              <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[13px] font-bold">{i === 0 && <span className="rounded-full bg-lavender-soft text-plum-deep px-2 py-0.5">Leader</span>}{isNapping(c) && <span className="rounded-full bg-lavender-soft px-2 py-0.5">Napping</span>}{canEvolve(c) && <span className="flex items-center gap-1 g-gold rounded-full px-2 py-0.5"><Icon id="sparkle" className="size-4" />Ready to evolve</span>}{!isNapping(c) && !canEvolve(c) && SPECIES[c.speciesId].types.map((t) => <span key={t} className="flex items-center gap-1"><Icon id={TYPE_INFO[t].assetId} className="size-4.5" />{TYPE_INFO[t].name}</span>)}</span></span>
          </button></li>))}
        {party.length < PARTY_SIZE && <li><button type="button" onClick={() => ui.setTab('map')} className="flex min-h-18 w-full items-center justify-center gap-2 rounded-card border border-dashed border-ink/25 bg-white/50 font-display text-base font-semibold text-ink-soft"><Icon id="plus" className="size-6 opacity-60" />Room for {PARTY_SIZE - party.length} more</button></li>}
      </ul>
      <h2 className="mt-6 text-2xl">The den {den.length > 0 && <span className="text-base text-ink-soft">({den.length})</span>}</h2>
      {den.length === 0 ? <div className="mt-2"><EmptyState icon="rest" title="Quiet in here" text="When your party is full, new friends settle in the den. No one is ever turned away." /></div>
        : <ul className="mt-2 grid grid-cols-3 gap-2.5">{den.map((c) => <li key={c.uid}><button type="button" onClick={() => ui.open({ kind: 'companion', uid: c.uid })} className="press relative flex w-full flex-col items-center rounded-card bg-white p-2"><CompanionSprite speciesId={c.speciesId} shiny={c.shiny} className="w-full max-w-24" /><b className="w-full truncate text-center font-display leading-tight">{c.nickname}</b><span className="text-[13px] font-bold text-ink-soft">Lv {c.level}</span>{canEvolve(c) && <Icon id="sparkle" alt="Ready to evolve" className="absolute right-1.5 top-1.5" />}</button></li>)}</ul>}
    </Page>
  );
}
