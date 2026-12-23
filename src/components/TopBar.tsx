import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useMagnetic } from '../hooks/useMagnetic';
import type { ActiveTab } from '../types/journal';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  hasTodayEntry: boolean;
  onLogToday: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'calendar', label: 'Calendar' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'insights', label: 'Insights' },
  { id: 'themes', label: 'Themes' },
];

/**
 * Clean 3-zone top bar: single-word brand mark, 4 concise text links with a sliding underline, 1 primary CTA.
 */
export function TopBar({
  activeTab,
  onSelectTab,
  hasTodayEntry,
  onLogToday,
}: TopBarProps) {
  const { onPointerMove, onPointerLeave, magneticStyle } = useMagnetic(6);
  const navRef = useRef<HTMLElement>(null);
  const buttonRefs = useRef<Partial<Record<ActiveTab, HTMLButtonElement | null>>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measureIndicator = useCallback(
    (animate: boolean) => {
      const btn = buttonRefs.current[activeTab];
      const nav = navRef.current;
      if (!btn || !nav) return;
      const left = btn.offsetLeft;
      const width = btn.offsetWidth;
      setIndicator((prev) => ({
        left,
        width,
        ready: animate ? prev.ready || prev.width > 0 : prev.ready,
      }));
    },
    [activeTab]
  );

  useLayoutEffect(() => {
    const id = window.requestAnimationFrame(() => measureIndicator(true));
    return () => window.cancelAnimationFrame(id);
  }, [measureIndicator]);

  useEffect(() => {
    const onResize = () => measureIndicator(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [measureIndicator]);

  return (
    <header
      className="sticky top-0 z-30 backdrop-blur-md hairline-b topbar-surface"
    >
      <div className="mx-auto flex h-14 md:h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark only */}
        <button
          type="button"
          onClick={() => onSelectTab('calendar')}
          className="font-display text-xl md:text-2xl font-medium whitespace-nowrap shrink-0 cursor-pointer btn-press"
          style={{ color: 'var(--text-primary)' }}
        >
          Crazylog
        </button>

        {/* Zone 2: Desktop single-line text nav links */}
        <nav
          ref={navRef}
          aria-label="Primary navigation"
          className="relative hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  buttonRefs.current[item.id] = el;
                }}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className="relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer btn-press"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[2px] left-0 h-[2px]"
            style={{
              width: indicator.width,
              transform: `translateX(${indicator.left}px)`,
              backgroundColor: 'var(--accent)',
              opacity: indicator.width > 0 ? 1 : 0,
              transition: indicator.ready
                ? 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), width 240ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease'
                : 'none',
            }}
          />
        </nav>

        {/* Zone 3: Single primary action pinned in the same spot on every screen */}
        <button
          type="button"
          onClick={onLogToday}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] btn-press"
          style={{
            ...magneticStyle,
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-contrast)',
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{hasTodayEntry ? 'Edit Today' : 'Log Today'}</span>
        </button>
      </div>
    </header>
  );
}
