import { create } from 'zustand';
import { toast } from 'sonner';
import type { CanvasComment, CanvasElement, Connector, Viewport } from '@/types';
import { useHistoryStore, type HistorySnapshot } from '@/stores/historyStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useCollabStore } from '@/stores/collabStore';
import { flushSave, loadCanvasData, saveCanvasData, scheduleSave } from '@/services/canvasStorage';
import { getActorId } from '@/lib/actor';
import { aabb, centerOf, pointInRect, unionRects, type Point } from '@/utils/geometry';
import { uid } from '@/utils/format';

interface Clipboard {
  elements: CanvasElement[];
  connectors: Connector[];
}

interface CanvasState {
  workspaceId: string | null;
  canvasId: string | null;
  elements: CanvasElement[];
  connectors: Connector[];
  comments: CanvasComment[];
  viewport: Viewport;
  viewSize: { w: number; h: number };
  needsFit: boolean;
  selectedIds: string[];
  selectedConnectorId: string | null;
  editingId: string | null;
  clipboard: Clipboard | null;
  pasteCount: number;
  saveStatus: 'saved' | 'saving' | 'error';

  load: (workspaceId: string, canvasId: string) => void;
  unload: () => void;
  setViewSize: (w: number, h: number) => void;
  setViewport: (v: Viewport) => void;
  clearNeedsFit: () => void;

  commit: (key?: string) => void;
  undo: () => void;
  redo: () => void;

  select: (ids: string[]) => void;
  toggleSelect: (id: string) => void;
  selectAll: () => void;
  selectConnector: (id: string | null) => void;
  setEditing: (id: string | null) => void;

  addElement: (el: CanvasElement, opts?: { history?: boolean; select?: boolean; edit?: boolean }) => void;
  addContent: (elements: CanvasElement[], connectors: Connector[], opts?: { select?: boolean }) => void;
  patchElements: (patches: Record<string, Partial<CanvasElement>>) => void;
  updateSelected: (patch: Partial<CanvasElement>, key?: string) => void;
  updateElement: (id: string, patch: Partial<CanvasElement>, key?: string) => void;
  commitText: (id: string, text: string) => void;
  deleteElements: (ids: string[]) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  copySelected: () => boolean;
  cutSelected: () => void;
  paste: (at?: Point) => void;
  nudgeSelected: (dx: number, dy: number) => void;
  reorder: (dir: 'front' | 'back') => void;
  toggleLock: () => void;

  addConnector: (from: string, to: string, patch?: Partial<Connector>) => string | null;
  updateConnector: (id: string, patch: Partial<Connector>, key?: string) => void;
  deleteConnector: (id: string) => void;

  addComment: (c: Omit<CanvasComment, 'id' | 'createdAt' | 'resolved' | 'replies' | 'authorId' | 'text'>, text: string) => string;
  addReply: (commentId: string, text: string, authorId?: string) => void;
  resolveComment: (id: string, resolved: boolean) => void;
  deleteComment: (id: string) => void;
}

const snap = (s: CanvasState): HistorySnapshot => ({ elements: s.elements, connectors: s.connectors });
const LABEL: Record<string, string> = {
  sticky: 'a sticky note',
  text: 'a text block',
  rect: 'a rectangle',
  ellipse: 'a circle',
  diamond: 'a diamond',
  triangle: 'a triangle',
  arrow: 'an arrow',
  line: 'a line',
  image: 'an image',
  frame: 'a frame',
};

/** Selected ids plus everything that sits inside selected frames. */
function withFrameChildren(elements: CanvasElement[], ids: string[]): string[] {
  const set = new Set(ids);
  for (const f of elements) {
    if (f.type !== 'frame' || !ids.includes(f.id)) continue;
    const fr = aabb(f);
    for (const c of elements) if (c.id !== f.id && pointInRect(centerOf(aabb(c)), fr)) set.add(c.id);
  }
  return [...set];
}

export const useCanvasStore = create<CanvasState>((set, get) => {
  const log = (text: string) => {
    const s = get();
    if (s.workspaceId) useCollabStore.getState().logActivity({ workspaceId: s.workspaceId, canvasId: s.canvasId ?? undefined, text });
  };

  const cloneContent = (elements: CanvasElement[], connectors: Connector[], dx: number, dy: number) => {
    const map = new Map<string, string>();
    const actor = getActorId();
    const els = elements.map((e) => {
      const id = uid('e');
      map.set(e.id, id);
      return { ...e, id, x: e.x + dx, y: e.y + dy, authorId: actor, createdAt: Date.now(), locked: false };
    });
    const cons = connectors
      .filter((c) => map.has(c.from) && map.has(c.to))
      .map((c) => ({ ...c, id: uid('c'), from: map.get(c.from)!, to: map.get(c.to)! }));
    return { els, cons };
  };

  return {
    workspaceId: null,
    canvasId: null,
    elements: [],
    connectors: [],
    comments: [],
    viewport: { x: 0, y: 0, zoom: 1 },
    viewSize: { w: 0, h: 0 },
    needsFit: false,
    selectedIds: [],
    selectedConnectorId: null,
    editingId: null,
    clipboard: null,
    pasteCount: 0,
    saveStatus: 'saved',

    load(workspaceId, canvasId) {
      if (get().canvasId === canvasId) return;
      flushSave();
      const { data, corrupt } = loadCanvasData(canvasId);
      if (corrupt) toast.error('This canvas data was unreadable. A backup was kept in local storage.');
      useHistoryStore.getState().clear();
      set({
        workspaceId,
        canvasId,
        elements: data.elements,
        connectors: data.connectors,
        comments: data.comments,
        viewport: data.viewport ?? { x: 0, y: 0, zoom: 1 },
        needsFit: !data.viewport,
        selectedIds: [],
        selectedConnectorId: null,
        editingId: null,
        saveStatus: 'saved',
      });
    },
    unload() {
      flushSave();
      set({ canvasId: null, workspaceId: null, elements: [], connectors: [], comments: [], selectedIds: [], selectedConnectorId: null, editingId: null });
    },
    setViewSize: (w, h) => set({ viewSize: { w, h } }),
    setViewport: (viewport) => set({ viewport }),
    clearNeedsFit: () => set({ needsFit: false }),

    commit: (key) => useHistoryStore.getState().push(snap(get()), key),
    undo() {
      const prev = useHistoryStore.getState().popUndo(snap(get()));
      if (!prev) return;
      set((s) => ({
        elements: prev.elements,
        connectors: prev.connectors,
        selectedIds: s.selectedIds.filter((id) => prev.elements.some((e) => e.id === id)),
        selectedConnectorId: prev.connectors.some((c) => c.id === s.selectedConnectorId) ? s.selectedConnectorId : null,
        editingId: null,
      }));
    },
    redo() {
      const next = useHistoryStore.getState().popRedo(snap(get()));
      if (!next) return;
      set((s) => ({
        elements: next.elements,
        connectors: next.connectors,
        selectedIds: s.selectedIds.filter((id) => next.elements.some((e) => e.id === id)),
        selectedConnectorId: next.connectors.some((c) => c.id === s.selectedConnectorId) ? s.selectedConnectorId : null,
        editingId: null,
      }));
    },

    select: (ids) => set({ selectedIds: ids, selectedConnectorId: null }),
    toggleSelect: (id) =>
      set((s) => ({
        selectedConnectorId: null,
        selectedIds: s.selectedIds.includes(id) ? s.selectedIds.filter((x) => x !== id) : [...s.selectedIds, id],
      })),
    selectAll: () => set((s) => ({ selectedIds: s.elements.map((e) => e.id), selectedConnectorId: null })),
    selectConnector: (id) => set({ selectedConnectorId: id, selectedIds: [] }),
    setEditing: (id) => set({ editingId: id }),

    addElement(el, opts = {}) {
      if (opts.history !== false) get().commit();
      set((s) => ({
        elements: [...s.elements, el],
        selectedIds: opts.select === false ? s.selectedIds : [el.id],
        selectedConnectorId: null,
        editingId: opts.edit ? el.id : s.editingId,
      }));
      log(`added ${LABEL[el.type] ?? 'an element'}`);
    },
    addContent(elements, connectors, opts = {}) {
      get().commit();
      set((s) => ({
        elements: [...s.elements, ...elements],
        connectors: [...s.connectors, ...connectors],
        selectedIds: opts.select === false ? s.selectedIds : elements.map((e) => e.id),
        selectedConnectorId: null,
      }));
    },
    patchElements(patches) {
      if (!Object.keys(patches).length) return;
      set((s) => ({ elements: s.elements.map((e) => (patches[e.id] ? { ...e, ...patches[e.id] } : e)) }));
    },
    updateSelected(patch, key = 'props') {
      const ids = get().selectedIds;
      if (!ids.length) return;
      get().commit(key);
      set((s) => ({ elements: s.elements.map((e) => (ids.includes(e.id) ? { ...e, ...patch } : e)) }));
    },
    updateElement(id, patch, key) {
      get().commit(key);
      set((s) => ({ elements: s.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
    },
    commitText(id, text) {
      const el = get().elements.find((e) => e.id === id);
      set({ editingId: null });
      if (!el) return;
      if (el.type === 'text' && !text.trim()) {
        get().deleteElements([id]);
        return;
      }
      if (el.text !== text) get().updateElement(id, { text });
    },
    deleteElements(ids) {
      if (!ids.length) return;
      get().commit();
      const idSet = new Set(ids);
      set((s) => ({
        elements: s.elements.filter((e) => !idSet.has(e.id)),
        connectors: s.connectors.filter((c) => !idSet.has(c.from) && !idSet.has(c.to)),
        comments: s.comments.map((c) => {
          if (!c.elementId || !idSet.has(c.elementId)) return c;
          const el = s.elements.find((e) => e.id === c.elementId);
          return { ...c, elementId: undefined, x: el ? el.x + (c.ox ?? 0) : c.x, y: el ? el.y + (c.oy ?? 0) : c.y };
        }),
        selectedIds: s.selectedIds.filter((x) => !idSet.has(x)),
        editingId: null,
      }));
      log(`deleted ${ids.length} element${ids.length > 1 ? 's' : ''}`);
    },
    deleteSelected() {
      const s = get();
      if (s.selectedConnectorId) {
        get().deleteConnector(s.selectedConnectorId);
        return;
      }
      get().deleteElements(s.selectedIds.filter((id) => !s.elements.find((e) => e.id === id)?.locked));
    },
    duplicateSelected() {
      const s = get();
      const ids = withFrameChildren(s.elements, s.selectedIds);
      if (!ids.length) return;
      const src = s.elements.filter((e) => ids.includes(e.id));
      const { els, cons } = cloneContent(src, s.connectors, 32, 32);
      get().addContent(els, cons);
      log(`duplicated ${els.length} element${els.length > 1 ? 's' : ''}`);
    },
    copySelected() {
      const s = get();
      const ids = withFrameChildren(s.elements, s.selectedIds);
      if (!ids.length) return false;
      set({
        clipboard: {
          elements: s.elements.filter((e) => ids.includes(e.id)).map((e) => ({ ...e })),
          connectors: s.connectors.filter((c) => ids.includes(c.from) && ids.includes(c.to)).map((c) => ({ ...c })),
        },
        pasteCount: 0,
      });
      return true;
    },
    cutSelected() {
      if (get().copySelected()) get().deleteSelected();
    },
    paste(at) {
      const cb = get().clipboard;
      if (!cb || !cb.elements.length) return;
      let dx: number;
      let dy: number;
      if (at) {
        const b = unionRects(cb.elements.map(aabb))!;
        dx = at.x - (b.x + b.w / 2);
        dy = at.y - (b.y + b.h / 2);
      } else {
        const n = get().pasteCount + 1;
        dx = 28 * n;
        dy = 28 * n;
        set({ pasteCount: n });
      }
      const { els, cons } = cloneContent(cb.elements, cb.connectors, dx, dy);
      get().addContent(els, cons);
      log(`pasted ${els.length} element${els.length > 1 ? 's' : ''}`);
    },
    nudgeSelected(dx, dy) {
      const s = get();
      const patches: Record<string, Partial<CanvasElement>> = {};
      withFrameChildren(s.elements, s.selectedIds).forEach((id) => {
        const e = s.elements.find((x) => x.id === id);
        if (e && !e.locked) patches[id] = { x: e.x + dx, y: e.y + dy };
      });
      if (!Object.keys(patches).length) return;
      get().commit('nudge');
      get().patchElements(patches);
    },
    reorder(dir) {
      const ids = get().selectedIds;
      if (!ids.length) return;
      get().commit();
      set((s) => {
        const sel = s.elements.filter((e) => ids.includes(e.id));
        const rest = s.elements.filter((e) => !ids.includes(e.id));
        return { elements: dir === 'front' ? [...rest, ...sel] : [...sel, ...rest] };
      });
    },
    toggleLock() {
      const s = get();
      const sel = s.elements.filter((e) => s.selectedIds.includes(e.id));
      if (!sel.length) return;
      const lock = !sel.every((e) => e.locked);
      get().updateSelected({ locked: lock }, 'lock');
      toast(lock ? 'Locked' : 'Unlocked');
    },

    addConnector(from, to, patch = {}) {
      const s = get();
      if (from === to) return null;
      if (s.connectors.some((c) => (c.from === from && c.to === to) || (c.from === to && c.to === from))) {
        toast('These elements are already connected');
        return null;
      }
      const c: Connector = {
        id: uid('c'),
        from,
        to,
        style: 'curved',
        color: '#94A3B8',
        width: 2,
        dashed: false,
        startArrow: false,
        endArrow: true,
        label: '',
        ...patch,
      };
      get().commit();
      set((st) => ({ connectors: [...st.connectors, c], selectedConnectorId: c.id, selectedIds: [] }));
      log('connected two elements');
      return c.id;
    },
    updateConnector(id, patch, key = 'connector') {
      get().commit(key);
      set((s) => ({ connectors: s.connectors.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
    },
    deleteConnector(id) {
      get().commit();
      set((s) => ({ connectors: s.connectors.filter((c) => c.id !== id), selectedConnectorId: null }));
    },

    addComment(c, text) {
      const comment: CanvasComment = { ...c, id: uid('cm'), authorId: getActorId(), text, createdAt: Date.now(), resolved: false, replies: [] };
      set((s) => ({ comments: [...s.comments, comment] }));
      log('left a comment');
      return comment.id;
    },
    addReply(commentId, text, authorId) {
      const reply = { id: uid('r'), authorId: authorId ?? getActorId(), text, createdAt: Date.now() };
      set((s) => ({ comments: s.comments.map((c) => (c.id === commentId ? { ...c, replies: [...c.replies, reply] } : c)) }));
    },
    resolveComment: (id, resolved) => set((s) => ({ comments: s.comments.map((c) => (c.id === id ? { ...c, resolved } : c)) })),
    deleteComment: (id) => set((s) => ({ comments: s.comments.filter((c) => c.id !== id) })),
  };
});

/* ---------- Debounced auto-save ---------- */
let contentDirty = false;

function persistNow() {
  const s = useCanvasStore.getState();
  if (!s.canvasId) return;
  const ok = saveCanvasData(s.canvasId, { v: 1, elements: s.elements, connectors: s.connectors, comments: s.comments, viewport: s.viewport });
  if (!ok) toast.error('Could not save: browser storage is full or unavailable.');
  if (ok && contentDirty && s.workspaceId) {
    useWorkspaceStore.getState().touchCanvas(s.workspaceId, s.canvasId, { elementCount: s.elements.length, updatedAt: Date.now() });
  }
  contentDirty = false;
  useCanvasStore.setState({ saveStatus: ok ? 'saved' : 'error' });
}

useCanvasStore.subscribe((s, p) => {
  if (!s.canvasId || s.canvasId !== p.canvasId) return;
  const content = s.elements !== p.elements || s.connectors !== p.connectors || s.comments !== p.comments;
  if (!content && s.viewport === p.viewport) return;
  if (content) {
    contentDirty = true;
    if (s.saveStatus !== 'saving') useCanvasStore.setState({ saveStatus: 'saving' });
  }
  scheduleSave(persistNow);
});

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', flushSave);
  window.addEventListener('pagehide', flushSave);
}

export const saveNow = () => flushSave();
