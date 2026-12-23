export type MoodId = 'radiant' | 'good' | 'okay' | 'low' | 'rough';

export type MoodPackId = 'your-mix' | 'doodles' | 'chill';

export type ThemeId = 'light' | 'dark';

export type ActivityCategory = 'Weather' | 'Social' | 'Self-Care' | 'Life';

export type ActiveTab = 'calendar' | 'timeline' | 'insights' | 'themes';

export type CalendarMode = 'month' | 'year';

export type InsightsMode = 'overview' | 'recap';

export interface MoodCharacterMeta {
  name: string;
  role: string;
  artwork: string;
  /** Optional slight zoom to crop baked-in outer corner rings cleanly inside rounded-full */
  zoom?: number;
  /** Optional CSS object-position for portrait framing */
  objectPosition?: string;
}

export interface MoodPackMeta {
  id: MoodPackId;
  name: string;
  tagline: string;
  description: string;
  characters: Record<MoodId, MoodCharacterMeta>;
}

export interface MoodMeta {
  id: MoodId;
  label: string;
  shortLabel: string;
  score: number;
  fill: string;
  shade: string;
  cheek: string;
  ink: string;
  softBg: string;
  darkSoftBg: string;
}

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  isDark: boolean;
  swatches: [string, string, string, string];
}

export interface ActivityTag {
  id: string;
  label: string;
  category: ActivityCategory;
  iconName: string;
  isCustom?: boolean;
}

export interface EmotionOption {
  id: string;
  label: string;
  tone: 'bright' | 'calm' | 'heavy';
}

export interface JournalEntry {
  date: string; // YYYY-MM-DD
  mood: MoodId;
  emotions?: string[]; // secondary feeling ids
  tagIds: string[];
  note: string;
  gratitude: string;
  energy: number; // 1..5
  sleepHours: number; // 0..16
  waterCups: number; // 0..20
  isBestDay?: boolean;
  photoDataUrls?: string[]; // up to 4 compressed local JPEG data URLs
  /** @deprecated Migrated seamlessly to photoDataUrls on load/import */
  photoDataUrl?: string;
  updatedAt: string;
}

export interface EntryDraft {
  date: string;
  mood: MoodId | null;
  emotions: string[];
  tagIds: string[];
  note: string;
  gratitude: string;
  energy: number;
  sleepHours: number;
  waterCups: number;
  isBestDay: boolean;
  photoDataUrls: string[];
}

export interface FilterState {
  query: string;
  mood: MoodId | 'all';
  tagId: string | 'all';
  bestOnly?: boolean;
}

export interface CalendarDayCell {
  dateKey: string;
  dayNumber: number;
  isCurrentMonth: boolean;
}

export interface YearMonthGrid {
  monthIndex: number;
  label: string;
  shortLabel: string;
  startOffset: number;
  days: Array<{ dateKey: string; dayNumber: number }>;
}

export interface StreakStats {
  current: number;
  longest: number;
}

export interface MonthStats {
  entryCount: number;
  averageMood: number | null;
  dominantMood: MoodId | null;
  totalWords: number;
}

export interface MoodDistributionItem {
  mood: MoodId;
  count: number;
  percentage: number;
}

export interface ActivityCorrelation {
  tag: ActivityTag;
  count: number;
  averageMood: number;
}

export interface EmotionCountItem {
  emotion: EmotionOption;
  count: number;
}

export interface YearRecapStats {
  year: number;
  entryCount: number;
  averageMood: number | null;
  dominantMood: MoodId | null;
  longestStreak: number;
  totalWords: number;
  totalPhotos: number;
  bestDays: JournalEntry[];
  toughestDay: JournalEntry | null;
  brightestDay: JournalEntry | null;
  topEmotions: EmotionCountItem[];
  topActivities: ActivityCorrelation[];
  avgSleep: number | null;
  avgEnergy: number | null;
  avgWater: number | null;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  theme: ThemeId;
  moodPack?: MoodPackId;
  entries: JournalEntry[];
  customTags: ActivityTag[];
}

export interface PendingImportState {
  payload: BackupPayload;
  newCount: number;
  overlapCount: number;
}
