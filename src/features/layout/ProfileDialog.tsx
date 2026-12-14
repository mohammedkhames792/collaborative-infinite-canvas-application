import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { Avatar } from '@/components/ui/Avatar';
import { PasswordField } from '@/features/auth/PasswordField';
import { useUiStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { saveNow } from '@/stores/canvasStore';
import { AVATAR_COLORS, STORAGE_KEYS } from '@/constants';
import { passwordChangeSchema, profileSchema, type PasswordChangeValues, type ProfileValues } from '@/lib/schemas';
import { confirmDialog } from '@/lib/dialogs';
import { clearPrefixed } from '@/lib/storage';

export function ProfileDialog() {
  const open = useUiStore((s) => s.profileOpen);
  const user = useAuthStore((s) => s.user);
  const close = () => useUiStore.getState().patch({ profileOpen: false });
  const [pwError, setPwError] = useState<string | null>(null);

  const profile = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { name: '', title: '', bio: '' } });
  const pw = useForm<PasswordChangeValues>({ resolver: zodResolver(passwordChangeSchema), defaultValues: { current: '', next: '', confirm: '' } });

  useEffect(() => {
    if (open && user) {
      profile.reset({ name: user.name, title: user.title, bio: user.bio });
      pw.reset();
      setPwError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id]);

  if (!user) return null;

  return (
    <Modal open={open} onClose={close} title="Profile settings" description="Stored locally in this browser." className="max-w-xl">
      <div className="space-y-8 p-5">
        <form
          className="space-y-4"
          onSubmit={profile.handleSubmit((v) => {
            useAuthStore.getState().updateProfile(v);
            toast.success('Profile updated');
          })}
        >
          <div className="flex items-center gap-4">
            <Avatar name={user.name} color={user.color} size={56} />
            <div>
              <p className="mb-2 text-xs font-medium text-muted">Avatar colour</p>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Use colour ${c}`}
                    onClick={() => useAuthStore.getState().updateProfile({ color: c })}
                    className={`h-6 w-6 rounded-full ring-offset-2 ring-offset-surface transition ${user.color === c ? 'ring-2 ring-primary' : 'hover:scale-110'}`}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
          </div>
          <TextField label="Email" value={user.email} disabled readOnly />
          <TextField label="Full name" error={profile.formState.errors.name?.message} {...profile.register('name')} />
          <TextField label="Job title" placeholder="e.g. Product Designer" error={profile.formState.errors.title?.message} {...profile.register('title')} />
          <div className="space-y-1.5">
            <label htmlFor="bio" className="block text-xs font-medium text-muted">
              Bio
            </label>
            <textarea id="bio" rows={3} {...profile.register('bio')} className="w-full resize-none rounded-lg border border-line bg-app/60 p-3 text-sm text-fg outline-none focus:border-primary focus:ring-2 focus:ring-primary/25" />
            {profile.formState.errors.bio && <p className="text-xs text-red-400">{profile.formState.errors.bio.message}</p>}
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary">
              Save profile
            </Button>
          </div>
        </form>

        <form
          className="space-y-4 border-t border-line pt-6"
          onSubmit={pw.handleSubmit(async (v) => {
            setPwError(null);
            const res = await useAuthStore.getState().changePassword(v.current, v.next);
            if (!res.ok) return setPwError(res.error ?? 'Could not change password.');
            toast.success('Password changed');
            pw.reset();
          })}
        >
          <h3 className="text-sm font-semibold">Change password</h3>
          <PasswordField label="Current password" autoComplete="current-password" error={pw.formState.errors.current?.message} {...pw.register('current')} />
          <PasswordField label="New password" autoComplete="new-password" error={pw.formState.errors.next?.message} {...pw.register('next')} />
          <PasswordField label="Confirm new password" autoComplete="new-password" error={pw.formState.errors.confirm?.message} {...pw.register('confirm')} />
          {pwError && <p className="text-sm text-red-400">{pwError}</p>}
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={pw.formState.isSubmitting}>
              Update password
            </Button>
          </div>
        </form>

        <div className="space-y-3 border-t border-line pt-6">
          <h3 className="text-sm font-semibold text-red-400">Danger zone</h3>
          <p className="text-xs text-muted">Remove every account, workspace and canvas stored by this app in your browser, then reload.</p>
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              const ok = await confirmDialog({ title: 'Reset all local data?', message: 'This deletes all accounts, workspaces, canvases and preferences stored in this browser. It cannot be undone.', confirmLabel: 'Erase everything', danger: true });
              if (!ok) return;
              // Flush before erasing storage so a pending beforeunload save cannot
              // recreate a canvas key after the user chose to reset everything.
              saveNow();
              clearPrefixed(STORAGE_KEYS.prefix);
              window.location.hash = '#/login';
              window.location.reload();
            }}
          >
            Reset local data
          </Button>
        </div>
      </div>
    </Modal>
  );
}
