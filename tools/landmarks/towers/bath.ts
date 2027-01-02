import { dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasBench, hasBush, hasTree } from '../things.ts';
import { deck, hasDot, hasLantern, letters, roof, room, slope, steps, through, type Hole } from '../sketch.ts';

/** After Dogo Onsen in Matsuyama and the inn Kanaguya in Nagano: a bathhouse of wood that every owner added a floor to. */
const WARM = 0xffb45c, RED = 0xff4830, DARK = 0x4a2e20, TILE = 0x3a4044, SEA = 0x70f0e0;
type Floor = readonly [x: number, z: number, hx: number, hz: number, y: number, h: number];
/** Every floor with the roof under the next one. */
const MAIN: readonly Floor[] = [[0, -3, 17, 14, 0.8, 4.6], [-1, -3.5, 14.4, 11.6, 6.6, 3.5], [0.5, -4, 11.8, 9.4, 11.4, 3.4], [-0.5, -4.5, 8.6, 7, 16, 3.2], [0, -4.5, 5.4, 4.8, 20.4, 3]];
const WEST: readonly Floor[] = [[-21, 10, 3.8, 8.5, 0.6, 3.8], [-21, 9.5, 3, 6.8, 5.6, 3], [-20.8, 9, 2.3, 4.8, 9.8, 2.8]];
const EAST: readonly Floor[] = [[21.4, -16, 3.5, 9.5, 0.6, 3.8], [21.4, -16.5, 2.9, 7.6, 5.6, 3], [21.4, -17, 2.4, 5.4, 9.8, 2.7], [21.4, -17, 1.8, 3, 13.6, 2.5]];
/** Ways in: from the street behind the cloths, for men and for women, and from the balconies. Which floor, which side as -z, +x, +z and -x, and from where to where. */
const DOORS: readonly (readonly [floor: number, side: 'n' | 'e' | 's' | 'w', from: number, to: number, high: number])[] = [[0, 's', -4.4, -1.6, 3], [0, 's', 1.3, 4.1, 3], [1, 's', -2, 0, 2.6], [1, 'e', -4.5, -2.5, 2.6], [1, 'w', -4.5, -2.5, 2.6], [1, 'n', -2, 0, 2.6]];
const LOW = 0.8, UP = 6.6;
/** The steps from the street side of the house to its second floor. */
const STAIR = ['x', 12.6, 2.6, 5.9, 7.5, LOW, UP] as const;
export const ramps = [slope(...STAIR)];

export function build(m: Mason): void {
  m.pen.dirt = 0.25;
  hasLantern(m, 'lantern', 0xffffff, 0.95); hasTree(m, 'pine', 5.6, 88, 0.13, 1900, 120); hasBush(m, 'bush', 0.6, 180, 4, 0.07);
  m.part('stone', 90, () => m.fine(9, () => m.use('granite', 0x8c8a84, { dirt: 0.5 }).lathe([[0, 0.55], [0.5, 0.5], [0.85, 0.2], [0.9, 0], [0.7, -0.4]], 0, 0, 0, 9)), 'same');
  for (const [n, list] of [MAIN, WEST, EAST].entries()) house(m, list, n);
  within(m); upstairs(m); drum(m); gate(m); pools(m); chimney(m); bridges(m); ground(m);
}

/** Which side of a house an edge is on. */
const side = (a: P2, b: P2): 'n' | 'e' | 's' | 'w' => (a[0] === b[0] ? (a[0] > 0 ? 'e' : 'w') : a[1] > 0 ? 's' : 'n');
function house(m: Mason, floors: readonly Floor[], n: number): void {
  floors.forEach(([x, z, hx, hz, y, h], f) => {
    const [x0, z0, x1, z1] = [x - hx, z - hz, x + hx, z + hz], line = rect(x0, z0, x1, z1), next = floors[f + 1];
    const front = { bay: 1.9, floor: h, kind: 6 as const, seed: 300 + n * 20 + f, awake: 0.86, far: 0 as const, wall: 0x6a4630, deep: 4 };
    for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]]; const way = n ? [] : DOORS.filter((d) => d[0] === f && d[1] === side(a, b)), k = a[0] === b[0] ? 1 : 0, forth = b[k] > a[k] ? 1 : -1;
      const cuts = [a[k], ...way.flatMap((d) => [d[2], d[3]]).toSorted((p, q) => (p - q) * forth), b[k]], to = (v: number, up: number): P3 => (k ? [a[0], up, v] : [v, up, a[1]]);
      for (let j = 0; j < cuts.length; j += 2) m.glass(to(cuts[j], y), to(cuts[j + 1], y), to(cuts[j + 1], y + h), to(cuts[j], y + h), front, i * 20 + 3 + j, f);
      for (const d of way) m.glass(to(forth > 0 ? d[2] : d[3], y + d[4]), to(forth > 0 ? d[3] : d[2], y + d[4]), to(forth > 0 ? d[3] : d[2], y + h), to(forth > 0 ? d[2] : d[3], y + h), front, i * 20, f); }
    const shut = (px: number, pz: number): boolean => !n && DOORS.some((d) => d[0] === f && Math.abs((d[1] === 's' ? z1 : d[1] === 'n' ? z0 : d[1] === 'e' ? x1 : x0) - (d[1] === 's' || d[1] === 'n' ? pz : px)) < 0.1 && (d[1] === 's' || d[1] === 'n' ? px : pz) > d[2] + 0.05 && (d[1] === 's' || d[1] === 'n' ? px : pz) < d[3] - 0.05);
    m.section(f < 2 ? 'wood' : 'wood high', 1e9, 2.2, () => {
      // Posts and rails in front of paper windows, and a balcony around each floor above the first.
      m.use('planks', DARK, { dirt: 0.3 });
      for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.round(long / 1.9); for (let j = 0; j <= k; j++) { const t = j / k, [px, pz] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (!shut(px, pz)) m.box(px - 0.1, y, pz - 0.1, px + 0.1, y + h, pz + 0.1, 0, 'yY'); } }
      for (const q of [0, h * 0.32, h * 0.72]) for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]]; const k = a[0] === b[0] ? 1 : 0, cuts = [a[k], ...(n || !q ? [] : DOORS.filter((d) => d[0] === f && d[1] === side(a, b)).flatMap((d) => [d[2], d[3]])), b[k]].toSorted((p, r) => p - r); for (let j = 0; j < cuts.length; j += 2) m.beam(k ? [a[0], y + q + 0.1, cuts[j]] : [cuts[j], y + q + 0.1, a[1]], k ? [a[0], y + q + 0.1, cuts[j + 1]] : [cuts[j + 1], y + q + 0.1, a[1]], 0.16, q ? 0.16 : 0.08, 0, 0); }
      if (f) {
        m.use('planks', 0x6a4230, { dirt: 0.3 }).slab(rect(x0 - 1.6, z0 - 1.6, x1 + 1.6, z1 + 1.6), y - 0.35, y - 0.1, [rect(x0, z0, x1, z1)]);
        const r = rect(x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5); m.use('painted', 0xa82c20, { dirt: 0.35 });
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

/** The ground floor: a lobby with shoes, milk and somebody on a high seat, and behind it one great bath with a mountain on its wall. */
function within(m: Mason): void {
  const [x0, z0, x1, z1, high, mid] = [-14.8, -16.6, 15.6, 10.6, 5.1, 5.6];
  const way: Hole[] = [[-4.4, -1.6, LOW, LOW + 3], [1.3, 4.1, LOW, LOW + 3]], on: Hole[] = [[-12.4, -9.8, LOW, LOW + 3], [-3.6, -1, LOW, LOW + 3]], gap = rect(1.6, 5.9, 11, 7.5);
  hasDot(m, 'drop', 0xfff0d0, 0.1, 6, 3, 120); hasBench(m, 'bench', 1.8, WARM);
  m.part('pail', 60, () => m.fine(3, () => { m.use('veneer', 0xe0b078, { dirt: 0 }).lathe([[0, 0.02], [0.1, 0.02], [0.125, 0.14], [0.112, 0.14], [0.092, 0.04], [0, 0.04]], 0, 0, 0, 14); m.use('painted', 0xc8a050, { metal: 0.9 }).lathe([[0.118, 0.09], [0.122, 0.09], [0.123, 0.11], [0.119, 0.11]], 0, 0, 0, 14); }), 'same');
  m.part('seat', 60, () => m.use('veneer', 0xe0b078, { dirt: 0 }).box(-0.17, 0.2, -0.12, 0.17, 0.24, 0.12, 0.01).box(-0.16, 0, -0.1, -0.12, 0.2, 0.1, 0).box(0.12, 0, -0.1, 0.16, 0.2, 0.1, 0), 'same');
  m.section('within', 220, 1.1, () => {
    m.use('planks', 0x8a5c3c, { dirt: 0.15 }); for (const h of way) through(m, 'z', [h[0], z1, h[1], 11], LOW, h[3]);
    room(m, [x0, mid + 0.2, x1, z1], LOW, high, { s: way, n: on });
    m.use('parquet', 0xb08050, { dirt: 0.15 }).plate(rect(x0, mid + 0.2, x1, z1), LOW);
    // Blue and white tiles below, plaster above, as every bath has them.
    m.use('tiles', 0xdce8e4, { dirt: 0.12 }); room(m, [x0, z0, x1, mid], LOW, high, { s: on }); for (const h of on) through(m, 'z', [h[0], mid, h[1], mid + 0.2], LOW, h[3]);
    m.use('tiles', 0x9cc4c0, { dirt: 0.12, kind: 'polished' }).plate(rect(x0, z0, x1, mid), LOW);
    m.use('planks', 0x8a5c3c, { dirt: 0.15 }).plate(rect(x0, z0, x1, z1), high, [gap], false); for (let k = 0; k < 8; k++) { const z = z0 + 2 + k * 2.8; if (z < 5) m.box(x0, high - 0.3, z - 0.12, x1, high, z + 0.12, 0.02, 'Y'); }
    for (const x of [-9.4, -3.2, 3.2, 9.4]) for (const z of [-11.5, -3.4]) m.box(x - 0.19, LOW, z - 0.19, x + 0.19, high, z + 0.19, 0.03, 'yY');
    m.use('tiles', 0x2c6c9c, { dirt: 0.1 }).box(x0, LOW + 1.1, z0, x1, LOW + 1.26, z0 + 0.05, 0).box(x0, LOW + 1.1, z0, x0 + 0.05, LOW + 1.26, mid, 0).box(x1 - 0.05, LOW + 1.1, z0, x1, LOW + 1.26, mid, 0);
  });
  // Three basins, one above the other in heat. Light comes up through the water.
  m.section('basins', 220, 0.9, () => {
    for (const [a, b, c, d, c2, warm] of [[-7.6, -9.8, 7.6, -5.2, 0x3c9c94, 22], [-7.6, -1.6, -1, 2.6, 0x3c9c94, 16], [1, -1.6, 7.6, 2.6, 0xa84c3c, 14]] as const) {
      m.use('tiles', 0x2c7c9c, { dirt: 0.1 }); for (const r of [[a, b, c, b + 0.45], [a, d - 0.45, c, d], [a, b + 0.45, a + 0.45, d - 0.45], [c - 0.45, b + 0.45, c, d - 0.45]] as const) m.box(r[0], LOW, r[1], r[2], LOW + 0.5, r[3], 0.04, 'y');
      m.use('pebbles', c2, { kind: 'water', dirt: 0 }).plate(rect(a + 0.45, b + 0.45, c - 0.45, d - 0.45), LOW + 0.4);
      for (let k = 0; k < 4; k++) m.light(c2 === 0xa84c3c ? 0xff8050 : SEA, 2.6, warm).box(a + 1.1 + (k * (c - a - 2.6)) / 3, LOW + 0.4, b + 0.5, a + 1.5 + (k * (c - a - 2.6)) / 3, LOW + 0.43, b + 0.66, 0);
    }
    // A spout of bamboo, and stones.
    m.use('veneer', 0x9ca060, { dirt: 0.1 }).tube([[0, LOW + 1.5, -10.6], [0, LOW + 1.1, -8.8]], 0.09, 10); m.use('granite', 0x6c6a64, { dirt: 0.3 }).box(-0.5, LOW, -10.8, 0.5, LOW + 1.5, -10, 0.1, 'y');
  });
  // The mountain that is on the wall of every bath, in tiles, with the city's own towers under it.
  m.section('mountain', 260, 1, () => {
    const y = (h: number): number => -(LOW + 1.3 + h), at = (pts: readonly P2[], deep: number, tint: number, glow = 0): void => { if (glow) m.light(tint, glow, 1); else m.use('tiles', tint, { dirt: 0.08, rough: 0.8 }); m.plate(pts.map(([px, h]): P2 => [px, y(h)]), deep); };
    m.put(0, 0, z0 + 0.03, 0, () => {
      at([[-14.7, 0], [15.5, 0], [15.5, 2.5], [-14.7, 2.5]], 0, 0x78b8dc); at([[-14.7, 0], [15.5, 0], [15.5, 0.9], [-14.7, 0.7]], 0.03, 0x2c6ca4);
      at([[-9, 0.72], [7.6, 0.85], [3, 1.35], [1.1, 2.15], [0.3, 2.34], [-1, 2.36], [-1.8, 2.15], [-4, 1.35]], 0.02, 0x2c4c8c); at([[1.6, 1.94], [1.1, 2.15], [0.3, 2.34], [-1, 2.36], [-1.8, 2.15], [-2.4, 1.85], [-1.6, 2], [-1.1, 1.75], [-0.4, 1.98], [0.2, 1.7], [0.8, 2]], 0.035, 0xf4f4f0);
      at(Array.from({ length: 20 }, (_, i): P2 => [10 + Math.sin(i * 0.314) * 0.56, 1.75 + Math.cos(i * 0.314) * 0.56]), 0.03, 0xe8503c);
      const rnd = dice(41); for (let k = 0; k < 26; k++) { const px = (k < 13 ? -14.4 : 8.1) + (k % 13) * 0.55, h = 0.9 + rnd() * 0.9; at([[px, 0.5], [px + 0.46, 0.5], [px + 0.46, h], [px, h]], 0.045, [0x24486c, 0x305c84, 0x1c3854][k % 3]); }
      for (const [a, h] of [[-12, 0.3], [-5, 0.16], [3, 0.34], [9, 0.2], [13, 0.4]]) at([[a - 1.1, h], [a - 0.4, h + 0.08], [a + 0.5, h + 0.02], [a + 1.2, h + 0.1], [a + 0.5, h - 0.04], [a - 0.4, h + 0.02]], 0.04, 0xf0f8f8);
    }, 90);
    m.light(0xfff0d8, 2.6, 7).box(-14, high - 0.42, z0 + 0.9, 15, high - 0.38, z0 + 1, 0);
  });
  // Where one washes first: taps, mirrors, a stool and a pail for each.
  for (const s of [-1, 1]) {
    m.section('taps', 120, 1, () => { m.light(0xfff0d8, 2.4, 5).box(s > 0 ? 15.45 : -14.7, high - 0.5, -14.4, s > 0 ? 15.5 : -14.65, high - 0.44, 4, 0); const x = s > 0 ? 15.55 : -14.75; m.use('tiles', 0xdce8e4, { dirt: 0.1 }).box(Math.min(x, x - s * 0.35), LOW, -14.5, Math.max(x, x - s * 0.35), LOW + 0.62, 4.2, 0.02, 'y'); for (let k = 0; k < 13; k++) { const z = -13.8 + k * 1.42; m.use('steel', 0xe8ecf0, { dirt: 0, rough: 0.25 }).box(Math.min(x - s * 0.02, x - s * 0.05), LOW + 1.4, z - 0.3, Math.max(x - s * 0.02, x - s * 0.05), LOW + 2.1, z + 0.3, 0.005); m.use('painted', 0xd0a850, { metal: 0.9, dirt: 0.1 }).tube([[x - s * 0.35, LOW + 0.5, z], [x - s * 0.47, LOW + 0.5, z], [x - s * 0.5, LOW + 0.42, z]], 0.02, 6); } });
    for (let k = 0; k < 13; k++) { m.copy('seat', s > 0 ? 14.5 : -13.7, LOW, -13.8 + k * 1.42, 90); m.copy('pail', s > 0 ? 15.1 : -14.3, LOW + (k % 3 ? 0.62 : 0), -13.45 + k * 1.42, k * 40, k % 4 ? 0xffffff : 0xf0d060); }
  }
  for (let k = 0; k < 20; k++) m.copy('pail', -8.4 + (k % 5) * 0.27, LOW + Math.floor(k / 5) * 0.14, 4.9, 0);
  for (const x of [-11.4, -5.8, 0, 5.8, 11.4]) for (const z of [-12.6, -3.4, 3.9]) m.copy('lantern', x, high - 0.35, z, 0, WARM);
  // The lobby: lockers for shoes, a high seat for whoever takes the money, a clock, and milk in bottles for after.
  m.section('lobby', 160, 1, () => {
    const rnd = dice(23); m.use('veneer', 0x9c6c40, { dirt: 0.1 }).box(x0, LOW, 6.3, x0 + 0.45, LOW + 1.9, 10.2, 0.02, 'y'); for (let r = 0; r < 6; r++) for (let c = 0; c < 11; c++) m.use('veneer', rnd() < 0.2 ? 0xc89058 : 0xb07c4c, { dirt: 0.1 }).box(x0 + 0.45, LOW + 0.1 + r * 0.3, 6.36 + c * 0.35, x0 + 0.48, LOW + 0.37 + r * 0.3, 6.67 + c * 0.35, 0.006);
    m.use('veneer', 0x7c4c2c, { dirt: 0.08 }).box(-7.6, LOW, 5.85, -5.4, LOW + 1.25, 7.3, 0.03, 'y').box(-7.7, LOW + 1.25, 5.8, -5.3, LOW + 1.32, 7.4, 0.02); m.use('cloth', 0x8c2c30).box(-6.9, LOW + 0.9, 6, -6.1, LOW + 1.06, 6.6, 0.05);
    m.use('painted', 0xc83028, { dirt: 0.15 }).box(13.3, LOW, 9.7, 15.4, LOW + 2, 10.5, 0.05, 'y'); m.light(0xe8f8ff, 2, 4).box(13.4, LOW + 0.5, 9.66, 15.3, LOW + 1.85, 9.7, 0); for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) m.use('paint', [0xf8f4e8, 0xc89060, 0xf0c060][r], { dirt: 0 }).lathe([[0.045, 0], [0.05, 0.13], [0.03, 0.2], [0, 0.21]], 13.55 + c * 0.2, LOW + 0.56 + r * 0.42, 9.6, 8);
    m.use('painted', 0x6c4428).box(-6.9, LOW + 2.7, 5.82, -6.1, LOW + 3.9, 5.98, 0.03); m.light(0xfff4dc, 1.7, 1.5).put(-6.5, LOW + 3.5, 5.99, 0, () => m.lathe([[0.3, 0], [0, 0.01]], 0, 0, 0, 20), 90); m.light(0xffd8a0, 2.4, 5).box(-13, high - 0.06, 9, 1, high - 0.02, 9.14, 0, 'Y');
    // The stairs, with a rail of red paint.
    m.use('planks', 0x7c5034, { dirt: 0.2 }); steps(m, ...STAIR); m.use('painted', 0xa82c20, { dirt: 0.25 }).tube([[12.6, LOW + 1, 7.56], [2.6, UP + 1, 7.56]], 0.05, 7); for (let k = 0; k <= 8; k++) m.tube([[12.6 - k * 1.25, LOW + k * 0.725, 7.56], [12.6 - k * 1.25, LOW + 1 + k * 0.725, 7.56]], 0.03, 5);
  });
  for (const x of [-9.4, 8.4]) m.copy('bench', x, LOW, 9.9, 180);
  letters(m, 'ゆ', 0.9, -11.1, 4.35, 5.86, 0, { font: 'dela', color: 0xff8050, glow: 2, deep: 0.03 }); letters(m, '湯', 0.9, -2.3, 4.35, 5.86, 0, { font: 'zena', color: 0xff8050, glow: 2, deep: 0.03 }); letters(m, '牛乳', 0.5, 14.35, LOW + 2.35, 10.3, 180, { font: 'zena', color: 0x80c0ff, glow: 2, deep: 0.04 });
  m.place('cook', -6.5, LOW + 0.02, 5.99, 0); m.place('passer', 12.9, LOW + 0.02, 8.9, 60);
}

/** The second floor: mats, low tables and tea for whoever has bathed. Doors on all sides to the balcony. */
function upstairs(m: Mason): void {
  const [x0, z0, x1, z1, high] = [-15, -14.7, 13, 7.7, 10], holes = (q: string): Hole[] => DOORS.filter((d) => d[0] === 1 && d[1] === q).map((d): Hole => [d[2], d[3], UP, UP + d[4]]);
  m.part('cushion', 60, () => m.use('cloth', 0xffffff, { dirt: 0.05 }).box(-0.29, 0, -0.29, 0.29, 0.09, 0.29, 0.04), 'same');
  m.part('tea', 60, () => { m.use('veneer', 0x7c4828, { dirt: 0 }).box(-0.75, 0.3, -0.5, 0.75, 0.35, 0.5, 0.02); for (const a of [-0.62, 0.62]) for (const b of [-0.38, 0.38]) m.box(a - 0.04, 0, b - 0.04, a + 0.04, 0.3, b + 0.04, 0); m.fine(3, () => { m.use('painted', 0x2c3c34, { dirt: 0 }).lathe([[0.06, 0.35], [0.1, 0.4], [0.08, 0.47], [0, 0.49]], 0.1, 0, 0, 12); m.use('paint', 0xe8e0d0, { dirt: 0 }); for (const [a, b] of [[-0.4, 0.2], [0.45, -0.22]]) m.lathe([[0.02, 0.35], [0.035, 0.42], [0.03, 0.42], [0, 0.37]], a, 0, b, 10); }); }, 'same');
  m.section('upstairs', 200, 1.1, () => {
    m.use('plaster', 0xe0d4b8, { dirt: 0.12 }); room(m, [x0, z0, x1, z1], UP, high, { n: holes('n'), e: holes('e'), s: holes('s'), w: holes('w') });
    m.use('planks', 0x6a4230, { dirt: 0.2 }); for (const d of DOORS) if (d[0] === 1) { if (d[1] === 's') through(m, 'z', [d[2], z1, d[3], 8.3], UP, UP + d[4]); else if (d[1] === 'n') through(m, 'z', [d[2], -15.3, d[3], z0], UP, UP + d[4]); else if (d[1] === 'e') through(m, 'x', [x1, d[2], 13.6, d[3]], UP, UP + d[4]); else through(m, 'x', [-15.6, d[2], x0, d[3]], UP, UP + d[4]); }
    const gap = rect(2.5, 5.9, 11, 7.5); m.use('cloth', 0xa8b070, { dirt: 0.05 }).plate(rect(x0, z0, x1, z1), UP, [gap]); m.use('planks', 0x8a5c3c, { dirt: 0.15 }).plate(rect(x0, z0, x1, z1), high, [], false).wall(rect(1.6, 5.9, 11, 7.5), 5.1, UP - 0.3, true);
    // Black edges of the mats, and beams over them.
    m.use('cloth', 0x1c2418, { dirt: 0 }); for (let x = x0 + 1.86; x < x1; x += 1.86) m.box(x - 0.03, UP, z0, x + 0.03, UP + 0.008, 5.8, 0, 'y'); for (let z = z0 + 1.86; z < 5.8; z += 1.86) m.box(x0, UP, z - 0.03, x1, UP + 0.008, z + 0.03, 0, 'y');
    m.use('planks', DARK, { dirt: 0.2 }); for (let k = 0; k < 7; k++) m.box(x0, high - 0.24, z0 + 1.6 + k * 3.2 - 0.1, x1, high, z0 + 1.6 + k * 3.2 + 0.1, 0.02, 'Y'); for (const x of [-10.2, -5.4, 3.4, 8.2]) for (const z of [-9.8, -0.4]) m.box(x - 0.13, UP, z - 0.13, x + 0.13, high, z + 0.13, 0.02, 'yY');
    // The alcove: a branch in a vase, and a scroll.
    m.use('veneer', 0x5c3820).box(6, UP, z0, 11, UP + 0.24, z0 + 1, 0.02, 'y'); m.use('paint', 0xf4ecd8).box(8, UP + 1, z0 + 0.02, 9, UP + 2.9, z0 + 0.05, 0); m.use('paint', 0x34506c, { rough: 0.3 }).lathe([[0.1, 0.24], [0.17, 0.42], [0.06, 0.62], [0.08, 0.68]], 10.2, UP, z0 + 0.5, 14);
    m.use('painted', 0xa82c20, { dirt: 0.25 }).tube([[2.4, UP + 0.95, 5.8], [11.1, UP + 0.95, 5.8], [11.1, UP + 0.95, 7.6]], 0.045, 7); for (let k = 0; k <= 7; k++) m.tube([[2.4 + k * 1.243, UP, 5.8], [2.4 + k * 1.243, UP + 0.95, 5.8]], 0.03, 5);
  });
  letters(m, '千湯', 0.55, 8.5, UP + 1.95, z0 + 0.06, 0, { font: 'zena', color: 0x1c1814, glow: 0.05, power: 0, down: true, deep: 0.01 });
  let k = 0; for (const x of [-12.6, -7.8, 0.6, 5.8, 10.4]) for (const z of [-11.8, -6.6, 2.4]) { if (x === 0.6 && z > 0) continue; m.copy('tea', x, UP, z, k % 2 ? 90 : 0); for (const [a, b] of k % 2 ? [[-0.9, 0.2], [0.9, -0.2]] : [[-0.3, -0.9], [0.3, 0.9]]) m.copy('cushion', x + a, UP, z + b, k * 7, [0x8c2c34, 0x2c4c6c, 0x6c5c2c][k % 3]); k++; }
  for (const x of [-12.6, -6.8, -1, 4.7, 10.4]) for (const z of [-11.8, -5, 2.4]) m.copy('lantern', x, high - 0.25, z, 0, WARM);
  for (const [who, x, z, d] of [['passer', -7.8, -5.3, 180], ['courier', 4.3, -11.8, 90], ['clerk', -11.2, 2.4, -90], ['cook', 1.6, 3.4, 200]] as const) m.place(who, x, UP + 0.02, z, d);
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
    for (const [x0, c] of [[-5, 0x2848a0], [0.4, 0xa82838]] as const) for (let k = 0; k < 4; k++) m.use('cloth', c, { dirt: 0.1 }).sheet(4, 4, (s, t) => [x0 + k * 1.15 + s * 1.1, 3.05 + t * 1.05, 11.4 + Math.sin(s * 3.1 + k) * 0.08 * (1 - t)], true, 0.02);
    m.light(WARM, 2, 3).box(-5, 4.35, 11.2, 5, 4.45, 11.6, 0);
  });
  letters(m, '千湯', 1.5, 0, 5.5, 18.14, 0, { font: 'zena', color: 0xffd890, glow: 2, deep: 0.12 });
  letters(m, '男', 0.8, -2.8, 3.6, 11.52, 0, { font: 'zena', color: 0xffffff, glow: 1, deep: 0.02 }); letters(m, '女', 0.8, 2.6, 3.6, 11.52, 0, { font: 'zena', color: 0xffffff, glow: 1, deep: 0.02 });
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
    for (const [a, b] of [[[-10, 7.2, 8], [-18, 7.2, 9]], [[14, 7.2, -14], [18.6, 7.2, -15]], [[12, 12.2, -11], [19.2, 11.2, -15]]] as [P3, P3][]) {
      m.use('painted', 0xa82c20, { dirt: 0.3 }).beam(a, b, 2.4, 0.3); for (const s of [-1, 1]) m.beam([a[0], a[1] + 1, a[2] + s * 1.1], [b[0], b[1] + 1, b[2] + s * 1.1], 0.1, 0.1); m.use('corrugated', TILE, { metal: 0 }).beam([a[0], a[1] + 2.7, a[2]], [b[0], b[1] + 2.7, b[2]], 3.2, 0.24); m.light(WARM, 2.2, 3).beam([a[0], a[1] + 2.5, a[2]], [b[0], b[1] + 2.5, b[2]], 0.1, 0.08);
    }
  });
}

function ground(m: Mason): void {
  const rnd = dice(9);
  m.section('ground', 1e9, 2, () => {
    m.use('granite', 0x6c6a64, { kind: 'wet', dirt: 0.5 }).plate(rect(-27, -30, 27, 30), 0.02);
    m.use('granite', 0x7c7a74, { dirt: 0.5 }); m.slab(rect(-18.6, -18.4, 18.6, 12.4), 0, LOW, [rect(-14.8, -16.6, 15.6, 11)]); deck(m, -6.6, 12.4, 6.6, 14, 0.5, 0.5); deck(m, -6.6, 14, 6.6, 15, 0.25, 0.25);
    for (const [x, z] of [[-12, 18], [9, 26]]) { m.use('granite', 0x9a978e, { dirt: 0.5 }).box(x - 0.45, 0, z - 0.45, x + 0.45, 0.3, z + 0.45, 0.04).lathe([[0.22, 0.3], [0.18, 1.3]], x, 0, z, 10).box(x - 0.4, 1.3, z - 0.4, x + 0.4, 1.45, z + 0.4, 0.04).lathe([[0.75, 2.05], [0.1, 2.5], [0, 2.7]], x, 0, z, 8); m.light(WARM, 3, 6).box(x - 0.26, 1.45, z - 0.26, x + 0.26, 2.05, z + 0.26, 0); }
  });
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.283; m.copy('pine', Math.max(-25, Math.min(25, Math.cos(a) * 30)), 0, Math.max(-28, Math.min(28, Math.sin(a) * 34)), rnd() * 360, [0x3e5e3a, 0xb85838, 0x4a6a34, 0xc87838][i % 4], [0.9 + rnd() * 0.5, 0.9 + rnd() * 0.6, 0.9 + rnd() * 0.5]); }
  // A string of lanterns over the street side.
  for (let k = 0; k < 18; k++) m.copy('lantern', -25.5 + k * 3, 4.6 - Math.sin(((k % 6) / 5) * Math.PI) * 0.7, 29, 0, k % 2 ? RED : WARM);
}
