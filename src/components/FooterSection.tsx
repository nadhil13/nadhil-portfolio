import { useCallback, useEffect, useRef, useState } from 'react';
import { contactLinks, CV_URL, profile } from '../lib/portfolioData';
import { TORN_TOP_CLIP } from '../lib/tornEdges';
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

// LIVING FOOTER: takes the text of /footer-scene.svg, splits it into layers, brings them to life.
// Every loop moves only transform or opacity, so the GPU does the work and it stays smooth on phones.
function livingFooter(box: HTMLElement, svgText: string) {
  const INK = '#F1F0EC';
  const src = new DOMParser().parseFromString(svgText, 'image/svg+xml').documentElement;
  const xml = (q: string | Element) =>
    new XMLSerializer().serializeToString(typeof q === 'string' ? src.querySelector(q)! : q);
  const pc = (v: number, t: number) => ((v / t) * 100).toFixed(3) + '%';
  // a small svg that shows only the area x,y,w,h of the 1440 x 520 drawing, placed at its original spot
  const part = (x: number, y: number, w: number, h: number, art: string, cls = '', css = '') =>
    `<div class="${cls}" style="position:absolute;left:${pc(x, 1440)};top:${pc(y, 520)};width:${pc(w, 1440)};height:${pc(h, 520)};${css}"><svg viewBox="${x} ${y} ${w} ${h}" fill="none">${art}</svg></div>`;
  const layer = (depth: number, cls: string, html: string) =>
    `<div class="fs-l" data-depth="${depth}"><div class="fs-in ${cls}">${html}</div></div>`;
  const full = (art: string) => `<svg viewBox="0 0 1440 520" fill="none">${art}</svg>`;

  // stars, clouds, birds
  const star = (x: number, y: number, r: number) =>
    `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${INK}"/>`;
  const stars = (
    [
      [
        [90, 60, 7],
        [420, 30, 5],
        [830, 48, 7],
        [1260, 34, 6],
      ],
      [
        [210, 118, 5],
        [560, 22, 6],
        [940, 96, 5],
        [1390, 90, 7],
      ],
      [
        [320, 78, 7],
        [30, 150, 5],
        [700, 26, 5],
        [1190, 70, 5],
      ],
    ] as [number, number, number][][]
  )
    .map(
      (g, i) =>
        `<div class="fs-tw" style="animation-delay:${-i * 1.5}s">${full(g.map((s) => star(...s)).join(''))}</div>`
    )
    .join('');
  const cloud =
    '<path d="M14 44H118Q134 44 132 32 128 20 114 23 108 4 86 8 72-4 56 10 38 6 34 22 14 18 10 32 8 44 14 44Z" fill="#111" stroke="#F1F0EC" stroke-opacity=".55" stroke-width="2" stroke-linejoin="round"/>';
  const clouds = [
    [34, 1, 96, 12],
    [96, 0.7, 130, 70],
    [12, 0.55, 160, 118],
  ]
    .map(
      ([y, s, d, o]) =>
        `<div class="fs-go" style="animation-duration:${d}s;animation-delay:${-o}s"><div style="position:absolute;left:0;top:${pc(y, 520)};width:${9.8 * s}%"><svg viewBox="0 -4 142 52" fill="none">${cloud}</svg></div></div>`
    )
    .join('');
  const flock = (list: [number, number, number][], y: number, d: number, o: number) =>
    `<div class="fs-go" style="animation-duration:${d}s;animation-delay:${-o}s"><div class="fs-glide" style="top:${pc(y, 520)}">` +
    list
      .map(
        ([x, dy, s], i) =>
          `<div class="fs-bird" style="left:${x}%;top:${dy}%;width:${2.3 * s}%;animation-delay:${-i * 0.37}s"><svg viewBox="-2 -10 36 14" fill="none"><path d="M0 0q8-9 16 0q8-9 16 0" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/></svg></div>`
      )
      .join('') +
    '</div></div>';
  const birds =
    flock(
      [
        [6, 0, 1],
        [3, 4, 0.8],
        [9, 5, 0.8],
        [0, 8, 0.7],
      ],
      70,
      46,
      18
    ) +
    flock(
      [
        [2, 0, 0.7],
        [5, 3, 0.6],
      ],
      128,
      62,
      44
    );

  // palms: the trunk sways from its base, the leaves move a little more
  const front = src.querySelector('#front')!;
  const palmGroup = front.lastElementChild!;
  const palms = [...palmGroup.children].map((p) => p.cloneNode() as Element);
  palmGroup.remove();
  const palmHtml = [0, 1, 2, 3]
    .map((i) => {
      const set = palms.slice(i * 8, i * 8 + 8);
      const n = set[0].getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number);
      const [bx, by, , , cx, cy] = n;
      const x = Math.min(bx, cx) - 62;
      const y = cy - 40;
      const w = Math.abs(bx - cx) + 124;
      const h = by - y + 4;
      const g = (a: Element[]) => `<g stroke="${INK}" stroke-linecap="round">${a.map(xml).join('')}</g>`;
      const inner = `<svg viewBox="${x} ${y} ${w} ${h}" fill="none">${g(set.slice(0, 1))}</svg><div class="fs-crown" style="transform-origin:${pc(cx - x, w)} ${pc(cy - y, h)};animation-delay:${-i * 0.8}s"><svg viewBox="${x} ${y} ${w} ${h}" fill="none">${g(set.slice(1))}</svg></div>`;
      return `<div class="fs-palm" style="left:${pc(x, 1440)};top:${pc(y, 520)};width:${pc(w, 1440)};height:${pc(h, 520)};transform-origin:${pc(bx - x, w)} 100%;animation-delay:${-i * 1.3}s">${inner}</div>`;
    })
    .join('');
  [...front.querySelectorAll('rect')].forEach((r, i) => {
    r.setAttribute('class', 'fs-win');
    r.setAttribute('style', `transition-delay:${1.5 + i * 0.16}s`);
  });

  // sea: the wave pattern repeats every 86 units, so moving by 86 loops without a jump
  const waves = (rows: [number, number][], op: number) => {
    let d = '';
    rows.forEach(([y, o]) => {
      for (let x = -106 + o; x < 1560; x += 86) d += `M${x},${y}q11,-6 22,0t22,0`;
    });
    return `<path d="${d}" stroke="${INK}" stroke-opacity="${op}" stroke-width="1.7"/>`;
  };
  const sea = (rows: [number, number][], op: number, cls: string) =>
    `<div class="${cls}">${`<svg viewBox="-86 466 1612 54" fill="none">${waves(rows, op)}</svg>`}</div>`;
  const glints = [
    [1048, 477, 74],
    [1062, 487, 52],
    [1040, 497, 88],
    [1066, 507, 40],
  ]
    .map(([x, y, w], i) =>
      part(
        x,
        y - 2,
        w,
        4,
        `<path d="M${x + 2} ${y}H${x + w - 2}" stroke="var(--accent,#E8392B)" stroke-width="3" stroke-linecap="round"/>`,
        'fs-glint',
        `animation-delay:${-i * 0.7}s`
      )
    )
    .join('');
  const boat = `<div class="fs-go" style="animation-duration:80s;animation-delay:-26s"><div class="fs-bob"><svg viewBox="0 0 84 64" fill="#111" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M40 4V46"/><path d="M44 6Q74 24 72 42H44Z" fill="var(--accent,#E8392B)"/><path d="M36 12Q18 28 14 42H36Z"/><path d="M2 44Q42 52 82 42 76 60 62 60H22Q8 60 2 44Z"/><circle cx="22" cy="53" r="2" fill="#FFD54A" stroke="none"/></svg></div></div>`;

  // electricity: sparks run along the real power lines, from tower to tower
  const seg = [
    ...src
      .querySelector('#hills-mid path')!
      .getAttribute('d')!
      .matchAll(/M(-?[\d.]+),(-?[\d.]+)Q(-?[\d.]+),(-?[\d.]+) (-?[\d.]+),(-?[\d.]+)/g),
  ].map((m) => m.slice(1).map(Number));
  const wire = (start: number) => {
    const pts: [number, number][] = [];
    let s: number[] | undefined = seg[start];
    while (s) {
      for (let k = 0; k < 10; k++) {
        const t = k / 10;
        const u = 1 - t;
        pts.push([
          u * u * s[0] + 2 * u * t * s[2] + t * t * s[4],
          u * u * s[1] + 2 * u * t * s[3] + t * t * s[5],
        ]);
      }
      s = seg.find((n) => n[0] === s![4] && n[1] === s![5]);
    }
    return pts;
  };
  const sparks = '<i class="fs-spark"></i>'.repeat(6);

  box.innerHTML =
    `<div class="fs fs-wait" role="img" aria-label="Animated ink drawing of hills, power lines and Minangkabau houses by the sea"><div class="fs-stage" aria-hidden="true">` +
    layer(-4, '', stars + clouds) +
    layer(
      -9,
      'fs-sun',
      part(
        985,
        50,
        200,
        200,
        '<circle cx="1085" cy="150" r="76" stroke="var(--accent,#E8392B)" stroke-width="2"/>',
        'fs-ring'
      ) +
        part(
          985,
          50,
          200,
          200,
          '<circle cx="1085" cy="150" r="76" stroke="var(--accent,#E8392B)" stroke-width="2"/>',
          'fs-ring',
          'animation-delay:-2.5s'
        ) +
        part(1005, 70, 160, 160, xml('#sun'))
    ) +
    layer(-7, '', birds) +
    layer(-5, 'fs-up1', full(xml('#hills-back'))) +
    layer(4, 'fs-up2', full(xml('#hills-mid')) + sparks) +
    layer(9, 'fs-up3', full(xml('#front')) + palmHtml) +
    layer(
      13,
      '',
      '<div class="fs-water"></div>' +
        sea(
          [
            [478, 0],
            [498, 20],
          ],
          0.5,
          'fs-sea a'
        ) +
        glints +
        boat +
        sea(
          [
            [488, 43],
            [508, 60],
            [518, 8],
          ],
          0.8,
          'fs-sea b'
        )
    ) +
    '</div></div>';

  const fs = box.firstElementChild as HTMLElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) {
    fs.classList.remove('fs-wait');
    return () => {};
  }
  const anims = [...fs.querySelectorAll<HTMLElement>('.fs-spark')].map((el, i) => {
    const lane = i >> 1;
    const tail = i % 2;
    const a = wire([0, 3, 4][lane]);
    el.style.setProperty('--s', String(1 - tail * 0.4));
    return el.animate(
      a.map(([x, y]) => ({
        transform: `translate(${(x / 14.4).toFixed(3)}cqw,${(y / 14.4).toFixed(3)}cqw)`,
      })),
      {
        duration: [9000, 12000, 10500][lane],
        delay: 700 + lane * 2600 + tail * 90,
        iterations: Infinity,
        fill: 'backwards',
      }
    );
  });
  anims.forEach((a) => a.pause());
  // run only while the footer is on screen
  let seen = false;
  let raf = 0;
  let nx = 0;
  let tx = 0;
  const layers = [...fs.querySelectorAll<HTMLElement>('.fs-l')];
  const step = () => {
    nx += (tx - nx) * 0.07;
    layers.forEach((l) => {
      l.style.transform = `translate3d(${(nx * Number(l.dataset.depth)).toFixed(2)}px,0,0)`;
    });
    raf = seen && Math.abs(tx - nx) > 0.002 ? requestAnimationFrame(step) : 0;
  };
  const syncRun = () => {
    const active = seen && !document.hidden;
    fs.classList.toggle('fs-run', active);
    anims.forEach((a) => (active ? a.play() : a.pause()));
    if (!active && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    syncRun();
  });
  io.observe(fs);
  const enter = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        fs.classList.remove('fs-wait');
        enter.disconnect();
      }
    },
    { threshold: 0.25 }
  );
  enter.observe(fs);
  const onPointerMove = (e: PointerEvent) => {
    tx = (e.clientX / innerWidth) * 2 - 1;
    if (seen && !document.hidden && !raf) raf = requestAnimationFrame(step);
  };
  const canHover = matchMedia('(hover: hover)').matches;
  if (canHover) addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', syncRun);
  return () => {
    if (raf) cancelAnimationFrame(raf);
    anims.forEach((a) => a.cancel());
    io.disconnect();
    enter.disconnect();
    if (canHover) removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('visibilitychange', syncRun);
  };
}

// MASCOT EYES + BLINK without a permanent loop: they move only when there is something to look at.
function mascotEyes(svg: SVGSVGElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const pupils: [SVGGElement, number][] = (
    [
      ['#pupil-left', 88],
      ['#pupil-right', 130],
    ] as [string, number][]
  ).map(([q, x]) => [svg.querySelector(q) as SVGGElement, x]);
  const eyes = svg.querySelector('#eyes') as SVGGElement;
  let seen = false;
  let last = 0;
  let busy = false;
  let blinkAt = 0;
  pupils.forEach(([p]) => {
    p.style.transition = 'transform .25s ease-out';
  });
  eyes.style.transformOrigin = '109px 100px';
  eyes.style.transition = 'transform .08s';
  const look = (px: number, py: number) => {
    const r = svg.getBoundingClientRect();
    const k = r.width / 220;
    pupils.forEach(([p, ex]) => {
      const dx = px - (r.left + ex * k);
      const dy = py - (r.top + 100 * k);
      const l = Math.hypot(dx, dy) || 1;
      const a = Math.min(1, l / 160) * 8;
      p.style.transform = `translate(${((dx / l) * a).toFixed(1)}px,${((dy / l) * a).toFixed(1)}px)`;
    });
  };
  const onPoint = (e: PointerEvent) => {
    last = performance.now();
    if (!seen || busy) return;
    busy = true;
    requestAnimationFrame(() => {
      busy = false;
      look(e.clientX, e.clientY);
    });
  };
  addEventListener('pointermove', onPoint, { passive: true });
  addEventListener('pointerdown', onPoint, { passive: true });
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
  });
  io.observe(svg);
  const timer = setInterval(() => {
    if (!seen || document.hidden) return;
    const now = performance.now();
    if (now - last > 3000) {
      const a = Math.random() * 6.28;
      pupils.forEach(([p]) => {
        p.style.transform = `translate(${(Math.cos(a) * 6).toFixed(1)}px,${(Math.sin(a) * 4).toFixed(1)}px)`;
      });
    }
    if (now > blinkAt) {
      blinkAt = now + 3000 + Math.random() * 3000;
      eyes.style.transform = 'scaleY(.1)';
      setTimeout(() => {
        eyes.style.transform = '';
      }, 140);
    }
  }, 1700);
  return () => {
    clearInterval(timer);
    io.disconnect();
    removeEventListener('pointermove', onPoint);
    removeEventListener('pointerdown', onPoint);
  };
}

export function FooterSection() {
  const footerRef = useRef<HTMLElement | null>(null);
  const mascotHostRef = useRef<HTMLSpanElement | null>(null);
  const sceneBoxRef = useRef<HTMLDivElement | null>(null);
  const mascotInitRef = useRef(false);
  const sceneInitRef = useRef(false);

  const [waving, setWaving] = useState(false);
  const [hopping, setHopping] = useState(false);
  const [showBubble, setShowBubble] = useState(false);

  const waveTimerRef = useRef<number | null>(null);
  const hopTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const waveRafRef = useRef<number | null>(null);
  const hopRafRef = useRef<number | null>(null);
  const bubbleRafRef = useRef<number | null>(null);
  const enteredOnceRef = useRef(false);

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
      if (waveRafRef.current !== null) window.cancelAnimationFrame(waveRafRef.current);
      if (hopRafRef.current !== null) window.cancelAnimationFrame(hopRafRef.current);
      if (bubbleRafRef.current !== null) window.cancelAnimationFrame(bubbleRafRef.current);
    };
  }, []);

  // Fetch and inline /mascot.svg once, then attach mascotEyes(svg)
  useEffect(() => {
    const host = mascotHostRef.current;
    if (!host || mascotInitRef.current) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    fetch('/mascot.svg')
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (cancelled || !text || mascotInitRef.current) return;
        const svg = parseSvgElement(text);
        if (!svg) return;
        svg.setAttribute('aria-hidden', 'true');
        host.replaceChildren(svg);
        mascotInitRef.current = true;
        cleanup = mascotEyes(svg);
      })
      .catch(() => {
        // Ignore network errors cleanly
      });

    return () => {
      cancelled = true;
      cleanup?.();
      if (cleanup) mascotInitRef.current = false;
    };
  }, []);

  // Fetch /footer-scene.svg once and hand it to livingFooter(sceneBox, svgText)
  useEffect(() => {
    const box = sceneBoxRef.current;
    if (!box || sceneInitRef.current) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    fetch('/footer-scene.svg')
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (cancelled || !text || sceneInitRef.current) return;
        sceneInitRef.current = true;
        cleanup = livingFooter(box, text);
      })
      .catch(() => {
        // Ignore network errors cleanly
      });

    return () => {
      cancelled = true;
      cleanup?.();
      if (cleanup) sceneInitRef.current = false;
    };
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
      { threshold: 0.25 }
    );

    observer.observe(footer);
    return () => observer.disconnect();
  }, [triggerWave]);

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
              download={link.url === CV_URL ? true : undefined}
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
          className={`contact-mascot-btn${waving ? ' is-waving' : ''}${hopping ? ' is-hopping' : ''}`}
        >
          <span ref={mascotHostRef} className="block w-full" />
        </button>
        {showBubble && (
          <span role="status" className="mascot-bubble">
            say hi! 👋
          </span>
        )}
      </div>

      <div ref={sceneBoxRef} className="-mx-[5vw] w-[calc(100%+10vw)]" />

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 text-left font-wide text-[12px] font-bold uppercase tracking-[0.02em] text-[#F1F0EC]">
        <span className="whitespace-nowrap max-sm:text-[min(12px,3vw)]">© 2026 {profile.full_name}</span>
        <span>✸ Software · Data &amp; AI · QA · Product</span>
      </div>
    </footer>
  );
}
