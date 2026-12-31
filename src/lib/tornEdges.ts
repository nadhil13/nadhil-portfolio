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

/** Smooth noise with a little grit on top: long waves plus small fibres, like paper torn by hand */
function tear(t: number, seed: number): number {
  const wave = (f: number) => {
    const x = t * f;
    const i = Math.floor(x);
    const u = x - i;
    const s = u * u * (3 - 2 * u);
    return hash(i + seed) * (1 - s) + hash(i + 1 + seed) * s;
  };
  return wave(9) * 0.6 + wave(34) * 0.4;
}

export interface TornSides {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

/**
 * Sheet torn by hand. Depths are in pixels, so the edge keeps the same roughness on a phone and a
 * wide screen. A side that is left out stays a straight cut.
 */
export function getTornSheetClipPath(sides: TornSides, seed = 1, steps = 60): string {
  const pts: string[] = [];
  const at = (depth: number | undefined, i: number, offset: number) =>
    depth ? (tear(i / steps, seed + offset) * depth).toFixed(1) : '0';
  for (let i = 0; i <= steps; i++) pts.push(`${((i / steps) * 100).toFixed(1)}% ${at(sides.top, i, 0)}px`);
  for (let i = 1; i < steps; i++) {
    pts.push(`calc(100% - ${at(sides.right, i, 40)}px) ${((i / steps) * 100).toFixed(1)}%`);
  }
  for (let i = steps; i >= 0; i--) {
    pts.push(`${((i / steps) * 100).toFixed(1)}% calc(100% - ${at(sides.bottom, i, 80)}px)`);
  }
  for (let i = steps - 1; i > 0; i--) pts.push(`${at(sides.left, i, 120)}px ${((i / steps) * 100).toFixed(1)}%`);
  return `polygon(${pts.join(', ')})`;
}

/**
 * The two halves of a sheet that is ripped from top to bottom. `grow` moves the edge outwards, which
 * gives the lighter paper fibre that shows along a rip.
 */
export function getRipHalfClipPath(side: 'left' | 'right', grow = 0, steps = 46): string {
  const sign = side === 'left' ? 1 : -1;
  const line: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = 58 - t * 14 + (tear(t, 7) - 0.5) * 7;
    const fibre = grow * (0.4 + hash(i * 3.7 + 2) * 0.9);
    line.push(`calc(${x.toFixed(2)}% + ${(sign * fibre).toFixed(1)}px) ${(t * 100).toFixed(1)}%`);
  }
  // The outer corners reach past the sheet so tape and photo corners that stick out are kept
  return side === 'left'
    ? `polygon(-12% -12%, 58% -12%, ${line.join(', ')}, -12% 100%)`
    : `polygon(112% -12%, 58% -12%, ${line.join(', ')}, 112% 100%)`;
}
