/**
 * Hothouse. Towers of pale concrete that somebody planted on purpose, and can no longer prune.
 * Its shape is the leaf. Its odd things are a bloom as large as a room, a watering can that hangs from a crane,
 * and the labels: every plant here belongs to somebody.
 */
import type { Box } from '../../content/shape.ts';
import { ART } from './art.ts';
import { awning, each, FRONTS, heap, onFront, ring, stalls, string } from './common.ts';
import { add, blend, curve, hang, lerp, mix3, Shape, TAU, unit, type Paint, type V3 } from './shape.ts';

const MAGENTA = 0xc4166e;
const WINE = 0x7a0f52;
const PINK = 0xf05a9a;
const SAFFRON = 0xee9a08;
const STONE = 0xcccdc6;
const MINT = 0x16a58a;
const concrete: Paint = { mat: 'concrete', color: STONE };
const stem: Paint = { mat: 'cable', color: 0x4d7a3a };
const steel: Paint = { mat: 'metal', color: 0xb9c2bd };
const mint: Paint = { mat: 'lacquer', color: MINT };

/** One big leaf that grows from the origin along +x, up first and then over. */
function leaf(s: Shape, long: number, wide: number, rise: number, color: number, cuts = 0, detail = 1): void {
  const back = blend(color, SAFFRON, 0.25);
  s.grid([2, 4, 8][detail], [4, 9, 16][detail], (u, v) => {
    const a = u * 2 - 1;
    const w = wide * Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04) ** 0.8) ** 0.8 * (cuts ? 0.8 + 0.2 * Math.cos(v * cuts * TAU) * Math.abs(a) : 1);
    const over = v * 1.5;
    return [Math.sin(over) * long * 0.68, rise * Math.sin(v * 2.1) * long - v * v * long * 0.18 + Math.abs(a) * w * 0.42 + 0.03 * long * Math.sin(v * 24) * a * a, a * w];
  }, { mat: 'leaf', color: (_, v) => blend(color, back, v), uv: (u, v) => [u * 2 - 1, v], sway: (_, v) => v * v * 0.05 * Math.min(2, long) });
}

/** Leaves all around, the outer ones lower. */
function crown(s: Shape, n: number, long: number, wide: number, rise: number, colors: readonly number[], cuts = 0, detail = 0): void {
  for (let i = 0; i < n; i++) {
    const inner = i / n;
    s.put([0, 0, 0], [0, i * 137.5 + s.rng.range(-12, 12), lerp(0, 38, inner)], s.rng.range(0.82, 1.1) * lerp(1, 0.75, inner), () => leaf(s, long, wide, rise, colors[s.rng.int(colors.length)], cuts, detail));
  }
}

/** A vine that hangs, thick with small leaves. */
function vine(s: Shape, long: number, size = 0.2): void {
  const drift = s.rng.range(-0.16, 0.16);
  const at = (t: number): V3 => [drift * t * long * 0.4 + Math.sin(t * long * 1.3) * 0.07, -t * long, 0.1 + Math.sin(t * long * 0.9 + drift * 20) * 0.06];
  s.tube(Array.from({ length: 5 }, (_, i) => at(i / 4)), 0.016, { mat: 'cable', color: 0x6a2b4e }, 3);
  const n = Math.round((long / size) * 3.4);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const a = i * 2.4;
    const r = size * lerp(0.75, 0.3, t);
    s.sprig(add(at(t), [Math.cos(a) * r, 0, Math.abs(Math.sin(a)) * r]), [Math.cos(a) * 0.6, 0.35, 0.8], size * lerp(0.75, 0.42, t) * s.rng.range(0.8, 1.2));
  }
}

/** The bloom in the fountain. */
function bloom(s: Shape, r: number): void {
  const rings: [n: number, long: number, wide: number, open: number, color: number][] = [
    [9, 1, 0.42, 0.06, 0xb30f63], [8, 0.86, 0.4, 0.42, 0xd42479], [7, 0.66, 0.34, 0.8, 0xf0609c], [5, 0.44, 0.25, 1.12, 0xffa9b8],
  ];
  rings.forEach(([n, long, wide, open, color], k) => {
    for (let i = 0; i < n; i++) s.put([0, k * 0.05 * r, 0], [0, (i / n) * 360 + k * 21, 0], r, () => s.grid(10, 12, (u, v) => {
      const a = u * 2 - 1;
      const w = wide * Math.sin(Math.min(1, 0.1 + v * 0.86) * Math.PI) ** 0.62;
      const bend = open + (0.5 - open * 0.25) * v * v - 0.35 * v ** 4;
      const cup = 0.45 * a * a * w * (0.5 + open);
      return [Math.cos(bend) * v * long, Math.sin(bend) * v * long + cup + 0.02 * Math.sin(a * 9 + v * 6) * v, a * w];
    }, { mat: 'leaf', color: (u, v) => blend(blend(0xffd9a0, color, Math.min(1, v * 2.6)), 0xffc2cf, v > 0.88 ? 0.5 : 0.25 * Math.abs(u * 2 - 1)), uv: (u, v) => [(u * 2 - 1) * 0.6, v * 0.75], sway: (_, v) => v * 0.05 }));
  });
  // The eye in the middle.
  s.put([0, 0.16 * r, 0], [0, 0, 0], r, () => {
    s.lathe([[0.04, -0.1], [0.17, 0], [0.2, 0.1], [0.14, 0.2], [0.02, 0.23]], { mat: 'scales', color: SAFFRON }, { round: 26, fine: 3 });
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39996;
      const out = 0.2 + (i % 3) * 0.05;
      const tip: V3 = [Math.cos(a) * (out + 0.13), 0.36 + (i % 4) * 0.035, Math.sin(a) * (out + 0.13)];
      s.tube(curve([[Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17], [Math.cos(a) * out, 0.22, Math.sin(a) * out], tip], 4), 0.006, { mat: 'cable', color: 0xffd27a }, 4);
      s.ball(tip, 0.022, { mat: 'paint', color: SAFFRON }, 6);
    }
  });
}

/** A pitcher with a lid, hung by its neck. Mouth at the origin. */
function pitcher(s: Shape, k: number, color: number): void {
  s.put([0, 0, 0], [0, 0, 0], k, () => {
    s.lathe([[0.03, -1.35], [0.16, -1.3], [0.27, -1.05], [0.26, -0.7], [0.19, -0.35], [0.24, -0.05], [0.33, 0.02], [0.27, 0.03], [0.17, -0.25]], { mat: 'lacquer', color: (u, v) => blend(blend(0xc9d28a, color, Math.min(1, v * 1.5)), WINE, Math.abs(Math.sin(u * 23 + v * 6)) > 0.93 ? 0.7 : 0) }, { round: 18, fine: 2 });
    s.put([-0.26, 0.04, 0], [0, 0, 38], 1, () => s.grid(6, 5, (u, v) => [v * 0.62, 0.12 * Math.sin(v * 2.8), (u - 0.5) * 0.62 * Math.sin(0.35 + v * 2.6)], { mat: 'leaf', color, uv: (u, v) => [u * 2 - 1, v] }));
  });
}

/** Large enough to water a house, and used for that. Spout toward +x. */
function wateringCan(s: Shape, r: number): void {
  s.put([0, 0, 0], [0, 0, 0], r, () => {
    s.lathe([[0.02, -1], [0.96, -1], [1, -0.94], [1, -0.86], [0.95, -0.82], [0.9, 0.62], [0.96, 0.68], [0.94, 0.76], [0.6, 0.86], [0.58, 0.8], [0.02, 0.78]], mint, { round: 48 });
    for (const y of [-0.4, 0.1]) s.lathe([[0.93, y - 0.04], [0.98, y], [0.92, y + 0.04]], { mat: 'lacquer', color: 0xf0e2bd }, { round: 48 });
    s.tube(curve([[0.8, -0.72, 0], [1.35, -0.42, 0], [1.75, 0.35, 0], [2.3, 0.78, 0]], 8), (t) => lerp(0.24, 0.1, t), mint, 14);
    s.put([2.3, 0.78, 0], [0, 0, -52], 1, () => {
      s.lathe([[0.1, -0.05], [0.14, 0.05], [0.42, 0.3], [0.44, 0.36], [0.02, 0.44]], { mat: 'metal', color: 0xd9a441 }, { round: 28 });
      for (let i = 0; i < 40; i++) {
        const q = Math.sqrt((i + 0.5) / 40) * 0.38;
        s.ball([Math.cos(i * 2.4) * q, 0.36 + (0.38 - q) * 0.2, Math.sin(i * 2.4) * q], 0.018, { mat: 'paint', color: 0x3a3a2a }, 5);
      }
    });
    s.tube(curve([[-0.86, -0.55, 0], [-1.5, -0.35, 0], [-1.5, 0.55, 0], [-0.5, 1.2, 0], [0.45, 0.82, 0]], 8), 0.075, mint, 10);
    s.tube([[1.55, 0.05, 0], [0.9, 0.62, 0]], 0.03, steel, 6);
  });
}

/** A label on a stake or a string. Every plant has an owner, a number and a warning. */
function label(s: Shape, w: number, second: boolean, stake: number): void {
  const h = w * 1.5;
  if (stake > 0) s.box(-0.05, -stake, -0.02, 0.05, h * 0.2, 0.02, { mat: 'metal', color: 0xd9dcd2 }, 0.01);
  s.put([0, 0, 0.025], [0, 0, 0], 1, () => s.grid(4, 6, (u, v) => [(u - 0.5) * w, v * h, 0.05 * w * Math.sin(v * 3)], ART.at(second ? 'tagB' : 'tagA', { mat: 'art', color: second ? 0xf2e6c4 : MINT })));
}

/** A tray of concrete with round ends, as deep as `d`. */
function tray(s: Shape, w: number, h: number, d: number): void {
  const n = 6;
  const o: [number, number][] = [[w / 2, 0]];
  for (let i = 0; i <= n; i++) o.push([w / 2 - d * 0.5 + Math.sin((1 - i / n) * Math.PI * 0.5) * d * 0.5, d * 0.5 + Math.cos((1 - i / n) * Math.PI * 0.5) * d * 0.5]);
  for (let i = 0; i <= n; i++) o.push([-w / 2 + d * 0.5 - Math.sin((i / n) * Math.PI * 0.5) * d * 0.5, d * 0.5 + Math.cos((i / n) * Math.PI * 0.5) * d * 0.5]);
  o.push([-w / 2, 0]);
  s.put([0, h / 2, 0], [90, 0, 0], 1, () => s.plate(o, h, concrete));
}

/** A sail between three or four corners, pulled into a saddle. */
function sail(s: Shape, corners: readonly V3[], color: number, slack = 0.09): void {
  const [a, b, c, d] = corners.length === 4 ? corners : [corners[0], corners[1], corners[2], corners[2]];
  const n = 18;
  s.grid(n, n, (u, v) => {
    // Edges curve inward, as cloth under tension does.
    const pull = (t: number): number => slack * 4 * t * (1 - t);
    const [x, y] = [lerp(pull(v), 1 - pull(v), u), lerp(pull(u), 1 - pull(u), v)];
    return mix3(mix3(a, b, x), mix3(d, c, x), y);
  }, { mat: 'cloth', color: (u, v) => blend(color, blend(color, 0xffd071, 0.8), Math.abs(((u + v) * 5) % 2 - 1) > 0.5 ? 0.55 : 0), sway: (u, v) => 0.12 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) });
  const mid = mix3(mix3(a, b, 0.5), mix3(d, c, 0.5), 0.5);
  for (const p of corners) {
    const way = unit(add(p, mid, -1));
    s.tube([add(p, way, -0.12), add(p, way, 0.8)], 0.016, steel, 4);
    s.ball(p, 0.07, steel, 8);
  }
}

/** Foliage in the round, on top of what the block already has. */
const green = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box => ({ x0, y0, z0, x1, y1, z1, skin: 'leaf', soft: true });
export const hothouseLeaves: Box[] = [
  // Roof gardens that have come over the edge.
  green(-8.4, 8.7, -9.4, -2.6, 10.5, -7.5), green(4.6, 8.7, -9.2, 9.2, 10.1, -7.6), green(12, 8.6, -12, 14.7, 10.4, -7.6),
  green(-29, 4.6, -7.6, -22, 6, -5.4), green(-15.2, 4.6, 5.6, -13.6, 5.7, 10.1), green(17.7, 5.8, -5, 18.9, 7, 3), green(-15.4, 5.6, -26, -13.7, 7.2, -19.4),
  green(-6.6, 20.4, -31.4, 1, 23.4, -28.8), green(6, 20.2, -31.2, 12.6, 22.4, -28.9), green(-30, 13.4, -31.4, -19, 15.8, -28.9), green(-15, 13.5, -31.2, -7, 15.4, -29),
  green(13, 15.4, -31.4, 24, 18, -28.9), green(-31.4, 10.5, 4, -28.9, 12.8, 16), green(-31.4, 16.4, -26, -28.9, 19, -10), green(28.8, 18.4, -2, 31.4, 21, 10), green(28.9, 12.4, -24, 31.3, 14.6, -8),
];

export function hothouse(s: Shape): void {
  // The market: saffron cloth, seedlings and things in jars.
  stalls(s, (i, w, d, second, counter) => {
    awning(s, -w - 0.35, -d - 0.35, w + 0.35, d + 0.35, 2.62, { top: { mat: 'cloth', color: second ? 0xf0b428 : SAFFRON }, sag: 0.24, hem: 0.2, hemPaint: { mat: 'cloth', color: second ? SAFFRON : MAGENTA } });
    (counter > 1 ? [-1.15, -0.4, 0.4, 1.15] : [-0.55, 0.1, 0.6]).forEach((x, k) => {
      if ((i + k) % 3 === 0) {
        heap(s, x, 0, 0.62, 0.7, 0.085, [0xd6205f, 0xf0930f, 0xe8d24a]);
        return;
      }
      // A seedling under glass, or one that has outgrown it.
      s.put([x, 0.92, s.rng.range(-0.15, 0.15)], [0, s.rng.range(0, 360), 0], 1, () => {
        s.lathe([[0.13, 0], [0.19, 0.24], [0.21, 0.26], [0.18, 0.27], [0.02, 0.24]], { mat: 'paint', color: k % 2 ? 0xe4ddca : MINT }, { round: 16 });
        s.put([0, 0.24, 0], [0, 0, 0], 1, () => crown(s, 7, 0.42, 0.1, 0.55, [MAGENTA, PINK, WINE]));
        if (k === 1) s.put([0.16, 0.36, 0.1], [0, 30, 0], 1, () => label(s, 0.14, true, 0.14));
      });
    });
  });
  awning(s, -14, -5, -12.1, 7, 3.2, { top: { mat: 'cloth', color: SAFFRON }, sag: 0.05, hem: 0.3, hemPaint: { mat: 'cloth', color: 0xf0b428 } });
  for (let i = 0; i < 9; i++) s.put([-12.1, 3.15, -4.6 + i * 1.4], [0, 90, 0], 1, () => vine(s, s.rng.range(0.4, 0.9), 0.15));

  // The bloom, on a stalk that has gripped its stone.
  s.tube(curve([[1.5, 1.2, 7.9], [1.42, 2.2, 7.85], [1.62, 3.2, 7.95], [1.5, 4.1, 7.95]], 8), (t) => lerp(0.44, 0.26, t), { mat: 'cable', color: 0x5d8a3e }, 14);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2;
    const [c, z] = [Math.cos(a), Math.sin(a)];
    const edge = 0.92 / Math.max(Math.abs(c), Math.abs(z));
    s.tube(curve([[1.5 + c * 0.2, 1.95, 7.9 + z * 0.2], [1.5 + c * edge * 0.75, 1.42, 7.9 + z * edge * 0.75], [1.5 + c * (edge + 0.04), 1.1, 7.9 + z * (edge + 0.04)], [1.5 + c * (edge + 0.1), 0.15, 7.9 + z * (edge + 0.1)]], 6), (t) => lerp(0.17, 0.05, t), { mat: 'cable', color: 0x5d8a3e }, 8);
  }
  for (const [y, turn, k] of [[2.5, 20, 1.5], [2.75, 150, 1.7], [2.9, 265, 1.4]]) s.put([1.5, y, 7.9], [0, turn, 0], 1, () => leaf(s, k * 1.3, k * 0.42, 0.5, WINE, 5, 2));
  s.put([1.5, 4.15, 7.95], [26, -8, 6], 1, () => bloom(s, 3.1));

  // Shade over the plaza, and a can to water it with.
  sail(s, [[-13.4, 5.6, 9.4], [-7.6, 9.3, -7.6], [3.4, 9.2, -7.7], [-2.5, 6.2, 4]], SAFFRON);
  sail(s, [[17.8, 6.7, 5.6], [13.6, 9.6, -7.7], [5.4, 9.2, -7.7], [8.6, 5.8, 2]], 0xf0b428);
  sail(s, [[-29.6, 9.4, 12], [-14.4, 5.7, 8.5], [-29.6, 8.8, 21]], SAFFRON, 0.07);
  for (const [x, y, z, top] of [[-2.5, 6.2, 4, 7], [8.6, 5.8, 2, 6.8]]) s.tube([[x, y, z], [x * 0.96, top + 6.5, z - 5]], 0.02, steel, 4);
  s.put([10.6, 13.1, -11.4], [0, 196, -20], 1, () => wateringCan(s, 1.8));
  s.box(-4, 17.2, -14.6, 31, 17.6, -14.1, mint, 0.05);
  for (let i = 0; i < 23; i++) s.tube([[-4 + i * 1.5, 17.55, -14.35], [-3.25 + i * 1.5, 18.6, -14.35], [-2.5 + i * 1.5, 17.55, -14.35]], 0.05, mint, 4);
  s.box(-4, 18.5, -14.45, 31, 18.68, -14.25, mint, 0.03);
  s.box(30.3, 12.9, -14.8, 31.2, 21, -13.9, mint, 0.05);
  for (const x of [9.6, 11.6]) s.tube([[x, 17.2, -14.3], [10.7, 15.2, -11.4]], 0.03, steel, 4);

  // The exchange has become a planter with an office in it.
  for (const [x, w] of [[-5, 4.2], [9.1, 5.8]]) s.put([x, 3.05, -8], [0, 0, 0], 1, () => tray(s, w, 0.28, 0.7));
  s.put([3, 2.75, -8], [0, 0, 0], 1, () => tray(s, 3.6, 0.32, 1.5));
  for (const [x, w] of [[-3.9, 6.6], [1.9, 3.9]]) s.put([x, 7.25, -8], [0, 0, 0], 1, () => tray(s, w, 0.3, 0.8));
  for (let i = 0; i < 64; i++) {
    const x = s.rng.range(-7.6, 13.7);
    const over = x > 9.9 && x < 11.5 ? 1.3 : (x > -6.8 && x < 3.4 ? 2 : 4);
    s.put([x, 8.95, -7.98], [0, 0, 0], 1, () => vine(s, s.rng.range(0.7, over), 0.24));
  }
  for (let i = 0; i < 12; i++) s.put([i < 6 ? -7 + i * 0.75 : 6.4 + (i - 6) * 0.9, 3.1, -7.45], [0, 0, 0], 1, () => vine(s, s.rng.range(0.4, 1.1), 0.17));
  for (const x of [-7.75, 0.6, 5.1, 13.75]) s.box(x - 0.22, 0, -8.1, x + 0.22, 9.2, -7.72, concrete, 0.06);
  s.box(-8.05, 3.86, -8.05, 8.6, 4.24, -7.93, concrete, 0.02);
  s.put([5.0, 4.6, -7.6], [0, 0, -4], 1, () => label(s, 1.7, false, 0));
  for (const [x, y, z, t, k] of [[-3.3, 1.5, -4.0, 0, 1.4], [7.9, 1.5, -4, 40, 1.5], [-11.3, 1.6, 12.2, 90, 1.6], [14.4, 1.6, 14, 20, 1.6], [21, 1.4, 13.4, 0, 2.1], [-27.4, 2.6, 16, 0, 1.9]]) {
    s.put([x, y, z], [0, t, 0], k, () => crown(s, 9, 1, 0.24, 0.75, [MAGENTA, WINE, PINK, 0xa81d7a], 4, 1));
  }
  for (const [x, y, z, t, b] of [[-2.4, 1.25, -3.25, 8, 0], [9.0, 1.25, -3.25, -10, 1], [-10.2, 1.2, 12.95, 14, 1], [13.6, 1.2, 14.75, 160, 0], [2.95, 1.0, 10.9, 12, 1]]) s.put([x, y, z], [0, t, 0], 1, () => label(s, 0.42, !!b, 0.75));

  // Pitchers under the pipes, drinking.
  for (const [x, y, z, k] of [[-12.6, 4.9, -18.3, 0.9], [-11.2, 4.9, -18.3, 1.2], [-9.6, 4.9, -18.3, 1], [15.2, 3.9, -21, 1.0], [16.8, 3.9, -21, 0.8]]) {
    s.put([x, y - 0.25, z], [0, s.rng.range(0, 360), 0], 1, () => pitcher(s, k, MAGENTA));
    s.tube([[x, y + 0.1, z], [x, y - 0.25, z]], 0.02, stem, 4);
  }
  const line = (a: V3, b: V3, sag: number): void => string(s, a, b, sag, 1.15, 0x5b7d3a, (i) => {
    if (i % 3 === 0) {
      s.tube([[0, 0, 0], [0, -0.3, 0]], 0.012, stem, 3);
      s.put([0, -0.3, 0], [0, i * 77, 0], 1, () => pitcher(s, 0.55, i % 2 ? MAGENTA : 0xe0701a));
    } else vine(s, 0.45 + (i % 4) * 0.2, 0.16);
  }, 0.03);
  line([-13.9, 4.8, -7], [-7.8, 8.8, -8], 0.5);
  line([18.1, 5.9, 5], [9.2, 8.8, -8], 1.1);
  line([-14, 4.7, 9.8], [18.1, 5.9, 5.8], 1.3);

  // Fronts: tray over tray, each one overflowing.
  for (const f of FRONTS) {
    const row = f.name === 'back' ? 3.1 : 3.4;
    each(s, f, 5.2, row, (i, j) => {
      const w = 4.6;
      const dx = (j % 2 ? 0.5 : -0.5) * (f.name === 'back' ? 0.5 : 0.8);
      s.put([dx, -row * 0.42, 0], [0, 0, 0], 1, () => {
        tray(s, w, 0.62, 1.15);
        s.put([0, 0.72, 0.03], [0, 0, 0], 1, () => s.plate([[-w * 0.44, 0], [w * 0.44, 0], [w * 0.44, 1.75], [-w * 0.44, 1.75]], 0.03, { mat: 'glass', color: 0x3f8b83 }));
        for (let k = 0; k < 5; k++) s.box(-w * 0.44 + k * w * 0.22 - 0.03, 0.62, 0.02, -w * 0.44 + k * w * 0.22 + 0.03, 2.5, 0.1, { mat: 'metal', color: 0xd9dcd2 }, 0.01);
        for (let k = 0; k < 9; k++) s.put([s.rng.range(-w * 0.44, w * 0.44), 0.6, s.rng.range(0.95, 1.12)], [0, 0, 0], 1, () => vine(s, s.rng.range(0.6, 2.7), 0.32));
        for (let k = 0; k < 90; k++) {
          const [x, z] = [s.rng.range(-w * 0.5, w * 0.5), s.rng.range(0.55, 1.35)];
          s.sprig([x, 0.72 + s.rng.range(-0.35, 0.45) * (1.6 - z), z], [s.rng.range(-0.5, 0.5), 0.6, 0.6], s.rng.range(0.24, 0.4));
        }
        for (let k = 0; k < 3; k++) s.put([(k - 1) * 1.4 + s.rng.range(-0.3, 0.3), 0.6, 0.6], [0, s.rng.range(0, 360), 0], s.rng.range(0.8, 1.25), () => crown(s, 7, 1, 0.24, 0.7, [MAGENTA, WINE, PINK, 0xa81d7a]));
        if ((i + j * 2) % 5 === 0) s.put([s.rng.range(-1.2, 1.2), -0.6, 1.2], [0, 0, 0], 1, () => label(s, 0.62, (i + j) % 2 === 0, 0));
      });
    });
    onFront(s, f, () => s.box(-0.1, f.top - 0.5, -0.3, f.long + 0.1, f.top + 0.1, 0.45, concrete, 0.12));
  }
  // More of them, out in the haze.
  for (const [x, z, r, h] of [[-22, -46, 5, 27], [2, -54, 6.5, 38], [27, -44, 5.5, 29], [-44, -14, 5, 25], [46, 4, 6, 31], [44, -36, 6, 24], [-46, 22, 5.5, 20]]) {
    s.put([x, 0, z], [0, s.rng.range(0, 90), 0], 1, () => {
      s.lathe([[r * 0.8, 0], [r * 0.8, h]], concrete, { round: 28 });
      for (let y = 6; y <= h; y += 3.6) {
        s.lathe([[r * 0.8, y - 0.5], [r * 1.12, y], [r * 1.12, y + 0.7], [r * 0.8, y + 0.7]], concrete, { round: 28 });
        for (let k = 0; k < 11; k++) s.put([0, y + 0.6, 0], [0, (k / 11) * 360 + y * 17, 0], 1, () => s.put([0, 0, r * 1.1], [0, -90, 0], s.rng.range(1.6, 2.6), () => {
          for (let q = 0; q < 26; q++) s.sprig([s.rng.range(-0.2, 0.3), s.rng.range(-0.7, 0.35), s.rng.range(-0.75, 0.75)], [0.7, 0.5, 0], s.rng.range(0.5, 0.95));
          crown(s, 4, 1, 0.34, 0.6, [MAGENTA, WINE, 0xa81d7a]);
        }));
      }
    });
  }
  // A greenhouse for the greenhouse, over the workshop.
  const hoops = ring(5.9, 0, 20, 0, Math.PI);
  for (let k = 0; k <= 8; k++) s.put([24.05, 6.25, -14.6 + k * 1.6], [0, 0, 0], 1, () => s.tube(hoops, 0.07, mint, 5));
  for (let k = 0; k <= 10; k++) s.tube([[24.05 + hoops[k * 2][0], 6.25 + hoops[k * 2][1], -14.6], [24.05 + hoops[k * 2][0], 6.25 + hoops[k * 2][1], -1.8]], 0.045, mint, 4);
  for (let k = 0; k < 14; k++) s.put([s.rng.range(21.5, 26.6), 11.6, s.rng.range(-14, -2)], [0, 0, 0], 1, () => vine(s, s.rng.range(1, 3), 0.3));
  s.tube(hang([12.4, 12.4, -11], [18.2, 6, -9], 1.2), 0.06, { mat: 'cable', color: 0xf0b050 }, 5);
}
