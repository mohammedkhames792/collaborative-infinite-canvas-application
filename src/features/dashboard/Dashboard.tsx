import { useMemo, useRef, useState } from 'react';
import { Copy, FilePlus2, FileUp, FolderOpen, LayoutTemplate, MoreHorizontal, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import type { CanvasMeta, Workspace } from '@/types';
import { useAuthStore } from '@/stores/authStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useUiStore } from '@/stores/uiStore';
import { useProfiles } from '@/hooks/useProfiles';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { MenuItem, MenuSeparator, Popover } from '@/components/ui/Popover';
import { ElementsThumbnail } from '@/components/ElementsThumbnail';
import { CanvasItemMenu } from '@/features/layout/CanvasItemMenu';
import { loadCanvasData } from '@/services/canvasStorage';
import { TEMPLATES } from '@/services/templates';
import { createCanvasFromTemplate, importJsonFile } from '@/lib/canvasActions';
import { deleteWorkspaceFlow, duplicateWorkspaceFlow, newCanvasFlow, newWorkspaceFlow, renameWorkspaceFlow } from '@/lib/workspaceActions';
import { navigate } from '@/hooks/useRoute';
import { timeAgo } from '@/utils/format';
import { cn } from '@/utils/cn';

type Filter = 'all' | 'starred' | 'week' | 'current';

function CanvasCard({ ws, c }: { ws: Workspace; c: CanvasMeta }) {
  const data = useMemo(() => loadCanvasData(c.id).data, [c.id, c.updatedAt]);
  return (
    <article
      onClick={() => navigate(`/workspace/${ws.id}/${c.id}`)}
      className="group cursor-pointer overflow-hidden rounded-xl border border-line bg-surface transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg hover:shadow-black/20"
    >
      <div className="relative h-36 bg-[var(--c-canvas)] p-2">
        <ElementsThumbnail elements={data.elements} connectors={data.connectors} className="h-full w-full" />
        {c.starred && <Star className="absolute left-2 top-2 h-4 w-4 fill-amber-400 text-amber-400" />}
        <div className="absolute right-1.5 top-1.5 rounded-md bg-surface/80 backdrop-blur" onClick={(e) => e.stopPropagation()}>
          <CanvasItemMenu workspace={ws} canvas={c} />
        </div>
      </div>
      <div className="p-3">
        <h3 className="truncate text-sm font-semibold">{c.name}</h3>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: ws.color }} />
          {ws.name} · {c.elementCount} items · {timeAgo(c.updatedAt)}
        </p>
      </div>
    </article>
  );
}

function WorkspaceCard({ ws, active }: { ws: Workspace; active: boolean }) {
  const { me, members, get } = useProfiles();
  const owner = get(ws.ownerId);
  return (
    <article
      onClick={() => {
        useWorkspaceStore.getState().setActive(ws.id);
        const first = [...ws.canvases].sort((a, b) => b.updatedAt - a.updatedAt)[0];
        if (first) navigate(`/workspace/${ws.id}/${first.id}`);
      }}
      className={cn('group cursor-pointer rounded-xl border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-primary/60', active ? 'border-primary/60' : 'border-line')}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white" style={{ background: ws.color }}>
          {ws.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold">{ws.name}</h3>
          <p className="text-xs text-muted">
            {ws.canvases.length} canvas{ws.canvases.length === 1 ? '' : 'es'} · {ws.folders.length} folder{ws.folders.length === 1 ? '' : 's'}
          </p>
        </div>
        <div onClick={(e) => e.stopPropagation()}>
          <Popover
            align="end"
            className="w-52"
            trigger={({ toggle, ref }) => (
              <button ref={ref} onClick={toggle} aria-label={`Options for ${ws.name}`} className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface2 hover:text-fg">
                <MoreHorizontal className="h-4 w-4" />
              </button>
            )}
          >
            {(close) => (
              <>
                <MenuItem icon={<Plus />} label="New canvas" onClick={() => { close(); newCanvasFlow(ws.id); }} />
                <MenuItem icon={<Pencil />} label="Rename" onClick={() => { close(); renameWorkspaceFlow(ws); }} />
                <MenuItem icon={<Copy />} label="Duplicate" onClick={() => { close(); duplicateWorkspaceFlow(ws); }} />
                <MenuSeparator />
                <MenuItem icon={<Trash2 />} label="Delete" danger onClick={() => { close(); deleteWorkspaceFlow(ws); }} />
              </>
            )}
          </Popover>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex -space-x-1.5">
          <Avatar name={me.name} color={me.color} size={24} ring />
          {members.slice(0, 3).map((m) => (
            <Avatar key={m.id} name={m.name} color={m.color} size={24} ring />
          ))}
        </div>
        <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-400" title={`Owned by ${owner.name}`}>
          Owner · {ws.ownerId === me.id ? 'You' : owner.name.split(' ')[0]}
        </span>
      </div>
    </article>
  );
}

export function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const all = useWorkspaceStore((s) => s.workspaces);
  const activeId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [showAll, setShowAll] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const workspaces = useMemo(() => all.filter((w) => w.ownerId === user?.id), [all, user]);
  const active = workspaces.find((w) => w.id === activeId) ?? workspaces[0];
  const q = query.trim().toLowerCase();

  const canvases = useMemo(() => {
    const week = Date.now() - 7 * 86400_000;
    return workspaces
      .flatMap((w) => w.canvases.map((c) => ({ ws: w, c })))
      .filter(({ ws, c }) => {
        if (q && !c.name.toLowerCase().includes(q) && !ws.name.toLowerCase().includes(q)) return false;
        if (filter === 'starred') return c.starred;
        if (filter === 'week') return c.updatedAt >= week;
        if (filter === 'current') return ws.id === active?.id;
        return true;
      })
      .sort((a, b) => b.c.updatedAt - a.c.updatedAt);
  }, [workspaces, q, filter, active?.id]);

  const shownWs = workspaces.filter((w) => !q || w.name.toLowerCase().includes(q));
  const visible = showAll ? canvases : canvases.slice(0, 8);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-8">
        <section className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {greeting}, {user?.name.split(' ')[0]} 👋
            </h1>
            <p className="mt-1 text-sm text-muted">Pick up where you left off or start something new.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => (active ? newCanvasFlow(active.id) : newWorkspaceFlow())}>
              <FilePlus2 className="h-4 w-4" /> New canvas
            </Button>
            <Button onClick={() => useUiStore.getState().patch({ templatesOpen: true })}>
              <LayoutTemplate className="h-4 w-4" /> Templates
            </Button>
            <Button onClick={() => fileRef.current?.click()}>
              <FileUp className="h-4 w-4" /> Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              hidden
              accept="application/json,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJsonFile(f, active?.id ?? null);
                e.target.value = '';
              }}
            />
          </div>
        </section>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search workspaces and canvases…"
            aria-label="Search workspaces and canvases"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/25"
          />
        </div>

        {!workspaces.length ? (
          <div className="rounded-2xl border border-dashed border-line p-12 text-center">
            <FolderOpen className="mx-auto h-10 w-10 text-muted" />
            <h2 className="mt-3 text-lg font-semibold">Create your first workspace</h2>
            <p className="mb-5 mt-1 text-sm text-muted">Workspaces keep canvases, folders and collaborators together.</p>
            <Button variant="primary" onClick={newWorkspaceFlow}>
              <Plus className="h-4 w-4" /> New workspace
            </Button>
          </div>
        ) : (
          <>
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Quick start from a template</h2>
                <button className="text-xs text-primary hover:underline" onClick={() => useUiStore.getState().patch({ templatesOpen: true })}>
                  View all
                </button>
              </div>
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => active && createCanvasFromTemplate(active.id, t.id)}
                    className="group w-44 shrink-0 rounded-xl border border-line bg-surface p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/60"
                  >
                    <span className="mb-3 block h-1.5 w-8 rounded-full" style={{ background: t.accent }} />
                    <span className="block text-[13px] font-semibold">{t.name}</span>
                    <span className="mt-1 line-clamp-2 block text-[11px] leading-snug text-muted">{t.description}</span>
                  </button>
                ))}
              </div>
            </section>

            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Workspaces</h2>
                <button className="flex items-center gap-1 text-xs text-primary hover:underline" onClick={newWorkspaceFlow}>
                  <Plus className="h-3.5 w-3.5" /> New workspace
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {shownWs.map((w) => (
                  <WorkspaceCard key={w.id} ws={w} active={w.id === active?.id} />
                ))}
                {!shownWs.length && <p className="text-sm text-muted">No workspaces match “{query}”.</p>}
              </div>
            </section>

            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Recent canvases</h2>
                <div className="flex gap-1 rounded-lg border border-line bg-surface p-0.5 text-xs">
                  {(
                    [
                      ['all', 'All'],
                      ['current', 'This workspace'],
                      ['starred', 'Starred'],
                      ['week', 'Last 7 days'],
                    ] as [Filter, string][]
                  ).map(([id, label]) => (
                    <button key={id} onClick={() => setFilter(id)} className={cn('rounded-md px-2.5 py-1 transition-colors', filter === id ? 'bg-primary text-white' : 'text-muted hover:text-fg')}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {canvases.length ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {visible.map(({ ws, c }) => (
                      <CanvasCard key={c.id} ws={ws} c={c} />
                    ))}
                  </div>
                  {canvases.length > 8 && (
                    <div className="mt-4 text-center">
                      <Button variant="ghost" size="sm" onClick={() => setShowAll((s) => !s)}>
                        {showAll ? 'Show fewer' : `Show all ${canvases.length}`}
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-muted">No canvases match this filter.</div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
