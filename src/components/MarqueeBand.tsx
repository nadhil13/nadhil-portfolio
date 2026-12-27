import { useEffect, useRef } from 'react';
import { heroRoles } from '../lib/portfolioData';
import { TORN_BOTH_CLIP } from '../lib/tornEdges';
import { stepMarquee, type MarqueeState } from '../lib/motion';
import { isReducedMotion, registerMotionTask } from '../lib/motionLoop';

export function MarqueeBand() {
  const repeated = [...heroRoles, ...heroRoles];
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<MarqueeState>({ x: 0, skew: 0 });
  const halfWidthRef = useRef(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const measure = () => {
      halfWidthRef.current = track.scrollWidth / 2;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);

    if (isReducedMotion()) {
      track.style.transform = 'translate3d(0, 0, 0)';
      return () => ro.disconnect();
    }

    const unregister = registerMotionTask((frame) => {
      if (frame.reduced) {
        track.style.transform = 'translate3d(0, 0, 0)';
        return;
      }
      const next = stepMarquee(
        stateRef.current,
        1.1,
        -1,
        frame.scrollVelocity,
        halfWidthRef.current
      );
      stateRef.current = next;
      const skewPart = next.skew !== 0 ? ` skewX(${next.skew.toFixed(2)}deg)` : '';
      track.style.transform = `translate3d(${next.x.toFixed(2)}px, 0, 0)${skewPart}`;
    });

    return () => {
      unregister();
      ro.disconnect();
    };
  }, []);

  return (
    <div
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
  );
}
