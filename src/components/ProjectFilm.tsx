import { useEffect, useRef, useState } from 'react';
import { filmsMayPlay, useFilmsHeld, useFilmsPaused } from '../lib/films';

interface ProjectFilmProps {
  src: string;
  poster: string;
  label: string;
  /** The film in an open case study: plays although the films behind it are held */
  front?: boolean;
  startAt?: number;
  /** Another folder lies on top of this one */
  covered?: boolean;
}

/**
 * Silent loop that downloads when it comes near the screen and plays only while it is visible.
 * The poster is the first frame, so nothing jumps when the film starts.
 */
export function ProjectFilm({ src, poster, label, front = false, startAt = 0, covered = false }: ProjectFilmProps) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [auto, setAuto] = useState(true);
  const paused = useFilmsPaused();
  const held = useFilmsHeld();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!filmsMayPlay() || typeof IntersectionObserver === 'undefined') {
      setAuto(false);
      return;
    }
    const load = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        load.disconnect();
      },
      { rootMargin: '400px 0px' }
    );
    const view = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.35,
    });
    load.observe(el);
    view.observe(el);
    return () => {
      load.disconnect();
      view.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !auto || !near) return;
    if (visible && !covered && !paused && (front || !held) && filmsMayPlay()) {
      // Refused in the power-saving mode of some phones: the poster simply stays
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [auto, near, visible, covered, paused, held, front]);

  return (
    <video
      ref={ref}
      src={near || (front && !auto) ? src : undefined}
      poster={poster}
      aria-label={label}
      width={1080}
      height={708}
      muted
      loop
      playsInline
      controls={front && !auto}
      preload={near ? 'auto' : 'none'}
      disablePictureInPicture
      onLoadedMetadata={(e) => {
        if (startAt > 0) e.currentTarget.currentTime = startAt;
      }}
      className="block h-full w-full object-cover"
    />
  );
}
