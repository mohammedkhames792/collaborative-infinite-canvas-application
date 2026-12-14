import type { CanvasComment, CanvasData, CanvasElement, Connector } from '@/types';
import { importSchema } from '@/lib/schemas';
import { createElement } from '@/lib/elements';
import { MAX_ZOOM, MIN_ZOOM } from '@/constants';
import { clamp } from '@/utils/geometry';
import { uid } from '@/utils/format';

export const MAX_IMPORT_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_DATA_LENGTH = 20 * 1024 * 1024;
const MAX_TEXT_LENGTH = 10_000;
const COLOR_RE = /^(?:transparent|auto|#[\da-f]{3,8}|(?:rgba?|hsla?)\([\d.%\s,\/+\-]+\))$/i;
const IMAGE_DATA_RE = /^data:image\/[a-z0-9.+-]+(?:;[^,\s]*)?,/i;

export function serializeCanvas(name: string, data: Omit<CanvasData, 'v'>): string {
  return JSON.stringify({ app: 'lumina', version: 1, name, exportedAt: new Date().toISOString(), data: { ...data } }, null, 2);
}

const str = (v: unknown): v is string => typeof v === 'string';
const numb = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const safeColor = (v: unknown): v is string => str(v) && v.length <= 64 && COLOR_RE.test(v.trim());
const shortId = (v: unknown, fallback: string) => (str(v) && v.trim() ? v.slice(0, 128) : fallback);

function normalizeElement(raw: Record<string, unknown>): CanvasElement {
  const type = raw.type as CanvasElement['type'];
  const el = createElement(type, {
    id: raw.id as string,
    x: raw.x as number,
    y: raw.y as number,
    w: Math.max(1, raw.w as number),
    h: Math.max(1, raw.h as number),
  });

  if (numb(raw.rotation)) el.rotation = ((raw.rotation % 360) + 360) % 360;
  if (numb(raw.strokeWidth)) el.strokeWidth = clamp(raw.strokeWidth, 0, 32);
  if (numb(raw.fontSize)) el.fontSize = clamp(raw.fontSize, 8, 120);
  if (numb(raw.createdAt) && raw.createdAt > 0) el.createdAt = raw.createdAt;
  if (safeColor(raw.fill)) el.fill = raw.fill.trim();
  if (safeColor(raw.stroke)) el.stroke = raw.stroke.trim();
  if (str(raw.text)) el.text = raw.text.slice(0, MAX_TEXT_LENGTH);
  if (safeColor(raw.textColor)) el.textColor = raw.textColor.trim();
  if (str(raw.src) && raw.src.length <= MAX_IMAGE_DATA_LENGTH) el.src = raw.src;
  if (str(raw.authorId)) el.authorId = raw.authorId.slice(0, 128);
  if (raw.fontWeight === 'bold' || raw.fontWeight === 'normal') el.fontWeight = raw.fontWeight;
  if (raw.align === 'left' || raw.align === 'center' || raw.align === 'right') el.align = raw.align;
  if (typeof raw.locked === 'boolean') el.locked = raw.locked;
  return el;
}

function normalizeReply(raw: unknown): CanvasComment['replies'][number] | null {
  if (!record(raw) || !str(raw.text) || !raw.text.trim()) return null;
  return {
    id: shortId(raw.id, uid('r')),
    authorId: shortId(raw.authorId, 'unknown'),
    text: raw.text.slice(0, 2_000),
    createdAt: numb(raw.createdAt) && raw.createdAt > 0 ? raw.createdAt : Date.now(),
  };
}

export function parseCanvasJson(text: string): { ok: true; name: string; data: CanvasData } | { ok: false; error: string } {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: 'That file is too large to import (maximum 25 MB).' };

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }

  // Tolerate raw { elements, connectors } payloads as well as Lumina exports.
  const wrapped = record(json) && 'data' in json ? json : { data: json };
  const parsed = importSchema.safeParse(wrapped);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `Invalid canvas file: ${issue?.path.join('.') || 'root'} – ${issue?.message ?? 'unexpected format'}` };
  }

  const rawEls = (wrapped as { data: { elements: Record<string, unknown>[] } }).data.elements;
  const elementIds = new Set<string>();
  for (const el of rawEls) {
    if (elementIds.has(el.id as string)) return { ok: false, error: 'Invalid canvas file: duplicate element IDs were found.' };
    elementIds.add(el.id as string);
    if (el.type === 'image' && (!str(el.src) || el.src.length > MAX_IMAGE_DATA_LENGTH || !IMAGE_DATA_RE.test(el.src))) {
      return { ok: false, error: 'Images in an import must be embedded in the file; remote image URLs are not supported.' };
    }
  }

  const elements = rawEls.map(normalizeElement);
  const src = parsed.data.data;
  const rawConnectors = ((wrapped as { data: { connectors?: Record<string, unknown>[] } }).data.connectors ?? [])
    .filter((c) => elementIds.has(c.from as string) && elementIds.has(c.to as string) && c.from !== c.to);
  const connectorIds = new Set<string>();
  const connectors: Connector[] = rawConnectors.map((c) => {
    let id = shortId(c.id, uid('c'));
    if (connectorIds.has(id)) id = uid('c');
    connectorIds.add(id);
    return {
      id,
      from: c.from as string,
      to: c.to as string,
      style: c.style === 'straight' || c.style === 'elbow' ? c.style : 'curved',
      color: safeColor(c.color) ? c.color.trim() : '#94A3B8',
      width: numb(c.width) ? clamp(c.width, 1, 8) : 2,
      dashed: c.dashed === true,
      startArrow: c.startArrow === true,
      endArrow: c.endArrow !== false,
      label: str(c.label) ? c.label.slice(0, 40) : '',
    };
  });

  const commentIds = new Set<string>();
  const comments: CanvasComment[] = ((src.comments ?? []) as unknown[]).flatMap((value) => {
    if (!record(value) || !str(value.text) || !numb(value.x) || !numb(value.y)) return [];
    let id = shortId(value.id, uid('cm'));
    if (commentIds.has(id)) id = uid('cm');
    commentIds.add(id);
    const elementId = str(value.elementId) && elementIds.has(value.elementId) ? value.elementId : undefined;
    const replies = Array.isArray(value.replies) ? value.replies.map(normalizeReply).filter((r): r is CanvasComment['replies'][number] => !!r).slice(0, 200) : [];
    return [{
      id,
      x: clamp(value.x, -5_000_000, 5_000_000),
      y: clamp(value.y, -5_000_000, 5_000_000),
      elementId,
      ox: numb(value.ox) ? clamp(value.ox, -50_000, 50_000) : undefined,
      oy: numb(value.oy) ? clamp(value.oy, -50_000, 50_000) : undefined,
      authorId: shortId(value.authorId, 'unknown'),
      text: value.text.slice(0, 2_000),
      createdAt: numb(value.createdAt) && value.createdAt > 0 ? value.createdAt : Date.now(),
      resolved: value.resolved === true,
      replies,
    }];
  });

  const viewport = src.viewport
    ? {
        x: clamp(src.viewport.x, -5_000_000, 5_000_000),
        y: clamp(src.viewport.y, -5_000_000, 5_000_000),
        zoom: clamp(src.viewport.zoom, MIN_ZOOM, MAX_ZOOM),
      }
    : null;

  return {
    ok: true,
    name: parsed.data.name?.trim().slice(0, 120) || 'Imported canvas',
    data: { v: 1, elements, connectors, comments, viewport },
  };
}
