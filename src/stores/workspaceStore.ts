import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CanvasData, CanvasMeta, User, Workspace } from '@/types';
import { STORAGE_KEYS, WORKSPACE_COLORS } from '@/constants';
import { deleteCanvasData, emptyCanvasData, flushSave, loadCanvasData, saveCanvasData } from '@/services/canvasStorage';
import { getTemplate } from '@/services/templates';
import { uid } from '@/utils/format';

interface WorkspaceState {
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  ensureSeed: (user: User) => void;
  setActive: (id: string) => void;
  createWorkspace: (name: string, ownerId: string) => Workspace;
  renameWorkspace: (id: string, name: string) => void;
  deleteWorkspace: (id: string) => void;
  duplicateWorkspace: (id: string) => Workspace | null;
  createCanvas: (wid: string, name: string, opts?: { folderId?: string | null; data?: Partial<CanvasData> }) => CanvasMeta | null;
  renameCanvas: (wid: string, cid: string, name: string) => void;
  deleteCanvas: (wid: string, cid: string) => void;
  duplicateCanvas: (wid: string, cid: string) => CanvasMeta | null;
  moveCanvas: (wid: string, cid: string, folderId: string | null) => void;
  toggleStar: (wid: string, cid: string) => void;
  createFolder: (wid: string, name: string) => void;
  renameFolder: (wid: string, fid: string, name: string) => void;
  deleteFolder: (wid: string, fid: string) => void;
  touchCanvas: (wid: string, cid: string, patch: Partial<CanvasMeta>) => void;
  markOpened: (wid: string, cid: string) => void;
}

const newMeta = (name: string, folderId: string | null, count: number): CanvasMeta => ({
  id: uid('cv'),
  name,
  folderId,
  createdAt: Date.now(),
  updatedAt: Date.now(),
  elementCount: count,
  starred: false,
});

const mapWs = (list: Workspace[], id: string, fn: (w: Workspace) => Workspace) => list.map((w) => (w.id === id ? fn(w) : w));

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      workspaces: [],
      activeWorkspaceId: null,

      ensureSeed(user) {
        const state = get();
        const owned = state.workspaces.filter((w) => w.ownerId === user.id);
        if (owned.length) {
          // The active workspace is global local state; never leave it pointing at
          // another locally stored account after switching users.
          if (!owned.some((w) => w.id === state.activeWorkspaceId)) set({ activeWorkspaceId: owned[0].id });
          return;
        }
        const now = Date.now();
        const mk = (name: string, color: string): Workspace => ({
          id: uid('ws'),
          name,
          color,
          ownerId: user.id,
          createdAt: now,
          updatedAt: now,
          lastOpenedAt: now,
          folders: [],
          canvases: [],
        });
        const addFrom = (ws: Workspace, name: string, templateId: string, folderId: string | null = null) => {
          const t = getTemplate(templateId);
          const content = t ? t.build(user.id) : { elements: [], connectors: [] };
          const meta = newMeta(name, folderId, content.elements.length);
          saveCanvasData(meta.id, { ...emptyCanvasData(), ...content });
          ws.canvases.push(meta);
        };
        const studio = mk('Product Studio', WORKSPACE_COLORS[0]);
        const folder = { id: uid('f'), name: 'Planning' };
        studio.folders.push(folder);
        addFrom(studio, 'Q3 Brainstorm', 'brainstorm');
        addFrom(studio, 'Product Roadmap', 'planning', folder.id);
        addFrom(studio, 'Sprint Board', 'kanban', folder.id);
        addFrom(studio, 'Onboarding Flow', 'flowchart');
        const personal = mk('Personal Notes', WORKSPACE_COLORS[2]);
        addFrom(personal, 'Weekly Sync', 'meeting');
        addFrom(personal, 'Ideas Mind Map', 'mindmap');
        set((s) => ({ workspaces: [...s.workspaces, studio, personal], activeWorkspaceId: studio.id }));
      },

      setActive: (id) => set({ activeWorkspaceId: id }),

      createWorkspace(name, ownerId) {
        const now = Date.now();
        const ws: Workspace = {
          id: uid('ws'),
          name,
          color: WORKSPACE_COLORS[get().workspaces.length % WORKSPACE_COLORS.length],
          ownerId,
          createdAt: now,
          updatedAt: now,
          lastOpenedAt: now,
          folders: [],
          canvases: [],
        };
        const meta = newMeta('Untitled canvas', null, 0);
        saveCanvasData(meta.id, emptyCanvasData());
        ws.canvases.push(meta);
        set((s) => ({ workspaces: [...s.workspaces, ws], activeWorkspaceId: ws.id }));
        return ws;
      },

      renameWorkspace: (id, name) => set((s) => ({ workspaces: mapWs(s.workspaces, id, (w) => ({ ...w, name, updatedAt: Date.now() })) })),

      deleteWorkspace(id) {
        // Flush the debounced canvas write first, otherwise unmounting the current
        // canvas could recreate its storage key after this workspace is deleted.
        flushSave();
        const ws = get().workspaces.find((w) => w.id === id);
        ws?.canvases.forEach((c) => deleteCanvasData(c.id));
        set((s) => {
          const workspaces = s.workspaces.filter((w) => w.id !== id);
          const fallback = workspaces.find((w) => w.ownerId === ws?.ownerId)?.id ?? null;
          return {
            workspaces,
            activeWorkspaceId: s.activeWorkspaceId === id ? fallback : s.activeWorkspaceId,
          };
        });
      },

      duplicateWorkspace(id) {
        flushSave();
        const src = get().workspaces.find((w) => w.id === id);
        if (!src) return null;
        const folderMap = new Map<string, string>();
        const folders = src.folders.map((f) => {
          const nf = { ...f, id: uid('f') };
          folderMap.set(f.id, nf.id);
          return nf;
        });
        const canvases = src.canvases.map((c) => {
          const nc: CanvasMeta = { ...c, id: uid('cv'), folderId: c.folderId ? (folderMap.get(c.folderId) ?? null) : null, createdAt: Date.now(), updatedAt: Date.now() };
          saveCanvasData(nc.id, loadCanvasData(c.id).data);
          return nc;
        });
        const copy: Workspace = { ...src, id: uid('ws'), name: `${src.name} (copy)`, folders, canvases, createdAt: Date.now(), updatedAt: Date.now(), lastOpenedAt: Date.now() };
        set((s) => ({ workspaces: [...s.workspaces, copy] }));
        return copy;
      },

      createCanvas(wid, name, opts = {}) {
        const ws = get().workspaces.find((w) => w.id === wid);
        if (!ws) return null;
        const data: CanvasData = { ...emptyCanvasData(), ...opts.data, v: 1 };
        const meta = newMeta(name, opts.folderId ?? null, data.elements.length);
        saveCanvasData(meta.id, data);
        set((s) => ({ workspaces: mapWs(s.workspaces, wid, (w) => ({ ...w, canvases: [...w.canvases, meta], updatedAt: Date.now() })) }));
        return meta;
      },

      renameCanvas: (wid, cid, name) =>
        set((s) => ({ workspaces: mapWs(s.workspaces, wid, (w) => ({ ...w, canvases: w.canvases.map((c) => (c.id === cid ? { ...c, name, updatedAt: Date.now() } : c)) })) })),

      deleteCanvas(wid, cid) {
        flushSave();
        deleteCanvasData(cid);
        set((s) => ({ workspaces: mapWs(s.workspaces, wid, (w) => ({ ...w, canvases: w.canvases.filter((c) => c.id !== cid) })) }));
      },

      duplicateCanvas(wid, cid) {
        flushSave();
        const ws = get().workspaces.find((w) => w.id === wid);
        const src = ws?.canvases.find((c) => c.id === cid);
        if (!ws || !src) return null;
        const meta: CanvasMeta = { ...src, id: uid('cv'), name: `${src.name} (copy)`, createdAt: Date.now(), updatedAt: Date.now(), starred: false };
        saveCanvasData(meta.id, loadCanvasData(cid).data);
        set((s) => ({ workspaces: mapWs(s.workspaces, wid, (w) => ({ ...w, canvases: [...w.canvases, meta] })) }));
        return meta;
      },

      moveCanvas: (wid, cid, folderId) =>
        set((s) => ({ workspaces: mapWs(s.workspaces, wid, (w) => ({ ...w, canvases: w.canvases.map((c) => (c.id === cid ? { ...c, folderId } : c)) })) })),

      toggleStar: (wid, cid) =>
        set((s) => ({ workspaces: mapWs(s.workspaces, wid, (w) => ({ ...w, canvases: w.canvases.map((c) => (c.id === cid ? { ...c, starred: !c.starred } : c)) })) })),

      createFolder: (wid, name) => set((s) => ({ workspaces: mapWs(s.workspaces, wid, (w) => ({ ...w, folders: [...w.folders, { id: uid('f'), name }] })) })),
      renameFolder: (wid, fid, name) =>
        set((s) => ({ workspaces: mapWs(s.workspaces, wid, (w) => ({ ...w, folders: w.folders.map((f) => (f.id === fid ? { ...f, name } : f)) })) })),
      deleteFolder: (wid, fid) =>
        set((s) => ({
          workspaces: mapWs(s.workspaces, wid, (w) => ({
            ...w,
            folders: w.folders.filter((f) => f.id !== fid),
            canvases: w.canvases.map((c) => (c.folderId === fid ? { ...c, folderId: null } : c)),
          })),
        })),

      touchCanvas: (wid, cid, patch) =>
        set((s) => ({ workspaces: mapWs(s.workspaces, wid, (w) => ({ ...w, canvases: w.canvases.map((c) => (c.id === cid ? { ...c, ...patch } : c)) })) })),

      markOpened: (wid, cid) =>
        set((s) => ({
          activeWorkspaceId: wid,
          workspaces: mapWs(s.workspaces, wid, (w) => ({
            ...w,
            lastOpenedAt: Date.now(),
            canvases: w.canvases.map((c) => (c.id === cid ? { ...c } : c)),
          })),
        })),
    }),
    {
      name: STORAGE_KEYS.workspaces,
      version: 1,
      partialize: (s) => ({ workspaces: s.workspaces, activeWorkspaceId: s.activeWorkspaceId }),
    },
  ),
);
