import { create } from 'zustand';
import type { User } from '@/types';
import {
  changePassword,
  clearSession,
  emailExists,
  ensureDemoUser,
  loginUser,
  readSession,
  registerUser,
  resetPassword,
  updateStoredUser,
  writeSession,
} from '@/services/authService';

interface AuthState {
  user: User | null;
  hydrated: boolean;
  login: (email: string, password: string, remember: boolean) => Promise<{ ok: boolean; error?: string }>;
  register: (input: { name: string; email: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  resetPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  emailExists: (email: string) => boolean;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'bio' | 'title' | 'color'>>) => void;
  changePassword: (current: string, next: string) => Promise<{ ok: boolean; error?: string }>;
}

ensureDemoUser();

export const useAuthStore = create<AuthState>((set, get) => ({
  // localStorage is read synchronously on the client (no SSR in this build), so there is no flash/mismatch.
  user: readSession(),
  hydrated: true,
  async login(email, password, remember) {
    const res = await loginUser(email, password);
    if (!res.ok) return res;
    writeSession(res.user.id, remember);
    set({ user: res.user });
    return { ok: true };
  },
  async register(input) {
    const res = await registerUser(input);
    if (!res.ok) return res;
    writeSession(res.user.id, true);
    set({ user: res.user });
    return { ok: true };
  },
  logout() {
    clearSession();
    set({ user: null });
  },
  async resetPassword(email, password) {
    const res = await resetPassword(email, password);
    return res.ok ? { ok: true } : res;
  },
  emailExists,
  updateProfile(patch) {
    const u = get().user;
    if (!u) return;
    const next = updateStoredUser(u.id, patch);
    if (next) set({ user: next });
  },
  changePassword: (current, next) => {
    const u = get().user;
    if (!u) return Promise.resolve({ ok: false, error: 'Not signed in.' });
    return changePassword(u.id, current, next);
  },
}));
