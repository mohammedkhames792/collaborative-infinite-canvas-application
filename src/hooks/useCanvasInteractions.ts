import { useCallback, useEffect, useRef, useState, type DragEvent, type MouseEvent, type PointerEvent as RPointerEvent, type RefObject } from 'react';
import type { CanvasElement, ToolType, Viewport } from '@/types';
import { useCanvasStore } from '@/stores/canvasStore';
import { useUiStore } from '@/stores/uiStore';
import { createElement, defaultSize, isLineType, isTextEditable, TOOL_TO_ELEMENT } from '@/lib/elements';
import { cancelViewportAnimation, zoomAt } from '@/lib/viewport';
import { insertImageFile } from '@/lib/canvasActions';
import { GRID, MAX_ZOOM, MIN_SIZE, MIN_ZOOM } from '@/constants';
import { aabb, centerOf, clamp, normRect, pointInBox, pointInRect, rectContains, rectsIntersect, rotateAround, snapTo, type Point, type Rect } from '@/utils/geometry';
import type { ConnectDraft } from '@/features/canvas/ConnectorLayer';

/** Shared mutable input flags (not React state: they must not trigger renders). */
export const inputState = { space: false };

type Gesture =
  | { kind: 'pan'; sx: number; sy: number; vp: Viewport }
  | { kind: 'pinch'; dist0: number; mid0: Point; vp0: Viewport }
  | { kind: 'move'; start: Point; sc: Point; origins: Map<string, Point>; primary: string; committed: boolean }
  | { kind: 'resize'; id: string; handle: string; orig: CanvasElement; start: Point; committed: boolean }
  | { kind: 'rotate'; id: string; center: Point; startAngle: number; origRot: number; committed: boolean }
  | { kind: 'marquee'; start: Point; base: string[] }
  | { kind: 'create'; id: string; tool: ToolType; origin: Point; sc: Point; moved: boolean }
  | { kind: 'connect'; fromId: string };

const CREATE_TOOLS: ToolType[] = ['sticky', 'text', 'rect', 'ellipse', 'diamond', 'triangle', 'arrow', 'line', 'frame'];

function hitElement(p: Point, exclude?: string): CanvasElement | null {
  const { elements, viewport } = useCanvasStore.getState();
  const pad = 4 / viewport.zoom;
  for (let i = elements.length - 1; i >= 0; i--) {
    const e = elements[i];
    if (e.type !== 'frame' && e.id !== exclude && pointInBox(p, e, pad)) return e;
  }
  for (let i = elements.length - 1; i >= 0; i--) {
    const e = elements[i];
    if (e.type === 'frame' && e.id !== exclude && pointInBox(p, e, pad)) return e;
  }
  return null;
}

export function useCanvasInteractions(containerRef: RefObject<HTMLDivElement | null>) {
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const [marquee, setMarquee] = useState<Rect | null>(null);
  const [draft, setDraft] = useState<ConnectDraft | null>(null);

  const toWorld = useCallback(
    (cx: number, cy: number): Point => {
      const r = containerRef.current!.getBoundingClientRect();
      const v = useCanvasStore.getState().viewport;
      return { x: (cx - r.left - v.x) / v.zoom, y: (cy - r.top - v.y) / v.zoom };
    },
    [containerRef],
  );

  /* ----- wheel zoom / pan ----- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('textarea')) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const p = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      const unit = e.deltaMode === 1 ? 16 : 1;
      const dy = clamp(e.deltaY * unit, -240, 240);
      const dx = e.deltaX * unit;
      const mode = useUiStore.getState().wheelMode;
      if (e.ctrlKey || e.metaKey) zoomAt(p, Math.exp(-dy * 0.01));
      else if (mode === 'zoom') zoomAt(p, Math.exp(-dy * 0.0015));
      else {
        cancelViewportAnimation();
        const v = useCanvasStore.getState().viewport;
        const swap = e.shiftKey && !dx;
        useCanvasStore.getState().setViewport({ ...v, x: v.x - (swap ? dy : dx), y: v.y - (swap ? 0 : dy) });
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [containerRef]);

  const startPinch = () => {
    const pts = [...pointers.current.values()];
    if (pts.length < 2) return;
    gesture.current = {
      kind: 'pinch',
      dist0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1,
      mid0: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
      vp0: { ...useCanvasStore.getState().viewport },
    };
    setMarquee(null);
    setDraft(null);
  };

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('textarea,input,[data-ui]')) return;
    if (e.button === 2) return;
    const cs = useCanvasStore.getState();
    const ui = useUiStore.getState();
    if (ui.contextMenu) ui.patch({ contextMenu: null });
    if (cs.editingId) (document.activeElement as HTMLElement | null)?.blur?.();
    cancelViewportAnimation();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) return startPinch();
    if (pointers.current.size > 2) return;

    const container = containerRef.current!;
    const world = toWorld(e.clientX, e.clientY);
    const capture = () => container.setPointerCapture(e.pointerId);
    const tool = ui.tool;
    const snapOn = ui.snap && !e.altKey;
    const beginPan = () => {
      gesture.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, vp: { ...cs.viewport } };
      capture();
    };

    if (e.button === 1 || tool === 'hand' || inputState.space) return beginPan();
    if (target.closest('[data-comment-id]')) return;

    // resize / rotate handles
    const handleEl = target.closest<HTMLElement>('[data-handle]');
    if (handleEl && cs.selectedIds.length === 1) {
      const orig = cs.elements.find((x) => x.id === cs.selectedIds[0]);
      if (!orig || orig.locked) return;
      const hid = handleEl.dataset.handle!;
      if (hid === 'rotate') {
        const center = centerOf(orig);
        gesture.current = { kind: 'rotate', id: orig.id, center, startAngle: (Math.atan2(world.y - center.y, world.x - center.x) * 180) / Math.PI, origRot: orig.rotation, committed: false };
      } else {
        gesture.current = { kind: 'resize', id: orig.id, handle: hid, orig: { ...orig }, start: world, committed: false };
      }
      capture();
      return;
    }

    // connector anchors
    const anchorEl = target.closest<HTMLElement>('[data-anchor]');
    if (anchorEl) {
      gesture.current = { kind: 'connect', fromId: anchorEl.dataset.anchor! };
      setDraft({ fromId: anchorEl.dataset.anchor!, x: world.x, y: world.y, hoverId: null });
      capture();
      return;
    }

    const connNode = target.closest<HTMLElement>('[data-conn-id]');
    if (connNode && (tool === 'select' || tool === 'connector')) {
      cs.selectConnector(connNode.dataset.connId!);
      return;
    }

    const node = target.closest<HTMLElement>('[data-el-id]');

    if (tool === 'select') {
      if (node) {
        const id = node.dataset.elId!;
        if (e.shiftKey) {
          cs.toggleSelect(id);
          if (!useCanvasStore.getState().selectedIds.includes(id)) return;
        } else if (!cs.selectedIds.includes(id)) cs.select([id]);
        else if (cs.selectedConnectorId) cs.selectConnector(null);
        const st = useCanvasStore.getState();
        const moving = new Set(st.selectedIds);
        st.elements.forEach((f) => {
          if (f.type !== 'frame' || !st.selectedIds.includes(f.id)) return;
          const fr = aabb(f);
          st.elements.forEach((c) => {
            if (c.id !== f.id && pointInRect(centerOf(aabb(c)), fr) && !(c.type === 'frame' && c.w * c.h >= f.w * f.h)) moving.add(c.id);
          });
        });
        const origins = new Map<string, Point>();
        st.elements.forEach((el) => {
          if (moving.has(el.id) && !el.locked) origins.set(el.id, { x: el.x, y: el.y });
        });
        gesture.current = { kind: 'move', start: world, sc: { x: e.clientX, y: e.clientY }, origins, primary: origins.has(id) ? id : (origins.keys().next().value ?? id), committed: false };
        capture();
        return;
      }
      if (e.pointerType === 'touch') {
        if (!e.shiftKey) cs.select([]);
        return beginPan();
      }
      if (!e.shiftKey) cs.select([]);
      gesture.current = { kind: 'marquee', start: world, base: e.shiftKey ? cs.selectedIds : [] };
      capture();
      return;
    }

    if (tool === 'connector') {
      if (node) {
        gesture.current = { kind: 'connect', fromId: node.dataset.elId! };
        setDraft({ fromId: node.dataset.elId!, x: world.x, y: world.y, hoverId: null });
        capture();
      } else if (e.pointerType === 'touch') beginPan();
      return;
    }

    if (tool === 'comment') {
      const el = node ? cs.elements.find((x) => x.id === node.dataset.elId) : undefined;
      ui.patch({
        pendingComment: { x: world.x, y: world.y, elementId: el?.id, ox: el ? world.x - el.x : undefined, oy: el ? world.y - el.y : undefined },
        rightPanel: 'comments',
        activeCommentId: null,
        tool: 'select',
      });
      return;
    }

    if (CREATE_TOOLS.includes(tool)) {
      const type = TOOL_TO_ELEMENT[tool]!;
      const size = defaultSize(type);
      let cx = world.x;
      let cy = world.y;
      if (snapOn) {
        cx = snapTo(cx, GRID);
        cy = snapTo(cy, GRID);
      }
      const el = createElement(type, isLineType(type) ? { x: cx, y: cy - size.h / 2 } : { x: cx - size.w / 2, y: cy - size.h / 2 });
      cs.addElement(el);
      gesture.current = { kind: 'create', id: el.id, tool, origin: { x: cx, y: cy }, sc: { x: e.clientX, y: e.clientY }, moved: false };
      capture();
    }
  };

  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    const cs = useCanvasStore.getState();
    const ui = useUiStore.getState();

    if (g.kind === 'pinch') {
      const pts = [...pointers.current.values()];
      if (pts.length < 2) return;
      const rect = containerRef.current!.getBoundingClientRect();
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const zoom = clamp(g.vp0.zoom * (dist / g.dist0), MIN_ZOOM, MAX_ZOOM);
      const wx = (g.mid0.x - rect.left - g.vp0.x) / g.vp0.zoom;
      const wy = (g.mid0.y - rect.top - g.vp0.y) / g.vp0.zoom;
      cs.setViewport({ zoom, x: mid.x - rect.left - wx * zoom, y: mid.y - rect.top - wy * zoom });
      return;
    }

    const world = toWorld(e.clientX, e.clientY);
    const snapOn = ui.snap && !e.altKey;

    switch (g.kind) {
      case 'pan':
        cs.setViewport({ ...g.vp, x: g.vp.x + e.clientX - g.sx, y: g.vp.y + e.clientY - g.sy });
        break;
      case 'move': {
        if (!g.committed) {
          if (Math.hypot(e.clientX - g.sc.x, e.clientY - g.sc.y) < 3) return;
          if (!g.origins.size) return;
          cs.commit();
          g.committed = true;
        }
        let dx = world.x - g.start.x;
        let dy = world.y - g.start.y;
        const o = g.origins.get(g.primary);
        if (snapOn && o) {
          dx = snapTo(o.x + dx, GRID) - o.x;
          dy = snapTo(o.y + dy, GRID) - o.y;
        }
        const patches: Record<string, Partial<CanvasElement>> = {};
        g.origins.forEach((p, id) => (patches[id] = { x: p.x + dx, y: p.y + dy }));
        cs.patchElements(patches);
        break;
      }
      case 'resize': {
        if (!g.committed) {
          cs.commit();
          g.committed = true;
        }
        const { orig, handle } = g;
        const line = isLineType(orig.type);
        const hx = handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0;
        const hy = line ? 0 : handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0;
        const c0 = centerOf(orig);
        const dl = rotateAround({ x: world.x - g.start.x, y: world.y - g.start.y }, { x: 0, y: 0 }, -orig.rotation);
        const min = line ? 16 : MIN_SIZE;
        let nw = hx ? Math.max(min, orig.w + hx * dl.x) : orig.w;
        let nh = hy ? Math.max(min, orig.h + hy * dl.y) : orig.h;
        if (orig.type === 'image' && (hx || hy)) {
          const sx = nw / orig.w;
          const sy = nh / orig.h;
          const scale = hx && hy ? Math.max(sx, sy) : hx ? sx : sy;
          nw = orig.w * scale;
          nh = orig.h * scale;
        } else if (snapOn && !line) {
          if (hx) nw = Math.max(GRID, snapTo(nw, GRID));
          if (hy) nh = Math.max(GRID, snapTo(nh, GRID));
        }
        const shift = rotateAround({ x: (hx * (nw - orig.w)) / 2, y: (hy * (nh - orig.h)) / 2 }, { x: 0, y: 0 }, orig.rotation);
        cs.patchElements({ [g.id]: { x: c0.x + shift.x - nw / 2, y: c0.y + shift.y - nh / 2, w: nw, h: nh } });
        break;
      }
      case 'rotate': {
        if (!g.committed) {
          cs.commit();
          g.committed = true;
        }
        const ang = (Math.atan2(world.y - g.center.y, world.x - g.center.x) * 180) / Math.PI;
        let rot = g.origRot + (ang - g.startAngle);
        rot = ((rot % 360) + 360) % 360;
        if (e.shiftKey) rot = Math.round(rot / 15) * 15;
        else {
          const near = Math.round(rot / 45) * 45;
          if (Math.abs(rot - near) < 3) rot = near;
        }
        cs.patchElements({ [g.id]: { rotation: rot % 360 } });
        break;
      }
      case 'marquee': {
        const r = normRect(g.start, world);
        setMarquee(r);
        const hits = cs.elements.filter((el) => (el.type === 'frame' ? rectContains(r, aabb(el)) : rectsIntersect(r, aabb(el)))).map((el) => el.id);
        const next = [...new Set([...g.base, ...hits])];
        const cur = cs.selectedIds;
        if (next.length !== cur.length || next.some((id, i) => id !== cur[i])) cs.select(next);
        break;
      }
      case 'create': {
        const el = cs.elements.find((x) => x.id === g.id);
        if (!el) return;
        if (!g.moved) {
          if (Math.hypot(e.clientX - g.sc.x, e.clientY - g.sc.y) < 5) return;
          g.moved = true;
        }
        if (isLineType(el.type)) {
          let p = world;
          if (e.shiftKey) {
            const a = Math.round(Math.atan2(p.y - g.origin.y, p.x - g.origin.x) / (Math.PI / 12)) * (Math.PI / 12);
            const d = Math.hypot(p.x - g.origin.x, p.y - g.origin.y);
            p = { x: g.origin.x + Math.cos(a) * d, y: g.origin.y + Math.sin(a) * d };
          } else if (snapOn) p = { x: snapTo(p.x, GRID), y: snapTo(p.y, GRID) };
          const len = Math.max(Math.hypot(p.x - g.origin.x, p.y - g.origin.y), 8);
          const ang = (Math.atan2(p.y - g.origin.y, p.x - g.origin.x) * 180) / Math.PI;
          const mid = { x: (p.x + g.origin.x) / 2, y: (p.y + g.origin.y) / 2 };
          cs.patchElements({ [g.id]: { x: mid.x - len / 2, y: mid.y - el.h / 2, w: len, rotation: ang } });
        } else {
          const p = snapOn ? { x: snapTo(world.x, GRID), y: snapTo(world.y, GRID) } : world;
          const r = normRect(g.origin, p);
          cs.patchElements({ [g.id]: { x: r.x, y: r.y, w: Math.max(r.w, 1), h: Math.max(r.h, 1) } });
        }
        break;
      }
      case 'connect': {
        const hover = hitElement(world, g.fromId);
        setDraft({ fromId: g.fromId, x: world.x, y: world.y, hoverId: hover?.id ?? null });
        break;
      }
    }
  };

  const finish = (e: RPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g) return;
    if (g.kind === 'pinch') {
      if (pointers.current.size < 2) gesture.current = null;
      return;
    }
    const cs = useCanvasStore.getState();
    const ui = useUiStore.getState();
    if (g.kind === 'connect') {
      const hover = hitElement(toWorld(e.clientX, e.clientY), g.fromId);
      if (hover) cs.addConnector(g.fromId, hover.id);
      setDraft(null);
    }
    if (g.kind === 'create') {
      const el = cs.elements.find((x) => x.id === g.id);
      if (el && g.moved && !isLineType(el.type) && (el.w < MIN_SIZE || el.h < MIN_SIZE)) {
        cs.patchElements({ [g.id]: { w: Math.max(el.w, MIN_SIZE), h: Math.max(el.h, MIN_SIZE) } });
      }
      cs.select([g.id]);
      ui.patch({ tool: 'select' });
      if (el && (el.type === 'sticky' || el.type === 'text')) setTimeout(() => useCanvasStore.getState().setEditing(g.id), 0);
    }
    if (g.kind === 'marquee') setMarquee(null);
    gesture.current = null;
    try {
      containerRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  };

  const onDoubleClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('textarea,input,[data-ui],[data-comment-id],[data-conn-id],[data-handle],[data-anchor]')) return;
    const cs = useCanvasStore.getState();
    const node = target.closest<HTMLElement>('[data-el-id]');
    if (node) {
      const el = cs.elements.find((x) => x.id === node.dataset.elId);
      if (el && isTextEditable(el.type) && !el.locked) {
        cs.select([el.id]);
        cs.setEditing(el.id);
      }
      return;
    }
    if (useUiStore.getState().tool !== 'select') return;
    const w = toWorld(e.clientX, e.clientY);
    const size = defaultSize('sticky');
    const el = createElement('sticky', { x: snapTo(w.x - size.w / 2, GRID), y: snapTo(w.y - size.h / 2, GRID) });
    cs.addElement(el, { edit: true });
  };

  const onContextMenu = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    if ((e.target as HTMLElement).closest('[data-ui]')) return;
    const cs = useCanvasStore.getState();
    const w = toWorld(e.clientX, e.clientY);
    const node = (e.target as HTMLElement).closest<HTMLElement>('[data-el-id]');
    const id = node?.dataset.elId ?? null;
    if (id && !cs.selectedIds.includes(id)) cs.select([id]);
    if (!id) cs.select([]);
    useUiStore.getState().patch({ contextMenu: { x: e.clientX, y: e.clientY, wx: w.x, wy: w.y, elementId: id } });
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes('Files')) e.preventDefault();
  };
  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    const w = toWorld(e.clientX, e.clientY);
    files.forEach((f, i) => insertImageFile(f, { x: w.x + i * 40, y: w.y + i * 40 }));
  };

  return {
    marquee,
    draft,
    handlers: { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish, onDoubleClick, onContextMenu, onDragOver, onDrop },
  };
}
