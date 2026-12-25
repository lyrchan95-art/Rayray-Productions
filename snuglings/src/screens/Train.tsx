import { useState } from 'react';
import { Drill } from '../components/Drill';
import { AssetImage, Icon } from '../components/AssetImage';
import { CompanionSprite } from '../components/CompanionSprite';
import { Button, Meter, Page, Presence } from '../components/ui';
import { TYPE_INFO } from '../data/ui';
import { SPECIES } from '../data/companions';
import { useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { isNapping, TRAIN_ENERGY } from '../systems/care';
import { sound } from '../systems/sound';
import { DRILLS } from '../data/drills';
import { MAX_PER_STAT, MAX_TRAINING, statsOf, STATS, trainedPoints, trainingRoom, TRAIN_STEP } from '../systems/training';
import type { Companion, StatId } from '../types';

/** The Train section. Three drills, each a permanent gain in one stat that carries into the ring. */
export function Train() {
  const s = useGame();
  const ui = useUi();
  const [picked, setPicked] = useState<string | null>(null);
  const [drill, setDrill] = useState<StatId | null>(null);
  const party = s.party.map((u) => s.companions[u]).filter((c): c is Companion => c !== undefined);
  const c = party.find((x) => x.uid === picked) ?? party[0];
  if (!c) return null;
  const used = trainedPoints(c.training);
  const room = trainingRoom(c.level);
  const full = used >= room;
  const tired = isNapping(c) || c.energy < TRAIN_ENERGY;
  const now = statsOf(c);
  const go = (id: StatId) => { if (tired) { ui.toast(`${c.nickname} needs a rest first.`, 'oops'); return; } sound('tap'); setDrill(id); };

  return (
    <Page title="Train" note="Drills raise a stat for good. It counts in every bout.">
      <section aria-label={c.nickname} className="relative mt-3 overflow-hidden rounded-card shadow-soft" style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${TYPE_INFO[SPECIES[c.speciesId].types[0]].tint} 45%, white), ${TYPE_INFO[SPECIES[c.speciesId].types[0]].tint})` }}>
        <div className="flex items-center">
          <CompanionSprite speciesId={c.speciesId} shiny={c.shiny} napping={isNapping(c)} idle name={c.nickname} className="-my-1 w-[44%] shrink-0 short:w-[34%]" />
          <div className="min-w-0 flex-1 py-3 pr-4"><h2 className="truncate text-2xl">{c.nickname}</h2><p className="text-[14px] font-bold">Lv {c.level}</p>
            <p className="mt-2 text-[14px] font-bold leading-tight">{used} of {room} training points</p><div className="mt-1.5 flex"><Meter slim value={used} max={room} tone="#7a55c4" label="Training points used" /></div>
            <p className="mt-1.5 text-[13px] font-semibold leading-snug">{full ? (room >= MAX_TRAINING ? 'Fully trained. Reset its style on its profile.' : `Lv ${c.level + 1} makes room for one more.`) : 'Pick the stat you want to be known for.'}</p></div>
        </div>
      </section>
      {party.length > 1 && <div className="mt-3 flex gap-2.5" role="group" aria-label="Who trains">{party.map((p) => <button key={p.uid} type="button" aria-pressed={p.uid === c.uid} aria-label={`Train ${p.nickname}`} onClick={() => { sound('tap'); setPicked(p.uid); }} className={`size-14 rounded-pill bg-white p-0.5 shadow-soft ${p.uid === c.uid ? 'ring-2 ring-plum' : ''}`}><CompanionSprite speciesId={p.speciesId} shiny={p.shiny} napping={isNapping(p)} plain /></button>)}</div>}

      <ul className="mt-4 space-y-3">{STATS.map((id) => { const d = DRILLS[id]; const pts = c.training[id]; const maxed = pts >= MAX_PER_STAT; return (
        <li key={id} className="rounded-card bg-white p-3.5 shadow-soft">
          <div className="flex items-center gap-3">
            <span className={`grid size-13 shrink-0 place-items-center rounded-pill ${d.tone}`}><Icon id={d.icon} className="size-8" /></span>
            <div className="min-w-0 flex-1"><h3 className="text-lg leading-tight">{d.name}</h3><p className="text-[14px] font-semibold leading-snug text-ink-soft">{d.why}</p></div>
            <Button tone="plum" className="min-h-12 shrink-0 px-5" aria-disabled={tired} aria-label={`${d.name}, trains ${d.stat}`} onClick={() => go(id)}>Drill</Button>
          </div>
          <div className="mt-3 flex items-center gap-2 text-[14px] font-bold"><span className="w-31 shrink-0">{d.stat} <span className="font-display text-lg font-bold">{Math.round(now[id])}</span>{pts > 0 && <span className="ml-1 text-[13px] text-mint-deep">+{Math.round(pts * TRAIN_STEP * 100)}%</span>}</span>
            <span className="flex flex-1 gap-1" role="img" aria-label={`${pts} of ${MAX_PER_STAT} points`}>{Array.from({ length: MAX_PER_STAT }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < pts ? 'bg-plum' : 'bg-ink/10'}`} />)}</span>{maxed && <span className="text-[13px]">Max</span>}</div>
        </li>); })}</ul>
      <div className="mt-4 flex items-center gap-3 rounded-card bg-white p-3 shadow-soft">
        <AssetImage kind="ui" id="moon" className="size-7" eager /><span className="w-14 text-[14px] font-bold">Energy</span><Meter value={c.energy} tone="#4a90dc" label="Energy" /><Button tone={tired ? 'sky' : 'cream'} icon="rest" className="min-h-10 shrink-0 px-3 text-[14px]" onClick={() => { s.restParty(); ui.toast('Everyone is rested and ready.', 'good'); }}>Rest</Button>
      </div>
      <Presence>{drill && <Drill key={drill} stat={drill} companion={c} onClose={() => setDrill(null)} />}</Presence>
    </Page>
  );
}
