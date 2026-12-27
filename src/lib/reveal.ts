import { isReducedMotion } from './motionLoop';

/**
 * Entrance motion for texts, rows and buttons.
 * Elements are marked with data-rv="wait", get data-rv="in" once when they reach the screen, and
 * lose the attribute afterwards, so their own hover and tilt styles work as before.
 * Without JavaScript, IntersectionObserver or with reduced motion everything is simply visible.
 */
type Kind = 'rise' | 'pop' | 'write' | 'side';

const TARGETS: Array<[selector: string, kind: Kind, stepMs: number]> = [
  // Handwritten notes next to the titles write themselves
  ['section .split-title + .font-hand, footer .split-title + .font-hand', 'write', 0],
  // Hello
  ['#hello .hello-grid > figure', 'rise', 0],
  ['#hello .hello-greeting, #hello .hello-more', 'rise', 90],
  ['#hello .mini', 'rise', 70],
  ['#hello .tool-tile', 'pop', 28],
  // Projects: text column of every folder
  ['#projects .folder-text > *', 'side', 80],
  ['#projects .folder-text li', 'side', 80],
  // Skills
  ['#skills .skill-sheet li', 'side', 55],
  ['#skills .soft-chip', 'pop', 70],
  // Services, call to action, contact
  ['#services > p', 'rise', 0],
  ['.mid-cta > *', 'rise', 120],
  ['#contact .contact-btn', 'pop', 90],
];

export function initReveal(root: ParentNode = document): () => void {
  if (typeof IntersectionObserver === 'undefined' || isReducedMotion()) return () => {};

  const timers = new Set<number>();
  const show = (el: HTMLElement, instant: boolean) => {
    if (instant) {
      el.removeAttribute('data-rv');
      return;
    }
    el.dataset.rv = 'in';
    const delay = parseFloat(el.style.getPropertyValue('--rv-delay')) || 0;
    const t = window.setTimeout(() => {
      timers.delete(t);
      el.removeAttribute('data-rv');
      el.removeAttribute('data-rv-kind');
    }, delay + 1100);
    timers.add(t);
  };

  // A note that is still "unwritten" is fully clipped, and a clipped element never counts as visible.
  // The title before it is watched instead.
  const follower = new Map<Element, HTMLElement>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = follower.get(entry.target) ?? (entry.target as HTMLElement);
        // Already scrolled past (menu jump, reload in the middle): show it without motion
        const passed = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
        if (!entry.isIntersecting && !passed) continue;
        io.unobserve(entry.target);
        show(el, passed);
      }
    },
    { threshold: 0.01, rootMargin: '0px 0px -6% 0px' }
  );

  const marked: HTMLElement[] = [];
  for (const [selector, kind, step] of TARGETS) {
    const order = new Map<Element | null, number>();
    root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      if (el.dataset.rv) return;
      const index = order.get(el.parentElement) ?? 0;
      order.set(el.parentElement, index + 1);
      el.style.setProperty('--rv-delay', `${Math.min(index, 9) * step}ms`);
      el.dataset.rvKind = kind;
      el.dataset.rv = 'wait';
      marked.push(el);
      const watched = kind === 'write' ? el.previousElementSibling : el;
      if (watched && watched !== el) follower.set(watched, el);
      io.observe(watched ?? el);
    });
  }

  return () => {
    io.disconnect();
    timers.forEach((t) => window.clearTimeout(t));
    marked.forEach((el) => {
      el.removeAttribute('data-rv');
      el.removeAttribute('data-rv-kind');
    });
  };
}
