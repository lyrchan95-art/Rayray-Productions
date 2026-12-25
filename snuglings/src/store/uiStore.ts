import { create } from 'zustand';
import type { ItemId, SpeciesId, ZoneId } from '../types';
import { sound } from '../systems/sound';
import { isNapping } from '../systems/care';
import { useGame } from './gameStore';

export type Tab = 'home' | 'map' | 'party' | 'book' | 'shop';
export interface Encounter { id: number; zoneId: ZoneId; speciesId: SpeciesId; level: number; shiny: boolean }
export interface Toast { id: number; text: string; tone: 'info' | 'good' | 'oops' }
export type Overlay =
  | { kind: 'journal' } | { kind: 'settings' } | { kind: 'clock' }
  | { kind: 'companion'; uid: string }
  | { kind: 'sleepy'; zoneId: ZoneId; reason: string }
  | { kind: 'find'; zoneId: ZoneId; item: ItemId; count: number };

interface UiState {
  tab: Tab;
  zone: ZoneId | null;
  encounter: Encounter | null;
  overlay: Overlay | null;
  evolving: string | null;
  toasts: Toast[];
  /** open sheets; the screen behind them is inert while this is above zero */
  dialogs: number;
  setTab: (t: Tab) => void;
  setZone: (z: ZoneId) => void;
  open: (o: Overlay) => void;
  close: () => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  explore: (zone: ZoneId) => void;
  restThenExplore: (zone: ZoneId) => void;
  leaveBattle: (tab: Tab) => void;
  startEvolution: (uid: string) => void;
  endEvolution: () => void;
}

let nextId = 1;
export const useUi = create<UiState>()((set, get) => ({
  tab: 'home', zone: null, encounter: null, overlay: null, evolving: null, toasts: [], dialogs: 0,
  setTab: (tab) => { sound('tap'); set({ tab, overlay: null }); },
  setZone: (zone) => set({ zone }),
  open: (overlay) => { sound('tap'); set({ overlay }); },
  close: () => set({ overlay: null }),
  toast: (text, tone = 'info') => {
    const id = nextId++;
    set({ toasts: [...get().toasts.filter((t) => t.text !== text).slice(-1), { id, text, tone }] });
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 2600);
  },
  explore: (zoneId) => {
    const r = useGame.getState().explore(zoneId);
    if (!r.ok) {
      const g = useGame.getState();
      const tired = g.party.every((u) => { const c = g.companions[u]; return !c || isNapping(c); }) || r.reason.includes('sleepy');
      if (tired) set({ overlay: { kind: 'sleepy', zoneId, reason: r.reason }, encounter: null });
      else get().toast(r.reason, 'oops');
      return;
    }
    const f = r.result;
    if (f.kind === 'find') { sound('coin'); set({ encounter: null, tab: 'map', overlay: { kind: 'find', zoneId, item: f.item, count: f.count } }); return; }
    sound('success');
    useGame.getState().markSeen(f.speciesId);
    set({ overlay: null, encounter: { id: nextId++, zoneId, speciesId: f.speciesId, level: f.level, shiny: f.shiny } });
  },
  restThenExplore: (zoneId) => { useGame.getState().restParty(); get().explore(zoneId); },
  leaveBattle: (tab) => set({ encounter: null, tab, overlay: null }),
  startEvolution: (uid) => set({ evolving: uid, overlay: null }),
  endEvolution: () => set({ evolving: null }),
}));
