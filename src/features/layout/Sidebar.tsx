import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, ChevronRight, FilePlus2, Folder as FolderIcon, FolderPlus, Home, LayoutTemplate, Layers, MoreHorizontal, PanelLeftClose, Pencil, Plus, Search, Star, Trash2, FileText } from 'lucide-react';
import type { CanvasMeta, Workspace } from '@/types';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { MenuItem, MenuLabel, MenuSeparator, Popover } from '@/components/ui/Popover';
import { CanvasItemMenu } from '@/features/layout/CanvasItemMenu';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { navigate } from '@/hooks/useRoute';
import { deleteFolderFlow, deleteWorkspaceFlow, duplicateWorkspaceFlow, newCanvasFlow, newFolderFlow, newWorkspaceFlow, renameFolderFlow, renameWorkspaceFlow } from '@/lib/workspaceActions';
import { APP_NAME } from '@/constants';
import { timeAgo } from '@/utils/format';
import { cn } from '@/utils/cn';

function WorkspaceSwitcher({ workspaces, active, onDone }: { workspaces: Workspace[]; active: Workspace | undefined; onDone: () => void }) {
  return (
    <Popover
      className="w-[248px]"
      trigger={({ toggle, ref, open }) => (
        <button ref={ref} type="button" onClick={toggle} aria-label="Switch workspace" className={cn('flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface/70 px-2.5 py-2 text-left transition-colors hover:bg-surface2', open && 'bg-surface2')}>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white" style={{ background: active?.color ?? '#64748B' }}>
            {active?.name.charAt(0).toUpperCase() ?? '?'}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold">{active?.name ?? 'No workspace'}</span>
            <span className="block text-[11px] text-muted">{active ? `${active.canvases.length} canvases` : 'Create one to start'}</span>
          </span>
          <ChevronDown className="h-4 w-4 text-muted" />
        </button>
      )}
    >
      {(close) => (
        <>
          <MenuLabel>Workspaces</MenuLabel>
          {workspaces.map((w) => (
            <button
              key={w.id}
              onClick={() => {
                useWorkspaceStore.getState().setActive(w.id);
                close();
                onDone();
                navigate('/workspace');
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-surface2"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold text-white" style={{ background: w.color }}>
                {w.name.charAt(0).toUpperCase()}
              </span>
              <span className="flex-1 truncate">{w.name}</span>
              {w.id === active?.id && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
          <MenuSeparator />
          {active && (
            <>
              <MenuItem icon={<Pencil />} label="Rename workspace" onClick={() => { close(); renameWorkspaceFlow(active); }} />
              <MenuItem icon={<FilePlus2 />} label="Duplicate workspace" onClick={() => { close(); duplicateWorkspaceFlow(active); }} />
              <MenuItem icon={<Trash2 />} label="Delete workspace" danger onClick={() => { close(); deleteWorkspaceFlow(active); }} />
              <MenuSeparator />
            </>
          )}
          <MenuItem icon={<Plus />} label="New workspace" onClick={() => { close(); onDone(); newWorkspaceFlow(); }} />
        </>
      )}
    </Popover>
  );
}

function CanvasRow({ ws, c, active, onDone }: { ws: Workspace; c: CanvasMeta; active: boolean; onDone: () => void }) {
  return (
    <div className={cn('group flex items-center gap-1 rounded-lg pr-1 transition-colors', active ? 'bg-primary/15 text-fg' : 'text-fg/85 hover:bg-surface2')}>
      <button
        onClick={() => {
          navigate(`/workspace/${ws.id}/${c.id}`);
          onDone();
        }}
        className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-[13px]"
      >
        <FileText className={cn('h-4 w-4 shrink-0', active ? 'text-primary' : 'text-muted')} />
        <span className="truncate">{c.name}</span>
        {c.starred && <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />}
      </button>
      <CanvasItemMenu workspace={ws} canvas={c} className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100" />
    </div>
  );
}

function SidebarContent({ activeCanvasId, onDone }: { activeCanvasId: string | null; onDone: () => void }) {
  const user = useAuthStore((s) => s.user);
  const all = useWorkspaceStore((s) => s.workspaces);
  const activeId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const workspaces = useMemo(() => all.filter((w) => w.ownerId === user?.id), [all, user]);
  const active = workspaces.find((w) => w.id === activeId) ?? workspaces[0];
  const recent = useMemo(
    () =>
      workspaces
        .flatMap((w) => w.canvases.map((c) => ({ w, c })))
        .sort((a, b) => b.c.updatedAt - a.c.updatedAt)
        .slice(0, 4),
    [workspaces],
  );
  const patch = useUiStore((s) => s.patch);

  const nav = (label: string, icon: React.ReactNode, onClick: () => void, hint?: string) => (
    <button onClick={onClick} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-fg/85 transition-colors hover:bg-surface2">
      <span className="text-muted [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      <span className="flex-1">{label}</span>
      {hint && <kbd className="rounded border border-line px-1.5 text-[10px] text-muted">{hint}</kbd>}
    </button>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pb-3 pt-4">
        <button onClick={() => { navigate('/workspace'); onDone(); }} className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-indigo-900/40">
            <Layers className="h-[18px] w-[18px]" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">{APP_NAME}</span>
        </button>
        <button aria-label="Collapse sidebar" onClick={() => patch({ sidebarOpen: false, mobileNavOpen: false })} className="rounded-md p-1.5 text-muted hover:bg-surface2 hover:text-fg">
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>
      <div className="px-3">
        <WorkspaceSwitcher workspaces={workspaces} active={active} onDone={onDone} />
      </div>
      <div className="mt-3 space-y-0.5 px-3">
        {nav('Home', <Home />, () => { navigate('/workspace'); onDone(); })}
        {nav('Search', <Search />, () => { patch({ searchOpen: true }); onDone(); }, 'Ctrl K')}
        {nav('Templates', <LayoutTemplate />, () => { patch({ templatesOpen: true }); onDone(); })}
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-3">
        {active ? (
          <>
            <div className="mb-1 flex items-center justify-between px-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Canvases</span>
              <span className="flex gap-0.5">
                <button title="New folder" aria-label="New folder" onClick={() => newFolderFlow(active.id)} className="rounded-md p-1 text-muted hover:bg-surface2 hover:text-fg">
                  <FolderPlus className="h-3.5 w-3.5" />
                </button>
                <button title="New canvas" aria-label="New canvas" onClick={() => { newCanvasFlow(active.id); onDone(); }} className="rounded-md p-1 text-muted hover:bg-surface2 hover:text-fg">
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
            {active.folders.map((f) => {
              const items = active.canvases.filter((c) => c.folderId === f.id);
              const isCollapsed = collapsed[f.id];
              return (
                <div key={f.id} className="mb-0.5">
                  <div className="group flex items-center rounded-lg pr-1 hover:bg-surface2">
                    <button onClick={() => setCollapsed((s) => ({ ...s, [f.id]: !s[f.id] }))} className="flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1.5 text-left text-[13px] text-fg/85">
                      {isCollapsed ? <ChevronRight className="h-3.5 w-3.5 text-muted" /> : <ChevronDown className="h-3.5 w-3.5 text-muted" />}
                      <FolderIcon className="h-4 w-4 text-amber-400/90" />
                      <span className="truncate">{f.name}</span>
                      <span className="text-[11px] text-muted">{items.length}</span>
                    </button>
                    <Popover
                      align="end"
                      className="w-48"
                      trigger={({ toggle, ref }) => (
                        <button ref={ref} aria-label="Folder options" onClick={toggle} className="flex h-7 w-7 items-center justify-center rounded-md text-muted opacity-100 hover:bg-surface2 hover:text-fg md:opacity-0 md:group-hover:opacity-100">
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      )}
                    >
                      {(close) => (
                        <>
                          <MenuItem icon={<FilePlus2 />} label="New canvas here" onClick={() => { close(); newCanvasFlow(active.id, f.id); onDone(); }} />
                          <MenuItem icon={<Pencil />} label="Rename folder" onClick={() => { close(); renameFolderFlow(active.id, f); }} />
                          <MenuItem icon={<Trash2 />} label="Delete folder" danger onClick={() => { close(); deleteFolderFlow(active.id, f); }} />
                        </>
                      )}
                    </Popover>
                  </div>
                  {!isCollapsed && (
                    <div className="ml-3 border-l border-line pl-1">
                      {items.map((c) => <CanvasRow key={c.id} ws={active} c={c} active={c.id === activeCanvasId} onDone={onDone} />)}
                      {!items.length && <p className="px-3 py-1 text-[11px] text-muted">Empty folder</p>}
                    </div>
                  )}
                </div>
              );
            })}
            {active.canvases.filter((c) => !c.folderId).map((c) => <CanvasRow key={c.id} ws={active} c={c} active={c.id === activeCanvasId} onDone={onDone} />)}

            {recent.length > 0 && (
              <>
                <div className="mb-1 mt-5 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted">Recent</div>
                {recent.map(({ w, c }) => (
                  <button key={c.id} onClick={() => { navigate(`/workspace/${w.id}/${c.id}`); onDone(); }} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-surface2">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: w.color }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-fg/85">{c.name}</span>
                      <span className="block text-[10px] text-muted">{timeAgo(c.updatedAt)}</span>
                    </span>
                  </button>
                ))}
              </>
            )}
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">
            No workspaces yet.
            <button onClick={newWorkspaceFlow} className="mt-2 block w-full rounded-lg bg-primary py-1.5 font-medium text-white">
              Create workspace
            </button>
          </div>
        )}
      </div>
      <div className="border-t border-line px-4 py-3 text-[11px] text-muted">Autosaved to this browser · frontend-only demo</div>
    </div>
  );
}

export function Sidebar({ activeCanvasId }: { activeCanvasId: string | null }) {
  const open = useUiStore((s) => s.sidebarOpen);
  const mobile = useUiStore((s) => s.mobileNavOpen);
  const desktop = useIsDesktop();
  const patch = useUiStore((s) => s.patch);

  if (desktop) {
    return open ? (
      <aside className="h-full w-[272px] shrink-0 border-r border-line bg-side">
        <SidebarContent activeCanvasId={activeCanvasId} onDone={() => undefined} />
      </aside>
    ) : null;
  }
  return (
    <AnimatePresence>
      {mobile && (
        <div data-ui className="fixed inset-0 z-[60]">
          <motion.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => patch({ mobileNavOpen: false })} />
          <motion.aside initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'tween', duration: 0.2 }} className="absolute inset-y-0 left-0 w-[292px] max-w-[85vw] border-r border-line bg-side shadow-2xl">
            <SidebarContent activeCanvasId={activeCanvasId} onDone={() => patch({ mobileNavOpen: false })} />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
