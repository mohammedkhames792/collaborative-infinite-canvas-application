import { toast } from 'sonner';
import type { CanvasMeta, Folder, Workspace } from '@/types';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useAuthStore } from '@/stores/authStore';
import { useCollabStore } from '@/stores/collabStore';
import { confirmDialog, promptText } from '@/lib/dialogs';
import { getPath, navigate } from '@/hooks/useRoute';

const ws = () => useWorkspaceStore.getState();
const isViewing = (cid: string) => getPath().endsWith(`/${cid}`);
const isInWorkspace = (wid: string) => getPath().startsWith(`/workspace/${wid}/`);

export async function newWorkspaceFlow() {
  const name = await promptText({ title: 'New workspace', label: 'Workspace name', placeholder: 'e.g. Marketing team', confirmLabel: 'Create' });
  const user = useAuthStore.getState().user;
  if (!name || !user) return;
  const w = ws().createWorkspace(name, user.id);
  useCollabStore.getState().logActivity({ workspaceId: w.id, text: `created the workspace “${name}”` });
  toast.success(`Workspace “${name}” created`);
  navigate(`/workspace/${w.id}/${w.canvases[0].id}`);
}

export async function renameWorkspaceFlow(w: Workspace) {
  const name = await promptText({ title: 'Rename workspace', label: 'Workspace name', initial: w.name });
  if (name && name !== w.name) ws().renameWorkspace(w.id, name);
}

export async function deleteWorkspaceFlow(w: Workspace) {
  const ok = await confirmDialog({ title: `Delete “${w.name}”?`, message: `This permanently deletes the workspace and its ${w.canvases.length} canvas${w.canvases.length === 1 ? '' : 'es'} from this browser.`, confirmLabel: 'Delete workspace', danger: true });
  if (!ok) return;
  const inside = isInWorkspace(w.id);
  ws().deleteWorkspace(w.id);
  toast.success('Workspace deleted');
  if (inside) navigate('/workspace');
}

export function duplicateWorkspaceFlow(w: Workspace) {
  const copy = ws().duplicateWorkspace(w.id);
  if (copy) toast.success(`Duplicated as “${copy.name}”`);
}

export async function newCanvasFlow(wid: string, folderId: string | null = null) {
  const name = await promptText({ title: 'New canvas', label: 'Canvas name', initial: 'Untitled canvas', confirmLabel: 'Create' });
  if (!name) return;
  const meta = ws().createCanvas(wid, name, { folderId });
  if (meta) {
    useCollabStore.getState().logActivity({ workspaceId: wid, canvasId: meta.id, text: `created “${name}”` });
    navigate(`/workspace/${wid}/${meta.id}`);
  }
}

export async function renameCanvasFlow(wid: string, c: CanvasMeta) {
  const name = await promptText({ title: 'Rename canvas', label: 'Canvas name', initial: c.name });
  if (name && name !== c.name) ws().renameCanvas(wid, c.id, name);
}

export async function deleteCanvasFlow(wid: string, c: CanvasMeta) {
  const ok = await confirmDialog({ title: `Delete “${c.name}”?`, message: 'The canvas and everything on it will be permanently removed.', confirmLabel: 'Delete canvas', danger: true });
  if (!ok) return;
  const viewing = isViewing(c.id);
  ws().deleteCanvas(wid, c.id);
  toast.success('Canvas deleted');
  if (viewing) navigate('/workspace');
}

export function duplicateCanvasFlow(wid: string, c: CanvasMeta) {
  const meta = ws().duplicateCanvas(wid, c.id);
  if (meta) {
    toast.success(`Duplicated as “${meta.name}”`);
    navigate(`/workspace/${wid}/${meta.id}`);
  }
}

export async function newFolderFlow(wid: string) {
  const name = await promptText({ title: 'New folder', label: 'Folder name', placeholder: 'e.g. Design', confirmLabel: 'Create' });
  if (name) ws().createFolder(wid, name);
}

export async function renameFolderFlow(wid: string, f: Folder) {
  const name = await promptText({ title: 'Rename folder', label: 'Folder name', initial: f.name });
  if (name && name !== f.name) ws().renameFolder(wid, f.id, name);
}

export async function deleteFolderFlow(wid: string, f: Folder) {
  const ok = await confirmDialog({ title: `Delete folder “${f.name}”?`, message: 'Canvases inside will be kept and moved out of the folder.', confirmLabel: 'Delete folder', danger: true });
  if (ok) ws().deleteFolder(wid, f.id);
}
