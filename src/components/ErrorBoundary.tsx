import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected display error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Crazylog render error:', error, info.componentStack);
  }

  async handleResetCache() {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
    } catch {
      // ignore cleanup failures
    }
    window.location.reload();
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{
          backgroundColor: 'var(--bg-canvas, #ffffff)',
          color: 'var(--text-primary, #111113)',
        }}
      >
        <div
          className="w-full max-w-md rounded-2xl p-6 space-y-4"
          style={{
            backgroundColor: 'var(--bg-surface, #ffffff)',
            border: '1px solid var(--border-strong, rgba(17,17,19,0.22))',
          }}
        >
          <h1 className="font-display text-xl font-medium">
            Crazylog needed a quick reset
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary, #52525b)' }}>
            Something interrupted startup ({this.state.errorMessage}). Your saved journal entries remain in your browser.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl px-4 py-2.5 text-sm font-medium cursor-pointer min-h-[44px]"
              style={{
                backgroundColor: 'var(--accent, #18181b)',
                color: 'var(--accent-contrast, #ffffff)',
              }}
            >
              Reload App
            </button>
            <button
              type="button"
              onClick={() => void this.handleResetCache()}
              className="rounded-xl px-4 py-2.5 text-sm font-medium cursor-pointer min-h-[44px]"
              style={{
                backgroundColor: 'var(--bg-surface-alt, #f4f4f5)',
                color: 'var(--text-primary, #111113)',
              }}
            >
              Refresh App Cache
            </button>
          </div>
        </div>
      </div>
    );
  }
}
