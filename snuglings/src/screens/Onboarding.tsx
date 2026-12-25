import { motion } from 'framer-motion';
import { useState } from 'react';
import { AssetImage } from '../components/AssetImage';
import { CompanionSprite, Effect } from '../components/CompanionSprite';
import { Button, TypeBadge } from '../components/ui';
import { SPECIES, STARTERS } from '../data/companions';
import { HOME_ART } from '../data/ui';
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
        {step === 'title' && <div className="absolute inset-x-[3%] bottom-[14.5%] flex items-end justify-center">
          {STARTERS.map((id, i) => <motion.div key={id} className={`w-[37%] ${i === 1 ? 'z-10 -mx-[5%] -mb-[3%]' : ''}`} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 + i * 0.12, type: 'spring', bounce: 0.45 }}><CompanionSprite speciesId={id} idle flip={i === 2} /></motion.div>)}
        </div>}</div>
      {step === 'title' ? (
        <motion.div key="title" className="absolute inset-0 flex flex-col items-center justify-between px-6 pb-8 pt-[9cqh] text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div>
            <motion.h1 initial={{ scale: 0.8, y: 12 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', bounce: 0.5 }} className="text-[clamp(3.2rem,17cqw,5rem)] font-extrabold tracking-tight text-coral [paint-order:stroke] [-webkit-text-stroke:10px_#4a355a]">Snuglings</motion.h1>
            <p className="mx-auto mt-3 max-w-76 rounded-card bg-white/88 px-4 py-3 text-[17px] font-bold shadow-soft">The old clock in your cottage has stopped. Its hours wandered off, and small companions keep turning up at the door.</p>
          </div>
          <Button tone="coral" big className="w-full max-w-80" onClick={() => setStep('choose')}>Open the door</Button>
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
          <div className="rounded-card bg-white/94 p-4 shadow-lift">
            <div role="radiogroup" aria-label="Companion" className="grid grid-cols-3 gap-2.5">
              {STARTERS.map((id) => (
                <button key={id} type="button" role="radio" aria-checked={choice === id} aria-label={SPECIES[id].name} onClick={() => { sound('tap'); setChoice(id); }}
                  className={`rounded-pill border-3 p-1 transition-colors ${choice === id ? 'border-coral bg-coral-soft' : 'border-transparent bg-cream'}`}>
                  <CompanionSprite speciesId={id} className="mx-auto w-[82%]" />
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2"><h2 className="text-2xl">{sp.name}</h2><TypeBadge type={sp.types[0]} small /></div>
            <p className="text-[15px] font-semibold text-ink-soft">{LINES[choice]}</p>
            <label className="mt-3 block text-sm font-bold">Give it a name, if you like
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NICKNAME_MAX} placeholder={sp.name} autoComplete="off" className="mt-1 h-12 w-full rounded-pill border-2 border-ink/15 bg-cream px-4 text-lg font-bold placeholder:text-ink-soft/70" />
            </label>
            <Button type="submit" tone="coral" big quiet className="mt-3 w-full">Bring {name.trim() || sp.name} home</Button>
          </div>
        </motion.form>
      )}
    </div>
  );
}
