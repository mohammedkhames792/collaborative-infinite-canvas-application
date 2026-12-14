import type { ReactNode } from 'react';
import { Maximize2, Minus, Plus, Redo2, SlidersHorizontal, Undo2 } from 'lucide-react';
import { useCanvasStore } from '@/stores/canvasStore';
import { useHistoryStore } from '@/stores/historyStore';
import { useUiStore } from '@/stores/uiStore';
import { MenuItem, MenuLabel, MenuSeparator, Popover } from '@/components/ui/Popover';
import { fitToContent, resetZoom, zoomAt, zoomStep } from '@/lib/viewport';
import { cn } from '@/utils/cn';

function B({ title, onClick, disabled, children, className }: { title: string; onClick: () => void; disabled?: boolean; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={cn('flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface2 hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent [&>svg]:h-4 [&>svg]:w-4', className)}
    >
      {children}
    </button>
  );
}

export function ZoomControls() {
  const zoom = useCanvasStore((s) => s.viewport.zoom);
  const canUndo = useHistoryStore((s) => s.past.length > 0);
  const canRedo = useHistoryStore((s) => s.future.length > 0);
  const ui = useUiStore();
  const toZoom = (z: number) => {
    const { viewSize, viewport } = useCanvasStore.getState();
    zoomAt({ x: viewSize.w / 2, y: viewSize.h / 2 }, z / viewport.zoom, true);
  };

  return (
    <div data-ui className="float absolute bottom-[72px] left-3 z-20 flex items-center gap-0.5 rounded-xl p-1 md:bottom-3 md:left-[72px]">
      <B title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={() => useCanvasStore.getState().undo()}>
        <Undo2 />
      </B>
      <B title="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={() => useCanvasStore.getState().redo()}>
        <Redo2 />
      </B>
      <span className="mx-0.5 h-5 w-px bg-line" />
      <B title="Zoom out" onClick={() => zoomStep(-1)}>
        <Minus />
      </B>
      <Popover
        side="top"
        align="center"
        trigger={({ toggle, ref }) => (
          <button ref={ref} type="button" onClick={toggle} title="Zoom options" className="h-8 min-w-[52px] rounded-lg px-1.5 text-xs font-medium tabular-nums text-fg hover:bg-surface2">
            {Math.round(zoom * 100)}%
          </button>
        )}
      >
        {(close) => (
          <>
            {[0.5, 1, 1.5, 2].map((z) => (
              <MenuItem
                key={z}
                label={`Zoom to ${z * 100}%`}
                onClick={() => {
                  toZoom(z);
                  close();
                }}
              />
            ))}
            <MenuSeparator />
            <MenuItem
              label="Fit content"
              hint="Shift 1"
              onClick={() => {
                fitToContent();
                close();
              }}
            />
            <MenuItem
              label="Reset to 100%"
              hint="Ctrl 0"
              onClick={() => {
                resetZoom();
                close();
              }}
            />
          </>
        )}
      </Popover>
      <B title="Zoom in" onClick={() => zoomStep(1)}>
        <Plus />
      </B>
      <B title="Fit content to screen (Shift+1)" onClick={() => fitToContent()}>
        <Maximize2 />
      </B>
      <span className="mx-0.5 h-5 w-px bg-line" />
      <Popover
        side="top"
        align="end"
        className="w-60"
        trigger={({ toggle, ref }) => (
          <button ref={ref} type="button" onClick={toggle} title="View settings" aria-label="View settings" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface2 hover:text-fg">
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        )}
      >
        {() => (
          <>
            <MenuLabel>Canvas</MenuLabel>
            <MenuItem label="Snap to grid" active={ui.snap} hint={ui.snap ? 'On' : 'Off'} onClick={() => ui.patch({ snap: !ui.snap })} />
            <MenuItem label="Show grid" active={ui.showGrid} hint="Shift G" onClick={() => ui.patch({ showGrid: !ui.showGrid })} />
            <MenuItem label="Minimap" active={ui.showMinimap} onClick={() => ui.patch({ showMinimap: !ui.showMinimap })} />
            <MenuItem label="Collaborator cursors" active={ui.showCursors} onClick={() => ui.patch({ showCursors: !ui.showCursors })} />
            <MenuSeparator />
            <MenuLabel>Mouse wheel</MenuLabel>
            <MenuItem label="Zooms the canvas" active={ui.wheelMode === 'zoom'} onClick={() => ui.patch({ wheelMode: 'zoom' })} />
            <MenuItem label="Pans the canvas (trackpad)" active={ui.wheelMode === 'pan'} onClick={() => ui.patch({ wheelMode: 'pan' })} />
          </>
        )}
      </Popover>
    </div>
  );
}
