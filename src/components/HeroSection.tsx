import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { heroRoles } from '../lib/portfolioData';
import { TORN_BOTTOM_CLIP, TORN_ROUND_CLIP } from '../lib/tornEdges';
import { computeHeroMagnet, computeHeroScrollOut, lerp } from '../lib/motion';
import {
  isReducedMotion,
  registerMotionTask,
  requestMotionTick,
  type MotionFrame,
} from '../lib/motionLoop';

interface HeroSectionProps {
  activeRoleIndex: number;
  onSelectRole: (index: number) => void;
}

const AUTOPLAY_MS = 5000;
const TRANSITION_MS = 1100;
const BURST_MS = 900;
// Real pixel sizes, so the browser reserves the right space before a photo has loaded
const PHOTO_SIZE: Record<string, [number, number]> = {
  '/hero/swe.webp': [819, 1324],
  '/hero/data.webp': [1179, 1324],
  '/hero/qa.webp': [874, 1324],
  '/hero/pba.webp': [954, 1324],
};
const LETTERS = ['N', 'A', 'D', 'H', 'I', 'L'];
const MERIDIAN_INDICES = [0, 1, 2, 3, 4, 5];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function HeroSection({ activeRoleIndex, onSelectRole }: HeroSectionProps) {
  const N = heroRoles.length;
  const heroRef = useRef<HTMLElement | null>(null);
  const patchRef = useRef<HTMLDivElement | null>(null);
  const nameGroupRef = useRef<HTMLDivElement | null>(null);
  const orbitRef = useRef<HTMLDivElement | null>(null);
  const burstRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const noteRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const meridianRefs = useRef<(SVGEllipseElement | null)[]>([]);
  const charRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const charImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const natAspectsRef = useRef<number[]>(
    heroRoles.map((role) => {
      const size = PHOTO_SIZE[role.cutout];
      return size ? size[1] / size[0] : 1.5;
    })
  );
  const lastVisualKeyRef = useRef<string[]>(heroRoles.map(() => ''));
  const lastMeridianPosRef = useRef<number>(Number.NaN);

  const posRef = useRef<number>(activeRoleIndex);
  const animRef = useRef<{
    startPos: number;
    targetPos: number;
    startTime: number;
    active: boolean;
  }>({ startPos: activeRoleIndex, targetPos: activeRoleIndex, startTime: 0, active: false });

  const burstAnimRef = useRef<{
    active: boolean;
    startTime: number;
    cover: number;
  }>({ active: false, startTime: 0, cover: 1 });

  const magnetRef = useRef({ nx: 0, ny: 0 });
  const inViewRef = useRef<boolean>(true);
  const hoveredRef = useRef<boolean>(false);
  const focusedRef = useRef<boolean>(false);
  const activeIndexRef = useRef<number>(activeRoleIndex);
  const reducedMotionRef = useRef<boolean>(false);
  const cardBottomOffsetRef = useRef<number>(0);
  const heroHeightRef = useRef<number>(0);
  const progressAnimRef = useRef<Animation | null>(null);
  const goToSlideRef = useRef<(targetIdx: number, restartAutoplay?: boolean) => void>(() => {});
  const willChangeActiveRef = useRef<boolean>(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [burstColor, setBurstColor] = useState(heroRoles[activeRoleIndex]?.color ?? '#E8392B');

  const activeRole = heroRoles[activeRoleIndex] ?? heroRoles[0];

  useEffect(() => {
    activeIndexRef.current = activeRoleIndex;
  }, [activeRoleIndex]);

  const setCharWillChange = useCallback((active: boolean) => {
    if (willChangeActiveRef.current === active) return;
    willChangeActiveRef.current = active;
    for (let i = 0; i < N; i++) {
      const btn = charRefs.current[i];
      if (btn) {
        btn.style.willChange = active ? 'transform, opacity' : '';
      }
    }
  }, [N]);

  const syncAutoplayState = useCallback(() => {
    const anim = progressAnimRef.current;
    if (!anim) return;
    const shouldPause =
      reducedMotionRef.current ||
      !inViewRef.current ||
      document.hidden ||
      hoveredRef.current ||
      focusedRef.current;
    if (shouldPause) {
      anim.pause();
    } else {
      anim.play();
    }
  }, []);

  const restartAutoplayAnim = useCallback(() => {
    const fill = progressFillRef.current;
    if (progressAnimRef.current) {
      progressAnimRef.current.onfinish = null;
      progressAnimRef.current.cancel();
      progressAnimRef.current = null;
    }
    if (!fill) return;
    if (reducedMotionRef.current || typeof fill.animate !== 'function') {
      fill.style.transform = 'scaleX(0)';
      return;
    }

    const anim = fill.animate(
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      { duration: AUTOPLAY_MS, fill: 'forwards', easing: 'linear' }
    );
    progressAnimRef.current = anim;
    anim.onfinish = () => {
      if (progressAnimRef.current !== anim) return;
      if (
        reducedMotionRef.current ||
        !inViewRef.current ||
        document.hidden ||
        hoveredRef.current ||
        focusedRef.current
      ) {
        return;
      }
      goToSlideRef.current(activeIndexRef.current + 1, true);
    };
    syncAutoplayState();
  }, [syncAutoplayState]);

  const syncMeasurements = useCallback(() => {
    const heroEl = heroRef.current;
    const cardEl = cardRef.current;
    const noteEl = noteRef.current;
    if (!heroEl || !cardEl) return;

    const heroRect = heroEl.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    const distFromHeroBottom = heroRect.bottom - cardRect.top;

    cardBottomOffsetRef.current = Math.max(0, distFromHeroBottom - 4);
    heroHeightRef.current = heroRect.height;
    if (noteEl) {
      noteEl.style.bottom = `${Math.round(distFromHeroBottom + 42)}px`;
    }
  }, []);

  const drawMeridians = useCallback((pos: number) => {
    if (lastMeridianPosRef.current === pos) return;
    lastMeridianPosRef.current = pos;
    const rot = pos * (Math.PI / 2);
    for (let k = 0; k < 6; k++) {
      const ellipse = meridianRefs.current[k];
      if (ellipse) {
        const rx = Math.abs(Math.cos((k * Math.PI) / 6 + rot)) * 96;
        ellipse.setAttribute('rx', rx.toFixed(2));
      }
    }
  }, []);

  const triggerBurst = useCallback((newColor: string) => {
    setBurstColor(newColor);
    const burstEl = burstRef.current;
    const patchEl = patchRef.current;
    const heroEl = heroRef.current;
    if (!burstEl || !patchEl || !heroEl || reducedMotionRef.current) {
      if (burstEl) {
        burstEl.style.opacity = '0';
        burstEl.style.transform = 'translateX(-50%) scale(1)';
      }
      burstAnimRef.current.active = false;
      return;
    }

    const heroRect = heroEl.getBoundingClientRect();
    const patchRect = patchEl.getBoundingClientRect();
    const cx = patchRect.left - heroRect.left + patchRect.width / 2;
    const cy = patchRect.top - heroRect.top + patchRect.height / 2;
    const globeWidth = patchRect.width || 400;

    const maxX = Math.max(cx, window.innerWidth - cx);
    const maxY = Math.max(cy, heroRect.height - cy);
    const cover = (2 * Math.hypot(maxX, maxY)) / globeWidth;

    burstEl.style.backgroundColor = newColor;
    burstAnimRef.current = {
      active: true,
      startTime: performance.now(),
      cover,
    };
  }, []);

  const applyLayout = useCallback(
    (pos: number, frame?: MotionFrame): boolean => {
      const vw = frame ? frame.viewportW : window.innerWidth;
      const vh = frame ? frame.viewportH : window.innerHeight;
      const mobile = vw <= 760;
      const reduced = reducedMotionRef.current || (frame?.reduced ?? false);
      const R = vw * (mobile ? 0.34 : 0.25);
      // On small phones the photo may reach the big name, but never the line above it
      const roomOnPhone =
        heroHeightRef.current - cardBottomOffsetRef.current - Math.max(vh * 0.15, 100) + 2;
      const baseH = mobile ? Math.max(200, Math.min(vh * 0.5, roomOnPhone)) : vh * 0.8;

      // Smooth pointer magnet (hover desktop devices only)
      const useMagnet =
        !reduced && !mobile && (frame?.hoverDevice ?? false) && (frame?.hasPointer ?? false);
      const targetNx = useMagnet ? frame!.nx : 0;
      const targetNy = useMagnet ? frame!.ny : 0;
      magnetRef.current.nx = lerp(magnetRef.current.nx, targetNx, 0.08);
      magnetRef.current.ny = lerp(magnetRef.current.ny, targetNy, 0.08);
      if (Math.abs(magnetRef.current.nx - targetNx) < 0.001) {
        magnetRef.current.nx = targetNx;
      }
      if (Math.abs(magnetRef.current.ny - targetNy) < 0.001) {
        magnetRef.current.ny = targetNy;
      }
      const magnetSettling =
        Math.abs(magnetRef.current.nx - targetNx) > 0.001 ||
        Math.abs(magnetRef.current.ny - targetNy) > 0.001;

      const mag = computeHeroMagnet(magnetRef.current.nx, magnetRef.current.ny);

      const patchEl = patchRef.current;
      if (patchEl) {
        if (!reduced && !mobile && (mag.globeX !== 0 || mag.globeY !== 0)) {
          patchEl.style.translate = `${mag.globeX.toFixed(2)}px ${mag.globeY.toFixed(2)}px`;
        } else {
          patchEl.style.translate = '';
        }
      }

      const heroEl = heroRef.current;
      const nameGroupEl = nameGroupRef.current;
      const orbitEl = orbitRef.current;
      if (heroEl && nameGroupEl && orbitEl) {
        if (!reduced && !mobile) {
          const heroH = heroEl.offsetHeight || vh;
          const scrollOut = computeHeroScrollOut(frame ? frame.scrollY : window.scrollY, heroH);
          nameGroupEl.style.transform = `translate3d(0, ${scrollOut.nameY.toFixed(2)}px, 0)`;
          orbitEl.style.transform = `translate3d(0, ${scrollOut.photosY.toFixed(2)}px, 0)`;
        } else {
          nameGroupEl.style.transform = '';
          orbitEl.style.transform = '';
        }
      }

      // Redraw globe meridians only when role angle changes
      drawMeridians(pos);

      // Update 4 character cutouts along elliptical orbit + magnet offset on top
      const mobileBottom = `${Math.round(cardBottomOffsetRef.current)}px`;
      for (let i = 0; i < N; i++) {
        const btn = charRefs.current[i];
        if (!btn) continue;

        const role = heroRoles[i];
        const imgEl = charImgRefs.current[i];
        const natAspect =
          imgEl && imgEl.naturalWidth > 0
            ? imgEl.naturalHeight / imgEl.naturalWidth
            : natAspectsRef.current[i];

        const height = Math.min(baseH * role.size, vw * 0.94 * natAspect);
        const th = ((i - pos) / N) * Math.PI * 2;
        const x = Math.sin(th) * R;
        const depth = (Math.cos(th) + 1) / 2;
        const scale = 0.2 + Math.pow(depth, 2.5) * 0.8;
        const y = -(1 - depth) * vh * (mobile ? 0.05 : 0.1);
        // No blur on photos at <= 760px for smooth mobile rendering
        const blur = mobile
          ? 0
          : Math.min(1, (1 - depth) * 2) * 1.2 + Math.max(0, 0.5 - depth) * 3;
        const roundedBlur = blur > 0.15 ? Math.round(blur * 4) / 4 : 0;
        const zIndex = Math.round(depth * 100);
        const opacity = 0.75 + Math.min(1, depth * 2) * 0.25;
        const isFront = depth > 0.9;

        const mx = isFront ? mag.frontX : mag.backX;
        const my = isFront ? mag.frontY : mag.backY;
        const mrot = isFront ? mag.frontRotate : 0;

        btn.style.height = `${height.toFixed(1)}px`;
        btn.style.bottom = mobile ? mobileBottom : '-2vh';
        btn.style.transform = `translate3d(calc(-50% + ${(x + mx).toFixed(1)}px), ${(y + my).toFixed(1)}px, 0) rotate(${mrot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        btn.style.zIndex = String(zIndex);
        btn.style.opacity = opacity.toFixed(3);

        // The white and black sticker outlines are part of the image files, so nothing is
        // recalculated while the photos move. Only the depth blur is a live filter.
        const visualKey = `${isFront ? 1 : 0}:${roundedBlur}`;
        if (lastVisualKeyRef.current[i] !== visualKey) {
          lastVisualKeyRef.current[i] = visualKey;
          btn.dataset.front = isFront ? 'true' : 'false';
          if (imgEl) imgEl.style.filter = roundedBlur > 0 ? `blur(${roundedBlur.toFixed(2)}px)` : '';
        }
      }

      return magnetSettling;
    },
    [N, drawMeridians]
  );

  // Place the photos before the first paint, so they never jump into position
  useLayoutEffect(() => {
    syncMeasurements();
    applyLayout(posRef.current);
  }, [applyLayout, syncMeasurements]);

  const goToSlide = useCallback(
    (targetIdx: number, restartAutoplay = true) => {
      const normalized = mod(targetIdx, N);
      const currentPos = posRef.current;
      const currentMod = mod(currentPos, N);
      let delta = normalized - currentMod;
      if (delta > N / 2) delta -= N;
      if (delta < -N / 2) delta += N;

      const targetPos = currentPos + delta;

      if (normalized !== activeIndexRef.current) {
        onSelectRole(normalized);
      }

      triggerBurst(heroRoles[normalized].color);

      if (reducedMotionRef.current) {
        posRef.current = targetPos;
        animRef.current.active = false;
        setCharWillChange(false);
        applyLayout(posRef.current);
      } else {
        animRef.current = {
          startPos: currentPos,
          targetPos,
          startTime: performance.now(),
          active: true,
        };
        setCharWillChange(true);
        // The big name does a small wave on every role change
        const dir = delta < 0 ? -1 : 1;
        letterRefs.current.forEach((el, idx) => {
          el?.animate?.(
            [
              { transform: 'translateY(0) rotate(0deg)' },
              { transform: `translateY(-9%) rotate(${dir * -2.5}deg)`, offset: 0.38 },
              { transform: `translateY(2%) rotate(${dir * 0.8}deg)`, offset: 0.72 },
              { transform: 'translateY(0) rotate(0deg)' },
            ],
            {
              duration: 720,
              delay: (dir > 0 ? idx : LETTERS.length - 1 - idx) * 45,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            }
          );
        });
      }

      if (restartAutoplay) {
        restartAutoplayAnim();
      }

      requestMotionTick();
    },
    [N, applyLayout, onSelectRole, restartAutoplayAnim, setCharWillChange, triggerBurst]
  );

  goToSlideRef.current = goToSlide;

  const prevPropIndexRef = useRef<number>(activeRoleIndex);
  useEffect(() => {
    if (prevPropIndexRef.current !== activeRoleIndex) {
      prevPropIndexRef.current = activeRoleIndex;
      const currentMod = Math.round(mod(posRef.current, N));
      if (currentMod !== activeRoleIndex) {
        goToSlide(activeRoleIndex, true);
      }
    }
  }, [activeRoleIndex, N, goToSlide]);

  useEffect(() => {
    reducedMotionRef.current = isReducedMotion();
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMqChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
      applyLayout(posRef.current);
      restartAutoplayAnim();
    };
    mq.addEventListener('change', onMqChange);

    syncMeasurements();
    applyLayout(posRef.current);
    restartAutoplayAnim();

    let lastWidth = window.innerWidth;
    const handleResize = () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      syncMeasurements();
      applyLayout(posRef.current);
      requestMotionTick();
    };
    const ro = new ResizeObserver(() => {
      syncMeasurements();
      applyLayout(posRef.current);
    });
    if (cardRef.current) ro.observe(cardRef.current);
    if (heroRef.current) ro.observe(heroRef.current);
    window.addEventListener('resize', handleResize, { passive: true });

    const onVisibility = () => {
      syncAutoplayState();
      if (!document.hidden && inViewRef.current) {
        requestMotionTick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onPointerMove = () => {
      if (
        inViewRef.current &&
        !document.hidden &&
        !reducedMotionRef.current &&
        window.innerWidth > 760
      ) {
        requestMotionTick();
      }
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const heroEl = heroRef.current;
    const io =
      heroEl && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              const wasVisible = inViewRef.current;
              inViewRef.current = visible;
              heroEl.dataset.heroPaused = visible ? 'false' : 'true';
              syncAutoplayState();
              if (visible && !wasVisible) {
                requestMotionTick();
              }
            },
            { threshold: 0.01, rootMargin: '80px 0px' }
          )
        : null;
    if (io && heroEl) io.observe(heroEl);

    // Demand-driven task: returns true only while burst, carousel transition, or pointer magnet is settling
    const unregister = registerMotionTask((frame) => {
      const { now } = frame;
      let keepRunning = false;

      const bAnim = burstAnimRef.current;
      const burstEl = burstRef.current;
      if (bAnim.active && burstEl) {
        const elapsed = now - bAnim.startTime;
        const t = Math.min(1, elapsed / BURST_MS);
        const e = easeInOutCubic(t);
        const scale = 1 + (bAnim.cover - 1) * e;
        const opacity = t < 0.5 ? 0.9 : 0.9 * (1 - (t - 0.5) / 0.5);
        burstEl.style.transform = `translateX(-50%) scale(${scale.toFixed(3)})`;
        burstEl.style.opacity = opacity.toFixed(3);
        if (t >= 1) {
          bAnim.active = false;
          burstEl.style.opacity = '0';
          burstEl.style.transform = 'translateX(-50%) scale(1)';
        } else {
          keepRunning = true;
        }
      }

      if (!inViewRef.current || document.hidden) {
        return keepRunning;
      }

      const anim = animRef.current;
      if (anim.active) {
        const elapsed = now - anim.startTime;
        const t = Math.min(1, elapsed / TRANSITION_MS);
        const e = easeInOutCubic(t);
        posRef.current = anim.startPos + (anim.targetPos - anim.startPos) * e;
        if (t >= 1) {
          posRef.current = anim.targetPos;
          anim.active = false;
          setCharWillChange(false);
        } else {
          keepRunning = true;
        }
      }

      const magnetSettling = applyLayout(posRef.current, frame);
      if (magnetSettling) {
        keepRunning = true;
      }

      return keepRunning;
    });

    return () => {
      unregister();
      if (progressAnimRef.current) {
        progressAnimRef.current.onfinish = null;
        progressAnimRef.current.cancel();
        progressAnimRef.current = null;
      }
      io?.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onMqChange);
    };
  }, [applyLayout, restartAutoplayAnim, setCharWillChange, syncAutoplayState, syncMeasurements]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      // The arrow keys belong to the hero only while the hero fills the screen
      if (!inViewRef.current || window.scrollY > window.innerHeight * 0.5) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(activeIndexRef.current + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(activeIndexRef.current - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToSlide]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const touch = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goToSlide(activeIndexRef.current + 1);
      else goToSlide(activeIndexRef.current - 1);
    }
  };

  return (
    <section
      id="top"
      ref={heroRef}
      data-hero-paused="false"
      data-torn="bottom"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onFocus={(e) => {
        // Only keyboard focus pauses the show; a mouse click on an arrow must not stop it
        if (!(e.target as HTMLElement).matches(':focus-visible')) return;
        focusedRef.current = true;
        syncAutoplayState();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          focusedRef.current = false;
          syncAutoplayState();
        }
      }}
      style={{ clipPath: TORN_BOTTOM_CLIP }}
      className="hero hero-surface paper-grid touch-pan-y relative h-[100vh] h-[100svh] min-h-[620px] w-full overflow-hidden bg-[#F1F0EC]"
    >
      {/* Colour burst expanding from globe center on slide transition */}
      <div
        ref={burstRef}
        aria-hidden="true"
        style={{
          backgroundColor: burstColor,
          opacity: 0,
          transform: 'translateX(-50%) scale(1)',
        }}
        className="burst pointer-events-none absolute left-1/2 bottom-[27vh] z-[8] aspect-square w-[min(90vw,50vh)] rounded-full md:bottom-[3vh] md:w-[min(52vw,68vh,760px)]"
      />

      {/* Layer 1: The Globe (.patch) */}
      <div
        ref={patchRef}
        data-torn="round"
        style={{
          backgroundColor: 'var(--accent)',
          clipPath: TORN_ROUND_CLIP,
          transition: 'background-color 0.9s ease',
        }}
        className="globe-patch hero-globe-enter pointer-events-none absolute left-1/2 bottom-[27vh] z-[12] aspect-square w-[min(90vw,50vh)] md:bottom-[3vh] md:w-[min(52vw,68vh,760px)]"
      >
        <svg
          viewBox="-100 -100 200 200"
          className="h-full w-full"
          aria-hidden="true"
          fill="none"
        >
          <line
            x1="-96"
            y1="0"
            x2="96"
            y2="0"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="1.6"
            strokeDasharray="6 6"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="-81"
            y1="-48"
            x2="81"
            y2="-48"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="-81"
            y1="48"
            x2="81"
            y2="48"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="-50"
            y1="-84"
            x2="50"
            y2="-84"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="-50"
            y1="84"
            x2="50"
            y2="84"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
          />
          {MERIDIAN_INDICES.map((k) => (
            <ellipse
              key={k}
              ref={(el) => {
                meridianRefs.current[k] = el;
              }}
              cx="0"
              cy="0"
              rx="96"
              ry="96"
              stroke="rgba(255,255,255,0.5)"
              strokeWidth="1.6"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>

      {/* Layer 2: Topline, Giant NADHIL wordmark, and stars */}
      <div
        ref={nameGroupRef}
        className="pointer-events-none absolute inset-0 z-[18]"
      >
        <div
          className="hero-ui-enter pointer-events-none absolute left-1/2 top-[max(calc(15vh-24px),76px)] flex w-[min(92vw,1500px)] -translate-x-1/2 items-center justify-between font-wide text-[10px] font-extrabold tracking-[0.06em] text-[#111111] uppercase md:top-[max(calc(16vh-26px),82px)] md:text-[13px]"
          style={{ animationDelay: '720ms' }}
        >
          <span className="md:hidden">SOFTWARE / DATA &amp; AI / QA / PRODUCT</span>
          <span className="hidden md:inline">SOFTWARE / DATA &amp; AI / QA / PRODUCT</span>
          <span className="hidden md:inline tabular-nums">2026</span>
        </div>

        <h1
          aria-label="NADHIL"
          className="pointer-events-none absolute left-1/2 top-[max(15vh,100px)] flex -translate-x-1/2 select-none font-wide text-[17.6vw] font-black leading-[0.82] tracking-[-0.03em] text-[#111111] uppercase md:top-[max(16vh,108px)] md:text-[min(17.5vw,27vh)]"
        >
          {LETTERS.map((letter, idx) => (
            <span
              key={idx}
              ref={(el) => {
                letterRefs.current[idx] = el;
              }}
              className="inline-block overflow-hidden pb-[0.06em]"
            >
              <span
                className="hero-letter-rise inline-block"
                style={{ animationDelay: `${100 + idx * 55}ms` }}
              >
                {letter}
              </span>
            </span>
          ))}
        </h1>

        <div
          aria-hidden="true"
          className="hero-ui-enter pointer-events-none absolute left-1/2 hidden -translate-x-1/2 text-[26px] leading-none tracking-[0.25em] text-[#111111]/85 md:block"
          style={{ top: 'calc(max(16vh, 108px) + min(17.5vw, 27vh) * 0.88)', animationDelay: '780ms' }}
        >
          <span className="hero-star">✸</span>
          <span className="hero-star hero-star-b">✦</span>
          <span className="hero-star">✺</span>
        </div>
      </div>

      {/* Layer 3: Orbiting 4 Character Cutouts */}
      <div ref={orbitRef} className="orbit pointer-events-none absolute inset-0 z-[22]">
        {heroRoles.map((role, i) => (
          <button
            key={role.meta}
            ref={(el) => {
              charRefs.current[i] = el;
            }}
            type="button"
            aria-label={`Show ${role.title}`}
            onClick={() => goToSlide(i)}
            className="char pointer-events-auto absolute left-1/2 bottom-[-2vh] origin-bottom cursor-pointer border-0 bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-[#111111]"
          >
            <span className={`char-body relative block h-full w-auto${i === 0 ? ' hero-photo-enter' : ''}`}>
              <span className="char-bob relative block h-full w-auto">
              {/* Black outline, shown only behind the front photo */}
              <img
                src={role.cutout.replace(/\.(\w+)$/, '-ink.$1')}
                alt=""
                aria-hidden="true"
                draggable={false}
                decoding="async"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="char-ink pointer-events-none absolute inset-0 h-full w-full max-w-none select-none"
              />
              <img
                ref={(el) => {
                  charImgRefs.current[i] = el;
                }}
                src={role.cutout}
                width={PHOTO_SIZE[role.cutout]?.[0]}
                height={PHOTO_SIZE[role.cutout]?.[1]}
                alt={`Nadhil — ${role.title}`}
                loading="eager"
                decoding={i === 0 ? 'sync' : 'async'}
                fetchPriority={i === 0 ? 'high' : 'auto'}
                draggable={false}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth > 0) {
                    natAspectsRef.current[i] = img.naturalHeight / img.naturalWidth;
                  }
                  syncMeasurements();
                  applyLayout(posRef.current);
                }}
                className="relative block h-full w-auto max-w-none select-none pointer-events-none"
              />
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Layer 4: Handwritten note (desktop only) */}
      <div
        ref={noteRef}
        style={{ animationDelay: '840ms' }}
        className="hero-ui-enter pointer-events-none absolute left-[4vw] z-[40] hidden -rotate-4 items-end gap-2 font-hand text-[clamp(22px,1.8vw,28px)] font-bold leading-[1.08] text-[#111111] min-[1100px]:flex"
      >
        <div>
          that&apos;s me!
          <br />
          Muhammad Nadhil Arsy Al-Wafi
        </div>
        <svg
          width="48"
          height="36"
          viewBox="0 0 48 36"
          fill="none"
          aria-hidden="true"
          className="mb-0.5 shrink-0 opacity-85"
        >
          <path
            d="M3 8C15 6 28 12 40 28"
            stroke="#111111"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M32 27L41 29L40 20"
            stroke="#111111"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Layer 5: Selected-object Card (.card) */}
      <div
        ref={cardRef}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return;
          hoveredRef.current = true;
          syncAutoplayState();
        }}
        onPointerLeave={() => {
          hoveredRef.current = false;
          syncAutoplayState();
        }}
        style={{
          outline: '1.5px solid var(--accent)',
          outlineOffset: '7px',
          transition: 'outline-color 0.6s ease',
        }}
        className="hero-ui-enter card absolute left-4 right-4 bottom-[28px] z-[40] bg-white px-[22px] pt-[20px] pb-[18px] shadow-[0_14px_34px_rgba(0,0,0,0.08)] md:left-[4vw] md:right-auto md:bottom-[8vh] md:w-[clamp(316px,31vw,330px)]"
      >
        <span className="sel-handle -top-[12px] -left-[12px]" aria-hidden="true" />
        <span className="sel-handle -top-[12px] left-1/2 -translate-x-1/2" aria-hidden="true" />
        <span className="sel-handle -top-[12px] -right-[12px]" aria-hidden="true" />
        <span className="sel-handle top-1/2 -right-[12px] -translate-y-1/2" aria-hidden="true" />
        <span className="sel-handle -bottom-[12px] -right-[12px]" aria-hidden="true" />
        <span className="sel-handle -bottom-[12px] left-1/2 -translate-x-1/2" aria-hidden="true" />
        <span className="sel-handle -bottom-[12px] -left-[12px]" aria-hidden="true" />
        <span className="sel-handle top-1/2 -left-[12px] -translate-y-1/2" aria-hidden="true" />

        <div key={activeRoleIndex} className="card-text-swap">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#111111]/70 uppercase">
            <span>{activeRole.meta}</span>
            <span className="font-mono tabular-nums">
              {String(activeRoleIndex + 1).padStart(2, '0')}/{String(N).padStart(2, '0')}
            </span>
          </div>

          <h2 className="mt-2 font-wide text-[21px] font-black leading-[1.06] tracking-[-0.02em] text-[#111111] uppercase md:text-[24px]">
            {activeRole.title}
          </h2>

          <p className="mt-2.5 text-[13px] leading-[1.48] text-[#52514C]">{activeRole.desc}</p>
        </div>

        {/* Arrow controls + 4px Web Animations API autoplay progress bar */}
        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => goToSlide(activeIndexRef.current - 1)}
            aria-label="Previous role"
            style={{ boxShadow: '3px 3px 0 #111111', ['--btn-shadow' as string]: '#111111' }}
            className="btn-press inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center border-2 border-[#111111] bg-white text-[#111111] transition-transform duration-100 hover:bg-[#F1F0EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            onClick={() => goToSlide(activeIndexRef.current + 1)}
            aria-label="Next role"
            style={{ boxShadow: '3px 3px 0 #111111', ['--btn-shadow' as string]: '#111111' }}
            className="btn-press inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center border-2 border-[#111111] bg-white text-[#111111] transition-transform duration-100 hover:bg-[#F1F0EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
          </button>

          <a
            href="#projects"
            style={{ boxShadow: '3px 3px 0 var(--accent)' }}
            className="btn-press inline-flex h-[44px] flex-1 items-center justify-center bg-[#111111] px-3 font-wide text-[11px] font-extrabold text-white uppercase whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] md:hidden"
          >
            See my work ↓
          </a>

          <div className="absolute inset-x-0 bottom-0 h-[4px] overflow-hidden bg-[#111111]/14 md:relative md:inset-auto md:ml-1 md:flex-1">
            <div
              ref={progressFillRef}
              style={{
                backgroundColor: 'var(--accent)',
                transformOrigin: 'left center',
                transform: 'scaleX(0)',
                transition: 'background-color 0.6s ease',
              }}
              className="h-full w-full"
            />
          </div>
        </div>

        <div className="mt-4 hidden border-t border-dashed border-[#111111]/25 pt-4 md:flex md:items-center md:gap-3">
          <a
            href="#projects"
            style={{ boxShadow: '3px 3px 0 var(--accent)' }}
            className="btn-press inline-flex h-[42px] items-center justify-center bg-[#111111] px-3 font-wide text-[10.5px] font-extrabold tracking-wide text-white uppercase whitespace-nowrap shrink-0 transition-transform duration-150 hover:translate-x-[1px] hover:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          >
            See my work ↓
          </a>

          <a
            href="#services"
            style={{ boxShadow: '3px 3px 0 var(--accent)' }}
            className="btn-press inline-flex h-[42px] items-center justify-center border-2 border-[#111111] bg-white px-3 font-wide text-[10.5px] font-extrabold tracking-wide text-[#111111] uppercase whitespace-nowrap shrink-0 transition-transform duration-150 hover:translate-x-[1px] hover:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          >
            Work with me
          </a>
        </div>
      </div>

      {/* Layer 6: Sticker Roles list (desktop only) */}
      <div
        role="tablist"
        aria-label="Select focus role"
        style={{ animationDelay: '920ms' }}
        className="hero-ui-enter roles absolute right-[4vw] bottom-[8vh] z-[40] hidden flex-col items-end gap-2.5 md:flex"
      >
        {heroRoles.map((role, idx) => {
          const isActive = idx === activeRoleIndex;
          const rot = idx % 2 === 0 ? '-1.5deg' : '1deg';
          return (
            <button
              key={role.meta}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => goToSlide(idx)}
              style={{ transform: `rotate(${rot})` }}
              className={`cursor-pointer px-4 py-2.5 font-wide text-[11px] font-extrabold tracking-[0.02em] uppercase whitespace-nowrap transition-[transform,background-color,color] duration-200 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                isActive
                  ? 'bg-[#111111] text-white shadow-[0_8px_20px_rgba(0,0,0,0.2)]'
                  : 'bg-white text-[#111111] shadow-[0_6px_16px_rgba(0,0,0,0.09)]'
              }`}
            >
              {isActive && (
                <span
                  style={{ color: 'var(--accent)', transition: 'color 0.6s ease' }}
                  aria-hidden="true"
                  className="mr-1.5"
                >
                  ✦
                </span>
              )}
              <span className="tabular-nums opacity-90">{String(idx + 1).padStart(2, '0')}</span>{' '}
              {role.title}
            </button>
          );
        })}
      </div>
    </section>
  );
}
