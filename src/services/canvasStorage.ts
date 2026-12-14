import type { CanvasData } from '@/types';
import { MAX_ZOOM, MIN_ZOOM, STORAGE_KEYS } from '@/constants';
import { storedCanvasSchema } from '@/lib/schemas';
import { clamp } from '@/utils/geometry';
import { readRaw, removeKey, writeJson } from '@/lib/storage';

export const emptyCanvasData = (): CanvasData => ({ v: 1, elements: [], connectors: [], comments: [], viewport: null });

/** Loads canvas data. Corrupted payloads are backed up (never silently overwritten). */
export function loadCanvasData(id: string): { data: CanvasData; corrupt: boolean } {
  const key = STORAGE_KEYS.canvas(id);
  const raw = readRaw(key);
  if (!raw) return { data: emptyCanvasData(), corrupt: false };
  try {
    const parsed = JSON.parse(raw) as Partial<CanvasData>;
    const validation = storedCanvasSchema.safeParse({ data: parsed });
    if (!parsed || !validation.success) throw new Error('invalid');
    return {
      corrupt: false,
      data: {
        v: 1,
        elements: parsed.elements ?? [],
        connectors: Array.isArray(parsed.connectors) ? parsed.connectors : [],
        comments: Array.isArray(parsed.comments) ? parsed.comments : [],
        viewport: parsed.viewport
          ? { x: clamp(parsed.viewport.x, -5_000_000, 5_000_000), y: clamp(parsed.viewport.y, -5_000_000, 5_000_000), zoom: clamp(parsed.viewport.zoom, MIN_ZOOM, MAX_ZOOM) }
          : null,
      },
    };
  } catch {
    try {
      localStorage.setItem(`${key}:corrupt-backup`, raw);
    } catch {
      /* ignore */
    }
    return { data: emptyCanvasData(), corrupt: true };
  }
}

export const saveCanvasData = (id: string, data: CanvasData) => writeJson(STORAGE_KEYS.canvas(id), data);
export const deleteCanvasData = (id: string) => removeKey(STORAGE_KEYS.canvas(id));

/** Debounced writer used by the canvas store. */
let timer: ReturnType<typeof setTimeout> | null = null;
let pending: (() => void) | null = null;
export function scheduleSave(fn: () => void, wait = 450) {
  pending = fn;
  if (timer) clearTimeout(timer);
  timer = setTimeout(flushSave, wait);
}
export function flushSave() {
  if (timer) clearTimeout(timer);
  timer = null;
  const fn = pending;
  pending = null;
  fn?.();
}
