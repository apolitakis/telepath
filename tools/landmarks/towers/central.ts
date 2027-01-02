import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasBench, hasPot } from '../things.ts';
import { arch, door, face, hasDot, letters, room, slope } from '../sketch.ts';

/** After Grand Central in New York and the old station of Tokyo: brick and white stone, two domes, and a hall with the night sky on its ceiling. */
const BRICK = 0xa04a34, STONE = 0xe4dccc, WARM = 0xffc070, GOLD = 0xd8a848, SKY = 0x1c6c70, COPPER = 0x5c9c88;
const HX = 62, Z0 = -24, Z1 = 24, HALL = 34, TOP = 24, VAULT = 15;

/** How high the balconies are, and the platforms behind. */
const UP = 4.86, PLAT = 1.1;
export const ramps = [
  ...[-1, 1].map((s) => slope('x', s * 23.6, s * 31.4, -7, 7, 0.1, UP)),
  slope('z', -26.6, -28.9, -46, 46, 0.02, PLAT),
];

export function build(m: Mason): void {
  m.pen.dirt = 0.25;
  hasDot(m, 'star', 0xfff0c0, 0.14, 12, 5, 400); hasDot(m, 'dot', WARM, 0.2, 9, 9);
  hasBench(m, 'bench', 2.4, WARM); hasPot(m, 'pot', 12, 1.9);
  front(m); hall(m); domes(m); shed(m); inside(m); oysters(m); lost(m); foot(m);
}

/** One side of the station: three great arches in the middle and rows of windows beside them. */
function front(m: Mason): void {
  m.section('front', 1e9, 2.8, () => {
    for (const s of [1, -1]) {
      const z = s > 0 ? Z1 : Z0, turn = s > 0 ? 0 : 180;
      // The middle, of stone, as high as the vault.
      m.use('facade', STONE, { dirt: 0.25 }); face(m, 0, z + s * 2.4, turn, -HALL, 0, HALL, TOP + 5, [...[-20, 0, 20].map((x) => arch(x, 5.4, 14, 20)), ...[-24, -16, -4, 4, 16, 24].map((x) => door(x - 1.5, 0.05, x + 1.5, 3.25))], 2);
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
      for (const x of [-10, 10, -30, 30]) m.flood(x, 1, z + s * 13, [0, 1, -s * 0.5], 0xffdcb0, 420, 0.6); for (const x of [-52, 52, -42, 42]) m.flood(x, 1, z + s * 11, [0, 1, -s * 0.6], 0xffc890, 300, 0.5);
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
  const z0 = -70, z1 = Z0 - 3, end = -34, rib = (t: number): readonly [number, number] => { const a = Math.PI * (1 - t); return [Math.cos(a) * 50, 2 + Math.sin(a) ** 0.8 * 20]; };
  m.section('shed', 1e9, 2.8, () => {
    for (let k = 0; k <= 7; k++) { const z = z0 + ((z1 - z0) * k) / 7; m.use('painted', 0x3c6c64, { dirt: 0.35 }).tube(Array.from({ length: 29 }, (_, i): P3 => [...rib(i / 28), z] as P3), 0.34, 8, 0, false); m.tube(Array.from({ length: 29 }, (_, i): P3 => { const [x, y] = rib(i / 28); return [x * 0.965, y - 0.9, z]; }), 0.2, 6, 0, false); }
    for (let i = 1; i < 28; i++) { const [x, y] = rib(i / 28); m.tube([[x, y, z0], [x, y, z1]], 0.1, 5, 0, false); }
    m.use('terrazzo', 0xa8a498, { dirt: 0.4, kind: 'polished' }); for (let k = 0; k < 5; k++) m.box(-44 + k * 19, 0, z0, -33 + k * 19, 1.1, end, 0.03, 'y'); m.box(-46, 0, end, 46, PLAT, -28.9, 0.03, 'y'); for (let k = 0; k < 6; k++) m.box(-46, 0, -28.9 + k * 0.38, 46, PLAT - (k + 1) * 0.157, -28.52 + k * 0.38, 0.01, 'y'); m.use('painted', 0xf0c820); for (let k = 0; k < 5; k++) for (const s of [0.6, 10.1]) m.box(-44 + k * 19 + s, 1.1, z0, -43.7 + k * 19 + s, 1.12, end, 0);
    m.light(0xfff0d8, 2.4, 3); for (let k = 0; k < 5; k++) m.box(-38.6 + k * 19, 6, z0 + 2, -38.4 + k * 19, 6.1, z1 - 2, 0);
    m.use('steel', 0x9c9894, { dirt: 0.4 }); for (let k = 0; k < 4; k++) for (const s of [2.4, 3.9]) m.box(-33 + k * 19 + s, 0, z0, -32.9 + k * 19 + s, 0.16, end, 0, 'y');
    // Two trains, one of them with its lights on.
    for (const [x, c] of [[-29.8, 0x50a848], [8.2, 0xd87830]] as const) { m.use('painted', 0xd8dade, { dirt: 0.15 }).box(x - 1.45, 0.9, z0 + 4, x + 1.45, 4.4, end - 1.6, 0.25); m.use('painted', c).box(x - 1.48, 1.6, z0 + 4.2, x + 1.48, 2, end - 1.8, 0.02); m.light(0xfff4e0, 1.8, 3); for (let k = 0; k < 8; k++) m.box(x - 1.49, 2.3, z0 + 5.4 + k * 3.5, x + 1.49, 3.6, z0 + 7.9 + k * 3.5, 0, 'yYzZ'); }
  });
  for (let k = 0; k < 9; k++) { const [x, y] = rib(0.1 + k * 0.1); for (const z of [-68, -55, -41]) m.copy('dot', x * 0.96, y - 1.4, z); }
}

function inside(m: Mason): void {
  m.section('hall floor', 1e9, 2.2, () => {
    m.use('marble', 0xb8b0a4, { kind: 'polished', dirt: 0.08 }).plate(rect(-HALL + 1, Z0, HALL - 1, Z1), 0.1); m.use('facade', 0xd8ccb8, { dirt: 0.12 }); for (const q of [-1, 1]) face(m, q * (HALL - 1), 0, -q * 90, Z0, 0, Z1, TOP + 5, [door(-1.5, UP, 1.5, UP + 3.2)], 1);
    // The round desk with the clock that looks four ways, where everybody meets.
    m.use('marble', 0xb89c6c).lathe([[3, 0.1], [3, 1.3], [2.7, 1.4], [0, 1.4]], 0, 0, 0, 28); m.use('painted', GOLD, { metal: 0.9, dirt: 0.1 }).lathe([[1.5, 1.4], [1.3, 3.8], [0.3, 4.2], [0.24, 5.2], [0.5, 5.5]], 0, 0, 0, 20).lathe([[0, 5.3], [0.9, 5.7], [1.1, 6.3], [0.9, 6.9], [0, 7.3]], 0, 0, 0, 20); for (let k = 0; k < 4; k++) m.put(0, 6.3, 0, k * 90, () => m.put(0, 0, 1.02, 0, () => m.light(0xfff0c8, 2.4, 5).lathe([[0.62, 0], [0, 0.06]], 0, 0, 0, 20), 90));
    // Stairs at both ends, as in an opera.
    for (const s of [-1, 1]) for (let k = 0; k < 14; k++) m.use('marble', 0xe0d8c4, { dirt: 0.1 }).box(s * (HALL - 1) - (s > 0 ? 9 - k * 0.55 : 0), 0.1 + k * 0.34, -7, s * (HALL - 1) + (s > 0 ? 0 : 9 - k * 0.55), 0.44 + k * 0.34, 7, 0.02, 'y');
    // A rail along the landing, and brass down the middle of the stairs.
    for (const q of [-1, 1]) { m.use('painted', GOLD, { metal: 0.9, dirt: 0.1 }); for (const z of [-7, 7]) m.tube([[q * 24, 1.2, z], [q * 31.2, UP + 1, z], [q * 32.9, UP + 1, z]], 0.05, 8); for (let k = 0; k < 7; k++) for (const z of [-7, 7]) m.tube([[q * (24.3 + k * 1.1), 0.5 + k * 0.68, z], [q * (24.3 + k * 1.1), 1.4 + k * 0.68, z]], 0.03, 6); }
    // The board of trains.
    m.use('painted', 0x101412, { dirt: 0 }).box(-12, 8, Z0 + 0.1, 12, 13.4, Z0 + 0.7, 0.06); for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) m.light(r % 3 === 1 ? 0x70ffb0 : 0xffb850, 2.2, 1).box(-11.2 + c * 5.8, 8.5 + r * 0.58, Z0 + 0.72, -11.2 + c * 5.8 + 2.4 + ((r * 5 + c * 3) % 5) * 0.55, 8.78 + r * 0.58, Z0 + 0.75, 0);
    // Lamps like bunches of fruit.
    for (const x of [-24, 24]) for (const z of [-12, 12]) { m.use('painted', GOLD, { metal: 0.9, dirt: 0.1 }).tube([[x, 15, z], [x, 36, z]], 0.06, 6).lathe([[0.2, 12.6], [1.7, 13.4], [1.9, 14.2], [0.3, 15.2]], x, 0, z, 20); m.light(0xfff0d8, 3, 3.5).lathe([[1.95, 13.7], [2.05, 13.9], [1.95, 14.1]], x, 0, z, 20).lathe([[0, 12.3], [0.5, 12.5], [0.3, 12.8]], x, 0, z, 10); }
  });
  for (const x of [-14, -7, 7, 14]) for (const z of [-17, 17]) { m.copy('bench', x, 0.1, z, z > 0 ? 180 : 0); }
  for (const x of [-10.5, 10.5]) for (const z of [-17.4, 17.4]) m.copy('pot', x, 0.1, z, x * 9, 0x4a6a34);
  for (const [who, x, z, d] of [['passer', 2.9, 3.4, 220], ['courier', -9, 7, 100], ['clerk', -1, -3.9, 10], ['passer', -18, -6, 60], ['guard', 27, 11, -100], ['passer', 12, -11, 200], ['passer', 15.2, -16.4, 0]] as const) m.place(who, x, 0.12, z, d);
  for (let k = 0; k < 5; k++) { m.section('numbers', 300, 2, () => { m.use('painted', 0x182420, { dirt: 0.1 }).box(-39.6 + k * 19, 4.3, -33.2, -37.4 + k * 19, 5.5, -33, 0.03); m.use('steel', 0x50565c).tube([[-38.5 + k * 19, 5.5, -33.1], [-38.5 + k * 19, 9, -33.1]], 0.04, 6); }); letters(m, `${k + 1}`, 0.9, -38.5 + k * 19, 4.9, -32.98, 0, { color: 0xfff0d8, glow: 2.2, deep: 0.03 }); }
}

/** East, up the stairs: a bar for oysters under low vaults of tiles, with a string of lamps along every edge. */
function oysters(m: Mason): void {
  const [x0, x1, z0, z1, spring] = [HALL, 58, -17, 17, UP + 2.5], bay = (z1 - z0) / 3;
  hasDot(m, 'bulb', 0xffd090, 0.085, 7, 9, 160);
  m.part('stool', 70, () => { m.use('leather', 0x8c2c24, { dirt: 0.1 }).lathe([[0.2, 0.66], [0.22, 0.72], [0.18, 0.78], [0, 0.78]], 0, 0, 0, 16); m.use('painted', GOLD, { metal: 0.9, dirt: 0.1 }).lathe([[0.2, 0], [0.18, 0.04], [0.04, 0.06], [0.04, 0.66], [0.2, 0.67]], 0, 0, 0, 12); }, 'same');
  m.part('chair', 70, () => { m.use('veneer', 0x5c3420, { dirt: 0.05 }).box(-0.21, 0.42, -0.21, 0.21, 0.46, 0.21, 0.015); for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) m.tube([[a * 1.1, 0, b * 1.1], [a, 0.43, b]], 0.018, 6); m.tube([[-0.19, 0.45, -0.19], [-0.2, 0.88, -0.25], [0, 0.95, -0.28], [0.2, 0.88, -0.25], [0.19, 0.45, -0.19]], 0.017, 7); for (const a of [-0.08, 0, 0.08]) m.tube([[a, 0.46, -0.2], [a * 1.1, 0.93, -0.27]], 0.009, 5); }, 'same');
  m.part('bottle', 45, () => m.fine(4, () => m.use('paint', 0xffffff, { dirt: 0, rough: 0.25 }).lathe([[0.04, 0], [0.042, 0.2], [0.016, 0.26], [0.015, 0.33], [0, 0.33]], 0, 0, 0, 8)), 'same');
  m.section('oysters', 260, 1.3, () => {
    m.use('tiles', 0xe8dcc4, { dirt: 0.15 }); room(m, [x0, z0, x1, z1], UP, spring + 4, { w: [[-1.5, 1.5, UP, UP + 3.2]] });
    m.use('terrazzo', 0x8c3c30, { dirt: 0.12, kind: 'polished' }).plate([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], UP);
    for (let k = 0; k < 3; k++) {
      const z = z0 + (k + 0.5) * bay, arc = (t: number, r = bay / 2 - 0.35): readonly [number, number] => [z + Math.cos(t * Math.PI) * r, spring + 0.3 + Math.sin(t * Math.PI) * 2.9];
      m.use('facade', 0xc89c6c, { dirt: 0.2 }).sheet(12, 18, (u, t) => { const [pz, py] = arc(1 - t); return [x0 + u * (x1 - x0), py, pz]; });
      for (let j = 0; j <= 4; j++) { const x = x0 + 0.3 + (j * (x1 - x0 - 0.6)) / 4; m.use('tiles', 0xf0e4cc, { dirt: 0.15 }).tube(Array.from({ length: 19 }, (_, i): P3 => { const [pz, py] = arc(i / 18); return [x, py - 0.04, pz]; }), 0.17, 6, 0, false); for (let i = 1; i < 18; i++) { const [pz, py] = arc(i / 18); m.copy('bulb', x, py - 0.28, pz); } }
    }
    for (const z of [z0 + bay, z0 + 2 * bay]) { m.use('tiles', 0xf0e4cc, { dirt: 0.15 }).box(x0, spring - 0.1, z - 0.4, x1, spring + 0.5, z + 0.4, 0.03); for (let j = 1; j < 4; j++) { const x = x0 + 0.3 + (j * (x1 - x0 - 0.6)) / 4; m.box(x - 0.42, UP, z - 0.42, x + 0.42, spring - 0.1, z + 0.42, 0.04, 'yY'); m.use('marble', 0x5c3c30).box(x - 0.48, UP, z - 0.48, x + 0.48, UP + 1, z + 0.48, 0.03, 'y'); m.use('tiles', 0xf0e4cc, { dirt: 0.15 }); } }
    // A counter that goes all the way round, and bottles in the middle of it.
    m.use('veneer', 0x6a3c24, { dirt: 0.05 }); for (const [a, b, c, d] of [[43, -2.6, 54, -2], [43, 2, 54, 2.6], [43, -2, 43.6, 2], [53.4, -2, 54, 2]]) { m.box(a, UP, b, c, UP + 1, d, 0.02, 'y'); m.use('marble', 0xe8e0d4, { dirt: 0.04 }).box(a - 0.14, UP + 1, b - 0.14, c + 0.14, UP + 1.06, d + 0.14, 0.02); m.use('veneer', 0x6a3c24, { dirt: 0.05 }); }
    m.box(45.4, UP, -0.35, 51.6, UP + 0.9, 0.35, 0.02, 'y'); for (const y of [1.3, 1.75, 2.2]) m.use('veneer', 0x6a3c24).box(45.4, UP + y - 0.04, -0.3, 51.6, UP + y, 0.3, 0.01).light(0xffd8a0, 2.4, 3).box(45.5, UP + y - 0.07, -0.06, 51.5, UP + y - 0.045, 0.06, 0);
    m.use('painted', GOLD, { metal: 0.9, dirt: 0.1 }); for (const x of [45.4, 51.6]) m.box(x - 0.04, UP + 0.9, -0.3, x + 0.04, UP + 2.3, 0.3, 0.01);
    // Ice, and what lies on it.
    m.use('paint', 0xe8f4f8, { dirt: 0, rough: 0.3 }).box(44, UP + 1.06, 2.05, 48, UP + 1.14, 2.5, 0.03); m.light(0xd8f0ff, 1.5, 2).box(44, UP + 1.3, 2.02, 48, UP + 1.33, 2.06, 0);
    // What there is today, on the far wall, between two lamps.
    m.use('painted', 0x141816, { dirt: 0 }).box(x1 - 0.16, UP + 1.2, -4, x1 - 0.02, UP + 3.1, 4, 0.03); for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) m.light(c === 2 ? 0xffb850 : 0xfff0d8, 1.8, 0.6).box(x1 - 0.18, UP + 1.42 + r * 0.32, -3.6 + c * 2.6, x1 - 0.165, UP + 1.56 + r * 0.32, -3.6 + c * 2.6 + 1.2 + ((r * 3 + c * 5) % 4) * 0.25, 0);
    m.use('veneer', 0x7c4c30, { dirt: 0.05 }); for (const z of [-14, -8.6, 8.6, 14]) for (const x of [37.6, 42.2, 46.8, 51.4, 55.6]) { m.lathe([[0.4, UP], [0.08, UP + 0.06], [0.06, UP + 0.7], [0.55, UP + 0.71], [0.55, UP + 0.76], [0, UP + 0.76]], x, 0, z, 20); }
  });
  for (const z of [-14, -8.6, 8.6, 14]) for (const x of [37.6, 42.2, 46.8, 51.4, 55.6]) for (const s of [-1, 1]) m.copy('chair', x + s * 0.85, UP, z, -s * 90);
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) m.copy('stool', 44.2 + k * 1.15, UP, s * 3.2);
  for (let k = 0; k < 66; k++) m.copy('bottle', 45.7 + (k % 22) * 0.27, UP + [0.9, 1.3, 1.75][Math.floor(k / 22)], (k % 2 ? 0.14 : -0.14), 0, [0x2c5c34, 0x8c5020, 0xd8d8c8, 0x5c1820, 0x284c6c][(k * 7) % 5]);
  for (const [who, x, z, d] of [['cook', 46, 1.3, 0], ['clerk', 50.4, -1.3, 180], ['passer', 45.3, 3.5, 180], ['courier', 49.9, -3.5, 0], ['passer', 40.2, 11.2, 120], ['courier', 47.7, 8.4, -90], ['clerk', 54.7, -8.4, 90], ['passer', 43.1, -14, -90]] as const) m.place(who, x, UP + 0.02, z, d);
  letters(m, '牡蠣', 1, HALL - 1.04, UP + 4.5, 0, -90, { font: 'zena', color: 0xffe0a8, glow: 2.4, deep: 0.08 }); letters(m, 'OYSTER BAR', 0.55, HALL - 1.04, UP + 3.62, 0, -90, { font: 'zena', color: 0xffe0a8, glow: 2.2, deep: 0.06 });
}

/** West, up the stairs: what people left on trains in both countries, on shelves, since the first one ran. */
function lost(m: Mason): void {
  const [x0, x1, z0, z1, high] = [-58, -HALL, -17, 17, UP + 5];
  m.part('case', 70, () => m.fine(3, () => { m.use('leather', 0xffffff, { dirt: 0.25 }).box(-0.34, 0, -0.1, 0.34, 0.46, 0.1, 0.035); m.use('steel', 0xb0a078).box(-0.24, 0.3, 0.1, -0.18, 0.36, 0.112, 0).box(0.18, 0.3, 0.1, 0.24, 0.36, 0.112, 0).tube([[-0.1, 0.46, 0], [-0.08, 0.53, 0], [0.08, 0.53, 0], [0.1, 0.46, 0]], 0.014, 5); }), 'same');
  m.part('umbrella', 50, () => m.fine(3, () => { m.use('cloth', 0xffffff, { dirt: 0.1 }).lathe([[0, 0.04], [0.045, 0.3], [0.03, 0.66], [0, 0.68]], 0, 0, 0, 7); m.use('veneer', 0x5c3820).tube([[0, 0, 0], [0, 0.86, 0], [0.04, 0.92, 0], [0.09, 0.88, 0]], 0.012, 5); }), 'same');
  m.part('hat', 50, () => m.fine(3, () => m.use('cloth', 0xffffff, { dirt: 0.1 }).lathe([[0.2, 0], [0.2, 0.015], [0.11, 0.025], [0.1, 0.13], [0, 0.15]], 0, 0, 0, 14)), 'same');
  m.part('bear', 60, () => m.fine(3, () => { m.use('cloth', 0xffffff, { dirt: 0.15 }).lathe([[0, 0], [0.11, 0.03], [0.13, 0.13], [0.08, 0.24], [0, 0.26]], 0, 0, 0, 12).lathe([[0, 0.22], [0.08, 0.25], [0.095, 0.33], [0.06, 0.41], [0, 0.42]], 0, 0, 0, 12); for (const s of [-1, 1]) m.lathe([[0, -0.03], [0.035, 0], [0, 0.03]], s * 0.07, 0.41, 0, 8).tube([[s * 0.06, 0.05, 0.05], [s * 0.1, 0.04, 0.2]], 0.045, 7).tube([[s * 0.1, 0.2, 0], [s * 0.17, 0.1, 0.06]], 0.032, 7); m.use('paint', 0x0c0c0c, { dirt: 0, rough: 0.2 }); for (const s of [-1, 1]) m.lathe([[0, -0.012], [0.012, 0], [0, 0.012]], s * 0.035, 0.34, 0.088, 6); }), 'same');
  m.section('lost', 260, 1.4, () => {
    m.use('plaster', 0xb8c0a8, { dirt: 0.2 }); room(m, [x0, z0, x1, z1], UP, high, { e: [[-1.5, 1.5, UP, UP + 3.2]] });
    m.use('parquet', 0xa07850, { dirt: 0.25 }).plate([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], UP); m.use('paint', 0xd8d4c4, { dirt: 0.15 }).plate([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], high, [], false);
    m.light(0xffe0b0, 2.6, 6); for (const x of [-36.5, -41.8, -46.2, -50.6, -55]) m.box(x - 0.08, high - 0.5, -15, x + 0.08, high - 0.45, 15, 0);
    // The counter, with a gap at its end through which everybody goes sooner or later.
    m.use('veneer', 0x7c5030, { dirt: 0.1 }).box(-39.6, UP, -16.9, -38.8, UP + 1, 12, 0.02, 'y'); m.use('veneer', 0x5c3820).box(-39.75, UP + 1, -16.9, -38.65, UP + 1.07, 12.1, 0.02); m.use('painted', GOLD, { metal: 0.9, dirt: 0.1 }).lathe([[0.09, 0], [0.09, 0.02], [0.02, 0.09], [0, 0.1]], -39.1, UP + 1.07, 3, 14);
    m.use('veneer', 0x8c6440, { dirt: 0.15 }); for (let r = 0; r < 4; r++) { const x = -44 - r * 4.4; for (const z of [-15, -7.5, 0, 7.5, 12]) m.box(x - 0.42, UP, z - 0.03, x + 0.42, UP + 3.3, z + 0.03, 0, 'y'); for (const y of [0.15, 0.95, 1.75, 2.55, 3.3]) m.box(x - 0.42, UP + y - 0.04, -15, x + 0.42, UP + y, 12, 0); }
  });
  const rnd = dice(31), paint = [0x5c3420, 0x2c3c50, 0x7c2c28, 0x3c4c34, 0xa07c50, 0x1c1c20, 0xb89c40, 0x6c5c7c, 0xc86c50];
  for (let r = 0; r < 4; r++) for (let f = 0; f < 4; f++) for (const s of [-1, 1]) for (let z = -14.6; z < 11.6; z += 0.5 + rnd() * 0.5) {
    if ([-7.5, 0, 7.5].some((q) => Math.abs(z - q) < 0.4)) continue;
    const q = rnd(), x = -44 - r * 4.4 + s * 0.22, y = UP + [0.15, 0.95, 1.75, 2.55][f], tint = paint[Math.floor(rnd() * 9)], turn = s * 90 + (rnd() - 0.5) * 24;
    if (q < 0.52) { m.copy('case', x, y, z, turn, tint, [0.8 + rnd() * 0.3, 0.8 + rnd() * 0.5, 1]); z += 0.3; } else if (q < 0.7) m.copy('hat', x, y, z, turn, tint); else if (q < 0.84) m.copy('bear', x, y, z, turn, [0xa07040, 0xd8c8a8, 0x6c4830][Math.floor(rnd() * 3)]);
  }
  // Umbrellas, by the hundred, and nobody ever comes for one.
  for (let k = 0; k < 150; k++) m.copy('umbrella', -57.6 + rnd() * 0.5, UP + 0.05, -14 + (k / 150) * 27, rnd() * 360, paint[k % 9], [1, 0.95 + rnd() * 0.2, 1]);
  m.place('clerk', -40.4, UP + 0.02, 2.4, 90); m.place('passer', -37.7, UP + 0.02, 1.6, -90);
  letters(m, '遺失物', 1, -HALL + 1.04, UP + 4.5, 0, 90, { font: 'zena', color: 0xffe0a8, glow: 2.4, deep: 0.08 }); letters(m, 'LOST PROPERTY', 0.55, -HALL + 1.04, UP + 3.62, 0, 90, { font: 'zena', color: 0xffe0a8, glow: 2.2, deep: 0.06 });
}

function foot(m: Mason): void {
  m.section('ground', 1e9, 3, () => {
    m.use('paving', 0x7c7870, { kind: 'wet', dirt: 0.4 }).plate(rect(-75, -73, 75, 73), 0.02, [rect(-HALL + 1, Z0, HALL - 1, Z1)]); for (let k = 0; k < 5; k++) m.use('granite', 0x94908a, { dirt: 0.4 }).tube(circle(8 + k * 4, 41, 0, 52).concat([circle(8 + k * 4, 41, 0, 52)[0]]).map(([x, z]): P3 => [x, 0, Math.min(72, z)]), 0.05, 4, 0, false);
    // A fountain in the square, and taxis' lamps along the curb.
    m.use('granite', 0x8c8880).lathe([[7, 0], [7, 0.7], [6.4, 0.7], [6.4, 0.2]], 0, 0, 52, 40).lathe([[1, 0], [0.8, 2.4], [3, 3.2], [3, 3.5], [0, 3.3]], 0, 0, 52, 24); m.use('pebbles', 0x2c5c64, { kind: 'water', dirt: 0 }).plate(circle(6.4, 40, 0, 52), 0.5); m.light(0x80e8ff, 3, 12).lathe([[3.4, 0.52], [3.6, 0.56], [3.8, 0.52]], 0, 0, 52, 30);
  });
  for (let k = 0; k < 14; k++) for (const s of [-1, 1]) m.section('posts', 500, 3, () => { const [x, z] = [s * (12 + (k % 7) * 9), 40 + Math.floor(k / 7) * 22]; m.use('painted', 0x22302c).tube([[x, 0, z], [x, 4, z]], 0.09, 8); m.light(WARM, 3, 14).lathe([[0, 4], [0.34, 4.3], [0.34, 4.7], [0, 5]], x, 0, z, 10); });
}
