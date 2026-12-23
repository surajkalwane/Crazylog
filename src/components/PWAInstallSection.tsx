import { Check, Download, ExternalLink } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallSectionProps {
  onNotify?: (message: string) => void;
}

export function PWAInstallSection({ onNotify }: PWAInstallSectionProps) {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const isDevPreviewHost =
    typeof window !== 'undefined' && window.location.hostname.startsWith('ais-dev-');

  async function handleDirectInstall() {
    const outcome = await install();
    if (outcome === 'accepted') {
      onNotify?.('Downloading and installing Crazylog app…');
    } else if (outcome === 'unavailable') {
      onNotify?.('Open the Published or Shared link directly in Google Chrome to start one-tap install.');
    }
  }

  return (
    <section
      className="surface-card rounded-2xl p-5 sm:p-7 space-y-3"
      aria-label="Install app on mobile or desktop"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <img
            src="/pwa-192x192.png"
            alt="Crazylog app icon"
            className="h-12 w-12 rounded-xl shrink-0"
          />
          <div className="space-y-1">
            <h2
              className="font-display text-xl font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Install App
            </h2>
            <p
              className="text-xs sm:text-sm leading-relaxed max-w-[65ch]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isInstalled
                ? 'Crazylog is installed on this device and running in app mode.'
                : isInstallable
                  ? 'Tap Install Crazylog to download and add it straight to your home screen.'
                  : isInIframe
                    ? 'Direct app install cannot start inside an embedded preview frame.'
                    : isIOS
                      ? 'Apple Safari installs web apps via the Share button rather than an install prompt.'
                      : 'Waiting for Google Chrome to enable one-tap install on this device.'}
            </p>
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-start sm:items-end gap-1.5">
          {isInstalled ? (
            <span
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium surface-alt"
              style={{ color: 'var(--text-primary)' }}
            >
              <Check className="h-4 w-4 text-emerald-500 check-draw" aria-hidden="true" />
              <span>Installed</span>
            </span>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={handleDirectInstall}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium cursor-pointer min-h-[44px] whitespace-nowrap btn-press"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-contrast)',
              }}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Install Crazylog</span>
            </button>
          ) : isInIframe ? (
            <a
              href={typeof window !== 'undefined' ? window.location.href : '/'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium cursor-pointer min-h-[44px] whitespace-nowrap btn-press"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-contrast)',
              }}
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Open in Browser to Install</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              title={
                isIOS
                  ? 'Use Share then Add to Home Screen in Safari'
                  : 'Open this page in Google Chrome to enable direct app install'
              }
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium min-h-[44px] whitespace-nowrap opacity-55 cursor-not-allowed"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-contrast)',
              }}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Install Crazylog</span>
            </button>
          )}
        </div>
      </div>

      {isDevPreviewHost && !isInstalled && (
        <p className="text-xs leading-relaxed max-w-[65ch]" style={{ color: 'var(--text-secondary)' }}>
          You are on the temporary AI Studio preview link (ais-dev). Installed Android apps from the preview link can close on launch due to preview login checks — Publish the app first and install from the published link.
        </p>
      )}

      {!isInstalled && !isInstallable && (
        <p className="text-xs leading-relaxed max-w-[65ch]" style={{ color: 'var(--text-muted)' }}>
          {isInIframe
            ? 'Open the Published or Shared link directly in Google Chrome on your phone, then tap Install Crazylog for direct installation.'
            : isIOS
              ? 'On iPhone/iPad Safari, tap Share at the bottom toolbar and choose Add to Home Screen.'
              : 'On Android 8.1 (Vivo Y95), uninstall any older Crazylog icon first, open the Published link directly in Google Chrome, then tap Install Crazylog (or Chrome’s ⋮ menu → Install app).'}
        </p>
      )}
    </section>
  );
}
