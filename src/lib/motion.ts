export interface Vec2 {
  x: number;
  y: number;
}

export interface HeroMagnetOffset {
  frontX: number;
  frontY: number;
  frontRotate: number;
  backX: number;
  backY: number;
  globeX: number;
  globeY: number;
}

export interface MarqueeState {
  x: number;
  skew: number;
}

export interface FolderCoverStyle {
  scale: number;
  brightness: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function lerp(current: number, target: number, alpha: number): number {
  return current + (target - current) * alpha;
}

/**
 * Item 2: Hero magnet offsets for pointer position nx, ny in [-1, 1].
 */
export function computeHeroMagnet(nx: number, ny: number): HeroMagnetOffset {
  const cx = clamp(nx, -1, 1);
  const cy = clamp(ny, -1, 1);
  return {
    frontX: cx * 14,
    frontY: cy * 8,
    frontRotate: cx * 1.2,
    backX: -cx * 6,
    backY: -cy * 3.5,
    globeX: -cx * 4,
    globeY: -cy * 2.5,
  };
}

/**
 * Item 3: Scroll out of hero parallax (0 to 1 hero height).
 * Name moves up at 0.25 speed, photos at 0.1 speed.
 */
export function computeHeroScrollOut(
  scrollY: number,
  heroHeight: number
): { nameY: number; photosY: number; progress: number } {
  const safeH = heroHeight > 0 ? heroHeight : 1;
  const clampedScroll = clamp(scrollY, 0, safeH);
  return {
    nameY: -clampedScroll * 0.25,
    photosY: -clampedScroll * 0.1,
    progress: clampedScroll / safeH,
  };
}

/**
 * Item 4: Seamless marquee step with scroll velocity boost and clamped skewX.
 */
export function stepMarquee(
  state: MarqueeState,
  baseSpeed: number,
  direction: -1 | 1,
  scrollVelocity: number,
  trackHalfWidth: number
): MarqueeState {
  const boost = Math.min(Math.abs(scrollVelocity) * 0.35, 14);
  let nextX = state.x + (baseSpeed + boost) * direction;

  if (trackHalfWidth > 0) {
    // Keep x wrapped strictly inside (-trackHalfWidth, 0] for seamless -50% repeat
    nextX = nextX % trackHalfWidth;
    if (nextX > 0) {
      nextX -= trackHalfWidth;
    }
    if (Object.is(nextX, -0)) {
      nextX = 0;
    }
  }

  const targetSkew = clamp(scrollVelocity * 0.12, -6, 6);
  const nextSkew = lerp(state.skew, targetSkew, 0.1);

  return {
    x: nextX,
    skew: Math.abs(nextSkew) < 0.01 ? 0 : nextSkew,
  };
}

/**
 * Item 6: Word-by-word scroll lighting for intro_1 paragraph.
 * Progress runs 0 -> 1 as paragraphTop moves from 85% to 45% of viewportHeight.
 */
export function computeWordOpacity(
  index: number,
  totalWords: number,
  paragraphTop: number,
  viewportHeight: number
): number {
  if (totalWords <= 0) return 1;
  const startY = viewportHeight * 0.85;
  const endY = viewportHeight * 0.45;
  const span = Math.max(1, startY - endY);
  const progress = clamp((startY - paragraphTop) / span, 0, 1);

  const scaled = progress * totalWords;
  const local = clamp(scaled - index, 0, 1);
  return 0.25 + local * 0.75;
}

/**
 * Item 8: Sticky folder scale and brightness when subsequent folders cover it.
 */
export function computeFolderCoverScale(coveredCount: number): FolderCoverStyle {
  const count = Math.max(0, Math.floor(coveredCount));
  return {
    scale: Math.max(0.88, Number((1 - 0.02 * count).toFixed(4))),
    brightness: count > 0 ? 0.92 : 1,
  };
}

/**
 * Item 13: Footer sun rises 60px while footer enters viewport.
 */
export function computeFooterSunRise(
  sectionTop: number,
  sectionHeight: number,
  viewportHeight: number
): number {
  const travel = Math.max(240, Math.min(sectionHeight, viewportHeight) * 0.9);
  const progress = clamp((viewportHeight - sectionTop) / travel, 0, 1);
  return (1 - progress) * 60;
}

/**
 * Item 15: Document scroll progress [0, 1].
 */
export function computeScrollProgress(
  scrollY: number,
  docHeight: number,
  viewportHeight: number
): number {
  const maxScroll = docHeight - viewportHeight;
  if (maxScroll <= 0) return 0;
  return clamp(scrollY / maxScroll, 0, 1);
}

/**
 * Helper for item 5: split section title into word groups while preserving spaces and soft hyphens.
 */
export function splitTitleTokens(text: string): Array<{ type: 'word' | 'space' | 'shy'; value: string }> {
  const tokens: Array<{ type: 'word' | 'space' | 'shy'; value: string }> = [];
  let buffer = '';

  const flushWord = () => {
    if (buffer) {
      tokens.push({ type: 'word', value: buffer });
      buffer = '';
    }
  };

  for (const ch of text) {
    if (ch === ' ') {
      flushWord();
      tokens.push({ type: 'space', value: ' ' });
    } else if (ch === '\u00AD') {
      flushWord();
      tokens.push({ type: 'shy', value: '\u00AD' });
    } else {
      buffer += ch;
    }
  }
  flushWord();
  return tokens;
}
