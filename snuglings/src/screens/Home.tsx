import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { AssetImage, Icon } from '../components/AssetImage';
import { CompanionSprite, Effect } from '../components/CompanionSprite';
import { Button, hpTone, IconButton, Meter, Presence, Sheet, TopBar } from '../components/ui';
import { SPECIES } from '../data/companions';
import { DECOR } from '../data/decor';
import { ITEM_LIST, ITEMS } from '../data/items';
import { HOME_ART, TYPE_INFO, type EffectId, type UiIconId } from '../data/ui';
import { ZONES } from '../data/zones';
import { claimableCount, pantryEmpty, useGame, type ActionResult } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { isCozy, moodOf, type Mood } from '../systems/care';
import { nextGoal, type GoalAction } from '../systems/nextGoal';
import { sound } from '../systems/sound';
import { maxHp } from '../systems/stats';
import type { Face, ItemId, ZoneId } from '../types';

export function timeOfDay(hour: number): keyof typeof HOME_ART { return hour >= 22 || hour < 6 ? 'night' : hour >= 18 ? 'evening' : 'day'; }

const MOODS: Record<Mood, { icon: UiIconId; chip: string; line: string }> = {
  napping: { icon: 'moon', chip: 'Asleep', line: 'is fast asleep' }, hungry: { icon: 'carrot', chip: 'Hungry', line: 'would like a snack' }, sleepy: { icon: 'moon', chip: 'Sleepy', line: 'could use a nap' },
  bored: { icon: 'play', chip: 'Restless', line: 'wants to play' }, content: { icon: 'heart', chip: 'Content', line: 'is glad you are here' }, cozy: { icon: 'heart', chip: 'Cozy', line: 'is feeling cozy' },
};
const greeting = (hour: number): string => (hour < 5 || hour >= 22 ? 'Up late?' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');
type Act = { n: number; effect: EffectId; pose: 'munch' | 'hop' | 'sway' | 'doze'; prop: ItemId | null };
/** Food goes to the mouth, the brush runs over the head, toys bounce alongside. */
const PROPS: Record<Act['pose'], { at: string; move: { [k: string]: number[] } }> = {
  munch: { at: 'left-[34%] top-[46%] w-[36%]', move: { opacity: [0, 1, 1, 1, 0], y: [50, 0, 4, 0, 0], scale: [0.7, 1, 0.8, 0.55, 0.2] } },
  sway: { at: 'left-[30%] top-[4%] w-[36%]', move: { opacity: [0, 1, 1, 1, 0], x: [-50, 34, -34, 34, 50], y: [0, -8, 0, -8, 0], rotate: [-14, 14, -14, 14, 0] } },
  hop: { at: 'left-[72%] top-[48%] w-[38%]', move: { opacity: [0, 1, 1, 1, 0], y: [30, -60, 0, -40, 0], rotate: [0, 120, 200, 300, 360] } },
  doze: { at: 'hidden', move: {} },
};
const POSES: Record<Act['pose'], { [k: string]: number[] }> = {
  munch: { scaleY: [1, 0.92, 1.04, 0.94, 1.03, 1], scaleX: [1, 1.05, 0.98, 1.04, 0.99, 1] },
  hop: { y: [0, -30, 0, -16, 0], rotate: [0, -4, 0, 4, 0] },
  sway: { rotate: [0, -7, 7, -5, 0] },
  doze: { scaleY: [1, 0.9, 0.93, 0.9, 1] },
};
/** The button always does what the line beside it says. */
const GOAL_WORD: Record<GoalAction, string> = { feed: 'Feed', rest: 'Rest', map: 'Explore', explore: 'Explore', evolve: 'Evolve', combine: 'Combine', book: 'See', journal: 'Open', train: 'Train', fight: 'Fight' };
type Picker = 'food' | 'toy' | null;

export function Home({ zoneForExplore }: { zoneForExplore: ZoneId }) {
  const s = useGame();
  const ui = useUi();
  const [picker, setPicker] = useState<Picker>(null);
  const [act, setAct] = useState<Act | null>(null);
  const n = useRef(0);
  /** a drag on the drawer handle must not also count as a tap */
  const dragged = useRef(false);
  const [face, setFace] = useState<Face | null>(null);
  const faceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (faceTimer.current) clearTimeout(faceTimer.current); }, []);
  const feel = (f: Face, ms: number) => { setFace(f); if (faceTimer.current) clearTimeout(faceTimer.current); faceTimer.current = setTimeout(() => setFace(null), ms); };
  const lead = s.companions[s.party[0] ?? ''];
  if (!lead) return null;

  const mood = moodOf(lead);
  const claimable = claimableCount(s);
  const goal = nextGoal(s, claimable);
  const cozy = isCozy(lead);
  const run = (r: ActionResult, effect: EffectId, pose: Act['pose'], prop: ItemId | null): boolean => {
    if (!r.ok) { ui.toast(r.reason, 'oops'); return false; }
    n.current += 1;
    setAct({ n: n.current, effect, pose, prop });
    feel(pose === 'doze' ? 'asleep' : 'happy', pose === 'doze' ? 1800 : 1300);
    sound('success');
    return true;
  };
  const toys = ITEM_LIST.filter((i) => i.effect.kind === 'toy' && (s.inventory[i.id] ?? 0) > 0);
  const playWith = (toy: ItemId) => { setPicker(null); run(s.play(lead.uid, toy), 'heartBurst', 'hop', toy); };
  const rest = () => { s.restParty(); run({ ok: true }, 'zzz', 'doze', null); ui.toast('All health is back, and energy is up by 45.', 'good'); };
  const doGoal = () => {
    if (goal.action === 'feed') setPicker('food');
    else if (goal.action === 'rest') rest();
    else if (goal.action === 'explore') ui.explore(zoneForExplore);
    else if (goal.action === 'combine') { if (goal.uid) ui.startCombine(goal.uid); }
    else if (goal.action === 'evolve') { if (goal.uid) ui.startEvolution(goal.uid); }
    else if (goal.action === 'journal') ui.open({ kind: 'journal' });
    else ui.setTab(goal.action);
  };
  const hour = new Date().getHours();
  const time = timeOfDay(hour);
  const play = () => (toys.length > 1 ? setPicker('toy') : playWith('yarn-ball'));
  const brush = () => run(s.groom(lead.uid), 'heartBurst', 'sway', 'brush');
  const pct = (v: number) => Math.round(v);
  const stats: { label: string; icon: UiIconId; value: number; tone: string; act: string; actIcon: UiIconId; go: () => void }[] = [
    { label: 'Happiness', icon: 'heart', value: lead.happiness, tone: '#ec5f7f', act: 'Brush', actIcon: 'groom', go: brush },
    { label: 'Hunger', icon: 'carrot', value: lead.hunger, tone: '#f08c35', act: 'Give a snack', actIcon: 'plus', go: () => setPicker('food') },
    { label: 'Energy', icon: 'moon', value: lead.energy, tone: '#4a90dc', act: 'Rest', actIcon: 'plus', go: rest },
  ];
  const actions: { id: string; icon: UiIconId; label: string; tone: string; go: () => void; hint: boolean }[] = [
    { id: 'feed', icon: 'carrot', label: 'Feed', tone: 'g-coral', go: () => setPicker('food'), hint: goal.action === 'feed' || mood === 'hungry' },
    { id: 'play', icon: 'play', label: 'Play', tone: 'g-mint', go: play, hint: mood === 'bored' },
    { id: 'train', icon: 'train', label: 'Train', tone: 'g-lavender', go: () => ui.setTab('train'), hint: goal.action === 'train' },
    { id: 'rest', icon: 'rest', label: 'Rest', tone: 'g-sky', go: rest, hint: mood === 'sleepy' || mood === 'napping' },
  ];
  const shut = s.drawerShut;
  const fold = (to: boolean) => { if (to === shut) return; sound('tap'); s.setDrawer(to); };
  const lamp = time === 'day' ? 0 : 1;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="scene-box relative min-h-0 flex-1 overflow-hidden">
        <div className="scene-art home-art">
          <AssetImage kind="home" id={HOME_ART[time]} className="size-full" eager />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-[50.8%] left-[12.6%] aspect-square w-[7%] -translate-x-1/2 translate-y-1/2">{ZONES.map((z, i) => s.keepsakes.includes(z.id) && <span key={z.id} className="absolute size-1.5 -translate-1/2 rounded-full bg-[#f0a42e] shadow-[0_0_6px_2px_#ffd36e]" style={{ left: `${50 + Math.cos((i * 72 - 90) * Math.PI / 180) * 50}%`, top: `${50 + Math.sin((i * 72 - 90) * Math.PI / 180) * 50}%` }} />)}</div>
          {DECOR.filter((d) => s.decor.includes(d.id)).map((d) => <button key={d.id} type="button" aria-label={d.name} onClick={() => { sound('tap'); ui.toast(d.line); }} className="absolute aspect-square -translate-x-1/2 transition-transform active:scale-95" style={{ left: `${d.spot.x}%`, bottom: `${d.spot.floor}%`, width: `${d.spot.width}%` }}><AssetImage kind="home" id={d.id} className="size-full" style={lamp ? { filter: time === 'night' ? 'brightness(.72) saturate(.9) hue-rotate(8deg)' : 'brightness(.94) sepia(.12)' } : undefined} eager /></button>)}
          <button type="button" aria-label="The old clock" onClick={() => ui.open({ kind: 'clock' })} className="absolute bottom-[31%] left-[4%] h-[27%] w-[18%] rounded-card" />
          <div className={`absolute left-1/2 -translate-x-1/2 transition-[width,bottom] duration-300 ${shut ? 'bottom-[10%] w-[74%] short:w-[62%]' : 'bottom-[14%] w-[54%] short:w-[44%]'}`} style={time === 'night' ? { filter: 'brightness(.88)' } : undefined}>
            <motion.button type="button" key={act?.n ?? 0} aria-label={`Pet ${lead.nickname}`} className="block w-full rounded-full" animate={act ? POSES[act.pose] : { y: 0 }} transition={{ duration: act?.pose === 'doze' ? 1.6 : 0.75 }}
              onClick={() => { n.current += 1; setAct({ n: n.current, effect: 'heartBurst', pose: 'munch', prop: null }); feel('happy', 1100); sound('tap'); }}>
              <CompanionSprite speciesId={lead.speciesId} shiny={lead.shiny} idle napping={mood === 'napping'} face={face ?? (mood === 'sleepy' ? 'asleep' : null)} name={lead.nickname} />
            </motion.button>
            {act && <Effect key={`e${act.n}`} id={act.effect} className="inset-x-[10%] -top-[34%] aspect-square" />}
            {act?.prop && <motion.div key={`p${act.n}`} className={`pointer-events-none absolute z-10 ${PROPS[act.pose].at}`} initial={{ opacity: 0 }} animate={PROPS[act.pose].move} transition={{ duration: 1.15 }}><AssetImage kind="items" id={ITEMS[act.prop].assetId} className="w-full" eager /></motion.div>}
            {mood === 'napping' ? <motion.div aria-hidden="true" className="pointer-events-none absolute -top-[16%] left-[58%] w-[40%]" animate={{ y: [6, -8, 6], opacity: [0.5, 1, 0.5] }} transition={{ duration: 3.6, repeat: Infinity }}><AssetImage kind="effects" id="zzz-float" className="w-full" eager /></motion.div>
              : [{ i: MOODS[mood].icon, at: '-left-[9%] top-[8%] size-11', d: 0 }, ...(mood === 'cozy' ? [{ i: 'sparkle' as const, at: '-right-[5%] top-[22%] size-9', d: -2.2 }] : [])].map((o) => <span key={o.i} aria-hidden="true" className={`glass drift pointer-events-none absolute grid place-items-center rounded-full ${o.at}`} style={{ animationDelay: `${o.d}s` }}><Icon id={o.i} className="size-[58%]" /></span>)}
          </div>
        </div>
        <div className={`pointer-events-none absolute inset-x-0 top-0 h-36 short:h-20 ${lamp ? 'bg-[linear-gradient(rgb(45_24_66/0.55),transparent)]' : 'bg-[linear-gradient(rgb(255_243_234/0.85),transparent)]'}`} />
        <div className="absolute inset-x-4 top-3"><TopBar light={lamp === 1} />
          <div className={`mt-1.5 flex items-start justify-between gap-3 short:hidden ${lamp ? 'text-white [text-shadow:0_1px_8px_rgb(35_20_50/0.55)]' : ''}`}><div className="min-w-0"><h1 className="text-2xl leading-tight">{greeting(hour)}</h1><p className={`truncate text-[15px] font-semibold leading-tight ${lamp ? '' : '[text-shadow:0_0_6px_#fff3ea,0_0_3px_#fff3ea,0_0_10px_#fff3ea]'}`}>{lead.nickname} {MOODS[mood].line}</p></div></div>
        </div>
        <div className="absolute right-3 top-17 flex flex-col gap-2.5 short:top-16 short:flex-row">
          <IconButton icon="gear" label="Settings" onClick={() => ui.open({ kind: 'settings' })} />
          <IconButton icon={s.muted ? 'sound-off' : 'sound-on'} label={s.muted ? 'Turn sound on' : 'Turn sound off'} onClick={s.toggleMute} />
        </div>
        {s.party.length > 1 && (
          <div className={`absolute right-3 flex flex-col gap-2 ${shut ? 'bottom-24' : 'bottom-21 short:bottom-8 short:right-1/2 short:translate-x-1/2 short:flex-row'}`} role="group" aria-label="Choose who leads">
            {s.party.map((u) => { const c = s.companions[u]; return c && u !== lead.uid && <button key={u} type="button" aria-label={`${c.nickname} leads`} onClick={() => { sound('tap'); s.setLead(u); }} className="glass relative size-11 rounded-full p-0.5 transition-transform active:scale-95"><CompanionSprite speciesId={c.speciesId} shiny={c.shiny} napping={c.hp < 1} plain /></button>; })}
          </div>
        )}
        <div className={`absolute inset-x-3 bottom-9 flex items-end justify-between gap-2 ${shut ? '' : 'short:hidden'}`}>
          <button type="button" aria-label={`${lead.nickname}'s profile`} onClick={() => { sound('tap'); ui.open({ kind: 'companion', uid: lead.uid }); }} className="glass w-46 rounded-2xl px-3 py-1.5 text-left transition-transform active:scale-[0.98]">
            <span className="flex items-center gap-1.5"><Icon id={TYPE_INFO[SPECIES[lead.speciesId].types[0]].assetId} className="size-5.5" /><b className="min-w-0 flex-1 truncate font-display text-lg leading-tight">{lead.nickname}</b><b className="shrink-0 text-[13px] text-ink-soft">Lv {lead.level}</b><Icon id="evolution-arrow" className="size-4 text-plum" /></span>
            <span className="mt-1 flex"><Meter slim value={lead.hp} max={maxHp(lead)} tone={hpTone(lead.hp, maxHp(lead))} label="Health" /></span>
          </button>
          <span className="glass flex h-9 items-center gap-1.5 rounded-full pl-2 pr-3 text-[14px] font-bold"><Icon id={MOODS[mood].icon} className="size-5" />{MOODS[mood].chip}{cozy && <span className="text-plum-deep max-[359px]:hidden">+10% attack</span>}</span>
        </div>
      </div>

      <section aria-label={`${lead.nickname}'s care`} className="relative z-10 -mt-6 rounded-t-sheet bg-cream px-4 pb-3 pt-0 shadow-[0_-8px_28px_rgb(63_43_77/0.14)] short:px-3 short:pb-2">
        <motion.button type="button" aria-expanded={!shut} aria-controls="care" aria-label={shut ? 'Open the care drawer' : 'Fold the care drawer away'} onClick={() => { if (!dragged.current) fold(!shut); }} onPanStart={() => { dragged.current = true; }} onPanEnd={(_, i) => { if (Math.abs(i.offset.y) > 24) fold(i.offset.y > 0); setTimeout(() => { dragged.current = false; }, 0); }} className="flex h-8 w-full touch-none items-center justify-center gap-2 rounded-t-sheet text-[13px] font-bold text-ink-soft short:h-7">
          {shut ? <><Icon id="back" className="size-4 rotate-90" />Care for {lead.nickname}</> : <span className="h-1.5 w-12 rounded-full bg-ink/20" />}
        </motion.button>
        <motion.div id="care" inert={shut} className="-mx-4 overflow-hidden px-4 short:-mx-3 short:px-3" initial={false} animate={{ height: shut ? 0 : 'auto', opacity: shut ? 0 : 1 }} transition={{ duration: 0.3, ease: [0.3, 0.9, 0.4, 1] }}>
        <div className="space-y-1.5 short:flex short:gap-3 short:space-y-0">
          {stats.map((st) => (
            <div key={st.label} className="flex items-center gap-2.5 short:min-w-0 short:flex-1 short:flex-col short:items-stretch short:gap-1">
              <span className="flex w-28 items-center gap-2 text-[15px] font-bold short:w-auto short:gap-1 short:text-[13px]"><Icon id={st.icon} className="size-6 short:size-5" />{st.label}</span>
              <Meter value={st.value} tone={st.tone} label={st.label} />
              <span className="w-10 text-right text-[13px] font-extrabold tabular-nums text-ink-soft short:hidden">{pct(st.value)}%</span>
              <button type="button" aria-label={st.act} onClick={() => { sound('tap'); st.go(); }} className="relative grid size-8 shrink-0 place-items-center rounded-full bg-lavender-soft text-plum-deep transition-transform after:absolute after:-inset-1 active:scale-90 short:hidden"><Icon id={st.actIcon} className={st.actIcon === 'plus' ? 'size-4' : 'size-5.5'} /></button>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 short:mt-2.5 short:grid-cols-5 short:gap-1.5">
          {actions.map((a) => (
            <button key={a.id} type="button" onClick={() => { sound('tap'); a.go(); }} className={`press flex min-h-12.5 items-center gap-3 rounded-pill px-4 font-display text-[17px] font-semibold leading-none short:flex-col short:justify-center short:gap-1 short:px-0 short:py-1.5 short:text-[13px] ${a.tone} ${a.hint ? 'nudge' : ''}`}><Icon id={a.icon} className="size-8 short:size-6" />{a.label}</button>
          ))}
          <button type="button" onClick={() => { sound('tap'); brush(); }} className="press g-gold hidden min-h-12.5 flex-col items-center justify-center gap-1 rounded-pill font-display text-[13px] font-semibold leading-none short:flex"><Icon id="groom" className="size-6" />Brush</button>
        </div>
        <div className="mt-2.5 flex items-center gap-2.5 rounded-pill bg-white p-1.5 shadow-soft short:mt-2">
          <button type="button" onClick={doGoal} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 pl-2 text-left text-[14px] font-bold leading-tight"><Icon id="star" className="size-6" /><span className="line-clamp-2">{goal.text}</span></button>
          <Button tone="plum" className="min-h-11 shrink-0 px-4.5" onClick={() => (goal.action === 'map' ? ui.explore(zoneForExplore) : doGoal())}>{GOAL_WORD[goal.action]}<Icon id="evolution-arrow" className="size-5" /></Button>
        </div>
        <span className="block h-1" />
        </motion.div>
      </section>

      <Presence>
        {picker === 'food' && (
          <Sheet key="food" title={`What would ${lead.nickname} like?`} onClose={() => setPicker(null)}>
            <div className="grid grid-cols-2 gap-3">
              {ITEM_LIST.filter((i) => i.type === 'food').map((i) => { const count = s.inventory[i.id] ?? 0; return (
                <button key={i.id} type="button" aria-disabled={count === 0} onClick={() => { if (count === 0) { ui.toast('None left. The shop has more.', 'oops'); return; } if (run(s.feed(lead.uid, i.id), 'heartBurst', 'munch', i.id)) setPicker(null); }} className="press relative flex flex-col items-center rounded-card bg-white p-3 text-center aria-disabled:opacity-50">
                  <AssetImage kind="items" id={i.assetId} className="size-20" eager /><span className="font-display text-lg font-bold leading-tight">{i.name}</span><span className="text-[13px] font-semibold text-ink-soft">{i.description.split('. ')[1]}</span>
                  <span className="absolute right-2 top-2 grid h-7 min-w-7 place-items-center rounded-full bg-lavender-soft px-1.5 text-sm font-extrabold">{count}</span>
                </button>); })}
            </div>
            {pantryEmpty(s) && <Button tone="mint" className="mt-4 w-full" onClick={() => { if (run(s.feed(lead.uid, 'porridge'), 'heartBurst', 'munch', null)) setPicker(null); }}>Warm porridge (free)</Button>}
          </Sheet>
        )}
        {picker === 'toy' && (
          <Sheet key="toy" title="Pick a toy" onClose={() => setPicker(null)}>
            <div className="grid grid-cols-3 gap-3">{toys.map((i) => <button key={i.id} type="button" onClick={() => playWith(i.id)} className="press flex flex-col items-center rounded-card bg-white p-3"><AssetImage kind="items" id={i.assetId} className="size-18" eager /><span className="font-display font-bold leading-tight">{i.name}</span></button>)}</div>
          </Sheet>
        )}
      </Presence>
    </div>
  );
}
