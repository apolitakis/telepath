import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { bed, fill, hasBollard, hasDrum, hasTable } from '../more.ts';
import { hasBench, hasBush, hasLift, hasPot, hasTree, hasTuft, rail } from '../things.ts';

/** After Bosco Verticale in Milan: two houses whose balconies carry a forest. A shrine for foxes and a hot spring lie in the grove on the taller roof. */
const FLOOR = 3.6, WARM = 0xffc890, MOSS = 0x8cf0a0;
interface House { x: number; z: number; w: number; d: number; floors: number; seed: number }
const A: House = { x: -23, z: -3, w: 14, d: 13, floors: 42, seed: 5 }, B: House = { x: 25, z: 4, w: 12.5, d: 11.5, floors: 29, seed: 9 };
const ROOF = A.floors * FLOOR, LOW = B.floors * FLOOR;
const LEAVES = [0x6a9a48, 0x84a84c, 0x5a8a50, 0x9ab450, 0x62a068, 0xc4ac3c, 0xe08434, 0xd0502c] as const;

export function build(m: Mason): void {
  m.pen.dirt = 0.15;
  // Trees for balconies are lighter than those one walks under.
  hasTree(m, 'birch', 6.2, 11, 0.2, 620, 75); hasTree(m, 'maple', 4.6, 23, 0.19, 560, 75); hasTree(m, 'pine', 3.4, 37, 0.17, 420, 65);
  hasTree(m, 'tree', 8, 44, 0.15, 3200, 110); hasTree(m, 'red', 5.5, 61, 0.14, 2600, 100);
  hasBush(m, 'bush', 0.55, 240, 4, 0.08); hasBush(m, 'hedge', 0.6, 80, 7, 0.14, 160); hasTuft(m, 'reed', 0.9, 0.5, 80, 5); hasTuft(m, 'fern', 0.55, 0.6, 60, 8);
  hasBench(m, 'bench', 2.2, MOSS); hasBollard(m, 'bollard', WARM); hasDrum(m, 'drum'); hasTable(m, 'table', 2, 0x3c4a2c, 0x4a3424); hasPot(m, 'pot', 12, 1.6, 0x6c6a60); hasLift(m, 'lift', 0x6c6a60);
  parts(m);
  house(m, A); house(m, B);
  nets(m);
  grove(m);
  lowRoof(m);
  clearing(m);
  ground(m);
}

function parts(m: Mason): void {
  m.part('glow', 300, () => m.light(0xd8ff80, 7, 2, 'blink').lathe([[0.005, -0.03], [0.03, 0], [0.005, 0.03]], 0, 0, 0, 6), 'same');
  m.part('lantern', 300, () => { m.use('granite', 0x8a8a80, { dirt: 0.4 }).lathe([[0.32, 0], [0.32, 0.14], [0.13, 0.24], [0.11, 0.95], [0.26, 1.08], [0.26, 1.14]], 0, 0, 0, 12).lathe([[0.24, 1.5], [0.44, 1.56], [0.1, 1.84], [0.05, 1.98], [0.01, 2]], 0, 0, 0, 12); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box(x * 0.19 - 0.035, 1.14, z * 0.19 - 0.035, x * 0.19 + 0.035, 1.5, z * 0.19 + 0.035, 0.005); m.light(0xffb060, 4, 30).box(-0.13, 1.16, -0.13, 0.13, 1.48, 0.13, 0.02); }, 'same');
  m.part('torii', 500, () => { m.use('paint', 0xc43018, { dirt: 0.1, rough: 0.7 }); for (const x of [-1.25, 1.25]) m.tube([[x * 1.05, 0, 0], [x, 3, 0]], 0.13, 14); m.box(-1.6, 2.4, -0.07, 1.6, 2.6, 0.07, 0.01).box(-0.12, 2.6, -0.06, 0.12, 2.95, 0.06, 0.01); m.sheet(12, 1, (s, t) => { const u = s * 2 - 1; return [u * 2, 3.06 + 0.16 * u * u, (t - 0.5) * 0.3]; }, true, 0.18); m.use('paint', 0x181414, { dirt: 0.1 }).sheet(12, 1, (s, t) => { const u = s * 2 - 1; return [u * 2.1, 3.2 + 0.17 * u * u, (t - 0.5) * 0.36]; }, true, 0.07); for (const x of [-1.3, 1.3]) m.lathe([[0.18, 0], [0.18, 0.3]], x, 0, 0, 14); }, 'same');
  // A lamp in the moss that looks up into a tree.
  m.part('uplight', 200, () => { m.use('painted', 0x181a1a).lathe([[0.13, 0], [0.13, 0.16], [0.1, 0.16]], 0, 0, 0, 12); m.light(0xd8ffb0, 6, 42).plate(circle(0.1, 12), 0.15); }, 'same');
  // A fox of stone with a red bib. It sits and looks along +z.
  m.part('fox', 120, () => {
    m.use('granite', 0xb8b6ac, { dirt: 0.25 });
    m.box(-0.34, 0, -0.42, 0.34, 0.5, 0.42, 0.03);
    m.sheet(16, 10, (s, t) => { const a = s * 6.283, h = 0.5 + t * 0.62, w = 0.2 - 0.09 * t + 0.05 * Math.sin(t * 3.1); return [Math.sin(a) * w, h, Math.cos(a) * w * 1.25 - 0.1 + t * 0.16]; });
    m.sheet(14, 8, (s, t) => { const a = s * 6.283, w = Math.sin(Math.min(1, t * 1.02) * 3.1) ** 0.6 * (0.13 - 0.07 * t); return [Math.sin(a) * w, 1.2 + Math.cos(a) * w - t * 0.05, -0.02 + t * 0.34]; });
    for (const s of [-1, 1]) { m.sheet(3, 3, (u, t) => [s * 0.07 + (u - 0.5) * 0.1 * (1 - t), 1.28 + t * 0.19, 0.03 - t * 0.03], true, 0.02).tube([[s * 0.1, 0.95, 0.12], [s * 0.1, 0.5, 0.24], [s * 0.1, 0.52, 0.32]], 0.045, 8, 0.06); }
    m.tube([[0, 0.56, -0.28], [0.06, 0.72, -0.42], [0.05, 1.05, -0.4], [0, 1.28, -0.3]], (t) => 0.06 + 0.07 * Math.sin(t * 3.1), 10, 0.1); m.use('cloth', 0xd02818, { dirt: 0 }).sheet(10, 4, (s, t) => { const a = (s - 0.5) * 2.6, r = 0.13 + 0.06 * t; return [Math.sin(a) * r, 1.07 - t * 0.2, Math.cos(a) * r * 1.1 + 0.06]; }, true);
  }, 'same');
}

function house(m: Mason, { x, z, w, d, floors, seed }: House): void {
  const rnd = dice(seed), sides = [{ t: 0, half: w, out: d }, { t: 90, half: d, out: w }, { t: 180, half: w, out: d }, { t: 270, half: d, out: w }];
  const flat = { bay: 2.8, floor: FLOOR, kind: 3 as const, seed: 400 + seed, awake: 0.5, far: 1 as const, wall: 0x2c2e30, deep: 6 };
  const shape = rect(x - w, z - d, x + w, z + d);
  for (let f = 1; f < floors; f++) for (let i = 0; i < 4; i++) { const [a, b] = [shape[i], shape[(i + 1) % 4]], y = f * FLOOR, bays = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.8); m.glass([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + FLOOR, b[1]], [a[0], y + FLOOR, a[1]], flat, i * 11, f, bays); }
  m.section('walls', 1e9, 3, () => {
    for (let f = 1; f <= floors; f++) m.use('facade', 0x3c4044, { dirt: 0.15 }).slab(rect(x - w - 0.12, z - d - 0.12, x + w + 0.12, z + d + 0.12), f * FLOOR - 0.35, f * FLOOR + 0.12, [], false, f < floors ? '' : 'Y');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.use('facade', 0x3c4044, { dirt: 0.15 }).box(x + sx * (w - 0.8), FLOOR, z + sz * (d - 0.8), x + sx * (w + 0.14), floors * FLOOR, z + sz * (d + 0.14), 0.02, 'yY');
  });
  const was: [number, number][][] = [[], [], [], []];
  for (let f = 1; f < floors; f++) {
    for (const [i, { t, half, out }] of sides.entries()) m.put(x, f * FLOOR, z, t, () => {
      // Two or three slabs on a side, each in another place than on the floor below, so that trees have room above them.
      const mine: [number, number][] = [];
      let at = -half - 2.6 + rnd() * 5;
      while (at < half - 3) { const long = 4.5 + rnd() * 7, to = Math.min(half + 3, at + long); const over = was[i].reduce((n, [a, b]) => n + Math.max(0, Math.min(b, to) - Math.max(a, at)), 0); if (to - at > 3 && over < (to - at) * 0.62) mine.push([at, to]); at = to + 1.6 + rnd() * 4; }
      was[i] = mine;
      for (const [a, b] of mine) {
        const deep = 2.6 + rnd() * 0.9, e = out + deep;
        m.section('balconies', 1e9, 2.6, () => {
          m.use('paint', 0xe8e6e0, { dirt: 0.14 }).box(a, -0.3, out, b, 0.1, e, 0.02, 'z').box(a, 0.1, e - 0.14, b, 1.16, e, 0.01, 'y').box(a, 0.1, out, a + 0.14, 1.16, e - 0.14, 0.01, 'yz').box(b - 0.14, 0.1, out, b, 1.16, e - 0.14, 0.01, 'yz');
          m.use('paint', 0xb8b4ac, { dirt: 0.14 }).box(a + 0.14, 0.1, e - 1.05, b - 0.14, 0.9, e - 0.95, 0, 'y'); m.use('soil', 0x4a3a2c).plate(rect(a + 0.14, e - 0.96, b - 0.14, e - 0.14), 0.84);
          if (rnd() < 0.8) m.light(rnd() < 0.55 ? WARM : 0xb0ffb8, 3, 12).box((a + b) / 2 - 0.5, FLOOR - 0.4, out + 0.3, (a + b) / 2 + 0.5, FLOOR - 0.36, out + 0.4, 0, 'Y');
        });
        for (let q = a + 1 + rnd(); q < b - 0.6; q += 2.4 + rnd() * 2) { const s = 0.8 + rnd() * 0.45; m.copy(['birch', 'maple', 'maple', 'pine'][Math.floor(rnd() * 4)], q, 0.8, e - 0.55, rnd() * 360, LEAVES[Math.floor(rnd() ** 1.5 * 8)], [s * 0.85, s, s * 0.85]); }
        for (let q = a + 0.6; q < b - 0.3; q += 0.9 + rnd()) { const s = 0.7 + rnd() * 0.5; m.copy('hedge', q, 0.78, e - 0.5, rnd() * 360, LEAVES[Math.floor(rnd() * 5)], [s, s * (0.7 + rnd() * 0.6), s * 0.8]); }
      }
    });
  }
}

/** Two nets of rope between the houses, the kind children are told not to jump on. */
/** The two bridges: on which floor, and how far they hang. */
const NETS = [[15, 2.2], [25, 1.6]] as const;
/** What somebody walks on there: tools/landmarks/boxes.ts. */
export const ramps = NETS.map(([f, sag]) => (x: number, z: number): number | null => { const t = (x - A.x - A.w) / (B.x - B.w - A.x - A.w); return t < 0 || t > 1 || Math.abs(z - 1) > 0.85 ? null : f * FLOOR + 0.46 - sag * Math.sin(t * Math.PI); });
function nets(m: Mason): void {
  for (const [f, sag] of NETS) {
    const y = f * FLOOR + 0.4, [x0, x1] = [A.x + A.w, B.x - B.w], line = (z: number, up = 0): P3[] => Array.from({ length: 15 }, (_, i): P3 => { const t = i / 14; return [x0 + (x1 - x0) * t, y - sag * Math.sin(t * Math.PI) + up, z + 1 + (z > 0 ? -1 : 1) * 0.3 * Math.sin(t * Math.PI)]; });
    m.section('nets', 900, 2, () => {
      m.use('planks', 0x8a6c48, { dirt: 0.2 }); for (let i = 0; i < 46; i++) { const t = (i + 0.5) / 46, h = y - sag * Math.sin(t * Math.PI); m.box(x0 + (x1 - x0) * t - 0.13, h, -0.1, x0 + (x1 - x0) * t + 0.13, h + 0.06, 2.1, 0.01); }
      m.use('cloth', 0xd8c8a0, { dirt: 0.1 }); for (const z of [-1.1, 1.1]) { m.tube(line(z, 1.15), 0.05, 7, 0, false); for (const h of [0.35, 0.7]) m.tube(line(z, h), 0.018, 5, 0, false); const [a, b] = [line(z, 0), line(z, 1.15)]; for (let i = 0; i < 14; i++) m.tube([a[i], b[i + 1]], 0.014, 4, 0, false).tube([b[i], a[i + 1]], 0.014, 4, 0, false); }
      for (const z of [-1.1, 1.1]) { const l = line(z, 1.3); for (let i = 1; i < 14; i++) m.light(i % 3 ? WARM : MOSS, 6, 7).lathe([[0.01, -0.16], [0.07, -0.08], [0.01, 0]], ...l[i], 8); }
    });
  }
}

/** The grove on the roof: moss, a path of stepping stones through nine gates, foxes, a shrine, and a spring that steams. */
function grove(m: Mason): void {
  const rnd = dice(77), y = ROOF + 0.12, { x, z, w, d } = A;
  const pool: P2[] = Array.from({ length: 40 }, (_, i): P2 => { const a = (i / 40) * 6.283, r = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5); return [x + 7 + Math.sin(a) * 4.9 * r, z + 5.4 + Math.cos(a) * 4.3 * r]; });
  m.section('grove', 700, 0.9, () => {
    m.use('grass', 0x5a7034, { dirt: 0.1 }).plate(rect(x - w, z - d, x + w, z + d), y + 0.3, [pool]);
    m.use('paint', 0xe8e6e0, { dirt: 0.14 }); for (const [a, b, c, e] of [[x - w - 0.3, z - d - 0.3, x + w + 0.3, z - d], [x - w - 0.3, z + d, x + w + 0.3, z + d + 0.3], [x - w - 0.3, z - d, x - w, z + d], [x + w, z - d, x + w + 0.3, z + d]]) m.box(a, y - 0.3, b, c, y + 0.55, e, 0.02, 'y');
    // The spring: dark stones around warm water.
    m.use('granite', 0x4a4c4a, { dirt: 0.2 }).wall(pool, y - 0.5, y + 0.3, true, true, true); m.use('concrete', 0x4c8c88, { kind: 'water', dirt: 0 }).plate(pool, y + 0.14); m.light(0x9ff0e0, 2.6, 30).wall(pool.map(([a, b]): P2 => [x + 7 + (a - x - 7) * 0.995, z + 5.4 + (b - z - 5.4) * 0.995]), y + 0.17, y + 0.22, true, true, true);
    for (let i = 0; i < 40; i += 1) { const [a, b] = pool[i], s = 0.3 + rnd() * 0.3; m.use('granite', [0x6a6c68, 0x54565a, 0x7c7a70][i % 3], { dirt: 0.35 }).put(a, y + 0.24, b, rnd() * 360, () => m.sheet(10, 6, (u, t) => { const q = u * 6.283, v = t * 1.571; return [Math.sin(q) * Math.cos(v) * s * 1.3, Math.sin(v) * s * 0.75, Math.cos(q) * Math.cos(v) * s]; }, true)); }
    for (let i = 0; i < 13; i++) { const t = i / 12, px = x - 9.2 + 1.1 * Math.sin(t * 5), pz = z + 11.4 - t * 15.4; m.use('granite', 0x8c8a82, { kind: 'wet', dirt: 0.2 }).put(px, 0, pz, rnd() * 360, () => m.slab(circle(0.55, 9), y + 0.28, y + 0.36)); }
    // The shrine: a small house with a bent roof, a rope, and a bell.
    m.put(x - 8.6, y + 0.3, z - 8.2, 0, () => {
      m.use('granite', 0x8c8a82, { dirt: 0.25 }).box(-2.3, 0, -1.9, 2.3, 0.5, 2.1, 0.03).box(-1, 0, 2.1, 1, 0.25, 2.6, 0.02); m.use('planks', 0x6a4a34, { dirt: 0.1 }).box(-1.5, 0.5, -1.4, 1.5, 2.6, 0.6, 0.02); m.use('paint', 0xc43018, { dirt: 0.1 }); for (const a of [-1.55, 1.55]) for (const b of [-1.45, 0.6, 1.6]) m.tube([[a, 0.5, b], [a, 2.7, b]], 0.09, 10); m.box(-1.7, 2.55, 1.52, 1.7, 2.75, 1.68, 0.01);
      for (const s of [-1, 1]) { m.use('tiles', 0x3c5a50, { dirt: 0.15 }); m.sheet(14, 8, (u, t) => [(u - 0.5) * 5, 4 - t * 1.45 + 0.5 * t * t + 0.3 * Math.abs(u * 2 - 1) ** 3 * t, 0.1 + s * t * 2.5], true, 0.14); }
      m.use('paint', 0x181414).box(-2.3, 3.96, -0.06, 2.3, 4.16, 0.26, 0.03); m.light(0xffb060, 3, 9).box(-0.55, 1, 0.61, 0.55, 2.3, 0.64, 0, 'z'); m.use('planks', 0x4a3424); for (let i = 0; i < 5; i++) m.box(-0.6 + i * 0.29, 0.95, 0.64, -0.56 + i * 0.29, 2.35, 0.68, 0); m.box(-0.62, 1.6, 0.64, 0.64, 1.65, 0.68, 0);
      m.use('cloth', 0xe8dcc0, { dirt: 0 }).tube(Array.from({ length: 13 }, (_, i): P3 => [-1.5 + i * 0.25, 2.5 - 0.22 * Math.sin((i / 12) * Math.PI), 1.72]), 0.085, 9); for (const a of [-0.8, 0, 0.8]) for (let k = 0; k < 3; k++) m.sheet(1, 1, (u, t) => [a + (k % 2 ? 0.07 : -0.07) + (u - 0.5) * 0.15, 2.3 - k * 0.15 - t * 0.16, 1.76], true); m.use('paint', 0xc89a48, { metal: 0.9, rough: 0.4 }).lathe([[0.01, 2.44], [0.12, 2.4], [0.15, 2.26], [0.11, 2.16], [0.01, 2.14]], 0, 0, 1.2, 16); m.use('cloth', 0xc43018).tube([[0, 2.16, 1.2], [0.03, 1, 1.24]], 0.035, 7);
      m.use('planks', 0x6a4a34).box(-0.6, 0.5, 1.1, 0.6, 0.95, 1.5, 0.02);
    });
    // A house for the lift, with a place to change.
    m.use('facade', 0x3c4044, { dirt: 0.1 }).box(x + 3, y + 0.3, z - d + 1, x + 12.6, y + 3.6, z - d + 5, 0.03, 'y'); m.use('planks', 0x6a4a34, { dirt: 0.1 }).box(x + 2.6, y + 3.6, z - d + 0.6, x + 13, y + 3.9, z - d + 6.6, 0.03); m.light(WARM, 3.4, 9).box(x + 3.2, y + 3.56, z - d + 5.4, x + 12.4, y + 3.6, z - d + 5.5, 0, 'Y');
    m.sign('forest-rule', x + 9.4, y + 2, z - d + 5.03, 0, 1.3);
    m.use('cloth', 0x24406c, { dirt: 0 }).sheet(20, 3, (s, t) => [x + 11 + s * 1.3, y + 2.9 - t * 1.1, z - d + 5.1 + 0.03 * Math.sin(s * 25)], true);
  });
  m.copy('lift', x + 5.6, y + 0.32, z - d + 5.02);
  for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9.6; m.copy('torii', x - 9.2 + 1.1 * Math.sin(t * 5), y + 0.3, z + 11.4 - t * 15.4, 8 * Math.cos(t * 5)); }
  for (const s of [-1, 1]) { m.copy('fox', x - 8.6 + s * 1.9, y + 0.3, z - 5.1, s * -8); m.copy('lantern', x - 8.6 + s * 3.2, y + 0.3, z - 4.4, 0); }
  m.copy('fox', x - 6.6, y + 0.3, z + 11.6, 30); m.copy('lantern', x + 1, y + 0.3, z + 8, 0); m.copy('lantern', x + 12.6, y + 0.3, z + 1, 0); m.copy('lantern', x - 12.6, y + 0.3, z + 4, 0);
  for (const [a, b, k] of [[-5.4, 10.6, 1], [-5.8, 0.4, 0], [8, -5.6, 1], [12.6, 4.4, 0], [3.4, 12, 1], [-12.9, 3.2, 1], [-12.4, 8.5, 0], [-12.6, -1.4, 1], [-4.6, 3, 1], [-1, -1, 0], [-12.6, -11, 0], [-3.4, -10.6, 1], [1.4, 11.6, 0], [12.8, 11.4, 1], [13, -2.6, 0], [3, -2.4, 1]]) { m.copy(k ? 'red' : 'tree', x + a, y + 0.2, z + b, rnd() * 360, k ? [0xb83c20, 0xc86428, 0xa83038][Math.floor(rnd() * 3)] : LEAVES[Math.floor(rnd() * 5)], [0.85, 0.8 + rnd() * 0.25, 0.85]); m.copy('uplight', x + a * 0.93, y + 0.28, z + b * 0.9); }
  for (let i = 0; i < 260; i++) { const a = rnd() * 2 - 1, b = rnd() * 2 - 1, [px, pz] = [x + a * (w - 0.5), z + b * (d - 0.5)]; if (Math.hypot((px - x - 7) / 5.6, (pz - z - 5.4) / 5) < 1 || (px < x - 7 && px > x - 11.4 && pz > z - 6) || (Math.abs(px - x + 8.6) < 3 && pz < z - 5) || (px > x + 2.6 && pz < z - d + 6.8)) continue; m.copy(rnd() < 0.6 ? 'fern' : 'bush', px, y + 0.28, pz, rnd() * 360, LEAVES[Math.floor(rnd() * 5)], [0.8, 0.7 + rnd() * 0.5, 0.8]); }
  for (let i = 0; i < 90; i++) m.copy('glow', x + (rnd() * 2 - 1) * w, y + 0.6 + rnd() * 3.4, z + (rnd() * 2 - 1) * d);
  m.section('rails', 400, 1.4, () => rail(m, [[x - w, z + d], [x + w, z + d], [x + w, z - d], [x - w, z - d]], y + 0.56, true, 0, 0.9));
  for (const [who, a, b, t] of [['passer', -8.4, -4.2, 180], ['clerk', 1.8, 3.6, 100]] as const) m.place(who, x + a, y + 0.32, z + b, t);
}

/** The lower roof: an orchard with long tables, for those who live there. */
function lowRoof(m: Mason): void {
  const rnd = dice(31), y = LOW + 0.12, { x, z, w, d } = B;
  m.section('grove', 700, 1, () => { m.use('planks', 0x9a7c58, { kind: 'wet', dirt: 0.1 }).plate(rect(x - w, z - d, x + w, z + d), y + 0.05); m.use('paint', 0xe8e6e0, { dirt: 0.14 }); for (const [a, b, c, e] of [[x - w - 0.3, z - d - 0.3, x + w + 0.3, z - d], [x - w - 0.3, z + d, x + w + 0.3, z + d + 0.3], [x - w - 0.3, z - d, x - w, z + d], [x + w, z - d, x + w + 0.3, z + d]]) m.box(a, y - 0.3, b, c, y + 0.4, e, 0.02, 'y'); for (const s of [-1, 1]) bed(m, x + s * 8 - 3, z - 9, x + s * 8 + 3, z + 9, y, 0.5, 0xb8b4ac, WARM); m.use('facade', 0x3c4044).box(x - 2.6, y, z - 10.5, x + 2.6, y + 3.2, z - 7, 0.03, 'y'); });
  m.copy('lift', x, y + 0.06, z - 6.98);
  for (const s of [-1, 1]) { for (const q of [-6.5, -2, 2.6, 7]) m.copy('red', x + s * 8, y + 0.44, z + q, rnd() * 360, [0x6a7c3c, 0x8a7a30, 0x5c7438][Math.floor(rnd() * 3)], [0.75, 0.72, 0.75]); fill(m, ['fern', 'bush'], x + s * 8 - 3, z - 9, x + s * 8 + 3, z + 9, y + 0.44, 1.2, 400 + s); }
  for (const q of [-3.4, 0.4, 4.2, 8]) m.copy('table', x + (rnd() - 0.5), y + 0.06, z + q, rnd() * 360);
  m.section('grove', 700, 3, () => { for (let i = 0; i < 4; i++) { const l = Array.from({ length: 15 }, (_, k): P3 => [x - 8 + k * (16 / 14), y + 4.2 - 0.6 * Math.sin((k / 14) * Math.PI), z - 5 + i * 4.2]); m.use('painted', 0x181818).tube(l, 0.012, 4, 0, false); for (let k = 1; k < 14; k++) m.light(WARM, 6, 7).lathe([[0.01, -0.14], [0.06, -0.07], [0.01, 0]], ...l[k], 8); } });
  m.section('rails', 400, 1.4, () => rail(m, rect(x - w, z - d, x + w, z + d), y + 0.4, true, 0, 0.9));
  m.place('passer', x + 1.6, y + 0.06, z + 2.4, 220);
}

/** Under the taller house: pillars like trunks, and a room of wood and ferns to come in by. */
function clearing(m: Mason): void {
  const rnd = dice(55);
  for (const h of [A, B]) {
    const { x, z, w, d } = h, shape = rect(x - w + 1.2, z - d + 1.2, x + w - 1.2, z + d - 1.2);
    for (let i = 0; i < 4; i++) { const [a, b] = [shape[i], shape[(i + 1) % 4]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4); for (let k = 0; k < n; k++) { const mix = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [p, q] = [mix(k / n), mix((k + 1) / n)], door = i === 0 && k === Math.floor(n / 2), foot = door ? 3.25 : 0.1; m.pane([p[0], foot, p[1]], [q[0], foot, q[1]], [q[0], FLOOR - 0.3, q[1]], [p[0], FLOOR - 0.3, p[1]]); m.section('room', 500, 1.5, () => m.use('planks', 0x6a4a34, { dirt: 0.1 }).box(p[0] - 0.07, 0, p[1] - 0.07, p[0] + 0.07, FLOOR - 0.3, p[1] + 0.07, 0.01, 'yY')); if (door) m.copy('drum', (p[0] + q[0]) / 2, 0.03, p[1], 0, 0xffffff, [0.85, 0.98, 0.85]); } }
    m.section('room', 500, 0.8, () => {
      m.use('terrazzo', 0x7c8070, { kind: 'polished', dirt: 0.03 }).plate(shape, 0.03); m.use('planks', 0xa07c54, { dirt: 0.03 }).plate(rect(x - w, z - d, x + w, z + d), FLOOR - 0.36, [], false);
      m.use('rawConcrete', 0x8c8a84, { dirt: 0.1 }).box(x - 5, 0, z - 4.5, x + 5, FLOOR - 0.36, 2.5 + z, 0.03, 'yY');
      for (let i = 0; i < 24; i++) { const a = x - w + 2.6 + (i % 6) * ((2 * w - 5.2) / 5), b = z - d + 2.4 + Math.floor(i / 6) * ((2 * d - 4.8) / 3); m.light(WARM, 8, 15).plate(circle(0.13, 10, a, b), FLOOR - 0.365, [], false); }
      m.use('planks', 0x6a4a34, { dirt: 0.05 }).box(x - 3, 0.03, z + 5.6, x + 3, 1.05, z + 6.3, 0.03); m.light(MOSS, 3, 6).box(x - 2.9, 0.1, z + 6.3, x + 2.9, 0.15, z + 6.33, 0, 'z');
    });
    for (let i = 0; i < 3; i++) m.copy('lift', x - 3 + i * 3, 0.03, z + 2.52);
    for (const s of [-1, 1]) { m.copy('pot', x + s * (w - 2.6), 0.03, z + d - 2.8, rnd() * 360, 0x4c7a40, [1.3, 1.4, 1.3]); m.copy('table', x + s * (w - 4), 0.03, z + 3, rnd() * 360); m.copy('pot', x + s * (w - 2.6), 0.03, z - 3, rnd() * 360, 0x4c7a40, [1.3, 1.4, 1.3]); }
    m.place('clerk', x + 0.6, 0.03, z + 4.9, 0);
  }
  m.section('room', 500, 1, () => m.sign('forest-name', A.x, FLOOR - 0.1, A.z + A.d + 3.7, 0, 7));
}

function ground(m: Mason): void {
  const rnd = dice(8), holes = [A, B].map(({ x, z, w, d }) => rect(x - w + 1.2, z - d + 1.2, x + w - 1.2, z + d - 1.2));
  // A stream from one street to the other, and the wood it runs through.
  const mid = (t: number): P2 => [1.5 + 3.4 * Math.sin(t * 7 + 1), -34 + t * 68], bank = (k: number): P2[] => Array.from({ length: 31 }, (_, i): P2 => { const t = i / 30, p = mid(t); return [p[0] + k * (1.5 + 0.5 * Math.sin(t * 11)), p[1]]; });
  const river: P2[] = [...bank(1).toReversed(), ...bank(-1)].toReversed();
  m.section('ground', 900, 1.2, () => {
    m.use('grass', 0x52642e, { dirt: 0.15 }).plate(rect(-52.6, -37.5, 52.6, 37.5), 0.02, [...holes, river]);
    m.use('pebbles', 0x6c6c64, { dirt: 0.3 }).wall(river, -0.5, 0.02, true).plate(river, -0.5); m.light(MOSS, 2.6, 5).wall(river.map(([x, z]): P2 => [x * 1, z]), -0.1, -0.05, true);
    for (const [x0, z0, x1, z1] of [[A.x - 3, A.z + A.d - 1.2, A.x + 3, 37.5], [B.x - 3, B.z + B.d - 1.2, B.x + 3, 37.5], [-52.6, 21, 52.6, 24.4]]) m.use('paving', 0x8a8880, { kind: 'wet', dirt: 0.25 }).box(x0, 0, z0, x1, 0.06, z1, 0.01, 'y');
  });
  m.section('ground', 900, 0.8, () => m.use('concrete', 0x3c5a50, { kind: 'water', dirt: 0 }).plate(river, -0.16));
  const clear = (x: number, z: number): boolean => ![A, B].some((h) => Math.abs(x - h.x) < h.w + 1 && Math.abs(z - h.z) < h.d + 1) && !(z > 20.4 && z < 25) && Math.abs(x - A.x) > 3.6 + (z < A.z ? -9 : 0) && Math.abs(x - B.x) > 3.6 + (z < B.z ? -9 : 0) && Math.abs(x - mid((z + 34) / 68)[0]) > 2.6;
  for (let i = 0; i < 74; i++) { const [x, z] = [(rnd() * 2 - 1) * 51, (rnd() * 2 - 1) * 36]; if (clear(x, z)) { const s = 0.75 + rnd() * 0.5; m.copy(rnd() < 0.3 ? 'red' : 'tree', x, 0, z, rnd() * 360, LEAVES[Math.floor(rnd() * 8)], [s, s, s]); if (i % 3 === 0) m.copy('uplight', x + 0.8, 0, z + 0.5); } }
  for (let i = 0; i < 700; i++) { const [x, z] = [(rnd() * 2 - 1) * 52, (rnd() * 2 - 1) * 37]; if (clear(x, z)) m.copy(['fern', 'bush', 'reed'][Math.floor(rnd() * 3)], x, 0, z, rnd() * 360, LEAVES[Math.floor(rnd() * 5)], [1, 0.8 + rnd() * 0.5, 1]); }
  for (let i = 0; i < 80; i++) { const [x, z] = [(rnd() * 2 - 1) * 52, (rnd() * 2 - 1) * 37]; if (clear(x, z)) m.copy('glow', x, 0.5 + rnd() * 2.6, z); }
  for (let i = 0; i < 10; i++) m.copy('bollard', -46 + i * 10, 0.05, i % 2 ? 20.6 : 24.8);
  for (const [x, z, t] of [[-10, 20.2, 180], [10, 25.4, 0], [38, 20.2, 180], [-40, 25.4, 0]]) m.copy('bench', x, 0.04, z, t);
  for (const [x, z, t] of [[-6, 26.4, 20], [7.6, 19.4, 200], [-30, 27, 0]]) m.copy('fox', x, 0, z, t); for (const [x, z] of [[-4.6, 20], [6.4, 26], [-19, 30], [29, 31], [-27, 30], [21, 31]]) m.copy('lantern', x, 0.03, z, 0);
  for (const [who, x, z, d] of [['passer', -14, 22.8, 90], ['courier', 14, 22, 270], ['passer', -24, 31, 170], ['guard', 27, 19.4, 0]] as const) m.place(who, x, 0.06, z, d);
}
