import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initPWAListeners } from './hooks/usePWAInstall';
import './index.css';

initPWAListeners();

function canUseServiceWorker(): boolean {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }
  const host = window.location.hostname;
  if (host.startsWith('ais-dev-')) {
    return false;
  }
  try {
    if (window.self !== window.top) {
      return false;
    }
  } catch {
    return false;
  }
  return true;
}

function registerOfflineServiceWorker(): void {
  if (!canUseServiceWorker()) return;
  try {
    const meta = document.querySelector('meta[name="crazylog-sw"]');
    const swUrl = meta ? meta.getAttribute('content') : null;

    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        // Clean up any legacy Workbox /sw.js registration that may be stuck in immutable HTTP cache
        regs.forEach((reg) => {
          const url =
            (reg.active && reg.active.scriptURL) ||
            (reg.waiting && reg.waiting.scriptURL) ||
            (reg.installing && reg.installing.scriptURL) ||
            '';
          if (url && url.indexOf('/offline-sw.js') === -1 && /\/sw\.js(\?|$)/.test(url)) {
            reg.unregister().catch(() => {});
          }
        });
      })
      .catch(() => {});

    if (swUrl) {
      navigator.serviceWorker.register(swUrl, { scope: '/' }).catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });
    }
  } catch {
    // Ignore restricted browser environments without ServiceWorker support
  }
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'complete') {
    window.setTimeout(registerOfflineServiceWorker, 0);
  } else {
    window.addEventListener('load', () => {
      window.setTimeout(registerOfflineServiceWorker, 0);
    });
  }
}



