import { useMemo, useRef } from 'react';
import { useCanvasStore } from '@/stores/canvasStore';
import { useUiStore } from '@/stores/uiStore';
import { cancelViewportAnimation } from '@/lib/viewport';
import { aabb, unionRects, type Rect } from '@/utils/geometry';

const W = 190;
const H = 120;

export function Minimap() {
  const show = useUiStore((s) => s.showMinimap);
  const panelOpen = useUiStore((s) => s.rightPanel !== null);
  const elements = useCanvasStore((s) => s.elements);
  const viewport = useCanvasStore((s) => s.viewport);
  const viewSize = useCanvasStore((s) => s.viewSize);
  const dragging = useRef(false);

  const vr: Rect = useMemo(() => ({ x: -viewport.x / viewport.zoom, y: -viewport.y / viewport.zoom, w: viewSize.w / viewport.zoom, h: viewSize.h / viewport.zoom }), [viewport, viewSize]);
  const content = useMemo(() => unionRects(elements.map(aabb)), [elements]);

  const geo = useMemo(() => {
    const b = unionRects(content ? [content, vr] : [vr])!;
    const pad = Math.max(b.w, b.h, 100) * 0.08;
    const bx = b.x - pad;
    const by = b.y - pad;
    const bw = Math.max(b.w + pad * 2, 1);
    const bh = Math.max(b.h + pad * 2, 1);
    const scale = Math.min(W / bw, H / bh);
    return { bx, by, scale, ox: (W - bw * scale) / 2, oy: (H - bh * scale) / 2 };
  }, [content, vr]);

  if (!show) return null;

  const toWorld = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left - geo.ox) / geo.scale + geo.bx, y: (e.clientY - r.top - geo.oy) / geo.scale + geo.by };
  };
  const moveTo = (e: React.PointerEvent<SVGSVGElement>) => {
    cancelViewportAnimation();
    const p = toWorld(e);
    const v = useCanvasStore.getState().viewport;
    const s = useCanvasStore.getState().viewSize;
    useCanvasStore.getState().setViewport({ zoom: v.zoom, x: s.w / 2 - p.x * v.zoom, y: s.h / 2 - p.y * v.zoom });
  };
  const m = (r: Rect) => ({ x: (r.x - geo.bx) * geo.scale + geo.ox, y: (r.y - geo.by) * geo.scale + geo.oy, w: Math.max(r.w * geo.scale, 1.5), h: Math.max(r.h * geo.scale, 1.5) });
  const vm = m(vr);

  return (
    <div data-ui className={`float absolute bottom-3 z-10 hidden overflow-hidden rounded-xl md:block ${panelOpen ? 'right-[364px]' : 'right-3'}`} style={{ width: W, height: H }}>
      <svg
        width={W}
        height={H}
        className="cursor-pointer touch-none bg-app/60"
        role="img"
        aria-label="Minimap"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(e);
        }}
        onPointerMove={(e) => dragging.current && moveTo(e)}
        onPointerUp={() => (dragging.current = false)}
      >
        {elements.map((el) => {
          const r = m(aabb(el));
          if (el.type === 'frame') return <rect key={el.id} x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke={el.stroke} strokeOpacity={0.6} strokeWidth={1} rx={2} />;
          if (el.type === 'line' || el.type === 'arrow') return <rect key={el.id} x={r.x} y={r.y} width={r.w} height={r.h} fill={el.stroke} opacity={0.6} />;
          const color = el.type === 'text' ? '#94A3B8' : el.type === 'image' ? '#64748B' : el.fill === 'transparent' ? el.stroke : el.fill;
          return <rect key={el.id} x={r.x} y={r.y} width={r.w} height={r.h} fill={color} opacity={el.type === 'text' ? 0.6 : 0.95} rx={1} />;
        })}
        <rect x={vm.x} y={vm.y} width={vm.w} height={vm.h} fill="rgba(99,102,241,.14)" stroke="#6366F1" strokeWidth={1.5} rx={2} />
      </svg>
    </div>
  );
}
