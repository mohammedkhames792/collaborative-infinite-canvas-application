import { useCallback, useMemo } from 'react';
import type { Profile, User } from '@/types';
import { useAuthStore } from '@/stores/authStore';
import { useCollabStore } from '@/stores/collabStore';

export const userToProfile = (u: User): Profile => ({
  id: u.id,
  name: u.name,
  email: u.email,
  color: u.color,
  title: u.title || 'Workspace owner',
  role: 'owner',
  online: true,
});

const UNKNOWN: Profile = { id: 'unknown', name: 'Unknown', email: '', color: '#64748B', title: '', role: 'viewer', online: false };

export function useProfiles() {
  const user = useAuthStore((s) => s.user);
  const members = useCollabStore((s) => s.members);
  const actingAsId = useCollabStore((s) => s.actingAsId);
  const me = useMemo(() => (user ? userToProfile(user) : UNKNOWN), [user]);
  const all = useMemo(() => [me, ...members], [me, members]);
  const get = useCallback((id: string): Profile => all.find((p) => p.id === id) ?? UNKNOWN, [all]);
  const actor = useMemo(() => all.find((p) => p.id === (actingAsId ?? me.id)) ?? me, [all, actingAsId, me]);
  return { me, members, all, get, actor };
}
