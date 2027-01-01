import { useEffect } from 'react';
import { Play, X } from 'lucide-react';
import { holdFilms } from '../lib/films';
import { useDialog } from '../lib/useDialog';

/** Taped film still next to the Projects title */
export function ShowreelCard({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="reel-card" aria-label="Watch my work in 30 seconds">
      <span className="reel-tape" aria-hidden="true" />
      <span className="reel-still">
        <img
          src="/media/showreel/poster-card.webp"
          alt=""
          width={640}
          height={360}
          loading="lazy"
          decoding="async"
        />
        <span className="reel-play" aria-hidden="true">
          <Play />
        </span>
      </span>
      <span className="reel-label">
        My work in 30 seconds
        <small>No sound</small>
      </span>
    </button>
  );
}

interface ShowreelDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ShowreelDialog({ open, onClose }: ShowreelDialogProps) {
  const dialogRef = useDialog<HTMLDivElement>(open, onClose);

  useEffect(() => {
    if (!open) return;
    holdFilms(true);
    return () => holdFilms(false);
  }, [open]);

  if (!open) return null;

  // A phone held upright gets the vertical cut, every other screen the wide one
  const upright = window.matchMedia('(max-aspect-ratio: 4/5)').matches;
  const file = upright ? 'nadhil-showreel-vertical' : 'nadhil-showreel';

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Showreel: my work in 30 seconds"
      onClick={onClose}
      className="reel-overlay popup-backdrop"
    >
      <button type="button" onClick={onClose} aria-label="Close showreel" className="cs-close">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
      <div className={`reel-frame popup-card${upright ? ' is-upright' : ''}`} onClick={(e) => e.stopPropagation()}>
        <video
          src={`/media/showreel/${file}.mp4`}
          poster={`/media/showreel/${file}.webp`}
          width={upright ? 720 : 1280}
          height={upright ? 1280 : 720}
          aria-label="Silent film: introduction, three projects, three achievements and contact details"
          autoPlay
          muted
          playsInline
          controls
        />
      </div>
    </div>
  );
}
