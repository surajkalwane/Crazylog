import { Check } from 'lucide-react';
import { EMOTION_OPTIONS, MOODS } from '../constants/journalData';
import { useMoodPack } from '../context/MoodPackContext';
import type { MoodId } from '../types/journal';
import { MoodBean } from './MoodBean';

interface MoodAndEmotionPickerProps {
  selectedMood: MoodId | null;
  selectedEmotions: string[];
  error: string;
  onSelectMood: (mood: MoodId) => void;
  onToggleEmotion: (emotionId: string) => void;
}

export function MoodAndEmotionPicker({
  selectedMood,
  selectedEmotions,
  error,
  onSelectMood,
  onToggleEmotion,
}: MoodAndEmotionPickerProps) {
  const { packMeta } = useMoodPack();

  return (
    <>
      {/* Mood Picker */}
      <fieldset>
        <legend className="text-sm font-semibold mb-2.5" style={{ color: 'var(--text-primary)' }}>
          How was your day?
        </legend>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
          {MOODS.map((mood) => {
            const selected = selectedMood === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => onSelectMood(mood.id)}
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
                  <MoodBean mood={mood.id} sizeClass="h-10 w-10 sm:h-[62px] sm:w-[62px]" />
                </div>
                <span
                  className="text-[11px] sm:text-xs font-medium leading-tight"
                  style={{ color: 'var(--text-primary)' }}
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
          <p role="alert" className="mt-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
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
            {selectedEmotions.length}/6
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {EMOTION_OPTIONS.map((emotion) => {
            const active = selectedEmotions.includes(emotion.id);
            return (
              <button
                key={emotion.id}
                type="button"
                onClick={() => onToggleEmotion(emotion.id)}
                aria-pressed={active}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer min-h-[34px] btn-press"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  boxShadow: active ? 'inset 0 0 0 1.5px var(--accent)' : 'none',
                }}
              >
                {active && <Check className="h-3 w-3 check-draw" aria-hidden="true" />}
                <span>{emotion.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
