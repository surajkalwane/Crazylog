import { BookText, CalendarDays, LineChart, Palette } from 'lucide-react';
import type { ActiveTab } from '../types/journal';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

const ITEMS: Array<{
  id: ActiveTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
  { id: 'timeline', label: 'Timeline', Icon: BookText },
  { id: 'insights', label: 'Insights', Icon: LineChart },
  { id: 'themes', label: 'Themes', Icon: Palette },
];

/**
 * Compact mobile-only bottom navigation bar (h-16 = 64px; header + nav stays <= 15% of 844px viewport).
 */
export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const activeIndex = Math.max(
    0,
    ITEMS.findIndex((item) => item.id === activeTab)
  );

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-4 md:hidden backdrop-blur-md hairline-t bottomnav-surface"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-[2px] w-1/4 flex justify-center"
        style={{
          transform: `translateX(${activeIndex * 100}%)`,
          transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <span className="h-full w-10" style={{ backgroundColor: 'var(--accent)' }} />
      </div>

      {ITEMS.map(({ id, label, Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            aria-current={active ? 'page' : undefined}
            className="flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer btn-press"
            style={{
              color: active ? 'var(--accent)' : 'var(--text-muted)',
            }}
          >
            <Icon
              className={`h-5 w-5 transition-transform duration-200 ${active ? 'scale-105' : ''}`}
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium whitespace-nowrap">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
