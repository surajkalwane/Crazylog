import { useRef, useState } from 'react';
import {
  Check,
  Download,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  MOOD_PACK_MAP,
  MOOD_PACKS,
  MOODS,
  THEMES,
} from '../constants/journalData';
import type {
  ActivityCategory,
  ActivityTag,
  MoodPackId,
  PendingImportState,
  ThemeId,
} from '../types/journal';
import { MoodBean } from './MoodBean';
import { PWAInstallSection } from './PWAInstallSection';
import { TagIcon } from './TagIcon';

interface ThemesViewProps {
  theme: ThemeId;
  onSelectTheme: (theme: ThemeId, origin?: { x: number; y: number }) => void;
  moodPack: MoodPackId;
  onSelectMoodPack: (pack: MoodPackId) => void;
  customTags: ActivityTag[];
  onAddCustomTag: (label: string, category: ActivityCategory) => void;
  onDeleteCustomTag: (id: string) => void;
  entryCount: number;
  usingIDB: boolean;
  lastBackupAt: string | null;
  pendingImport: PendingImportState | null;
  onExportBackup: () => void;
  onExportMarkdown: () => void;
  onImportBackup: (file: File) => void;
  onConfirmImport: (mode: 'replace' | 'keep-existing') => void;
  onCancelImport: () => void;
  onLoadSamples: () => void;
  onClearAll: () => void;
  onNotify?: (message: string) => void;
}

function formatBackupDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ThemesView({
  theme,
  onSelectTheme,
  moodPack,
  onSelectMoodPack,
  customTags,
  onAddCustomTag,
  onDeleteCustomTag,
  entryCount,
  usingIDB,
  lastBackupAt,
  pendingImport,
  onExportBackup,
  onExportMarkdown,
  onImportBackup,
  onConfirmImport,
  onCancelImport,
  onLoadSamples,
  onClearAll,
  onNotify,
}: ThemesViewProps) {
  const activePackMeta = MOOD_PACK_MAP[moodPack] ?? MOOD_PACKS[0];
  const [newTagLabel, setNewTagLabel] = useState('');
  const [newTagCategory, setNewTagCategory] = useState<ActivityCategory>('Life');
  const [tagError, setTagError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formattedBackup = formatBackupDate(lastBackupAt);

  function handleAddTag(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newTagLabel.trim();
    if (!cleaned) {
      setTagError('Enter a short activity name (for example, Gardening) before adding.');
      return;
    }
    if (cleaned.length > 22) {
      setTagError('Shorten the label to 22 characters or fewer.');
      return;
    }
    onAddCustomTag(cleaned, newTagCategory);
    setNewTagLabel('');
    setTagError('');
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
    }
    e.target.value = '';
  }

  return (
    <div className="space-y-8">
      <div>
        <h1
          className="font-display text-2xl sm:text-3xl font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          Themes & Preferences
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
          Switch between White Mode and AMOLED Dark, pick your mood characters, and manage local backups.
        </p>
      </div>

      {/* Active Mood Pack Spotlight */}
      <section
        key={moodPack}
        className="surface-card rounded-2xl p-5 sm:p-7 space-y-5 animate-card-swap"
        aria-label="Active mood pack characters"
      >
        <div className="space-y-1">
          <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
            {activePackMeta.name}
          </h2>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            {activePackMeta.tagline} · {activePackMeta.description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 sm:gap-4">
          {MOODS.map((m) => {
            const c = activePackMeta.characters[m.id];
            return (
              <div
                key={m.id}
                className="flex flex-col items-center gap-2.5 rounded-xl px-3 py-5 text-center surface-alt"
              >
                <MoodBean mood={m.id} size={86} decorative={false} packOverride={moodPack} />
                <div>
                  <p className="font-display text-base font-medium leading-tight" style={{ color: 'var(--text-primary)' }}>
                    {c.name}
                  </p>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {m.label} · {c.role}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mood Character Packs */}
      <section className="space-y-4" aria-label="Mood character packs">
        <div>
          <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
            Mood Character Packs
          </h2>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            Switch instantly between your avatar mix, matching 3D vinyl doodles, or cozy late-night vibes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {MOOD_PACKS.map((pack) => {
            const active = moodPack === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => onSelectMoodPack(pack.id)}
                aria-pressed={active}
                className="group surface-card rounded-2xl p-5 text-left transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 btn-press"
                style={{
                  boxShadow: active
                    ? '0 0 0 2px var(--accent), var(--shadow-card)'
                    : 'var(--shadow-card)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h3
                        className="font-display text-lg font-medium"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {pack.name}
                      </h3>
                      <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        {pack.tagline}
                      </span>
                    </div>
                    <p
                      className="mt-1 text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {pack.description}
                    </p>
                  </div>
                  {active && (
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md check-badge"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-contrast)',
                      }}
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5 check-draw" />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center rounded-xl px-3 py-2.5 surface-alt -space-x-2.5 group-hover:space-x-1.5 group-focus-visible:space-x-1.5 transition-all duration-300">
                  {MOODS.map((m) => (
                    <div
                      key={m.id}
                      className="transition-transform duration-300 group-hover:scale-105"
                    >
                      <MoodBean
                        mood={m.id}
                        sizeClass="h-9 w-9 sm:h-10 sm:w-10"
                        packOverride={pack.id}
                      />
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Appearance: White Mode & AMOLED Dark */}
      <section className="space-y-4" aria-label="Appearance mode">
        <div>
          <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
            Appearance
          </h2>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            Choose pure White Mode or true #000000 AMOLED Dark Mode.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {THEMES.map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX || rect.left + rect.width / 2;
                  const y = e.clientY || rect.top + rect.height / 2;
                  onSelectTheme(item.id, { x, y });
                }}
                aria-pressed={active}
                className="surface-card rounded-2xl p-5 text-left transition-all cursor-pointer flex flex-col justify-between gap-4 btn-press"
                style={{
                  boxShadow: active
                    ? '0 0 0 2px var(--accent), var(--shadow-card)'
                    : 'var(--shadow-card)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3
                      className="font-display text-lg font-medium"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {item.name}
                    </h3>
                    <p
                      className="mt-1 text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {item.description}
                    </p>
                  </div>
                  {active && (
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-contrast)',
                      }}
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5 check-draw" />
                    </span>
                  )}
                </div>

                {/* Live canvas swatch preview */}
                <div
                  className="flex items-center justify-between rounded-xl px-4 py-2.5"
                  style={{
                    backgroundColor: item.swatches[0],
                    border: '1px solid rgba(128,128,128,0.22)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    {(['radiant', 'good', 'okay', 'low'] as const).map((m) => (
                      <MoodBean
                        key={m}
                        mood={m}
                        size={34}
                        surfaceMode={item.isDark ? 'dark' : 'light'}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {item.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="h-4 w-4 rounded-md"
                        style={{
                          backgroundColor: hex,
                          border: '1px solid rgba(128,128,128,0.32)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Custom Activity Tags */}
      <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5" aria-label="Custom activity tags">
        <div>
          <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
            Custom Activity Tags
          </h2>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            Add personal habits or moments like “Gardening”, “Journaling”, or “Tea”.
          </p>
        </div>

        <form onSubmit={handleAddTag} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="custom-tag-input"
              className="block text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Activity name
            </label>
            <div className="relative">
              <input
                id="custom-tag-input"
                type="text"
                value={newTagLabel}
                onChange={(e) => {
                  setNewTagLabel(e.target.value);
                  if (tagError) setTagError('');
                }}
                placeholder="For example, Gardening"
                maxLength={24}
                className="w-full rounded-xl pl-3.5 pr-10 py-2.5 text-sm surface-alt min-h-[44px]"
                style={{ color: 'var(--text-primary)' }}
              />
              {newTagLabel.trim().length > 0 && newTagLabel.trim().length <= 22 && (
                <span
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                >
                  <Check className="h-4 w-4 text-emerald-500 check-draw" />
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1.5 sm:w-40">
            <label
              htmlFor="custom-tag-category"
              className="block text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Category
            </label>
            <select
              id="custom-tag-category"
              value={newTagCategory}
              onChange={(e) => setNewTagCategory(e.target.value as ActivityCategory)}
              className="w-full rounded-xl px-3.5 py-2.5 text-sm surface-alt min-h-[44px] cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              {ACTIVITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium cursor-pointer min-h-[44px] whitespace-nowrap btn-press"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Tag</span>
          </button>
        </form>
        {tagError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            {tagError}
          </p>
        )}

        {customTags.length === 0 ? (
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            No custom tags yet — enter an activity name above like Gardening and choose Add Tag.
          </p>
        ) : (
          <ul className="space-y-2">
            {customTags.map((tag) => (
              <li
                key={tag.id}
                className="flex items-center justify-between rounded-xl px-3.5 py-2.5 surface-alt text-sm animate-card-swap"
              >
                <span className="inline-flex items-center gap-2.5" style={{ color: 'var(--text-primary)' }}>
                  <TagIcon name={tag.iconName} className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                  <span className="font-medium">{tag.label}</span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    · {tag.category}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteCustomTag(tag.id)}
                  aria-label={`Remove tag ${tag.label}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer transition-colors hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 btn-press"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Local Data & Backup */}
      <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5" aria-label="Local privacy and backups">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-xl font-medium" style={{ color: 'var(--text-primary)' }}>
            Private Local Storage
          </h2>
          <p className="text-sm leading-relaxed max-w-[65ch]" style={{ color: 'var(--text-secondary)' }}>
            Your {entryCount} journal {entryCount === 1 ? 'entry is' : 'entries are'} saved only in this browser.
            Nothing leaves your device. Export a JSON backup or Markdown diary anytime.
          </p>
          <p className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {usingIDB ? 'Stored in IndexedDB' : 'Browser local storage'}
            {formattedBackup ? ` · Last backup: ${formattedBackup}` : ' · No backup exported yet'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium surface-alt cursor-pointer min-h-[44px] btn-press"
            style={{ color: 'var(--text-primary)' }}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={onExportMarkdown}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium surface-alt cursor-pointer min-h-[44px] btn-press"
            style={{ color: 'var(--text-primary)' }}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Export Markdown</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium surface-alt cursor-pointer min-h-[44px] btn-press"
            style={{ color: 'var(--text-primary)' }}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import Backup</span>
          </button>

          <button
            type="button"
            onClick={onLoadSamples}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium surface-alt cursor-pointer min-h-[44px] btn-press"
            style={{ color: 'var(--text-primary)' }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Restore Sample Days</span>
          </button>
        </div>

        {/* Inline Import Conflict Preview */}
        {pendingImport && (
          <div
            role="alertdialog"
            aria-label="Backup import preview"
            className="rounded-xl p-4 sm:p-5 space-y-3 animate-card-swap"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div>
              <h3 className="font-display text-base font-medium" style={{ color: 'var(--text-primary)' }}>
                Review backup import
              </h3>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                This backup contains <strong className="tabular-nums">{pendingImport.payload.entries.length}</strong> entries:{' '}
                <strong className="tabular-nums">{pendingImport.newCount}</strong> new and{' '}
                <strong className="tabular-nums">{pendingImport.overlapCount}</strong> matching dates already in your journal.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onConfirmImport('replace')}
                className="rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer btn-press"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-contrast)',
                }}
              >
                Overwrite matching dates
              </button>
              <button
                type="button"
                onClick={() => onConfirmImport('keep-existing')}
                className="rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer btn-press"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                Keep existing ({pendingImport.newCount} new only)
              </button>
              <button
                type="button"
                onClick={onCancelImport}
                className="rounded-lg px-3 py-2 text-xs font-medium cursor-pointer btn-press"
                style={{ color: 'var(--text-muted)' }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="pt-4 hairline-t">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 underline underline-offset-4 cursor-pointer btn-press"
            >
              Clear all journal entries
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 animate-card-swap">
              <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                Remove all {entryCount} entries from this browser?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white cursor-pointer btn-press"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-medium surface-alt cursor-pointer btn-press"
                style={{ color: 'var(--text-primary)' }}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Install App on Mobile & Desktop */}
      <PWAInstallSection onNotify={onNotify} />
    </div>
  );
}
