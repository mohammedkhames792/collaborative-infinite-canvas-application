import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ActivityItem, AppNotification, Invitation, Profile } from '@/types';
import { AVATAR_COLORS, STORAGE_KEYS } from '@/constants';
import { MOCK_MEMBERS, seedActivity, seedNotifications } from '@/services/collabMock';
import { useAuthStore } from '@/stores/authStore';
import { uid } from '@/utils/format';

interface LogInput {
  workspaceId: string;
  canvasId?: string;
  text: string;
  actorId?: string;
}

interface CollabState {
  members: Profile[];
  /** null = acting as the signed-in user; otherwise a demo collaborator id. */
  actingAsId: string | null;
  activity: ActivityItem[];
  notifications: AppNotification[];
  invitations: Invitation[];
  switchActor: (id: string | null) => void;
  logActivity: (input: LogInput) => void;
  addNotification: (text: string, actorId?: string) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  clearNotifications: () => void;
  invite: (workspaceId: string, email: string, role: 'editor' | 'viewer') => Invitation;
  acceptInvitation: (id: string) => void;
  revokeInvitation: (id: string) => void;
}

export const useCollabStore = create<CollabState>()(
  persist(
    (set, get) => ({
      members: MOCK_MEMBERS,
      actingAsId: null,
      activity: seedActivity(),
      notifications: seedNotifications(),
      invitations: [],
      switchActor: (id) => set({ actingAsId: id }),
      logActivity({ workspaceId, canvasId, text, actorId }) {
        const actor = actorId ?? get().actingAsId ?? useAuthStore.getState().user?.id ?? 'anonymous';
        const last = get().activity[0];
        const now = Date.now();
        if (last && last.actorId === actor && last.text === text && now - last.ts < 15_000) return;
        const item: ActivityItem = { id: uid('a'), workspaceId, canvasId, actorId: actor, text, ts: now };
        set((s) => ({ activity: [item, ...s.activity].slice(0, 300) }));
      },
      addNotification(text, actorId) {
        set((s) => ({
          notifications: [{ id: uid('n'), text, actorId, ts: Date.now(), read: false }, ...s.notifications].slice(0, 60),
        }));
      },
      markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      markRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      clearNotifications: () => set({ notifications: [] }),
      invite(workspaceId, email, role) {
        const inv: Invitation = { id: uid('inv'), workspaceId, email: email.trim().toLowerCase(), role, status: 'pending', createdAt: Date.now() };
        set((s) => ({ invitations: [inv, ...s.invitations] }));
        return inv;
      },
      acceptInvitation(id) {
        const inv = get().invitations.find((i) => i.id === id);
        if (!inv || inv.status === 'accepted') return;
        const name = inv.email
          .split('@')[0]
          .split(/[._-]/)
          .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
          .join(' ');
        const member: Profile = {
          id: uid('m-'),
          name,
          email: inv.email,
          color: AVATAR_COLORS[get().members.length % AVATAR_COLORS.length],
          title: 'Invited guest',
          role: inv.role,
          online: true,
        };
        set((s) => ({
          members: [...s.members, member],
          invitations: s.invitations.map((i) => (i.id === id ? { ...i, status: 'accepted' } : i)),
        }));
        get().addNotification(`${name} accepted your invitation`, member.id);
        get().logActivity({ workspaceId: inv.workspaceId, text: 'joined the workspace', actorId: member.id });
      },
      revokeInvitation: (id) => set((s) => ({ invitations: s.invitations.filter((i) => i.id !== id) })),
    }),
    { name: STORAGE_KEYS.collab, version: 1 },
  ),
);
