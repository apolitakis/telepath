import { dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasBush, hasTree } from '../things.ts';
import { deck, hasLantern, letters, roof } from '../sketch.ts';

/** After Dogo Onsen in Matsuyama and the inn Kanaguya in Nagano: a bathhouse of wood that every owner added a floor to. */
const WARM = 0xffb45c, RED = 0xff4830, DARK = 0x4a2e20, TILE = 0x3a4044, SEA = 0x70f0e0;
type Floor = readonly [x: number, z: number, hx: number, hz: number, y: number, h: number];
/** Every floor with the roof under the next one. */
const MAIN: readonly Floor[] = [[0, -3, 17, 14, 0.8, 4.6], [-1, -3.5, 14.4, 11.6, 6.6, 3.5], [0.5, -4, 11.8, 9.4, 11.4, 3.4], [-0.5, -4.5, 8.6, 7, 16, 3.2], [0, -4.5, 5.4, 4.8, 20.4, 3]];
const WEST: readonly Floor[] = [[-19, 10, 5.6, 8.5, 0.6, 3.8], [-19, 9.5, 4.4, 6.8, 5.6, 3], [-18.6, 9, 3, 4.8, 9.8, 2.8]];
const EAST: readonly Floor[] = [[20, -16, 5.2, 9.5, 0.6, 3.8], [20, -16.5, 4.1, 7.6, 5.6, 3], [20, -17, 3.1, 5.4, 9.8, 2.7], [20, -17, 2.2, 3, 13.6, 2.5]];

export function build(m: Mason): void {
  m.pen.dirt = 0.25;
  hasLantern(m, 'lantern', 0xffffff, 0.95); hasTree(m, 'pine', 5.6, 88, 0.13, 1900, 120); hasBush(m, 'bush', 0.6, 180, 4, 0.07);
  m.part('stone', 90, () => m.fine(9, () => m.use('granite', 0x8c8a84, { dirt: 0.5 }).lathe([[0, 0.55], [0.5, 0.5], [0.85, 0.2], [0.9, 0], [0.7, -0.4]], 0, 0, 0, 9)), 'same');
  for (const [n, list] of [MAIN, WEST, EAST].entries()) house(m, list, n);
  drum(m); gate(m); pools(m); chimney(m); bridges(m); ground(m);
}

function house(m: Mason, floors: readonly Floor[], n: number): void {
  floors.forEach(([x, z, hx, hz, y, h], f) => {
    const [x0, z0, x1, z1] = [x - hx, z - hz, x + hx, z + hz], line = rect(x0, z0, x1, z1), next = floors[f + 1];
    const front = { bay: 1.9, floor: h, kind: 6 as const, seed: 300 + n * 20 + f, awake: 0.86, far: 0 as const, wall: 0x6a4630, deep: 4 };
    for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]]; m.glass([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]], front, i * 20 + 3, f); }
    m.section(f < 2 ? 'wood' : 'wood high', 1e9, 2.2, () => {
      // Posts and rails in front of paper windows, and a balcony around each floor above the first.
      m.use('planks', DARK, { dirt: 0.3 });
      for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.round(long / 1.9); for (let j = 0; j <= k; j++) { const t = j / k, [px, pz] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; m.box(px - 0.1, y, pz - 0.1, px + 0.1, y + h, pz + 0.1, 0, 'yY'); } }
      for (const q of [0, h * 0.32, h * 0.72]) for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]]; m.beam([a[0], y + q + 0.1, a[1]], [b[0], y + q + 0.1, b[1]], 0.16, 0.16, 0, 0); }
      if (f) {
        m.use('planks', 0x6a4230, { dirt: 0.3 }).slab(rect(x0 - 1.2, z0 - 1.2, x1 + 1.2, z1 + 1.2), y - 0.35, y - 0.1, [rect(x0, z0, x1, z1)]);
        const r = rect(x0 - 1.1, z0 - 1.1, x1 + 1.1, z1 + 1.1); m.use('painted', 0xa82c20, { dirt: 0.35 });
        for (let i = 0; i < 4; i++) { const [a, b] = [r[i], r[(i + 1) % 4]], k = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5); for (const q of [0.35, 0.85]) m.beam([a[0], y + q, a[1]], [b[0], y + q, b[1]], 0.07, 0.09, 0, 0); for (let j = 0; j < k; j++) { const t = j / k, [px, pz] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; m.box(px - 0.05, y - 0.1, pz - 0.05, px + 0.05, y + 0.98, pz + 0.05, 0, 'y'); } }
      }
      // The roof over it, and light under its eaves.
      const last = !next, [ix, iz] = last ? (hx > hz ? [hx - hz * 0.55, 0.15] : [0.15, hz - hx * 0.55]) : [next[2] + 0.6, next[3] + 0.6];
      roof(m, last ? x : next[0], last ? z : next[1], hx + 2.3, hz + 2.3, ix, iz, y + h - 0.15, last ? Math.min(hx, hz) * 0.75 + 0.9 : next[4] - y - h - 0.1, TILE, 0.75, WARM);
      if (last) for (const s of [-1, 1]) m.use('painted', 0xc8a850, { metal: 0.8, dirt: 0.2 }).lathe([[0, 1.5], [0.12, 1], [0.34, 0.6], [0.16, 0.2], [0.3, 0]], x + (hx > hz ? s * ix : 0), y + h + Math.min(hx, hz) * 0.75 + 1.1, z + (hx > hz ? 0 : s * iz), 10);
    });
    // Lanterns all along.
    const k = rect(x0 - 1.9, z0 - 1.9, x1 + 1.9, z1 + 1.9);
    for (let i = 0; i < 4; i++) { const [a, b] = [k[i], k[(i + 1) % 4]], many = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5); for (let j = 1; j < many; j++) { const t = j / many; m.copy('lantern', a[0] + (b[0] - a[0]) * t, y + h - 0.5, a[1] + (b[1] - a[1]) * t, 0, f % 2 ? WARM : RED); } }
  });
}

/** The room with the drum on top, its panes red. It beats at six in the morning. */
function drum(m: Mason): void {
  const [x, z, y] = [0, -4.5, 27.6];
  m.section('wood high', 1e9, 2.2, () => {
    m.light(RED, 1.9, 2.4).box(x - 1.7, y, z - 1.7, x + 1.7, y + 2.4, z + 1.7, 0, 'yY');
    m.use('planks', DARK); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) m.box(x + i * 0.86 - 0.07, y, z + s * 1.72 - 0.07, x + i * 0.86 + 0.07, y + 2.4, z + s * 1.72 + 0.07, 0).box(x + s * 1.72 - 0.07, y, z + i * 0.86 - 0.07, x + s * 1.72 + 0.07, y + 2.4, z + i * 0.86 + 0.07, 0);
    for (const q of [0.05, 0.9, 1.6, 2.35]) for (const s of [-1, 1]) m.box(x - 1.8, y + q - 0.05, z + s * 1.74 - 0.06, x + 1.8, y + q + 0.05, z + s * 1.74 + 0.06, 0).box(x + s * 1.74 - 0.06, y + q - 0.05, z - 1.8, x + s * 1.74 + 0.06, y + q + 0.05, z + 1.8, 0);
    roof(m, x, z, 2.9, 2.9, 0.12, 0.12, y + 2.3, 2, TILE, 0.5);
    m.use('painted', 0xc8a850, { metal: 0.9, dirt: 0.1 }).lathe([[0, 3.2], [0.05, 2.4], [0.3, 1.9], [0.1, 1.5], [0.38, 0.7], [0.1, 0.2], [0.3, 0]], x, y + 4.2, z, 12);
  });
}

/** The entrance under a bowed gable, with cloths for men and women. */
function gate(m: Mason): void {
  m.section('gate', 1e9, 1.6, () => {
    for (const s of [-1, 1]) for (const z of [12.5, 17]) m.use('planks', DARK).box(s * 5.4 - 0.22, 0, z - 0.22, s * 5.4 + 0.22, 4.8, z + 0.22, 0.03, 'y');
    const bow = (s: number): number => 5.1 + 2.1 * Math.cos((s - 0.5) * Math.PI) ** 2 + 0.5 * Math.abs(s * 2 - 1) ** 4;
    m.use('corrugated', TILE, { metal: 0, rough: 0.8, dirt: 0.3 }).sheet(26, 5, (s, t) => [(s - 0.5) * 14.6, bow(s), 11 + (1 - t) * 7.4 - 0], true, 0.3);
    m.use('planks', 0x7c4a30).plate([...Array.from({ length: 21 }, (_, i): P2 => [-5.4 + i * 0.54, 0]), ...Array.from({ length: 21 }, (_, i): P2 => [5.4 - i * 0.54, 0.001])], -5);
    m.put(0, 0, 18.1, 0, () => { m.use('painted', 0xa82c20, { dirt: 0.25 }).plate([...Array.from({ length: 23 }, (_, i): P2 => { const s = 0.06 + (i / 22) * 0.88; return [(s - 0.5) * 14.6, -bow(s) + 0.16]; }), [6, -4.5], [-6, -4.5]], 0); }, 90);
    m.light(WARM, 2.6, 2).tube(Array.from({ length: 23 }, (_, i): P3 => { const s = i / 22; return [(s - 0.5) * 14.6, bow(s) - 0.22, 18.45]; }), 0.06, 5, 0, false);
    // Cloths in the door, blue and red.
    for (const [x0, c] of [[-5, 0x2848a0], [0.4, 0xa82838]] as const) for (let k = 0; k < 4; k++) m.use('cloth', c, { dirt: 0.1 }).sheet(4, 4, (s, t) => [x0 + k * 1.15 + s * 1.1, 2.2 + t * 1.9, 11.4 + Math.sin(s * 3.1 + k) * 0.08 * (1 - t)], true, 0.02);
    m.light(WARM, 2, 3).box(-5, 4.35, 11.2, 5, 4.45, 11.6, 0);
  });
  letters(m, '千湯', 1.5, 0, 5.5, 18.14, 0, { font: 'zena', color: 0xffd890, glow: 2, deep: 0.12 });
  letters(m, '男', 1.1, -2.8, 3, 11.52, 0, { font: 'zena', color: 0xffffff, glow: 1, deep: 0.02 }); letters(m, '女', 1.1, 2.6, 3, 11.52, 0, { font: 'zena', color: 0xffffff, glow: 1, deep: 0.02 });
}

/** Baths in the open, among rocks. The water shines green from below. */
function pools(m: Mason): void {
  const rnd = dice(5);
  for (const [x, z, a, b] of [[15, 17, 8.4, 6.4], [-19, -14, 5, 9]] as const) {
    const edge = Array.from({ length: 28 }, (_, i): P2 => { const q = (i / 28) * 6.283, r = 1 + 0.12 * Math.sin(q * 3 + x) + 0.06 * Math.sin(q * 5); return [x + Math.sin(q) * a * r, z + Math.cos(q) * b * r]; });
    m.section('pools', 1e9, 1.5, () => { m.use('pebbles', 0x3c8c84, { kind: 'water', dirt: 0 }).plate(edge, 0.42); });
    edge.forEach(([px, pz]) => { m.copy('stone', px, 0.25, pz, rnd() * 360, [0x8c8a84, 0x74726e, 0x9a968c][Math.floor(rnd() * 3)], [0.9 + rnd() * 0.5, 0.9 + rnd() * 0.9, 0.9 + rnd() * 0.5]); if (rnd() < 0.3) m.copy('bush', px * 1.04, 0.1, pz * 1.04, 0, 0x4a6a34); });
    m.section('pools', 1e9, 1.5, () => { for (let i = 0; i < 5; i++) { const q = i * 1.256; m.light(SEA, 3, 9).box(x + Math.sin(q) * a * 0.8 - 0.25, 0.45, z + Math.cos(q) * b * 0.8 - 0.25, x + Math.sin(q) * a * 0.8 + 0.25, 0.5, z + Math.cos(q) * b * 0.8 + 0.25, 0); } });
  }
}

/** Every bath of the old town has a chimney one can see from the next one. */
function chimney(m: Mason): void {
  const [x, z] = [9.5, -25];
  m.section('chimney', 1e9, 2.6, () => { m.use('brick', 0x9c6a54, { dirt: 0.5 }).lathe([[1.9, 0], [1.25, 36], [1.5, 36.3], [1.5, 37.4], [1.1, 37.4], [1, 34]], x, 0, z, 20); m.use('steel', 0x50565c, { dirt: 0.6 }); for (let y = 5; y < 36; y += 5) m.lathe([[1.98 - y * 0.018, y], [1.98 - y * 0.018, y + 0.24], [1.7 - y * 0.018, y + 0.24]], x, 0, z, 20); for (let y = 2; y < 36; y += 0.5) m.box(x - 0.25, y, z + 2 - y * 0.018, x + 0.25, y + 0.05, z + 2.1 - y * 0.018, 0); m.flood(x + 3, 15.4, z + 5, [-0.4, 1, -0.6], 0xffc890, 260, 0.5); });
  letters(m, '千湯', 2.3, x, 27, z + 1.72, 0, { color: RED, glow: 2.4, down: true, deep: 0.1 });
}

/** Covered bridges from house to house. */
function bridges(m: Mason): void {
  m.section('bridges', 1e9, 2, () => {
    for (const [a, b] of [[[-10, 7.2, 8], [-15, 7.2, 9]], [[14, 7.2, -14], [17, 7.2, -15]], [[12, 12.2, -11], [18, 11.2, -15]]] as [P3, P3][]) {
      m.use('painted', 0xa82c20, { dirt: 0.3 }).beam(a, b, 2.4, 0.3); for (const s of [-1, 1]) m.beam([a[0], a[1] + 1, a[2] + s * 1.1], [b[0], b[1] + 1, b[2] + s * 1.1], 0.1, 0.1); m.use('corrugated', TILE, { metal: 0 }).beam([a[0], a[1] + 2.7, a[2]], [b[0], b[1] + 2.7, b[2]], 3.2, 0.24); m.light(WARM, 2.2, 3).beam([a[0], a[1] + 2.5, a[2]], [b[0], b[1] + 2.5, b[2]], 0.1, 0.08);
    }
  });
}

function ground(m: Mason): void {
  const rnd = dice(9);
  m.section('ground', 1e9, 2, () => {
    m.use('granite', 0x6c6a64, { kind: 'wet', dirt: 0.5 }).plate(rect(-27, -30, 27, 30), 0.02);
    m.use('granite', 0x7c7a74, { dirt: 0.5 }); deck(m, -18.6, -18.4, 18.6, 12.4, 0.8, 0.8); deck(m, -6.6, 12.4, 6.6, 14, 0.5, 0.5); deck(m, -6.6, 14, 6.6, 15, 0.25, 0.25);
    for (const [x, z] of [[-12, 18], [9, 26]]) { m.use('granite', 0x9a978e, { dirt: 0.5 }).box(x - 0.45, 0, z - 0.45, x + 0.45, 0.3, z + 0.45, 0.04).lathe([[0.22, 0.3], [0.18, 1.3]], x, 0, z, 10).box(x - 0.4, 1.3, z - 0.4, x + 0.4, 1.45, z + 0.4, 0.04).lathe([[0.75, 2.05], [0.1, 2.5], [0, 2.7]], x, 0, z, 8); m.light(WARM, 3, 6).box(x - 0.26, 1.45, z - 0.26, x + 0.26, 2.05, z + 0.26, 0); }
  });
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.283; m.copy('pine', Math.max(-25, Math.min(25, Math.cos(a) * 30)), 0, Math.max(-28, Math.min(28, Math.sin(a) * 34)), rnd() * 360, [0x3e5e3a, 0xb85838, 0x4a6a34, 0xc87838][i % 4], [0.9 + rnd() * 0.5, 0.9 + rnd() * 0.6, 0.9 + rnd() * 0.5]); }
  // A string of lanterns over the street side.
  for (let k = 0; k < 18; k++) m.copy('lantern', -25.5 + k * 3, 4.6 - Math.sin(((k % 6) / 5) * Math.PI) * 0.7, 29, 0, k % 2 ? RED : WARM);
}
