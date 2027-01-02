import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { chair, hasBench, hasPot, hasTree, rail, ring } from '../things.ts';

/** After CCTV Headquarters in Beijing: two leaning towers, joined at the foot around one corner and at the head over the other, where nothing stands below. */
const HIGH = 196, LOW = 38, NECK = 150, H = 14;
const RED = 0xff2c30, WHITE = 0xfff0e0;
/** The middle of each tower at height y. They lean toward each other. */
const one = (y: number): P2 => [-36 + (10 * y) / HIGH, -31 + (9 * y) / HIGH];
const two = (y: number): P2 => [36 - (10 * y) / HIGH, 31 - (9 * y) / HIGH];
const HALL = NECK, CEIL = 159.4;
type Edge = (y: number) => P2;
interface Face { a: Edge; b: Edge; y0: number; y1: number; seed: number; stress: (u: number, y: number) => number; lean?: (u: number) => number }

export function build(m: Mason): void {
  m.pen.dirt = 0.2;
  hasTree(m, 'tree', 7, 83, 0.16, 2800, 80);
  hasBench(m, 'bench', 2.2, 0xffd8b8);
  hasPot(m, 'pot', 27, 1.5, 0x2a2c2e);
  faces(m);
  lids(m);
  hall(m);
  studio(m);
  plaza(m);
}
const c = (f: Edge, dx: number, dz: number): Edge => (y) => { const [x, z] = f(y); return [x + dx, z + dz]; };
/** The corner where the overhang turns, and the one where the foot does. */
const over: Edge = (y) => [two(y)[0], one(y)[1]];
const under: Edge = (y) => [one(y)[0], two(y)[1]];

/** The roof falls from the first tower to the second. */
const roofAt = (x: number, z: number): number => HIGH - 9 * Math.max(0, Math.min(1, (x + 40) / 80)) - 7 * Math.max(0, Math.min(1, (z + 36) / 72));

function faces(m: Mason): void {
  const near = (y: number, at: number, r: number): number => Math.max(0, 1 - Math.abs(y - at) / r);
  const all: Face[] = [
    // Outside of the first tower: whole height, then the two faces that look at the gap.
    { a: c(one, -H, -H), b: c(one, -H, H), y0: 0, y1: HIGH, seed: 1, stress: (_, y) => near(y, 150, 40) },
    { a: c(over, H, -H), b: c(one, -H, -H), y0: NECK, y1: HIGH, seed: 2, stress: (u) => 0.4 + 0.6 * u },
    { a: c(one, H, -H), b: c(one, -H, -H), y0: 0, y1: NECK, seed: 2, stress: (u, y) => near(y, 150, 60) * (1 - u) + 0.2 },
    { a: c(one, H, H), b: c(one, H, -H), y0: LOW, y1: NECK, seed: 3, stress: (_, y) => near(y, 150, 50) },
    { a: c(one, H, H), b: c(one, H, -H), y0: 0, y1: LOW, seed: 3, stress: () => 0.3 },
    { a: c(one, -H, H), b: c(one, H, H), y0: LOW, y1: HIGH, seed: 4, stress: (_, y) => near(y, 40, 50) },
    // Second tower, the same turned around.
    { a: c(two, H, H), b: c(two, H, -H), y0: 0, y1: NECK, seed: 5, stress: (u, y) => near(y, 150, 60) * u },
    { a: c(two, H, H), b: c(over, H, -H), y0: NECK, y1: HIGH, seed: 5, stress: (u) => 0.3 + 0.7 * (1 - u) },
    { a: c(two, H, -H), b: c(two, -H, -H), y0: 0, y1: NECK, seed: 7, stress: (_, y) => near(y, 150, 60) },
    { a: c(two, -H, -H), b: c(two, -H, H), y0: LOW, y1: HIGH, seed: 8, stress: (_, y) => near(y, 40, 50) },
    { a: c(two, -H, H), b: c(two, H, H), y0: 0, y1: HIGH, seed: 9, stress: (_, y) => near(y, 40, 60) },
    // The foot around its corner.
    { a: c(one, -H, H), b: c(under, -H, H), y0: 0, y1: LOW, seed: 10, stress: () => 0.25 },
    { a: c(under, -H, H), b: c(two, -H, H), y0: 0, y1: LOW, seed: 11, stress: () => 0.25 },
    { a: c(two, -H, -H), b: c(one, H, H), y0: 0, y1: LOW, seed: 12, stress: () => 0.3 },
    // The inside of the overhang.
    { a: c(one, H, H), b: c(two, -H, -H), y0: NECK, y1: HIGH, seed: 13, stress: () => 0.7 },
  ];
  // The two walls of the hall are clear, so their steel is real from both sides.
  const foot: Edge = (y) => [one(y)[0] + H, two(y)[1] - H], head: Edge = (y) => [two(y)[0] - H, one(y)[1] + H];
  for (const f of all) {
    if (f.seed === 12) { wallOf(m, { ...f, a: foot, b: c(one, H, H) }); wallOf(m, { ...f, a: c(two, -H, -H), b: foot }); }
    else if (f.seed === 13) { wallOf(m, { ...f, a: c(one, H, H), b: head }); wallOf(m, { ...f, a: head, b: c(two, -H, -H) }); }
    else wallOf(m, f);
  }
}

/** One face: windows, and over them the net of steel that carries everything, closer where it carries more. */
function wallOf(m: Mason, f: Face): void {
  const wide = Math.hypot(f.b(f.y0)[0] - f.a(f.y0)[0], f.b(f.y0)[1] - f.a(f.y0)[1]);
  if (wide < 1) return;
  const at = (u: number, y: number, out = 0): P3 => {
    const [p, q] = [f.a(y), f.b(y)], x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [x - ((q[1] - p[1]) / l) * out, y, z + ((q[0] - p[0]) / l) * out];
  };
  const top = (u: number): number => (f.y1 < HIGH ? f.y1 : roofAt(at(u, HIGH - 8)[0], at(u, HIGH - 8)[2]));
  const clear = f.y0 <= HALL && f.y1 > CEIL && f.y0 === NECK;
  const front = { bay: 1.5, floor: 4.2, kind: 0 as const, seed: 900 + f.seed, awake: 0.4, far: 1 as const, wall: 0x4a5054, post: 0.05, slab: 0.1, deep: 9 };
  const parts = Math.max(1, Math.round(wide / 14));
  // Windows stop where the hall begins and go on above it. Faces look outward: a to b runs to the right as seen from outside.
  const glaze = (y0: number, y1: (u: number) => number): void => { for (let i = 0; i < parts; i++) { const [u0, u1] = [i / parts, (i + 1) / parts]; m.glass(at(u0, y0), at(u1, y0), at(u1, y1(u1)), at(u0, y1(u0)), front, (u0 * wide) / 1.5, y0 / 4.2, Math.round(wide / parts / 1.5), y0 / 4.2, y1((u0 + u1) / 2) / 4.2); } };
  if (clear) {
    glaze(CEIL + 0.6, top);
    const n = Math.round(wide / 3); for (let i = 0; i < n; i++) for (const [p, q] of [[HALL + 0.1, 154.8], [154.8, CEIL]]) m.pane(at(i / n, p, -0.1), at((i + 1) / n, p, -0.1), at((i + 1) / n, q, -0.1), at(i / n, q, -0.1));
    m.section('glazing', 300, 1, () => { m.use('steel', 0x3c4145, { dirt: 0.1 }); for (let i = 0; i <= n; i++) m.beam(at(i / n, HALL, -0.1), at(i / n, CEIL, -0.1), 0.07, 0.14, 0, 0.004); m.beam(at(0, 154.8, -0.1), at(1, 154.8, -0.1), 0.07, 0.12, 0, 0); });
  } else glaze(f.y0, top);
  const rnd = dice(f.seed * 7);
  m.section('net', 1e9, 3.4, () => {
    const cell = wide / Math.max(2, Math.round(wide / 7)), cols = Math.round(wide / cell), tall = 8.4;
    const beam = (u0: number, y0: number, u1: number, y1: number, r: number): void => { const [t0, t1] = [top(u0), top(u1)]; if (y0 > t0 && y1 > t1) return; m.beam(at(u0, Math.min(y0, t0), 0.3), at(u1, Math.min(y1, t1), 0.3), r, r * 1.1, 0, 0.02); };
    for (let y = f.y0; y < f.y1 - 0.5; y += tall) for (let i = 0; i < cols; i++) {
      const [u0, u1, um] = [i / cols, (i + 1) / cols, (i + 0.5) / cols], y1 = Math.min(f.y1, y + tall), s = f.stress(um, y);
      const k = (i + Math.round(y / tall)) % 2;
      m.use('steel', 0xb6bcc0, { dirt: 0.22, rough: 0.8 });
      const r = 0.34 + 0.3 * s;
      beam(k ? u1 : u0, y, k ? u0 : u1, y1, r);
      if (s > 0.35) beam(k ? u0 : u1, y, k ? u1 : u0, y1, r * 0.8);
      if (s > 0.62) { const ym = (y + y1) / 2; beam(u0, ym, um, y1, r * 0.6); beam(um, y, u1, ym, r * 0.6); beam(um, y, u0, ym, r * 0.6); beam(u1, ym, um, y1, r * 0.6); }
      if (s < 0.12 && rnd() < 0.3) continue;
      if (Math.round(y / tall) % 2 === 0) beam(u0, y, u1, y, 0.24);
    }
    m.use('steel', 0xc6ccd0, { dirt: 0.18, rough: 0.7 });
    for (const u of [0, 1]) m.beam(at(u, f.y0, 0.2), at(u, top(u), 0.2), 0.7, 0.7, 0, 0.05);
    // A lamp at every second knot.
    for (let y = f.y0 + tall; y < f.y1 - 2; y += tall * 2) for (let i = 1; i < cols; i += 2) { const p = at(i / cols, y, 0.72); if (y < top(i / cols)) m.light(WHITE, 4, 9).box(p[0] - 0.13, p[1] - 0.13, p[2] - 0.13, p[0] + 0.13, p[1] + 0.13, p[2] + 0.13, 0); }
    if (f.y1 === HIGH) { m.light(RED, 3, 4).beam(at(0, top(0) + 0.2, 0.3), at(1, top(1) + 0.2, 0.3), 0.14, 0.14, 0, 0); }
    if (f.y0 === NECK) { m.light(RED, 3.2, 6).beam(at(0, NECK - 0.2, 0.3), at(1, NECK - 0.2, 0.3), 0.2, 0.16, 0, 0); }
  });
}
const HOLES: P2[] = [[2.5, -21.9], [16.8, -21.9], [30, -14.5]];
/** The one without glass. Whoever flies comes in through it. */
const OPEN = HOLES[0];

/** Roofs, and the underside of the overhang with its three round holes. */
function lids(m: Mason): void {
  const L = (f0: Edge, f1: Edge, y: number): P2[] => { const [a, b] = [f0(y), f1(y)]; return rect(Math.min(a[0], b[0]) - H, Math.min(a[1], b[1]) - H, Math.max(a[0], b[0]) + H, Math.max(a[1], b[1]) + H); };
  const shape = (y: number): P2[] => { const [a, b] = [one(y), two(y)]; return [[a[0] - H, a[1] + H], [b[0] - H, a[1] + H], [b[0] - H, b[1] + H], [b[0] + H, b[1] + H], [b[0] + H, a[1] - H], [a[0] - H, a[1] - H]]; };
  m.section('lids', 1e9, 2.2, () => {
    // The roof leans, so it's laid in strips.
    m.use('paving', 0x6a6e72, { kind: 'wet', dirt: 0.3 });
    const s = shape(HIGH - 8), lay = (x0: number, x1: number, z0: number, z1: number): void => { m.sheet(8, 8, (u, v) => { const [x, z] = [x0 + (x1 - x0) * u, z1 + (z0 - z1) * v]; return [x, roofAt(x, z) - 0.1, z]; }); };
    lay(s[0][0], s[3][0], s[5][1], s[0][1]); lay(s[1][0], s[3][0], s[1][1], s[2][1]);
    for (const [x, z, w, d] of [[-24, -22, 6, 7], [2, -22, 9, 6], [26, -20, 6, 7], [25, 10, 6, 8]]) { const y = roofAt(x, z) - 1; m.use('corrugated', 0x646a6e, { dirt: 0.35 }).box(x - w, y, z - d, x + w, y + 4.4, z + d, 0.05, 'y'); m.light(RED, 2.4, 2).box(x - w - 0.03, y + 4, z - d - 0.03, x + w + 0.03, y + 4.12, z + d + 0.03, 0, 'yY'); }
    m.use('steel', 0x8b949a, { dirt: 0.2 }).tube([[-24, HIGH, -22], [-24, HIGH + 26, -22]], (t) => 0.3 - 0.24 * t, 10); for (let i = 0; i < 5; i++) m.put(-24, HIGH + 8 + i * 3, -22, i * 50, () => m.put(0, 0, 0.7, 0, () => m.lathe([[0.01, 0], [0.5, 0.1], [0.75, 0.3], [0.74, 0.34], [0.4, 0.14]], 0, 0, 0, 20), 90));
    m.light(0xff2418, 6, 3, 'blink').lathe([[0.01, 0.2], [0.2, 0], [0.01, -0.2]], -24, HIGH + 26.2, -22, 10);
    const roof2 = L(under, two, LOW), a = L(one, under, LOW);
    m.use('paving', 0x6a6e72, { kind: 'wet', dirt: 0.3 }).plate(roof2, LOW + 0.05).plate(a, LOW + 0.04);
  });
  const y = NECK, sh = shape(y);
  m.section('soffit', 1e9, 1.4, () => {
    const holes = HOLES.map(([x, z]) => circle(2.7, 48, x, z));
    m.use('metal', 0x8e9498, { dirt: 0.12 }).plate(sh.length ? sh : [], y - 0.5, holes, false);
    for (const [i, [x, z]] of HOLES.entries()) { void i; m.use('steel', 0xc8ced2, { dirt: 0.05 }).wall(circle(2.7, 64, x, z), y - 0.5, y + 0.03, true, true, true); m.light(WHITE, 4.5, 22); ring(m, 2.72, 2.95, y - 0.52, x, z, 64, false); m.light(RED, 3, 9); ring(m, 3.6, 3.72, y - 0.52, x, z, 64, false); }
    m.light(RED, 2.6, 8);
    const [x0, x1, z0, z1] = [one(y)[0] + H, two(y)[0] + H, one(y)[1] - H, two(y)[1] - H];
    for (let i = 0; i < 14; i++) { const q = x0 + 3 + i * 3.6; if (q < x1) for (const [p0, p1] of [[z0 + 1, z0 + 7.4], [z0 + 20.6, z0 + 27]]) m.box(q - 0.06, y - 0.56, p0, q + 0.06, y - 0.5, p1, 0, 'Y'); }
    for (let z = z0 + 30; z < z1; z += 3.6) m.box(x1 - 26, y - 0.56, z - 0.06, x1 - 2, y - 0.5, z + 0.06, 0, 'Y');
  });
  // Two lamps at the rim of each hole, so that nothing hangs in the way.
  for (const [x, z] of HOLES) for (const k of [-3.7, 3.7]) m.flood(x + k, y - 0.62, z, [0, -1, 0], 0xffdcc8, 130, 0.5);
  m.flood(26, y - 0.62, 6, [0, -1, 0], 0xffdcc8, 260, 0.6);
}

/** The hall over nothing. Dark floor, red light, and three holes with only glass in them. */
function hall(m: Mason): void {
  const y = HALL + 0.03, [x0, x1, z0, z1] = [one(HALL)[0] + H - 1, two(HALL)[0] + H - 0.3, one(HALL)[1] - H + 0.3, one(HALL)[1] + H - 0.3];
  const shape = rect(x0, z0, x1, z1), holes = HOLES.map(([x, z]) => circle(2.7, 48, x, z));
  m.section('hall', 260, 0.6, () => {
    m.use('terrazzo', 0x55585c, { kind: 'polished', dirt: 0.02, rough: 0.7 }).plate(shape, y, holes);
    for (const [x, z] of HOLES) {
      m.use('steel', 0xc8ced2, { dirt: 0.02, rough: 0.6 }); ring(m, 2.7, 2.95, y + 0.02, x, z, 72);
      m.light(RED, 3.2, 7); ring(m, 2.98, 3.04, y + 0.015, x, z, 72);
      if (x === OPEN[0]) continue;
      m.use('steel', 0x50565a, { dirt: 0 }); for (const k of [-0.9, 0.9]) { const l = Math.sqrt(2.7 ** 2 - k * k); m.box(x + k - 0.03, y - 0.14, z - l, x + k + 0.03, y - 0.02, z + l, 0).box(x - l, y - 0.14, z + k - 0.03, x + l, y - 0.02, z + k + 0.03, 0); }
    }
    // Ceiling: black, with slots of light that run the long way, two of them red.
    m.use('painted', 0x1c1e21, { dirt: 0, rough: 1.1 }).plate(shape, CEIL, [], false);
    for (let i = 0; i < 9; i++) { const z = z0 + 2 + i * 2.95; for (let x = x0 + 1; x < x1 - 4; x += 6) if (!(z > -20 && x > 18 && i === 5)) { m.light(i % 4 === 2 ? RED : WHITE, i % 4 === 2 ? 3 : 4.4, i % 4 === 2 ? 8 : 20).box(x, CEIL - 0.07, z - 0.05, x + 5.4, CEIL - 0.02, z + 0.05, 0, 'Y'); m.use('steel', 0x3a3e42, { dirt: 0 }).box(x - 0.05, CEIL - 0.14, z - 0.09, x + 5.45, CEIL, z - 0.06, 0).box(x - 0.05, CEIL - 0.14, z + 0.06, x + 5.45, CEIL, z + 0.09, 0); } }
    for (let x = x0 + 2; x < x1; x += 2.4) m.use('painted', 0x26292c, { dirt: 0 }).box(x - 0.08, CEIL - 0.5, z0, x + 0.08, CEIL, z1, 0, 'Yzz');
    // The wall toward the first tower: lifts, and its name.
    m.use('rawConcrete', 0x6c6e70, { dirt: 0.1 }).box(x0 - 0.3, y, z0, x0, CEIL, z1, 0, 'xzZyY');
    for (const z of [-30, -26, -22, -18]) { m.use('steel', 0xb8bec2, { dirt: 0.03, rough: 0.5 }).box(x0, y, z - 0.85, x0 + 0.07, y + 2.5, z - 0.01, 0.005).box(x0, y, z + 0.01, x0 + 0.07, y + 2.5, z + 0.85, 0.005); m.light(RED, 3, 6).box(x0, y + 2.56, z - 0.85, x0 + 0.08, y + 2.6, z + 0.85, 0); }
    m.sign('loop-name', x0 + 0.06, y + 5.4, -24, 90, 6.4, 2.6);
    m.sign('loop-glass', x0 + 0.06, y + 2.2, -11.5, 90, 2.2);
    // Where the glass meets the floor, a seat of dark stone with light beneath it.
    for (const z of [z0 + 0.5, z1 - 0.5]) { const end = z > -20 ? two(HALL)[0] - H - 1 : x1 - 1; m.use('granite', 0x2a2c2f, { dirt: 0, rough: 0.8 }).box(x0 + 2, y + 0.16, z - 0.28, end, y + 0.46, z + 0.28, 0.02); m.light(0xffc8a8, 3, 8).box(x0 + 2.1, y + 0.1, z - 0.2, end - 0.1, y + 0.15, z + 0.2, 0); }
    // The wall toward the other arm: concrete between two doors, and the night's programs in a row.
    const end = two(HALL)[0] - H - 0.15, back = z1 - 0.02;
    m.use('rawConcrete', 0x6c6e70, { dirt: 0.1 }).box(end, y, back, x1, CEIL, back + 0.3, 0, 'XZyY');
    for (const x of [17.4, 39.4]) { m.use('steel', 0xb8bec2, { dirt: 0.03, rough: 0.5 }).box(x - 0.95, y, back - 0.07, x - 0.01, y + 2.5, back, 0.005).box(x + 0.01, y, back - 0.07, x + 0.95, y + 2.5, back, 0.005); m.light(RED, 3, 6).box(x - 0.95, y + 2.56, back - 0.08, x + 0.95, y + 2.6, back, 0); m.sign('exit', x, y + 2.95, back - 0.02, 180, 0.9); }
    for (let i = 0; i < 6; i++) { const x = 20.6 + i * 2.72; m.use('painted', 0x121316, { dirt: 0 }).box(x, y + 1.5, back - 0.1, x + 2.5, y + 3.1, back, 0.01); m.light([RED, 0x3c70c0, 0xd8c8b0, RED, 0x26303c, 0x3c70c0][i], [1.7, 1.1, 0.9, 1.5, 1, 1.2][i], 3).box(x + 0.05, y + 1.55, back - 0.11, x + 2.45, y + 3.05, back - 0.1, 0); m.use('painted', 0x121316, { dirt: 0 }); for (const q of [0.35, 0.62, 0.8]) m.box(x + 0.2, y + 1.55 + q * 1.4, back - 0.12, x + 0.5 + ((i * 0.7 + q * 3) % 1.7), y + 1.64 + q * 1.4, back - 0.11, 0); }
  });
  // Around the open one runs a rail, with a way through it toward the lifts.
  m.section('hall', 260, 0.6, () => rail(m, Array.from({ length: 25 }, (_, i): P2 => { const a = -Math.PI / 2 + 0.34 + ((Math.PI * 2 - 0.68) * i) / 24; return [OPEN[0] + Math.sin(a) * 3.2, OPEN[1] + Math.cos(a) * 3.2]; }), y, false, RED, 1.05));
  for (const [x, z] of HOLES.slice(1)) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const [a, b] = [Math.max(-2.7, i * 1.08 - 0.54), Math.min(2.7, i * 1.08 + 0.54)], [p, q] = [Math.max(-2.7, j * 1.08 - 0.54), Math.min(2.7, j * 1.08 + 0.54)]; const far = Math.hypot((a + b) / 2, (p + q) / 2); if (far < 2.75) m.pane([x + a, y - 0.01, z + q], [x + b, y - 0.01, z + q], [x + b, y - 0.01, z + p], [x + a, y - 0.01, z + p]); }
  for (const [x, z, t] of [[9.6, -21.9, 90], [9.6, -26, 90], [23.6, -24, 90]]) m.copy('bench', x, y, z, t);
  for (const [x, z] of [[-8.4, -34], [-8.4, -9.6], [9.6, -33.6], [37, -33.6], [22, -33.8]]) m.copy('pot', x, y, z, x * 20, 0x466a38, [1.2, 1.3, 1.2]);
  for (const [who, x, z, t] of [['passer', 1.4, -18.4, 190], ['clerk', 6.4, -24, -70], ['passer', 15, -10, 20], ['guard', -8.6, -16, 90], ['courier', 20.4, -24.8, 250]] as const) m.place(who, x, y, z, t);
}

/** A glass box in the corner, where somebody reads the news all night. */
function studio(m: Mason): void {
  const y = HALL + 0.03;
  m.put(33.4, y, -28, 0, () => {
    m.section('studio', 200, 0.35, () => {
      const [w, d, h] = [5.2, 4.4, 4];
      m.use('steel', 0x2a2d30, { dirt: 0 });
      for (const x of [-w, w]) for (const z of [-d, d]) m.box(x - 0.07, 0, z - 0.07, x + 0.07, h, z + 0.07, 0.01);
      m.box(-w, h - 0.14, d - 0.07, w, h, d + 0.07, 0.01).box(-w, h - 0.14, -d - 0.07, w, h, -d + 0.07, 0.01).box(-w - 0.07, h - 0.14, -d, -w + 0.07, h, d, 0.01).box(w - 0.07, h - 0.14, -d, w + 0.07, h, d, 0.01);
      for (let x = -w; x < w - 0.1; x += w / 2) if (x !== -w / 2 + 99) m.pane([x, 0.05, d], [x + w / 2, 0.05, d], [x + w / 2, h - 0.14, d], [x, h - 0.14, d]);
      for (let z = -d; z < d - 0.1; z += d / 2) m.pane([-w, 0.05, z], [-w, 0.05, z + d / 2], [-w, h - 0.14, z + d / 2], [-w, h - 0.14, z]);
      m.use('carpet', 0x23262c, { dirt: 0 }).plate(rect(-w, -d, w, d), 0.015);
      // Behind the desk: a wall of screens in red and dark blue.
      m.use('painted', 0x121316, { dirt: 0 }).box(-w + 0.1, 0.2, -d + 0.1, w - 0.1, h - 0.2, -d + 0.2, 0.01);
      const r = dice(8);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const x = -w + 0.3 + i * 1.24, k = r(); m.light(k < 0.3 ? RED : k < 0.65 ? 0x3c70c0 : 0x26303c, k < 0.3 ? 1.7 : 1, 2.4).box(x, 0.45 + j * 1.1, -d + 0.2, x + 1.16, 1.47 + j * 1.1, -d + 0.22, 0); if (k > 0.5) { m.light(0xdfe8f2, 1.3, 1); for (let l = 0; l < 3; l++) m.box(x + 0.12, 0.62 + j * 1.1 + l * 0.16, -d + 0.221, x + 0.3 + r() * 0.7, 0.68 + j * 1.1 + l * 0.16, -d + 0.225, 0); } }
      // The desk, a slice of a ring.
      const arc = (r0: number, a0: number, a1: number): P2[] => Array.from({ length: 17 }, (_, i): P2 => { const a = a0 + ((a1 - a0) * i) / 16; return [Math.sin(a) * r0, -2.6 + Math.cos(a) * r0]; });
      const top = [...arc(2.6, -1.2, 1.2), ...arc(1.75, 1.2, -1.2)];
      m.use('paint', 0xe6e8ea, { dirt: 0, rough: 0.3 }).slab(top, 0.98, 1.05, [], true); m.use('painted', 0x24272c, { dirt: 0 }).slab([...arc(2.4, -1.15, 1.15), ...arc(1.95, 1.15, -1.15)], 0, 0.98, [], true); m.light(RED, 3, 7).wall(arc(2.42, -1.12, 1.12), 0.5, 0.62, false, false, true);
      for (const a of [-0.45, 0.45]) { m.put(Math.sin(a) * 1.1, 0, -2.6 + Math.cos(a) * 1.1, (a * 180) / Math.PI, () => chair(m, 0, 0, 0)); m.use('painted', 0x141518, { dirt: 0 }).tube([[Math.sin(a) * 2.1, 1.05, -2.6 + Math.cos(a) * 2.1], [Math.sin(a) * 2.1, 1.3, -2.6 + Math.cos(a) * 2.1], [Math.sin(a) * 1.9, 1.42, -2.6 + Math.cos(a) * 1.9]], 0.01, 6, 0.06).lathe([[0.01, 0], [0.025, 0.02], [0.025, 0.07], [0.01, 0.09]], Math.sin(a) * 1.9, 1.38, -2.6 + Math.cos(a) * 1.9, 12); }
      // Two cameras on their legs, lamps with four doors.
      for (const [x, z, t] of [[-2.2, 2.6, 158], [1.9, 2.8, 205]]) m.put(x, 0, z, t, () => {
        m.use('painted', 0x1b1d20, { dirt: 0.05 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; m.tube([[0, 1.1, 0], [Math.sin(a) * 0.55, 0.04, Math.cos(a) * 0.55]], 0.022, 7); } m.box(-0.11, 1.24, -0.3, 0.11, 1.52, 0.18, 0.03).box(-0.05, 1.1, -0.05, 0.05, 1.25, 0.05, 0.01);
        m.put(0, 1.39, 0.18, 0, () => m.lathe([[0.07, 0], [0.07, 0.2], [0.1, 0.26], [0.09, 0.3], [0.06, 0.24], [0.01, 0.23]], 0, 0, 0, 22), 90); m.box(-0.2, 1.5, -0.2, 0.2, 1.74, -0.17, 0.005); m.light(0x9cc4f0, 1.3, 2).box(-0.18, 1.52, -0.21, 0.18, 1.72, -0.2, 0); m.light(RED, 6, 4).box(-0.02, 1.55, 0.14, 0.02, 1.58, 0.17, 0);
      });
      for (const x of [-3, -1, 1, 3]) m.put(x, 3.5, 1.4, 180, () => { m.use('painted', 0x141518, { dirt: 0 }).box(-0.2, -0.14, -0.2, 0.2, 0.2, 0.06, 0.02).box(-0.02, 0.1, -0.1, 0.02, 0.4, -0.06, 0); m.light(0xfff4e8, 9, 30).quad([-0.16, -0.1, 0.065], [0.16, -0.1, 0.065], [0.16, 0.16, 0.065], [-0.16, 0.16, 0.065]); }, 28);
      m.sign('loop-air', 0, h + 0.5, d + 0.02, 0, 3, 3.4).sign('loop-air', -w - 0.02, h + 0.5, 0, -90, 3, 3.4);
      m.use('painted', 0x121316).box(-1.6, h, d - 0.1, 1.6, h + 0.95, d, 0.01).box(-w, h, -1.6, -w + 0.1, h + 0.95, 1.6, 0.01);
    });
    m.place('clerk', Math.sin(-0.45) * 1.2, 0, -1.5, 0);
    m.place('passer', -3.4, 0, 2.4, 140);
  });
}

/** What the overhang covers: a square with nothing on it but light from above, and one ring of steel. */
function plaza(m: Mason): void {
  const rnd = dice(6);
  m.section('ground', 900, 1.2, () => {
    m.use('paving', 0x84878a, { kind: 'wet', dirt: 0.28 }).plate(rect(-52, -47, 52, 47), 0);
    for (const [x, z] of HOLES) { m.light(RED, 2.4, 3); ring(m, 5.9, 6, 0.008, x, z, 90); m.use('granite', 0x232528, { kind: 'wet', dirt: 0.1 }); ring(m, 4, 5.8, 0.006, x, z, 80); }
    // Lobby glass, two floors high, along the faces that look at the square.
    m.use('steel', 0x8d959a, { dirt: 0.15 }).box(-21.5, 8.3, -40, -16, 8.9, 14, 0.06).box(-21, 8.3, 14, 20, 8.9, 18.4, 0.06); m.light(WHITE, 4, 14);
    for (let z = -38; z < 14; z += 4) m.box(-20, 8.24, z - 0.06, -16.6, 8.3, z + 0.06, 0, 'Y'); for (let x = -14; x < 19; x += 4) m.box(x - 0.06, 8.24, 14.6, x + 0.06, 8.3, 17.6, 0, 'Y');
    m.sign('loop-name', -15.9, 11, -14, 90, 7, 3).sign('loop-name', 4, 11, 13.9, 180, 7, 3);
    m.use('painted', 0x17191c, { dirt: 0.2 }).box(-15.95, 9, -18, -16.1, 13, -10, 0).box(0.2, 9, 14, 7.8, 13, 14.15, 0);
    // The ring: a loop of polished steel as tall as two people, with water in front of it.
    m.use('steel', 0xe2e7ea, { dirt: 0.03, rough: 0.3 });
    m.sheet(96, 16, (s, t) => { const a = s * 6.28318, b = t * 6.28318 + a * 0.5, r = 2.9 + Math.cos(b) * 0.55; return [16.8 + Math.sin(a) * r, 3.35 + Math.cos(a) * r, -21.9 + Math.sin(b) * 0.28]; }, true);
    m.use('granite', 0x1b1d1f, { dirt: 0.05 }).slab(circle(1.5, 40, 16.8, -21.9), 0, 0.3);
    for (const [x, z] of [[42, 12], [42, 0], [42, -12], [-8, -42], [6, -42], [20, -42], [34, -42]]) { m.use('concrete', 0x5c6062, { dirt: 0.3 }).box(x - 1.5, 0, z - 1.5, x + 1.5, 0.45, z + 1.5, 0.05, 'yY'); m.use('soil', 0x4a3c30).plate(rect(x - 1.47, z - 1.47, x + 1.47, z + 1.47), 0.4); m.light(0xffc8a8, 3, 4).box(x - 1.52, 0.03, z - 1.52, x + 1.52, 0.06, z + 1.52, 0, 'yY'); }
  });
  for (const [x, z] of [[42, 12], [42, 0], [42, -12], [-8, -42], [6, -42], [20, -42], [34, -42]]) m.copy('tree', x, 0.4, z, rnd() * 360, [0x4a6a34, 0x3e5e3a, 0x5c7438][Math.floor(rnd() * 3)], [1, 0.9 + rnd() * 0.3, 1]);
  for (const [x, z, t] of [[30, -2, 90], [8, -8, 0], [26, -33, 180]]) m.copy('bench', x, 0, z, t);
  m.section('blade', 1e9, 3, () => { const p = two(74); m.put(p[0] + H + 1, 74, p[1] - H + 3, 90, () => { m.use('painted', 0x17191c, { dirt: 0.3 }).box(-1.9, -11, -0.3, 1.9, 11, 0, 0.05); m.sign('loop-blade', 0, 0, 0.05, 0, 3.3, 3); }); });
  for (const [who, x, z, t] of [['passer', 12, -14, 150], ['guard', -14, -16, 90], ['courier', 33, -26, 210], ['clerk', 21, 6, -160], ['passer', 4, 2, 100]] as const) m.place(who, x, 0, z, t);
}
