/** What the festival is made of: dishes, lanterns, silk, televisions, faces, and the paints they share. */
import { ART } from './art.ts';
import { ring } from './common.ts';
import { add, blend, cross, curve, Shape, TAU, unit, type Paint, type V3 } from './shape.ts';

export const RED = 0xc62d16;
export const COBALT = 0x17399a;
export const CREAM = 0xecdcbc;
export const GOLD = 0xdba234;
export const PLUM = 0x5a1f4e;
export const gold: Paint = { mat: 'metal', color: GOLD };
export const red: Paint = { mat: 'lacquer', color: RED };
export const blue: Paint = { mat: 'lacquer', color: COBALT };
export const machine = (color: number): Paint => ({ mat: 'machine', color });

/** An old dish, lacquered and gilded, open toward +y. */
export function dish(s: Shape, r: number, deep: number, inside: number, outside: number, ribs: number, detail = 1): void {
  const profile = Array.from({ length: 9 }, (_, i) => [Math.max(0.01, (i / 8) * r), (i / 8) ** 2 * deep] as const);
  const petals = (u: number, v: number): number => {
    const k = (u * ribs) % 1;
    const tip = Math.abs(k - 0.5) * 2;
    return v > 0.93 ? GOLD : v > 0.55 + 0.3 * (1 - tip) ? inside : v > 0.5 + 0.3 * (1 - tip) ? GOLD : v < 0.16 ? GOLD : blend(inside, CREAM, 0.88);
  };
  s.lathe(profile, { mat: detail > 1 ? 'lacquer' : 'paint', color: petals }, { round: ribs * 4 * detail, up: true });
  s.lathe(profile.map(([q, y]) => [q, y - 0.035 * r ** 0.5]), { mat: 'lacquer', color: outside }, { round: ribs * 2 });
  for (let i = 0; i < ribs; i++) s.tube(profile.filter((_, k) => k % 2 === 0).map(([q, y]) => [Math.cos((i / ribs) * TAU) * q, y - 0.05 * r ** 0.5, Math.sin((i / ribs) * TAU) * q] as V3), 0.012 * r ** 0.7, gold, 4);
  s.tube(ring(r, 0, ribs * 4).map(([x, y]) => [x, deep, y] as V3), 0.018 * r ** 0.7, gold, 5);
}

/** A paper lantern. Its top hangs at the origin. */
export function lantern(s: Shape, r: number, tall: number, color: number, other: number): void {
  const n = 8;
  const profile = Array.from({ length: n * 2 + 1 }, (_, i) => {
    const t = i / (n * 2);
    return [r * (0.42 + 0.58 * Math.sin(Math.PI * (0.08 + 0.84 * t)) ** 0.7) * (i % 2 ? 1 : 0.95), -0.06 - t * tall] as const;
  });
  s.lathe(profile, { mat: 'paper', color: (_, v) => (v > 0.4 && v < 0.6 ? other : color) }, { round: 14 });
  for (const y of [-0.02, -0.07 - tall]) s.lathe([[0.02, y + 0.03], [r * 0.52, y + 0.03], [r * 0.52, y - 0.04], [0.02, y - 0.04]], gold, { round: 10 });
  s.grid(2, 3, (u, v) => [(u - 0.5) * r * (0.24 + 0.3 * v), -0.1 - tall - v * r * 1.5, 0], { mat: 'cloth', color: other, sway: (_, v) => v * 0.08 });
}

/** A ribbon along a line that lies flat like silk and flutters. */
export function ribbon(s: Shape, line: readonly V3[], wide: number, color: (u: number, v: number) => number, twist = 0, sway = 0.12): void {
  const n = line.length - 1;
  s.grid(4, n, (u, v) => {
    const i = Math.round(v * n);
    const way = unit(add(line[Math.min(n, i + 1)], line[Math.max(0, i - 1)], -1));
    const side = unit(cross(way, [0, 1, 0]));
    const up = cross(side, way);
    const a = Math.sin(v * 7 + twist) * 0.7;
    const k = (u - 0.5) * wide;
    const ripple = 0.06 * wide * Math.sin(u * 9 + v * 30);
    return add(add(line[i], side, Math.cos(a) * k), up, Math.sin(a) * k + ripple);
  }, { mat: 'cloth', color, sway: (_, v) => sway * Math.sin(v * Math.PI) });
}

/** An old television. Its screen looks toward +z. */
export function television(s: Shape, w: number, body: Paint, face: number): void {
  const h = w * 0.82;
  s.box(-w / 2, -h / 2, -w * 0.12, w / 2, h / 2, w * 0.2, body, w * 0.06);
  s.grid(6, 1, (u, v) => {
    const a = u * TAU + Math.PI / 4;
    const k = v ? 0.3 : 0.46;
    return [Math.sign(Math.cos(a)) * w * k * Math.min(1, Math.abs(Math.cos(a)) * 1.42), Math.sign(Math.sin(a)) * h * k * Math.min(1, Math.abs(Math.sin(a)) * 1.42), -w * (v ? 0.62 : 0.1)];
  }, body, () => [0, 0, -w * 0.3]);
  s.grid(8, 8, (u, v) => {
    const [x, y] = [u * 2 - 1, v * 2 - 1];
    return [x * w * 0.4, y * h * 0.39, w * (0.225 + 0.05 * (1 - x * x) * (1 - y * y))];
  }, { mat: 'glass', color: face });
  s.box(-w * 0.44, -h * 0.44, w * 0.18, w * 0.44, -h * 0.4, w * 0.23, gold, 0.01);
  s.box(-w * 0.44, h * 0.4, w * 0.18, w * 0.44, h * 0.44, w * 0.23, gold, 0.01);
}

/** The dragon follows a line. Silk over hoops, a ridge of circuit boards, and a television that still seems to look at you. */
export function dragon(s: Shape, points: readonly V3[], r: number): void {
  const line = curve(points, 9).toReversed();
  const n = line.length - 1;
  const size = (t: number): number => r * Math.min(1, 0.55 + t * 5) * (1 - 0.75 * Math.max(0, (t - 0.45) / 0.55) ** 1.4);
  s.tube(line, (t) => size(t) * (1 + 0.07 * Math.abs(Math.sin(t * n * 0.5 * Math.PI)) - 0.04), {
    mat: 'scales', color: (u, v) => (u > 0.12 && u < 0.38 ? blend(CREAM, GOLD, 0.35) : Math.floor(v * 24) % 6 === 5 ? COBALT : blend(RED, 0xe4602a, 0.35 * Math.sin(v * 60) ** 2)), sway: 0.05,
  }, 16);
  const frame = (i: number): { p: V3; way: V3; side: V3; up: V3; t: number } => {
    const way = unit(add(line[Math.min(n, i + 1)], line[Math.max(0, i - 1)], -1));
    const side = unit(cross(way, [0, 1, 0]));
    return { p: line[i], way, side, up: cross(side, way), t: i / n };
  };
  const from = (f: ReturnType<typeof frame>, a: number, b: number, c: number): V3 => add(add(add(f.p, f.way, a), f.up, b), f.side, c);
  for (let i = 1; i < n; i++) {
    const f = frame(i);
    const k = size(f.t);
    // The ridge: triangles of gilded board, one after the other.
    s.grid(1, 2, (u, v) => from(f, (u - 0.5) * k * 0.7 * (1 - v) + v * k * 0.35, k * (0.9 + v * 0.75), 0), { mat: 'leaf', color: i % 2 ? GOLD : 0x1f6f74, uv: (u, v) => [(u - 0.5) * 0.8, v * 0.5], sway: 0.05 });
    if (i % 4 === 0) s.tube(Array.from({ length: 17 }, (_, q) => from(f, 0, Math.sin((q / 16) * TAU) * k * 1.05, Math.cos((q / 16) * TAU) * k * 1.05)), 0.03 * r, gold, 4);
    if (i % 3 === 0) for (const side of [-1, 1]) s.grid(2, 4, (u, v) => from(f, (u - 0.5) * 0.24 * k - v * k * 0.4, -k * (0.2 + v * 1.25), side * k * (0.97 + 0.15 * v)), { mat: 'cloth', color: i % 2 ? COBALT : GOLD, sway: (_, v) => 0.05 + v * 0.16 });
  }
  // The head.
  const h = frame(0);
  const yaw = (Math.atan2(-h.way[0], -h.way[2]) * 180) / Math.PI;
  s.put(add(h.p, h.way, -0.35 * r), [-6, yaw, 0], r, () => {
    television(s, 2.1, red, 0x1a3f63);
    // Two lenses for eyes, a jaw of lacquer with keys for teeth.
    for (const x of [-0.42, 0.42]) {
      s.put([x, 0.16, 0.55], [90, 0, 0], 1, () => s.lathe([[0.02, 0.1], [0.2, 0.1], [0.3, 0.02], [0.32, -0.16]], { mat: 'lacquer', color: (_, v) => (v < 0.3 ? 0x3a1030 : v < 0.62 ? GOLD : CREAM) }, { round: 18 }));
      s.put([x, 0.95, 0.1], [0, 0, x < 0 ? 24 : -24], 1, () => {
        s.tube(curve([[0, 0, 0], [0.05, 0.7, -0.2], [x * 0.7, 1.3, -0.75], [x * 1.6, 1.7, -0.7]], 6), (t) => 0.1 * (1 - t * 0.8), gold, 8);
        s.tube([[0, 0.66, -0.18], [x * 1.2, 1.0, 0.15]], 0.04, gold, 5);
      });
    }
    s.box(-0.85, -1.22, -0.1, 0.85, -1.02, 1.25, blue, 0.06);
    s.box(-0.9, -0.9, 0.3, 0.9, -0.66, 1.4, red, 0.08);
    for (let i = 0; i < 9; i++) s.box(-0.76 + i * 0.17, -1.03, 1.1, -0.63 + i * 0.17, -0.9, 1.22, { mat: 'paint', color: CREAM }, 0.02);
    for (const x of [-0.5, 0.5]) s.tube(curve([[x, -0.7, 1.4], [x * 2, -0.5, 2.1], [x * 2.6, -1.3, 2.4], [x * 3.6, -1.1, 3]], 6), (t) => 0.045 * (1 - t * 0.7), { mat: 'cable', color: GOLD }, 5);
    s.grid(3, 6, (u, v) => [(u - 0.5) * 0.5 * (1 - v * 0.6), -1.15 - v * 1.1, 1.05 + 0.25 * Math.sin(v * 3)], { mat: 'cloth', color: GOLD, sway: (_, v) => v * 0.12 });
    // A mane of paper.
    for (let i = 0; i < 38; i++) {
      const a = (i / 38) * TAU;
      const [x, y] = [Math.cos(a) * 1.05, Math.sin(a) * 0.86];
      const c = [CREAM, COBALT, GOLD, CREAM][i % 4];
      s.grid(1, 4, (u, v) => [x * (1 + v * 0.75) + (u - 0.5) * 0.24 * -Math.sin(a), y * (1 + v * 0.75) + (u - 0.5) * 0.24 * Math.cos(a), -0.2 - v * 0.9 + 0.12 * Math.sin(v * 5 + i)], { mat: 'paper', color: c, sway: (_, v) => v * 0.12 });
    }
  });
}

/** A face to wear, looking toward +z. */
export function mask(s: Shape, k: number, which: number): void {
  const [base, mark] = ([[CREAM, RED], [RED, GOLD], [COBALT, CREAM], [GOLD, COBALT], [CREAM, COBALT]] as const)[which % 5];
  s.grid(16, 16, (u, v) => {
    const [x, y] = [u * 2 - 1, v * 2 - 1];
    const w = Math.sqrt(Math.max(0, 1 - Math.abs(y) ** 2.6)) * (0.72 + 0.12 * y);
    const nose = Math.exp(-((x * 5) ** 2)) * Math.max(0, 1 - Math.abs(y + 0.05) * 2.2) * 0.3;
    return [x * w * k * 0.5, y * k * 0.62, k * (0.34 * Math.sqrt(Math.max(0, 1 - x * x * 0.95)) * (1 - 0.35 * y * y) + nose - 0.05 * Math.exp(-(((Math.abs(x) - 0.42) * 5) ** 2 + ((y - 0.18) * 5) ** 2)))];
  }, { mat: 'lacquer', color: (u, v) => {
    const [x, y] = [Math.abs(u * 2 - 1), v * 2 - 1];
    if (Math.hypot((x - 0.42) * 1.0, (y - 0.18) * 2.4) < 0.17) return PLUM;
    if (Math.abs(y + 0.5) < 0.07 && x < 0.3) return PLUM;
    if (which % 2 ? Math.abs(x - 0.42) < 0.09 && y < 0 : y > 0.5 - x * 0.3) return mark;
    return base;
  } });
}

/** A cooling fan with paper in its blades. */
export function pinwheel(s: Shape, r: number, a: number, b: number): void {
  s.put([0, 0, 0.06], [0, 0, s.rng.range(0, 60)], r, () => {
    for (let i = 0; i < 8; i++) s.put([0, 0, 0], [0, 0, i * 45], 1, () => s.grid(3, 4, (u, v) => [v * (1 - 0.1 * u), (u - 0.1) * 0.62 * v, 0.05 + 0.22 * u * v], { mat: 'paper', color: i % 2 ? a : b }));
    s.ball([0, 0, 0.12], 0.13, gold, 10);
    s.tube(ring(1.04, 0, 28), 0.035, gold, 5);
  });
}

/** A silk banner with something written on it, hung by its top edge. */
export function banner(s: Shape, w: number, h: number, second: boolean): void {
  s.tube([[-w / 2 - 0.1, 0, 0.12], [w / 2 + 0.1, 0, 0.12]], 0.035, gold, 6);
  s.grid(6, 16, (u, v) => [(u - 0.5) * w, -(1 - v) * h, 0.12 + 0.05 * Math.sin((1 - v) * 9 + u * 3) * (1 - v)], { ...ART.at(second ? 'tagB' : 'tagA', { mat: 'art', color: second ? RED : COBALT }), sway: (_, v) => (1 - v) * 0.07 });
  s.grid(8, 2, (u, v) => [(u - 0.5) * w, -h - v * 0.3, 0.12], { mat: 'cloth', color: GOLD, sway: (_, v) => 0.07 + v * 0.05 });
}
