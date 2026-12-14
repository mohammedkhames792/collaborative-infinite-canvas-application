import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ToolType } from '@/types';
import { STORAGE_KEYS } from '@/constants';

export interface ContextMenuState {
  x: number;
  y: number;
  wx: number;
  wy: number;
  elementId: string | null;
}
export interface PendingComment {
  x: number;
  y: number;
  elementId?: string;
  ox?: number;
  oy?: number;
}
export type RightPanel = null | 'comments' | 'activity' | 'members';

interface UiState {
  theme: 'dark' | 'light';
  sidebarOpen: boolean;
  snap: boolean;
  showGrid: boolean;
  showMinimap: boolean;
  showCursors: boolean;
  wheelMode: 'zoom' | 'pan';
  // transient
  mobileNavOpen: boolean;
  tool: ToolType;
  rightPanel: RightPanel;
  templatesOpen: boolean;
  searchOpen: boolean;
  shortcutsOpen: boolean;
  profileOpen: boolean;
  inviteOpen: boolean;
  contextMenu: ContextMenuState | null;
  pendingComment: PendingComment | null;
  activeCommentId: string | null;
  patch: (p: Partial<UiState>) => void;
  toggleTheme: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarOpen: true,
      snap: true,
      showGrid: true,
      showMinimap: true,
      showCursors: true,
      wheelMode: 'zoom',
      mobileNavOpen: false,
      tool: 'select',
      rightPanel: null,
      templatesOpen: false,
      searchOpen: false,
      shortcutsOpen: false,
      profileOpen: false,
      inviteOpen: false,
      contextMenu: null,
      pendingComment: null,
      activeCommentId: null,
      patch: (p) => set(p),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
    }),
    {
      name: STORAGE_KEYS.ui,
      version: 1,
      partialize: (s) => ({
        theme: s.theme,
        sidebarOpen: s.sidebarOpen,
        snap: s.snap,
        showGrid: s.showGrid,
        showMinimap: s.showMinimap,
        showCursors: s.showCursors,
        wheelMode: s.wheelMode,
      }),
    },
  ),
);
