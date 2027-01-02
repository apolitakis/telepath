import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { basin, bed, fill, GREENS, hasBollard, hasDrum, hasLounger, hasPalm, hasParasol, hasTable } from '../more.ts';
import { hasBench, hasBush, hasCar, hasLift, hasPot, hasTree, hasTuft, rail } from '../things.ts';

/** After Marina Bay Sands in Singapore: three towers on spread legs carry a ship with a pool along its rail. Under the legs runs a canal with boats. */
const FLOOR = 3.3, N = 52, H = N * FLOOR, W = 11.5, THICK = 10.5;
const DECK = 186, LONG = 69, MID = 7;
const TEAL = 0x6ae8e0, WARM = 0xffd2a0;
const TOWERS = [-35, 0, 35];
const ease = (y: number): number => Math.max(0, 1 - y / 95) ** 1.7;
const front = (y: number): number => THICK + 10 * ease(y);
const back = (y: number): number => -(THICK + 17 * ease(y));
/** Half the ship's width at a place along it. */
const beamOf = (x: number): number => 19 * Math.max(0, 1 - Math.abs((x - MID) / LONG) ** 3) ** 0.55;
const hull = (grow = 0): P2[] => {
  const many = 56, xs = Array.from({ length: many + 1 }, (_, i) => MID - LONG * Math.cos((i / many) * Math.PI) * 0.999);
  return [...xs.map((x): P2 => [x, beamOf(x) + grow]), ...xs.toReversed().slice(1, -1).map((x): P2 => [x, -beamOf(x) - grow])];
};

export function build(m: Mason): void {
  m.pen.dirt = 0.12;
  hasTree(m, 'tree', 6.5, 71, 0.15, 2600, 90);
  hasPalm(m, 'palm', 6.4, 3); hasPalm(m, 'palm2', 5, 8);
  hasBush(m, 'bush', 0.55, 260, 4, 0.08, 60); hasTuft(m, 'reed', 0.8, 0.5, 80, 5);
  hasBush(m, 'green', 0.6, 90, 9, 0.13, 260);
  hasLounger(m); hasParasol(m); hasTable(m, 'table', 3, 0x2a4a4c); hasBollard(m); hasDrum(m, 'drum', WARM, 0xb0a080);
  hasBench(m, 'bench', 2.2, TEAL); hasPot(m, 'pot', 14, 1.6, 0x9a9488); hasCar(m, 'car', WARM); hasLift(m, 'lift', 0xb09a70);
  for (const x of TOWERS) tower(m, x);
  hall(m);
  ship(m);
  deck(m);
  plaza(m);
}

function tower(m: Mason, x: number): void {
  const [l, r] = [x - W, x + W], seed = 500 + x;
  const rnd = dice(seed);
  const hotel = { bay: 3.83, floor: FLOOR, kind: 3 as const, seed, awake: 0.46, far: 1 as const, wall: 0x50585c, deep: 7 };
  const city = { ...hotel, bay: 1.92, kind: 0 as const, awake: 0.4, wall: 0x3c464c, post: 0.03, slab: 0.05, deep: 7 };
  for (let f = 0; f < N; f++) {
    const [y, y1] = [f * FLOOR, (f + 1) * FLOOR], [z, z1, b, b1] = [front(y), front(y1), back(y), back(y1)];
    if (f > 1) m.glass([l, y, z], [r, y, z], [r, y1, z1], [l, y1, z1], city, 0, f);
    m.glass([r, y, b], [l, y, b], [l, y1, b1], [r, y1, b1], hotel, 0, f);
    // The sides that look at each other over the hall.
    if (z1 - THICK > 0.7 && f > 1) {
      m.glass([r, y, z - THICK], [l, y, z - THICK], [l, y1, z1 - THICK], [r, y1, z1 - THICK], { ...hotel, kind: 0, bay: 3.83, seed: seed + 1, awake: 0.7, post: 0.05, slab: 0.08 }, 0, f);
      m.glass([l, y, b + THICK], [r, y, b + THICK], [r, y1, b1 + THICK], [l, y1, b1 + THICK], { ...hotel, kind: 0, bay: 3.83, seed: seed + 2, awake: 0.7, post: 0.05, slab: 0.08 }, 0, f);
    }
  }
  m.section('blades', 1e9, 3, () => {
    // The narrow ends are pale stone. They show the legs coming together.
    for (const s of [-1, 1]) for (let f = 0; f < N; f++) {
      const [y, y1] = [f * FLOOR, (f + 1) * FLOOR], e = x + s * (W + 0.25);
      for (const [o, o1, i, i1] of [[front(y), front(y1), Math.max(0, front(y) - THICK), Math.max(0, front(y1) - THICK)], [Math.min(0, back(y) + THICK), Math.min(0, back(y1) + THICK), back(y), back(y1)]]) {
        m.use('panel', 0xc6c8c6, { dirt: 0.14 });
        const q: P3[] = [[e, y, o + 0.3], [e, y, i], [e, y1, i1], [e, y1, o1 + 0.3]];
        m.quad(...((s > 0 ? q : [q[1], q[0], q[3], q[2]]) as [P3, P3, P3, P3]));
        for (const [u, u1, w] of [[o + 0.3, o1 + 0.3, 1], [i, i1, -1]]) { const k: P3[] = [[e - s * 0.5, y, u], [e, y, u], [e, y1, u1], [e - s * 0.5, y1, u1]]; m.quad(...((s * w > 0 ? k : [k[1], k[0], k[3], k[2]]) as [P3, P3, P3, P3])); }
        // A strip of corridor windows up the middle of each leg.
        const c = (o + i) / 2, c1 = (o1 + i1) / 2, g: P3[] = [[e + s * 0.02, y + 0.5, c + 0.5], [e + s * 0.02, y + 0.5, c - 0.5], [e + s * 0.02, y1 - 0.5, c1 - 0.5], [e + s * 0.02, y1 - 0.5, c1 + 0.5]];
        m.light(rnd() < 0.8 ? WARM : 0xa8d0ff, 0.5 + rnd() * 1.4, 1).quad(...((s > 0 ? g : [g[1], g[0], g[3], g[2]]) as [P3, P3, P3, P3]));
      }
    }
    // A line of light runs down the edge of each blade, from the ship to the ground.
    m.light(TEAL, 3.2, 3);
    const ys = Array.from({ length: 27 }, (_, i) => (i / 26) * H);
    for (const s of [-1, 1]) { m.tube(ys.map((y): P3 => [x + s * (W + 0.3), y, front(y) + 0.34]), 0.085, 6); m.tube(ys.map((y): P3 => [x + s * (W + 0.3), y, back(y) - 0.04]), 0.085, 6); }
  });
  m.section('fins', 1e9, 3.4, () => {
    m.use('steel', 0x9aa6aa, { dirt: 0.1 });
    for (let i = 0; i <= 12; i++) for (let k = 0; k < 13; k++) { const [y, y1] = [k ? k * 13.2 : 6.6, (k + 1) * 13.2], q = l + (i / 12) * 2 * W; m.beam([q, y, front(y) + 0.25], [q, y1, front(y1) + 0.25], 0.07, 0.5, 0, 0); }
    for (let f = 2; f <= N; f += 1) { const y = f * FLOOR, z = front(y); m.use('steel', 0x7c878c, { dirt: 0.1 }).box(l, y - 0.12, z - 0.05, r, y + 0.1, z + 0.2, 0, 'z'); }
  });
  m.section('balconies', 1e9, 3, () => {
    for (let f = 1; f < N; f++) {
      const y = f * FLOOR, z = back(y);
      m.use('paint', 0xb8bcba, { dirt: 0.12 }).box(l, y - 0.2, z - 1.7, r, y + 0.04, z + 0.1, 0, 'Z');
      m.use('paint', 0x8a8e8c, { dirt: 0.1 }).box(l, y, z - 1.72, r, y + 0.5, z - 1.35, 0, 'yY');
      m.use('soil', 0x3a3028).plate(rect(l + 0.02, z - 1.7, r - 0.02, z - 1.37), y + 0.44);
      for (let k = 0; k < 6; k++) m.use('paint', 0xb0b4b2, { dirt: 0.1 }).box(l + k * 3.83 - 0.06, y, z - 1.35, l + k * 3.83 + 0.06, y + FLOOR - 0.2, z, 0, 'yYZ');
    }
  });
  for (let f = 1; f < N; f++) for (let k = 0; k < 9; k++) { if (rnd() < 0.34) continue; const s = 0.7 + rnd() * 0.5; m.copy('green', l + 1 + k * 2.6 + rnd() * 1.4, f * FLOOR + 0.4, back(f * FLOOR) - 1.55, rnd() * 360, GREENS[Math.floor(rnd() * 5)], [s * 1.3, s * 0.9, s * 0.7]); }
  // The tall gap between the legs, closed with glass on a net of steel.
  for (const s of [-1, 1]) {
    const e = x + s * W, inner = Math.abs(x + s * W) < 40;
    for (let k = inner ? 6 : 0; k < 28; k++) {
      const [y, y1] = [k * FLOOR, (k + 1) * FLOOR], [a, a1, b, b1] = [front(y) - THICK, front(y1) - THICK, back(y) + THICK, back(y1) + THICK];
      if (a1 < 0.1) break;
      if (k || inner) m.pane([e, y, a], [e, y, b], [e, y1, b1], [e, y1, a1]); else m.pane([e, y + 3.2, a], [e, y + 3.2, b], [e, y1 + 0.01, b1], [e, y1 + 0.01, a1]);
      m.section('net', 900, 3, () => { m.use('steel', 0xb8b4a8, { dirt: 0.06 }).box(e - 0.09, y1 - 0.09, b1, e + 0.09, y1 + 0.09, a1, 0, 'zZ'); });
    }
    m.section('net', 900, 3, () => { m.use('steel', 0xb8b4a8, { dirt: 0.06 }); for (const z of [-12, -7, -2, 3]) { let top = 0; while (top < 92 && front(top) - THICK > z && back(top) + THICK < z) top += 1.5; m.box(e - 0.07, inner ? 20 : 0, z - 0.07, e + 0.07, top, z + 0.07, 0, 'yY'); } });
  }
  // Columns between the roof and the ship lean apart like hands.
  m.section('struts', 1e9, 2, () => {
    m.use('paving', 0x56595c, { kind: 'wet', dirt: 0.35 }).plate(rect(l - 0.4, -THICK - 0.3, r + 0.4, THICK + 0.3), H + 0.02);
    m.use('steel', 0xd2d6d6, { dirt: 0.08 });
    for (const a of [-7.5, 0, 7.5]) for (const z of [-7, 7]) for (const s of [-1, 1]) m.tube([[x + a, H, z], [x + a + s * 2.6, DECK - 4.4, z + Math.sign(z) * 1.2]], 0.34, 12);
    m.use('painted', 0x70767a, { dirt: 0.3 }).box(x - 5, H, -3.4, x + 5, H + 4.6, 3.4, 0.05, 'y');
    for (let i = 0; i < 14; i++) m.box(x - 4.8 + i * 0.7, H + 0.5, 3.4, x - 4.4 + i * 0.7, H + 4, 3.5, 0, 'z');
    m.light(WARM, 4, 12); for (const z of [-9.5, 9.5]) m.box(x - 10, H + 0.05, z - 0.08, x + 10, H + 0.16, z + 0.08, 0, 'y');
  });
  for (const z of [-1, 1]) m.movers.push({ part: 'car', path: z > 0 ? [0, 0.3, 0.6, 1].map((t): P3 => { const y = 7 + t * 74; return [x + 8.4, y, front(y) - THICK - 1.3]; }) : [0, 0.3, 0.6, 1].map((t): P3 => { const y = 7 + t * 70; return [x - 8.4, y, back(y) + THICK + 1.3]; }), seconds: 46 + (x + z * 7) * 0.1, phase: rnd(), turn: 0 });
}

/** The floor between the legs: a canal with boats, two bridges, and a cloud of steel rods in each tower. */
function hall(m: Mason): void {
  const rnd = dice(31), END = 46.5, TOP = 19.8;
  const [Z0, Z1] = [-17, 10];
  m.section('hall', 260, 0.9, () => {
    m.use('terrazzo', 0xb0a898, { kind: 'polished', dirt: 0.02, rough: 0.8 }).plate([[-END, 21], [END, 21], [END, -28], [-END, -28]], 0.03, [[[-41, -3], [41, -3], [41, -9], [-41, -9]]]);
    basin(m, -41, -9, 41, -3, 0.03, 0.45, 0x2a2826, WARM, 0.18);
  });
  // Between the towers the hall has walls and a roof of glass.
  for (const [a, b] of [[-23.5, -11.5], [11.5, 23.5]]) {
    for (const [z, s] of [[18, 1], [-25, -1]]) {
      for (let i = 0; i < 4; i++) { const [p, q] = [a + i * 3, a + (i + 1) * 3], foot = i === 1 || i === 2 ? 3.35 : 0.05; m.pane([p, foot, z], [q, foot, z], [q, 10, z], [p, 10, z]).pane([p, 10, z], [q, 10, z], [q, TOP, z], [p, TOP, z]); }
      m.section('frames', 600, 1.5, () => { m.use('steel', 0xb8b4a8, { dirt: 0.05 }); for (let i = 0; i <= 4; i++) m.box(a + i * 3 - 0.06, 0, z - s * 0.5, a + i * 3 + 0.06, TOP, z, 0.01, 'y'); for (const y of [3.35, 10, TOP]) m.box(a, y - 0.07, z - 0.15, b, y + 0.07, z + 0.08, 0); });
      m.copy('drum', (a + b) / 2, 0.03, z);
      m.section('canopy', 900, 1, () => { m.use('steel', 0x8c8474, { dirt: 0.1 }).box(a + 1, 4.1, z, b - 1, 4.35, z + s * 5, 0.04); m.light(WARM, 4, 5); for (let i = 0; i < 5; i++) m.box(a + 2 + i * 2 - 0.5, 4.07, z + s * 1, a + 2 + i * 2 - 0.4, 4.1, z + s * 4.5, 0, 'Y'); });
    }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { const [p, q, u, w] = [a + i * 3, a + (i + 1) * 3, -25 + (k * 43) / 6, -25 + ((k + 1) * 43) / 6]; m.pane([p, TOP, w], [q, TOP, w], [q, TOP, u], [p, TOP, u]); }
    m.section('frames', 600, 2, () => { m.use('steel', 0xc8c4b8, { dirt: 0.05 }); for (let k = 0; k <= 12; k++) m.box(a, TOP - 0.5, -25 + (k * 43) / 12 - 0.07, b, TOP - 0.05, -25 + (k * 43) / 12 + 0.07, 0); m.light(WARM, 2.4, 2); for (let k = 0; k <= 12; k += 2) m.box(a, TOP - 0.54, -25 + (k * 43) / 12 - 0.03, b, TOP - 0.5, -25 + (k * 43) / 12 + 0.03, 0, 'Y'); });
    // Walls where the legs end and the glass begins.
    m.section('hall', 400, 1.2, () => { for (const [x, s] of [[a, 1], [b, -1]]) for (const [z0, z1] of [[8, 18], [-25, -15]]) m.use('veneer', 0xa8845c, { dirt: 0 }).box(x - 0.3 * Math.max(0, -s) , 0, z0, x + 0.3 * Math.max(0, s), TOP, z1, 0, 'y'); });
  }
  // The feet of the legs: shops behind slats of wood, lifts, the desk.
  for (const x of TOWERS) m.section('hall', 260, 0.7, () => {
    for (const [z, s] of [[Z1, -1], [Z0, 1]]) {
      const at = z - s * 0.4;
      m.use('veneer', 0xa8845c, { dirt: 0 }).box(x - W, 0, Math.min(z, at), x + W, 2 * FLOOR, Math.max(z, at), 0, 'y');
      for (let i = 0; i < 58; i++) m.box(x - W + 0.2 + i * 0.4 - 0.05, 2.9, Math.min(z, z + s * 0.14), x - W + 0.2 + i * 0.4 + 0.05, 2 * FLOOR - 0.1, Math.max(z, z + s * 0.14), 0, 'yY');
      m.light(WARM, 3, 6).box(x - W, 2.8, Math.min(z, z + s * 0.2), x + W, 2.86, Math.max(z, z + s * 0.2), 0);
    }
    m.use('veneer', 0xa8845c, { dirt: 0 });
  });
  for (const x of TOWERS) { for (let i = 0; i < 4; i++) m.copy('lift', x - 6 + i * 4, 0.03, Z0 + 0.02); m.section('hall', 260, 1, () => m.sign('lifts', x, 3.5, Z0 + 0.3)); }
  m.section('hall', 200, 0.4, () => {
    // The desk, a hull of pale wood.
    const c: P2[] = Array.from({ length: 29 }, (_, i): P2 => { const t = (i / 28) * 2 - 1; return [t * 5.4, 4.9 - 1.3 * (1 - t * t)]; });
    const shape = [[5.2, 5.5], [-5.2, 5.5], ...c] as P2[];
    m.use('veneer', 0xc8a070, { dirt: 0 }).slab(shape.toReversed(), 0.03, 1.02, [], true).slab(shape, 0.03, 1.02, [], true);
    m.use('marble', 0xe0dcd2, { dirt: 0, rough: 0.6 }).plate(shape, 1.06).plate(shape, 1.02, [], false).wall(shape, 1.02, 1.06).wall(shape.toReversed(), 1.02, 1.06);
    m.light(TEAL, 3, 5).tube(c.map(([x, z]): P3 => [x, 0.12, z - 0.03]), 0.025, 6);
    m.sign('ship-desk', 0, 3.4, Z1 - 0.3, 180, 3.4);
  });
  for (const x of [-2, 1.6]) m.place('clerk', x, 0.03, 6.6, 180);
  // Bridges over the canal, and shops' lights along it.
  for (const x of [-17.5, 17.5]) {
    const line = Array.from({ length: 15 }, (_, i): [number, number] => { const t = i / 14; return [-10.4 + t * 8.8, 0.06 + 0.95 * Math.sin(t * Math.PI)]; });
    m.section('hall', 260, 0.6, () => {
      for (let i = 0; i < 14; i++) { const [[z, y], [z1, y1]] = [line[i], line[i + 1]]; m.use('planks', 0x8a6444, { dirt: 0.05 }).quad([x - 1.8, y1, z1], [x - 1.8, y, z], [x + 1.8, y, z], [x + 1.8, y1, z1], true); m.use('paint', 0x8c1f16, { dirt: 0, rough: 0.6 }); for (const s of [-1.8, 1.8]) m.beam([x + s, y - 0.1, z], [x + s, y1 - 0.1, z1], 0.14, 0.3, 0, 0); }
      for (const s of [-1.8, 1.8]) { m.use('paint', 0x8c1f16, { dirt: 0, rough: 0.6 }).tube(line.map(([z, y]): P3 => [x + s, y + 1.0, z]), 0.05, 10); for (let i = 0; i < 15; i += 2) m.tube([[x + s, line[i][1], line[i][0]], [x + s, line[i][1] + 1, line[i][0]]], i % 14 ? 0.022 : 0.075, 8); m.tube(line.map(([z, y]): P3 => [x + s, y + 0.5, z]), 0.025, 6); }
    });
  }
  m.part('lantern', 200, () => { m.light(0xff5030, 2.4, 9).lathe([[0.07, -0.2], [0.17, -0.1], [0.19, 0], [0.17, 0.1], [0.07, 0.2]], 0, 0, 0, 16); m.use('painted', 0x181412).lathe([[0.075, 0.2], [0.075, 0.24], [0.01, 0.24]], 0, 0, 0, 10).lathe([[0.075, -0.24], [0.075, -0.2]], 0, 0, 0, 10).tube([[0, 0.24, 0], [0, 0.42, 0]], 0.006, 4); }, 'same');
  m.part('boat', 200, () => {
    m.use('planks', 0x6a4630, { dirt: 0.1 });
    const at = (s: number, t: number, k: number): P3 => { const u = t * 2 - 1, w = 0.72 * (1 - Math.abs(u) ** 3.4) ** 0.7 * k, a = s * Math.PI; return [u * 3.1, 0.36 * k + 0.42 * u * u * k - 0.42 * k * Math.sin(a) ** 0.6 * (1 - u ** 4 * 0.6), Math.cos(a) * w]; };
    m.sheet(14, 26, (s, t) => at(s, t, 1), true);
    for (const s of [0, 1]) m.tube(Array.from({ length: 27 }, (_, i): P3 => at(s, i / 26, 1)), 0.045, 6);
    for (const x of [-1.3, 0, 1.3]) m.box(x - 0.16, 0.2, -0.62, x + 0.16, 0.25, 0.62, 0.01);
    m.use('planks', 0x3c2a20); for (const x of [-1.9, 1.9]) m.tube([[x, 0.1, 0], [x, 1.75, 0]], 0.03, 8);
    m.use('cloth', 0xd8cdb0, { dirt: 0 }).sheet(10, 10, (s, t) => [(t - 0.5) * 3.9, 1.72 + 0.42 * Math.sin(s * Math.PI), (s - 0.5) * 1.5], true);
  }, 'same');
  for (const [x, z, t] of [[-29, -7, 4], [-6, -5.2, 176], [9, -7.1, 8], [31, -5.6, -5]]) { m.copy('boat', x, -0.06, z, t); for (const s of [-1.9, 1.9]) m.copy('lantern', x + s * Math.cos((t * Math.PI) / 180), 1.28, z - s * Math.sin((t * Math.PI) / 180)); }
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) m.copy('lantern', -36 + i * 8, 4.1 + (i % 2) * 0.5, -6 + s * 2.2);
  m.section('hall', 260, 3, () => { m.use('painted', 0x181412); for (const s of [-1, 1]) m.tube(Array.from({ length: 37 }, (_, i): P3 => [-40 + i * (80 / 36), 4.9 + 0.35 * Math.cos(i * 1.7), -6 + s * 2.2]), 0.01, 4, 0, false); });
  // A cloud of rods hangs in every tower. From below it turns into a whale.
  m.part('rod', 320, () => { m.use('steel', 0xe2dccc, { dirt: 0, rough: 0.5 }).tube([[0, 0, -0.85], [0, 0, 0.85]], 0.022, 6); m.light(WARM, 5, 4).box(-0.026, -0.026, 0.84, 0.026, 0.026, 0.9, 0); }, 'same');
  for (const x of TOWERS) for (let i = 0; i < 330; i++) {
    const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u) * (0.7 + 0.3 * rnd());
    const fat = (1 - 0.55 * Math.max(0, u)) * (u > 0.7 ? 0.5 : 1);
    m.put(x + Math.cos(a) * r * 3.1 * fat, 30 + u * 9, -3.5 + Math.sin(a) * r * 2.6 * fat, rnd() * 360, () => m.copy('rod', 0, 0, 0), (rnd() - 0.5) * 120);
  }
  for (const [x, z] of [[-43.5, 4], [-43.5, -13], [43.5, 4], [43.5, -13], [-26, 6], [26, 6], [-9.5, 6.6], [9.5, 6.6]]) m.copy('pot', x, 0.03, z, rnd() * 360, 0x4c7040, [1.4, 1.5, 1.4]);
  for (const x of [-34, -27, 27, 34, 21]) { m.copy('table', x, 0.03, 2.8 + rnd(), rnd() * 360); }
  for (const x of [-36, -8, 8, 36]) m.copy('bench', x, 0.03, -11.4, 180);
  for (const [who, x, z, d] of [['passer', 14, 2, 210], ['passer', -17.5, -6, 180], ['courier', -12, 9, 160], ['guard', 24, -13, 20], ['clerk', -30.6, 4.6, 120], ['passer', 39, -1.8, 200]] as const) m.place(who, x, x === -17.5 ? 1.02 : 0.03, z, d);
}

function ship(m: Mason): void {
  const line = hull();
  m.section('hull', 1e9, 1.8, () => {
    m.use('metal', 0xb4bcc0, { dirt: 0.12, rough: 0.9 });
    m.sheet(20, 92, (s, t) => {
      const x = MID - LONG * Math.cos(t * Math.PI) * 0.999, w = beamOf(x) + 0.35, a = s * Math.PI, deep = 6.6 * Math.max(0, 1 - Math.abs((x - MID) / LONG) ** 2.6) ** 0.7;
      return [x, DECK - 1.15 - deep * Math.sin(a) ** 0.75, -Math.cos(a) * w * (0.86 + 0.14 * Math.abs(Math.cos(a)))];
    }, true);
    m.use('paint', 0xe2e6e6, { dirt: 0.06 }).wall(hull(0.38), DECK - 1.2, DECK + 0.12, false, true, true).wall(hull(0.1).toReversed(), DECK - 0.1, DECK + 0.12, false, true, true);
    m.light(TEAL, 3.6, 5).wall(hull(0.41), DECK - 1.3, DECK - 1.16, false, true, true);
    // Ribs under the keel, with lamps that wash it.
    for (let i = 1; i < 30; i++) { const x = MID - LONG + (i * LONG) / 15, w = beamOf(x), deep = 6.6 * Math.max(0, 1 - Math.abs((x - MID) / LONG) ** 2.6) ** 0.7; m.use('steel', 0x8e989c, { dirt: 0.1 }).tube(Array.from({ length: 15 }, (_, k): P3 => { const a = (k / 14) * Math.PI; return [x, DECK - 1.25 - deep * Math.sin(a) ** 0.75, -Math.cos(a) * w * (0.86 + 0.14 * Math.abs(Math.cos(a)))]; }), 0.09, 5, 0, false); if (i % 3 === 0) m.light(0xdff6ff, 9, 40).box(x - 0.3, DECK - 1.5 - deep, -0.3, x + 0.3, DECK - 1.36 - deep, 0.3, 0); }
    m.light(0xff2418, 6, 3, 'blink'); for (const x of [MID - LONG + 0.5, MID + LONG - 0.5]) m.lathe([[0.01, 0.3], [0.25, 0], [0.01, -0.3]], x, DECK + 0.5, 0, 10);
  });
  m.section('signs', 1e9, 3, () => { m.sign('ship-name', 42, DECK - 4.2, beamOf(42) * 0.96 + 0.7, 0, 15); m.use('steel', 0x6c757b); for (const x of [36, 48]) m.beam([x, DECK - 1.2, beamOf(x)], [x, DECK - 4, beamOf(42) * 0.96 + 0.6], 0.1, 0.1, 0, 0); });
  m.section('rails', 500, 1.6, () => rail(m, line.filter((_, i) => i % 2 === 0).map(([x, z]): P2 => [x * 0.997, z * 0.985]), DECK + 0.02, true, 0, 1.2));
}

const POOL = { x0: -33, x1: 40, z0: 5, z1: 14 } as const;
function deck(m: Mason): void {
  const rnd = dice(77), y = DECK, { x0, x1, z0, z1 } = POOL;
  const hole: P2[] = [[x0, z1 + 1.1], [x1, z1 + 1.1], [x1, z0], [x0, z0]];
  m.section('deck', 700, 1, () => {
    m.use('planks', 0x9a7c5c, { kind: 'wet', dirt: 0.08 }).plate(hull(0.05), y, [hole]);
    // The pool. Its far edge is lower than the water, so the city starts where the water ends.
    m.use('tiles', 0x2a5a68, { dirt: 0 }).wall(rect(x0, z0, x1, z1 + 1.1), y - 1.4, y, true);
    m.use('granite', 0x3a4448, { dirt: 0 }).box(x0, y - 1.4, z1, x1, y - 0.06, z1 + 0.3, 0.02, 'y');
    m.use('concrete', 0x1c5866, { kind: 'water', dirt: 0 }).plate(rect(x0, z0, x1, z1), y - 0.05).plate(rect(x0, z1 + 0.3, x1, z1 + 1.1), y - 0.9);
    m.light(TEAL, 3.2, 9).box(x0, y - 0.12, z0, x1, y - 0.07, z0 + 0.03, 0, 'z').box(x0, y - 0.5, z1 + 0.3, x1, y - 0.44, z1 + 0.33, 0, 'z');
    for (const x of [x0, x1 - 0.03]) m.box(x, y - 0.12, z0, x + 0.03, y - 0.07, z1, 0);
    m.use('granite', 0xa8a498, { dirt: 0.04 }).box(x0 - 0.6, y - 0.1, z0 - 0.6, x1 + 0.6, y + 0.03, z0, 0.02, 'y').box(x0 - 0.6, y - 0.1, z0, x0, y + 0.03, z1 + 1.1, 0.02, 'y').box(x1, y - 0.1, z0, x1 + 0.6, y + 0.03, z1 + 1.1, 0.02, 'y');
    m.use('steel', 0xd0d4d6, { dirt: 0 }); for (const x of [-20, 10]) for (const s of [-0.28, 0.28]) m.tube([[x + s, y - 1, z0 + 0.15], [x + s, y + 0.75, z0 + 0.15], [x + s, y + 0.8, z0 - 0.15], [x + s, y, z0 - 0.4]], 0.022, 8, 0.12);
    // Beds down the middle of the ship.
    for (let i = 0; i < 6; i++) { const a = -33 + i * 12.6; bed(m, a, -2.4, a + 9.4, -0.4, y, 0.5, 0x8c887c, WARM); }
    // Signs of a landing place on the bow.
    m.use('paint', 0xe8e4d8, { dirt: 0.3 }); for (const [r0, r1] of [[6.1, 6.4], [3.4, 3.55]]) m.plate(circle(r1, 64, 56, 0), y + 0.012, [circle(r0, 64, 56, 0)]);
    m.light(TEAL, 3, 3); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; m.box(56 + Math.sin(a) * 6.9 - 0.07, y, Math.cos(a) * 6.9 - 0.07, 56 + Math.sin(a) * 6.9 + 0.07, y + 0.03, Math.cos(a) * 6.9 + 0.07, 0, 'y'); }
  });
  for (let i = 0; i < 6; i++) { const a = -33 + i * 12.6; fill(m, ['bush', 'reed', 'reed'], a, -2.4, a + 9.4, -0.4, y + 0.44, 0.5, 20 + i); for (const d of [2.4, 7]) m.copy(rnd() > 0.5 ? 'palm' : 'palm2', a + d, y + 0.44, -1.4, rnd() * 360, [0x5c8040, 0x6a8a3c, 0x4c7444][i % 3]); }
  for (let i = 0; i < 17; i++) { const x = -31.6 + i * 4.3; m.copy('lounger', x, y, 2.4, 0, i % 4 ? 0xe8e2d4 : 0x2f8a8a); m.copy('lounger', x + 1.1, y, 2.4, 0, i % 4 ? 0xe8e2d4 : 0x2f8a8a); if (i % 2 === 0) m.copy('parasol', x + 2.35, y, 2.2, rnd() * 360, 0xf0e6d0); m.copy('bollard', x - 0.8, y, 4.05); }
  // A long bar under a roof like a wave, on the side away from the pool.
  m.section('bar', 500, 0.7, () => {
    const roof = (x: number, z: number): number => y + 3.9 + 0.55 * Math.sin(x * 0.19) + 0.05 * (z + 10);
    m.use('veneer', 0xb08858, { dirt: 0 }).sheet(10, 40, (s, t) => [-24 + t * 40, roof(-24 + t * 40, -15.4 + s * 10), -15.4 + s * 10], true, 0.22);
    m.light(WARM, 3, 4); for (let i = 0; i < 20; i++) { const x = -23 + i * 2; m.beam([x, roof(x, -15) - 0.14, -15], [x, roof(x, -6) - 0.14, -6], 0.05, 0.03, 0, 0); }
    m.use('steel', 0xc0b8a4, { dirt: 0 }); for (let i = 0; i < 8; i++) for (const z of [-14.6, -6.3]) { const x = -22.5 + i * 5.3; m.tube([[x, y, z], [x, roof(x, z) - 0.1, z]], 0.06, 10); }
    m.use('marble', 0x204448, { dirt: 0, rough: 0.5 }).box(-16, y, -11.6, 6, y + 1.08, -11, 0.02).box(-16.1, y + 1.08, -11.75, 6.1, y + 1.14, -10.8, 0.01);
    m.light(TEAL, 3, 6).box(-16, y + 0.98, -11, 6, y + 1.03, -10.96, 0, 'z');
    m.use('veneer', 0x7c5634, { dirt: 0 }).box(-16, y, -14.5, 6, y + 2.9, -14.2, 0.01);
    for (let k = 0; k < 4; k++) { m.use('veneer', 0x7c5634).box(-15.8, y + 1.1 + k * 0.45, -14.2, 5.8, y + 1.13 + k * 0.45, -13.9, 0); m.light(WARM, 2.5, 3).box(-15.8, y + 1.08 + k * 0.45, -14.18, 5.8, y + 1.1 + k * 0.45, -14.15, 0); for (let i = 0; i < 90; i++) { const x = -15.7 + i * 0.24 + rnd() * 0.05, h = 0.2 + rnd() * 0.12; m.use('paint', [0x5a2c10, 0x1c4a2a, 0xa07830, 0x8c1c20, 0x2a4c6c, 0xc8c0b0][Math.floor(rnd() * 6)], { dirt: 0, rough: 0.25 }).lathe([[0.034, 0], [0.036, h * 0.6], [0.013, h * 0.74], [0.013, h]], x, y + 1.13 + k * 0.45, -14.05, 6); } }
    m.sign('ship-bar', -5, y + 3.35, -14.1, 0, 4);
  });
  m.part('stool', 60, () => { m.use('steel', 0xb09868, { dirt: 0 }).lathe([[0.19, 0], [0.19, 0.02], [0.025, 0.04], [0.025, 0.7]], 0, 0, 0, 18); m.use('leather', 0x2a5a5c, { dirt: 0 }).lathe([[0.18, 0.7], [0.2, 0.74], [0.18, 0.79], [0.01, 0.8]], 0, 0, 0, 20); });
  for (let i = 0; i < 15; i++) m.copy('stool', -15.2 + i * 1.5, y, -10.2);
  for (const [x, z] of [[-21, -12], [-20, -8], [9, -12.6], [12.5, -9], [-14, -7.4], [-7, -7.6], [0, -7.3], [6, -7.6]]) m.copy('table', x, y, z, rnd() * 360);
  // Green at both ends, where the ship gets narrow.
  m.section('deck', 700, 1, () => { bed(m, -52, -8, -41, -4.4, y, 0.5, 0x8c887c, WARM); bed(m, -52, 4.4, -41, 8, y, 0.5, 0x8c887c, WARM); bed(m, 20, -14.5, 44, -10.5, y, 0.5, 0x8c887c, WARM); });
  for (const [a, b, c, d] of [[-52, -8, -41, -4.4], [-52, 4.4, -41, 8], [20, -14.5, 44, -10.5]]) { fill(m, ['bush', 'reed'], a, b, c, d, y + 0.44, 0.6, a + 99); for (let x = a + 2; x < c; x += 5) m.copy('tree', x, y + 0.4, (b + d) / 2, rnd() * 360, GREENS[Math.floor(rnd() * 5)], [0.8, 0.75 + rnd() * 0.2, 0.8]); }
  for (const x of [22, 30, 38]) m.copy('bench', x, y, -9.6, 0);
  for (const z of [-3, 3]) m.copy('bench', 68, y, z * 0.6, -90);
  // One goes up by lift, in three small houses of glass.
  for (const x of TOWERS) { m.section('deck', 700, 1, () => { m.use('veneer', 0x9a7450, { dirt: 0 }).box(x + 14, y, -6.6, x + 18, y + 3.3, -4, 0.03, 'y'); m.use('paint', 0xe2e6e6).box(x + 13.5, y + 3.3, -7, x + 18.5, y + 3.5, -3, 0.03); m.light(WARM, 4, 6).box(x + 13.8, y + 3.27, -3.9, x + 18.2, y + 3.3, -3.4, 0, 'Y'); }); m.copy('lift', x + 16, y, -3.98); }
  // The bow has what a ship has: a mast with lamps on its stays, a bell, and a wheel that turns nothing.
  m.section('bow', 900, 0.9, () => {
    m.use('paint', 0xe8ece8, { dirt: 0.06, rough: 0.6 }).lathe([[0.7, 0], [0.7, 0.3], [0.3, 0.5], [0.26, 9], [0.12, 19], [0.01, 19.2]], 49, y, 0, 24); m.tube([[49, y + 11, -5.4], [49, y + 11, 5.4]], 0.1, 10); m.lathe([[0.3, 12.6], [1, 13], [1, 13.9], [0.9, 13.9], [0.9, 13.1], [0.3, 12.9]], 49, y, 0, 24);
    for (const [a, b] of [[[49, 18.8, 0], [74.5, 1.2, 0]], [[49, 18.8, 0], [30, 1, -14.6]], [[49, 18.8, 0], [30, 5, 2]], [[49, 11, 5.4], [56, 1.2, 15]], [[49, 11, -5.4], [56, 1.2, -15]]] as const) {
      const p = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, y + a[1] + (b[1] - a[1]) * t - 1.1 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t], n = Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 1.5);
      m.use('steel', 0x303432, { dirt: 0 }).tube(Array.from({ length: 13 }, (_, i) => p(i / 12)), 0.018, 4, 0, false);
      for (let i = 1; i < n; i++) { const q = p(i / n); m.light(i % 4 ? WARM : TEAL, 6, 7).lathe([[0.01, -0.2], [0.07, -0.13], [0.05, -0.04], [0.01, 0]], ...q, 8); }
    }
    m.use('veneer', 0x7a4a28, { dirt: 0.05 }).lathe([[0.34, 0], [0.34, 0.08], [0.18, 0.16], [0.14, 1.05], [0.2, 1.15], [0.2, 1.35], [0.01, 1.35]], 62.5, y, 0, 20);
    m.put(62.16, y + 1.3, 0, 90, () => { m.use('veneer', 0x8a5630, { dirt: 0 }); m.tube(Array.from({ length: 41 }, (_, i): P3 => [Math.sin(i * 0.15708) * 0.62, Math.cos(i * 0.15708) * 0.62, 0]), 0.045, 10, 0, false); for (let i = 0; i < 8; i++) { const a = i * 0.7854; m.tube([[0, 0, 0], [Math.sin(a) * 0.88, Math.cos(a) * 0.88, 0]], 0.022, 8); } m.use('paint', 0xc89a40, { metal: 0.9, dirt: 0 }).tube([[0, 0, -0.1], [0, 0, 0.1]], 0.1, 16).tube(Array.from({ length: 41 }, (_, i): P3 => [Math.sin(i * 0.15708) * 0.62, Math.cos(i * 0.15708) * 0.62, 0.046]), 0.012, 6, 0, false); });
    m.use('steel', 0xd8dcd8, { dirt: 0 }).tube([[59.5, y, 3.2], [59.5, y + 2, 3.2], [59.5, y + 2.2, 2.6], [59.5, y + 2, 2], [59.5, y, 2]], 0.05, 8, 0.2); m.use('paint', 0xd0a048, { metal: 0.95, rough: 0.35, dirt: 0 }).lathe([[0.24, 1.42], [0.2, 1.5], [0.13, 1.66], [0.11, 1.84], [0.02, 1.9], [0.02, 2.14]], 59.5, y, 2.6, 24);
  });
  for (const [who, x, z, d] of [['passer', 3, -8.6, 150], ['cook', -6, -13, 0], ['cook', 1, -12.8, 10], ['clerk', 26, 3.4, 20], ['passer', -12, 3.6, 0], ['passer', 64, 2.4, 80], ['guard', 46, -3, -60]] as const) m.place(who, x, y, z, d);
}

function plaza(m: Mason): void {
  const rnd = dice(6);
  const inside: P2[] = rect(-46.5, -28, 46.5, 21);
  m.section('ground', 900, 1.2, () => {
    m.use('paving', 0x94908a, { kind: 'wet', dirt: 0.25 }).plate(rect(-52.5, -50.5, 52.5, 50.5), 0, [inside]);
    // Waves of pale stone in the paving, and a shallow pool in front.
    for (let k = 0; k < 9; k++) { const z = 24 + k * 2.9; m.use('granite', 0xc8c2b4, { kind: 'wet', dirt: 0.2 }); for (let i = 0; i < 40; i++) { const [a, b] = [i, i + 1].map((q): P2 => [-50 + q * 2.5, z + 0.9 * Math.sin(q * 0.5 + k * 0.7)]); if (Math.abs(a[0] + 1) < 13 && z > 28 && z < 45) continue; m.quad([a[0], 0.014, a[1] + 0.35], [b[0], 0.014, b[1] + 0.35], [b[0], 0.014, b[1]], [a[0], 0.014, a[1]]); } }
    basin(m, -10, 30, 10, 42, 0.02, 0.6, 0x3a3c40, TEAL, 0.08);
    for (const x of [-42, 42]) bed(m, x - 6, 30, x + 6, 38, 0, 0.5, 0x6c6a64, WARM);
    for (const x of [-36, 0, 36]) bed(m, x - 9, -46, x + 9, -38, 0, 0.5, 0x6c6a64, WARM);
  });
  m.section('ground', 900, 0.8, () => { m.use('steel', 0xc8d0d2, { dirt: 0.02, rough: 0.5 }); m.sheet(10, 60, (s, t) => { const a = t * 6.283, r = 3.4 + 0.8 * Math.cos(a * 2), w = (s - 0.5) * 1.3, k = a * 1.5; return [Math.sin(a) * (r + w * Math.cos(k)), 3.2 + 1.6 * Math.sin(a * 2) + w * Math.sin(k), 36 + Math.cos(a) * (r + w * Math.cos(k)) * 0.8]; }, true); m.light(TEAL, 3, 8).lathe([[0.5, 0], [0.5, 0.06], [0.01, 0.06]], 0, 0, 36, 20); m.use('granite', 0x3a3c40).lathe([[1, -0.1], [0.8, 0.9], [0.5, 1.2]], 0, 0, 36, 20); });
  for (const x of [-42, 42]) { for (const d of [-3.5, 0.5, 4]) m.copy('palm', x + d, 0.44, 34 + rnd() * 2 - 1, rnd() * 360, 0x5c8040, [1.3, 1.5, 1.3]); fill(m, ['bush', 'reed'], x - 6, 30, x + 6, 38, 0.44, 1.2, x + 90); m.copy('bench', x, 0, 28.8, 180); }
  for (const x of [-36, 0, 36]) { for (const d of [-5, 0, 5]) m.copy('tree', x + d, 0.44, -42, rnd() * 360, GREENS[Math.floor(rnd() * 5)]); fill(m, ['bush', 'reed'], x - 9, -46, x + 9, -38, 0.44, 1.4, x + 190); }
  for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 2) m.copy('bollard', -44 + i * 8, 0, 25);
  m.section('signs', 1e9, 2, () => { for (const x of [-17.5, 17.5]) m.sign('ship-door', x, 5.1, 21, 0, 7); });
  for (const [who, x, z, d] of [['passer', -18, 31, 160], ['courier', 15, 27, 200], ['guard', 24, 20.6, 0], ['passer', -28, 40, 90], ['passer', 30, 44, -60]] as const) m.place(who, x, 0, z, d);
}
