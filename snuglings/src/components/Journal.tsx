import { motion } from 'framer-motion';
import { useState } from 'react';
import { SPECIES } from '../data/companions';
import { ACHIEVEMENTS, DAILY_GIFTS, QUEST_BONUS, QUEST_LIST } from '../data/goals';
import { ZONE_BY_ID } from '../data/zones';
import { achievementValue, giftReady, useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { breezeFor, dayKey, nextDayKey } from '../systems/daily';
import { topLevel } from '../systems/save';
import { sound } from '../systems/sound';
import type { Reward } from '../types';
import { Icon } from './AssetImage';
import { CompanionSprite } from './CompanionSprite';
import { Button, Meter, RewardRow, Sheet, Tabs } from './ui';

export function Journal() {
  const g = useGame();
  const ui = useUi();
  const [tab, setTab] = useState<'today' | 'badges'>('today');
  const ready = giftReady(g);
  const quests = g.quests.ids.map((id) => QUEST_LIST.find((q) => q.id === id)).filter((q) => q !== undefined);
  const tomorrow = breezeFor(nextDayKey(Date.now()), topLevel(g));
  const met = g.book[tomorrow.speciesId] !== undefined;
  const cheer = (r: Reward | null) => { if (!r) return; sound('coin'); ui.toast('Tucked into your bag!', 'good'); };
  const badges = [...ACHIEVEMENTS].map((a) => { const v = Math.min(a.goal, achievementValue(g, a)); const taken = g.achievements.includes(a.id); return { a, v, taken, open: !taken && v >= a.goal }; }).sort((x, y) => Number(y.open) - Number(x.open) || Number(x.taken) - Number(y.taken) || y.v / y.a.goal - x.v / x.a.goal);
  const giftOf = DAILY_GIFTS[g.gift.index];
  const doneToday = g.quests.claimed.length;

  return (
    <Sheet title="Presents and goals" onClose={ui.close} tall>
      <Tabs label="Goals" value={tab} onChange={setTab} options={[{ id: 'today', label: 'Today' }, { id: 'badges', label: 'Badges', badge: badges.filter((b) => b.open).length }]} />
      {tab === 'today' ? (
        <div className="mt-4 space-y-6">
          <section><h3 className="text-xl">Doorstep present</h3>
            <ol className="mt-2 grid grid-cols-7 gap-1.5">{DAILY_GIFTS.map((_, i) => { const past = i < g.gift.index; const now = i === g.gift.index && ready; return (
              <li key={i} aria-label={`Present ${i + 1}${past ? ', opened' : now ? ', ready' : ''}`} className={`flex flex-col items-center rounded-2xl py-1.5 text-[13px] font-extrabold ${now ? 'bg-gold ring-3 ring-gold-deep' : past ? 'bg-mint-soft' : 'bg-white'}`}><Icon id={past ? 'check' : 'gift'} className={i === 6 ? 'size-8' : 'size-7'} />{i + 1}</li>); })}</ol>
            {ready && giftOf ? <Button tone="gold" big quiet className="mt-3 w-full" onClick={() => cheer(g.claimGift())}>Open <RewardRow reward={giftOf} /></Button>
              : <p className="mt-2.5 rounded-card bg-white p-3 text-center font-bold">Another one arrives tomorrow. If you skip a day, it waits for you.</p>}
          </section>
          <section><h3 className="text-xl">Small goals <span className="text-base text-ink-soft">{doneToday} of 3</span></h3>
            <ul className="mt-2 space-y-2">{quests.map((q) => { const v = Math.min(q.goal, g.quests.progress[q.counter]); const claimed = g.quests.claimed.includes(q.id); const open = v >= q.goal && !claimed; return (
              <li key={q.id} className={`rounded-card p-3 ${claimed ? 'bg-mint-soft' : 'bg-white'}`}><div className="flex items-center justify-between gap-2"><b className="leading-tight">{q.label}</b>{claimed ? <Icon id="check" alt="Done" className="size-7" /> : <RewardRow reward={q.reward} className="shrink-0 text-[15px]" />}</div>
                {open ? <Button tone="coral" quiet className="mt-2 w-full" onClick={() => cheer(g.claimQuest(q.id))}>Collect</Button> : !claimed && <div className="mt-2 flex items-center gap-2"><Meter slim value={v} max={q.goal} tone="var(--color-coral)" label={q.label} /><span className="text-sm font-extrabold">{v}/{q.goal}</span></div>}</li>); })}</ul>
            <div className="mt-2 flex items-center justify-between gap-2 rounded-card bg-gold-soft p-3"><b className="leading-tight">{g.quests.bonus ? 'All done for today' : 'Finish all three'}</b>{g.quests.bonus ? <Icon id="check" className="size-7" /> : doneToday === 3 ? <Button tone="coral" quiet onClick={() => cheer(g.claimQuestBonus())}>Collect <RewardRow reward={QUEST_BONUS} /></Button> : <RewardRow reward={QUEST_BONUS} />}</div>
          </section>
          <section className="flex items-center gap-3 rounded-card bg-lavender-soft p-3"><span className="w-20 shrink-0" style={met ? undefined : { filter: 'brightness(0)', opacity: 0.35 }}><CompanionSprite speciesId={tomorrow.speciesId} idle /></span>
            <div><h3 className="text-lg">On tomorrow's breeze</h3><p className="text-[15px] font-semibold">{met ? SPECIES[tomorrow.speciesId].name : 'Someone new'} will be easier to find in {ZONE_BY_ID[tomorrow.zoneId].name}.</p></div></section>
          <p className="pb-1 text-center text-sm font-semibold text-ink-soft">{dayKey(Date.now()).endsWith('-01') ? 'A fresh page of the calendar.' : 'No rush. Everything here keeps.'}</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">{badges.map(({ a, v, taken, open }) => (
          <motion.li layout key={a.id} className={`flex items-center gap-3 rounded-card p-3 ${open ? 'bg-gold-soft ring-3 ring-gold' : taken ? 'bg-mint-soft' : 'bg-white'}`}><Icon id={taken ? 'check' : 'star'} className={`size-10 ${!taken && !open ? 'opacity-35 grayscale' : ''}`} />
            <div className="min-w-0 flex-1"><b className="font-display text-lg leading-tight">{a.name}</b><p className="text-sm font-semibold leading-tight text-ink-soft">{a.description}</p>{!taken && !open && <div className="mt-1.5 flex items-center gap-2"><Meter slim value={v} max={a.goal} tone="var(--color-gold-deep)" label={a.name} /><span className="text-[13px] font-extrabold">{v}/{a.goal}</span></div>}</div>
            {open ? <Button tone="coral" quiet onClick={() => cheer(g.claimAchievement(a.id))}>Collect</Button> : !taken && <RewardRow reward={a.reward} className="shrink-0 flex-col !items-start text-[13px]" />}</motion.li>))}</ul>
      )}
    </Sheet>
  );
}
