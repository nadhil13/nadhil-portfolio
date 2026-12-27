import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { splitTitleTokens } from '../lib/motion';
import { observeOnce } from '../lib/motionLoop';

interface SplitTitleProps {
  text: string;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
  /** Optional accent superscript star attached directly to the last word so it never wraps alone */
  trailingStar?: boolean;
}

export function SplitTitle({
  text,
  ariaLabel,
  className = '',
  style,
  trailingStar = false,
}: SplitTitleProps) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [entered, setEntered] = useState(false);

  const tokens = useMemo(() => splitTitleTokens(text), [text]);

  // Precompute letter indices so stagger is strictly sequential (25ms per letter)
  const indexedTokens = useMemo(() => {
    let charIdx = 0;
    let lastWordIdx = -1;
    tokens.forEach((t, i) => {
      if (t.type === 'word') lastWordIdx = i;
    });

    return tokens.map((token, tokenIdx) => {
      if (token.type !== 'word') {
        return { ...token, letters: [] as Array<{ ch: string; idx: number }>, isLastWord: false };
      }
      const letters = Array.from(token.value).map((ch) => ({
        ch,
        idx: charIdx++,
      }));
      return { ...token, letters, isLastWord: tokenIdx === lastWordIdx };
    });
  }, [tokens]);

  useEffect(() => {
    return observeOnce(
      headingRef.current,
      () => setEntered(true),
      { threshold: 0.15, rootMargin: '0px 0px -30px 0px' }
    );
  }, []);

  return (
    <h2
      ref={headingRef}
      aria-label={ariaLabel ?? text.replaceAll('\u00AD', '')}
      className={`${className} split-title${entered ? ' is-in' : ''}`}
      style={style}
    >
      <span aria-hidden="true">
        {indexedTokens.map((token, i) => {
          if (token.type === 'space') {
            return ' ';
          }
          if (token.type === 'shy') {
            return '\u00AD';
          }
          return (
            <span key={i} className="inline-block whitespace-nowrap">
              {token.letters.map(({ ch, idx }) => (
                <span key={idx} className="split-char-mask">
                  <span
                    className="split-letter"
                    style={{ transitionDelay: `${Math.min(idx, 24) * 25}ms` }}
                  >
                    {ch}
                  </span>
                </span>
              ))}
              {trailingStar && token.isLastWord && (
                <sup
                  className="ml-[0.04em] align-super font-sans text-[0.4em] leading-none"
                  style={{ color: 'var(--accent)' }}
                >
                  <span className="split-char-mask">
                    <span
                      className="split-letter"
                      style={{ transitionDelay: `${Math.min(token.letters.length + 12, 24) * 25}ms` }}
                    >
                      ✦
                    </span>
                  </span>
                </sup>
              )}
            </span>
          );
        })}
      </span>
    </h2>
  );
}
