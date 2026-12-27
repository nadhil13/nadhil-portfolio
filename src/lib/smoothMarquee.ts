import { registerMotionTask } from './motionLoop';

export interface SmoothMarqueeHandle {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

/**
 * GPU-composited marquee driven by Web Animations API.
 * Expects `track` (display: flex; width: max-content) to contain one group child.
 * Pauses off-screen (IntersectionObserver) and when tab is hidden, respects
 * prefers-reduced-motion, and rebuilds only when window.innerWidth changes.
 */
export function smoothMarquee(
  track: HTMLElement | null,
  pxPerSecond = 60,
  dir: -1 | 1 = -1
): SmoothMarqueeHandle {
  const noop: SmoothMarqueeHandle = {
    setPaused: () => {},
    destroy: () => {},
  };
  if (!track || typeof window === 'undefined') return noop;

  const parent = track.parentElement;
  if (!parent) return noop;

  const group = track.firstElementChild as HTMLElement | null;
  if (!group) return noop;

  const clones: HTMLElement[] = [];
  let anim: Animation | null = null;
  let inView = true;
  let manualPaused = false;
  let lastWidth = window.innerWidth;
  let destroyed = false;

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

  const clearClones = () => {
    while (clones.length > 0) {
      const c = clones.pop();
      c?.remove();
    }
  };

  const syncPlayState = () => {
    if (!anim) return;
    if (destroyed || mq.matches || document.hidden || !inView || manualPaused) {
      anim.pause();
    } else {
      anim.play();
    }
  };

  const build = () => {
    if (destroyed) return;
    if (anim) {
      anim.cancel();
      anim = null;
    }
    clearClones();
    track.style.transform = '';

    if (mq.matches) {
      return;
    }

    const groupWidth = group.getBoundingClientRect().width;
    const containerWidth = parent.getBoundingClientRect().width || window.innerWidth;
    if (groupWidth <= 0) return;

    const copiesNeeded = Math.max(1, Math.ceil(containerWidth / groupWidth));
    for (let i = 0; i < copiesNeeded; i++) {
      const clone = group.cloneNode(true) as HTMLElement;
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
      clones.push(clone);
    }

    const duration = (groupWidth / Math.max(1, pxPerSecond)) * 1000;
    const fromX = dir < 0 ? '0px' : `${-groupWidth}px`;
    const toX = dir < 0 ? `${-groupWidth}px` : '0px';

    if (typeof track.animate === 'function') {
      anim = track.animate(
        [
          { transform: `translate3d(${fromX}, 0, 0)` },
          { transform: `translate3d(${toX}, 0, 0)` },
        ],
        {
          duration,
          iterations: Infinity,
          easing: 'linear',
        }
      );
      syncPlayState();
    }
  };

  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            inView = entries.some((entry) => entry.isIntersecting);
            syncPlayState();
          },
          { threshold: 0.01, rootMargin: '80px 0px' }
        )
      : null;
  io?.observe(parent);

  const onVisibility = () => syncPlayState();
  const onReducedChange = () => build();
  const onResize = () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    build();
  };

  document.addEventListener('visibilitychange', onVisibility);
  mq.addEventListener('change', onReducedChange);
  window.addEventListener('resize', onResize, { passive: true });

  // Scroll faster and the text runs faster, then it calms down again.
  // The rate moves in half steps, so the browser is not asked for an update on every frame.
  let rate = 1;
  const stopBoost = registerMotionTask((frame) => {
    if (!anim || !inView || frame.reduced) return;
    const wanted = 1 + Math.min(4, Math.round(Math.abs(frame.scrollVelocity) * 0.12) / 2);
    if (wanted === rate) return;
    rate = wanted;
    anim.updatePlaybackRate(rate);
  });

  // Wait one micro-turn after fonts/layout so group width is accurate
  build();
  if (document.fonts && typeof document.fonts.ready?.then === 'function') {
    document.fonts.ready.then(() => {
      if (!destroyed) build();
    });
  }

  return {
    setPaused: (paused: boolean) => {
      manualPaused = paused;
      syncPlayState();
    },
    destroy: () => {
      destroyed = true;
      stopBoost();
      if (anim) {
        anim.cancel();
        anim = null;
      }
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onReducedChange);
      window.removeEventListener('resize', onResize);
      clearClones();
      track.style.transform = '';
    },
  };
}
