import { useEffect, useState } from 'react';
import { MOOD_MAP, MOOD_PACK_MAP } from '../constants/journalData';
import { useMoodPack } from '../context/MoodPackContext';
import type { MoodId, MoodPackId } from '../types/journal';

interface MoodBeanProps {
  mood: MoodId | null;
  size?: number;
  /** Optional responsive Tailwind size classes (e.g. "h-8 w-8 sm:h-[46px] sm:w-[46px]"). When provided, overrides inline pixel width/height so mobile breakpoints work cleanly. */
  sizeClass?: string;
  className?: string;
  decorative?: boolean;
  surfaceMode?: 'auto' | 'light' | 'dark';
  packOverride?: MoodPackId;
}

/**
 * Renders the active mood pack avatar inside a clean full-bleed circular frame.
 * Falls back gracefully to a tinted mood dot if an image fails to load.
 */
export function MoodBean({
  mood,
  size = 48,
  sizeClass,
  className = '',
  decorative = true,
  surfaceMode = 'auto',
  packOverride,
}: MoodBeanProps) {
  const { packMeta } = useMoodPack();
  const activePack = packOverride ? MOOD_PACK_MAP[packOverride] : packMeta;
  const character = mood ? activePack.characters[mood] : null;
  const artwork = character?.artwork ?? '';
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [artwork]);

  const sizingStyle = sizeClass ? undefined : { width: size, height: size };
  const sizingClasses = sizeClass ? `${sizeClass} ` : '';

  if (!mood || !character) {
    return (
      <svg
        width={sizeClass ? undefined : size}
        height={sizeClass ? undefined : size}
        viewBox="0 0 64 64"
        fill="none"
        className={`${sizingClasses}${className}`}
        aria-hidden={decorative}
      >
        <circle
          cx="32"
          cy="32"
          r="20"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeDasharray="4 4.5"
          strokeLinecap="round"
          opacity="0.26"
        />
      </svg>
    );
  }

  const m = MOOD_MAP[mood];

  if (failed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full shrink-0 ${sizingClasses}${className}`}
        style={{
          ...sizingStyle,
          backgroundColor: m.softBg,
          border: `1.5px solid ${m.fill}`,
        }}
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : `${character.name} — ${m.label}`}
        aria-hidden={decorative}
      >
        <span
          className="rounded-full"
          style={{
            width: '42%',
            height: '42%',
            backgroundColor: m.fill,
          }}
        />
      </span>
    );
  }

  const ringClass =
    surfaceMode === 'dark'
      ? 'ring-1 ring-white/20 shadow-sm'
      : surfaceMode === 'light'
        ? 'ring-1 ring-black/10 shadow-xs'
        : 'ring-1 ring-black/10 dark:ring-white/20 shadow-xs';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 ${ringClass} ${sizingClasses}${className}`}
      style={{
        ...sizingStyle,
        backgroundColor: m.softBg,
      }}
    >
      <img
        src={artwork}
        alt={decorative ? '' : `${character.name}, ${m.label}`}
        aria-hidden={decorative}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full max-w-none object-cover select-none"
        style={{
          objectPosition: character.objectPosition ?? '50% 50%',
          transform: character.zoom ? `scale(${character.zoom})` : undefined,
        }}
        draggable={false}
      />
    </span>
  );
}
