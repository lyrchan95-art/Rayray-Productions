import { motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { assetUrl, faceId } from '../assets';
import { AssetImage, Icon } from '../components/AssetImage';
import { BattleResult } from '../components/BattleResult';
import { CompanionSprite, Effect } from '../components/CompanionSprite';
import { Button, Meter } from '../components/ui';
import { SPECIES } from '../data/companions';
import { ITEM_LIST, ITEMS } from '../data/items';
import type { UiIconId } from '../data/ui';
import { ZONE_BY_ID } from '../data/zones';
import { useGame, type BattleSummary, type MeetingReport } from '../store/gameStore';
import { useUi, type Encounter } from '../store/uiStore';
import { isCozy } from '../systems/care';
import { catchChance, catchLabel, throwOrb } from '../systems/catchRate';
import { ANSWER, approach, PATIENCE, REPLIES, SHINY_PATIENCE, startMeeting, turnedDown, type Approach, type Meeting } from '../systems/meeting';
import { nextForm } from '../systems/combine';
import { sound } from '../systems/sound';
import type { Face, ItemId } from '../types';

type OrbPhase = { item: ItemId; phase: 'fly' | 'wobble' | 'caught' | 'open'; wobble: number } | null;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const WAYS: readonly { id: Approach; label: string; icon: UiIconId; tone: string }[] = [
  { id: 'snack', label: 'Offer food', icon: 'carrot', tone: 'g-coral' }, { id: 'play', label: 'Play', icon: 'play', tone: 'g-mint' }, { id: 'still', label: 'Keep still', icon: 'still', tone: 'g-lavender' },
];

/** Meeting a wild companion. No fighting here: read it, earn its trust, invite it home. */
export function Meet({ encounter }: { encounter: Encounter }) {
  const game = useGame();
  const ui = useUi();
  const zone = ZONE_BY_ID[encounter.zoneId];
  const sp = SPECIES[encounter.speciesId];
  const lead = game.companions[game.party[0] ?? ''];
  const foods = ITEM_LIST.filter((i) => i.type === 'food' && (game.inventory[i.id] ?? 0) > 0);
  const food = foods[0];
  const [meeting, setMeeting] = useState<Meeting>(() => startMeeting(Math.random, { cozyLead: lead !== undefined && isCozy(lead), shiny: encounter.shiny, hasFood: food !== undefined }));
  const [reply, setReply] = useState<{ text: string; gained: number; right: boolean } | null>(null);
  const [face, setFace] = useState<Face | null>(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(0);
  const [orb, setOrb] = useState<OrbPhase>(null);
  const [beat, setBeat] = useState(0);
  const [result, setResult] = useState<{ report: MeetingReport; summary: BattleSummary } | null>(null);
  const alive = useRef(true);
  const done = useRef(false);
  const firstEver = game.counters.catch === 0;
  const learning = game.counters.catch < 2;
  const total = encounter.shiny ? SHINY_PATIENCE : PATIENCE;
  const last = meeting.patience <= 0;

  useEffect(() => {
    alive.current = true;
    for (const f of ['hurt', 'happy'] as const) { const url = assetUrl('companions', faceId(encounter.speciesId, f)); if (url) new Image().src = url; }
    if (encounter.shiny) sound('levelup');
    const t = setTimeout(() => setBusy(false), encounter.shiny ? 2300 : 500);
    return () => { alive.current = false; clearTimeout(t); };
  }, [encounter.shiny, encounter.speciesId]);

  const finish = useCallback((outcome: MeetingReport['outcome']) => {
    if (done.current || !alive.current) return;
    done.current = true;
    const report: MeetingReport = { outcome, zoneId: encounter.zoneId, speciesId: encounter.speciesId, level: encounter.level, shiny: encounter.shiny };
    setResult({ report, summary: useGame.getState().finishMeeting(report) });
  }, [encounter]);

  const answer = async (a: Approach): Promise<void> => {
    if (busy || last) return;
    if (a === 'snack' && (!food || !game.useItem(food.id))) { ui.toast('No food in your bag. The shop has more.', 'oops'); return; }
    setBusy(true);
    const stillFed = foods.reduce((n, f) => n + (useGame.getState().inventory[f.id] ?? 0), 0) > 0;
    const r = approach(meeting, a, stillFed, Math.random);
    sound(r.right ? 'success' : 'thud');
    setReply({ text: REPLIES[a][r.right ? 'right' : 'wrong'], gained: r.gained, right: r.right });
    setFace(r.right ? 'happy' : 'hurt');
    setBeat((n) => n + 1);
    setMeeting({ ...r.meeting, mood: meeting.mood, cue: meeting.cue });
    await wait(1250);
    if (!alive.current) return;
    setMeeting(r.meeting); setReply(null); setFace(null); setBusy(false);
  };

  const chanceWith = (orbMultiplier: number): number => catchChance({ speciesId: encounter.speciesId, trust: meeting.trust, orbMultiplier, levelEdge: (lead?.level ?? encounter.level) - encounter.level, failedThrows: failed, firstEver });
  const invite = async (item: ItemId): Promise<void> => {
    const e = ITEMS[item].effect;
    if (busy || e.kind !== 'orb' || !game.useItem(item)) return;
    setBusy(true);
    const r = throwOrb(chanceWith(e.multiplier), Math.random);
    setReply({ text: `You roll a ${ITEMS[item].name} across the grass.`, gained: 0, right: true });
    setOrb({ item, phase: 'fly', wobble: 0 });
    await wait(620);
    for (let i = 1; i <= r.wobbles && alive.current; i++) { setOrb({ item, phase: 'wobble', wobble: i }); sound('thud'); await wait(620); }
    if (!alive.current) return;
    if (r.caught) { setOrb({ item, phase: 'caught', wobble: 0 }); sound('catch'); setReply({ text: `${sp.name} has decided. It is coming with you.`, gained: 0, right: true }); await wait(1000); finish('caught'); return; }
    setOrb({ item, phase: 'open', wobble: 0 }); setFailed((n) => n + 1);
    setReply({ text: r.wobbles === 3 ? 'So close. It stepped back out.' : 'It is not ready yet.', gained: 0, right: false });
    await wait(1000);
    if (!alive.current) return;
    if (last) { finish('parted'); return; }
    setOrb(null); setReply(null); setMeeting(turnedDown(meeting)); setBusy(false);
  };

  const orbs = ITEM_LIST.filter((i) => i.effect.kind === 'orb');
  const orbCount = orbs.reduce((n, o) => n + (game.inventory[o.id] ?? 0), 0);
  const known = (game.book[encounter.speciesId]?.caught ?? 0) > 0;
  const ready = orbs.some((o) => o.effect.kind === 'orb' && (game.inventory[o.id] ?? 0) > 0 && chanceWith(o.effect.multiplier) >= (firstEver ? 2 : 0.8)) || (firstEver && meeting.trust >= 60);
  const twin = nextForm(sp.id) !== null && Object.values(game.companions).some((c) => c.speciesId === sp.id);
  const words = reply?.text ?? (last ? 'It is about to go. This is the moment to ask.' : meeting.cue);
  // It really does walk closer as it starts to trust you.
  const near = 0.74 + meeting.trust * 0.0036;

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-cream">
      <div className="scene-box relative min-h-0 flex-1 overflow-hidden">
        <div className="scene-art scale-105"><AssetImage kind="zones" id={zone.assetId} className="size-full" eager /></div>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[linear-gradient(rgb(35_20_50/0.5),transparent)]" />
        <div className="absolute inset-x-3 top-3 flex h-11 items-center">
          <button type="button" aria-label="Walk on" disabled={busy || result !== null} onClick={() => { sound('tap'); ui.leave('map'); }} className="glass relative z-10 grid size-11 place-items-center rounded-full transition-transform active:scale-95 disabled:opacity-60"><Icon id="back" /></button>
          <div className="absolute inset-x-12 text-center text-white [text-shadow:0_1px_8px_rgb(35_20_50/0.7)]"><h1 className="text-xl leading-tight">{known ? `A wild ${sp.name}` : `Someone new: ${sp.name}`}</h1><p className="text-[13px] font-bold leading-tight">Lv {encounter.level}, {zone.name}</p>{twin && <p className="mt-0.5 text-[13px] font-bold leading-tight text-gold">You have one. Two can combine.</p>}</div>
        </div>
        <motion.div className="absolute bottom-[6%] left-1/2 w-[min(86cqw,78cqh)] origin-bottom" style={{ x: '-50%' }} initial={{ opacity: 0, scale: near * 0.9 }} animate={{ opacity: 1, scale: near }} transition={{ type: 'spring', stiffness: 90, damping: 18 }}>
          <motion.div animate={orb && orb.phase !== 'open' ? { scale: 0, opacity: 0, y: 40 } : { scale: 1, opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: orb?.phase === 'fly' ? 0.38 : 0 }}>
            <motion.div key={beat} animate={reply && !orb ? (reply.right ? { y: [0, -14, 0] } : { x: [0, 12, 0], rotate: [0, 2, 0] }) : {}} transition={{ duration: 0.5 }}><CompanionSprite speciesId={encounter.speciesId} shiny={encounter.shiny} idle face={face} /></motion.div>
          </motion.div>
          {reply && !orb && reply.right && <Effect key={`h${beat}`} id="heartBurst" className="inset-x-[24%] -top-[8%] aspect-square" />}
          {reply && !orb && reply.gained > 0 && <motion.span key={`t${beat}`} initial={{ y: 0, opacity: 0 }} animate={{ y: -34, opacity: [0, 1, 1, 0] }} transition={{ duration: 1.2 }} className="pointer-events-none absolute inset-x-0 top-[8%] z-20 text-center font-display text-3xl font-extrabold text-ink [paint-order:stroke] [-webkit-text-stroke:6px_#fff]">+{reply.gained} trust</motion.span>}
          {orb && <motion.div key="orb" className="absolute inset-x-[34%] bottom-[2%] z-20" initial={{ x: -120, y: 200, scale: 1.4, rotate: -200 }}
            animate={orb.phase === 'fly' ? { x: 0, y: [200, -90, 0], scale: 1, rotate: 0 } : orb.phase === 'wobble' ? { x: 0, y: 0, scale: 1, rotate: [0, -10 - orb.wobble * 5, 8 + orb.wobble * 5, -4 - orb.wobble * 2, 0] } : orb.phase === 'open' ? { x: 0, y: -10, scale: 1.4, opacity: 0, rotate: 0 } : { x: 0, y: 0, scale: [1, 0.86, 1.14, 1], rotate: 0 }}
            transition={{ duration: orb.phase === 'fly' ? 0.52 : 0.45 }}><AssetImage kind="items" id={ITEMS[orb.item].assetId} className="w-full" eager /></motion.div>}
          {orb?.phase === 'caught' && <Effect id="catchShake" className="-inset-[4%]" />}
        </motion.div>
      </div>

      <section aria-label="Your approach" className="relative z-10 -mt-5 rounded-t-sheet bg-cream px-4 pb-4 pt-4 shadow-[0_-8px_28px_rgb(63_43_77/0.18)] short:pb-2 short:pt-3">
        <p aria-live="polite" className="flex min-h-12 items-center justify-center text-balance text-center font-display text-[18px] font-semibold leading-tight short:min-h-10 short:text-[16px]">{words}</p>
        <div className="mt-2 flex items-center gap-2.5 text-[14px] font-bold"><span className="w-11">Trust</span><Meter value={meeting.trust} tone="#7a55c4" label="Trust" /><span className="flex gap-1" role="img" aria-label={`Patience: ${Math.max(0, meeting.patience)} of ${total}`}>{Array.from({ length: total }, (_, i) => <span key={i} className={`h-3.5 w-1.5 rounded-full ${i < meeting.patience ? 'bg-plum' : 'bg-ink/15'}`} />)}</span></div>
        <div className="mt-3 grid grid-cols-3 gap-2 short:mt-2">
          {WAYS.map((w) => { const none = w.id === 'snack' && !food; return (
            <button key={w.id} type="button" disabled={busy || last || none || result !== null} onClick={() => void answer(w.id)} className={`press flex min-h-17 flex-col items-center justify-center gap-0.5 rounded-pill font-display text-[15px] font-semibold leading-tight disabled:opacity-45 short:min-h-13 ${w.tone} ${learning && !busy && !last && !ready && ANSWER[meeting.mood] === w.id ? 'nudge' : ''}`}><Icon id={w.icon} className="size-7 short:size-6" />{w.label}{w.id === 'snack' && <span className="text-[12px] font-bold leading-none tracking-tight whitespace-nowrap">{food ? `${food.name} (${game.inventory[food.id]})` : 'None left'}</span>}</button>); })}
        </div>
        <h2 className="mt-3 flex items-baseline gap-2 text-[15px] font-semibold short:mt-2">Invite it home<span className="font-body text-[13px] font-bold text-ink-soft short:hidden">More trust, better odds</span></h2>
        {orbCount === 0 ? <div className="mt-1.5 flex min-h-17 items-center gap-2 rounded-pill bg-white p-2.5 shadow-soft"><p className="flex-1 text-[14px] font-bold leading-tight">No orbs left.{game.coins < 15 && ' Bouts at the ring pay coins.'}</p>{game.coins >= 15 ? <Button tone="gold" icon="coin" quiet disabled={busy} onClick={() => { if (game.buy('cozy-orb', 'coins', 1).ok) sound('coin'); }}>1 for 15</Button> : <Button quiet disabled={busy} onClick={() => finish('parted')}>Say goodbye</Button>}</div>
          : <div className="mt-1.5 grid grid-cols-3 gap-2">{orbs.map((o) => { const count = game.inventory[o.id] ?? 0; const chance = o.effect.kind === 'orb' ? chanceWith(o.effect.multiplier) : 0; return (
            <button key={o.id} type="button" aria-label={`${o.name}, ${count === 0 ? 'none' : `${count}, ${catchLabel(chance)}`}`} disabled={busy || count === 0 || result !== null} onClick={() => void invite(o.id)} className={`press relative flex min-h-17 items-center gap-1.5 rounded-pill bg-white px-2 text-left disabled:pointer-events-none short:min-h-12 ${ready && !busy && count > 0 ? 'nudge' : ''}`} style={{ opacity: count === 0 ? 0.42 : 1 }}><AssetImage kind="items" id={o.assetId} className="size-10 shrink-0 short:size-8" eager /><span className="min-w-0"><span className="block font-display text-[14px] font-bold leading-tight">{o.name.replace(' Orb', '')}</span><span className="block text-[12px] font-bold leading-tight text-ink-soft">{count === 0 ? 'None' : catchLabel(chance)}</span></span>{count > 0 && <span className="absolute -right-0.5 -top-1.5 grid h-5.5 min-w-5.5 place-items-center rounded-full bg-lavender-soft px-1 text-[12px] font-extrabold ring-2 ring-cream">{count}</span>}</button>); })}</div>}
      </section>
      {encounter.shiny && <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-[linear-gradient(#d9c8f8,#fff0d6)] text-center" initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0] }} transition={{ duration: 2.2, times: [0, 0.82, 1] }}>
        <motion.div className="relative w-[62%]" initial={{ scale: 0.3 }} animate={{ scale: [0.3, 1.15, 1] }} transition={{ duration: 0.8 }}><CompanionSprite speciesId={encounter.speciesId} shiny face="happy" /><Effect id="levelUp" className="-inset-[14%]" /></motion.div>
        <p className="font-display text-4xl font-extrabold">A sparkling {sp.name}</p><p className="text-lg font-bold">Only 1 in 48 wild companions sparkle</p></motion.div>}
      {result && <BattleResult end={{ kind: 'meeting', ...result }} />}
    </div>
  );
}
