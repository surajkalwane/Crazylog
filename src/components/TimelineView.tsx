import { Check, Plus, Search, Star, X } from 'lucide-react';
import { EMOTION_MAP, MOOD_MAP, MOODS } from '../constants/journalData';
import type { ActivityTag, FilterState, JournalEntry, MoodId } from '../types/journal';
import {
  filterEntries,
  formatFullDate,
  formatShortDate,
  getEntryPhotos,
  groupEntriesByMonth,
} from '../utils/journalLogic';
import { MoodBean } from './MoodBean';
import { TagIcon } from './TagIcon';

interface TimelineViewProps {
  entries: JournalEntry[];
  allTags: ActivityTag[];
  filter: FilterState;
  onChangeFilter: (next: FilterState) => void;
  onSelectEntry: (dateKey: string) => void;
  onClearFilters: () => void;
  onLogToday: () => void;
  onPreviewPhotos: (photos: string[], index: number, caption: string) => void;
}

export function TimelineView({
  entries,
  allTags,
  filter,
  onChangeFilter,
  onSelectEntry,
  onClearFilters,
  onLogToday,
  onPreviewPhotos,
}: TimelineViewProps) {
  const tagMap = new Map(allTags.map((t) => [t.id, t]));
  const filtered = filterEntries(entries, filter);
  const grouped = groupEntriesByMonth(filtered);
  const bestCount = entries.filter((e) => e.isBestDay).length;
  const hasActiveFilters =
    filter.query.trim() !== '' ||
    filter.mood !== 'all' ||
    filter.tagId !== 'all' ||
    Boolean(filter.bestOnly);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="font-display text-2xl sm:text-3xl font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Journal Timeline
          </h1>
          <p className="mt-1 text-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Showing {filtered.length} of {entries.length} recorded days
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="self-start sm:self-auto text-xs font-medium underline underline-offset-4 cursor-pointer btn-press"
            style={{ color: 'var(--accent)' }}
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="timeline-search-input"
              className="block text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Search entries
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
              <input
                id="timeline-search-input"
                type="search"
                value={filter.query}
                onChange={(e) => onChangeFilter({ ...filter, query: e.target.value })}
                placeholder="Notes, emotions, gratitude, or tags…"
                className="w-full rounded-xl py-2.5 pl-10 pr-9 text-sm surface-alt min-h-[44px]"
                style={{ color: 'var(--text-primary)' }}
              />
              {filter.query && (
                <button
                  type="button"
                  onClick={() => onChangeFilter({ ...filter, query: '' })}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer btn-press"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5 md:w-52">
            <label
              htmlFor="timeline-activity-filter"
              className="block text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Activity
            </label>
            <select
              id="timeline-activity-filter"
              value={filter.tagId}
              onChange={(e) => onChangeFilter({ ...filter, tagId: e.target.value })}
              className="w-full rounded-xl px-3.5 py-2.5 text-sm surface-alt min-h-[44px] cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              <option value="all">All activities</option>
              {allTags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mood + Best Days Filter Row */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter by mood"
        >
          {(['all', ...MOODS.map((m) => m.id)] as Array<'all' | MoodId>).map((moodOption) => {
            const active = filter.mood === moodOption;
            const label = moodOption === 'all' ? 'All moods' : MOOD_MAP[moodOption].label;
            return (
              <button
                key={moodOption}
                type="button"
                onClick={() => onChangeFilter({ ...filter, mood: moodOption })}
                aria-pressed={active}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer min-h-[36px] btn-press"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface-alt)',
                  color: active ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                  boxShadow: active ? 'inset 0 0 0 1.5px var(--accent)' : 'none',
                }}
              >
                {moodOption !== 'all' && <MoodBean mood={moodOption} size={18} />}
                <span>{label}</span>
                {active && <Check className="h-3 w-3 check-draw" aria-hidden="true" />}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onChangeFilter({ ...filter, bestOnly: !filter.bestOnly })}
            aria-pressed={Boolean(filter.bestOnly)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer min-h-[36px] sm:ml-auto btn-press"
            style={{
              backgroundColor: filter.bestOnly ? 'rgba(245, 180, 51, 0.18)' : 'var(--bg-surface-alt)',
              color: filter.bestOnly ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: filter.bestOnly ? 'inset 0 0 0 1.5px #d49412' : 'none',
            }}
          >
            <Star
              className="h-3.5 w-3.5"
              fill={filter.bestOnly ? '#EAB308' : 'none'}
              stroke={filter.bestOnly ? '#CA8A04' : 'currentColor'}
              aria-hidden="true"
            />
            <span>Best Days{bestCount > 0 ? ` (${bestCount})` : ''}</span>
            {filter.bestOnly && <Check className="h-3 w-3 check-draw" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Grouped Entry Feed */}
      <div
        key={`${filter.mood}-${filter.tagId}-${Boolean(filter.bestOnly)}-${grouped.length === 0}`}
        className="animate-card-swap"
      >
        {grouped.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center flex flex-col items-center">
            <MoodBean mood={null} size={64} className="mb-3" />
            <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
              {entries.length === 0 ? 'Your journal timeline is empty' : 'No matching entries'}
            </h2>
            <p className="mt-1.5 max-w-[42ch] text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {entries.length === 0
                ? 'Log your mood, feelings, and a short reflection today to start building your timeline.'
                : 'No entries matched your current search or filters. Clear the filters to see all recorded days.'}
            </p>
            {entries.length === 0 ? (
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
            ) : (
              hasActiveFilters && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium cursor-pointer min-h-[40px] btn-press"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <span>Clear All Filters</span>
                </button>
              )
            )}
          </div>
        ) : (
          <div className="space-y-8">
          {grouped.map((group) => (
            <section key={group.monthKey} aria-label={group.label}>
              <h2
                className="font-display text-lg font-medium mb-3 px-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                {group.label}
              </h2>
              <div className="space-y-3">
                {group.entries.map((entry) => {
                  const moodMeta = MOOD_MAP[entry.mood];
                  const photos = getEntryPhotos(entry);
                  const emotionLabels = (entry.emotions ?? [])
                    .map((id) => EMOTION_MAP[id]?.label)
                    .filter((label): label is string => Boolean(label));

                  return (
                    <article
                      key={entry.date}
                      className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectEntry(entry.date)}
                        className="flex flex-1 min-w-0 items-start gap-4 sm:gap-5 text-left cursor-pointer transition-opacity hover:opacity-90"
                      >
                        <div className="shrink-0 pt-0.5 relative">
                          <MoodBean mood={entry.mood} size={46} />
                          {entry.isBestDay && (
                            <span
                              className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-md shadow-sm"
                              style={{ backgroundColor: 'var(--bg-surface)' }}
                              title="Starred Best Day"
                            >
                              <Star className="h-3 w-3 text-amber-500" fill="#F5B433" aria-hidden="true" />
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3
                              className="font-display text-base sm:text-lg font-medium inline-flex items-center gap-1.5"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              <span>{formatFullDate(entry.date)}</span>
                              {entry.isBestDay && (
                                <span className="text-[11px] font-sans font-medium text-amber-600 dark:text-amber-400">
                                  · Best Day
                                </span>
                              )}
                            </h3>
                            <span
                              className="text-xs tabular-nums"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {moodMeta.label} · {entry.energy}/5 energy · {entry.sleepHours}h sleep
                            </span>
                          </div>

                          {emotionLabels.length > 0 && (
                            <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                              {emotionLabels.join(' · ')}
                            </p>
                          )}

                          {entry.note && (
                            <p
                              className="text-sm leading-relaxed line-clamp-3 max-w-[68ch]"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {entry.note}
                            </p>
                          )}

                          {entry.gratitude && (
                            <p
                              className="font-display text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              Grateful for: “{entry.gratitude}”
                            </p>
                          )}

                          {entry.tagIds.length > 0 && (
                            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-1">
                              {entry.tagIds.map((tagId) => {
                                const tag = tagMap.get(tagId);
                                if (!tag) return null;
                                return (
                                  <span
                                    key={tagId}
                                    className="inline-flex items-center gap-1 text-xs"
                                    style={{ color: 'var(--text-muted)' }}
                                  >
                                    <TagIcon name={tag.iconName} className="h-3 w-3" />
                                    {tag.label}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </button>

                      {photos.length > 0 && (
                        <div className="flex items-center gap-2 shrink-0 pl-15 sm:pl-0">
                          {photos.slice(0, 3).map((src, idx) => (
                            <button
                              key={`${entry.date}-photo-${idx}`}
                              type="button"
                              onClick={() => onPreviewPhotos(photos, idx, formatShortDate(entry.date))}
                              aria-label={`View photo ${idx + 1} from ${formatShortDate(entry.date)}`}
                              className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-xl overflow-hidden cursor-pointer shrink-0 transition-transform hover:scale-[1.03]"
                            >
                              <img src={src} alt="" className="h-full w-full object-cover" />
                              {idx === 2 && photos.length > 3 && (
                                <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-semibold text-white">
                                  +{photos.length - 3}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
          </div>
        )}
      </div>
    </div>
  );
}
