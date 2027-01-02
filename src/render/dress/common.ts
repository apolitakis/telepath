import { STALLS } from '../../content/block.ts';
import { add, blend, hang, lerp, mix3, TAU, type Paint, type Shape, type V2, type V3 } from './shape.ts';

/** The tall fronts around the block: where each starts, which way it runs, how long and how high it is. Below its foot somebody could bump into what hangs there. */
export const FRONTS = [
  { name: 'back', at: [-6, 0, -30], turn: 0, long: 18, foot: 8.6, top: 21 },
  { name: 'back-west', at: [-30, 0, -30], turn: 0, long: 24, foot: 2.7, top: 14 },
  { name: 'back-east', at: [12, 0, -30], turn: 0, long: 18, foot: 2.7, top: 16 },
  { name: 'west', at: [-30, 0, 2], turn: 90, long: 32, foot: 7.4, top: 17 },
  { name: 'west-low', at: [-30, 0, 22.6], turn: 90, long: 20.6, foot: 3.6, top: 11 },
  { name: 'east', at: [30, 0, -30], turn: -90, long: 26, foot: 7.8, top: 13 },
  { name: 'east-high', at: [30, 0, -4], turn: -90, long: 26.6, foot: 7.8, top: 19 },
] as const;
export interface Front { name: string; at: V3 | readonly [number, number, number]; turn: number; long: number; foot: number; top: number; /** Where doors are along it, which pipes keep clear of. */ doors?: readonly (readonly [from: number, to: number])[] }

/** Where a pipe runs down that would otherwise run down a door. It keeps its corners, since the baked light counts them. */
export function beside(doors: Front['doors'], x: number): number {
  const door = doors?.find(([from, to]) => x + 0.35 > from && x - 0.2 < to);
  return !door ? x : x < (door[0] + door[1]) / 2 ? door[0] - 0.4 : door[1] + 0.25;
}

/** Draws with x along a front, y up and z out of it. */
export function onFront(s: Shape, f: Front, call: () => void): void {
  s.put(f.at, [0, f.turn, 0], 1, call);
}

/** Calls once for every place in a grid on a front, already moved there. */
export function each(s: Shape, f: Front, wide: number, high: number, call: (i: number, j: number, rows: number) => void, from: number = f.foot): void {
  const n = Math.max(1, Math.round(f.long / wide));
  const rows = Math.floor((f.top - from - 0.4) / high);
  onFront(s, f, () => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) s.put([((i + 0.5) * f.long) / n, from + (j + 0.5) * high, 0], [0, 0, 0], 1, () => call(i, j, rows));
  });
}

/** An outline of an arch, from its foot at y = 0. */
export function arch(w: number, h: number, n = 10): V2[] {
  const r = w / 2;
  const out: V2[] = [[-r, 0], [r, 0]];
  for (let i = 0; i <= n; i++) out.push([Math.cos((i / n) * Math.PI) * r, h - r + Math.sin((i / n) * Math.PI) * r]);
  return out;
}

export interface Awning {
  top: Paint;
  /** How low the cloth hangs in the middle, how deep its hem is, and how many scallops it has a meter. */
  sag?: number;
  hem?: number;
  bite?: number;
  hemPaint?: Paint;
}

/** Cloth over a rectangle at a height, with a hem all around. */
export function awning(s: Shape, x0: number, z0: number, x1: number, z1: number, y: number, a: Awning): void {
  const { sag = 0.12, hem = 0.3, bite = 0 } = a;
  const [w, d] = [x1 - x0, z1 - z0];
  s.grid(Math.ceil(w * 2.5), Math.ceil(d * 2.5), (u, v) => [lerp(x0, x1, u), y - sag * 4 * Math.min(u * (1 - u), 0.25) * Math.min(1, 4 * v * (1 - v)), lerp(z0, z1, v)], a.top);
  if (hem <= 0) return;
  const side = (p: V3, q: V3): void => {
    const long = Math.hypot(...add(q, p, -1));
    const n = bite ? Math.round(long * bite) : 0;
    s.grid(Math.max(8, n * 6), 2, (u, v) => {
      const b = mix3(p, q, u);
      const drop = hem * (n ? 0.62 + 0.38 * Math.sqrt(Math.max(0, 1 - (2 * ((u * n) % 1 || (u === 1 ? 1 : 0)) - 1) ** 2)) : 1);
      return [b[0], b[1] - drop * v, b[2]];
    }, { ...(a.hemPaint ?? a.top), sway: (_, v) => v * 0.05 });
  };
  side([x0, y, z0], [x1, y, z0]);
  side([x1, y, z1], [x0, y, z1]);
  side([x0, y, z1], [x0, y, z0]);
  side([x1, y, z0], [x1, y, z1]);
}

/** Calls once for every market stall, with x along it, y = 0 on the ground, the half sizes of its roof and half the length of its counter. */
export function stalls(s: Shape, call: (i: number, w: number, d: number, second: boolean, counter: number) => void, list: readonly (readonly [x: number, z: number, way: 'x' | 'z', cloth?: string])[] = STALLS): void {
  list.forEach(([x, z, way, cloth], i) => s.put([x, 0, z], [0, way === 'x' ? 0 : 90, 0], 1, () => call(i, 1.7, 0.95, cloth === 'cloth2', way === 'x' ? 1.7 : 0.93)));
}

/** A heap of round things on a counter. */
export function heap(s: Shape, x: number, z: number, w: number, d: number, r: number, colors: readonly number[], mat: Paint['mat'] = 'paint'): void {
  const y0 = 0.92;
  for (let k = 0; k < 3; k++) {
    const [a, b] = [Math.floor(w / (2 * r)) - k, Math.floor(d / (2 * r)) - k];
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
      if (k === 2 && s.rng.next() < 0.3) continue;
      const c = colors[s.rng.int(colors.length)];
      s.ball([x + (i - (a - 1) / 2) * 2 * r, y0 + r * (1 + k * 1.5), z + (j - (b - 1) / 2) * 2 * r], r * s.rng.range(0.9, 1.04), { mat, color: blend(c, 0xffffff, s.rng.range(0, 0.15)) }, 8);
    }
  }
}

/** A rope with things on it. `each` is called at every one, moved there. */
export function string(s: Shape, a: V3, b: V3, sag: number, every: number, rope: number, each_: (i: number, t: number) => void, thick = 0.018): void {
  const line = hang(a, b, sag, 24);
  s.tube(line, thick, { mat: 'cable', color: rope }, 4);
  const long = Math.hypot(...add(b, a, -1));
  const n = Math.floor(long / every);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const p = mix3(a, b, t);
    s.put([p[0], p[1] - sag * 4 * t * (1 - t), p[2]], [0, (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI + 90, 0], 1, () => each_(i, t));
  }
}

/** A ring standing in the x-y plane. */
export function ring(r: number, y = 0, n = 32, from = 0, to = TAU): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = lerp(from, to, i / n);
    return [Math.cos(a) * r, y + Math.sin(a) * r, 0] as V3;
  });
}
