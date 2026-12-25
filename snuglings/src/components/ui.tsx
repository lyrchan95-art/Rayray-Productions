import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { createPortal } from 'react-dom';
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { TYPE_INFO, type UiIconId } from '../data/ui';
import { useUi } from '../store/uiStore';
import { sound } from '../systems/sound';
import type { Reward, TypeId } from '../types';
import { ITEMS } from '../data/items';
import { AssetImage, Icon } from './AssetImage';

type Tone = 'coral' | 'mint' | 'sky' | 'lavender' | 'gold' | 'cream';
const TONES: Record<Tone, string> = {
  coral: 'bg-coral [--edge:var(--color-coral-deep)]', mint: 'bg-mint [--edge:var(--color-mint-deep)]', sky: 'bg-sky [--edge:var(--color-sky-deep)]',
  lavender: 'bg-lavender [--edge:var(--color-lavender-deep)]', gold: 'bg-gold [--edge:var(--color-gold-deep)]', cream: 'bg-white [--edge:#e8d8c4]',
};

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> { tone?: Tone; icon?: UiIconId; big?: boolean; quiet?: boolean }
/** `aria-disabled` rather than `disabled` where a tap should explain itself. */
export function Button({ tone = 'cream', icon, big = false, quiet = false, className = '', children, onClick, type = 'button', ...rest }: BtnProps) {
  return (
    <button type={type} {...rest} onClick={(e) => { if (!quiet) sound('tap'); onClick?.(e); }}
      className={`press inline-flex items-center justify-center gap-2 rounded-pill font-display font-bold leading-none disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-60 ${big ? 'min-h-14 px-6 text-xl' : 'min-h-11 px-4 text-base'} ${TONES[tone]} ${className}`}>
      {icon && <Icon id={icon} className={big ? 'size-8' : 'size-6'} />}{children}
    </button>
  );
}

export function IconButton({ icon, label, badge = 0, className = '', onClick }: { icon: UiIconId; label: string; badge?: number; className?: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={badge > 0 ? `${label}, ${badge} ready` : label} onClick={onClick} className={`press relative grid size-11 place-items-center rounded-2xl bg-white/90 ${className}`}>
      <Icon id={icon} className="size-7" />
      {badge > 0 && <span className="absolute -right-1.5 -top-1.5 grid size-5.5 place-items-center rounded-full border-2 border-white bg-coral text-[13px] font-extrabold leading-none">{badge}</span>}
    </button>
  );
}

export function Meter({ value, max = 100, tone, label, icon, showNumber = false, slim = false }: { value: number; max?: number; tone: string; label: string; icon?: UiIconId; showNumber?: boolean; slim?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5" role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.round(max)}>
      {icon && <Icon id={icon} className="size-6" />}
      <div className={`relative flex-1 overflow-hidden rounded-full bg-ink/12 ${slim ? 'h-2' : 'h-3.5'}`}>
        <motion.div className="h-full rounded-full" style={{ backgroundColor: tone }} initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 160, damping: 24 }} />
      </div>
      {showNumber && <span className="text-[13px] font-extrabold tabular-nums">{value < 1 ? 0 : Math.ceil(value)}/{Math.round(max)}</span>}
    </div>
  );
}
export const hpTone = (hp: number, max: number): string => (hp / max > 0.5 ? '#6fd3a4' : hp / max > 0.22 ? '#ffc24b' : '#ff8a7a');

export function TypeBadge({ type, small = false }: { type: TypeId; small?: boolean }) {
  const t = TYPE_INFO[type];
  return <span className={`inline-flex items-center gap-1 rounded-full font-bold ${small ? 'py-0.5 pl-0.5 pr-2 text-[13px]' : 'py-1 pl-1 pr-3 text-sm'}`} style={{ backgroundColor: t.tint }}><Icon id={t.assetId} className={small ? 'size-5' : 'size-6'} />{t.name}</span>;
}

/** Bottom sheet. Closes on backdrop, the close button or Escape, and gives focus back afterwards. */
export function Sheet({ title, onClose, children, footer, tall = false }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; tall?: boolean }) {
  const id = useId();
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
  // Rendered over the whole phone, navigation included.
  return createPortal(
    <motion.div className={`absolute inset-0 z-40 flex items-end ${present ? '' : 'pointer-events-none'}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
      <div className="absolute inset-0 bg-ink/45" onClick={onClose} aria-hidden="true" />
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}
        className={`relative flex w-full flex-col rounded-t-sheet bg-cream shadow-lift outline-none ${tall ? 'h-[88%]' : 'max-h-[88%]'}`}>
        <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
          <h2 id={id} className="text-2xl">{title}</h2>
          <button type="button" aria-label="Close" onClick={() => { sound('tap'); onClose(); }} className="grid size-11 place-items-center rounded-2xl bg-ink/8"><Icon id="close" className="size-5" /></button>
        </div>
        <div className="scroll-soft min-h-0 flex-1 px-5 pb-5 pt-1">{children}</div>
        {footer && <div className="border-t-2 border-dashed border-ink/10 px-5 pb-5 pt-3">{footer}</div>}
      </motion.div>
    </motion.div>,
    document.getElementById('stage') ?? document.body,
  );
}

export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: readonly { id: T; label: string; badge?: number }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 rounded-pill bg-ink/8 p-1">
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={value === o.id} onClick={() => { sound('tap'); onChange(o.id); }}
          className={`relative min-h-10 flex-1 rounded-2xl px-1 font-display text-base max-[359px]:text-sm font-bold leading-none transition-colors ${value === o.id ? 'bg-white shadow-soft' : 'text-ink-soft'}`}>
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
  <div className="flex flex-col items-center gap-2 rounded-card border-2 border-dashed border-ink/15 bg-white/60 px-5 py-6 text-center">
    <Icon id={icon} className="size-12" /><h3 className="text-lg">{title}</h3><p className="max-w-64 text-[15px] text-ink-soft">{text}</p>{action}
  </div>
);
export const Presence = AnimatePresence;
