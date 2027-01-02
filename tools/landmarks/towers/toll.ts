import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { bed, fill, GREENS, hasBollard, hasDrum, hasTable, strip, walls } from '../more.ts';
import { hasCars } from '../cars.ts';
import { hasBench, hasBush, hasTree, hasTuft } from '../things.ts';

/** After the Gate Tower Building in Osaka: a highway goes in on one side and out on the other, and pays a toll in between. */
const FLOOR = 3.6, N = 34, TOP = N * FLOOR, ROAD = 7 * FLOOR, OVER = 9 * FLOOR;
const R = 17.5, LANE = 7, SODIUM = 0xffa040, RED = 0xff3040;
/** The round tower, a little flat toward the road's two sides. */
const plan = (grow = 0, sides = 48): P2[] => Array.from({ length: sides }, (_, i): P2 => { const a = ((i + 0.5) / sides) * Math.PI * 2, k = R + grow; return [Math.sin(a) * k, Math.cos(a) * k * 0.94]; });
const inRoad = (p: P2): boolean => Math.abs(p[1]) < LANE + 0.6;

/** The middle of the road from the tower's middle to the street: straight, two turns and a quarter down a spiral, and out. */
const C: P2 = [31, 11], CURVE = 11, TURNS = 2.25;
const LINE: P3[] = (() => {
  const out: P3[] = [];
  for (let x = 0; x < 30.9; x += 1.55) out.push([x, ROAD, 0]);
  const many = 118;
  for (let i = 0; i <= many; i++) { const k = i / many, a = k * TURNS * Math.PI * 2, s = k < 0.06 ? (k * k) / 0.12 : k - 0.03; out.push([C[0] + Math.sin(a) * CURVE, ROAD * (1 - s / 1.12), C[1] - Math.cos(a) * CURVE]); }
  const y = out[out.length - 1][1];
  for (let i = 1; i <= 14; i++) { const t = i / 14, s = 1 - (1 - t) ** 1.7; out.push([42, y + (0.06 - y) * s, 11 + t * 28.3]); }
  return out;
})();
const sideOf = (i: number): P2 => { const [a, b] = [LINE[Math.max(0, i - 1)], LINE[Math.min(LINE.length - 1, i + 1)]], [x, z] = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(x, z); return [-z / l, x / l]; };
const off = (i: number, by: number, up = 0): P3 => { const [p, [x, z]] = [LINE[i], sideOf(i)]; return [p[0] + x * by, p[1] + up, p[2] + z * by]; };

export function build(m: Mason): void {
  m.pen.dirt = 0.3;
  hasTree(m, 'tree', 6, 91, 0.15, 2300, 90); hasBush(m, 'bush', 0.55, 240, 4, 0.08); hasTuft(m, 'reed', 0.8, 0.5, 70, 5);
  hasBench(m, 'bench', 2.2, SODIUM); hasBollard(m); hasDrum(m, 'drum'); hasTable(m, 'table', 3, 0x7a2018, 0x2a2420);
  hasCars(m);
  tower(m);
  for (const t of [0, 180]) m.put(0, 0, 0, t, () => ramp(m));
  toll(m);
  roof(m);
  foot(m);
  traffic(m);
}

function tower(m: Mason): void {
  const line = plan(), n = line.length;
  const office = { bay: 1.14, floor: FLOOR, kind: 0 as const, seed: 77, awake: 0.44, far: 1 as const, wall: 0x2c2a2a, post: 0.05, slab: 0.02, deep: 8 };
  const mid = (i: number): P2 => [(line[i][0] + line[(i + 1) % n][0]) / 2, (line[i][1] + line[(i + 1) % n][1]) / 2];
  for (let f = 1; f < N; f++) {
    const y = f * FLOOR, cut = y >= ROAD - 0.1 && y < OVER - 0.1;
    walls(m, line, line, y + 1.05, y + FLOOR, { ...office, floor: FLOOR - 1.05 }, f, true, (i) => cut && inRoad(mid(i)));
  }
  m.section('bands', 1e9, 2.4, () => {
    for (let f = 1; f <= N; f++) {
      const y = f * FLOOR, cut = y >= ROAD - 0.1 && y < OVER - 0.1, out = plan(0.28);
      m.use('facade', f % 2 ? 0x8a3226 : 0x7c2c22, { dirt: 0.3 });
      for (let i = 0; i < n; i++) { if (cut && inRoad(mid(i))) continue; const [a, b] = [out[i], out[(i + 1) % n]]; m.quad([a[0], y - 0.15, a[1]], [b[0], y - 0.15, b[1]], [b[0], y + 1.05, b[1]], [a[0], y + 1.05, a[1]]); }
      if (!cut) m.use('steel', 0x8c8478, { dirt: 0.2 }).slab(plan(0.34), y + 1.05, y + 1.13, [], true).slab(plan(0.34), y - 0.23, y - 0.15, [], true);
    }
    // Every fifth floor wears a ring of red light.
    m.light(RED, 3, 4); for (let f = 4; f < N; f += 5) if (f * FLOOR < ROAD || f * FLOOR > OVER) m.wall(plan(0.37), f * FLOOR + 0.98, f * FLOOR + 1.06, false, true, true);
    // Eight piers of tile run up the tower and carry a thread of light.
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * 6.283, [x, z] = [Math.sin(a) * (R + 0.35), Math.cos(a) * (R + 0.35) * 0.94], t = (a * 180) / Math.PI;
      m.put(x, 0, z, t, () => { m.use('facade', 0x6a2a20, { dirt: 0.3 }).box(-0.75, 0, -0.5, 0.75, TOP + 4.5, 0.55, 0.06, 'yz'); m.light(SODIUM, 2.8, 3).box(-0.05, FLOOR * 1.2, 0.55, 0.05, TOP + 4.2, 0.6, 0, 'z'); });
    }
  });
  // Where the road goes through: a frame of concrete that reaches out of the tower on both sides.
  for (const s of [-1, 1]) m.section('bands', 1e9, 1.4, () => {
    m.use('rawConcrete', 0x9a958c, { dirt: 0.5 });
    const [x0, x1] = s > 0 ? [13, 20.5] : [-20.5, -13];
    m.box(x0, ROAD - 2.6, -LANE - 1.3, x1, ROAD - 0.35, LANE + 1.3, 0.1).box(x0, OVER - 1.1, -LANE - 1.3, x1, OVER + 0.5, LANE + 1.3, 0.1);
    for (const z of [-1, 1]) m.box(x0, ROAD - 0.35, z * (LANE + 0.65) - 0.65, x1, OVER - 1.1, z * (LANE + 0.65) + 0.65, 0.05, 'yY');
    m.light(SODIUM, 3.4, 3).box(s * 20.52, ROAD + 0.6, -LANE - 0.06, s * 20.58, OVER - 1.16, -LANE + 0.06, 0).box(s * 20.52, ROAD + 0.6, LANE - 0.06, s * 20.58, OVER - 1.16, LANE + 0.06, 0).box(s * 20.52, OVER - 1.2, -LANE, s * 20.58, OVER - 1.08, LANE, 0);
    m.use('paint', 0xe8b020, { dirt: 0.3 }); for (let i = 0; i < 16; i++) if (i % 2) m.box(s * 20.5, OVER - 0.9, -LANE + i * 0.875, s * 20.56, OVER - 0.3, -LANE + (i + 1) * 0.875, 0);
    m.put(s * 20.75, OVER + 1.9, 0, s * 90, () => { m.sign('toll-gate', 0, 0, 0.14, 0, 9); m.use('steel', 0x3a3632).box(-4.7, -0.95, -0.1, 4.7, 0.95, 0.06, 0.03); });
  });

}

/** One side's road: a deck with walls of glass against the noise, held by arms from a mast in the middle of the spiral. */
function ramp(m: Mason): void {
  const last = LINE.length - 1, from = 12;
  const W = 4.6;
  m.section('road', 1e9, 1.6, () => {
    const all = Array.from({ length: last - from + 1 }, (_, i) => from + i), along = (by: number, up = 0, list = all): P3[] => list.map((i) => off(i, by, up));
    // Where it comes down to the street it has no belly.
    const high = all.filter((i) => LINE[i][1] > 1.6), skirt = (by: number): P3[] => all.map((i) => off(i, by, LINE[i][1] > 1.6 ? -0.45 : 0));
    m.use('asphalt', 0x3c3c40, { kind: 'wet', dirt: 0.4 }); strip(m, along(-W), along(0)); strip(m, along(0), along(W));
    m.use('rawConcrete', 0xb0aaa0, { dirt: 0.5 });
    strip(m, along(-W - 0.3, -0.45, high), along(-2.2, -1.5, high)); strip(m, along(2.2, -1.5, high), along(W + 0.3, -0.45, high)); strip(m, along(-2.2, -1.5, high), along(2.2, -1.5, high));
    for (const s of [-1, 1]) { strip(m, along(W * s), along(W * s, 0.95)); strip(m, skirt((W + 0.3) * s), along((W + 0.3) * s, 0.95)); strip(m, along(W * s, 0.95), along((W + 0.3) * s, 0.95)); }
    m.use('paint', 0xe8e4d8, { dirt: 0.4 }); for (const s of [-1, 1]) strip(m, along(s * 4.05, 0.012), along(s * 4.05 + 0.15, 0.012));
    for (let i = from; i < last; i += 3) m.quad(off(i, -0.08, 0.012), off(i, 0.08, 0.012), off(i + 1, 0.08, 0.012), off(i + 1, -0.08, 0.012), true);
    m.light(SODIUM, 3, 4); for (const s of [-1, 1]) m.tube(Array.from({ length: last - from + 1 }, (_, i): P3 => off(from + i, s * (W + 0.34), 0.25)), 0.05, 5, 0, false);
  });
  // Clear screens along the outer side, with posts.
  m.section('screens', 700, 2, () => {
    for (let i = from; i < last - 16; i += 2) { for (const s of [-1, 1]) m.pane(off(i, s * (W + 0.15), 0.98), off(i + 2, s * (W + 0.15), 0.98), off(i + 2, s * (W + 0.15), 2.3), off(i, s * (W + 0.15), 2.3)); m.use('painted', 0x3c4244, { dirt: 0.3 }); for (const s of [-1, 1]) m.beam(off(i, s * (W + 0.15), 0.9), off(i, s * (W + 0.15), 2.4), 0.07, 0.1, 0, 0); }
    for (const s of [-1, 1]) m.tube(Array.from({ length: Math.floor((last - 16 - from) / 2) + 1 }, (_, i): P3 => off(from + i * 2, s * (W + 0.15), 2.36)), 0.045, 5);
  });
  m.section('road', 1e9, 1.6, () => {
    m.use('rawConcrete', 0xa49f96, { dirt: 0.45 }).lathe([[2.4, -0.1], [2.4, 0.5], [1.7, 1.4], [1.5, 5], [1.5, 24], [2, 27.6], [2.2, 27.6], [2.2, 28.2], [0.01, 28.2]], C[0], 0, C[1], 32);
    for (let i = 20; i < LINE.length - 15; i += 9) { const p = LINE[i]; if (p[1] < 3) continue; const [x, z] = [p[0] - C[0], p[2] - C[1]], l = Math.hypot(x, z); m.use('rawConcrete', 0xa49f96, { dirt: 0.45 }).beam([C[0] + (x / l) * 1, p[1] - 3.3, C[1] + (z / l) * 1], [C[0] + (x / l) * 13.5, p[1] - 1.55, C[1] + (z / l) * 13.5], 0.7, 0.9, 0, 0.03); }
    m.light(0xffffff, 3, 5); for (let k = 0; k < 4; k++) m.lathe([[1.62, 6 + k * 5], [1.64, 6.1 + k * 5], [1.62, 6.2 + k * 5]], C[0], 0, C[1], 32);
    // The mast goes on as a lamp for the whole crossing of roads.
    m.use('painted', 0x3c4244, { dirt: 0.2 }).tube([[C[0], 28, C[1]], [C[0], 41, C[1]]], (t) => 0.3 - 0.14 * t, 14);
    m.lathe([[0.2, 40.2], [2.6, 40.6], [2.6, 40.8], [0.2, 41]], C[0], 0, C[1], 24);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; m.flood(C[0] + Math.sin(a) * 2.5, 40.4, C[1] + Math.cos(a) * 2.5, [Math.sin(a) * 0.6, -0.9, Math.cos(a) * 0.6], 0xffc890, 260, 0.6); }
  });
  m.part('mast', 400, () => { m.use('painted', 0x3c4244, { dirt: 0.2 }).tube([[0, 0, 0], [0, 6.4, 0], [0, 7, -0.6], [0, 7.1, -2]], 0.06, 8, 0.4); m.box(-0.14, 7.02, -2.7, 0.14, 7.14, -1.9, 0.03); m.light(SODIUM, 12, 14).quad([0.1, 7.015, -2.65], [-0.1, 7.015, -2.65], [-0.1, 7.015, -1.95], [0.1, 7.015, -1.95]).quad([-0.1, 7.015, -2.65], [0.1, 7.015, -2.65], [0.1, 7.015, -1.95], [-0.1, 7.015, -1.95]); }, 'same');
  for (const i of [17, 108, 120, 132, 144, 152]) if (LINE[i]) { const [x, z] = sideOf(i), p = off(i, W + 0.5, LINE[i][1] > 3 ? 0 : -LINE[i][1]); if (LINE[i][1] < 9 || i === 17) m.copy('mast', p[0], p[1], p[2], (Math.atan2(x, z) * 180) / Math.PI); }
  // The big green board over the way in.
  m.section('boards', 900, 1, () => m.put(27, ROAD, 0, 90, () => {
    m.use('steel', 0x8a8e90, { dirt: 0.2 }); for (const s of [-5.3, 5.3]) m.box(s - 0.16, -0.5, -0.16, s + 0.16, 7.6, 0.16, 0.02); for (const y of [6.4, 7.5]) m.box(-5.3, y - 0.1, -0.1, 5.3, y + 0.1, 0.1, 0.01);
    m.box(-4.7, 5.7, 0.1, 4.7, 7.9, 0.18, 0.02); m.sign('toll-road', 0, 6.8, 0.2, 0, 9);
  }));
}

/** The gate itself: booths on islands, bars, lamps that say stop and go, and a guard who has seen everything. */
function toll(m: Mason): void {
  const y = ROAD, X = 20.4;
  m.section('toll', 400, 0.8, () => {
    m.use('asphalt', 0x3c3c40, { kind: 'wet', dirt: 0.3 }).plate(rect(-X, -LANE, X, LANE), y - 0.02);
    for (const s of [-1, 1]) {
      const wall = (y0: number, y1: number): void => { const [a, b, c, d]: P3[] = [[-X, y0, s * LANE], [X, y0, s * LANE], [X, y1, s * LANE], [-X, y1, s * LANE]]; m.quad(...((s > 0 ? [b, a, d, c] : [a, b, c, d]) as [P3, P3, P3, P3])); };
      m.use('tiles', 0xd8d4c8, { dirt: 0.3 }); wall(y, y + 2.5); m.use('tiles', 0xc8581c, { dirt: 0.2 }); wall(y + 2.5, y + 2.9); m.use('rawConcrete', 0x8c8880, { dirt: 0.5 }); wall(y + 2.9, OVER - 1.1);
      m.use('rawConcrete', 0x8c8880, { dirt: 0.5 }).box(-X, y, s * LANE, X, y + 0.25, s * (LANE - 0.9), 0.03, 'y');
      m.light(SODIUM, 3, 2).box(-X, y + 3.02, s * (LANE - 0.08), X, y + 3.1, s * LANE, 0);
    }
    m.use('rawConcrete', 0x7c7870, { dirt: 0.5 }).plate(rect(-X, -LANE, X, LANE), OVER - 1.13, [], false);
    // Beams, pipes and lamps under the ceiling.
    for (let x = -18; x <= 18; x += 4) m.use('rawConcrete', 0x8c8880, { dirt: 0.4 }).box(x - 0.25, OVER - 1.7, -LANE, x + 0.25, OVER - 1.1, LANE, 0.02, 'Y');
    m.use('painted', 0x8a3a20, { dirt: 0.3 }).tube([[-X, OVER - 1.9, -5.9], [X, OVER - 1.9, -5.9]], 0.11, 10).tube([[-X, OVER - 1.95, -5.5], [X, OVER - 1.95, -5.5]], 0.07, 8); m.use('steel', 0xa0a4a6).tube([[-X, OVER - 2, 5.7], [X, OVER - 2, 5.7]], 0.28, 14);
    for (const z of [-3.2, 3.2]) for (let x = -19; x < 19; x += 2) { m.light(x > -7 && x < 7 ? 0xfff0d8 : SODIUM, 7, 2.6).box(x, OVER - 1.84, z - 0.11, x + 1.2, OVER - 1.74, z + 0.11, 0.02); }
    for (const x of [-12, 12]) for (const z of [-2, 2]) { m.use('painted', 0x50585c, { dirt: 0.4 }); m.put(x, OVER - 2.1, z, 90, () => m.spin([[0.2, -0], [0.42, 0], [0.42, 0.02]], 0, 0, 0, 20)); m.tube([[x - 0.9, OVER - 2.2, z], [x + 0.9, OVER - 2.2, z]], 0.4, 20); }
    // Paint: two lanes, arrows, and bars before the booths.
    m.use('paint', 0xe8e4d8, { dirt: 0.4 });
    for (const z of [-5.8, 5.65]) m.plate(rect(-X, z, X, z + 0.15), y + 0.01);
    for (let x = -X; x < X; x += 4) if (Math.abs(x) > 8) m.plate(rect(x, -0.07, x + 2, 0.07), y + 0.01);
    m.use('paint', 0xe8b020, { dirt: 0.4 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.quad([-14 + i * 0.9, y + 0.011, s * 3.2 + 1.2], [-13.6 + i * 0.9, y + 0.011, s * 3.2 + 1.2], [-13.6 + i * 0.9, y + 0.011, s * 3.2 - 1.2], [-14 + i * 0.9, y + 0.011, s * 3.2 - 1.2]);
    // Islands with striped noses.
    for (const [z, w] of [[0, 1], [-6.2, 0.75], [6.2, 0.75]]) {
      m.use('rawConcrete', 0xa8a498, { dirt: 0.3 }).box(-7, y, z - w, 7, y + 0.28, z + w, 0.06, 'y');
      for (const s of [-1, 1]) { m.use('paint', 0xe8b020, { dirt: 0.2 }).lathe([[w, 0], [w, 1.05], [w - 0.12, 1.15], [0.01, 1.15]], s * 7, y, z, 20); m.use('paint', 0x141414, { dirt: 0.2 }); for (let k = 0; k < 3; k++) m.lathe([[w + 0.006, 0.1 + k * 0.36], [w + 0.006, 0.28 + k * 0.36]], s * 7, y, z, 20); }
    }
    // The canopy over the gate, red like an old one, with its name.
    m.use('paint', 0x9c2418, { dirt: 0.1, rough: 0.6 }).box(-1.2, y + 4.15, -LANE, 1.2, y + 4.5, LANE, 0.04).box(-0.7, y + 4.5, -LANE, 0.7, y + 4.7, LANE, 0.03);
    for (const z of [-5.1, -0, 5.1]) for (const s of [-0.9, 0.9]) m.tube([[s, y + 0.2, z], [s, y + 4.2, z]], 0.11, 14);
    m.light(0xfff0d8, 5, 3); for (const z of [-3.1, 3.1]) m.box(-0.8, y + 4.1, z - 1.4, 0.8, y + 4.14, z + 1.4, 0, 'Y');
  });
  for (const s of [-1, 1]) m.section('toll', 400, 0.8, () => { m.put(s * 1.24, y + 5.1, 0, s * 90, () => { m.sign('toll-gate', 0, 0, 0.02, 0, 6.4); }); m.put(s * 1.24, y + 4.33, s * 3.2, s * 90, () => m.sign('toll-pay', 0, 0, 0.02, 0, 3.2)); m.put(s * 1.24, y + 4.33, -s * 3.2, s * 90, () => m.sign('toll-pass', 0, 0, 0.02, 0, 3.2)); });
  m.part('booth', 400, () => {
    m.use('steel', 0xb8bcbc, { dirt: 0.15 }).box(-1.25, 0, -0.62, 1.25, 1, 0.62, 0.05, 'y').box(-1.35, 2.4, -0.72, 1.35, 2.62, 0.72, 0.05);
    for (const x of [-1.2, 1.2]) for (const z of [-0.57, 0.57]) m.box(x - 0.05, 1, z - 0.05, x + 0.05, 2.4, z + 0.05, 0.01);
    for (const z of [-0.6, 0.6]) m.pane([-1.15, 1, z], [1.15, 1, z], [1.15, 2.4, z], [-1.15, 2.4, z]); m.pane([-1.23, 1, -0.55], [-1.23, 1, 0.55], [-1.23, 2.4, 0.55], [-1.23, 2.4, -0.55]).pane([1.23, 1, -0.55], [1.23, 1, 0.55], [1.23, 2.4, 0.55], [1.23, 2.4, -0.55]);
    m.light(0xfff0d0, 6, 9).box(-0.8, 2.36, -0.2, 0.8, 2.4, 0.2, 0, 'Y');
    m.use('veneer', 0x8a6444).box(-1.1, 0.92, -0.5, 1.1, 0.97, -0.2, 0.005); m.use('painted', 0x141518).box(-0.5, 0.97, -0.45, -0.1, 1.28, -0.38, 0.01); m.light(0x50ffa0, 2).box(-0.46, 1.0, -0.375, -0.14, 1.25, -0.37, 0); m.use('paint', 0xd84030).lathe([[0.04, 0.97], [0.045, 1.06]], 0.6, 0, -0.3, 10);
  }, 'same');
  for (const z of [0, -6.2, 6.2]) for (const x of z ? [0] : [-2.6, 2.6]) { m.copy('booth', x, y + 0.28, z, z < 0 ? 180 : 0); }
  m.place('guard', -2.6, y + 0.33, 0.1, 180); m.place('clerk', 2.6, y + 0.33, 0.1, 0);
  m.part('bar', 200, () => { m.use('painted', 0xd0a020, { dirt: 0.2 }).box(-0.16, 0, -0.16, 0.16, 1.05, 0.16, 0.03); m.use('paint', 0xf0ece0, { dirt: 0.1 }); m.put(0, 0.9, 0, 0, () => { for (let i = 0; i < 8; i++) m.use('paint', i % 2 ? 0xd02818 : 0xf0ece0, { dirt: 0.1 }).box(0.2, -0.05, 0.1 + i * 0.34, 0.25, 0.05, 0.44 + i * 0.34, 0); }, -74); m.light(0x50ffa0, 6, 4).lathe([[0.07, 1.05], [0.08, 1.16], [0.01, 1.18]], 0, 0, 0, 12); }, 'same');
  for (const [x, z, t] of [[4.6, 0.75, 0], [4.6, -0.75, 180], [-4.6, 5.7, 180], [-4.6, -5.7, 0]] as const) m.copy('bar', x, y + 0.28, z, t);
  for (const s of [-1, 1]) m.section('toll', 400, 0.8, () => { m.put(s * 15, y + 1.7, -s * (LANE - 0.05), s > 0 ? 0 : 180, () => m.sign('toll-slow', 0, 0, 0, 0, 3)); m.put(-s * 15, y + 1.7, -s * (LANE - 0.05), s > 0 ? 0 : 180, () => m.sign('exit', 0, 0, 0.02, 0, 1.2)); });
}

function roof(m: Mason): void {
  const y = TOP;
  m.section('roof', 1e9, 1.6, () => {
    m.use('paving', 0x54565a, { kind: 'wet', dirt: 0.4 }).plate(plan(0.2), y + 0.1);
    m.use('facade', 0x6a2a20, { dirt: 0.3 }).wall(plan(0.28), y, y + 1.5, false, true, true).wall(plan(-0.1).toReversed(), y, y + 1.5, false, true, true); m.use('steel', 0x8c8478).slab(plan(0.4), y + 1.5, y + 1.62, [plan(-0.2)], true);
    // A landing place on legs, and machines under it.
    m.use('painted', 0x5c6468, { dirt: 0.4 }); for (const [x, z, w, d, h] of [[-7, -4, 3, 4, 3], [6, 5, 4, 3, 2.6], [-5, 7, 2.5, 2, 2.2], [7, -6, 2, 3, 3.2]]) { m.box(x - w, y, z - d, x + w, y + h, z + d, 0.05, 'y'); for (let i = 0; i < 6; i++) m.box(x - w - 0.04, y + 0.4 + i * 0.36, z - d + 0.2, x + w + 0.04, y + 0.5 + i * 0.36, z + d - 0.2, 0); }
    for (let i = 0; i < 8; i++) { const a = i * 0.785; m.tube([[Math.sin(a) * 9, y, Math.cos(a) * 9], [Math.sin(a) * 11, y + 6, Math.cos(a) * 11]], 0.22, 10); }
    m.use('asphalt', 0x45474c, { kind: 'wet', dirt: 0.3 }).slab(circle(12.5, 48), y + 6, y + 6.5, [], true);
    m.use('paint', 0xf0ece0, { dirt: 0.3 }).plate(circle(10.5, 64), y + 6.51, [circle(10, 64)]).plate(rect(-3, -4.2, -2, 4.2), y + 6.51).plate(rect(2, -4.2, 3, 4.2), y + 6.51).plate(rect(-2, -0.5, 2, 0.5), y + 6.51);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; m.flood(Math.sin(a) * 12.3, y + 7.1, Math.cos(a) * 12.3, [-Math.sin(a), -0.34, -Math.cos(a)], i % 2 ? 0xffc890 : 0xfff4e0, 130, 0.4); }
    m.light(0x50ffa0, 5, 4); for (let i = 0; i < 20; i++) { const a = i * 0.314; m.lathe([[0.1, 0], [0.1, 0.09], [0.01, 0.1]], Math.sin(a) * 12.1, y + 6.5, Math.cos(a) * 12.1, 8); }
    m.light(0xff2418, 6, 3, 'blink').lathe([[0.01, 0.3], [0.25, 0], [0.01, -0.3]], 10.8, y + 2.6, 10.6, 10);
  });
  // Its name stands on the front, as high as six floors.
  m.section('signs', 1e9, 2, () => { m.use('painted', 0x1c1a1a, { metal: 0.5 }).box(-2.6, 74, R * 0.94 + 0.5, 2.6, 110, R * 0.94 + 1.5, 0.05); m.sign('toll-blade', 0, 92, R * 0.94 + 1.56, 0, 5); m.light(RED, 3, 4); for (const x of [-2.66, 2.62]) m.box(x, 74, R * 0.94 + 1.4, x + 0.04, 110, R * 0.94 + 1.52, 0); });
}

/** What's under a highway: a lobby, a red gate to a small shrine, stalls and bicycles. */
function foot(m: Mason): void {
  const rnd = dice(21), line = plan(-2.2, 40), n = line.length;
  for (let i = 0; i < n; i++) { const [a, b] = [line[i], line[(i + 1) % n]], door = Math.abs(a[0] + b[0]) < 3.4; m.pane([a[0], door ? 3.3 : 0.1, a[1]], [b[0], door ? 3.3 : 0.1, b[1]], [b[0], FLOOR, b[1]], [a[0], FLOOR, a[1]]); m.section('foot', 400, 1, () => { m.use('steel', 0x8c8478, { dirt: 0.1 }).box(a[0] - 0.05, 0, a[1] - 0.05, a[0] + 0.05, FLOOR, a[1] + 0.05, 0.01, 'yY'); }); }
  for (const s of [-1, 1]) m.copy('drum', 0, 0.02, s * (R * 0.94 - 2.1));
  m.section('foot', 400, 0.8, () => {
    m.use('terrazzo', 0x9c8c7c, { kind: 'polished', dirt: 0.03 }).plate(line, 0.03);
    m.use('paint', 0xc8c0b4, { dirt: 0.05 }).plate(plan(0.2), FLOOR - 0.16, [], false);
    m.use('facade', 0x6a2a20, { dirt: 0.05 }).box(-6, 0, -4.5, 6, FLOOR - 0.16, 4.5, 0.05, 'yY');
    m.light(SODIUM, 3, 7).wall(plan(-0.6), FLOOR - 0.3, FLOOR - 0.18, false, true, true);
    for (let i = 0; i < 24; i++) { const a = i * 0.262, r = i % 2 ? 9.5 : 12.6; m.light(0xfff0d8, 8, 14).plate(circle(0.16, 10, Math.sin(a) * r, Math.cos(a) * r), FLOOR - 0.165, [], false); }
    for (const s of [-1, 1]) m.put(0, 0, s * 4.5, s > 0 ? 0 : 180, () => { for (let i = 0; i < 4; i++) { const x = -4.2 + i * 2.8; m.use('steel', 0xa8a094, { dirt: 0.05 }).box(x - 0.9, 0.03, 0, x + 0.9, 2.5, 0.06, 0.01); m.light(SODIUM, 3, 2).box(x - 0.1, 2.62, 0, x + 0.1, 2.68, 0.04, 0); } });
    m.sign('noodles', 9.4, 2.9, 11.3, 0, 2.6);
    m.use('veneer', 0x7a5638, { dirt: 0.03 }).box(6.6, 0, 7.4, 12.4, 1.06, 8, 0.02);
  });
  for (const [x, z] of [[-9.5, 8], [-11.5, 4.5], [-9, -8], [9.6, -8]]) m.copy('table', x, 0.03, z, rnd() * 360);
  m.place('cook', 9.4, 0.03, 6.6, 0); m.place('passer', 8.3, 0.03, 9, 180); m.place('courier', 10.9, 0.03, 9.1, 190);
  m.section('ground', 900, 1.2, () => {
    const hole = plan(-2.2, 40), cut: P2[][] = [hole];
    m.use('paving', 0x85807a, { kind: 'wet', dirt: 0.35 }).plate(rect(-47.5, -39, 47.5, 39), 0, cut);
    for (const s of [-1, 1]) { bed(m, Math.min(s * 20, s * 30), s > 0 ? 29 : -37, Math.max(s * 20, s * 30), s > 0 ? 37 : -29, 0, 0.5, 0x5c5852, SODIUM); bed(m, Math.min(-s * 24, -s * 45), s > 0 ? 24 : -34, Math.max(-s * 24, -s * 45), s > 0 ? 34 : -24, 0, 0.5, 0x5c5852, SODIUM); }
    // The red gate and the shrine for drivers, in the quiet corner behind the west spiral.
    for (let i = 0; i < 9; i++) m.put(-35, 0, 20 - i * 1.5, 0, () => { m.use('paint', 0xb82c18, { dirt: 0.15, rough: 0.7 }); for (const x of [-1.2, 1.2]) m.tube([[x * 1.06, 0, 0], [x, 2.9, 0]], 0.13, 12); m.box(-1.55, 2.35, -0.07, 1.55, 2.55, 0.07, 0.01).box(-1.85, 2.86, -0.14, 1.85, 3.05, 0.14, 0.02); m.use('paint', 0x181414).box(-1.95, 3.05, -0.17, 1.95, 3.14, 0.17, 0.02); });
  });
  for (const s of [-1, 1]) { const [a, c] = [Math.min(-s * 24, -s * 45), Math.max(-s * 24, -s * 45)], [b, d] = s > 0 ? [24, 34] : [-34, -24]; fill(m, ['bush', 'reed'], a, b, c, d, 0.44, 1.5, s + 7); for (let x = a + 3; x < c; x += 6) m.copy('tree', x, 0.44, (b + d) / 2, rnd() * 360, GREENS[Math.floor(rnd() * 5)]); const [e, g] = [Math.min(s * 20, s * 30), Math.max(s * 20, s * 30)], [f, h] = s > 0 ? [29, 37] : [-37, -29]; fill(m, ['bush', 'reed'], e, f, g, h, 0.44, 1.4, s + 17); m.copy('tree', (e + g) / 2, 0.44, (f + h) / 2, rnd() * 360, 0x4a6a34, [1.1, 1.1, 1.1]); m.copy('bench', s * 15, 0, s * 30, s > 0 ? 180 : 0); m.copy('bench', s * 10, 0, s * 30, s > 0 ? 180 : 0); }
  // Stalls in the light of the first turn of the spiral.
  m.part('stall', 200, () => {
    m.use('planks', 0x6a4a34, { dirt: 0.2 }).box(-1.5, 0, -0.5, 1.5, 0.95, 0.5, 0.02, 'y').box(-1.6, 0.95, -0.6, 1.6, 1.02, 0.75, 0.01); for (const x of [-1.5, 1.5]) for (const z of [-1.1, 0.7]) m.box(x - 0.05, 0, z - 0.05, x + 0.05, 2.5, z + 0.05, 0.01);
    m.use('cloth', 0xffffff, { dirt: 0.1 }).sheet(8, 4, (s, t) => [(s - 0.5) * 3.6, 2.75 - 0.42 * Math.abs(t * 2 - 1) ** 1.4, -1.3 + t * 2.6], true).sheet(24, 3, (s, t) => [(s - 0.5) * 3.2, 2.36 - t * 0.5, 0.78 + 0.03 * Math.sin(s * 60)], true);
    m.light(0xffc070, 7, 12); for (const x of [-0.9, 0, 0.9]) m.lathe([[0.01, 1.98], [0.06, 2.04], [0.04, 2.14]], x, 0, 0.2, 10);
    m.use('steel', 0x9a9c9e).box(-1.1, 1.02, -0.35, 0.2, 1.14, 0.25, 0.02); m.light(0xff5020, 3, 3).box(-1, 1.145, -0.25, 0.1, 1.15, 0.15, 0, 'y'); m.use('paint', 0xc8b090, { dirt: 0 }); for (let i = 0; i < 6; i++) m.lathe([[0.05, 0], [0.09, 0.07]], 0.45 + (i % 3) * 0.3, 1.02, -0.1 + Math.floor(i / 3) * 0.25, 12);
  }, 'same');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { m.copy('stall', s * (24 + i * 4.3), 0, s * 8.5, s > 0 ? 180 : 0, [0xb83020, 0x2a5a7c, 0xc89030][i]); }
  for (let i = 0; i < 10; i++) { const a = i * 0.628; m.copy('bollard', Math.sin(a) * 21, 0, Math.cos(a) * 20); }
  for (const [who, x, z, d] of [['cook', 28.3, 9.6, 180], ['passer', 28, 6.3, 0], ['passer', -24.5, -6.2, 180], ['cook', -28.3, -9.6, 0], ['passer', -33, 23, 150], ['courier', 6, 24, 200], ['guard', -5, 17.4, 0], ['passer', 14, -27, 40]] as const) m.place(who, x, 0, z, d);
  m.section('ground', 900, 1, () => m.sign('toll-name', 0, FLOOR + 0.5, R * 0.94 + 0.6, 0, 7));
}

/** Cars come from the street, climb one spiral, pay, go down the other and drive around the block. */
function traffic(m: Mason): void {
  const lane = (by: number): P3[] => {
    const half = LINE.map((_, i) => off(i, by)).filter((_, i) => i % 2 === 0);
    // The same road from the other side, driven the other way.
    const other = LINE.map((_, i) => off(i, -by)).filter((_, i) => i % 2 === 0).map(([x, y, z]): P3 => [-x, y, -z]).toReversed();
    const o = 2.4 + by * 0.4, y = -0.12;
    return [...other, ...half.slice(1), [42 + by * -1, y, 44], [39, y, 48.3 + o], [30, y, 51.3 - by * 0.4], [-44, y, 51.3 - by * 0.4], [-53, y, 48], [-56.1 + by * 0.4, y, 40], [-56.1 + by * 0.4, y, -38], [-53, y, -45], [-47, y, -47.7 + by * 0.4], [-44, y, -46], [-42 - by, y, -42.5]];
  };
  const tints = [0xb8bcc0, 0x1c2024, 0x7a1c1c, 0x24405c, 0xd8d4c8, 0x3c4a40, 0xc89a28];
  for (let i = 0; i < 16; i++) m.movers.push({ part: ['sedan', 'taxi', 'van'][(i * 7) % 3], path: lane(i % 2 ? 2.1 : -2.1), seconds: i % 2 ? 62 : 54, phase: (i + (i % 2) * 0.35) / 16, turn: 0, round: true, tint: tints[(i * 3) % 7] });
}
