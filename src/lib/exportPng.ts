import type { CanvasElement, Connector } from '@/types';
import { aabb, arrowHead, centerOf, connectorGeometry, unionRects } from '@/utils/geometry';

const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxW || !line) {
        line = test;
        // hard-break very long words
        while (ctx.measureText(line).width > maxW && line.length > 1) {
          let cut = line.length - 1;
          while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxW) cut--;
          out.push(line.slice(0, cut));
          line = line.slice(cut);
        }
      } else {
        out.push(line);
        line = word;
      }
    }
    out.push(line);
  }
  return out;
}

function drawText(ctx: CanvasRenderingContext2D, el: CanvasElement, box: { x: number; y: number; w: number; h: number }, middle: boolean, color: string, size = el.fontSize, weight = el.fontWeight === 'bold' ? 700 : 400) {
  if (!el.text) return;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = el.align;
  const lines = wrap(ctx, el.text, box.w);
  const lh = size * 1.35;
  const total = lines.length * lh;
  const y0 = middle ? box.y + (box.h - total) / 2 : box.y;
  const x = el.align === 'left' ? box.x : el.align === 'center' ? box.x + box.w / 2 : box.x + box.w;
  lines.forEach((l, i) => ctx.fillText(l, x, y0 + i * lh + lh / 2));
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paint(ctx: CanvasRenderingContext2D, el: CanvasElement, fg: string, images: Map<string, HTMLImageElement>) {
  ctx.save();
  const c = centerOf(el);
  ctx.translate(c.x, c.y);
  ctx.rotate((el.rotation * Math.PI) / 180);
  ctx.translate(-el.w / 2, -el.h / 2);
  const { w, h } = el;
  const color = el.textColor === 'auto' ? fg : el.textColor;
  const fillStroke = () => {
    if (el.fill !== 'transparent') {
      ctx.fillStyle = el.fill;
      ctx.fill();
    }
    if (el.stroke !== 'transparent' && el.strokeWidth > 0) {
      ctx.strokeStyle = el.stroke;
      ctx.lineWidth = el.strokeWidth;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  };
  switch (el.type) {
    case 'sticky':
      ctx.shadowColor = 'rgba(0,0,0,.35)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      rr(ctx, 0, 0, w, h, 6);
      ctx.fillStyle = el.fill;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      drawText(ctx, el, { x: 16, y: 16, w: w - 32, h: h - 32 }, false, color);
      break;
    case 'text':
      drawText(ctx, el, { x: 0, y: 0, w, h }, false, color);
      break;
    case 'rect':
      rr(ctx, el.strokeWidth / 2, el.strokeWidth / 2, w - el.strokeWidth, h - el.strokeWidth, 12);
      fillStroke();
      drawText(ctx, el, { x: 12, y: 8, w: w - 24, h: h - 16 }, true, color);
      break;
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, Math.max((w - el.strokeWidth) / 2, 0), Math.max((h - el.strokeWidth) / 2, 0), 0, 0, Math.PI * 2);
      fillStroke();
      drawText(ctx, el, { x: 12, y: 8, w: w - 24, h: h - 16 }, true, color);
      break;
    case 'diamond':
      ctx.beginPath();
      ctx.moveTo(w / 2, el.strokeWidth / 2);
      ctx.lineTo(w - el.strokeWidth / 2, h / 2);
      ctx.lineTo(w / 2, h - el.strokeWidth / 2);
      ctx.lineTo(el.strokeWidth / 2, h / 2);
      ctx.closePath();
      fillStroke();
      drawText(ctx, el, { x: w * 0.2, y: 8, w: w * 0.6, h: h - 16 }, true, color);
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(w / 2, el.strokeWidth / 2);
      ctx.lineTo(w - el.strokeWidth / 2, h - el.strokeWidth / 2);
      ctx.lineTo(el.strokeWidth / 2, h - el.strokeWidth / 2);
      ctx.closePath();
      fillStroke();
      drawText(ctx, el, { x: w * 0.22, y: h * 0.38, w: w * 0.56, h: h * 0.58 }, true, color);
      break;
    case 'line':
    case 'arrow': {
      const sw = el.strokeWidth;
      const hs = 8 + sw * 2;
      ctx.strokeStyle = el.stroke;
      ctx.fillStyle = el.stroke;
      ctx.lineWidth = sw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(el.type === 'arrow' ? w - hs * 0.6 : w, h / 2);
      ctx.stroke();
      if (el.type === 'arrow') {
        const head = arrowHead({ x: w, y: h / 2 }, 0, hs);
        ctx.beginPath();
        head.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'image': {
      const img = images.get(el.id);
      if (img) {
        ctx.save();
        rr(ctx, 0, 0, w, h, 6);
        ctx.clip();
        ctx.drawImage(img, 0, 0, w, h);
        ctx.restore();
      }
      break;
    }
    case 'frame':
      ctx.globalAlpha = 0.07;
      rr(ctx, 0, 0, w, h, 12);
      ctx.fillStyle = el.fill;
      ctx.fill();
      ctx.globalAlpha = 0.55;
      rr(ctx, el.strokeWidth / 2, el.strokeWidth / 2, w - el.strokeWidth, h - el.strokeWidth, 12);
      ctx.strokeStyle = el.stroke;
      ctx.lineWidth = el.strokeWidth;
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.font = `600 14px ${FONT}`;
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(el.text || 'Frame', 0, -10, Math.max(w, 120));
      break;
  }
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderCanvasToBlob(elements: CanvasElement[], connectors: Connector[], theme: 'dark' | 'light'): Promise<Blob | null> {
  const bounds = unionRects(elements.map(aabb));
  if (!bounds) return null;
  const pad = 64;
  const W = bounds.w + pad * 2;
  const H = bounds.h + pad * 2 + 20;
  const scale = Math.min(2, 6000 / Math.max(W, H));
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(W * scale);
  canvas.height = Math.ceil(H * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const dark = theme === 'dark';
  const fg = dark ? '#F8FAFC' : '#0F172A';
  ctx.scale(scale, scale);
  ctx.fillStyle = dark ? '#0A101F' : '#F8FAFC';
  ctx.fillRect(0, 0, W, H);
  ctx.translate(pad - bounds.x, pad + 20 - bounds.y);

  const images = new Map<string, HTMLImageElement>();
  await Promise.all(
    elements
      .filter((e) => e.type === 'image' && e.src)
      .map(async (e) => {
        const img = await loadImage(e.src!);
        if (img) images.set(e.id, img);
      }),
  );

  elements.filter((e) => e.type === 'frame').forEach((e) => paint(ctx, e, fg, images));

  const byId = new Map(elements.map((e) => [e.id, e]));
  for (const c of connectors) {
    const a = byId.get(c.from);
    const b = byId.get(c.to);
    if (!a || !b) continue;
    const g = connectorGeometry(a, b, c.style);
    ctx.save();
    ctx.strokeStyle = c.color;
    ctx.fillStyle = c.color;
    ctx.lineWidth = c.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (c.dashed) ctx.setLineDash([c.width * 3, c.width * 3]);
    ctx.stroke(new Path2D(g.d));
    ctx.setLineDash([]);
    const size = 8 + c.width * 2;
    const heads = [c.endArrow ? arrowHead(g.p2, g.a2, size) : null, c.startArrow ? arrowHead(g.p1, g.a1, size) : null];
    heads.forEach((head) => {
      if (!head) return;
      ctx.beginPath();
      head.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
    });
    if (c.label) {
      ctx.font = `500 12px ${FONT}`;
      const tw = ctx.measureText(c.label).width + 20;
      rr(ctx, g.mid.x - tw / 2, g.mid.y - 11, tw, 22, 11);
      ctx.fillStyle = dark ? '#111C30' : '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(148,163,184,.35)' : 'rgba(15,23,42,.2)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.label, g.mid.x, g.mid.y + 0.5);
    }
    ctx.restore();
  }

  elements.filter((e) => e.type !== 'frame').forEach((e) => paint(ctx, e, fg, images));

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}
