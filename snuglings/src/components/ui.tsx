import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { createPortal } from 'react-dom';
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { TYPE_INFO, type UiIconId } from '../data/ui';
import { useUi } from '../store/uiStore';
import { sound } from '../systems/sound';
import { claimableCount, useGame } from '../store/gameStore';
import { xpToNext } from '../systems/xpCurve';
import type { Companion, Reward, TypeId } from '../types';
import { ITEMS } from '../data/items';
import { AssetImage, Icon } from './AssetImage';
import { CompanionSprite } from './CompanionSprite';

type Tone = 'plum' | 'coral' | 'mint' | 'sky' | 'lavender' | 'gold' | 'cream';
const TONES: Record<Tone, string> = { plum: 'g-plum', coral: 'g-coral', mint: 'g-mint', sky: 'g-sky', lavender: 'g-lavender', gold: 'g-gold', cream: 'bg-white' };

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> { tone?: Tone; icon?: UiIconId; big?: boolean; quiet?: boolean }
/** `aria-disabled` rather than `disabled` where a tap should explain itself. */
export function Button({ tone = 'cream', icon, big = false, quiet = false, className = '', children, onClick, type = 'button', ...rest }: BtnProps) {
  return (
    <button type={type} {...rest} onClick={(e) => { if (!quiet) sound('tap'); onClick?.(e); }}
      className={`press inline-flex items-center justify-center gap-2 rounded-pill font-display font-bold leading-none disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-60 ${big ? 'min-h-13 px-6 text-lg' : 'min-h-11 px-4 text-base'} ${TONES[tone]} ${className}`}>
      {icon && <Icon id={icon} className={big ? 'size-7' : 'size-5.5'} />}{children}
    </button>
  );
}

export function IconButton({ icon, label, badge = 0, className = '', onClick }: { icon: UiIconId; label: string; badge?: number; className?: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={badge > 0 ? `${label}, ${badge} ready` : label} onClick={onClick} className={`glass relative grid size-10 place-items-center rounded-full transition-transform active:scale-95 after:absolute after:-inset-1 ${className}`}>
      <Icon id={icon} className="size-5.5" />
      {badge > 0 && <span className="absolute -right-1.5 -top-1.5 grid size-5.5 place-items-center rounded-full border-2 border-white bg-coral-deep text-[12px] font-extrabold leading-none text-white">{badge}</span>}
    </button>
  );
}

export function Meter({ value, max = 100, tone, label, icon, showNumber = false, slim = false }: { value: number; max?: number; tone: string; label: string; icon?: UiIconId; showNumber?: boolean; slim?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5" role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.round(max)}>
      {icon && <Icon id={icon} className="size-6" />}
      <div className={`relative flex-1 overflow-hidden rounded-full bg-ink/10 shadow-[inset_0_1px_2px_rgb(63_43_77/0.12)] ${slim ? 'h-1.5' : 'h-2.5'}`}>
        <motion.div className="h-full rounded-full" style={{ background: `linear-gradient(90deg, color-mix(in srgb, ${tone} 78%, white), ${tone})` }} initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 160, damping: 24 }} />
      </div>
      {showNumber && <span className="text-[13px] font-extrabold tabular-nums">{value < 1 ? 0 : Math.ceil(value)}/{Math.round(max)}</span>}
    </div>
  );
}
export const hpTone = (hp: number, max: number): string => (hp / max > 0.5 ? '#4fbf86' : hp / max > 0.22 ? '#f5ae3d' : '#ee6a5c');

export function TypeBadge({ type, small = false }: { type: TypeId; small?: boolean }) {
  const t = TYPE_INFO[type];
  return <span className={`inline-flex items-center gap-1 rounded-full font-bold ${small ? 'py-0.5 pl-0.5 pr-2 text-[13px]' : 'py-1 pl-1 pr-3 text-sm'}`} style={{ backgroundColor: t.tint }}><Icon id={t.assetId} className={small ? 'size-5' : 'size-6'} />{t.name}</span>;
}

/** Makes a panel modal: the screen behind is inert, Tab stays inside, Escape closes, and focus goes back afterwards. */
export function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const present = useIsPresent();
  useEffect(() => {
    if (!present) return;
    useUi.setState((s) => ({ dialogs: s.dialogs + 1 }));
    return () => useUi.setState((s) => ({ dialogs: s.dialogs - 1 }));
  }, [present]);
  useEffect(() => {
    const before = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); }
      if (e.key !== 'Tab' || !ref.current) return;
      const f = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea, [tabindex="0"]')];
      const first = f[0]; const last = f[f.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); if (before instanceof HTMLElement) requestAnimationFrame(() => before.focus({ preventScroll: true })); };
  }, []);
  return { ref, present };
}

/** Bottom sheet. Closes on backdrop, the close button or Escape, and gives focus back afterwards. */
export function Sheet({ title, onClose, children, footer, tall = false }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; tall?: boolean }) {
  const id = useId();
  const { ref, present } = useDialog(onClose);
  // Rendered over the whole phone, navigation included.
  return createPortal(
    <motion.div className={`absolute inset-0 z-40 flex items-end ${present ? '' : 'pointer-events-none'}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
      <div className="absolute inset-0 bg-[#2c1c38]/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}
        className={`relative flex w-full flex-col rounded-t-sheet bg-cream shadow-lift outline-none ${tall ? 'h-[88%]' : 'max-h-[88%]'}`}>
        <span aria-hidden="true" className="mx-auto mt-2 h-1 w-10 rounded-full bg-ink/15" />
        <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-2">
          <h2 id={id} className="text-2xl">{title}</h2>
          <button type="button" aria-label="Close" onClick={() => { sound('tap'); onClose(); }} className="grid size-11 place-items-center rounded-full bg-ink/6"><Icon id="close" className="size-5" /></button>
        </div>
        <div className="scroll-soft min-h-0 flex-1 px-5 pb-5 pt-1">{children}</div>
        {footer && <div className="border-t border-ink/8 px-5 pb-5 pt-3">{footer}</div>}
      </motion.div>
    </motion.div>,
    document.getElementById('stage') ?? document.body,
  );
}

export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: readonly { id: T; label: string; badge?: number }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 rounded-full bg-ink/6 p-1">
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={value === o.id} onClick={() => { sound('tap'); onChange(o.id); }}
          className={`relative min-h-10 flex-1 rounded-full px-1 font-display text-base max-[359px]:text-sm font-semibold leading-none transition-colors ${value === o.id ? 'bg-white text-plum-deep shadow-soft' : 'text-ink-soft'}`}>
          {o.label}{(o.badge ?? 0) > 0 && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-coral" />}
        </button>
      ))}
    </div>
  );
}

export function RewardRow({ reward, className = '' }: { reward: Reward; className?: string }) {
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 font-extrabold ${className}`}>
      {reward.coins > 0 && <span className="inline-flex items-center gap-1"><Icon id="coin" className="size-5" />{reward.coins}</span>}
      {reward.gems > 0 && <span className="inline-flex items-center gap-1"><Icon id="gem" className="size-5" />{reward.gems}</span>}
      {(Object.entries(reward.items ?? {}) as [keyof typeof ITEMS, number][]).map(([id, n]) => <span key={id} className="inline-flex items-center gap-1"><AssetImage kind="items" id={ITEMS[id].assetId} alt={ITEMS[id].name} className="size-6" eager />{n}</span>)}
    </span>
  );
}

export const EmptyState = ({ icon, title, text, action }: { icon: UiIconId; title: string; text: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 rounded-card bg-white/70 shadow-soft px-5 py-6 text-center">
    <Icon id={icon} className="size-12" /><h3 className="text-lg">{title}</h3><p className="max-w-64 text-[15px] text-ink-soft">{text}</p>{action}
  </div>
);
export const Presence = AnimatePresence;

/** Who you are and what you carry. The same on every screen but battle. */
export function TopBar({ light = false }: { light?: boolean }) {
  const s = useGame();
  const ui = useUi();
  const best = Object.values(s.companions).reduce<Companion | null>((a, c) => (a && a.level >= c.level ? a : c), null);
  const lead = s.companions[s.party[0] ?? ''];
  const claimable = claimableCount(s);
  return (
    <div className="flex h-11 items-center justify-between gap-2">
      <button type="button" aria-label={claimable > 0 ? `Presents and goals, ${claimable} ready` : 'Presents and goals'} onClick={() => { sound('tap'); ui.open({ kind: 'journal' }); }} className={`flex min-w-0 items-center gap-2 rounded-full pr-2 text-left ${light ? 'text-white [text-shadow:0_1px_6px_rgb(35_20_50/0.5)]' : ''}`}>
        <span className="relative block size-11 shrink-0 rounded-full bg-lavender-soft shadow-soft ring-2 ring-white"><span className="block size-full overflow-hidden rounded-full bg-[radial-gradient(circle_at_35%_25%,#fff,#d9c8f7)]">{lead && <CompanionSprite speciesId={lead.speciesId} shiny={lead.shiny} className="mt-[6%] scale-110" plain />}</span>{claimable > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full border-2 border-white bg-coral-deep text-[11px] font-extrabold leading-none text-white [text-shadow:none]">{claimable}</span>}</span>
        <span className="min-w-0"><span className="block font-display text-[15px] font-bold leading-tight">Keeper</span><span className="flex items-center gap-1.5 text-[12px] font-bold leading-tight"><span className="shrink-0">Lv {best?.level ?? 1}</span><span className={`block h-1.5 w-14 overflow-hidden rounded-full max-[359px]:hidden ${light ? 'bg-white/35' : 'bg-ink/12'}`}><span className="block h-full rounded-full bg-[linear-gradient(90deg,#ff9db0,#a883e8)]" style={{ width: `${best ? Math.min(100, (best.xp / xpToNext(best.level)) * 100) : 0}%` }} /></span></span></span>
      </button>
      <div className="flex shrink-0 gap-1.5 text-[15px] font-extrabold tabular-nums">
        <span className="glass flex h-9 items-center gap-1 rounded-full pl-1.5 pr-3"><Icon id="coin" alt="Coins" className="size-6" />{s.coins.toLocaleString('en-US')}</span>
        <button type="button" onClick={() => { sound('tap'); ui.open({ kind: 'journal' }); }} aria-label={`${s.gems} gems. Goals earn more`} className="glass relative flex h-9 items-center gap-1 rounded-full pl-1.5 pr-1.5 after:absolute after:-inset-1"><Icon id="gem" className="size-6" />{s.gems}<span className="ml-0.5 grid size-5.5 place-items-center rounded-full bg-lavender-soft text-plum-deep"><Icon id="plus" className="size-3.5" /></span></button>
      </div>
    </div>
  );
}
export const Page = ({ title, note, side, top, children }: { title: string; note?: string; side?: ReactNode; top?: ReactNode; children: ReactNode }) => (
  <div className="page scroll-soft min-h-0 flex-1 px-4 pb-6 pt-3">
    <TopBar />
    {top && <div className="mt-3">{top}</div>}
    <header className="mt-4 flex items-end justify-between gap-3"><div className="min-w-0"><h1 className="text-[26px] max-[359px]:text-[22px]">{title}</h1>{note && <p className="text-[15px] font-semibold text-ink-soft">{note}</p>}</div>{side}</header>
    {children}
  </div>
);

/** Party and Collection share one place in the navigation. */
export function PartyTabs({ value }: { value: 'party' | 'book' }) {
  const setTab = useUi((s) => s.setTab);
  return <Tabs label="Companions" value={value} options={[{ id: 'party', label: 'Your party' }, { id: 'book', label: 'Collection' }]} onChange={setTab} />;
}
