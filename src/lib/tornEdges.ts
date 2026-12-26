// Deterministic pseudo-random helper so torn paper edges are stable across renders
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Rough circular torn-paper polygon clip-path (data-torn="round") */
export function getTornRoundClipPath(points = 72): string {
  const coords: string[] = [];
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const jitter = (hash(i * 1.7) - 0.5) * 3.1;
    const r = 49 + jitter * 0.65;
    const x = 50 + Math.cos(angle) * r;
    const y = 50 + Math.sin(angle) * r;
    coords.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }
  return `polygon(${coords.join(', ')})`;
}

/** Rough horizontal torn-paper polygon clip-path (data-torn="top" | "bottom" | "both") */
export function getTornEdgeClipPath(edge: 'top' | 'bottom' | 'both', steps = 54): string {
  const coords: string[] = [];

  if (edge === 'both' || edge === 'top') {
    const maxY = edge === 'top' ? 1.8 : 5.2;
    const baseY = edge === 'top' ? 0.3 : 1.2;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * 100;
      const y = baseY + hash(i * 2.3 + 5) * maxY;
      coords.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    }
  } else {
    coords.push('0% 0%', '100% 0%');
  }

  if (edge === 'both' || edge === 'bottom') {
    for (let i = steps; i >= 0; i--) {
      const x = (i / steps) * 100;
      const y =
        100 - (edge === 'both' ? 1.2 + hash(i * 3.1 + 19) * 5.2 : hash(i * 2.9 + 11) * 1.6);
      coords.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    }
  } else {
    coords.push('100% 100%', '0% 100%');
  }

  return `polygon(${coords.join(', ')})`;
}

export const TORN_ROUND_CLIP = getTornRoundClipPath(84);
export const TORN_TOP_CLIP = getTornEdgeClipPath('top', 68);
export const TORN_BOTTOM_CLIP = getTornEdgeClipPath('bottom', 60);
export const TORN_BOTH_CLIP = getTornEdgeClipPath('both', 68);
