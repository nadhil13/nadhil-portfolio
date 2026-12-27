import { useCallback, useEffect, useRef, useState } from 'react';
import { contactLinks, profile } from '../lib/portfolioData';
import { TORN_TOP_CLIP } from '../lib/tornEdges';
import { clamp, computeFooterSunRise, lerp } from '../lib/motion';
import { registerMotionTask } from '../lib/motionLoop';
import { SplitTitle } from './SplitTitle';

function parseSvgElement(markup: string): SVGSVGElement | null {
  const trimmed = markup.trim();
  if (!trimmed.startsWith('<svg') && !trimmed.startsWith('<?xml')) {
    return null;
  }
  const doc = new DOMParser().parseFromString(trimmed, 'image/svg+xml');
  const svg = doc.documentElement;
  if (svg.tagName.toLowerCase() !== 'svg') {
    return null;
  }
  return document.importNode(svg, true) as unknown as SVGSVGElement;
}

export function FooterSection() {
  const footerRef = useRef<HTMLElement | null>(null);
  const mascotHostRef = useRef<HTMLSpanElement | null>(null);
  const sceneHostRef = useRef<HTMLDivElement | null>(null);

  const [mascotReady, setMascotReady] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneInView, setSceneInView] = useState(false);
  const [waving, setWaving] = useState(false);
  const [hopping, setHopping] = useState(false);
  const [blinking, setBlinking] = useState(false);
  const [showBubble, setShowBubble] = useState(false);

  const waveTimerRef = useRef<number | null>(null);
  const hopTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const blinkTimerRef = useRef<number | null>(null);
  const blinkEndTimerRef = useRef<number | null>(null);
  const waveRafRef = useRef<number | null>(null);
  const hopRafRef = useRef<number | null>(null);
  const bubbleRafRef = useRef<number | null>(null);
  const enteredOnceRef = useRef(false);
  const sceneInViewRef = useRef(false);

  const triggerWave = useCallback(() => {
    if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current);
    if (waveRafRef.current !== null) window.cancelAnimationFrame(waveRafRef.current);
    setWaving(false);
    waveRafRef.current = window.requestAnimationFrame(() => {
      setWaving(true);
      waveTimerRef.current = window.setTimeout(() => {
        setWaving(false);
        waveTimerRef.current = null;
      }, 1100);
    });
  }, []);

  const handleMascotClick = useCallback(() => {
    triggerWave();

    if (hopTimerRef.current !== null) window.clearTimeout(hopTimerRef.current);
    if (hopRafRef.current !== null) window.cancelAnimationFrame(hopRafRef.current);
    setHopping(false);
    hopRafRef.current = window.requestAnimationFrame(() => {
      setHopping(true);
      hopTimerRef.current = window.setTimeout(() => {
        setHopping(false);
        hopTimerRef.current = null;
      }, 540);
    });

    if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
    if (bubbleRafRef.current !== null) window.cancelAnimationFrame(bubbleRafRef.current);
    setShowBubble(false);
    bubbleRafRef.current = window.requestAnimationFrame(() => {
      setShowBubble(true);
      bubbleTimerRef.current = window.setTimeout(() => {
        setShowBubble(false);
        bubbleTimerRef.current = null;
      }, 1600);
    });
  }, [triggerWave]);

  // Cleanup animation timers on unmount
  useEffect(() => {
    return () => {
      if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current);
      if (hopTimerRef.current !== null) window.clearTimeout(hopTimerRef.current);
      if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
      if (blinkTimerRef.current !== null) window.clearTimeout(blinkTimerRef.current);
      if (blinkEndTimerRef.current !== null) window.clearTimeout(blinkEndTimerRef.current);
      if (waveRafRef.current !== null) window.cancelAnimationFrame(waveRafRef.current);
      if (hopRafRef.current !== null) window.cancelAnimationFrame(hopRafRef.current);
      if (bubbleRafRef.current !== null) window.cancelAnimationFrame(bubbleRafRef.current);
    };
  }, []);

  // Fetch and inline /mascot.svg untouched so IDs (#pupil-left, #pupil-right, #arm-right, #eyes) work directly
  useEffect(() => {
    const host = mascotHostRef.current;
    if (!host) return;
    let cancelled = false;

    fetch('/mascot.svg')
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (cancelled || !text) return;
        const svg = parseSvgElement(text);
        if (!svg) return;
        svg.setAttribute('aria-hidden', 'true');
        host.replaceChildren(svg);
        setMascotReady(true);
      })
      .catch(() => {
        // Ignore network errors cleanly
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch and inline /footer-scene.svg untouched so #sun keeps fill="var(--accent,#E8392B)"
  useEffect(() => {
    const host = sceneHostRef.current;
    if (!host) return;
    let cancelled = false;

    fetch('/footer-scene.svg')
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (cancelled || !text) return;
        const svg = parseSvgElement(text);
        if (!svg) return;
        svg.setAttribute('role', 'img');
        svg.setAttribute(
          'aria-label',
          'Ink drawing of hills, power lines, sun, birds, and traditional Minangkabau houses by the sea',
        );
        host.replaceChildren(svg);
        setSceneReady(true);
      })
      .catch(() => {
        // Ignore network errors cleanly
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Pause birds drift/flap, eye tracking, and blink loop when footer scene is off-screen
  useEffect(() => {
    const footer = footerRef.current;
    if (!footer || typeof IntersectionObserver === 'undefined') {
      sceneInViewRef.current = true;
      setSceneInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        sceneInViewRef.current = visible;
        setSceneInView(visible);
      },
      { threshold: 0.01, rootMargin: '60px 0px' }
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  // Wave once when the section enters the viewport
  useEffect(() => {
    const footer = footerRef.current;
    if (!footer || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !enteredOnceRef.current) {
          enteredOnceRef.current = true;
          triggerWave();
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(footer);
    return () => observer.disconnect();
  }, [triggerWave]);

  // Blink randomly every 3–6s (#eyes scaleY 1 -> 0.1 -> 1 in 160ms), paused off-screen or when tab is hidden
  useEffect(() => {
    if (!mascotReady || !sceneInView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;

    const clearBlinkTimers = () => {
      if (blinkTimerRef.current !== null) {
        window.clearTimeout(blinkTimerRef.current);
        blinkTimerRef.current = null;
      }
      if (blinkEndTimerRef.current !== null) {
        window.clearTimeout(blinkEndTimerRef.current);
        blinkEndTimerRef.current = null;
      }
    };

    const scheduleBlink = () => {
      if (cancelled || document.hidden) return;
      const delay = 3000 + Math.random() * 3000;
      blinkTimerRef.current = window.setTimeout(() => {
        if (cancelled || document.hidden) return;
        setBlinking(true);
        blinkEndTimerRef.current = window.setTimeout(() => {
          if (cancelled) return;
          setBlinking(false);
          scheduleBlink();
        }, 160);
      }, delay);
    };

    const onVisibility = () => {
      clearBlinkTimers();
      setBlinking(false);
      if (!document.hidden) scheduleBlink();
    };

    document.addEventListener('visibilitychange', onVisibility);
    scheduleBlink();
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      clearBlinkTimers();
      setBlinking(false);
    };
  }, [mascotReady, sceneInView]);

  // Eye tracking via shared rAF loop: lerp pupils by 0.18 toward pointer; touch devices drift gently when idle
  useEffect(() => {
    if (!mascotReady) return;
    const host = mascotHostRef.current;
    const svg = host?.querySelector('svg');
    const pupilLeft = svg?.querySelector('#pupil-left') as SVGGElement | null;
    const pupilRight = svg?.querySelector('#pupil-right') as SVGGElement | null;
    if (!svg || !pupilLeft || !pupilRight) return;

    let curLX = 0;
    let curLY = 0;
    let curRX = 0;
    let curRY = 0;
    let lastL = '';
    let lastR = '';

    const unregister = registerMotionTask((frame) => {
      if (frame.reduced || !sceneInViewRef.current || document.hidden) return;

      const r = svg.getBoundingClientRect();
      const k = r.width / 220;

      let targetLX = 0;
      let targetLY = 0;
      let targetRX = 0;
      let targetRY = 0;

      const idleTouch =
        frame.isTouch && (!frame.hasPointer || frame.now - frame.lastPointerTime > 2600);

      if (idleTouch) {
        const t = frame.now / 1000;
        const gx = Math.cos(t * 0.65) * 4.5;
        const gy = Math.sin(t * 0.45) * 2.8;
        targetLX = gx;
        targetLY = gy;
        targetRX = gx;
        targetRY = gy;
      } else if (frame.hasPointer && k > 0) {
        const dxL = frame.pointerX - (r.left + 88 * k);
        const dyL = frame.pointerY - (r.top + 100 * k);
        const lL = Math.hypot(dxL, dyL) || 1;
        const aL = Math.min(1, lL / 160) * 8;
        targetLX = (dxL / lL) * aL;
        targetLY = (dyL / lL) * aL;

        const dxR = frame.pointerX - (r.left + 130 * k);
        const dyR = frame.pointerY - (r.top + 100 * k);
        const lR = Math.hypot(dxR, dyR) || 1;
        const aR = Math.min(1, lR / 160) * 8;
        targetRX = (dxR / lR) * aR;
        targetRY = (dyR / lR) * aR;
      }

      curLX = lerp(curLX, targetLX, 0.18);
      curLY = lerp(curLY, targetLY, 0.18);
      curRX = lerp(curRX, targetRX, 0.18);
      curRY = lerp(curRY, targetRY, 0.18);

      const nextL = `translate(${curLX.toFixed(2)} ${curLY.toFixed(2)})`;
      const nextR = `translate(${curRX.toFixed(2)} ${curRY.toFixed(2)})`;
      if (nextL !== lastL) {
        pupilLeft.setAttribute('transform', nextL);
        lastL = nextL;
      }
      if (nextR !== lastR) {
        pupilRight.setAttribute('transform', nextR);
        lastR = nextR;
      }
    });

    return unregister;
  }, [mascotReady]);

  // Item 13: Footer scene sun rise (desktop & mobile) + desktop layer parallax by pointer x and scroll
  useEffect(() => {
    if (!sceneReady) return;
    const footer = footerRef.current;
    const host = sceneHostRef.current;
    const svg = host?.querySelector('svg');
    if (!footer || !svg) return;

    const sun = svg.querySelector('#sun') as SVGGElement | null;
    const hillsBack = svg.querySelector('#hills-back') as SVGGElement | null;
    const hillsMid = svg.querySelector('#hills-mid') as SVGGElement | null;
    const front = svg.querySelector('#front') as SVGGElement | null;
    const sea = svg.querySelector('#sea') as SVGGElement | null;

    let smoothPx = 0;
    const lastTransforms = new Map<SVGGElement, string>();

    const setLayerTransform = (el: SVGGElement | null, val: string) => {
      if (!el) return;
      if (lastTransforms.get(el) !== val) {
        lastTransforms.set(el, val);
        if (val) el.setAttribute('transform', val);
        else el.removeAttribute('transform');
      }
    };

    const unregister = registerMotionTask((frame) => {
      if (frame.reduced) {
        setLayerTransform(sun, '');
        setLayerTransform(hillsBack, '');
        setLayerTransform(hillsMid, '');
        setLayerTransform(front, '');
        setLayerTransform(sea, '');
        return;
      }

      const rect = footer.getBoundingClientRect();
      // Only update when near or inside viewport
      if (rect.top > frame.viewportH + 120 || rect.bottom < -120) return;

      const sunRiseY = computeFooterSunRise(rect.top, rect.height, frame.viewportH);

      if (frame.mobile) {
        setLayerTransform(sun, `translate(0 ${sunRiseY.toFixed(2)})`);
        setLayerTransform(hillsBack, '');
        setLayerTransform(hillsMid, '');
        setLayerTransform(front, '');
        setLayerTransform(sea, '');
        return;
      }

      // Desktop horizontal shift combining pointer x and gentle scroll ratio
      const pointerFactor = frame.hoverDevice && frame.hasPointer ? frame.nx : 0;
      const scrollFactor = clamp((frame.viewportH - rect.top) / (frame.viewportH + rect.height), 0, 1) * 2 - 1;
      const target = clamp(pointerFactor * 0.75 + scrollFactor * 0.25, -1, 1);
      smoothPx = lerp(smoothPx, target, 0.08);
      if (Math.abs(smoothPx) < 0.001) smoothPx = 0;

      setLayerTransform(sun, `translate(${(smoothPx * -10).toFixed(2)} ${sunRiseY.toFixed(2)})`);
      setLayerTransform(hillsBack, `translate(${(smoothPx * -6).toFixed(2)} 0)`);
      setLayerTransform(hillsMid, `translate(${(smoothPx * 4).toFixed(2)} 0)`);
      setLayerTransform(front, `translate(${(smoothPx * 10).toFixed(2)} 0)`);
      setLayerTransform(sea, `translate(${(smoothPx * 14).toFixed(2)} 0)`);
    });

    return unregister;
  }, [sceneReady]);

  return (
    <footer
      ref={footerRef}
      id="contact"
      data-torn="top"
      className="band relative w-full overflow-hidden bg-[#111111] px-[5vw] pt-[120px] pb-0 text-center text-[#F1F0EC]"
      style={{ clipPath: TORN_TOP_CLIP }}
    >
      <SplitTitle
        text="LET'S CONNECT"
        ariaLabel="LET'S CONNECT"
        trailingStar
        className="h font-wide font-black uppercase leading-[0.95] tracking-[-0.02em] text-[#F1F0EC]"
        style={{ fontSize: 'clamp(40px, 7.6vw, 112px)' }}
      />

      <p
        className="mt-4 font-hand text-[28px] font-bold leading-tight"
        style={{ color: 'color-mix(in srgb, var(--accent) 65%, white)' }}
      >
        internship, project, or just say hi :)
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        {contactLinks.map((link) => {
          const isExternal = link.url.startsWith('http');
          return (
            <a
              key={link.label}
              href={link.url}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener' : undefined}
              className="contact-btn"
            >
              {link.label}
            </a>
          );
        })}
      </div>

      <div className="contact-mascot-wrap">
        <button
          type="button"
          aria-label="Wave at the mascot"
          onClick={handleMascotClick}
          className={`contact-mascot-btn${waving ? ' is-waving' : ''}${hopping ? ' is-hopping' : ''}${blinking ? ' is-blinking' : ''}`}
        >
          <span ref={mascotHostRef} className="block w-full" />
        </button>
        {showBubble && (
          <span role="status" className="mascot-bubble">
            say hi! 👋
          </span>
        )}
      </div>

      <div
        className="footer-scene-wrap"
        data-scene-paused={sceneInView ? 'false' : 'true'}
      >
        <div ref={sceneHostRef} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 text-left font-wide text-[12px] font-bold uppercase tracking-[0.02em] text-[#F1F0EC]">
        <span>© 2026 {profile.full_name}</span>
        <span>✸ Software · Data &amp; AI · QA · Product</span>
      </div>
    </footer>
  );
}
