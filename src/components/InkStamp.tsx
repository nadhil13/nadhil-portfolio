interface InkStampProps {
  id: number;
  word: string;
  date: string;
}

/**
 * Ink mark with the result and the date. It is a personal stamp on purpose: it never imitates the
 * seal of the organisation that gave the award. The noise filter leaves the small gaps of real ink.
 */
export function InkStamp({ id, word, date }: InkStampProps) {
  return (
    <svg className="aw-mark" viewBox="-100 -100 200 200">
      <defs>
        <path id={`stamp-arc-${id}`} d="M-66 0A66 66 0 1 1 66 0A66 66 0 1 1 -66 0" />
        <filter id={`stamp-ink-${id}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed={id + 3} result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.9" result="m" />
          <feComposite in="SourceGraphic" in2="m" operator="in" />
        </filter>
      </defs>
      <g fill="currentColor" filter={`url(#stamp-ink-${id})`}>
        <circle r="92" fill="none" stroke="currentColor" strokeWidth="6" />
        <circle r="54" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <text className="aw-mark-ring">
          <textPath href={`#stamp-arc-${id}`} textLength="408">
            {`ACHIEVEMENT ✦ NO. 0${id + 1} ✦ NADHIL ARSY ✦ `}
          </textPath>
        </text>
        <text className="aw-mark-word" textAnchor="middle" y="-3" fontSize={word.length > 6 ? 15.5 : 23}>
          {word}
        </text>
        <rect x="-34" y="6" width="68" height="3" />
        <text className="aw-mark-date" textAnchor="middle" y="28">
          {date}
        </text>
      </g>
    </svg>
  );
}

/** Wooden handle stamp that comes down, presses and lifts away */
export function StampTool() {
  return (
    <svg className="aw-tool" viewBox="0 0 100 135">
      <path d="M50 4c17 0 25 11 25 24 0 14-12 21-12 38v22H37V66c0-17-12-24-12-38C25 15 33 4 50 4z" fill="#B5793F" />
      <path d="M58 8c11 4 14 12 14 20 0 12-11 20-11 38v22h-7V60c0-18 11-26 4-52z" fill="#8E5A2A" />
      <rect x="10" y="86" width="80" height="26" rx="5" fill="#2A2A2A" />
      <rect x="6" y="110" width="88" height="14" rx="2" fill="currentColor" />
    </svg>
  );
}
