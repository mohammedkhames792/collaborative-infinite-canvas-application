import { toast } from 'sonner';
import { useCanvasStore } from '@/stores/canvasStore';
import { useUiStore } from '@/stores/uiStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useAuthStore } from '@/stores/authStore';
import { useCollabStore } from '@/stores/collabStore';
import { createElement } from '@/lib/elements';
import { getActorId } from '@/lib/actor';
import { renderCanvasToBlob } from '@/lib/exportPng';
import { MAX_IMPORT_BYTES, parseCanvasJson, serializeCanvas } from '@/lib/exportJson';
import { centerOnRect, viewCenterWorld } from '@/lib/viewport';
import { getTemplate } from '@/services/templates';
import { navigate } from '@/hooks/useRoute';
import { downloadBlob, safeFileName } from '@/utils/format';
import { aabb, unionRects, type Point } from '@/utils/geometry';

function currentCanvasName(): string {
  const { workspaceId, canvasId } = useCanvasStore.getState();
  const ws = useWorkspaceStore.getState().workspaces.find((w) => w.id === workspaceId);
  return ws?.canvases.find((c) => c.id === canvasId)?.name ?? 'canvas';
}

const MAX_IMAGE_FILE_BYTES = 20 * 1024 * 1024;

async function readImageFile(file: File): Promise<{ src: string; w: number; h: number }> {
  const url = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('Unsupported image'));
    i.src = url;
  });
  const iw = img.naturalWidth || 300;
  const ih = img.naturalHeight || 200;
  const max = 1600;
  const scale = Math.min(1, max / Math.max(iw, ih));
  let src = url;
  if (scale < 1 || file.size > 900 * 1024) {
    // downscale big images so autosave stays fast & within storage quota
    const c = document.createElement('canvas');
    c.width = Math.round(iw * scale);
    c.height = Math.round(ih * scale);
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
    src = c.toDataURL('image/webp', 0.88);
  }
  return { src, w: iw, h: ih };
}

export async function insertImageFile(file: File, at?: Point) {
  if (!file.type.startsWith('image/')) {
    toast.error('Only image files can be added to the canvas.');
    return;
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    toast.error('Choose an image smaller than 20 MB.');
    return;
  }
  try {
    const { src, w, h } = await readImageFile(file);
    const scale = Math.min(1, 360 / Math.max(w, h));
    const dw = Math.max(1, Math.round(w * scale));
    const dh = Math.max(1, Math.round(h * scale));
    const p = at ?? viewCenterWorld();
    const el = createElement('image', { src, x: p.x - dw / 2, y: p.y - dh / 2, w: dw, h: dh, text: file.name });
    useCanvasStore.getState().addElement(el);
    useUiStore.getState().patch({ tool: 'select' });
  } catch {
    toast.error('That image could not be loaded.');
  }
}

export async function exportPng() {
  const { elements, connectors } = useCanvasStore.getState();
  if (!elements.length) return toast.info('Nothing to export yet — add something to the canvas first.');
  const id = toast.loading('Rendering PNG…');
  try {
    const blob = await renderCanvasToBlob(elements, connectors, useUiStore.getState().theme);
    if (!blob) throw new Error('render failed');
    downloadBlob(blob, `${safeFileName(currentCanvasName())}.png`);
    toast.success('PNG exported', { id });
  } catch {
    toast.error('Could not export PNG', { id });
  }
}

export function exportJson() {
  const { elements, connectors, comments, viewport } = useCanvasStore.getState();
  const name = currentCanvasName();
  downloadBlob(new Blob([serializeCanvas(name, { elements, connectors, comments, viewport })], { type: 'application/json' }), `${safeFileName(name)}.json`);
  toast.success('JSON exported');
}

/** Imports a JSON file as a NEW canvas (never overwrites existing data). */
export async function importJsonFile(file: File, workspaceId: string | null) {
  if (file.size > MAX_IMPORT_BYTES) return toast.error('That JSON file is too large to import (maximum 25 MB).');
  const ws = useWorkspaceStore.getState();
  const userId = useAuthStore.getState().user?.id;
  const owned = ws.workspaces.filter((w) => w.ownerId === userId);
  const wid = owned.find((w) => w.id === workspaceId)?.id ?? owned.find((w) => w.id === ws.activeWorkspaceId)?.id ?? owned[0]?.id;
  if (!wid) return toast.error('Create a workspace first.');

  try {
    const res = parseCanvasJson(await file.text());
    if (!res.ok) return toast.error(res.error);
    const meta = ws.createCanvas(wid, res.name, { data: res.data });
    if (!meta) return toast.error('Import failed.');
    useCollabStore.getState().logActivity({ workspaceId: wid, canvasId: meta.id, text: `imported “${meta.name}”` });
    toast.success(`Imported “${meta.name}” with ${res.data.elements.length} elements`);
    navigate(`/workspace/${wid}/${meta.id}`);
  } catch {
    toast.error('Could not read that JSON file.');
  }
}

export function createCanvasFromTemplate(workspaceId: string, templateId: string | null, name?: string, folderId: string | null = null) {
  const ws = useWorkspaceStore.getState();
  const t = templateId ? getTemplate(templateId) : null;
  const content = t ? t.build(getActorId()) : { elements: [], connectors: [] };
  const meta = ws.createCanvas(workspaceId, name ?? t?.name ?? 'Untitled canvas', { folderId, data: { ...content } });
  if (!meta) return null;
  useCollabStore.getState().logActivity({ workspaceId, canvasId: meta.id, text: `created “${meta.name}”` });
  navigate(`/workspace/${workspaceId}/${meta.id}`);
  return meta;
}

export function insertTemplate(templateId: string) {
  const t = getTemplate(templateId);
  if (!t) return;
  const content = t.build(getActorId());
  const b = unionRects(content.elements.map(aabb));
  if (!b) return;
  const c = viewCenterWorld();
  const dx = c.x - (b.x + b.w / 2);
  const dy = c.y - (b.y + b.h / 2);
  const els = content.elements.map((e) => ({ ...e, x: e.x + dx, y: e.y + dy }));
  useCanvasStore.getState().addContent(els, content.connectors);
  centerOnRect({ x: b.x + dx, y: b.y + dy, w: b.w, h: b.h });
  toast.success(`Inserted “${t.name}”`);
}
