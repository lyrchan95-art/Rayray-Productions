import { motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { assetUrl, faceId } from '../assets';
import { AssetImage, Icon } from '../components/AssetImage';
import { BattleResult } from '../components/BattleResult';
import { AnswerPanel, Burst, CutIn, RingMarks, SparkBar, StrikePanel, StrikeRing, TalkPanel } from '../components/BoutPrompts';
import { CompanionSprite, Effect } from '../components/CompanionSprite';
import { hpTone, Meter } from '../components/ui';
import { SPECIES } from '../data/companions';
import { ITEM_LIST, ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import { BARKS, type Manner } from '../data/rivals';
import { FEINT_LINES, TELLS } from '../data/tells';
import { TYPE_INFO, type EffectId, type UiIconId } from '../data/ui';
import { ZONE_BY_ID } from '../data/zones';
import { useGame, type BattleSummary, type BoutReport } from '../store/gameStore';
import { useUi, type Bout } from '../store/uiStore';
import { ANSWER_TO, answerRival, blowComing, closeTurn, createBattle, makeFighter, nextFoe, openTurn, playerStrike, replaceFainted, RHYTHM_STEP, rhythmAfter, stirring, wildStrike, type BattleAction, type BattleEvent, type BattleState, type Fighter, type Reaction, type Side, type Timing } from '../systems/battleEngine';
import { answerMs, flairOf, foeFighter, noScore, type BoutScore } from '../systems/bout';
import { pick } from '../systems/rng';
import { buzz, sound } from '../systems/sound';
import { xpToNext } from '../systems/xpCurve';
import { typeMultiplier } from '../systems/typeChart';
import type { Face, ItemId, MoveId, StatId, StatusId, TypeId } from '../types';

type Panel = 'fight' | 'item' | 'swap';
type Pose = 'idle' | 'attack' | 'hurt' | 'faint' | 'asleep' | 'windup' | 'feint' | 'dodge';
type Ask = { kind: 'strike'; id: number; ms: number; done: (t: Timing) => void } | { kind: 'answer'; tell: string; ms: number | null; hint: Reaction | null; done: (r: Reaction | null) => void } | { kind: 'talk'; done: (m: Manner) => void };
interface Shot { id: number; from: Side; type: TypeId; heavy: boolean }
interface Shown { hp: number; pose: Pose; status: StatusId | null }
interface Pop { id: number; side: Side; text: string; big: boolean; effect: EffectId | null; type: TypeId | null }

const STAT_WORD: Record<StatId, string> = { atk: 'Attack', def: 'Defense', spd: 'Speed' };
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const poses: Record<Side, Record<Pose, { [k: string]: number | number[] }>> = {
  player: { idle: { x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }, attack: { x: [0, 60, 0], y: [0, -34, 0] }, hurt: { x: [0, -12, 10, -6, 0] }, faint: { y: 26, opacity: 0.35, rotate: -8, scale: 0.94 }, asleep: { rotate: [0, -4, 0], scale: 0.97 }, windup: { scale: 1 }, feint: { scale: 1 }, dodge: { x: [0, -70, -58, 0], y: [0, -16, 0, 0], rotate: [0, -12, -6, 0] } },
  wild: { idle: { x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }, attack: { x: [0, -60, 0], y: [0, 34, 0] }, hurt: { x: [0, 12, -10, 6, 0] }, faint: { y: 26, opacity: 0, rotate: 8, scale: 0.9 }, asleep: { rotate: [0, 4, 0], scale: 0.97 }, windup: { x: 14, y: -10, scale: 1.1, rotate: 5 }, feint: { x: [14, -16, 8], y: -10, scale: 1.14, rotate: [5, -7, 4] }, dodge: { x: [0, 60, 0] } },
};

/** A bout in the ring against a rival keeper. */
export function Battle({ bout }: { bout: Bout }) {
  const game = useGame();
  const ui = useUi();
  const zone = ZONE_BY_ID[bout.zoneId];
  const [sent, setSent] = useState(1);
  const down = useRef(0);
  const [battle, setBattle] = useState<BattleState>(() => {
    const g = useGame.getState();
    const first = g.party.map((u) => g.companions[u]).find((c) => c !== undefined && c.hp >= 1) ?? g.companions[g.party[0] ?? ''];
    const foe = foeFighter(bout.zoneId, bout.rung, bout.team, 0);
    if (!first || !foe) throw new Error('A bout needs two companions');
    return createBattle(makeFighter(first), foe);
  });
  const live = useRef(battle);
  const hpOf = useRef<Record<string, number>>({ [battle.player.uid]: battle.player.hp });
  const alive = useRef(true);
  const done = useRef(false);
  const popId = useRef(0);
  const [shown, setShown] = useState<Record<Side, Shown>>({ player: { hp: battle.player.hp, pose: 'idle', status: null }, wild: { hp: battle.wild.hp, pose: 'idle', status: null } });
  const [pops, setPops] = useState<Pop[]>([]);
  const [log, setLog] = useState(bout.line);
  const [busy, setBusy] = useState(true);
  const [panel, setPanel] = useState<Panel>('fight');
  const [mustSwap, setMustSwap] = useState(false);
  const [shake, setShake] = useState(0);
  const [result, setResult] = useState<{ report: BoutReport; summary: BattleSummary } | null>(null);
  const rookie = game.counters.win < 4;
  // Anyone who asked for less motion also gets bouts without countdowns, since the rings would not move.
  const calm = game.calm || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [tell, setTell] = useState('');
  const tellNow = useRef('');
  const [spark, setSpark] = useState(0);
  const [bark, setBark] = useState<string | null>(null);
  const barkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [word, setWord] = useState<{ id: number; text: string } | null>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [blast, setBlast] = useState(0);
  const [cut, setCut] = useState(false);
  const talked = useRef(false);
  const score = useRef<BoutScore>(noScore());

  useEffect(() => {
    alive.current = true;
    // Expressions are ready before they are needed.
    for (const id of [...bout.team.map((f) => f.species), ...useGame.getState().party.flatMap((u) => useGame.getState().companions[u]?.speciesId ?? [])]) for (const f of ['hurt', 'asleep', 'happy'] as const) { const url = assetUrl('companions', faceId(id, f)); if (url) new Image().src = url; }
    const t = setTimeout(() => { setBusy(false); setLog(readTell(live.current)); }, 2100);
    return () => { alive.current = false; clearTimeout(t); if (barkTimer.current) clearTimeout(barkTimer.current); };
  }, [bout]);

  const show = useCallback((side: Side, patch: Partial<Shown>) => setShown((s) => ({ ...s, [side]: { ...s[side], ...patch } })), []);
  const pop = useCallback((side: Side, text: string, effect: EffectId | null = null, big = false, type: TypeId | null = null) => {
    const id = ++popId.current;
    setPops((p) => [...p.slice(-4), { id, side, text, effect, big, type }]);
    setTimeout(() => { if (alive.current) setPops((p) => p.filter((x) => x.id !== id)); }, 950);
  }, []);

  const finish = useCallback((outcome: BoutReport['outcome']) => {
    if (done.current || !alive.current) return;
    done.current = true;
    const report: BoutReport = { outcome, zoneId: bout.zoneId, rung: bout.rung, foes: bout.team.slice(0, Math.max(1, down.current)).map((f) => f.level), hp: { ...hpOf.current }, activeUid: live.current.player.uid, flair: flairOf(score.current).filter((f) => f.done).length };
    const summary = useGame.getState().finishBout(report);
    if (outcome === 'fled') { ui.leave('fight'); return; }
    setResult({ report, summary });
  }, [bout, ui]);

  const commit = (s: BattleState): void => { live.current = s; hpOf.current[s.player.uid] = s.player.hp; };
  /** They mutter as the bout turns. Not every time, or it stops being funny. */
  const mutter = (kind: keyof typeof BARKS, always = false): void => {
    if (!always && Math.random() > 0.5) return;
    setBark(pick(Math.random, BARKS[kind]));
    if (barkTimer.current) clearTimeout(barkTimer.current);
    barkTimer.current = setTimeout(() => { if (alive.current) setBark(null); }, 2400);
  };
  const say = (text: string): void => { setWord({ id: ++popId.current, text }); };

  const playEvents = async (events: BattleEvent[]): Promise<void> => {
    let names: Record<Side, string> = { player: live.current.player.name, wild: `their ${live.current.wild.name}` };
    let rhythm = 0; let big = false;
    for (const e of events) {
      if (!alive.current) return;
      switch (e.t) {
        case 'move': {
          rhythm = e.rhythm; const m = MOVES[e.move]; big = e.timing === 'perfect';
          setLog(`${cap(names[e.side])} used ${m.name}!${e.rhythm > 0 ? ` Rhythm +${Math.round(e.rhythm * RHYTHM_STEP * 100)}%` : ''}`);
          if (e.side === 'player' && e.timing !== 'plain') say(e.timing === 'perfect' ? 'Perfect' : 'Good');
          if (big) { sound('perfect'); buzz(25); mutter('perfect'); } else sound('swing');
          show(e.side, { pose: 'attack' });
          if (m.type && m.power > 0) setShot({ id: ++popId.current, from: e.side, type: m.type, heavy: m.power >= 60 });
          await wait(m.type && m.power > 0 ? 380 : 260); break;
        }
        case 'signature': big = true; rhythm = 3; setLog(`${names.player} lets go of everything`); show('player', { pose: 'attack' }); for (let i = 0; i < 3; i++) setTimeout(() => { if (alive.current) setShot({ id: ++popId.current, from: 'player', type: e.type, heavy: true }); }, i * 110); await wait(620); sound('boom'); buzz([60, 40, 90]); setBlast((n) => n + 1); mutter('signature', true); break;
        case 'answer':
          if (e.right) { say(e.reaction === 'counter' ? 'Countered' : e.reaction === 'dodge' ? 'Dodged' : 'Held'); sound(e.reaction === 'dodge' ? 'dodge' : 'parry'); buzz(20); mutter('read'); } else { say('Misread'); mutter('fooled'); }
          break;
        case 'dodged': show(e.side, { pose: 'dodge' }); setLog(`${cap(names[e.side])} was not there any more`); await wait(520); show(e.side, { pose: 'idle' }); break;
        case 'spark': setSpark(e.value); break;
        case 'stand': sound('gather'); mutter('stand', true); say('Last stand'); setLog(`${cap(names.wild)} refuses to fall`); await wait(900); break;
        case 'miss': pop(e.side === 'player' ? 'wild' : 'player', 'Missed'); await wait(420); break;
        case 'hit': {
          const strong = e.multiplier > 1.01 || e.crit || big;
          const mine = e.side === 'player';
          if (e.counter) { show('player', { pose: 'attack' }); await wait(170); }
          show(e.side, { hp: e.hp, pose: 'hurt' }); sound(strong ? 'thud' : 'hurt'); sound('hurt');
          pop(e.side, `-${e.amount}`, 'hitFlash', strong || rhythm >= 2, e.type);
          if (strong || rhythm >= 2) setShake((n) => n + 1);
          if (mine && strong) buzz(35);
          if (e.counter) setLog(`${names.player} sent it straight back`);
          else if (e.crit) setLog(mine ? `A clean hit on ${names.player}` : `A clean hit on ${names.wild}`);
          else if (e.multiplier > 1.01) setLog(mine ? `That hurt ${names.player} badly` : `Extra strong on ${names.wild}`);
          else if (e.multiplier < 0.99) setLog(`${cap(names[e.side])} shrugged most of that off`);
          await wait(strong || e.multiplier < 0.99 ? 640 : 460);
          if (e.counter) show('player', { pose: 'idle' });
          break;
        }
        case 'heal': show(e.side, { hp: e.hp }); pop(e.side, `+${e.amount}`, 'heal'); sound('success'); await wait(520); break;
        case 'stage': pop(e.side, e.delta === 0 ? `${STAT_WORD[e.stat]} can't change more` : `${STAT_WORD[e.stat]} ${e.delta > 0 ? 'up' : 'down'}`); await wait(460); break;
        case 'status': show(e.side, { status: e.status }); setLog(e.status === 'toasty' ? `${cap(names[e.side])} is smouldering` : `${cap(names[e.side])} is getting drowsy`); await wait(520); break;
        case 'asleep': show(e.side, { pose: 'asleep' }); setLog(`${cap(names[e.side])} dozed off for a moment`); pop(e.side, '', 'zzz'); await wait(700); break;
        case 'cured': show(e.side, { status: null }); break;
        case 'toast': show(e.side, { hp: e.hp }); pop(e.side, `-${e.amount}`); await wait(420); break;
        case 'switch': names = { ...names, player: e.to.name }; show('player', { hp: e.to.hp, pose: 'idle', status: null }); setBattle((b) => ({ ...b, player: e.to })); setLog(`${e.to.name} steps in`); sound('success'); await wait(520); break;
        case 'faint': show(e.side, { pose: 'faint' }); sound('down'); if (e.side === 'player') { score.current.fallen += 1; mutter('fooled'); } setLog(e.side === 'wild' ? `${cap(names.wild)} is down` : `${names.player} is down`); await wait(700); break;
      }
      if (e.t === 'move' || e.t === 'signature' || e.t === 'hit' || e.t === 'asleep') show(e.t === 'signature' ? 'player' : e.side, { pose: 'idle' });
    }
  };

  /** Waits for the player. The prompt on screen settles it. */
  const askStrike = (ms: number): Promise<Timing> => new Promise((done) => setAsk({ kind: 'strike', id: ++popId.current, ms, done: (t) => { setAsk(null); done(t); } }));
  const askAnswer = async (s: BattleState): Promise<Reaction | null> => {
    const ms = calm ? null : answerMs(bout.zoneId, useGame.getState().counters.win);
    const bluffing = s.intent.shown !== s.intent.read;
    // Without a countdown there is no beat to wait for, so a bluff is simply called out.
    show('wild', { pose: 'windup' }); sound('gather');
    const r = await new Promise<Reaction | null>((done) => {
      let over = false; const timers: ReturnType<typeof setTimeout>[] = [];
      const end = (x: Reaction | null): void => { if (over) return; over = true; timers.forEach(clearTimeout); setAsk(null); done(x); };
      const open = (text: string, limit: number | null): void => { setTell(text); setAsk({ kind: 'answer', tell: text, ms: limit, hint: null, done: end }); if (limit !== null) timers.push(setTimeout(() => end(null), limit)); };
      if (!bluffing) { open(tellNow.current, ms); return; }
      const real = `${pick(Math.random, FEINT_LINES)} ${pick(Math.random, TELLS[s.intent.read])}`;
      if (calm) { open(real, null); return; }
      // The first tell was a lie. Whoever waits a beat gets to see the real one.
      open(tellNow.current, null);
      timers.push(setTimeout(() => { if (!over) { sound('thud'); show('wild', { pose: 'feint' }); open(real, ms); } }, 950));
    });
    show('wild', { pose: 'idle' });
    return r;
  };
  const askTalk = (): Promise<Manner> => new Promise((done) => setAsk({ kind: 'talk', done: (m) => { setAsk(null); done(m); } }));

  /** Shows what the rival is about to do, before you choose. */
  const readTell = (s: BattleState): string => { const text = s.wild.status?.id === 'drowsy' ? stirring(s.wild) ? 'It is stirring. It might wake.' : 'It can barely keep its eyes open.' : pick(Math.random, TELLS[s.intent.shown]); tellNow.current = text; setTell(text); return text; };

  const others = game.party.map((u) => game.companions[u]).filter((c) => c !== undefined && c.uid !== live.current.player.uid && (hpOf.current[c.uid] ?? c.hp) >= 1).map((c) => (c ? { ...c, hp: hpOf.current[c.uid] ?? c.hp } : c)).filter((c) => c !== undefined);

  const act = async (action: BattleAction): Promise<void> => {
    setBusy(true);
    const opened = openTurn(live.current, action, Math.random);
    commit(opened.state);
    await playEvents(opened.events);
    for (const side of opened.order) {
      const s = live.current;
      if (!alive.current) return;
      if (s.player.hp <= 0 || s.wild.hp <= 0) break;
      let step;
      if (side === 'player') {
        const swinging = s.player.status?.id !== 'drowsy' && (action.kind === 'signature' || (action.kind === 'move' && MOVES[action.move].power > 0));
        if (swinging && action.kind === 'signature') { score.current.signature = true; setCut(true); sound('gather'); await wait(1650); if (!alive.current) return; setCut(false); }
        const timing = !swinging ? 'plain' : calm ? 'good' : await askStrike(action.kind === 'signature' ? 1000 : rookie ? 1450 : 1200);
        if (!alive.current) return;
        if (timing === 'perfect') score.current.perfect += 1;
        step = playerStrike(s, action, timing, Math.random);
      } else {
        const answer = blowComing(s) ? await askAnswer(s) : null;
        if (!alive.current) return;
        step = wildStrike(s, answer, Math.random);
        if (blowComing(s) && !step.events.some((e) => e.t === 'asleep')) score.current.answers += 1;
        if (step.events.some((e) => e.t === 'answer' && e.right)) score.current.right += 1;
      }
      commit(step.state);
      await playEvents(step.events);
    }
    if (!alive.current) return;
    const closed = closeTurn(live.current, Math.random);
    commit(closed.state);
    await playEvents(closed.events);
    if (!alive.current) return;
    let state = closed.state;
    setBattle(state);
    show('player', { hp: state.player.hp, status: state.player.status?.id ?? null });
    show('wild', { hp: state.wild.hp, status: state.wild.status?.id ?? null });
    if (state.over === 'won') {
      down.current += 1;
      const next = foeFighter(bout.zoneId, bout.rung, bout.team, down.current);
      if (!next) { finish('won'); return; }
      await wait(350);
      if (!alive.current) return;
      state = nextFoe(state, next);
      commit(state);
      setBattle(state); setSent(down.current + 1); setPanel('fight');
      show('wild', { hp: next.hp, pose: 'idle', status: null }); setLog(`${bout.name} sends in ${next.name}`); sound('success');
      await wait(900);
      if (!alive.current) return;
      if (state.over === 'lost') { needNext(state); return; }
      setLog(readTell(state));
      setBusy(false);
      return;
    }
    if (state.over === 'lost') { needNext(state); return; }
    if (!talked.current && state.wild.hp < state.wild.maxHp * 0.55) {
      talked.current = true;
      setLog(`“${bout.talk.ask}”`);
      const said = await askTalk();
      if (!alive.current) return;
      const right = said === bout.talk.works;
      setLog(`“${right ? bout.talk.won : bout.talk.lost}”`); say(right ? 'Rattled' : 'Fired up'); sound(right ? 'success' : 'thud');
      await wait(1700);
      const r = answerRival(state, right);
      state = r.state; commit(state); setBattle(state);
      await playEvents(r.events);
      if (!alive.current) return;
    }
    setPanel('fight'); setLog(readTell(state));
    setBusy(false);
  };
  const needNext = (state: BattleState): void => {
    const g = useGame.getState();
    if (g.party.some((u) => u !== state.player.uid && (hpOf.current[u] ?? g.companions[u]?.hp ?? 0) >= 1)) { setMustSwap(true); setPanel('swap'); setLog('Who will step in?'); setBusy(false); } else finish('lost');
  };

  const swapTo = (uid: string) => {
    const c = useGame.getState().companions[uid];
    if (!c) return;
    const fighter: Fighter = makeFighter({ ...c, hp: hpOf.current[uid] ?? c.hp });
    if (!mustSwap) { void act({ kind: 'switch', to: fighter }); return; }
    live.current = replaceFainted(live.current, fighter);
    hpOf.current[uid] = fighter.hp;
    setBattle(live.current); show('player', { hp: fighter.hp, pose: 'idle', status: null });
    setMustSwap(false); setPanel('fight'); setLog(readTell(live.current)); sound('success');
  };

  const useBattleItem = (item: ItemId) => {
    const e = ITEMS[item].effect;
    if (busy) return;
    if (e.kind === 'heal' && live.current.player.hp >= live.current.player.maxHp) { ui.toast(`${battle.player.name} already feels great.`, 'oops'); return; }
    if (!game.useItem(item)) { ui.toast('None left. The shop has more.', 'oops'); return; }
    if (e.kind === 'heal') void act({ kind: 'heal', pct: e.pct });
    else if (e.kind === 'battle') void act({ kind: 'boost', stat: e.stat, stages: e.stages });
  };

  const bag = ITEM_LIST.filter((i) => (i.effect.kind === 'heal' || i.effect.kind === 'battle') && (game.inventory[i.id] ?? 0) > 0);
  // Someone on the bench who would have an easier time here
  const canHurt = (m: MoveId, least: number) => MOVES[m].power > 0 && typeMultiplier(MOVES[m].type, battle.wild.types) >= least;
  const uneasy = battle.wild.types.some((t) => typeMultiplier(t, battle.player.types) > 1) && !battle.player.moves.some((m) => canHurt(m, 1.01)) && !busy && battle.turn <= 2;
  const helper = uneasy ? others.find((c) => battle.wild.types.every((t) => typeMultiplier(t, SPECIES[c.speciesId].types) <= 1) && c.moves.some((m) => canHurt(m, 1))) : undefined;
  const tabs: { id: Panel; icon: UiIconId; label: string }[] = [{ id: 'fight', icon: 'fight', label: 'Moves' }, { id: 'item', icon: 'item', label: 'Items' }, { id: 'swap', icon: 'party', label: 'Swap' }];

  const card = (side: Side, f: Fighter) => { const own = side === 'player' ? game.companions[battle.player.uid ?? ''] : undefined; return (
    <div className={`${side === 'player' ? 'w-[52%] max-w-58' : 'w-[58%] max-w-62'} rounded-2xl bg-cream/95 px-3 py-2 shadow-lift ring-1 ring-white`}>
      <div className="flex items-center gap-1.5">{f.types.map((x) => <Icon key={x} id={TYPE_INFO[x].assetId} alt={TYPE_INFO[x].name} className="size-5 not-first:-ml-1" />)}<span className="min-w-0 flex-1 truncate font-display text-[17px] font-semibold leading-tight">{f.name}</span>{side === 'wild' && bout.team.length > 1 && <span className="flex gap-1" role="img" aria-label={`Companion ${sent} of ${bout.team.length}`}>{bout.team.map((x, i) => <span key={x.species} className={`size-2 rounded-full ${i < sent - 1 ? 'bg-ink/15' : 'bg-coral-deep'}`} />)}</span>}<span className="shrink-0 text-[13px] font-extrabold text-ink-soft">Lv {f.level}</span></div>
      <div className="mt-1 flex"><Meter value={shown[side].hp} max={f.maxHp} tone={hpTone(shown[side].hp, f.maxHp)} label={`${f.name} health`} showNumber={side === 'player'} /></div>
      {own && <div className="mt-1 flex short:hidden"><Meter slim value={own.xp} max={xpToNext(own.level)} tone="#5aa2e6" label="Experience" /></div>}
      {(shown[side].status || (side === 'player' && f.cozy)) && <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[12px] font-bold">{shown[side].status && <span className={`rounded-full px-2 py-0.5 ${shown[side].status === 'toasty' ? 'bg-coral-soft' : 'bg-lavender-soft'}`}>{shown[side].status === 'toasty' ? 'Smouldering' : 'Drowsy'}</span>}
        {side === 'player' && f.cozy && <span className="flex items-center gap-0.5 rounded-full bg-gold-soft px-2 py-0.5"><Icon id="sparkle" className="size-4" />Cozy</span>}</div>}
    </div>
  ); };
  // In the very first bout the right answer glows, until you have the idea.
  const now = live.current.intent;
  const teach: Reaction | null = game.counters.win === 0 && ask?.kind === 'answer' && now.read !== 'still' ? ANSWER_TO[now.read] : null;
  const popsFor = (side: Side) => pops.filter((p) => p.side === side).map((p) => (
    <div key={p.id} className="pointer-events-none absolute inset-0 z-20">{p.effect && <Effect id={p.effect} className={p.effect === 'hitFlash' ? 'inset-[14%]' : 'inset-[4%]'} />}
      {p.type && [0, 1, 2, 3, 4].map((i) => <motion.span key={i} className="absolute left-1/2 top-1/2 -ml-4 -mt-4 block size-8" initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }} animate={{ x: Math.cos(i * 1.257 - 1.57) * 74, y: Math.sin(i * 1.257 - 1.57) * 74, scale: 1.1, opacity: [1, 1, 0], rotate: 120 }} transition={{ duration: 0.6, ease: 'easeOut' }}><Icon id={TYPE_INFO[p.type ?? 'light'].assetId} className="size-full" /></motion.span>)}
      {p.text && <motion.span initial={{ y: 0, opacity: 0, scale: 0.6 }} animate={{ y: -46, opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 0.92 }} className={`absolute inset-x-0 top-[16%] whitespace-nowrap text-center font-display font-extrabold text-ink [paint-order:stroke] [-webkit-text-stroke:6px_#fff] ${p.big ? 'text-5xl' : 'text-3xl'}`}>{p.text}</motion.span>}</div>));

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-cream">
      <div className="scene-box relative min-h-0 flex-1 overflow-hidden">
        <motion.div key={`shake${shake}`} className="absolute inset-0" initial={false} animate={shake ? { x: [0, -9, 8, -5, 3, 0] } : { x: 0 }} transition={{ duration: 0.34 }}><div className="scene-art scale-105"><AssetImage kind="zones" id={zone.assetId} className="size-full brightness-[0.78] saturate-[0.9]" eager /></div></motion.div>
        <div aria-hidden="true" className="ring-floor" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[linear-gradient(rgb(35_20_50/0.42),transparent)]" />
        <div className="absolute inset-x-3 top-3 flex h-11 items-center">
          <button type="button" aria-label="Leave" disabled={busy || result !== null} onClick={() => { sound('tap'); finish('fled'); }} className="glass relative z-10 grid size-11 place-items-center rounded-full transition-transform active:scale-95 disabled:opacity-60"><Icon id="back" /></button>
          <div className="absolute inset-x-12 text-center text-white [text-shadow:0_1px_8px_rgb(35_20_50/0.7)]"><h1 className="text-xl leading-tight">{bout.name}</h1>{bark ? <motion.p key={bark} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-[14px] font-bold italic leading-tight text-gold">“{bark}”</motion.p> : <p className="text-[13px] font-bold leading-tight">{bout.title}, {zone.name}</p>}</div>
        </div>
        <div className="absolute left-3 top-17 flex w-full short:top-14">{card('wild', battle.wild)}</div>
        <motion.div className="absolute right-[3%] top-[24%] w-[min(48cqw,42cqh)] short:top-[14%]" initial={{ x: 90, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.22 }}>
            <motion.div animate={poses.wild[shown.wild.pose]} transition={{ duration: 0.34 }}><CompanionSprite key={battle.wild.speciesId} speciesId={battle.wild.speciesId} idle flip napping={shown.wild.pose === 'asleep' || shown.wild.pose === 'faint'} face={faceFor(shown.wild.pose)} /></motion.div>
          {popsFor('wild')}
          {ask?.kind === 'strike' && <RingMarks key={ask.id} ms={ask.ms} />}
          {blast > 0 && <Burst key={`b${blast}`} />}
        </motion.div>
        <motion.div className="absolute bottom-[5%] left-[-3%] w-[min(56cqw,50cqh)]" initial={{ x: -90, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.22 }}>
          <motion.div animate={poses.player[shown.player.pose]} transition={{ duration: 0.34 }}><CompanionSprite speciesId={battle.player.speciesId} shiny={battle.player.shiny} idle name={battle.player.name} napping={shown.player.pose === 'asleep' || shown.player.pose === 'faint'} face={result && result.report.outcome !== 'lost' ? 'happy' : faceFor(shown.player.pose)} /></motion.div>
          {popsFor('player')}
        </motion.div>
        {ask?.kind === 'answer' && <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_72%_40%,transparent,rgb(25_12_38/0.6))]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />}
        {shot && [0, 1, 2, 3].map((i) => <motion.span key={`${shot.id}-${i}`} aria-hidden="true" className={`pointer-events-none absolute z-20 block -ml-6 -mt-6 ${shot.heavy ? 'size-14' : 'size-10'}`} initial={{ ...SPOT[shot.from], opacity: 0, scale: 0.4 }} animate={{ ...SPOT[shot.from === 'player' ? 'wild' : 'player'], opacity: [0, 1, 1, 0], scale: shot.heavy ? 1.3 : 1, rotate: 260 }} transition={{ duration: 0.4, delay: i * 0.05, ease: 'easeIn' }}><Icon id={TYPE_INFO[shot.type].assetId} className="size-full" /></motion.span>)}
        {word && <motion.p key={word.id} aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[44%] z-30 text-center short:right-[42%] short:top-[37%] font-display text-[44px] font-extrabold leading-none text-white [paint-order:stroke] [-webkit-text-stroke:8px_#2c1a40] short:text-[34px]" initial={{ scale: 1.7, opacity: 0, rotate: -4 }} animate={{ scale: [1.7, 1, 1, 1.05], opacity: [0, 1, 1, 0], rotate: -4 }} transition={{ duration: 1.05, times: [0, 0.16, 0.75, 1] }}>{word.text}</motion.p>}
        {cut && <CutIn fighter={battle.player} />}
        <div className="pointer-events-none absolute inset-x-3 bottom-8 z-10 flex flex-col items-end gap-2">
          <p aria-live="polite" className="relative max-w-[62%] rounded-2xl rounded-br-md bg-cream/95 px-3.5 py-2 font-display text-[15px] font-semibold leading-tight shadow-lift ring-1 ring-white empty:hidden">{helper && !mustSwap ? `Tough matchup. ${helper.nickname} could swap in` : ask?.kind === 'answer' || ask?.kind === 'strike' ? '' : log}</p>
          {card('player', battle.player)}
        </div>
      </div>

      <section aria-label="Your move" className="relative z-10 -mt-5 rounded-t-sheet bg-cream px-4 pb-4 pt-3 shadow-[0_-8px_28px_rgb(63_43_77/0.18)]">
        <h2 className="sr-only">{mustSwap ? 'Choose who goes next' : `What will ${battle.player.name} do?`}</h2>
        <SparkBar spark={spark} fighter={battle.player} disabled={busy || mustSwap || result !== null} onUse={() => void act({ kind: 'signature' })} />
        <div role="tablist" aria-label="Battle actions" className="grid grid-cols-3 gap-2">
          {tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={panel === t.id} disabled={mustSwap && t.id !== 'swap'} onClick={() => { sound('tap'); setPanel(t.id); }} className={`press flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-pill font-display text-[14px] font-semibold leading-tight disabled:opacity-40 short:min-h-12 ${TAB_TONE[t.id]} ${panel === t.id ? 'ring-2 ring-ink' : 'opacity-85'} ${t.id === 'swap' && helper && panel !== 'swap' ? 'nudge' : ''}`}><Icon id={t.icon} className={`size-7 short:size-6 ${t.icon === 'party' ? 'p-0.5' : ''}`} />{t.label}</button>)}
        </div>
        <div className="scroll-soft mt-0.5 h-41 px-1 pb-1 pt-2.5" role="tabpanel">
          {panel === 'fight' && <div className={`grid h-full grid-cols-2 gap-2.5 ${battle.player.moves.length > 2 ? 'grid-rows-2' : ''}`}>
            {battle.player.moves.map((id) => { const m = MOVES[id]; const cd = battle.player.cooldowns[id] ?? 0; const mult = m.power > 0 ? typeMultiplier(m.type, battle.wild.types) : 1; const beat = rhythmAfter(battle.player, id); const tint = m.type ? TYPE_INFO[m.type].tint : '#ffffff';
              return <button key={id} type="button" disabled={busy || cd > 0 || result !== null} onClick={() => { sound('tap'); void act({ kind: 'move', move: id }); }} className="press relative flex flex-col items-start justify-center rounded-pill px-3 text-left disabled:pointer-events-none" style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${tint} 62%, white), ${tint})`, opacity: cd > 0 ? 0.5 : 1 }}>
                <span className="flex w-full items-center gap-1.5 font-display text-[16px] font-semibold leading-[1.05] max-[359px]:text-[15px]"><Icon id={m.type ? TYPE_INFO[m.type].assetId : 'heart'} className="size-6 max-[359px]:hidden" /><span>{m.name}</span></span>
                <span className="mt-0.5 text-[13px] font-bold">{cd > 0 ? `Resting, ${cd} turn${cd > 1 ? 's' : ''}` : m.power === 0 ? moveNote(id) : mult > 1.01 ? 'Strong here' : mult < 0.99 ? 'Weak here' : moveNote(id)}</span>
                {beat > 0 && m.power > 0 && cd === 0 && <span className="absolute -right-1 -top-2 rounded-full border-2 border-white bg-ink px-1.5 text-[13px] font-extrabold leading-tight text-white" aria-label={`Rhythm bonus ${Math.round(beat * RHYTHM_STEP * 100)} percent`}>+{Math.round(beat * RHYTHM_STEP * 100)}%</span>}<span className="absolute bottom-2.5 right-3 flex items-center gap-1">{pips(m.power) > 0 && <span className="flex gap-0.5" role="img" aria-label={`Power ${pips(m.power)} of 3`}>{[1, 2, 3].map((n) => <span key={n} className={`size-2 rounded-full ${n <= pips(m.power) ? 'bg-ink' : 'bg-ink/20'}`} />)}</span>}</span></button>; })}
          </div>}
          {panel === 'item' && (bag.length === 0 ? <p className="grid h-full place-items-center px-6 text-center font-bold">Nothing for the ring in your bag yet. The shop sells tonics and snacks.</p> : <div className="grid grid-cols-3 gap-2.5">
            {bag.map((i) => <button key={i.id} type="button" disabled={busy || result !== null} onClick={() => { sound('tap'); useBattleItem(i.id); }} className="press relative flex h-34 flex-col items-center justify-center rounded-pill bg-white px-1 text-center disabled:pointer-events-none"><AssetImage kind="items" id={i.assetId} className="size-14" eager /><span className="font-display font-bold leading-tight">{i.name}</span><span className="text-[13px] font-bold leading-tight text-ink-soft">{i.effect.kind === 'heal' ? `Heals ${i.effect.pct * 100}%` : i.effect.kind === 'battle' ? `${STAT_WORD[i.effect.stat]} up` : ''}</span><span className="absolute right-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-lavender-soft px-1 text-[13px] font-extrabold">{game.inventory[i.id]}</span></button>)}
          </div>)}
          {panel === 'swap' && (others.length === 0 ? <p className="grid h-full place-items-center px-6 text-center font-bold">{game.party.length > 1 ? 'Everyone else is resting.' : 'Companions you befriend can take turns here.'}</p> : <div className="grid grid-cols-3 gap-2.5">
            {others.map((c) => <button key={c.uid} type="button" disabled={busy || result !== null} onClick={() => { sound('tap'); swapTo(c.uid); }} className="press flex h-34 flex-col items-center justify-center rounded-pill bg-white px-2 disabled:pointer-events-none"><CompanionSprite speciesId={c.speciesId} shiny={c.shiny} className="w-16" /><span className="w-full truncate text-center font-display font-bold leading-tight">{c.nickname}</span><span className="text-[13px] font-bold leading-tight text-ink-soft">Lv {c.level}</span><span className="flex w-full"><Meter slim value={c.hp} max={makeFighter(c).maxHp} tone={hpTone(c.hp, makeFighter(c).maxHp)} label="Health" /></span></button>)}
          </div>)}
        </div>
        {ask?.kind === 'strike' && <StrikePanel />}
        {cut && <motion.div aria-hidden="true" className="absolute inset-0 z-20 rounded-t-sheet bg-[#160c26]/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />}
        {ask?.kind === 'answer' && <AnswerPanel tell={tell} ms={ask.ms} hint={teach} onAnswer={ask.done} />}
        {ask?.kind === 'talk' && <TalkPanel talk={bout.talk} onSay={ask.done} />}
      </section>
      {ask?.kind === 'strike' && <StrikeRing key={ask.id} ms={ask.ms} onStrike={ask.done} />}
      {result && <BattleResult end={{ kind: 'bout', bout, flair: flairOf(score.current), ...result }} />}
    </div>
  );
}

const TAB_TONE: Record<Panel, string> = { fight: 'g-coral', item: 'g-mint', swap: 'g-cream' };
/** where each side stands, for things that fly between them */
const SPOT: Record<Side, { left: string; top: string }> = { player: { left: '27%', top: '70%' }, wild: { left: '73%', top: '40%' } };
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
  return m.power === 0 ? 'Makes drowsy' : e.status === 'toasty' ? 'Hit, may burn' : 'Hit, may doze';
}
