import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Circle, Diamond, Frame, Hand, ImagePlus, LayoutTemplate, MessageSquare, Minus, MousePointer2, Spline, Square, StickyNote, Triangle, Type, MoveUpRight } from 'lucide-react';
import type { ToolType } from '@/types';
import { useUiStore } from '@/stores/uiStore';
import { Popover } from '@/components/ui/Popover';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { insertImageFile } from '@/lib/canvasActions';
import { viewCenterWorld } from '@/lib/viewport';
import { cn } from '@/utils/cn';

interface ToolDef {
  id: ToolType;
  label: string;
  key: string;
  icon: ReactNode;
}
const ic = 'h-[18px] w-[18px]';
const T: Record<string, ToolDef> = {
  select: { id: 'select', label: 'Select', key: 'V', icon: <MousePointer2 className={ic} /> },
  hand: { id: 'hand', label: 'Hand', key: 'H', icon: <Hand className={ic} /> },
  sticky: { id: 'sticky', label: 'Sticky note', key: 'S', icon: <StickyNote className={ic} /> },
  text: { id: 'text', label: 'Text', key: 'T', icon: <Type className={ic} /> },
  rect: { id: 'rect', label: 'Rectangle', key: 'R', icon: <Square className={ic} /> },
  ellipse: { id: 'ellipse', label: 'Circle', key: 'O', icon: <Circle className={ic} /> },
  diamond: { id: 'diamond', label: 'Diamond', key: 'D', icon: <Diamond className={ic} /> },
  triangle: { id: 'triangle', label: 'Triangle', key: 'Y', icon: <Triangle className={ic} /> },
  arrow: { id: 'arrow', label: 'Arrow', key: 'A', icon: <MoveUpRight className={ic} /> },
  line: { id: 'line', label: 'Line', key: 'L', icon: <Minus className={ic} /> },
  connector: { id: 'connector', label: 'Connector', key: 'C', icon: <Spline className={ic} /> },
  frame: { id: 'frame', label: 'Frame', key: 'F', icon: <Frame className={ic} /> },
  comment: { id: 'comment', label: 'Comment', key: 'M', icon: <MessageSquare className={ic} /> },
};
const SHAPES = ['rect', 'ellipse', 'diamond', 'triangle'];
const LINES = ['arrow', 'line'];

function Btn({ active, title, onClick, children, innerRef }: { active?: boolean; title: string; onClick: () => void; children: ReactNode; innerRef?: (el: HTMLElement | null) => void }) {
  return (
    <button
      ref={innerRef}
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors',
        active ? 'bg-primary text-white shadow-md shadow-indigo-900/40' : 'text-muted hover:bg-surface2 hover:text-fg',
      )}
    >
      {children}
    </button>
  );
}

function Group({ ids, side }: { ids: string[]; side: 'top' | 'right' }) {
  const tool = useUiStore((s) => s.tool);
  const [last, setLast] = useState(ids[0]);
  const activeInGroup = ids.includes(tool);
  const current = activeInGroup ? tool : last;
  const def = T[current];
  return (
    <Popover
      side={side}
      align="center"
      className="flex gap-1 p-1.5"
      trigger={({ toggle, ref, open }) => (
        <div className="relative">
          <Btn innerRef={ref} title={`${def.label} (${def.key}) · more`} active={activeInGroup || open} onClick={toggle}>
            {def.icon}
          </Btn>
          <span className="pointer-events-none absolute bottom-1 right-1 h-0 w-0 border-b-[4px] border-l-[4px] border-b-current border-l-transparent opacity-70" />
        </div>
      )}
    >
      {(close) => (
        <>
          {ids.map((id) => (
            <Btn
              key={id}
              title={`${T[id].label} (${T[id].key})`}
              active={tool === id}
              onClick={() => {
                setLast(id);
                useUiStore.getState().patch({ tool: id as ToolType });
                close();
              }}
            >
              {T[id].icon}
            </Btn>
          ))}
        </>
      )}
    </Popover>
  );
}

export function Toolbar() {
  const tool = useUiStore((s) => s.tool);
  const desktop = useIsDesktop();
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (t: ToolType) => useUiStore.getState().patch({ tool: t });
  const side = desktop ? 'right' : 'top';

  useEffect(() => {
    const open = () => fileRef.current?.click();
    window.addEventListener('lumina:upload-image', open);
    return () => window.removeEventListener('lumina:upload-image', open);
  }, []);

  const simple = (id: string) => (
    <Btn key={id} title={`${T[id].label} (${T[id].key})`} active={tool === id} onClick={() => set(id as ToolType)}>
      {T[id].icon}
    </Btn>
  );

  return (
    <div
      data-ui
      className="float no-scrollbar absolute bottom-3 left-1/2 z-20 flex max-w-[calc(100%-16px)] -translate-x-1/2 flex-row items-center gap-0.5 overflow-x-auto rounded-2xl p-1.5 md:bottom-auto md:left-3 md:top-1/2 md:max-h-[calc(100%-24px)] md:max-w-none md:-translate-y-1/2 md:translate-x-0 md:flex-col md:overflow-y-auto md:overflow-x-visible"
    >
      {simple('select')}
      {simple('hand')}
      <span className="mx-1 h-6 w-px shrink-0 bg-line md:mx-0 md:my-1 md:h-px md:w-6" />
      {simple('sticky')}
      {simple('text')}
      <Group ids={SHAPES} side={side} />
      <Group ids={LINES} side={side} />
      {simple('connector')}
      {simple('frame')}
      <Btn title="Upload image (I)" onClick={() => fileRef.current?.click()}>
        <ImagePlus className={ic} />
      </Btn>
      {simple('comment')}
      <span className="mx-1 h-6 w-px shrink-0 bg-line md:mx-0 md:my-1 md:h-px md:w-6" />
      <Btn title="Templates" onClick={() => useUiStore.getState().patch({ templatesOpen: true })}>
        <LayoutTemplate className={ic} />
      </Btn>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const center = viewCenterWorld();
          [...(e.target.files ?? [])].forEach((f, i) => {
            void insertImageFile(f, { x: center.x + i * 40, y: center.y + i * 40 });
          });
          e.target.value = '';
        }}
      />
    </div>
  );
}
