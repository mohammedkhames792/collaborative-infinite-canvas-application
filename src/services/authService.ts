import type { User } from '@/types';
import { AVATAR_COLORS, DEMO_ACCOUNT, STORAGE_KEYS } from '@/constants';
import { readJson, removeKey, writeJson } from '@/lib/storage';
import { uid } from '@/utils/format';

/**
 * SIMULATED authentication. Everything lives in localStorage – this is a demo
 * and provides no real security.
 */
interface StoredUser extends User {
  passwordHash: string;
}
export type AuthResult = { ok: true; user: User } | { ok: false; error: string };

const delay = (ms = 450) => new Promise<void>((r) => setTimeout(r, ms));

function hashPassword(pw: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  const s = `lumina::${pw}`;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
}

const strip = ({ passwordHash: _ph, ...user }: StoredUser): User => user;
const getUsers = () => readJson<StoredUser[]>(STORAGE_KEYS.users) ?? [];
const saveUsers = (u: StoredUser[]) => writeJson(STORAGE_KEYS.users, u);
const norm = (e: string) => e.trim().toLowerCase();

export function ensureDemoUser() {
  const users = getUsers();
  if (users.some((u) => u.email === DEMO_ACCOUNT.email)) return;
  users.push({
    id: 'user-demo',
    name: 'Demo User',
    email: DEMO_ACCOUNT.email,
    color: AVATAR_COLORS[0],
    bio: 'Exploring Lumina with the demo account.',
    title: 'Product Designer',
    createdAt: Date.now(),
    passwordHash: hashPassword(DEMO_ACCOUNT.password),
  });
  saveUsers(users);
}

export async function registerUser(input: { name: string; email: string; password: string }): Promise<AuthResult> {
  await delay();
  const users = getUsers();
  const email = norm(input.email);
  if (users.some((u) => u.email === email)) return { ok: false, error: 'An account with this email already exists.' };
  const user: StoredUser = {
    id: uid('u'),
    name: input.name.trim(),
    email,
    color: AVATAR_COLORS[users.length % AVATAR_COLORS.length],
    bio: '',
    title: '',
    createdAt: Date.now(),
    passwordHash: hashPassword(input.password),
  };
  if (!saveUsers([...users, user])) return { ok: false, error: 'Could not save your account (storage unavailable).' };
  return { ok: true, user: strip(user) };
}

export async function loginUser(email: string, password: string): Promise<AuthResult> {
  await delay();
  const u = getUsers().find((x) => x.email === norm(email));
  if (!u || u.passwordHash !== hashPassword(password)) return { ok: false, error: 'Incorrect email or password.' };
  return { ok: true, user: strip(u) };
}

export async function resetPassword(email: string, password: string): Promise<AuthResult> {
  await delay();
  const users = getUsers();
  const idx = users.findIndex((u) => u.email === norm(email));
  if (idx < 0) return { ok: false, error: 'No account found for that email.' };
  users[idx] = { ...users[idx], passwordHash: hashPassword(password) };
  saveUsers(users);
  return { ok: true, user: strip(users[idx]) };
}

export function emailExists(email: string) {
  return getUsers().some((u) => u.email === norm(email));
}

export function updateStoredUser(id: string, patch: Partial<Pick<User, 'name' | 'bio' | 'title' | 'color'>>): User | null {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx < 0) return null;
  users[idx] = { ...users[idx], ...patch };
  saveUsers(users);
  return strip(users[idx]);
}

export async function changePassword(id: string, current: string, next: string): Promise<{ ok: boolean; error?: string }> {
  await delay(350);
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx < 0) return { ok: false, error: 'Account not found.' };
  if (users[idx].passwordHash !== hashPassword(current)) return { ok: false, error: 'Current password is incorrect.' };
  users[idx] = { ...users[idx], passwordHash: hashPassword(next) };
  saveUsers(users);
  return { ok: true };
}

export function getUserById(id: string): User | null {
  const u = getUsers().find((x) => x.id === id);
  return u ? strip(u) : null;
}

interface Session {
  userId: string;
}
export function readSession(): User | null {
  const s = readJson<Session>(STORAGE_KEYS.session, 'local') ?? readJson<Session>(STORAGE_KEYS.session, 'session');
  return s ? getUserById(s.userId) : null;
}
export function writeSession(userId: string, remember: boolean) {
  clearSession();
  writeJson(STORAGE_KEYS.session, { userId }, remember ? 'local' : 'session');
}
export function clearSession() {
  removeKey(STORAGE_KEYS.session, 'local');
  removeKey(STORAGE_KEYS.session, 'session');
}
