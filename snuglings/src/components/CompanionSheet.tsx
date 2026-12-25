import { useState } from 'react';
import { SPECIES } from '../data/companions';
import { ITEM_LIST } from '../data/items';
import { MOVES } from '../data/moves';
import { TYPE_INFO } from '../data/ui';
import { ZONE_BY_ID } from '../data/zones';
import { useGame, type ActionResult } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { isNapping } from '../systems/care';
import { NICKNAME_MAX, PARTY_SIZE } from '../systems/save';
import { sound } from '../systems/sound';
import { BLOOM_LEVELS, canEvolve, knownMoves, statsAt } from '../systems/stats';
import { MAX_LEVEL, xpToNext } from '../systems/xpCurve';
import { AssetImage, Icon } from './AssetImage';
import { CompanionSprite } from './CompanionSprite';
import { Button, hpTone, Meter, Sheet, TypeBadge } from './ui';

export function CompanionSheet({ uid }: { uid: string }) {
  const g = useGame();
  const ui = useUi();
  const c = g.companions[uid];
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(c?.nickname ?? '');
  const [swapping, setSwapping] = useState(false);
  if (!c) return null;
  const sp = SPECIES[c.speciesId];
  const st = statsAt(c.speciesId, c.level);
  const inParty = g.party.includes(uid);
  const isLead = g.party[0] === uid;
  const tell = (r: ActionResult, good?: string): boolean => { if (!r.ok) ui.toast(r.reason, 'oops'); else if (good) { sound('success'); ui.toast(good, 'good'); } return r.ok; };
  const known = knownMoves(c.speciesId, c.level);
  const nextMove = sp.learnset.find((l) => l.level > c.level);
  const remedies = ITEM_LIST.filter((i) => i.effect.kind === (isNapping(c) ? 'revive' : 'heal') && (g.inventory[i.id] ?? 0) > 0);
  const future = sp.evolvesTo ? `Evolves at Lv ${sp.evolvesTo.level}` : sp.evolutionLine ? 'Fully grown' : c.level < BLOOM_LEVELS[0] ? `Blooms at Lv ${BLOOM_LEVELS[0]}` : c.level < BLOOM_LEVELS[1] ? `Blooms again at Lv ${BLOOM_LEVELS[1]}` : 'In full bloom';

  if (swapping) return (
    <Sheet title={`Swap ${c.nickname} with...`} onClose={() => setSwapping(false)}>
      <div className="grid grid-cols-2 gap-3">{g.party.map((u) => { const p = g.companions[u]; return p && <button key={u} type="button" onClick={() => { if (tell(g.swapWithDen(u, uid), `${c.nickname} joined your party.`)) ui.close(); }} className="press flex flex-col items-center rounded-card bg-white p-3"><CompanionSprite speciesId={p.speciesId} shiny={p.shiny} className="w-24" /><b className="font-display text-lg leading-tight">{p.nickname}</b><span className="text-sm font-bold text-ink-soft">Lv {p.level}</span></button>; })}</div>
    </Sheet>
  );

  return (
    <Sheet title={c.nickname} onClose={ui.close} tall footer={
      <div className="grid grid-cols-2 gap-2.5">
        {inParty ? <><Button tone={isLead ? 'cream' : 'coral'} disabled={isLead} onClick={() => { g.setLead(uid); ui.toast(`${c.nickname} leads the way.`, 'good'); }}>{isLead ? 'Leading' : 'Make leader'}</Button><Button onClick={() => { if (tell(g.moveToDen(uid), `${c.nickname} is relaxing in the den.`)) ui.close(); }}>Send to den</Button></>
          : <Button tone="coral" big className="col-span-2" onClick={() => { if (g.party.length >= PARTY_SIZE) setSwapping(true); else if (tell(g.moveToParty(uid), `${c.nickname} joined your party.`)) ui.close(); }}>{g.party.length >= PARTY_SIZE ? 'Swap into party' : 'Bring to party'}</Button>}
      </div>}>
      <div className="flex items-center gap-3">
        <div className="w-36 shrink-0 rounded-card p-2" style={{ backgroundColor: TYPE_INFO[sp.types[0]].tint }}><CompanionSprite speciesId={c.speciesId} shiny={c.shiny} idle napping={isNapping(c)} /></div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5"><span className="font-display text-2xl font-bold leading-none">Lv {c.level}</span>{sp.types.map((t) => <TypeBadge key={t} type={t} small />)}</div>
          <Meter slim value={c.xp} max={xpToNext(c.level)} tone="var(--color-lavender)" label="Experience" />
          <p className="text-sm font-bold text-ink-soft">{c.level >= MAX_LEVEL ? 'Top level' : `${xpToNext(c.level) - c.xp} XP to Lv ${c.level + 1}`}. {future}.</p>
          <button type="button" className="min-h-9 text-sm font-bold underline underline-offset-4" onClick={() => { setDraft(c.nickname); setRenaming(!renaming); }}>Change name</button>
        </div>
      </div>
      {renaming && <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); g.rename(uid, draft); setRenaming(false); sound('success'); }}><input autoFocus aria-label="New name" value={draft} maxLength={NICKNAME_MAX} placeholder={sp.name} onChange={(e) => setDraft(e.target.value)} className="h-11 min-w-0 flex-1 rounded-pill border-2 border-ink/15 bg-white px-4 font-bold" /><Button type="submit" tone="mint" quiet>Save</Button></form>}
      {canEvolve(c) && <Button tone="gold" big icon="sparkle" className="mt-4 w-full" onClick={() => ui.startEvolution(uid)}>Ready to evolve</Button>}

      <div className="mt-4 flex"><Meter value={c.hp} max={st.hp} tone={hpTone(c.hp, st.hp)} label="Health" icon="heart" showNumber /></div>
      {remedies.length > 0 && c.hp < st.hp && <div className="mt-2 flex flex-wrap gap-2">{remedies.map((i) => <button key={i.id} type="button" onClick={() => tell(g.healWith(uid, i.id), 'Much better!')} className="press flex min-h-11 items-center gap-1.5 rounded-2xl bg-white px-2.5 text-sm font-bold"><AssetImage kind="items" id={i.assetId} className="size-7" eager />{i.name} ({g.inventory[i.id]})</button>)}</div>}
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">{([['Attack', st.atk], ['Defense', st.def], ['Speed', st.spd]] as const).map(([l, v]) => <div key={l} className="rounded-pill bg-white py-2"><dt className="text-sm font-bold text-ink-soft">{l}</dt><dd className="m-0 font-display text-xl font-bold leading-tight">{Math.round(v)}</dd></div>)}</dl>

      <h3 className="mt-5 text-lg">Moves <span className="text-sm font-bold text-ink-soft">{c.moves.length} of 4 in use. Tap to change.</span></h3>
      <ul className="mt-2 grid grid-cols-1 gap-2">{known.map((id) => { const m = MOVES[id]; const on = c.moves.includes(id); return (
        <li key={id}><button type="button" aria-pressed={on} onClick={() => { sound('tap'); tell(g.toggleMove(uid, id)); }} className={`flex w-full items-center gap-2.5 rounded-pill border-3 p-2.5 text-left ${on ? 'border-ink/50' : 'border-transparent opacity-70'}`} style={{ backgroundColor: m.type ? TYPE_INFO[m.type].tint : '#fff' }}>
          <Icon id={m.type ? TYPE_INFO[m.type].assetId : 'heart'} className="size-7" /><span className="min-w-0 flex-1"><b className="font-display text-base leading-tight">{m.name}</b><span className="block text-[13px] font-semibold leading-tight">{m.description}</span></span><span className="text-right text-[13px] font-bold leading-tight">{m.power > 0 ? `Power ${m.power}` : 'Support'}{m.cooldown > 0 && <><br />Rests {m.cooldown}</>}</span>{on && <Icon id="check" className="size-6" />}</button></li>); })}</ul>
      {nextMove && <p className="mt-2 text-sm font-bold text-ink-soft">Learns {MOVES[nextMove.move].name} at Lv {nextMove.level}.</p>}
      <p className="mt-5 text-[15px] text-ink-soft">{sp.description} {c.metZone === 'home' ? 'You met at your own front door.' : `You met in ${ZONE_BY_ID[c.metZone].name}.`}</p>
    </Sheet>
  );
}
