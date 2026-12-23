import type {
  ActivityTag,
  BackupPayload,
  JournalEntry,
  MoodPackId,
  ThemeId,
} from '../types/journal';
import { createSeedEntries, DEFAULT_MOOD_PACK } from '../constants/journalData';
import {
  idbGetAllEntries,
  idbGetMeta,
  idbReplaceAllEntries,
  idbSetMeta,
  isIndexedDBSupported,
} from './idb';
import { formatDateKey, sanitizeEntries, sanitizeImportPayload } from './journalLogic';

const STORAGE_KEYS = {
  entries: 'beanlog_entries_v1',
  customTags: 'beanlog_custom_tags_v1',
  theme: 'beanlog_theme_v1',
  moodPack: 'beanlog_mood_pack_v1',
  lastBackupAt: 'beanlog_last_backup_at_v1',
  seeded: 'beanlog_initialized_v1',
};

const VALID_THEMES: ThemeId[] = ['light', 'dark'];
const VALID_PACKS: MoodPackId[] = ['your-mix', 'doodles', 'chill'];

export function loadMoodPack(): MoodPackId {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.moodPack);
    if (saved && VALID_PACKS.includes(saved as MoodPackId)) {
      return saved as MoodPackId;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_MOOD_PACK;
}

export function saveMoodPack(pack: MoodPackId): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.moodPack, pack);
  } catch {
    // ignore quota errors
  }
}

export function loadTheme(): ThemeId {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.theme);
    if (saved && VALID_THEMES.includes(saved as ThemeId)) {
      return saved as ThemeId;
    }
    if (saved === 'midnight') {
      return 'dark';
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function saveTheme(theme: ThemeId): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // ignore quota errors
  }
}

export function loadLastBackupAt(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.lastBackupAt);
  } catch {
    return null;
  }
}

export function saveLastBackupAt(iso: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.lastBackupAt, iso);
  } catch {
    // ignore
  }
}

export function loadCustomTags(): ActivityTag[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.customTags);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ActivityTag =>
        item &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        typeof item.category === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomTags(tags: ActivityTag[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEYS.customTags, JSON.stringify(tags));
    return true;
  } catch {
    return false;
  }
}

/**
 * Synchronous initial entry loader (reads localStorage cache/legacy data so UI renders instantly).
 */
export function loadEntriesSync(): JournalEntry[] {
  try {
    const initialized = window.localStorage.getItem(STORAGE_KEYS.seeded);
    const raw = window.localStorage.getItem(STORAGE_KEYS.entries);
    if (raw) {
      const parsed = JSON.parse(raw);
      return sanitizeEntries(parsed);
    }
    if (!initialized) {
      const seed = createSeedEntries(formatDateKey(new Date()));
      saveEntriesToLocalStorage(seed);
      return seed;
    }
    return [];
  } catch {
    return createSeedEntries(formatDateKey(new Date()));
  }
}

function saveEntriesToLocalStorage(entries: JournalEntry[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(entries));
    window.localStorage.setItem(STORAGE_KEYS.seeded, '1');
    return true;
  } catch {
    return false;
  }
}

/**
 * Hydrates entries from IndexedDB (migrating existing localStorage records once automatically).
 * Returns { entries, engine } so UI can inform the user truthfully if storage ever degrades.
 */
export async function hydrateEntriesFromIDB(
  syncFallback: JournalEntry[]
): Promise<{ entries: JournalEntry[]; usingIDB: boolean }> {
  if (!isIndexedDBSupported()) {
    return { entries: syncFallback, usingIDB: false };
  }
  try {
    const seededFlag = await idbGetMeta<string>('seeded');
    const idbEntries = await idbGetAllEntries();
    if (idbEntries && (idbEntries.length > 0 || seededFlag === '1')) {
      const sanitized = sanitizeEntries(idbEntries);
      return { entries: sanitized, usingIDB: true };
    }
    // First-time migration from localStorage / seed into IndexedDB
    await idbReplaceAllEntries(syncFallback);
    await idbSetMeta('seeded', '1');
    return { entries: syncFallback, usingIDB: true };
  } catch {
    return { entries: syncFallback, usingIDB: false };
  }
}

export async function persistEntries(entries: JournalEntry[]): Promise<{ ok: boolean; error?: string }> {
  const localOk = saveEntriesToLocalStorage(entries);
  if (isIndexedDBSupported()) {
    try {
      await idbReplaceAllEntries(entries);
      await idbSetMeta('seeded', '1');
      // Even if localStorage hits ~5MB due to multiple photos, IndexedDB succeeded cleanly!
      return { ok: true };
    } catch {
      if (localOk) return { ok: true };
      return {
        ok: false,
        error: 'Browser storage is full. Export a backup or remove some photos to free space.',
      };
    }
  }
  if (!localOk) {
    return {
      ok: false,
      error: 'Browser storage is full. Export a backup or remove some photos to free space.',
    };
  }
  return { ok: true };
}

export function downloadBackup(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `crazylog-backup-${formatDateKey(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadMarkdownExport(entries: JournalEntry[], allTags: ActivityTag[]): void {
  const tagMap = new Map(allTags.map((t) => [t.id, t.label]));
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const lines: string[] = [
    '# Crazylog Journal Export',
    '',
    `Exported on ${formatDateKey(new Date())} · ${sorted.length} entries`,
    '',
    '---',
    '',
  ];
  for (const e of sorted) {
    const star = e.isBestDay ? ' ★ Best Day' : '';
    lines.push(`## ${e.date} — ${e.mood.toUpperCase()}${star}`);
    lines.push(`- **Energy:** ${e.energy}/5 · **Sleep:** ${e.sleepHours}h · **Water:** ${e.waterCups} cups`);
    if (e.emotions && e.emotions.length > 0) {
      lines.push(`- **Emotions:** ${e.emotions.join(', ')}`);
    }
    if (e.tagIds.length > 0) {
      lines.push(`- **Activities:** ${e.tagIds.map((id) => tagMap.get(id) ?? id).join(', ')}`);
    }
    if (e.note) {
      lines.push('', e.note);
    }
    if (e.gratitude) {
      lines.push('', `> *Grateful for:* ${e.gratitude}`);
    }
    lines.push('', '---', '');
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `crazylog-journal-${formatDateKey(new Date())}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function parseBackupFile(file: File): Promise<BackupPayload | null> {
  try {
    const text = await file.text();
    const raw = JSON.parse(text);
    return sanitizeImportPayload(raw);
  } catch {
    return null;
  }
}

/**
 * Compresses an uploaded photo on the client to keep storage fast and crisp.
 */
export function compressImageFile(file: File, maxDimension = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file could not be loaded as an image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image compression is unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
