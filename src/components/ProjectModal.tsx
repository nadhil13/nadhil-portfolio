import { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { ProjectItem } from '../lib/portfolioData';
import { SafeImage } from './SafeImage';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const isLightText = project.text_color.toUpperCase() !== '#111111';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm md:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: project.background,
          color: project.text_color,
        }}
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close project details"
          style={{
            backgroundColor: isLightText ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,17,0.1)',
            color: project.text_color,
          }}
          className="absolute top-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-2 pr-12 text-xs font-medium opacity-80">
            <span className="font-mono tabular-nums">{project.period}</span>
            <span aria-hidden="true">·</span>
            <span>{project.role}</span>
          </div>

          <h3
            id="project-modal-title"
            className="mt-2 font-display text-3xl font-extrabold tracking-tight md:text-4xl"
          >
            {project.title}
          </h3>

          <p className="mt-3 max-w-2xl text-base leading-relaxed opacity-92">{project.tagline}</p>

          <div className="mt-6 overflow-hidden rounded-xl bg-black/15">
            <SafeImage
              src={project.image}
              alt={project.image_alt}
              fallbackLabel={project.title}
              fallbackBg={project.background}
              className="max-h-[420px] w-full object-cover"
            />
          </div>

          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {project.points.map((pt) => (
              <li
                key={pt.bold}
                style={{
                  backgroundColor: isLightText ? 'rgba(255,255,255,0.1)' : 'rgba(17,17,17,0.06)',
                  borderLeft: `3px solid ${project.highlight}`,
                }}
                className="rounded-xl p-4 text-sm leading-relaxed"
              >
                <strong style={{ color: project.text_color }} className="block font-semibold">
                  {pt.bold}
                </strong>
                <span className="mt-1 block opacity-90">{pt.text}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            {project.link_url && (
              <a
                href={project.link_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: isLightText ? '#FFFFFF' : '#111111',
                  color: isLightText ? '#111111' : '#F1F0EC',
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
              >
                View on GitHub
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center px-3 py-2 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
