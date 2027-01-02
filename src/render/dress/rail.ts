import { BEND, CANOPY, CAR, FLOOR, LANDING, LEGS, ON_PLATFORM, PLATFORM, POSTS, RAILS, RING, STATIONS, STEPS, UNDER } from '../../content/rail.ts';
import { blend, curve, lerp, Shape, type Paint, type V3 } from './shape.ts';

/**
 * The Loop Line as one sees it: plate girders on riveted legs, as they were built a hundred years ago and painted over ever since. What is solid is
 * in src/content/rail.ts, and the trains' own pieces are files from art/props/train.md.
 */
const PAINTED: Paint = { mat: 'machine', color: 0x3d4a46 };
const SHADE: Paint = { mat: 'machine', color: 0x2c3634 };
const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x2b2d30 };
const RAIL: Paint = { mat: 'metal', color: 0xa8a6a0 };
const TIE: Paint = { mat: 'wood', color: 0x3a2f26 };
const STONE: Paint = { mat: 'concrete', color: 0x7c7d78 };
const PALE: Paint = { mat: 'concrete', color: 0xa9a69c };
const BLACK: Paint = { mat: 'lacquer', color: 0x17181a };
const YELLOW: Paint = { mat: 'paint', color: 0xc8a020 };
const RUBBER: Paint = { mat: 'rubber', color: 0x141516 };
const ORANGE = 0xd0602c;
const glow = (color: number): Paint => ({ mat: 'neon', color });
const SAME: V3 = [0, 0, 0];

/** Into the space of one side of the ring: x along the way the trains go, z against the way out, y from the street. */
const side = (s: Shape, i: number, call: () => void): void => s.put(SAME, [0, -90 * i, 0], 1, () => s.put([0, 0, -RING], SAME, 1, call));

/** A beam along x made of plates: a web with edges, and ribs so that it doesn't fold. */
function girder(s: Shape, x0: number, x1: number, z: number, y0: number, y1: number, wide: number, paint: Paint, every: number, out = 0): void {
  s.box(x0, y0, z - 0.02, x1, y1, z + 0.02, paint, 0);
  for (const y of [y0, y1 - 0.045]) s.box(x0, y, z - wide / 2, x1, y + 0.045, z + wide / 2, paint, 0.006);
  for (const [a, b] of [[y0 + 0.045, y0 + 0.16], [y1 - 0.16, y1 - 0.045]]) s.box(x0, a, z - 0.045, x1, b, z + 0.045, paint, 0);
  const n = Math.max(1, Math.round((x1 - x0) / every));
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0 + 0.06, x1 - 0.06, i / n);
    for (const k of out ? [out] : [-1, 1]) s.box(x - 0.035, y0 + 0.045, k > 0 ? z : z - wide / 2 + 0.02, x + 0.035, y1 - 0.045, k > 0 ? z + wide / 2 - 0.02 : z, paint, 0);
  }
  // Where two plates meet, one more lies over the joint, with its rivets.
  for (let x = Math.ceil(x0 / 9) * 9 + 1.7; x < x1 - 0.4; x += 9) for (const k of out ? [out] : [-1, 1]) {
    s.box(x - 0.3, y0 + 0.17, k > 0 ? z + 0.02 : z - 0.045, x + 0.3, y1 - 0.17, k > 0 ? z + 0.045 : z - 0.02, paint, 0);
    for (const u of [-0.24, -0.1, 0.1, 0.24]) for (let y = y0 + 0.23; y < y1 - 0.2; y += 0.11) s.box(x + u - 0.016, y - 0.016, k > 0 ? z + 0.045 : z - 0.058, x + u + 0.016, y + 0.016, k > 0 ? z + 0.058 : z - 0.045, paint, 0);
  }
}

/** Ties, rails, the third rail under its board, and pipes: a piece of track along x. */
function track(s: Shape, x0: number, x1: number, n = Math.round((x1 - x0) / 0.62)): void {
  const g = s.rng, top = RAILS - 0.16;
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, (i + 0.5) / n), long = 1.32 + g.range(-0.05, 0.05);
    s.box(x - 0.11, top - 0.17, -long, x + 0.11, top, long, { mat: 'wood', color: blend(0x3a2f26, 0x57493a, g.next()) }, 0);
    for (const z of [-0.72, 0.72]) s.box(x - 0.09, top, z - 0.13, x + 0.09, top + 0.018, z + 0.13, DARK, 0);
  }
  for (const z of [-0.72, 0.72]) {
    s.box(x0, top + 0.018, z - 0.065, x1, top + 0.036, z + 0.065, DARK, 0.004);
    s.box(x0, top + 0.03, z - 0.011, x1, RAILS - 0.03, z + 0.011, DARK, 0);
    s.box(x0, RAILS - 0.04, z - 0.035, x1, RAILS, z + 0.035, RAIL, 0.008);
  }
  // Six hundred volts, and a board over them.
  s.box(x0, top + 0.13, 1.35, x1, top + 0.2, 1.42, STEEL, 0.008);
  s.box(x0, top + 0.27, 1.28, x1, top + 0.3, 1.52, { mat: 'wood', color: 0x8c7434 }, 0.006);
  for (let x = x0 + 0.8; x < x1; x += 2.4) { s.box(x - 0.05, top, 1.46, x + 0.05, top + 0.27, 1.5, DARK, 0.004); s.box(x - 0.04, top, 1.34, x + 0.04, top + 0.13, 1.43, { mat: 'lacquer', color: 0x6a2a1c }, 0.015); }
}

/** A straight piece of the line, without what carries it. */
function straight(s: Shape, x0: number, x1: number, open: boolean): void {
  const top = RAILS - 0.34;
  for (const z of [-0.78, 0.78]) girder(s, x0, x1, z, UNDER, top, 0.3, SHADE, 2.3);
  girder(s, x0, x1, 2.08, UNDER, FLOOR - 0.5, 0.26, PAINTED, 1.55, 1);
  if (open) girder(s, x0, x1, -2.08, UNDER, FLOOR - 0.5, 0.26, PAINTED, 1.55, -1);
  else girder(s, x0, x1, -1.4, UNDER, top, 0.26, PAINTED, 1.55, -1);
  // Crosswise, so that the long ones stay upright.
  for (let x = Math.ceil(x0 / 4.6) * 4.6; x < x1 - 0.1; x += 4.6) {
    for (const [a, b] of [[-2, -0.8], [-0.76, 0.76], [0.8, 2]]) s.box(x - 0.05, UNDER + 0.14, a, x + 0.05, top - 0.14, b, SHADE, 0.004);
    if (x + 4.6 < x1) for (const k of [-1, 1]) s.tube([[x, UNDER + 0.1, k * 0.74], [x + 4.6, UNDER + 0.1, -k * 0.74]], 0.035, SHADE, 4);
  }
  track(s, x0, x1);
  // A plank to walk on, and the pipes that every old line collects.
  if (open) s.box(x0, RAILS - 0.2, -1.9, x1, RAILS - 0.16, -1.5, TIE, 0.01);
  for (const [z, y, r, paint] of [[2.28, UNDER + 0.42, 0.06, RUBBER], [2.27, UNDER + 0.62, 0.035, STEEL], [2.27, UNDER + 0.72, 0.035, STEEL], [2.29, UNDER + 0.9, 0.05, RUBBER]] as const) s.tube([[x0, y, z], [x1, y, z]], r, paint, 7);
  for (let x = x0 + 1; x < x1; x += 3.1) s.box(x - 0.03, UNDER + 0.34, 2.2, x + 0.03, UNDER + 0.98, 2.36, DARK, 0.005);
}

/** The corner after one side, turned into short straight pieces around its middle. */
function bend(s: Shape): void {
  const n = 20, step = Math.PI / 2 / n, half = Math.sin(step / 2) * BEND;
  s.put([RING - BEND, 0, BEND], SAME, 1, () => {
    for (let i = 0; i < n; i++) s.put(SAME, [0, -((i + 0.5) * 90) / n, 0], 1, () => s.put([0, 0, -BEND * Math.cos(step / 2)], SAME, 1, () => {
      const top = RAILS - 0.34, more = (z: number): number => half * (1 - z / BEND) + 0.01;
      for (const z of [-0.78, 0.78]) girder(s, -more(z), more(z), z, UNDER, top, 0.3, SHADE, 2.3);
      girder(s, -more(2.08), more(2.08), 2.08, UNDER, FLOOR - 0.5, 0.26, PAINTED, 1.1, 1);
      girder(s, -more(-2.08), more(-2.08), -2.08, UNDER, FLOOR - 0.5, 0.26, PAINTED, 1.3, -1);
      s.box(-0.05, UNDER + 0.14, -2, 0.05, top - 0.14, 2, SHADE, 0.004);
      track(s, -half, half, 4);
      s.box(-more(-1.7), RAILS - 0.2, -1.9, more(-1.7), RAILS - 0.16, -1.5, TIE, 0.01);
      for (const [y, r] of [[UNDER + 0.42, 0.06], [UNDER + 0.72, 0.035]]) s.tube([[-more(2.3), y, 2.28], [more(2.3), y, 2.28]], r, RUBBER, 6);
    }));
  });
}

/** One foot: four angles with lacing between them, on a block of concrete that cars have touched. */
function column(s: Shape, x: number, z: number, high: number): void {
  const r = 0.21;
  s.put([x, 0, z], SAME, 1, () => {
    s.box(-0.36, 0, -0.36, 0.36, 0.42, 0.36, STONE, 0.05);
    s.box(-0.3, 0.42, -0.3, 0.3, 0.46, 0.3, DARK, 0.008);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      s.box(Math.min(a * r, a * (r - 0.11)), 0.46, Math.min(b * r, b * (r - 0.016)), Math.max(a * r, a * (r - 0.11)), high, Math.max(b * r, b * (r - 0.016)), PAINTED, 0.004);
      s.box(Math.min(a * r, a * (r - 0.016)), 0.46, Math.min(b * r, b * (r - 0.11)), Math.max(a * r, a * (r - 0.016)), high, Math.max(b * r, b * (r - 0.11)), PAINTED, 0.004);
      s.box(a * 0.25 - 0.03, 0.45, b * 0.25 - 0.03, a * 0.25 + 0.03, 0.53, b * 0.25 + 0.03, DARK, 0.01);
    }
    for (let k = 0; k < 4; k++) s.put(SAME, [0, k * 90, 0], 1, () => {
      // Whole plates at both ends and where hands and bills reach, lacing between.
      for (const [a, b] of [[0.46, 1.1], [high - 0.55, high]]) s.box(-r + 0.01, a, r - 0.02, r - 0.01, b, r - 0.006, PAINTED, 0.003);
      const n = Math.round((high - 1.65) / 0.42);
      for (let i = 0; i < n; i++) {
        const [y0, y1] = [lerp(1.1, high - 0.55, i / n), lerp(1.1, high - 0.55, (i + 1) / n)];
        s.grid(1, 1, (u, v) => [lerp(-r + 0.03, r - 0.03, i % 2 ? 1 - v : v), lerp(y0, y1, v) + (u - 0.5) * 0.07, r - 0.004], SHADE, () => [0, 0, 0]);
      }
    });
    // Black and yellow at the height of a bumper.
    for (let k = 0; k < 4; k++) s.put(SAME, [0, k * 90, 0], 1, () => s.grid(12, 1, (u, v) => [(u - 0.5) * 0.44, lerp(1.1, 1.5, v), r + 0.002], { mat: 'paint', color: (u) => (Math.floor(u * 6 + 0.01) % 2 ? 0x17181a : 0xc8a020) }, () => [0, 1.3, 0]));
  });
}

/** What stands on the street and carries the line. */
function leg(s: Shape, { feet, at }: (typeof LEGS)[number]): void {
  const y0 = UNDER - 0.7;
  for (const [x, z] of feet) column(s, x, z, y0);
  if (feet.length === 1) {
    // Under a corner: arms to both sides from one foot.
    const a = (Math.atan2(at[0], at[1]) * 180) / Math.PI;
    s.put([at[0], 0, at[1]], [0, a, 0], 1, () => {
      s.put(SAME, [0, 90, 0], 1, () => { for (const z of [-0.17, 0.17]) girder(s, -2.3, 2.3, z, y0, UNDER, 0.3, PAINTED, 0.9); });
      for (const k of [-1, 1]) s.plate([[0.1, y0 - 1.1], [0.16, y0 - 1.1], [1.5, y0], [0.1, y0]].map(([u, v]) => [u * k, v] as const), 0.05, PAINTED);
    });
    return;
  }
  const [[ax, az], [bx, bz]] = feet, along = Math.abs(bx - ax) > Math.abs(bz - az), long = Math.abs(along ? bx - ax : bz - az) / 2;
  s.put([(ax + bx) / 2, 0, (az + bz) / 2], [0, along ? 0 : 90, 0], 1, () => {
    for (const z of [-0.18, 0.18]) girder(s, -long - 0.28, long + 0.28, z, y0, UNDER, 0.32, PAINTED, 1.25);
    // Knees, cut round.
    for (const k of [-1, 1]) for (const z of [-0.18, 0.18]) s.put([k * (long - 0.2), y0, z], SAME, 1, () => {
      const arc = Array.from({ length: 9 }, (_, i): [number, number] => { const t = (i / 8) * (Math.PI / 2); return [-k * (1.5 - Math.sin(t) * 1.42), -(1.5 - Math.cos(t) * 1.42)]; });
      s.plate([[0, 0], ...arc.map(([u, v]) => [u, v] as const)], 0.03, PAINTED);
    });
  });
}

/** The platform, from one end of its landings to the other, in the space of its side. */
function platform(s: Shape, name: number): void {
  const { half, near, far } = PLATFORM, y = FLOOR, g = s.rng, end = LANDING.to;
  // What carries it: three beams under a slab.
  for (const z of [-2.2, -4.35]) girder(s, -end, end, z, y - 1.1, y - 0.35, 0.24, PAINTED, 1.55);
  for (let x = -end + 0.4; x < end; x += 2.9) s.box(x - 0.06, y - 0.62, -far, x + 0.06, y - 0.35, -near - 0.05, SHADE, 0.006);
  s.box(-end, y - 0.35, -far, end, y - 0.012, -near, STONE, 0.02);
  // The floor: slabs, each a little different, a white edge, and a strip that feet can read.
  const n = 44;
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const [a, b] = [lerp(-end, end, i / n), lerp(-end, end, (i + 1) / n)], [c, d] = k ? [-far, -3.35] : [-3.35, -2.42];
    s.box(a + 0.005, y - 0.03, c + 0.005, b - 0.005, y, d - 0.005, { mat: 'concrete', color: blend(0x6f6e69, 0x8d8a82, g.next()) }, 0.004);
  }
  s.box(-end, y - 0.05, -2.02, end, y, -near, PALE, 0.012);
  s.box(-end, y - 0.03, -2.42, end, y + 0.004, -2.02, { mat: 'paint', color: 0xb8921c }, 0.004);
  for (let x = -end + 0.06; x < end; x += 0.15) for (let k = 0; k < 3; k++) s.box(x - 0.028, y, -2.35 + k * 0.13, x + 0.028, y + 0.011, -2.294 + k * 0.13, YELLOW, 0);
  // The roof, its posts and arms, the tubes under it, and a line of light along its edge.
  const { y: roof } = CANOPY, [e0, e1] = [-half + 1, half - 1];
  s.grid(68, 1, (u, v) => [lerp(e0, e1, u), roof + 0.1 + 0.02 * (Math.round(u * 68) % 2) + 0.05 * (1 - v), lerp(-CANOPY.near, -CANOPY.far, v)], { mat: 'sheet', color: 0x4a5250 }, () => [0, -9, 0]);
  s.box(e0, roof + 0.03, -CANOPY.far + 0.02, e1, roof + 0.09, -CANOPY.near - 0.02, { mat: 'boards', color: 0x8a8272 }, 0.01);
  for (const z of [-CANOPY.near, -CANOPY.far]) s.box(e0 - 0.03, roof - 0.14, z - 0.03, e1 + 0.03, roof + 0.16, z + 0.03, PAINTED, 0.012);
  s.box(e0, roof - 0.05, -CANOPY.near + 0.03, e1, roof - 0.02, -CANOPY.near + 0.05, glow(name ? 0x35c8ff : 0xff5a2a), 0.005);
  for (const x of POSTS) {
    s.box(x - 0.075, y, -far + 0.1, x + 0.075, roof, -far + 0.25, PAINTED, 0.02);
    s.box(x - 0.11, y, -far + 0.06, x + 0.11, y + 0.3, -far + 0.29, DARK, 0.015);
    s.tube(curve([[x, y + 2.1, -far + 0.18], [x, y + 2.72, -far + 0.6], [x, roof - 0.03, -far + 1.5]], 5), 0.035, PAINTED, 7);
    s.box(x - 0.05, roof - 0.13, -CANOPY.far + 0.05, x + 0.05, roof + 0.02, -CANOPY.near - 0.04, PAINTED, 0.01);
  }
  for (let x = e0 + 0.9; x < e1 - 1; x += 2) for (const z of [-2.7, -3.7]) {
    s.box(x, roof - 0.1, z - 0.075, x + 1.25, roof - 0.045, z + 0.075, PALE, 0.01);
    s.tube([[x + 0.03, roof - 0.12, z], [x + 1.22, roof - 0.12, z]], 0.018, glow(0xe8f2ff), 6);
  }
  // Plates against the wind, in frames, with what people left on them, and wires over them.
  for (let x = -half; x < half - 0.1; x += 1.5) {
    s.box(x - 0.025, y, -far - 0.06, x + 0.025, y + 2.3, -far - 0.01, PAINTED, 0.006);
    s.box(x + 0.03, y + 0.18, -far - 0.045, x + 1.47, y + 1.02, -far - 0.03, { mat: 'machine', color: 0x46564f }, 0);
    for (const h of [1.36, 1.66, 1.96]) s.tube([[x, y + h, -far - 0.035], [x + 1.5, y + h, -far - 0.035]], 0.009, DARK, 5);
  }
  for (const h of [0.14, 1.05, 2.26]) s.box(-half, y + h - 0.02, -far - 0.065, half, y + h + 0.02, -far - 0.005, PAINTED, 0.006);
  for (let k = 0; k < 9; k++) {
    const x = g.range(-half + 1, half - 2), w = g.range(0.2, 0.42), h = w * 1.4, b = y + g.range(0.22, 0.36);
    s.grid(1, 1, (u, v) => [x + u * w, b + v * h, -far - 0.022], { mat: 'paper', color: [0xd8d2c0, 0xc9b27a, 0xa8b8b4, 0xc88a72][k % 4] }, () => [0, 0, -99]);
  }
  for (const x of [-half, half]) s.box(x - 0.03, y, -far - 0.06, x + 0.03, y + 2.3, -far, PAINTED, 0.006);
  for (const k of [-1, 1]) s.put(SAME, SAME, [1, 1, 1], () => landing(s, k));
  for (const [file, a, o, up, turn] of ON_PLATFORM) s.put([a, y + up, -o], [0, turn, 0], 1, () => s.thing(file));
  // What the boards hang from.
  for (const [file, a, o, up] of ON_PLATFORM) if (file === 'nextboard') for (const z of [-0.7, 0.7]) s.tube([[a, y + up + 0.45, -o + z], [a, roof - 0.05, -o + z]], 0.018, DARK, 6);
  // Lamps under it for the street: see `railLamps`.
  for (const x of [-17, -6, 6, 17]) {
    s.tube([[x, y - 0.4, -3.3], [x, 7.02, -3.3]], 0.025, DARK, 6);
    s.box(x - 0.12, 6.9, -3.58, x + 0.12, 7.03, -3.02, DARK, 0.03);
  }
}

/** A railing along a line: posts, three bars and a rail for the hand. */
function railing(s: Shape, line: readonly V3[], every = 1.1): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(long / every));
    const on = (t: number, up: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + up, lerp(a[2], b[2], t)];
    for (let k = 0; k <= n; k++) s.tube([on(k / n, 0), on(k / n, 1.03)], 0.02, PAINTED, 6);
    for (const up of [0.25, 0.5, 0.75]) s.tube([on(0, up), on(1, up)], 0.011, PAINTED, 5);
    s.tube([on(0, 1.05), on(1, 1.05)], 0.026, STEEL, 8);
  }
}

/** The end of a platform and its stairs. `k` is which end. */
function landing(s: Shape, k: number): void {
  const y = FLOOR, { half, far } = PLATFORM, { to } = LANDING;
  const X = (a: number, b: number): [number, number] => [Math.min(k * a, k * b), Math.max(k * a, k * b)];
  const [x0, x1] = X(half, to);
  s.box(x0, y - 0.35, -LANDING.far, x1, y, -far, { mat: 'concrete', color: 0x7f7d77 }, 0.02);
  for (const x of [half + 0.3, to - 0.2]) s.put([k * x, 0, 0], [0, 90, 0], 1, () => girder(s, far, LANDING.far, 0, y - 0.95, y - 0.35, 0.22, PAINTED, 1.3));
  // Two thin feet, since nobody trusts an arm that long.
  for (const x of [half + 0.3]) s.box(k * x - 0.1, 0, -LANDING.far + 0.1, k * x + 0.1, y - 0.95, -LANDING.far + 0.3, PAINTED, 0.02);
  railing(s, [[k * to, y, -PLATFORM.near - 0.1], [k * to, y, -STEPS.near + 0.03]]);
  railing(s, [[k * half, y, -far - 0.1], [k * half, y, -LANDING.far], [k * to, y, -LANDING.far]]);
  // Stairs: two strings, treads with a yellow nose, and a railing on both sides.
  const n = 41, run = STEPS.to - to;
  for (const z of [-STEPS.near - 0.04, -STEPS.far + 0.04]) {
    s.put([0, 0, z], SAME, 1, () => s.plate([[k * to, y], [k * to, y - 0.55], [k * (STEPS.to - 0.55), 0], [k * (STEPS.to + 0.2), 0], [k * (to + 0.3), y + 0.02]].map(([a, b]) => [a, b] as const), 0.05, PAINTED));
    railing(s, [[k * to, y, z], [k * STEPS.to, 0.1, z]], 1.25);
  }
  for (let i = 0; i < n; i++) {
    const top = (FLOOR * (i + 1)) / n, at = STEPS.to - (i + 1) * (run / n);
    const [a, b] = X(at, at + run / n + 0.03);
    s.box(a, top - 0.045, -STEPS.far + 0.07, b, top, -STEPS.near - 0.07, { mat: 'steel', color: i % 7 === 3 ? 0x5a5d60 : 0x6a6d70 }, 0.008);
    const [c, d] = X(at + run / n - 0.03, at + run / n + 0.032);
    s.box(c, top - 0.05, -STEPS.far + 0.07, d, top + 0.003, -STEPS.near - 0.07, YELLOW, 0.006);
    const [e, f] = X(at - 0.004, at + 0.004);
    s.box(e, top, -STEPS.far + 0.07, f, top + 0.16, -STEPS.near - 0.07, DARK, 0);
  }
  // A gate of light over its foot, so that one finds it from across the street.
  const gate = k * (STEPS.to + 0.35);
  for (const z of [-STEPS.near + 0.02, -STEPS.far - 0.02]) s.box(gate - 0.07, 0, z - 0.07, gate + 0.07, 2.75, z + 0.07, PAINTED, 0.02);
  s.box(gate - 0.09, 2.62, -STEPS.far - 0.08, gate + 0.09, 2.78, -STEPS.near + 0.08, PAINTED, 0.02);
}

/** What one builds at a time: how far off it is when it's wanted, and the shape. */
export interface Stretch { at: readonly [x: number, z: number]; r: number; shape: () => Shape }
export function railStretches(): Stretch[] {
  const out: Stretch[] = [];
  const turned = (i: number, x: number, z: number): [number, number] => { const [c, d] = [[1, 0], [0, 1], [-1, 0], [0, -1]][i]; return [x * c - z * d, x * d + z * c]; };
  const end = RING - BEND;
  for (let i = 0; i < 4; i++) {
    const station = STATIONS.findIndex((t) => t.side === i);
    for (let k = -2; k <= 2; k++) {
      const [x0, x1] = k === 0 ? [-LANDING.to, LANDING.to] : k < 0 ? [lerp(-end, -LANDING.to, (k + 2) / 2), lerp(-end, -LANDING.to, (k + 3) / 2)] : [lerp(LANDING.to, end, (k - 1) / 2), lerp(LANDING.to, end, k / 2)];
      out.push({ at: turned(i, (x0 + x1) / 2, -RING), r: (x1 - x0) / 2 + 6, shape: () => { const s = new Shape(`rail ${i} ${k}`); side(s, i, () => straight(s, x0, x1, station < 0 || k !== 0)); return s; } });
    }
    out.push({ at: turned(i, end + BEND * 0.64, -RING + BEND * 0.36), r: 28, shape: () => { const s = new Shape(`rail bend ${i}`); side(s, i, () => bend(s)); return s; } });
    if (station >= 0) out.push({ at: turned(i, 0, -RING), r: 42, shape: () => { const s = new Shape(`station ${i}`); side(s, i, () => platform(s, station)); return s; } });
  }
  for (const l of LEGS) out.push({ at: l.at, r: 10, shape: () => { const s = new Shape(`leg ${l.at.join(' ')}`); leg(s, l); return s; } });
  return out;
}

/** What of a car isn't in a file: its floor, its roof with the machines on it, and what hangs under it. In the car's own space, its floor at 0. */
export function carShape(car: number): Shape {
  const s = new Shape(`car ${car}`), { long: l, wide: w, high: h } = CAR, cab = car === 0 ? -1 : 1;
  s.box(-l + 0.06, -0.02, -w + 0.12, l - 0.06, 0.004, w - 0.12, { mat: 'rubber', color: 0x3c4240 }, 0);
  s.box(-l + 0.02, -0.34, -w + 0.06, l - 0.02, -0.03, w - 0.06, DARK, 0.01);
  // The roof is curved, with ribs that welding left, and two cooling machines.
  s.grid(8, 1, (u, v) => { const k = u * 2 - 1; return [lerp(-l, l, v), h + 0.2 + 0.12 * (1 - k * k), k * (w - 0.03)]; }, { mat: 'metal', color: 0x8b8d8c }, () => [0, 0, 0]);
  for (let x = -l + 0.7; x < l; x += 1.06) s.grid(8, 1, (u, v) => { const k = u * 2 - 1; return [x + (v - 0.5) * 0.07, h + 0.212 + 0.12 * (1 - k * k), k * (w - 0.05)]; }, STEEL, () => [x, 0, 0]);
  for (const x of [-3.6, 3.6]) {
    s.box(x - 1.25, h + 0.26, -0.62, x + 1.25, h + 0.52, 0.62, { mat: 'machine', color: 0x8a8c88 }, 0.05);
    for (const d of [-0.6, 0.6]) {
      s.put([x + d, h + 0.52, 0], SAME, 1, () => { s.lathe([[0.4, 0], [0.4, 0.03], [0.36, 0.03], [0.36, 0]], DARK, { round: 24 }); s.lathe([[0.36, 0.004], [0.01, 0.004]], BLACK, { round: 24, up: true }); });
      for (let q = -3; q <= 3; q++) s.box(x + d - Math.sqrt(0.14 - (q * 0.1) ** 2), h + 0.535, q * 0.1 - 0.008, x + d + Math.sqrt(0.14 - (q * 0.1) ** 2), h + 0.545, q * 0.1 + 0.008, STEEL, 0);
    }
    for (let q = 0; q < 9; q++) for (const z of [-0.625, 0.61]) s.box(x - 1.1 + q * 0.25, h + 0.31, z, x - 0.95 + q * 0.25, h + 0.46, z + 0.015, BLACK, 0);
  }
  for (const [z, r] of [[-0.95, 0.03], [-1.03, 0.022]]) s.tube([[-l + 0.4, h + 0.28, z], [l - 0.4, h + 0.28, z]], r, RUBBER, 6);
  s.tube([[cab * (l - 0.7), h + 0.3, 0.4], [cab * (l - 0.85), h + 0.72, 0.4]], 0.014, BLACK, 6);
  // Two bogies, each with four wheels, springs and the shoe that takes the current.
  for (const x of [-6, 6]) s.put([x, 0, 0], SAME, 1, () => {
    for (const d of [-0.95, 0.95]) {
      for (const z of [-0.72, 0.72]) s.put([d, -0.97 + 0.39, z], [90, 0, 0], 1, () => s.lathe([[0.01, -0.055], [0.3, -0.055], [0.33, -0.03], [0.42, -0.03], [0.42, -0.01], [0.39, 0.055], [0.3, 0.055], [0.27, 0.03], [0.01, 0.03]], STEEL, { round: 26 }));
      s.tube([[d, -0.58, -1.02], [d, -0.58, 1.02]], 0.06, DARK, 8);
      for (const z of [-1, 1]) { s.box(d - 0.13, -0.7, z - 0.09, d + 0.13, -0.46, z + 0.09, DARK, 0.03); s.put([d + (d > 0 ? -0.3 : 0.3), -0.5, z], SAME, 1, () => s.tube(Array.from({ length: 37 }, (_, i): V3 => { const a = (i / 36) * Math.PI * 8; return [Math.cos(a) * 0.07, (i / 36) * 0.2, Math.sin(a) * 0.07]; }), 0.014, STEEL, 5)); }
    }
    for (const z of [-1, 1]) s.box(-1.3, -0.5, z - 0.05, 1.3, -0.38, z + 0.05, DARK, 0.03);
    s.box(-0.3, -0.55, -1, 0.3, -0.36, 1, DARK, 0.03);
    s.box(-0.14, -0.74, -1.46, 0.14, -0.68, -1.06, RUBBER, 0.01);
  });
  // Boxes between them that hum.
  for (const [x, a, d, c] of [[-2.9, 0.9, 0.5, 0x3a3d3e], [-1.1, 0.6, 0.42, 0x4a4d4c], [0.8, 0.9, 0.46, 0x343738], [2.9, 0.7, 0.5, 0x45423c]]) for (const z of [-1, 1]) {
    s.box(x - a, -0.34 - d, z > 0 ? 0.42 : -1.24, x + a, -0.34, z > 0 ? 1.24 : -0.42, { mat: 'machine', color: c }, 0.03);
    for (let q = 0; q < 5; q++) s.box(x - a * 0.7 + q * a * 0.3, -0.42 - d * 0.6, z > 0 ? 1.24 : -1.25, x - a * 0.7 + q * a * 0.3 + a * 0.16, -0.44, z > 0 ? 1.25 : -1.24, BLACK, 0);
  }
  // Rubber folds between the cars, and a plate under them.
  const g = -cab;
  s.box(Math.min(g * l, g * (l + 0.32)), -0.05, -0.5, Math.max(g * l, g * (l + 0.32)), 0.006, 0.5, STEEL, 0.006);
  for (let q = 0; q < 4; q++) {
    const x = g * (l + 0.04 + q * 0.085), r = q % 2 ? 0.05 : 0;
    for (const z of [-1, 1]) s.box(x - 0.035, -0.05, Math.min(z * (0.56 - r), z * (1.24 + r)), x + 0.035, 2.22 + r, Math.max(z * (0.56 - r), z * (1.24 + r)), RUBBER, 0.02);
    s.box(x - 0.035, 2.04 - r, -1.24 - r, x + 0.035, 2.26 + r, 1.24 + r, RUBBER, 0.02);
  }
  // At the cab: lamps, and the steps somebody climbs at four in the morning.
  for (const z of [-0.98, 0.98]) s.box(cab * (l + 0.5) - 0.04, -0.42, z - 0.11, cab * (l + 0.5) + 0.04, -0.3, z + 0.11, DARK, 0.02);
  s.box(Math.min(cab * (l + 0.1), cab * (l + 0.55)), -0.75, -0.9, Math.max(cab * (l + 0.1), cab * (l + 0.55)), -0.6, 0.9, { mat: 'paint', color: ORANGE }, 0.03);
  return s;
}
