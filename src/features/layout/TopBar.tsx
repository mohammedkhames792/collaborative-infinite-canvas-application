import { useRef } from 'react';
import { ChevronRight, CloudCheck, CloudAlert, FileJson, FileUp, ImageDown, Keyboard, LayoutTemplate, Loader2, Menu, MessageSquare, Moon, MoreVertical, PanelLeftOpen, Pencil, Search, Copy, Save, Sun, UserPlus } from 'lucide-react';
import type { CanvasMeta, Workspace } from '@/types';
import { useUiStore } from '@/stores/uiStore';
import { useCanvasStore, saveNow } from '@/stores/canvasStore';
import { Avatar } from '@/components/ui/Avatar';
import { MenuItem, MenuLabel, MenuSeparator, Popover } from '@/components/ui/Popover';
import { Button } from '@/components/ui/Button';
import { NotificationsPopover } from '@/features/layout/NotificationsPopover';
import { UserMenu } from '@/features/layout/UserMenu';
import { useProfiles } from '@/hooks/useProfiles';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { exportJson, exportPng, importJsonFile } from '@/lib/canvasActions';
import { duplicateCanvasFlow, renameCanvasFlow } from '@/lib/workspaceActions';
import { toast } from 'sonner';
import { navigate } from '@/hooks/useRoute';

function SaveStatus() {
  const status = useCanvasStore((s) => s.saveStatus);
  return (
    <span className="hidden items-center gap-1.5 text-xs text-muted lg:flex" aria-live="polite">
      {status === 'saving' && <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…</>}
      {status === 'saved' && <><CloudCheck className="h-3.5 w-3.5 text-emerald-400" /> Saved</>}
      {status === 'error' && <><CloudAlert className="h-3.5 w-3.5 text-red-400" /> Not saved</>}
    </span>
  );
}

function PresenceStack() {
  const { all } = useProfiles();
  const online = all.filter((p) => p.online);
  return (
    <button onClick={() => useUiStore.getState().patch({ rightPanel: 'members' })} className="hidden items-center -space-x-2 rounded-full p-0.5 hover:opacity-90 sm:flex" aria-label={`${online.length} people online`} title={`${online.length} online (simulated)`}>
      {online.slice(0, 4).map((p) => (
        <Avatar key={p.id} name={p.name} color={p.color} size={28} ring />
      ))}
      {online.length > 4 && <span className="z-10 flex h-7 w-7 items-center justify-center rounded-full bg-surface2 text-[10px] font-semibold ring-2 ring-side">+{online.length - 4}</span>}
    </button>
  );
}

function CanvasMenu({ workspace, canvas }: { workspace: Workspace; canvas: CanvasMeta }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <Popover
        align="end"
        className="w-60"
        trigger={({ toggle, ref }) => (
          <Button ref={ref} variant="ghost" size="icon" aria-label="Canvas menu" onClick={toggle}>
            <MoreVertical className="h-[18px] w-[18px]" />
          </Button>
        )}
      >
        {(close) => {
          const run = (fn: () => void) => () => {
            close();
            fn();
          };
          return (
            <>
              <MenuLabel>Export</MenuLabel>
              <MenuItem icon={<ImageDown />} label="Export as PNG" onClick={run(exportPng)} />
              <MenuItem icon={<FileJson />} label="Export as JSON" onClick={run(exportJson)} />
              <MenuItem icon={<FileUp />} label="Import JSON as new canvas" onClick={run(() => fileRef.current?.click())} />
              <MenuSeparator />
              <MenuItem icon={<Save />} label="Save now" hint="Ctrl S" onClick={run(() => { saveNow(); toast.success('Saved locally', { duration: 1200 }); })} />
              <MenuItem icon={<Pencil />} label="Rename canvas" onClick={run(() => renameCanvasFlow(workspace.id, canvas))} />
              <MenuItem icon={<Copy />} label="Duplicate canvas" onClick={run(() => duplicateCanvasFlow(workspace.id, canvas))} />
              <MenuItem icon={<LayoutTemplate />} label="Insert template…" onClick={run(() => useUiStore.getState().patch({ templatesOpen: true }))} />
              <MenuItem icon={<Keyboard />} label="Keyboard shortcuts" hint="?" onClick={run(() => useUiStore.getState().patch({ shortcutsOpen: true }))} />
            </>
          );
        }}
      </Popover>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) importJsonFile(f, workspace.id);
          e.target.value = '';
        }}
      />
    </>
  );
}

export function TopBar({ workspace, canvas }: { workspace?: Workspace; canvas?: CanvasMeta }) {
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const theme = useUiStore((s) => s.theme);
  const panel = useUiStore((s) => s.rightPanel);
  const desktop = useIsDesktop();
  const openComments = useCanvasStore((s) => s.comments.filter((c) => !c.resolved).length);
  const patch = useUiStore((s) => s.patch);

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-side px-3">
      {desktop ? (
        !sidebarOpen && (
          <Button variant="ghost" size="icon" aria-label="Open sidebar" onClick={() => patch({ sidebarOpen: true })}>
            <PanelLeftOpen className="h-[18px] w-[18px]" />
          </Button>
        )
      ) : (
        <Button variant="ghost" size="icon" aria-label="Open navigation" onClick={() => patch({ mobileNavOpen: true })}>
          <Menu className="h-5 w-5" />
        </Button>
      )}

      <nav className="flex min-w-0 items-center gap-1.5 text-sm" aria-label="Breadcrumb">
        {canvas && workspace ? (
          <>
            <button onClick={() => navigate('/workspace')} className="hidden max-w-[140px] truncate text-muted hover:text-fg sm:block">
              {workspace.name}
            </button>
            <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-muted sm:block" />
            <button onClick={() => renameCanvasFlow(workspace.id, canvas)} title="Rename canvas" className="max-w-[200px] truncate rounded-md px-1.5 py-1 font-medium hover:bg-surface2">
              {canvas.name}
            </button>
            <SaveStatus />
          </>
        ) : (
          <span className="px-1 font-medium">Home</span>
        )}
      </nav>

      <div className="flex-1" />

      <button onClick={() => patch({ searchOpen: true })} className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-line bg-app/50 px-3 text-sm text-muted transition-colors hover:border-primary/50 md:flex lg:w-72">
        <Search className="h-4 w-4" /> <span className="flex-1 text-left">Search…</span>
        <kbd className="rounded border border-line px-1.5 text-[10px]">Ctrl K</kbd>
      </button>
      <Button variant="ghost" size="icon" className="md:hidden" aria-label="Search" onClick={() => patch({ searchOpen: true })}>
        <Search className="h-[18px] w-[18px]" />
      </Button>

      {canvas && workspace && (
        <>
          <PresenceStack />
          <Button variant="ghost" size="icon" aria-label="Comments" className={`relative ${panel === 'comments' ? 'bg-primary/15 text-primary' : ''}`} onClick={() => patch({ rightPanel: panel ? null : 'comments', pendingComment: null })}>
            <MessageSquare className="h-[18px] w-[18px]" />
            {openComments > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">{openComments}</span>}
          </Button>
          <Button variant="primary" size="sm" className="hidden md:inline-flex" onClick={() => patch({ inviteOpen: true })}>
            <UserPlus className="h-3.5 w-3.5" /> Share
          </Button>
          <CanvasMenu workspace={workspace} canvas={canvas} />
        </>
      )}
      {!canvas && (
        <Button variant="ghost" size="icon" aria-label="Keyboard shortcuts" className="hidden sm:inline-flex" onClick={() => patch({ shortcutsOpen: true })}>
          <Keyboard className="h-[18px] w-[18px]" />
        </Button>
      )}
      <NotificationsPopover />
      <Button variant="ghost" size="icon" aria-label="Toggle theme" className="hidden sm:inline-flex" onClick={() => useUiStore.getState().toggleTheme()}>
        {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </Button>
      <UserMenu />
    </header>
  );
}
