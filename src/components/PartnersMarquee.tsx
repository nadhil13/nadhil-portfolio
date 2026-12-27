import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { partners } from '../lib/portfolioData';
import { TORN_BOTH_CLIP } from '../lib/tornEdges';
import { observeOnce } from '../lib/motionLoop';
import { smoothMarquee, type SmoothMarqueeHandle } from '../lib/smoothMarquee';
import { SplitTitle } from './SplitTitle';

export function PartnersMarquee() {
  // Both rows have 6 items (divisible by 3), so nth-child(3n+1)/(3n+2) rhythm repeats seamlessly
  const row1 = [...partners.row_1, ...partners.row_1];
  const row2 = [...partners.row_2, ...partners.row_2];

  const sectionRef = useRef<HTMLElement | null>(null);
  const track1Ref = useRef<HTMLDivElement | null>(null);
  const track2Ref = useRef<HTMLDivElement | null>(null);
  const marquee1Ref = useRef<SmoothMarqueeHandle | null>(null);
  const marquee2Ref = useRef<SmoothMarqueeHandle | null>(null);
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

    const m1 = smoothMarquee(t1, 45, -1);
    const m2 = smoothMarquee(t2, 37, 1);
    marquee1Ref.current = m1;
    marquee2Ref.current = m2;

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              section.dataset.partnersPaused = visible ? 'false' : 'true';
            },
            { threshold: 0.01, rootMargin: '80px 0px' }
          )
        : null;
    if (io) io.observe(section);
    else section.dataset.partnersPaused = 'false';

    return () => {
      m1.destroy();
      m2.destroy();
      marquee1Ref.current = null;
      marquee2Ref.current = null;
      io?.disconnect();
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
          onMouseEnter={() => marquee1Ref.current?.setPaused(true)}
          onMouseLeave={() => marquee1Ref.current?.setPaused(false)}
        >
          <div ref={track1Ref} className="partners-track-1">
            <div className="flex shrink-0 items-center gap-[18px] pr-[18px]">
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
        </div>

        <div
          className="partners-row overflow-hidden py-3"
          aria-label="Places I took courses or certifications from"
          onMouseEnter={() => marquee2Ref.current?.setPaused(true)}
          onMouseLeave={() => marquee2Ref.current?.setPaused(false)}
        >
          <div ref={track2Ref} className="partners-track-2">
            <div className="flex shrink-0 items-center gap-[18px] pr-[18px]">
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
      </div>
    </section>
  );
}
