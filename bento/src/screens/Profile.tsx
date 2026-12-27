import { motion } from 'framer-motion'
import { Camera, FastForward, Heart, Shuffle } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { dayKey, liveStreak } from '../core/packs'
import { totals } from '../core/nutrition'
import type { Diet, Goal, Kitchen } from '../core/types'
import { ALLERGENS, FEED, STICKERS, type Post } from '../data'
import { haptics } from '../services'
import { sticker, useStore } from '../store'
import { BoxView, imgOf } from '../ui/BoxView'
import { PlusSheet } from '../ui/PlusSheet'
import { Button, Chip, Tabs, Toggle, cx, money, toast } from '../ui/kit'

type Tab = 'feed' | 'battle' | 'goals'
export default function Profile() {
  const st = useStore(), [tab, setTab] = useState<Tab>('feed'), days = liveStreak(st.streak, new Date())
  return (
    <div className="h-full overflow-y-auto pb-6">
      <header className="flex items-center gap-4 px-5 pb-4 pt-5">
        <span className="grid size-20 shrink-0 -rotate-3 place-items-center rounded-[26px] bg-peach p-2"><img src={imgOf('onigiri', true)} alt="" /></span>
        <div><h1 className="text-[25px] font-bold leading-tight">{st.prefs.name || 'Your lunches'}</h1><p className="text-soft">{st.saved.length} box{st.saved.length === 1 ? '' : 'es'}, {st.owned.length}/{STICKERS.length} stickers, {days} day streak</p></div>
      </header>
      <div className="px-4 pb-4"><Tabs<Tab> value={tab} onChange={setTab} tabs={[['feed', 'Feed'], ['battle', 'Lunch battle'], ['goals', 'My goals']]} /></div>
      <div className="px-4">{tab === 'feed' ? <Feed /> : tab === 'battle' ? <Battle /> : <Goals />}</div>
    </div>
  )
}

function Feed() {
  const nav = useNavigate(), { likes, set, load, saved } = useStore()
  const remix = (p: Post) => { const n = load(p, true); nav('/'); toast(n ? `Remixing ${p.name}, fitted to how you eat` : `Remixing ${p.name}`) }
  return (
    <>
      {saved.length > 0 && <><h2 className="pb-2 font-bold">Made by you</h2><div className="no-bar -mx-4 mb-5 flex gap-3 overflow-x-auto px-4">{saved.map(b => <button key={b.id} onClick={() => nav(`/real/${b.id}`)} className="press w-44 shrink-0 overflow-hidden rounded-2xl bg-paper pb-2 text-left"><BoxView items={b.items} box={b.style} scene="table" /><b className="block truncate px-3 pt-2 text-[15px]">{b.name}</b></button>)}</div></>}
      <p className="pb-3 text-[14px] text-soft">Sample community boxes. Real friends arrive with accounts in the next build.</p>
      <ul className="space-y-5">
        {FEED.map(p => { const on = likes.includes(p.id); return (
          <li key={p.id} className="overflow-hidden rounded-3xl bg-paper shadow-soft">
            <BoxView items={p.items} box={p.style} scene="table" label={p.name} />
            <div className="p-4 pt-3">
              <div className="flex items-center gap-2"><div className="min-w-0 flex-1"><b className="block truncate text-[18px]">{p.name}</b><span className="text-[14px] text-soft">by {p.by}, {money(totals(p.items, sticker).cost)}</span></div>
                <button aria-pressed={on} aria-label={`Like ${p.name}`} onClick={() => { haptics.tap(); set({ likes: on ? likes.filter(x => x !== p.id) : [...likes, p.id] }) }} className="press flex h-11 items-center gap-1.5 px-2 text-[15px] font-semibold tabular-nums"><Heart size={20} className={on ? 'fill-coral text-coral' : ''} />{p.likes + Number(on)}</button>
                <button onClick={() => remix(p)} className="press flex h-11 items-center gap-1.5 rounded-xl bg-ink px-4 text-[15px] font-bold text-paper"><Shuffle size={16} />Remix</button></div>
              <p className="pt-2 text-[15px]">{p.note}</p>
            </div>
          </li>) })}
      </ul>
    </>
  )
}

function Battle() {
  const { votes, vote } = useStore(), key = dayKey(new Date()), mine = votes[key]
  const n = Math.floor(new Date(`${key}T12:00`).getTime() / 864e5), a = FEED[n % FEED.length], b = FEED[(n + 1 + (n % (FEED.length - 1))) % FEED.length], pair = a.id === b.id ? [a, FEED[(n + 1) % FEED.length]] : [a, b]
  const pts = pair.map(p => p.likes + (mine === p.id ? 1 : 0)), sum = pts[0] + pts[1]
  return (
    <div>
      <h2 className="text-center text-[23px] font-bold leading-tight">Which one are you opening at noon?</h2>
      <p className="pb-4 text-center text-[15px] text-soft">{mine ? 'Vote counted. Come back tomorrow.' : 'One vote a day earns a sticker peel.'}</p>
      <div className="space-y-3">
        {pair.map((p, i) => { const pc = Math.round((pts[i] / sum) * 100); return (
          <button key={p.id} disabled={!!mine} onClick={() => { vote(p.id); haptics.success(); toast('Thanks! You earned a peel') }} className={cx('press relative block w-full overflow-hidden rounded-3xl text-left', i ? 'bg-lilac' : 'bg-butter', mine && mine !== p.id && 'opacity-70')}>
            {mine && <motion.i className="absolute inset-y-0 left-0 bg-paper/55" initial={{ width: 0 }} animate={{ width: `${pc}%` }} transition={{ duration: 0.7, ease: 'easeOut' }} />}
            <span className="relative flex items-center gap-1 pr-4"><span className="w-[58%]"><BoxView items={p.items} box={p.style} label={p.name} /></span><span className="flex-1"><b className="block text-[18px] leading-tight">{p.name}</b><span className="text-[14px]">by {p.by}</span>{mine && <b className="block pt-1 text-3xl tabular-nums">{pc}%</b>}</span></span>
          </button>) })}
      </div>
      <p className="pt-3 text-center text-[14px] text-soft">Sample votes, plus yours.</p>
    </div>
  )
}

const Row = ({ title, children }: { title: string; children: ReactNode }) => <fieldset className="border-b border-line py-4"><legend className="float-left mb-2.5 w-full font-bold">{title}</legend><div className="clear-both flex flex-wrap gap-2">{children}</div></fieldset>
function Goals() {
  const nav = useNavigate(), { prefs, pref, set, skipWeeks } = useStore(), [plus, setPlus] = useState(false)
  const pick = <K extends 'diet' | 'goal' | 'kitchen'>(k: K, o: [(typeof prefs)[K], string][]) => o.map(([v, l]) => <Chip key={v} on={prefs[k] === v} onClick={() => pref({ [k]: v })}>{l}</Chip>)
  return (
    <div>
      <p className="text-soft">Set these once. Stickers, swaps and recipes all follow along.</p>
      <label className="block border-b border-line py-4 font-bold">What should we call you?<input value={prefs.name} maxLength={18} onChange={e => pref({ name: e.target.value })} placeholder="First name" className="mt-2 block h-12 w-full rounded-xl bg-paper px-4 text-[17px] font-medium" /></label>
      <Row title="I eat">{pick('diet', [['any', 'Everything'], ['pesc', 'Fish, no meat'], ['veg', 'Vegetarian'], ['vegan', 'Vegan']] as [Diet, string][])}</Row>
      <Row title="Leave these out">{ALLERGENS.map(a => <Chip key={a} on={prefs.allergies.includes(a)} onClick={() => pref({ allergies: prefs.allergies.includes(a) ? prefs.allergies.filter(x => x !== a) : [...prefs.allergies, a] })} className="capitalize">{a}</Chip>)}</Row>
      <Row title="I care most about">{pick('goal', [['balanced', 'Balance'], ['protein', 'Protein'], ['sugar', 'Less sugar'], ['sodium', 'Less salt'], ['cost', 'Saving money'], ['time', 'Speed']] as [Goal, string][])}</Row>
      <Row title="My kitchen">{pick('kitchen', [['full', 'Stove and air fryer'], ['stove', 'Just a stove'], ['microwave', 'Just a microwave']] as [Kitchen, string][])}</Row>
      <label className="block border-b border-line py-4 font-bold"><span className="flex justify-between">Budget per box<span className="tabular-nums">${prefs.budget}</span></span><input type="range" min={3} max={15} value={prefs.budget} onChange={e => pref({ budget: +e.target.value })} className="mt-1 h-11 w-full accent-coral" /></label>
      <div className="flex items-center gap-3 border-b border-line py-3"><button className="flex-1 text-left" onClick={() => setPlus(true)}><b>bento! Plus</b><br /><span className="text-[15px] text-soft underline underline-offset-4">See what's included</span></button><Toggle on={prefs.plus} label="bento! Plus preview" onChange={v => pref({ plus: v })} /></div>
      <div className="space-y-2 pt-5">
        <Button className="w-full" onClick={() => (prefs.plus ? nav('/snap') : setPlus(true))}><Camera size={19} />Snap my groceries</Button>
        <Button tone="ghost" className="w-full" onClick={() => { set({ skipWeeks: skipWeeks + 1 }); toast('Jumped a week. New pack is out.') }}><FastForward size={19} />Skip to next Friday (prototype)</Button>
      </div>
      <p className="pt-4 text-[14px] text-soft">Everything stays on this device. Nutrition and prices are estimates, not medical advice. Always check labels if you have an allergy.</p>
      <PlusSheet open={plus} onClose={() => setPlus(false)} />
    </div>
  )
}
