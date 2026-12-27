import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Lock, MapPin, Pencil, Share, ShoppingBag, Sparkles, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { DAYS, dayKey, liveStreak, weekday } from '../core/packs'
import { list, prepMinutes, tips, totals } from '../core/nutrition'
import { groceries, recipe } from '../core/recipe'
import { KITCHENS } from '../data'
import { macroColor } from '../design/tokens'
import { haptics } from '../services'
import { sticker, useStore } from '../store'
import { BoxView, imgOf } from '../ui/BoxView'
import { MacroRing } from '../ui/MacroRing'
import { PlusSheet } from '../ui/PlusSheet'
import { ShareSheet } from '../ui/ShareSheet'
import { Button, Header, IconButton, Sheet, Toggle, cx, money, toast } from '../ui/kit'

/** Keyed by box, so moving to another box never carries over a half-typed name or ticked steps. */
export default function Real() {
  const { id } = useParams()
  return <RealBox key={id} id={id} />
}

function RealBox({ id }: { id?: string }) {
  const nav = useNavigate(), loc = useLocation(), reveal = !!loc.state?.reveal
  const { saved, prefs, basket, fridge, plan, streak, set, load, undo, pack } = useStore()
  const b = saved.find(x => x.id === id)
  const [done, setDone] = useState<string[]>([]), [open, setOpen] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'share' | 'kitchen' | 'order' | 'plus' | 'plan' | null>(null), [kitchen, setKitchen] = useState(KITCHENS[0]), packed = streak.last === dayKey(new Date())
  if (!b) return <Navigate to="/boxes" replace />
  const t = totals(b.items, sticker), steps = recipe(b.items, sticker, prefs.kitchen), buy = groceries([b.items], sticker, fridge), need = buy.filter(g => !g.have), inBasket = basket.includes(b.id)
  const warn = tips(b.items, sticker, prefs).find(x => x.tone === 'warn')
  const finish = () => { if (!packed) { pack(); haptics.success(); toast('Lunch packed. Streak going!') } }
  const edit = () => {
    const { items, boxId } = useStore.getState(), mine = boxId === b.id && JSON.stringify(items) === JSON.stringify(b.items)
    if (!mine) { load(b); toast(`Opened ${b.name}`, ['Undo', undo]) }
    nav('/')
  }
  const on = DAYS.filter(d => plan[d] === b.id)
  const tick = (s: string) => {
    const n = done.includes(s) ? done.filter(x => x !== s) : [...done, s]
    setDone(n); haptics.tap(); if (n.length === steps.length) finish()
  }
  const macros = [['protein', t.protein, 35], ['carbs', t.carbs, 80], ['fat', t.fat, 30], ['fiber', t.fiber, 12]] as const

  return (
    <div className="flex h-full flex-col">
      <Header title="Your Real Lunchbox" left={<IconButton aria-label="Back" onClick={() => (loc.key === 'default' ? nav('/boxes') : nav(-1))}><ChevronLeft size={22} /></IconButton>} right={<IconButton aria-label="Share" onClick={() => setSheet('share')}><Share size={19} /></IconButton>} />
      <div className="flex-1 overflow-y-auto">
        <div className="relative overflow-hidden">
          <BoxView items={b.items} box={b.style} scene="table" cut label={`Sticker version of ${b.name}`} />
          <motion.div className="absolute inset-0" initial={reveal ? { clipPath: 'inset(0 100% 0 0)' } : false} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ delay: 0.55, duration: 1.15, ease: [0.6, 0, 0.2, 1] }}>
            <BoxView items={b.items} box={b.style} scene="table" label={`Photo-style preview of ${b.name}`} />
          </motion.div>
          {reveal && <motion.i className="absolute inset-y-0 w-10 -translate-x-1/2 bg-white/70 blur-md" initial={{ left: '-6%' }} animate={{ left: '106%' }} transition={{ delay: 0.55, duration: 1.15, ease: [0.6, 0, 0.2, 1] }} />}
          <motion.span initial={reveal ? { scale: 0, rotate: -12 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ delay: reveal ? 1.65 : 0, type: 'spring', stiffness: 420, damping: 17 }} className="absolute right-3 top-3 flex items-center gap-1.5 rounded-xl bg-paper px-3 py-2 text-[15px] font-bold shadow-soft"><Sparkles size={16} className="fill-butter text-butter" />Matched 1:1</motion.span>
        </div>

        <div className="relative -mt-7 space-y-5 rounded-t-[26px] bg-cream px-5 pb-6 pt-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Name id={b.id} name={b.name} />
              <p className="text-soft">{prepMinutes(b.items, sticker)} min to cook it yourself</p>
              <button onClick={() => setSheet('kitchen')} className="press mt-2 flex min-h-11 items-center gap-1.5 rounded-xl bg-paper px-3 text-[15px] font-semibold shadow-soft"><MapPin size={17} className="text-coral" />{kitchen.name}, {kitchen.eta}<ChevronRight size={16} /></button>
            </div>
            {prefs.plus && <MacroRing m={t} size={84} />}
          </div>

          {warn && <p role="alert" className="flex gap-3 rounded-2xl bg-peach p-4 font-semibold"><TriangleAlert size={20} className="shrink-0 text-coral-ink" />{warn.text}</p>}
          {prefs.plus ? (
            <dl className="grid grid-cols-[1.25fr_repeat(4,1fr)] gap-3 rounded-2xl bg-paper p-4 shadow-soft">
              <div><dd className="text-[19px] font-bold tabular-nums">{Math.round(t.kcal)}</dd><dt className="text-[13px] text-soft">Calories</dt></div>
              {macros.map(([k, v, max]) => <div key={k}><dd className="text-[19px] font-bold tabular-nums">{Math.round(v)}<small className="text-[14px]">g</small></dd><dt className="text-[13px] capitalize text-soft">{k}</dt><span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-oat"><motion.i className="block h-full rounded-full" style={{ background: macroColor[k] }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (v / max) * 100)}%` }} transition={{ delay: 0.3, duration: 0.6 }} /></span></div>)}
            </dl>
          ) : <button onClick={() => setSheet('plus')} className="press flex min-h-14 w-full items-center gap-3 rounded-2xl bg-lilac px-4 text-left font-semibold"><Lock size={18} />See calories and macros with Plus</button>}

          <section>
            <div className="flex items-baseline justify-between"><h2 className="text-xl font-bold">Recipe</h2><button className="-my-2 min-h-11 text-[15px] font-semibold underline decoration-coral decoration-2 underline-offset-4" onClick={() => setOpen(open === 'all' ? null : 'all')}>{open === 'all' ? 'Close steps' : 'Open all steps'}</button></div>
            <ol className="mt-1 divide-y divide-line">
              {steps.map((s, i) => {
                const on = done.includes(s.id), show = open === s.id || open === 'all'
                return (
                  <li key={s.id} className="py-2">
                    <div className="flex items-center gap-1">
                      <button aria-expanded={show} onClick={() => setOpen(show ? null : s.id)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left">
                        <span className="grid size-13 shrink-0 place-items-center rounded-full bg-paper p-1.5"><img src={imgOf(s.sids[0])} alt="" className="size-full object-contain" /></span>
                        <span className="min-w-0"><b className={cx('block font-semibold leading-snug', on && 'text-soft line-through')}>{i + 1}. {s.title}</b><span className="flex items-center gap-1 text-[14px] text-soft">{s.min} min, {s.tag.toLowerCase()}<ChevronDown size={15} className={cx('transition-transform', show && 'rotate-180')} /></span></span>
                      </button>
                      <button role="checkbox" aria-checked={on} aria-label={`Done: ${s.title}`} onClick={() => tick(s.id)} className="press grid size-11 place-items-center"><span className={cx('grid size-6 place-items-center rounded-lg border-2', on ? 'border-leaf bg-leaf text-white' : 'border-soft')}>{on && <Check size={16} strokeWidth={3} />}</span></button>
                    </div>
                    <AnimatePresence initial={false}>{show && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden whitespace-pre-line pl-16 pr-3 text-[15px] leading-relaxed"><span className="block pb-2 pt-1">{s.how}</span></motion.p>}</AnimatePresence>
                  </li>)
              })}
            </ol>
          </section>

          <div className="flex items-center gap-3 rounded-2xl bg-paper p-3 shadow-soft">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-peach text-coral-ink"><ShoppingBag size={22} /></span>
            <button className="min-w-0 flex-1 text-left" onClick={() => { if (inBasket) return nav('/boxes?tab=shop'); set({ basket: [...basket, b.id] }); toast('Added to groceries', ['See list', () => nav('/boxes?tab=shop')]) }}><b className="block">{inBasket ? 'On your list, tap to see it' : 'Add to groceries'}</b><span className="block truncate text-[14px] text-soft">{need.length ? `${list(need.slice(0, 3).map(g => g.item))}${need.length > 3 ? `, ${need.length - 3} more` : ''}` : 'You already have everything'}</span></button>
            <Toggle on={inBasket} label="Add ingredients to grocery list" onChange={v => set({ basket: v ? [...basket, b.id] : basket.filter(x => x !== b.id) })} />
          </div>
          <button onClick={() => setSheet('plan')} className="press flex w-full items-center gap-3 rounded-2xl bg-paper p-3 text-left shadow-soft">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lilac"><CalendarDays size={21} /></span>
            <span className="min-w-0 flex-1"><b className="block">{on.length ? `Planned for ${list(on)}` : 'Plan it for a day'}</b><span className="block text-[14px] text-soft">{on.length ? 'Tap to change' : 'It shows up on your home screen that morning'}</span></span><ChevronRight size={19} className="mr-2" />
          </button>
          <Button tone="ghost" className={cx('w-full', packed && '!bg-sage')} aria-disabled={packed} onClick={finish}><Check size={19} />{packed ? `Lunch packed today, ${liveStreak(streak, new Date())} day streak` : 'I packed this'}</Button>
          <button onClick={edit} className="press mx-auto flex min-h-11 items-center gap-2 font-semibold text-soft"><Pencil size={17} />Change something</button>
        </div>
      </div>

      <div className="flex items-center gap-4 border-t border-line bg-paper px-5 py-3">
        <p className="leading-tight"><b className="text-[20px] tabular-nums">{money(t.cost)}</b><br /><span className="text-[14px] text-soft">for 1 box</span></p>
        <Button className="flex-1" onClick={() => setSheet('order')}>Order Real Box<ArrowRight size={19} /></Button>
      </div>

      <Sheet open={sheet === 'kitchen'} onClose={() => setSheet(null)} title="Pick a kitchen">
        <Kitchens value={kitchen.id} onPick={k => { setKitchen(k); setSheet(null) }} />
      </Sheet>
      <Sheet open={sheet === 'order'} onClose={() => setSheet(null)} title={`${b.name}, ${money(t.cost)}`}>
        <Kitchens value={kitchen.id} onPick={setKitchen} />
        <p className="py-4 text-[15px] text-soft">This is a prototype. No kitchen gets the order and nothing is charged.</p>
        <Button tone="coral" className="w-full" onClick={() => { setSheet(null); finish(); toast(`Demo order placed for ${kitchen.eta}`) }}>Place demo order</Button>
      </Sheet>
      <Sheet open={sheet === 'plan'} onClose={() => setSheet(null)} title="Which day?">
        <ul className="space-y-2">{DAYS.map(d => { const other = plan[d] !== b.id && saved.find(x => x.id === plan[d]), yes = plan[d] === b.id; return (
          <li key={d}><button aria-pressed={yes} onClick={() => { haptics.tap(); const { [d]: _, ...rest } = plan; set({ plan: yes ? rest : { ...rest, [d]: b.id } }) }} className={cx('press flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left', yes ? 'bg-sage' : 'bg-paper')}>
            <span className="min-w-0 flex-1"><b>{d}{d === weekday(new Date()) && ', today'}</b>{other && <span className="block truncate text-[14px] text-soft">Replaces {other.name}</span>}</span>{yes && <Check size={20} />}</button></li>) })}</ul>
        <Button className="mt-4 w-full" onClick={() => setSheet(null)}>Done</Button>
      </Sheet>
      <ShareSheet open={sheet === 'share'} onClose={() => setSheet(null)} box={b} />
      <PlusSheet open={sheet === 'plus'} onClose={() => setSheet(null)} />
    </div>
  )
}

function Kitchens({ value, onPick }: { value: string; onPick: (k: (typeof KITCHENS)[number]) => void }) {
  return <ul className="space-y-2">{KITCHENS.map(k => <li key={k.id}><button aria-pressed={k.id === value} onClick={() => onPick(k)} className={cx('press flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 text-left', k.id === value ? 'bg-sage' : 'bg-paper')}><MapPin size={19} className="text-coral" /><span className="flex-1"><b>{k.name}</b><br /><span className="text-[14px] text-soft">{k.far}</span></span><span className="font-semibold">{k.eta}</span></button></li>)}</ul>
}

function Name({ id, name }: { id: string; name: string }) {
  const [v, setV] = useState(name)
  const save = () => { const n = v.trim() || name; setV(n); useStore.setState(s => ({ saved: s.saved.map(b => (b.id === id ? { ...b, name: n } : b)), name: s.boxId === id ? n : s.name })) }
  return <input aria-label="Box name" value={v} maxLength={32} onChange={e => setV(e.target.value)} onBlur={save} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} className="-ml-1.5 w-full text-ellipsis rounded-lg bg-transparent px-1.5 text-[24px] font-bold leading-tight" />
}
