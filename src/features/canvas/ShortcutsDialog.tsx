import { Modal } from '@/components/ui/Modal';
import { SHORTCUT_GROUPS } from '@/constants';
import { useUiStore } from '@/stores/uiStore';

export function ShortcutsDialog() {
  const open = useUiStore((s) => s.shortcutsOpen);
  return (
    <Modal open={open} onClose={() => useUiStore.getState().patch({ shortcutsOpen: false })} title="Keyboard shortcuts" description="On macOS use ⌘ instead of Ctrl." className="max-w-3xl">
      <div className="grid gap-6 p-5 sm:grid-cols-3">
        {SHORTCUT_GROUPS.map((g) => (
          <section key={g.title}>
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{g.title}</h3>
            <ul className="space-y-1.5">
              {g.items.map(([k, label]) => (
                <li key={k + label} className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="text-fg/90">{label}</span>
                  <kbd className="whitespace-nowrap rounded-md border border-line bg-surface2 px-1.5 py-0.5 font-mono text-[11px] text-muted">{k}</kbd>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}
