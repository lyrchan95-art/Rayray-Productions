import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { AssetImage, Icon } from '../components/AssetImage';
import { CompanionSprite, Effect } from '../components/CompanionSprite';
import { TrainingGame } from '../components/TrainingGame';
import { Button, hpTone, IconButton, Meter, Presence, Sheet } from '../components/ui';
import { DECOR } from '../data/decor';
import { ITEM_LIST, ITEMS } from '../data/items';
import { HOME_ART, type EffectId, type UiIconId } from '../data/ui';
import { ZONES } from '../data/zones';
import { claimableCount, pantryEmpty, useGame, type ActionResult } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { isCozy, moodOf, type Mood } from '../systems/care';
import { nextGoal } from '../systems/nextGoal';
import { sound } from '../systems/sound';
import { maxHp } from '../systems/stats';
import { xpToNext } from '../systems/xpCurve';
import type { Face, ItemId, ZoneId } from '../types';

export function timeOfDay(hour: number): keyof typeof HOME_ART { return hour >= 22 || hour < 6 ? 'night' : hour >= 18 ? 'evening' : 'day'; }

const MOODS: Record<Mood, { icon: UiIconId; text: string }> = {
  napping: { icon: 'moon', text: 'Fast asleep' }, hungry: { icon: 'carrot', text: 'Snack, please?' }, sleepy: { icon: 'moon', text: 'So sleepy' },
  bored: { icon: 'play', text: 'Play with me?' }, content: { icon: 'heart', text: 'All is well' }, cozy: { icon: 'sparkle', text: 'So cozy!' },
};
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
  hop: { y: [0, -46, 0, -28, 0], rotate: [0, -6, 0, 6, 0] },
  sway: { rotate: [0, -7, 7, -5, 0] },
  doze: { scaleY: [1, 0.9, 0.93, 0.9, 1] },
};
type Picker = 'food' | 'toy' | 'train' | null;

export function Home({ zoneForExplore }: { zoneForExplore: ZoneId }) {
  const s = useGame();
  const ui = useUi();
  const [picker, setPicker] = useState<Picker>(null);
  const [act, setAct] = useState<Act | null>(null);
  const n = useRef(0);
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
    else if (goal.action === 'evolve' && goal.uid) ui.startEvolution(goal.uid);
    else if (goal.action === 'journal') ui.open({ kind: 'journal' });
    else ui.setTab(goal.action === 'book' ? 'book' : 'map');
  };
  const actions: { id: string; icon: UiIconId; label: string; go: () => void; hint: boolean }[] = [
    { id: 'feed', icon: 'feed', label: 'Feed', go: () => setPicker('food'), hint: goal.action === 'feed' || mood === 'hungry' },
    { id: 'play', icon: 'play', label: 'Play', go: () => (toys.length > 1 ? setPicker('toy') : playWith('yarn-ball')), hint: mood === 'bored' },
    { id: 'groom', icon: 'groom', label: 'Brush', go: () => run(s.groom(lead.uid), 'heartBurst', 'sway', 'brush'), hint: false },
    { id: 'rest', icon: 'rest', label: 'Rest', go: rest, hint: mood === 'sleepy' || mood === 'napping' },
    { id: 'train', icon: 'train', label: 'Train', go: () => setPicker('train'), hint: false },
  ];

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="scene-box relative min-h-0 flex-1 overflow-hidden">
        <div className="scene-art home-art">
          <AssetImage kind="home" id={HOME_ART[timeOfDay(new Date().getHours())]} className="size-full" eager />
          <button type="button" aria-label="The old clock" onClick={() => ui.open({ kind: 'clock' })} className="absolute bottom-[21%] left-[4%] h-[25%] w-[20%] rounded-card">
            <span className="absolute left-[49.5%] top-[17%] block size-0">{ZONES.map((z, i) => s.keepsakes.includes(z.id) && <span key={z.id} className="absolute size-2.5 rounded-full border border-ink/50 bg-gold shadow-[0_0_6px_2px_#ffd36e]" style={{ left: Math.cos((i * 72 - 90) * Math.PI / 180) * 17 - 5, top: Math.sin((i * 72 - 90) * Math.PI / 180) * 17 - 5 }} />)}</span>
          </button>
          {DECOR.filter((d) => s.decor.includes(d.id)).map((d) => <button key={d.id} type="button" aria-label={d.name} onClick={() => { sound('tap'); ui.toast(d.line); }} className="absolute aspect-square -translate-x-1/2 transition-transform active:scale-95" style={{ left: `${d.spot.x}%`, bottom: `${d.spot.floor}%`, width: `${d.spot.width}%` }}><AssetImage kind="home" id={d.id} className="size-full" eager /></button>)}
          <div className="absolute bottom-[14.5%] left-1/2 w-[48%] -translate-x-1/2 short:w-[37%]">
            <motion.button type="button" key={act?.n ?? 0} aria-label={`Pet ${lead.nickname}`} className="block w-full rounded-full" animate={act ? POSES[act.pose] : { y: 0 }} transition={{ duration: act?.pose === 'doze' ? 1.6 : 0.75 }}
              onClick={() => { n.current += 1; setAct({ n: n.current, effect: 'heartBurst', pose: 'munch', prop: null }); feel('happy', 1100); sound('tap'); }}>
              <CompanionSprite speciesId={lead.speciesId} shiny={lead.shiny} idle napping={mood === 'napping'} face={face ?? (mood === 'sleepy' ? 'asleep' : null)} name={lead.nickname} />
            </motion.button>
            {act && <Effect key={`e${act.n}`} id={act.effect} className="inset-x-[10%] -top-[34%] aspect-square" />}
            {act?.prop && <motion.div key={`p${act.n}`} className={`pointer-events-none absolute z-10 ${PROPS[act.pose].at}`} initial={{ opacity: 0 }} animate={PROPS[act.pose].move} transition={{ duration: 1.15 }}><AssetImage kind="items" id={ITEMS[act.prop].assetId} className="w-full" eager /></motion.div>}
            {mood === 'napping' && <motion.div aria-hidden="true" className="pointer-events-none absolute -top-[16%] left-[58%] w-[40%]" animate={{ y: [6, -8, 6], opacity: [0.5, 1, 0.5] }} transition={{ duration: 3.6, repeat: Infinity }}><AssetImage kind="effects" id="zzz-float" className="w-full" eager /></motion.div>}
            {mood !== 'content' && <motion.div key={mood} initial={{ scale: 0 }} animate={{ scale: 1 }} className="pointer-events-none absolute -top-[27%] left-[78%] flex short:hidden w-max max-w-32 items-center gap-1 rounded-2xl rounded-bl-md bg-white px-2.5 py-1.5 text-sm font-extrabold shadow-soft"><Icon id={MOODS[mood].icon} className="size-5" />{MOODS[mood].text}</motion.div>}
          </div>
        </div>
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex h-11 items-center gap-3 rounded-2xl bg-white/90 px-3 font-display text-lg font-bold shadow-soft">
            <span className="flex items-center gap-1"><Icon id="coin" alt="Coins" />{s.coins}</span><span className="flex items-center gap-1"><Icon id="gem" alt="Gems" />{s.gems}</span>
          </div>
          <div className="flex gap-2">
            <IconButton icon="gift" label="Presents and goals" badge={claimable} onClick={() => ui.open({ kind: 'journal' })} />
            <IconButton icon={s.muted ? 'sound-off' : 'sound-on'} label={s.muted ? 'Turn sound on' : 'Turn sound off'} onClick={s.toggleMute} />
            <IconButton icon="gear" label="Settings" onClick={() => ui.open({ kind: 'settings' })} />
          </div>
        </div>
        <button type="button" onClick={doGoal} className="press absolute inset-x-3 top-17 short:top-15 flex min-h-11 items-center gap-2 rounded-2xl bg-gold-soft px-3 text-left text-[15px] font-extrabold leading-tight [--edge:var(--color-gold)]">
          <Icon id="star" className="size-6" /><span className="flex-1">{goal.text}</span><Icon id="evolution-arrow" className="size-5" />
        </button>
        {s.party.length > 1 && (
          <div className="absolute inset-x-0 bottom-8 flex justify-center gap-2 short:bottom-7" role="group" aria-label="Choose who leads">
            {s.party.map((u) => { const c = s.companions[u]; return c && <button key={u} type="button" aria-label={`${c.nickname} leads`} aria-pressed={u === lead.uid} onClick={() => { sound('tap'); s.setLead(u); }} className={`size-12 short:size-11 rounded-full border-3 p-0.5 shadow-soft ${u === lead.uid ? 'border-coral bg-coral-soft' : 'border-white bg-white/85'}`}><CompanionSprite speciesId={c.speciesId} shiny={c.shiny} napping={c.hp < 1} /></button>; })}
          </div>
        )}
      </div>

      <section aria-label={`${lead.nickname}'s care`} className="relative z-10 -mt-6 rounded-t-sheet bg-cream px-4 pb-3 pt-3.5 short:pb-2 short:pt-2.5 shadow-[0_-6px_18px_rgb(74_53_90/0.12)]">
        <div className="flex items-center gap-2.5">
          <h1 className="min-w-0 truncate text-2xl">{lead.nickname}</h1>
          <span className="shrink-0 rounded-full bg-lavender-soft px-2.5 py-0.5 text-sm font-extrabold">Lv {lead.level}</span>
          {cozy && <span className="flex shrink-0 items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[13px] font-extrabold"><Icon id="sparkle" className="size-4" />+10% attack</span>}
          <Meter slim value={lead.xp} max={xpToNext(lead.level)} tone="var(--color-lavender)" label="Experience to next level" />
        </div>
        <div className="mt-2.5 grid grid-cols-4 gap-2.5">
          {([['Health', 'plus', (lead.hp / maxHp(lead)) * 100, hpTone(lead.hp, maxHp(lead))], ['Tummy', 'carrot', lead.hunger, '#ffb067'], ['Happy', 'heart', lead.happiness, 'var(--color-coral)'], ['Energy', 'moon', lead.energy, 'var(--color-lavender)']] as const).map(([label, icon, v, tone]) => (
            <div key={label}><div className="mb-0.5 flex items-center gap-1 text-sm font-bold max-[359px]:text-[13px]"><Icon id={icon} className="size-5 max-[359px]:hidden" />{label}</div><Meter value={v} tone={tone} label={label} /></div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {actions.map((a) => (
            <button key={a.id} type="button" onClick={() => { sound('tap'); a.go(); }} className={`press flex min-h-16 short:min-h-13 flex-col items-center justify-center gap-0.5 rounded-pill bg-white font-display text-[15px] font-bold leading-none ${a.hint ? 'nudge bg-gold-soft ring-3 ring-gold' : ''}`}>
              <Icon id={a.icon} className="size-8 short:size-6" />{a.label}
            </button>
          ))}
        </div>
        <Button tone="coral" big icon="explore" className={`mt-3 w-full short:mt-2 short:min-h-12 ${goal.action === 'explore' ? 'nudge' : ''}`} onClick={() => ui.explore(zoneForExplore)}>Explore</Button>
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
        {picker === 'train' && <TrainingGame key="train" companion={lead} onClose={() => setPicker(null)} />}
      </Presence>
    </div>
  );
}
