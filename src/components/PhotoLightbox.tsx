import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { FlatJourneyPhoto } from './JourneySection';
import { useDialog } from '../lib/useDialog';
import { SafeImage } from './SafeImage';

interface PhotoLightboxProps {
  photos: FlatJourneyPhoto[];
  currentIndex: number | null;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

export function PhotoLightbox({
  photos,
  currentIndex,
  onChangeIndex,
  onClose,
}: PhotoLightboxProps) {
  const dialogRef = useDialog<HTMLDivElement>(currentIndex !== null, onClose);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const dirRef = useRef<1 | -1>(1);
  const count = photos.length;

  const step = useCallback(
    (dir: 1 | -1) => {
      if (currentIndex === null || count < 2) return;
      dirRef.current = dir;
      onChangeIndex((currentIndex + dir + count) % count);
    },
    [currentIndex, count, onChangeIndex]
  );

  useEffect(() => {
    if (currentIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.stopPropagation();
      step(e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [currentIndex, step]);

  if (currentIndex === null || !photos[currentIndex]) return null;

  const photo = photos[currentIndex];
  const hasMultiple = photos.length > 1;
  const frameTilt = currentIndex % 2 === 0 ? '-1.8deg' : '1.6deg';

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Photo ${currentIndex + 1} of ${photos.length}: ${photo.caption}`}
      onClick={onClose}
      onTouchStart={(e) => {
        const t = e.touches[0];
        touchRef.current = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const start = touchRef.current;
        const t = e.changedTouches[0];
        touchRef.current = null;
        if (!start || !t) return;
        const dx = t.clientX - start.x;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(t.clientY - start.y) * 1.3) step(dx < 0 ? 1 : -1);
      }}
      className="popup-backdrop fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#111111]/94 p-5 md:p-10"
    >
      <div className="flex w-full max-w-4xl items-center justify-between pb-4 text-[#F1F0EC]">
        <div className="flex items-center gap-3 text-xs font-medium">
          <span
            style={{ color: photo.color }}
            className="font-mono text-sm font-bold tabular-nums"
          >
            {photo.year}
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span className="font-mono tabular-nums opacity-80">
            {currentIndex + 1} / {photos.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo lightbox"
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/14 text-[#F1F0EC] transition-colors hover:bg-white/26 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-4xl flex-1 items-center justify-center min-h-0"
      >
        {hasMultiple && (
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous photo"
            className="absolute left-0 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/85 md:left-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <figure
          key={photo.image}
          style={{ '--tilt': frameTilt, '--from': `${dirRef.current * 60}px` } as CSSProperties}
          className="photo-in relative max-w-[90vw] bg-white p-3 pb-4 shadow-[0_28px_60px_-14px_rgba(0,0,0,0.65)] sm:p-4 sm:pb-5"
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: photo.color }}
            className="pointer-events-none absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[-2deg] opacity-80 shadow-[0_2px_6px_rgba(0,0,0,0.2)]"
          />
          <SafeImage
            src={photo.image}
            alt={`${photo.caption} (${photo.year})`}
            fallbackLabel={photo.caption}
            fallbackBg="#222222"
            className="block max-h-[64vh] w-auto max-w-full object-contain"
          />
          <figcaption className="mt-3 text-center font-hand text-[26px] font-bold leading-tight text-[#111111] sm:text-[30px]">
            {photo.caption}
          </figcaption>
        </figure>

        {hasMultiple && (
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next photo"
            className="absolute right-0 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/85 md:right-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>
    </div>
  );
}
