import { Camera, ChefHat, HeartPulse, WandSparkles } from 'lucide-react'
import { useStore } from '../store'
import { Button, Sheet, toast } from './kit'

const PERKS = [
  [Camera, 'Your grocery, your stickers', 'Snap what you bought and design with only that.'],
  [HeartPulse, 'Calories and tips', 'Full macros for every sticker, plus tips for your goals, allergies and budget.'],
  [WandSparkles, 'Smart swaps', 'More protein, less sugar, cheaper or faster, without wrecking the look.'],
  [ChefHat, 'Secret recipes', 'Chef sauces and limited boxes in the Secret Drop pack.'],
] as const

export function PlusSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { prefs, pref } = useStore()
  return (
    <Sheet open={open} onClose={onClose} title="bento! Plus">
      <ul className="space-y-4 pb-5 pt-1">
        {PERKS.map(([I, t, d]) => <li key={t} className="flex gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lilac"><I size={21} /></span><span><b>{t}</b><br /><span className="text-soft">{d}</span></span></li>)}
      </ul>
      <Button className="w-full" onClick={() => { pref({ plus: !prefs.plus }); toast(prefs.plus ? 'Showing the free version' : 'Plus is on'); onClose() }}>{prefs.plus ? 'Preview the free version' : 'Try Plus in this prototype'}</Button>
      <p className="pt-3 text-center text-[14px] text-soft">No payment in this build. Switch back any time from Profile.</p>
    </Sheet>
  )
}
