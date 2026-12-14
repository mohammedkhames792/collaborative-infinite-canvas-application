import { useMemo } from 'react';
import { useCanvasStore } from '@/stores/canvasStore';
import { isLineType } from '@/lib/elements';
import { aabb, unionRects } from '@/utils/geometry';

const HANDLES = [
  { id: 'nw', x: 0, y: 0, cursor: 'nwse-resize' },
  { id: 'n', x: 0.5, y: 0, cursor: 'ns-resize' },
  { id: 'ne', x: 1, y: 0, cursor: 'nesw-resize' },
  { id: 'e', x: 1, y: 0.5, cursor: 'ew-resize' },
  { id: 'se', x: 1, y: 1, cursor: 'nwse-resize' },
  { id: 's', x: 0.5, y: 1, cursor: 'ns-resize' },
  { id: 'sw', x: 0, y: 1, cursor: 'nesw-resize' },
  { id: 'w', x: 0, y: 0.5, cursor: 'ew-resize' },
];
const PRIMARY = '#6366F1';
const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

export function SelectionOverlay() {
  const selectedIds = useCanvasStore((s) => s.selectedIds);
  const elements = useCanvasStore((s) => s.elements);
  const editingId = useCanvasStore((s) => s.editingId);
  const zoom = useCanvasStore((s) => s.viewport.zoom);
  const sel = useMemo(() => elements.filter((e) => selectedIds.includes(e.id)), [elements, selectedIds]);
  if (!sel.length || (sel.length === 1 && sel[0].id === editingId)) return null;

  const bw = 1.5 / zoom;
  const hit = (coarse ? 30 : 18) / zoom;
  const dot = (coarse ? 12 : 9) / zoom;

  if (sel.length > 1) {
    const b = unionRects(sel.map(aabb))!;
    const pad = 6 / zoom;
    return (
      <>
        {sel.map((e) => (
          <div
            key={e.id}
            style={{ position: 'absolute', left: e.x, top: e.y, width: e.w, height: e.h, transform: e.rotation ? `rotate(${e.rotation}deg)` : undefined, outline: `${bw}px solid ${PRIMARY}`, pointerEvents: 'none' }}
          />
        ))}
        <div
          style={{ position: 'absolute', left: b.x - pad, top: b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2, border: `${bw}px dashed ${PRIMARY}`, pointerEvents: 'none', borderRadius: 4 / zoom }}
        />
      </>
    );
  }

  const el = sel[0];
  const line = isLineType(el.type);
  const handles = el.locked ? [] : HANDLES.filter((h) => (line ? h.id === 'e' || h.id === 'w' : true));
  const canRotate = !el.locked && el.type !== 'frame';
  const showAnchors = !line && !el.locked;

  return (
    <div
      style={{
        position: 'absolute',
        left: el.x,
        top: el.y,
        width: el.w,
        height: el.h,
        transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
        border: line ? 'none' : `${bw}px ${el.locked ? 'dashed' : 'solid'} ${PRIMARY}`,
        pointerEvents: 'none',
      }}
    >
      {handles.map((h) => (
        <div
          key={h.id}
          data-handle={h.id}
          style={{
            position: 'absolute',
            left: `${h.x * 100}%`,
            top: `${h.y * 100}%`,
            width: hit,
            height: hit,
            transform: 'translate(-50%,-50%)',
            cursor: h.cursor,
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ width: dot, height: dot, background: '#fff', border: `${bw}px solid ${PRIMARY}`, borderRadius: line ? '50%' : 2 / zoom, boxShadow: '0 1px 3px rgba(0,0,0,.4)' }} />
        </div>
      ))}
      {canRotate && (
        <>
          <div style={{ position: 'absolute', left: '50%', top: -26 / zoom, height: 26 / zoom, width: bw, background: PRIMARY, transform: 'translateX(-50%)', display: line ? 'none' : 'block' }} />
          <div
            data-handle="rotate"
            style={{ position: 'absolute', left: '50%', top: -(line ? 22 : 38) / zoom, width: hit, height: hit, transform: 'translate(-50%,-50%)', cursor: 'grab', pointerEvents: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <div style={{ width: dot * 1.1, height: dot * 1.1, borderRadius: '50%', background: PRIMARY, border: `${bw}px solid #fff`, boxShadow: '0 1px 3px rgba(0,0,0,.4)' }} />
          </div>
        </>
      )}
      {showAnchors &&
        (
          [
            ['top', '50%', '0%', 0, -1],
            ['right', '100%', '50%', 1, 0],
            ['bottom', '50%', '100%', 0, 1],
            ['left', '0%', '50%', -1, 0],
          ] as const
        ).map(([side, left, top, nx, ny]) => (
          <div
            key={side}
            data-anchor={el.id}
            title="Drag to connect"
            style={{
              position: 'absolute',
              left: `calc(${left} + ${nx * 20 / zoom}px)`,
              top: `calc(${top} + ${ny * 20 / zoom}px)`,
              width: hit * 0.9,
              height: hit * 0.9,
              transform: 'translate(-50%,-50%)',
              cursor: 'crosshair',
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div style={{ width: dot * 0.9, height: dot * 0.9, borderRadius: '50%', background: '#22D3EE', border: `${bw}px solid #fff`, opacity: 0.9 }} />
          </div>
        ))}
    </div>
  );
}
