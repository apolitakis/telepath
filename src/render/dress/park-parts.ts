import { blend, curve, lerp, Shape, TAU, type Paint, type V2, type V3 } from './shape.ts';

/** What the things in parks are made of and have in common: lacquer and stone, roofs, paper walls, lanterns, leaves. */
export const RED: Paint = { mat: 'lacquer', color: 0xa8281c };
export const BLACK: Paint = { mat: 'lacquer', color: 0x17181a };
export const STONE: Paint = { mat: 'concrete', color: 0x7c7d78 };
export const PALE: Paint = { mat: 'concrete', color: 0xa9a69c };
export const WOOD: Paint = { mat: 'wood', color: 0x4a3524 };
export const LIGHTWOOD: Paint = { mat: 'wood', color: 0x7d5f3f };
export const TILE: Paint = { mat: 'scales', color: 0x2a3236 };
export const COPPER: Paint = { mat: 'metal', color: 0x3f6a5c };
export const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
export const DARK: Paint = { mat: 'steel', color: 0x2b2d30 };
export const WIRE: Paint = { mat: 'rubber', color: 0x141516 };
export const glow = (color: number): Paint => ({ mat: 'neon', color });
export const SAME: V3 = [0, 0, 0];
/** A paper lantern or a window, which one can look at without squinting. */
export const PAPER = 0x8a4416, AMBER = 0xb87430;

/** A roof with eaves that swing up at their corners. `rise` above the eaves, and a ridge as long as `ridge` of its width. */
export function roof(s: Shape, w: number, d: number, y: number, rise: number, paint: Paint, ridge = 0.6, swing = 0.1): void {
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
export function room(s: Shape, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, n: number, post: Paint): void {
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
export function lantern(s: Shape, r: number, h: number, color = 0xa82a14): void {
  s.lathe([[r * 0.62, 0], [r * 0.95, h * 0.16], [r, h * 0.5], [r * 0.95, h * 0.84], [r * 0.62, h]], { mat: 'neon', color: (u, v) => blend(color, 0x1c0502, Math.floor(u * 24) % 24 > 15 && Math.abs(v - 0.5) < 0.24 ? 0.8 : 0.25 * Math.abs(Math.sin(v * 24)) + 0.5 * Math.abs(v - 0.5)) }, { round: 28, fine: 5 });
  for (const [y, k] of [[-h * 0.05, 1], [h * 0.97, 1]] as const) s.lathe([[0.01, y], [r * 0.66 * k, y], [r * 0.66 * k, y + h * 0.08], [0.01, y + h * 0.08]], BLACK, { round: 20 });
}

/** A mesh of wire or net, `w` by `h`, as threads `every` apart. */
export function mesh(s: Shape, w: number, h: number, every: number, paint: Paint, r = 0.006): void {
  const n = Math.ceil((w + h) / every);
  for (let i = 1; i < n; i++) for (const m of [-1, 1]) {
    const t = i * every;
    const [a, b]: V2[] = [[Math.min(t, w), Math.max(0, t - w)], [Math.max(0, t - h), Math.min(t, h)]];
    if (a[0] - b[0] < 0.05) continue;
    s.grid(1, 1, (u, v) => [m * (lerp(a[0], b[0], v) - w / 2) + (u - 0.5) * r * 2, lerp(a[1], b[1], v), 0], paint, () => [0, 0, -9]);
  }
}

/** Where on a square a place is, for the shapes that src/render/night-paint.ts cuts out of it. Below zero, where no sheet measured in meters ever is. */
export const cutOf = (cut: 'maple' | 'blossom') => (u: number, v: number): [number, number] => [(cut === 'maple' ? -11 : -21) + u * 2, v * 2 - 1];
/** Leaves or blossoms around a point: small sheets that look every way. */
export function cloud(s: Shape, at: V3, r: number, many: number, size: number, colors: readonly number[], cut?: 'maple' | 'blossom'): void {
  const g = s.rng;
  for (let i = 0; i < many; i++) {
    const a = g.range(0, TAU), b = Math.acos(g.range(-0.5, 1)), k = r * (0.55 + 0.45 * Math.sqrt(g.next()));
    const c = colors[g.int(colors.length)];
    s.put([at[0] + Math.cos(a) * Math.sin(b) * k, at[1] + Math.cos(b) * k * 0.7, at[2] + Math.sin(a) * Math.sin(b) * k], [g.range(-70, 70), g.range(0, 360), g.range(-40, 40)], size * g.range(0.7, 1.3), () => cut ? s.grid(1, 1, (u, v) => [u - 0.5, 0.2 * (u - 0.5) * (v - 0.5), v - 0.5], { mat: 'leaf', color: c, sway: 0.04, uv: cutOf(cut) }) :
      s.grid(2, 1, (u, v) => [u - 0.5, 0.16 * Math.sin(u * Math.PI), (v - 0.5) * (0.25 + 0.75 * Math.sin(u * Math.PI))], { mat: 'leaf', color: c, sway: 0.04, uv: (u, v) => [u * 2 - 1, v] }));
  }
}

/** Steps along x for something that repeats. */
export const along = (n: number, w: number, call: (x: number, i: number) => void): void => { for (let i = 0; i < n; i++) call(n === 1 ? 0 : lerp(-w / 2, w / 2, i / (n - 1)), i); };
