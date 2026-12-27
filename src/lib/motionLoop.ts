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

/**
 * A task runs on demand (scroll, resize width change, or explicit requestMotionTick).
 * Return `true` only if the task still needs another frame to finish settling.
 */
type MotionTask = (frame: MotionFrame) => boolean | void;

const tasks = new Set<MotionTask>();
let initialized = false;
let rafId: number | null = null;
let lastFrameTime = 0;
let lastScrollY = 0;
let lastResizeWidth = 0;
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

function buildFrame(now: number, dt: number): MotionFrame {
  const currentScrollY = window.scrollY;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const nx = vw > 0 && hasPointer ? (pointerX / vw) * 2 - 1 : 0;
  const ny = vh > 0 && hasPointer ? (pointerY / vh) * 2 - 1 : 0;

  return {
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
}

/**
 * Demand-driven rAF tick: runs once per trigger and only reschedules if
 * scroll velocity is still decaying or a task explicitly returns `true`.
 */
function loop(now: number) {
  rafId = null;
  if (document.hidden) {
    return;
  }

  const dt = lastFrameTime > 0 ? Math.min(64, now - lastFrameTime) : 16.67;
  lastFrameTime = now;

  const currentScrollY = window.scrollY;
  const instantVel = currentScrollY - lastScrollY;
  lastScrollY = currentScrollY;

  scrollVelocity = scrollVelocity * 0.78 + instantVel * 0.45;
  if (Math.abs(scrollVelocity) < 0.05) {
    scrollVelocity = 0;
  }

  updateProgressBar(currentScrollY);

  const frame = buildFrame(now, dt);
  let keepRunning = Math.abs(scrollVelocity) > 0 && !reducedMotion;

  tasks.forEach((fn) => {
    if (fn(frame) === true) {
      keepRunning = true;
    }
  });

  if (keepRunning && !document.hidden) {
    rafId = requestAnimationFrame(loop);
  }
}

export function requestMotionTick() {
  if (typeof window === 'undefined') return;
  if (document.hidden || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(loop);
}

export function initMotionRoot(): () => void {
  if (typeof window === 'undefined') return () => {};
  if (initialized) {
    progressBarEl = document.getElementById('scroll-progress-bar');
    updateProgressBar(window.scrollY);
    requestMotionTick();
    return () => {};
  }

  initialized = true;
  reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion = reducedMq.matches;
  isTouch = window.matchMedia('(pointer: coarse)').matches;
  lastScrollY = window.scrollY;
  lastResizeWidth = window.innerWidth;
  progressBarEl = document.getElementById('scroll-progress-bar');
  syncMotionReadyClass();
  updateProgressBar(window.scrollY);

  const onReducedChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    syncMotionReadyClass();
    stopLoop();
    scrollVelocity = 0;
    updateProgressBar(window.scrollY);
    const frame = buildFrame(performance.now(), 16.67);
    tasks.forEach((fn) => fn(frame));
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
    } else {
      lastScrollY = window.scrollY;
      scrollVelocity = 0;
      requestMotionTick();
    }
  };

  const onScroll = () => {
    requestMotionTick();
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
    if (window.innerWidth === lastResizeWidth) return;
    lastResizeWidth = window.innerWidth;
    updateProgressBar(window.scrollY);
    requestMotionTick();
  };

  reducedMq.addEventListener('change', onReducedChange);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  requestMotionTick();

  return () => {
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
 * Subscribe a demand-driven callback to the shared rAF coordinator.
 * Runs on registration, scroll, resize (width change), or explicit requestMotionTick().
 */
export function registerMotionTask(fn: MotionTask): () => void {
  if (!initialized && typeof window !== 'undefined') {
    initMotionRoot();
  }
  tasks.add(fn);
  requestMotionTick();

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
