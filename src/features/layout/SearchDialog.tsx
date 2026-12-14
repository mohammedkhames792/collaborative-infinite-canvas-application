import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FilePlus2, FileText, Folder, Keyboard, LayoutTemplate, Moon, Plus, Search, Shapes } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useUiStore } from '@/stores/uiStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useAuthStore } from '@/stores/authStore';
import { useCanvasStore } from '@/stores/canvasStore';
import { TEMPLATES } from '@/services/templates';
import { centerOnRect } from '@/lib/viewport';
import { createCanvasFromTemplate } from '@/lib/canvasActions';
import { newCanvasFlow, newWorkspaceFlow } from '@/lib/workspaceActions';
import { navigate } from '@/hooks/useRoute';
import { cn } from '@/utils/cn';

interface Item {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: ReactNode;
  run: () => void;
}

export function SearchDialog() {
  const open = useUiStore((s) => s.searchOpen);
  const user = useAuthStore((s) => s.user);
  const all = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const close = () => useUiStore.getState().patch({ searchOpen: false });

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
    }
  }, [open]);

  // global Ctrl/Cmd+K
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        useUiStore.setState((s) => ({ searchOpen: !s.searchOpen }));
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const items = useMemo<Item[]>(() => {
    if (!open) return [];
    const term = q.trim().toLowerCase();
    const match = (s: string) => !term || s.toLowerCase().includes(term);
    const workspaces = all.filter((w) => w.ownerId === user?.id);
    const out: Item[] = [];
    const activeWid = workspaces.find((w) => w.id === activeWorkspaceId)?.id ?? workspaces[0]?.id;

    const actions: Item[] = [
      ...(activeWid ? [{ id: 'a-new', group: 'Actions', title: 'New canvas', icon: <Plus className="h-4 w-4" />, run: () => newCanvasFlow(activeWid) }] : []),
      { id: 'a-ws', group: 'Actions', title: 'New workspace', icon: <Plus className="h-4 w-4" />, run: () => newWorkspaceFlow() },
      { id: 'a-tpl', group: 'Actions', title: 'Browse templates', icon: <LayoutTemplate className="h-4 w-4" />, run: () => useUiStore.getState().patch({ templatesOpen: true }) },
      { id: 'a-theme', group: 'Actions', title: 'Toggle theme', icon: <Moon className="h-4 w-4" />, run: () => useUiStore.getState().toggleTheme() },
      { id: 'a-keys', group: 'Actions', title: 'Keyboard shortcuts', icon: <Keyboard className="h-4 w-4" />, run: () => useUiStore.getState().patch({ shortcutsOpen: true }) },
    ].filter((a) => match(a.title));
    out.push(...actions);

    workspaces.forEach((w) =>
      w.canvases.forEach((c) => {
        if (match(c.name) || match(w.name)) out.push({ id: c.id, group: 'Canvases', title: c.name, subtitle: w.name, icon: <FileText className="h-4 w-4" />, run: () => navigate(`/workspace/${w.id}/${c.id}`) });
      }),
    );
    workspaces.forEach((w) => {
      if (match(w.name)) out.push({ id: w.id, group: 'Workspaces', title: w.name, subtitle: `${w.canvases.length} canvases`, icon: <Folder className="h-4 w-4" />, run: () => { useWorkspaceStore.getState().setActive(w.id); navigate('/workspace'); } });
    });
    if (activeWid) {
      TEMPLATES.forEach((t) => {
        if (term && match(t.name)) out.push({ id: `t-${t.id}`, group: 'Templates', title: t.name, subtitle: 'Create new canvas from template', icon: <FilePlus2 className="h-4 w-4" />, run: () => createCanvasFromTemplate(activeWid, t.id) });
      });
    }
    const cs = useCanvasStore.getState();
    if (cs.canvasId && term) {
      cs.elements
        .filter((e) => e.text && e.text.toLowerCase().includes(term))
        .slice(0, 6)
        .forEach((e) =>
          out.push({
            id: `e-${e.id}`,
            group: 'On this canvas',
            title: e.text.replace(/\s+/g, ' ').slice(0, 60),
            subtitle: e.type,
            icon: <Shapes className="h-4 w-4" />,
            run: () => {
              useCanvasStore.getState().select([e.id]);
              centerOnRect({ x: e.x, y: e.y, w: e.w, h: e.h }, { maxZoom: 1.2 });
            },
          }),
        );
    }
    return out.slice(0, 40);
  }, [open, q, all, user, activeWorkspaceId]);

  useEffect(() => setIdx(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${idx}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [idx]);

  const choose = (it: Item | undefined) => {
    if (!it) return;
    close();
    setTimeout(it.run, 0);
  };

  let lastGroup = '';
  return (
    <Modal open={open} onClose={close} align="top" className="max-w-xl">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="h-4 w-4 text-muted" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setIdx((i) => Math.min(i + 1, items.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIdx((i) => Math.max(i - 1, 0));
            } else if (e.key === 'Enter') choose(items[idx]);
          }}
          placeholder="Search canvases, workspaces, templates, actions…"
          aria-label="Search"
          className="h-12 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-muted"
        />
        <kbd className="rounded border border-line px-1.5 text-[10px] text-muted">Esc</kbd>
      </div>
      <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-2">
        {!items.length && <p className="py-10 text-center text-sm text-muted">No results for “{q}”</p>}
        {items.map((it, i) => {
          const header = it.group !== lastGroup;
          lastGroup = it.group;
          return (
            <div key={it.id}>
              {header && <div className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted">{it.group}</div>}
              <button data-idx={i} onMouseMove={() => setIdx(i)} onClick={() => choose(it)} className={cn('flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left', i === idx ? 'bg-primary/15' : 'hover:bg-surface2')}>
                <span className="text-muted">{it.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">{it.title}</span>
                  {it.subtitle && <span className="block truncate text-[11px] text-muted">{it.subtitle}</span>}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
