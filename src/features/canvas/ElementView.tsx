import { memo, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Lock } from 'lucide-react';
import type { CanvasElement } from '@/types';
import { useCanvasStore } from '@/stores/canvasStore';
import { arrowHead, pointsToString } from '@/utils/geometry';

export const resolveTextColor = (c: string) => (c === 'auto' ? 'var(--c-fg)' : c);

function TextEditor({ el, style }: { el: CanvasElement; style: CSSProperties }) {
  const [value, setValue] = useState(el.text);
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const t = ref.current;
    if (!t) return;
    t.focus();
    t.setSelectionRange(t.value.length, t.value.length);
  }, []);

  useLayoutEffect(() => {
    const t = ref.current;
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = `${t.scrollHeight}px`;
    if (el.type === 'text' && t.scrollHeight > el.h) useCanvasStore.getState().patchElements({ [el.id]: { h: t.scrollHeight } });
  }, [value, el.id, el.type, el.h]);

  return (
    <textarea
      ref={ref}
      value={value}
      rows={1}
      spellCheck={false}
      placeholder={el.type === 'frame' ? 'Frame title' : 'Type here…'}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => useCanvasStore.getState().commitText(el.id, value)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey && el.type === 'frame')) {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      style={{
        ...style,
        width: '100%',
        resize: 'none',
        overflow: 'hidden',
        border: 'none',
        outline: 'none',
        background: 'transparent',
        padding: 0,
        margin: 0,
        display: 'block',
        font: 'inherit',
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        lineHeight: style.lineHeight,
        textAlign: style.textAlign,
        color: style.color,
      }}
    />
  );
}

function ShapeSvg({ el }: { el: CanvasElement }) {
  const sw = el.strokeWidth;
  const { w, h } = el;
  const common = { fill: el.fill, stroke: el.stroke, strokeWidth: sw, strokeLinejoin: 'round' as const };
  return (
    <svg width={w} height={h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {el.type === 'rect' && <rect x={sw / 2} y={sw / 2} width={Math.max(w - sw, 0)} height={Math.max(h - sw, 0)} rx={12} {...common} />}
      {el.type === 'ellipse' && <ellipse cx={w / 2} cy={h / 2} rx={Math.max((w - sw) / 2, 0)} ry={Math.max((h - sw) / 2, 0)} {...common} />}
      {el.type === 'diamond' && (
        <polygon points={`${w / 2},${sw / 2} ${w - sw / 2},${h / 2} ${w / 2},${h - sw / 2} ${sw / 2},${h / 2}`} {...common} />
      )}
      {el.type === 'triangle' && <polygon points={`${w / 2},${sw / 2} ${w - sw / 2},${h - sw / 2} ${sw / 2},${h - sw / 2}`} {...common} />}
    </svg>
  );
}

interface Props {
  el: CanvasElement;
  editing: boolean;
}

export const ElementView = memo(function ElementView({ el, editing }: Props) {
  const base: CSSProperties = {
    position: 'absolute',
    left: el.x,
    top: el.y,
    width: el.w,
    height: el.h,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
  };
  const typo: CSSProperties = {
    fontSize: el.fontSize,
    fontWeight: el.fontWeight === 'bold' ? 700 : 400,
    textAlign: el.align,
    color: resolveTextColor(el.textColor),
    lineHeight: 1.35,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  };
  const lockBadge = el.locked ? (
    <span className="pointer-events-none absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-white shadow">
      <Lock className="h-3 w-3" />
    </span>
  ) : null;

  const content = (inner: CSSProperties = {}) =>
    editing ? <TextEditor el={el} style={{ ...typo, ...inner }} /> : el.text ? <div style={{ ...typo, ...inner }}>{el.text}</div> : null;

  switch (el.type) {
    case 'sticky':
      return (
        <div
          data-el-id={el.id}
          style={{
            ...base,
            background: el.fill,
            borderRadius: 6,
            padding: 16,
            boxSizing: 'border-box',
            overflow: 'hidden',
            boxShadow: '0 12px 24px -10px rgba(0,0,0,.5), 0 2px 5px rgba(0,0,0,.18)',
            backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,.28), rgba(255,255,255,0) 28%)',
          }}
        >
          {content()}
          {lockBadge}
        </div>
      );
    case 'text':
      return (
        <div data-el-id={el.id} style={{ ...base, height: editing ? 'auto' : el.h, minHeight: el.h }}>
          {content()}
          {lockBadge}
        </div>
      );
    case 'rect':
    case 'ellipse':
    case 'diamond':
    case 'triangle': {
      const pad = el.type === 'triangle' ? { paddingTop: el.h * 0.38, paddingBottom: 8, paddingInline: el.w * 0.22 } : el.type === 'diamond' ? { paddingInline: el.w * 0.2 } : { paddingInline: 12 };
      return (
        <div data-el-id={el.id} style={base}>
          <ShapeSvg el={el} />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', ...pad }}>
            <div style={{ width: '100%', maxHeight: '100%', overflow: 'hidden' }}>{content()}</div>
          </div>
          {lockBadge}
        </div>
      );
    }
    case 'line':
    case 'arrow': {
      const sw = el.strokeWidth;
      const head = el.type === 'arrow' ? arrowHead({ x: el.w, y: el.h / 2 }, 0, 8 + sw * 2) : null;
      return (
        <div data-el-id={el.id} style={base}>
          <svg width={el.w} height={el.h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <line x1={0} y1={el.h / 2} x2={head ? el.w - (8 + sw * 2) * 0.6 : el.w} y2={el.h / 2} stroke={el.stroke} strokeWidth={sw} strokeLinecap="round" />
            {head && <polygon points={pointsToString(head)} fill={el.stroke} stroke={el.stroke} strokeWidth={1} strokeLinejoin="round" />}
          </svg>
          {lockBadge}
        </div>
      );
    }
    case 'image':
      return (
        <div data-el-id={el.id} style={base}>
          <img src={el.src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 6, display: 'block', pointerEvents: 'none', boxShadow: '0 8px 24px -10px rgba(0,0,0,.5)' }} />
          {lockBadge}
        </div>
      );
    case 'frame':
      return (
        <div data-el-id={el.id} style={{ ...base, pointerEvents: 'auto' }}>
          <div style={{ position: 'absolute', inset: 0, background: el.fill, opacity: 0.07, borderRadius: 12 }} />
          <div style={{ position: 'absolute', inset: 0, border: `${el.strokeWidth}px solid ${el.stroke}`, opacity: 0.55, borderRadius: 12 }} />
          <div
            style={{ position: 'absolute', left: 0, bottom: '100%', marginBottom: 8, maxWidth: Math.max(el.w, 120), pointerEvents: 'auto', cursor: 'default', minWidth: 60 }}
          >
            {editing ? (
              <TextEditor el={el} style={{ ...typo, fontSize: 14, fontWeight: 600 }} />
            ) : (
              <div style={{ ...typo, fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: 0.9, padding: '2px 0' }}>
                {el.text || 'Frame'}
              </div>
            )}
          </div>
          {lockBadge}
        </div>
      );
  }
});
