import { useMemo, type ReactNode } from 'react';
import { AlignCenter, AlignLeft, AlignRight, ArrowLeft, ArrowRight, Bold, BringToFront, Copy, CornerDownRight, Lock, MessageSquarePlus, Minus, MoreHorizontal, Pencil, SendToBack, Spline, Trash2, Unlock } from 'lucide-react';
import type { CanvasElement, ConnectorStyle, TextAlign } from '@/types';
import { useCanvasStore } from '@/stores/canvasStore';
import { useUiStore } from '@/stores/uiStore';
import { ColorPicker } from '@/components/ui/ColorPicker';
import { Avatar } from '@/components/ui/Avatar';
import { useProfiles } from '@/hooks/useProfiles';
import { FONT_SIZES, LINE_COLORS, SHAPE_COLORS, STICKY_COLORS, TEXT_COLORS } from '@/constants';
import { hasFill, hasStroke, isLineType, isTextEditable } from '@/lib/elements';
import { cn } from '@/utils/cn';

function Tb({ title, onClick, active, danger, children }: { title: string; onClick: () => void; active?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors [&>svg]:h-4 [&>svg]:w-4',
        danger ? 'text-red-400 hover:bg-red-500/10' : active ? 'bg-primary/20 text-primary' : 'text-muted hover:bg-surface2 hover:text-fg',
      )}
    >
      {children}
    </button>
  );
}
const Sep = () => <span className="mx-1 h-5 w-px shrink-0 bg-line" />;
const selectCls = 'h-8 shrink-0 rounded-lg border border-line bg-surface2 px-1.5 text-xs text-fg outline-none focus:border-primary';

function Shell({ children }: { children: ReactNode }) {
  return (
    <div
      data-ui
      className="float no-scrollbar absolute left-1/2 top-3 z-20 flex max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto rounded-xl p-1.5 md:max-w-[calc(100%-120px)]"
    >
      {children}
    </div>
  );
}

function ConnectorBar({ id }: { id: string }) {
  const c = useCanvasStore((s) => s.connectors.find((x) => x.id === id));
  if (!c) return null;
  const up = (patch: Parameters<ReturnType<typeof useCanvasStore.getState>['updateConnector']>[1], key?: string) => useCanvasStore.getState().updateConnector(id, patch, key);
  const styles: [ConnectorStyle, string, ReactNode][] = [
    ['straight', 'Straight', <Minus key="s" />],
    ['curved', 'Curved', <Spline key="c" />],
    ['elbow', 'Elbow', <CornerDownRight key="e" />],
  ];
  return (
    <Shell>
      <span className="px-2 text-xs font-medium text-muted">Connector</span>
      {styles.map(([s, label, icon]) => (
        <Tb key={s} title={label} active={c.style === s} onClick={() => up({ style: s })}>
          {icon}
        </Tb>
      ))}
      <Sep />
      <ColorPicker label="Line colour" shape="ring" value={c.color} colors={LINE_COLORS} onChange={(v) => up({ color: v }, 'conn-color')} />
      <select aria-label="Line width" className={selectCls} value={c.width} onChange={(e) => up({ width: Number(e.target.value) })}>
        {[1, 2, 3, 4, 6, 8].map((w) => (
          <option key={w} value={w}>
            {w}px
          </option>
        ))}
      </select>
      <Tb title="Dashed" active={c.dashed} onClick={() => up({ dashed: !c.dashed })}>
        <MoreHorizontal />
      </Tb>
      <Sep />
      <Tb title="Arrow at start" active={c.startArrow} onClick={() => up({ startArrow: !c.startArrow })}>
        <ArrowLeft />
      </Tb>
      <Tb title="Arrow at end" active={c.endArrow} onClick={() => up({ endArrow: !c.endArrow })}>
        <ArrowRight />
      </Tb>
      <Sep />
      <input
        aria-label="Connector label"
        placeholder="Label"
        value={c.label}
        maxLength={40}
        onChange={(e) => up({ label: e.target.value }, 'conn-label')}
        className="h-8 w-24 shrink-0 rounded-lg border border-line bg-surface2 px-2 text-xs text-fg outline-none focus:border-primary"
      />
      <Sep />
      <Tb title="Delete connector" danger onClick={() => useCanvasStore.getState().deleteConnector(id)}>
        <Trash2 />
      </Tb>
    </Shell>
  );
}

export function PropertyBar() {
  const selectedIds = useCanvasStore((s) => s.selectedIds);
  const elements = useCanvasStore((s) => s.elements);
  const connectorId = useCanvasStore((s) => s.selectedConnectorId);
  const editingId = useCanvasStore((s) => s.editingId);
  const { get } = useProfiles();
  const sel = useMemo(() => elements.filter((e) => selectedIds.includes(e.id)), [elements, selectedIds]);

  if (connectorId) return <ConnectorBar id={connectorId} />;
  if (!sel.length || editingId) return null;

  const cs = () => useCanvasStore.getState();
  const up = (p: Partial<CanvasElement>, key?: string) => cs().updateSelected(p, key);
  const first = sel[0];
  const single = sel.length === 1 ? first : null;
  const fillable = sel.filter((e) => hasFill(e.type));
  const strokable = sel.filter((e) => hasStroke(e.type));
  const texty = sel.filter((e) => isTextEditable(e.type));
  const allSticky = fillable.length > 0 && fillable.every((e) => e.type === 'sticky');
  const allLines = strokable.length > 0 && strokable.every((e) => isLineType(e.type));
  const textSticky = texty.length > 0 && texty.every((e) => e.type === 'sticky');
  const allLocked = sel.every((e) => e.locked);
  const author = single ? get(single.authorId) : null;
  const fontSize = texty[0]?.fontSize ?? 18;
  const bold = texty.length > 0 && texty.every((e) => e.fontWeight === 'bold');
  const aligns: [TextAlign, ReactNode][] = [
    ['left', <AlignLeft key="l" />],
    ['center', <AlignCenter key="c" />],
    ['right', <AlignRight key="r" />],
  ];

  return (
    <Shell>
      {fillable.length > 0 && (
        <ColorPicker label="Fill" value={fillable[0].fill} colors={allSticky ? STICKY_COLORS : SHAPE_COLORS} onChange={(v) => up({ fill: v, ...(fillable[0].type === 'frame' ? { stroke: v } : {}) }, 'fill')} />
      )}
      {strokable.length > 0 && (
        <>
          <ColorPicker label="Stroke" shape="ring" value={strokable[0].stroke} colors={allLines ? LINE_COLORS : SHAPE_COLORS} onChange={(v) => up({ stroke: v }, 'stroke')} />
          {strokable.every((e) => e.type !== 'frame') && (
            <select aria-label="Stroke width" className={selectCls} value={strokable[0].strokeWidth} onChange={(e) => up({ strokeWidth: Number(e.target.value) })}>
              {[0, 1, 2, 3, 4, 6, 8].map((w) => (
                <option key={w} value={w}>
                  {w}px
                </option>
              ))}
            </select>
          )}
        </>
      )}
      {texty.length > 0 && (
        <>
          {(fillable.length > 0 || strokable.length > 0) && <Sep />}
          <select aria-label="Font size" className={selectCls} value={fontSize} onChange={(e) => up({ fontSize: Number(e.target.value) })}>
            {[...new Set([...FONT_SIZES, fontSize])].sort((a, b) => a - b).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <Tb title="Bold" active={bold} onClick={() => up({ fontWeight: bold ? 'normal' : 'bold' })}>
            <Bold />
          </Tb>
          {texty.every((e) => e.type !== 'frame') &&
            aligns.map(([a, icon]) => (
              <Tb key={a} title={`Align ${a}`} active={texty[0].align === a} onClick={() => up({ align: a })}>
                {icon}
              </Tb>
            ))}
          <ColorPicker
            label="Text colour"
            value={texty[0].textColor}
            colors={textSticky ? ['#1E293B', '#0F172A', '#DC2626', '#2563EB', '#059669', '#7C3AED', '#FFFFFF'] : TEXT_COLORS}
            onChange={(v) => up({ textColor: v }, 'text-color')}
          />
        </>
      )}
      <Sep />
      {single && isTextEditable(single.type) && (
        <Tb title="Edit text (Enter)" onClick={() => cs().setEditing(single.id)}>
          <Pencil />
        </Tb>
      )}
      <Tb title="Duplicate (Ctrl+D)" onClick={() => cs().duplicateSelected()}>
        <Copy />
      </Tb>
      <Tb title="Bring to front" onClick={() => cs().reorder('front')}>
        <BringToFront />
      </Tb>
      <Tb title="Send to back" onClick={() => cs().reorder('back')}>
        <SendToBack />
      </Tb>
      <Tb title={allLocked ? 'Unlock' : 'Lock'} active={allLocked} onClick={() => cs().toggleLock()}>
        {allLocked ? <Lock /> : <Unlock />}
      </Tb>
      {single && (
        <Tb
          title="Comment on this element"
          onClick={() =>
            useUiStore.getState().patch({
              pendingComment: { x: single.x + single.w, y: single.y, elementId: single.id, ox: single.w, oy: 0 },
              rightPanel: 'comments',
              activeCommentId: null,
            })
          }
        >
          <MessageSquarePlus />
        </Tb>
      )}
      <Tb title="Delete (Del)" danger onClick={() => cs().deleteSelected()}>
        <Trash2 />
      </Tb>
      {author && (
        <>
          <Sep />
          <div className="flex shrink-0 items-center gap-1.5 px-1.5" title={`Created by ${author.name}`}>
            <Avatar name={author.name} color={author.color} size={20} />
            <span className="hidden whitespace-nowrap text-[11px] text-muted lg:inline">{author.name.split(' ')[0]}</span>
          </div>
        </>
      )}
      {sel.length > 1 && <span className="shrink-0 whitespace-nowrap px-2 text-[11px] text-muted">{sel.length} selected</span>}
    </Shell>
  );
}
