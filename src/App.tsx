import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { BottomNav } from './components/BottomNav';
import { CalendarView } from './components/CalendarView';
import { EntryComposer } from './components/EntryComposer';
import { InsightsView } from './components/InsightsView';
import { PhotoLightbox } from './components/PhotoLightbox';
import { ThemesView } from './components/ThemesView';
import { TimelineView } from './components/TimelineView';
import { TopBar } from './components/TopBar';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  createSeedEntries,
  DEFAULT_TAGS,
  MOOD_PACK_MAP,
  THEMES,
} from './constants/journalData';
import { MoodPackProvider } from './context/MoodPackContext';
import type {
  ActiveTab,
  ActivityCategory,
  ActivityTag,
  BackupPayload,
  CalendarMode,
  FilterState,
  InsightsMode,
  JournalEntry,
  MoodPackId,
  PendingImportState,
  ThemeId,
} from './types/journal';
import {
  calculateStreaks,
  formatDateKey,
  parseDateKey,
} from './utils/journalLogic';
import {
  downloadBackup,
  downloadMarkdownExport,
  hydrateEntriesFromIDB,
  loadCustomTags,
  loadEntriesSync,
  loadLastBackupAt,
  loadMoodPack,
  loadTheme,
  parseBackupFile,
  persistEntries,
  saveCustomTags,
  saveLastBackupAt,
  saveMoodPack,
  saveTheme,
} from './utils/storage';

const INITIAL_FILTER: FilterState = {
  query: '',
  mood: 'all',
  tagId: 'all',
  bestOnly: false,
};

interface LightboxState {
  photos: string[];
  index: number;
  caption?: string;
}

interface ToastItem {
  id: number;
  message: string;
  undo?: () => void;
}

export default function App() {
  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const todayDate = useMemo(() => parseDateKey(todayKey), [todayKey]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('calendar');
  const [calendarMode, setCalendarMode] = useState<CalendarMode>('month');
  const [insightsMode, setInsightsMode] = useState<InsightsMode>('overview');
  const [recapYear, setRecapYear] = useState(todayDate.getFullYear());
  const [theme, setTheme] = useState<ThemeId>(() => loadTheme());
  const [moodPack, setMoodPack] = useState<MoodPackId>(() => loadMoodPack());
  const [entries, setEntries] = useState<JournalEntry[]>(() => loadEntriesSync());
  const [customTags, setCustomTags] = useState<ActivityTag[]>(() => loadCustomTags());
  const [usingIDB, setUsingIDB] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => loadLastBackupAt());
  const [pendingImport, setPendingImport] = useState<PendingImportState | null>(null);
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [composerDateKey, setComposerDateKey] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [filter, setFilter] = useState<FilterState>(INITIAL_FILTER);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const isOnline = useOnlineStatus();

  const hydratedRef = useRef(false);
  const userMutatedBeforeHydrateRef = useRef(false);
  const nextToastIdRef = useRef(1);
  const scrollByTabRef = useRef<Record<ActiveTab, number>>({
    calendar: 0,
    timeline: 0,
    insights: 0,
    themes: 0,
  });

  // Hydrate from IndexedDB once on mount (migrates legacy localStorage automatically)
  useEffect(() => {
    let cancelled = false;
    hydrateEntriesFromIDB(entries).then(({ entries: idbEntries, usingIDB: idbActive }) => {
      if (cancelled) return;
      hydratedRef.current = true;
      setUsingIDB(idbActive);
      if (!userMutatedBeforeHydrateRef.current) {
        setEntries(idbEntries);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync theme attribute, Tailwind .dark class, and mobile status-bar theme-color
  useEffect(() => {
    const themeMeta = THEMES.find((t) => t.id === theme) ?? THEMES[0];
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', themeMeta.isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeMeta.isDark ? '#000000' : '#ffffff');
    }
    const metaAppleStatus = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (metaAppleStatus) {
      metaAppleStatus.setAttribute('content', themeMeta.isDark ? 'black' : 'default');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveMoodPack(moodPack);
  }, [moodPack]);

  // Persist entries once hydrated; show truthful warning if storage fails
  useEffect(() => {
    if (!hydratedRef.current) return;
    let active = true;
    persistEntries(entries).then((result) => {
      if (active && !result.ok) {
        setToasts((prev) => [
          ...prev.slice(-2),
          { id: nextToastIdRef.current++, message: result.error ?? 'Could not save changes to browser storage. Try exporting a backup.' },
        ]);
      }
    });
    return () => {
      active = false;
    };
  }, [entries]);

  useEffect(() => {
    saveCustomTags(customTags);
  }, [customTags]);

  // Gentle auto-dismissing toast stack
  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((item) =>
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, item.undo ? 4800 : 3200)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [toasts]);

  function pushToast(message: string, undo?: () => void) {
    const id = nextToastIdRef.current++;
    setToasts((prev) => [...prev.slice(-2), { id, message, undo }]);
  }

  function handleSelectTab(nextTab: ActiveTab) {
    if (nextTab === activeTab) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    scrollByTabRef.current[activeTab] = window.scrollY;
    setActiveTab(nextTab);
    const targetY = scrollByTabRef.current[nextTab] ?? 0;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'auto' });
    });
  }

  const allTags = useMemo(
    () => [...DEFAULT_TAGS, ...customTags],
    [customTags]
  );

  const streaks = useMemo(
    () => calculateStreaks(entries, todayKey),
    [entries, todayKey]
  );

  const hasTodayEntry = useMemo(
    () => entries.some((e) => e.date === todayKey),
    [entries, todayKey]
  );

  const composerExistingEntry = useMemo(
    () =>
      composerDateKey
        ? entries.find((e) => e.date === composerDateKey)
        : undefined,
    [composerDateKey, entries]
  );

  function markMutated() {
    userMutatedBeforeHydrateRef.current = true;
  }

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handlePrevYear() {
    setViewYear((y) => y - 1);
  }

  function handleNextYear() {
    setViewYear((y) => y + 1);
  }

  function handleJumpToday() {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setSelectedDateKey(todayKey);
  }

  function handleSelectYearDate(dateKey: string) {
    const d = parseDateKey(dateKey);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDateKey(dateKey);
    setCalendarMode('month');
  }

  function handleSaveEntry(nextEntry: JournalEntry) {
    markMutated();
    setEntries((prev) => {
      const rest = prev.filter((e) => e.date !== nextEntry.date);
      return [...rest, nextEntry].sort((a, b) => b.date.localeCompare(a.date));
    });
    const d = parseDateKey(nextEntry.date);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDateKey(nextEntry.date);
    setComposerDateKey(null);
    pushToast('Entry saved to your journal.');
  }

  function handleToggleBestDay(dateKey: string) {
    markMutated();
    let nextValue = false;
    setEntries((prev) =>
      prev.map((e) => {
        if (e.date !== dateKey) return e;
        nextValue = !e.isBestDay;
        return {
          ...e,
          isBestDay: nextValue ? true : undefined,
          updatedAt: new Date().toISOString(),
        };
      })
    );
    pushToast(nextValue ? 'Marked as a Best Day.' : 'Removed Best Day star.');
  }

  function handleDeleteEntry(dateKey: string) {
    const deleted = entries.find((e) => e.date === dateKey);
    markMutated();
    setEntries((prev) => prev.filter((e) => e.date !== dateKey));
    setComposerDateKey(null);
    if (deleted) {
      pushToast('Entry deleted.', () => {
        setEntries((prev) => {
          const rest = prev.filter((e) => e.date !== deleted.date);
          return [...rest, deleted].sort((a, b) => b.date.localeCompare(a.date));
        });
      });
    } else {
      pushToast('Entry deleted.');
    }
  }

  function handleAddCustomTag(label: string, category: ActivityCategory) {
    const slug = `custom-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-3)}`;
    setCustomTags((prev) => [
      ...prev,
      { id: slug, label, category, iconName: 'Tag', isCustom: true },
    ]);
    pushToast(`Added "${label}" activity tag.`);
  }

  function handleDeleteCustomTag(id: string) {
    const removedTag = customTags.find((t) => t.id === id);
    const removedIndex = customTags.findIndex((t) => t.id === id);
    const affectedDates = entries.filter((e) => e.tagIds.includes(id)).map((e) => e.date);
    markMutated();
    setCustomTags((prev) => prev.filter((t) => t.id !== id));
    setEntries((prev) =>
      prev.map((e) => ({ ...e, tagIds: e.tagIds.filter((t) => t !== id) }))
    );
    setFilter((prev) => (prev.tagId === id ? { ...prev, tagId: 'all' } : prev));
    if (removedTag) {
      pushToast(`Removed "${removedTag.label}".`, () => {
        setCustomTags((prev) => {
          if (prev.some((t) => t.id === removedTag.id)) return prev;
          const next = [...prev];
          next.splice(Math.max(0, Math.min(removedIndex, next.length)), 0, removedTag);
          return next;
        });
        if (affectedDates.length > 0) {
          const dateSet = new Set(affectedDates);
          setEntries((prev) =>
            prev.map((e) =>
              dateSet.has(e.date) && !e.tagIds.includes(removedTag.id)
                ? { ...e, tagIds: [...e.tagIds, removedTag.id] }
                : e
            )
          );
        }
      });
    } else {
      pushToast('Custom tag removed.');
    }
  }

  function handleExportBackup() {
    const nowIso = new Date().toISOString();
    downloadBackup({
      version: 2,
      exportedAt: nowIso,
      theme,
      moodPack,
      entries,
      customTags,
    });
    saveLastBackupAt(nowIso);
    setLastBackupAt(nowIso);
    pushToast('JSON backup downloaded.');
  }

  function handleExportMarkdown() {
    downloadMarkdownExport(entries, allTags);
    pushToast('Markdown journal exported.');
  }

  function applyImportedPayload(payload: BackupPayload, mode: 'replace' | 'keep-existing') {
    markMutated();
    let addedOrUpdated = 0;
    setEntries((prev) => {
      const map = new Map(prev.map((e) => [e.date, e]));
      for (const incoming of payload.entries) {
        if (mode === 'keep-existing' && map.has(incoming.date)) {
          continue;
        }
        map.set(incoming.date, incoming);
        addedOrUpdated += 1;
      }
      return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
    });
    setCustomTags((prev) => {
      const map = new Map(prev.map((t) => [t.id, t]));
      for (const incoming of payload.customTags) {
        map.set(incoming.id, incoming);
      }
      return Array.from(map.values());
    });
    setTheme(payload.theme);
    if (payload.moodPack) {
      setMoodPack(payload.moodPack);
    }
    setPendingImport(null);
    pushToast(
      mode === 'keep-existing'
        ? `Added ${addedOrUpdated} new ${addedOrUpdated === 1 ? 'entry' : 'entries'}.`
        : `Imported ${payload.entries.length} ${payload.entries.length === 1 ? 'entry' : 'entries'}.`
    );
  }

  async function handleImportBackup(file: File) {
    const payload = await parseBackupFile(file);
    if (!payload) {
      pushToast('Choose a valid Crazylog JSON backup file exported from Themes.');
      return;
    }
    const existingDates = new Set(entries.map((e) => e.date));
    let overlapCount = 0;
    for (const item of payload.entries) {
      if (existingDates.has(item.date)) overlapCount += 1;
    }
    const newCount = payload.entries.length - overlapCount;
    if (overlapCount > 0) {
      setPendingImport({ payload, newCount, overlapCount });
    } else {
      applyImportedPayload(payload, 'replace');
    }
  }

  function handleConfirmImport(mode: 'replace' | 'keep-existing') {
    if (!pendingImport) return;
    applyImportedPayload(pendingImport.payload, mode);
  }

  function handleLoadSamples() {
    markMutated();
    const seeded = createSeedEntries(todayKey);
    setEntries(seeded);
    setSelectedDateKey(todayKey);
    pushToast('Sample entries restored.');
  }

  function handleClearAll() {
    const previous = entries;
    markMutated();
    setEntries([]);
    pushToast('All entries cleared from this browser.', () => {
      setEntries(previous);
    });
  }

  function handleSelectFromInsights(dateKey: string) {
    const d = parseDateKey(dateKey);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDateKey(dateKey);
    setCalendarMode('month');
    handleSelectTab('calendar');
  }

  function handlePreviewPhotos(photos: string[], index: number, caption?: string) {
    if (photos.length === 0) return;
    setLightbox({ photos, index, caption });
  }

  return (
    <MoodPackProvider packId={moodPack}>
      <div className="min-h-screen flex flex-col">
        <TopBar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          hasTodayEntry={hasTodayEntry}
          onLogToday={() => setComposerDateKey(todayKey)}
        />

        <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
          <div
            role="note"
            className="rounded-2xl border border-black/10 bg-black/[0.025] px-4 py-3 text-[13px] leading-5 text-[#606060] dark:border-white/10 dark:bg-white/[0.035] dark:text-[#A1A1AA]"
          >
            <span className="font-semibold text-[#252525] dark:text-[#F2F2F2]">Example entries:</span>{' '}
            On a fresh browser, Crazylog loads sample journal records so you can preview the calendar and insights.
            They are not personal activity. Entries you add are stored only in this browser.
          </div>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 md:pb-8">
          <div key={activeTab} className="animate-view-enter">
            {activeTab === 'calendar' && (
              <CalendarView
                mode={calendarMode}
                onChangeMode={setCalendarMode}
                year={viewYear}
                monthIndex={viewMonth}
                todayKey={todayKey}
                selectedDateKey={selectedDateKey}
                entries={entries}
                allTags={allTags}
                streaks={streaks}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                onPrevYear={handlePrevYear}
                onNextYear={handleNextYear}
                onJumpToday={handleJumpToday}
                onSelectDate={setSelectedDateKey}
                onSelectYearDate={handleSelectYearDate}
                onToggleBestDay={handleToggleBestDay}
                onOpenComposer={setComposerDateKey}
                onPreviewPhotos={handlePreviewPhotos}
              />
            )}

            {activeTab === 'timeline' && (
              <TimelineView
                entries={entries}
                allTags={allTags}
                filter={filter}
                onChangeFilter={setFilter}
                onSelectEntry={(dateKey) => setComposerDateKey(dateKey)}
                onClearFilters={() => setFilter(INITIAL_FILTER)}
                onLogToday={() => setComposerDateKey(todayKey)}
                onPreviewPhotos={handlePreviewPhotos}
              />
            )}

            {activeTab === 'insights' && (
              <InsightsView
                mode={insightsMode}
                onChangeMode={setInsightsMode}
                recapYear={recapYear}
                onChangeRecapYear={setRecapYear}
                entries={entries}
                allTags={allTags}
                streaks={streaks}
                todayKey={todayKey}
                onSelectDate={handleSelectFromInsights}
                onLogToday={() => setComposerDateKey(todayKey)}
              />
            )}

            {activeTab === 'themes' && (
              <ThemesView
                theme={theme}
                onSelectTheme={(next, origin) => {
                  const meta = THEMES.find((t) => t.id === next);
                  const applyTheme = () => {
                    flushSync(() => setTheme(next));
                    if (meta) {
                      document.documentElement.setAttribute('data-theme', next);
                      document.documentElement.classList.toggle('dark', meta.isDark);
                    }
                  };
                  const prefersReduced =
                    typeof window !== 'undefined' &&
                    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  const doc = document as Document & {
                    startViewTransition?: (cb: () => void) => void;
                  };
                  if (origin) {
                    document.documentElement.style.setProperty('--wipe-x', `${Math.round(origin.x)}px`);
                    document.documentElement.style.setProperty('--wipe-y', `${Math.round(origin.y)}px`);
                  }
                  if (doc.startViewTransition && !prefersReduced) {
                    doc.startViewTransition(applyTheme);
                  } else {
                    setTheme(next);
                  }
                  if (meta) pushToast(`Switched to ${meta.name}.`);
                }}
                moodPack={moodPack}
                onSelectMoodPack={(next) => {
                  setMoodPack(next);
                  const pack = MOOD_PACK_MAP[next];
                  if (pack) pushToast(`Switched to ${pack.name} pack.`);
                }}
                customTags={customTags}
                onAddCustomTag={handleAddCustomTag}
                onDeleteCustomTag={handleDeleteCustomTag}
                entryCount={entries.length}
                usingIDB={usingIDB}
                lastBackupAt={lastBackupAt}
                pendingImport={pendingImport}
                onExportBackup={handleExportBackup}
                onExportMarkdown={handleExportMarkdown}
                onImportBackup={handleImportBackup}
                onConfirmImport={handleConfirmImport}
                onCancelImport={() => setPendingImport(null)}
                onLoadSamples={handleLoadSamples}
                onClearAll={handleClearAll}
                onNotify={(msg) => pushToast(msg)}
              />
            )}
          </div>
        </main>

        <footer className="hidden md:block mx-auto w-full max-w-6xl px-8 py-4 hairline-t">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
            <span>Crazylog · Stored privately in your browser</span>
            <span>{entries.length} days recorded</span>
          </div>
        </footer>

        <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

        {composerDateKey && (
          <EntryComposer
            dateKey={composerDateKey}
            existingEntry={composerExistingEntry}
            allTags={allTags}
            onSave={handleSaveEntry}
            onDelete={handleDeleteEntry}
            onPreviewPhotos={handlePreviewPhotos}
            onClose={() => setComposerDateKey(null)}
          />
        )}

        {lightbox && (
          <PhotoLightbox
            photos={lightbox.photos}
            index={lightbox.index}
            caption={lightbox.caption}
            onChangeIndex={(nextIdx) => setLightbox((prev) => (prev ? { ...prev, index: nextIdx } : null))}
            onClose={() => setLightbox(null)}
          />
        )}

        {toasts.length > 0 && (
          <div
            aria-live="polite"
            className="group fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col-reverse items-center gap-1 hover:gap-2 transition-all duration-200"
          >
            {toasts.map((item, idx) => {
              const isLatest = idx === toasts.length - 1;
              return (
                <div
                  key={item.id}
                  role="status"
                  className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap animate-toast-in transition-all duration-200 ${
                    isLatest
                      ? ''
                      : '-mb-2 scale-95 opacity-85 group-hover:mb-0 group-hover:scale-100 group-hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <span>{item.message}</span>
                  {item.undo && (
                    <button
                      type="button"
                      onClick={() => {
                        item.undo?.();
                        setToasts((prev) => prev.filter((t) => t.id !== item.id));
                      }}
                      className="text-xs font-semibold underline underline-offset-4 cursor-pointer btn-press"
                      style={{ color: 'var(--accent)' }}
                    >
                      Undo
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {!isOnline && (
          <div
            role="status"
            className="pointer-events-none fixed bottom-20 md:bottom-6 left-4 z-40 flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium shadow-md"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <span className="h-2 w-2 rounded-[2px] bg-amber-500" aria-hidden="true" />
            <span>Offline Mode — journal saved locally</span>
          </div>
        )}
      </div>
    </MoodPackProvider>
  );
}
