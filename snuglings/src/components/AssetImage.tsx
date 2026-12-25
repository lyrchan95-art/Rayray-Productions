import { useState } from 'react';
import { assetUrl } from '../assets';
import type { UiIconId } from '../data/ui';
import type { AssetKind } from '../types';

interface Props { kind: AssetKind; id: string; alt?: string; className?: string; style?: React.CSSProperties; shiny?: boolean; eager?: boolean }

/** The only place art is drawn. Missing or broken files become a friendly card, never a broken image. */
export function AssetImage({ kind, id, alt = '', className = '', style, shiny = false, eager = false }: Props) {
  const url = assetUrl(kind, id);
  const [broken, setBroken] = useState<string | null>(null);
  if (!url || broken === url) {
    return (
      <span role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} style={style} className={`inline-flex flex-col items-center justify-center gap-1 overflow-hidden rounded-card bg-lavender-soft p-1 text-center ${className}`}>
        <svg viewBox="0 0 96 96" className={kind === 'ui' ? 'w-full' : 'w-1/2 max-w-16'} aria-hidden="true"><g fill="#B8A9E8" stroke="none"><path d="M48 44C62 44 74 62 70 72C66 82 56 76 48 76C40 76 30 82 26 72C22 62 34 44 48 44Z" /><ellipse cx="20" cy="44" rx="8" ry="10" /><ellipse cx="36" cy="26" rx="8" ry="11" /><ellipse cx="60" cy="26" rx="8" ry="11" /><ellipse cx="76" cy="44" rx="8" ry="10" /></g></svg>
        {kind !== 'ui' && <span className="max-w-full truncate text-[13px] font-bold">{id.replaceAll('-', ' ')}</span>}
      </span>
    );
  }
  return <img src={url} alt={alt} draggable={false} loading={eager ? 'eager' : 'lazy'} onError={() => setBroken(url)} className={className} style={shiny ? { ...style, filter: 'hue-rotate(45deg) saturate(1.4)' } : style} />;
}

/** Line icons take the colour of the text around them. Picture icons are drawn as they are. */
const LINE: readonly UiIconId[] = ['home', 'map', 'party', 'collection', 'shop', 'close', 'back', 'plus', 'check', 'gear', 'sound-on', 'sound-off', 'evolution-arrow', 'drill', 'bout', 'guard', 'dash', 'still'];
export function Icon({ id, className = '', alt = '' }: { id: UiIconId; className?: string; alt?: string }) {
  const cls = `shrink-0 ${/(^|\s)size-/.test(className) ? '' : 'size-6'} ${className}`;
  const url = assetUrl('ui', id);
  if (!url || !LINE.includes(id) || !/\.svg|image\/svg/.test(url)) return <AssetImage kind="ui" id={id} alt={alt} className={cls} eager />;
  const mask = `url("${url}") center / contain no-repeat`;
  return <span role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={`inline-block bg-current ${cls}`} style={{ mask, WebkitMask: mask }} />;
}
/** A small tick on a mint disc. */
export const Tick = ({ alt = '', className = 'size-5' }: { alt?: string; className?: string }) => <span role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={`grid shrink-0 place-items-center rounded-full bg-mint-deep p-0.5 text-white ring-2 ring-white ${className}`}><Icon id="check" className="size-full" /></span>;
