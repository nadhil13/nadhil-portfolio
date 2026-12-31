import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { profile, services, type ServiceItem } from '../lib/portfolioData';
import { isHoverDevice, isReducedMotion, observeOnce } from '../lib/motionLoop';
import { getRipHalfClipPath, getTornSheetClipPath } from '../lib/tornEdges';
import { SafeImage } from './SafeImage';
import { SplitTitle } from './SplitTitle';

const RIP_MS = 1050;

const BACK_CLIP = getTornSheetClipPath({ top: 15, right: 15, bottom: 15, left: 15 }, 3, 72);
const BACK_FIBRE_CLIP = getTornSheetClipPath({ top: 9, right: 9, bottom: 9, left: 9 }, 11, 72);
const PAPER_CLIP = getTornSheetClipPath({ top: 12, left: 5, right: 5 }, 23, 84);
const STUB_CLIP = getTornSheetClipPath({ bottom: 11 }, 31, 26);
const TAB_CLIPS = services.map((_, i) => getTornSheetClipPath({ top: 9 }, 50 + i * 13, 24));

const HALVES = (['left', 'right'] as const).map((side) => ({
  side,
  clip: getRipHalfClipPath(side),
  fibre: getRipHalfClipPath(side, 9),
}));

/** Small pieces of paper that fall out of the rip */
const SCRAPS = Array.from({ length: 11 }, (_, i) => ({
  left: 47 + ((i * 7) % 13),
  top: 6 + i * 8,
  x: (i % 2 ? 1 : -1) * (40 + ((i * 37) % 120)),
  y: 90 + ((i * 53) % 150),
  r: (i % 2 ? 1 : -1) * (120 + ((i * 71) % 260)),
  size: 9 + ((i * 5) % 11),
  delay: 40 + i * 26,
}));

const itemDelay = (step: number) => ({ '--d': `${step * 70}ms` }) as CSSProperties;

/** Content of one sheet. The same markup is used for the sheet that lies on the pad and for its ripped halves. */
function SheetContent({ service, index }: { service: ServiceItem; index: number }) {
  return (
    <>
      <span aria-hidden="true" className="svc-paper" style={{ clipPath: PAPER_CLIP }} />

      <div className="svc-text">
        <div className="svc-it svc-head" style={itemDelay(0)}>
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#52514C]">
            {service.who} · {service.where}
          </span>
          <span className="font-hand text-[34px] font-bold leading-none" style={{ color: 'var(--svc-ink)' }}>
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        <h3 className="svc-it svc-title" style={itemDelay(1)}>
          {service.title}
        </h3>
        <p className="svc-it mt-3 text-[15.5px] font-semibold leading-[1.5] text-[#111111]" style={itemDelay(2)}>
          {service.role}
        </p>

        <div className="svc-it mt-6" style={itemDelay(3)}>
          <span className="svc-stat">{service.stat}</span>
          <span className="mt-2 block text-[14px] leading-snug text-[#52514C]">{service.stat_label}</span>
        </div>

        <ul className="svc-it svc-tags" style={itemDelay(4)}>
          {service.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>

        <div className="svc-it mt-auto pt-7" style={itemDelay(5)}>
          <a
            href={service.button_url}
            style={{ boxShadow: '4px 4px 0 var(--svc)', '--btn-shadow': 'var(--svc)' } as CSSProperties}
            className="btn inline-flex items-center whitespace-nowrap border-2 border-[#111111] bg-[#111111] px-5 py-3 font-mono text-[12px] font-bold uppercase tracking-[0.06em] text-white transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          >
            {service.button_label}
          </a>
        </div>
      </div>

      <div className="svc-media">
        <div className="svc-photo-move">
          <div className="svc-photo">
            <span aria-hidden="true" className="tape-strip tape-left" />
            <span aria-hidden="true" className="tape-strip tape-right" />
            <div className="aspect-[16/10.5] w-full overflow-hidden bg-[#E9E7E0]">
              <SafeImage
                src={service.image}
                alt=""
                fallbackLabel={service.title}
                fallbackBg={service.color}
                style={{ objectPosition: service.image_focus || '50% 50%' }}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
        <div className="svc-cutout" aria-hidden="true">
          <img src={service.cutout} alt="" loading="lazy" decoding="async" draggable={false} />
        </div>
      </div>
    </>
  );
}

const colours = (service: ServiceItem) =>
  ({
    '--svc': service.color,
    '--svc-ink': `color-mix(in srgb, ${service.color} 76%, #111111)`,
  }) as CSSProperties;

export function ServicesSection() {
  const total = services.length;
  const [current, setCurrent] = useState(0);
  const [entered, setEntered] = useState(false);
  const [live, setLive] = useState(false);
  const [rip, setRip] = useState<{ index: number; key: number } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const currentRef = useRef(0);
  const ripKeyRef = useRef(0);
  const ripTimerRef = useRef<number | null>(null);
  const pointerRafRef = useRef<number | null>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    const stop = observeOnce(el, () => setEntered(true), { threshold: 0.18 });
    let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      // The strips only move in the wind while they can be seen
      io = new IntersectionObserver((entries) => setLive(entries[entries.length - 1].isIntersecting));
      io.observe(el);
    }
    return () => {
      stop();
      io?.disconnect();
      if (ripTimerRef.current !== null) window.clearTimeout(ripTimerRef.current);
      if (pointerRafRef.current !== null) cancelAnimationFrame(pointerRafRef.current);
    };
  }, []);

  const pick = useCallback((next: number) => {
    const from = currentRef.current;
    if (next === from) return;
    currentRef.current = next;
    setCurrent(next);
    if (isReducedMotion()) return;
    ripKeyRef.current += 1;
    setRip({ index: from, key: ripKeyRef.current });
    if (ripTimerRef.current !== null) window.clearTimeout(ripTimerRef.current);
    ripTimerRef.current = window.setTimeout(() => setRip(null), RIP_MS);
  }, []);

  const step = (by: number) => pick((currentRef.current + by + total) % total);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    let next = currentRef.current;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (next + 1) % total;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (next - 1 + total) % total;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = total - 1;
    else return;
    e.preventDefault();
    pick(next);
    tabRefs.current[next]?.focus();
  };

  /** Layers of the collage shift a little with the mouse */
  const movePointer = (x: number, y: number) => {
    if (pointerRafRef.current !== null) cancelAnimationFrame(pointerRafRef.current);
    pointerRafRef.current = requestAnimationFrame(() => {
      pointerRafRef.current = null;
      stageRef.current?.style.setProperty('--px', x.toFixed(3));
      stageRef.current?.style.setProperty('--py', y.toFixed(3));
    });
  };

  const active = services[current];
  const arrowClass =
    'btn-press inline-flex h-[46px] w-[46px] cursor-pointer items-center justify-center border-2 border-[#111111] bg-white text-[#111111] shadow-[3px_3px_0_#111111] transition-colors duration-150 hover:bg-[#111111] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]';

  return (
    <section
      id="services"
      className="sec relative mx-auto max-w-[1360px] px-[4vw] pt-[110px] pb-[90px]"
    >
      <div className="mb-14 flex flex-wrap items-baseline gap-x-5 gap-y-2">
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

      {/* A notice with tear-off strips, on a torn sheet of coloured paper */}
      <div
        ref={stageRef}
        className={`svc-stage${entered ? ' is-in' : ''}`}
        data-live={live ? 'true' : 'false'}
        style={{ ...colours(active), '--at': current } as CSSProperties}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || isReducedMotion() || !isHoverDevice()) return;
          const r = e.currentTarget.getBoundingClientRect();
          movePointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
        }}
        onPointerLeave={() => movePointer(0, 0)}
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchRef.current = t ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const start = touchRef.current;
          const t = e.changedTouches[0];
          touchRef.current = null;
          if (!start || !t) return;
          const dx = t.clientX - start.x;
          if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(t.clientY - start.y) * 1.4) step(dx < 0 ? 1 : -1);
        }}
      >
        <div aria-hidden="true" className="svc-back">
          <span className="svc-back-fibre" style={{ clipPath: BACK_FIBRE_CLIP }} />
          <span className="svc-back-paper" style={{ clipPath: BACK_CLIP }} />
        </div>

        <div className="svc-pad">
          <span aria-hidden="true" className="svc-shadow" />

          <div className="svc-pages">
            {services.map((service, i) => (
              <div
                key={service.title}
                id={`service-panel-${i}`}
                role="tabpanel"
                aria-labelledby={`service-tab-${i}`}
                data-active={i === current ? 'true' : 'false'}
                className="svc-page"
                style={colours(service)}
              >
                <SheetContent service={service} index={i} />
              </div>
            ))}

            {rip && (
              <div key={rip.key} aria-hidden="true" inert className="svc-rip" style={colours(services[rip.index])}>
                {HALVES.map(({ side, clip, fibre }) => (
                  <div key={side} className={`svc-half svc-half-${side}`}>
                    <span className="svc-half-fibre" style={{ clipPath: fibre }} />
                    <div className="svc-page" data-ghost="true" style={{ clipPath: clip }}>
                      <SheetContent service={services[rip.index]} index={rip.index} />
                    </div>
                  </div>
                ))}
                {SCRAPS.map((s, i) => (
                  <span
                    key={i}
                    className="svc-scrap"
                    style={
                      {
                        left: `${s.left}%`,
                        top: `${s.top}%`,
                        width: s.size,
                        height: s.size * 0.8,
                        '--x': `${s.x}px`,
                        '--y': `${s.y}px`,
                        '--r': `${s.r}deg`,
                        animationDelay: `${s.delay}ms`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <div className="svc-tabs">
            <span aria-hidden="true" className="svc-cutline" />
            <span aria-hidden="true" className="svc-scissors">
              <svg key={current} viewBox="0 0 44 32" fill="none" stroke="#111" strokeWidth="2.6" strokeLinecap="round">
                <g className="svc-blade-a">
                  <circle cx="8" cy="25" r="5" fill="#fff" />
                  <path d="M12.4 22.4 40 9" />
                </g>
                <g className="svc-blade-b">
                  <circle cx="8" cy="7" r="5" fill="#fff" />
                  <path d="M12.4 9.6 40 23" />
                </g>
              </svg>
            </span>
            <div role="tablist" aria-label="Ways to work with me" className="svc-tablist">
              {services.map((service, i) => {
                const isOn = i === current;
                return (
                  <div key={service.title} role="presentation" className="svc-slot" style={colours(service)}>
                    <span aria-hidden="true" className="svc-stub" style={{ clipPath: STUB_CLIP }} />
                    <button
                      ref={(el) => {
                        tabRefs.current[i] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`service-tab-${i}`}
                      aria-controls={`service-panel-${i}`}
                      aria-selected={isOn}
                      tabIndex={isOn ? 0 : -1}
                      onClick={() => pick(i)}
                      onKeyDown={onTabKey}
                      className="svc-tab"
                      style={{ '--i': i, '--tilt': `${i % 2 ? 2.6 : -2.8}deg` } as CSSProperties}
                    >
                      <span className="svc-tab-paper" style={isOn ? { clipPath: TAB_CLIPS[i] } : undefined}>
                        <span aria-hidden="true" className="svc-tab-num">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="svc-tab-name">{service.title}</span>
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {(['left', 'right'] as const).map((side) => (
          <span
            key={side}
            aria-hidden="true"
            data-sticker="true"
            className={`svc-tape svc-tape-${side}${entered ? ' is-in' : ''}`}
            style={
              {
                '--sticker-rot': side === 'left' ? '-5deg' : '4deg',
                '--sticker-delay': side === 'left' ? '420ms' : '520ms',
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="svc-controls">
        <p className="svc-hint font-hand">↑ tear off the one you need</p>
        <div className="flex gap-3">
          <button type="button" onClick={() => step(-1)} aria-label="Previous service" className={arrowClass}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next service" className={arrowClass}>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="mt-8 text-center text-[13.5px] text-[#52514C]">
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
