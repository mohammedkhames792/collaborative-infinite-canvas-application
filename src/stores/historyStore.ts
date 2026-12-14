import { create } from 'zustand';
import type { CanvasElement, Connector } from '@/types';

export interface HistorySnapshot {
  elements: CanvasElement[];
  connectors: Connector[];
}

const LIMIT = 100;

interface HistoryState {
  past: HistorySnapshot[];
  future: HistorySnapshot[];
  lastKey: string | null;
  lastAt: number;
  push: (snap: HistorySnapshot, key?: string) => void;
  popUndo: (current: HistorySnapshot) => HistorySnapshot | null;
  popRedo: (current: HistorySnapshot) => HistorySnapshot | null;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],
  lastKey: null,
  lastAt: 0,
  push(snap, key) {
    const { lastKey, lastAt } = get();
    const now = Date.now();
    // coalesce rapid edits sharing a key (e.g. dragging a colour picker)
    if (key && key === lastKey && now - lastAt < 900) {
      set({ lastAt: now });
      return;
    }
    set((s) => ({ past: [...s.past.slice(-(LIMIT - 1)), snap], future: [], lastKey: key ?? null, lastAt: now }));
  },
  popUndo(current) {
    const { past } = get();
    if (!past.length) return null;
    const prev = past[past.length - 1];
    set((s) => ({ past: s.past.slice(0, -1), future: [...s.future, current], lastKey: null }));
    return prev;
  },
  popRedo(current) {
    const { future } = get();
    if (!future.length) return null;
    const next = future[future.length - 1];
    set((s) => ({ future: s.future.slice(0, -1), past: [...s.past, current], lastKey: null }));
    return next;
  },
  clear: () => set({ past: [], future: [], lastKey: null }),
}));
