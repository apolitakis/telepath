import { circle, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasDot, face, arch, door, letters } from '../sketch.ts';

/** After Grand Central in New York and the old station of Tokyo: brick and white stone, two domes, and a hall with the night sky on its ceiling. */
const BRICK = 0xa04a34, STONE = 0xe4dccc, WARM = 0xffc070, GOLD = 0xd8a848, SKY = 0x1c6c70, COPPER = 0x5c9c88;
const HX = 62, Z0 = -24, Z1 = 24, HALL = 34, TOP = 24, VAULT = 15;

export function build(m: Mason): void {
  m.pen.dirt = 0.25;
  hasDot(m, 'star', 0xfff0c0, 0.14, 12, 5, 400); hasDot(m, 'dot', WARM, 0.2, 9, 9);
  front(m); hall(m); domes(m); shed(m); inside(m); foot(m);
}

/** One side of the station: three great arches in the middle and rows of windows beside them. */
function front(m: Mason): void {
  m.section('front', 1e9, 2.8, () => {
    for (const s of [1, -1]) {
      const z = s > 0 ? Z1 : Z0, turn = s > 0 ? 0 : 180;
      // The middle, of stone, as high as the vault.
      m.use('facade', STONE, { dirt: 0.25 }); face(m, 0, z + s * 2.4, turn, -HALL, 0, HALL, TOP + 5, [...[-20, 0, 20].map((x) => arch(x, 5.4, 14, 20)), ...[-24, -16, -4, 4, 16, 24].map((x) => door(x - 2.2, 0.05, x + 2.2, 4.4))], 2);
      // Brick wings with white bands.
      for (const q of [-1, 1]) { const [a, b] = q > 0 ? [HALL, HX] : [-HX, -HALL]; m.use('brick', BRICK, { dirt: 0.3 }); face(m, 0, z, turn, a, 0, b, TOP - 4, [0, 1, 2].flatMap((f) => [0, 1, 2, 3, 4, 5].map((i) => arch(a + 3 + i * 4.4, 1.4 + f * 6.6, 2.3, 4.4, 8))), 1); }
      m.put(0, 0, z, turn, () => {
        m.use('tiles', STONE, { dirt: 0.3 }); for (const q of [-1, 1]) { const [a, b] = q > 0 ? [HALL + 1, HX + 0.6] : [-HX - 0.6, -HALL - 1]; for (const y of [0.9, 6.6, 7.4, 13.2, 14]) m.box(a, y, -0.1, b, y + 0.34, 0.22, 0.02, 'z'); m.box(a, TOP - 4.6, -0.4, b, TOP - 3.4, 0.9, 0.06); for (let i = 0; i < 7; i++) m.box(a + 0.4 + i * 4.4, 0, -0.1, a + 1.2 + i * 4.4, TOP - 4.4, 0.34, 0.03, 'z'); }
        // Pairs of columns between the arches, and the ledge they carry.
        for (const x of [-31, -28.6, -11.4, -8.6, 8.6, 11.4, 28.6, 31]) m.use('marble', STONE, { dirt: 0.2 }).lathe([[1.35, 5], [1.35, 5.5], [1.02, 5.9], [0.96, 20], [0.84, 23], [1.3, 24.2], [1.3, 24.7]], x, 0, 3.9, 20);
        m.use('facade', STONE, { dirt: 0.25 }).box(-HALL - 0.6, 4.5, 2.2, HALL + 0.6, 5.2, 5.6, 0.08).box(-HALL - 0.8, 24.6, 2, HALL + 0.8, 26.4, 5.6, 0.1).box(-HALL - 1.4, 26.4, 2, HALL + 1.4, 27, 6.4, 0.06).box(-HALL, 27, 2, HALL, 30, 3.4, 0.05);
        // Glass in the arches with iron between, warm from inside.
        for (const x of [-20, 0, 20]) { m.use('painted', 0x22302c, { dirt: 0.2 }); for (let k = 1; k < 8; k++) { const px = x - 7 + k * 1.75, h = 18.4 + Math.sqrt(Math.max(0, 49 - (px - x) ** 2)); m.box(px - 0.09, 5.4, 1, px + 0.09, h, 1.2, 0, 'y'); } for (let y = 8; y < 19; y += 2.4) m.box(x - 7, y, 1, x + 7, y + 0.16, 1.2, 0); }
        m.light(WARM, 2.8, 6).box(-33, 5.25, 5.2, 33, 5.35, 5.5, 0).box(-33, 27.05, 5.8, 33, 27.15, 6.2, 0);
      });
      for (const x of [-10, 10, -30, 30]) m.flood(x, 1, z + s * 13, [0, 1, -s * 0.5], 0xffdcb0, 700, 0.6); for (const x of [-52, 52, -42, 42]) m.flood(x, 1, z + s * 11, [0, 1, -s * 0.6], 0xffc890, 420, 0.5);
    }
    for (const s of [-1, 1]) { m.use('brick', BRICK, { dirt: 0.35 }); m.put(s * HX, 0, 0, s * 90, () => { m.put(0, 0, 0, 0, () => m.plate(door(Z0, 0, Z1, TOP - 4), 0, [0, 1, 2].flatMap((f) => Array.from({ length: 10 }, (_, i) => arch(-20.5 + i * 4.5, 1.4 + f * 6.6, 2.3, 4.4, 8)))), 90); m.use('tiles', STONE); for (const y of [6.6, 7.4, 13.2, 14, TOP - 4.4]) m.box(Z0, y, 0, Z1, y + 0.4, 0.34, 0.02, 'z'); }); }
  });
  // Rooms behind the windows of the wings.
  for (const s of [-1, 1]) for (const q of [-1, 1]) { const z = s * 22.6, [a, b] = q > 0 ? [HALL, HX - 0.5] : [-HX + 0.5, -HALL], [l, r] = s > 0 ? [a, b] : [b, a]; for (let f = 0; f < 3; f++) m.glass([l, 0.4 + f * 6.6, z], [r, 0.4 + f * 6.6, z], [r, 7 + f * 6.6, z], [l, 7 + f * 6.6, z], { bay: 4.4, floor: 6.6, kind: 0, seed: 12 + s + q, awake: 0.85, far: 1, wall: 0x6a4030, deep: 6 }, 3, f); }
  for (const s of [-1, 1]) { const x = s * (HX - 0.9), [l, r] = s > 0 ? [Z1, Z0] : [Z0, Z1]; for (let f = 0; f < 3; f++) m.glass([x, 0.4 + f * 6.6, l], [x, 0.4 + f * 6.6, r], [x, 7 + f * 6.6, r], [x, 7 + f * 6.6, l], { bay: 4.5, floor: 6.6, kind: 0, seed: 15 + s, awake: 0.8, far: 1, wall: 0x6a4030, deep: 6 }, 9, f); }
  letters(m, '連合中央駅', 2.3, -12, 28.5, Z1 + 3.5, 0, { font: 'zena', color: 0xffe8c0, glow: 2 }); letters(m, 'UNION CENTRAL', 2, 14, 28.5, Z1 + 3.5, 0, { font: 'zena', color: 0xffe8c0, glow: 2 });
  // The clock over the middle arch, between two wings of bronze.
  m.section('clock', 1e9, 2, () => {
    m.use('facade', STONE, { dirt: 0.2 }).box(-5.4, 30, Z1 + 1.6, 5.4, 32, Z1 + 4.4, 0.1); m.put(0, 35.4, Z1 + 3, 0, () => { m.use('painted', GOLD, { metal: 0.9, dirt: 0.15 }).lathe([[0, -0.6], [3.9, -0.6], [4, 0], [3.5, 0.5]], 0, 0, 0, 40); m.light(0xfff4dc, 1.8, 4).lathe([[3.5, 0.42], [0, 0.44]], 0, 0, 0, 40); m.use('painted', 0x14140f); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; m.put(Math.sin(a) * 2.95, 0.5, Math.cos(a) * 2.95, (a * 180) / Math.PI, () => m.box(-0.11, 0, -0.34, 0.11, 0.05, 0.34, 0)); } m.put(0, 0.56, 0, 205, () => m.box(-0.12, 0, -0.3, 0.12, 0.06, 2, 0)); m.put(0, 0.62, 0, 96, () => m.box(-0.09, 0, -0.3, 0.09, 0.06, 2.8, 0)); }, 90);
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) m.use('painted', COPPER, { dirt: 0.4, metal: 0.3 }).tube([[s * 3.8, 33 + k * 0.34, Z1 + 2.6], [s * (7 + k * 0.5), 34.4 + k * 0.75, Z1 + 2.5 - k * 0.05], [s * (12 - k * 0.55), 33.6 + k * 1.2, Z1 + 2.3]], (t) => 0.42 * (1 - t * 0.7), 8, 2);
    m.flood(0, 31.9, Z1 + 7, [0, 0.9, -0.8], 0xffe8c0, 200, 0.4);
  });
}

/** The vault over the hall, seen from outside as copper with skylights, and from inside as the sky. */
function hall(m: Mason): void {
  const arc = (t: number, r: number, h: number): readonly [number, number] => { const a = Math.PI * (1 - t); return [Math.cos(a) * r, TOP + 5 + Math.sin(a) * h]; };
  m.section('vault', 1e9, 2.8, () => {
    m.use('corrugated', COPPER, { dirt: 0.45, metal: 0.1, rough: 0.8 }).sheet(30, 26, (s, t) => { const [z, y] = arc(1 - t, Z1 + 2, VAULT); return [(s - 0.5) * HALL * 2, y, z]; }); m.use('painted', 0x4c8472, { dirt: 0.4 }); for (let k = 0; k <= 8; k++) m.tube(Array.from({ length: 23 }, (_, i): P3 => { const [z, y] = arc(i / 22, Z1 + 2, VAULT); return [-HALL + k * 8.5, y, z]; }), 0.4, 8, 0, false);
    for (const s of [-1, 1]) m.use('facade', STONE, { dirt: 0.3 }).put(s * HALL, 0, 0, s * 90, () => m.put(0, 0, 0, 0, () => m.plate([[-Z1 - 2, -TOP + 6], [Z1 + 2, -TOP + 6], ...Array.from({ length: 23 }, (_, i): P2 => { const [z, y] = arc(1 - i / 22, Z1 + 2, VAULT); return [z, -y]; })], 0), 90));
    m.use('paint', SKY, { dirt: 0.1, rough: 1 }).sheet(30, 26, (s, t) => { const [z, y] = arc(t, Z1, VAULT - 1.6); return [(s - 0.5) * (HALL * 2 - 2), y, z]; });
    for (let k = 1; k < 8; k++) m.use('painted', GOLD, { metal: 0.7, dirt: 0.1 }).tube(Array.from({ length: 23 }, (_, i): P3 => { const [z, y] = arc(i / 22, Z1 - 0.1, VAULT - 1.75); return [-HALL + k * 8.5, y, z]; }), 0.16, 6, 0, false);
    m.light(0xffe8c8, 2.6, 2.6); for (const s of [-1, 1]) m.box(-HALL + 1, TOP + 4.6, s * (Z1 - 0.9) - 0.12, HALL - 1, TOP + 4.8, s * (Z1 - 0.9) + 0.12, 0);
    for (const s of [-1, 1]) m.use('paint', SKY, { dirt: 0.1 }).put(s * (HALL - 1), 0, 0, -s * 90, () => m.plate([[-Z1, -TOP - 4.9], [Z1, -TOP - 4.9], ...Array.from({ length: 23 }, (_, i): P2 => { const [z, y] = arc(1 - i / 22, Z1, VAULT - 1.6); return [z, -y]; })], 0), 90);
    // Flat roofs of the wings.
    m.use('painted', 0x4c5250, { dirt: 0.5 }); for (const s of [-1, 1]) m.slab(s > 0 ? rect(HALL, Z0, HX, Z1) : rect(-HX, Z0, -HALL, Z1), TOP - 4.4, TOP - 3.8);
  });
  // Stars, and lines of gold between some of them.
  const star = (k: number): P3 => { const u = (k * 0.618) % 1, v = 0.12 + 0.76 * ((k * 0.414) % 1), [z, y] = arc(v, Z1 - 0.2, VAULT - 1.9); return [(u - 0.5) * (HALL * 2 - 5), y, z]; };
  for (let k = 1; k < 170; k++) m.copy('star', ...star(k), 0, 0xffffff, Array<number>(3).fill(0.5 + ((k * 7) % 10) / 9) as unknown as P3);
  m.section('lines', 300, 2, () => { m.light(0xffe0a0, 1.6, 0.4); for (let k = 1; k < 120; k++) { const a = star(k); let best = -1, d = 9; for (let j = k + 1; j < 150; j++) { const b = star(j), q = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (q < d && q > 3) { d = q; best = j; } } if (best > 0 && k % 2) m.tube([a, star(best)], 0.03, 4, 0, false); } });
}

function domes(m: Mason): void {
  m.section('domes', 1e9, 2.6, () => {
    for (const s of [-1, 1]) {
      const x = s * 52, y = TOP - 4;
      m.use('brick', BRICK, { dirt: 0.3 }).wall(circle(10.5, 8, x, 0, Math.PI / 8), y, y + 8); m.use('tiles', STONE, { dirt: 0.3 }); for (const q of [0, 3.6, 7.6]) m.slab(circle(10.9, 8, x, 0, Math.PI / 8), y + q, y + q + 0.5);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; m.put(x + Math.sin(a) * 9.75, y + 4.3, Math.cos(a) * 9.75, (a * 180) / Math.PI, () => { m.use('tiles', STONE).lathe([[0, 0], [1.9, 0], [1.9, 0.3], [1.6, 0.3]], 0, 0, 0, 20); m.light(WARM, 2, 4).lathe([[1.6, 0.2], [0, 0.22]], 0, 0, 0, 20); }, 90); }
      m.use('corrugated', 0x3c4648, { dirt: 0.35, metal: 0.1, rough: 0.8 }).lathe([[11.4, 8], [10.8, 10.4], [9, 13.6], [6, 16], [2.6, 17.2]], x, y, 0, 8); m.use('painted', COPPER, { dirt: 0.3 }).lathe([[2.6, 17.2], [2.7, 17.8], [2.2, 18], [2.2, 21], [2.7, 21.3], [1.4, 22.8], [0.2, 23.6], [0.12, 29], [0, 29]], x, y, 0, 16); m.light(WARM, 2.6, 5).lathe([[2.24, 18.4], [2.24, 20.7]], x, y, 0, 16);
      for (const q of [-1, 1]) m.flood(x, TOP - 3.2, q * 17, [0, 0.9, -q * 0.6], 0xffd8a8, 300, 0.5);
      for (const [cx, cz] of [[-HX + 3, -20], [-HX + 3, 20], [HX - 3, -20], [HX - 3, 20]]) { m.use('brick', BRICK).box(cx - 3, TOP - 4, cz - 3, cx + 3, TOP + 2, cz + 3, 0.05, 'y'); m.use('corrugated', 0x3c4648, { metal: 0.1 }).lathe([[4.6, TOP + 2], [3, TOP + 5], [0, TOP + 9]], cx, 0, cz, 4); }
    }
  });
}

/** Behind the hall the lines come in under ribs of steel and glass. */
function shed(m: Mason): void {
  const z0 = -70, z1 = Z0 - 3, rib = (t: number): readonly [number, number] => { const a = Math.PI * (1 - t); return [Math.cos(a) * 50, 2 + Math.sin(a) ** 0.8 * 20]; };
  m.section('shed', 1e9, 2.8, () => {
    for (let k = 0; k <= 7; k++) { const z = z0 + ((z1 - z0) * k) / 7; m.use('painted', 0x3c6c64, { dirt: 0.35 }).tube(Array.from({ length: 29 }, (_, i): P3 => [...rib(i / 28), z] as P3), 0.34, 8, 0, false); m.tube(Array.from({ length: 29 }, (_, i): P3 => { const [x, y] = rib(i / 28); return [x * 0.965, y - 0.9, z]; }), 0.2, 6, 0, false); }
    for (let i = 1; i < 28; i++) { const [x, y] = rib(i / 28); m.tube([[x, y, z0], [x, y, z1]], 0.1, 5, 0, false); }
    m.use('terrazzo', 0xa8a498, { dirt: 0.4, kind: 'polished' }); for (let k = 0; k < 5; k++) m.box(-44 + k * 19, 0, z0, -33 + k * 19, 1.1, z1, 0.03, 'y'); m.use('painted', 0xf0c820); for (let k = 0; k < 5; k++) for (const s of [0.6, 10.1]) m.box(-44 + k * 19 + s, 1.1, z0, -43.7 + k * 19 + s, 1.12, z1, 0);
    m.light(0xfff0d8, 2.6, 9); for (let k = 0; k < 5; k++) m.box(-38.6 + k * 19, 6, z0 + 2, -38.4 + k * 19, 6.1, z1 - 2, 0);
    m.use('steel', 0x9c9894, { dirt: 0.4 }); for (let k = 0; k < 4; k++) for (const s of [2.4, 3.9]) m.box(-33 + k * 19 + s, 0, z0, -32.9 + k * 19 + s, 0.16, z1, 0, 'y');
    // Two trains, one of them with its lights on.
    for (const [x, c] of [[-29.8, 0x50a848], [8.2, 0xd87830]] as const) { m.use('painted', 0xd8dade, { dirt: 0.15 }).box(x - 1.45, 0.9, z0 + 4, x + 1.45, 4.4, z1 - 3, 0.25); m.use('painted', c).box(x - 1.48, 1.6, z0 + 4.2, x + 1.48, 2, z1 - 3.2, 0.02); m.light(0xfff4e0, 1.8, 3); for (let k = 0; k < 10; k++) m.box(x - 1.49, 2.3, z0 + 5.4 + k * 3.6, x + 1.49, 3.6, z0 + 8 + k * 3.6, 0, 'yYzZ'); }
  });
  for (let k = 0; k < 9; k++) { const [x, y] = rib(0.1 + k * 0.1); for (const z of [-68, -55, -41]) m.copy('dot', x * 0.96, y - 1.4, z); }
}

function inside(m: Mason): void {
  m.section('hall floor', 1e9, 2.2, () => {
    m.use('marble', 0xb8b0a4, { kind: 'polished', dirt: 0.08 }).plate(rect(-HALL + 1, Z0, HALL - 1, Z1), 0.1); m.use('facade', 0xd8ccb8, { dirt: 0.12 }).box(-HALL, 0, Z0, -HALL + 1, TOP + 5, Z1, 0, 'y').box(HALL - 1, 0, Z0, HALL, TOP + 5, Z1, 0, 'y');
    // The round desk with the clock that looks four ways, where everybody meets.
    m.use('marble', 0xb89c6c).lathe([[3, 0.1], [3, 1.3], [2.7, 1.4], [0, 1.4]], 0, 0, 0, 28); m.use('painted', GOLD, { metal: 0.9, dirt: 0.1 }).lathe([[1.5, 1.4], [1.3, 3.8], [0.3, 4.2], [0.24, 5.2], [0.5, 5.5]], 0, 0, 0, 20).lathe([[0, 5.3], [0.9, 5.7], [1.1, 6.3], [0.9, 6.9], [0, 7.3]], 0, 0, 0, 20); for (let k = 0; k < 4; k++) m.put(0, 6.3, 0, k * 90, () => m.put(0, 0, 1.02, 0, () => m.light(0xfff0c8, 2.4, 5).lathe([[0.62, 0], [0, 0.06]], 0, 0, 0, 20), 90));
    // Stairs at both ends, as in an opera.
    for (const s of [-1, 1]) for (let k = 0; k < 14; k++) m.use('marble', 0xe0d8c4, { dirt: 0.1 }).box(s * (HALL - 1) - (s > 0 ? 9 - k * 0.55 : 0), 0.1 + k * 0.34, -7, s * (HALL - 1) + (s > 0 ? 0 : 9 - k * 0.55), 0.44 + k * 0.34, 7, 0.02, 'y');
    // The board of trains.
    m.use('painted', 0x101412, { dirt: 0 }).box(-12, 8, Z0 + 0.1, 12, 13.4, Z0 + 0.7, 0.06); for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) m.light(r % 3 === 1 ? 0x70ffb0 : 0xffb850, 2.2, 1).box(-11.2 + c * 5.8, 8.5 + r * 0.58, Z0 + 0.72, -11.2 + c * 5.8 + 2.4 + ((r * 5 + c * 3) % 5) * 0.55, 8.78 + r * 0.58, Z0 + 0.75, 0);
    // Lamps like bunches of fruit.
    for (const x of [-24, 24]) for (const z of [-12, 12]) { m.use('painted', GOLD, { metal: 0.9, dirt: 0.1 }).tube([[x, 15, z], [x, 36, z]], 0.06, 6).lathe([[0.2, 12.6], [1.7, 13.4], [1.9, 14.2], [0.3, 15.2]], x, 0, z, 20); m.light(0xfff0d8, 3, 3.5).lathe([[1.95, 13.7], [2.05, 13.9], [1.95, 14.1]], x, 0, z, 20).lathe([[0, 12.3], [0.5, 12.5], [0.3, 12.8]], x, 0, z, 10); }
  });
}

function foot(m: Mason): void {
  m.section('ground', 1e9, 3, () => {
    m.use('paving', 0x7c7870, { kind: 'wet', dirt: 0.4 }).plate(rect(-75, -73, 75, 73), 0.02, [rect(-HALL + 1, Z0, HALL - 1, Z1)]); for (let k = 0; k < 5; k++) m.use('granite', 0x94908a, { dirt: 0.4 }).tube(circle(8 + k * 4, 41, 0, 52).concat([circle(8 + k * 4, 41, 0, 52)[0]]).map(([x, z]): P3 => [x, 0.02, Math.min(72, z)]), 0.05, 4, 0, false);
    // A fountain in the square, and taxis' lamps along the curb.
    m.use('granite', 0x8c8880).lathe([[7, 0], [7, 0.7], [6.4, 0.7], [6.4, 0.2]], 0, 0, 52, 40).lathe([[1, 0], [0.8, 2.4], [3, 3.2], [3, 3.5], [0, 3.3]], 0, 0, 52, 24); m.use('pebbles', 0x2c5c64, { kind: 'water', dirt: 0 }).plate(circle(6.4, 40, 0, 52), 0.5); m.light(0x80e8ff, 3, 12).lathe([[3.4, 0.52], [3.6, 0.56], [3.8, 0.52]], 0, 0, 52, 30);
  });
  for (let k = 0; k < 14; k++) for (const s of [-1, 1]) m.section('posts', 500, 3, () => { const [x, z] = [s * (12 + (k % 7) * 9), 40 + Math.floor(k / 7) * 22]; m.use('painted', 0x22302c).tube([[x, 0, z], [x, 4, z]], 0.09, 8); m.light(WARM, 3, 14).lathe([[0, 4], [0.34, 4.3], [0.34, 4.7], [0, 5]], x, 0, z, 10); });
}
