import { Droplets, Moon, Plus, Star, Zap } from 'lucide-react';
import { MOOD_MAP } from '../constants/journalData';
import { useMoodPack } from '../context/MoodPackContext';
import type { YearRecapStats } from '../types/journal';
import { formatFullDate } from '../utils/journalLogic';
import { AnimatedNumber } from './AnimatedNumber';
import { MoodBean } from './MoodBean';
import { TagIcon } from './TagIcon';

interface YearRecapPanelProps {
  recap: YearRecapStats;
  recapYear: number;
  yearAnimClass: string;
  onSelectDate: (dateKey: string) => void;
  onLogToday: () => void;
}

export function YearRecapPanel({
  recap,
  recapYear,
  yearAnimClass,
  onSelectDate,
  onLogToday,
}: YearRecapPanelProps) {
  const { packMeta } = useMoodPack();

  return (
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
  );
}
