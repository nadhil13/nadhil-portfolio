import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { partners } from '../lib/portfolioData';
import { TORN_BOTH_CLIP } from '../lib/tornEdges';
import { stepMarquee, type MarqueeState } from '../lib/motion';
import { isReducedMotion, observeOnce, registerMotionTask } from '../lib/motionLoop';
import { SplitTitle } from './SplitTitle';

export function PartnersMarquee() {
  // Repeat each row cleanly so the seamless -50% loop always spans wider than desktop viewports
  // (both rows have 6 items, divisible by 3, so nth-child(3n+1)/(3n+2) rhythm repeats seamlessly)
  const row1 = [...partners.row_1, ...partners.row_1, ...partners.row_1, ...partners.row_1];
  const row2 = [...partners.row_2, ...partners.row_2, ...partners.row_2, ...partners.row_2];

  const sectionRef = useRef<HTMLElement | null>(null);
  const track1Ref = useRef<HTMLDivElement | null>(null);
  const track2Ref = useRef<HTMLDivElement | null>(null);
  const state1Ref = useRef<MarqueeState>({ x: 0, skew: 0 });
  const state2Ref = useRef<MarqueeState>({ x: 0, skew: 0 });
  const halfW1Ref = useRef(0);
  const halfW2Ref = useRef(0);
  const hover1Ref = useRef(false);
  const hover2Ref = useRef(false);
  const inViewRef = useRef(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    return observeOnce(sectionRef.current, () => setEntered(true), {
      threshold: 0.15,
      rootMargin: '0px 0px -30px 0px',
    });
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const t1 = track1Ref.current;
    const t2 = track2Ref.current;
    if (!section || !t1 || !t2) return;

    const measure = () => {
      halfW1Ref.current = t1.scrollWidth / 2;
      halfW2Ref.current = t2.scrollWidth / 2;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(t1);
    ro.observe(t2);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              inViewRef.current = visible;
              section.dataset.partnersPaused = visible ? 'false' : 'true';
            },
            { threshold: 0.01, rootMargin: '80px 0px' }
          )
        : null;
    if (io) io.observe(section);
    else {
      inViewRef.current = true;
      section.dataset.partnersPaused = 'false';
    }

    if (isReducedMotion()) {
      t1.style.transform = 'translate3d(0, 0, 0)';
      t2.style.transform = 'translate3d(0, 0, 0)';
      section.dataset.partnersPaused = 'true';
      return () => {
        io?.disconnect();
        ro.disconnect();
      };
    }

    const unregister = registerMotionTask((frame) => {
      if (frame.reduced) {
        t1.style.transform = 'translate3d(0, 0, 0)';
        t2.style.transform = 'translate3d(0, 0, 0)';
        return;
      }
      if (!inViewRef.current || document.hidden) return;

      if (!hover1Ref.current) {
        const next1 = stepMarquee(state1Ref.current, 0.75, -1, frame.scrollVelocity, halfW1Ref.current);
        state1Ref.current = next1;
        const skew1 = next1.skew !== 0 ? ` skewX(${next1.skew.toFixed(2)}deg)` : '';
        t1.style.transform = `translate3d(${next1.x.toFixed(2)}px, 0, 0)${skew1}`;
      }

      if (!hover2Ref.current) {
        const next2 = stepMarquee(state2Ref.current, 0.62, 1, frame.scrollVelocity, halfW2Ref.current);
        state2Ref.current = next2;
        const skew2 = next2.skew !== 0 ? ` skewX(${next2.skew.toFixed(2)}deg)` : '';
        t2.style.transform = `translate3d(${next2.x.toFixed(2)}px, 0, 0)${skew2}`;
      }
    });

    return () => {
      unregister();
      io?.disconnect();
      ro.disconnect();
    };
  }, []);

  const getStickerRot = (idx: number): string => {
    if (idx % 3 === 0) return '-2deg';
    if (idx % 3 === 1) return '1.5deg';
    return '0deg';
  };

  return (
    <section
      ref={sectionRef}
      id="partners"
      data-partners-paused="true"
      data-torn="both"
      aria-label="Worked and learned with"
      style={{ clipPath: TORN_BOTH_CLIP }}
      className="band relative w-full overflow-hidden bg-[#111111] pt-[90px] pb-[100px] text-[#F1F0EC]"
    >
      {/* Centered heading + handwritten accent note */}
      <div className="mx-auto max-w-[1280px] px-[4vw] text-center">
        <SplitTitle
          text="WORKED & LEARNED WITH"
          className="h font-wide font-black uppercase leading-[0.95] tracking-[-0.02em] text-[#F1F0EC]"
          style={{ fontSize: 'clamp(34px, 5.2vw, 68px)' }}
        />
        <p
          className="mt-3 -rotate-2 font-hand text-[26px] font-bold leading-none md:text-[30px]"
          style={{ color: 'var(--accent)' }}
        >
          thank you all ✦
        </p>
      </div>

      {/* Two marquee sticker rows */}
      <div className="mt-12 flex flex-col gap-6 md:mt-14 md:gap-7">
        <div
          className="partners-row overflow-hidden py-3"
          aria-label="Places I worked or volunteered with"
          onMouseEnter={() => {
            hover1Ref.current = true;
          }}
          onMouseLeave={() => {
            hover1Ref.current = false;
          }}
        >
          <div ref={track1Ref} className="partners-track-1">
            {row1.map((name, idx) => (
              <span
                key={`r1-${idx}`}
                aria-hidden={idx >= partners.row_1.length}
                data-sticker="true"
                style={
                  {
                    '--sticker-rot': getStickerRot(idx),
                    '--sticker-delay': `${Math.min(idx % 6, 7) * 40}ms`,
                  } as CSSProperties
                }
                className={`partner-sticker${entered ? ' is-in' : ''}`}
              >
                {name}
              </span>
            ))}
          </div>
        </div>

        <div
          className="partners-row overflow-hidden py-3"
          aria-label="Places I took courses or certifications from"
          onMouseEnter={() => {
            hover2Ref.current = true;
          }}
          onMouseLeave={() => {
            hover2Ref.current = false;
          }}
        >
          <div ref={track2Ref} className="partners-track-2">
            {row2.map((name, idx) => (
              <span
                key={`r2-${idx}`}
                aria-hidden={idx >= partners.row_2.length}
                data-sticker="true"
                style={
                  {
                    '--sticker-rot': getStickerRot(idx),
                    '--sticker-delay': `${Math.min(idx % 6, 7) * 40}ms`,
                  } as CSSProperties
                }
                className={`partner-sticker${entered ? ' is-in' : ''}`}
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
