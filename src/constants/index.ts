export const APP_NAME = 'Lumina';
export const GRID = 20;
export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 4;
export const MIN_SIZE = 24;

export const DEMO_ACCOUNT = { email: 'demo@lumina.app', password: 'Demo1234' };
export const RESET_CODE = '482913';

export const STORAGE_KEYS = {
  users: 'lumina:users',
  session: 'lumina:session',
  ui: 'lumina:ui',
  workspaces: 'lumina:workspaces',
  collab: 'lumina:collab',
  canvas: (id: string) => `lumina:canvas:${id}`,
  prefix: 'lumina:',
} as const;

export const STICKY_COLORS = ['#FDE68A', '#FBCFE8', '#BAE6FD', '#BBF7D0', '#DDD6FE', '#FED7AA', '#FFFFFF'];
export const SHAPE_COLORS = [
  '#6366F1',
  '#8B5CF6',
  '#22D3EE',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
  '#64748B',
  '#1E293B',
  '#F8FAFC',
  'transparent',
];
export const LINE_COLORS = ['#94A3B8', '#6366F1', '#8B5CF6', '#22D3EE', '#10B981', '#F59E0B', '#EF4444', '#F8FAFC', '#0F172A'];
export const TEXT_COLORS = ['auto', '#F8FAFC', '#0F172A', '#6366F1', '#22D3EE', '#10B981', '#F59E0B', '#EF4444'];
export const WORKSPACE_COLORS = ['#6366F1', '#8B5CF6', '#22D3EE', '#10B981', '#F59E0B', '#EC4899'];
export const AVATAR_COLORS = ['#6366F1', '#8B5CF6', '#22D3EE', '#10B981', '#F59E0B', '#EC4899', '#EF4444', '#60A5FA'];
export const FONT_SIZES = [12, 14, 16, 18, 20, 24, 32, 40, 48, 64];

export const SHORTCUT_GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: 'Tools',
    items: [
      ['V', 'Select'],
      ['H', 'Hand / pan'],
      ['S', 'Sticky note'],
      ['T', 'Text'],
      ['R', 'Rectangle'],
      ['O', 'Circle'],
      ['D', 'Diamond'],
      ['Y', 'Triangle'],
      ['A', 'Arrow'],
      ['L', 'Line'],
      ['F', 'Frame'],
      ['C', 'Connector'],
      ['M', 'Comment'],
      ['I', 'Upload image'],
    ],
  },
  {
    title: 'Edit',
    items: [
      ['Ctrl Z', 'Undo'],
      ['Ctrl Shift Z', 'Redo'],
      ['Ctrl C / X / V', 'Copy / cut / paste'],
      ['Ctrl D', 'Duplicate'],
      ['Ctrl A', 'Select all'],
      ['Del', 'Delete selection'],
      ['Arrows', 'Nudge (Shift = 10×)'],
      ['Ctrl ] / [', 'Bring to front / send back'],
      ['Enter / dbl-click', 'Edit text'],
    ],
  },
  {
    title: 'View',
    items: [
      ['Space + drag', 'Pan'],
      ['Wheel / pinch', 'Zoom'],
      ['Ctrl 0', 'Reset zoom to 100%'],
      ['Shift 1', 'Fit content'],
      ['Ctrl + / −', 'Zoom in / out'],
      ['Shift G', 'Toggle grid'],
      ['Ctrl K', 'Search'],
      ['Ctrl S', 'Save now'],
      ['?', 'Keyboard shortcuts'],
      ['Alt (drag)', 'Disable snapping'],
    ],
  },
];
