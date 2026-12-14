import { useEffect, useState } from 'react';

/** Minimal hash router (the production build is a single static HTML file). */
export function getPath(): string {
  const h = typeof window === 'undefined' ? '' : window.location.hash.replace(/^#/, '');
  const path = h.split('?')[0] || '/';
  return path.startsWith('/') ? path : `/${path}`;
}

export function navigate(path: string, replace = false) {
  const target = `#${path}`;
  if (window.location.hash === target) return;
  if (replace) window.history.replaceState(null, '', target);
  else window.location.hash = target;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useRoute(): string {
  const [path, setPath] = useState(getPath);
  useEffect(() => {
    const on = () => setPath(getPath());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return path;
}
