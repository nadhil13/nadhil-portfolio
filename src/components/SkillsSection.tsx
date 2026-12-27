import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { skillSections, toolColors, toolLetters, toolLogos } from '../lib/portfolioData';
import { isReducedMotion, observeOnce } from '../lib/motionLoop';
import { SplitTitle } from './SplitTitle';

const SHEET_ROTATIONS = ['-1deg', '1.2deg', '0.8deg', '-1deg', '-0.35deg'];
const TAPE_ROTATIONS = ['-2deg', '1.8deg', '-1.4deg', '2.2deg', '-1deg'];

export function SkillsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const sheetRefs = useRef<(HTMLElement | null)[]>([]);
  const [inView, setInView] = useState(false);
  const [enteredSheets, setEnteredSheets] = useState<Record<number, boolean>>({});

  // Item 10: Pause walking crew animations when section is off-screen (all viewports)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.01, rootMargin: '80px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (isReducedMotion()) {
      const all: Record<number, boolean> = {};
      skillSections.forEach((_, i) => {
        all[i] = true;
      });
      setEnteredSheets(all);
      return;
    }
    const cleanups = skillSections.map((_, idx) =>
      observeOnce(
        sheetRefs.current[idx],
        () => setEnteredSheets((prev) => (prev[idx] ? prev : { ...prev, [idx]: true })),
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      )
    );
    return () => cleanups.forEach((fn) => fn());
  }, []);

  return (
    <section
      ref={sectionRef}
      id="skills"
      data-crew-paused={inView ? 'false' : 'true'}
      className={`sec relative mx-auto max-w-[1360px] px-[4vw] pt-[110px] pb-[90px]${inView ? '' : ' skills-paused'}`}
    >
      {/* Hidden SVG filter for fuzzy crew sticker outline */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="pointer-events-none absolute"
      >
        <defs>
          <filter
            id="crew-fuzzy"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="1.4"
              numOctaves="2"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="4.5"
            />
          </filter>
        </defs>
      </svg>

      {/* Section Header */}
      <div className="mb-14 flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <SplitTitle
          text="SKILLS"
          className="h font-wide font-black uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
          style={{ fontSize: 'clamp(44px, 6.2vw, 92px)' }}
        />
        <span
          className="-rotate-3 font-hand text-[26px] font-bold leading-none md:text-[32px]"
          style={{ color: 'var(--accent)' }}
        >
          many hats, one person ✦
        </span>
      </div>

      {/* Paper Sheets Grid */}
      <div className="skills-grid">
        {skillSections.map((section, sheetIdx) => {
          const sheetNum = String(sheetIdx + 1).padStart(2, '0');
          const rotation = SHEET_ROTATIONS[sheetIdx] ?? '0deg';
          const tapeRotation = TAPE_ROTATIONS[sheetIdx] ?? '0deg';
          const isWide = Boolean(section.wide);
          const isSheetIn = Boolean(enteredSheets[sheetIdx]);

          return (
            <article
              key={section.role}
              ref={(el) => {
                sheetRefs.current[sheetIdx] = el;
              }}
              className={`skill-sheet${isWide ? ' skill-sheet-wide' : ''}${isSheetIn ? ' is-in' : ''}`}
              style={{ transform: `rotate(${rotation})` }}
            >
              {/* Centered top tape strip */}
              <span
                aria-hidden="true"
                data-sticker="true"
                className={`pointer-events-none absolute -top-3 left-1/2 z-10 h-[26px] w-[108px] shadow-[0_2px_6px_rgba(0,0,0,0.12)]${isSheetIn ? ' is-in' : ''}`}
                style={
                  {
                    backgroundColor: 'rgba(225, 222, 214, 0.84)',
                    '--sticker-tx': '-50%',
                    '--sticker-rot': tapeRotation,
                    '--sticker-delay': '80ms',
                  } as CSSProperties
                }
              />

              {/* Sheet Head */}
              <header className="flex items-baseline justify-between gap-4 border-b-[3px] border-[#111111] pb-3.5">
                <h3
                  className="wide font-wide font-black leading-[1.08] tracking-[-0.025em] text-[#111111]"
                  style={{ fontSize: 'clamp(20px, 2.2vw, 30px)' }}
                >
                  {section.role}
                </h3>
                <span
                  className="shrink-0 font-hand text-[32px] font-bold leading-none md:text-[36px]"
                  style={{ color: 'var(--accent)' }}
                >
                  {sheetNum}
                </span>
              </header>

              {/* Wide Sheet: Courses & Certifications */}
              {isWide && section.groups ? (
                <div className="mt-7 grid grid-cols-1 gap-8 md:grid-cols-3">
                  {section.groups.map((group) => (
                    <div key={group.name}>
                      <h4 className="mb-3.5 font-mono text-[12px] font-bold uppercase tracking-[0.14em] text-[#111111]">
                        {group.name}
                      </h4>
                      <ul className="space-y-2.5">
                        {group.items.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 text-[14px] leading-[1.45] text-[#111111]/84"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-[1px] shrink-0 text-[12px] font-bold"
                              style={{ color: 'var(--accent)' }}
                            >
                              ✦
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-6 space-y-7">
                  {/* Walking Crew Toolkit */}
                  {section.toolkit && section.toolkit.length > 0 && (
                    <div>
                      <h4 className="mb-4 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#52514C]">
                        MY CREW <span style={{ color: 'var(--accent)' }}>✦</span>
                      </h4>
                      <div className="flex flex-wrap items-start gap-x-2.5 gap-y-4 pb-2">
                        {section.toolkit.map((tool, toolIdx) => {
                          const logo = toolLogos[tool];
                          const color = toolColors[tool] ?? '#111111';
                          const fallbackLetters =
                            toolLetters[tool] ?? tool.slice(0, 2).toUpperCase();
                          const delay = `${-(toolIdx % 7) * 0.13}s`;

                          return (
                            <div
                              key={tool}
                              className="crew-item"
                              style={
                                {
                                  '--crew-color': color,
                                  '--crew-delay': delay,
                                  '--crew-enter-delay': `${Math.min(toolIdx, 7) * 60}ms`,
                                } as CSSProperties
                              }
                            >
                              <div className="crew-body">
                                <div className="crew-tile">
                                  {logo ? (
                                    <img
                                      src={logo}
                                      alt=""
                                      aria-hidden="true"
                                      loading="lazy"
                                      decoding="async"
                                      width={25}
                                      height={25}
                                      className="h-[54%] w-[54%] object-contain brightness-0 invert"
                                    />
                                  ) : (
                                    <span
                                      aria-hidden="true"
                                      className="font-wide text-[13px] font-black leading-none tracking-[-0.03em] text-white"
                                    >
                                      {fallbackLetters}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <svg
                                viewBox="0 0 30 18"
                                aria-hidden="true"
                                className="crew-legs"
                                fill="none"
                                stroke={color}
                                strokeWidth="3.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <g className="crew-pose-a">
                                  <path d="M10 1 L5 9 L9 16" />
                                  <path d="M20 1 L25 9 L21 16" />
                                </g>
                                <g className="crew-pose-b">
                                  <path d="M10 1 L10 16" />
                                  <path d="M20 1 L20 16" />
                                </g>
                              </svg>

                              <span className="mt-1.5 text-center text-[10px] font-bold leading-[1.15] text-[#52514C]">
                                {tool}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Hard Skills Numbered List */}
                  {section.hard_skills && section.hard_skills.length > 0 && (
                    <div className="border-t border-[#111111]/12 pt-5">
                      <ol className="space-y-3">
                        {section.hard_skills.map((skill, idx) => (
                          <li
                            key={skill.title}
                            className="flex items-baseline gap-3 text-[14px] leading-[1.45]"
                          >
                            <span
                              className="shrink-0 font-mono text-[11px] font-bold tabular-nums"
                              style={{ color: 'color-mix(in srgb, var(--accent) 62%, #111111)' }}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <p className="text-[#111111]/82">
                              <strong className="font-bold text-[#111111]">
                                {skill.title}
                              </strong>{' '}
                              — {skill.detail}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* Soft Skills Chips */}
                  {section.soft_skills && section.soft_skills.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {section.soft_skills.map((chip, chipIdx) => (
                        <span
                          key={chip}
                          title={chip}
                          data-sticker="true"
                          style={
                            {
                              '--sticker-rot': chipIdx % 2 === 0 ? '-1.2deg' : '0deg',
                              '--sticker-delay': `${Math.min(chipIdx, 7) * 40}ms`,
                            } as CSSProperties
                          }
                          className={`soft-chip sticker-hover-reset${isSheetIn ? ' is-in' : ''}`}
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
