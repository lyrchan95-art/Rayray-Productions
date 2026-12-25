import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { spring } from '../design/tokens'
import { haptics } from '../services'

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
export const money = (n: number) => `$${n.toFixed(2)}`

type B = ButtonHTMLAttributes<HTMLButtonElement>
export function Button({ tone = 'ink', className, ...p }: B & { tone?: 'ink' | 'coral' | 'ghost' }) {
  return <button {...p} className={cx('press flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-5 text-[17px] font-bold disabled:opacity-40',
    tone === 'coral' && '!text-[19px]', // white on coral needs large bold text to stay readable
    tone === 'ink' && 'bg-ink text-paper', tone === 'coral' && 'bg-coral text-white', tone === 'ghost' && 'bg-oat text-ink', className)} />
}
export const IconButton = ({ className, ...p }: B & { 'aria-label': string }) =>
  <button {...p} className={cx('press grid size-11 shrink-0 place-items-center rounded-full bg-paper shadow-soft disabled:opacity-35', className)} />

export function Chip({ on, className, ...p }: B & { on?: boolean }) {
  return <button aria-pressed={on} {...p} className={cx('press min-h-11 shrink-0 rounded-full px-4 text-[15px] font-semibold', on ? 'bg-ink text-paper' : 'bg-oat text-ink', className)} />
}
export function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => { haptics.tap(); onChange(!on) }} className="press grid h-11 w-14 shrink-0 place-items-center">
      <span className={cx('flex h-8 w-13 items-center rounded-full p-1 transition-colors', on ? 'bg-leaf' : 'bg-line')}>
        <motion.span animate={{ x: on ? 20 : 0 }} transition={spring.settle} className="size-6 rounded-full bg-paper shadow-soft" />
      </span>
    </button>
  )
}
export function Tabs<T extends string>({ value, tabs, onChange }: { value: T; tabs: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex rounded-2xl bg-oat p-1">
      {tabs.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={value === id} onClick={() => onChange(id)} className="relative min-h-11 flex-1 text-[15px] font-semibold">
          {value === id && <motion.span layoutId={tabs.map(t => t[0]).join()} transition={spring.settle} className="absolute inset-0 rounded-xl bg-paper shadow-soft" />}
          <span className={cx('relative', value !== id && 'text-soft')}>{label}</span>
        </button>
      ))}
    </div>
  )
}
export const Squiggle = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 200 14" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden><path d="M3 9C50 3 120 2 196 4 140 5 90 7 62 12" /></svg>
)
export const Logo = ({ className }: { className?: string }) => <span className={cx('font-display font-extrabold tracking-tight', className)}>bento<span className="inline-block rotate-6 text-coral">!</span></span>

export function Header({ title, left, right }: { title: string; left?: ReactNode; right?: ReactNode }) {
  return (
    <header className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4">
      <div>{left}</div>
      <h1 className="whitespace-nowrap text-center text-[17px] font-bold">{title}</h1>
      <div className="flex justify-end gap-2 whitespace-nowrap">{right}</div>
    </header>
  )
}

/** Modal behaviour: focus moves in and stays in, Escape closes, focus returns to where it was. Render inside #frame, outside main and nav. */
let modals = 0
const behind = (off: boolean) => document.querySelectorAll('#frame > main, #frame > nav').forEach(e => e.toggleAttribute('inert', off))
export function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null), close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const back = document.activeElement as HTMLElement | null
    modals++; behind(true); ref.current?.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close.current()
      if (e.key !== 'Tab' || !ref.current) return
      const all = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href], [tabindex="0"]')], at = document.activeElement
      const [from, to] = e.shiftKey ? [all[0], all.at(-1)] : [all.at(-1), all[0]]
      if (to && (at === from || !ref.current.contains(at) || (e.shiftKey && at === ref.current))) { e.preventDefault(); to.focus() }
    }
    addEventListener('keydown', k)
    return () => { removeEventListener('keydown', k); if (!--modals) behind(false); back?.focus?.() }
  }, [open])
  return ref
}

/** Bottom sheet, rendered inside the phone frame so it scales with it on larger screens. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useModal(open, onClose)
  const root = document.getElementById('frame')
  return root && createPortal(
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-50 flex items-end">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-ink/40" />
          <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal aria-label={title} drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} dragListener={false}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={spring.sheet}
            className="relative flex max-h-[88%] w-full flex-col rounded-t-[28px] bg-cream outline-none">
            <div className="flex items-center justify-between py-3 pl-5 pr-3">
              <h2 className="text-xl font-bold">{title}</h2>
              <IconButton aria-label="Close" onClick={onClose}><X size={20} /></IconButton>
            </div>
            <div className="overflow-y-auto px-5 pb-[max(20px,env(safe-area-inset-bottom))]">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>, root)
}

/* ---------- toast ---------- */
const useToast = create<{ msg: string; id: number; action?: [string, () => void] }>(() => ({ msg: '', id: 0 }))
let timer = 0
export const toast = (msg: string, action?: [string, () => void]) => {
  clearTimeout(timer); useToast.setState(s => ({ msg, id: s.id + 1, action }))
  timer = window.setTimeout(() => useToast.setState({ msg: '' }), action ? 4500 : 2600)
}
/** An Undo offer is only good until the next change. */
export const dropOffer = () => { if (useToast.getState().action) { clearTimeout(timer); useToast.setState({ msg: '', action: undefined }) } }
export function Toaster() {
  const { msg, id, action } = useToast()
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+62px)] z-[60] flex justify-center px-6">
      <AnimatePresence mode="popLayout">
        {msg && (
          <motion.div key={id} initial={{ y: -30, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: -20, opacity: 0 }} transition={spring.settle}
            className="pointer-events-auto flex min-h-11 items-center gap-3 rounded-2xl bg-ink px-4 text-[15px] font-semibold text-paper shadow-lift">
            <span className="line-clamp-2 py-2">{msg}</span>
            {action && <button className="min-h-11 shrink-0 text-butter" onClick={() => { action[1](); useToast.setState({ msg: '' }) }}>{action[0]}</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
