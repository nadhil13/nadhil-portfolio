import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { ProjectItem } from '../lib/portfolioData';
import { useDialog } from '../lib/useDialog';
import { holdFilms } from '../lib/films';
import { isReducedMotion } from '../lib/motionLoop';
import { getTornSheetClipPath } from '../lib/tornEdges';
import { ProjectFilm } from './ProjectFilm';
import { SafeImage } from './SafeImage';

interface ProjectModalProps {
  project: ProjectItem | null;
  /** The taped photo in the folder that was clicked */
  origin: HTMLElement | null;
  onClose: () => void;
}

const TORN_TOP = getTornSheetClipPath({ top: 9 }, 7, 90);
const TORN_END = getTornSheetClipPath({ bottom: 11 }, 23, 90);
const PHOTO_TILT = 1.4;
const SETTLE = 'cubic-bezier(0.22, 1, 0.3, 1)';

/** Transform that puts the big photo exactly on top of the small one in the folder */
function flightFrom(photo: HTMLElement, origin: HTMLElement, tilt: number): string | null {
  const from = origin.getBoundingClientRect();
  const folder = origin.closest<HTMLElement>('.folder');
  if (from.width === 0) return null;
  // The box of a tilted element is larger than the element, so sizes come from the layout
  const folderScale = folder ? folder.getBoundingClientRect().width / folder.offsetWidth : 1;
  const to = photo.getBoundingClientRect();
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  const scale = (origin.offsetWidth * folderScale) / photo.offsetWidth;
  return `translate(${dx}px, ${dy}px) rotate(${tilt}deg) scale(${scale})`;
}

/** The frame that is on screen right now, so the film goes on without a jump */
function currentFrame(film: HTMLVideoElement | null | undefined): string {
  if (!film || film.readyState < 2) return '';
  const canvas = document.createElement('canvas');
  canvas.width = film.videoWidth;
  canvas.height = film.videoHeight;
  canvas.getContext('2d')?.drawImage(film, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.86);
}

export function ProjectModal({ project, origin, onClose }: ProjectModalProps) {
  const photoRef = useRef<HTMLDivElement | null>(null);
  const closingRef = useRef(false);
  const [film, setFilm] = useState({ startAt: 0, frame: '' });
  const [closing, setClosing] = useState(false);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    const photo = photoRef.current;
    const back =
      photo && origin && project && !isReducedMotion()
        ? flightFrom(photo, origin, project.tilt)
        : null;
    if (!photo || !back || typeof photo.animate !== 'function') {
      onClose();
      return;
    }
    closingRef.current = true;
    setClosing(true);
    const flight = photo.animate(
      [{ transform: `rotate(${PHOTO_TILT}deg)` }, { transform: back }],
      { duration: 460, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' }
    );
    flight.onfinish = onClose;
    flight.oncancel = onClose;
  }, [origin, onClose, project]);

  const dialogRef = useDialog<HTMLDivElement>(project !== null, requestClose);

  // The photo leaves the folder: the original is hidden and this one starts from the same place
  useLayoutEffect(() => {
    if (!project) return;
    closingRef.current = false;
    setClosing(false);
    const source = origin?.querySelector('video');
    setFilm({ startAt: source?.currentTime ?? 0, frame: currentFrame(source) });
    const photo = photoRef.current;
    if (!photo || !origin || isReducedMotion() || typeof photo.animate !== 'function') return;
    const from = flightFrom(photo, origin, project.tilt);
    if (!from) return;
    origin.style.visibility = 'hidden';
    photo.animate([{ transform: from }, { transform: `rotate(${PHOTO_TILT}deg)` }], {
      duration: 760,
      easing: SETTLE,
    });
    return () => {
      origin.style.visibility = '';
    };
  }, [project, origin]);

  useEffect(() => {
    if (!project) return;
    holdFilms(true);
    return () => holdFilms(false);
  }, [project]);

  if (!project) return null;

  const study = project.case;
  const colours = {
    '--bg': project.background,
    '--fg': project.text_color,
    '--hl': project.highlight,
  } as CSSProperties;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-title"
      onClick={requestClose}
      style={colours}
      className={`cs-overlay${closing ? ' is-closing' : ''}`}
    >
      <button type="button" onClick={requestClose} aria-label="Close case study" className="cs-close">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <article className="cs-sheet" onClick={(e) => e.stopPropagation()}>
        <header className="cs-top">
          <div className="cs-panel cs-top-paper" style={{ clipPath: TORN_TOP }} aria-hidden="true" />
          <div className="cs-intro">
            <p className="cs-meta">
              <span>{project.period}</span>
              <span>{project.role}</span>
            </p>
            <h2 id="case-title" className="cs-title">
              {project.title}
            </h2>
            <p className="cs-tagline">{project.tagline}</p>
            <div className="cs-links">
              {study.live_url && (
                <a href={study.live_url} target="_blank" rel="noopener noreferrer" className="cs-live">
                  Open the live app
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {project.link_url && (
                <a href={project.link_url} target="_blank" rel="noopener noreferrer" className="cs-code">
                  Code on GitHub
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
          <div ref={photoRef} className="cs-photo" style={{ transform: `rotate(${PHOTO_TILT}deg)` }}>
            <span className="cs-tape cs-tape-l" aria-hidden="true" />
            <span className="cs-tape cs-tape-r" aria-hidden="true" />
            <ProjectFilm
              key={project.film}
              src={project.film}
              poster={film.frame || project.poster}
              label={`Short film of ${project.title} in use, with sample data`}
              startAt={film.startAt}
              front
            />
          </div>
        </header>

        <div className="cs-panel cs-body">
          <div className="cs-why">
            <h3>The problem</h3>
            <p>{study.problem}</p>
            <h3>My part</h3>
            <p>{study.my_role}</p>
          </div>
          <div>
            <h3>How it works</h3>
            <ol className="cs-steps">
              {study.steps.map((step, i) => (
                <li key={step.title} style={{ '--i': i } as CSSProperties}>
                  <span className="cs-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <p>
                    <strong>{step.title}</strong>
                    {step.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="cs-panel cs-end" style={{ clipPath: TORN_END }}>
          <div>
            <h3>Result</h3>
            <p className="cs-result">{study.result}</p>
            <p className="cs-note">{study.result_note}</p>
            <ul className="cs-tech" aria-label="Built with">
              {study.tech.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          {study.evidence && (
            <figure className="cs-proof">
              <SafeImage src={study.evidence} alt={project.image_alt} fallbackLabel={project.title} />
            </figure>
          )}
        </div>
      </article>
    </div>
  );
}
