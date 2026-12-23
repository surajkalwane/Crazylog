import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Droplets,
  HelpCircle,
  ImagePlus,
  Minus,
  Moon,
  Plus,
  Star,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  EMOTION_OPTIONS,
  MAX_PHOTOS_PER_ENTRY,
  MOODS,
  REFLECTION_PROMPTS,
} from '../constants/journalData';
import { useMoodPack } from '../context/MoodPackContext';
import type { ActivityTag, EntryDraft, JournalEntry, MoodId } from '../types/journal';
import {
  countWords,
  formatFullDate,
  getEntryPhotos,
  validateEntryDraft,
} from '../utils/journalLogic';
import { compressImageFile } from '../utils/storage';
import { MoodBean } from './MoodBean';
import { TagIcon } from './TagIcon';

interface EntryComposerProps {
  dateKey: string;
  existingEntry?: JournalEntry;
  allTags: ActivityTag[];
  onSave: (entry: JournalEntry) => void;
  onDelete: (dateKey: string) => void;
  onPreviewPhotos: (photos: string[], index: number, caption: string) => void;
  onClose: () => void;
}

function makeInitialDraft(dateKey: string, existing?: JournalEntry): EntryDraft {
  return {
    date: dateKey,
    mood: existing?.mood ?? null,
    emotions: existing?.emotions ?? [],
    tagIds: existing?.tagIds ?? [],
    note: existing?.note ?? '',
    gratitude: existing?.gratitude ?? '',
    energy: existing?.energy ?? 3,
    sleepHours: existing?.sleepHours ?? 7.5,
    waterCups: existing?.waterCups ?? 5,
    isBestDay: Boolean(existing?.isBestDay),
    photoDataUrls: getEntryPhotos(existing),
  };
}

export function EntryComposer({
  dateKey,
  existingEntry,
  allTags,
  onSave,
  onDelete,
  onPreviewPhotos,
  onClose,
}: EntryComposerProps) {
  const { packMeta } = useMoodPack();
  const initialDraft = useMemo(
    () => makeInitialDraft(dateKey, existingEntry),
    [dateKey, existingEntry]
  );
  const [draft, setDraft] = useState<EntryDraft>(initialDraft);
  const [sleepInput, setSleepInput] = useState<string>(String(initialDraft.sleepHours));
  const [error, setError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [promptIndex, setPromptIndex] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const isDirty = useMemo(() => {
    return (
      JSON.stringify(draft) !== JSON.stringify(initialDraft) ||
      sleepInput.trim() !== String(initialDraft.sleepHours)
    );
  }, [draft, initialDraft, sleepInput]);

  const requestClose = useCallback(() => {
    if (isDirty) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  }, [isDirty, onClose]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose]);

  function toggleTag(tagId: string) {
    setDraft((prev) => {
      const exists = prev.tagIds.includes(tagId);
      return {
        ...prev,
        tagIds: exists
          ? prev.tagIds.filter((id) => id !== tagId)
          : [...prev.tagIds, tagId],
      };
    });
  }

  function toggleEmotion(emotionId: string) {
    setDraft((prev) => {
      const exists = prev.emotions.includes(emotionId);
      if (exists) {
        return { ...prev, emotions: prev.emotions.filter((id) => id !== emotionId) };
      }
      if (prev.emotions.length >= 6) {
        setError('Limit of 6 feelings reached — tap any selected feeling to swap it.');
        return prev;
      }
      if (error) setError('');
      return { ...prev, emotions: [...prev.emotions, emotionId] };
    });
  }

  function handleSelectMood(mood: MoodId) {
    setDraft((prev) => ({ ...prev, mood }));
    if (error) setError('');
  }

  function handleCyclePrompt() {
    setPromptIndex((prev) =>
      prev === null ? 0 : (prev + 1) % REFLECTION_PROMPTS.length
    );
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = MAX_PHOTOS_PER_ENTRY - draft.photoDataUrls.length;
    if (remaining <= 0) {
      setError(`You can attach up to ${MAX_PHOTOS_PER_ENTRY} photos per day.`);
      return;
    }

    const toProcess = files.slice(0, remaining);
    setPhotoBusy(true);
    setError('');
    try {
      const compressed = await Promise.all(toProcess.map((file) => compressImageFile(file)));
      setDraft((prev) => ({
        ...prev,
        photoDataUrls: [...prev.photoDataUrls, ...compressed].slice(0, MAX_PHOTOS_PER_ENTRY),
      }));
      if (files.length > remaining) {
        setError(`Added the first ${remaining} photo(s) (limit ${MAX_PHOTOS_PER_ENTRY} per day).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to attach image.');
    } finally {
      setPhotoBusy(false);
    }
  }

  function handleRemovePhoto(idx: number) {
    setDraft((prev) => ({
      ...prev,
      photoDataUrls: prev.photoDataUrls.filter((_, i) => i !== idx),
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedSleep = sleepInput.trim() === '' ? NaN : Number(sleepInput);
    if (!Number.isFinite(parsedSleep) || parsedSleep < 0 || parsedSleep > 16) {
      setError('Enter sleep hours between 0 and 16.');
      return;
    }
    const result = validateEntryDraft({ ...draft, sleepHours: parsedSleep });
    if (!result.valid || !result.entry) {
      setError(result.error ?? 'Please check your entry details.');
      return;
    }
    onSave(result.entry);
  }

  const wordCount = countWords(draft.note);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-title"
    >
      {/* Scrim */}
      <button
        type="button"
        aria-label="Close journal editor"
        onClick={requestClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px] cursor-default animate-scrim-in"
      />

      {/* Dialog Sheet */}
      <div
        className="relative z-10 flex max-h-[92vh] w-full max-w-[740px] flex-col rounded-t-3xl sm:rounded-2xl shadow-2xl animate-sheet-in sm:animate-modal-in overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-7 py-3.5 hairline-b shrink-0">
          <div className="min-w-0">
            <h2
              id="composer-title"
              className="font-display text-lg sm:text-2xl font-medium truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {formatFullDate(draft.date)}
            </h2>
            <p className="mt-0.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {existingEntry ? 'Editing journal entry' : 'New journal entry'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, isBestDay: !prev.isBestDay }))}
              aria-pressed={draft.isBestDay}
              aria-label={draft.isBestDay ? 'Unmark as Best Day' : 'Mark as Best Day'}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-medium cursor-pointer btn-press"
              style={{
                backgroundColor: draft.isBestDay ? 'rgba(245, 196, 83, 0.22)' : 'var(--bg-surface-alt)',
                color: draft.isBestDay ? '#b47c08' : 'var(--text-secondary)',
              }}
            >
              <Star
                className="h-4 w-4 transition-transform duration-200"
                fill={draft.isBestDay ? '#f5c453' : 'none'}
                stroke={draft.isBestDay ? '#c98e13' : 'currentColor'}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{draft.isBestDay ? 'Best Day' : 'Star Day'}</span>
            </button>

            <button
              type="button"
              onClick={requestClose}
              aria-label="Close editor"
              className="flex h-10 w-10 items-center justify-center rounded-xl surface-alt cursor-pointer shrink-0 btn-press"
              style={{ color: 'var(--text-primary)' }}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Unsaved discard banner */}
        {confirmDiscard && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-7 py-2.5 text-xs hairline-b animate-card-swap"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--text-primary)' }}
          >
            <span className="font-medium">Discard your unsaved changes?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="rounded-lg px-2.5 py-1 font-medium surface-alt cursor-pointer btn-press"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-rose-600 px-2.5 py-1 font-medium text-white cursor-pointer btn-press"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="overflow-y-auto px-5 sm:px-7 py-3.5 space-y-4 flex-1">
            {/* Date Picker (label cleanly above input) */}
            <div className="space-y-1.5">
              <label
                htmlFor="entry-date"
                className="block text-sm font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Entry Date
              </label>
              <input
                id="entry-date"
                type="date"
                value={draft.date}
                onChange={(e) => setDraft((prev) => ({ ...prev, date: e.target.value }))}
                className="w-full sm:w-52 rounded-xl px-3 py-2 text-sm surface-alt min-h-[42px] tabular-nums"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            {/* Mood Picker */}
            <fieldset>
              <legend className="text-sm font-semibold mb-2.5" style={{ color: 'var(--text-primary)' }}>
                How was your day?
              </legend>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
                {MOODS.map((mood) => {
                  const selected = draft.mood === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => handleSelectMood(mood.id)}
                      aria-pressed={selected}
                      aria-label={`Mood ${mood.label}`}
                      className="relative flex flex-col items-center gap-0.5 rounded-2xl py-2 px-1 transition-all cursor-pointer min-h-[82px] btn-press"
                      style={{
                        backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                        boxShadow: selected ? 'inset 0 0 0 2px var(--accent)' : 'none',
                      }}
                    >
                      {selected && (
                        <span
                          className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-md"
                          style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--accent-contrast)',
                          }}
                          aria-hidden="true"
                        >
                          <Check className="h-3 w-3 check-draw" />
                        </span>
                      )}
                      <div className="bean-press">
                        <MoodBean
                          mood={mood.id}
                          sizeClass="h-10 w-10 sm:h-[62px] sm:w-[62px]"
                        />
                      </div>
                      <span
                        className="text-[11px] sm:text-xs font-medium leading-tight"
                        style={{
                          color: selected ? 'var(--text-primary)' : 'var(--text-primary)',
                        }}
                      >
                        {mood.label}
                      </span>
                      <span
                        className="hidden sm:inline text-[11px] leading-tight"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {packMeta.characters[mood.id].name}
                      </span>
                    </button>
                  );
                })}
              </div>
              {error && (
                <p
                  role="alert"
                  className="mt-2.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  {error}
                </p>
              )}
            </fieldset>

            {/* Secondary Emotions */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Specific feelings <span className="font-normal text-xs" style={{ color: 'var(--text-muted)' }}>(optional)</span>
                </h3>
                <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {draft.emotions.length}/6
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EMOTION_OPTIONS.map((em) => {
                  const active = draft.emotions.includes(em.id);
                  return (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => toggleEmotion(em.id)}
                      aria-pressed={active}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer min-h-[34px] btn-press"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                        boxShadow: active ? 'inset 0 0 0 1.5px var(--accent)' : 'none',
                      }}
                    >
                      {active && <Check className="h-3 w-3 check-draw" aria-hidden="true" />}
                      <span>{em.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Activity Tags grouped by Category */}
            <div className="space-y-3.5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  What filled your day?
                </h3>
                <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {draft.tagIds.length} selected
                </span>
              </div>

              {ACTIVITY_CATEGORIES.map((category) => {
                const tags = allTags.filter((t) => t.category === category);
                if (tags.length === 0) return null;
                return (
                  <div key={category} className="space-y-1.5">
                    <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      {category}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => {
                        const active = draft.tagIds.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => toggleTag(tag.id)}
                            aria-pressed={active}
                            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium cursor-pointer min-h-[36px] whitespace-nowrap btn-press"
                            style={{
                              backgroundColor: active
                                ? 'var(--accent)'
                                : 'var(--bg-surface-alt)',
                              color: active
                                ? 'var(--accent-contrast)'
                                : 'var(--text-secondary)',
                              boxShadow: active ? 'inset 0 0 0 1.5px var(--accent)' : 'none',
                            }}
                          >
                            <TagIcon name={tag.iconName} className="h-3.5 w-3.5" />
                            <span>{tag.label}</span>
                            {active && <Check className="h-3 w-3 check-draw" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Daily Metrics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2 hairline-t">
              {/* Energy */}
              <div className="pt-3 sm:pt-4 space-y-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Energy ({draft.energy}/5)</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((level) => {
                    const active = draft.energy >= level;
                    const chosen = draft.energy === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, energy: level }))}
                        aria-pressed={chosen}
                        aria-label={`Set energy to ${level} out of 5`}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-0.5 rounded-lg text-xs font-medium cursor-pointer tabular-nums btn-press"
                        style={{
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface-alt)',
                          color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
                          boxShadow: chosen ? 'inset 0 0 0 2px var(--accent-contrast)' : 'none',
                        }}
                      >
                        <span>{level}</span>
                        {chosen && <Check className="h-3 w-3 check-draw" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sleep */}
              <div className="pt-3 sm:pt-4 space-y-2">
                <label
                  htmlFor="sleep-hours"
                  className="inline-flex items-center gap-1.5 text-xs font-medium"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sleep (hours)</span>
                </label>
                <div className="relative">
                  <input
                    id="sleep-hours"
                    type="number"
                    min={0}
                    max={16}
                    step={0.5}
                    value={sleepInput}
                    onChange={(e) => {
                      setSleepInput(e.target.value);
                      const n = Number(e.target.value);
                      if (e.target.value !== '' && Number.isFinite(n)) {
                        setDraft((prev) => ({ ...prev, sleepHours: n }));
                      }
                      if (error) setError('');
                    }}
                    className="h-9 w-full rounded-lg pl-3 pr-8 text-sm tabular-nums surface-alt"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  {sleepInput.trim() !== '' &&
                    Number.isFinite(Number(sleepInput)) &&
                    Number(sleepInput) >= 0 &&
                    Number(sleepInput) <= 16 && (
                      <span
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      >
                        <Check className="h-3.5 w-3.5 text-emerald-500 check-draw" />
                      </span>
                    )}
                </div>
              </div>

              {/* Water */}
              <div className="pt-3 sm:pt-4 space-y-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Water cups</span>
                </span>
                <div className="flex items-center justify-between rounded-lg surface-alt h-9 px-1">
                  <button
                    type="button"
                    disabled={draft.waterCups <= 0}
                    aria-label="Decrease water cups"
                    title={draft.waterCups <= 0 ? 'Minimum 0 cups reached' : 'Decrease water cups'}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        waterCups: Math.max(0, prev.waterCups - 1),
                      }))
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-md cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed btn-press"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {draft.waterCups}
                  </span>
                  <button
                    type="button"
                    disabled={draft.waterCups >= 20}
                    aria-label="Increase water cups"
                    title={draft.waterCups >= 20 ? 'Maximum 20 cups reached' : 'Increase water cups'}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        waterCups: Math.min(20, prev.waterCups + 1),
                      }))
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-md cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed btn-press"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Journal Note */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="journal-note"
                  className="text-sm font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Daily Note
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCyclePrompt}
                    className="inline-flex items-center gap-1 text-xs font-medium cursor-pointer btn-press"
                    style={{ color: 'var(--accent)' }}
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{promptIndex === null ? 'Need a prompt?' : 'Next prompt'}</span>
                  </button>
                  <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {wordCount} {wordCount === 1 ? 'word' : 'words'}
                  </span>
                </div>
              </div>

              {promptIndex !== null && (
                <p
                  key={promptIndex}
                  className="rounded-xl px-3.5 py-2.5 text-xs max-w-[65ch] surface-alt animate-card-swap"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {REFLECTION_PROMPTS[promptIndex]}
                </p>
              )}

              <textarea
                id="journal-note"
                rows={4}
                value={draft.note}
                onChange={(e) => setDraft((prev) => ({ ...prev, note: e.target.value }))}
                placeholder="Write a few honest lines about today…"
                className="w-full rounded-xl p-3.5 text-sm leading-relaxed surface-alt resize-y"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            {/* Gratitude Line */}
            <div className="space-y-2">
              <label
                htmlFor="gratitude-line"
                className="text-sm font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                One thing I’m grateful for
              </label>
              <input
                id="gratitude-line"
                type="text"
                value={draft.gratitude}
                onChange={(e) => setDraft((prev) => ({ ...prev, gratitude: e.target.value }))}
                placeholder="A warm cup of tea, a kind message, quiet sunlight…"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm surface-alt min-h-[44px]"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            {/* Multi-Photo Memories (up to 4) */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold block" style={{ color: 'var(--text-primary)' }}>
                  Photo memories <span className="font-normal text-xs" style={{ color: 'var(--text-muted)' }}>(up to {MAX_PHOTOS_PER_ENTRY})</span>
                </span>
                <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {draft.photoDataUrls.length}/{MAX_PHOTOS_PER_ENTRY}
                </span>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePhotoChange}
              />

              {(draft.photoDataUrls.length > 0 || photoBusy) && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {draft.photoDataUrls.map((url, idx) => (
                    <div key={idx} className="group relative overflow-hidden rounded-xl aspect-square">
                      <button
                        type="button"
                        onClick={() =>
                          onPreviewPhotos(draft.photoDataUrls, idx, formatFullDate(draft.date))
                        }
                        aria-label={`Preview photo ${idx + 1}`}
                        className="h-full w-full cursor-pointer"
                      >
                        <img
                          src={url}
                          alt={`Attached memory ${idx + 1}`}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-black/65 text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  {photoBusy && (
                    <div
                      aria-label="Loading photo preview"
                      className="rounded-xl aspect-square skeleton-shimmer"
                    />
                  )}
                </div>
              )}

              {draft.photoDataUrls.length < MAX_PHOTOS_PER_ENTRY ? (
                <button
                  type="button"
                  disabled={photoBusy}
                  title={photoBusy ? 'Preparing your selected photos' : 'Choose photos from this device'}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium surface-alt cursor-pointer min-h-[40px] disabled:opacity-50 btn-press"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {photoBusy
                      ? 'Preparing photos…'
                      : draft.photoDataUrls.length === 0
                        ? 'Add photos from your device'
                        : 'Add another photo'}
                  </span>
                </button>
              ) : (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Maximum of {MAX_PHOTOS_PER_ENTRY} photos reached. Remove one to add another.
                </p>
              )}
            </div>
          </div>

          {/* Sticky Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-3.5 hairline-t shrink-0" style={{ backgroundColor: 'var(--bg-surface)' }}>
            <div>
              {existingEntry && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer min-h-[40px] btn-press"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
              {existingEntry && confirmDelete && (
                <div className="flex items-center gap-2 animate-card-swap">
                  <button
                    type="button"
                    onClick={() => onDelete(existingEntry.date)}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white cursor-pointer btn-press"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium surface-alt cursor-pointer btn-press"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Keep
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={requestClose}
                className="rounded-xl px-4 py-2.5 text-sm font-medium surface-alt cursor-pointer min-h-[44px] btn-press"
                style={{ color: 'var(--text-primary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl px-5 py-2.5 text-sm font-medium cursor-pointer min-h-[44px] btn-press"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-contrast)',
                }}
              >
                Save Entry
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
