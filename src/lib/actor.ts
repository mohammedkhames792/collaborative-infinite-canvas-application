import { useAuthStore } from '@/stores/authStore';
import { useCollabStore } from '@/stores/collabStore';

/** The profile id that currently "performs" actions (current user or a demo collaborator). */
export function getActorId(): string {
  return useCollabStore.getState().actingAsId ?? useAuthStore.getState().user?.id ?? 'anonymous';
}
