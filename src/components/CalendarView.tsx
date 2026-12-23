import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Moon,
  PencilLine,
  Plus,
  Star,
  Zap,
} from 'lucide-react';
import { EMOTION_MAP, MOOD_MAP, WEEKDAY_SHORT } from '../constants/journalData';
import { useMoodPack } from '../context/MoodPackContext';
import type { ActivityTag, CalendarMode, JournalEntry, StreakStats } from '../types/journal';
import {
  buildCalendarGrid,
  buildYearGrid,
  computeMonthStats,
  formatFullDate,
  formatMonthYear,
  formatShortDate,
  getEntryPhotos,
  getMonthPrefix,
} from '../utils/journalLogic';
import { useMagnetic } from '../hooks/useMagnetic';
import { AnimatedNumber } from './AnimatedNumber';
import { MoodBean } from './MoodBean';
import { TagIcon } from './TagIcon';

interface CalendarViewProps {
  mode: CalendarMode;
  onChangeMode: (mode: CalendarMode) => void;
  year: number;
  monthIndex: number;
  todayKey: string;
  selectedDateKey: string;
  entries: JournalEntry[];
  allTags: ActivityTag[];
  streaks: StreakStats;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onPrevYear: () => void;
  onNextYear: () => void;
  onJumpToday: () => void;
  onSelectDate: (dateKey: string) => void;
  onSelectYearDate: (dateKey: string) => void;
  onToggleBestDay: (dateKey: string) => void;
  onOpenComposer: (dateKey: string) => void;
  onPreviewPhotos: (photos: string[], index: number, caption: string) => void;
}

export function CalendarView({
  mode,
  onChangeMode,
  year,
  monthIndex,
  todayKey,
  selectedDateKey,
  entries,
  allTags,
  streaks,
  onPrevMonth,
  onNextMonth,
  onPrevYear,
  onNextYear,
  onJumpToday,
  onSelectDate,
  onSelectYearDate,
  onToggleBestDay,
  onOpenComposer,
  onPreviewPhotos,
}: CalendarViewProps) {
  const { packMeta } = useMoodPack();
  const entryMap = new Map(entries.map((e) => [e.date, e]));
  const tagMap = new Map(allTags.map((t) => [t.id, t]));
  const grid = buildCalendarGrid(year, monthIndex);
  const yearGrid = mode === 'year' ? buildYearGrid(year) : [];
  const monthPrefix = getMonthPrefix(year, monthIndex);
  const monthStats = computeMonthStats(entries, monthPrefix);
  const selectedEntry = entryMap.get(selectedDateKey);
  const selectedPhotos = getEntryPhotos(selectedEntry);

  const [slideDir, setSlideDir] = useState<'prev' | 'next' | 'none'>('none');
  const logDayMag = useMagnetic(6);

  const selectedMonthLabel = formatMonthYear(year, monthIndex);
  const isViewingCurrentMonth = todayKey.startsWith(monthPrefix);
  const yearEntriesCount = entries.filter((e) => e.date.startsWith(`${year}-`)).length;
  const gridAnimClass =
    slideDir === 'prev'
      ? 'animate-slide-prev'
      : slideDir === 'next'
        ? 'animate-slide-next'
        : 'animate-card-swap';

  function renderViewSwitcher() {
    return (
      <div
        className="relative grid grid-cols-2 rounded-xl p-1 surface-alt"
        role="tablist"
        aria-label="Calendar view mode"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg shadow-xs"
          style={{
            backgroundColor: 'var(--accent)',
            transform: `translateX(${mode === 'year' ? '100%' : '0%'})`,
            transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'month'}
          onClick={() => onChangeMode('month')}
          className="relative z-10 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors duration-200 btn-press"
          style={{ color: mode === 'month' ? 'var(--accent-contrast)' : 'var(--text-secondary)' }}
        >
          Month
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'year'}
          onClick={() => onChangeMode('year')}
          className="relative z-10 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors duration-200 btn-press"
          style={{ color: mode === 'year' ? 'var(--accent-contrast)' : 'var(--text-secondary)' }}
        >
          Year
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {mode === 'year' ? (
        <section
          key="calendar-year-mode"
          aria-label="Yearly mood calendar"
          className="surface-card rounded-2xl p-5 sm:p-6 space-y-6 animate-view-enter"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1
                className="font-display text-2xl sm:text-3xl font-medium tabular-nums"
                style={{ color: 'var(--text-primary)' }}
              >
                {year} in Color
              </h1>
              <p className="mt-1 text-xs sm:text-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {yearEntriesCount} {yearEntriesCount === 1 ? 'day' : 'days'} logged across {year}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {renderViewSwitcher()}

              <button
                type="button"
                onClick={() => {
                  setSlideDir('prev');
                  onPrevYear();
                }}
                aria-label="Previous year"
                className="flex h-10 w-10 items-center justify-center rounded-lg surface-alt cursor-pointer btn-press"
                style={{ color: 'var(--text-primary)' }}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSlideDir('next');
                  onNextYear();
                }}
                aria-label="Next year"
                className="flex h-10 w-10 items-center justify-center rounded-lg surface-alt cursor-pointer btn-press"
                style={{ color: 'var(--text-primary)' }}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            key={year}
            className={`grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${gridAnimClass}`}
          >
            {yearGrid.map((m) => (
              <div key={m.monthIndex} className="rounded-xl p-3.5 surface-alt space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {m.label}
                  </h2>
                  <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {m.days.filter((d) => entryMap.has(d.dateKey)).length}d
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: m.startOffset }).map((_, i) => (
                    <span key={`empty-${i}`} aria-hidden="true" />
                  ))}
                  {m.days.map((d) => {
                    const entry = entryMap.get(d.dateKey);
                    const moodMeta = entry ? MOOD_MAP[entry.mood] : null;
                    const isToday = d.dateKey === todayKey;
                    const label = moodMeta
                      ? `${formatShortDate(d.dateKey)}: ${moodMeta.label}${entry?.isBestDay ? ' (Best Day)' : ''}`
                      : `${formatShortDate(d.dateKey)}: No entry`;
                    return (
                      <button
                        key={d.dateKey}
                        type="button"
                        onClick={() => onSelectYearDate(d.dateKey)}
                        title={label}
                        aria-label={label}
                        className="relative aspect-square rounded-[5px] cursor-pointer transition-transform hover:scale-125"
                        style={{
                          backgroundColor: moodMeta ? moodMeta.fill : 'var(--bg-surface)',
                          boxShadow: entry?.isBestDay
                            ? '0 0 0 1.5px #d49412'
                            : isToday
                              ? '0 0 0 1.5px var(--accent)'
                              : 'none',
                        }}
                      >
                        {entry?.isBestDay && (
                          <span
                            className="absolute right-[1px] top-[1px] h-1.5 w-1.5 rounded-[2px] bg-white"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 hairline-t text-xs" style={{ color: 'var(--text-muted)' }}>
            <div className="flex flex-wrap items-center gap-3">
              {Object.values(MOOD_MAP).map((m) => (
                <span key={m.id} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: m.fill }}
                    aria-hidden="true"
                  />
                  {m.label}
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-3 w-3" fill="#f5c453" stroke="#c98e13" aria-hidden="true" />
              Best Day
            </span>
          </div>
        </section>
      ) : (
        /* Main 2-column split: Calendar grid + Selected day sheet */
        <div
          key="calendar-month-mode"
          className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch animate-view-enter"
        >
          {/* Left: Monthly Calendar */}
          <section
            aria-label="Monthly mood calendar"
            className="surface-card rounded-2xl p-4 sm:p-6 lg:col-span-8 flex flex-col"
          >
            {/* Calendar Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <div key={monthPrefix} className="animate-card-swap">
                <h1
                  className="font-display text-2xl sm:text-3xl font-medium"
                  style={{ color: 'var(--text-primary)', textWrap: 'balance' }}
                >
                  {selectedMonthLabel}
                </h1>
                <p
                  className="mt-1 text-xs sm:text-sm tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {monthStats.entryCount} {monthStats.entryCount === 1 ? 'day' : 'days'} logged
                  <span aria-hidden="true" className="mx-2">·</span>
                  {monthStats.totalWords.toLocaleString()} words written
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="mr-1">{renderViewSwitcher()}</div>

                {!isViewingCurrentMonth && (
                  <button
                    type="button"
                    onClick={() => {
                      setSlideDir('none');
                      onJumpToday();
                    }}
                    className="mr-0.5 rounded-lg px-3 py-2 text-xs font-medium surface-alt cursor-pointer min-h-[40px] whitespace-nowrap btn-press"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Today
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSlideDir('prev');
                    onPrevMonth();
                  }}
                  aria-label="Previous month"
                  className="flex h-10 w-10 items-center justify-center rounded-lg surface-alt cursor-pointer btn-press"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSlideDir('next');
                    onNextMonth();
                  }}
                  aria-label="Next month"
                  className="flex h-10 w-10 items-center justify-center rounded-lg surface-alt cursor-pointer btn-press"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Weekday Row */}
            <div className="grid grid-cols-7 pb-2">
              {WEEKDAY_SHORT.map((day) => (
                <div
                  key={day}
                  className="text-center text-[11px] sm:text-xs font-medium py-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div
              key={monthPrefix}
              className={`grid grid-cols-7 gap-1 sm:gap-2 flex-1 ${gridAnimClass}`}
              role="grid"
              aria-label={selectedMonthLabel}
            >
              {grid.map((cell) => {
                const entry = entryMap.get(cell.dateKey);
                const isSelected = cell.dateKey === selectedDateKey;
                const isToday = cell.dateKey === todayKey;
                const isFuture = cell.dateKey > todayKey;
                const moodMeta = entry ? MOOD_MAP[entry.mood] : null;

                const labelParts = [formatFullDate(cell.dateKey)];
                if (moodMeta) labelParts.push(`Mood: ${moodMeta.label}`);
                else if (isToday) labelParts.push('Today, not yet logged');
                else labelParts.push('No entry');
                if (entry?.isBestDay) labelParts.push('Best Day');

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => onSelectDate(cell.dateKey)}
                    aria-label={labelParts.join(', ')}
                    aria-pressed={isSelected}
                    className="group relative flex flex-col items-center justify-center rounded-xl py-1.5 sm:py-2 min-h-[58px] sm:min-h-[70px] transition-all cursor-pointer"
                    style={{
                      opacity: cell.isCurrentMonth ? (isFuture ? 0.52 : 1) : 0.28,
                      backgroundColor: isSelected
                        ? 'var(--accent-soft)'
                        : 'transparent',
                      boxShadow: isSelected
                        ? 'inset 0 0 0 1.5px var(--accent)'
                        : isToday
                          ? 'inset 0 0 0 1px var(--border-strong)'
                          : 'none',
                    }}
                  >
                    {entry?.isBestDay && (
                      <Star
                        className="absolute right-1 top-1 h-2.5 w-2.5 sm:h-3 sm:w-3"
                        fill="#f5c453"
                        stroke="#c98e13"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className="text-[11px] sm:text-xs font-medium tabular-nums mb-0.5"
                      style={{
                        color: isSelected
                          ? 'var(--accent)'
                          : isToday
                            ? 'var(--text-primary)'
                            : 'var(--text-secondary)',
                        fontWeight: isToday || isSelected ? 700 : 500,
                      }}
                    >
                      {cell.dayNumber}
                    </span>

                    <div className="bean-press flex items-center justify-center">
                      <MoodBean
                        mood={entry ? entry.mood : null}
                        sizeClass="h-8 w-8 sm:h-[46px] sm:w-[46px]"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right: Selected Day Entry Detail */}
          <aside
            aria-label="Selected day entry"
            className="surface-card rounded-2xl p-5 sm:p-6 lg:col-span-4 flex flex-col justify-between"
          >
            {selectedEntry ? (
              <div key={selectedDateKey} className="flex flex-col h-full animate-card-swap">
                <div className="flex items-start justify-between gap-3 pb-4 hairline-b">
                  <div className="min-w-0">
                    <h2
                      className="font-display text-xl sm:text-2xl font-medium leading-snug"
                      style={{ color: 'var(--text-primary)', textWrap: 'balance' }}
                    >
                      {formatFullDate(selectedDateKey)}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      {selectedDateKey === todayKey ? 'Today · Journal Entry' : 'Journal Entry'}
                    </p>
                  </div>
                  <MoodBean
                    mood={selectedEntry.mood}
                    size={76}
                    decorative={false}
                    className="shrink-0 -mt-1 -mr-1"
                  />
                </div>

                <div className="py-4 space-y-4 flex-1">
                  {/* Mood label + Best Day toggle + 3-column metrics */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Feeling {MOOD_MAP[selectedEntry.mood].label}
                        <span className="font-normal" style={{ color: 'var(--text-muted)' }}>
                          {' '}· {packMeta.characters[selectedEntry.mood].name}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => onToggleBestDay(selectedEntry.date)}
                        aria-pressed={Boolean(selectedEntry.isBestDay)}
                        aria-label={selectedEntry.isBestDay ? 'Unmark Best Day' : 'Mark as Best Day'}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer transition-colors surface-alt shrink-0"
                        title={selectedEntry.isBestDay ? 'Best Day' : 'Mark as Best Day'}
                      >
                        <Star
                          className="h-4 w-4"
                          fill={selectedEntry.isBestDay ? '#f5c453' : 'none'}
                          stroke={selectedEntry.isBestDay ? '#c98e13' : 'var(--text-muted)'}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    {selectedEntry.emotions && selectedEntry.emotions.length > 0 && (
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {selectedEntry.emotions
                          .map((id) => EMOTION_MAP[id]?.label ?? id)
                          .join(' · ')}
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-2 rounded-xl surface-alt px-3 py-2.5 text-xs tabular-nums">
                      <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                        <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" style={{ color: 'var(--accent)' }} />
                        {selectedEntry.energy}/5
                      </span>
                      <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                        <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" style={{ color: 'var(--accent)' }} />
                        {selectedEntry.sleepHours}h
                      </span>
                      <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                        <Droplets className="h-3.5 w-3.5 shrink-0" aria-hidden="true" style={{ color: 'var(--accent)' }} />
                        {selectedEntry.waterCups} cups
                      </span>
                    </div>
                  </div>

                  {/* Multi-Photo Gallery */}
                  {selectedPhotos.length > 0 && (
                    <div
                      className={`grid gap-2 ${
                        selectedPhotos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                      }`}
                    >
                      {selectedPhotos.map((src, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            onPreviewPhotos(selectedPhotos, idx, formatFullDate(selectedDateKey))
                          }
                          aria-label={`Open photo ${idx + 1} from ${formatFullDate(selectedDateKey)}`}
                          className="overflow-hidden rounded-xl cursor-pointer group"
                        >
                          <img
                            src={src}
                            alt={`Memory ${idx + 1} from ${formatFullDate(selectedDateKey)}`}
                            className={`w-full object-cover transition-transform group-hover:scale-105 ${
                              selectedPhotos.length === 1 ? 'h-44' : 'h-28'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Activity Tags */}
                  {selectedEntry.tagIds.length > 0 && (
                    <div>
                      <h3 className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
                        Activities
                      </h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {selectedEntry.tagIds.map((tagId) => {
                          const tag = tagMap.get(tagId);
                          if (!tag) return null;
                          return (
                            <span
                              key={tagId}
                              className="inline-flex items-center gap-1.5 text-sm"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              <TagIcon
                                name={tag.iconName}
                                className="h-3.5 w-3.5"
                                style={{ color: 'var(--accent)' }}
                              />
                              {tag.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Note prose */}
                  {selectedEntry.note && (
                    <div>
                      <h3 className="text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
                        Notes
                      </h3>
                      <p
                        className="text-sm leading-relaxed whitespace-pre-wrap max-w-[65ch]"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {selectedEntry.note}
                      </p>
                    </div>
                  )}

                  {/* Gratitude line */}
                  {selectedEntry.gratitude && (
                    <div className="pt-4 hairline-t">
                      <h3 className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                        Grateful for
                      </h3>
                      <p
                        className="font-display text-sm leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        “{selectedEntry.gratitude}”
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenComposer(selectedDateKey)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium surface-alt cursor-pointer min-h-[44px] btn-press"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <PencilLine className="h-4 w-4" aria-hidden="true" />
                  <span>Edit Entry</span>
                </button>
              </div>
            ) : (
              <div
                key={`empty-${selectedDateKey}`}
                className="flex flex-1 flex-col items-center justify-center text-center py-8 animate-card-swap"
              >
                <MoodBean mood={null} size={76} className="mb-4" />
                <h2
                  className="font-display text-2xl font-medium"
                  style={{ color: 'var(--text-primary)', textWrap: 'balance' }}
                >
                  {formatFullDate(selectedDateKey)}
                </h2>
                <p className="mt-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  {selectedDateKey === todayKey ? 'Today · Ready to log' : 'Unlogged Day'}
                </p>
                <p
                  className="mt-2.5 max-w-[28ch] text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Nothing logged here yet. Start a quiet check-in to record how this day felt.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenComposer(selectedDateKey)}
                  onPointerMove={logDayMag.onPointerMove}
                  onPointerLeave={logDayMag.onPointerLeave}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium cursor-pointer min-h-[44px] btn-press"
                  style={{
                    ...logDayMag.magneticStyle,
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Log This Day</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Calm full-width 4-column summary strip below the hero split */}
      <section
        aria-label="Monthly overview"
        className="surface-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 gap-4 p-5 sm:p-6"
      >
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Current Streak
          </p>
          <p
            className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums"
            style={{ color: 'var(--text-primary)' }}
          >
            <AnimatedNumber value={streaks.current} /> {streaks.current === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Longest Streak
          </p>
          <p
            className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums"
            style={{ color: 'var(--text-primary)' }}
          >
            <AnimatedNumber value={streaks.longest} /> {streaks.longest === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Monthly Average
          </p>
          <p
            className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums"
            style={{ color: 'var(--text-primary)' }}
          >
            {monthStats.averageMood !== null ? (
              <>
                <AnimatedNumber value={monthStats.averageMood} decimals={1} /> / 5
              </>
            ) : (
              '—'
            )}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Usual Mood
            </p>
            <p
              className="mt-1.5 font-display text-2xl sm:text-3xl font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              {monthStats.dominantMood ? MOOD_MAP[monthStats.dominantMood].label : '—'}
            </p>
          </div>
          {monthStats.dominantMood && (
            <MoodBean mood={monthStats.dominantMood} size={42} />
          )}
        </div>
      </section>
    </div>
  );
}
