import { NEON, type Piece, type PieceKind, type Place } from '../../content/mile/index.ts';
import { blend, curve, hang, lerp, Shape, TAU, type Paint, type V2, type V3 } from './shape.ts';

/**
 * What stands in the parks and squares of src/content/mile/places.ts, each piece as seen from the south of it. Anything larger than a hand
 * is where its boxes in that file are.
 */
const RED: Paint = { mat: 'lacquer', color: 0xa8281c };
const BLACK: Paint = { mat: 'lacquer', color: 0x17181a };
const STONE: Paint = { mat: 'concrete', color: 0x7c7d78 };
const PALE: Paint = { mat: 'concrete', color: 0xa9a69c };
const WOOD: Paint = { mat: 'wood', color: 0x4a3524 };
const LIGHTWOOD: Paint = { mat: 'wood', color: 0x7d5f3f };
const TILE: Paint = { mat: 'scales', color: 0x2a3236 };
const COPPER: Paint = { mat: 'metal', color: 0x3f6a5c };
const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x2b2d30 };
const WIRE: Paint = { mat: 'rubber', color: 0x141516 };
const glow = (color: number): Paint => ({ mat: 'neon', color });
const SAME: V3 = [0, 0, 0];
/** A paper lantern or a window, which one can look at without squinting. */
const PAPER = 0x8a4416, AMBER = 0xb87430;

/** A roof with eaves that swing up at their corners. `rise` above the eaves, and a ridge as long as `ridge` of its width. */
function roof(s: Shape, w: number, d: number, y: number, rise: number, paint: Paint, ridge = 0.6, swing = 0.1): void {
  const [a, b] = [w / 2, d / 2];
  // Four sheets, each from its eave to the ridge, steeper toward the top.
  for (const [turn, half, deep, top] of [[0, a, b, a * ridge], [180, a, b, a * ridge], [90, b, a, 0.02], [270, b, a, 0.02]] as const) {
    const far = turn % 180 === 0 ? 0 : a * ridge;
    s.put([0, y, 0], [0, turn, 0], 1, () => s.grid(12, 7, (u, v) => {
      const k = u * 2 - 1, e = Math.abs(k);
      return [k * lerp(half, top, v), rise * (0.55 * v + 0.45 * v * v) + swing * w * e ** 4 * (1 - v) ** 2, lerp(deep, far, v)];
    }, paint, () => [0, -2, 0]));
  }
  // The edge under the tiles, with its rafters.
  for (const [turn, half, deep] of [[0, a, b], [180, a, b], [90, b, a], [270, b, a]] as const) s.put([0, y, 0], [0, turn, 0], 1, () => {
    s.grid(12, 1, (u, v) => { const k = u * 2 - 1; return [k * half, swing * w * k ** 4 - v * 0.18, deep - v * 0.05]; }, { mat: 'wood', color: 0x3a2018 }, () => [0, 0, 0]);
    s.grid(8, 1, (u, v) => { const k = u * 2 - 1; return [k * half * (1 - v * 0.25), swing * w * k ** 4 * (1 - v) - 0.18, deep * (1 - v * 0.3)]; }, { mat: 'wood', color: 0x5c2a1e }, () => [0, 2, 0]);
  });
  if (ridge > 0.1) {
    s.box(-a * ridge - 0.15, y + rise - 0.05, -0.14, a * ridge + 0.15, y + rise + 0.28, 0.14, TILE, 0.05);
    for (const k of [-1, 1]) s.tube(curve([[k * a * ridge, y + rise + 0.1, 0], [k * (a * ridge + 0.3), y + rise + 0.4, 0], [k * (a * ridge + 0.25), y + rise + 0.75, 0]], 4), (t) => 0.1 - t * 0.07, TILE, 6);
  }
}

/** Posts, beams and paper walls with light behind them. */
function room(s: Shape, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, n: number, post: Paint): void {
  const lit: Paint = glow(AMBER);
  for (let i = 0; i <= n; i++) for (const z of [z0, z1]) s.tube([[lerp(x0, x1, i / n), y0, z], [lerp(x0, x1, i / n), y1, z]], 0.13, post, 10);
  for (const y of [y0 + 0.1, y1 - 0.5, y1 - 0.12]) for (const z of [z0, z1]) s.box(x0 - 0.2, y - 0.1, z - 0.09, x1 + 0.2, y + 0.1, z + 0.09, post, 0.02);
  for (const x of [x0, x1]) { s.box(x - 0.06, y0, z0, x + 0.06, y1, z1, { mat: 'plaster', color: 0xb8ad98 }, 0.01); s.box(x - 0.09, y1 - 0.24, z0 - 0.2, x + 0.09, y1 - 0.02, z1 + 0.2, post, 0.02); }
  s.box(x0, y0, z0 - 0.04, x1, y1, z0 + 0.04, { mat: 'plaster', color: 0xb8ad98 }, 0.01);
  for (let i = 0; i < n; i++) {
    const [a, b] = [lerp(x0, x1, i / n) + 0.14, lerp(x0, x1, (i + 1) / n) - 0.14];
    // The middle stands open, and something golden is in there.
    if (n % 2 && i === (n - 1) / 2) { s.box(a, y0, z1 - 0.9, b, y1 - 0.6, z1 - 0.8, glow(0x5a3412), 0.01); continue; }
    s.box(a, y0 + 0.7, z1 - 0.05, b, y1 - 0.6, z1 - 0.03, lit, 0.004);
    s.box(a, y0, z1 - 0.06, b, y0 + 0.7, z1 + 0.01, LIGHTWOOD, 0.01);
    for (let k = 1; k < 5; k++) { const x = lerp(a, b, k / 5); s.box(x - 0.014, y0 + 0.7, z1 - 0.03, x + 0.014, y1 - 0.6, z1, WOOD, 0.003); }
    for (let k = 1; k < 5; k++) { const y = lerp(y0 + 0.7, y1 - 0.6, k / 5); s.box(a, y - 0.014, z1 - 0.03, b, y + 0.014, z1, WOOD, 0.003); }
  }
}

/** A lantern of paper on ribs. */
function lantern(s: Shape, r: number, h: number, color = 0xa82a14): void {
  s.lathe([[r * 0.62, 0], [r * 0.95, h * 0.16], [r, h * 0.5], [r * 0.95, h * 0.84], [r * 0.62, h]], { mat: 'neon', color: (u, v) => blend(color, 0x1c0502, Math.floor(u * 24) % 24 > 15 && Math.abs(v - 0.5) < 0.24 ? 0.8 : 0.25 * Math.abs(Math.sin(v * 24)) + 0.5 * Math.abs(v - 0.5)) }, { round: 28, fine: 5 });
  for (const [y, k] of [[-h * 0.05, 1], [h * 0.97, 1]] as const) s.lathe([[0.01, y], [r * 0.66 * k, y], [r * 0.66 * k, y + h * 0.08], [0.01, y + h * 0.08]], BLACK, { round: 20 });
}

/** A mesh of wire or net, `w` by `h`, as threads `every` apart. */
function mesh(s: Shape, w: number, h: number, every: number, paint: Paint, r = 0.006): void {
  const n = Math.ceil((w + h) / every);
  for (let i = 1; i < n; i++) for (const m of [-1, 1]) {
    const t = i * every;
    const [a, b]: V2[] = [[Math.min(t, w), Math.max(0, t - w)], [Math.max(0, t - h), Math.min(t, h)]];
    if (a[0] - b[0] < 0.05) continue;
    s.grid(1, 1, (u, v) => [m * (lerp(a[0], b[0], v) - w / 2) + (u - 0.5) * r * 2, lerp(a[1], b[1], v), 0], paint, () => [0, 0, -9]);
  }
}

/** Leaves or blossoms around a point: small sheets that look every way. */
function cloud(s: Shape, at: V3, r: number, many: number, size: number, colors: readonly number[]): void {
  const g = s.rng;
  for (let i = 0; i < many; i++) {
    const a = g.range(0, TAU), b = Math.acos(g.range(-0.5, 1)), k = r * (0.55 + 0.45 * Math.sqrt(g.next()));
    const c = colors[g.int(colors.length)];
    s.put([at[0] + Math.cos(a) * Math.sin(b) * k, at[1] + Math.cos(b) * k * 0.7, at[2] + Math.sin(a) * Math.sin(b) * k], [g.range(-70, 70), g.range(0, 360), g.range(-40, 40)], size * g.range(0.7, 1.3), () =>
      s.grid(2, 1, (u, v) => [u - 0.5, 0.16 * Math.sin(u * Math.PI), (v - 0.5) * (0.25 + 0.75 * Math.sin(u * Math.PI))], { mat: 'leaf', color: c, sway: 0.04, uv: (u, v) => [u * 2 - 1, v] }));
  }
}

/** Steps along x for something that repeats. */
const along = (n: number, w: number, call: (x: number, i: number) => void): void => { for (let i = 0; i < n; i++) call(n === 1 ? 0 : lerp(-w / 2, w / 2, i / (n - 1)), i); };

const DRAW: Record<PieceKind, (s: Shape, p: Piece) => void> = {
  torii(s, { w, h, seed }) {
    const a = w / 2, r = w * 0.045;
    for (const k of [-1, 1]) {
      s.tube([[k * a * 1.04, 0, 0], [k * a * 0.96, h * 0.95, 0]], (t) => r * (1.08 - t * 0.16), RED, 16);
      s.put([k * a * 1.035, 0, 0], SAME, 1, () => s.lathe([[r * 1.5, 0], [r * 1.5, h * 0.05], [r * 1.25, h * 0.07], [r * 1.1, h * 0.07]], BLACK, { round: 16 }));
    }
    // The top beam bends up at both ends, with a black one on it.
    const beam = (y: number, half: number, high: number, deep: number, paint: Paint): void => s.grid(4, 16, (u, v) => {
      const k = v * 2 - 1, c = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]][Math.round(u * 4)];
      return [k * half * (1 + 0.02 * c[1]), y + (c[1] * high) / 2 + h * 0.035 * Math.abs(k) ** 2.4, (c[0] * deep) / 2];
    }, paint, (_, v) => [(v * 2 - 1) * half, y + h * 0.035 * Math.abs(v * 2 - 1) ** 2.4, 0]);
    beam(h * 0.935, a * 1.38, h * 0.05, r * 2.1, RED);
    beam(h * 0.98, a * 1.44, h * 0.035, r * 2.8, BLACK);
    s.box(-a * 1.16, h * 0.77, -r * 0.7, a * 1.16, h * 0.82, r * 0.7, RED, 0.02);
    for (const k of [-1, 1]) s.box(k * a * 1.12 - r * 0.5, h * 0.755, -r * 0.8, k * a * 1.12 + r * 0.5, h * 0.835, r * 0.8, RED, 0.01);
    if (w > 3) s.box(-w * 0.05, h * 0.82, r * 0.4, w * 0.05, h * 0.91, r * 1.1, BLACK, 0.01);
    if (w > 5) {
      // A rope as thick as an arm, with folded paper on it.
      s.tube(hang([-a * 0.96, h * 0.74, r], [a * 0.96, h * 0.74, r], h * 0.07, 16), (t) => 0.05 + 0.1 * Math.sin(t * Math.PI), { mat: 'cloth', color: 0xc8b078 }, 10);
      for (const t of [0.2, 0.4, 0.6, 0.8]) { const x = lerp(-a, a, t), y = h * 0.74 - h * 0.07 * 4 * t * (1 - t); for (let i = 0; i < 4; i++) s.grid(1, 1, (u, v) => [x + (u - 0.5) * 0.2 + (i % 2) * 0.1, y - 0.1 - (i + v) * 0.17, r + 0.02 * i], { mat: 'paper', color: 0xe8e4da, sway: 0.03 * i }); }
    }
    if (seed % 4 === 0 && w < 4) s.put([0, h * 0.5, 0], SAME, 1, () => { s.tube([[0, h * 0.27, 0], [0, 0.44, 0]], 0.006, WIRE, 4); lantern(s, 0.17, 0.44); });
  },
  hall(s, { w, d, h }) {
    const [a, b] = [w / 2, d / 2];
    s.box(-a, 0, -b, a, 0.9, b, STONE, 0.05);
    for (let i = 0; i < 3; i++) s.box(-a * 0.5, 0, b + i * 0.5 - 0.02, a * 0.5, 0.75 - i * 0.25, b + (i + 1) * 0.5 - 0.02, STONE, 0.03);
    room(s, -a * 0.8, -b * 0.8, a * 0.8, b * 0.35, 0.9, h * 0.56, w > 12 ? 5 : 3, RED);
    for (const x of [-a * 0.5, a * 0.5]) s.tube([[x, 0.9, b * 0.88], [x, h * 0.58, b * 0.88]], 0.16, RED, 12);
    s.box(-a * 0.62, h * 0.53, b * 0.82, a * 0.62, h * 0.57, b * 0.94, RED, 0.02);
    for (const k of [-1, 1]) for (let i = 0; i < 2; i++) { const y = 1.3 + i * 0.4; s.box(k * a * 0.95 - 0.05, y, -b * 0.9, k * a * 0.95 + 0.05, y + 0.1, b * 0.9, RED, 0.02); s.box(Math.min(k * a * 0.5, k * a * 0.95), y, b * 0.86, Math.max(k * a * 0.5, k * a * 0.95), y + 0.1, b * 0.92, RED, 0.02); }
    roof(s, w * 1.15, d * 1.15, h * 0.58, h * 0.4, COPPER, 0.55, 0.045);
    // The bell with its rope, the box for coins, and lanterns with the givers' names.
    s.tube([[0, h * 0.55, b * 0.7], [0, 1.9, b * 0.74]], 0.05, { mat: 'cloth', color: 0xb03a2a }, 8);
    s.ball([0, h * 0.53, b * 0.7], 0.2, { mat: 'metal', color: 0xb08a3a }, 14);
    s.box(-0.7, 0.9, b * 0.58, 0.7, 1.55, b * 0.8, WOOD, 0.03);
    for (let i = 0; i < 9; i++) s.box(-0.6 + i * 0.14, 1.55, b * 0.59, -0.53 + i * 0.14, 1.59, b * 0.79, WOOD, 0.006);
    for (const k of w > 8 ? [-0.74, -0.38, 0.38, 0.74] : [-0.4, 0.4]) s.put([k * a * 0.9, h * 0.34, b * 0.84], SAME, 1, () => { s.tube([[0, 0.66, 0], [0, h * 0.22, 0]], 0.008, WIRE, 4); lantern(s, 0.24, 0.66, k < 0 ? 0xa82a14 : PAPER); });
  },
  pagoda(s, { w, h }) {
    const a = w / 2, step = (h * 0.74) / 5;
    s.box(-a, 0, -a, a, 0.9, a, STONE, 0.06);
    for (let i = 0; i < 2; i++) s.box(-a * 0.4, 0, a + i * 0.3 - 0.02, a * 0.4, 0.6 - i * 0.3, a + (i + 1) * 0.3, STONE, 0.03);
    for (let i = 0; i < 5; i++) {
      const k = a * (0.72 - i * 0.085), y = 0.9 + step * i;
      for (const turn of [0, 90, 180, 270]) s.put([0, 0, 0], [0, turn, 0], 1, () => {
        s.box(-k, y, k - 0.1, k, y + step * 0.74, k, { mat: 'plaster', color: 0xb8ad98 }, 0.01);
        for (const x of [-1, -0.36, 0.36, 1]) s.tube([[x * k * 0.97, y, k + 0.02], [x * k * 0.97, y + step * 0.74, k + 0.02]], 0.14, RED, 10);
        s.box(-k * 0.33, y + step * 0.14, k, k * 0.33, y + step * 0.52, k + 0.02, glow(AMBER), 0.004);
        for (let m = 0; m <= 4; m++) s.box(lerp(-k * 0.33, k * 0.33, m / 4) - 0.02, y + step * 0.14, k + 0.02, lerp(-k * 0.33, k * 0.33, m / 4) + 0.02, y + step * 0.52, k + 0.05, WOOD, 0.004);
        for (const q of [0.12, 0.54, 0.66]) s.box(-k - 0.1, y + step * q, k, k + 0.1, y + step * q + 0.14, k + 0.1, RED, 0.02);
        // Brackets that carry the eaves, and a rail around each floor.
        for (let m = 0; m < 7; m++) { const x = lerp(-k, k, m / 6); s.box(x - 0.08, y + step * 0.62, k, x + 0.08, y + step * 0.74, k + a * 0.18, LIGHTWOOD, 0.01); }
        if (i) { for (const q of [0.05, 0.13]) s.box(-k - 0.5, y + step * q, k + 0.44, k + 0.5, y + step * q + 0.07, k + 0.5, RED, 0.01); for (let m = 0; m <= 6; m++) s.box(lerp(-k - 0.47, k + 0.47, m / 6) - 0.04, y - 0.1, k + 0.43, lerp(-k - 0.47, k + 0.47, m / 6) + 0.04, y + step * 0.18, k + 0.51, RED, 0.01); }
        s.put([k + a * 0.24, y + step * 0.66, k + a * 0.24], SAME, 1, () => { s.tube([[0, 0.3, 0], [0, 0, 0]], 0.01, WIRE, 4); s.lathe([[0.12, -0.3], [0.1, -0.08], [0.03, 0]], { mat: 'metal', color: 0x8a7a3a }, { round: 10 }); });
      });
      const e = (k + a * 0.32) * 2;
      roof(s, e, e, y + step * 0.76, i === 4 ? step * 0.7 : step * 0.3, TILE, i === 4 ? 0.02 : (k - a * 0.06) / (e / 2), 0.03);
    }
    // Nine rings on the mast.
    const top = 0.9 + h * 0.74;
    s.tube([[0, top, 0], [0, h, 0]], 0.1, { mat: 'metal', color: 0x8a7a3a }, 10);
    for (let i = 0; i < 9; i++) s.put([0, top + 1.2 + i * 0.5, 0], SAME, 1, () => s.tube(Array.from({ length: 21 }, (_, j): V3 => [Math.cos((j / 20) * TAU) * (0.62 - i * 0.04), 0, Math.sin((j / 20) * TAU) * (0.62 - i * 0.04)]), 0.05, { mat: 'metal', color: 0x8a7a3a }, 6));
    s.ball([0, h, 0], 0.2, glow(0xff3020), 12);
  },
  toro(s, { w, h }) {
    const r = w / 2;
    s.lathe([[r, 0], [r, h * 0.06], [r * 0.66, h * 0.12], [r * 0.34, h * 0.16], [r * 0.3, h * 0.34], [r * 0.38, h * 0.36], [r * 0.3, h * 0.38], [r * 0.34, h * 0.52], [r * 0.8, h * 0.58], [r * 0.8, h * 0.62], [0.01, h * 0.62]], STONE, { round: 18 });
    for (let i = 0; i < 4; i++) s.put(SAME, [0, i * 90 + 45, 0], 1, () => s.box(-r * 0.1, h * 0.62, r * 0.42, r * 0.1, h * 0.79, r * 0.58, STONE, 0.02));
    s.box(-r * 0.36, h * 0.63, -r * 0.36, r * 0.36, h * 0.78, r * 0.36, glow(AMBER), 0.01);
    s.lathe([[0.01, h * 0.79], [r * 1.05, h * 0.79], [r * 1.12, h * 0.83], [r * 0.5, h * 0.89], [r * 0.18, h * 0.92], [r * 0.24, h * 0.95], [0.01, h]], STONE, { round: 6 });
  },
  pond(s, { w, d, seed }) {
    const at = (a: number, k: number): V3 => { const q = 1 + 0.06 * Math.sin(a * 3 + seed) + 0.04 * Math.sin(a * 5); return [Math.cos(a) * (w / 2) * k * q, 0, Math.sin(a) * (d / 2) * k * q]; };
    s.grid(40, 6, (u, v) => { const p = at(u * TAU, v); return [p[0], 0.045, p[2]]; }, { mat: 'glass', color: 0x0a1414 }, () => [0, -9, 0]);
    s.grid(48, 3, (u, v) => { const p = at(u * TAU, 0.98 + v * 0.05); return [p[0], 0.02 + 0.13 * Math.sin(v * Math.PI), p[2]]; }, STONE, () => [0, -9, 0]);
    // Lily pads, and a few lanterns that somebody set afloat.
    for (let i = 0; i < 46; i++) { const a = s.rng.range(0, TAU), k = s.rng.range(0.55, 0.93), p = at(a, k), r = s.rng.range(0.14, 0.34); s.put([p[0], 0.06, p[2]], [0, s.rng.range(0, 360), 0], r, () => s.grid(12, 1, (u, v) => [Math.cos(u * 5.8) * v, 0, Math.sin(u * 5.8) * v], { mat: 'leaf', color: [0x2f5a34, 0x3d6a3a, 0x274a30][i % 3] }, () => [0, -9, 0])); if (i % 7 === 0) cloud(s, [p[0], 0.1, p[2]], 0.12, 12, 0.16, [0xf0a8c4, 0xf8dce6]); }
    for (let i = 0; i < 12; i++) { const p = at(i * 2.4, 0.25 + 0.055 * i); s.put([p[0], 0.05, p[2]], [0, i * 37, 0], 1, () => { s.box(-0.15, 0, -0.15, 0.15, 0.03, 0.15, WOOD, 0.01); s.box(-0.12, 0.03, -0.12, 0.12, 0.34, 0.12, glow(PAPER), 0.01); }); }
  },
  bridge(s, { w, d, h }) {
    const a = w / 2, y = (t: number): number => h * (1 - t * t), n = Math.round(w / 0.42);
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * 2 - 1; s.put([t * a, y(t), 0], [0, 0, (-Math.atan((2 * h * t) / a) * 180) / Math.PI], 1, () => s.box(-w / n / 2 + 0.006, -0.08, -d / 2, w / n / 2 - 0.006, 0, d / 2, LIGHTWOOD, 0.01)); }
    const posts = 2 * Math.round(w / 5), run = Math.round(w / 1.2);
    for (const k of [-1, 1]) {
      for (const [up, r] of [[-0.22, 0.14], [0.55, 0.05], [0.95, 0.075]] as const) s.tube(Array.from({ length: run + 1 }, (_, i): V3 => { const t = (i / run) * 2 - 1; return [t * a, y(t) + up, k * (d / 2 - 0.06)]; }), r, RED, 8);
      for (let i = 0; i <= posts; i++) { const t = (i / posts) * 2 - 1; s.tube([[t * a, y(t) - 0.3, k * (d / 2 - 0.06)], [t * a, y(t) + 1.1, k * (d / 2 - 0.06)]], 0.08, RED, 10); s.ball([t * a, y(t) + 1.16, k * (d / 2 - 0.06)], 0.1, { mat: 'metal', color: 0xb08a3a }, 10); }
      // Legs in the water, tied across.
      for (const t of [-0.66, -0.24, 0.24, 0.66]) s.tube([[t * a, 0, k * d * 0.4], [t * a, y(t) - 0.05, k * d * 0.4]], 0.15, RED, 10);
    }
    for (const t of [-0.66, -0.24, 0.24, 0.66]) s.tube([[t * a, y(t) - 0.5, -d * 0.48], [t * a, y(t) - 0.5, d * 0.48]], 0.1, RED, 8);
  },
  rock(s, { w, d, h, seed }) {
    s.grid(14, 9, (u, v) => { const [a, b] = [u * TAU, v * Math.PI]; const k = 1 + 0.16 * Math.sin(a * 2 + seed) * Math.sin(b * 2) + 0.1 * Math.sin(a * 3 + b * 4 + seed * 2); return [Math.cos(a) * Math.sin(b) * (w / 2) * k, Math.max(-0.05, Math.cos(b) * h * k * 0.95), Math.sin(a) * Math.sin(b) * (d / 2) * k]; }, { mat: 'concrete', color: [0x56585a, 0x67645e, 0x4c5250][seed % 3] }, () => [0, 0.1, 0]);
  },
  cherry(s, { w, h, seed }) {
    const g = s.rng, pink = [0xf0b4cc, 0xf8d4e0, 0xe490b4, 0xfbe6ee];
    const fork: V3 = [g.range(-0.2, 0.2), h * 0.36, g.range(-0.2, 0.2)];
    s.tube(curve([[0, 0, 0], [g.range(-0.12, 0.12), h * 0.18, 0], fork], 4), (t) => 0.2 - t * 0.07, { mat: 'wood', color: 0x2e2422 }, 10);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + seed, r = w * g.range(0.45, 0.85), end: V3 = [Math.cos(a) * r, h * g.range(0.62, 0.86), Math.sin(a) * r];
      s.tube(curve([fork, [end[0] * 0.5, lerp(fork[1], end[1], 0.65), end[2] * 0.5], end], 4), (t) => 0.1 - t * 0.075, { mat: 'wood', color: 0x2e2422 }, 7);
      cloud(s, end, w * 0.36, 150, 0.13, pink);
      for (let k = 0; k < 4; k++) s.tube([[end[0] * 0.8, lerp(fork[1], end[1], 0.85), end[2] * 0.8], [end[0] + g.range(-0.3, 0.3) * w, end[1] + g.range(0, 0.28) * w, end[2] + g.range(-0.3, 0.3) * w]], (t) => 0.03 - t * 0.022, { mat: 'wood', color: 0x2e2422 }, 5);
    }
    cloud(s, [0, h * 0.86, 0], w * 0.42, 190, 0.13, pink);
    // What fell already.
    for (let i = 0; i < 26; i++) s.put([g.range(-w, w), 0.012, g.range(-w, w)], [0, g.range(0, 360), 0], 0.06, () => s.grid(1, 1, (u, v) => [u - 0.5, 0, v - 0.5], { mat: 'leaf', color: pink[i % 4] }, () => [0, -9, 0]));
  },
  pine(s, { w, h, seed }) {
    const g = s.rng;
    const line = curve([[0, 0, 0], [g.range(-0.5, 0.5), h * 0.35, g.range(-0.3, 0.3)], [g.range(-0.5, 0.5), h * 0.7, g.range(-0.4, 0.4)], [0, h, 0]], 5);
    s.tube(line, (t) => 0.17 - t * 0.12, { mat: 'wood', color: 0x3a2c24 }, 9);
    // Pads of needles, as a gardener with wires and patience makes them.
    for (let i = 0; i < 7; i++) {
      const t = 0.4 + i * 0.1, at = line[Math.round(t * (line.length - 1))] ?? line[line.length - 1], a = i * 2.4 + seed, out = w * (1 - t * 0.72);
      const p: V3 = [at[0] + Math.cos(a) * out, at[1] + 0.12, at[2] + Math.sin(a) * out];
      s.tube([at, [lerp(at[0], p[0], 0.5), at[1] - 0.06, lerp(at[2], p[2], 0.5)], p], 0.04, { mat: 'wood', color: 0x3a2c24 }, 6);
      s.put(p, SAME, [1, 0.4, 1], () => { s.ball(SAME, 0.44 * w * 0.6, { mat: 'leaf', color: 0x1d3a28 }, 12); cloud(s, SAME, 0.44 * w * 0.68, 150, 0.12, [0x24503a, 0x2f6044, 0x1f4632, 0x3a6a46]); });
    }
  },
  fox(s, { w, d, h }) {
    const b = h * 0.45, k = (h - b) / 1.1;
    s.box(-w / 2, 0, -d / 2, w / 2, b * 0.16, d / 2, STONE, 0.03); s.box(-w * 0.4, b * 0.16, -d * 0.42, w * 0.4, b * 0.86, d * 0.42, STONE, 0.03); s.box(-w / 2, b * 0.86, -d / 2, w / 2, b, d / 2, STONE, 0.03);
    s.put([0, b, 0], SAME, k, () => {
      const body: Paint = PALE;
      s.lathe([[0.2, 0], [0.24, 0.12], [0.2, 0.34], [0.13, 0.58], [0.1, 0.7], [0.02, 0.76]], body, { round: 14, fine: 2 });
      for (const m of [-1, 1]) { s.tube([[m * 0.1, 0.5, 0.1], [m * 0.1, 0.24, 0.2], [m * 0.1, 0.02, 0.22]], 0.05, body, 8); s.ball([m * 0.1, 0.03, 0.27], 0.06, body, 8); s.put([m * 0.09, 0.94, 0.06], [0, 0, m * -12], 1, () => s.lathe([[0.05, 0], [0.03, 0.09], [0.002, 0.18]], body, { round: 6 })); }
      s.ball([0, 0.86, 0.08], 0.13, body, 14);
      s.tube([[0, 0.84, 0.14], [0, 0.8, 0.34]], (t) => 0.075 - t * 0.055, body, 10);
      s.tube(curve([[0, 0.06, -0.2], [0.06, 0.3, -0.42], [0, 0.72, -0.36], [0.02, 0.98, -0.3]], 5), (t) => 0.05 + 0.1 * Math.sin(t * Math.PI), body, 10);
      // The red bib.
      s.grid(8, 3, (u, v) => { const t = (u - 0.5) * 2.4; return [Math.sin(t) * (0.14 + v * 0.07), 0.72 - v * 0.22, 0.02 + Math.cos(t) * (0.14 + v * 0.1)]; }, { mat: 'cloth', color: 0xb8261c });
    });
  },
  gatehouse(s, { w, d, h }) {
    const [a, b] = [w / 2, d / 2];
    for (const k of [-0.9, -0.38, 0.38, 0.9]) for (const m of [-0.7, 0.7]) { s.tube([[k * a, 0, m * b], [k * a, h * 0.56, m * b]], 0.34, RED, 18); s.put([k * a, 0, m * b], SAME, 1, () => s.lathe([[0.5, 0], [0.5, 0.18], [0.38, 0.3], [0.34, 0.3]], STONE, { round: 18 })); }
    for (const y of [0.4, 0.5]) for (const m of [-0.7, 0.7]) s.box(-a * 1.02, h * y, m * b - 0.2, a * 1.02, h * y + 0.36, m * b + 0.2, RED, 0.03);
    for (const k of [-0.9, -0.38, 0.38, 0.9]) s.box(k * a - 0.18, h * 0.46, -b * 0.8, k * a + 0.18, h * 0.5, b * 0.8, RED, 0.03);
    // Two guards behind their bars.
    for (const k of [-0.64, 0.64]) { s.box(k * a - a * 0.24, 0.2, -b * 0.5, k * a + a * 0.24, h * 0.4, -b * 0.42, { mat: 'paint', color: 0x1a2a26 }, 0.01); for (let i = 0; i < 9; i++) s.box(k * a - a * 0.22 + i * a * 0.055 - 0.03, 0.2, b * 0.68, k * a - a * 0.22 + i * a * 0.055 + 0.03, h * 0.4, b * 0.74, RED, 0.01); s.put([k * a, 0.3, 0], SAME, h * 0.17, () => { s.lathe([[0.5, 0], [0.34, 0.5], [0.42, 1.05], [0.5, 1.35], [0.2, 1.6]], { mat: 'lacquer', color: k < 0 ? 0x7a1c14 : 0x1c4a3c }, { round: 16, ribs: 6, deep: 0.06, fine: 2 }); s.ball([0, 1.8, 0], 0.28, { mat: 'lacquer', color: k < 0 ? 0x9a3020 : 0x2c6a54 }, 14); s.tube(curve([[-0.4, 1.3, 0], [-0.75, 1.1, 0.2], [-0.7, 1.7, 0.3]], 4), 0.1, { mat: 'lacquer', color: k < 0 ? 0x9a3020 : 0x2c6a54 }, 8); for (const e of [-0.1, 0.1]) s.ball([e, 1.86, 0.24], 0.05, glow(0xffd27a), 8); }); }
    roof(s, w * 1.3, d * 1.6, h * 0.6, h * 0.36, TILE, 0.62, 0.035);
    for (let i = 0; i < 15; i++) s.box(lerp(-a, a, i / 14) - 0.09, h * 0.56, -b * 1.3, lerp(-a, a, i / 14) + 0.09, h * 0.59, b * 1.3, LIGHTWOOD, 0.01);
    // The lantern, as tall as two people.
    const big = h * 0.3;
    s.put([0, h * 0.2, 0], SAME, 1, () => lantern(s, big * 0.44, big, 0xc8281a));
    for (const k of [-0.2, 0.2]) s.tube([[k, h * 0.5, 0], [k, h * 0.55, 0]], 0.03, BLACK, 6);
    for (const k of [-0.64, 0.64]) s.put([k * a, h * 0.27, b * 0.9], SAME, 1, () => lantern(s, big * 0.16, big * 0.52, PAPER));
  },
  basin(s, { w, d, h }) {
    const round = Math.abs(w - d) < 0.01, a = w / 2, b = d / 2;
    const water: Paint = { mat: 'glass', color: 0x0f1e22 };
    if (round) {
      s.lathe([[a, 0], [a, 0.5], [a - 0.06, 0.56], [a - 0.5, 0.56], [a - 0.52, 0.3]], PALE, { round: 48 });
      s.grid(32, 1, (u, v) => [Math.cos(u * TAU) * (a - 0.5) * v, 0.42, Math.sin(u * TAU) * (a - 0.5) * v], water, () => [0, -9, 0]);
      s.lathe([[a * 0.14, 0.3], [a * 0.09, h * 0.3], [a * 0.09, h * 0.42], [a * 0.34, h * 0.56], [a * 0.35, h * 0.6], [0.1, h * 0.55], [0.07, h * 0.8], [a * 0.16, h * 0.9], [0.01, h * 0.88]], PALE, { round: 28 });
      // Water that falls back in arcs, lit from under the rim.
      const jets = Math.round(a * 3.4);
      if (w > 4) for (let i = 0; i < jets; i++) { const t = (i / jets) * TAU, from = a * 0.8, to = a * 0.36; s.tube(Array.from({ length: 9 }, (_, j): V3 => { const q = j / 8, r = lerp(from, to, q); return [Math.cos(t) * r, 0.45 + 4 * q * (1 - q) * h * 0.55, Math.sin(t) * r]; }), (q) => 0.012 + q * 0.022, glow(0x35505e), 4); s.ball([Math.cos(t) * a * 0.8, 0.44, Math.sin(t) * a * 0.8], 0.09, glow(0xbfe4ff), 8); }
    } else {
      for (const k of [-1, 1]) { s.box(k < 0 ? -a : a - 0.5, 0, -b, k < 0 ? -a + 0.5 : a, 0.56, b, PALE, 0.04); s.box(-a + 0.5, 0, k < 0 ? -b : b - 0.5, a - 0.5, 0.56, k < 0 ? -b + 0.5 : b, PALE, 0.04); }
      s.box(-a + 0.5, 0, -b + 0.5, a - 0.5, 0.42, b - 0.5, water, 0.001);
      if (h < 1) { // For washing hands: a roof on four posts, and dippers on a rail.
        for (const k of [-1, 1]) for (const m of [-1, 1]) s.tube([[k * a, 0, m * b], [k * a, 2.4, m * b]], 0.08, WOOD, 8);
        roof(s, w * 1.5, d * 1.8, 2.4, 1, COPPER, 0.6, 0.03);
        for (let i = 0; i < 6; i++) { const x = lerp(-a + 0.7, a - 0.7, i / 5); s.tube([[x, 0.62, -0.3], [x, 0.62, 0.5]], 0.012, LIGHTWOOD, 5); s.put([x, 0.58, -0.34], SAME, 1, () => s.lathe([[0.01, 0], [0.05, 0], [0.05, 0.08]], LIGHTWOOD, { round: 10 })); }
      } else for (let i = 0; i < 5; i++) { const z = lerp(-b + 1, b - 1, i / 4); s.tube([[0, 0.4, z], [0, h, z]], (t) => 0.03 + t * 0.03, glow(0x4a6a78), 6); s.ball([0, 0.44, z], 0.1, glow(0xbfe4ff), 8); }
    }
  },
  arch(s, { w, d, h }) {
    const [a, b] = [w / 2, d / 2], r = a * 0.52, spring = h * 0.72 - r;
    for (const k of [-1, 1]) {
      s.box(k < 0 ? -a : r, 0, -b, k < 0 ? -r : a, spring, b, PALE, 0.04);
      for (const [y, out, t] of [[0, 0.3, 1.2], [spring * 0.92, 0.22, 0.5]] as const) s.box((k < 0 ? -a : r) - out, y, -b - out, (k < 0 ? -r : a) + out, y + t, b + out, PALE, 0.06);
      for (const m of [-1, 1]) { // A figure in a niche on each leg.
        const x = k * (a + r) / 2;
        s.box(x - 1, spring * 0.26, m * b - 0.06, x + 1, spring * 0.8, m * b + 0.06, { mat: 'concrete', color: 0x6a6860 }, 0.03);
        s.put([x, spring * 0.26, m * (b + 0.3)], [0, m < 0 ? 180 : 0, 0], spring * 0.27, () => { s.lathe([[0.3, 0], [0.24, 0.4], [0.2, 0.9], [0.28, 1.3], [0.12, 1.5]], PALE, { round: 12, ribs: 8, deep: 0.05, fine: 2 }); s.ball([0, 1.66, 0.02], 0.14, PALE, 12); });
      }
    }
    // The vault and the two faces over it.
    const n = 20;
    s.grid(n, 1, (u, v) => [-Math.cos(u * Math.PI) * r, spring + Math.sin(u * Math.PI) * r, lerp(-b, b, v)], PALE, () => [0, 99, 0]);
    for (const m of [-1, 1]) s.grid(n, 1, (u, v) => { const x = -Math.cos(u * Math.PI) * r, y = spring + Math.sin(u * Math.PI) * r; return [lerp(x, u < 0.5 ? lerp(-a, x, Math.min(1, u * 4)) : lerp(x, a, Math.max(0, u * 4 - 3)), v), lerp(y, h * 0.8, v), m * b]; }, PALE, () => [0, h / 2, 0]);
    for (const m of [-1, 1]) s.tube(Array.from({ length: n + 1 }, (_, i): V3 => [-Math.cos((i / n) * Math.PI) * (r + 0.3), spring + Math.sin((i / n) * Math.PI) * (r + 0.3), m * b]), 0.24, PALE, 6);
    s.box(-a, h * 0.79, -b, a, h * 0.95, b, PALE, 0.04);
    for (const [y, out] of [[0.78, 0.28], [0.86, 0.14], [0.94, 0.55]] as const) s.box(-a - out, h * y, -b - out, a + out, h * y + (y > 0.9 ? h * 0.06 : 0.35), b + out, PALE, 0.05);
    along(28, w + 0.6, (x) => { for (const m of [-1, 1]) s.box(x - 0.13, h * 0.915, m * (b + 0.3) - 0.14, x + 0.13, h * 0.94, m * (b + 0.3) + 0.14, PALE, 0.02); });
    // Lamps at its feet shine up the stone.
    for (const k of [-1, 1]) for (const m of [-1, 1]) { const x = k * (a + r) / 2; s.box(x - 0.5, 0, m * (b + 1.5) - 0.14, x + 0.5, 0.2, m * (b + 1.5) + 0.14, DARK, 0.03); s.box(x - 0.44, 0.2, m * (b + 1.5) - 0.1, x + 0.44, 0.21, m * (b + 1.5) + 0.1, glow(0xffe2b4), 0.002); }
  },
  clock(s, { w, h, seed }) {
    const a = w / 2, low = h * 0.78, k = a / 1.7;
    s.lathe([[0.6, 0], [0.6, 0.2], [0.45, 0.4], [0.42, 0.9], [0.2, 1.1], [0.15, 1.4], [0.13, low * 0.9], [0.3, low * 0.94], [a * 0.5, low]], { mat: 'metal', color: 0x2c4a40 }, { round: 20 });
    s.box(-a, low, -a, a, h, a, { mat: 'metal', color: 0x2c4a40 }, 0.1);
    const r = Math.min(a, (h - low) / 2) * 0.86, mid = (low + h) / 2;
    for (let i = 0; i < 4; i++) s.put([0, mid, 0], [0, i * 90, 0], 1, () => {
      s.put([0, 0, a + 0.01], [90, 0, 0], 1, () => { s.lathe([[0.001, 0.02], [r, 0.02], [r, 0]], { mat: 'neon', color: 0xa89a78 }, { round: 36 }); s.tube(Array.from({ length: 33 }, (_, j): V3 => [Math.cos((j / 32) * TAU) * r, 0.02, Math.sin((j / 32) * TAU) * r]), 0.05 * k, { mat: 'metal', color: 0xb08a3a }, 6); });
      for (let m = 0; m < 12; m++) s.put([0, 0, a + 0.05], [0, 0, m * 30], 1, () => s.box(-0.035 * k, r * 0.76, 0, 0.035 * k, r * 0.92, 0.02, BLACK, 0.002));
      // Midnight, seven minutes to.
      s.put([0, 0, a + 0.08], [0, 0, 3 + (seed % 3)], 1, () => s.box(-0.05 * k, -0.1, 0, 0.05 * k, r * 0.54, 0.02, BLACK, 0.004));
      s.put([0, 0, a + 0.11], [0, 0, 42], 1, () => s.box(-0.03 * k, -0.14, 0, 0.03 * k, r * 0.84, 0.02, BLACK, 0.004));
    });
    roof(s, w * 1.25, w * 1.25, h, a * 0.8, COPPER, 0.02, 0.02);
    s.tube([[0, h + a * 0.8, 0], [0, h + a * 1.6, 0]], 0.04, DARK, 6);
  },
  /** Only what stands still. The wheel itself is `wheel` below. */
  wheel(s, { w, d, h }) {
    const a = w / 2, b = d * 0.35, hub = h * 0.5;
    for (const m of [-1, 1]) for (const k of [-1, 1]) {
      s.tube([[k * a * 0.34, 0, m * d * 0.35], [0, hub, m * b * 0.62]], (t) => 0.5 - t * 0.22, { mat: 'steel', color: 0xb8b6ae }, 12);
      for (let i = 1; i < 6; i++) if (k > 0) { const t = i / 6.4, x = a * 0.34 * (1 - t); s.tube([[-x, hub * t, m * lerp(d * 0.35, b * 0.62, t)], [x, hub * t, m * lerp(d * 0.35, b * 0.62, t)]], 0.14, { mat: 'steel', color: 0xb8b6ae }, 8); }
      s.tube(Array.from({ length: 2 }, (_, i): V3 => [k * a * 0.34 * (1 - i) + k * 0.5, i * hub, m * (lerp(d * 0.35, b * 0.62, i) + 0.3)]), 0.035, glow(0xff4fa8), 6);
      s.box(k * a * 0.34 - 1, 0, m * d * 0.35 - 0.8, k * a * 0.34 + 1, 0.9, m * d * 0.35 + 0.8, STONE, 0.05);
    }
    s.tube([[0, hub, -b - 0.3], [0, hub, b + 0.3]], 0.6, { mat: 'steel', color: 0x8a8d8e }, 16);
    // Where one gets in.
    s.box(-a * 0.55, 0, -d / 2, a * 0.55, 0.9, d / 2, { mat: 'steel', color: 0x3c4446 }, 0.04);
    for (let i = 0; i < 4; i++) s.box(-2 - 0.02, 0, d / 2 + i * 0.35, 2, 0.72 - i * 0.18, d / 2 + (i + 1) * 0.35, { mat: 'steel', color: 0x4a5052 }, 0.02);
    for (const m of [-1, 1]) { along(13, a * 1.08, (x) => void (Math.abs(x) > 2 || m < 0 ? s.tube([[x, 0.9, m * (d / 2 - 0.1)], [x, 1.9, m * (d / 2 - 0.1)]], 0.025, STEEL, 6) : 0)); for (const k of [-1, 1]) s.tube([[k * a * 0.54, 1.9, m * (d / 2 - 0.1)], [m > 0 ? k * 2.1 : 0, 1.9, m * (d / 2 - 0.1)]], 0.03, STEEL, 6); }
    s.put([a * 0.44, 0.9, d / 2 - 1.3], SAME, 1, () => { s.box(-0.9, 0, -0.8, 0.9, 2.2, 0.8, { mat: 'paint', color: 0x8a2a3c }, 0.03); s.box(-0.7, 1, 0.8, 0.7, 1.9, 0.82, glow(AMBER), 0.004); roof(s, 2.4, 2.2, 2.2, 0.7, { mat: 'metal', color: 0xb08a3a }, 0.02, 0.03); });
  },
  carousel(s, { w, h }) {
    const a = w / 2;
    s.lathe([[0.01, 0.34], [a, 0.34], [a, 0], [a, 0]], LIGHTWOOD, { round: 40 });
    s.lathe([[a + 0.02, 0.05], [a + 0.02, 0.3]], { mat: 'lacquer', color: (u) => (Math.floor(u * 40) % 2 ? 0x8a1f2c : 0xc8a24a) }, { round: 40 });
    s.lathe([[0.9, 0.34], [0.9, h * 0.62]], { mat: 'metal', color: (u) => (Math.floor(u * 16) % 2 ? 0xc8a24a : 0xe8dcc0) }, { round: 16 });
    s.lathe([[a * 1.04, h * 0.62], [a * 1.06, h * 0.74], [a * 0.6, h * 0.86], [0.2, h], [0.01, h * 1.02]], { mat: 'cloth', color: (u) => (Math.floor(u * 24) % 2 ? 0x9a2434 : 0xe8dcc0) }, { round: 48, fine: 2 });
    s.grid(40, 1, (u, v) => [Math.cos(u * TAU) * lerp(0.9, a, v), h * 0.62, Math.sin(u * TAU) * lerp(0.9, a, v)], { mat: 'paint', color: 0x8a6a3a }, () => [0, 99, 0]);
    for (let i = 0; i < 48; i++) { const t = (i / 48) * TAU; for (const y of [0.635, 0.73]) s.ball([Math.cos(t) * a * 1.065, h * y, Math.sin(t) * a * 1.065], 0.045, glow(0xffcf8a), 6); if (i % 3 === 0) for (const q of [0.35, 0.7]) s.ball([Math.cos(t) * a * q, h * 0.615, Math.sin(t) * a * q], 0.05, glow(0xffcf8a), 6); }
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * TAU, r = a * (i % 2 ? 0.55 : 0.83), up = 1 + 0.25 * Math.sin(i * 1.9);
      const color = [0xe8e0d0, 0x2a2624, 0x7a4426, 0xb8a898][i % 4];
      s.put([Math.cos(t) * r, 0, Math.sin(t) * r], [0, (-t * 180) / Math.PI, 0], 1, () => {
        s.tube([[0, 0.34, 0], [0, h * 0.62, 0]], 0.025, { mat: 'metal', color: 0xc8a24a }, 8);
        horse(s, up, color, NEON[i % 10]);
      });
    }
  },
  stall(s, { w, d, h, seed }) {
    const [a, b] = [w / 2, d / 2], k = seed % 8;
    const tone = [0xa8281c, 0x1e4a7a, 0xc98a1c, 0x2c6a4a, 0x8a2a5c, 0xd8d0bc, 0xb8481c, 0x3a3a68][k];
    for (const x of [-a, a]) for (const z of [-b, b]) s.tube([[x, 0, z], [x, z > 0 ? 2.25 : h, z]], 0.028, STEEL, 6);
    // The cloth roof, with its skirt cut in waves.
    s.grid(Math.round(w * 6), 9, (u, v) => { const t = Math.min(1, v / 0.82), e = Math.max(0, (v - 0.82) / 0.18); return [lerp(-a - 0.15, a + 0.15, u), lerp(h + 0.02, 2.28, t) - 0.05 * Math.sin(t * Math.PI) - e * (0.3 + 0.05 * Math.sin(u * w * 12)), lerp(-b - 0.1, b + 0.45, t) + e * 0.02]; }, { mat: 'cloth', color: (u) => (Math.floor((u * w) / 0.3) % 2 && k !== 5 ? 0xe0d6c0 : tone), sway: (_, v) => Math.max(0, v - 0.8) * 0.12 });
    for (const x of [-a - 0.02, a + 0.02]) s.grid(1, 3, (u, v) => [x, lerp(0.9, lerp(h, 2.25, u), 1 - v), lerp(-b, b * 0.3, u)], { mat: 'cloth', color: tone, sway: 0.01 });
    s.grid(4, 3, (u, v) => [lerp(-a, a, u), lerp(h - 0.05, 0.2, v), -b], { mat: 'cloth', color: blend(tone, 0x101010, 0.5), sway: 0.01 });
    s.box(-a, 0, b * 0.35, a, 0.9, b, LIGHTWOOD, 0.02); s.box(-a - 0.05, 0.9, b * 0.3, a + 0.05, 0.95, b + 0.08, WOOD, 0.01);
    s.grid(8, 2, (u, v) => [lerp(-a, a, u), 0.86 - v * 0.62, b + 0.015 + 0.01 * Math.sin(u * 20)], { mat: 'cloth', color: (u, v) => (v > 0.84 ? 0xe0d6c0 : Math.hypot((u - 0.5) * w, v - 0.5) < 0.3 ? 0xe8dcc0 : tone) });
    s.box(-a, 0.84, -b, a, 0.9, -b * 0.7, WOOD, 0.01);
    for (const x of [-a * 0.5, a * 0.5]) { s.tube([[x, 2.4, 0], [x, 2.12, 0]], 0.006, WIRE, 4); s.ball([x, 2.06, 0], 0.075, glow(0xffd8a0), 10); }
    wares(s, k, a, b);
    for (let i = 0; i < 3; i++) if ((seed >> i) % 2) s.put([lerp(-a * 0.7, a * 0.7, i / 2), 1.82, b + 0.32], SAME, 1, () => lantern(s, 0.13, 0.32, [0xa82a14, PAPER, 0xa82a14][i]));
  },
  string(s, { w, d, y, seed }) {
    const line = hang([0, 0, 0], [w, 0, d], 0.05 * Math.hypot(w, d), 14), n = Math.max(3, Math.round(Math.hypot(w, d) / 0.9));
    s.tube(line, 0.01, WIRE, 4);
    for (const [x, z] of [[0, 0], [w, d]]) s.tube([[x, -y, z], [x, 0.1, z]], 0.04, DARK, 7);
    for (let i = 1; i < n; i++) { const t = i / n, p: V3 = [w * t, -0.05 * Math.hypot(w, d) * 4 * t * (1 - t), d * t]; s.put([p[0], p[1] - 0.4, p[2]], SAME, 1, () => lantern(s, 0.14, 0.34, (i + seed) % 3 ? 0xa83018 : PAPER)); }
  },
  octopus(s, { w, h, seed }) {
    // The slide that every child here knows: a red octopus with its arms on the ground.
    const a = w / 2, skin: Paint = { mat: 'paint', color: [0xa83426, 0xa83426, 0xb8527a][seed % 3] };
    s.lathe([[a * 0.44, h * 0.3], [a * 0.42, h * 0.55], [a * 0.3, h * 0.66], [a * 0.34, h * 0.82], [a * 0.27, h * 0.95], [0.01, h]], skin, { round: 28, fine: 4 });
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * TAU + 0.3;
      // Each arm is a trough to slide down in.
      const mid = (v: number): V3 => { const r = lerp(a * 0.3, a * 0.98, v), q = t + 0.5 * Math.sin(v * 2.6) * (i % 2 ? 1 : -1); return [Math.cos(q) * r, h * 0.56 * (1 - v) ** 1.5 + 0.16, Math.sin(q) * r]; };
      s.grid(10, 16, (u, v) => { const p = mid(v), n = mid(Math.min(1, v + 0.01)), m = mid(Math.max(0, v - 0.01)); const l = Math.hypot(n[0] - m[0], n[2] - m[2]) || 1, side = [-(n[2] - m[2]) / l, (n[0] - m[0]) / l]; const k = (u - 0.5) * 2, wide = lerp(0.62, 0.5, v) * (v > 0.94 ? 0.8 : 1); return [p[0] + side[0] * k * wide, p[1] + (Math.abs(k) > 0.6 ? 0.24 - (Math.abs(k) - 0.6) * 1.9 * (p[1] + 0.1) * 0.6 : 0.24 * (k / 0.6) ** 2), p[2] + side[1] * k * wide]; }, { mat: 'paint', color: (u) => (Math.abs(u - 0.5) < 0.26 ? 0xc8b49a : typeof skin.color === 'number' ? skin.color : 0) }, () => [0, -3, 0]);
    }
    for (const k of [-1, 1]) { s.ball([k * a * 0.14, h * 0.8, a * 0.29], a * 0.075, { mat: 'paint', color: 0xe8e4da }, 14); s.ball([k * a * 0.14, h * 0.8, a * 0.345], a * 0.035, BLACK, 10); }
    s.tube([[0, h * 0.7, a * 0.3], [0, h * 0.69, a * 0.42]], (t) => 0.14 + t * 0.07, skin, 12);
    s.lathe([[a * 0.46, 0], [a * 0.45, h * 0.34]], { mat: 'concrete', color: 0x8a5a4a }, { round: 24 });
  },
  swings(s, { w, d, h }) {
    const a = w / 2, paint: Paint = { mat: 'paint', color: 0x3c6a8a };
    for (const k of [-1, 1]) for (const m of [-1, 1]) s.tube([[k * (a + 0.1), 0, m * d * 0.5], [k * a, h, 0]], 0.045, paint, 8);
    s.tube([[-a, h, 0], [a, h, 0]], 0.05, paint, 8);
    along(Math.round(w / 1.3), w - 1.2, (x, i) => { const q = 0.12 * Math.sin(i * 2.1); for (const k of [-0.22, 0.22]) s.tube([[x + k, h, 0], [x + k, 0.48, q * 2]], 0.009, STEEL, 4); s.box(x - 0.25, 0.44, q * 2 - 0.1, x + 0.25, 0.48, q * 2 + 0.1, WOOD, 0.01); });
  },
  seesaw(s, { w }) {
    s.put([0, 0.42, 0], [0, 0, 9], 1, () => { s.box(-w / 2, -0.04, -0.14, w / 2, 0.02, 0.14, { mat: 'paint', color: 0xb8862a }, 0.02); for (const k of [-1, 1]) s.tube([[k * w * 0.36, 0, 0], [k * w * 0.36, 0.3, 0], [k * w * 0.36, 0.3, 0.16]], 0.016, STEEL, 6); });
    s.tube([[0, 0, -0.2], [0, 0.4, 0], [0, 0, 0.2]], 0.05, { mat: 'paint', color: 0x3c6a8a }, 7);
  },
  sand(s, { w, d }) {
    const [a, b] = [w / 2, d / 2];
    for (const k of [-1, 1]) { s.box(-a, 0, k * b - (k > 0 ? 0.25 : 0), a, 0.3, k * b + (k > 0 ? 0 : 0.25), STONE, 0.04); s.box(k * a - (k > 0 ? 0.25 : 0), 0, -b, k * a + (k > 0 ? 0 : 0.25), 0.3, b, STONE, 0.04); }
    s.grid(14, 12, (u, v) => [lerp(-a + 0.2, a - 0.2, u), 0.16 + 0.05 * Math.sin(u * 9 + v * 4) * Math.sin(v * 11), lerp(-b + 0.2, b - 0.2, v)], { mat: 'concrete', color: 0x8a7550 }, () => [0, -9, 0]);
    s.put([a * 0.3, 0.18, 0], SAME, 1, () => s.lathe([[0.34, 0], [0.24, 0.22], [0.15, 0.24], [0.13, 0.4], [0.01, 0.42]], { mat: 'concrete', color: 0x8a7550 }, { round: 14 }));
    s.put([-a * 0.3, 0.2, b * 0.3], [20, 0, 30], 1, () => s.lathe([[0.01, 0], [0.09, 0], [0.12, 0.2], [0.11, 0.2]], { mat: 'paint', color: 0xb8402c }, { round: 14 }));
  },
  climber(s, { w, d, h }) {
    const n = Math.max(2, Math.round(w / 0.75)), m = Math.max(3, Math.round(h / 0.75)), colors = [0xb8402c, 0xb8862a, 0x3c6a8a, 0x3c7a52];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const [x, z] = [lerp(-w / 2, w / 2, i / n), lerp(-d / 2, d / 2, j / n)]; s.tube([[x, 0, z], [x, h * (i % n && j % n ? 1 : 0.76), z]], 0.022, { mat: 'paint', color: colors[(i + j) % 4] }, 6); }
    for (let k = 1; k <= m; k++) { const y = (h * k) / m, e = y > h * 0.77 ? 1 / n : 0; for (let i = 0; i <= n; i++) { const q = lerp(-0.5, 0.5, i / n); if (Math.abs(q) > 0.5 - e) continue; s.tube([[q * w, y, -d * (0.5 - e)], [q * w, y, d * (0.5 - e)]], 0.02, { mat: 'paint', color: colors[k % 4] }, 6); s.tube([[-w * (0.5 - e), y, q * d], [w * (0.5 - e), y, q * d]], 0.02, { mat: 'paint', color: colors[(k + 1) % 4] }, 6); } }
  },
  hoops(s, { w, d, seed }) {
    const [a, b] = [w / 2, d / 2], ground: Paint = { mat: 'paint', color: [0x2c4a5c, 0x5c3426, 0x2c5240][seed % 3] }, line: Paint = { mat: 'paint', color: 0xb8b6ae };
    s.box(-a, 0, -b, a, 0.012, b, ground, 0.001);
    const strip = (x0: number, z0: number, x1: number, z1: number): void => s.box(Math.min(x0, x1) - 0.025, 0.012, Math.min(z0, z1) - 0.025, Math.max(x0, x1) + 0.025, 0.016, Math.max(z0, z1) + 0.025, line, 0.0005);
    const [e, f] = [a - 0.4, b - 0.4];
    strip(-e, -f, e, -f); strip(-e, f, e, f); strip(-e, -f, -e, f); strip(e, -f, e, f); strip(-e, 0, e, 0);
    const round = (z: number, r: number, from: number, to: number): void => s.grid(28, 1, (u, v) => { const t = lerp(from, to, u), q = r + (v - 0.5) * 0.05; return [Math.cos(t) * q, 0.016, z + Math.sin(t) * q]; }, line, () => [0, -9, 0]);
    round(0, 1.8, 0, TAU);
    for (const k of [-1, 1]) s.put(SAME, [0, k < 0 ? 180 : 0, 0], 1, () => {
      const rim = b - 1.2;
      s.box(-1.8, 0.012, f - 5.8, 1.8, 0.0145, f, { mat: 'paint', color: 0x8a3a24 }, 0.0005);
      strip(-1.8, f - 5.8, 1.8, f - 5.8); strip(-1.8, f - 5.8, -1.8, f); strip(1.8, f - 5.8, 1.8, f);
      round(f - 5.8, 1.8, Math.PI, TAU); round(rim, Math.min(6.7, a - 0.9), Math.PI, TAU);
      s.tube(curve([[0, 0, b], [0, 2.6, b], [0, 3.4, b - 0.4], [0, 3.4, rim + 0.1]], 4), 0.07, STEEL, 9);
      s.box(-0.9, 2.9, rim - 0.02, 0.9, 3.95, rim + 0.02, { mat: 'paint', color: 0xc8c6be }, 0.01);
      for (const [x0, y0, x1, y1] of [[-0.9, 2.9, 0.9, 2.94], [-0.9, 3.91, 0.9, 3.95], [-0.9, 2.9, -0.86, 3.95], [0.86, 2.9, 0.9, 3.95], [-0.3, 3.05, 0.3, 3.08], [-0.3, 3.5, 0.3, 3.53], [-0.3, 3.05, -0.27, 3.53], [0.27, 3.05, 0.3, 3.53]]) s.box(x0, y0, rim - 0.035, x1, y1, rim - 0.02, { mat: 'paint', color: 0xa83426 }, 0.001);
      s.tube(Array.from({ length: 21 }, (_, i): V3 => [Math.cos((i / 20) * TAU) * 0.23, 3.05, rim - 0.3 + Math.sin((i / 20) * TAU) * 0.23]), 0.011, { mat: 'paint', color: 0xc8481c }, 6);
      for (let i = 0; i < 12; i++) for (const m of [-1, 1]) { const t0 = (i / 12) * TAU, t1 = t0 + (m * TAU) / 12; s.tube([[Math.cos(t0) * 0.23, 3.05, rim - 0.3 + Math.sin(t0) * 0.23], [Math.cos(t1) * 0.14, 2.6, rim - 0.3 + Math.sin(t1) * 0.14]], 0.004, { mat: 'cloth', color: 0xd8d4ca }, 3); }
    });
    s.ball([a * 0.3, 0.135, -b * 0.3], 0.12, { mat: 'rubber', color: 0xa8521c }, 14);
  },
  fence(s, { w, h, seed }) {
    const n = Math.max(1, Math.round(w / 2.6));
    if (h < 2.1 && h > 1.5 && w < 4) { // A rack of wooden wishes.
      for (const x of [-w / 2, w / 2]) s.tube([[x, 0, 0], [x, h, 0]], 0.06, RED, 8);
      for (const y of [0.55, 0.95, 1.35]) { s.box(-w / 2, y * h * 0.55 + 0.25, -0.03, w / 2, y * h * 0.55 + 0.3, 0.03, RED, 0.01); along(Math.round(w / 0.17), w - 0.25, (x, i) => void s.put([x, y * h * 0.55 + 0.24, 0.05], [((i * 7 + seed) % 9) - 4, 0, ((i * 5) % 11) - 5], 1, () => s.plate([[-0.07, -0.13], [0.07, -0.13], [0.07, -0.04], [0, 0], [-0.07, -0.04]], 0.01, { mat: 'wood', color: [0xa8845a, 0xb8966a, 0x947048][i % 3] }))); }
      roof(s, w * 1.1, 0.9, h * 0.94, 0.3, COPPER, 0.8, 0.01);
      return;
    }
    for (let i = 0; i <= n; i++) s.tube([[lerp(-w / 2, w / 2, i / n), 0, 0], [lerp(-w / 2, w / 2, i / n), h + 0.05, 0]], 0.03, STEEL, 7);
    for (const y of h > 2 ? [0.06, h * 0.5, h] : [0.06, h]) s.tube([[-w / 2, y, 0], [w / 2, y, 0]], 0.02, STEEL, 6);
    mesh(s, w, h, h > 2 ? 0.16 : 0.12, STEEL, 0.0035);
    if (seed % 2) s.put([w * 0.1, h * 0.55, 0.03], SAME, 1, () => s.box(-0.3, -0.2, 0, 0.3, 0.2, 0.01, { mat: 'paint', color: 0xb8b6ae }, 0.003));
  },
  flood(s, { h }) {
    s.tube([[0, 0, 0], [0, h, 0]], (t) => 0.13 - t * 0.05, STEEL, 10);
    s.box(-0.3, 0, -0.3, 0.3, 0.25, 0.3, STONE, 0.03);
    s.box(-1, h - 0.05, -0.05, 1, h + 0.05, 0.05, STEEL, 0.01);
    for (const x of [-0.72, -0.24, 0.24, 0.72]) s.put([x, h + 0.2, 0.1], [38, 0, 0], 1, () => { s.box(-0.2, -0.16, -0.12, 0.2, 0.16, 0.06, DARK, 0.03); s.box(-0.17, -0.13, 0.06, 0.17, 0.13, 0.07, glow(0xf4f8ff), 0.003); });
  },
  nets(s, { w, d, h, seed }) {
    // Batting cages: green net on tall poles, which one sees from far over the roofs, and a row of boxes to hit from.
    const [a, b] = [w / 2, d / 2], net: Paint = { mat: 'cloth', color: 0x3c8a5c }, n = Math.round(w / 6), m = Math.round(d / 6);
    for (let i = 0; i <= n; i++) for (const k of i % n ? [-1, 1] : [-1, 1]) s.tube([[lerp(-a, a, i / n), 0, k * b], [lerp(-a, a, i / n), h, k * b]], 0.12, { mat: 'steel', color: 0x4a6a58 }, 9);
    for (let i = 1; i < m; i++) for (const k of [-1, 1]) s.tube([[k * a, 0, lerp(-b, b, i / m)], [k * a, h, lerp(-b, b, i / m)]], 0.12, { mat: 'steel', color: 0x4a6a58 }, 9);
    for (const y of [3.4, h * 0.6, h]) for (const k of [-1, 1]) { s.tube([[-a, y, k * b], [a, y, k * b]], 0.05, { mat: 'steel', color: 0x4a6a58 }, 6); s.tube([[k * a, y, -b], [k * a, y, b]], 0.05, { mat: 'steel', color: 0x4a6a58 }, 6); }
    for (const [turn, long, off, low] of [[0, w, b, 3.4], [180, w, b, 0], [90, d, a, 0], [270, d, a, 0]] as const) s.put(SAME, [0, turn, 0], 1, () => s.put([0, low, off], SAME, 1, () => mesh(s, long, h - low, 0.55, net, 0.012)));
    for (let i = 1; i < 9; i++) for (const way of [0, 1]) { const t = lerp(-1, 1, i / 9); s.tube(way ? hang([-a, h, t * b], [a, h, t * b], 0.6, 8) : hang([t * a, h, -b], [t * a, h, b], 0.6, 8), 0.012, net, 3); }
    s.box(-a, 0, -b, a, 0.02, b - 4.3, { mat: 'cloth', color: 0x24503a }, 0.001);
    const many = Math.floor(w / 3.2);
    s.box(-a, 3.2, b - 4.5, a, 3.45, b + 0.4, { mat: 'metal', color: 0x3c5a7a }, 0.03);
    for (let i = 0; i < many; i++) {
      const x = lerp(-a, a, (i + 0.5) / many);
      s.tube([[x - w / many / 2, 0, b - 4.3], [x - w / many / 2, 3.2, b - 4.3]], 0.05, STEEL, 7);
      s.put([x, 0, b - 4.35], SAME, 1, () => mesh(s, w / many, 3.2, 0.34, net, 0.006));
      // The plate, the lamp, and far off the pitcher on his screen.
      s.box(x - 0.22, 0.02, b - 3.2, x + 0.22, 0.05, b - 2.8, { mat: 'rubber', color: 0xc8c6be }, 0.01);
      s.box(x - 0.7, 3.16, b - 3, x + 0.7, 3.2, b - 2.9, glow(0xf0f6ff), 0.004);
      s.box(x - 0.9, 0.6, -b + 1, x + 0.9, 2.7, -b + 1.15, DARK, 0.03); s.box(x - 0.8, 0.7, -b + 1.15, x + 0.8, 2.6, -b + 1.17, { mat: 'screen', color: NEON[(i + seed) % 10] }, 0.004);
      s.box(x - 0.34, 1, b + 0.05, x + 0.34, 2.4, b + 0.35, { mat: 'paint', color: [0x9a2a24, 0x24508a, 0xb8862a][i % 3] }, 0.03); s.box(x - 0.24, 1.8, b + 0.35, x + 0.24, 2.25, b + 0.36, glow(AMBER), 0.003); s.box(x - 0.1, 0, b + 0.1, x + 0.1, 1, b + 0.3, DARK, 0.01);
    }
    for (const k of [-0.66, 0, 0.66]) s.put([k * a, h + 0.1, -b * 0.1], SAME, 1, () => { s.box(-1, 0, -0.2, 1, 0.3, 0.2, DARK, 0.02); s.box(-0.9, -0.02, -0.16, 0.9, 0, 0.16, glow(0xf4f8ff), 0.002); });
    for (let i = 0; i < 60; i++) s.ball([s.rng.range(-a + 1, a - 1), 0.06, lerp(-b + 2, b - 5, s.rng.next() ** 1.6)], 0.045, { mat: 'paint', color: 0xd8d4c4 }, 6);
  },
  bathhouse(s, { w, d, h }) {
    const [a, b] = [w / 2, d / 2];
    s.box(-a, 0, -b, a, h * 0.5, b - 0.4, { mat: 'plaster', color: 0xa89c84 }, 0.02);
    s.box(-a, 0, b - 0.4, a, 0.8, b, { mat: 'concrete', color: 0x4a5a5c }, 0.03);
    for (let i = 0; i <= 8; i++) s.box(lerp(-a, a, i / 8) - 0.14, 0, b - 0.4, lerp(-a, a, i / 8) + 0.14, h * 0.5, b, WOOD, 0.02);
    for (const i of [0, 1, 2, 5, 6, 7]) { const x = lerp(-a, a, (i + 0.5) / 8), e = a / 8 - 0.2; s.box(x - e, 1, b - 0.36, x + e, h * 0.42, b - 0.34, glow(0x8a6a38), 0.004); for (let k = 0; k <= 6; k++) s.box(lerp(x - e, x + e, k / 6) - 0.02, 1, b - 0.33, lerp(x - e, x + e, k / 6) + 0.02, h * 0.42, b - 0.28, WOOD, 0.003); }
    for (const k of [-1, 1]) { s.box(k * a * 0.25 - a * 0.2, 0, b - 0.3, k * a * 0.25 + a * 0.2, 2.5, b - 0.26, glow(0x8a5a26), 0.004); // Men on one side, women on the other.
      for (let i = 0; i < 5; i++) { const x = k * a * 0.25 - a * 0.2 + i * a * 0.08; s.grid(4, 5, (u, v) => [x + u * a * 0.077, 2.6 - v * 0.85, b + 0.05 + 0.02 * Math.sin(u * 6 + i) * v], { mat: 'cloth', color: k < 0 ? 0x24407a : 0xa8302c, sway: (_, v) => v * 0.05 }); } }
    s.box(-a * 1.06, h * 0.48, -b * 1.06, a * 1.06, h * 0.51, b * 1.06, WOOD, 0.02);
    roof(s, w * 1.14, d * 1.16, h * 0.52, h * 0.48, TILE, 0.66, 0.02);
    // A gable with its own swing over the door.
    s.put([0, h * 0.5, b * 0.9], SAME, 1, () => { for (const k of [-1, 1]) s.grid(10, 2, (u, v) => [k * u * a * 0.52, h * 0.3 * (1 - u) ** 1.7 + 0.25 * u ** 3, v * 2.4 - 0.9], TILE, () => [0, -3, 0]); s.plate([[-a * 0.44, 0], [a * 0.44, 0], [a * 0.2, h * 0.11], [0, h * 0.27], [-a * 0.2, h * 0.11]], 0.1, { mat: 'plaster', color: 0xc8bca4 }); });
    for (const k of [-1, 1]) s.tube([[k * a * 0.44, 0, b + 1.2], [k * a * 0.44, h * 0.5, b + 1.2]], 0.15, WOOD, 10);
    // The chimney.
    s.put([a * 0.62, 0, -b - 1.4], SAME, 1, () => { s.lathe([[0.85, 0], [0.8, 2], [0.55, h * 2.46], [0.68, h * 2.47], [0.68, h * 2.5], [0.45, h * 2.5]], { mat: 'concrete', color: (_, v) => (v > 0.76 ? 0x8a3426 : 0xa09a8c) }, { round: 20 }); for (const y of [0.3, 0.55, 0.8, 1.05, 1.3, 1.55, 1.8, 2.05, 2.3]) s.put([0, h * y, 0], SAME, 1, () => s.lathe([[0.85 - y * 0.12, 0], [0.87 - y * 0.12, 0.06], [0.85 - y * 0.12, 0.12]], STEEL, { round: 18 })); for (let y = 0.6; y < h * 2.4; y += 0.45) s.box(-0.2, y, 0.9 - y * 0.013, 0.2, y + 0.03, 0.94 - y * 0.013, STEEL, 0.005); s.ball([0, h * 2.52, 0], 0.14, glow(0xff3020), 8); });
  },
  quarter(s, { w, d, h, seed }) {
    const a = w / 2, b = d / 2, y = (v: number): number => h * (1 - Math.sqrt(Math.max(0, 1 - (1 - v) ** 2)));
    const tones = [0xa8a49a, 0x9a9890];
    s.grid(14, 16, (u, v) => [lerp(-a, a, u), y(v) + 0.01, lerp(-b, b, v)], { mat: 'concrete', color: (u, v) => { const q = Math.sin(u * 31 + seed) * Math.sin(v * 17 + u * 9 + seed * 3); return q > 0.62 ? [0xb8402c, 0x2c7a8a, 0xb8862a, 0x8a3a7a][(seed + Math.floor(u * 4)) % 4] : tones[Math.floor(u * 7) % 2]; } }, () => [0, -4, 0]);
    for (const k of [-1, 1]) s.grid(1, 16, (u, v) => [k * a, u * y(v), lerp(-b, b, v)], STONE, () => [0, 0, 0]);
    s.box(-a, 0, -b - 0.9, a, h, -b + 0.01, STONE, 0.02);
    s.tube([[-a, h + 0.02, -b + 0.02], [a, h + 0.02, -b + 0.02]], 0.035, STEEL, 8);
  },
  rail(s, { w, h }) { s.tube([[-w / 2, h, 0], [w / 2, h, 0]], 0.035, STEEL, 8); along(4, w * 0.92, (x) => s.tube([[x, 0, 0], [x, h, 0]], 0.03, STEEL, 7)); },
  plot(s, { w, d, seed }) {
    const [a, b] = [w / 2, d / 2], g = s.rng;
    for (const k of [-1, 1]) { s.box(-a, 0, k * b - 0.04, a, 0.42, k * b + 0.04, LIGHTWOOD, 0.01); s.box(k * a - 0.04, 0, -b, k * a + 0.04, 0.42, b, LIGHTWOOD, 0.01); }
    s.box(-a + 0.04, 0.2, -b + 0.04, a - 0.04, 0.37, b - 0.04, { mat: 'concrete', color: 0x2a201a }, 0.01);
    const kind = seed % 5;
    for (let i = 0; i < 12; i++) {
      const at: V3 = [lerp(-a * 0.6, a * 0.6, i % 3 / 2), 0.37, lerp(-b * 0.82, b * 0.82, Math.floor(i / 3) / 3)];
      if (kind === 0) { s.tube([at, [at[0], 1.7, at[2]]], 0.01, LIGHTWOOD, 4); cloud(s, [at[0], 1, at[2]], 0.28, 16, 0.2, [0x3d6a3a, 0x4a7a3c]); for (let k = 0; k < 4; k++) s.ball([at[0] + g.range(-0.2, 0.2), g.range(0.7, 1.4), at[2] + g.range(-0.2, 0.2)], 0.045, { mat: 'lacquer', color: 0xc8301c }, 8); }
      else if (kind === 1) cloud(s, [at[0], 0.42, at[2]], 0.2, 14, 0.26, [0x5a8a5c, 0x7aa06c, 0x4a7a50]);
      else if (kind === 2) { cloud(s, [at[0], 0.6, at[2]], 0.24, 10, 0.18, [0x3d6a3a]); cloud(s, [at[0], 0.85, at[2]], 0.2, 12, 0.13, [0xe0457b, 0xffe14a, 0xf2f6ff, 0xa57bff]); }
      else if (kind === 3) { s.tube([at, [at[0] + 0.1, 1.9, at[2]]], 0.014, { mat: 'leaf', color: 0x4a7a3c }, 4); s.put([at[0] + 0.1, 1.9, at[2]], [60, i * 31, 0], 1, () => { s.lathe([[0.001, 0.02], [0.09, 0.02], [0.1, 0]], { mat: 'leaf', color: 0x3a2414 }, { round: 12 }); for (let k = 0; k < 12; k++) s.put(SAME, [0, k * 30, 0], 1, () => s.grid(1, 2, (u, v) => [(u - 0.5) * 0.05 * (1 - v), 0, 0.09 + v * 0.1], { mat: 'leaf', color: 0xe8a81c }, () => [0, -1, 0])); }); cloud(s, [at[0], 1, at[2]], 0.25, 8, 0.24, [0x4a7a3c]); }
      else cloud(s, [at[0], 0.5, at[2]], 0.3, 18, 0.14, [0x6a8a4a, 0x8aa05a]);
    }
    s.put([a - 0.16, 0.37, b - 0.2], [-12, 10, 0], 1, () => { s.tube([[0, 0, 0], [0, 0.3, 0]], 0.01, LIGHTWOOD, 4); s.box(-0.12, 0.26, -0.008, 0.12, 0.4, 0.008, { mat: 'paint', color: 0xd8d0bc }, 0.002); });
  },
  shed(s, { w, d, h }) {
    const [a, b] = [w / 2, d / 2];
    if (h < 1) { s.box(-a, 0, -b, a, h, b, { mat: 'concrete', color: 0x8a8880 }, 0.03); s.tube([[-a, h, b], [a, h, b]], 0.03, STEEL, 6); return; }
    along(Math.round(w / 0.16), w - 0.16, (x, i) => s.box(x - 0.076, 0, b - 0.03, x + 0.076, h, b, { mat: 'wood', color: [0x4a5a48, 0x546450, 0x40503e][i % 3] }, 0.004));
    s.box(-a, 0, -b, a, h, b - 0.03, { mat: 'wood', color: 0x4a5a48 }, 0.01);
    s.box(-0.4, 0.05, b, 0.4, h - 0.4, b + 0.03, { mat: 'wood', color: 0x7a5a38 }, 0.01); s.ball([0.3, 1, b + 0.05], 0.03, STEEL, 8);
    s.put([0, h, 0], [6, 0, 0], 1, () => s.box(-a - 0.15, 0, -b - 0.15, a + 0.15, 0.06, b + 0.25, { mat: 'metal', color: 0x4a5052 }, 0.01));
    s.ball([0, h - 0.12, b + 0.1], 0.06, glow(0xffd8a0), 8);
  },
  table(s, { seed }) {
    s.lathe([[0.3, 0], [0.28, 0.05], [0.09, 0.1], [0.08, 0.68], [0.4, 0.72]], STONE, { round: 16 }); s.box(-0.45, 0.7, -0.45, 0.45, 0.76, 0.45, PALE, 0.02);
    for (let i = 0; i < 64; i++) { const [x, z] = [(i % 8) - 4, Math.floor(i / 8) - 4]; if ((x + z) & 1) s.box(x * 0.085, 0.76, z * 0.085, (x + 1) * 0.085, 0.763, (z + 1) * 0.085, { mat: 'paint', color: 0x26282a }, 0.0005); }
    for (let i = 0; i < 9; i++) { const q = (i * 29 + seed * 7) % 64, dark = i % 2; s.put([((q % 8) - 3.5) * 0.085, 0.763, (Math.floor(q / 8) - 3.5) * 0.085], SAME, 0.9, () => s.lathe([[0.028, 0], [0.026, 0.012], [0.012, 0.03], [0.011, 0.055], [0.02, 0.06], [0.014, 0.085], [0.001, 0.09]], { mat: 'lacquer', color: dark ? 0x2a1c16 : 0xd8c8a0 }, { round: 10 })); }
    for (const k of [-1, 1]) s.put([0, 0, k * 0.82], SAME, 1, () => s.lathe([[0.2, 0], [0.14, 0.1], [0.14, 0.38], [0.22, 0.44], [0.01, 0.45]], STONE, { round: 14 }));
  },
  figure(s, { w, h, seed }) {
    s.box(-w / 2, 0, -w / 2, w / 2, 0.3, w / 2, STONE, 0.04); s.box(-w * 0.4, 0.3, -w * 0.4, w * 0.4, 1, w * 0.4, STONE, 0.04); s.box(-w * 0.44, 1, -w * 0.44, w * 0.44, 1.1, w * 0.44, STONE, 0.03);
    const k = (h - 1.1) / 3, bronze: Paint = { mat: 'metal', color: 0x3c5a4c };
    s.put([0, 1.1, 0], SAME, k, () => {
      if (seed % 2) {
        // Two heads that lean on each other. Nobody remembers who ordered it.
        for (const m of [-1, 1]) s.put([m * 0.42, 0, 0], [0, 0, m * 13], 1, () => { s.lathe([[0.34, 0], [0.22, 0.5], [0.2, 0.9], [0.42, 1.3], [0.52, 1.9], [0.46, 2.4], [0.24, 2.72], [0.01, 2.8]], bronze, { round: 24, fine: 3 }); s.tube([[0, 2.05, 0.48], [0, 1.74, 0.64], [0, 1.64, 0.5]], 0.07, bronze, 8); for (const e of [-0.18, 0.18]) s.ball([e, 2.02, 0.42], 0.09, bronze, 10); s.tube([[-0.13, 1.45, 0.44], [0, 1.43, 0.5], [0.13, 1.45, 0.44]], 0.04, bronze, 7); });
        s.ball([0, 2.5, 0.1], 0.1, glow(0x20d4ff), 10);
      } else {
        // A hand that lets go of a bird.
        s.lathe([[0.36, 0], [0.26, 0.4], [0.27, 0.9], [0.42, 1.3]], bronze, { round: 20, fine: 3 }); s.ball([0, 1.42, 0], 0.42, bronze, 18);
        for (let i = 0; i < 5; i++) { const t = -0.75 + i * 0.36, thumb = i === 0; s.tube(curve([[Math.sin(t) * 0.34, 1.5, 0.06], [Math.sin(t) * 0.62, thumb ? 1.7 : 2, 0.16], [Math.sin(t) * 0.68, thumb ? 1.95 : 2.35, 0.34]], 5), (q) => 0.12 - q * 0.05, bronze, 10); }
        s.put([0.05, 2.7, 0.1], [0, 30, 14], 1, () => { s.lathe([[0.01, -0.3], [0.1, -0.1], [0.12, 0.06], [0.06, 0.24], [0.01, 0.32]], { mat: 'metal', color: 0xb08a3a }, { round: 12, fine: 2 }); for (const m of [-1, 1]) s.grid(5, 3, (u, v) => [m * (0.06 + u * 0.62), 0.05 + 0.34 * u - v * 0.26 * (1 - u * 0.5), -0.1 * u], { mat: 'metal', color: 0xb08a3a }); });
      }
    });
    for (const m of [-1, 1]) s.box(-0.4, 0.3, m * w * 0.46 - 0.06, 0.4, 0.42, m * w * 0.46 + 0.06, glow(0xffe2b4), 0.01);
  },
  hedge(s, { w, d, h }) {
    s.box(-w / 2, 0, -d / 2, w / 2, 0.24, d / 2, STONE, 0.03); s.box(-w / 2 + 0.1, 0.2, -d / 2 + 0.1, w / 2 - 0.1, h * 0.92, d / 2 - 0.1, { mat: 'leaf', color: 0x1d3a26 }, 0.1);
    const g = s.rng, many = Math.min(900, Math.round(w * 90));
    for (let i = 0; i < many; i++) { const top = g.next() < 0.4, m = g.next() < 0.5 ? -1 : 1; s.put([g.range(-w / 2 + 0.06, w / 2 - 0.06), top ? h * 0.93 : g.range(0.25, h * 0.9), top ? g.range(-d / 2 + 0.1, d / 2 - 0.1) : m * (d / 2 - 0.09)], [g.range(-60, 60), g.range(0, 360), 0], g.range(0.09, 0.16), () => s.grid(1, 1, (u, v) => [u - 0.5, 0, (v - 0.5) * 0.6], { mat: 'leaf', color: [0x2f5a38, 0x3a6a3e, 0x26482e][i % 3], sway: 0.02 })); }
  },
  parasol(s, { w, seed }) {
    const tone = [0x9a2434, 0xc8b890, 0x24506a, 0x3c6a4a][seed % 4];
    s.tube([[0, 0, 0], [0, 2.5, 0]], 0.025, STEEL, 7); s.lathe([[0.26, 0], [0.26, 0.06], [0.03, 0.1]], DARK, { round: 14 });
    s.lathe([[w / 2, 2.02], [w / 2 - 0.02, 2.16], [w * 0.25, 2.36], [0.02, 2.54]], { mat: 'cloth', color: (u) => (Math.floor(u * 8) % 2 ? tone : blend(tone, 0xe8dcc0, 0.75)) }, { round: 24 });
    s.lathe([[0.5, 0.7], [0.5, 0.73], [0.01, 0.73]], LIGHTWOOD, { round: 20 });
    s.ball([0, 1.95, 0.07], 0.05, glow(0xffd8a0), 8); s.put([0.16, 0.73, 0.1], SAME, 1, () => { s.lathe([[0.035, 0], [0.04, 0.09]], { mat: 'lacquer', color: 0xe0d8c8 }, { round: 10 }); });
    for (let i = 0; i < 3; i++) s.put([Math.cos(i * 2.1 + seed) * 0.95, 0, Math.sin(i * 2.1 + seed) * 0.95], SAME, 1, () => s.thing('stool'));
  },
  path: () => {},
};

/** A horse that has gone round for a hundred years. It looks along +z. */
function horse(s: Shape, y: number, color: number, saddle: number): void {
  const coat: Paint = { mat: 'lacquer', color };
  s.put([0, y, 0], SAME, 0.8, () => {
    s.grid(14, 10, (u, v) => { const t = u * TAU, r = 0.24 * Math.sin(Math.PI * (0.08 + v * 0.84)) ** 0.5; return [Math.cos(t) * r * 0.85, Math.sin(t) * r + 0.1, lerp(-0.62, 0.55, v)]; }, coat, (_, v) => [0, 0.1, lerp(-0.62, 0.55, v)]);
    s.tube(curve([[0, 0.16, 0.42], [0, 0.46, 0.66], [0, 0.72, 0.72]], 4), (t) => 0.2 - t * 0.08, coat, 10);
    s.tube([[0, 0.76, 0.66], [0, 0.6, 1.02]], (t) => 0.115 - t * 0.045, coat, 10);
    for (const k of [-1, 1]) { s.tube(curve([[k * 0.13, 0, 0.42], [k * 0.14, -0.26, 0.72], [k * 0.14, -0.52, 0.56]], 3), (t) => 0.075 - t * 0.035, coat, 7); s.tube(curve([[k * 0.13, 0, -0.46], [k * 0.14, -0.3, -0.56], [k * 0.14, -0.62, -0.8]], 3), (t) => 0.095 - t * 0.055, coat, 7); s.put([k * 0.06, 0.82, 0.66], SAME, 1, () => s.lathe([[0.03, 0], [0.002, 0.11]], coat, { round: 6 })); }
    s.grid(3, 8, (u, v) => [(u - 0.5) * 0.06, lerp(0.84, 0.3, v) + (1 - u) * 0.04, lerp(0.6, 0.34, v) - u * 0.16], { mat: 'cloth', color: 0xc8a24a });
    s.tube(curve([[0, 0.18, -0.6], [0, 0.2, -0.86], [0, -0.28, -0.94]], 4), (t) => 0.07 * Math.sin(0.4 + t * 2.4), { mat: 'cloth', color: 0xc8a24a }, 7);
    s.grid(10, 5, (u, v) => { const t = lerp(-0.5, Math.PI + 0.5, u); return [Math.cos(t) * 0.235, 0.1 + Math.sin(t) * 0.265 + 0.08 * Math.abs(v - 0.5), lerp(-0.26, 0.2, v)]; }, { mat: 'lacquer', color: blend(saddle, 0x401018, 0.5) });
  });
}

/** What a stall sells, on its counter. */
function wares(s: Shape, k: number, a: number, b: number): void {
  const g = s.rng, y = 0.95, z = b * 0.68;
  if (k === 0 || k === 6) { s.put([-a * 0.4, 0.66, b * 0.66], SAME, 0.9, () => s.thing('skewers')); s.put([a * 0.55, y, z], SAME, 0.8, () => s.thing('bowl')); }
  else if (k === 1) for (let i = 0; i < 12; i++) s.put([lerp(-a * 0.85, a * 0.85, (i % 6) / 5), y, z - 0.18 + Math.floor(i / 6) * 0.34], SAME, 1, () => { s.lathe([[0.01, 0], [0.09, 0], [0.12, 0.1], [0.115, 0.1]], { mat: 'paint', color: 0xd8d0bc }, { round: 12 }); s.ball([0, 0.1, 0], 0.09, { mat: 'glass', color: NEON[i % 10] }, 10); });
  else if (k === 2) { // Masks on a board.
    s.put([0, 1, -b + 0.05], SAME, 1, () => { for (let i = 0; i < 15; i++) s.put([lerp(-a * 0.85, a * 0.85, (i % 5) / 4), 0.2 + Math.floor(i / 5) * 0.42, 0.05], SAME, 1, () => { s.grid(8, 8, (u, v) => { const [p, q] = [(u - 0.5) * 2.6, (v - 0.5) * 2.6]; return [Math.sin(p) * 0.12 * Math.cos(q * 0.8), Math.sin(q) * 0.16, Math.cos(p) * Math.cos(q) * 0.08]; }, { mat: 'lacquer', color: [0xe0d8c8, 0xb8281c, 0x2a2a2c, 0xe0d8c8, 0xc89a3c][i % 5] }, () => [0, 0, -1]); for (const e of [-0.045, 0.045]) s.box(e - 0.022, 0.02, 0.06, e + 0.022, 0.035, 0.085, BLACK, 0.002); s.box(-0.035, -0.075, 0.05, 0.035, -0.06, 0.085, { mat: 'lacquer', color: 0xa81c14 }, 0.002); }); });
    for (let i = 0; i < 8; i++) s.tube([[lerp(-a, a, i / 7) * 0.8, y, z], [lerp(-a, a, i / 7) * 0.8, y + 0.34, z]], 0.012, LIGHTWOOD, 4);
  } else if (k === 3) s.put([0, y, z], SAME, 1, () => { for (let i = 0; i < 40; i++) s.ball([g.range(-a * 0.85, a * 0.85), 0.05 + (i % 3) * 0.07, g.range(-0.3, 0.25)], 0.055, { mat: 'lacquer', color: [0xc8401c, 0xd8a01c, 0x6a9a2c, 0x8a1c2c][Math.floor(i / 10)] }, 9); });
  else if (k === 4) for (let i = 0; i < 9; i++) { const x = lerp(-a * 0.85, a * 0.85, i / 8); s.tube([[x, y, z], [x, y + 0.2, z]], 0.008, LIGHTWOOD, 4); s.ball([x, y + 0.34, z], 0.14, { mat: 'cloth', color: [0xe8b4cc, 0xb4d4e8, 0xe8dcb4][i % 3] }, 10); }
  else if (k === 5) { s.put([-a * 0.5, 0.9, z], SAME, 0.8, () => s.thing('steamer')); for (let i = 0; i < 4; i++) s.put([a * 0.1 + i * 0.3, y, z], SAME, 0.7, () => s.thing('bowl')); }
  else { // Windmills that turn when a train goes by.
    for (let i = 0; i < 14; i++) s.put([lerp(-a * 0.88, a * 0.88, (i % 7) / 6), 1.3 + Math.floor(i / 7) * 0.45, z - 0.1 + Math.floor(i / 7) * -0.3], [0, 0, i * 17], 1, () => { for (let q = 0; q < 6; q++) s.put(SAME, [0, 0, q * 60], 1, () => s.grid(2, 2, (u, v) => [u * 0.13, v * 0.07 * (1 - u), 0.03 * v], { mat: 'paper', color: [0xe0457b, 0x20a4cf, 0xe8c83a, 0x35b86e][(i + q) % 4] })); });
    for (let i = 0; i < 7; i++) { const x = lerp(-a * 0.88, a * 0.88, i / 6); s.tube([[x, y, z - 0.1], [x, 1.3, z - 0.12]], 0.007, LIGHTWOOD, 4); s.tube([[x, y, z - 0.4], [x, 1.75, z - 0.42]], 0.007, LIGHTWOOD, 4); }
  }
}

/** What stands still in a place, in the world: all of it, or some of its pieces. */
export function placeShape(p: Place, pieces: readonly Piece[] = p.pieces): Shape {
  const s = new Shape(`place ${pieces[0]?.seed ?? 0}`);
  for (const k of pieces) s.put([k.x, k.y, k.z], [0, k.turn, 0], 1, () => DRAW[k.kind](s, k));
  return s;
}

/** The part of a big wheel that turns, around the origin, and one of its cabins, which hangs from the origin. */
export function wheel(p: Piece): { rim: Shape; cabin: Shape; r: number; many: number } {
  const r = p.h * 0.5 - 3.4, many = 24, rim = new Shape('rim'), cabin = new Shape('cabin');
  const white: Paint = { mat: 'steel', color: 0xc8c6be }, half = 1.5;
  const circle = (q: number, z: number, n = 72): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [Math.cos((i / n) * TAU) * q, Math.sin((i / n) * TAU) * q, z]);
  for (const z of [-half, half]) {
    for (const q of [r, r * 0.93]) rim.tube(circle(q, z), 0.1, white, 6);
    // Light runs around it in three rings.
    rim.tube(circle(r * 1.005, z * 1.12), 0.05, glow(0xff4fa8), 6); rim.tube(circle(r * 0.72, z * 1.02), 0.04, glow(0x20c4f0), 6); rim.tube(circle(r * 0.36, z * 0.9), 0.04, glow(0xffc24a), 6);
  }
  for (let i = 0; i < many; i++) rim.put(SAME, [0, 0, (i * 360) / many], 1, () => {
    for (const k of [-1, 1]) { rim.tube([[0, 0.5, k * 0.9], [0, r, k * half]], 0.05, white, 5); rim.tube([[0, r * 0.5, k * 1.26], [0, r * 0.9, k * half * 1.06]], 0.028, glow(NEON[[0, 4, 9, 2][i % 4]]), 5); }
    rim.tube([[0, r, -half], [0, r, half]], 0.07, white, 6);
    for (const k of [-1, 1]) rim.tube([[0, r * 0.93, k * half], [Math.sin(TAU / many / 2) * r, Math.cos(TAU / many / 2) * r, k * half]], 0.035, white, 4);
    for (const k of [-1, 1]) for (let m = 0; m < 3; m++) { const t = (m / 3) * (TAU / many); rim.ball([Math.sin(t) * r * 0.965, Math.cos(t) * r * 0.965, k * half * 1.1], 0.09, glow(0xffe2b4), 6); }
  });
  cabin.tube([[0, 0, -1.4], [0, 0, 1.4]], 0.05, white, 6);
  for (const k of [-1, 1]) cabin.tube([[0, 0, k * 1.1], [0, -0.7, k * 0.95]], 0.04, white, 5);
  cabin.box(-1, -0.82, -1.05, 1, -0.7, 1.05, { mat: 'lacquer', color: 0xb83a4a }, 0.06); cabin.box(-1, -2.75, -1.05, 1, -1.9, 1.05, { mat: 'lacquer', color: 0xb83a4a }, 0.16);
  for (const x of [-0.95, 0.95]) for (const z of [-1, 1]) cabin.box(x - 0.05, -2, z - 0.05, x + 0.05, -0.75, z + 0.05, white, 0.01);
  for (const k of [-1, 1]) cabin.box(-0.9, -1.9, k * 1 - 0.01, 0.9, -0.84, k * 1 + 0.01, { mat: 'glass', color: 0x2a3a40 }, 0.002);
  cabin.box(-0.5, -0.86, -0.5, 0.5, -0.83, 0.5, glow(0xffd8a0), 0.004); cabin.box(-0.9, -2.3, -0.9, -0.5, -1.85, 0.9, WOOD, 0.02);
  return { rim, cabin, r, many };
}
