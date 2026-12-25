import { AnimatePresence, motion } from 'framer-motion'
import { Check, Gift, Lock } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PACKS, daysToFriday, type Pack } from '../core/packs'
import type { Category, Sticker } from '../core/types'
import { STICKERS } from '../data'
import { haptics } from '../services'
import { sticker, useStore, week } from '../store'
import { imgOf } from '../ui/BoxView'
import { PlusSheet } from '../ui/PlusSheet'
import { Button, Chip, Header, Logo, Sheet, cx, toast, useModal } from '../ui/kit'

const SECRET: Pack = { id: 'secret', name: 'Secret Drop', line: 'Chef-only recipes', week: 0, tint: '#F7B9B0', hero: ['goma', 'greengoddess'] }
const STARTER: Pack = { id: 'starter', name: 'Starter Sheet', line: 'Yours from day one', week: -9, tint: '#D3E3BD', hero: ['salmon', 'avocado', 'strawberry'] }
const FILTERS: ['all' | Category, string][] = [['all', 'All'], ['mains', 'Mains'], ['protein', 'Protein'], ['sides', 'Sides'], ['fruits', 'Fruits'], ['extras', 'Cute'], ['sauces', 'Sauces']]

export default function Packs() {
  const nav = useNavigate(), st = useStore(), wk = week(st), now = new Date(Date.now() + st.skipWeeks * 6048e5)
  const packs = [...[...PACKS].sort((a, b) => Number(b.week === wk) - Number(a.week === wk) || Number(a.week > wk) - Number(b.week > wk) || a.week - b.week), SECRET, STARTER]
  const [q] = useSearchParams(), find = sticker(q.get('find') ?? '')
  const [pid, setPid] = useState(find?.pack ?? packs[0].id), [f, setF] = useState<'all' | Category>('all'), [picked, setPicked] = useState<string[]>([])
  const [got, setGot] = useState<Sticker | null>(null), [info, setInfo] = useState<Sticker | null>(find ?? null), [plus, setPlus] = useState(false)
  const p = packs.find(x => x.id === pid)!, all = STICKERS.filter(s => s.pack === pid), have = all.filter(s => st.owned.includes(s.id)).length
  const soon = p.id !== 'secret' && p.week > wk, needPlus = p.id === 'secret' && !st.prefs.plus
  const shown = STICKERS.filter(s => (f === 'all' ? s.pack === pid : s.cat === f && (st.owned.includes(s.id) || s.pack === pid))).sort((a, b) => Number(st.owned.includes(b.id)) - Number(st.owned.includes(a.id)))
  const left = all.length - have
  const kcal = picked.reduce((n, id) => n + (sticker(id)?.kcal ?? 0), 0)

  const peelRef = useModal(!!got, () => setGot(null))
  const open = () => {
    setInfo(null)
    if (needPlus) return setPlus(true)
    if (!st.peels && left) return nav('/')
    const s = st.openPack(p)
    if (s) { haptics.success(); setGot(s) } else toast('You have the full set')
  }
  const addAll = () => { picked.forEach(id => st.add(id)); toast(`${picked.length} added to your box`); nav('/') }

  return (
    <div className="flex h-full flex-col">
      <Header title="Sticker Packs" right={<span className="flex h-11 items-center gap-1.5 rounded-full bg-paper px-3 text-[15px] font-bold shadow-soft"><Gift size={17} className="text-coral" />{st.peels} peel{st.peels === 1 ? '' : 's'}</span>} />
      <div className="flex-1 overflow-y-auto pb-4">
        <div className="no-bar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3">
          {packs.map(k => {
            const locked = k.id !== 'secret' && k.week > wk, set = STICKERS.filter(s => s.pack === k.id), n = set.filter(s => st.owned.includes(s.id)).length
            return (
              <button key={k.id} aria-pressed={pid === k.id} onClick={() => { setPid(k.id); setF('all') }} style={{ background: k.tint }} className={cx('press relative flex h-[136px] w-[82%] flex-col items-start justify-start shrink-0 snap-start overflow-hidden rounded-3xl p-4 text-left ring-inset', pid === k.id && 'ring-[3px] ring-ink')}>
                <b className="block w-40 text-[19px] leading-tight">{k.name}</b><span className="text-[14px]">{k.week === wk && k.id !== 'secret' ? 'New this Friday' : k.line}</span>
                <span className="absolute bottom-3.5 left-4 flex items-center gap-1.5 rounded-xl bg-paper px-3 py-1.5 text-[14px] font-bold">{locked ? <><Lock size={14} />Friday, in {daysToFriday(now) + (k.week - wk - 1) * 7} days</> : `${n}/${set.length} collected`}</span>
                {k.hero.map((h, i) => <img key={h} src={imgOf(h, true)} alt="" className={cx('absolute object-contain', ['right-2 top-3 size-24', 'bottom-1 right-20 size-16', '-bottom-1 right-2 size-16'][i], locked && 'opacity-55')} style={{ rotate: `${[6, -8, 10][i]}deg` }} />)}
              </button>)
          })}
        </div>
        <div className="no-bar flex gap-2 overflow-x-auto px-4 pb-3">{FILTERS.map(([id, l]) => <Chip key={id} on={f === id} onClick={() => setF(id)}>{l}</Chip>)}</div>

        {[shown, f === 'all' && pid !== 'starter' ? STICKERS.filter(s => s.pack !== pid && st.owned.includes(s.id)) : []].map((group, gi) => group.length > 0 && <section key={gi}>
        {gi === 1 && <h2 className="px-4 pb-1 pt-6 text-xl font-bold">Already in your collection</h2>}
        <div className="grid grid-cols-3 gap-x-2 gap-y-3 px-4">
          {group.map(s => {
            const own = st.owned.includes(s.id), on = picked.includes(s.id)
            return (
              <button key={s.id} aria-pressed={own ? on : undefined} aria-label={own ? s.name : `${s.name}, not collected yet`} onClick={() => { haptics.tap(); own ? setPicked(on ? picked.filter(x => x !== s.id) : [...picked, s.id]) : setInfo(s) }} className={cx('press relative flex flex-col items-center rounded-2xl px-1 pb-2 pt-1 transition-colors', on && 'bg-peach')}>
                <img src={imgOf(s.id, true)} alt="" className={cx('h-[88px] w-full object-contain transition-transform', !own && 'opacity-45 grayscale-[.75]', on && 'scale-105')} />
                <span className="line-clamp-1 text-[14px] font-semibold">{s.name}</span>
                <span className="text-[13px] text-soft">{own ? (st.prefs.plus ? `${s.kcal} kcal` : `${s.min} min`) : 'Not yet'}</span>
                {on && <i className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-ink text-paper"><Check size={14} strokeWidth={3} /></i>}
              </button>)
          })}
        </div></section>)}
      </div>

      <div className="px-4 pb-3 pt-2">
        {picked.length > 0
          ? <Button className="w-full" onClick={addAll}>Add selected ({picked.length}){st.prefs.plus && `, ${kcal} kcal`}</Button>
          : <>{!soon && !needPlus && left > 0 && st.peels > 0 && <p className="pb-1.5 text-center text-[14px] text-soft">A random pick from the {left} left. Never a double.</p>}<Button tone={soon || have === all.length ? 'ghost' : 'coral'} className="w-full" disabled={soon || have === all.length} onClick={open}>{soon ? `Drops Friday` : have === all.length ? 'Full set. Tap stickers to use them' : needPlus ? 'Unlock with Plus' : st.peels ? 'Peel a new sticker' : 'Make a box real to earn a peel'}</Button></>}
      </div>

      {createPortal(<AnimatePresence>
        {got && (
          <motion.div ref={peelRef} tabIndex={-1} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal aria-label={`You got ${got.name}`} className="absolute inset-0 z-50 flex flex-col outline-none items-center justify-center p-8 text-center" style={{ background: p.tint }}>
            <p className="font-hand text-3xl">You peeled a new one</p>
            <div className="relative my-6 size-64 [perspective:900px]">
              <motion.img src={imgOf(got.id, true)} alt="" className="absolute inset-0 size-full object-contain" initial={{ scale: 0.7, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 12 }} />
              <motion.div className="absolute inset-0 origin-top-left rounded-3xl bg-paper shadow-lift [backface-visibility:hidden]" initial={{ rotateY: 0, rotate: 0, x: 0 }} animate={{ rotateY: -115, rotate: -14, x: -60, opacity: [1, 1, 0] }} transition={{ delay: 0.25, duration: 0.75, ease: [0.5, 0, 0.3, 1] }}><Logo className="flex size-full items-center justify-center text-5xl" /></motion.div>
            </div>
            <h2 className="text-3xl font-bold">{got.name}</h2>
            <p className="mt-1 text-[17px]">{got.min} min, about ${got.cost.toFixed(2)}</p>
            <div className="mt-8 flex w-full gap-3"><Button className="flex-1 !bg-paper !text-ink" onClick={() => setGot(null)}>Keep</Button><Button className="flex-1" onClick={() => { st.add(got.id); nav('/') }}>Use it now</Button></div>
          </motion.div>
        )}
      </AnimatePresence>, document.getElementById('frame')!)}
      <Sheet open={!!info} onClose={() => setInfo(null)} title={info?.name ?? ''}>
        {info && <><img src={imgOf(info.id, true)} alt="" className="mx-auto h-40 object-contain" /><p className="py-4 text-center text-soft">{info.title}. {info.min} min, about ${info.cost.toFixed(2)}. {soon ? 'This pack opens on its Friday.' : `It's one of ${left} left in ${p.name}, and each peel is a random pick.`}</p>{!soon && <Button tone="coral" className="w-full" onClick={open}>{needPlus ? 'Unlock with Plus' : st.peels ? `Peel from ${p.name}` : 'Make a box real to earn a peel'}</Button>}</>}
      </Sheet>
      <PlusSheet open={plus} onClose={() => setPlus(false)} />
    </div>
  )
}
