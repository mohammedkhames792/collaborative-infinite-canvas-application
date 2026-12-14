import { useEffect, useRef, useState } from 'react';
import { BringToFront, ClipboardPaste, Copy, CopyPlus, Lock, MaximizeIcon, MessageSquarePlus, MousePointerSquareDashed, Pencil, Scissors, SendToBack, StickyNote, Trash2, Unlock } from 'lucide-react';
import { useCanvasStore } from '@/stores/canvasStore';
import { useUiStore } from '@/stores/uiStore';
import { MenuItem, MenuSeparator } from '@/components/ui/Popover';
import { createElement, defaultSize, isTextEditable } from '@/lib/elements';
import { fitToContent } from '@/lib/viewport';
import { GRID } from '@/constants';
import { snapTo } from '@/utils/geometry';

export function ContextMenu() {
  const menu = useUiStore((s) => s.contextMenu);
  const hasClipboard = useCanvasStore((s) => !!s.clipboard);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    if (!menu) {
      setPos(null);
      return;
    }
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setPos({ left: Math.min(menu.x, innerWidth - r.width - 8), top: Math.min(menu.y, innerHeight - r.height - 8) });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const close = () => useUiStore.getState().patch({ contextMenu: null });
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('resize', close);
    };
  }, [menu]);

  if (!menu) return null;
  const cs = useCanvasStore.getState();
  const close = () => useUiStore.getState().patch({ contextMenu: null });
  const run = (fn: () => void) => () => {
    fn();
    close();
  };
  const el = menu.elementId ? cs.elements.find((e) => e.id === menu.elementId) : null;

  return (
    <div
      ref={ref}
      data-ui
      onContextMenu={(e) => e.preventDefault()}
      style={{ position: 'fixed', left: pos?.left ?? menu.x, top: pos?.top ?? menu.y, visibility: pos ? 'visible' : 'hidden' }}
      className="float z-[85] w-56 rounded-xl p-1.5"
    >
      {el ? (
        <>
          {isTextEditable(el.type) && !el.locked && <MenuItem icon={<Pencil />} label="Edit text" hint="Enter" onClick={run(() => cs.setEditing(el.id))} />}
          <MenuItem icon={<CopyPlus />} label="Duplicate" hint="Ctrl D" onClick={run(() => cs.duplicateSelected())} />
          <MenuItem icon={<Copy />} label="Copy" hint="Ctrl C" onClick={run(() => cs.copySelected())} />
          <MenuItem icon={<Scissors />} label="Cut" hint="Ctrl X" onClick={run(() => cs.cutSelected())} />
          <MenuItem icon={<ClipboardPaste />} label="Paste" hint="Ctrl V" disabled={!hasClipboard} onClick={run(() => cs.paste())} />
          <MenuSeparator />
          <MenuItem icon={<BringToFront />} label="Bring to front" hint="Ctrl ]" onClick={run(() => cs.reorder('front'))} />
          <MenuItem icon={<SendToBack />} label="Send to back" hint="Ctrl [" onClick={run(() => cs.reorder('back'))} />
          <MenuItem icon={el.locked ? <Unlock /> : <Lock />} label={el.locked ? 'Unlock' : 'Lock'} onClick={run(() => cs.toggleLock())} />
          <MenuItem
            icon={<MessageSquarePlus />}
            label="Add comment"
            onClick={run(() =>
              useUiStore.getState().patch({
                pendingComment: { x: menu.wx, y: menu.wy, elementId: el.id, ox: menu.wx - el.x, oy: menu.wy - el.y },
                rightPanel: 'comments',
                activeCommentId: null,
              }),
            )}
          />
          <MenuSeparator />
          <MenuItem icon={<Trash2 />} label="Delete" hint="Del" danger onClick={run(() => cs.deleteSelected())} />
        </>
      ) : (
        <>
          <MenuItem
            icon={<StickyNote />}
            label="Add sticky note here"
            onClick={run(() => {
              const s = defaultSize('sticky');
              cs.addElement(createElement('sticky', { x: snapTo(menu.wx - s.w / 2, GRID), y: snapTo(menu.wy - s.h / 2, GRID) }), { edit: true });
            })}
          />
          <MenuItem icon={<ClipboardPaste />} label="Paste here" hint="Ctrl V" disabled={!hasClipboard} onClick={run(() => cs.paste({ x: menu.wx, y: menu.wy }))} />
          <MenuItem
            icon={<MessageSquarePlus />}
            label="Add comment here"
            onClick={run(() => useUiStore.getState().patch({ pendingComment: { x: menu.wx, y: menu.wy }, rightPanel: 'comments', activeCommentId: null }))}
          />
          <MenuSeparator />
          <MenuItem icon={<MousePointerSquareDashed />} label="Select all" hint="Ctrl A" onClick={run(() => cs.selectAll())} />
          <MenuItem icon={<MaximizeIcon />} label="Fit content" hint="Shift 1" onClick={run(() => fitToContent())} />
        </>
      )}
    </div>
  );
}
