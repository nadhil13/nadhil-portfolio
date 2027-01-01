import { useEffect, useRef, useState } from 'react';
import { achievements } from '../lib/portfolioData';
import { isReducedMotion } from '../lib/motionLoop';
import { InkStamp, StampTool } from './InkStamp';
import { SplitTitle } from './SplitTitle';

// AWARD CARDS: one die-cut sticker per item, drawn as inline SVG
const awardMedal = (c: string, d: string, n?: number) =>
  `<path d="M-15-30H-3L5-6H-7ZM15-30H3L-5-6H7Z" fill="#E8392B"/><path d="M-3-30H3L0-20Z" fill="#B3261B"/><circle cy="8" r="19" fill="${c}"/><circle cy="8" r="14.5" fill="none" stroke="${d}" stroke-width="2"/>` +
  (n
    ? `<text y="15" text-anchor="middle" font-size="19" font-weight="900" fill="#111">${n}</text>`
    : `<path d="M0-3 3.2 4 11 4.8 5.2 10 6.9 17.5 0 13.5-6.9 17.5-5.2 10-11 4.8-3.2 4Z" fill="#111"/>`);

function awardIcon(title: string) {
  let art =
    '<path d="M0-26 7.5-9 26-7.2 12 5 16.2 23 0 13.5-16.2 23-12 5-26-7.2-7.5-9Z" fill="#FFD23F"/>';
  if (/PLN|warehouse/i.test(title))
    art = '<path d="M7-30-19 5H-2L-7 30 19-7H2Z" fill="#FFD23F"/>';
  else if (/speaker/i.test(title))
    art =
      '<path d="M-5 4H5L3 28H-3Z" fill="#111"/><circle cy="-10" r="15" fill="#9AA4B2"/><path d="M-15-10H15M0-25V5" stroke="#111" stroke-width="2"/>';
  else if (/1st place/i.test(title)) art = awardMedal('#FFD23F', '#D99A00', 1);
  else if (/2nd place/i.test(title)) art = awardMedal('#D5DAE1', '#8D97A5', 2);
  else if (/3rd place/i.test(title)) art = awardMedal('#E0A06A', '#A8662F', 3);
  else if (/gold medal/i.test(title)) art = awardMedal('#FFD23F', '#D99A00');
  else if (/silver medal/i.test(title)) art = awardMedal('#D5DAE1', '#8D97A5');
  return `<svg class="aw-ic" viewBox="-34 -36 68 70" aria-hidden="true">${art}</svg>`;
}

export function AchievementsSection() {
  const listRef = useRef<HTMLUListElement | null>(null);
  const [waiting, setWaiting] = useState(
    () => typeof IntersectionObserver !== 'undefined'
  );
  const [delaysCleared, setDelaysCleared] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    const el = listRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setWaiting(false);
      setDelaysCleared(true);
      return;
    }

    let timer: number | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setWaiting(false);
          io.disconnect();
          timer = window.setTimeout(() => {
            setDelaysCleared(true);
          }, 1200);
        }
      },
      { threshold: 0.1 }
    );

    io.observe(el);
    return () => {
      io.disconnect();
      if (timer !== null) window.clearTimeout(timer);
    };
  }, []);

  // The three stamped cards: each is stamped once, when it is on screen, and never two at a time
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof IntersectionObserver === 'undefined' || isReducedMotion()) return;
    const timers: number[] = [];
    let free = 0;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          io.unobserve(entry.target);
          const now = performance.now();
          const start = Math.max(now + 750, free);
          free = start + 620;
          timers.push(
            window.setTimeout(() => entry.target.classList.add('is-stamped'), start - now)
          );
        }
      },
      { threshold: 0.6 }
    );
    list.querySelectorAll('.aw-doc').forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <section
      id="achievements"
      className="sec relative mx-auto max-w-[1360px] px-[4vw] pt-[110px] pb-[90px]"
    >
      {/* Section Header */}
      <div className="mb-12 flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <SplitTitle
          text="ACHIEVEMENTS"
          ariaLabel="ACHIEVEMENTS"
          className="ach-title h font-wide font-black uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
          style={{ fontSize: 'clamp(36px, 6vw, 88px)' }}
        />
        <span
          className="-rotate-3 font-hand text-[26px] font-bold leading-none md:text-[32px]"
          style={{ color: 'var(--accent)' }}
        >
          proud of these ✦
        </span>
      </div>

      {/* Taped award cards grid */}
      <ul ref={listRef} className={`aw-grid${waiting ? ' aw-wait' : ''}`}>
        {achievements.map((item, idx) => (
          <li
            key={item.title}
            className={item.stamp ? 'aw aw-doc' : 'aw'}
            style={delaysCleared ? undefined : { transitionDelay: `${idx * 70}ms` }}
          >
            {item.stamp ? (
              <>
                <div className="aw-head">
                  <span
                    style={{ display: 'contents' }}
                    dangerouslySetInnerHTML={{ __html: awardIcon(item.title) }}
                  />
                  <b>{item.title}</b>
                </div>
                <div className="aw-slip">
                  <span>{item.detail}</span>
                  <div className="aw-stamp" aria-hidden="true">
                    <InkStamp id={idx} word={item.stamp.word} date={item.stamp.date} />
                    <StampTool />
                  </div>
                </div>
              </>
            ) : (
              <>
                <span
                  style={{ display: 'contents' }}
                  dangerouslySetInnerHTML={{ __html: awardIcon(item.title) }}
                />
                <div className="aw-tx">
                  <b>{item.title}</b>
                  <span>{item.detail}</span>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
