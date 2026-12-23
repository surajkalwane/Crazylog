import { useState } from 'react';
import { ChevronLeft, ChevronRight, Droplets, Moon, Plus, Star, Zap } from 'lucide-react';
import { MOOD_MAP, MOODS } from '../constants/journalData';
import { useMoodPack } from '../context/MoodPackContext';
import type { ActivityTag, InsightsMode, JournalEntry, StreakStats } from '../types/journal';
import {
  buildRecentDays,
  computeActivityCorrelations,
  computeEmotionCounts,
  computeMoodDistribution,
  computeYearRecap,
  countWords,
  formatFullDate,
  formatShortDate,
  getAvailableYears,
} from '../utils/journalLogic';
import { AnimatedNumber } from './AnimatedNumber';
import { MoodBean } from './MoodBean';
import { TagIcon } from './TagIcon';

interface InsightsViewProps {
  mode: InsightsMode;
  onChangeMode: (mode: InsightsMode) => void;
  recapYear: number;
  onChangeRecapYear: (year: number) => void;
  entries: JournalEntry[];
  allTags: ActivityTag[];
  streaks: StreakStats;
  todayKey: string;
  onSelectDate: (dateKey: string) => void;
  onLogToday: () => void;
}

export function InsightsView({
  mode,
  onChangeMode,
  recapYear,
  onChangeRecapYear,
  entries,
  allTags,
  streaks,
  todayKey,
  onSelectDate,
  onLogToday,
}: InsightsViewProps) {
  const { packMeta } = useMoodPack();
  const [yearSlideDir, setYearSlideDir] = useState<'prev' | 'next' | 'none'>('none');
  const distribution = computeMoodDistribution(entries);
  const correlations = computeActivityCorrelations(entries, allTags);
  const topCorrelations = correlations.slice(0, 6);
  const emotionCounts = computeEmotionCounts(entries).slice(0, 8);
  const recentDays = buildRecentDays(todayKey, 56); // 8 weeks grid
  const entryMap = new Map(entries.map((e) => [e.date, e]));

  const currentYear = Number(todayKey.slice(0, 4));
  const availableYears = getAvailableYears(entries, currentYear);
  const yearIdx = availableYears.indexOf(recapYear);
  const recap = computeYearRecap(entries, allTags, recapYear);
  const yearAnimClass =
    yearSlideDir === 'prev'
      ? 'animate-slide-prev'
      : yearSlideDir === 'next'
        ? 'animate-slide-next'
        : 'animate-card-swap';

  const totalWords = entries.reduce(
    (sum, e) => sum + countWords(e.note) + countWords(e.gratitude),
    0
  );
  const avgAllTimeNum =
    entries.length > 0
      ? Number(
          (
            entries.reduce((sum, e) => sum + MOOD_MAP[e.mood].score, 0) /
            entries.length
          ).toFixed(1)
        )
      : null;

  // Build SVG mood curve for the last 21 logged/chronological days
  const curveDays = buildRecentDays(todayKey, 21);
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
    .filter((pt): pt is NonNullable<typeof pt> => pt !== null);

  const polylinePath = curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="font-display text-2xl sm:text-3xl font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {mode === 'recap' ? `${recapYear} Year Recap` : 'Mood Insights'}
          </h1>
          <p className="mt-1 text-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {mode === 'recap'
              ? `Reflections & milestones from ${recap.entryCount} ${recap.entryCount === 1 ? 'day' : 'days'} in ${recapYear}`
              : `Patterns gently calculated from ${entries.length} local journal entries`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'recap' && availableYears.length > 1 && (
            <div className="inline-flex items-center gap-1 rounded-xl p-1 surface-alt">
              <button
                type="button"
                onClick={() => {
                  setYearSlideDir('prev');
                  onChangeRecapYear(availableYears[yearIdx + 1] ?? recapYear);
                }}
                disabled={yearIdx < 0 || yearIdx >= availableYears.length - 1}
                aria-label="Previous year"
                title={
                  yearIdx < 0 || yearIdx >= availableYears.length - 1
                    ? 'No earlier logged year available'
                    : `View ${availableYears[yearIdx + 1]}`
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed btn-press"
                style={{ color: 'var(--text-primary)' }}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                className="px-2 text-xs font-medium tabular-nums"
                style={{ color: 'var(--text-primary)' }}
              >
                {recapYear}
              </span>
              <button
                type="button"
                onClick={() => {
                  setYearSlideDir('next');
                  onChangeRecapYear(availableYears[yearIdx - 1] ?? recapYear);
                }}
                disabled={yearIdx <= 0}
                aria-label="Next year"
                title={yearIdx <= 0 ? 'Already viewing the latest year' : `View ${availableYears[yearIdx - 1]}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed btn-press"
                style={{ color: 'var(--text-primary)' }}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <div
            className="relative grid grid-cols-2 rounded-xl p-1 surface-alt"
            role="tablist"
            aria-label="Insights view mode"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg shadow-xs"
              style={{
                backgroundColor: 'var(--accent)',
                transform: `translateX(${mode === 'recap' ? '100%' : '0%'})`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'recap', label: 'Year Recap' },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeMode(tab.id)}
                  className="relative z-10 rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors duration-200 min-h-[34px] btn-press"
                  style={{
                    color: active ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {mode === 'recap' ? (
        recap.entryCount === 0 ? (
          <div key={`empty-${recapYear}`} className="surface-card rounded-2xl p-10 text-center flex flex-col items-center animate-view-enter">
            <MoodBean mood={null} size={64} className="mb-3" />
            <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
              No entries yet in {recapYear}
            </h2>
            <p className="mt-1.5 max-w-[42ch] text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Log your first check-in today to unlock your mood highlights, emotional patterns, and wellness rhythm for {recapYear}.
            </p>
            <button
              type="button"
              onClick={onLogToday}
              className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium cursor-pointer min-h-[44px] btn-press"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-contrast)',
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Log Today</span>
            </button>
          </div>
        ) : (
          <div key={`recap-${recapYear}`} className={`space-y-6 ${yearAnimClass}`}>
            {/* Recap Summary Strip */}
            <div className="surface-card rounded-2xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 p-5 sm:p-6">
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Days Logged</p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  <AnimatedNumber value={recap.entryCount} />
                </p>
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Avg Mood</p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {recap.averageMood !== null ? (
                    <>
                      <AnimatedNumber value={recap.averageMood} decimals={1} /> / 5
                    </>
                  ) : (
                    '—'
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Longest Streak</p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  <AnimatedNumber value={recap.longestStreak} /> days
                </p>
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Words Written</p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  <AnimatedNumber value={recap.totalWords} />
                </p>
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Photos Saved</p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  <AnimatedNumber value={recap.totalPhotos} />
                </p>
              </div>
            </div>

            {/* Dominant Mood + Daily Rhythm Averages */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {recap.dominantMood && (
                <section className="surface-card rounded-2xl p-6 flex items-center gap-5" aria-label="Dominant mood of the year">
                  <MoodBean mood={recap.dominantMood} size={88} decorative={false} className="shrink-0" />
                  <div className="min-w-0 space-y-1">
                    <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text-primary)' }}>
                      Signature Mood of {recapYear}
                    </h2>
                    <p className="text-sm font-medium" style={{ color: 'var(--accent)' }}>
                      {MOOD_MAP[recap.dominantMood].label} · {packMeta.characters[recap.dominantMood].name}
                    </p>
                    <p className="text-xs leading-relaxed max-w-[44ch]" style={{ color: 'var(--text-secondary)' }}>
                      Your most frequently logged character across {recap.entryCount} recorded days this year.
                    </p>
                  </div>
                </section>
              )}

              <section className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-4" aria-label="Daily wellness averages">
                <h2 className="font-display text-lg font-medium" style={{ color: 'var(--text-primary)' }}>
                  Average Daily Rhythm
                </h2>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl p-3.5 surface-alt space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                      <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                      Sleep
                    </span>
                    <p className="font-display text-xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                      {recap.avgSleep !== null ? (
                        <>
                          <AnimatedNumber value={recap.avgSleep} decimals={1} />h
                        </>
                      ) : (
                        '—'
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl p-3.5 surface-alt space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      Energy
                    </span>
                    <p className="font-display text-xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                      {recap.avgEnergy !== null ? (
                        <>
                          <AnimatedNumber value={recap.avgEnergy} decimals={1} />/5
                        </>
                      ) : (
                        '—'
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl p-3.5 surface-alt space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                      <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                      Water
                    </span>
                    <p className="font-display text-xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                      {recap.avgWater !== null ? <AnimatedNumber value={recap.avgWater} decimals={1} /> : '—'}
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* Brightest Day vs. Toughest Day Comparison */}
            {(recap.brightestDay || recap.toughestDay) && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {recap.brightestDay && (
                  <button
                    type="button"
                    onClick={() => onSelectDate(recap.brightestDay!.date)}
                    className="surface-card rounded-2xl p-6 text-left space-y-3 cursor-pointer transition-opacity hover:opacity-90"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <MoodBean mood={recap.brightestDay.mood} size={46} />
                        <div>
                          <h3 className="font-display text-lg font-medium" style={{ color: 'var(--text-primary)' }}>
                            Brightest Day · {formatFullDate(recap.brightestDay.date)}
                          </h3>
                          <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                            {MOOD_MAP[recap.brightestDay.mood].label} · {packMeta.characters[recap.brightestDay.mood].name}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {recap.brightestDay.energy}/5 energy · {recap.brightestDay.sleepHours}h
                      </span>
                    </div>
                    {recap.brightestDay.note && (
                      <p className="text-sm leading-relaxed line-clamp-3 max-w-[65ch]" style={{ color: 'var(--text-secondary)' }}>
                        {recap.brightestDay.note}
                      </p>
                    )}
                    {recap.brightestDay.gratitude && (
                      <p className="font-display text-xs max-w-[65ch]" style={{ color: 'var(--text-muted)' }}>
                        Grateful for: “{recap.brightestDay.gratitude}”
                      </p>
                    )}
                  </button>
                )}

                {recap.toughestDay && (
                  <button
                    type="button"
                    onClick={() => onSelectDate(recap.toughestDay!.date)}
                    className="surface-card rounded-2xl p-6 text-left space-y-3 cursor-pointer transition-opacity hover:opacity-90"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <MoodBean mood={recap.toughestDay.mood} size={46} />
                        <div>
                          <h3 className="font-display text-lg font-medium" style={{ color: 'var(--text-primary)' }}>
                            Toughest Day · {formatFullDate(recap.toughestDay.date)}
                          </h3>
                          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                            {MOOD_MAP[recap.toughestDay.mood].label} · {packMeta.characters[recap.toughestDay.mood].name}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {recap.toughestDay.energy}/5 energy · {recap.toughestDay.sleepHours}h
                      </span>
                    </div>
                    {recap.toughestDay.note && (
                      <p className="text-sm leading-relaxed line-clamp-3 max-w-[65ch]" style={{ color: 'var(--text-secondary)' }}>
                        {recap.toughestDay.note}
                      </p>
                    )}
                    {recap.toughestDay.gratitude && (
                      <p className="font-display text-xs max-w-[65ch]" style={{ color: 'var(--text-muted)' }}>
                        Grateful for: “{recap.toughestDay.gratitude}”
                      </p>
                    )}
                  </button>
                )}
              </div>
            )}

            {/* Top Emotions + Top Activities */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="surface-card rounded-2xl p-6 space-y-4" aria-label="Top emotions of the year">
                <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
                  Most Felt Emotions
                </h2>
                {recap.topEmotions.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Add specific feelings in your entries to see which emotions defined {recapYear}.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {recap.topEmotions.map(({ emotion, count }) => {
                      const pct = Math.round((count / Math.max(1, recap.entryCount)) * 100);
                      return (
                        <div key={emotion.id} className="flex items-center gap-3">
                          <span className="w-24 text-sm font-medium shrink-0" style={{ color: 'var(--text-primary)' }}>
                            {emotion.label}
                          </span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-md surface-alt">
                            <div
                              className="h-full rounded-md transition-[width] duration-300 ease-out"
                              style={{
                                width: `${pct}%`,
                                backgroundColor:
                                  emotion.tone === 'bright'
                                    ? '#F5C453'
                                    : emotion.tone === 'calm'
                                      ? '#74C693'
                                      : '#A999CF',
                              }}
                            />
                          </div>
                          <span className="w-16 text-right text-xs tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                            {count} {count === 1 ? 'day' : 'days'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="surface-card rounded-2xl p-6 space-y-4" aria-label="Top activities of the year">
                <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
                  Brightest Activities
                </h2>
                {recap.topActivities.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Tag activities in {recapYear} entries to reveal your happiest routines.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {recap.topActivities.map(({ tag, count, averageMood }) => (
                      <li
                        key={tag.id}
                        className="flex items-center justify-between rounded-xl px-3.5 py-2.5 surface-alt text-sm"
                      >
                        <span className="inline-flex items-center gap-2.5 font-medium" style={{ color: 'var(--text-primary)' }}>
                          <TagIcon name={tag.iconName} className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                          {tag.label}
                        </span>
                        <span className="tabular-nums text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                          {averageMood.toFixed(1)} / 5
                          <span className="mx-1.5" style={{ color: 'var(--text-muted)' }}>·</span>
                          <span style={{ color: 'var(--text-muted)' }}>
                            {count} {count === 1 ? 'day' : 'days'}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Starred Best Days */}
            <section className="surface-card rounded-2xl p-6 space-y-4" aria-label="Starred best days">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-medium inline-flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <Star className="h-5 w-5 text-amber-500" fill="#F5B433" aria-hidden="true" />
                  <span>Starred Best Days</span>
                </h2>
                <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {recap.bestDays.length} {recap.bestDays.length === 1 ? 'highlight' : 'highlights'}
                </span>
              </div>

              {recap.bestDays.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Star your favorite days from the Calendar or editor to keep them gathered here.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {recap.bestDays.map((entry) => (
                    <button
                      key={entry.date}
                      type="button"
                      onClick={() => onSelectDate(entry.date)}
                      className="w-full rounded-xl p-3.5 surface-alt flex items-start gap-4 text-left cursor-pointer transition-opacity hover:opacity-85 btn-press"
                    >
                      <MoodBean mood={entry.mood} size={40} className="shrink-0" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-base font-medium" style={{ color: 'var(--text-primary)' }}>
                            {formatFullDate(entry.date)}
                          </span>
                          <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                            {MOOD_MAP[entry.mood].label} · {entry.energy}/5
                          </span>
                        </div>
                        {entry.note && (
                          <p className="text-xs sm:text-sm line-clamp-2 max-w-[65ch]" style={{ color: 'var(--text-secondary)' }}>
                            {entry.note}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )
      ) : (
        <div key="insights-overview" className="space-y-6 animate-view-enter">
          {/* Summary Metrics */}
          <div className="surface-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 gap-4 p-5 sm:p-6">
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Total Entries</p>
              <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                <AnimatedNumber value={entries.length} />
              </p>
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>All-Time Average</p>
              <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {avgAllTimeNum !== null ? (
                  <>
                    <AnimatedNumber value={avgAllTimeNum} decimals={1} /> / 5
                  </>
                ) : (
                  '—'
                )}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Best Streak</p>
              <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                <AnimatedNumber value={streaks.longest} /> days
              </p>
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Words Written</p>
              <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                <AnimatedNumber value={totalWords} />
              </p>
            </div>
          </div>

          {/* Mood Flow Curve */}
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
                        <text
                          x={8}
                          y={y + 4}
                          fontSize="10"
                          fill="currentColor"
                          opacity="0.45"
                        >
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

                  {curvePoints.map((pt) => (
                    <g
                      key={pt.dateKey}
                      className="cursor-pointer"
                      onClick={() => onSelectDate(pt.dateKey)}
                    >
                      <title>{`${formatShortDate(pt.dateKey)}: ${MOOD_MAP[pt.mood].label} (${pt.score}/5)`}</title>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="6.5"
                        fill={MOOD_MAP[pt.mood].fill}
                        stroke="var(--bg-surface)"
                        strokeWidth="2"
                      />
                    </g>
                  ))}
                </svg>
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Mood Distribution */}
            <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5" aria-label="Mood distribution">
              <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
                Mood Distribution
              </h2>
              <div className="space-y-3.5">
                {distribution.map((item) => {
                  const meta = MOOD_MAP[item.mood];
                  return (
                    <div key={item.mood} className="flex items-center gap-3">
                      <MoodBean mood={item.mood} size={30} className="shrink-0" />
                      <div className="w-16 text-sm font-medium shrink-0" style={{ color: 'var(--text-primary)' }}>
                        {meta.label}
                      </div>
                      <div
                        className="h-3 flex-1 overflow-hidden rounded-md surface-alt"
                        role="progressbar"
                        aria-valuenow={item.percentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${meta.label} mood share`}
                      >
                        <div
                          className="h-full rounded-md transition-all duration-300"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: meta.fill,
                          }}
                        />
                      </div>
                      <div className="w-16 text-right text-xs tabular-nums shrink-0" style={{ color: 'var(--text-secondary)' }}>
                        {item.count} · {item.percentage}%
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Activity Correlations */}
            <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5" aria-label="Activities and average mood">
              <div>
                <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
                  What Lifts Your Days
                </h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Average mood score on days tagged with each activity
                </p>
              </div>

              {topCorrelations.length === 0 ? (
                <p className="py-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Tag activities in your entries to see which habits align with brighter days.
                </p>
              ) : (
                <ul className="space-y-2">
                  {topCorrelations.map(({ tag, count, averageMood }) => (
                    <li
                      key={tag.id}
                      className="flex items-center justify-between rounded-xl px-3.5 py-2.5 surface-alt text-sm"
                    >
                      <span className="inline-flex items-center gap-2.5 font-medium" style={{ color: 'var(--text-primary)' }}>
                        <TagIcon
                          name={tag.iconName}
                          className="h-4 w-4"
                          style={{ color: 'var(--accent)' }}
                        />
                        {tag.label}
                      </span>
                      <span className="tabular-nums text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {averageMood.toFixed(1)} / 5
                        <span className="mx-1.5" aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
                        <span style={{ color: 'var(--text-muted)' }}>
                          {count} {count === 1 ? 'day' : 'days'}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Top Emotions */}
          <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-4" aria-label="Top recorded emotions">
            <div>
              <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
                Top Emotions
              </h2>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Specific feelings you selected most often across your journal
              </p>
            </div>
            {emotionCounts.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Pick secondary feelings in any entry to see patterns emerge here.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                {emotionCounts.map(({ emotion, count }) => {
                  const maxCount = emotionCounts[0]?.count ?? 1;
                  const pct = Math.round((count / maxCount) * 100);
                  return (
                    <div key={emotion.id} className="flex items-center gap-3">
                      <span className="w-24 text-sm font-medium shrink-0" style={{ color: 'var(--text-primary)' }}>
                        {emotion.label}
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-md surface-alt">
                        <div
                          className="h-full rounded-md transition-[width] duration-300 ease-out"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              emotion.tone === 'bright'
                                ? '#F5C453'
                                : emotion.tone === 'calm'
                                  ? '#74C693'
                                  : '#A999CF',
                          }}
                        />
                      </div>
                      <span className="w-12 text-right text-xs tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {count}×
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent 8-Week Bean Mosaic */}
          <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-4" aria-label="Last 8 weeks in color">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
                Last 8 Weeks in Color
              </h2>
              <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                {MOODS.map((m) => (
                  <span key={m.id} className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: m.fill }}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">{m.label}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-14 gap-1.5 sm:gap-2">
              {recentDays.map((dateKey) => {
                const entry = entryMap.get(dateKey);
                const moodMeta = entry ? MOOD_MAP[entry.mood] : null;
                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => onSelectDate(dateKey)}
                    title={`${formatShortDate(dateKey)}: ${moodMeta ? moodMeta.label : 'No entry'}`}
                    aria-label={`${formatShortDate(dateKey)}: ${moodMeta ? moodMeta.label : 'No entry'}`}
                    className="aspect-square rounded-md transition-transform hover:scale-110 cursor-pointer"
                    style={{
                      backgroundColor: moodMeta ? moodMeta.fill : 'var(--bg-surface-alt)',
                    }}
                  />
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
