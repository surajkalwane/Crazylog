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
import { MoodFlowChart } from './MoodFlowChart';
import { YearRecapPanel } from './YearRecapPanel';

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
        <YearRecapPanel
          recap={recap}
          recapYear={recapYear}
          yearAnimClass={yearAnimClass}
          onSelectDate={onSelectDate}
          onLogToday={onLogToday}
        />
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

          <MoodFlowChart
            entries={entries}
            todayKey={todayKey}
            onSelectDate={onSelectDate}
            onLogToday={onLogToday}
          />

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
