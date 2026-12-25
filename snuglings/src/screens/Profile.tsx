import { motion } from 'framer-motion';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { assetUrl } from '../assets';
import { AssetImage, Icon, Tick } from '../components/AssetImage';
import { CompanionSprite } from '../components/CompanionSprite';
import { Spinner } from '../components/Spinner';
import { Button, hpTone, Meter, Sheet, Tabs, TypeBadge, useDialog } from '../components/ui';
import { SPECIES, SPECIES_LIST } from '../data/companions';
import { DRILLS } from '../data/drills';
import { ITEM_LIST } from '../data/items';
import { MOVES } from '../data/moves';
import { TYPE_INFO } from '../data/ui';
import { ZONE_BY_ID } from '../data/zones';
import { useGame, type ActionResult } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { isNapping } from '../systems/care';
import { nextForm, partnersFor, powerOf } from '../systems/combine';
import { NICKNAME_MAX, PARTY_SIZE } from '../systems/save';
import { sound } from '../systems/sound';
import { BLOOM_LEVELS, canEvolve, knownMoves, statsAt } from '../systems/stats';
import { MAX_PER_STAT, statsOf, STATS, trainedPoints, TRAIN_STEP } from '../systems/training';
import { MAX_LEVEL, xpToNext } from '../systems/xpCurve';
import type { Species } from '../types';

type View = 'stats' | 'moves' | 'story';
/** Everyone in the same evolution line, in order. */
const familyOf = (sp: Species): Species[] => {
  let first = sp;
  for (let p: Species | undefined = sp; p; p = SPECIES_LIST.find((x) => nextForm(x.id) === first.id)) first = p;
  const line = [first];
  for (let e = nextForm(first.id); e; e = nextForm(e)) line.push(SPECIES[e]);
  return line;
};
/** The strongest a stat gets, so bars can be compared between companions. */
const BEST = 95;

export function Profile({ uid }: { uid: string }) {
  const g = useGame();
  const ui = useUi();
  const c = g.companions[uid];
  const [view, setView] = useState<View>('stats');
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(c?.nickname ?? '');
  const [swapping, setSwapping] = useState(false);
  const [resetting, setResetting] = useState(false);
  const { ref, present } = useDialog(ui.close);
  if (!c) return null;
  const sp = SPECIES[c.speciesId];
  const st = statsOf(c);
  const plain = statsAt(c.speciesId, c.level);
  const tint = TYPE_INFO[sp.types[0]].tint;
  const inParty = g.party.includes(uid);
  const isLead = g.party[0] === uid;
  const tell = (r: ActionResult, good?: string): boolean => { if (!r.ok) ui.toast(r.reason, 'oops'); else if (good) { sound('success'); ui.toast(good, 'good'); } return r.ok; };
  const known = knownMoves(c.speciesId, c.level);
  const nextMove = sp.learnset.find((l) => l.level > c.level);
  const remedies = ITEM_LIST.filter((i) => i.effect.kind === (isNapping(c) ? 'revive' : 'heal') && (g.inventory[i.id] ?? 0) > 0);
  const future = sp.evolvesTo ? `Evolves at Lv ${sp.evolvesTo.level}` : sp.evolutionLine ? 'Final form' : c.level < BLOOM_LEVELS[0] ? `Blooms at Lv ${BLOOM_LEVELS[0]}` : c.level < BLOOM_LEVELS[1] ? `Blooms again at Lv ${BLOOM_LEVELS[1]}` : 'In full bloom';
  const family = familyOf(sp);
  const partners = partnersFor(g.companions, uid);
  const bigger = nextForm(sp.id);
  const met = c.metAt > 0 ? new Date(c.metAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;

  if (swapping) return (
    <Sheet title={`Swap ${c.nickname} with`} onClose={() => setSwapping(false)}>
      <div className="grid grid-cols-2 gap-3">{g.party.map((u) => { const p = g.companions[u]; return p && <button key={u} type="button" onClick={() => { if (tell(g.swapWithDen(u, uid), `${c.nickname} joined your party.`)) ui.close(); }} className="press flex flex-col items-center rounded-card bg-white p-3"><CompanionSprite speciesId={p.speciesId} shiny={p.shiny} className="w-24" /><b className="font-display text-lg leading-tight">{p.nickname}</b><span className="text-sm font-bold text-ink-soft">Lv {p.level}</span></button>; })}</div>
    </Sheet>
  );

  return createPortal(
    <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={`${c.nickname}, profile`} tabIndex={-1} className={`absolute inset-0 z-40 flex flex-col bg-cream outline-none ${present ? '' : 'pointer-events-none'}`} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.22 }}>
      <button type="button" aria-label="Back" onClick={() => { sound('tap'); ui.close(); }} className="glass absolute left-4 top-3 z-20 grid size-11 place-items-center rounded-full"><Icon id="back" /></button>
      <div className="scroll-soft min-h-0 flex-1">
        <div className="relative overflow-hidden px-4 pb-9 pt-3" style={{ background: `radial-gradient(90% 60% at 50% 42%, color-mix(in srgb, ${tint} 30%, white), ${tint} 78%, color-mix(in srgb, ${tint} 82%, #3f2b4d))` }}>
          <div className="relative mx-auto mt-2 short:-mt-1 w-[min(88%,46dvh)] short:w-[min(66%,40dvh)]">
            <span aria-hidden="true" className="absolute inset-x-[6%] bottom-[2%] aspect-[1/0.24] rounded-[50%] bg-[radial-gradient(closest-side,rgb(63_43_77/0.26),rgb(63_43_77/0.1)_70%,transparent)] ring-1 ring-white/60" />
            {c.shiny && <span className="g-gold absolute right-0 top-1 z-10 flex items-center gap-1 rounded-full px-3 py-1 text-[13px] font-extrabold shadow-soft"><Icon id="sparkle" className="size-4" />Sparkling</span>}
            <Spinner speciesId={c.speciesId} shiny={c.shiny} name={c.nickname} />
          </div>
          {assetUrl('spins', c.speciesId) && <p aria-hidden="true" className="mt-1 flex items-center justify-center gap-2 text-[13px] font-bold text-ink/75"><Icon id="back" className="size-4" />Drag to turn<Icon id="back" className="size-4 rotate-180" /></p>}
        </div>

        <div className="relative -mt-5 rounded-t-sheet bg-cream px-4 pb-6 pt-4">
          {renaming ? <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); g.rename(uid, draft); setRenaming(false); sound('success'); }}><input autoFocus aria-label="New name" value={draft} maxLength={NICKNAME_MAX} placeholder={sp.name} onChange={(e) => setDraft(e.target.value)} className="h-11 min-w-0 flex-1 rounded-pill border border-ink/20 bg-white px-4 text-lg font-bold" /><Button type="submit" tone="plum" quiet>Save</Button></form>
            : <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h1 className="truncate text-[30px] leading-none">{c.nickname}</h1><p className="mt-1 text-[14px] font-bold text-ink-soft">{sp.name === c.nickname ? sp.habitat : `${sp.name}. ${sp.habitat}`}</p></div><Button className="min-h-10 shrink-0 px-3 text-[14px]" onClick={() => { setDraft(c.nickname); setRenaming(true); }}>Rename</Button></div>}
          <div className="mt-3 flex items-center gap-3"><span className="font-display text-xl font-bold leading-none">Lv {c.level}</span><Meter value={c.level >= MAX_LEVEL ? 1 : c.xp} max={c.level >= MAX_LEVEL ? 1 : xpToNext(c.level)} tone="#7a55c4" label="Experience" /><span className="text-[13px] font-bold text-ink-soft">{c.level >= MAX_LEVEL ? 'Top level' : `${xpToNext(c.level) - c.xp} XP to go`}</span></div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">{sp.types.map((t) => <TypeBadge key={t} type={t} small />)}{!canEvolve(c) && <span className="ml-1 text-[13px] font-bold text-ink-soft">{future}</span>}</div>
          {canEvolve(c) && <Button tone="gold" big icon="sparkle" className="mt-3 w-full" onClick={() => ui.startEvolution(uid)}>Ready to evolve</Button>}
          {bigger && (partners.length > 0 ? <Button tone={canEvolve(c) ? 'cream' : 'gold'} big icon="sparkle" className="mt-3 w-full" onClick={() => ui.startCombine(uid)}>Combine with another {sp.name}</Button> : <p className="mt-2 text-[14px] font-semibold text-ink-soft">Bring home another {sp.name} and the two combine into {g.book[bigger] ? SPECIES[bigger].name : 'something bigger'}.</p>)}

          <div className="mt-4"><Tabs label="Profile" value={view} options={[{ id: 'stats', label: 'Stats' }, { id: 'moves', label: 'Moves' }, { id: 'story', label: 'Story' }]} onChange={setView} /></div>
          {view === 'stats' && <div role="tabpanel" aria-label="Stats" className="mt-4 space-y-3">
            <p className="flex items-baseline justify-between rounded-pill bg-white px-4 py-2.5 shadow-soft"><span className="text-[15px] font-bold">Power</span><span className="font-display text-2xl font-bold leading-none tabular-nums">{powerOf(c)}</span></p>
            <div className="flex items-center gap-3 text-[15px] font-bold"><span className="w-20">Health</span><Meter value={c.hp} max={st.hp} tone={hpTone(c.hp, st.hp)} label="Health" showNumber /></div>
            {STATS.map((id) => <div key={id} className="flex items-center gap-3 text-[15px] font-bold"><span className="w-20">{DRILLS[id].stat}</span><Meter value={st[id]} max={BEST} tone={id === 'atk' ? '#ee7a5c' : id === 'def' ? '#3fa57d' : '#4a90dc'} label={DRILLS[id].stat} /><span className="w-19 text-right tabular-nums">{Math.round(st[id])}{c.training[id] > 0 && <span className="ml-1 text-[13px] text-mint-deep">+{Math.round(c.training[id] * TRAIN_STEP * 100)}%</span>}</span></div>)}
            {remedies.length > 0 && c.hp < st.hp && <div className="flex flex-wrap gap-2">{remedies.map((i) => <button key={i.id} type="button" onClick={() => tell(g.healWith(uid, i.id), 'Much better.')} className="press flex min-h-11 items-center gap-1.5 rounded-pill bg-white px-2.5 text-sm font-bold"><AssetImage kind="items" id={i.assetId} className="size-7" eager />{i.name} ({g.inventory[i.id]})</button>)}</div>}
            <div className="rounded-card bg-white p-3.5 shadow-soft"><p className="text-[14px] font-bold">{trainedPoints(c.training) === 0 ? 'No drills yet. Each one raises a stat for good.' : `${trainedPoints(c.training)} training points. Up to ${MAX_PER_STAT} in one stat.`}</p>
              {resetting ? <div className="mt-2.5"><p className="text-[14px]">All drill points go back to zero, and you can choose a new style. Sure?</p><div className="mt-2 grid grid-cols-2 gap-2"><Button onClick={() => setResetting(false)}>Keep them</Button><Button tone="coral" onClick={() => { g.retrain(uid); setResetting(false); ui.toast('Ready for a new style.', 'good'); }}>Start fresh</Button></div></div>
                : <div className="mt-2.5 flex flex-wrap gap-2">{inParty && <Button tone="plum" icon="drill" onClick={() => { g.setLead(uid); ui.setTab('train'); }}>Train</Button>}{trainedPoints(c.training) > 0 && <Button className="bg-lavender-soft" onClick={() => setResetting(true)}>Change style</Button>}{!inParty && <p className="self-center text-[14px] font-semibold text-ink-soft">Bring it to your party to train.</p>}</div>}</div>
            {trainedPoints(c.training) > 0 && <p className="text-[13px] font-semibold text-ink-soft">Without drills: {STATS.map((id) => `${DRILLS[id].stat} ${Math.round(plain[id])}`).join(', ')}.</p>}
          </div>}
          {view === 'moves' && <div role="tabpanel" aria-label="Moves" className="mt-4"><p className="text-[14px] font-bold text-ink-soft">{c.moves.length} of 4 in use. Tap to change.</p>
            <ul className="mt-2 grid grid-cols-1 gap-2">{known.map((id) => { const m = MOVES[id]; const on = c.moves.includes(id); return (
              <li key={id}><button type="button" aria-pressed={on} onClick={() => { sound('tap'); tell(g.toggleMove(uid, id)); }} className={`flex w-full items-center gap-2.5 rounded-pill p-2.5 text-left shadow-soft ${on ? 'ring-2 ring-plum' : 'opacity-70'}`} style={{ backgroundColor: m.type ? `color-mix(in srgb, ${TYPE_INFO[m.type].tint} 55%, white)` : '#fff' }}>
                <Icon id={m.type ? TYPE_INFO[m.type].assetId : 'heart'} className="size-7" /><span className="min-w-0 flex-1"><b className="font-display text-base leading-tight">{m.name}</b><span className="block text-[13px] font-semibold leading-tight">{m.description}</span></span><span className="text-right text-[13px] font-bold leading-tight">{m.power > 0 ? `Power ${m.power}` : 'Support'}{m.cooldown > 0 && <><br />Rests {m.cooldown}</>}</span>{on && <Tick className="size-6" />}</button></li>); })}</ul>
            {nextMove && <p className="mt-2.5 text-sm font-bold text-ink-soft">Learns {MOVES[nextMove.move].name} at Lv {nextMove.level}.</p>}</div>}
          {view === 'story' && <div role="tabpanel" aria-label="Story" className="mt-4 space-y-4">
            <p className="text-[17px] font-semibold leading-relaxed">{sp.description}</p>
            <dl className="divide-y divide-ink/8 rounded-card bg-white px-4 text-[15px] shadow-soft">{[['Met', c.metZone === 'home' ? 'At your own front door' : ZONE_BY_ID[c.metZone].name], ...(met ? [['Since', met]] : []), ['Lives', sp.habitat], ['Rarity', { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', 'very-rare': 'Very rare' }[sp.rarity]]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="font-bold text-ink-soft">{k}</dt><dd className="m-0 text-right font-bold">{v}</dd></div>)}</dl>
            {family.length > 1 && <div><h2 className="text-lg">Family</h2><ul className="mt-2 grid grid-cols-3 gap-2">{family.map((f) => { const seen = g.book[f.id] !== undefined; return <li key={f.id} className={`rounded-pill bg-white p-2 text-center shadow-soft ${f.id === sp.id ? 'ring-2 ring-plum' : ''}`}><span className="block" style={seen ? undefined : { filter: 'brightness(0) opacity(.26)' }}><CompanionSprite speciesId={f.id} name={seen ? f.name : 'Not met yet'} plain /></span><span className="font-display text-[14px] font-semibold">{seen ? f.name : 'Unknown'}</span></li>; })}</ul></div>}
          </div>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 bg-white px-4 pb-4 pt-3 shadow-[0_-1px_0_rgb(63_43_77/0.08)] short:pb-2 short:pt-2">
        {inParty ? <><Button tone={isLead ? 'cream' : 'plum'} disabled={isLead} className={isLead ? 'bg-lavender-soft' : ''} onClick={() => { g.setLead(uid); ui.toast(`${c.nickname} leads the way.`, 'good'); }}>{isLead ? 'Leading' : 'Make leader'}</Button><Button className="bg-lavender-soft" onClick={() => { if (tell(g.moveToDen(uid), `${c.nickname} went to the den.`)) ui.close(); }}>Send to den</Button></>
          : <Button tone="plum" big className="col-span-2" onClick={() => { if (g.party.length >= PARTY_SIZE) setSwapping(true); else if (tell(g.moveToParty(uid), `${c.nickname} joined your party.`)) ui.close(); }}>{g.party.length >= PARTY_SIZE ? 'Swap into party' : 'Bring to party'}</Button>}
      </div>
    </motion.div>,
    document.getElementById('stage') ?? document.body,
  );
}
