import { CV_URL } from '../lib/portfolioData';

export function MidCtaSection() {
  return (
    <section
      aria-label="Internship call to action"
      className="relative mx-auto max-w-[1360px] px-[4vw] py-6 md:py-10"
    >
      <div
        className="mid-cta mx-auto flex max-w-[760px] flex-col items-start justify-between gap-5 bg-white text-[#111111] shadow-[0_18px_40px_-14px_rgba(17,17,17,0.16)] sm:flex-row sm:items-center"
        style={{
          padding: '28px 30px',
          transform: 'rotate(-0.8deg)',
        }}
      >
        <div className="min-w-0">
          <p
            className="font-hand text-[24px] font-bold leading-none"
            style={{ color: 'var(--accent)' }}
          >
            liked what you see?
          </p>
          <p className="mt-2 text-[16px] font-semibold leading-[1.45] text-[#111111] md:text-[17px]">
            Available from January 2027 for software, data, QA or product internships.
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-3">
        <a
          href={CV_URL}
          download
          className="btn inline-flex items-center justify-center border-2 border-[#111111] bg-white px-4 py-3 font-mono text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#111111] text-center transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
        >
          Download my CV ↓
        </a>
        <a
          href="#services"
          style={{ boxShadow: '4px 4px 0 var(--accent)' }}
          className="btn inline-flex shrink-0 items-center justify-center border-2 border-[#111111] bg-[#111111] px-4 py-3 font-mono text-[11.5px] font-bold uppercase tracking-[0.06em] text-white text-center transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
        >
          See how we can work together →
        </a>
        </div>
      </div>
    </section>
  );
}
