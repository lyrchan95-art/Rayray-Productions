import { useState } from 'react';
import { ITEMS } from '../data/items';
import { KEEPSAKE_WINS, ZONES } from '../data/zones';
import { useGame } from '../store/gameStore';
import { useUi, type NextUp } from '../store/uiStore';
import { sound } from '../systems/sound';
import type { ItemId, ZoneId } from '../types';
import { AssetImage, Icon } from './AssetImage';
import { ClockFace } from './ClockFace';
import { CompanionSprite, Effect } from './CompanionSprite';
import { Button, Sheet } from './ui';

export function SleepySheet({ next, reason }: { next: NextUp; reason: string }) {
  const ui = useUi();
  const g = useGame();
  const lead = g.companions[g.party[0] ?? ''];
  return (
    <Sheet title="Time to rest" onClose={ui.close}>
      <div className="flex flex-col items-center gap-3 text-center">
        {lead && <div className="relative w-36"><CompanionSprite speciesId={lead.speciesId} shiny={lead.shiny} napping /><Effect id="zzz" /></div>}
        <p className="font-bold">{reason} Resting is always free.</p>
        <Button tone="plum" big icon="rest" className="w-full" onClick={() => { sound('success'); ui.restThen(next); }}>{next.kind === 'explore' ? 'Rest, then explore' : 'Rest, then fight'}</Button>
        <Button className="w-full" onClick={() => { g.restParty(); ui.close(); ui.setTab('home'); }}>Rest at home</Button>
      </div>
    </Sheet>
  );
}

const FIND_LINES = ['Tucked under a leaf, with a note: "For later."', 'Someone left this out for you. The ribbon is very old.', 'It was behind a stone shaped like a teapot.', 'A small paw pushed it out of a bush, then hid.'];
export function FindSheet({ zoneId, item, count }: { zoneId: ZoneId; item: ItemId; count: number }) {
  const ui = useUi();
  const [line] = useState(() => FIND_LINES[Math.floor(Math.random() * FIND_LINES.length)]);
  return (
    <Sheet title="Something in the grass" onClose={ui.close}>
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="relative"><AssetImage kind="items" id={ITEMS[item].assetId} className="size-36" eager /><Effect id="catchShake" className="-inset-4" /></div>
        <p className="font-display text-2xl font-bold">{count} {ITEMS[item].name}{count > 1 ? 's' : ''}</p>
        <p className="font-semibold text-ink-soft">{line}</p>
        <Button tone="plum" big icon="explore" className="mt-2 w-full" onClick={() => ui.explore(zoneId)}>Keep exploring</Button>
      </div>
    </Sheet>
  );
}

/** Beating the five rivals of an age brings home the hour its last one was holding. */
export function ClockSheet() {
  const ui = useUi();
  const g = useGame();
  const all = g.keepsakes.length === ZONES.length;
  return (
    <Sheet title="The old clock" onClose={ui.close}>
      <p className="font-semibold text-ink-soft">{all ? 'Tick. Tick. It runs a little fast when someone is happy.' : 'It stopped before you were born. Five of its hours are out there, each living in the age it liked best.'}</p>
      <ClockFace found={g.keepsakes} className="mx-auto mt-4 w-52" />
      <ul className="mt-4 space-y-2.5">
        {ZONES.map((z) => { const found = g.keepsakes.includes(z.id); const wins = Math.min(KEEPSAKE_WINS, g.zoneWins[z.id] ?? 0); return (
          <li key={z.id} className={`flex items-center gap-3 rounded-card p-3 ${found ? 'bg-gold-soft' : 'bg-white'}`}><AssetImage kind="zones" id={z.badgeAssetId} className="size-16 shrink-0" style={found ? undefined : { filter: 'grayscale(1) opacity(.4)' }} eager />
            <div className="min-w-0"><h3 className="text-lg">{found ? z.keepsake.name : z.era}</h3><p className="text-[15px]">{found ? z.keepsake.story : `${wins} of ${KEEPSAKE_WINS} rivals beaten in ${z.name}`}</p></div></li>); })}
      </ul>
    </Sheet>
  );
}

export function SettingsSheet() {
  const ui = useUi();
  const g = useGame();
  const [code, setCode] = useState('');
  const [asking, setAsking] = useState(false);
  const copy = async () => {
    const text = g.exportSave();
    try { await navigator.clipboard.writeText(text); ui.toast('Save code copied.', 'good'); } catch { setCode(text); ui.toast('Copy the code from the box below.'); }
  };
  return (
    <Sheet title="Settings" onClose={ui.close}>
      <div className="space-y-5">
        <Button className="w-full" icon={g.muted ? 'sound-off' : 'sound-on'} aria-pressed={!g.muted} onClick={g.toggleMute}>Sound is {g.muted ? 'off' : 'on'}</Button>
        <Button className="w-full" icon="moon" aria-pressed={g.calm} onClick={g.toggleCalm}>Unhurried bouts {g.calm ? 'on' : 'off'}</Button>
        <p className="px-2 text-center text-[13px] font-semibold text-ink-soft">No countdowns in the ring. Take as long as you like to answer.</p>
        <div className="space-y-2.5"><h3 className="text-lg">Keep your game safe</h3><p className="text-[15px] text-ink-soft">Your game saves in this browser. A save code moves it to another one.</p>
          <Button className="w-full" onClick={() => void copy()}>Copy save code</Button>
          <label className="block text-sm font-bold">Paste a save code<textarea value={code} onChange={(e) => setCode(e.target.value)} rows={3} className="mt-1 w-full rounded-pill border-2 border-ink/15 bg-white p-3 text-base font-normal" /></label>
          <Button className="w-full" disabled={code.trim() === ''} onClick={() => { const r = g.importSave(code); if (r.ok) { ui.close(); ui.toast('Welcome back', 'good'); } else ui.toast(r.reason, 'oops'); }}>Load this code</Button></div>
        <div className="rounded-card bg-coral-soft p-4"><h3 className="text-lg">Start over</h3>
          {asking ? <><p className="mt-1 text-[15px]">This removes every companion on this device. Sure?</p><div className="mt-3 grid grid-cols-2 gap-2.5"><Button onClick={() => setAsking(false)}>Keep them</Button><Button tone="coral" onClick={() => { g.reset(); ui.close(); ui.setTab('home'); }}>Start over</Button></div></> : <Button className="mt-2 w-full" onClick={() => setAsking(true)}>Start a new game</Button>}</div>
        <p className="text-center text-sm text-ink-soft"><Icon id="heart" className="mr-1 inline size-4" />Snuglings. Small companions, old hours.</p>
      </div>
    </Sheet>
  );
}
