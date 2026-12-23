import {
  EMOTION_MAP,
  MAX_PHOTOS_PER_ENTRY,
  MOOD_MAP,
  MOODS,
} from '../constants/journalData';
import type {
  ActivityCorrelation,
  ActivityTag,
  BackupPayload,
  CalendarDayCell,
  EmotionCountItem,
  EntryDraft,
  FilterState,
  JournalEntry,
  MonthStats,
  MoodDistributionItem,
  MoodId,
  MoodPackId,
  StreakStats,
  ThemeId,
  YearMonthGrid,
  YearRecapStats,
} from '../types/journal';

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseDateKey(value);
  return formatDateKey(parsed) === value;
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return formatDateKey(dt);
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatFullDate(dateKey: string): string {
  return parseDateKey(dateKey).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  return parseDateKey(dateKey).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getMonthPrefix(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function getEntryPhotos(entry?: JournalEntry): string[] {
  if (!entry) return [];
  if (Array.isArray(entry.photoDataUrls) && entry.photoDataUrls.length > 0) {
    return entry.photoDataUrls.filter((u) => typeof u === 'string' && u.startsWith('data:image/'));
  }
  if (typeof entry.photoDataUrl === 'string' && entry.photoDataUrl.startsWith('data:image/')) {
    return [entry.photoDataUrl];
  }
  return [];
}

export function buildCalendarGrid(year: number, monthIndex: number): CalendarDayCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = firstDay.getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const dt = new Date(year, monthIndex, 1 - startOffset + i);
    cells.push({
      dateKey: formatDateKey(dt),
      dayNumber: dt.getDate(),
      isCurrentMonth: dt.getMonth() === monthIndex && dt.getFullYear() === year,
    });
  }
  return cells;
}

export function buildYearGrid(year: number): YearMonthGrid[] {
  const months: YearMonthGrid[] = [];
  for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
    const firstDay = new Date(year, monthIndex, 1);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const days: Array<{ dateKey: string; dayNumber: number }> = [];
    for (let d = 1; d <= daysInMonth; d += 1) {
      days.push({
        dateKey: formatDateKey(new Date(year, monthIndex, d)),
        dayNumber: d,
      });
    }
    months.push({
      monthIndex,
      label: firstDay.toLocaleDateString('en-US', { month: 'long' }),
      shortLabel: firstDay.toLocaleDateString('en-US', { month: 'short' }),
      startOffset: firstDay.getDay(),
      days,
    });
  }
  return months;
}

export function buildRecentDays(todayKey: string, count: number): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    days.push(addDays(todayKey, -i));
  }
  return days;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function calculateStreaks(entries: JournalEntry[], todayKey: string): StreakStats {
  if (entries.length === 0) {
    return { current: 0, longest: 0 };
  }

  const dateSet = new Set(entries.map((e) => e.date));
  const sortedDates = Array.from(dateSet).sort();

  let longest = 0;
  let run = 0;
  for (let i = 0; i < sortedDates.length; i += 1) {
    if (i === 0) {
      run = 1;
    } else if (addDays(sortedDates[i - 1], 1) === sortedDates[i]) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
  }

  let anchor = dateSet.has(todayKey)
    ? todayKey
    : dateSet.has(addDays(todayKey, -1))
      ? addDays(todayKey, -1)
      : null;

  let current = 0;
  while (anchor && dateSet.has(anchor)) {
    current += 1;
    anchor = addDays(anchor, -1);
  }

  return { current, longest };
}

export function computeMonthStats(entries: JournalEntry[], monthPrefix: string): MonthStats {
  const inMonth = entries.filter((e) => e.date.startsWith(monthPrefix));
  if (inMonth.length === 0) {
    return {
      entryCount: 0,
      averageMood: null,
      dominantMood: null,
      totalWords: 0,
    };
  }

  let scoreSum = 0;
  let totalWords = 0;
  const counts: Partial<Record<MoodId, number>> = {};

  for (const entry of inMonth) {
    scoreSum += MOOD_MAP[entry.mood].score;
    totalWords += countWords(entry.note) + countWords(entry.gratitude);
    counts[entry.mood] = (counts[entry.mood] ?? 0) + 1;
  }

  let dominantMood: MoodId | null = null;
  let maxCount = -1;
  for (const mood of MOODS) {
    const c = counts[mood.id] ?? 0;
    if (c > maxCount) {
      maxCount = c;
      dominantMood = mood.id;
    }
  }

  return {
    entryCount: inMonth.length,
    averageMood: Math.round((scoreSum / inMonth.length) * 10) / 10,
    dominantMood,
    totalWords,
  };
}

export function computeMoodDistribution(entries: JournalEntry[]): MoodDistributionItem[] {
  const counts: Record<MoodId, number> = {
    radiant: 0,
    good: 0,
    okay: 0,
    low: 0,
    rough: 0,
  };

  for (const entry of entries) {
    counts[entry.mood] += 1;
  }

  const total = entries.length;
  return MOODS.map((m) => ({
    mood: m.id,
    count: counts[m.id],
    percentage: total > 0 ? Math.round((counts[m.id] / total) * 100) : 0,
  }));
}

export function computeEmotionCounts(entries: JournalEntry[]): EmotionCountItem[] {
  const map = new Map<string, number>();
  for (const entry of entries) {
    const unique = new Set(entry.emotions ?? []);
    for (const id of unique) {
      if (!EMOTION_MAP[id]) continue;
      map.set(id, (map.get(id) ?? 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([id, count]) => ({ emotion: EMOTION_MAP[id], count }))
    .sort((a, b) => (b.count !== a.count ? b.count - a.count : a.emotion.label.localeCompare(b.emotion.label)));
}

export function computeActivityCorrelations(
  entries: JournalEntry[],
  allTags: ActivityTag[]
): ActivityCorrelation[] {
  const tagMap = new Map(allTags.map((t) => [t.id, t]));
  const stats = new Map<string, { count: number; sum: number }>();

  for (const entry of entries) {
    const score = MOOD_MAP[entry.mood].score;
    const uniqueTagIds = new Set(entry.tagIds);
    for (const tagId of uniqueTagIds) {
      if (!tagMap.has(tagId)) continue;
      const prev = stats.get(tagId) ?? { count: 0, sum: 0 };
      stats.set(tagId, { count: prev.count + 1, sum: prev.sum + score });
    }
  }

  const list: ActivityCorrelation[] = [];
  for (const [tagId, data] of stats.entries()) {
    const tag = tagMap.get(tagId);
    if (!tag) continue;
    list.push({
      tag,
      count: data.count,
      averageMood: Math.round((data.sum / data.count) * 10) / 10,
    });
  }

  return list.sort((a, b) => {
    if (b.averageMood !== a.averageMood) return b.averageMood - a.averageMood;
    if (b.count !== a.count) return b.count - a.count;
    return a.tag.label.localeCompare(b.tag.label);
  });
}

export function computeYearRecap(
  entries: JournalEntry[],
  allTags: ActivityTag[],
  year: number
): YearRecapStats {
  const prefix = `${year}-`;
  const inYear = entries.filter((e) => e.date.startsWith(prefix));
  if (inYear.length === 0) {
    return {
      year,
      entryCount: 0,
      averageMood: null,
      dominantMood: null,
      longestStreak: 0,
      totalWords: 0,
      totalPhotos: 0,
      bestDays: [],
      toughestDay: null,
      brightestDay: null,
      topEmotions: [],
      topActivities: [],
      avgSleep: null,
      avgEnergy: null,
      avgWater: null,
    };
  }

  let scoreSum = 0;
  let sleepSum = 0;
  let energySum = 0;
  let waterSum = 0;
  let totalWords = 0;
  let totalPhotos = 0;
  const moodCounts: Partial<Record<MoodId, number>> = {};

  for (const e of inYear) {
    scoreSum += MOOD_MAP[e.mood].score;
    sleepSum += e.sleepHours;
    energySum += e.energy;
    waterSum += e.waterCups;
    totalWords += countWords(e.note) + countWords(e.gratitude);
    totalPhotos += getEntryPhotos(e).length;
    moodCounts[e.mood] = (moodCounts[e.mood] ?? 0) + 1;
  }

  let dominantMood: MoodId | null = null;
  let maxCount = -1;
  for (const m of MOODS) {
    const c = moodCounts[m.id] ?? 0;
    if (c > maxCount) {
      maxCount = c;
      dominantMood = m.id;
    }
  }

  const bestDays = inYear
    .filter((e) => e.isBestDay)
    .sort((a, b) => b.date.localeCompare(a.date));

  const rankedHigh = [...inYear].sort((a, b) => {
    const scoreDiff = MOOD_MAP[b.mood].score - MOOD_MAP[a.mood].score;
    if (scoreDiff !== 0) return scoreDiff;
    const starDiff = (b.isBestDay ? 1 : 0) - (a.isBestDay ? 1 : 0);
    if (starDiff !== 0) return starDiff;
    return b.energy - a.energy || b.date.localeCompare(a.date);
  });

  const rankedLow = [...inYear].sort((a, b) => {
    const scoreDiff = MOOD_MAP[a.mood].score - MOOD_MAP[b.mood].score;
    if (scoreDiff !== 0) return scoreDiff;
    return a.energy - b.energy || b.date.localeCompare(a.date);
  });

  return {
    year,
    entryCount: inYear.length,
    averageMood: Math.round((scoreSum / inYear.length) * 10) / 10,
    dominantMood,
    longestStreak: calculateStreaks(inYear, `${year}-12-31`).longest,
    totalWords,
    totalPhotos,
    bestDays,
    brightestDay: rankedHigh[0] ?? null,
    toughestDay: rankedLow[0] ?? null,
    topEmotions: computeEmotionCounts(inYear).slice(0, 5),
    topActivities: computeActivityCorrelations(inYear, allTags).slice(0, 5),
    avgSleep: Math.round((sleepSum / inYear.length) * 10) / 10,
    avgEnergy: Math.round((energySum / inYear.length) * 10) / 10,
    avgWater: Math.round((waterSum / inYear.length) * 10) / 10,
  };
}

export function getAvailableYears(entries: JournalEntry[], fallbackYear: number): number[] {
  const years = new Set<number>([fallbackYear]);
  for (const e of entries) {
    const y = Number(e.date.slice(0, 4));
    if (Number.isInteger(y) && y > 1990 && y < 2200) {
      years.add(y);
    }
  }
  return Array.from(years).sort((a, b) => b - a);
}

export function filterEntries(entries: JournalEntry[], filter: FilterState): JournalEntry[] {
  const q = filter.query.trim().toLowerCase();

  return [...entries]
    .filter((entry) => {
      if (filter.mood !== 'all' && entry.mood !== filter.mood) {
        return false;
      }
      if (filter.tagId !== 'all' && !entry.tagIds.includes(filter.tagId)) {
        return false;
      }
      if (filter.bestOnly && !entry.isBestDay) {
        return false;
      }
      if (q) {
        const emotionLabels = (entry.emotions ?? [])
          .map((id) => EMOTION_MAP[id]?.label ?? id)
          .join(' ');
        const hay = `${entry.note} ${entry.gratitude} ${entry.tagIds.join(' ')} ${emotionLabels} ${entry.date}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  entry?: JournalEntry;
}

export function validateEntryDraft(draft: EntryDraft): ValidationResult {
  if (!isValidDateKey(draft.date)) {
    return { valid: false, error: 'Please pick a valid calendar date.' };
  }
  if (!draft.mood || !MOOD_MAP[draft.mood]) {
    return { valid: false, error: 'Choose a mood before saving your day.' };
  }

  const note = draft.note.trim().slice(0, 5000);
  const gratitude = draft.gratitude.trim().slice(0, 500);
  const energy = Math.min(5, Math.max(1, Math.round(draft.energy || 3)));
  const sleepRaw = Number.isFinite(draft.sleepHours) ? draft.sleepHours : 0;
  const sleepHours = Math.min(16, Math.max(0, Math.round(sleepRaw * 2) / 2));
  const waterCups = Math.min(20, Math.max(0, Math.round(draft.waterCups || 0)));
  const tagIds = Array.from(new Set(draft.tagIds)).slice(0, 20);
  const emotions = Array.from(new Set(draft.emotions.filter((id) => Boolean(EMOTION_MAP[id])))).slice(0, 6);
  const photoDataUrls = draft.photoDataUrls
    .filter((u) => typeof u === 'string' && u.startsWith('data:image/'))
    .slice(0, MAX_PHOTOS_PER_ENTRY);

  return {
    valid: true,
    entry: {
      date: draft.date,
      mood: draft.mood,
      emotions: emotions.length > 0 ? emotions : undefined,
      tagIds,
      note,
      gratitude,
      energy,
      sleepHours,
      waterCups,
      isBestDay: draft.isBestDay || undefined,
      photoDataUrls: photoDataUrls.length > 0 ? photoDataUrls : undefined,
      updatedAt: new Date().toISOString(),
    },
  };
}

const VALID_MOODS = new Set<MoodId>(['radiant', 'good', 'okay', 'low', 'rough']);
const VALID_PACKS = new Set<MoodPackId>(['your-mix', 'doodles', 'chill']);

export function sanitizeEntries(rawEntries: unknown): JournalEntry[] {
  if (!Array.isArray(rawEntries)) return [];
  const entries: JournalEntry[] = [];
  const seen = new Set<string>();
  for (const item of rawEntries) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    const date = typeof e.date === 'string' ? e.date : '';
    const mood = typeof e.mood === 'string' ? (e.mood as MoodId) : null;
    if (!isValidDateKey(date) || !mood || !VALID_MOODS.has(mood) || seen.has(date)) continue;
    seen.add(date);

    let photos: string[] = [];
    if (Array.isArray(e.photoDataUrls)) {
      photos = e.photoDataUrls
        .filter((u): u is string => typeof u === 'string' && u.startsWith('data:image/'))
        .slice(0, MAX_PHOTOS_PER_ENTRY);
    } else if (typeof e.photoDataUrl === 'string' && e.photoDataUrl.startsWith('data:image/')) {
      photos = [e.photoDataUrl];
    }

    const emotions = Array.isArray(e.emotions)
      ? Array.from(
          new Set(
            e.emotions.filter((id): id is string => typeof id === 'string' && Boolean(EMOTION_MAP[id]))
          )
        ).slice(0, 6)
      : [];

    entries.push({
      date,
      mood,
      emotions: emotions.length > 0 ? emotions : undefined,
      tagIds: Array.isArray(e.tagIds)
        ? Array.from(new Set(e.tagIds.filter((t): t is string => typeof t === 'string'))).slice(0, 20)
        : [],
      note: typeof e.note === 'string' ? e.note.slice(0, 5000) : '',
      gratitude: typeof e.gratitude === 'string' ? e.gratitude.slice(0, 500) : '',
      energy: typeof e.energy === 'number' && Number.isFinite(e.energy)
        ? Math.min(5, Math.max(1, Math.round(e.energy)))
        : 3,
      sleepHours: typeof e.sleepHours === 'number' && Number.isFinite(e.sleepHours)
        ? Math.min(16, Math.max(0, e.sleepHours))
        : 7,
      waterCups: typeof e.waterCups === 'number' && Number.isFinite(e.waterCups)
        ? Math.min(20, Math.max(0, Math.round(e.waterCups)))
        : 4,
      isBestDay: e.isBestDay === true ? true : undefined,
      photoDataUrls: photos.length > 0 ? photos : undefined,
      updatedAt: typeof e.updatedAt === 'string' ? e.updatedAt : new Date().toISOString(),
    });
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

export function sanitizeImportPayload(raw: unknown): BackupPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.entries)) return null;

  const entries = sanitizeEntries(obj.entries);

  const customTags: ActivityTag[] = [];
  if (Array.isArray(obj.customTags)) {
    for (const item of obj.customTags) {
      if (!item || typeof item !== 'object') continue;
      const t = item as Record<string, unknown>;
      if (typeof t.id !== 'string' || typeof t.label !== 'string') continue;
      customTags.push({
        id: t.id.slice(0, 40),
        label: t.label.trim().slice(0, 24),
        category:
          t.category === 'Weather' ||
          t.category === 'Social' ||
          t.category === 'Self-Care' ||
          t.category === 'Life'
            ? t.category
            : 'Life',
        iconName: typeof t.iconName === 'string' ? t.iconName : 'Tag',
        isCustom: true,
      });
    }
  }

  const theme: ThemeId =
    obj.theme === 'dark' || obj.theme === 'midnight' ? 'dark' : 'light';

  const moodPack =
    typeof obj.moodPack === 'string' && VALID_PACKS.has(obj.moodPack as MoodPackId)
      ? (obj.moodPack as MoodPackId)
      : undefined;

  return {
    version: 2,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    theme,
    moodPack,
    entries,
    customTags,
  };
}

export function groupEntriesByMonth(entries: JournalEntry[]): Array<{ monthKey: string; label: string; entries: JournalEntry[] }> {
  const groups = new Map<string, JournalEntry[]>();
  for (const entry of entries) {
    const key = entry.date.slice(0, 7);
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }
  return Array.from(groups.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([monthKey, list]) => {
      const [y, m] = monthKey.split('-').map(Number);
      return {
        monthKey,
        label: formatMonthYear(y, m - 1),
        entries: list.sort((a, b) => b.date.localeCompare(a.date)),
      };
    });
}
