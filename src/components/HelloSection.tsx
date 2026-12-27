import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { getUniqueTools, profile, toolColors, toolLetters, toolLogos } from '../lib/portfolioData';
import { computeWordOpacity } from '../lib/motion';
import { observeOnce, registerMotionTask } from '../lib/motionLoop';
import { SplitTitle } from './SplitTitle';

export function HelloSection() {
  const uniqueTools = useMemo(() => getUniqueTools(), []);
  const introWords = useMemo(() => profile.intro_1.split(/\s+/).filter(Boolean), []);
  const sectionRef = useRef<HTMLElement | null>(null);
  const portraitWrapRef = useRef<HTMLElement | null>(null);
  const sigContainerRef = useRef<HTMLDivElement | null>(null);
  const sigTextRef = useRef<HTMLSpanElement | null>(null);
  const introRef = useRef<HTMLParagraphElement | null>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tagsRef = useRef<HTMLDivElement | null>(null);
  const inViewRef = useRef<boolean>(false);

  const [inView, setInView] = useState(false);
  const [bubbleTick, setBubbleTick] = useState(0);
  const [showBubble, setShowBubble] = useState(false);
  const [tagsEntered, setTagsEntered] = useState(false);
  const hasAutoPoppedRef = useRef(false);
  const bubbleTimerRef = useRef<number | null>(null);
  const [sigCompact, setSigCompact] = useState(false);

  const popBubble = () => {
    setBubbleTick((prev) => prev + 1);
    setShowBubble(true);
    if (bubbleTimerRef.current) {
      window.clearTimeout(bubbleTimerRef.current);
    }
    bubbleTimerRef.current = window.setTimeout(() => {
      setShowBubble(false);
    }, 2650);
  };

  // Trigger speech bubble the first time the portrait is 45% visible
  useEffect(() => {
    const el = portraitWrapRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !hasAutoPoppedRef.current) {
            hasAutoPoppedRef.current = true;
            popBubble();
            io.disconnect();
          }
        }
      },
      { threshold: 0.45 }
    );

    io.observe(el);
    return () => {
      io.disconnect();
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  // Shrink handwritten signature from 30px to 24px if it overflows its row
  useEffect(() => {
    const checkFit = () => {
      const container = sigContainerRef.current;
      const text = sigTextRef.current;
      if (!container || !text) return;
      // Reserve ~42px for the curved arrow SVG + gap
      const available = container.clientWidth - 42;
      // Always compare the width the text WOULD have at 30px. Comparing the current width
      // made the size flip 30px <-> 24px forever and the whole page jump on some screens.
      const currentSize = parseFloat(getComputedStyle(text).fontSize) || 30;
      const widthAtFullSize = (text.offsetWidth * 30) / currentSize;
      setSigCompact(available > 0 && widthAtFullSize > available);
    };
    checkFit();
    let lastW = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      checkFit();
    };
    const ro = new ResizeObserver(checkFit);
    if (sigContainerRef.current) ro.observe(sigContainerRef.current);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Pause portrait/shadow/signature animations and word-lighting task off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      inViewRef.current = true;
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        inViewRef.current = visible;
        setInView(visible);
      },
      { threshold: 0.01, rootMargin: '80px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Item 6: Scroll-lit word-by-word reveal for intro_1 (all screens)
  useEffect(() => {
    const para = introRef.current;
    if (!para) return;
    let lastSig = '';

    const unregister = registerMotionTask((frame) => {
      const total = introWords.length;
      if (frame.reduced) {
        if (lastSig !== 'full') {
          lastSig = 'full';
          for (let i = 0; i < total; i++) {
            const el = wordRefs.current[i];
            if (el) el.style.opacity = '1';
          }
        }
        return;
      }

      if (!inViewRef.current || document.hidden) return;

      const rect = para.getBoundingClientRect();
      const sig = `${Math.round(rect.top)}:${frame.viewportH}`;
      if (sig === lastSig) return;
      lastSig = sig;

      for (let i = 0; i < total; i++) {
        const el = wordRefs.current[i];
        if (!el) continue;
        const op = computeWordOpacity(i, total, rect.top, frame.viewportH);
        el.style.opacity = op.toFixed(3);
      }
    });

    return unregister;
  }, [introWords]);

  // Item 7: Tag rows sticker pop-in reveal
  useEffect(() => {
    return observeOnce(tagsRef.current, () => setTagsEntered(true), {
      threshold: 0.15,
      rootMargin: '0px 0px -20px 0px',
    });
  }, []);

  const tagRows = [
    { label: 'Community', items: profile.community },
    { label: 'Certified', items: profile.certified },
    { label: 'Languages', items: profile.languages },
  ];

  return (
    <section
      ref={sectionRef}
      id="hello"
      data-hello-paused={inView ? 'false' : 'true'}
      className={`sec relative mx-auto max-w-[1360px] px-[4vw] pt-[110px] pb-[90px]${inView ? '' : ' hello-paused'}`}
    >
      {/* Alias anchor for header #about link */}
      <span id="about" className="absolute -top-20 left-0" aria-hidden="true" />

      <div className="hello-grid">
        {/* COLUMN 1 — PORTRAIT */}
        <figure
          ref={portraitWrapRef}
          className="relative flex flex-col items-center justify-center self-center"
        >
          {/* Speech bubble */}
          {showBubble && (
            <div
              key={bubbleTick}
              role="status"
              aria-live="polite"
              className="speech-bubble-pop pointer-events-none absolute -top-2 right-0 z-20 rounded-2xl border-2 border-[#111111] bg-white px-3.5 py-2 font-hand text-[22px] font-bold leading-none text-[#111111] shadow-[4px_4px_0_var(--accent)] md:-right-4"
            >
              hi there! 👋
              <span
                aria-hidden="true"
                className="absolute -bottom-[9px] left-5 h-3.5 w-3.5 rotate-45 border-r-2 border-b-2 border-[#111111] bg-white"
              />
            </div>
          )}

          <button
            type="button"
            onClick={popBubble}
            aria-label={`Say hello to ${profile.nickname}`}
            className="group relative flex w-[74%] max-w-[290px] cursor-pointer flex-col items-center border-0 bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] md:w-full md:max-w-[300px]"
          >
            <img
              src={profile.photo}
              alt={profile.full_name}
              loading="lazy"
              decoding="async"
              className="portrait-sticker portrait-float-anim block h-auto w-full select-none"
            />
            {/* Synced elliptical floor shadow */}
            <span
              aria-hidden="true"
              className="portrait-shadow-anim mt-1 block h-4 w-[70%] rounded-full bg-[#111111]/16 blur-[6px]"
            />
          </button>

          <figcaption className="mt-4 -rotate-3 font-hand text-[20px] font-semibold text-[#52514C]">
            psst… click me 👋
          </figcaption>
        </figure>

        {/* COLUMN 2 — HELLO + SIGNATURE + INTRO + EDUCATION */}
        <div className="min-w-0">
          <SplitTitle
            text="HELLO"
            className="h font-wide font-black leading-[0.9] tracking-[-0.03em] text-[#111111] uppercase"
            style={{ fontSize: 'clamp(56px, 6.4vw, 96px)' }}
          />

          {/* Curved arrow + self-writing signature */}
          <div
            ref={sigContainerRef}
            className="mt-3 flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2.5"
          >
            {/* Arrow points UP on mobile, LEFT on desktop (vertically flipped) */}
            <svg
              width="34"
              height="24"
              viewBox="0 0 38 26"
              fill="none"
              aria-hidden="true"
              className="shrink-0 rotate-90 text-[#111111]/80 sm:rotate-0 sm:-scale-y-100"
            >
              <path
                d="M35 4C28 16 17 20 5 18"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M11 12L4 18L10 24"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <span
              ref={sigTextRef}
              className={`signature-write-anim inline-block origin-left -rotate-4 whitespace-nowrap font-hand font-bold leading-tight text-[#111111] ${
                sigCompact ? 'text-[24px]' : 'text-[30px]'
              }`}
            >
              {profile.full_name}
            </span>
          </div>

          <p className="hello-greeting mt-6 text-[16px] font-bold leading-snug text-[#111111] md:text-[17px]">
            {profile.greeting}
          </p>
          <p
            ref={introRef}
            className="mt-3 text-[14px] leading-[1.68] text-[#52514C]"
          >
            {introWords.map((word, idx) => (
              <span
                key={`${idx}-${word}`}
                ref={(el) => {
                  wordRefs.current[idx] = el;
                }}
                className="hello-word"
              >
                {word}
                {idx < introWords.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>
          <p className="hello-more mt-3 text-[14px] leading-[1.68] text-[#52514C]">{profile.intro_2}</p>

          {/* Education */}
          <div className="mt-9">
            <h3 className="font-wide text-[13px] font-black tracking-[0.06em] text-[#111111] uppercase">
              Education
            </h3>
            <div className="mt-3">
              {profile.education.map((edu) => (
                <div
                  key={edu.school}
                  className="mini border-t-[1.5px] border-[#111111] py-3.5"
                >
                  <div className="text-[14.5px] font-bold text-[#111111]">{edu.degree}</div>
                  <div className="mt-0.5 text-[12.5px] text-[#52514C]">
                    {edu.school} · {edu.period}
                    {edu.note ? ` · ${edu.note}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* COLUMN 3 — SKILLS TILE GRID + EXPERIENCE */}
        <div className="hello-col-3 min-w-0">
          <div>
            <h3 className="font-wide text-[13px] font-black tracking-[0.06em] text-[#111111] uppercase">
              Skills
            </h3>

            <div className="mt-3.5 grid grid-cols-5 gap-2.5 max-w-[280px]">
              {uniqueTools.map((tool) => {
                const bg = toolColors[tool] ?? '#111111';
                const logo = toolLogos[tool];
                return (
                  <div
                    key={tool}
                    title={tool}
                    style={{ backgroundColor: bg }}
                    className="tool-tile flex h-[46px] w-[46px] items-center justify-center rounded-[10px] shadow-[0_4px_10px_rgba(0,0,0,0.08)] transition-transform duration-150 hover:-translate-y-1 hover:-rotate-4"
                  >
                    {logo ? (
                      <img
                        src={logo}
                        alt={tool}
                        loading="lazy"
                        decoding="async"
                        width={24}
                        height={24}
                        className="h-[52%] w-[52%] object-contain brightness-0 invert"
                      />
                    ) : (
                      <span className="font-wide text-[11px] font-black tracking-tight text-white">
                        {toolLetters[tool] ?? tool.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="mt-3.5 text-[12.5px] leading-relaxed text-[#52514C]">
              {uniqueTools.join(' · ')}
            </p>

            <a
              href="#skills"
              className="mt-2 inline-block text-[12.5px] font-bold text-[#111111] underline underline-offset-4 transition-colors hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
            >
              see all skills ↓
            </a>
          </div>

          <div className="mt-9">
            <h3 className="font-wide text-[13px] font-black tracking-[0.06em] text-[#111111] uppercase">
              Experience
            </h3>
            <div className="mt-3">
              {profile.experience.map((exp) => (
                <div
                  key={`${exp.period}-${exp.position}`}
                  className="mini border-t-[1.5px] border-[#111111] py-3"
                >
                  <div className="font-mono text-[11.5px] font-semibold text-[#111111]/70 tabular-nums">
                    {exp.period}
                  </div>
                  <div className="mt-0.5 text-[14px] font-bold text-[#111111]">
                    {exp.url ? (
                      <a
                        href={exp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-[#111111]/40 underline-offset-2 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                      >
                        {exp.position} ↗
                      </a>
                    ) : (
                      exp.position
                    )}
                  </div>
                  <div className="mt-0.5 text-[12.5px] leading-snug text-[#52514C]">
                    {exp.organization} — {exp.summary}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BELOW THE GRID: dashed rule + alternately rotated white sticker tags */}
      <div
        ref={tagsRef}
        className="mt-14 space-y-5 border-t border-dashed border-[#111111]/30 pt-9"
      >
        {tagRows.map((row, rowIdx) => (
          <div
            key={row.label}
            className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-6"
          >
            <div className="w-[120px] shrink-0 pt-1.5 font-wide text-[13px] font-black tracking-[0.04em] text-[#111111] uppercase">
              {row.label}
            </div>
            <div className="flex flex-wrap gap-2.5">
              {row.items.map((item, idx) => {
                const rot = (rowIdx + idx) % 2 === 0 ? '-1.5deg' : '1deg';
                const delay = Math.min(idx, 7) * 40;
                return (
                  <span
                    key={item}
                    data-sticker="true"
                    style={
                      {
                        '--sticker-rot': rot,
                        '--sticker-delay': `${delay}ms`,
                      } as CSSProperties
                    }
                    className={`sticker-hover-reset inline-block border border-[#111111]/12 bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#111111] shadow-[0_4px_12px_rgba(0,0,0,0.06)]${tagsEntered ? ' is-in' : ''}`}
                  >
                    {item}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
