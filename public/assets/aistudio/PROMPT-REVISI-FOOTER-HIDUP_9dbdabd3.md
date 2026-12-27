# REVISION: LIVING FOOTER (footer drawing and mascot in #contact only)

GOAL: the footer drawing comes alive, smooth and calm, on every device. The attached image shows the final look.

DO NOT CHANGE anything else: the "LET'S CONNECT" title, buttons, mascot drawing, copyright row, colours, fonts, other sections, and the files footer-scene.svg and mascot.svg stay exactly as they are.

WHAT MOVES:
1. When the footer enters the screen: the sun rises behind the hills, the hills and houses slide up, then the house windows light up one by one.
2. Yellow sparks of electricity travel along the real power lines, from tower to tower.
3. Two rows of waves flow in opposite directions, a small sailing boat crosses the sea, the sun glitters on the water.
4. Palm trees sway in the wind, birds fly across the sky and flap, clouds drift, stars twinkle, thin rings glow around the sun.
5. On a computer the layers shift slightly with the mouse, which gives depth.
6. The mascot looks around, follows the pointer and blinks.

HOW TO BUILD IT:
- Use the code below as it is. Do not redraw, simplify or rewrite it, and do not add an animation library.
- Remove the old footer motion first: the old parallax, bird, sun and wave animations, the old mascot eye and blink loop, and the old CSS that sizes the footer svg (including the 940px mobile rule). The new code already does all of it.
- Load /footer-scene.svg with fetch as text, then call livingFooter(sceneBox, svgText). sceneBox is the empty full-width element that held the drawing. It must span the full width of the section.
- After mascot.svg is in the page, call mascotEyes(mascotSvg). Keep the existing wave on enter, and the hop and speech bubble on click.
- In React: call both once inside useEffect with a ref, guard against running twice (StrictMode), and never render children inside sceneBox.
- The sun, boat sail and glitter use var(--accent), so they follow the role colour.

JAVASCRIPT:

// LIVING FOOTER: takes the text of /footer-scene.svg, splits it into layers, brings them to life.
// Every loop moves only transform or opacity, so the GPU does the work and it stays smooth on phones.
function livingFooter(box, svgText) {
  const NS = 'http://www.w3.org/2000/svg', INK = '#F1F0EC';
  const src = new DOMParser().parseFromString(svgText, 'image/svg+xml').documentElement;
  const xml = q => new XMLSerializer().serializeToString(typeof q === 'string' ? src.querySelector(q) : q);
  const pc = (v, t) => (v / t * 100).toFixed(3) + '%';
  // a small svg that shows only the area x,y,w,h of the 1440 x 520 drawing, placed at its original spot
  const part = (x, y, w, h, art, cls = '', css = '') =>
    `<div class="${cls}" style="position:absolute;left:${pc(x, 1440)};top:${pc(y, 520)};width:${pc(w, 1440)};height:${pc(h, 520)};${css}"><svg viewBox="${x} ${y} ${w} ${h}" fill="none">${art}</svg></div>`;
  const layer = (depth, cls, html) => `<div class="fs-l" data-depth="${depth}"><div class="fs-in ${cls}">${html}</div></div>`;
  const full = art => `<svg viewBox="0 0 1440 520" fill="none">${art}</svg>`;

  // stars, clouds, birds
  const star = (x, y, r) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${INK}"/>`;
  const stars = [[[90, 60, 7], [420, 30, 5], [830, 48, 7], [1260, 34, 6]], [[210, 118, 5], [560, 22, 6], [940, 96, 5], [1390, 90, 7]], [[320, 78, 7], [30, 150, 5], [700, 26, 5], [1190, 70, 5]]]
    .map((g, i) => `<div class="fs-tw" style="animation-delay:${-i * 1.5}s">${full(g.map(s => star(...s)).join(''))}</div>`).join('');
  const cloud = '<path d="M14 44H118Q134 44 132 32 128 20 114 23 108 4 86 8 72-4 56 10 38 6 34 22 14 18 10 32 8 44 14 44Z" fill="#111" stroke="#F1F0EC" stroke-opacity=".55" stroke-width="2" stroke-linejoin="round"/>';
  const clouds = [[34, 1, 96, 12], [96, .7, 130, 70], [12, .55, 160, 118]]
    .map(([y, s, d, o]) => `<div class="fs-go" style="animation-duration:${d}s;animation-delay:${-o}s"><div style="position:absolute;left:0;top:${pc(y, 520)};width:${9.8 * s}%"><svg viewBox="0 -4 142 52" fill="none">${cloud}</svg></div></div>`).join('');
  const flock = (list, y, d, o) => `<div class="fs-go" style="animation-duration:${d}s;animation-delay:${-o}s"><div class="fs-glide" style="top:${pc(y, 520)}">` +
    list.map(([x, dy, s], i) => `<div class="fs-bird" style="left:${x}%;top:${dy}%;width:${2.3 * s}%;animation-delay:${-i * .37}s"><svg viewBox="-2 -10 36 14" fill="none"><path d="M0 0q8-9 16 0q8-9 16 0" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/></svg></div>`).join('') + '</div></div>';
  const birds = flock([[6, 0, 1], [3, 4, .8], [9, 5, .8], [0, 8, .7]], 70, 46, 18) + flock([[2, 0, .7], [5, 3, .6]], 128, 62, 44);

  // palms: the trunk sways from its base, the leaves move a little more
  const front = src.querySelector('#front'), palmGroup = front.lastElementChild, palms = [...palmGroup.children].map(p => p.cloneNode());
  palmGroup.remove();
  const palmHtml = [0, 1, 2, 3].map(i => {
    const set = palms.slice(i * 8, i * 8 + 8), n = set[0].getAttribute('d').match(/-?[\d.]+/g).map(Number);
    const [bx, by, , , cx, cy] = n, x = Math.min(bx, cx) - 62, y = cy - 40, w = Math.abs(bx - cx) + 124, h = by - y + 4;
    const g = a => `<g stroke="${INK}" stroke-linecap="round">${a.map(xml).join('')}</g>`;
    const inner = `<svg viewBox="${x} ${y} ${w} ${h}" fill="none">${g(set.slice(0, 1))}</svg><div class="fs-crown" style="transform-origin:${pc(cx - x, w)} ${pc(cy - y, h)};animation-delay:${-i * .8}s"><svg viewBox="${x} ${y} ${w} ${h}" fill="none">${g(set.slice(1))}</svg></div>`;
    return `<div class="fs-palm" style="left:${pc(x, 1440)};top:${pc(y, 520)};width:${pc(w, 1440)};height:${pc(h, 520)};transform-origin:${pc(bx - x, w)} 100%;animation-delay:${-i * 1.3}s">${inner}</div>`;
  }).join('');
  [...front.querySelectorAll('rect')].forEach((r, i) => { r.setAttribute('class', 'fs-win'); r.setAttribute('style', `transition-delay:${1.5 + i * .16}s`); });

  // sea: the wave pattern repeats every 86 units, so moving by 86 loops without a jump
  const waves = (rows, op) => { let d = ''; rows.forEach(([y, o]) => { for (let x = -106 + o; x < 1560; x += 86) d += `M${x},${y}q11,-6 22,0t22,0`; }); return `<path d="${d}" stroke="${INK}" stroke-opacity="${op}" stroke-width="1.7"/>`; };
  const sea = (rows, op, cls) => `<div class="${cls}">${`<svg viewBox="-86 466 1612 54" fill="none">${waves(rows, op)}</svg>`}</div>`;
  const glints = [[1048, 477, 74], [1062, 487, 52], [1040, 497, 88], [1066, 507, 40]].map(([x, y, w], i) => part(x, y - 2, w, 4, `<path d="M${x + 2} ${y}H${x + w - 2}" stroke="var(--accent,#E8392B)" stroke-width="3" stroke-linecap="round"/>`, 'fs-glint', `animation-delay:${-i * .7}s`)).join('');
  const boat = `<div class="fs-go" style="animation-duration:80s;animation-delay:-26s"><div class="fs-bob"><svg viewBox="0 0 84 64" fill="#111" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M40 4V46"/><path d="M44 6Q74 24 72 42H44Z" fill="var(--accent,#E8392B)"/><path d="M36 12Q18 28 14 42H36Z"/><path d="M2 44Q42 52 82 42 76 60 62 60H22Q8 60 2 44Z"/><circle cx="22" cy="53" r="2" fill="#FFD54A" stroke="none"/></svg></div></div>`;

  // electricity: sparks run along the real power lines, from tower to tower
  const seg = [...src.querySelector('#hills-mid path').getAttribute('d').matchAll(/M(-?[\d.]+),(-?[\d.]+)Q(-?[\d.]+),(-?[\d.]+) (-?[\d.]+),(-?[\d.]+)/g)].map(m => m.slice(1).map(Number));
  const wire = start => { const pts = []; let s = seg[start]; while (s) { for (let k = 0; k < 10; k++) { const t = k / 10, u = 1 - t; pts.push([u * u * s[0] + 2 * u * t * s[2] + t * t * s[4], u * u * s[1] + 2 * u * t * s[3] + t * t * s[5]]); } s = seg.find(n => n[0] === s[4] && n[1] === s[5]); } return pts; };
  const sparks = '<i class="fs-spark"></i>'.repeat(6);

  box.innerHTML = `<div class="fs fs-wait" role="img" aria-label="Animated ink drawing of hills, power lines and Minangkabau houses by the sea"><div class="fs-stage" aria-hidden="true">` +
    layer(-4, '', stars + clouds) +
    layer(-9, 'fs-sun', part(985, 50, 200, 200, '<circle cx="1085" cy="150" r="76" stroke="var(--accent,#E8392B)" stroke-width="2"/>', 'fs-ring') + part(985, 50, 200, 200, '<circle cx="1085" cy="150" r="76" stroke="var(--accent,#E8392B)" stroke-width="2"/>', 'fs-ring', 'animation-delay:-2.5s') + part(1005, 70, 160, 160, xml('#sun'))) +
    layer(-7, '', birds) +
    layer(-5, 'fs-up1', full(xml('#hills-back'))) +
    layer(4, 'fs-up2', full(xml('#hills-mid')) + sparks) +
    layer(9, 'fs-up3', full(xml('#front')) + palmHtml) +
    layer(13, '', '<div class="fs-water"></div>' + sea([[478, 0], [498, 20]], .5, 'fs-sea a') + glints + boat + sea([[488, 43], [508, 60], [518, 8]], .8, 'fs-sea b')) +
    '</div></div>';

  const fs = box.firstElementChild, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) { fs.classList.remove('fs-wait'); return; }
  const anims = [...fs.querySelectorAll('.fs-spark')].map((el, i) => {
    const lane = i >> 1, tail = i % 2, a = wire([0, 3, 4][lane]);
    el.style.setProperty('--s', 1 - tail * .4);
    return el.animate(a.map(([x, y]) => ({ transform: `translate(${(x / 14.4).toFixed(3)}cqw,${(y / 14.4).toFixed(3)}cqw)` })), { duration: [9000, 12000, 10500][lane], delay: 700 + lane * 2600 + tail * 90, iterations: Infinity, fill: 'backwards' });
  });
  anims.forEach(a => a.pause());
  // run only while the footer is on screen
  let seen = false, raf = 0, nx = 0, tx = 0;
  const layers = [...fs.querySelectorAll('.fs-l')];
  const step = () => { nx += (tx - nx) * .07; layers.forEach(l => { l.style.transform = `translate3d(${(nx * l.dataset.depth).toFixed(2)}px,0,0)`; }); raf = seen && Math.abs(tx - nx) > .002 ? requestAnimationFrame(step) : 0; };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; fs.classList.toggle('fs-run', seen); anims.forEach(a => seen ? a.play() : a.pause()); }).observe(fs);
  const enter = new IntersectionObserver(([e]) => { if (e.isIntersecting) { fs.classList.remove('fs-wait'); enter.disconnect(); } }, { threshold: .25 });
  enter.observe(fs);
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; if (seen && !raf) raf = requestAnimationFrame(step); }, { passive: true });
}

// MASCOT EYES + BLINK without a permanent loop: they move only when there is something to look at.
function mascotEyes(svg) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pupils = [['#pupil-left', 88], ['#pupil-right', 130]].map(([q, x]) => [svg.querySelector(q), x]), eyes = svg.querySelector('#eyes');
  let seen = false, last = 0, busy = false, blinkAt = 0;
  pupils.forEach(([p]) => { p.style.transition = 'transform .25s ease-out'; });
  eyes.style.transformOrigin = '109px 100px'; eyes.style.transition = 'transform .08s';
  const look = (px, py) => { const r = svg.getBoundingClientRect(), k = r.width / 220;
    pupils.forEach(([p, ex]) => { const dx = px - (r.left + ex * k), dy = py - (r.top + 100 * k), l = Math.hypot(dx, dy) || 1, a = Math.min(1, l / 160) * 8; p.style.transform = `translate(${(dx / l * a).toFixed(1)}px,${(dy / l * a).toFixed(1)}px)`; }); };
  const onPoint = e => { last = performance.now(); if (!seen || busy) return; busy = true; requestAnimationFrame(() => { busy = false; look(e.clientX, e.clientY); }); };
  addEventListener('pointermove', onPoint, { passive: true }); addEventListener('pointerdown', onPoint, { passive: true });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(svg);
  setInterval(() => { if (!seen || document.hidden) return; const now = performance.now();
    if (now - last > 3000) { const a = Math.random() * 6.28; pupils.forEach(([p]) => { p.style.transform = `translate(${(Math.cos(a) * 6).toFixed(1)}px,${(Math.sin(a) * 4).toFixed(1)}px)`; }); }
    if (now > blinkAt) { blinkAt = now + 3000 + Math.random() * 3000; eyes.style.transform = 'scaleY(.1)'; setTimeout(() => { eyes.style.transform = ''; }, 140); }
  }, 1700);
}

CSS:

.fs{position:relative;overflow:hidden;contain:layout paint;pointer-events:none}
.fs-stage{position:relative;width:103%;margin-left:-1.5%;aspect-ratio:1440/520;container-type:inline-size}
.fs-stage svg{display:block;width:100%;height:100%;overflow:visible}
.fs-l,.fs-in,.fs-tw,.fs-go,.fs-crown{position:absolute;inset:0}
.fs-in{transition:transform 1.8s cubic-bezier(.22,1,.36,1)}
.fs-wait .fs-sun{transform:translateY(34%)}.fs-wait .fs-up1{transform:translateY(7%)}.fs-wait .fs-up2{transform:translateY(12%)}.fs-wait .fs-up3{transform:translateY(17%)}
.fs-sun{transition-duration:2.6s}
.fs-win{transition:fill-opacity .5s}.fs-wait .fs-win{fill-opacity:.06}
.fs-water{position:absolute;left:0;right:0;top:90.4%;bottom:-2px;background:#111}
.fs-sea{position:absolute;left:-5.972%;top:89.615%;width:111.944%;height:10.385%}
.fs-palm{position:absolute}
.fs-glide{position:absolute;left:0;width:100%;height:100%}
.fs-bird{position:absolute;transform-origin:50% 90%}
.fs-bob{position:absolute;left:0;top:85.4%;width:5.4%;transform-origin:50% 80%}
.fs-spark{position:absolute;left:0;top:0;width:0;height:0;opacity:0}
.fs-spark::after{content:"";position:absolute;width:max(5px,.5cqw);height:max(5px,.5cqw);border-radius:50%;background:#FFD54A;box-shadow:0 0 10px 3px rgba(255,213,74,.55);transform:translate(-50%,-50%) scale(var(--s))}
.fs-run .fs-spark{opacity:1}
.fs-tw,.fs-go,.fs-glide,.fs-bird,.fs-ring,.fs-palm,.fs-crown,.fs-sea,.fs-glint,.fs-bob{animation-play-state:paused!important}
.fs-run .fs-tw,.fs-run .fs-go,.fs-run .fs-glide,.fs-run .fs-bird,.fs-run .fs-ring,.fs-run .fs-palm,.fs-run .fs-crown,.fs-run .fs-sea,.fs-run .fs-glint,.fs-run .fs-bob{animation-play-state:running!important}
.fs-tw{animation:fs-tw 4.5s ease-in-out infinite}
.fs-go{animation:fs-go 60s linear infinite}
.fs-glide{animation:fs-glide 7s ease-in-out infinite alternate}
.fs-bird{animation:fs-flap 2.6s ease-in-out infinite}
.fs-ring{animation:fs-ring 5s ease-out infinite}
.fs-palm{animation:fs-sway 5.2s ease-in-out infinite alternate}
.fs-crown{animation:fs-crown 2.9s ease-in-out infinite alternate}
.fs-sea.a{animation:fs-sea 9s linear infinite reverse}
.fs-sea.b{animation:fs-sea 6s linear infinite}
.fs-glint{animation:fs-glint 2.8s ease-in-out infinite alternate}
.fs-bob{animation:fs-bob 3.4s ease-in-out infinite alternate}
@keyframes fs-tw{0%,100%{opacity:.2}50%{opacity:.95}}
@keyframes fs-go{from{transform:translateX(-16%)}to{transform:translateX(104%)}}
@keyframes fs-glide{from{transform:translateY(-2.5%)}to{transform:translateY(3%)}}
@keyframes fs-flap{0%,16%,32%,48%,100%{transform:scaleY(1)}8%,24%,40%{transform:scaleY(.35)}}
@keyframes fs-ring{from{transform:scale(.98);opacity:.7}to{transform:scale(1.42);opacity:0}}
@keyframes fs-sway{from{transform:rotate(-1.6deg)}to{transform:rotate(1.9deg)}}
@keyframes fs-crown{from{transform:rotate(-2.4deg)}to{transform:rotate(2.8deg)}}
@keyframes fs-sea{from{transform:translateX(0)}to{transform:translateX(-5.335%)}}
@keyframes fs-glint{from{transform:scaleX(.45);opacity:.45}to{transform:scaleX(1);opacity:1}}
@keyframes fs-bob{from{transform:translateY(-4%) rotate(-2.5deg)}to{transform:translateY(5%) rotate(2.5deg)}}
@media (max-width:760px){.fs-stage{width:940px;margin-left:calc(50% - 725px)}.fs-tw:nth-child(3){display:none}}
@media (prefers-reduced-motion:reduce){.fs *,.fs *::after{animation:none!important;transition:none!important}.fs-spark,.fs-ring{display:none}}

CHECK BEFORE YOU FINISH:
1. Sun, hills, both houses, towers, palms, waves and boat are visible at 1440px. At 375px one house and the sun are in view.
2. Windows light up, sparks follow the lines exactly, waves loop without a jump.
3. No horizontal scroll at 320px, 375px, 768px and 1440px, and no console errors.
4. With "reduce motion" on, the drawing is complete and still.
5. No other section changed.
