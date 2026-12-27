/**
 * Adds a `.lite` class when the device really struggles, so small decorations stop there.
 * It MEASURES the frame rate during the first scroll. Counting processor cores is not used:
 * almost every phone and many laptops have few cores and still run everything smoothly.
 */
export function liteMode(): () => void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return () => {};
  const root = document.documentElement;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };

  if (nav.connection?.saveData || (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2)) {
    root.classList.add('lite');
    return () => {};
  }

  const FRAMES = 90;
  const times: number[] = [];
  let last = 0;
  let raf = 0;
  const tick = (now: number) => {
    if (last > 0) times.push(now - last);
    last = now;
    if (times.length < FRAMES) {
      raf = requestAnimationFrame(tick);
      return;
    }
    times.sort((a, b) => a - b);
    // Median slower than ~40 frames per second
    if (times[Math.floor(FRAMES / 2)] > 25) root.classList.add('lite');
  };
  const start = () => {
    raf = requestAnimationFrame(tick);
  };
  window.addEventListener('scroll', start, { once: true, passive: true });
  return () => {
    window.removeEventListener('scroll', start);
    cancelAnimationFrame(raf);
  };
}
