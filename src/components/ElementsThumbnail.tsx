import { useMemo } from 'react';
import type { CanvasElement, Connector } from '@/types';
import { aabb, connectorGeometry, unionRects } from '@/utils/geometry';

/** Lightweight SVG preview of real canvas elements (used for templates & canvas cards). */
export function ElementsThumbnail({ elements, connectors = [], className }: { elements: CanvasElement[]; connectors?: Connector[]; className?: string }) {
  const { vb, nodes, lines } = useMemo(() => {
    const b = unionRects(elements.map(aabb));
    if (!b) return { vb: '0 0 100 60', nodes: [] as CanvasElement[], lines: [] as string[] };
    const pad = Math.max(b.w, b.h) * 0.04 + 10;
    const byId = new Map(elements.map((e) => [e.id, e]));
    const ls = connectors
      .map((c) => {
        const a = byId.get(c.from);
        const d = byId.get(c.to);
        return a && d ? connectorGeometry(a, d, 'straight').d : null;
      })
      .filter((x): x is string => !!x);
    return {
      vb: `${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`,
      nodes: [...elements.filter((e) => e.type === 'frame'), ...elements.filter((e) => e.type !== 'frame')],
      lines: ls,
    };
  }, [elements, connectors]);

  if (!elements.length) {
    return (
      <div className={className}>
        <div className="flex h-full w-full items-center justify-center text-[11px] text-muted">Empty canvas</div>
      </div>
    );
  }

  return (
    <svg viewBox={vb} className={className} preserveAspectRatio="xMidYMid meet" aria-hidden>
      {nodes.map((e) => {
        const tf = e.rotation ? `rotate(${e.rotation} ${e.x + e.w / 2} ${e.y + e.h / 2})` : undefined;
        switch (e.type) {
          case 'frame':
            return <rect key={e.id} x={e.x} y={e.y} width={e.w} height={e.h} rx={12} fill={e.fill} fillOpacity={0.1} stroke={e.stroke} strokeOpacity={0.6} strokeWidth={Math.max(3, e.w / 200)} />;
          case 'sticky':
            return <rect key={e.id} x={e.x} y={e.y} width={e.w} height={e.h} rx={6} fill={e.fill} transform={tf} />;
          case 'text':
            return <rect key={e.id} x={e.x} y={e.y + e.h * 0.3} width={Math.max(e.w * Math.min(1, (e.text.length * e.fontSize * 0.5) / e.w), 10)} height={Math.max(e.fontSize * 0.5, 6)} rx={3} fill="#94A3B8" fillOpacity={0.6} transform={tf} />;
          case 'ellipse':
            return <ellipse key={e.id} cx={e.x + e.w / 2} cy={e.y + e.h / 2} rx={e.w / 2} ry={e.h / 2} fill={e.fill} stroke={e.stroke} strokeWidth={2} transform={tf} />;
          case 'diamond':
            return <polygon key={e.id} points={`${e.x + e.w / 2},${e.y} ${e.x + e.w},${e.y + e.h / 2} ${e.x + e.w / 2},${e.y + e.h} ${e.x},${e.y + e.h / 2}`} fill={e.fill} transform={tf} />;
          case 'triangle':
            return <polygon key={e.id} points={`${e.x + e.w / 2},${e.y} ${e.x + e.w},${e.y + e.h} ${e.x},${e.y + e.h}`} fill={e.fill} transform={tf} />;
          case 'line':
          case 'arrow':
            return <line key={e.id} x1={e.x} y1={e.y + e.h / 2} x2={e.x + e.w} y2={e.y + e.h / 2} stroke={e.stroke} strokeWidth={Math.max(e.strokeWidth, 3)} strokeLinecap="round" transform={tf} />;
          case 'image':
            return <rect key={e.id} x={e.x} y={e.y} width={e.w} height={e.h} rx={6} fill="#64748B" fillOpacity={0.7} transform={tf} />;
          default:
            return <rect key={e.id} x={e.x} y={e.y} width={e.w} height={e.h} rx={10} fill={e.fill === 'transparent' ? '#64748B' : e.fill} stroke={e.stroke} transform={tf} />;
        }
      })}
      {lines.map((d, i) => (
        <path key={i} d={d} stroke="#94A3B8" strokeWidth={3} fill="none" strokeOpacity={0.8} />
      ))}
    </svg>
  );
}
