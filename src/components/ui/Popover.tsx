import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';

interface TriggerProps {
  open: boolean;
  toggle: () => void;
  ref: (el: HTMLElement | null) => void;
}
interface Props {
  trigger: (p: TriggerProps) => ReactNode;
  children: (close: () => void) => ReactNode;
  side?: 'bottom' | 'top' | 'right' | 'left';
  align?: 'start' | 'center' | 'end';
  className?: string;
}

/** Portal-based popover so it is never clipped by scrolling toolbars / sidebars. */
export function Popover({ trigger, children, side = 'bottom', align = 'start', className }: Props) {
  const [open, setOpen] = useState(false);
  const triggerEl = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const toggle = useCallback(() => setOpen((o) => !o), []);
  const close = useCallback(() => setOpen(false), []);
  const setRef = useCallback((el: HTMLElement | null) => {
    triggerEl.current = el;
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const t = triggerEl.current;
    const p = panel.current;
    if (!t || !p) return;
    const tr = t.getBoundingClientRect();
    const pr = p.getBoundingClientRect();
    let left = 0;
    let top = 0;
    if (side === 'bottom' || side === 'top') {
      top = side === 'bottom' ? tr.bottom + 8 : tr.top - pr.height - 8;
      left = align === 'start' ? tr.left : align === 'end' ? tr.right - pr.width : tr.left + tr.width / 2 - pr.width / 2;
      if (side === 'bottom' && top + pr.height > innerHeight - 8) top = tr.top - pr.height - 8;
      if (side === 'top' && top < 8) top = tr.bottom + 8;
    } else {
      left = side === 'right' ? tr.right + 8 : tr.left - pr.width - 8;
      top = align === 'center' ? tr.top + tr.height / 2 - pr.height / 2 : tr.top;
    }
    left = Math.max(8, Math.min(left, innerWidth - pr.width - 8));
    top = Math.max(8, Math.min(top, innerHeight - pr.height - 8));
    setPos({ left, top });
  }, [open, side, align]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (panel.current?.contains(n) || triggerEl.current?.contains(n)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
    };
  }, [open, close]);

  return (
    <>
      {trigger({ open, toggle, ref: setRef })}
      {open &&
        createPortal(
          <div
            ref={panel}
            data-ui
            style={{ position: 'fixed', left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? 'visible' : 'hidden' }}
            className={cn('float z-[80] min-w-[180px] max-w-[calc(100vw-16px)] rounded-xl p-1.5 text-fg', className)}
          >
            {children(close)}
          </div>,
          document.body,
        )}
    </>
  );
}

interface ItemProps {
  icon?: ReactNode;
  label: string;
  hint?: string;
  danger?: boolean;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}
export function MenuItem({ icon, label, hint, danger, active, disabled, onClick }: ItemProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors disabled:opacity-40',
        danger ? 'text-red-400 hover:bg-red-500/10' : 'text-fg hover:bg-surface2',
        active && 'bg-primary/15 text-primary',
      )}
    >
      {icon && <span className="flex h-4 w-4 items-center justify-center text-muted [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      <span className="flex-1 truncate">{label}</span>
      {hint && <span className="text-[11px] text-muted">{hint}</span>}
    </button>
  );
}

export const MenuSeparator = () => <div className="my-1 h-px bg-line" />;
export const MenuLabel = ({ children }: { children: ReactNode }) => (
  <div className="px-2.5 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">{children}</div>
);
