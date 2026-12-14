import type { ActivityItem, AppNotification, Profile } from '@/types';

/** Local mock collaborators – no networking involved. */
export const MOCK_MEMBERS: Profile[] = [
  { id: 'm-ava', name: 'Ava Chen', email: 'ava@lumina.app', color: '#F472B6', title: 'Product Designer', role: 'editor', online: true },
  { id: 'm-marcus', name: 'Marcus Lee', email: 'marcus@lumina.app', color: '#34D399', title: 'Engineering Lead', role: 'editor', online: true },
  { id: 'm-priya', name: 'Priya Patel', email: 'priya@lumina.app', color: '#FBBF24', title: 'UX Researcher', role: 'editor', online: true },
  { id: 'm-sam', name: 'Sam Rivera', email: 'sam@lumina.app', color: '#60A5FA', title: 'Product Manager', role: 'viewer', online: false },
];

const min = 60_000;
export function seedActivity(): ActivityItem[] {
  const now = Date.now();
  return [
    { id: 'a1', workspaceId: '*', actorId: 'm-ava', text: 'added 4 sticky notes to the brainstorm', ts: now - 12 * min },
    { id: 'a2', workspaceId: '*', actorId: 'm-marcus', text: 'connected “Research” to “Prototype”', ts: now - 47 * min },
    { id: 'a3', workspaceId: '*', actorId: 'm-priya', text: 'left a comment on a sticky note', ts: now - 3 * 60 * min },
    { id: 'a4', workspaceId: '*', actorId: 'm-sam', text: 'viewed the board', ts: now - 26 * 60 * min },
  ];
}

export function seedNotifications(): AppNotification[] {
  const now = Date.now();
  return [
    { id: 'n1', text: 'Ava Chen mentioned you in a comment', actorId: 'm-ava', ts: now - 8 * min, read: false },
    { id: 'n2', text: 'Marcus Lee joined the workspace', actorId: 'm-marcus', ts: now - 2 * 60 * min, read: false },
    { id: 'n3', text: 'Welcome to Lumina! Press ? to see keyboard shortcuts.', ts: now - 5 * 60 * min, read: true },
  ];
}

export const SIMULATED_REPLIES = [
  'Love this direction — can we explore it a bit more?',
  'Agreed. Let’s tag it for the next review.',
  'Good catch! I’ll update my section.',
  'Could we connect this to the roadmap frame?',
  'Nice. This makes the flow much clearer.',
];

export const SIMULATED_ACTIONS = [
  'is reviewing the board',
  'edited a sticky note',
  'moved a shape',
  'added a new frame',
  'resolved a comment',
  'connected two elements',
];
