import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useUiStore } from '@/stores/uiStore';
import { useCollabStore } from '@/stores/collabStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useAuthStore } from '@/stores/authStore';
import { inviteSchema, type InviteValues } from '@/lib/schemas';

export function InviteDialog({ workspaceId }: { workspaceId?: string }) {
  const open = useUiStore((s) => s.inviteOpen);
  const userId = useAuthStore((s) => s.user?.id);
  const close = () => useUiStore.getState().patch({ inviteOpen: false });
  const { register, handleSubmit, reset, formState } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', role: 'editor' },
  });

  const onSubmit = (v: InviteValues) => {
    const ws = useWorkspaceStore.getState();
    const owned = ws.workspaces.filter((w) => w.ownerId === userId);
    const wid = owned.find((w) => w.id === workspaceId)?.id ?? owned.find((w) => w.id === ws.activeWorkspaceId)?.id ?? owned[0]?.id;
    if (!wid) return toast.error('Create a workspace before inviting people.');
    const inv = useCollabStore.getState().invite(wid, v.email, v.role);
    toast.success(`Invitation sent to ${inv.email} (simulated)`);
    // simulated acceptance after a few seconds
    setTimeout(() => useCollabStore.getState().acceptInvitation(inv.id), 5000);
    reset();
    close();
  };

  return (
    <Modal open={open} onClose={close} title="Invite people" description="Simulated invitation – no email is sent and nothing leaves your browser.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5">
        <TextField label="Email address" type="email" placeholder="teammate@company.com" icon={<Mail className="h-4 w-4" />} error={formState.errors.email?.message} {...register('email')} autoFocus />
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-muted" htmlFor="invite-role">
            Role
          </label>
          <select id="invite-role" {...register('role')} className="h-10 w-full rounded-lg border border-line bg-app/60 px-3 text-sm text-fg outline-none focus:border-primary">
            <option value="editor">Editor – can edit the canvas</option>
            <option value="viewer">Viewer – can view and comment</option>
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Send invitation
          </Button>
        </div>
      </form>
    </Modal>
  );
}
