/** Words for building the block out of upright boxes. Meters, y up, +x east, +z south. */

import type { Box, DoorDef, Skin } from '../sim/types.ts';

export type { Box, DoorDef, Skin };

export type Extra = Pick<Box, 'soft' | 'clear' | 'hidden' | 'own' | 'plan' | 'tilt'>;

export function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, skin: Skin, extra: Extra = {}): Box {
  if (x1 <= x0 || y1 <= y0 || z1 <= z0) throw new Error(`A box is inside out: ${[x0, y0, z0, x1, y1, z1].join(' ')}`);
  return { x0, y0, z0, x1, y1, z1, skin, ...extra };
}

/** A hole in a wall: from, to along it, and from, to upward from its foot. */
export type Hole = readonly [from: number, to: number, bottom: number, top: number, fill?: Skin];

const T = 0.15;

/** A wall along x (`way` 'x', standing at z = `at`) or along z, with holes. `at` is its middle. */
export function wall(way: 'x' | 'z', at: number, from: number, to: number, y0: number, y1: number, skin: Skin, holes: Hole[] = [], thick = T): Box[] {
  const out: Box[] = [];
  const put = (a: number, b: number, lo: number, hi: number, s: Skin, extra?: Extra, t = thick): void => {
    if (b - a < 1e-6 || hi - lo < 1e-6) return;
    out.push(way === 'x' ? box(a, lo, at - t, b, hi, at + t, s, extra) : box(at - t, lo, a, at + t, hi, b, s, extra));
  };
  let edge = from;
  for (const [a, b, bottom, top, fill] of holes.toSorted((p, q) => p[0] - q[0])) {
    put(edge, a, y0, y1, skin);
    put(a, b, y0, y0 + bottom, skin);
    put(a, b, y0 + top, y1, skin);
    if (fill) put(a, b, y0 + bottom, y0 + top, fill, { clear: fill === 'glass' }, 0.03);
    edge = b;
  }
  put(edge, to, y0, y1, skin);
  return out;
}

/** Steps going up toward `way`, filling a rectangle. */
export function stairs(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, way: '+x' | '-x' | '+z' | '-z', skin: Skin): Box[] {
  const n = Math.ceil((y1 - y0) / 0.21);
  const out: Box[] = [];
  for (let i = 0; i < n; i++) {
    const top = y0 + ((y1 - y0) * (i + 1)) / n;
    const [a, b] = [i / n, (i + 1) / n];
    const w = x1 - x0;
    const d = z1 - z0;
    const under = Math.max(y0, top - 0.5);
    if (way === '+x') out.push(box(x0 + w * a, under, z0, x0 + w * b, top, z1, skin));
    else if (way === '-x') out.push(box(x1 - w * b, under, z0, x1 - w * a, top, z1, skin));
    else if (way === '+z') out.push(box(x0, under, z0 + d * a, x1, top, z0 + d * b, skin));
    else out.push(box(x0, under, z1 - d * b, x1, top, z1 - d * a, skin));
  }
  return out;
}

/** A railing or low wall around a rectangle, with gaps on some sides. */
export function rim(x0: number, z0: number, x1: number, z1: number, y: number, h: number, skin: Skin, gaps: { n?: Hole[]; s?: Hole[]; w?: Hole[]; e?: Hole[] } = {}): Box[] {
  return [
    ...wall('x', z0 + T, x0, x1, y, y + h, skin, gaps.n),
    ...wall('x', z1 - T, x0, x1, y, y + h, skin, gaps.s),
    ...wall('z', x0 + T, z0 + 2 * T, z1 - 2 * T, y, y + h, skin, gaps.w),
    ...wall('z', x1 - T, z0 + 2 * T, z1 - 2 * T, y, y + h, skin, gaps.e),
  ];
}
