import { useEffect, useMemo, useRef } from 'react';
import { useCanvasStore } from '@/stores/canvasStore';
import { useUiStore } from '@/stores/uiStore';
import { useCanvasInteractions, inputState } from '@/hooks/useCanvasInteractions';
import { useSimulatedPresence } from '@/hooks/useSimulatedPresence';
import { fitToContent } from '@/lib/viewport';
import { GRID } from '@/constants';
import { ElementView } from '@/features/canvas/ElementView';
import { ConnectorLayer } from '@/features/canvas/ConnectorLayer';
import { SelectionOverlay } from '@/features/canvas/SelectionOverlay';
import { CommentsLayer, CursorsLayer } from '@/features/canvas/OverlayLayers';

const CURSORS: Record<string, string> = {
  select: 'default',
  hand: 'grab',
  connector: 'crosshair',
  comment: 'crosshair',
};

export function CanvasSurface() {
  const ref = useRef<HTMLDivElement>(null);
  const elements = useCanvasStore((s) => s.elements);
  const connectors = useCanvasStore((s) => s.connectors);
  const viewport = useCanvasStore((s) => s.viewport);
  const editingId = useCanvasStore((s) => s.editingId);
  const selectedConnectorId = useCanvasStore((s) => s.selectedConnectorId);
  const canvasId = useCanvasStore((s) => s.canvasId);
  const needsFit = useCanvasStore((s) => s.needsFit);
  const viewW = useCanvasStore((s) => s.viewSize.w);
  const tool = useUiStore((s) => s.tool);
  const showGrid = useUiStore((s) => s.showGrid);
  const showCursors = useUiStore((s) => s.showCursors);
  const { marquee, draft, handlers } = useCanvasInteractions(ref);
  const cursors = useSimulatedPresence(showCursors, canvasId);

  // keep the store informed about the container size
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => useCanvasStore.getState().setViewSize(el.clientWidth, el.clientHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // fit freshly created / never-saved canvases
  useEffect(() => {
    if (needsFit && viewW > 0) {
      fitToContent({ animate: false });
      useCanvasStore.getState().clearNeedsFit();
    }
  }, [needsFit, viewW, canvasId]);

  const sorted = useMemo(() => [...elements.filter((e) => e.type === 'frame'), ...elements.filter((e) => e.type !== 'frame')], [elements]);

  const { x, y, zoom } = viewport;
  let step = GRID;
  while (step * zoom < 14) step *= 5;
  const gridStyle = showGrid
    ? {
        backgroundImage: 'radial-gradient(circle, var(--c-grid) 1.1px, transparent 1.3px)',
        backgroundSize: `${step * zoom}px ${step * zoom}px`,
        backgroundPosition: `${x}px ${y}px`,
      }
    : {};
  const hoverEl = draft?.hoverId ? elements.find((e) => e.id === draft.hoverId) : null;
  const cursor = inputState.space ? 'grab' : tool in CURSORS ? CURSORS[tool] : 'crosshair';

  return (
    <div ref={ref} className="canvas-surface absolute inset-0 overflow-hidden" style={{ ...gridStyle, cursor }} tabIndex={-1} aria-label="Infinite canvas" {...handlers}>
      <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${zoom})` }}>
        <ConnectorLayer elements={elements} connectors={connectors} selectedId={selectedConnectorId} zoom={zoom} draft={draft} />
        {sorted.map((el) => (
          <ElementView key={el.id} el={el} editing={editingId === el.id} />
        ))}
        {hoverEl && (
          <div
            style={{ position: 'absolute', left: hoverEl.x, top: hoverEl.y, width: hoverEl.w, height: hoverEl.h, transform: hoverEl.rotation ? `rotate(${hoverEl.rotation}deg)` : undefined, outline: `${2.5 / zoom}px solid #22D3EE`, outlineOffset: 3 / zoom, pointerEvents: 'none', borderRadius: 6 }}
          />
        )}
        <SelectionOverlay />
        {marquee && (
          <div
            style={{ position: 'absolute', left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h, border: `${1 / zoom}px solid #6366F1`, background: 'rgba(99,102,241,.12)', pointerEvents: 'none' }}
          />
        )}
        <CommentsLayer />
        {showCursors && <CursorsLayer cursors={cursors} zoom={zoom} />}
      </div>
      {elements.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-sm text-center">
            <p className="text-sm font-medium text-fg/80">This canvas is empty</p>
            <p className="mt-1 text-xs text-muted">Double-click to add a sticky note, pick a tool on the toolbar, drop an image, or insert a template.</p>
          </div>
        </div>
      )}
    </div>
  );
}
