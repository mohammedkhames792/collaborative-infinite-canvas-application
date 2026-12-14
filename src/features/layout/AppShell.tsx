import type { ReactNode } from 'react';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useAuthStore } from '@/stores/authStore';
import { Sidebar } from '@/features/layout/Sidebar';
import { TopBar } from '@/features/layout/TopBar';
import { SearchDialog } from '@/features/layout/SearchDialog';
import { ProfileDialog } from '@/features/layout/ProfileDialog';
import { InviteDialog } from '@/features/collab/InviteDialog';
import { TemplateGallery } from '@/features/templates/TemplateGallery';
import { ShortcutsDialog } from '@/features/canvas/ShortcutsDialog';

export function AppShell({ workspaceId, canvasId, children }: { workspaceId?: string; canvasId?: string; children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const workspace = workspaces.find((w) => w.id === workspaceId && w.ownerId === user?.id);
  const canvas = workspace?.canvases.find((c) => c.id === canvasId);

  return (
    <div className="flex h-full bg-app text-fg">
      <Sidebar activeCanvasId={canvas?.id ?? null} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar workspace={workspace} canvas={canvas} />
        <main className="relative flex min-h-0 flex-1 flex-col">{children}</main>
      </div>
      <SearchDialog />
      <ProfileDialog />
      <InviteDialog workspaceId={workspaceId} />
      <TemplateGallery />
      <ShortcutsDialog />
    </div>
  );
}
