import { motion } from 'framer-motion'
import { Camera, ChevronLeft, ImagePlus, Search } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { STICKERS, sceneUrl } from '../data'
import tags from '../data/sampleTags.json'
import { camera, haptics, storage } from '../services'
import { cutSticker } from '../services/render'
import { useStore } from '../store'
import { imgOf } from '../ui/BoxView'
import { Button, Header, IconButton, toast } from '../ui/kit'

/** Grocery photo -> personal stickers. The sample photo shows the Build 2 auto-tagging; your own photos are tagged by hand for now. */
export default function Snap() {
  const nav = useNavigate(), { addCustom, removeCustom, custom, fridge, set } = useStore()
  const [photo, setPhoto] = useState<string | null>(null), [auto, setAuto] = useState(false), [ring, setRing] = useState<{ x: number; y: number } | null>(null)
  const [r, setR] = useState(0.13), [q, setQ] = useState(''), [made, setMade] = useState<string[]>([])
  const img = useRef<HTMLImageElement>(null)
  const take = async (src: 'camera' | 'library') => { const p = await camera.pick(src); if (p) { setPhoto(p); setAuto(false); setMade([]); setRing({ x: 0.5, y: 0.5 }); storage.set(`photo:${Date.now()}`, p) } }
  const cut = async (base: string, x: number, y: number, rad: number) => {
    addCustom({ base, name: `My ${STICKERS.find(s => s.id === base)!.name.toLowerCase()}`, img: await cutSticker(photo!, x, y, rad) })
    setMade(m => [...m, base]); haptics.snap()
  }
  const match = STICKERS.filter(s => s.cat !== 'extras' && s.name.toLowerCase().includes(q.toLowerCase()))
  const drag = (e: React.PointerEvent) => { if (auto || (e.type === 'pointermove' && !e.buttons)) return; const b = img.current!.getBoundingClientRect(); setRing({ x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }) }

  const nudge = (e: React.KeyboardEvent) => {
    const d = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] }[e.key]
    if (!ring || !d) return
    e.preventDefault(); const c = (v: number) => Math.min(1, Math.max(0, v)); setRing({ x: c(ring.x + d[0]), y: c(ring.y + d[1]) })
  }

  return (
    <div className="flex h-full flex-col">
      <Header title="Snap my groceries" left={<IconButton aria-label="Back" onClick={() => (photo ? setPhoto(null) : nav(-1))}><ChevronLeft size={22} /></IconButton>} />
      <div className="flex-1 overflow-y-auto px-4 pb-5">
        {!photo ? (
          <>
            <img src={sceneUrl('groceries')} alt="Groceries laid out on a wooden table" className="w-full -rotate-1 rounded-3xl shadow-lift" />
            <h2 className="pt-6 text-[25px] font-bold leading-tight">Turn your shopping into stickers</h2>
            <p className="pb-5 pt-1 text-soft">Then design only with what's already in your fridge. Photos never leave this device.</p>
            <div className="space-y-2.5">
              <Button tone="coral" className="w-full" onClick={() => take('camera')}><Camera size={20} />Take a photo</Button>
              <Button className="w-full" onClick={() => take('library')}><ImagePlus size={20} />Choose a photo</Button>
              <Button tone="ghost" className="w-full" onClick={() => { setPhoto(sceneUrl('groceries')); setAuto(true); setRing(null); setMade([]) }}>Try the sample photo</Button>
            </div>
            {custom.length > 0 && <><h3 className="pb-2 pt-6 font-bold">Your own stickers</h3><div className="grid grid-cols-4 gap-2">{custom.map(c => <button key={c.id} aria-label={`Delete ${c.name}`} onClick={() => toast(`${c.name} deleted`, ['Undo', removeCustom(c.id)])} className="press text-center text-[13px]"><img src={c.img} alt="" className="w-full" />{c.name}</button>)}</div><p className="pt-2 text-[14px] text-soft">Tap one to delete it.</p></>}
            {fridge.length > 0 && <Button tone="ghost" className="mt-4 w-full" onClick={() => { set({ fridge: [] }); toast('Fridge emptied') }}>Empty my fridge list</Button>}
          </>
        ) : (
          <>
            <div className="relative mx-auto w-fit touch-none overflow-hidden rounded-3xl" {...(auto ? {} : { tabIndex: 0, role: 'group', 'aria-label': 'Photo. Move the circle with the arrow keys' })} onKeyDown={nudge} onPointerDown={drag} onPointerMove={drag}>
              <img ref={img} src={photo} alt="Your groceries" draggable={false} className="max-h-[46dvh] max-w-full select-none" />
              {auto && tags.map((t, i) => { const got = made.includes(t.id), s = STICKERS.find(x => x.id === t.id)!; return (
                <motion.button key={t.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.09, type: 'spring', stiffness: 420, damping: 18 }} disabled={got} onClick={() => cut(t.id, t.x, t.y, t.r)} className={`absolute min-h-9 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 text-[13px] font-bold shadow-lift ${got ? 'bg-leaf text-white' : 'bg-paper'}`} style={{ left: `${t.x * 100}%`, top: `calc(${t.y * 100}% + 12px)` }}>{got ? 'Added' : s.name}</motion.button>) })}
              {ring && <i className="pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] border-white shadow-[0_0_0_2000px_rgba(31,29,27,.38)]" style={{ left: `${ring.x * 100}%`, top: `${ring.y * 100}%`, width: `${r * 200}%` }} />}
            </div>
            {auto ? <p className="py-4 text-[15px]">Tap a tag to peel it off as your own sticker. <span className="text-soft">Tags on this sample are pre-made. Automatic tagging for your own photos comes in the next build.</span></p>
              : ring && <div className="pt-3">
                  <p className="text-center font-hand text-2xl">Put the circle on a food</p>
                  <label className="flex items-center gap-3 text-[15px] font-semibold">Size<input type="range" min={5} max={45} value={r * 100} onChange={e => setR(+e.target.value / 100)} className="h-11 flex-1 accent-coral" /></label>
                  <label className="mt-1 flex h-12 items-center gap-2 rounded-xl bg-paper px-3 focus-within:ring-[3px] focus-within:ring-ink"><Search size={18} className="text-soft" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="What is it?" className="h-full min-w-0 flex-1 bg-transparent text-[17px] focus-visible:outline-none!" /></label>
                  <div className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4 py-3">{match.map(s => <button key={s.id} onClick={() => { cut(s.id, ring.x, ring.y, r); setQ(''); toast(`${s.name} sticker made`) }} className="press w-20 shrink-0 text-center text-[13px] font-semibold"><img src={imgOf(s.id, true)} alt="" className="h-16 w-full object-contain" />{s.name}</button>)}{!match.length && <p className="text-soft">No match. Try a simpler word.</p>}</div>
                </div>}
            <Button tone="coral" className="mt-1 w-full" disabled={!made.length} onClick={() => nav('/')}>{made.length ? `Design with my ${made.length} sticker${made.length > 1 ? 's' : ''}` : 'Pick at least one'}</Button>
          </>
        )}
      </div>
    </div>
  )
}
