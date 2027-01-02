import type { Front } from '../../src/lab/art/grow/glass.ts';
import { circle, dice, rect, type Mason, type P2, type P3 } from './mason.ts';

/** More things for landmarks: what stands on decks, terraces and in lobbies, and walls of windows along an outline. */

/** Windows along an outline that may change its shape between its foot and its head. Goes around as the outline does, so that rooms run on from side to side. */
export function walls(m: Mason, low: readonly P2[], high: readonly P2[], y0: number, y1: number, front: Front, row: number, closed = true, skip: (i: number) => boolean = () => false): void {
  const n = low.length;
  let u = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, [a, b, c, d] = [low[i], low[j], high[j], high[i]];
    const bays = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / front.bay));
    if (!skip(i)) m.glass([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], front, u, row, bays);
    u += bays;
  }
}
/** Every corner of an outline moved outward by `by` meters. For outlines that bulge, or nearly. */
export function grown(line: readonly P2[], by: number): P2[] {
  const n = line.length;
  return line.map((p, i): P2 => {
    const [a, b] = [line[(i + n - 1) % n], line[(i + 1) % n]];
    const [u, w] = [[p[0] - a[0], p[1] - a[1]], [b[0] - p[0], b[1] - p[1]]].map(([x, z]) => { const l = Math.hypot(x, z) || 1; return [-z / l, x / l]; });
    const [x, z] = [u[0] + w[0], u[1] + w[1]], l = (x * x + z * z) / 2 || 1;
    return [p[0] + (x / l) * by, p[1] + (z / l) * by];
  });
}

/** A palm of `high` meters, its crown of white leaves for the copy's color. */
export function hasPalm(m: Mason, name: string, high: number, seed: number, reach = 130): void {
  const grow = (fronds: number, cuts: number, sides: number) => (): void => {
    const rnd = dice(seed), lean = 0.5 + rnd() * 0.5;
    m.use('planks', 0x6a5a48, { dirt: 0.3 });
    m.tube(Array.from({ length: 8 }, (_, i): P3 => { const t = i / 7; return [lean * t * t, high * t - 0.1, 0]; }), (t) => 0.19 - 0.07 * t + 0.05 * Math.max(0, 1 - t * 9), sides);
    if (sides > 6) for (let i = 1; i < high * 3; i++) { const t = i / (high * 3); m.lathe([[0.2 - 0.07 * t, 0], [0.215 - 0.07 * t, 0.04], [0.19 - 0.07 * t, 0.07]], lean * t * t, high * t, 0, 10); }
    m.use('paint', 0xffffff, { kind: 'leaf', dirt: 0 });
    for (let i = 0; i < fronds; i++) {
      const a = i * 2.4, up = 0.9 - (i / fronds) * 1.25, long = high * (0.3 + rnd() * 0.08) + 0.7, [sx, sz] = [Math.sin(a), Math.cos(a)];
      const at = (t: number): P3 => [lean + sx * long * t * (1 - 0.18 * t), high + up * long * t * 0.8 - long * 0.75 * t * t, sz * long * t * (1 - 0.18 * t)];
      for (let k = 0; k < cuts; k++) for (const s of [-1, 1]) {
        const t = 0.12 + (k / cuts) * 0.88, p = at(t), q = at(Math.min(1, t + 0.6 / cuts)), w = long * 0.26 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) + 0.05;
        const tip: P3 = [p[0] + sz * s * w + sx * w * 0.55, p[1] - w * 0.5, p[2] - sx * s * w + sz * w * 0.55];
        m.face(...[p, q, tip].map((c, j) => m.vertex(...c, sx * 0.2, 0.9, sz * 0.2, j, t)));
      }
    }
  };
  m.part(name, reach, grow(26, 22, 10), grow(13, 7, 4));
}

/** A lounger for somebody who looks along +z. Its cushion is white. */
export function hasLounger(m: Mason, name = 'lounger'): void {
  m.part(name, 70, () => {
    m.use('veneer', 0xa07850, { dirt: 0.05 });
    for (const x of [-0.31, 0.31]) m.box(x - 0.025, 0.24, -0.9, x + 0.025, 0.31, 0.98, 0.008);
    for (const z of [-0.7, 0.8]) for (const x of [-0.31, 0.31]) m.box(x - 0.025, 0, z - 0.03, x + 0.025, 0.24, z + 0.03, 0.006);
    for (let i = 0; i < 9; i++) m.box(-0.29, 0.27, -0.24 + i * 0.134, 0.29, 0.295, -0.15 + i * 0.134, 0.004);
    m.use('cloth', 0xffffff, { dirt: 0 }).box(-0.3, 0.295, -0.22, 0.3, 0.385, 0.97, 0.03);
    m.put(0, 0.3, -0.22, 0, () => { m.box(-0.3, 0, -0.045, 0.3, 0.8, 0.045, 0.03).box(-0.21, 0.58, 0.04, 0.21, 0.78, 0.13, 0.04); }, -42);
  }, () => { m.use('cloth', 0xffffff).box(-0.3, 0.2, -0.22, 0.3, 0.385, 0.97, 0); m.put(0, 0.3, -0.22, 0, () => m.box(-0.3, 0, -0.045, 0.3, 0.8, 0.045, 0), -42); });
}
/** A parasol with white cloth, lit from inside. */
export function hasParasol(m: Mason, name = 'parasol', r = 1.7, color = 0xffc890): void {
  m.part(name, 120, () => {
    m.use('granite', 0x3a3c40, { dirt: 0.1 }).lathe([[0.3, 0], [0.3, 0.07], [0.04, 0.1]], 0, 0, 0, 24);
    m.use('veneer', 0xa07850).tube([[0, 0.08, 0], [0, 2.75, 0]], 0.028, 10);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; m.tube([[0, 2.66, 0], [Math.sin(a) * r, 2.24, Math.cos(a) * r]], 0.01, 4, 0, false); }
    m.use('cloth', 0xffffff, { dirt: 0 });
    m.sheet(32, 4, (s, t) => { const a = s * 6.283, k = r * t * (1 - 0.05 * (1 - Math.abs(Math.cos(a * 4)))); return [Math.sin(a) * k, 2.72 - 0.46 * t ** 1.15 - 0.05 * t * (1 - Math.abs(Math.cos(a * 4))), Math.cos(a) * k]; }, true);
    m.light(color, 5, 6).lathe([[0.06, 2.42], [0.09, 2.47], [0.06, 2.52]], 0, 0, 0, 12);
  }, () => { m.use('cloth', 0xffffff); m.sheet(8, 1, (s, t) => [Math.sin(s * 6.283) * r * t, 2.72 - 0.46 * t, Math.cos(s * 6.283) * r * t], true); m.light(color, 5).box(-0.06, 2.42, -0.06, 0.06, 2.52, 0.06, 0); });
}
/** A round table with a small lamp, and two or more seats of leather around it. */
export function hasTable(m: Mason, name: string, seats = 2, tint = 0x5a2c22, top = 0x1c1c1e, lamp = 0xffb870): void {
  m.part(name, 60, () => {
    m.use('painted', 0x1a1b1d, { dirt: 0 }).lathe([[0.26, 0], [0.26, 0.02], [0.035, 0.05], [0.03, 0.7], [0.12, 0.72]], 0, 0, 0, 24);
    m.use('marble', top, { dirt: 0, rough: 0.7 }).lathe([[0.01, 0.72], [0.4, 0.72], [0.41, 0.735], [0.4, 0.75], [0.01, 0.75]], 0, 0, 0, 36);
    m.use('steel', 0xb08850, { dirt: 0, rough: 0.5 }).lathe([[0.07, 0.75], [0.07, 0.765], [0.01, 0.78], [0.008, 1.02]], 0, 0, 0, 18);
    m.light(lamp, 4, 5).lathe([[0.1, 0.98], [0.07, 1.1], [0.01, 1.11]], 0, 0, 0, 18);
    m.pane([0.16, 0.75, 0.1], [0.22, 0.75, 0.1], [0.22, 0.87, 0.1], [0.16, 0.87, 0.1]);
    for (let i = 0; i < seats; i++) m.put(0, 0, 0, (i / seats) * 360 + 90, () => m.put(0, 0, 0.78, 180, () => {
      m.use('leather', tint, { dirt: 0 }).box(-0.28, 0.3, -0.26, 0.28, 0.46, 0.27, 0.05);
      m.sheet(14, 4, (s, t) => { const a = (s * 1.3 + 0.85) * Math.PI, r = 0.31 + 0.05 * t; return [Math.cos(a) * r, 0.34 + 0.46 * t - 0.1 * t * (1 - Math.sin(s * Math.PI)), Math.sin(a) * r]; }, true, 0.05);
      m.use('painted', 0x1a1b1d); for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.2]) m.tube([[x, 0.3, z], [x * 1.2, 0, z * 1.2]], 0.012, 6);
    }));
  }, () => { m.use('marble', top).box(-0.3, 0.68, -0.3, 0.3, 0.75, 0.3, 0); m.light(lamp, 4).box(-0.08, 0.98, -0.08, 0.08, 1.1, 0.08, 0); m.use('leather', tint); for (let i = 0; i < seats; i++) m.put(0, 0, 0, (i / seats) * 360 + 90, () => m.box(-0.3, 0.1, 0.5, 0.3, 0.5, 1.05, 0).box(-0.3, 0.5, 0.98, 0.3, 0.8, 1.06, 0)); });
}
/** A low lamp beside a path. */
export function hasBollard(m: Mason, name = 'bollard', color = 0xffdcae): void {
  m.part(name, 200, () => { m.use('painted', 0x202226, { metal: 0.6, dirt: 0.2 }).turned([[0.07, 0], [0.07, 0.72], [0.02, 0.72], [0.02, 0.84], [0.075, 0.84], [0.075, 0.88], [0.01, 0.88]], 0, 0, 0, 14); m.light(color, 7, 9).lathe([[0.055, 0.73], [0.055, 0.83]], 0, 0, 0, 12); }, 'same');
}
/** A raised bed: a stone edge, soil, and a line of light under the lip. */
export function bed(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, high = 0.45, tint = 0x45474a, light = 0): void {
  m.use('granite', tint, { dirt: 0.15 });
  for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.25], [x0, z1 - 0.25, x1, z1], [x0, z0 + 0.25, x0 + 0.25, z1 - 0.25], [x1 - 0.25, z0 + 0.25, x1, z1 - 0.25]]) m.box(a, y, b, c, y + high, d, 0.015, 'y');
  m.use('soil', 0x4a3c30).plate(rect(x0 + 0.24, z0 + 0.24, x1 - 0.24, z1 - 0.24), y + high - 0.06);
  if (light) m.light(light, 2.8, 3).box(x0 - 0.015, y + 0.03, z0 - 0.015, x1 + 0.015, y + 0.06, z1 + 0.015, 0, 'yY');
}
/** Bushes and grass for a bed, from the parts named. */
export function fill(m: Mason, parts: readonly string[], x0: number, z0: number, x1: number, z1: number, y: number, each: number, seed: number, tints: readonly number[] = GREENS): void {
  const rnd = dice(seed), many = Math.round(((x1 - x0) * (z1 - z0)) / each);
  for (let i = 0; i < many; i++) { const s = 0.8 + rnd() * 0.5; m.copy(parts[Math.floor(rnd() * parts.length)], x0 + 0.3 + rnd() * (x1 - x0 - 0.6), y, z0 + 0.3 + rnd() * (z1 - z0 - 0.6), rnd() * 360, tints[Math.floor(rnd() * tints.length)], [s, s * (0.9 + rnd() * 0.3), s]); }
}
export const GREENS = [0x4a6a34, 0x5c7438, 0x3e5e3a, 0x6a7c3c, 0x46704a] as const;
/** Doors that turn in a drum of glass, 3 m high, in a wall that looks along +z. */
export function hasDrum(m: Mason, name = 'drum', color = 0xfff0dc, tint = 0x8a8d90): void {
  m.part(name, 400, () => {
    const r = 1.35;
    m.use('steel', tint, { dirt: 0.05 }).slab(circle(r + 0.08, 36), 2.9, 3.35, [], true).slab(circle(r + 0.05, 36), 0, 0.02, [], true);
    m.light(color, 4, 5).plate(circle(r - 0.2, 24), 2.895, [], false);
    for (const s of [0, Math.PI]) for (let i = 0; i < 6; i++) { const [a, b] = [i, i + 1].map((k) => s + Math.PI / 2 - 0.62 + k * 0.207); m.pane([Math.sin(a) * r, 0.03, Math.cos(a) * r], [Math.sin(b) * r, 0.03, Math.cos(b) * r], [Math.sin(b) * r, 2.9, Math.cos(b) * r], [Math.sin(a) * r, 2.9, Math.cos(a) * r]); }
    m.use('steel', tint, { dirt: 0.05 });
    for (const s of [0, Math.PI]) for (const k of [0, 6]) { const a = s + Math.PI / 2 - 0.62 + k * 0.207; m.tube([[Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * r, 2.9, Math.cos(a) * r]], 0.035, 8); }
    for (let i = 0; i < 4; i++) m.put(0, 0, 0, 25 + i * 90, () => { m.pane([0.05, 0.1, 0], [r - 0.06, 0.1, 0], [r - 0.06, 2.84, 0], [0.05, 2.84, 0]); m.use('steel', tint, { dirt: 0.05 }).box(0.03, 0.03, -0.02, r - 0.05, 0.1, 0.02, 0.004).box(r - 0.09, 0.1, -0.02, r - 0.05, 2.88, 0.02, 0.004).tube([[r * 0.35, 1.05, 0.05], [r * 0.8, 1.05, 0.05]], 0.016, 8); });
    m.tube([[0, 0, 0], [0, 2.9, 0]], 0.04, 10);
  }, 'same');
}
/** Water between walls: an edge of stone around it, lit under its lip. */
export function basin(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, edge = 0.4, tint = 0x24262a, light = 0xe6f0ff, deep = 0.1): void {
  m.use('granite', tint, { dirt: 0.05 });
  for (const [a, b, c, d] of [[x0 - edge, z0 - edge, x1 + edge, z0], [x0 - edge, z1, x1 + edge, z1 + edge], [x0 - edge, z0, x0, z1], [x1, z0, x1 + edge, z1]]) m.box(a, y - 0.5, b, c, y + 0.12, d, 0.012, 'y');
  if (light) m.light(light, 3, 4).wall(rect(x0 + 0.01, z0 + 0.01, x1 - 0.01, z1 - 0.01), y - deep + 0.02, y - deep + 0.06, true);
  m.use('concrete', 0x2c3a40, { kind: 'water', dirt: 0 }).plate(rect(x0, z0, x1, z1), y - deep);
}

/** A strip between two lines of as many points, smooth along its way, so that light doesn't change at every joint. */
export function strip(m: Mason, a: readonly P3[], b: readonly P3[], both = true): void {
  const n = a.length - 1;
  m.sheet(1, n, (s, t) => (s < 0.5 ? a : b)[Math.round(t * n)], both);
}
