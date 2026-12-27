import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { achievements } from '../lib/portfolioData';
import { observeOnce } from '../lib/motionLoop';
import { SplitTitle } from './SplitTitle';

export function AchievementsSection() {
  const listRef = useRef<HTMLUListElement | null>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    return observeOnce(listRef.current, () => setEntered(true), {
      threshold: 0.12,
      rootMargin: '0px 0px -30px 0px',
    });
  }, []);

  return (
    <section
      id="achievements"
      className="sec relative mx-auto max-w-[1360px] px-[4vw] pt-[110px] pb-[90px]"
    >
      {/* Section Header */}
      <div className="mb-12 flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <SplitTitle
          text={'ACHIEVE\u00ADMENTS'}
          ariaLabel="ACHIEVEMENTS"
          className="h font-wide font-black uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
          style={{ fontSize: 'clamp(36px, 6vw, 88px)' }}
        />
        <span
          className="-rotate-3 font-hand text-[26px] font-bold leading-none md:text-[32px]"
          style={{ color: 'var(--accent)' }}
        >
          proud of these ✦
        </span>
      </div>

      {/* 2 CSS columns (1 column on mobile) */}
      <ul ref={listRef} className="columns-1 gap-[48px] md:columns-2">
        {achievements.map((item, idx) => (
          <li
            key={item.title}
            style={
              {
                '--ach-delay': `${Math.min(idx, 7) * 60}ms`,
              } as CSSProperties
            }
            className={`ach-item break-inside-avoid py-[18px]${entered ? ' is-in' : ''}`}
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="ach-star mt-[2px] shrink-0 text-[15px] font-bold leading-none"
                style={{ color: 'var(--accent)' }}
              >
                ✦
              </span>
              <div className="min-w-0">
                <h3 className="font-sans text-[17px] font-bold leading-[1.3] text-[#111111]">
                  {item.title}
                </h3>
                <p className="mt-1 text-[13px] leading-[1.45] text-[#52514C]">
                  {item.detail}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
