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
import { SafeImage } from './SafeImage';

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

function BookCoverContent({ book }: { book: JourneyYear }) {
  const count = book.photos.length;
  return (
    <div className="book-cover-surface" style={{ backgroundColor: book.color }}>
      {/* Top row: paper tag "JOURNEY" + spark */}
      <div className="flex items-start justify-between gap-2">
        <span
          className="inline-block bg-[#F1F0EC] px-[4.2cqw] py-[1.6cqw] font-mono text-[5.2cqw] font-bold uppercase tracking-[0.14em] text-[#111111] shadow-[0_2px_6px_rgba(0,0,0,0.2)]"
          style={{ transform: 'rotate(-4deg)' }}
        >
          JOURNEY
        </span>
        <span
          aria-hidden="true"
          className="text-[11cqw] font-bold leading-none text-white/95"
        >
          ✦
        </span>
      </div>

      {/* Huge year */}
      <div className="book-cover-year my-auto py-[2cqw]">{book.year}</div>

      {/* Tilted polaroid of cover photo */}
      <div
        className="mx-auto w-[72cqw] bg-white p-[2.6cqw] pb-[5.5cqw] shadow-[0_10px_20px_-6px_rgba(0,0,0,0.38)]"
        style={{ transform: 'rotate(3deg)' }}
      >
        <div className="aspect-[4/3] w-full overflow-hidden bg-[#111111]/10">
          <SafeImage
            src={book.cover}
            alt={`${book.year} scrapbook cover`}
            fallbackLabel={String(book.year)}
            className="h-full w-full object-cover"
          />
        </div>
        <p className="mt-[2cqw] text-center font-hand text-[8.2cqw] font-bold leading-none text-[#111111]">
          {count} {count === 1 ? 'moment' : 'moments'}
        </p>
      </div>
    </div>
  );
}

export function JourneySection({ onOpenPhoto, isLightboxOpen = false }: JourneySectionProps) {
  const books = useMemo(() => sortBooksNewestFirst(journeyYears), []);
  const [openYear, setOpenYear] = useState<number | null>(null);
  const [spread, setSpread] = useState(0);
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [pageWidth, setPageWidth] = useState(340);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const openTimerRef = useRef<number | null>(null);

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
        <h2
          className="h font-wide font-black uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
          style={{ fontSize: 'clamp(40px, 6vw, 88px)' }}
        >
          THE JOURNEY
        </h2>
        <p
          className="mt-3 font-hand text-[26px] font-bold leading-none md:text-[32px]"
          style={{ color: 'var(--accent)' }}
        >
          one scrapbook a year, pick one ✦
        </p>
      </div>

      {/* SHELF VIEW */}
      {!activeBook ? (
        <div className="mx-auto flex max-w-[960px] flex-wrap items-end justify-center gap-x-10 gap-y-14 pt-4 sm:gap-x-12">
          {books.map((book) => {
            const count = book.photos.length;
            return (
              <div key={book.year} className="shelf-book-slot">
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
                    <div className="shelf-book-face">
                      <BookCoverContent book={book} />
                    </div>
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
                    style={{ color: book.color }}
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
        <div className="mx-auto max-w-[960px]">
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
