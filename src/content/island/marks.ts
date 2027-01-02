import { islandCrossings, islandStreets, tileOf, TILE, WIDE, X0, Z0 } from './index.ts';

/** Paint on a road: four corners, x and z, and its color: 1 white, 2 yellow. */
export interface Mark { at: number[]; color: 1 | 2 }
interface Stretch { x0: number; z0: number; x1: number; z1: number; half: number; lanes: number; way: number; street: number }

let roads: Map<number, Stretch[]> | null = null, zebras: Map<number, number[][]> | null = null;
const keyAt = (x: number, z: number): number => { const [i, j] = tileOf(x, z); return j * WIDE + i; };
const put = <T>(m: Map<number, T[]>, k: number, v: T): void => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
function sort(): void {
  if (roads) return;
  roads = new Map();
  zebras = new Map();
  islandStreets().forEach(({ line, wide, lanes, way, level }, street) => {
    // Bridges and tunnels have no ground of ours.
    if (level !== 13) return;
    for (let k = 0; k + 3 < line.length; k += 2) {
      const [x0, z0, x1, z1] = line.slice(k, k + 4), s: Stretch = { x0, z0, x1, z1, half: wide / 2, lanes, way, street };
      for (const key of new Set([keyAt(x0, z0), keyAt(x1, z1), keyAt((x0 + x1) / 2, (z0 + z1) / 2)])) put(roads!, key, s);
    }
  });
  const c = islandCrossings();
  for (let k = 0; k < c.length; k += 4) put(zebras, keyAt((c[k] + c[k + 2]) / 2, (c[k + 1] + c[k + 3]) / 2), Array.from(c.subarray(k, k + 4)));
}
/** How far a place is from a line. */
function off(x: number, z: number, x0: number, z0: number, x1: number, z1: number): number {
  const [dx, dz] = [x1 - x0, z1 - z0], t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - x0 - dx * t, z - z0 - dz * t);
}

/** Zebras, stop lines and lanes of a tile, as New York paints them. */
export function marksOf(i: number, j: number): Mark[] {
  sort();
  const out: Mark[] = [], key = j * WIDE + i;
  const bar = (x: number, z: number, ux: number, uz: number, long: number, wide: number, color: 1 | 2): void => {
    const [a, b, c, d] = [(ux * long) / 2, (uz * long) / 2, (-uz * wide) / 2, (ux * wide) / 2];
    out.push({ at: [x - a - c, z - b - d, x + a - c, z + b - d, x + a + c, z + b + d, x - a + c, z - b + d], color });
  };
  const near = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => (j + a) * WIDE + i + b));
  const walks = near.flatMap((k) => zebras!.get(k) ?? []), all = [...new Set(near.flatMap((k) => roads!.get(k) ?? []))];
  for (const [x0, z0, x1, z1] of zebras!.get(key) ?? []) {
    const l = Math.hypot(x1 - x0, z1 - z0), [ux, uz] = [(x1 - x0) / l, (z1 - z0) / l], n = Math.floor((l - 0.6) / 1.22);
    for (let k = 0; k <= n; k++) { const s = (l - n * 1.22) / 2 + k * 1.22; bar(x0 + ux * s, z0 + uz * s, -uz, ux, 3.2, 0.6, 1); }
  }
  const [tx, tz] = [X0 + i * TILE, Z0 + j * TILE];
  for (const s of roads!.get(key) ?? []) {
    const l = Math.hypot(s.x1 - s.x0, s.z1 - s.z0);
    if (l < 2 || s.half < 2) continue;
    const [ux, uz] = [(s.x1 - s.x0) / l, (s.z1 - s.z0) / l], lanes = Math.max(1, s.lanes || Math.floor((s.half * 2 - 4.4) / 3.2)), wide = Math.min(3.3, (s.half * 2) / lanes);
    const close = all.filter((o) => o.street !== s.street && off((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, s.x0, s.z0, s.x1, s.z1) < 60), by = walks.filter((w) => off((w[0] + w[2]) / 2, (w[1] + w[3]) / 2, s.x0, s.z0, s.x1, s.z1) < 20);
    /** Nothing crosses there. */
    const free = (x: number, z: number): boolean => x >= tx && z >= tz && x < tx + TILE && z < tz + TILE && by.every((w) => off(x, z, w[0], w[1], w[2], w[3]) > 4.2) && close.every((o) => Math.abs((o.x1 - o.x0) * uz - (o.z1 - o.z0) * ux) < 0.35 * Math.hypot(o.x1 - o.x0, o.z1 - o.z0) || off(x, z, o.x0, o.z0, o.x1, o.z1) > o.half + 3);
    const both = s.way === 0 && lanes > 1;
    for (let k = 0; k <= lanes; k++) {
      const across = (k - lanes / 2) * wide, outer = k === 0 || k === lanes, middle = both && k === Math.floor(lanes / 2);
      if (outer && (s.half - Math.abs(across) < 1.6 || lanes === 1)) continue;
      const step = middle || outer ? 4 : 12.2, long = middle || outer ? 4 : 3.05;
      for (let d = step / 2; d < l; d += step) {
        const [x, z] = [s.x0 + ux * d - uz * across, s.z0 + uz * d + ux * across];
        if (!free(x, z)) continue;
        if (middle) for (const e of [-0.15, 0.15]) bar(x - uz * e, z + ux * e, ux, uz, Math.min(long, l), 0.1, 2);
        else bar(x, z, ux, uz, Math.min(long, l), 0.1, 1);
      }
    }
  }
  return out;
}
