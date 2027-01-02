import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { bed, fill, GREENS, hasBollard, hasDrum, hasTable, walls } from '../more.ts';
import { hasBench, hasBush, hasCar, hasPot, hasTree, hasTuft, rail, ring } from '../things.ts';

/** After Canton Tower in Guangzhou: a net of steel with a waist, wound out of two ovals. Strands of light hang from its crown like the branches of a willow. */
const TOP = 262, LEAF = 0x9ae86a, GOLD = 0xffd080;
const COLS = 24;
/** Foot and crown of the same pipe. The crown's oval is turned, which makes the waist. */
const oval = (a: number, rx: number, rz: number, turn: number): P2 => { const [x, z] = [Math.sin(a) * rx, Math.cos(a) * rz], [s, c] = [Math.sin(turn), Math.cos(turn)]; return [x * c + z * s, -x * s + z * c]; };
const WIND = 1.48;
const pipe = (i: number, y: number): P2 => { const a = (i / COLS) * Math.PI * 2, t = y / TOP, [p, q] = [oval(a, 32.5, 28, 0), oval(a + WIND, 27, 22, 0.5)]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
/** The net's outline at a height, and the same drawn in by `by` meters. */
const line = (y: number, by = 0, many = 1): P2[] => Array.from({ length: COLS * many }, (_, k): P2 => { const [x, z] = pipe(k / many, y), l = Math.hypot(x, z), s = (l - by) / l; return [x * s, z * s]; });
const at = ([x, z]: P2, y: number): P3 => [x, y, z];
/** Where there are floors: from, to. Everywhere else the net is empty and one can fly through. */
const PODS: readonly (readonly [number, number])[] = [[8, 30], [84, 108], [150, 166], [214, 258]];
const FLOOR = 4, CORE = 6.2;

export function build(m: Mason): void {
  m.pen.dirt = 0.14;
  hasTree(m, 'willow', 9, 17, 0.14, 3400, 120); hasTree(m, 'tree', 6, 92, 0.15, 2300, 90); hasBush(m, 'bush', 0.55, 240, 4, 0.08); hasTuft(m, 'reed', 0.9, 0.5, 80, 5);
  hasBench(m, 'bench', 2.2, LEAF); hasBollard(m, 'bollard', LEAF); hasDrum(m, 'drum'); hasTable(m, 'table', 2, 0x2c4a30); hasPot(m, 'pot', 11, 1.5, 0x8c8c86); hasCar(m, 'car', GOLD);
  net(m);
  core(m);
  pods(m);
  stair(m);
  strands(m);
  crown(m);
  ground(m);
}

function net(m: Mason): void {
  const ys = Array.from({ length: 41 }, (_, i) => (i / 40) * (TOP + 6));
  m.section('net', 1e9, 3, () => {
    m.use('paint', 0xd6dcd8, { dirt: 0.12, rough: 0.6 });
    for (let i = 0; i < COLS; i++) m.tube(ys.map((y) => at(pipe(i, y), y)), (t) => 0.62 - 0.2 * t, 12);
    // Rings, each tilted a little more than the one below.
    for (let k = 1; k < 38; k++) {
      const y = (k / 38) * TOP, tilt = 1.4 * (k / 38);
      m.use('paint', 0xc6ceca, { dirt: 0.12, rough: 0.6 }).tube(Array.from({ length: COLS * 2 + 1 }, (_, i): P3 => { const h = y + tilt * Math.sin((i / (COLS * 2)) * 6.283 + 1); return at(pipe(i / 2, h), h); }), 0.17, 7, 0, false);
      // One slanting bar in every field.
      const y1 = ((k - 1) / 38) * TOP;
      for (let i = 0; i < COLS; i++) m.tube([at(pipe(i, y1), y1), at(pipe(i + 1, y), y)], 0.2, 7, 0, false);
    }
    // Every knot is a lamp, dark green at the foot and gold under the crown.
    for (let k = 1; k < 38; k += 1) for (let i = 0; i < COLS; i++) { const y = (k / 38) * TOP, p = pipe(i, y), l = Math.hypot(...p), t = k / 38; const c = [0x38c860, 0x7ae060, 0xb8e868, 0xffd880][Math.min(3, Math.floor(t * 4))]; m.light(c, 4.5, 0.8).lathe([[0.01, -0.22], [0.2, 0], [0.01, 0.22]], p[0] * (1 + 0.55 / l), y, p[1] * (1 + 0.55 / l), 6); }
  });
}

/** The shaft in the middle: pale concrete with slots, and two lifts of glass outside it. */
function core(m: Mason): void {
  const shape = circle(CORE, 32).map(([x, z]): P2 => [x * 1.12, z * 0.86]);
  m.section('core', 1e9, 3, () => {
    m.use('concrete', 0xb8beb8, { dirt: 0.25 }).wall(shape, 0, TOP + 8, false, true, true);
    for (let k = 0; k < 64; k++) { const y = 3 + k * 4; for (const a of [0, Math.PI]) { const [x, z] = [Math.sin(a + Math.PI / 2) * CORE * 1.12, Math.cos(a + Math.PI / 2) * CORE * 0.86]; m.light(GOLD, 2.2, 3).box(x - 0.08, y, z - 0.5, x + 0.08, y + 2.6, z + 0.5, 0); } }
    m.use('steel', 0x9aa4a0, { dirt: 0.1 }); for (const s of [-1, 1]) for (const d of [-0.9, 0.9]) m.box(d - 0.06, 6, s * (CORE * 0.86 + 0.12) - 0.06, d + 0.06, TOP - 4, s * (CORE * 0.86 + 0.12) + 0.06, 0, 'yY');
  });
  for (const s of [-1, 1]) m.movers.push({ part: 'car', path: [[0, 1, s * (CORE * 0.86 + 1.4)], [0, 90, s * (CORE * 0.86 + 1.4)], [0, 236, s * (CORE * 0.86 + 1.4)]], seconds: 74 + s * 9, phase: 0.3 + s * 0.2, turn: 0 });
}

function pods(m: Mason): void {
  const hole: P2[] = circle(CORE - 0.2, 32).map(([x, z]): P2 => [x * 1.12, z * 0.86]);
  for (const [n, [y0, y1]] of PODS.entries()) {
    const floors = Math.round((y1 - y0) / FLOOR), last = n === 3;
    for (let f = 0; f < floors; f++) {
      if (last && f > 6) break;
      const y = y0 + f * FLOOR;
      walls(m, line(y, 2.2, 2), line(y + FLOOR, 2.2, 2), y, y + FLOOR, { bay: 1.8, floor: FLOOR, kind: 0, seed: 60 + n, awake: 0.72, far: 1, wall: 0x6a746e, post: 0.03, slab: 0.06, deep: 6 }, f + n * 9);
    }
    m.section('pods', 1e9, 2.2, () => {
      for (let f = 0; f <= floors; f++) { if (last && f > 7) break; const y = y0 + f * FLOOR, edge = line(y, 1.9, 2); m.use('paint', 0xe2e6e2, { dirt: 0.06 }).slab(edge, y - 0.3, y + 0.12, [], true, f === 0 || f === floors ? '' : 'yY'); if (f === 0) { m.light(LEAF, 3, 5).wall(line(y, 1.85, 2), y - 0.34, y - 0.24, false, true, true); } }
      const roof = y0 + (last ? 7 : floors) * FLOOR;
      if (!last) { m.use('paving', 0x6a706c, { kind: 'wet', dirt: 0.25 }).plate(line(roof, 1.9, 2), roof + 0.14, [hole]); }
      // Arms that hold the floors from the pipes.
      m.use('steel', 0xa8b2ae, { dirt: 0.1 }); for (let i = 0; i < COLS; i++) for (const y of [y0, roof]) { const [p, q] = [pipe(i, y), line(y, 2.2)[i]]; m.beam(at(p, y - 0.1), at(q, y - 0.1), 0.2, 0.26, 0, 0); }
    });
    if (!last) { const roof = y0 + floors * FLOOR; m.section('rails', 400, 1.6, () => rail(m, line(roof, 2.4, 2), roof + 0.14, true, 0)); }
    if (n === 1 || n === 2) garden(m, y0 + floors * FLOOR + 0.14, 30 + n);
  }
}
/** A garden on the roof of a pod, inside the net. */
function garden(m: Mason, y: number, seed: number): void {
  const rnd = dice(seed);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283 + 0.3, edge = pipe((a / 6.283) * COLS, y), k = 0.66, [x, z] = [edge[0] * k, edge[1] * k];
    if (Math.hypot(x / 1.12, z / 0.86) < CORE + 1.5) continue;
    m.section('pods', 1e9, 1.2, () => { m.use('granite', 0x6c706c, { dirt: 0.1 }); ring(m, 0.95, 1.2, y + 0.5, x, z, 24); m.wall(circle(1.2, 24, x, z), y, y + 0.5, false, true, true); m.use('soil', 0x4a3c30).plate(circle(0.97, 20, x, z), y + 0.44); m.light(LEAF, 2.8, 3).wall(circle(1.22, 24, x, z), y + 0.04, y + 0.08, false, true, true); });
    if (i % 2) m.copy('willow', x, y + 0.42, z, rnd() * 360, 0x7c9a44, [0.5, 0.52, 0.5]); else for (let k = 0; k < 4; k++) m.copy(k % 2 ? 'bush' : 'reed', x + rnd() * 1.1 - 0.55, y + 0.42, z + rnd() * 1.1 - 0.55, rnd() * 360, GREENS[k]);
  }
}

/** A stair of steel and glass that winds around the core through the empty part of the net, 42 meters of it. */
const STAIR = { y0: 108.14, y1: 145, turns: 4, r0: 7.6, r1: 9.4 } as const;
function stair(m: Mason): void {
  const { y0, y1, turns, r0, r1 } = STAIR, rise = 0.166, many = Math.round((y1 - y0) / rise);
  const spot = (k: number, r: number, up = 0): P3 => { const a = k * turns * 6.283; return [Math.sin(a) * r * 1.02, y0 + k * (y1 - y0) + up, Math.cos(a) * r * 0.96]; };
  m.part('step', 90, () => { m.use('checker', 0xa0a8a4, { dirt: 0.1 }).box(-0.9, -0.05, -0.17, 0.9, 0, 0.17, 0.004); m.light(LEAF, 3, 3).box(-0.85, -0.045, 0.171, 0.85, -0.02, 0.178, 0, 'z'); }, 'same');
  for (let i = 1; i <= many; i++) { const a = (i / many) * turns * 6.283, r = (r0 + r1) / 2; m.copy('step', Math.sin(a) * r * 1.02, y0 + i * rise, Math.cos(a) * r * 0.96, (a * 180) / Math.PI + 90); }
  // It ends at a landing with a door into the core.
  m.section('stair', 1e9, 1.2, () => {
    const deck: P2[] = [...Array.from({ length: 9 }, (_, i): P2 => [Math.sin(i * 0.08) * r1 * 1.02, Math.cos(i * 0.08) * r1 * 0.96]), ...Array.from({ length: 9 }, (_, i): P2 => [Math.sin(0.64 - i * 0.08) * CORE * 1.05, Math.cos(0.64 - i * 0.08) * CORE * 0.82])];
    m.use('checker', 0xa0a8a4, { dirt: 0.1 }).slab(deck, y1 - 0.2, y1, [], true);
    m.put(Math.sin(0.35) * CORE * 1.12, y1, Math.cos(0.35) * CORE * 0.86, 23, () => { m.use('steel', 0x3c443e, { dirt: 0.05 }).box(-0.8, 0, -0.1, 0.8, 2.4, 0.12, 0.02); m.light(LEAF, 4, 6).box(-0.7, 2.45, 0, 0.7, 2.52, 0.14, 0); m.sign('exit', 0, 2.8, 0.16, 0, 0.8); });
  });
  const path = (r: number, up: number): P3[] => Array.from({ length: 181 }, (_, i) => spot(i / 180, r, up));
  m.section('stair', 1e9, 1.5, () => {
    m.use('paint', 0xe2e6e2, { dirt: 0.06 }); for (const r of [r0, r1]) { const [a, b] = [path(r, -0.28), path(r, 0.06)]; for (let i = 0; i < 180; i++) m.quad(a[i], a[i + 1], b[i + 1], b[i], true); }
    m.light(GOLD, 2.6, 4).tube(path(r1 + 0.02, -0.3), 0.04, 5, 0, false);
    // Hangers to the pipes of the core.
    m.use('steel', 0xa8b2ae, { dirt: 0.1 }); for (let i = 4; i < 180; i += 9) { const p = spot(i / 180, r1, -0.15), q = spot(i / 180, CORE * 0.9, -0.15); m.tube([q, p], 0.06, 6); }
  });
  m.section('rails', 400, 1.6, () => { m.use('steel', 0xc8d0cc, { dirt: 0.05 }); for (const r of [r0, r1]) m.tube(path(r, 1.05), 0.028, 8); for (const r of [r0, r1]) { const p = path(r, 0); for (let i = 0; i < 180; i += 2) { m.pane([p[i][0], p[i][1] + 0.1, p[i][2]], [p[i + 2][0], p[i + 2][1] + 0.1, p[i + 2][2]], [p[i + 2][0], p[i + 2][1] + 1, p[i + 2][2]], [p[i][0], p[i][1] + 1, p[i][2]]); } } });
}

/** The branches: cords with small leaves of light. Most hang outside the net from the crown, some inside over the gardens. */
function strands(m: Mason): void {
  const rnd = dice(71);
  m.part('leaf', 420, () => { m.light(0xffffff, 3.4, 0.6).sheet(2, 3, (s, t) => { const w = 0.085 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)); return [(s * 2 - 1) * w, -t * 0.62, 0.05 * Math.sin(t * 2)]; }, true); }, 'same');
  const hang = (x: number, z: number, y: number, long: number, out: P2): void => {
    const pts = Array.from({ length: 7 }, (_, i): P3 => { const t = i / 6, k = 2.4 * Math.sin(Math.min(1, t * 2.4) * 1.571) ** 1.2; return [x + out[0] * k, y - long * t + 0.9 * Math.sin(Math.min(1, t * 5) * 3.1416), z + out[1] * k]; });
    m.section('strands', 900, 9, () => { m.use('steel', 0x46503a, { dirt: 0 }).tube(pts, 0.018, 3, 0, false); });
    const many = Math.round(long * 1.25);
    for (let i = 2; i < many; i++) { const t = i / many, k = t * 6, j = Math.min(5, Math.floor(k)), f = k - j, [p, q] = [pts[j], pts[j + 1]]; const w = 0.7 + rnd() * 0.5; m.copy('leaf', p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, rnd() * 360, t < 0.3 ? 0xffd070 : t < 0.65 ? 0xc4e860 : 0x62d868, [w, w, w]); }
  };
  for (let i = 0; i < 72; i++) { const k = (i / 72) * COLS + rnd() * 0.25, p = pipe(k, 250), l = Math.hypot(...p); hang(p[0] * (1 + 0.6 / l), p[1] * (1 + 0.6 / l), 252, 26 + rnd() ** 1.6 * 62, [p[0] / l, p[1] / l]); }
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.283, r = 10.8 + rnd() * 2, y = i % 2 ? 149.6 : 213.6; hang(Math.sin(a) * r, Math.cos(a) * r * 0.9, y, 8 + rnd() * 20, [0, 0]); }
}

/** Under the open sky inside the last rings: a terrace with a pool of light, and glass cars that ride around the rim. */
function crown(m: Mason): void {
  const y = 242, rnd = dice(5), edge = line(y, 1.9, 2), hole = circle(CORE + 0.05, 32).map(([x, z]): P2 => [x * 1.12, z * 0.86]);
  m.section('terrace', 500, 0.9, () => {
    m.use('planks', 0x9a8060, { kind: 'wet', dirt: 0.08 }).plate(edge, y + 0.13, [hole]);
    m.use('granite', 0x5c625e, { dirt: 0.05 }); m.wall(circle(1, 48).map(([x, z]): P2 => [x * 8.6, z * 7]), y, y + 0.55, false, true, true); m.plate(circle(1, 48).map(([x, z]): P2 => [x * 8.6, z * 7]), y + 0.55, [circle(1, 48).map(([x, z]): P2 => [x * 7.1, z * 5.5])]);
    m.light(LEAF, 3, 6).wall(circle(1, 48).map(([x, z]): P2 => [x * 8.63, z * 7.03]), y + 0.18, y + 0.26, false, true, true);
    m.light(GOLD, 3, 4); for (let i = 0; i < COLS * 2; i += 2) { const p = line(y, 2.6, 2)[i]; m.box(p[0] - 0.1, y + 0.13, p[1] - 0.1, p[0] + 0.1, y + 0.16, p[1] + 0.1, 0, 'y'); }
  });
  m.section('rails', 400, 1.6, () => rail(m, line(y, 2.1, 2), y + 0.13, true, LEAF, 1.25));
  m.section('mast', 1e9, 2.4, () => {
    m.use('paint', 0xd6dcd8, { dirt: 0.12, rough: 0.6 }).plate(hole, TOP + 8);
    m.use('steel', 0xc8d0cc, { dirt: 0.1 });
    for (let k = 0; k < 9; k++) { const [a, b] = [TOP + 8 + k * 6, TOP + 14 + k * 6], [r, q] = [2.7 - k * 0.27, 2.7 - (k + 1) * 0.27]; for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.78, [s, c, s1, c1] = [Math.sin(t), Math.cos(t), Math.sin(t + 1.571), Math.cos(t + 1.571)]; m.tube([[s * r, a, c * r], [s * q, b, c * q]], 0.13, 6).tube([[s * r, a, c * r], [s1 * q, b, c1 * q]], 0.07, 5).tube([[s * q, b, c * q], [s1 * q, b, c1 * q]], 0.07, 5); } }
    m.tube([[0, TOP + 62, 0], [0, TOP + 84, 0]], (t) => 0.3 - 0.22 * t, 10);
    m.light(0xff2418, 7, 4, 'blink').lathe([[0.01, 0.4], [0.32, 0], [0.01, -0.4]], 0, TOP + 84, 0, 10); for (const i of [0, 6, 12, 18]) { const p = pipe(i, TOP + 6); m.lathe([[0.01, 0.3], [0.25, 0], [0.01, -0.3]], p[0], TOP + 6.5, p[1], 10); }
    // The rail for the cars.
    m.use('steel', 0xe2e6e4, { dirt: 0.05 }).tube(Array.from({ length: COLS * 2 + 1 }, (_, i) => at(pipe(i / 2, TOP + 6), TOP + 6)), 0.34, 12, 0, false);
    m.light(GOLD, 3.4, 6).tube(Array.from({ length: COLS * 2 + 1 }, (_, i) => { const p = pipe(i / 2, TOP + 6), l = Math.hypot(...p); return at([p[0] * (1 + 0.36 / l), p[1] * (1 + 0.36 / l)], TOP + 6); }), 0.07, 6, 0, false);
  });
  m.part('pearl', 900, () => {
    m.use('steel', 0xe2e6e4, { dirt: 0 }); for (let i = 0; i < 3; i++) m.put(0, 1.9, 0, i * 60, () => m.tube(Array.from({ length: 25 }, (_, k): P3 => [Math.sin(k * 0.2618) * 1.5, Math.cos(k * 0.2618) * 1.5, 0]), 0.035, 6)); m.tube(Array.from({ length: 25 }, (_, k): P3 => [Math.sin(k * 0.2618) * 1.5, 1.9, Math.cos(k * 0.2618) * 1.5]), 0.05, 6);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) { const q = (a: number, b: number): P3 => { const [u, w] = [(a / 12) * 6.283, (b / 6) * Math.PI]; return [Math.sin(u) * Math.sin(w) * 1.46, 1.9 - Math.cos(w) * 1.46, Math.cos(u) * Math.sin(w) * 1.46]; }; m.pane(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); }
    m.use('veneer', 0xa08050).slab(circle(1.1, 20), 0.9, 1, [], true); m.use('leather', 0x3c5a34); for (const s of [-1, 1]) m.box(-0.8, 1, s * 0.75 - 0.2, 0.8, 1.42, s * 0.75 + 0.2, 0.05); m.light(GOLD, 6, 10).lathe([[0.01, 3.1], [0.16, 3.16], [0.01, 3.22]], 0, 0, 0, 12); m.use('steel', 0xc0c8c4).lathe([[0.5, 0], [0.5, 0.3], [0.3, 0.5]], 0, 0, 0, 16);
  }, 'same');
  const loop = Array.from({ length: COLS * 2 + 1 }, (_, i) => at(pipe(i / 2, TOP + 6), TOP + 6.3));
  for (let i = 0; i < 12; i++) m.movers.push({ part: 'pearl', path: loop, seconds: 240, phase: i / 12, turn: 0, round: true });
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, [x, z] = [Math.sin(a) * 13, Math.cos(a) * 10.4]; m.copy(i % 3 ? 'table' : 'bench', x, y + 0.13, z, (a * 180) / Math.PI); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.9; m.copy('pot', Math.sin(a) * 9.6, y + 0.13, Math.cos(a) * 8, rnd() * 360, 0x5c8a44, [1.3, 1.3, 1.3]); }
  m.section('terrace', 500, 0.9, () => { m.put(0, y, CORE * 0.86, 0, () => { m.use('steel', 0xa8b0ac, { dirt: 0.04 }).box(-1.1, 0.13, 0, 1.1, 2.7, 0.12, 0.02); m.sign('willow-top', 0, 3.3, 0.16, 0, 3.4); }); });
  for (const [who, x, z, d] of [['passer', 11, 8, 40], ['clerk', -12, 4.5, 250], ['passer', -6, 11.4, 190], ['guard', 2.4, 7.4, 20]] as const) m.place(who, x, y + 0.13, z, d);
}

function ground(m: Mason): void {
  const rnd = dice(4), low = line(0, 2.2, 2), hole = circle(CORE - 0.1, 32).map(([x, z]): P2 => [x * 1.12, z * 0.86]);
  m.section('ground', 900, 1.2, () => {
    m.use('paving', 0x868a86, { kind: 'wet', dirt: 0.3 }).plate(rect(-38, -37.6, 38, 37.6), 0, [line(0, 1, 2)]);
    m.use('terrazzo', 0xa8b0a8, { kind: 'polished', dirt: 0.04 }).plate(line(0, 1, 2), 0.02, [hole]);
    m.use('paint', 0xe2e6e2, { dirt: 0.04 }).plate(line(8, 2, 2), 7.66, [hole], false);
    // Feet of the pipes.
    for (let i = 0; i < COLS; i++) { const [x, z] = pipe(i, 0); m.use('granite', 0x5c605c, { dirt: 0.15 }).lathe([[1.1, 0], [1.1, 0.3], [0.8, 0.55]], x, 0, z, 20); m.light(0x38c860, 3.4, 3).lathe([[1.13, 0.05], [1.13, 0.12]], x, 0, z, 20); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bed(m, Math.min(sx * 26, sx * 37), Math.min(sz * 27, sz * 36.5), Math.max(sx * 26, sx * 37), Math.max(sz * 27, sz * 36.5), 0, 0.5, 0x6c706c, LEAF);
    // Rings in the floor of the hall, like a stone in a pond.
    m.light(LEAF, 2, 1); for (let k = 0; k < 5; k++) for (const s of [0, 1]) m.tube(Array.from({ length: 25 }, (_, i): P3 => { const a = s * 3.14 + k * 0.5 + i * 0.1, r = 9 + k * 2.4; return [Math.sin(a) * r, 0.022, Math.cos(a) * r * 0.86]; }), 0.03, 4);
    m.light(0xfff0d8, 8, 8); for (let i = 0; i < 40; i++) { const a = i * 0.157, r = i % 2 ? 11 : 17; m.plate(circle(0.2, 10, Math.sin(a) * r, Math.cos(a) * r * 0.84), 7.65, [], false); }
  });
  // Glass around the hall, eight meters high.
  const up = line(7.7, 2.2, 2);
  for (let i = 0; i < low.length; i++) { const j = (i + 1) % low.length, door = low[i][1] > 20 && Math.abs(low[i][0] + low[j][0]) < 9, foot = door ? 3.35 : 0.05; m.pane(at(low[i], foot), at(low[j], foot), at(up[j], 7.7), at(up[i], 7.7)); m.section('ground', 900, 2, () => { m.use('steel', 0xa8b2ae, { dirt: 0.08 }).beam(at(low[i], 0), at(up[i], 7.7), 0.07, 0.24, 0, 0); m.beam(at(low[i], 3.35), at(low[j], 3.35), 0.08, 0.08, 0, 0); }); }
  for (const x of [-2.6, 2.6]) m.copy('drum', x, 0.02, 22.4);
  m.section('ground', 900, 0.8, () => { m.sign('willow-name', 0, 5.6, 23.4, 0, 9); const c: P2[] = Array.from({ length: 21 }, (_, i): P2 => { const a = -0.7 + i * 0.07; return [Math.sin(a) * 9.6 * 1.1, Math.cos(a) * 9.6 * 0.95]; }); const back = c.map(([x, z]): P2 => [x * 0.91, z * 0.91]).toReversed(); m.use('veneer', 0xa88458, { dirt: 0 }).slab([...c, ...back], 0.02, 1.05, [], true); m.light(LEAF, 3, 5).tube(c.map(([x, z]): P3 => [x * 1.004, 0.1, z * 1.004]), 0.03, 5); m.sign('lifts', 0, 3.4, CORE * 0.86 + 0.3); });
  m.place('clerk', 1.4, 0.02, 7.9, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [a, b, c, d] = [Math.min(sx * 26, sx * 37), Math.min(sz * 27, sz * 36.5), Math.max(sx * 26, sx * 37), Math.max(sz * 27, sz * 36.5)]; m.copy('willow', (a + c) / 2, 0.44, (b + d) / 2, rnd() * 360, 0x6c8a3c, [1, 1, 1]); fill(m, ['bush', 'reed', 'reed'], a, b, c, d, 0.44, 1.1, sx * 3 + sz + 20); m.copy('bench', sx * 22, 0, sz * 33, sz > 0 ? 180 : 0); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.copy('tree', s * 34, 0, -18 + i * 12, rnd() * 360, GREENS[i], [0.9, 0.95, 0.9]);
  for (let i = 0; i < 8; i++) m.copy('bollard', -12 + (i % 4) * 8, 0, i < 4 ? 28 : 35);
  for (const [who, x, z, d] of [['passer', -4, 28, 160], ['courier', 9, 31, 200], ['passer', -15, 6, 60], ['passer', 12, -11, 300], ['guard', 6.4, 20, 180]] as const) m.place(who, x, 0.02, z, d);
}
