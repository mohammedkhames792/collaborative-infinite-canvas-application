import { useEffect } from 'react';
import { toast } from 'sonner';
import type { ToolType } from '@/types';
import { saveNow, useCanvasStore } from '@/stores/canvasStore';
import { useUiStore } from '@/stores/uiStore';
import { fitToContent, resetZoom, zoomStep } from '@/lib/viewport';
import { isTextEditable } from '@/lib/elements';
import { inputState } from '@/hooks/useCanvasInteractions';

const TOOL_KEYS: Record<string, ToolType> = {
  v: 'select',
  h: 'hand',
  s: 'sticky',
  t: 'text',
  r: 'rect',
  o: 'ellipse',
  d: 'diamond',
  y: 'triangle',
  a: 'arrow',
  l: 'line',
  f: 'frame',
  c: 'connector',
  m: 'comment',
};

export function useCanvasShortcuts(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const isTyping = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const cs = useCanvasStore.getState();
      const ui = useUiStore.getState();
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (e.code === 'Space' && !mod) {
        inputState.space = true;
        e.preventDefault();
        return;
      }
      if (mod) {
        let handled = true;
        switch (key) {
          case 'z':
            e.shiftKey ? cs.redo() : cs.undo();
            break;
          case 'y':
            cs.redo();
            break;
          case 'c':
            if (cs.copySelected()) toast.success('Copied', { duration: 1200 });
            break;
          case 'x':
            cs.cutSelected();
            break;
          case 'v':
            cs.paste();
            break;
          case 'd':
            cs.duplicateSelected();
            break;
          case 'a':
            cs.selectAll();
            break;
          case 's':
            saveNow();
            toast.success('Saved locally', { duration: 1200 });
            break;
          case '0':
            resetZoom();
            break;
          case '=':
          case '+':
            zoomStep(1);
            break;
          case '-':
            zoomStep(-1);
            break;
          case ']':
            cs.reorder('front');
            break;
          case '[':
            cs.reorder('back');
            break;
          default:
            handled = false;
        }
        if (handled) e.preventDefault();
        return;
      }

      if (e.key === 'Escape') {
        if (ui.contextMenu) ui.patch({ contextMenu: null });
        else if (ui.pendingComment) ui.patch({ pendingComment: null });
        else if (ui.tool !== 'select') ui.patch({ tool: 'select' });
        else cs.select([]);
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        cs.deleteSelected();
        return;
      }
      if (e.key === 'Enter' && cs.selectedIds.length === 1) {
        const el = cs.elements.find((x) => x.id === cs.selectedIds[0]);
        if (el && isTextEditable(el.type) && !el.locked) {
          e.preventDefault();
          cs.setEditing(el.id);
        }
        return;
      }
      if (e.key.startsWith('Arrow') && cs.selectedIds.length) {
        e.preventDefault();
        const d = e.shiftKey ? 10 : 1;
        cs.nudgeSelected(e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0);
        return;
      }
      if (e.key === '?') {
        ui.patch({ shortcutsOpen: true });
        return;
      }
      if (e.shiftKey && e.key === '!') {
        fitToContent();
        return;
      }
      if (e.shiftKey && key === 'g') {
        ui.patch({ showGrid: !ui.showGrid });
        return;
      }
      if (key === 'i') {
        window.dispatchEvent(new CustomEvent('lumina:upload-image'));
        return;
      }
      if (!e.shiftKey && TOOL_KEYS[key]) ui.patch({ tool: TOOL_KEYS[key] });
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') inputState.space = false;
    };
    const onBlur = () => (inputState.space = false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      inputState.space = false;
    };
  }, [active]);
}
