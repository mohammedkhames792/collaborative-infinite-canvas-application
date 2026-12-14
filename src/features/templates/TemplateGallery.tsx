import { useMemo } from 'react';
import { FilePlus2, Import } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ElementsThumbnail } from '@/components/ElementsThumbnail';
import { TEMPLATES } from '@/services/templates';
import { useUiStore } from '@/stores/uiStore';
import { useCanvasStore } from '@/stores/canvasStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useAuthStore } from '@/stores/authStore';
import { createCanvasFromTemplate, insertTemplate } from '@/lib/canvasActions';
import { toast } from 'sonner';

export function TemplateGallery() {
  const open = useUiStore((s) => s.templatesOpen);
  const inCanvas = useCanvasStore((s) => !!s.canvasId);
  const userId = useAuthStore((s) => s.user?.id);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const ownWorkspaces = workspaces.filter((w) => w.ownerId === userId);
  const close = () => useUiStore.getState().patch({ templatesOpen: false });
  // real, editable content – the same generators that create canvases
  const previews = useMemo(() => (open ? TEMPLATES.map((t) => ({ t, content: t.build('preview') })) : []), [open]);

  const useNew = (id: string) => {
    const wid = ownWorkspaces.find((w) => w.id === activeWorkspaceId)?.id ?? ownWorkspaces[0]?.id;
    if (!wid) return toast.error('Create a workspace first');
    createCanvasFromTemplate(wid, id);
    close();
  };

  return (
    <Modal open={open} onClose={close} title="Template library" description="Templates generate real, fully editable canvas elements." className="max-w-5xl">
      <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {previews.map(({ t, content }) => (
          <article key={t.id} className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface2/40 transition-colors hover:border-primary/60">
            <div className="relative h-36 bg-[var(--c-canvas)] p-2">
              <ElementsThumbnail elements={content.elements} connectors={content.connectors} className="h-full w-full" />
              <span className="absolute left-2 top-2 h-2 w-2 rounded-full" style={{ background: t.accent }} />
            </div>
            <div className="flex flex-1 flex-col gap-3 p-3.5">
              <div>
                <h3 className="text-sm font-semibold">{t.name}</h3>
                <p className="mt-0.5 text-xs text-muted">{t.description}</p>
              </div>
              <div className="mt-auto flex gap-2">
                <Button size="sm" variant="primary" className="flex-1" onClick={() => useNew(t.id)}>
                  <FilePlus2 className="h-3.5 w-3.5" /> New canvas
                </Button>
                {inCanvas && (
                  <Button
                    size="sm"
                    variant="secondary"
                    title="Insert into the current canvas"
                    onClick={() => {
                      insertTemplate(t.id);
                      close();
                    }}
                  >
                    <Import className="h-3.5 w-3.5" /> Insert
                  </Button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </Modal>
  );
}
