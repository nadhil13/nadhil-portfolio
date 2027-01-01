import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import { products, projects, type ProjectItem } from '../lib/portfolioData';
import { computeFolderCoverScale } from '../lib/motion';
import { isReducedMotion, observeOnce, registerMotionTask } from '../lib/motionLoop';
import { toggleFilms, useFilmsPaused } from '../lib/films';
import { ProjectFilm } from './ProjectFilm';
import { ShowreelCard } from './Showreel';
import { SplitTitle } from './SplitTitle';

interface ProjectsSectionProps {
  onOpenProject: (project: ProjectItem, photo: HTMLElement | null) => void;
  onOpenReel: () => void;
}

function getAspectRatio(ratio: string): string {
  if (ratio === '4:3') return '4 / 3';
  if (ratio === 'square') return '1 / 1';
  return '16 / 10.5';
}

export function ProjectsSection({ onOpenProject, onOpenReel }: ProjectsSectionProps) {
  const folderRefs = useRef<(HTMLElement | null)[]>([]);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const photoRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const filmsPaused = useFilmsPaused();
  // Folders up to this index lie under the next one: their films rest
  const [coveredTo, setCoveredTo] = useState(-1);
  const [enteredMap, setEnteredMap] = useState<Record<number, boolean>>({});

  // Item 8: Desktop-only sticky folder cover scaling & darkening (tab stays readable)
  useEffect(() => {
    let lastSig = '';
    const unregister = registerMotionTask((frame) => {
      if (frame.reduced || frame.mobile) {
        if (lastSig !== 'reset') {
          lastSig = 'reset';
          setCoveredTo(-1);
          for (let i = 0; i < projects.length; i++) {
            const fEl = folderRefs.current[i];
            const pEl = panelRefs.current[i];
            if (fEl) fEl.style.transform = '';
            if (pEl) pEl.style.filter = '';
          }
        }
        return;
      }

      const tops = projects.map((_, i) => folderRefs.current[i]?.getBoundingClientRect().top ?? 0);
      const sig = tops.map((t) => Math.round(t)).join(',');
      if (sig === lastSig) return;
      lastSig = sig;

      let under = -1;
      for (let i = 0; i < projects.length - 1; i++) {
        if (tops[i + 1] - tops[i] < 220) under = i;
      }
      setCoveredTo(under);

      for (let i = 0; i < projects.length; i++) {
        const stickyTopI = 84 + i * 46;
        let coveredCount = 0;
        for (let j = i + 1; j < projects.length; j++) {
          const stickyTopJ = 84 + j * 46;
          // Folder j starts sliding over folder i once j approaches its sticky rest position
          if (tops[j] <= stickyTopJ + 120 && tops[i] <= stickyTopI + 4) {
            coveredCount += 1;
          }
        }
        const { scale, brightness } = computeFolderCoverScale(coveredCount);
        const fEl = folderRefs.current[i];
        const pEl = panelRefs.current[i];
        if (fEl) {
          fEl.style.transform = scale < 1 ? `scale(${scale})` : '';
        }
        if (pEl) {
          pEl.style.filter = brightness < 1 ? `brightness(${brightness})` : '';
        }
      }
    });

    return unregister;
  }, []);

  // Per-folder photo & tape entry reveal
  useEffect(() => {
    if (isReducedMotion()) {
      const all: Record<number, boolean> = {};
      projects.forEach((_, idx) => {
        all[idx] = true;
      });
      setEnteredMap(all);
      return;
    }

    const cleanups = projects.map((_, idx) =>
      observeOnce(
        folderRefs.current[idx],
        () => setEnteredMap((prev) => (prev[idx] ? prev : { ...prev, [idx]: true })),
        { threshold: 0.16, rootMargin: '0px 0px -30px 0px' }
      )
    );
    return () => cleanups.forEach((fn) => fn());
  }, []);

  return (
    <section
      id="projects"
      className="sec relative mx-auto max-w-[1360px] px-[4vw] pt-[110px] pb-[90px]"
    >
      {/* Section Header */}
      <div className="mb-16 flex flex-wrap items-end justify-between gap-x-4 gap-y-10">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <SplitTitle
            text="PROJECTS"
            className="h font-wide font-black uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
            style={{ fontSize: 'clamp(44px, 6.2vw, 92px)' }}
          />
          <span
            className="-rotate-3 font-hand text-[26px] font-bold leading-none md:text-[32px]"
            style={{ color: 'var(--accent)' }}
          >
            things I&apos;ve built ✦
          </span>
        </div>
        <ShowreelCard onOpen={onOpenReel} />
      </div>

      {/* Stacked Sticky Folders */}
      <div className="relative pt-10">
        {projects.map((project, index) => {
          const folderNum = String(index + 1).padStart(2, '0');
          const topOffset = 84 + index * 46;
          const tabLeft = index * 170;
          const aspectRatio = getAspectRatio(project.image_ratio);
          const isEntered = Boolean(enteredMap[index]);

          const folderStyle: CSSProperties = {
            top: `${topOffset}px`,
            zIndex: index + 1,
            ['--bg' as string]: project.background,
            ['--fg' as string]: project.text_color,
            ['--hl' as string]: project.highlight,
          };

          return (
            <article
              key={project.title}
              ref={(el) => {
                folderRefs.current[index] = el;
              }}
              id={project.show_products ? 'products' : undefined}
              style={folderStyle}
              className="folder relative"
            >
              {/* Slanted Folder Tab */}
              <div
                style={{ left: `${tabLeft}px` }}
                className="folder-tab"
              >
                <span style={{ color: 'var(--hl)' }} aria-hidden="true">
                  ✦
                </span>
                <span>PROJECT {folderNum}</span>
              </div>

              {/* Folder Panel */}
              <div
                ref={(el) => {
                  panelRefs.current[index] = el;
                }}
                className="folder-panel"
              >
                {/* LEFT COLUMN: Meta, Title, Tagline, Bullets, Link */}
                <div className="folder-text flex min-w-0 flex-col items-start">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] opacity-85">
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: 'var(--hl)' }}
                        className="inline-block h-2 w-2 rounded-full"
                      />
                      {project.period}
                    </span>
                    <span>{project.role}</span>
                  </div>

                  <h3
                    className="mt-4 max-w-full break-words font-wide font-black leading-[0.98] tracking-[-0.03em] text-balance"
                    style={{ fontSize: 'clamp(28px, 3.9vw, 58px)' }}
                  >
                    {project.title}
                  </h3>

                  <p className="mt-4 max-w-[46ch] text-[16px] leading-[1.58] opacity-92">
                    {project.tagline}
                  </p>

                  <ul className="mt-6 space-y-2.5 text-[14.5px] leading-[1.55]">
                    {project.points.slice(0, 3).map((pt) => (
                      <li key={pt.bold} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          style={{ color: 'var(--hl)' }}
                          className="mt-0.5 shrink-0 text-[13px] leading-tight"
                        >
                          ✦
                        </span>
                        <span>
                          <strong className="font-bold">{pt.bold}</strong>{' '}
                          <span className="opacity-90">{pt.text}</span>
                        </span>
                      </li>
                    ))}
                  </ul>

                  {project.link_url && (
                    <a
                      href={project.link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-link relative mt-8 inline-flex items-center gap-2 border-b-2 border-current pb-1 font-mono text-[12px] font-bold uppercase tracking-[0.14em] transition-opacity duration-150 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
                    >
                      <span>{project.link_label || 'View project'}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>

                {/* RIGHT COLUMN: Taped Photo, Taped Empty Sheet, or Products Price Tickets */}
                <div className="folder-media flex flex-col items-center justify-center">
                  {project.show_products ? (
                    <div className="grid w-full grid-cols-2 gap-4">
                      {products.map((item) => (
                        <div
                          key={item.name}
                          style={{
                            boxShadow: `3px 3px 0 ${item.color || 'var(--hl)'}`,
                          }}
                          className="border-2 border-[#111111] bg-white p-4 text-[#111111]"
                        >
                          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#52514C]">
                            {item.kind}
                          </div>
                          <div className="mt-1.5 text-[15px] font-bold leading-snug">
                            {item.name}
                          </div>
                          <div
                            className="mt-2 font-hand text-[24px] font-bold leading-none"
                            style={{ color: item.color || '#111111' }}
                          >
                            {item.price}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                    <button
                      type="button"
                      ref={(el) => {
                        photoRefs.current[index] = el;
                      }}
                      onClick={(e) => onOpenProject(project, e.currentTarget)}
                      aria-label={`Open the case study of ${project.title}`}
                      style={
                        {
                          '--tilt': `${project.tilt}deg`,
                          transform: `rotate(${project.tilt}deg)`,
                        } as CSSProperties
                      }
                      className={`shot-frame shot block w-full cursor-pointer p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-white${isEntered ? ' is-in' : ''}`}
                    >
                      {/* Two translucent tape strips crossing top corners at ±38deg */}
                      <span
                        aria-hidden="true"
                        data-sticker="true"
                        style={
                          {
                            '--sticker-rot': '-38deg',
                            '--sticker-delay': '180ms',
                          } as CSSProperties
                        }
                        className={`tape-strip tape-left${isEntered ? ' is-in' : ''}`}
                      />
                      <span
                        aria-hidden="true"
                        data-sticker="true"
                        style={
                          {
                            '--sticker-rot': '38deg',
                            '--sticker-delay': '240ms',
                          } as CSSProperties
                        }
                        className={`tape-strip tape-right${isEntered ? ' is-in' : ''}`}
                      />

                      <div style={{ aspectRatio }} className="w-full overflow-hidden bg-[#E9E7E0]">
                        <ProjectFilm
                          src={project.film}
                          poster={project.poster}
                          covered={index <= coveredTo}
                          label={`Short film of ${project.title} in use, with sample data`}
                        />
                      </div>
                    </button>
                    <div className="shot-bar">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project, photoRefs.current[index])}
                        className="shot-open"
                      >
                        Read the case study
                        <span aria-hidden="true">→</span>
                      </button>
                      <button type="button" onClick={toggleFilms} className="shot-pause">
                        {filmsPaused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                        {filmsPaused ? 'Play videos' : 'Pause videos'}
                      </button>
                    </div>
                    </>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
