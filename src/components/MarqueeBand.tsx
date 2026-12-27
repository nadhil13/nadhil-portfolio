import { useEffect, useRef } from 'react';
import { heroRoles } from '../lib/portfolioData';
import { TORN_BOTH_CLIP } from '../lib/tornEdges';
import { smoothMarquee } from '../lib/smoothMarquee';

export function MarqueeBand() {
  const repeated = [...heroRoles, ...heroRoles];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const track = trackRef.current;
    if (!container || !track) return;

    const marquee = smoothMarquee(track, 66, -1);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              container.dataset.marqueePaused = visible ? 'false' : 'true';
            },
            { threshold: 0.01, rootMargin: '80px 0px' }
          )
        : null;
    io?.observe(container);

    return () => {
      marquee.destroy();
      io?.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-marquee-paused="false"
      aria-hidden="true"
      className="relative z-[30] -mt-6 mb-10 overflow-hidden py-10 md:-mt-10 md:mb-14 md:py-14"
    >
      <div
        data-torn="both"
        style={{
          clipPath: TORN_BOTH_CLIP,
          transform: 'rotate(-3deg)',
        }}
        className="band -mx-[4vw] w-[108vw] bg-[#111111] py-6 md:py-9"
      >
        <div ref={trackRef} className="band-track items-center">
          <div className="flex shrink-0 items-center">
            {repeated.map((role, idx) => {
              const isOutlined = idx % 2 === 1;
              return (
                <span
                  key={`b1-${idx}`}
                  className={`whitespace-nowrap pr-10 font-wide font-black uppercase leading-none tracking-[-0.02em] ${
                    isOutlined ? 'band-outlined' : 'text-[#F1F0EC]'
                  }`}
                  style={{ fontSize: 'clamp(56px, 9vw, 150px)' }}
                >
                  {role.title}
                  <span className="ml-8 text-[#F1F0EC] opacity-90">✦</span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
