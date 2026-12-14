import { useEffect } from 'react';
import { Toaster } from 'sonner';
import type { Workspace } from '@/types';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { navigate, useRoute } from '@/hooks/useRoute';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { AppShell } from '@/features/layout/AppShell';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { CanvasView } from '@/features/canvas/CanvasView';
import { DialogHost } from '@/components/ui/DialogHost';

const PUBLIC_ROUTES = ['/login', '/register', '/forgot'];

/** Resolve public/protected routes and prevent opening another local account's canvas. */
function resolve(path: string, userId: string | undefined, workspaces: Workspace[]): string {
  const signedIn = Boolean(userId);
  const isPublic = PUBLIC_ROUTES.includes(path);
  if (!signedIn) return isPublic ? path : '/login';
  if (isPublic || path === '/' || path === '') return '/workspace';

  const canvasMatch = path.match(/^\/workspace\/([^/]+)\/([^/]+)$/);
  if (canvasMatch && !workspaces.some((w) => w.id === canvasMatch[1] && w.ownerId === userId)) return '/workspace';
  return path;
}

export default function App() {
  const path = useRoute();
  const user = useAuthStore((s) => s.user);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const theme = useUiStore((s) => s.theme);
  const effective = resolve(path, user?.id, workspaces);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#080d1a' : '#f1f5f9');
  }, [theme]);

  // Seed demo workspaces for new users and keep the active workspace inside the
  // signed-in user's local account scope.
  useEffect(() => {
    if (user) useWorkspaceStore.getState().ensureSeed(user);
  }, [user]);

  useEffect(() => {
    if (effective !== path) navigate(effective, true);
  }, [effective, path]);

  const canvasMatch = effective.match(/^\/workspace\/([^/]+)\/([^/]+)$/);

  let page;
  if (!user || effective === '/login') page = effective === '/register' ? <RegisterPage /> : effective === '/forgot' ? <ForgotPasswordPage /> : <LoginPage />;
  else if (canvasMatch)
    page = (
      <AppShell workspaceId={canvasMatch[1]} canvasId={canvasMatch[2]}>
        <CanvasView key={canvasMatch[2]} workspaceId={canvasMatch[1]} canvasId={canvasMatch[2]} />
      </AppShell>
    );
  else
    page = (
      <AppShell>
        <Dashboard />
      </AppShell>
    );

  return (
    <>
      {page}
      <DialogHost />
      <Toaster theme={theme} position="top-center" offset={64} closeButton toastOptions={{ style: { background: 'var(--c-surface)', border: '1px solid var(--c-line)', color: 'var(--c-fg)' } }} />
    </>
  );
}
