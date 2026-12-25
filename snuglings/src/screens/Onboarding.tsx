import { motion } from 'framer-motion';
import { useState } from 'react';
import { AssetImage } from '../components/AssetImage';
import { CompanionSprite, Effect } from '../components/CompanionSprite';
import { Button, TypeBadge } from '../components/ui';
import { SPECIES, STARTERS } from '../data/companions';
import { HOME_ART, TYPE_INFO } from '../data/ui';
import { useGame } from '../store/gameStore';
import { NICKNAME_MAX } from '../systems/save';
import { sound } from '../systems/sound';
import type { SpeciesId } from '../types';

const LINES: Partial<Record<SpeciesId, string>> = { emberkit: 'Bold and quick. Naps in fireplaces.', sproutle: 'Sturdy and calm. Smells like rain.', bubblit: 'Cheerful all-rounder. Hiccups bubbles.' };

export function Onboarding() {
  const adopt = useGame((s) => s.adoptStarter);
  const [step, setStep] = useState<'title' | 'choose'>('title');
  const [choice, setChoice] = useState<SpeciesId>('emberkit');
  const [name, setName] = useState('');
  const sp = SPECIES[choice];
  return (
    <div className="scene-box relative flex-1 overflow-hidden">
      <div className="scene-art"><AssetImage kind="home" id={HOME_ART.day} className="size-full" eager />
        {step === 'title' && <div className="absolute inset-x-[3%] bottom-[12%] flex items-end justify-center">
          {STARTERS.map((id, i) => <motion.div key={id} className={`w-[37%] ${i === 1 ? 'z-10 -mx-[5%] -mb-[3%]' : ''}`} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 + i * 0.12, type: 'spring', bounce: 0.2 }}><CompanionSprite speciesId={id} idle flip={i === 2} /></motion.div>)}
        </div>}</div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[52%] bg-[linear-gradient(rgb(255_244_236/0.96)_45%,rgb(255_244_236/0.8)_68%,transparent)]" />
      {step === 'title' ? (
        <motion.div key="title" className="absolute inset-0 flex flex-col items-center justify-between px-6 pb-8 pt-[9cqh] text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div>
            <motion.h1 aria-label="Snuglings" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-[clamp(3.2rem,18cqw,5.2rem)] font-extrabold leading-none tracking-tight drop-shadow-[0_3px_0_#fff]"><span aria-hidden="true" className="text-[#6b3f8f]">Snug</span><span aria-hidden="true" className="text-[#f0664f]">lings</span></motion.h1>
            <p className="mt-1.5 font-display text-[13px] font-semibold uppercase tracking-[0.16em] text-ink-soft">Small friends, old hours</p>
            <p className="mx-auto mt-4 max-w-80 text-[16px] font-semibold leading-snug">The old clock in your cottage has stopped. Its hours wandered off, and small companions keep turning up at the door.</p>
          </div>
          <Button tone="plum" big className="w-full max-w-80" onClick={() => setStep('choose')}>Open the door</Button>
        </motion.div>
      ) : (
        <motion.form key="choose" className="absolute inset-0 flex flex-col px-5 pb-6 pt-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          onSubmit={(e) => { e.preventDefault(); sound('levelup'); adopt(choice, name); }}>
          <h1 className="text-center text-[28px]">Who will you bring in?</h1>
          <div className="relative min-h-0 flex-1">
            <motion.div key={choice} className="absolute bottom-[4%] left-1/2 aspect-square h-[min(74%,330px)] max-w-full" style={{ x: '-50%' }} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.5 }}>
              <CompanionSprite speciesId={choice} idle className="size-full" /><Effect id="heartBurst" className="inset-[8%] -top-[20%]" />
            </motion.div>
          </div>
          <div className="rounded-sheet bg-cream/96 p-4 shadow-lift">
            <div role="radiogroup" aria-label="Companion" className="grid grid-cols-3 gap-2.5">
              {STARTERS.map((id) => (
                <button key={id} type="button" role="radio" aria-checked={choice === id} aria-label={SPECIES[id].name} onClick={() => { sound('tap'); setChoice(id); }}
                  style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${TYPE_INFO[SPECIES[id].types[0]].tint} 55%, white), ${TYPE_INFO[SPECIES[id].types[0]].tint})` }} className={`rounded-pill p-1 transition-shadow ${choice === id ? 'shadow-soft ring-2 ring-plum' : ''}`}>
                  <CompanionSprite speciesId={id} className="mx-auto w-[82%]" />
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2"><h2 className="text-2xl">{sp.name}</h2><TypeBadge type={sp.types[0]} small /></div>
            <p className="text-[15px] font-semibold text-ink-soft">{LINES[choice]}</p>
            <label className="mt-3 block text-sm font-bold">Give it a name, if you like
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NICKNAME_MAX} placeholder={sp.name} autoComplete="off" className="mt-1 h-12 w-full rounded-pill border border-ink/20 bg-white px-4 text-lg font-bold placeholder:text-ink-soft/70" />
            </label>
            <Button type="submit" tone="plum" big quiet className="mt-3 w-full">Bring {name.trim() || sp.name} home</Button>
          </div>
        </motion.form>
      )}
    </div>
  );
}
