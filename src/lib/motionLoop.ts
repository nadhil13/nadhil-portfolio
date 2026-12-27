import { computeScrollProgress } from './motion';

export interface MotionFrame {
  now: number;
  dt: number;
  scrollY: number;
  scrollVelocity: number;
  pointerX: number;
  pointerY: number;
  nx: number;
  ny: number;
  hasPointer: boolean;
  isTouch: boolean;
  lastPointerTime: number;
  viewportW: number;
  viewportH: number;
  reduced: boolean;
  mobile: boolean;
  hoverDevice: boolean;
}

type MotionTask = (frame: MotionFrame) => void;

const tasks = new Set<MotionTask>();
let initialized = false;
let rafId: number | null = null;
let lastFrameTime = 0;
let lastScrollY = 0;
let scrollVelocity = 0;
let pointerX = 0;
let pointerY = 0;
let hasPointer = false;
let isTouch = false;
let lastPointerTime = 0;
let reducedMotion = false;
let progressBarEl: HTMLElement | null = null;
let reducedMq: MediaQueryList | null = null;
let lastProgressScale = -1;

export function isReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth <= 760;
}

export function isHoverDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function updateProgressBar(scrollY: number) {
  if (!progressBarEl) {
    progressBarEl = document.getElementById('scroll-progress-bar');
  }
  if (!progressBarEl) return;
  const docH = document.documentElement.scrollHeight;
  const vh = window.innerHeight;
  const p = computeScrollProgress(scrollY, docH, vh);
  const rounded = Math.round(p * 10000) / 10000;
  if (rounded !== lastProgressScale) {
    lastProgressScale = rounded;
    progressBarEl.style.transform = `scaleX(${rounded})`;
  }
}

function syncMotionReadyClass() {
  if (typeof document === 'undefined') return;
  if (reducedMotion) {
    document.documentElement.classList.remove('motion-ready');
  } else {
    document.documentElement.classList.add('motion-ready');
  }
}

function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function loop(now: number) {
  if (document.hidden || reducedMotion) {
    rafId = null;
    return;
  }

  const dt = lastFrameTime > 0 ? Math.min(64, now - lastFrameTime) : 16.67;
  lastFrameTime = now;

  const currentScrollY = window.scrollY;
  const instantVel = currentScrollY - lastScrollY;
  lastScrollY = currentScrollY;

  // Blend scroll velocity smoothly and decay toward zero when scrolling stops
  scrollVelocity = scrollVelocity * 0.78 + instantVel * 0.45;
  if (Math.abs(scrollVelocity) < 0.05) {
    scrollVelocity = 0;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const nx = vw > 0 && hasPointer ? (pointerX / vw) * 2 - 1 : 0;
  const ny = vh > 0 && hasPointer ? (pointerY / vh) * 2 - 1 : 0;

  updateProgressBar(currentScrollY);

  const frame: MotionFrame = {
    now,
    dt,
    scrollY: currentScrollY,
    scrollVelocity,
    pointerX,
    pointerY,
    nx,
    ny,
    hasPointer,
    isTouch,
    lastPointerTime,
    viewportW: vw,
    viewportH: vh,
    reduced: reducedMotion,
    mobile: vw <= 760,
    hoverDevice: isHoverDevice(),
  };

  tasks.forEach((fn) => fn(frame));

  if (tasks.size > 0) {
    rafId = requestAnimationFrame(loop);
  } else {
    rafId = null;
  }
}

function startLoopIfNeeded() {
  if (typeof window === 'undefined') return;
  if (document.hidden || reducedMotion || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(loop);
}

export function initMotionRoot(): () => void {
  if (typeof window === 'undefined') return () => {};
  if (initialized) {
    progressBarEl = document.getElementById('scroll-progress-bar');
    updateProgressBar(window.scrollY);
    startLoopIfNeeded();
    return () => {};
  }

  initialized = true;
  reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion = reducedMq.matches;
  isTouch = window.matchMedia('(pointer: coarse)').matches;
  lastScrollY = window.scrollY;
  progressBarEl = document.getElementById('scroll-progress-bar');
  syncMotionReadyClass();
  updateProgressBar(window.scrollY);

  const onReducedChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    syncMotionReadyClass();
    if (reducedMotion) {
      stopLoop();
      updateProgressBar(window.scrollY);
      // Notify tasks once so they can reset to resting state
      const frame: MotionFrame = {
        now: performance.now(),
        dt: 16.67,
        scrollY: window.scrollY,
        scrollVelocity: 0,
        pointerX,
        pointerY,
        nx: 0,
        ny: 0,
        hasPointer: false,
        isTouch,
        lastPointerTime,
        viewportW: window.innerWidth,
        viewportH: window.innerHeight,
        reduced: true,
        mobile: isMobileViewport(),
        hoverDevice: isHoverDevice(),
      };
      tasks.forEach((fn) => fn(frame));
    } else {
      lastScrollY = window.scrollY;
      startLoopIfNeeded();
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
    } else {
      lastScrollY = window.scrollY;
      scrollVelocity = 0;
      startLoopIfNeeded();
    }
  };

  const onScroll = () => {
    updateProgressBar(window.scrollY);
    if (!reducedMotion) {
      startLoopIfNeeded();
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    hasPointer = true;
    isTouch = e.pointerType === 'touch';
    lastPointerTime = performance.now();
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      pointerX = e.clientX;
      pointerY = e.clientY;
      hasPointer = true;
      isTouch = true;
      lastPointerTime = performance.now();
    }
  };

  const onResize = () => {
    updateProgressBar(window.scrollY);
  };

  reducedMq.addEventListener('change', onReducedChange);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  startLoopIfNeeded();

  return () => {
    // Root cleanup only used in tests / HMR unmount
    stopLoop();
    reducedMq?.removeEventListener('change', onReducedChange);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('resize', onResize);
    initialized = false;
  };
}

/**
 * Subscribe a per-frame callback to the single shared rAF loop.
 */
export function registerMotionTask(fn: MotionTask): () => void {
  if (!initialized && typeof window !== 'undefined') {
    initMotionRoot();
  }
  tasks.add(fn);
  startLoopIfNeeded();

  return () => {
    tasks.delete(fn);
    if (tasks.size === 0) {
      stopLoop();
    }
  };
}

/**
 * Observe an element once and invoke onEnter when it scrolls into view.
 * Falls back immediately if IntersectionObserver is unavailable or reduced motion is active.
 */
export function observeOnce(
  el: Element | null,
  onEnter: () => void,
  options: IntersectionObserverInit = { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
): () => void {
  if (!el) return () => {};
  if (typeof IntersectionObserver === 'undefined' || isReducedMotion()) {
    onEnter();
    return () => {};
  }

  let fired = false;
  const io = new IntersectionObserver((entries) => {
    if (fired) return;
    if (entries.some((entry) => entry.isIntersecting)) {
      fired = true;
      onEnter();
      io.disconnect();
    }
  }, options);

  io.observe(el);
  return () => io.disconnect();
}
