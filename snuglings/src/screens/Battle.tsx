import { motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { assetUrl, faceId } from '../assets';
import { AssetImage, Icon } from '../components/AssetImage';
import { BattleResult } from '../components/BattleResult';
import { CompanionSprite, Effect } from '../components/CompanionSprite';
import { Button, hpTone, Meter } from '../components/ui';
import { SPECIES } from '../data/companions';
import { ITEM_LIST, ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import { TYPE_INFO, type EffectId, type UiIconId } from '../data/ui';
import { ZONE_BY_ID } from '../data/zones';
import { useGame, type BattleReport, type BattleSummary } from '../store/gameStore';
import { useUi, type Encounter } from '../store/uiStore';
import { createBattle, makeFighter, makeWild, replaceFainted, RHYTHM_STEP, rhythmAfter, takeTurn, type BattleAction, type BattleEvent, type BattleState, type Fighter, type Side } from '../systems/battleEngine';
import { catchChance, catchLabel, throwOrb } from '../systems/catchRate';
import { sound } from '../systems/sound';
import { xpToNext } from '../systems/xpCurve';
import { typeMultiplier } from '../systems/typeChart';
import type { Face, ItemId, MoveId, StatId, StatusId, TypeId } from '../types';

type Panel = 'fight' | 'catch' | 'item' | 'swap';
type Pose = 'idle' | 'attack' | 'hurt' | 'faint' | 'asleep';
interface Shown { hp: number; pose: Pose; status: StatusId | null }
interface Pop { id: number; side: Side; text: string; big: boolean; effect: EffectId | null; type: TypeId | null }
type OrbPhase = { item: ItemId; phase: 'fly' | 'wobble' | 'caught' | 'open'; wobble: number } | null;

const STAT_WORD: Record<StatId, string> = { atk: 'Attack', def: 'Defense', spd: 'Speed' };
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const poses: Record<Side, Record<Pose, { [k: string]: number | number[] }>> = {
  player: { idle: { x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }, attack: { x: [0, 60, 0], y: [0, -34, 0] }, hurt: { x: [0, -12, 10, -6, 0] }, faint: { y: 26, opacity: 0.35, rotate: -8, scale: 0.94 }, asleep: { rotate: [0, -4, 0], scale: 0.97 } },
  wild: { idle: { x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }, attack: { x: [0, -60, 0], y: [0, 34, 0] }, hurt: { x: [0, 12, -10, 6, 0] }, faint: { y: 26, opacity: 0, rotate: 8, scale: 0.9 }, asleep: { rotate: [0, 4, 0], scale: 0.97 } },
};

export function Battle({ encounter }: { encounter: Encounter }) {
  const game = useGame();
  const ui = useUi();
  const zone = ZONE_BY_ID[encounter.zoneId];
  const sp = SPECIES[encounter.speciesId];
  const [battle, setBattle] = useState<BattleState>(() => {
    const g = useGame.getState();
    const first = g.party.map((u) => g.companions[u]).find((c) => c !== undefined && c.hp >= 1) ?? g.companions[g.party[0] ?? ''];
    if (!first) throw new Error('A battle needs a companion');
    return createBattle(makeFighter(first), makeWild(encounter.speciesId, encounter.level, encounter.shiny));
  });
  const live = useRef(battle);
  const hpOf = useRef<Record<string, number>>({ [battle.player.uid]: battle.player.hp });
  const alive = useRef(true);
  const done = useRef(false);
  const popId = useRef(0);
  const [shown, setShown] = useState<Record<Side, Shown>>({ player: { hp: battle.player.hp, pose: 'idle', status: null }, wild: { hp: battle.wild.hp, pose: 'idle', status: null } });
  const [pops, setPops] = useState<Pop[]>([]);
  const [log, setLog] = useState(encounter.shiny ? `A sparkling ${sp.name}!` : `${sp.name} hopped out to say hello!`);
  const [busy, setBusy] = useState(true);
  const [panel, setPanel] = useState<Panel>('fight');
  const [mustSwap, setMustSwap] = useState(false);
  const [throws, setThrows] = useState(0);
  const [orb, setOrb] = useState<OrbPhase>(null);
  const [shake, setShake] = useState(0);
  const [result, setResult] = useState<{ report: BattleReport; summary: BattleSummary } | null>(null);
  const rookie = game.counters.win + game.counters.catch < 4;
  const firstEver = game.counters.catch === 0;

  useEffect(() => {
    alive.current = true;
    // Expressions are ready before they are needed.
    for (const id of [encounter.speciesId, ...useGame.getState().party.flatMap((u) => useGame.getState().companions[u]?.speciesId ?? [])]) for (const f of ['hurt', 'asleep', 'happy'] as const) { const url = assetUrl('companions', faceId(id, f)); if (url) new Image().src = url; }
    const t = setTimeout(() => setBusy(false), encounter.shiny ? 2300 : 650);
    if (encounter.shiny) sound('levelup');
    return () => { alive.current = false; clearTimeout(t); };
  }, [encounter.speciesId, encounter.shiny]);

  const show = useCallback((side: Side, patch: Partial<Shown>) => setShown((s) => ({ ...s, [side]: { ...s[side], ...patch } })), []);
  const pop = useCallback((side: Side, text: string, effect: EffectId | null = null, big = false, type: TypeId | null = null) => {
    const id = ++popId.current;
    setPops((p) => [...p.slice(-4), { id, side, text, effect, big, type }]);
    setTimeout(() => { if (alive.current) setPops((p) => p.filter((x) => x.id !== id)); }, 950);
  }, []);

  const finish = useCallback((outcome: BattleReport['outcome']) => {
    if (done.current || !alive.current) return;
    done.current = true;
    const report: BattleReport = { outcome, zoneId: encounter.zoneId, speciesId: encounter.speciesId, level: encounter.level, shiny: encounter.shiny, hp: { ...hpOf.current }, activeUid: live.current.player.uid };
    const summary = useGame.getState().finishBattle(report);
    if (outcome === 'fled') { ui.leaveBattle('map'); return; }
    setResult({ report, summary });
  }, [encounter, ui]);

  const playEvents = async (events: BattleEvent[]): Promise<void> => {
    let names: Record<Side, string> = { player: battle.player.name, wild: `Wild ${battle.wild.name}` };
    let rhythm = 0;
    for (const e of events) {
      if (!alive.current) return;
      switch (e.t) {
        case 'move': rhythm = e.rhythm; setLog(`${names[e.side]} used ${MOVES[e.move].name}!${e.rhythm > 0 ? ` Rhythm +${Math.round(e.rhythm * RHYTHM_STEP * 100)}%` : ''}`); show(e.side, { pose: 'attack' }); await wait(300); break;
        case 'miss': pop(e.side === 'player' ? 'wild' : 'player', 'Missed'); await wait(420); break;
        case 'hit': {
          show(e.side, { hp: e.hp, pose: 'hurt' }); sound('hurt');
          const strong = e.multiplier > 1.01 || e.crit;
          const mine = e.side === 'player';
          pop(e.side, `-${e.amount}`, 'hitFlash', strong || rhythm >= 2, e.type);
          if (strong || rhythm >= 2) setShake((n) => n + 1);
          if (e.crit) setLog(mine ? `Oof! A lucky bonk on ${names.player}` : `Lucky bonk on ${names.wild}!`);
          else if (e.multiplier > 1.01) setLog(mine ? `Ouch! Extra strong on ${names.player}` : `Extra strong on ${names.wild}!`);
          else if (e.multiplier < 0.99) setLog(`${names[e.side]} shrugged some of that off`);
          await wait(strong || e.multiplier < 0.99 ? 680 : 480); break;
        }
        case 'heal': show(e.side, { hp: e.hp }); pop(e.side, `+${e.amount}`, 'heal'); sound('success'); await wait(520); break;
        case 'stage': pop(e.side, e.delta === 0 ? `${STAT_WORD[e.stat]} can't change more` : `${STAT_WORD[e.stat]} ${e.delta > 0 ? 'up' : 'down'}`); await wait(460); break;
        case 'status': show(e.side, { status: e.status }); setLog(e.status === 'toasty' ? `${names[e.side]} feels toasty` : `${names[e.side]} is getting drowsy`); await wait(520); break;
        case 'asleep': show(e.side, { pose: 'asleep' }); setLog(`${names[e.side]} dozed off for a moment`); pop(e.side, '', 'zzz'); await wait(700); break;
        case 'cured': show(e.side, { status: null }); break;
        case 'toast': show(e.side, { hp: e.hp }); pop(e.side, `-${e.amount} toasty`); await wait(420); break;
        case 'switch': names = { ...names, player: e.to.name }; show('player', { hp: e.to.hp, pose: 'idle', status: null }); setBattle((b) => ({ ...b, player: e.to })); setLog(`Your turn, ${e.to.name}!`); sound('success'); await wait(520); break;
        case 'hangOn': setLog(`${names[e.side]} is still sparkling! Quick, an orb`); sound('success'); await wait(900); break;
        case 'faint': show(e.side, { pose: 'faint' }); setLog(e.side === 'wild' ? `${names.wild} is all tuckered out!` : `${names.player} needs a nap`); await wait(650); break;
      }
      if (e.t === 'move' || e.t === 'hit' || e.t === 'asleep') show(e.side, { pose: 'idle' });
    }
  };

  const others = game.party.map((u) => game.companions[u]).filter((c) => c !== undefined && c.uid !== live.current.player.uid && (hpOf.current[c.uid] ?? c.hp) >= 1).map((c) => (c ? { ...c, hp: hpOf.current[c.uid] ?? c.hp } : c)).filter((c) => c !== undefined);

  const act = async (action: BattleAction): Promise<void> => {
    setBusy(true);
    const { state, events } = takeTurn(live.current, action, Math.random);
    live.current = state;
    hpOf.current[state.player.uid] = state.player.hp;
    await playEvents(events);
    if (!alive.current) return;
    setBattle(state);
    show('player', { hp: state.player.hp, status: state.player.status?.id ?? null });
    show('wild', { hp: state.wild.hp, status: state.wild.status?.id ?? null });
    if (state.over === 'won') { finish('won'); return; }
    if (state.over === 'lost') {
      const g = useGame.getState();
      if (g.party.some((u) => u !== state.player.uid && (hpOf.current[u] ?? g.companions[u]?.hp ?? 0) >= 1)) { setMustSwap(true); setPanel('swap'); setLog('Who will step in?'); } else { finish('lost'); return; }
    } else { setPanel((p) => (p === 'catch' ? p : 'fight')); setLog(rookie && rhythmReady(state.player) ? 'Change moves each turn for +20%' : `Your turn, ${state.player.name}`); }
    setBusy(false);
  };

  const swapTo = (uid: string) => {
    const c = useGame.getState().companions[uid];
    if (!c) return;
    const fighter: Fighter = makeFighter({ ...c, hp: hpOf.current[uid] ?? c.hp });
    if (!mustSwap) { void act({ kind: 'switch', to: fighter }); return; }
    live.current = replaceFainted(live.current, fighter);
    hpOf.current[uid] = fighter.hp;
    setBattle(live.current); show('player', { hp: fighter.hp, pose: 'idle', status: null });
    setMustSwap(false); setPanel('fight'); setLog(`Your turn, ${fighter.name}!`); sound('success');
  };

  const chanceWith = (multiplier: number): number => catchChance({ speciesId: encounter.speciesId, hp: battle.wild.hp, maxHp: battle.wild.maxHp, orbMultiplier: multiplier, levelEdge: battle.player.level - battle.wild.level, failedThrows: throws, drowsy: battle.wild.status?.id === 'drowsy', firstEver });

  const toss = async (item: ItemId): Promise<void> => {
    const e = ITEMS[item].effect;
    if (busy || e.kind !== 'orb' || !game.useItem(item)) return;
    setBusy(true);
    const r = throwOrb(chanceWith(e.multiplier), Math.random);
    setThrows((n) => n + 1);
    setLog(`You rolled out a ${ITEMS[item].name}...`);
    setOrb({ item, phase: 'fly', wobble: 0 });
    await wait(620);
    for (let i = 1; i <= r.wobbles && alive.current; i++) { setOrb({ item, phase: 'wobble', wobble: i }); sound('thud'); await wait(620); }
    if (!alive.current) return;
    if (r.caught) { setOrb({ item, phase: 'caught', wobble: 0 }); sound('catch'); setLog(`${sp.name} snuggled right in!`); await wait(1000); finish('caught'); return; }
    setOrb({ item, phase: 'open', wobble: 0 });
    setLog(r.wobbles === 3 ? 'So close! It popped back out' : `${sp.name} is not sure yet`);
    await wait(650);
    if (!alive.current) return;
    setOrb(null);
    await act({ kind: 'pass' });
  };

  const useBattleItem = (item: ItemId) => {
    const e = ITEMS[item].effect;
    if (busy) return;
    if (e.kind === 'heal' && live.current.player.hp >= live.current.player.maxHp) { ui.toast(`${battle.player.name} already feels great.`, 'oops'); return; }
    if (!game.useItem(item)) { ui.toast('None left. The shop has more.', 'oops'); return; }
    if (e.kind === 'heal') void act({ kind: 'heal', pct: e.pct });
    else if (e.kind === 'battle') void act({ kind: 'boost', stat: e.stat, stages: e.stages });
  };

  const orbs = ITEM_LIST.filter((i) => i.effect.kind === 'orb');
  const bag = ITEM_LIST.filter((i) => (i.effect.kind === 'heal' || i.effect.kind === 'battle') && (game.inventory[i.id] ?? 0) > 0);
  const orbCount = orbs.reduce((n, o) => n + (game.inventory[o.id] ?? 0), 0);
  // Someone on the bench who would have an easier time here
  const canHurt = (m: MoveId, least: number) => MOVES[m].power > 0 && typeMultiplier(MOVES[m].type, battle.wild.types) >= least;
  const uneasy = battle.wild.types.some((t) => typeMultiplier(t, battle.player.types) > 1) && !battle.player.moves.some((m) => canHurt(m, 1.01)) && !busy && battle.turn <= 2;
  const helper = uneasy ? others.find((c) => battle.wild.types.every((t) => typeMultiplier(t, SPECIES[c.speciesId].types) <= 1) && c.moves.some((m) => canHurt(m, 1))) : undefined;
  const weakened = battle.wild.hp / battle.wild.maxHp <= 0.6;
  const nudgeCatch = orbCount > 0 && (encounter.shiny || (weakened && (game.book[encounter.speciesId]?.caught ?? 0) === 0)) && panel !== 'catch' && !busy;
  const tabs: { id: Panel; icon: UiIconId; label: string }[] = [{ id: 'fight', icon: 'fight', label: 'Fight' }, { id: 'catch', icon: 'catch', label: 'Befriend' }, { id: 'item', icon: 'item', label: 'Items' }, { id: 'swap', icon: 'party', label: 'Swap' }];

  const card = (side: Side, f: Fighter) => { const own = side === 'player' ? game.companions[battle.player.uid ?? ''] : undefined; return (
    <div className={`${side === 'player' ? 'w-[52%] max-w-58' : 'w-[58%] max-w-62'} rounded-2xl bg-cream/95 px-3 py-2 shadow-lift ring-1 ring-white`}>
      <div className="flex items-center gap-1.5">{f.types.map((x) => <Icon key={x} id={TYPE_INFO[x].assetId} alt={TYPE_INFO[x].name} className="size-5 not-first:-ml-1" />)}<span className="min-w-0 flex-1 truncate font-display text-[17px] font-semibold leading-tight">{f.name}</span><span className="shrink-0 text-[13px] font-extrabold text-ink-soft">Lv {f.level}</span></div>
      <div className="mt-1 flex"><Meter value={shown[side].hp} max={f.maxHp} tone={hpTone(shown[side].hp, f.maxHp)} label={`${f.name} health`} showNumber={side === 'player'} /></div>
      {own && <div className="mt-1 flex"><Meter slim value={own.xp} max={xpToNext(own.level)} tone="#5aa2e6" label="Experience" /></div>}
      {(shown[side].status || (side === 'wild' && encounter.shiny) || (side === 'player' && f.cozy)) && <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[12px] font-bold">{side === 'wild' && encounter.shiny && <span className="g-gold flex items-center gap-0.5 rounded-full px-2 py-0.5"><Icon id="sparkle" className="size-4" />Sparkling</span>}
        {shown[side].status && <span className={`rounded-full px-2 py-0.5 ${shown[side].status === 'toasty' ? 'bg-coral-soft' : 'bg-lavender-soft'}`}>{shown[side].status === 'toasty' ? 'Toasty' : 'Drowsy'}</span>}
        {side === 'player' && f.cozy && <span className="flex items-center gap-0.5 rounded-full bg-gold-soft px-2 py-0.5"><Icon id="sparkle" className="size-4" />Cozy</span>}</div>}
    </div>
  ); };
  const popsFor = (side: Side) => pops.filter((p) => p.side === side).map((p) => (
    <div key={p.id} className="pointer-events-none absolute inset-0 z-20">{p.effect && <Effect id={p.effect} className={p.effect === 'hitFlash' ? 'inset-[14%]' : 'inset-[4%]'} />}
      {p.type && [0, 1, 2, 3, 4].map((i) => <motion.span key={i} className="absolute left-1/2 top-1/2 -ml-4 -mt-4 block size-8" initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }} animate={{ x: Math.cos(i * 1.257 - 1.57) * 74, y: Math.sin(i * 1.257 - 1.57) * 74, scale: 1.1, opacity: [1, 1, 0], rotate: 120 }} transition={{ duration: 0.6, ease: 'easeOut' }}><Icon id={TYPE_INFO[p.type ?? 'light'].assetId} className="size-full" /></motion.span>)}
      {p.text && <motion.span initial={{ y: 0, opacity: 0, scale: 0.6 }} animate={{ y: -46, opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 0.92 }} className={`absolute inset-x-0 top-[16%] whitespace-nowrap text-center font-display font-extrabold text-ink [paint-order:stroke] [-webkit-text-stroke:6px_#fff] ${p.big ? 'text-5xl' : 'text-3xl'}`}>{p.text}</motion.span>}</div>));

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-cream">
      <div className="scene-box relative min-h-0 flex-1 overflow-hidden">
        <motion.div key={`shake${shake}`} className="absolute inset-0" initial={false} animate={shake ? { x: [0, -9, 8, -5, 3, 0] } : { x: 0 }} transition={{ duration: 0.34 }}><div className="scene-art scale-105"><AssetImage kind="zones" id={zone.assetId} className="size-full" eager /></div></motion.div>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[linear-gradient(rgb(35_20_50/0.42),transparent)]" />
        <div className="absolute inset-x-3 top-3 flex h-11 items-center">
          <button type="button" aria-label="Leave" disabled={busy || result !== null} onClick={() => { sound('tap'); finish('fled'); }} className="glass relative z-10 grid size-11 place-items-center rounded-full transition-transform active:scale-95 disabled:opacity-60"><Icon id="back" /></button>
          <h1 className="absolute inset-x-12 text-center text-xl text-white [text-shadow:0_1px_8px_rgb(35_20_50/0.6)]">{(game.book[encounter.speciesId]?.caught ?? 0) > 0 ? 'Wild encounter' : 'Someone new'}</h1>
        </div>
        <div className="absolute left-3 top-17 flex w-full short:top-14">{card('wild', battle.wild)}</div>
        <motion.div className="absolute right-[3%] top-[24%] w-[min(48cqw,42cqh)] short:top-[14%]" initial={{ x: 90, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.22 }}>
          <motion.div animate={orb && orb.phase !== 'open' ? { scale: 0, opacity: 0, y: 40 } : { scale: 1, opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: orb?.phase === 'fly' ? 0.38 : 0 }}>
            <motion.div animate={poses.wild[shown.wild.pose]} transition={{ duration: 0.34 }}><CompanionSprite speciesId={encounter.speciesId} shiny={encounter.shiny} idle flip napping={shown.wild.pose === 'asleep' || shown.wild.pose === 'faint'} face={faceFor(shown.wild.pose)} /></motion.div>
          </motion.div>
          {popsFor('wild')}
          {orb && <motion.div key="orb" className="absolute inset-x-[27%] bottom-[2%] z-20" initial={{ x: -190, y: 170, scale: 1.3, rotate: -200, opacity: 1 }}
            animate={orb.phase === 'fly' ? { x: 0, y: [170, -90, 0], scale: 1, rotate: 0 } : orb.phase === 'wobble' ? { x: 0, y: 0, scale: 1, rotate: [0, -10 - orb.wobble * 5, 8 + orb.wobble * 5, -4 - orb.wobble * 2, 0] } : orb.phase === 'open' ? { y: -10, scale: 1.4, opacity: 0, rotate: 0 } : { x: 0, y: 0, scale: [1, 0.86, 1.14, 1], rotate: 0 }}
            transition={{ duration: orb.phase === 'fly' ? 0.52 : 0.45 }}><AssetImage kind="items" id={ITEMS[orb.item].assetId} className="w-full" eager /></motion.div>}
          {orb?.phase === 'caught' && <Effect id="catchShake" className="-inset-[10%]" />}
        </motion.div>
        <motion.div className="absolute bottom-[5%] left-[-3%] w-[min(56cqw,50cqh)]" initial={{ x: -90, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.22 }}>
          <motion.div animate={poses.player[shown.player.pose]} transition={{ duration: 0.34 }}><CompanionSprite speciesId={battle.player.speciesId} shiny={battle.player.shiny} idle name={battle.player.name} napping={shown.player.pose === 'asleep' || shown.player.pose === 'faint'} face={result && result.report.outcome !== 'lost' ? 'happy' : faceFor(shown.player.pose)} /></motion.div>
          {popsFor('player')}
        </motion.div>
        <div className="pointer-events-none absolute inset-x-3 bottom-8 z-10 flex flex-col items-end gap-2">
          <p aria-live="polite" className="relative max-w-[62%] rounded-2xl rounded-br-md bg-cream/95 px-3.5 py-2 font-display text-[15px] font-semibold leading-tight shadow-lift ring-1 ring-white empty:hidden">{helper && !mustSwap ? `Tough matchup. ${helper.nickname} could swap in` : log}</p>
          {card('player', battle.player)}
        </div>
      </div>

      <section aria-label="Your move" className="relative z-10 -mt-5 rounded-t-sheet bg-cream px-4 pb-4 pt-3 shadow-[0_-8px_28px_rgb(63_43_77/0.18)]">
        <h2 className="mb-2.5 text-center text-[17px] font-semibold short:hidden">{mustSwap ? 'Choose who goes next' : `What will ${battle.player.name} do?`}</h2>
        <div role="tablist" aria-label="Battle actions" className="grid grid-cols-4 gap-2">
          {tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={panel === t.id} disabled={mustSwap && t.id !== 'swap'} onClick={() => { sound('tap'); setPanel(t.id); }} className={`press flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-pill font-display text-[14px] font-semibold leading-tight disabled:opacity-40 short:min-h-12 ${TAB_TONE[t.id]} ${panel === t.id ? 'ring-2 ring-ink' : 'opacity-85'} ${(t.id === 'catch' && nudgeCatch) || (t.id === 'swap' && helper && panel !== 'swap') ? 'nudge' : ''}`}><Icon id={t.icon} className={`size-7 short:size-6 ${t.icon === 'party' ? 'p-0.5' : ''}`} />{t.label}</button>)}
        </div>
        <div className="scroll-soft mt-0.5 h-41 px-1 pb-1 pt-2.5" role="tabpanel">
          {panel === 'fight' && <div className={`grid h-full grid-cols-2 gap-2.5 ${battle.player.moves.length > 2 ? 'grid-rows-2' : ''}`}>
            {battle.player.moves.map((id) => { const m = MOVES[id]; const cd = battle.player.cooldowns[id] ?? 0; const mult = m.power > 0 ? typeMultiplier(m.type, battle.wild.types) : 1; const beat = rhythmAfter(battle.player, id); const tint = m.type ? TYPE_INFO[m.type].tint : '#ffffff';
              return <button key={id} type="button" disabled={busy || cd > 0 || result !== null} onClick={() => { sound('tap'); void act({ kind: 'move', move: id }); }} className="press relative flex flex-col items-start justify-center rounded-pill px-3 text-left disabled:pointer-events-none" style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${tint} 62%, white), ${tint})`, opacity: cd > 0 ? 0.5 : 1 }}>
                <span className="flex w-full items-center gap-1.5 font-display text-[16px] font-semibold leading-[1.05] max-[359px]:text-[15px]"><Icon id={m.type ? TYPE_INFO[m.type].assetId : 'heart'} className="size-6 max-[359px]:hidden" /><span>{m.name}</span></span>
                <span className="mt-0.5 text-[13px] font-bold">{cd > 0 ? `Resting, ${cd} turn${cd > 1 ? 's' : ''}` : m.power === 0 ? moveNote(id) : mult > 1.01 ? 'Strong here' : mult < 0.99 ? 'Weak here' : moveNote(id)}</span>
                {beat > 0 && m.power > 0 && cd === 0 && <span className="absolute -right-1 -top-2 rounded-full border-2 border-white bg-ink px-1.5 text-[13px] font-extrabold leading-tight text-white" aria-label={`Rhythm bonus ${Math.round(beat * RHYTHM_STEP * 100)} percent`}>+{Math.round(beat * RHYTHM_STEP * 100)}%</span>}<span className="absolute bottom-2.5 right-3 flex items-center gap-1">{pips(m.power) > 0 && <span className="flex gap-0.5" role="img" aria-label={`Power ${pips(m.power)} of 3`}>{[1, 2, 3].map((n) => <span key={n} className={`size-2 rounded-full ${n <= pips(m.power) ? 'bg-ink' : 'bg-ink/20'}`} />)}</span>}</span></button>; })}
          </div>}
          {panel === 'catch' && (orbCount === 0 ? <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center font-bold"><p>No orbs left. {game.coins >= 15 ? 'A shopkeeper leans out of a bush.' : 'Win this one for coins and maybe an orb.'}</p>{game.coins >= 15 && <Button tone="gold" icon="coin" quiet disabled={busy} onClick={() => { const n = game.coins >= 75 ? 5 : 1; if (game.buy('cozy-orb', 'coins', n).ok) { sound('coin'); setLog(`${n} Cozy Orb${n > 1 ? 's' : ''}, still warm`); } }}>{game.coins >= 75 ? 'Get 5 Cozy Orbs for 75' : 'Get 1 Cozy Orb for 15'}</Button>}</div> : <div className="grid h-full grid-cols-3 gap-2.5">
            {orbs.map((o) => { const count = game.inventory[o.id] ?? 0; const chance = o.effect.kind === 'orb' ? chanceWith(o.effect.multiplier) : 0;
              return <button key={o.id} type="button" disabled={busy || count === 0 || result !== null} onClick={() => void toss(o.id)} className="press relative flex flex-col items-center justify-center rounded-pill bg-white disabled:pointer-events-none" style={{ opacity: count === 0 ? 0.45 : 1 }}><AssetImage kind="items" id={o.assetId} className="size-16" eager /><span className="font-display font-bold leading-tight">{o.name}</span><span className="text-[13px] font-bold text-ink-soft">{count === 0 ? 'None' : catchLabel(chance)}</span><span className="absolute right-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-lavender-soft px-1 text-[13px] font-extrabold">{count}</span></button>; })}
          </div>)}
          {panel === 'item' && (bag.length === 0 ? <p className="grid h-full place-items-center px-6 text-center font-bold">Your bag has nothing for battle yet. The shop sells potions and snacks.</p> : <div className="grid grid-cols-3 gap-2.5">
            {bag.map((i) => <button key={i.id} type="button" disabled={busy || result !== null} onClick={() => { sound('tap'); useBattleItem(i.id); }} className="press relative flex h-34 flex-col items-center justify-center rounded-pill bg-white px-1 text-center disabled:pointer-events-none"><AssetImage kind="items" id={i.assetId} className="size-14" eager /><span className="font-display font-bold leading-tight">{i.name}</span><span className="text-[13px] font-bold leading-tight text-ink-soft">{i.effect.kind === 'heal' ? `Heals ${i.effect.pct * 100}%` : i.effect.kind === 'battle' ? `${STAT_WORD[i.effect.stat]} up` : ''}</span><span className="absolute right-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-lavender-soft px-1 text-[13px] font-extrabold">{game.inventory[i.id]}</span></button>)}
          </div>)}
          {panel === 'swap' && (others.length === 0 ? <p className="grid h-full place-items-center px-6 text-center font-bold">{game.party.length > 1 ? 'Everyone else is napping.' : 'New friends can take turns with you here.'}</p> : <div className="grid grid-cols-3 gap-2.5">
            {others.map((c) => <button key={c.uid} type="button" disabled={busy || result !== null} onClick={() => { sound('tap'); swapTo(c.uid); }} className="press flex h-34 flex-col items-center justify-center rounded-pill bg-white px-2 disabled:pointer-events-none"><CompanionSprite speciesId={c.speciesId} shiny={c.shiny} className="w-16" /><span className="w-full truncate text-center font-display font-bold leading-tight">{c.nickname}</span><span className="text-[13px] font-bold leading-tight text-ink-soft">Lv {c.level}</span><span className="flex w-full"><Meter slim value={c.hp} max={makeFighter(c).maxHp} tone={hpTone(c.hp, makeFighter(c).maxHp)} label="Health" /></span></button>)}
          </div>)}
        </div>
      </section>
      {encounter.shiny && <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-[linear-gradient(#d9c8f8,#fff0d6)] text-center" initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0] }} transition={{ duration: 2.2, times: [0, 0.82, 1] }}>
        <motion.div className="relative w-[62%]" initial={{ scale: 0.3 }} animate={{ scale: [0.3, 1.15, 1] }} transition={{ duration: 0.8 }}><CompanionSprite speciesId={encounter.speciesId} shiny face="happy" /><Effect id="levelUp" className="-inset-[14%]" /></motion.div>
        <p className="font-display text-4xl font-extrabold">A sparkling {sp.name}!</p><p className="text-lg font-bold">Only 1 in 48 wild friends sparkle</p></motion.div>}
      {result && <BattleResult report={result.report} summary={result.summary} />}
    </div>
  );
}

const TAB_TONE: Record<Panel, string> = { fight: 'g-coral', catch: 'g-lavender', item: 'g-mint', swap: 'g-cream' };
const rhythmReady = (f: Fighter): boolean => f.moves.some((m) => MOVES[m].power > 0 && (f.cooldowns[m] ?? 0) <= 0 && rhythmAfter(f, m) === 1);
const faceFor = (pose: Pose): Face | null => (pose === 'hurt' ? 'hurt' : null);
/** One to three dots, so two moves with the same words still look different. */
const pips = (power: number): number => (power === 0 ? 0 : power < 50 ? 1 : power < 65 ? 2 : 3);

function moveNote(id: keyof typeof MOVES): string {
  const m = MOVES[id];
  const e = m.effect;
  if (!e) return m.power >= 60 ? 'Big hit' : 'Quick hit';
  if (e.kind === 'boost') return `${STAT_WORD[e.stat]} up`;
  if (e.kind === 'lower') return `Hit, ${STAT_WORD[e.stat].toLowerCase()} down`;
  if (e.kind === 'heal') return `Heals ${Math.round(e.pct * 100)}%`;
  if (e.kind === 'drain') return e.pct < 0.4 ? 'Hit, heal a bit' : 'Hit and heal';
  return m.power === 0 ? 'Makes drowsy' : e.status === 'toasty' ? 'Hit, may toast' : 'Hit, may doze';
}
