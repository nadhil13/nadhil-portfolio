import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { journeyYears, type JourneyYear } from '../lib/portfolioData';
import {
  buildBookLeaves,
  computePageWidth,
  computePolaroidWidthCqw,
  getBookCenterShift,
  getPolaroidRotation,
  parseJourneyHash,
  resolveInitialSpread,
  sortBooksNewestFirst,
  type BookFace,
} from '../lib/journeyBook';
import { observeOnce } from '../lib/motionLoop';
import { SafeImage } from './SafeImage';
import { SplitTitle } from './SplitTitle';

export interface FlatJourneyPhoto {
  image: string;
  caption: string;
  year: number;
  color: string;
}

interface JourneySectionProps {
  onOpenPhoto: (photos: FlatJourneyPhoto[], index: number) => void;
  isLightboxOpen?: boolean;
}

// COVER ART: one illustrated cover per year, drawn as inline SVG (200 x 272)
interface CoverTheme {
  title: string;
  photo: [number, number, number, number];
  fit: string;
  tilt: number;
  pattern: string;
  stickers: Array<[keyof typeof STICKER, number, number, number, number]>;
}
const STICKER = { // each one is drawn around 0,0 and gets a white die-cut outline
  bolt: '<path d="M4-17-11 3H-1L-4 17 11-4H1Z" fill="#FFD23F"/>',
  helmet: '<path d="M-14 6a14 14 0 0 1 28 0Z" fill="#FFD23F"/><path d="M-18 6H18V10H-18Z" fill="#F2A900"/><path d="M-3-9H3V6H-3Z" fill="#fff"/>',
  mic: '<path d="M-3 3H3L2 18H-2Z" fill="#111"/><circle cy="-5" r="9" fill="#9AA4B2"/><path d="M-9-5H9M0-14V4" stroke="#111" stroke-width="1.4"/>',
  rocket: '<path d="M-7 8-13 15-4 12ZM7 8 13 15 4 12Z" fill="#E8392B"/><path d="M0-18C9-9 9 3 6 12H-6C-9 3-9-9 0-18Z" fill="#F1F0EC"/><circle cy="-4" r="4" fill="#2F5BEA"/><path d="M-3 12H3L0 19Z" fill="#FFD23F"/>',
  spark: '<path d="M0-16Q2-2 16 0 2 2 0 16-2 2-16 0-2-2 0-16Z" fill="#FFD23F"/>',
  chat: '<path d="M-16-12H16V8H-2L-9 16V8H-16Z" fill="#1F9D55"/><text class="cv-wide" y="3" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">AI</text>',
  medal: '<path d="M-9-18H-1L3-2H-5ZM9-18H1L-3-2H5Z" fill="#E8392B"/><circle cy="6" r="11" fill="#FFD23F"/><text class="cv-wide" y="10.5" text-anchor="middle" font-size="13" font-weight="900" fill="#111">1</text>',
  pi: '<rect x="-13" y="-13" width="26" height="26" rx="4" fill="#2F5BEA"/><path d="M-8-5H8M-4-5V8M4-5V5Q4 8 7 7" stroke="#fff" stroke-width="3" fill="none"/>',
  gear: '<circle r="11" fill="none" stroke="#111" stroke-width="7" stroke-dasharray="5.760 5.76"/><circle r="10" fill="#111"/><circle r="4" fill="#F1F0EC"/>',
  plane: '<path d="M-17 2 17-13 6 15-1 5Z" fill="#F1F0EC"/><path d="M-1 5 17-13-6 3-5 13Z" fill="#9AA4B2"/>',
  globe: '<circle r="14" fill="#2F5BEA"/><path d="M-14 0H14M0-14V14M0-14Q-12 0 0 14M0-14Q12 0 0 14" stroke="#fff" stroke-width="1.6" fill="none"/>',
  cap: '<path d="M-9 0V8Q0 14 9 8V0Z" fill="#333"/><path d="M0-10 18-2 0 6-18-2Z" fill="#111"/><path d="M14-1V9" stroke="#FFD23F" stroke-width="2.4"/>'
};
const COVER_THEME: Record<number, CoverTheme> = {
  2026: { title: 'in the field, on the stage', photo: [58, 108, 88, 92], fit: 'xMidYMid', tilt: 4,
    pattern: '<path d="M-6 6 6-6M-6 30 30-6M18 30 30 18" stroke="#fff" stroke-width="6"/>',
    stickers: [['bolt', 168, 111, 1.15, 12], ['helmet', 38, 128, 1.1, -12], ['mic', 166, 196, 1.15, 18]] },
  2025: { title: 'the Google chapter', photo: [58, 108, 88, 92], fit: 'xMidYMax', tilt: -4,
    pattern: '<circle cx="8" cy="8" r="2.6" fill="#fff"/><circle cx="20" cy="20" r="2.6" fill="#fff"/>',
    stickers: [['rocket', 168, 112, 1.1, 14], ['spark', 36, 130, 1.3, 0], ['chat', 164, 198, 1.1, -8]] },
  2024: { title: 'olympiad season', photo: [44, 114, 112, 80], fit: 'xMidYMid', tilt: 3,
    pattern: '<path d="M0 .5H24M.5 0V24" stroke="#fff" stroke-width="1.6"/>',
    stickers: [['medal', 169, 114, 1.2, 10], ['pi', 32, 124, 1.2, -12], ['gear', 34, 206, 1.15, 0]] },
  2023: { title: 'where it all began', photo: [44, 114, 112, 80], fit: 'xMidYMid', tilt: -3,
    pattern: '<path d="M0 12q6-8 12 0t12 0" stroke="#fff" stroke-width="2" fill="none"/>',
    stickers: [['plane', 168, 108, 1.15, -8], ['globe', 34, 126, 1.2, 0], ['cap', 164, 206, 1.2, 10]] }
};
let coverId = 0;
function coverArt(book: JourneyYear) {
  const t = COVER_THEME[book.year] || COVER_THEME[2025], id = 'cv' + (++coverId);
  const [x, y, w, h] = t.photo, n = book.photos.length, cx = x + w / 2, cy = y + h / 2;
  const src = book.cover || book.photos[0].image;
  const stickers = t.stickers.map(([k, a, b, s, r]) =>
    `<g transform="translate(${a} ${b}) rotate(${r}) scale(${s})"><g class="cv-sticker" filter="url(#${id}c)">${STICKER[k]}</g></g>`).join('');
  return `<svg class="cover-art" viewBox="0 0 200 272" preserveAspectRatio="none" aria-hidden="true">
  <defs><pattern id="${id}p" width="24" height="24" patternUnits="userSpaceOnUse">${t.pattern}</pattern>
  <linearGradient id="${id}s"><stop offset="0" stop-opacity=".34"/><stop offset=".08" stop-opacity="0"/><stop offset=".1" stop-color="#fff" stop-opacity=".28"/><stop offset=".15" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="${id}c" x="-40%" y="-40%" width="180%" height="180%"><feMorphology in="SourceAlpha" operator="dilate" radius="2"/><feFlood flood-color="#fff"/><feComposite in2="SourceAlpha" operator="over" result="f"/><feMorphology in="SourceAlpha" operator="dilate" radius="2" result="o"/><feComposite in="f" in2="o" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <rect width="200" height="272" fill="${book.color}"/><rect width="200" height="272" fill="url(#${id}p)" opacity=".17"/>
  <g transform="rotate(-4 50 22)"><rect x="24" y="13" width="66" height="17" fill="#F1F0EC"/><text class="cv-wide" x="57" y="25.5" text-anchor="middle" font-size="10" textLength="54" lengthAdjust="spacingAndGlyphs" fill="#111">JOURNEY</text></g>
  <text class="cv-wide" x="24" y="83" font-size="54" textLength="156" lengthAdjust="spacingAndGlyphs" fill="#111" transform="translate(3 3)">${book.year}</text>
  <text class="cv-wide" x="24" y="83" font-size="54" textLength="156" lengthAdjust="spacingAndGlyphs" fill="#fff">${book.year}</text>
  <g transform="rotate(${t.tilt} ${cx} ${cy})"><rect x="${x - 4}" y="${y - 2}" width="${w + 12}" height="${h + 27}" fill="#000" opacity=".28"/><rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 27}" fill="#fff"/>
  <image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${t.fit} slice"/>
  <text class="cv-hand" x="${cx}" y="${y + h + 15}" text-anchor="middle" font-size="15" fill="#111">${n} moment${n > 1 ? 's' : ''}</text>
  <rect x="${cx - 19}" y="${y - 13}" width="38" height="13" fill="#FFD23F" opacity=".88" transform="rotate(-3 ${cx} ${y - 6})"/></g>
  ${stickers}
  <g transform="rotate(-2 108 248)"><rect x="26" y="236" width="160" height="23" fill="#111"/><text class="cv-hand" x="106" y="252.5" text-anchor="middle" font-size="17" fill="#fff">${t.title}</text></g>
  <rect width="200" height="272" fill="url(#${id}s)"/></svg>`;
}

function BookCoverContent({ book, className = 'absolute inset-0 overflow-hidden rounded-[inherit]' }: { book: JourneyYear; className?: string }) {
  const html = useMemo(() => coverArt(book), [book]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function JourneySection({ onOpenPhoto, isLightboxOpen = false }: JourneySectionProps) {
  const books = useMemo(() => sortBooksNewestFirst(journeyYears), []);
  const [openYear, setOpenYear] = useState<number | null>(null);
  const [spread, setSpread] = useState(0);
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [pageWidth, setPageWidth] = useState(340);
  const [shelfEntered, setShelfEntered] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const shelfRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const openTimerRef = useRef<number | null>(null);

  // Item 12: Drop books onto the shelf one by one (90ms apart)
  useEffect(() => {
    if (openYear !== null) return;
    return observeOnce(shelfRef.current, () => setShelfEntered(true), {
      threshold: 0.15,
      rootMargin: '0px 0px -30px 0px',
    });
  }, [openYear]);

  const activeBook = useMemo(
    () => (openYear !== null ? books.find((b) => b.year === openYear) ?? null : null),
    [books, openYear]
  );

  const leaves = useMemo(() => (activeBook ? buildBookLeaves(activeBook) : []), [activeBook]);
  const totalLeaves = leaves.length;

  const activeBookPhotos = useMemo<FlatJourneyPhoto[]>(() => {
    if (!activeBook) return [];
    return activeBook.photos.map((p) => ({
      image: p.image,
      caption: p.caption,
      year: activeBook.year,
      color: activeBook.color,
    }));
  }, [activeBook]);

  // Measure aspect ratios of all photos when a book opens
  useEffect(() => {
    if (!activeBook) return;
    let cancelled = false;
    for (const photo of activeBook.photos) {
      if (ratios[photo.image]) continue;
      const img = new Image();
      img.onload = () => {
        if (cancelled || !img.naturalHeight) return;
        const r = img.naturalWidth / img.naturalHeight;
        setRatios((prev) => (prev[photo.image] ? prev : { ...prev, [photo.image]: r }));
      };
      img.src = photo.image;
    }
    return () => {
      cancelled = true;
    };
  }, [activeBook, ratios]);

  // Measure stage width so --pw = clamp(140px, stage/2 - 4, 380px)
  useEffect(() => {
    if (!activeBook) return;
    const node = stageRef.current;
    if (!node) return;
    const update = () => {
      setPageWidth(computePageWidth(node.clientWidth));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => ro.disconnect();
  }, [activeBook]);

  const updateHash = useCallback((year: number | null, nextSpread?: number) => {
    if (typeof window === 'undefined') return;
    const base = window.location.pathname + window.location.search;
    if (year === null) {
      window.history.replaceState(null, '', `${base}#journey`);
      return;
    }
    if (nextSpread !== undefined && nextSpread >= 0) {
      window.history.replaceState(null, '', `${base}#journey-${year}-${nextSpread + 1}`);
    } else {
      window.history.replaceState(null, '', `${base}#journey-${year}`);
    }
  }, []);

  const openBook = useCallback(
    (year: number, deepLinkSpread: number | null = null, skipHash = false) => {
      const target = books.find((b) => b.year === year);
      if (!target) return;
      const targetLeaves = buildBookLeaves(target).length;
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }

      setOpenYear(year);

      if (deepLinkSpread !== null) {
        const idx = resolveInitialSpread(deepLinkSpread, targetLeaves);
        setSpread(idx);
        if (!skipHash) updateHash(year, idx);
      } else {
        const reducedMotion =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) {
          setSpread(targetLeaves >= 1 ? 1 : 0);
        } else {
          setSpread(0);
          openTimerRef.current = window.setTimeout(() => {
            setSpread(targetLeaves >= 1 ? 1 : 0);
          }, 120);
        }
        if (!skipHash) updateHash(year);
      }
    },
    [books, updateHash]
  );

  const closeBook = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    setOpenYear(null);
    setSpread(0);
    updateHash(null);
  }, [updateHash]);

  const goPrev = useCallback(() => {
    setSpread((prev) => {
      const next = Math.max(0, prev - 1);
      if (activeBook && next !== prev) updateHash(activeBook.year, next);
      return next;
    });
  }, [activeBook, updateHash]);

  const goNext = useCallback(() => {
    setSpread((prev) => {
      const next = Math.min(totalLeaves, prev + 1);
      if (activeBook && next !== prev) updateHash(activeBook.year, next);
      return next;
    });
  }, [activeBook, totalLeaves, updateHash]);

  // Clear pending auto-open timer on unmount
  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  // Deep link handling on mount & hashchange (#journey-2024, #journey-2024-3)
  useEffect(() => {
    const applyHash = () => {
      const parsed = parseJourneyHash(window.location.hash);
      if (!parsed) return;
      const found = books.some((b) => b.year === parsed.year);
      if (!found) return;
      openBook(parsed.year, parsed.spread, true);
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [books, openBook]);

  // Keyboard controls inside open reader (Esc closes, Arrows flip)
  useEffect(() => {
    if (!activeBook || isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeBook();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBook, isLightboxOpen, closeBook, goNext, goPrev]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;
    if (startX === null || endX === null) return;
    const dx = endX - startX;
    if (Math.abs(dx) > 45) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const renderFace = (face: BookFace<JourneyYear['photos'][number]>, side: 'front' | 'back') => {
    const paperSideClass = side === 'front' ? 'book-paper-right' : 'book-paper-left';

    if (face.kind === 'cover') {
      return <BookCoverContent book={face.book} />;
    }

    if (face.kind === 'back-cover') {
      return (
        <div
          className="flex h-full w-full flex-col items-center justify-center p-[10cqw] text-center text-white"
          style={{
            backgroundColor: face.book.color,
            backgroundImage:
              'linear-gradient(270deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.06) 10%, rgba(255,255,255,0.12) 18%, rgba(255,255,255,0) 40%)',
          }}
        >
          <span aria-hidden="true" className="text-[11cqw] leading-none">
            ✦
          </span>
          <p className="mt-[4cqw] font-hand text-[9cqw] font-bold leading-none text-white">
            {face.book.year}
          </p>
          <p className="mt-[3cqw] font-mono text-[3.4cqw] uppercase tracking-[0.18em] text-white/80">
            the end
          </p>
        </div>
      );
    }

    if (face.kind === 'title') {
      const count = face.book.photos.length;
      return (
        <div
          className={`book-paper ${paperSideClass} flex flex-col items-center justify-center px-[9cqw] text-center`}
        >
          <span
            className="font-wide font-black leading-[0.95] tracking-[-0.03em]"
            style={{ fontSize: '21cqw', color: face.book.color }}
          >
            {face.book.year}
          </span>
          <p className="mt-[3cqw] font-hand text-[8.5cqw] font-bold leading-tight text-[#111111]">
            a little scrapbook ✦
          </p>
          <p className="mt-[5cqw] border-t-[1.5px] border-[#111111]/20 pt-[4cqw] font-mono text-[3.2cqw] font-bold uppercase tracking-[0.14em] text-[#52514C]">
            {count} {count === 1 ? 'PHOTO' : 'PHOTOS'} · TAP ONE TO ZOOM
          </p>
        </div>
      );
    }

    if (face.kind === 'continued') {
      return (
        <div
          className={`book-paper ${paperSideClass} flex flex-col items-center justify-center px-[10cqw] text-center`}
        >
          <p
            className="font-hand text-[9.5cqw] font-bold leading-tight"
            style={{ color: face.book.color }}
          >
            to be continued…
          </p>
          <span aria-hidden="true" className="mt-[3cqw] text-[6cqw] text-[#111111]/40">
            ✦
          </span>
          <span className="absolute right-[5cqw] bottom-[4cqw] font-mono text-[3.2cqw] font-bold text-[#52514C]/70 tabular-nums">
            {face.pageNumber}
          </span>
        </div>
      );
    }

    // Photo page (1 or 2 polaroids)
    const isSingle = face.items.length === 1;
    return (
      <div className={`book-paper ${paperSideClass} relative h-full w-full`}>
        {isSingle ? (
          (() => {
            const entry = face.items[0];
            const ratio = ratios[entry.photo.image];
            const widthCqw = computePolaroidWidthCqw(ratio, 1);
            const rot = getPolaroidRotation(entry.photoIndex);
            return (
              <div className="flex h-full w-full items-center justify-center p-[6cqw]">
                <button
                  type="button"
                  data-snap="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPhoto(activeBookPhotos, entry.photoIndex);
                  }}
                  style={{
                    width: `${widthCqw}cqw`,
                    transform: `rotate(${rot}deg)`,
                  }}
                  className="snap block text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
                >
                  <span
                    aria-hidden="true"
                    className="snap-tape"
                    style={{ backgroundColor: activeBook?.color ?? '#111111' }}
                  />
                  <div className="w-full overflow-hidden bg-[#111111]/8">
                    <SafeImage
                      src={entry.photo.image}
                      alt={`${entry.photo.caption} (${activeBook?.year})`}
                      fallbackLabel={entry.photo.caption}
                      className="block h-auto w-full object-cover"
                    />
                  </div>
                  <span className="mt-[2.4cqw] block font-hand text-[6.4cqw] font-bold leading-[1.08] text-[#111111]">
                    {entry.photo.caption}
                  </span>
                </button>
              </div>
            );
          })()
        ) : (
          <>
            {face.items.map((entry, slotIdx) => {
              const ratio = ratios[entry.photo.image];
              const widthCqw = computePolaroidWidthCqw(ratio, 2);
              const rot = getPolaroidRotation(entry.photoIndex);
              const posStyle: CSSProperties =
                slotIdx === 0
                  ? { left: '8cqw', top: '8cqw' }
                  : { right: '8cqw', top: '71cqw' };

              return (
                <button
                  key={entry.photo.image}
                  type="button"
                  data-snap="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPhoto(activeBookPhotos, entry.photoIndex);
                  }}
                  style={{
                    position: 'absolute',
                    ...posStyle,
                    width: `${widthCqw}cqw`,
                    transform: `rotate(${rot}deg)`,
                  }}
                  className="snap block text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
                >
                  <span
                    aria-hidden="true"
                    className="snap-tape"
                    style={{ backgroundColor: activeBook?.color ?? '#111111' }}
                  />
                  <div className="w-full overflow-hidden bg-[#111111]/8">
                    <SafeImage
                      src={entry.photo.image}
                      alt={`${entry.photo.caption} (${activeBook?.year})`}
                      fallbackLabel={entry.photo.caption}
                      className="block h-auto w-full object-cover"
                    />
                  </div>
                  <span className="mt-[1.8cqw] block font-hand text-[5.2cqw] font-bold leading-[1.06] text-[#111111]">
                    {entry.photo.caption}
                  </span>
                </button>
              );
            })}
          </>
        )}

        {/* Corner page number */}
        <span
          className={`absolute bottom-[4cqw] font-mono text-[3.2cqw] font-bold text-[#52514C]/70 tabular-nums ${
            side === 'front' ? 'right-[5cqw]' : 'left-[5cqw]'
          }`}
        >
          {face.pageNumber}
        </span>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="journey"
      className="sec relative mx-auto max-w-[1360px] px-[4vw] pt-[110px] pb-[110px]"
    >
      {/* Centered Header */}
      <div className="mb-14 text-center">
        <SplitTitle
          text="THE JOURNEY"
          className="h font-wide font-black uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
          style={{ fontSize: 'clamp(40px, 6vw, 88px)' }}
        />
        <p
          className="mt-3 font-hand text-[26px] font-bold leading-none md:text-[32px]"
          style={{ color: 'var(--accent)' }}
        >
          one scrapbook a year, pick one ✦
        </p>
      </div>

      {/* SHELF VIEW */}
      {!activeBook ? (
        <div
          ref={shelfRef}
          className={`journey-shelf mx-auto flex max-w-[960px] flex-wrap items-end justify-center gap-x-10 gap-y-14 pt-4 sm:gap-x-12${shelfEntered ? ' is-in' : ''}`}
        >
          {books.map((book, bookIdx) => {
            const count = book.photos.length;
            return (
              <div
                key={book.year}
                className="shelf-book-slot"
                style={{ '--book-delay': `${Math.min(bookIdx, 7) * 90}ms` } as CSSProperties}
              >
                <button
                  type="button"
                  onClick={() => openBook(book.year)}
                  aria-label={`Open ${book.year} scrapbook (${count} ${count === 1 ? 'photo' : 'photos'})`}
                  className="shelf-book-btn"
                >
                  <div className="shelf-book-3d">
                    {/* Left darker spine (22px, rotateY 90deg) */}
                    <span
                      aria-hidden="true"
                      className="shelf-book-spine"
                      style={{ backgroundColor: book.color }}
                    />
                    {/* Front cover */}
                    <BookCoverContent book={book} className="shelf-book-face" />
                  </div>
                </button>

                {/* Black shelf plank under each book */}
                <div aria-hidden="true" className="shelf-plank mt-2.5" />

                {/* Under-shelf caption */}
                <div className="mt-3.5 text-center">
                  <div className="font-wide text-[16px] font-black tracking-tight text-[#111111]">
                    {book.year}
                  </div>
                  <div
                    className="font-hand text-[20px] font-bold leading-none"
                    style={{ color: `color-mix(in srgb, ${book.color} 64%, #111111)` }}
                  >
                    {count} {count === 1 ? 'photo' : 'photos'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* 3D BOOK READER VIEW */
        <div className="journey-reader mx-auto max-w-[960px]">
          <div
            ref={stageRef}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="journey-reader-stage py-4"
            style={{ minHeight: `${Math.round(pageWidth * 1.36) + 32}px` }}
          >
            <div
              className="journey-book"
              style={
                {
                  '--pw': `${pageWidth}px`,
                  transform: `translateX(${getBookCenterShift(spread, totalLeaves)})`,
                } as CSSProperties
              }
            >
              {leaves.map((leaf) => {
                const isFlipped = leaf.index < spread;
                const zIndex = isFlipped ? leaf.index + 1 : totalLeaves - leaf.index;
                return (
                  <div
                    key={leaf.index}
                    className={`book-leaf ${isFlipped ? 'is-flipped' : ''}`}
                    style={{ zIndex }}
                  >
                    {/* Front (right page when unflipped) */}
                    <div
                      className="book-face book-face-front cursor-pointer"
                      onClick={() => {
                        if (!isFlipped) goNext();
                      }}
                      aria-label={leaf.index === 0 ? 'Open book' : 'Next page'}
                    >
                      {renderFace(leaf.front, 'front')}
                      <span aria-hidden="true" className="leaf-shade" />
                    </div>

                    {/* Back (left page when flipped) */}
                    <div
                      className="book-face book-face-back cursor-pointer"
                      onClick={() => {
                        if (isFlipped) goPrev();
                      }}
                      aria-label="Previous page"
                    >
                      {renderFace(leaf.back, 'back')}
                      <span aria-hidden="true" className="leaf-shade" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reader Controls */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={goPrev}
              disabled={spread <= 0}
              aria-label="Previous spread"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border-2 border-[#111111] bg-white font-mono text-[16px] font-bold text-[#111111] shadow-[3px_3px_0_#111111] transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              ←
            </button>

            <span
              className="min-w-[68px] text-center font-mono text-[13px] font-bold text-[#111111] tabular-nums"
              data-testid="journey-spread-indicator"
            >
              {spread + 1} / {totalLeaves + 1}
            </span>

            <button
              type="button"
              onClick={goNext}
              disabled={spread >= totalLeaves}
              aria-label="Next spread"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border-2 border-[#111111] bg-white font-mono text-[16px] font-bold text-[#111111] shadow-[3px_3px_0_#111111] transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              →
            </button>

            <button
              type="button"
              onClick={closeBook}
              className="sm:ml-2 inline-flex h-11 cursor-pointer items-center justify-center border-2 border-[#111111] bg-[#111111] px-4 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-white transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
              style={{ boxShadow: `3px 3px 0 ${activeBook.color}` }}
            >
              BACK TO SHELF ✕
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
