import { partners } from '../lib/portfolioData';
import { TORN_BOTH_CLIP } from '../lib/tornEdges';

export function PartnersMarquee() {
  // Repeat each row cleanly so the seamless -50% loop always spans wider than desktop viewports
  // (both rows have 6 items, divisible by 3, so nth-child(3n+1)/(3n+2) rhythm repeats seamlessly)
  const row1 = [...partners.row_1, ...partners.row_1, ...partners.row_1, ...partners.row_1];
  const row2 = [...partners.row_2, ...partners.row_2, ...partners.row_2, ...partners.row_2];

  return (
    <section
      id="partners"
      data-torn="both"
      aria-label="Worked and learned with"
      style={{ clipPath: TORN_BOTH_CLIP }}
      className="band relative w-full overflow-hidden bg-[#111111] pt-[90px] pb-[100px] text-[#F1F0EC]"
    >
      {/* Centered heading + handwritten accent note */}
      <div className="mx-auto max-w-[1280px] px-[4vw] text-center">
        <h2
          className="h font-wide font-black uppercase leading-[0.95] tracking-[-0.02em] text-[#F1F0EC]"
          style={{ fontSize: 'clamp(34px, 5.2vw, 68px)' }}
        >
          WORKED &amp; LEARNED WITH
        </h2>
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
        >
          <div className="partners-track-1">
            {row1.map((name, idx) => (
              <span
                key={`r1-${idx}`}
                aria-hidden={idx >= partners.row_1.length}
                className="partner-sticker"
              >
                {name}
              </span>
            ))}
          </div>
        </div>

        <div
          className="partners-row overflow-hidden py-3"
          aria-label="Places I took courses or certifications from"
        >
          <div className="partners-track-2">
            {row2.map((name, idx) => (
              <span
                key={`r2-${idx}`}
                aria-hidden={idx >= partners.row_2.length}
                className="partner-sticker"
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
