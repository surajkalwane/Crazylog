import { Plus } from 'lucide-react';
import { MOOD_MAP } from '../constants/journalData';
import type { JournalEntry } from '../types/journal';
import { buildRecentDays, formatShortDate } from '../utils/journalLogic';

interface MoodFlowChartProps {
  entries: JournalEntry[];
  todayKey: string;
  onSelectDate: (dateKey: string) => void;
  onLogToday: () => void;
}

export function MoodFlowChart({
  entries,
  todayKey,
  onSelectDate,
  onLogToday,
}: MoodFlowChartProps) {
  const curveDays = buildRecentDays(todayKey, 21);
  const entryMap = new Map(entries.map((entry) => [entry.date, entry]));
  const chartW = 640;
  const chartH = 190;
  const padX = 28;
  const padY = 20;
  const stepX = (chartW - padX * 2) / Math.max(1, curveDays.length - 1);

  const curvePoints = curveDays
    .map((dateKey, idx) => {
      const entry = entryMap.get(dateKey);
      if (!entry) return null;
      const score = MOOD_MAP[entry.mood].score;
      const x = padX + idx * stepX;
      const y = chartH - padY - ((score - 1) / 4) * (chartH - padY * 2);
      return { dateKey, score, x, y, mood: entry.mood };
    })
    .filter((point): point is NonNullable<typeof point> => point !== null);

  const polylinePath = curvePoints
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ');

  return (
    <section className="surface-card rounded-2xl p-5 sm:p-7" aria-label="21-day mood flow">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
        <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
          21-Day Mood Flow
        </h2>
        <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {formatShortDate(curveDays[0])} — {formatShortDate(curveDays[curveDays.length - 1])}
        </span>
      </div>

      {curvePoints.length < 2 ? (
        <div className="py-8 text-center flex flex-col items-center">
          <p className="text-sm max-w-[42ch] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Log at least two days in the past three weeks to see your mood flow curve emerge here.
          </p>
          {entries.length < 2 && (
            <button
              type="button"
              onClick={onLogToday}
              className="mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium cursor-pointer min-h-[40px] btn-press"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-contrast)',
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log Today</span>
            </button>
          )}
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full min-w-[460px] h-auto"
            role="img"
            aria-label="Mood score line chart over the last 21 days"
          >
            {[1, 2, 3, 4, 5].map((level) => {
              const y = chartH - padY - ((level - 1) / 4) * (chartH - padY * 2);
              return (
                <g key={level}>
                  <line
                    x1={padX}
                    x2={chartW - padX}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.09"
                    strokeDasharray={level === 3 ? '0' : '4 4'}
                  />
                  <text x={8} y={y + 4} fontSize="10" fill="currentColor" opacity="0.45">
                    {level}
                  </text>
                </g>
              );
            })}

            <path
              d={polylinePath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {curvePoints.map((point) => (
              <g
                key={point.dateKey}
                className="cursor-pointer"
                onClick={() => onSelectDate(point.dateKey)}
              >
                <title>{`${formatShortDate(point.dateKey)}: ${MOOD_MAP[point.mood].label} (${point.score}/5)`}</title>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r="6.5"
                  fill={MOOD_MAP[point.mood].fill}
                  stroke="var(--bg-surface)"
                  strokeWidth="2"
                />
              </g>
            ))}
          </svg>
        </div>
      )}
    </section>
  );
}
