import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Layers, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}
interface State {
  hasError: boolean;
}

/** Keep an unexpected render error from leaving the user with a blank screen. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // This is a frontend-only demo; keep diagnostics local and avoid sending data anywhere.
    console.error('Lumina render error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex h-full items-center justify-center bg-app px-5 text-fg">
          <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-7 text-center shadow-xl" role="alert">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white">
              <Layers className="h-6 w-6" />
            </span>
            <h1 className="mt-5 text-xl font-semibold">Something went wrong</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">Lumina hit an unexpected error. Your last saved canvas remains in this browser.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <RefreshCw className="h-4 w-4" /> Reload app
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
