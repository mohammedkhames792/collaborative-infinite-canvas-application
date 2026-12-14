import { Copy, ExternalLink, FolderInput, MoreHorizontal, Pencil, Star, Trash2 } from 'lucide-react';
import type { CanvasMeta, Workspace } from '@/types';
import { MenuItem, MenuLabel, MenuSeparator, Popover } from '@/components/ui/Popover';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { deleteCanvasFlow, duplicateCanvasFlow, renameCanvasFlow } from '@/lib/workspaceActions';
import { navigate } from '@/hooks/useRoute';
import { cn } from '@/utils/cn';

export function CanvasItemMenu({ workspace, canvas, className }: { workspace: Workspace; canvas: CanvasMeta; className?: string }) {
  return (
    <Popover
      align="end"
      className="w-56"
      trigger={({ toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          aria-label={`Options for ${canvas.name}`}
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          className={cn('flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface2 hover:text-fg', className)}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      )}
    >
      {(close) => {
        const run = (fn: () => void) => () => {
          close();
          fn();
        };
        const st = useWorkspaceStore.getState();
        return (
          <>
            <MenuItem icon={<ExternalLink />} label="Open" onClick={run(() => navigate(`/workspace/${workspace.id}/${canvas.id}`))} />
            <MenuItem icon={<Pencil />} label="Rename" onClick={run(() => renameCanvasFlow(workspace.id, canvas))} />
            <MenuItem icon={<Copy />} label="Duplicate" onClick={run(() => duplicateCanvasFlow(workspace.id, canvas))} />
            <MenuItem icon={<Star />} label={canvas.starred ? 'Remove star' : 'Add star'} onClick={run(() => st.toggleStar(workspace.id, canvas.id))} />
            <MenuSeparator />
            <MenuLabel>
              <span className="inline-flex items-center gap-1.5">
                <FolderInput className="h-3 w-3" /> Move to folder
              </span>
            </MenuLabel>
            <MenuItem label="No folder" active={canvas.folderId === null} onClick={run(() => st.moveCanvas(workspace.id, canvas.id, null))} />
            {workspace.folders.map((f) => (
              <MenuItem key={f.id} label={f.name} active={canvas.folderId === f.id} onClick={run(() => st.moveCanvas(workspace.id, canvas.id, f.id))} />
            ))}
            <MenuSeparator />
            <MenuItem icon={<Trash2 />} label="Delete" danger onClick={run(() => deleteCanvasFlow(workspace.id, canvas))} />
          </>
        );
      }}
    </Popover>
  );
}
