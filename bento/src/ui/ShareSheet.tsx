import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { prepMinutes, totals } from '../core/nutrition'
import type { SavedBox } from '../core/types'
import { sharing } from '../services'
import { shareCard } from '../services/render'
import { sticker } from '../store'
import { Button, Sheet, money, toast } from './kit'

export function ShareSheet({ open, onClose, box }: { open: boolean; onClose: () => void; box: SavedBox }) {
  const [img, setImg] = useState<{ blob: Blob; url: string } | null>(null)
  useEffect(() => {
    if (!open) return
    let url = '', live = true
    const t = totals(box.items, sticker)
    shareCard(box.items, box.name, `${money(t.cost)}, ${prepMinutes(box.items, sticker)} min, ${Math.round(t.protein)}g protein`, box.style)
      .then(blob => { if (live) { url = URL.createObjectURL(blob); setImg({ blob, url }) } }).catch(() => toast("Couldn't make the picture. Try again."))
    return () => { live = false; if (url) URL.revokeObjectURL(url); setImg(null) }
  }, [open, box])
  const go = async () => {
    const r = await sharing.share({ title: box.name, text: `${box.name}, made with bento!`, image: img!.blob, filename: `${box.name.toLowerCase().replace(/\W+/g, '-')}.jpg` })
    if (r === 'saved') toast('Picture saved')
    if (r === 'unavailable') toast('Press and hold the picture to save it')
    if (r === 'shared') onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title="Show it off">
      <div className="mx-auto aspect-[4/5] w-4/5 -rotate-1 overflow-hidden rounded-2xl bg-oat shadow-lift">{img && <img src={img.url} alt={`Share card for ${box.name}`} className="size-full" />}</div>
      <Button tone="coral" className="mt-6 w-full" disabled={!img} onClick={go}><Download size={19} />Share or save picture</Button>
    </Sheet>
  )
}
