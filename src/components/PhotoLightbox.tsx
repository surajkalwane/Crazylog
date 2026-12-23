import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface PhotoLightboxProps {
  photos: string[];
  index: number;
  caption?: string;
  onChangeIndex: (next: number) => void;
  onClose: () => void;
}

export function PhotoLightbox({
  photos,
  index,
  caption,
  onChangeIndex,
  onClose,
}: PhotoLightboxProps) {
  const safeIndex = Math.min(Math.max(0, index), Math.max(0, photos.length - 1));
  const current = photos[safeIndex];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        onChangeIndex((safeIndex - 1 + photos.length) % photos.length);
      }
      if (e.key === 'ArrowRight' && photos.length > 1) {
        onChangeIndex((safeIndex + 1) % photos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onChangeIndex, photos.length, safeIndex]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm animate-scrim-in"
      role="dialog"
      aria-modal="true"
      aria-label="Journal photo preview"
    >
      <button
        type="button"
        aria-label="Close photo preview"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <div className="relative z-10 flex max-h-[92vh] max-w-4xl flex-col items-center gap-3 animate-modal-in">
        <div className="flex w-full items-center justify-between gap-4 text-white/90">
          <div className="text-xs sm:text-sm font-medium tabular-nums">
            {caption ? `${caption} · ` : ''}
            {safeIndex + 1} / {photos.length}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer btn-press"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex items-center justify-center">
          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((safeIndex - 1 + photos.length) % photos.length)}
              aria-label="Previous photo"
              className="absolute left-2 sm:-left-14 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer btn-press"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          <img
            key={`${safeIndex}-${current.slice(0, 32)}`}
            src={current}
            alt={caption ? `Journal photo from ${caption}` : 'Journal photo memory'}
            className="max-h-[78vh] max-w-[88vw] sm:max-w-[78vw] rounded-2xl object-contain shadow-2xl animate-photo-swap"
          />

          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((safeIndex + 1) % photos.length)}
              aria-label="Next photo"
              className="absolute right-2 sm:-right-14 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer btn-press"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
