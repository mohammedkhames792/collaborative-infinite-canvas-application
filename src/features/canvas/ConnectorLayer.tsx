import { memo, useMemo } from 'react';
import type { CanvasElement, Connector } from '@/types';
import { arrowHead, connectorGeometry, pointsToString } from '@/utils/geometry';

export interface ConnectDraft {
  fromId: string;
  x: number;
  y: number;
  hoverId: string | null;
}

interface Props {
  elements: CanvasElement[];
  connectors: Connector[];
  selectedId: string | null;
  zoom: number;
  draft: ConnectDraft | null;
}

export const ConnectorLayer = memo(function ConnectorLayer({ elements, connectors, selectedId, zoom, draft }: Props) {
  const byId = useMemo(() => new Map(elements.map((e) => [e.id, e])), [elements]);

  const draftGeo = useMemo(() => {
    if (!draft) return null;
    const from = byId.get(draft.fromId);
    if (!from) return null;
    const target = draft.hoverId ? byId.get(draft.hoverId) : null;
    const to = target ?? { x: draft.x, y: draft.y, w: 1, h: 1, rotation: 0 };
    return connectorGeometry(from, to, 'curved');
  }, [draft, byId]);

  return (
    <svg width={1} height={1} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
      {connectors.map((c) => {
        const a = byId.get(c.from);
        const b = byId.get(c.to);
        if (!a || !b) return null;
        const g = connectorGeometry(a, b, c.style);
        const size = 8 + c.width * 2;
        const selected = selectedId === c.id;
        return (
          <g key={c.id}>
            {selected && <path d={g.d} fill="none" stroke="#6366F1" strokeOpacity={0.35} strokeWidth={c.width + 8} strokeLinecap="round" strokeLinejoin="round" />}
            <path d={g.d} fill="none" stroke={c.color} strokeWidth={c.width} strokeDasharray={c.dashed ? `${c.width * 3} ${c.width * 3}` : undefined} strokeLinecap="round" strokeLinejoin="round" />
            {c.endArrow && <polygon points={pointsToString(arrowHead(g.p2, g.a2, size))} fill={c.color} stroke={c.color} strokeWidth={1} strokeLinejoin="round" />}
            {c.startArrow && <polygon points={pointsToString(arrowHead(g.p1, g.a1, size))} fill={c.color} stroke={c.color} strokeWidth={1} strokeLinejoin="round" />}
            <path d={g.d} data-conn-id={c.id} fill="none" stroke="transparent" strokeWidth={Math.max(16 / zoom, 10)} style={{ pointerEvents: 'stroke', cursor: 'pointer' }} />
            {c.label && (
              <g transform={`translate(${g.mid.x} ${g.mid.y})`} style={{ pointerEvents: 'none' }}>
                <rect x={-(c.label.length * 3.6 + 10)} y={-11} width={c.label.length * 7.2 + 20} height={22} rx={11} fill="var(--c-surface)" stroke="var(--c-line)" />
                <text textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={500} fill="var(--c-fg)">
                  {c.label}
                </text>
              </g>
            )}
          </g>
        );
      })}
      {draftGeo && (
        <g style={{ pointerEvents: 'none' }}>
          <path d={draftGeo.d} fill="none" stroke="#22D3EE" strokeWidth={2.5 / Math.max(zoom, 0.5)} strokeDasharray="6 6" strokeLinecap="round" />
          <polygon points={pointsToString(arrowHead(draftGeo.p2, draftGeo.a2, 12))} fill="#22D3EE" />
        </g>
      )}
    </svg>
  );
});
