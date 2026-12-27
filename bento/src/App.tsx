import { CalendarDays, Camera, CircleUserRound, House, LayoutTemplate, Plus, Shuffle, Sticker as StickerIcon, UtensilsCrossed } from 'lucide-react'
import { useEffect, useState } from 'react'
import { HashRouter, MemoryRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { allowed } from './core/nutrition'
import type { Category } from './core/types'
import { STICKERS } from './data'
import { haptics } from './services'
import Boxes from './screens/Boxes'
import Builder from './screens/Builder'
import Ideas from './screens/Ideas'
import Packs from './screens/Packs'
import Profile from './screens/Profile'
import Real from './screens/Real'
import Snap from './screens/Snap'
import { useStore } from './store'
import { PlusSheet } from './ui/PlusSheet'
import { Logo, Sheet, Toaster, cx, dropOffer, toast } from './ui/kit'

const TABS = [['/', 'Home', House], ['/stickers', 'Stickers', StickerIcon], null, ['/boxes', 'My Boxes', UtensilsCrossed], ['/profile', 'Profile', CircleUserRound]] as const

function Nav() {
  const nav = useNavigate(), [open, setOpen] = useState(false), [plus, setPlus] = useState(false)
  const go = (f: () => void) => () => { setOpen(false); f() }
  const surprise = () => {
    const s = useStore.getState(), pick = (c: Category, n: number) => STICKERS.filter(x => x.cat === c && s.owned.includes(x.id) && allowed(x, s.prefs)).sort(() => Math.random() - 0.5).slice(0, n)
    s.fill([...pick('mains', 2), ...pick('protein', 1), ...pick('sides', 2), ...pick('fruits', 1), ...pick('sauces', 1)].map(x => x.id))
    nav('/'); toast('Shuffled. Tweak away', ['Undo', s.undo])
  }
  const acts = [
    [Plus, 'Start an empty box', 'Your current one stays in undo', () => { useStore.getState().clear(); nav('/') }],
    [LayoutTemplate, 'Start from a ready-made box', 'Finished ideas, all yours to change', () => nav('/ideas')],
    [Shuffle, 'Surprise me', 'A random box from stickers you own', surprise],
    [Camera, 'Snap my groceries', 'Make stickers from what you bought', () => (useStore.getState().prefs.plus ? nav('/snap') : setPlus(true))],
    [CalendarDays, 'Plan my week', 'Five lunches, one grocery run', () => nav('/boxes?tab=week')],
  ] as const
  return (
    <nav aria-label="Main" className="relative z-20 grid shrink-0 grid-cols-5 items-center border-t border-line bg-paper px-1 pb-[env(safe-area-inset-bottom)]">
      {TABS.map(t => t ? (
        <NavLink key={t[0]} to={t[0]} end={t[0] === '/'} onClick={() => { haptics.tap(); toast('') }} className={({ isActive }) => cx('press flex h-[60px] flex-col items-center justify-center gap-0.5 text-[13px] font-semibold', isActive ? 'text-coral-ink' : 'text-soft')}>{({ isActive }) => { const I = t[2]; return <><I size={23} strokeWidth={isActive ? 2.4 : 2} />{t[1]}</> }}</NavLink>
      ) : <button key="new" aria-label="New" onClick={() => { toast(''); setOpen(true) }} className="press mx-auto grid size-13 place-items-center rounded-full bg-ink text-paper shadow-soft"><Plus size={26} /></button>)}
      <Sheet open={open} onClose={() => setOpen(false)} title="What's for lunch?">
        <ul className="space-y-2">{acts.map(([I, t, d, f]) => <li key={t}><button onClick={go(f)} className="press flex min-h-[68px] w-full items-center gap-4 rounded-2xl bg-paper px-4 text-left"><I size={23} className="text-coral" /><span><b>{t}</b><br /><span className="text-[15px] text-soft">{d}</span></span></button></li>)}</ul>
      </Sheet>
      <PlusSheet open={plus} onClose={() => setPlus(false)} />
    </nav>
  )
}

function Shell() {
  const { pathname } = useLocation(), full = pathname.startsWith('/real') || pathname.startsWith('/snap')
  return (
    <>
      <main className="min-h-0 flex-1 pt-[env(safe-area-inset-top)]">
        <Routes>
          <Route path="/" element={<Builder />} /><Route path="/stickers" element={<Packs />} /><Route path="/boxes" element={<Boxes />} />
          <Route path="/ideas" element={<Ideas />} /><Route path="/profile" element={<Profile />} /><Route path="/real/:id" element={<Real />} /><Route path="/snap" element={<Snap />} /><Route path="*" element={<Builder />} />
        </Routes>
      </main>
      {!full && <Nav />}
      <Toaster />
    </>
  )
}

// Embedded previews and native shells own the URL, so routing stays in memory there.
const Router = import.meta.env.VITE_EMBED ? MemoryRouter : HashRouter

useStore.subscribe((s, old) => { if (s.items !== old.items) dropOffer() })

export default function App() {
  const [ready, set] = useState(useStore.persist.hasHydrated())
  useEffect(() => {
    const off = useStore.persist.onFinishHydration(() => set(true))
    if (useStore.persist.hasHydrated()) set(true) // it may have finished between the first render and this effect
    return off
  }, [])
  return <div id="frame" className="frame">{ready ? <Router><Shell /></Router> : <div className="grid h-full place-items-center"><Logo className="text-6xl" /></div>}</div>
}
