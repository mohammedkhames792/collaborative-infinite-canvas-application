import type { CanvasElement, ConnectorStyle } from '@/types';

export interface Point {
  x: number;
  y: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Box = Pick<CanvasElement, 'x' | 'y' | 'w' | 'h' | 'rotation'>;
export type Side = 'top' | 'right' | 'bottom' | 'left';

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const snapTo = (v: number, g: number) => Math.round(v / g) * g;

export function rotateAround(p: Point, c: Point, deg: number): Point {
  const r = (deg * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  return { x: c.x + dx * cos - dy * sin, y: c.y + dx * sin + dy * cos };
}

export const centerOf = (b: Rect): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

export function aabb(b: Box): Rect {
  if (!b.rotation) return { x: b.x, y: b.y, w: b.w, h: b.h };
  const c = centerOf(b);
  const pts = [
    { x: b.x, y: b.y },
    { x: b.x + b.w, y: b.y },
    { x: b.x + b.w, y: b.y + b.h },
    { x: b.x, y: b.y + b.h },
  ].map((p) => rotateAround(p, c, b.rotation));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY };
}

export function unionRects(rects: Rect[]): Rect | null {
  if (!rects.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const r of rects) {
    minX = Math.min(minX, r.x);
    minY = Math.min(minY, r.y);
    maxX = Math.max(maxX, r.x + r.w);
    maxY = Math.max(maxY, r.y + r.h);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export const rectsIntersect = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export const rectContains = (outer: Rect, inner: Rect) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;

export const pointInRect = (p: Point, r: Rect) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

export function pointInBox(p: Point, b: Box, pad = 0): boolean {
  const c = centerOf(b);
  const l = b.rotation ? rotateAround(p, c, -b.rotation) : p;
  return Math.abs(l.x - c.x) <= b.w / 2 + pad && Math.abs(l.y - c.y) <= b.h / 2 + pad;
}

export function normRect(a: Point, b: Point): Rect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

const SIDE_VEC: Record<Side, Point> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

export function anchorPoint(b: Box, side: Side): Point & { nx: number; ny: number } {
  const c = centerOf(b);
  const v = SIDE_VEC[side];
  const local = { x: c.x + (v.x * b.w) / 2, y: c.y + (v.y * b.h) / 2 };
  const p = b.rotation ? rotateAround(local, c, b.rotation) : local;
  const n = b.rotation ? rotateAround({ x: v.x, y: v.y }, { x: 0, y: 0 }, b.rotation) : v;
  return { x: p.x, y: p.y, nx: n.x, ny: n.y };
}

export function pickSides(a: Box, b: Box): [Side, Side] {
  const ca = centerOf(a);
  const cb = centerOf(b);
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;
  const horizontal = Math.abs(dx) / ((a.w + b.w) / 2 || 1) >= Math.abs(dy) / ((a.h + b.h) / 2 || 1);
  if (horizontal) return dx >= 0 ? ['right', 'left'] : ['left', 'right'];
  return dy >= 0 ? ['bottom', 'top'] : ['top', 'bottom'];
}

export interface ConnectorGeometry {
  d: string;
  p1: Point;
  p2: Point;
  /** angle (radians) of an arrow head sitting on p1 */
  a1: number;
  /** angle (radians) of an arrow head sitting on p2 */
  a2: number;
  mid: Point;
}

export function connectorGeometry(a: Box, b: Box, style: ConnectorStyle): ConnectorGeometry {
  const [s1, s2] = pickSides(a, b);
  const A = anchorPoint(a, s1);
  const B = anchorPoint(b, s2);
  const p1 = { x: A.x, y: A.y };
  const p2 = { x: B.x, y: B.y };
  if (style === 'curved') {
    const k = Math.max(40, Math.hypot(p2.x - p1.x, p2.y - p1.y) / 2.5);
    const c1 = { x: p1.x + A.nx * k, y: p1.y + A.ny * k };
    const c2 = { x: p2.x + B.nx * k, y: p2.y + B.ny * k };
    return {
      d: `M ${p1.x} ${p1.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`,
      p1,
      p2,
      a1: Math.atan2(p1.y - c1.y, p1.x - c1.x),
      a2: Math.atan2(p2.y - c2.y, p2.x - c2.x),
      mid: { x: (p1.x + 3 * c1.x + 3 * c2.x + p2.x) / 8, y: (p1.y + 3 * c1.y + 3 * c2.y + p2.y) / 8 },
    };
  }
  let pts: Point[] = [p1, p2];
  if (style === 'elbow') {
    const horizontal = s1 === 'left' || s1 === 'right';
    if (horizontal) {
      const mx = (p1.x + p2.x) / 2;
      pts = [p1, { x: mx, y: p1.y }, { x: mx, y: p2.y }, p2];
    } else {
      const my = (p1.y + p2.y) / 2;
      pts = [p1, { x: p1.x, y: my }, { x: p2.x, y: my }, p2];
    }
    pts = pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 0.01);
    if (pts.length < 2) pts = [p1, p2];
  }
  const first = pts[1];
  const last = pts[pts.length - 2];
  const mid =
    pts.length === 4
      ? { x: (pts[1].x + pts[2].x) / 2, y: (pts[1].y + pts[2].y) / 2 }
      : { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
  return {
    d: 'M ' + pts.map((p) => `${p.x} ${p.y}`).join(' L '),
    p1,
    p2,
    a1: Math.atan2(p1.y - first.y, p1.x - first.x),
    a2: Math.atan2(p2.y - last.y, p2.x - last.x),
    mid,
  };
}

export function arrowHead(tip: Point, angle: number, size: number): Point[] {
  const bx = tip.x - Math.cos(angle) * size;
  const by = tip.y - Math.sin(angle) * size;
  const px = -Math.sin(angle) * size * 0.5;
  const py = Math.cos(angle) * size * 0.5;
  return [tip, { x: bx + px, y: by + py }, { x: bx - px, y: by - py }];
}

export const pointsToString = (pts: Point[]) => pts.map((p) => `${p.x},${p.y}`).join(' ');
