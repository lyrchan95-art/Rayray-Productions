import { Check } from 'lucide-react'
import { STYLES, refit } from '../core/boxes'
import { layoutOf } from '../data'
import { haptics } from '../services'
import { sizeOf, useStore } from '../store'
import { BoxView } from './BoxView'
import { Sheet, cx, toast } from './kit'

/** Each card is a live preview: your own lunch, already repacked for that box. */
export function StyleSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, style, setStyle, undo } = useStore()
  return (
    <Sheet open={open} onClose={onClose} title="Pick your lunchbox">
      <p className="-mt-1 pb-3 text-[15px] text-soft">{items.length ? 'Your food moves with you.' : 'Start with the box, then fill it.'}</p>
      <ul className="grid grid-cols-2 gap-3 pb-1">
        {STYLES.map(s => (
          <li key={s.id}>
            <button aria-pressed={style === s.id} onClick={() => { haptics.snap(); onClose(); if (s.id === style) return; setStyle(s.id); toast(`Packed in ${s.name}`, ['Undo', undo]) }}
              className={cx('press relative w-full rounded-2xl bg-paper p-2 pb-2.5 text-left', style === s.id && 'ring-[3px] ring-ink')}>
              <BoxView items={open ? refit(items, layoutOf(style), layoutOf(s.id), sizeOf) : []} box={s.id} />
              <span className="block px-1 pt-1"><b className="block truncate text-[16px]">{s.name}</b><span className="block text-[14px] text-soft">{layoutOf(s.id).wells.length} compartments</span></span>
              {style === s.id && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-ink text-paper"><Check size={15} /></span>}
            </button>
          </li>))}
      </ul>
    </Sheet>
  )
}
