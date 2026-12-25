import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Combine } from './components/Combine';
import { Evolution } from './components/Evolution';
import { Journal } from './components/Journal';
import { ClockSheet, FindSheet, SettingsSheet, SleepySheet } from './components/Overlays';
import { Icon } from './components/AssetImage';
import type { UiIconId } from './data/ui';
import { ZONES } from './data/zones';
import { Battle } from './screens/Battle';
import { Book } from './screens/Book';
import { Home } from './screens/Home';
import { Onboarding } from './screens/Onboarding';
import { Meet } from './screens/Meet';
import { Party } from './screens/Party';
import { Profile } from './screens/Profile';
import { Ring } from './screens/Ring';
import { Train } from './screens/Train';
import { Shop } from './screens/Shop';
import { WorldMap } from './screens/WorldMap';
import { useGame } from './store/gameStore';
import { useUi, type Tab } from './store/uiStore';
import { topLevel } from './systems/save';
import { setMuted, wakeSound } from './systems/sound';
import type { ZoneId } from './types';

const NAV: { id: Tab; icon: UiIconId; label: string }[] = [
  { id: 'home', icon: 'home', label: 'Home' }, { id: 'map', icon: 'map', label: 'Explore' }, { id: 'train', icon: 'drill', label: 'Train' }, { id: 'fight', icon: 'bout', label: 'Fight' }, { id: 'party', icon: 'party', label: 'Party' }, { id: 'shop', icon: 'shop', label: 'Shop' },
];

/** The best-fitting open zone for whoever leads. */
function suggestedZone(leadLevel: number, top: number): ZoneId {
  const open = ZONES.filter((z) => z.unlockLevel <= top);
  return ([...open].reverse().find((z) => z.minLevel <= leadLevel) ?? open[0] ?? ZONES[0])?.id ?? 'sunpetal-meadow';
}

export function App() {
  const g = useGame();
  const ui = useUi();
  useEffect(() => { setMuted(g.muted); }, [g.muted]);
  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') useGame.getState().tick(); };
    tick();
    const t = setInterval(tick, 20_000);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('pointerdown', wakeSound, { capture: true });
    window.addEventListener('keydown', wakeSound, { capture: true });
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); window.removeEventListener('pointerdown', wakeSound, { capture: true }); window.removeEventListener('keydown', wakeSound, { capture: true }); };
  }, []);

  const lead = g.companions[g.party[0] ?? ''];
  const zone = ui.zone ?? suggestedZone(lead?.level ?? 1, topLevel(g));
  const o = ui.overlay;
  const here = (id: Tab) => ui.tab === id || (id === 'party' && ui.tab === 'book');

  return (
    <MotionConfig reducedMotion="user">
      <main id="stage" className="relative mx-auto flex h-dvh w-full max-w-115 flex-col overflow-hidden bg-cream sm:my-4 sm:h-[calc(100dvh-2rem)] sm:max-h-230 sm:rounded-[36px] sm:border-[10px] sm:border-[#2a1f33] sm:shadow-lift">
        <ErrorBoundary onReset={() => ui.leave('home')}>
          {!g.started ? <Onboarding /> : (
            <>
              <div className="contents" inert={ui.dialogs > 0 || ui.encounter !== null || ui.bout !== null || ui.evolving !== null || ui.combining !== null}>
              {ui.tab === 'home' && <Home zoneForExplore={suggestedZone(lead?.level ?? 1, topLevel(g))} />}
              {ui.tab === 'map' && <WorldMap zoneId={zone} />}
              {ui.tab === 'train' && <Train />}
              {ui.tab === 'fight' && <Ring zoneId={zone} />}
              {ui.tab === 'party' && <Party />}
              {ui.tab === 'book' && <Book />}
              {ui.tab === 'shop' && <Shop />}
              <nav aria-label="Main" className="relative z-10 grid grid-flow-col auto-cols-fr gap-1 bg-white px-2 pb-2 max-[359px]:gap-0 max-[359px]:px-1 pt-1.5 shadow-[0_-1px_0_rgb(63_43_77/0.06)]">
                {NAV.map((n) => (
                  <button key={n.id} type="button" aria-current={here(n.id) ? 'page' : undefined} onClick={() => ui.setTab(n.id)} className={`flex min-h-13 short:min-h-11 flex-col items-center justify-center gap-0.5 rounded-2xl text-[12px] font-bold leading-none transition-colors max-[359px]:text-[11px] ${here(n.id) ? 'bg-[linear-gradient(135deg,#e9defc,#d8c6f8)] text-plum-deep' : 'text-ink-soft'}`}>
                    <Icon id={n.icon} className="size-6.5" />{n.label}
                  </button>
                ))}
              </nav>
              </div>
              {ui.encounter && <Meet key={ui.encounter.id} encounter={ui.encounter} />}
              {ui.bout && <Battle key={ui.bout.id} bout={ui.bout} />}
              <AnimatePresence>
                {o?.kind === 'settings' && <SettingsSheet key="settings" />}
                {o?.kind === 'journal' && <Journal key="journal" />}
                {o?.kind === 'clock' && <ClockSheet key="clock" />}
                {o?.kind === 'companion' && <Profile key={`c-${o.uid}`} uid={o.uid} />}
                {ui.evolving && <Evolution key={`e-${ui.evolving}`} uid={ui.evolving} />}
                {ui.combining && <Combine key={`m-${ui.combining}`} uid={ui.combining} />}
                {o?.kind === 'sleepy' && <SleepySheet key="sleepy" next={o.next} reason={o.reason} />}
                {o?.kind === 'find' && <FindSheet key="find" zoneId={o.zoneId} item={o.item} count={o.count} />}
              </AnimatePresence>
            </>
          )}
        </ErrorBoundary>
        <div aria-live="polite" className="pointer-events-none absolute inset-x-4 top-16 z-60 flex flex-col items-center gap-2">
          <AnimatePresence>{ui.toasts.map((t) => <motion.div key={t.id} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1, x: t.tone === 'oops' ? [0, -7, 7, -4, 0] : 0 }} exit={{ opacity: 0 }} className="rounded-full bg-ink/94 px-5 py-2.5 text-center text-[15px] font-bold text-white shadow-lift">{t.text}</motion.div>)}</AnimatePresence>
        </div>
      </main>
    </MotionConfig>
  );
}
