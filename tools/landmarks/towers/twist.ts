import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasBench, hasCar, hasPot, hasTree, rail, ring } from '../things.ts';

/** After Leeza SOHO in Beijing, with the turn of Shanghai Tower: two halves that wind around an empty middle as high as the building. */
const HALL = 14, FLOOR = 4.2, N = 42, TOP = HALL + N * FLOOR;
const COOL = 0xe6f0ff;
const turn = (y: number): number => -0.32 + (Math.max(0, y) / TOP) * 1.25;
const size = (y: number): number => 1 - 0.16 * Math.max(0, y / TOP) ** 2.2 + 0.03 * Math.sin((y / TOP) * Math.PI);
const gap = (y: number): number => 8.6 - 2.6 * Math.sin(Math.min(1, y / TOP) * Math.PI) + 0.6 * Math.sin(y / 21);
/** The outer skin at angle a. */
const skin = (a: number, y: number): P2 => {
  const [s, c] = [Math.sin(a), Math.cos(a)], r = size(y) / (Math.abs(s / 27) ** 2.9 + Math.abs(c / 29.5) ** 2.9) ** (1 / 2.9);
  return [s * r, c * r];
};
/** How far along the cut and how far from it. */
const cut = (p: P2, y: number): [number, number] => { const t = turn(y); return [p[0] * Math.sin(t) + p[1] * Math.cos(t), p[0] * Math.cos(t) - p[1] * Math.sin(t)]; };
/** Where the skin meets the edge of half `s` (1 or -1), on the side `end` of the cut. */
function meet(y: number, s: number, end: number): number {
  const at = turn(y) + (end > 0 ? 0 : Math.PI);
  let [lo, hi] = [0, Math.PI / 2];
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (Math.abs(cut(skin(at + s * end * mid, y), y)[1]) > gap(y)) hi = mid; else lo = mid; }
  return at + s * end * lo;
}
/** Half a floor: its outer curve, and the edge along the gap, each from the same end. */
function half(y: number, s: number, grow = 0): { outer: P2[]; inner: P2[] } {
  const a = meet(y, s, 1), b0 = meet(y, s, -1);
  let b = b0; while (s > 0 ? b < a : b > a) b += s * Math.PI * 2; while (Math.abs(b - a) > Math.PI * 2) b -= s * Math.PI * 2;
  const many = 26;
  const outer = Array.from({ length: many + 1 }, (_, i): P2 => { const p = skin(a + ((b - a) * i) / many, y), l = Math.hypot(...p); return [p[0] * (1 + grow / l), p[1] * (1 + grow / l)]; });
  const [p, q] = [outer[0], outer[many]];
  const t = turn(y), side: P2 = [Math.cos(t) * s, -Math.sin(t) * s];
  // The edge swells a little toward the middle.
  const inner = Array.from({ length: 17 }, (_, i): P2 => { const k = i / 16, w = -1.5 * Math.sin(k * Math.PI) ** 2 - grow; return [p[0] + (q[0] - p[0]) * k + side[0] * -w * -1, p[1] + (q[1] - p[1]) * k + side[1] * -w * -1]; });
  return { outer, inner };
}
const at = (p: P2, y: number): P3 => [p[0], y, p[1]];

export function build(m: Mason): void {
  m.pen.dirt = 0.12;
  hasTree(m, 'tree', 7, 61, 0.15, 3000, 90);
  hasBench(m, 'bench', 2.2, COOL);
  hasPot(m, 'pot', 14, 1.6, 0xb8bcc0);
  hasCar(m, 'car', COOL);
  halves(m);
  middle(m);
  bridges(m);
  hall(m);
  top(m);
  plaza(m);
}

/** A glass quad that looks away from `from`. */
function window(m: Mason, a: P2, b: P2, a1: P2, b1: P2, y: number, y1: number, away: P2, seed: number, awake: number): void {
  const nx = -(b[1] - a[1]), nz = b[0] - a[0], out = nx * ((a[0] + b[0]) / 2 - away[0]) + nz * ((a[1] + b[1]) / 2 - away[1]);
  const front = { bay: 1.5, floor: FLOOR, kind: 0 as const, seed, awake, far: 1 as const, wall: 0x59646c, post: 0.035, slab: 0.06, deep: 8 };
  const wide = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
  if (out > 0) m.glass(at(a, y), at(b, y), at(b1, y1), at(a1, y1), front, 0, y / FLOOR, wide);
  else m.glass(at(b, y), at(a, y), at(a1, y1), at(b1, y1), front, 0, y / FLOOR, wide);
}

function halves(m: Mason): void {
  const rnd = dice(5);
  for (const s of [1, -1]) {
    const t = turn(40), deep: P2 = [Math.cos(t) * s * 15, -Math.sin(t) * s * 15];
    for (let f = 0; f < N; f++) {
      const y = HALL + f * FLOOR, y1 = y + FLOOR, [a, b] = [half(y, s), half(y1, s)];
      for (let i = 0; i < 26; i += 1) window(m, a.outer[i], a.outer[i + 1], b.outer[i], b.outer[i + 1], y, y1, deep, 800 + s, 0.42);
      for (let i = 0; i < 16; i += 1) window(m, a.inner[i], a.inner[i + 1], b.inner[i], b.inner[i + 1], y, y1, deep, 810 + s, 0.62);
    }
    m.section('bands', 1e9, 2.2, () => {
      for (let f = 0; f <= N; f++) {
        const y = HALL + f * FLOOR, h = half(y, s, 0.14), line = (p: readonly P2[], flip: boolean): P2[] => (flip ? p.toReversed() : [...p]);
        // Each floor's edge: bright steel outside, a line of light along the gap.
        m.use('steel', 0xa9b2b8, { dirt: 0.12 });
        m.wall(line(h.outer, s > 0), y - 0.42, y + 0.06, false, false, true).wall(line(h.outer, s < 0), y - 0.42, y + 0.06, false, false, true);
        m.use('paint', 0xdfe4e8, { dirt: 0.04 }).wall(line(h.inner, s < 0), y - 0.5, y + 0.1, false, false, true).wall(line(h.inner, s > 0), y - 0.5, y + 0.1, false, false, true);
        m.light(COOL, f % 7 ? 2.6 : 4, 4);
        const l = half(y, s, 0.17); for (const flip of [false, true]) m.wall(line(l.inner, flip), y - 0.5, y - 0.4, false, false, true);
      }
      // What holds the skin: long ribs that follow the turn.
      m.use('steel', 0x7d868c, { dirt: 0.15 });
      for (let i = 0; i <= 26; i += 2) m.tube(Array.from({ length: N + 1 }, (_, f): P3 => at(half(HALL + f * FLOOR, s, 0.16).outer[i], HALL + f * FLOOR)), i % 26 ? 0.07 : 0.24, 6);
    });
    m.section('belly', 400, 1, () => {
      const h = half(HALL, s), line = [...h.outer, ...h.inner.slice(1, -1).toReversed()];
      const flat = s > 0 ? line : line.toReversed();
      m.use('paint', 0xd4d8da, { dirt: 0.03 }).plate(flat, HALL - 0.5, [], false).plate(line.toReversed(), HALL - 0.5, [], false);
      m.use('paving', 0x70757a, { kind: 'wet', dirt: 0.2 });
    });
    // Lifts of glass that climb along the edge, turning with it.
    for (const k of [5, 11]) m.movers.push({ part: 'car', path: Array.from({ length: 15 }, (_, i): P3 => { const y = HALL + (i * (TOP - HALL - 6)) / 14, h = half(y, s, 1.7); return at(h.inner[k], y); }), seconds: 64 + k * 3 + s * 4, phase: rnd(), turn: 0 });
    m.section('rails', 500, 2.5, () => { m.use('steel', 0xc4cace, { dirt: 0.05 }); for (const k of [5, 11]) for (const o of [-0.5, 0.5]) m.tube(Array.from({ length: N + 1 }, (_, f): P3 => { const y = HALL + f * FLOOR, h = half(y, s, 0.4); const [p, q] = [h.inner[k], h.inner[k + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) / l) * o, y, p[1] + ((q[1] - p[1]) / l) * o]; }), 0.06, 6); });
  }
}

/** The glass that closes the gap to the outside, its net of steel, and a cloud of leaves of glass that falls through it all. */
function middle(m: Mason): void {
  for (const end of [1, -1]) {
    const line = (y: number): P2[] => {
      const a = meet(y, 1, end); let b = meet(y, -1, end);
      while (b - a > Math.PI) b -= Math.PI * 2; while (a - b > Math.PI) b += Math.PI * 2;
      return Array.from({ length: 7 }, (_, i): P2 => skin(a + ((b - a) * i) / 6, y));
    };
    const rows = Array.from({ length: N + 1 }, (_, f) => line(HALL + f * FLOOR));
    for (let f = 0; f < N; f++) for (let i = 0; i < 6; i++) { const y = HALL + f * FLOOR; m.pane(at(rows[f][i], y), at(rows[f][i + 1], y), at(rows[f + 1][i + 1], y + FLOOR), at(rows[f + 1][i], y + FLOOR)); }
    m.section('net', 1e9, 2.4, () => {
      m.use('steel', 0x8b949a, { dirt: 0.1 });
      for (let f = 0; f <= N; f++) m.tube(rows[f].map((p) => at(p, HALL + f * FLOOR)), f % 7 ? 0.055 : 0.16, 6, 0, false);
      for (let f = 0; f < N; f++) for (let i = 0; i < 6; i += 2) { const y = HALL + f * FLOOR, k = f % 2; m.tube([at(rows[f][i + k], y), at(rows[f + 1][i + 1 + k > 6 ? 5 : i + 1 - k + (k ? 0 : 0)], y + FLOOR)], 0.05, 6, 0, false); }
    });
  }
  // A leaf is as long as a forearm and a hand, thin, and takes its color from the copy.
  const leaf = (across: number, along: number) => (): void => {
    m.use('steel', 0xffffff, { dirt: 0, rough: 0.5 }).sheet(across, along, (s, t) => { const w = Math.sin(t * Math.PI) ** 0.7 * 0.15; return [(s - 0.5) * 2 * w, 0.12 * Math.sin(t * 3.1) - 0.08 * (2 * s - 1) ** 2, (t - 0.5) * 0.78]; }, true);
    m.light(0xffe2b8, 3, 3).box(-0.008, -0.022, -0.3, 0.008, -0.01, 0.3, 0);
  };
  m.part('leaf', 260, leaf(4, 7), leaf(2, 4));
  // They hang on wires and wind once around the middle every eleven meters: gold over the pool, silver under the roof.
  const rnd = dice(44), WIRES = 40, LEAVES = 1000;
  const wires = Array.from({ length: WIRES }, (_, i) => ({ a: (i * 2.39996) % 6.28319, r: 0.9 + 2.7 * Math.sqrt((i + 0.5) / WIRES) }));
  const LOW = [0xd9, 0xa4, 0x58], HIGH = [0x86, 0x9c, 0xb4];
  for (let i = 0; i < LEAVES; i++) {
    const k = i / LEAVES, y = 9 + k ** 1.1 * (TOP - 30), a = (y * 0.57 + (i % 3) * 2.0944 + (rnd() - 0.5) * 1.1) % 6.28319;
    if (BRIDGES.some((f) => { const d = y - HALL - f * FLOOR; return d > -2 && d < 4.5; })) continue;
    const away = (w: { a: number }): number => Math.abs(((w.a - a + 9.42478) % 6.28319) - 3.14159), near = wires.filter((w) => away(w) < 0.45), w = near[Math.floor(rnd() * near.length)] ?? wires[0];
    const size = (0.75 + 0.5 * rnd()) * Math.min(1, 0.55 + Math.min(k, 1 - k) * 6), tone = Math.min(1, Math.max(0, k * 1.15 + (rnd() - 0.5) * 0.3)), dim = 0.8 + 0.2 * rnd();
    const color = LOW.reduce((c, v, n) => (c << 8) | Math.round((v + (HIGH[n] - v) * tone) * dim), 0);
    m.copy('leaf', Math.sin(w.a) * w.r, y, Math.cos(w.a) * w.r, (w.a * 180) / Math.PI + 90 + (rnd() - 0.5) * 70, color, [size, size, size]);
  }
  m.section('wires', 60, 3, () => { m.use('steel', 0x70787c, { dirt: 0 }); for (const { a, r } of wires) m.tube([[Math.sin(a) * r, 8 + r, Math.cos(a) * r], [Math.sin(a) * r, TOP - 2, Math.cos(a) * r]], 0.005, 3, 0, false); });
}

/** Five bridges, each turned a little further than the one below. */
const BRIDGES = [6, 13, 20, 27, 34];
function bridges(m: Mason): void {
  for (const f of BRIDGES) {
    const y = HALL + f * FLOOR, [a, b] = [half(y, 1), half(y, -1)];
    const mid = (h: { inner: P2[] }): P2 => h.inner[8], p = mid(a), q = mid(b);
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]), deg = (Math.atan2(-(q[1] - p[1]), q[0] - p[0]) * 180) / Math.PI;
    m.put(p[0], y, p[1], deg, () => {
      const W = 2.3, line = (s: number): P2[] => Array.from({ length: 13 }, (_, i): P2 => [(i / 12) * long, s * (W - 0.8 * Math.sin((i / 12) * Math.PI))]);
      m.section('bridges', 1e9, 0.9, () => {
        const shape = [...line(1), ...line(-1).toReversed()];
        // Boards between two curbs of dark stone, each with a line of light in it, so that it reads as a bridge from far above too.
        m.use('parquet', 0x9a6c44, { dirt: 0.03 }).plate(shape, 0.02);
        const strip = (from: number, to: number, y: number): void => { for (const s of [1, -1]) m.plate([...line(s).map(([x, z]): P2 => [x, z - s * from]), ...line(s).map(([x, z]): P2 => [x, z - s * to]).toReversed()], y); };
        m.use('granite', 0x24282c, { dirt: 0.02 }); strip(0, 0.42, 0.035);
        m.light(0xffdcae, 3, 4); strip(0.3, 0.36, 0.045);
        m.use('steel', 0xc8a468, { dirt: 0, rough: 0.6 }); for (let i = 1; i < 6; i++) m.plate(rect((i / 6) * long - 0.03, -W + 1.3, (i / 6) * long + 0.03, W - 1.3), 0.03);
        m.use('paint', 0xe4e8ea, { dirt: 0.03 }).plate(shape, -0.55, [], false).wall(line(1), -0.55, 0.06, false, false, true).wall(line(-1).toReversed(), -0.55, 0.06, false, false, true).wall(line(1).toReversed(), -0.55, 0.06, false, false, true).wall(line(-1), -0.55, 0.06, false, false, true);
        m.light(COOL, 3, 3); for (const s of [1, -1]) { const l = line(s).map(([x, z]): P2 => [x, z + s * 0.03]); m.wall(l, -0.5, -0.38, false, false, true).wall(l.toReversed(), -0.5, -0.38, false, false, true); }
        m.light(0xfff0dc, 4, 5); for (let i = 1; i < 6; i++) m.box((i / 6) * long - 0.6, -0.58, -0.04, (i / 6) * long + 0.6, -0.55, 0.04, 0, 'Y');
      });
      for (const s of [-1, 1]) m.copy('pot', long * (0.5 + s * 0.3), 0.03, s * 0.75, s * 70, 0x4c7040, [0.8, 0.8, 0.8]);
      m.section('balustrades', 160, 0.8, () => { for (const s of [1, -1]) rail(m, line(s).filter((_, i) => i % 2 === 0), 0.02, false, 0, 1.15); });
    });
  }
}

/** The floor of it all: pale stone, a round pool that gives the height back, and two blocks of lifts in ash wood. */
function hall(m: Mason): void {
  const rnd = dice(23), low = Array.from({ length: 72 }, (_, i) => skin((i / 72) * Math.PI * 2, 0));
  m.section('hall', 260, 0.8, () => {
    m.use('terrazzo', 0xb4b6b6, { kind: 'polished', dirt: 0.02, rough: 0.8 }).plate(low, 0.03, [circle(6.2, 56, 0, -2)]);
    // The pool: water at the floor's height, a black lip, stones to cross it.
    m.use('granite', 0x1c1e20, { dirt: 0 }); ring(m, 6.2, 6.75, 0.1, 0, -2, 72); m.wall(circle(6.75, 72, 0, -2), 0, 0.1, false, true, true).wall(circle(6.2, 72, 0, -2), -0.5, 0.1, true, true, true);
    m.light(COOL, 3.2, 4).wall(circle(6.18, 72, 0, -2), -0.02, 0.02, true, true, true);
    for (let i = 0; i < 7; i++) m.use('granite', 0x8c9092, { dirt: 0 }).slab(circle(0.62, 28, Math.sin(i * 0.5) * 1.1, -7.2 + i * 1.75), -0.3, 0.1);
  });
  m.section('hall', 260, 0.6, () => m.use('concrete', 0x40464a, { kind: 'water', dirt: 0 }).plate(circle(6.2, 72, 0, -2), -0.02));
  // Clear walls of the hall, twelve meters high, on slim fins.
  for (let i = 0; i < 72; i++) {
    const [p, q] = [low[i], low[(i + 1) % 72]], [p1, q1] = [skin((i / 72) * Math.PI * 2, HALL), skin(((i + 1) / 72) * Math.PI * 2, HALL)];
    const door = [0, 1, 35, 36, 71].includes(i);
    const k = door ? 3.2 : 0.06, mix = (u: P2, v: P2, t: number): P2 => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
    m.pane(at(mix(p, p1, k / HALL), k), at(mix(q, q1, k / HALL), k), at(mix(q, q1, 0.5), HALL / 2), at(mix(p, p1, 0.5), HALL / 2)).pane(at(mix(p, p1, 0.5), HALL / 2), at(mix(q, q1, 0.5), HALL / 2), at(q1, HALL - 0.4), at(p1, HALL - 0.4));
    m.section('fins', 500, 1, () => { const l = Math.hypot(...p); m.use('steel', 0xaab2b8, { dirt: 0.08 }).beam([p[0] * (1 - 0.25 / l), 0, p[1] * (1 - 0.25 / l)], [p1[0] * (1 - 0.25 / l), HALL, p1[1] * (1 - 0.25 / l)], 0.05, 0.34, 0, 0.004); for (const y of [3.2, HALL / 2]) { const [u, v] = [mix(p, p1, y / HALL), mix(q, q1, y / HALL)]; m.beam(at(u, y), at(v, y), 0.06, 0.08, 0, 0); } });
  }
  const t = turn(HALL);
  m.part('spot', 200, () => { m.use('steel', 0xd0d4d8, { dirt: 0 }).lathe([[0.16, 0], [0.19, 0], [0.19, 0.03]], 0, -0.03, 0, 20); m.light(0xfff2e2, 12, 62).quad([-0.11, -0.01, -0.11], [0.11, -0.01, -0.11], [0.11, -0.01, 0.11], [-0.11, -0.01, 0.11]); }, 'same');
  for (const s of [1, -1]) m.put(Math.cos(t) * s * 17, 0, -Math.sin(t) * s * 17, (t * 180) / Math.PI + (s > 0 ? -90 : 90), () => {
    // Here -z looks back at the outer wall and +z at the pool.
    m.section('hall', 260, 0.6, () => {
      m.use('veneer', 0xc8a884, { dirt: 0, rough: 0.8 }).box(-9, 0, -4, 9, HALL - 0.5, 4, 0.04, 'yY');
      for (let x = -8.9; x < 9; x += 0.36) m.box(x - 0.05, 3.1, 4, x + 0.05, HALL - 0.5, 4.14, 0, 'zyY');
      m.light(COOL, 3, 7).box(-9.02, 0.02, 4, 9.02, 0.08, 4.05, 0, 'zy').box(-9, 3, 4.01, 9, 3.05, 4.16, 0, 'z');
      for (let i = 0; i < 4; i++) { const x = -6 + i * 4; m.use('steel', 0x2c3034, { dirt: 0 }).box(x - 0.95, 0, 4, x + 0.95, 2.6, 4.12, 0.01); m.use('steel', 0xd2d8dc, { dirt: 0.02, rough: 0.5 }).box(x - 0.8, 0.02, 4.1, x - 0.01, 2.4, 4.15, 0.004).box(x + 0.01, 0.02, 4.1, x + 0.8, 2.4, 4.15, 0.004); m.light(0x9cc8ff, 3, 3).box(x - 0.1, 2.72, 4.02, x + 0.1, 2.78, 4.08, 0); }
      m.sign('twist-lift', 0, 3.6, 4.2, 0, 3.2);
      // A counter of white stone, shaped like a boat.
      if (s > 0) { const c: P2[] = Array.from({ length: 25 }, (_, i): P2 => { const a = (i / 24) * Math.PI; return [Math.cos(a) * 3.4, 7.2 + Math.sin(a) * 1.1]; }); c.push([-3.1, 6.9], [3.1, 6.9]); m.use('marble', 0xdcdcda, { dirt: 0, rough: 0.7 }).slab(c.toReversed(), 0, 1.08, [], true).slab(c, 0, 1.08, [], true); m.light(COOL, 3, 6).wall(c.slice(0, 25).map(([x, z]): P2 => [x * 1.005, z + 0.01]), 0.06, 0.12, false, false, true).wall(c.slice(0, 25).map(([x, z]): P2 => [x * 1.005, z + 0.01]).toReversed(), 0.06, 0.12, false, false, true); }
    });
    for (let i = 0; i < 6; i++) for (const z of [5.6, 8.2]) m.copy('spot', -7.5 + i * 3, HALL - 0.5, z);
    for (const x of [-10.4, 10.4]) { m.copy('pot', x, 0.03, 3.4, rnd() * 360, 0x4c7040, [1.3, 1.4, 1.3]); m.copy('bench', x * 0.92, 0.03, 8.4, 180); }
    if (s > 0) m.place('clerk', 0.6, 0.03, 6, 0);
  });
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; m.copy('spot', Math.sin(a) * 23.4, HALL - 0.5, Math.cos(a) * 25); }
  // Three trees that live indoors.
  for (const [x, z] of [[-10.5, 14], [9.5, -17], [12.5, 13.4]]) { m.section('hall', 260, 0.5, () => { m.use('marble', 0xd0d2d2, { dirt: 0 }); ring(m, 1.5, 1.8, 0.46, x, z, 40); m.wall(circle(1.8, 40, x, z), 0, 0.46, false, true, true); m.use('pebbles', 0xa0a09c, { dirt: 0 }).plate(circle(1.5, 32, x, z), 0.4); m.light(COOL, 3, 4).wall(circle(1.82, 40, x, z), 0.03, 0.07, false, true, true); }); m.copy('tree', x, 0.4, z, rnd() * 360, 0x58783c, [0.95, 1.05, 0.95]); }
  for (const [who, x, z, d] of [['passer', 3, 9, 200], ['clerk', -5.4, 7.6, 130], ['guard', 1.9, 26.4, 180], ['passer', 8.6, -6.4, -70], ['clerk', -12, -8, 60]] as const) m.place(who, x, 0.03, z, d);
}

/** The crown of it: the skin runs on for eight meters, open to the sky, around a roof of glass. */
function top(m: Mason): void {
  m.section('top', 1e9, 1.6, () => {
    const edge = Array.from({ length: 73 }, (_, i) => (i / 72) * Math.PI * 2);
    for (const s of [1, -1]) { const h = half(TOP, s), line = [...h.outer, ...h.inner.slice(1, -1).toReversed()]; m.use('paving', 0x6c7074, { kind: 'wet', dirt: 0.25 }).plate(line, TOP + 0.1).plate(line.toReversed(), TOP + 0.1); const d: P2 = [Math.cos(turn(TOP)) * s * 13, -Math.sin(turn(TOP)) * s * 13]; m.use('steel', 0x70787e, { dirt: 0.3 }).put(d[0], TOP, d[1], (turn(TOP) * 180) / Math.PI, () => { m.box(-3, 0, -7, 3, 3.4, 7, 0.06, 'y'); for (const z of [-4, 0, 4]) m.use('painted', 0x2c2f32, { dirt: 0.3 }).lathe([[1.2, 0], [1.2, 0.5], [1.1, 0.55], [1.05, 0.3], [0.01, 0.3]], 0, 3.4, z, 24); }); }
    m.use('steel', 0x9aa4aa, { dirt: 0.12 });
    for (let i = 0; i < 72; i++) { const p = skin(edge[i], TOP), q = skin(edge[i] + 0.05, TOP + 8); m.beam(at(p, TOP - 0.3), at(q, TOP + 6 + 3 * Math.sin(edge[i] - 0.4)), 0.09, 0.3, 0, 0); }
    for (const [dy, r] of [[2, 0.07], [4, 0.07]]) m.tube(edge.map((a) => at(skin(a + dy * 0.006, TOP + dy), TOP + dy)), r, 6);
    m.light(COOL, 3, 6).tube(edge.map((a) => at(skin(a, TOP), TOP + 6 + 3 * Math.sin(a - 0.4))), 0.13, 6);
    m.light(0xff2418, 6, 3, 'blink'); for (const a of [0.9, 4]) m.lathe([[0.01, 0.2], [0.2, 0], [0.01, -0.2]], skin(a, TOP)[0], TOP + 6.5 + 3 * Math.sin(a - 0.4), skin(a, TOP)[1], 10);
  });
  m.section('signs', 1e9, 3, () => { const p = skin(0.0, 24); m.sign('twist-name', p[0], HALL + 4, p[1] + 2.2, 0, 9, 1); m.use('steel', 0x6c757b).box(-4.4, HALL + 3.9, p[1] + 1.2, -4.2, HALL + 4.1, p[1] + 2.1, 0).box(4.2, HALL + 3.9, p[1] + 1.2, 4.4, HALL + 4.1, p[1] + 2.1, 0); });
}

function plaza(m: Mason): void {
  const rnd = dice(2), low = Array.from({ length: 72 }, (_, i) => skin((i / 72) * Math.PI * 2, 0));
  m.section('ground', 900, 1.1, () => {
    m.use('paving', 0x8c8e90, { kind: 'wet', dirt: 0.25 }).plate(rect(-46, -53.5, 46, 53.5), 0, [low.toReversed()].map((l) => l.toReversed()));
    // Rings of light in the stone that turn the way the tower does.
    for (let k = 0; k < 10; k++) { const from = k * 0.628; m.light(COOL, 2.6, 3).tube(Array.from({ length: 13 }, (_, i): P3 => { const p = skin(from + i * 0.05, 0), g = 1.06 + i * 0.033; return [p[0] * g, 0.005, p[1] * g]; }), 0.035, 5); }
    for (const [x, z, w, d] of [[-36, 44, 7, 4], [36, 44, 7, 4], [-36, -44, 7, 4], [36, -44, 7, 4]]) { m.use('granite', 0x3c4044, { dirt: 0.15 }).box(x - w, 0, z - d, x + w, 0.45, z + d, 0.05, 'yY'); m.use('soil', 0x4a3c30).plate(rect(x - w + 0.03, z - d + 0.03, x + w - 0.03, z + d - 0.03), 0.4); m.light(COOL, 3, 4).box(x - w - 0.02, 0.03, z - d - 0.02, x + w + 0.02, 0.06, z + d + 0.02, 0, 'yY'); }
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { for (const [dx, dz] of [[-4, 1], [0, -1.4], [4.2, 1.2]]) m.copy('tree', sx * 36 + dx, 0.4, sz * 44 + dz, rnd() * 360, [0x4a6a34, 0x5c7438, 0x3e5e3a][Math.floor(rnd() * 3)], [1, 0.9 + rnd() * 0.3, 1]); m.copy('bench', sx * 36, 0, sz * 39, sz > 0 ? 180 : 0); }
  for (const [who, x, z, d] of [['passer', -12, 42, 120], ['courier', 9, 38, 190], ['passer', 24, 40, -90]] as const) m.place(who, x, 0, z, d);
}
