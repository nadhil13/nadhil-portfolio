import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { profile, services } from '../lib/portfolioData';
import { isHoverDevice, isMobileViewport, isReducedMotion, observeOnce } from '../lib/motionLoop';
import { SafeImage } from './SafeImage';
import { SplitTitle } from './SplitTitle';

function getWrappedDistance(index: number, current: number, total: number): number {
  let d = index - current;
  if (d > total / 2) d -= total;
  if (d <= -total / 2) d += total;
  return d;
}

export function ServicesSection() {
  const total = services.length;
  const [current, setCurrent] = useState(0);
  const [viewportW, setViewportW] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [fanned, setFanned] = useState(() =>
    typeof window !== 'undefined' ? isReducedMotion() : false
  );
  const [fanAnimActive, setFanAnimActive] = useState(false);

  const matRef = useRef<HTMLDivElement | null>(null);
  const fanTimerRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const tiltRafRef = useRef<number | null>(null);

  useEffect(() => {
    let lastW = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      setViewportW(window.innerWidth);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (tiltRafRef.current !== null) {
        cancelAnimationFrame(tiltRafRef.current);
        tiltRafRef.current = null;
      }
    };
  }, []);

  // Item 9: Start as a single pile until mat enters, then fan out (.8s var(--ease-pop))
  useEffect(() => {
    if (isReducedMotion()) {
      setFanned(true);
      return;
    }
    const cleanup = observeOnce(
      matRef.current,
      () => {
        setFanAnimActive(true);
        setFanned(true);
        fanTimerRef.current = window.setTimeout(() => {
          setFanAnimActive(false);
        }, 850);
      },
      { threshold: 0.22 }
    );
    return () => {
      cleanup();
      if (fanTimerRef.current !== null) window.clearTimeout(fanTimerRef.current);
    };
  }, []);

  const isNarrow = viewportW <= 900;

  const goPrev = () => setCurrent((prev) => (prev - 1 + total) % total);
  const goNext = () => setCurrent((prev) => (prev + 1) % total);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;
    if (startX === null || endX === null) return;
    const dx = endX - startX;
    if (Math.abs(dx) > 40) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  return (
    <section
      id="services"
      className="sec relative mx-auto max-w-[1360px] px-[4vw] pt-[110px] pb-[90px]"
    >
      {/* Section header */}
      <div className="mb-10 flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <SplitTitle
          text="WORK WITH ME"
          className="h font-wide font-black uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
          style={{ fontSize: 'clamp(40px, 5.8vw, 86px)' }}
        />
        <span
          className="-rotate-3 font-hand text-[26px] font-bold leading-none md:text-[32px]"
          style={{ color: 'var(--accent)' }}
        >
          pick what you need ✦
        </span>
      </div>

      {/* Green cutting mat */}
      <div
        ref={matRef}
        data-fanned={fanned ? 'true' : 'false'}
        className="cutting-mat touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div aria-hidden="true" className="cutting-mat-inner-border" />

        {/* Two white Caveat notes (hidden <=900px) */}
        <span className="mat-note top-10 right-12 rotate-2">
          ↙ tap a card to bring it front
        </span>
        <span className="mat-note bottom-10 left-12 -rotate-2">
          four ways I can help your team ↘
        </span>

        {/* Fanned cards stage */}
        <div className="relative h-[500px] w-full">
          {services.map((service, i) => {
            const d = getWrappedDistance(i, current, total);
            const absD = Math.abs(d);
            const isFront = d === 0;
            const num = String(i + 1).padStart(2, '0');

            const x = fanned ? d * (isNarrow ? Math.min(70, viewportW * 0.16) : 190) : 0;
            const y = fanned ? absD * (isNarrow ? 18 : 26) : absD * 3;
            const rot = fanned ? d * (isNarrow ? 6 : 8) : d * 1.5;
            const scale = fanned
              ? isFront
                ? 1
                : Math.max(0.6, 0.88 - (absD - 1) * 0.06)
              : isFront
                ? 0.96
                : 0.92;
            const zIndex = 10 - absD;

            const transformStr = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${scale})`;

            return (
              <article
                key={service.title}
                data-card-index={i}
                data-front={isFront ? 'true' : 'false'}
                data-distance={d}
                data-fan-anim={fanAnimActive ? 'true' : 'false'}
                role={isFront ? undefined : 'button'}
                tabIndex={isFront ? -1 : 0}
                aria-label={isFront ? undefined : `Bring ${service.title} card to front`}
                onClick={() => {
                  if (!isFront) {
                    setCurrent(i);
                  }
                }}
                onPointerMove={(e) => {
                  if (!isFront || !fanned || isReducedMotion() || isMobileViewport() || !isHoverDevice()) {
                    return;
                  }
                  const el = e.currentTarget;
                  const rect = el.getBoundingClientRect();
                  const px = (e.clientX - rect.left) / rect.width;
                  const py = (e.clientY - rect.top) / rect.height;
                  const ry = (px - 0.5) * 10;
                  const rx = -(py - 0.5) * 10;
                  if (tiltRafRef.current !== null) cancelAnimationFrame(tiltRafRef.current);
                  tiltRafRef.current = requestAnimationFrame(() => {
                    tiltRafRef.current = null;
                    el.dataset.tilting = 'true';
                    el.style.transform = `translate(-50%, -50%) perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1)`;
                  });
                }}
                onPointerLeave={(e) => {
                  if (tiltRafRef.current !== null) {
                    cancelAnimationFrame(tiltRafRef.current);
                    tiltRafRef.current = null;
                  }
                  const el = e.currentTarget;
                  if (el.dataset.tilting === 'true') {
                    delete el.dataset.tilting;
                    el.style.transform = transformStr;
                  }
                }}
                onKeyDown={(e) => {
                  if (!isFront && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    setCurrent(i);
                  }
                }}
                style={{
                  zIndex,
                  filter: isFront ? 'none' : 'brightness(0.92)',
                  transform: transformStr,
                  boxShadow: isFront
                    ? `0 0 0 3px ${service.color}, 0 24px 48px -12px rgba(0, 0, 0, 0.42)`
                    : '0 18px 36px -14px rgba(0, 0, 0, 0.34)',
                  cursor: isFront ? 'default' : 'pointer',
                }}
                className="fcard p-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                {/* Top row: monospace number | round pin */}
                <div className="mb-2.5 flex items-center justify-between">
                  <span
                    className="font-mono text-[12px] font-bold tracking-[0.12em]"
                    style={{ color: `color-mix(in srgb, ${service.color} 62%, #111111)` }}
                  >
                    {num}
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      borderColor: `${service.color}55`,
                      color: `color-mix(in srgb, ${service.color} 62%, #111111)`,
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-full border text-[11px] leading-none"
                  >
                    ✦
                  </span>
                </div>

                {/* Photo 16/10 rounded 12px (or empty colour block with 72px emoji + white grid) */}
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[12px]">
                  {service.image ? (
                    <SafeImage
                      src={service.image}
                      alt={service.title}
                      fallbackLabel={service.title}
                      fallbackBg={service.color}
                      style={{ objectPosition: service.image_focus || '50% 50%' }}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: service.color }}
                      className="fcard-empty-grid flex h-full w-full items-center justify-center"
                    >
                      <span className="text-[72px] leading-none" aria-hidden="true">
                        {service.icon}
                      </span>
                    </div>
                  )}
                </div>

                {/* Overlapping round 52px emoji icon */}
                <div
                  aria-hidden="true"
                  style={{ backgroundColor: service.color }}
                  className="relative z-10 -mt-[26px] ml-3 flex h-[52px] w-[52px] items-center justify-center rounded-full border-4 border-white text-[22px] shadow-[0_6px_14px_rgba(0,0,0,0.16)]"
                >
                  {service.icon}
                </div>

                {/* Card content */}
                <div className="mt-2.5 px-1">
                  <h3 className="font-wide text-[17px] font-black leading-[1.15] tracking-[-0.02em] text-[#111111]">
                    {service.title}
                  </h3>
                  <p className="mt-1 text-[12px] font-medium text-[#52514C]">
                    {service.who} · {service.where}
                  </p>
                  <p className="mt-2 text-[12.5px] font-semibold text-[#111111]/82">
                    {service.role}
                  </p>

                  {/* Footer: stat + CTA button with card-coloured shadow */}
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-dashed border-[#111111]/16 pt-3">
                    <div className="min-w-0">
                      <div
                        className="font-wide text-[18px] font-black leading-none tabular-nums"
                        style={{ color: `color-mix(in srgb, ${service.color} 62%, #111111)` }}
                      >
                        {service.stat}
                      </div>
                      <div className="mt-1 text-[11px] leading-tight text-[#52514C]">
                        {service.stat_label}
                      </div>
                    </div>

                    <a
                      href={service.button_url}
                      tabIndex={isFront ? 0 : -1}
                      aria-hidden={isFront ? undefined : true}
                      style={
                        {
                          boxShadow: `3px 3px 0 ${service.color}`,
                          '--btn-shadow': service.color,
                          pointerEvents: isFront ? 'auto' : 'none',
                        } as CSSProperties
                      }
                      className="btn inline-flex shrink-0 items-center whitespace-nowrap border-2 border-[#111111] bg-[#111111] px-3 py-2 font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] text-white transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                    >
                      {service.button_label}
                    </a>
                  </div>

                  {/* Pill tags tinted with card colour */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {service.tags.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          backgroundColor: `${service.color}18`,
                          color: `color-mix(in srgb, ${service.color} 62%, #111111)`,
                        }}
                        className="rounded-full px-2.5 py-0.5 text-[10.5px] font-bold leading-tight"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Controls: ← dots → */}
        <div className="relative z-20 mt-4 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous card"
            className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full border-[1.5px] border-white/85 text-white transition-colors hover:bg-white hover:text-[#1D4A33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex items-center" role="tablist" aria-label="Choose a service card">
            {services.map((service, idx) => {
              const active = idx === current;
              return (
                <button
                  key={service.title}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show ${service.title}`}
                  onClick={() => setCurrent(idx)}
                  className="group flex h-11 min-w-6 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-2.5 rounded-full transition-[width,background-color] duration-300 ${
                      active ? 'w-7 bg-white' : 'w-2.5 bg-white/45 group-hover:bg-white/75'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next card"
            className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full border-[1.5px] border-white/85 text-white transition-colors hover:bg-white hover:text-[#1D4A33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Line under the cutting mat */}
      <p className="mt-6 text-center text-[13.5px] text-[#52514C]">
        Open to internships:{' '}
        <a
          href={`mailto:${profile.email}`}
          className="font-bold text-[#111111] underline underline-offset-4 transition-colors hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
        >
          {profile.email}
        </a>{' '}
        ·{' '}
        <a
          href="#projects"
          className="font-semibold text-[#111111] underline underline-offset-4 transition-colors hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
        >
          or see my projects ↑
        </a>
      </p>
    </section>
  );
}
