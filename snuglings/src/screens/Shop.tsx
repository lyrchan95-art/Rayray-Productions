import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { AssetImage, Icon } from '../components/AssetImage';
import { CompanionSprite } from '../components/CompanionSprite';
import { Button, Sheet, Tabs } from '../components/ui';
import { SPECIES } from '../data/companions';
import { DECOR, type Decor } from '../data/decor';
import { ITEM_LIST } from '../data/items';
import { ZONE_BY_ID } from '../data/zones';
import { useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { dayKey } from '../systems/daily';
import { hashString } from '../systems/rng';
import { MAX_STACK, topLevel } from '../systems/save';
import { sound } from '../systems/sound';
import type { Item, SpeciesId } from '../types';

type Shelf = 'orb' | 'food' | 'healing' | 'care' | 'room';
const SHELVES: { id: Shelf; label: string }[] = [{ id: 'orb', label: 'Orbs' }, { id: 'food', label: 'Food' }, { id: 'healing', label: 'Battle' }, { id: 'care', label: 'Toys' }, { id: 'room', label: 'Room' }];
const LINES = ['is minding the shop. It has priced everything by smell.', 'is minding the shop and has eaten only two of the samples.', 'is minding the shop. The apron is on backwards, proudly.', 'is minding the shop and will gift-wrap anything, including itself.'];

export function Shop() {
  const g = useGame();
  const ui = useUi();
  const [shelf, setShelf] = useState<Shelf>('orb');
  const [item, setItem] = useState<Item | null>(null);
  const [piece, setPiece] = useState<Decor | null>(null);
  const [count, setCount] = useState(1);
  const seed = hashString(`shop-${dayKey(Date.now())}`);
  const met = (Object.keys(g.book) as SpeciesId[]).sort();
  const keeper = met[seed % Math.max(1, met.length)] ?? 'petalit';
  const onShelf = ITEM_LIST.filter((i) => i.type === shelf || (shelf === 'healing' && i.type === 'battle'));
  const buy = (currency: 'coins' | 'gems') => {
    if (!item) return;
    const r = g.buy(item.id, currency, item.permanent ? 1 : count);
    if (!r.ok) { ui.toast(r.reason, 'oops'); return; }
    sound('coin'); ui.toast(`${item.permanent ? '' : `${count} `}${item.name}${count > 1 && !item.permanent ? 's' : ''} in your bag.`, 'good'); setItem(null);
  };
  const owned = item ? g.inventory[item.id] ?? 0 : 0;
  const n = item?.permanent ? 1 : count;
  return (
    <div className="quilt scroll-soft min-h-0 flex-1 px-4 pb-6 pt-4">
      <header className="flex items-center justify-between gap-3"><h1 className="text-[28px]">Corner shop</h1><div className="flex h-11 items-center gap-3 rounded-2xl bg-white px-3 font-display text-lg font-bold shadow-soft"><span className="flex items-center gap-1"><Icon id="coin" alt="Coins" />{g.coins}</span><span className="flex items-center gap-1"><Icon id="gem" alt="Gems" />{g.gems}</span></div></header>
      <div className="mt-3 flex items-center gap-3 overflow-hidden rounded-card bg-lavender-soft pl-3 pr-4"><CompanionSprite speciesId={keeper} idle className="-mb-2 w-24 shrink-0" /><p className="py-3 text-[15px] font-bold">{SPECIES[keeper].name} {LINES[seed % LINES.length]}</p></div>
      <div className="mt-3"><Tabs label="Shelves" value={shelf} onChange={setShelf} options={SHELVES} /></div>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {shelf === 'room' && DECOR.map((d) => { const mine = g.decor.includes(d.id); const shut = topLevel(g) < ZONE_BY_ID[d.zoneId].unlockLevel; return (
          <li key={d.id}><button type="button" onClick={() => { if (shut) { ui.toast(`Arrives when ${ZONE_BY_ID[d.zoneId].name} opens at Lv ${ZONE_BY_ID[d.zoneId].unlockLevel}.`); return; } sound('tap'); setPiece(d); }} className="press relative flex h-full w-full flex-col items-center rounded-card bg-white p-3 text-center">
            <AssetImage kind="home" id={d.id} className="size-26" style={shut ? { filter: 'brightness(0) opacity(.22)' } : undefined} eager /><b className="font-display text-lg leading-tight">{shut ? 'Not yet' : d.name}</b><span className="mb-2 mt-0.5 text-[13px] font-semibold leading-tight text-ink-soft">{shut ? `Something from ${ZONE_BY_ID[d.zoneId].era.replace('The', 'the')}` : d.description}</span>
            <span className="mt-auto flex min-h-8 items-center gap-1 rounded-full bg-gold-soft px-3 text-[15px] font-extrabold">{mine ? <><Icon id="check" className="size-5" />At home</> : shut ? <><Icon id="lock" className="size-5" />Lv {ZONE_BY_ID[d.zoneId].unlockLevel}</> : <><Icon id="coin" className="size-5" />{d.priceCoins}</>}</span></button></li>); })}
        {onShelf.map((i) => { const have = g.inventory[i.id] ?? 0; const mine = i.permanent && have > 0; return (
          <li key={i.id}><button type="button" onClick={() => { sound('tap'); setItem(i); setCount(1); }} className="press relative flex h-full w-full flex-col items-center rounded-card bg-white p-3 text-center">
            <AssetImage kind="items" id={i.assetId} className="size-22" eager /><b className="font-display text-lg leading-tight">{i.name}</b><span className="mb-2 mt-0.5 text-[13px] font-semibold leading-tight text-ink-soft">{i.description}</span>
            <span className="mt-auto flex min-h-8 items-center gap-2 rounded-full bg-gold-soft px-3 text-[15px] font-extrabold">{mine ? <><Icon id="check" className="size-5" />Yours</> : <>{i.priceCoins !== null && <span className="flex items-center gap-1"><Icon id="coin" className="size-5" />{i.priceCoins}</span>}{i.priceCoins !== null && i.priceGems !== null && <span className="font-bold">or</span>}{i.priceGems !== null && <span className="flex items-center gap-1"><Icon id="gem" className="size-5" />{i.priceGems}</span>}</>}</span>
            {have > 0 && !i.permanent && <span className="absolute right-2 top-2 grid h-7 min-w-7 place-items-center rounded-full bg-lavender-soft px-1.5 text-sm font-extrabold">{have}</span>}</button></li>); })}
      </ul>
      <AnimatePresence>{piece && <Sheet key="room" title={piece.name} onClose={() => setPiece(null)}>
        <div className="flex flex-col items-center gap-3 text-center">
          <motion.div initial={{ scale: 0.7 }} animate={{ scale: 1 }}><AssetImage kind="home" id={piece.id} className="size-44" eager /></motion.div><p className="font-semibold">{piece.description}</p>
          {g.decor.includes(piece.id) ? <p className="rounded-card bg-mint-soft px-4 py-3 font-bold">It is in your room. Tap it there.</p> : <>
            <Button tone="coral" big quiet icon="coin" className="w-full" aria-disabled={g.coins < piece.priceCoins} onClick={() => { const r = g.buyDecor(piece.id); if (!r.ok) { ui.toast(r.reason, 'oops'); return; } sound('levelup'); setPiece(null); ui.setTab('home'); ui.toast(`The ${piece.name} looks right at home.`, 'good'); }}>Bring it home for {piece.priceCoins}</Button>
            {g.coins < piece.priceCoins && <p className="text-sm font-bold">You have {g.coins}. Battles, presents and goals all bring in more.</p>}</>}
        </div></Sheet>}</AnimatePresence>
      <AnimatePresence>{item && <Sheet key="buy" title={item.name} onClose={() => setItem(null)}>
        <div className="flex flex-col items-center gap-3 text-center">
          <motion.div initial={{ scale: 0.7 }} animate={{ scale: 1 }}><AssetImage kind="items" id={item.assetId} className="size-36" eager /></motion.div><p className="font-semibold">{item.description}</p>
          {item.permanent && owned > 0 ? <p className="rounded-card bg-mint-soft px-4 py-3 font-bold">Already yours. It never wears out.</p> : <>
            {!item.permanent && <div className="flex items-center gap-4"><Button aria-label="One fewer" disabled={count <= 1} onClick={() => setCount(count - 1)} className="size-12 text-2xl">-</Button><span className="min-w-12 font-display text-3xl font-bold" aria-live="polite">{count}</span><Button aria-label="One more" disabled={count >= 20 || owned + count >= MAX_STACK} onClick={() => setCount(count + 1)} className="size-12 text-2xl">+</Button></div>}
            {item.id === 'pocket-hourglass' && owned > 0 && <Button tone="lavender" className="w-full" onClick={() => { const r = g.useHourglass(); if (r.ok) { sound('levelup'); ui.toast('The whole party feels brand new.', 'good'); setItem(null); } }}>Use one now ({owned} in bag)</Button>}
            {item.priceCoins !== null && <Button tone="coral" big quiet icon="coin" className="w-full" aria-disabled={g.coins < item.priceCoins * n} onClick={() => buy('coins')}>Buy for {item.priceCoins * n}</Button>}
            {item.priceGems !== null && <Button tone={item.priceCoins === null ? 'coral' : 'sky'} big quiet icon="gem" className="w-full" aria-disabled={g.gems < item.priceGems * n} onClick={() => buy('gems')}>Buy for {item.priceGems * n}</Button>}
            {(item.priceCoins ?? Infinity) * n > g.coins && (item.priceGems ?? Infinity) * n > g.gems && <p className="text-sm font-bold">Battles, daily presents and small goals all bring in more.</p>}</>}
        </div></Sheet>}</AnimatePresence>
    </div>
  );
}
