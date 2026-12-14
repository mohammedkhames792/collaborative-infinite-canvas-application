import { useCanvasStore } from '@/stores/canvasStore';
import { MAX_ZOOM, MIN_ZOOM } from '@/constants';
import { aabb, clamp, unionRects, type Point, type Rect } from '@/utils/geometry';
import type { Viewport } from '@/types';

let raf = 0;
export const cancelViewportAnimation = () => cancelAnimationFrame(raf);

const set = (v: Viewport) => useCanvasStore.getState().setViewport(v);

export function animateViewport(target: Viewport, duration = 240) {
  cancelAnimationFrame(raf);
  const from = useCanvasStore.getState().viewport;
  if (duration <= 0) return set(target);
  const t0 = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / duration);
    const e = 1 - Math.pow(1 - t, 3);
    set({
      x: from.x + (target.x - from.x) * e,
      y: from.y + (target.y - from.y) * e,
      zoom: from.zoom * Math.pow(target.zoom / from.zoom, e),
    });
    if (t < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

/** Zoom keeping the given screen point (relative to the canvas container) fixed. */
export function zoomAt(p: Point, factor: number, animate = false) {
  const v = useCanvasStore.getState().viewport;
  const zoom = clamp(v.zoom * factor, MIN_ZOOM, MAX_ZOOM);
  const wx = (p.x - v.x) / v.zoom;
  const wy = (p.y - v.y) / v.zoom;
  const target = { x: p.x - wx * zoom, y: p.y - wy * zoom, zoom };
  if (animate) animateViewport(target, 180);
  else {
    cancelViewportAnimation();
    set(target);
  }
}

export function zoomStep(dir: 1 | -1) {
  const { viewSize } = useCanvasStore.getState();
  zoomAt({ x: viewSize.w / 2, y: viewSize.h / 2 }, dir > 0 ? 1.25 : 0.8, true);
}

export function resetZoom() {
  const { viewSize, viewport } = useCanvasStore.getState();
  zoomAt({ x: viewSize.w / 2, y: viewSize.h / 2 }, 1 / viewport.zoom, true);
}

export function viewportToWorldRect(): Rect {
  const { viewport: v, viewSize } = useCanvasStore.getState();
  return { x: -v.x / v.zoom, y: -v.y / v.zoom, w: viewSize.w / v.zoom, h: viewSize.h / v.zoom };
}

export function viewCenterWorld(): Point {
  const r = viewportToWorldRect();
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function centerOnRect(r: Rect, opts: { animate?: boolean; padding?: number; maxZoom?: number; keepZoom?: boolean } = {}) {
  const { viewSize, viewport } = useCanvasStore.getState();
  if (!viewSize.w) return;
  const pad = opts.padding ?? 80;
  const zoom = opts.keepZoom
    ? viewport.zoom
    : clamp(Math.min((viewSize.w - pad * 2) / Math.max(r.w, 1), (viewSize.h - pad * 2) / Math.max(r.h, 1)), MIN_ZOOM, opts.maxZoom ?? 1.2);
  const target = { zoom, x: viewSize.w / 2 - (r.x + r.w / 2) * zoom, y: viewSize.h / 2 - (r.y + r.h / 2) * zoom };
  if (opts.animate === false) {
    cancelViewportAnimation();
    set(target);
  } else animateViewport(target, 320);
}

export function fitToContent(opts: { ids?: string[]; animate?: boolean } = {}) {
  const { elements } = useCanvasStore.getState();
  const list = opts.ids ? elements.filter((e) => opts.ids!.includes(e.id)) : elements;
  const bounds = unionRects(list.map(aabb));
  if (!bounds) {
    const { viewSize } = useCanvasStore.getState();
    const t = { x: viewSize.w / 2, y: viewSize.h / 2, zoom: 1 };
    if (opts.animate === false) set(t);
    else animateViewport(t);
    return;
  }
  centerOnRect(bounds, { animate: opts.animate });
}
