import { memo } from 'react';
import type { CanvasComment, CanvasElement } from '@/types';
import { useCanvasStore } from '@/stores/canvasStore';
import { useUiStore } from '@/stores/uiStore';
import { useProfiles } from '@/hooks/useProfiles';
import { initials } from '@/utils/format';
import type { Point } from '@/utils/geometry';

export function commentPosition(c: CanvasComment, elements: CanvasElement[]): Point {
  if (c.elementId) {
    const el = elements.find((e) => e.id === c.elementId);
    if (el) return { x: el.x + (c.ox ?? 0), y: el.y + (c.oy ?? 0) };
  }
  return { x: c.x, y: c.y };
}

export function CommentsLayer() {
  const comments = useCanvasStore((s) => s.comments);
  const elements = useCanvasStore((s) => s.elements);
  const zoom = useCanvasStore((s) => s.viewport.zoom);
  const pending = useUiStore((s) => s.pendingComment);
  const activeId = useUiStore((s) => s.activeCommentId);
  const { get, actor } = useProfiles();

  const pin = (key: string, p: Point, color: string, label: string, opts: { active?: boolean; dim?: boolean; dashed?: boolean; id?: string; onClick?: () => void }) => (
    <div key={key} style={{ position: 'absolute', left: p.x, top: p.y, width: 0, height: 0 }}>
      <button
        type="button"
        data-comment-id={opts.id}
        onClick={opts.onClick}
        aria-label="Comment"
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          transformOrigin: '0 100%',
          transform: `scale(${1 / zoom})`,
          width: 30,
          height: 30,
          borderRadius: '50% 50% 50% 4px',
          background: color,
          color: '#fff',
          fontSize: 11,
          fontWeight: 700,
          border: `2px ${opts.dashed ? 'dashed' : 'solid'} #fff`,
          boxShadow: opts.active ? '0 0 0 3px rgba(99,102,241,.7), 0 4px 10px rgba(0,0,0,.4)' : '0 4px 10px rgba(0,0,0,.4)',
          opacity: opts.dim ? 0.5 : 1,
          pointerEvents: 'auto',
          cursor: 'pointer',
        }}
      >
        {label}
      </button>
    </div>
  );

  return (
    <>
      {comments.map((c) => {
        const a = get(c.authorId);
        return pin(c.id, commentPosition(c, elements), a.color, initials(a.name), {
          id: c.id,
          active: activeId === c.id,
          dim: c.resolved,
          onClick: () => useUiStore.getState().patch({ activeCommentId: c.id, rightPanel: 'comments', pendingComment: null }),
        });
      })}
      {pending &&
        pin(
          'pending',
          pending.elementId
            ? (() => {
                const el = elements.find((e) => e.id === pending.elementId);
                return el ? { x: el.x + (pending.ox ?? 0), y: el.y + (pending.oy ?? 0) } : pending;
              })()
            : pending,
          actor.color,
          '…',
          { dashed: true, active: true },
        )}
    </>
  );
}

export interface Cursor {
  id: string;
  x: number;
  y: number;
}

export const CursorsLayer = memo(function CursorsLayer({ cursors, zoom }: { cursors: Cursor[]; zoom: number }) {
  const { get } = useProfiles();
  return (
    <>
      {cursors.map((c) => {
        const p = get(c.id);
        return (
          <div
            key={c.id}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              transform: `translate(${c.x}px, ${c.y}px)`,
              transition: 'transform 2.2s cubic-bezier(.4,0,.2,1)',
              pointerEvents: 'none',
              zIndex: 5,
            }}
          >
            <div style={{ transform: `scale(${1 / zoom})`, transformOrigin: '0 0' }}>
              <svg width="18" height="22" viewBox="0 0 18 22" style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.4))' }}>
                <path d="M1 1 L1 17 L5.5 13 L9 21 L12 19.7 L8.6 12 L15 12 Z" fill={p.color} stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />
              </svg>
              <span
                style={{ position: 'absolute', left: 14, top: 18, background: p.color, color: '#fff', fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999, whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,.35)' }}
              >
                {p.name.split(' ')[0]}
              </span>
            </div>
          </div>
        );
      })}
    </>
  );
});
