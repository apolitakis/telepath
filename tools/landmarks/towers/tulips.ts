import { circle, dice, type Mason, type P2, type P3 } from '../mason.ts';
import { GREENS, hasBollard, strip } from '../more.ts';
import { hasBench, hasBush, hasTree, hasTuft } from '../things.ts';
import { hasDot, hasLantern, letters, mix, smooth } from '../sketch.ts';

/** After Little Island in New York: a park on a bunch of concrete flowers that stand in the river. At night each flower glows from inside. */
const PINK = 0xff6ab0, GOLD = 0xffc070, TIDE = -1.5, EACH = 11.6;
/** The land rises to two hills, with a hollow for a stage between them. */
const high = (x: number, z: number): number => 7 + 15 * Math.exp(-((x + 30) ** 2 + (z + 24) ** 2) / 620) + 9 * Math.exp(-((x - 26) ** 2 + (z - 26) ** 2) / 420) + 6 * Math.exp(-((x - 32) ** 2 + (z + 30) ** 2) / 300) - 3 * Math.exp(-((x + 14) ** 2 + (z - 20) ** 2) / 260);
const land = (x: number, z: number): number => { const a = Math.atan2(z, x); return Math.hypot(x / 1.08, z) - (47 + 4 * Math.sin(a * 3 + 0.6) + 2 * Math.sin(a * 5)); };

export function build(m: Mason): void {
  m.pen.dirt = 0.25;
  hasTree(m, 'tree', 6.5, 61, 0.16, 1500, 200); hasTree(m, 'cherry', 5.4, 62, 0.15, 1900, 260); hasBush(m, 'bush', 0.6, 160, 4, 0.09); hasTuft(m, 'reed', 0.8, 0.5, 50, 5, 60);
  hasBench(m, 'bench', 2.2, PINK); hasBollard(m, 'bollard', PINK); hasDot(m, 'dot', GOLD, 0.12, 8, 4); hasLantern(m, 'lantern', PINK, 0.8);
  // One flower: a stem that opens into six petals with a deep notch between them.
  m.part('flower', 900, () => m.fine(6, () => {
    const petal = (s: number, t: number): P3 => { const a = s * Math.PI * 2, notch = Math.abs(Math.sin(a * 3)) ** 0.5, r = mix(0.85, 6.9, t ** 1.9) * (1 - 0.09 * (1 - notch) * t); return [Math.sin(a) * r, -8 + 8 * t ** 0.72 - 0.7 * (1 - notch) * t * t, Math.cos(a) * r]; };
    m.use('concrete', 0xd8d2c8, { dirt: 0.35 }).sheet(36, 9, (s, t) => petal(1 - s, t), true, 0.24);
    m.light(0xffffff, 3, 7).lathe([[0.9, -7.3], [1.3, -6.6], [1.1, -6.5], [0.8, -7.2]], 0, 0, 0, 12);
  }), 'same');
  const flowers: P3[] = [];
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const [x, z] = [(i + (j % 2 ? 0.5 : 0)) * EACH, j * EACH * 0.87]; if (land(x, z) < 1) flowers.push([x, high(x, z), z]); }
  const rnd = dice(41);
  m.section('stems', 1e9, 3, () => { for (const [x, y, z] of flowers) { m.use('concrete', 0xb8b2a8, { dirt: 0.5 }).tube([[x, TIDE - 3, z], [x, y - 7.6, z]], 0.86, 14, 0, false); m.use('concrete', 0x4c4a44, { dirt: 0.9 }).tube([[x, TIDE - 1, z], [x, TIDE + 1.3, z]], 0.89, 14, 0, false); } });
  for (const [x, y, z] of flowers) m.copy('flower', x, y - 0.3, z, rnd() * 60, [PINK, PINK, GOLD, 0xff8a70, 0xc080ff][Math.floor(rnd() * 5)]);
  // Light on the water under them, so that they stand out of the dark.
  m.section('lights', 1e9, 4, () => { for (const [n, [x, y, z]] of flowers.entries()) if (Math.hypot(x, z) > 30 && n % 2 === 0) m.flood(x * 1.14, TIDE + 0.5, z * 1.14, [-x / 90, 1, -z / 90], [0xffa0c8, 0xffc890, 0xd0a0ff][n % 3], 260 + y * 8, 0.5); });
  m.section('land', 1e9, 2.4, () => {
    const N = 46, S = 2.5, id = (i: number, j: number): [number, number] => [(i - N / 2) * S, (j - N / 2) * S];
    m.use('grass', 0x4c6238, { dirt: 0.15 });
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const c = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)];
      if (c.every(([x, z]) => land(x, z) > 2.5)) continue;
      const p = c.map(([x, z]): P3 => { const over = Math.max(0, land(x, z) - 2.5), k = over ? 1 - over / Math.hypot(x, z) : 1; return [x * k, high(x * k, z * k) + 0.15, z * k]; });
      m.quad(p[3], p[2], p[1], p[0]);
    }
  });
  // The path winds over both hills.
  const way = (t: number): P2 => { const a = t * Math.PI * 2 * 1.5 + 0.1, r = mix(39, 12, t) + 4 * Math.sin(t * 21); return [Math.cos(a) * r, Math.sin(a) * r * 0.9]; };
  m.section('path', 1e9, 2, () => {
    const many = 120, left: P3[] = [], right: P3[] = [];
    for (let i = 0; i <= many; i++) { const [a, b] = [way(i / many), way(Math.min(1, i / many) + 0.002)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], y = high(...a) + 0.5; left.push([a[0] + nx * 1.5, y, a[1] + nz * 1.5]); right.push([a[0] - nx * 1.5, y, a[1] - nz * 1.5]); }
    m.use('planks', 0xa89888, { kind: 'wet', dirt: 0.3 }); strip(m, left, right);
    m.light(PINK, 2.6, 3).tube(left, 0.05, 5, 0, false); m.light(GOLD, 2.6, 3).tube(right, 0.05, 5, 0, false);
  });
  for (let i = 4; i < 118; i += 5) { const [x, z] = way(i / 120); m.copy('bollard', x + 1.9, high(x, z) + 0.2, z); }
  for (let i = 0; i < 300; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 46, [x, z] = [Math.cos(a) * r, Math.sin(a) * r]; if (Array.from({ length: 80 }, (_, k) => way(k / 80)).some((p) => Math.hypot(p[0] - x, p[1] - z) < 2.8) || Math.hypot(x + 14, z - 20) < 11) continue; if (i < 130) m.copy(rnd() < 0.55 ? 'cherry' : 'tree', x, high(x, z), z, rnd() * 360, 0xffffff, [0.8 + rnd() * 0.5, 0.8 + rnd() * 0.5, 0.8 + rnd() * 0.5]); }
  for (const c of m.copies) if (c.part === 'cherry') c.tint = [0xffb0d0, 0xff9cc4, 0xffc4dc][c.seed % 3]; else if (c.part === 'tree') c.tint = GREENS[c.seed % 5];
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 47, [x, z] = [Math.cos(a) * r, Math.sin(a) * r]; if (Math.hypot(x + 14, z - 20) > 10) m.copy(rnd() < 0.5 ? 'bush' : 'reed', x, high(x, z) + 0.1, z, rnd() * 360, [0xd06a9c, 0x6a8a4c, 0xc8a0d8, 0x5c7438][i % 4]); }
  m.section('lights', 1e9, 4, () => { for (let i = 0; i < 34; i++) { const [x, z] = way((i + 0.5) / 34), y = high(x, z); m.light([GOLD, PINK, 0xd0a0ff][i % 3], 3, 60).box(x - 2.1, y + 2.9, z - 0.16, x - 1.8, y + 3.2, z + 0.16, 0); m.use('steel', 0x50565c).tube([[x - 1.95, y, z], [x - 1.95, y + 2.9, z]], 0.05, 6); } });
  stage(m);
  // Two bridges to the land, and the name over the first.
  m.section('bridges', 1e9, 3, () => { for (const z of [-20, 18]) { const y = high(44, z); m.use('planks', 0x8c8078, { kind: 'wet', dirt: 0.3 }); m.put(0, 0, 0, 0, () => m.sheet(2, 16, (s, t) => [mix(44, 90, t), mix(y + 0.5, 0.15, smooth(t)), z + (0.5 - s) * 5], true, 0.3)); for (const s of [-2.5, 2.5]) { m.use('steel', 0xb0b4b8).tube(Array.from({ length: 13 }, (_, k): P3 => [mix(44, 90, k / 12), mix(y + 0.5, 0.15, smooth(k / 12)) + 1.1, z + s]), 0.05, 6, 0, false); m.light(PINK, 2.8, 3).tube(Array.from({ length: 13 }, (_, k): P3 => [mix(44, 90, k / 12), mix(y + 0.5, 0.15, smooth(k / 12)) + 0.1, z + s]), 0.05, 5, 0, false); } for (let k = 1; k < 4; k++) m.use('concrete', 0xb8b2a8).tube([[44 + k * 11, TIDE - 2, z], [44 + k * 11, mix(y, 0, smooth(k / 4.2)), z]], 0.6, 10, 0, false); } });
  letters(m, '花桟橋', 2.6, 86, 6.4, 18, 90, { font: 'zena', color: PINK, glow: 2.2 });
}

function stage(m: Mason): void {
  const y = high(-14, 20) + 0.35;
  m.section('stage', 1e9, 2, () => {
    m.use('planks', 0xb0a090, { dirt: 0.2, kind: 'polished' }).slab(circle(5, 32, -14, 20), y - 0.4, y + 0.3, [], true);
    m.light(GOLD, 3, 3).tube(circle(5.05, 33, -14, 20).concat([circle(5.05, 33, -14, 20)[0]]).map(([a, b]): P3 => [a, y + 0.2, b]), 0.05, 5, 0, false);
    for (let r = 0; r < 4; r++) m.use('planks', 0xa09080, { dirt: 0.3 }).slab([...Array.from({ length: 19 }, (_, i): P2 => { const a = 2.3 + (i / 18) * 3.2; return [-14 + Math.cos(a) * (8.5 + r * 1.6), 20 + Math.sin(a) * (8.5 + r * 1.6)]; }), ...Array.from({ length: 19 }, (_, i): P2 => { const a = 2.3 + ((18 - i) / 18) * 3.2; return [-14 + Math.cos(a) * (7.5 + r * 1.6), 20 + Math.sin(a) * (7.5 + r * 1.6)]; })], y + 0.2 + r * 0.5, y + 0.62 + r * 0.5);
  });
  for (let k = 0; k < 26; k++) m.copy('lantern', -24 + (k % 13) * 1.7, y + 5.4 - Math.sin(((k % 13) / 12) * Math.PI) * 1.4, k < 13 ? 15 : 25);
}
