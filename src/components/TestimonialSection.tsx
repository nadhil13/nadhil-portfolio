import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { testimonial } from '../lib/portfolioData';
import { observeOnce } from '../lib/motionLoop';

export function TestimonialSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    return observeOnce(sectionRef.current, () => setEntered(true), {
      threshold: 0.2,
    });
  }, []);

  if (!testimonial.quote || !testimonial.quote.trim()) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      id="testimonial"
      aria-label="Testimonial"
      className="sec relative mx-auto max-w-[1360px] px-[4vw] py-[70px]"
    >
      <figure
        style={{
          transform: 'rotate(-1.5deg)',
          padding: '36px 38px 30px',
        }}
        className="relative mx-auto max-w-[640px] bg-[#FFF6B8] text-[#111111] shadow-[0_18px_40px_-12px_rgba(17,17,17,0.22)]"
      >
        {/* Top tape strip: 110x28, accent mixed 45% with white, rotate 2deg */}
        <span
          aria-hidden="true"
          data-sticker="true"
          style={
            {
              width: '110px',
              height: '28px',
              backgroundColor: 'color-mix(in srgb, var(--accent) 45%, #ffffff)',
              '--sticker-tx': '-50%',
              '--sticker-rot': '2deg',
              '--sticker-delay': '100ms',
            } as CSSProperties
          }
          className={`pointer-events-none absolute -top-3.5 left-1/2 block shadow-[0_3px_8px_rgba(0,0,0,0.12)]${entered ? ' is-in' : ''}`}
        />

        <blockquote
          className="font-semibold leading-[1.45] text-[#111111]"
          style={{ fontSize: 'clamp(18px, 2.2vw, 22px)' }}
        >
          “{testimonial.quote.trim()}”
        </blockquote>

        {(testimonial.name || testimonial.role) && (
          <figcaption className="mt-5 text-[13px] text-[#52514C]">
            {testimonial.name && (
              <strong className="font-bold text-[#111111]">{testimonial.name}</strong>
            )}
            {testimonial.name && testimonial.role && ' · '}
            {testimonial.role}
          </figcaption>
        )}

        {/* Caveat label hanging off the bottom-right corner */}
        <span
          aria-hidden="true"
          style={{
            color: 'var(--accent)',
            transform: 'rotate(-8deg)',
          }}
          className="pointer-events-none absolute -right-4 -bottom-6 font-hand text-[26px] font-bold leading-none whitespace-nowrap"
        >
          {testimonial.label || 'what they said ✨'}
        </span>
      </figure>
    </section>
  );
}
