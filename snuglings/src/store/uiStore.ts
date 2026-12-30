import { create } from 'zustand';
import { PASSING_LINES, PASSING_TALK, RIVALS, type Foe, type Talk } from '../data/rivals';
import { ZONE_BY_ID } from '../data/zones';
import { openFoe } from '../systems/encounter';
import { pick } from '../systems/rng';
import type { ItemId, SpeciesId, ZoneId } from '../types';
import { sound } from '../systems/sound';
import { isNapping } from '../systems/care';
import { useGame } from './gameStore';

export type Tab = 'home' | 'map' | 'fight' | 'party' | 'book' | 'shop';
export interface Encounter { id: number; zoneId: ZoneId; speciesId: SpeciesId; level: number; shiny: boolean }
/** Someone is waiting on the other side of the ring. */
export interface Bout { id: number; zoneId: ZoneId; /** null for an open bout */ rung: number | null; name: string; title: string; line: string; team: readonly Foe[]; talk: Talk; /** what they say once beaten */ beaten: string | null }
/** What to do once everyone has rested. */
export type NextUp = { kind: 'explore'; zoneId: ZoneId } | { kind: 'fight'; zoneId: ZoneId; rung: number | null };
export interface Toast { id: number; text: string; tone: 'info' | 'good' | 'oops' }
export type Overlay =
  | { kind: 'journal' } | { kind: 'settings' } | { kind: 'clock' }
  | { kind: 'companion'; uid: string }
  | { kind: 'sleepy'; next: NextUp; reason: string }
  | { kind: 'find'; zoneId: ZoneId; item: ItemId; count: number };

interface UiState {
  tab: Tab;
  zone: ZoneId | null;
  /** a wild companion you are meeting */
  encounter: Encounter | null;
  /** a bout in the ring */
  bout: Bout | null;
  overlay: Overlay | null;
  evolving: string | null;
  /** the companion you are combining with another of its kind */
  combining: string | null;
  /** the overlay to go back to afterwards, when it started from a profile */
  after: Overlay | null;
  toasts: Toast[];
  /** open sheets; the screen behind them is inert while this is above zero */
  dialogs: number;
  setTab: (t: Tab) => void;
  setZone: (z: ZoneId) => void;
  open: (o: Overlay) => void;
  close: () => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  explore: (zone: ZoneId) => void;
  fight: (zone: ZoneId, rung: number | null) => void;
  restThen: (next: NextUp) => void;
  /** ends a meeting or a bout and goes to a tab */
  leave: (tab: Tab) => void;
  startEvolution: (uid: string) => void;
  endEvolution: () => void;
  startCombine: (uid: string) => void;
}

let nextId = 1;
export const useUi = create<UiState>()((set, get) => ({
  tab: 'home', zone: null, encounter: null, bout: null, overlay: null, evolving: null, combining: null, after: null, toasts: [], dialogs: 0,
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
      if (tired) set({ overlay: { kind: 'sleepy', next: { kind: 'explore', zoneId }, reason: r.reason }, encounter: null });
      else get().toast(r.reason, 'oops');
      return;
    }
    const f = r.result;
    if (f.kind === 'find') { sound('coin'); set({ encounter: null, tab: 'map', overlay: { kind: 'find', zoneId, item: f.item, count: f.count } }); return; }
    sound('success');
    useGame.getState().markSeen(f.speciesId);
    set({ overlay: null, encounter: { id: nextId++, zoneId, speciesId: f.speciesId, level: f.level, shiny: f.shiny } });
  },
  fight: (zoneId, rung) => {
    const g = useGame.getState();
    const lead = g.party.map((u) => g.companions[u]).find((c) => c !== undefined && !isNapping(c));
    if (!lead) { set({ bout: null, overlay: { kind: 'sleepy', next: { kind: 'fight', zoneId, rung }, reason: 'Nobody is awake to fight.' } }); return; }
    const rival = rung === null ? null : RIVALS[zoneId][rung];
    const id = nextId++;
    sound('success');
    if (rival) set({ overlay: null, bout: { id, zoneId, rung, name: rival.name, title: rival.title, line: rival.line, team: rival.team, talk: rival.talk, beaten: rival.beaten } });
    else set({ overlay: null, bout: { id, zoneId, rung: null, name: 'Passing keeper', title: 'Open bout', line: pick(Math.random, PASSING_LINES), talk: pick(Math.random, PASSING_TALK), beaten: null, team: [openFoe(ZONE_BY_ID[zoneId], lead.level, Math.random)] } });
  },
  restThen: (next) => { useGame.getState().restParty(); if (next.kind === 'explore') get().explore(next.zoneId); else get().fight(next.zoneId, next.rung); },
  leave: (tab) => set({ encounter: null, bout: null, tab, overlay: null }),
  startEvolution: (uid) => set((s) => ({ evolving: uid, after: s.overlay?.kind === 'companion' ? s.overlay : null, overlay: null })),
  endEvolution: () => set((s) => ({ evolving: null, combining: null, overlay: s.after, after: null })),
  startCombine: (uid) => { sound('tap'); set((s) => ({ combining: uid, after: s.overlay?.kind === 'companion' ? s.overlay : null, overlay: null })); },
}));
