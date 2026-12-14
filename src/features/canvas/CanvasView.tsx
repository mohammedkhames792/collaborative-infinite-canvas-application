import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useCanvasStore } from '@/stores/canvasStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useCanvasShortcuts } from '@/hooks/useCanvasShortcuts';
import { insertImageFile } from '@/lib/canvasActions';
import { Button } from '@/components/ui/Button';
import { navigate } from '@/hooks/useRoute';
import { CanvasSurface } from '@/features/canvas/CanvasSurface';
import { Toolbar } from '@/features/canvas/Toolbar';
import { PropertyBar } from '@/features/canvas/PropertyBar';
import { ZoomControls } from '@/features/canvas/ZoomControls';
import { Minimap } from '@/features/canvas/Minimap';
import { ContextMenu } from '@/features/canvas/ContextMenu';
import { CollabPanel } from '@/features/collab/CollabPanel';

export function CanvasView({ workspaceId, canvasId }: { workspaceId: string; canvasId: string }) {
  const userId = useAuthStore((s) => s.user?.id);
  const exists = useWorkspaceStore((s) => s.workspaces.some((w) => w.id === workspaceId && w.ownerId === userId && w.canvases.some((c) => c.id === canvasId)));
  const loadedId = useCanvasStore((s) => s.canvasId);
  useCanvasShortcuts(exists);

  useEffect(() => {
    if (!exists) return;
    useCanvasStore.getState().load(workspaceId, canvasId);
    useWorkspaceStore.getState().markOpened(workspaceId, canvasId);
    useUiStore.getState().patch({ tool: 'select', pendingComment: null, activeCommentId: null, contextMenu: null });
  }, [exists, workspaceId, canvasId]);

  useEffect(() => () => useCanvasStore.getState().unload(), []);

  // paste images straight from the clipboard
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
      if (file) {
        e.preventDefault();
        insertImageFile(file);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  if (!exists) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <h2 className="text-lg font-semibold">Canvas not found</h2>
        <p className="text-sm text-muted">It may have been deleted or belongs to another account.</p>
        <Button variant="primary" onClick={() => navigate('/workspace')}>
          Back to workspace
        </Button>
      </div>
    );
  }
  if (loadedId !== canvasId) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <CanvasSurface />
      <Toolbar />
      <PropertyBar />
      <ZoomControls />
      <Minimap />
      <ContextMenu />
      <CollabPanel />
    </div>
  );
}
