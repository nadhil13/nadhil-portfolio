import type { CSSProperties } from 'react';
import { products, projects, type ProjectItem } from '../lib/portfolioData';
import { SafeImage } from './SafeImage';

interface ProjectsSectionProps {
  onOpenProject: (project: ProjectItem) => void;
}

function getAspectRatio(ratio: string): string {
  if (ratio === '4:3') return '4 / 3';
  if (ratio === 'square') return '1 / 1';
  return '16 / 10.5';
}

export function ProjectsSection({ onOpenProject }: ProjectsSectionProps) {
  return (
    <section
      id="projects"
      className="sec relative mx-auto max-w-[1360px] px-[4vw] pt-[110px] pb-[90px]"
    >
      {/* Section Header */}
      <div className="mb-16 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <h2
            className="h font-wide font-black uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
            style={{ fontSize: 'clamp(44px, 6.2vw, 92px)' }}
          >
            PROJECTS
          </h2>
          <span
            className="-rotate-3 font-hand text-[26px] font-bold leading-none md:text-[32px]"
            style={{ color: 'var(--accent)' }}
          >
            things I&apos;ve built ✦
          </span>
        </div>
      </div>

      {/* Stacked Sticky Folders */}
      <div className="relative pt-10">
        {projects.map((project, index) => {
          const folderNum = String(index + 1).padStart(2, '0');
          const topOffset = 84 + index * 46;
          const tabLeft = index * 170;
          const aspectRatio = getAspectRatio(project.image_ratio);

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
              <div className="folder-panel">
                {/* LEFT COLUMN: Meta, Title, Tagline, Bullets, Link */}
                <div className="flex min-w-0 flex-col items-start">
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
                      className="mt-8 inline-flex items-center gap-2 border-b-2 border-current pb-1 font-mono text-[12px] font-bold uppercase tracking-[0.14em] transition-opacity duration-150 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
                    >
                      <span>{project.link_label || 'View project'}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>

                {/* RIGHT COLUMN: Taped Photo, Taped Empty Sheet, or Products Price Tickets */}
                <div className="folder-media flex items-center justify-center">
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
                    <button
                      type="button"
                      onClick={() => onOpenProject(project)}
                      aria-label={`Open full preview of ${project.title}`}
                      style={{
                        transform: `rotate(${project.tilt}deg)`,
                      }}
                      className="shot-frame shot block w-full cursor-pointer p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-white"
                    >
                      {/* Two translucent tape strips crossing top corners at ±38deg */}
                      <span aria-hidden="true" className="tape-strip tape-left" />
                      <span aria-hidden="true" className="tape-strip tape-right" />

                      {project.image ? (
                        <div
                          style={{ aspectRatio }}
                          className="w-full overflow-hidden bg-[#E9E7E0]"
                        >
                          <SafeImage
                            src={project.image}
                            alt={project.image_alt || project.title}
                            fallbackLabel={project.title}
                            fallbackBg="#FFFFFF"
                            style={{ objectPosition: project.image_focus || '50% 50%' }}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          style={{ aspectRatio }}
                          className="paper-grid flex w-full items-center justify-center bg-white p-8 text-center text-[#111111]"
                        >
                          <span className="font-wide text-[28px] font-black uppercase leading-tight tracking-[-0.02em] md:text-[36px]">
                            {project.title}
                          </span>
                        </div>
                      )}
                    </button>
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
