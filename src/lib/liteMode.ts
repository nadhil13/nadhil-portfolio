/**
 * Adds a `.lite` class on low-power devices or save-data connections so decorative
 * ambient layers stay lightweight on budget phones and tablets.
 */
export function liteMode(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  const lowCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
  const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
  const saveData = Boolean(nav.connection?.saveData);
  const slowNet =
    nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g';
  const isLite = lowCores || lowMem || saveData || slowNet;
  document.documentElement.classList.toggle('lite', isLite);
  return isLite;
}
