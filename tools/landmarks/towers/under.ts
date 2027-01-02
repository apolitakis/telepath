import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { arch, hasDot, hasLantern, letters, mix, room, wall } from '../sketch.ts';
import { hasBench, hasLift } from '../things.ts';
import { HOLE, VAULT, WEST } from './carp.ts';

/**
 * What lies under the bank, counted from the bank's middle. A railway of its own takes the gold, and the colors, from The Vault 700 meters west.
 * Robbers once dug from an old cistern into the gold room, and the market that grew in the cistern never closed. A river that the city covered
 * comes in from the east. The tubes that used to carry the bank's letters go around it all, so nobody has to pass the guards.
 *
 * After the old City Hall station in New York, the Basilica Cistern in Istanbul, the brick rivers under Brooklyn and the pneumatic post of Paris.
 */
const WARM = 0xffc070, PALE = 0xffe2b0, GOLD = 0xe2a63c, JADE = 0x38e0b0, RED = 0xff3c28, PINK = 0xff3c9c, BLUE = 0x58c8ff;
const Y = VAULT.y;
/** The line: along z 0 to the west, then around a bend to the station under The Vault. */
export const LINE = { z: 0, bend: -440, far: -154, end: -724 } as const;
export const STATION = [-142, -7, -42, 13] as const, LAST = [-724, -164, -664, -146] as const;
export const CISTERN = { x0: 76, z0: -56, x1: 176, z1: 24, high: 9.6, water: Y - 1.4 } as const;
/** The covered river, from the quay's wall to the cistern, in steps. */
export const BROOK = { z: -19, from: 616.6, well: [596, 604], floor: -11.7, falls: [500, 410, 330, 250], mouth: [-3.7, -0.7, 2.5] } as const;
export const TUBES = { z: 44, x0: -55.3, x1: 126 } as const;

export function build(m: Mason): void {
  m.pen.dirt = 0.4;
  hasDot(m, 'dot', WARM, 0.1, 12, 26, 260); hasDot(m, 'red', RED, 0.12, 9, 4, 260); hasDot(m, 'work', PALE, 0.13, 14, 22, 260); hasLantern(m, 'lantern', 0xff8a48, 1.3); hasLantern(m, 'white lantern', 0xffe0b0, 1.1); hasLift(m, 'lift', 0x8c8478); hasBench(m, 'bench', 2.4, WARM);
  hasBore(m); hasTrain(m); hasStall(m); hasPillar(m); hasBrick(m); hasTubes(m);
  station(m); line(m); last(m); robbers(m); cistern(m); brook(m); tubes(m);
}

/** A vault as an outline: upright walls `w` apart up to `up`, and half a circle on them. From the lower right over the top to the lower left. */
const ribs = (w: number, up: number, n = 14): readonly (readonly [number, number])[] => [[w / 2, 0], ...Array.from({ length: n + 1 }, (_, i): readonly [number, number] => { const a = (i / n) * Math.PI; return [(Math.cos(a) * w) / 2, up + (Math.sin(a) * w) / 2]; }), [-w / 2, 0]];
/** One length of the inside of a vault, along z from 0 to `long`. */
function bore(m: Mason, w: number, up: number, long: number, n = 14, bow = 1, gone: (x: number, y: number) => boolean = () => false): void { const r = ribs(w, up, n); for (let i = 0; i + 1 < r.length; i++) { if (gone(r[i + 1][0], r[i][1])) continue; const [a, b] = [r[i], r[i + 1]], k = (y: number): number => (y > up ? up + (y - up) * bow : y); m.quad([a[0], k(a[1]), long], [b[0], k(b[1]), long], [b[0], k(b[1]), 0], [a[0], k(a[1]), 0]); } }
/** Solid walls and a roof for a straight vault along x or z. `gap` is a stretch of its far wall that stays open. */
function shell(m: Mason, axis: 'x' | 'z', a: number, b: number, mid: number, w: number, y: number, high: number, floor = true, up = high - w / 2, gap: readonly [number, number] | null = null): void {
  const put = (p: number, q: number, y0: number, y1: number, from = a, to = b): void => { if (axis === 'x') m.stop(from, y0, p, to, y1, q); else m.stop(p, y0, from, q, y1, to); }, half = w / 2;
  put(mid - half - 1, mid + half + 1, y + high, y + high + 1); if (floor) put(mid - half - 1, mid + half + 1, y - 1, y);
  // The round of the vault, in three steps on each side.
  for (const [from, to, far] of gap ? [[a, gap[0], true], [gap[1], b, true], [a, b, false]] as const : [[a, b, true], [a, b, false]] as const) { const s = far ? 1 : -1; put(mid + s * half, mid + s * (half + 1), y, y + high, from, to); for (const [q0, q1] of [[0, 0.1], [0.1, 0.24], [0.24, 0.42]]) put(mid + s * half * (1 - q0), mid + s * half * (1 - q1), y + up + (high - up) * Math.sqrt(1 - (1 - (q0 + q1) / 2) ** 2), y + high, from, to); }
}

const ACROSS = 7, PIECE = 12;
function hasBore(m: Mason): void {
  m.part('bore', 420, () => m.fine(2.4, () => {
    m.use('tiles', 0xd8cfb8, { dirt: 0.5 }); bore(m, ACROSS, 2.8, PIECE, 16); m.use('tiles', 0x1c5a4c, { dirt: 0.4 }); for (const s of [-1, 1]) m.box(s * ACROSS / 2, 1.1, 0, s * (ACROSS / 2 - 0.02), 1.5, PIECE, 0, s > 0 ? 'x' : 'X');
    m.use('pebbles', 0x4a4642, { dirt: 0.8 }).quad([-3.5, 0.02, PIECE], [3.5, 0.02, PIECE], [3.5, 0.02, 0], [-3.5, 0.02, 0]); m.use('planks', 0x4a3c30); for (let k = 0; k < 18; k++) m.box(-1.3, 0, k * 0.667 + 0.2, 1.3, 0.1, k * 0.667 + 0.42, 0.01, 'y'); m.use('steel', 0xb8a080, { rough: 0.6 }); for (const s of [-1, 1]) m.box(s * 0.72 - 0.035, 0.1, 0, s * 0.72 + 0.035, 0.24, PIECE, 0.008, 'yzZ');
    m.use('concrete', 0x8c8880).box(2.3, 0, 0, 3.5, 0.4, PIECE, 0.02, 'yXzZ'); m.use('brick', 0x7c4a38, { dirt: 0.5 }); const r = ribs(ACROSS - 0.04, 2.8, 16); for (let i = 1; i + 1 < r.length; i++) m.quad([r[i - 1][0] * 0.985, r[i - 1][1] * 0.985, 0.5], [r[i][0] * 0.985, r[i][1] * 0.985, 0.5], [r[i][0] * 0.985, r[i][1] * 0.985, 0], [r[i - 1][0] * 0.985, r[i - 1][1] * 0.985, 0]);
    m.use('metal', 0x2c2c2c); for (const h of [2.1, 2.3, 2.46]) m.tube([[-3.4, h, 0], [-3.4, h, PIECE]], 0.05, 6, 0, false); m.light(WARM, 8, 26).box(-0.5, 6.1, 5.9, 0.5, 6.16, 6.1, 0, 'Y'); m.light(RED, 5, 2).box(3.36, 1.9, 5.9, 3.42, 2.1, 6.1, 0);
  }), () => { m.use('tiles', 0xb8b09c); bore(m, ACROSS, 2.8, PIECE, 5); m.use('pebbles', 0x4a4642).quad([-3.5, 0.02, PIECE], [3.5, 0.02, PIECE], [3.5, 0.02, 0], [-3.5, 0.02, 0]); m.light(WARM, 8, 26).box(-0.5, 6.1, 5.9, 0.5, 6.16, 6.1, 0, 'Y'); });
}
/** A short armored train, dark green and gold, for bars of one and glasses of the other. It looks along +z. */
function hasTrain(m: Mason): void {
  const car = (z: number, head: boolean): void => {
    m.use('painted', 0x0c3a30, { kind: 'polished', dirt: 0.1 }).box(-1.35, 0.7, z - 5, 1.35, 3.1, z + 5, 0.18); m.use('metal', GOLD, { metal: 0.9, rough: 0.6, dirt: 0.1 }); for (const h of [1, 1.9, 2.85]) m.box(-1.38, h, z - 4.8, 1.38, h + 0.07, z + 4.8, 0.01); m.use('metal', 0x1c1e20).box(-1.1, 0.25, z - 4.6, 1.1, 0.72, z + 4.6, 0.05); for (const a of [-3.4, -2.2, 2.2, 3.4]) for (const s of [-1, 1]) m.put(s * 0.72, 0.48, z + a, 90, () => m.lathe([[0, -0.06], [0.36, -0.06], [0.36, 0.06], [0, 0.06]], 0, 0, 0, 14), 90);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) m.light(head ? WARM : [PINK, BLUE, 0xffd030, 0x9a5cff, JADE][k], head ? 3 : 2.2, 4).box(s * 1.36, 2.1, z - 4 + k * 1.7, s * 1.39, 2.7, z - 2.9 + k * 1.7, 0, s > 0 ? 'x' : 'X'); m.use('metal', 0x2a2c2e).box(-0.3, 1, z + 4.9, 0.3, 1.6, z + 5.5, 0.05);
  };
  m.part('train', 1e9, () => m.fine(3, () => { car(-11, true); car(0, false); car(11, true); for (const s of [-1, 1]) { m.light(0xfff4dc, 11, 24).put(s * 0.8, 1.45, 16.02, 0, () => m.lathe([[0.19, 0], [0.12, 0.07], [0, 0.1]], 0, 0, 0, 14), 90); m.light(RED, 8, 6).box(s * 0.7, 1.3, -16.05, s * 0.95, 1.5, -16.01, 0); } }), 'same');
}
/** A stall of the market: a counter under a roof of cloth, with a lamp of its own color. */
function hasStall(m: Mason): void {
  for (const [n, c, cloth] of [['stall 0', 0xff5a30, 0x8c2420], ['stall 1', PINK, 0x3c2050], ['stall 2', JADE, 0x184c44], ['stall 3', BLUE, 0x1c3060]] as const) m.part(n, 130, () => m.fine(4, () => {
    m.use('planks', 0x6a4c34, { dirt: 0.5 }).box(-1.9, 0, 0.5, 1.9, 0.95, 1.2, 0.02, 'y').box(-1.9, 0, -1.4, 1.9, 2.1, -1.25, 0.02, 'y'); for (const s of [-1, 1]) m.beam([s * 1.9, 0, 1.2], [s * 1.9, 2.5, 1.2], 0.08, 0.08).beam([s * 1.9, 0, -1.3], [s * 1.9, 2.9, -1.3], 0.08, 0.08);
    m.use('cloth', cloth, { dirt: 0.5 }).sheet(10, 6, (s, t) => [(s - 0.5) * 4.3, 2.96 - 0.55 * t - 0.14 * Math.sin(Math.PI * s) * Math.sin(Math.PI * t) + (t > 0.95 ? -0.16 * Math.abs(Math.sin(s * 15.7)) : 0), -1.4 + t * 3.1], true); m.light(c, 4, 14).box(-1.8, 2.28, 1.24, 1.8, 2.36, 1.28, 0); m.light(c, 3, 3).box(-1.7, 1.9, -1.24, 1.7, 1.94, -1.2, 0);
    const rnd = dice(n.charCodeAt(6)); for (let k = 0; k < 26; k++) { const [x, z, h] = [-1.75 + rnd() * 3.5, 0.6 + rnd() * 0.5, 0.06 + rnd() * 0.24], w = 0.04 + rnd() * 0.1; if (k % 4) m.use(k % 3 ? 'painted' : 'metal', [0xc8a040, 0x8a3030, 0x3c6a70, 0xd8d0c0, 0x40403c][k % 5], { dirt: 0.2 }).box(x - w, 0.95, z - w, x + w, 0.95 + h, z + w, 0.01, 'y'); else m.light([PINK, BLUE, 0xffd030, JADE][(k / 4) % 4], 2, 1).lathe([[0.05, 0.95], [0.055, 1.14], [0.02, 1.2], [0, 1.2]], x, 0, z, 8); }
    for (let k = 0; k < 12; k++) { const [x, h] = [-1.7 + (k % 6) * 0.6, 1 + Math.floor(k / 6) * 0.55]; m.use('painted', [0xc8a040, 0x8a3030, 0x3c6a70, 0xd8d0c0][k % 4], { dirt: 0.3 }).box(x, h, -1.25, x + 0.42, h + 0.36, -0.95, 0.02); } for (const x of [-1.2, 1.1]) m.use('planks', 0x7a5c40).box(x - 0.3, 0, 1.3, x + 0.3, 0.45, 1.9, 0.02, 'y');
  }), () => { m.use('cloth', cloth).quad([-2.1, 2.3, 1.7], [2.1, 2.3, 1.7], [2.1, 2.96, -1.4], [-2.1, 2.96, -1.4], true); m.light(c, 4, 14).box(-1.8, 2.28, 1.24, 1.8, 2.36, 1.28, 0); });
}
/** A column of the cistern with the four half arches it carries. */
function hasPillar(m: Mason): void {
  const { high } = CISTERN; m.part('pillar', 400, () => m.fine(2, () => {
    m.use('marble', 0xa89c88, { dirt: 0.6 }).turned([[0.9, -2.6], [0.9, -1.2], [0.72, -1], [0.72, -0.8]], 0, 0, 0, 16).lathe([[0.55, -0.8], [0.5, 2], [0.46, 5]], 0, 0, 0, 20).turned([[0.46, 5], [0.62, 5.1], [0.62, 5.2], [0.95, 6]], 0, 0, 0, 8).box(-0.95, 6, -0.95, 0.95, 6.3, 0.95, 0.03);
    m.use('brick', 0x8a5c48, { dirt: 0.6 }); for (const t of [0, 90, 180, 270]) m.put(0, 0, 0, t, () => { const n = 9, p = (i: number): readonly [number, number] => { const a = (i / n) * (Math.PI / 2); return [0.8 + (1 - Math.cos(a)) * 4.2, 6.3 + Math.sin(a) * (high - 6.6)]; }; for (let i = 0; i < n; i++) { const [a, b] = [p(i), p(i + 1)]; for (const s of [-1, 1]) { const q: P3[] = [[a[0], a[1], s * 0.5], [b[0], b[1], s * 0.5], [b[0], high, s * 0.5], [a[0], high, s * 0.5]]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); } m.quad([a[0], a[1], -0.5], [b[0], b[1], -0.5], [b[0], b[1], 0.5], [a[0], a[1], 0.5]); } m.box(-0.8, 6.3, 0.49, 0.8, high, 0.5, 0, 'xXyYz'); });
  }), () => { m.use('marble', 0xa89c88).lathe([[0.7, -2.6], [0.5, 6]], 0, 0, 0, 6); m.use('brick', 0x8a5c48).box(-5, high - 1, -0.5, 5, high, 0.5, 0, 'y').box(-0.5, high - 1, -5, 0.5, high, 5, 0, 'y'); });
}
/** How high the walls of the covered river stand before its vault begins: room for a head on the stairs beside its falls. */
const RISE = 3.8;
/** The wall over the end of a stretch of its vault, up to whatever is above, looking along x. */
function brow(m: Mason, x: number, face: 1 | -1, z: number, y: number, top: (v: number) => number): void {
  const r = ribs(8, RISE, 16); for (let i = 0; i + 1 < r.length; i++) { const [a, b] = [r[i], r[i + 1]].toSorted((p, q) => p[0] - q[0]); if (b[0] - a[0] < 0.01) continue; const q: P3[] = [[x, y + b[1], z + b[0]], [x, y + a[1], z + a[0]], [x, top(a[1]), z + a[0]], [x, top(b[1]), z + b[0]]]; if (face > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[1], q[0], q[3], q[2]); }
}
/** Ten meters of the covered river: a brick vault, its bed, and a walk on either side. */
function hasBrick(m: Mason): void {
  m.part('brick', 420, () => m.fine(2.4, () => {
    m.use('brick', 0x8a5440, { dirt: 0.7 }); bore(m, 8, RISE, 10, 16); m.use('brick', 0x5c3a30, { dirt: 0.8 }); bore(m, 7.86, RISE - 0.02, 0.9, 16); m.use('rawConcrete', 0x6c6a62, { dirt: 0.8, kind: 'wet' }); for (const s of [-1, 1]) m.box(s * 4, -1.2, 0, s * 2.6, 0, 10, 0.03, 'zZy'); m.use('pebbles', 0x3c3c36, { dirt: 0.8 }).quad([-2.6, -1.15, 10], [2.6, -1.15, 10], [2.6, -1.15, 0], [-2.6, -1.15, 0]);
    m.use('paint', 0x0c2420, { kind: 'water', rough: 0.3, dirt: 0 }).quad([-2.6, -0.5, 10], [2.6, -0.5, 10], [2.6, -0.5, 0], [-2.6, -0.5, 0]); m.use('painted', 0x5a3a2c, { dirt: 0.7 }).tube([[3.7, 3.7, 0], [3.7, 3.7, 10]], 0.2, 10, 0, false); m.use('metal', 0x3a3a38); for (const z of [1, 6]) m.box(3.44, 3.4, z, 3.98, 4, z + 0.1, 0.01); m.light(0xffa850, 8, 26).box(-3.75, 3.5, 4.9, -3.6, 3.75, 5.1, 0.02);
  }), () => { m.use('brick', 0x8a5440); bore(m, 8, RISE, 10, 5); m.use('paint', 0x0c2420, { kind: 'water', rough: 0.3 }).quad([-4, -0.3, 10], [4, -0.3, 10], [4, -0.3, 0], [-4, -0.3, 0]); });
}
/** Eight meters of a wall of brass tubes, with switches. */
function hasTubes(m: Mason): void {
  m.part('tubes', 180, () => m.fine(6, () => { m.use('metal', 0xd09a48, { metal: 0.9, rough: 0.6, dirt: 0.2 }); for (let k = 0; k < 9; k++) m.tube([[-4, 0.45 + k * 0.3, 0.2], [4, 0.45 + k * 0.3, 0.2]], 0.11, 10, 0, false); m.use('metal', 0x5c4426, { metal: 0.8 }); for (const x of [-3.2, 0.6, 3.4]) m.box(x - 0.06, 0.2, 0, x + 0.06, 3.1, 0.34, 0.01, 'z'); for (let k = 0; k < 9; k += 2) { m.light([JADE, WARM, RED, BLUE, PINK][k / 2], 3, 1.5).box(-1.6 + k * 0.2, 0.4 + k * 0.3, 0.3, -1.3 + k * 0.2, 0.5 + k * 0.3, 0.33, 0, 'z'); m.use('metal', 0xd09a48, { metal: 0.9, rough: 0.6 }); } }), () => m.use('metal', 0xb08440, { metal: 0.8 }).box(-4, 0.35, 0, 4, 2.95, 0.2, 0, 'z'));
}

/** The bank's own station: a low vault in tiles, with lamps of brass, and a platform as wide as a street. */
function station(m: Mason): void {
  const [x0, z0, x1, z1] = STATION, w = z1 - z0, mid = (z0 + z1) / 2, up = 1.6, n = 10, bow = 0.62, P = Y + 1.05;
  m.section('station', 320, 1.5, () => {
    // Vaults across the platform, one every ten meters, between ribs of green tile.
    m.put(x0, Y, mid, 90, () => { for (let k = 0; k < n; k++) m.put(0, 0, k * 10, 0, () => { m.use('tiles', 0xe8dcc0, { dirt: 0.2 }); bore(m, w, up, 10, 28, bow, (u, v) => k === 8 && u < 0 && v < 7.4); m.use('tiles', 0x1c5a4c, { dirt: 0.2 }); const r = ribs(w - 0.16, up, 28), b = (y: number): number => (y > up ? up + (y - up) * bow : y); for (const z of [0, 9.2]) for (let i = 1; i < r.length; i++) m.quad([r[i - 1][0], b(r[i - 1][1]), z + 0.8], [r[i][0], b(r[i][1]), z + 0.8], [r[i][0], b(r[i][1]), z], [r[i - 1][0], b(r[i - 1][1]), z]); }); });
    // The ends, with the line going on to the west.
    for (const [x, turn] of [[x0, 90], [x1, -90]] as const) m.put(x, Y, mid, turn, () => { const line = ribs(w, up, 28).map(([u, v]): P2 => [u, -(v > up ? up + (v - up) * bow : v)]), off = (turn > 0 ? 1 : -1) * mid, hole: P2[] = turn > 0 ? ribs(ACROSS, 2.8, 16).map(([u, v]): P2 => [u + off, -v]) : arch(off, 1.05, 6, 3, 14).map(([u, v]): P2 => [u, v]); m.use('tiles', 0xe8dcc0, { dirt: 0.2 }).plate(line.toReversed(), 0, [hole]); }, 90);
    m.use('terrazzo', 0xc8bca0, { kind: 'polished', dirt: 0.1 }).box(x0, Y, 3.4, x1, P, z1, 0.02, 'yX'); m.use('paint', GOLD, { dirt: 0.1 }).box(x0, P, 3.9, x1, P + 0.006, 4.2, 0, 'yzZ'); m.use('pebbles', 0x4a4642, { dirt: 0.8 }).plate(rect(x0, z0, x1, 3.4), Y + 0.02); m.use('steel', 0xb8a080, { rough: 0.6 }); for (const s of [-1, 1]) m.box(x0, Y + 0.1, s * 0.72 - 0.035, x1, Y + 0.24, s * 0.72 + 0.035, 0.008, 'yxX'); m.use('planks', 0x4a3c30); for (let x = x0 + 0.3; x < x1; x += 0.667) m.box(x, Y, -1.3, x + 0.22, Y + 0.1, 1.3, 0.01, 'y');
    for (let k = 0; k < n; k++) { const x = x0 + 5 + k * 10; m.use('metal', GOLD, { metal: 0.9, rough: 0.6, dirt: 0.1 }).tube([[x, Y + 7.6, mid], [x, Y + 5.3, mid]], 0.04, 8); m.lathe([[1.1, 0], [1.16, 0.08], [1.1, 0.16], [1.02, 0.08], [1.1, 0]], x, Y + 5.2, mid, 32); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; m.light(PALE, 7, 3).lathe([[0, -0.15], [0.13, 0], [0, 0.15]], x + Math.sin(a) * 1.1, Y + 5.05, mid + Math.cos(a) * 1.1, 10); } }
  });
  m.section('station', 320, 1.5, () => m.use('terrazzo', 0xc8bca0, { kind: 'polished', dirt: 0.1 }).box(x1 - 6, Y, WEST[0] - 0.4, x1, P, 3.4, 0.02, 'yX')); m.stop(x1 - 6, Y, WEST[0] - 0.4, x1, P, 3.4);
  m.section('way in', 200, 1.3, () => { const a = x1, b = -VAULT.x; m.use('tiles', 0x1c5a4c, { dirt: 0.2 }); m.put(a, Y, 0, 90, () => bore(m, WEST[1] - WEST[0], 2.9, b - a, 12, 0.55)); m.use('terrazzo', 0xc8bca0, { kind: 'polished', dirt: 0.1 }).plate(rect(a + 4, WEST[0], b, WEST[1]), Y + 0.01); for (let k = 0; k < 6; k++) m.box(a + k * 0.7, Y, WEST[0], a + (k + 1) * 0.7, Y + 1.05 - k * 0.175, WEST[1], 0.01, 'X'); for (let k = 0; k < 4; k++) m.light(WARM, 6, 6).box(a + 2 + k * 5, Y + 4.4, -0.4, a + 2.2 + k * 5, Y + 4.45, 0.4, 0, 'Y'); m.use('metal', GOLD, { metal: 0.9, rough: 0.6 }); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) m.box(b - 0.6 - k * 0.3, Y, s * 2.85, b - 0.56 - k * 0.3, Y + 3.6, s * 2.9, 0, 'y'); });
  m.slant('x', x1, x1 + 4.2, WEST[0], WEST[1], P, Y); m.stop(x1 + 4.2, Y - 1, WEST[0] - 1, -VAULT.x, Y, WEST[1] + 1); m.stop(x1, Y, WEST[0] - 1, -VAULT.x, Y + 5, WEST[0]); m.stop(x1, Y, WEST[1], -VAULT.x, Y + 5, WEST[1] + 1); m.stop(x1, Y + 4.4, WEST[0], -VAULT.x, Y + 5.4, WEST[1]);
  shell(m, 'x', x0, x1, mid, w, Y, up + (w / 2) * bow, true, up, [x0 + 80, x0 + 90]);
  // A block of green tile in one bay, with the way to the tubes through it.
  const d0 = TUBES.x0 - 3.4, d1 = TUBES.x0, b0 = x0 + 79.8, b1 = x0 + 90.2, front = z1 - 2.9, lid = P + 4.1; m.section('station', 320, 1.5, () => { m.solid(() => { m.use('tiles', 0x1c5a4c, { dirt: 0.2 }).box(b0, Y, front, d0, lid, z1 + 0.2, 0.03).box(d1, Y, front, b1, lid, z1 + 0.2, 0.03).box(d0, P + 3.1, front, d1, lid, z1 + 0.2, 0.03); }); m.light(WARM, 5, 8).box(d0, P + 3.04, front + 0.4, d1, P + 3.09, front + 0.6, 0, 'Y'); });
  letters(m, '関係者以外立入禁止 MAIL', 0.42, (d0 + d1) / 2, P + 3.55, front - 0.02, 180, { color: RED, glow: 2.4, deep: 0.04, back: 0x1c5a4c }); m.stop(x0, Y, 3.4, x1, P, z1); m.stop(x0 - 1, Y, 3.5, x0, Y + 9, z1); m.stop(x0 - 1, Y, z0, x0, Y + 9, -3.5); m.stop(x0 - 1, Y + 6.3, -3.5, x0, Y + 9, 3.5); m.stop(x1, Y, z0, x1 + 1, Y + 9, WEST[0]); m.stop(x1, Y, WEST[1], x1 + 1, Y + 9, z1);
  for (const x of [-120, -92, -64]) { letters(m, '金鯉銀行', 1.1, x, Y + 3.3, z0 + 0.42, 0, { color: PALE, glow: 2.2, deep: 0.06, back: 0x1c5a4c }); letters(m, 'GOLD LINE', 0.7, x + 12, Y + 3.3, z0 + 0.42, 0, { color: GOLD, glow: 2, deep: 0.05, back: 0x1c5a4c }); }
  for (const x of [-126, -104, -82]) { m.copy('bench', x, P, 11.4, 180); m.stop(x - 1.2, P, 11, x + 1.2, P + 0.5, 11.8); } m.place('guard', -72, P, 6, -60); m.place('guard', -112, P, 7, 90); m.place('courier', -90, P, 9, 200); m.place('officer', -50, P, 5, -90);
  m.movers.push({ part: 'train', path: [[x0 + 42, Y + 0.02, 0], [x0 + 20, Y + 0.02, 0], [LINE.bend + 20, Y + 0.02, 0]], seconds: 46, phase: 0, turn: 90 });
}

/** The middle of the line, for every meter of it. */
export function along(d: number): { x: number; z: number; turn: number } {
  // Straight, then a bend through 45 degrees, a slanted run, a bend back, and straight to the end.
  const R = 60, q = Math.PI / 4, drop = -LINE.far, slantZ = drop - 2 * R * (1 - Math.cos(q)), slant = slantZ / Math.sin(q), first = STATION[0] - LINE.bend, parts = [first, R * q, slant, R * q, 1e9];
  let [x, z, a] = [STATION[0] as number, 0, 0]; for (let k = 0; k < parts.length; k++) { const l = Math.min(d, parts[k]); if (k % 2) { const s = k === 1 ? 1 : -1, b = a + (s * l) / R; x -= R * s * (Math.sin(b) - Math.sin(a)); z += R * s * (Math.cos(b) - Math.cos(a)); a = b; } else { x -= Math.cos(a) * l; z -= Math.sin(a) * l; } d -= l; if (d <= 0) break; }
  return { x, z, turn: a };
}
function line(m: Mason): void {
  let d = 0; while (along(d).x > LAST[2] + 0.5) { const [p, q] = [along(d), along(d + PIECE)], l = Math.hypot(q.x - p.x, q.z - p.z), turn = (Math.atan2(q.x - p.x, q.z - p.z) * 180) / Math.PI; m.copy('bore', p.x, Y, p.z, turn, 0xffffff, [1, 1, l / PIECE]); d += PIECE; }
  // Solid: straight runs in one piece, the rest in short ones.
  const flat = (a: number, b: number, z: number): void => shell(m, 'x', a, b, z, ACROSS, Y, 6.3); let s = 0; while (along(s).turn === 0) s += 1; flat(along(s - 1).x, STATION[0], 0);
  for (; along(s).x > LAST[2] && (along(s).turn > 0.001); s += 1) { const { x, z, turn } = along(s), [dx, dz] = [Math.sin(turn), -Math.cos(turn)]; for (const e of [-1, 1]) { const [cx, cz] = [x + dx * e * 4.1, z + dz * e * 4.1]; m.stop(cx - 0.55, Y, cz - 0.55, cx + 0.55, Y + 6.3, cz + 0.55); } m.stop(x - 3, Y - 1, z - 4, x + 3, Y, z + 4); m.stop(x - 3, Y + 6.3, z - 4, x + 3, Y + 7.3, z + 4); }
  if (along(s).x > LAST[2]) flat(LAST[2], along(s).x + 1, LINE.far);
}

/** The other end, under The Vault: no gold here, only white light, and a table where people are signed for. */
function last(m: Mason): void {
  const [x0, z0, x1, z1] = LAST, P = Y + 1.05, top = Y + 6.6;
  m.section('last', 200, 1.5, () => {
    m.use('panel', 0xa8b0b4, { dirt: 0.2 }); room(m, [x0, z0, x1, z1], Y, top, { e: [[LINE.far - 3.5, LINE.far + 3.5, Y, top - 0.3]] }); m.use('concrete', 0x8c9498, { dirt: 0.2 }).plate(rect(x0, z0, x1, z1), top, [], false).plate(rect(x0, LINE.far - 3.4, x1, LINE.far + 2.2), Y + 0.02); m.use('concrete', 0xb0b8bc, { kind: 'polished', dirt: 0.2 }).box(x0, Y, LINE.far + 2.2, x1, P, z1, 0.02, 'y').box(x0, Y, z0, x1, P, LINE.far - 2.2, 0.02, 'y'); m.use('steel', 0xa8b0b4); for (const s of [-1, 1]) m.box(x0 + 6, Y + 0.1, LINE.far + s * 0.72 - 0.035, x1, Y + 0.24, LINE.far + s * 0.72 + 0.035, 0.008, 'yxX');
    for (let k = 0; k < 9; k++) m.light(0xe4f2ff, 6, 9).box(x0 + 4 + k * 6.5, top - 0.06, z1 - 3.3, x0 + 7 + k * 6.5, top - 0.02, z1 - 3.1, 0, 'Y'); m.use('paint', 0xe03828, { dirt: 0.3 }).box(x0, P, LINE.far + 2.6, x1, P + 0.006, LINE.far + 2.8, 0, 'yzZ');
    // Empty seats with straps, in two rows.
    for (let k = 0; k < 8; k++) m.put(x0 + 14 + k * 1.3, P, z1 - 0.7, 180, () => { m.use('painted', 0xd8dcdc, { dirt: 0.2 }).box(-0.3, 0.42, -0.25, 0.3, 0.5, 0.3, 0.03).box(-0.3, 0.5, -0.33, 0.3, 1.5, -0.25, 0.03).box(-0.06, 0, -0.06, 0.06, 0.42, 0.06, 0.01); m.use('leather', 0x5a3a28).box(-0.31, 0.95, -0.24, 0.31, 1.03, -0.2, 0.01); });
  });
  letters(m, '平穏塔 THE VAULT', 1, x0 + 34, Y + 3.9, z0 + 0.06, 0, { color: 0xe4f2ff, glow: 2.2, deep: 0.05 });
  m.stop(x0 - 1, Y, z0 - 1, x0, top, z1 + 1); m.stop(x0, Y, z0 - 1, x1, top, z0); m.stop(x0, Y, z1, x1, top, z1 + 1); m.stop(x0, top, z0 - 1, x1, top + 1, z1 + 1); m.stop(x0, Y - 1, z0 - 1, x1, Y, z1 + 1); m.stop(x0, Y, LINE.far + 2.2, x1, P, z1); m.stop(x0, Y, z0, x1, P, LINE.far - 2.2);
  m.copy('lift', x0 + 6, P, z1 - 0.25, 180); m.place('guard', x0 + 9, P, z1 - 2.6, 120); m.place('officer', x0 + 26, P, z1 - 2.4, -90);
}

/** How far north the robbers' tunnel runs at a place along it. */
export const dug = (x: number): number => (HOLE[0] + HOLE[1]) / 2 + 1.3 * Math.sin((x - VAULT.gold[2]) * 0.11) * Math.min(1, (x - VAULT.gold[2]) / 8, (CISTERN.x0 - x) / 8);
/** Sixty meters dug by hand, with props, a cart and lamps on a wire. */
function robbers(m: Mason): void {
  const a = VAULT.gold[2], b = CISTERN.x0, path = dug, rnd = dice(51);
  m.section('dug', 220, 1.2, () => {
    m.use('rawConcrete', 0x7a6450, { dirt: 0.8, rough: 1.3 }); const n = 62, sides = 18, j = Array.from({ length: (n + 1) * (sides + 1) }, () => rnd()); m.sheet(sides, n, (s, t) => { const i = Math.round(s * sides), k = Math.round(t * n), x = mix(a - 0.3, b + 0.2, t), w = s * Math.PI * 1.34 - 0.53, r = 2.1 + 0.55 * j[k * (sides + 1) + i] + (k === n ? 0.3 : 0), y = Math.max(-0.02, 1.35 + Math.sin(w) * r * 0.86); return [x + 0.3 * j[(k * 7 + i * 3) % j.length], Y + y, path(x) + Math.cos(w) * r]; }, true); m.use('pebbles', 0x5c4c3c, { dirt: 0.7 }); m.sheet(6, 40, (s, t) => { const x = mix(b, a, t); return [x, Y + 0.02 + 0.04 * Math.sin(x * 3 + s * 5), path(x) + (s - 0.5) * 6.4]; }, true);
    m.use('planks', 0x8a6a48, { dirt: 0.5 }); for (let x = a + 2; x < b - 1; x += 3.4) { const c = path(x), t = rnd() * 0.2 - 0.1; for (const s of [-1, 1]) m.beam([x + t, Y, c + s * 1.85], [x, Y + 2.75, c + s * 1.7], 0.2, 0.2); m.beam([x, Y + 2.8, c - 2.05], [x + t, Y + 2.86, c + 2.05], 0.24, 0.2); for (const s of [-0.9, 0, 0.9]) m.beam([x, Y + 2.95, c + s], [x + 3.4, Y + 2.95, path(x + 3.4) + s], 0.28, 0.04); }
    m.use('steel', 0x8a7c6c, { rough: 1.2 }); for (const s of [-0.35, 0.35]) m.tube(Array.from({ length: 40 }, (_, i): P3 => { const x = mix(a + 1, b - 1, i / 39); return [x, Y + 0.1, path(x) + s]; }), 0.035, 5); m.use('painted', 0xa83c20, { dirt: 0.6 }); const c = a + 20; m.put(c, Y + 0.12, path(c), 90, () => { m.box(-0.5, 0.25, -0.8, 0.5, 0.95, 0.8, 0.04); m.use('metal', 0xffbe4a, { metal: 0.9, rough: 0.6 }); for (let i = 0; i < 14; i++) m.put(rnd() * 0.6 - 0.3, 0.95 + rnd() * 0.12, rnd() * 1.2 - 0.6, rnd() * 360, () => m.box(-0.2, 0, -0.06, 0.2, 0.08, 0.06, 0.012)); }); m.use('metal', 0x242424).tube(Array.from({ length: 60 }, (_, i): P3 => { const x = mix(a + 0.5, b - 0.5, i / 59); return [x, Y + 2.72 - 0.12 * Math.abs(Math.sin((x - a - 2) * 0.924)), path(x) + 0.6]; }), 0.014, 4, 0, false);
  });
  for (let x = a + 3.7; x < b - 1; x += 6.8) m.copy('work', x, Y + 2.48, path(x) + 0.6);
  for (let x = a + 0.8; x < b; x += 2) { const c = path(x + 1); for (const s of [-1, 1]) m.stop(x, Y, c + s * 2 - (s < 0 ? 1 : 0), x + 2, Y + 3, c + s * 2 + (s > 0 ? 1 : 0)); m.stop(x, Y - 1, c - 3, x + 2, Y, c + 3); m.stop(x, Y + 2.95, c - 3, x + 2, Y + 4, c + 3); }
}

/** The market: an old cistern with black water, walks of planks between its columns, and a stage where things are sold that nobody owns. */
function cistern(m: Mason): void {
  const { x0, z0, x1, z1, high, water } = CISTERN, top = Y + high, rnd = dice(64);
  const walks: readonly (readonly [number, number, number, number])[] = [[x0, -36, x1, -28], [x0, -4, 116, 4], [x0, -28, 84, -4], [108, -28, 116, 24], [108, -44, 144, -36], [116, 12, x1, 20], [148, -28, 156, 12], [156, -17.4, x1, -14.6]], stage = [118, -24, 146, -2] as const;
  m.section('cistern', 420, 2, () => {
    m.use('brick', 0x7c5444, { dirt: 0.7 }); room(m, [x0, z0, x1, z1], Y - 3, top, { w: [[HOLE[0] - 0.7, HOLE[1] + 0.7, Y, Y + 3.4]], e: [[BROOK.z - 4, BROOK.z + 4, Y - 1.5, Y + RISE + 4]], s: [[109, 115, Y, Y + 4]] }); m.use('brick', 0x6a4a3c, { dirt: 0.7 }).plate(rect(x0, z0, x1, z1), top, [], false); m.use('paint', 0x04100e, { kind: 'water', rough: 0.2, dirt: 0 }).plate(rect(x0, z0, x1, z1), water);
    for (const [a, b, c, d] of walks) { m.use('planks', 0x6c5038, { dirt: 0.5 }).box(a, Y - 0.16, b, c, Y, d, 0.01); m.use('planks', 0x4a3626, { dirt: 0.5 }); for (let x = a + 1; x < c; x += 4) for (const z of [b + 0.3, d - 0.3]) m.box(x - 0.1, Y - 3, z - 0.1, x + 0.1, Y - 0.16, z + 0.1, 0, 'yY'); }
    // The stage, round, with a ring of seats.
    const [sx, sz] = [(stage[0] + stage[2]) / 2, (stage[1] + stage[3]) / 2]; m.use('marble', 0x38302c, { kind: 'polished', dirt: 0.2 }).lathe([[9, Y - 3], [9, Y], [8.6, Y + 0.04], [0, Y + 0.04]], sx, 0, sz, 48).lathe([[3.4, Y], [3.4, Y + 0.7], [0, Y + 0.7]], sx, 0, sz, 40); m.light(PINK, 4, 8).lathe([[3.44, Y + 0.3], [3.44, Y + 0.4]], sx, 0, sz, 40); m.use('planks', 0x6c5038).box(114, Y - 0.16, sz - 1.6, sx - 8, Y + 0.03, sz + 1.6, 0.01).box(sx + 8, Y - 0.16, sz - 1.6, 149, Y + 0.03, sz + 1.6, 0.01); m.light(PALE, 9, 160).put(sx, top - 1.2, sz, 0, () => m.plate(circle(0.8, 24), 0, [], false)); m.use('metal', 0x2a2a2a).lathe([[0.9, top - 1.25], [0.5, top - 0.5], [0, top - 0.4]], sx, 0, sz, 24);
    // On it, tonight, a mind in a glass.
    m.use('metal', GOLD, { metal: 0.9, rough: 0.6 }).lathe([[0.7, Y + 0.7], [0.5, Y + 0.9], [0.35, Y + 1.5], [0.6, Y + 1.7], [0, Y + 1.7]], sx, 0, sz, 24); m.light(0xff2fd0, 4, 16).lathe([[0, Y + 1.75], [0.4, Y + 2], [0.55, Y + 2.5], [0.4, Y + 3], [0, Y + 3.25]], sx, 0, sz, 20);
  });
  for (let x = x0 + 10; x < x1; x += 10) for (let z = z0 + 6; z < z1; z += 10) { if (Math.hypot(x - 132, z + 13) < 9.4) continue; m.copy('pillar', x, Y, z); m.pillar(0.7, x, z, Y - 3, top); if (rnd() < 0.7) m.copy(rnd() < 0.7 ? 'lantern' : 'white lantern', x + 0.9, Y + 3.6 + rnd(), z + 0.9); }
  // Stalls along the walks.
  for (const [x, z, turn] of [[90, -37.4, 0], [95, -37.4, 0], [100.5, -37.4, 0], [122, -26.6, 180], [128, -46, 0], [134, -46, 0], [112, -46, 0], [90, 5.6, 180], [96, 5.6, 180], [102, 5.6, 180], [90, -5.6, 0], [101, -5.6, 0], [126, 21.6, 180], [133, 21.6, 180], [141, 21.6, 180], [158, -38, 0], [164, -38, 0], [157.6, -6, -90], [157.6, 1, -90]] as const) { m.section(`raft ${x} ${z}`, 200, 2, () => m.use('planks', 0x5c4430, { dirt: 0.6 }).box(x - 2.4, Y - 0.2, z - 1.8, x + 2.4, Y - 0.01, z + 1.8, 0.01)); m.copy(`stall ${Math.floor(rnd() * 4)}`, x, Y, z, turn); m.stop(x - (turn % 180 ? 1.4 : 2), Y - 0.2, z - (turn % 180 ? 2 : 1.4), x + (turn % 180 ? 1.4 : 2), Y + 1, z + (turn % 180 ? 2 : 1.4)); m.place(rnd() < 0.5 ? 'clerk' : 'cook', x, Y, z, turn); }
  for (let k = 0; k < 150; k++) { const t = k / 150, x = mix(x0 + 2, x1 - 2, (t * 5) % 1), row = Math.floor(t * 5); m.copy(k % 5 ? 'dot' : 'red', x, Y + 4.5 - 0.7 * Math.sin(((x - x0) % 10) * 0.314), z0 + 11 + row * 15); }
  letters(m, '闇市', 2.6, 92, Y + 5.2, -27.6, 0, { color: PINK, glow: 3, deep: 0.1, power: 2 }); letters(m, '競売 AUCTION', 1, 132, Y + 5, -24.6, 0, { color: JADE, glow: 2.6, deep: 0.08 });
  for (const [x, z, t] of [[88, -32, 80], [99, -33.5, 190], [97, -1, 160], [122, -32, -70], [112, -12, 90], [111, -20, 90], [150, -12, -90], [153, -4, 200], [135, 15, 30], [129, -19, 20], [127, -9, 120], [138, -10, 230], [160, -32, 180]] as const) m.place('passer', x, Y, z, t); m.place('guard', 140.5, Y, -19, -50); m.place('guard', 79, Y, -30, 90);
  for (const [a, b, c, d] of walks) m.stop(a, Y - 0.5, b, c, Y, d); m.pillar(9, 132, -13, Y - 3, Y); m.stop(114, Y - 0.5, -14.6, 150, Y, -11.4); m.stop(x0 - 1, Y - 4, z0 - 1, x1 + 1, Y - 3, z1 + 1); m.stop(x0 - 1, top, z0 - 1, x1 + 1, top + 1, z1 + 1);
  m.stop(x0 - 1, Y - 3, z0, x0, top, HOLE[0]); m.stop(x0 - 1, Y - 3, HOLE[1], x0, top, z1); m.stop(x0 - 1, Y + 3.2, HOLE[0], x0, top, HOLE[1]); m.stop(x1, Y - 3, z0, x1 + 1, top, BROOK.z - 4); m.stop(x1, Y - 3, BROOK.z + 4, x1 + 1, top, z1); m.stop(x1, Y + RISE + 4, BROOK.z - 4, x1 + 1, top, BROOK.z + 4); m.stop(x0, Y - 3, z0 - 1, x1, top, z0); m.stop(x0, Y - 3, z1, 109, top, z1 + 1); m.stop(115, Y - 3, z1, x1, top, z1 + 1); m.stop(109, Y + 4, z1, 115, top, z1 + 1);
  m.copy('lift', 172, Y, -28.25, 180); m.section('lift wall', 200, 2, () => m.use('brick', 0x6a4a3c, { dirt: 0.6 }).box(170, Y - 0.2, -28, 174, Y + 4, -27, 0.03)); m.stop(170, Y, -28, 174, Y + 4, -27);
}

/** The covered river. From the quay it falls down a well, then goes down in four steps with stairs beside them. */
function brook(m: Mason): void {
  const { z, from, falls, well: [w0, w1], floor, mouth: [low, high, half] } = BROOK, drop = (floor - Y) / falls.length, level = (x: number): number => Y + drop * falls.filter((f) => x > f).length, stops = [CISTERN.x1, ...falls.toReversed(), w0], steps = Math.ceil(drop / 0.19), long = steps * 0.32;
  for (let k = 0; k + 1 < stops.length; k++) {
    const [a, b] = [stops[k], stops[k + 1]], y = level((a + b) / 2), n = Math.round((b - a) / 10), l = (b - a) / n; for (let i = 0; i < n; i++) m.copy('brick', a + i * l, y, z, 90, 0xffffff, [1, 1, l / 10]);
    shell(m, 'x', a, b, z, 8, y, RISE + 4, false); for (const s of [-1, 1]) m.stop(a, y - 2, s > 0 ? z + 2.6 : z - 5, b, y, s > 0 ? z + 5 : z - 2.6); m.stop(a, y - 2.2, z - 2.6, b, y - 1.15, z + 2.6);
    if (!k) { m.section('fall 0', 300, 2, () => { m.use('brick', 0x8a5c48, { dirt: 0.6 }); brow(m, a, -1, z, y, () => y + RISE + 4); }); continue; }
    m.stop(a - 1, y - drop + RISE + 4, z - 4, a, y + RISE + 5, z + 4);
    m.section(`fall ${k}`, 420, 2, () => {
      m.use('brick', 0x5c3a30, { dirt: 0.8, kind: 'wet' }); wall(m, 'x', a, -1, z - 2.6, z + 2.6, y - drop - 1.2, y - 0.5); brow(m, a, 1, z, y - drop, (v) => y + v); m.use('rawConcrete', 0x6c6a62, { dirt: 0.8 }); for (const s of [-1, 1]) { const c = z + s * 3.3; for (let i = 0; i < steps; i++) m.box(a - (steps - i) * 0.32, y - drop - 0.1, c - 0.7, a - (steps - i - 1) * 0.32 + 0.01, y - drop + ((i + 1) / steps) * drop, c + 0.7, 0.01, 'x'); }
      const r = dice(k); for (let i = 0; i < 90; i++) { const c = z - 2.5 + r() * 5, w = 0.02 + r() ** 2 * 0.12; m.light([0xbfe8e0, 0x8cc8c4, 0xe0f8f4][i % 3], [0.3, 0.16, 0.5][i % 3], 2).sheet(1, 7, (s, t) => [a - 0.05 - 0.9 * Math.sqrt(1 - t) - (i % 5) * 0.03, y - drop - 0.5 + t * drop, c + (s - 0.5) * w * 2], true); } m.light(0xffa850, 8, 20).box(a - 5, y + 2.6, z - 0.3, a - 4.6, y + 2.65, z + 0.3, 0, 'Y');
    });
    for (const s of [-1, 1]) m.slant('x', a - long, a, z + s * 3.3 - 0.7, z + s * 3.3 + 0.7, y - drop, y);
  }
  // The well, the way in from the river, and the bars, of which somebody took a few.
  m.section('mouth', 420, 2, () => {
    m.use('brick', 0x7c4a3a, { dirt: 0.8 }); room(m, [w0, z - 4, w1, z + 4], floor - 1.15, high, { w: [[z - 4, z + 4, floor - 1.15, floor + RISE + 4]], e: [[z - half, z + half, low, high]] }); m.plate(rect(w0, z - 4, w1, z + 4), high, [], false); m.use('paint', 0x0c2420, { kind: 'water', rough: 0.3, dirt: 0 }).plate(rect(w0, z - 4, w1, z + 4), floor - 0.5); for (const s of [-1, 1] as const) { m.use('brick', 0x7c4a3a, { dirt: 0.8 }); wall(m, 'z', z + s * half, -s as 1 | -1, w1, from, low, high); } m.plate(rect(w1, z - half, from, z + half), high, [], false); m.use('rawConcrete', 0x6c6a62, { dirt: 0.8, kind: 'wet' }).plate(rect(w1, z - half, from, z + half), low); m.use('paint', 0x0c2420, { kind: 'water', rough: 0.3, dirt: 0 }).plate(rect(w1, z - half, from, z + half), -3.2);
    m.use('painted', 0x4a3428, { dirt: 0.8 }); for (let k = 0; k < 11; k++) if (k < 4 || k > 7) m.box(from - 0.9, low, z - half + 0.2 + k * 0.46, from - 0.8, high, z - half + 0.3 + k * 0.46, 0.01, 'yY');
    const r = dice(9); for (let i = 0; i < 120; i++) { const c = z - 2.3 + r() * 4.6, w = 0.02 + r() ** 2 * 0.14, o = r() * 0.5; m.light([0xbfe8e0, 0x8cc8c4, 0xe0f8f4][i % 3], [0.3, 0.16, 0.5][i % 3], 2.4).sheet(1, 9, (s, t) => [w1 - 0.1 - 2.2 * Math.sqrt(1 - t) - o * (1 - t), mix(floor - 0.5, -3.2, t), c + (s - 0.5) * w * 2], true); } m.light(0xffa850, 8, 20).box(w0 + 0.1, floor + 7, z - 0.3, w0 + 0.2, floor + 7.4, z + 0.3, 0);
  });
  m.stop(w0 - 1, floor - 2.2, z - 5, w1 + 1, floor - 1.15, z + 5); for (const s of [-1, 1]) { m.stop(w0, floor - 2, z + s * 4, w1, -0.55, z + s * 5); m.stop(w1, low - 0.5, z + s * half, from, -0.55, z + s * (half + 0.6)); m.stop(w1, floor - 2, z + s * half, w1 + 1, -0.55, z + s * 5); m.stop(w0, floor - 1.15, z + s * 2.6, w0 + 2.5, floor, z + s * 4); } m.stop(w1, floor - 2, z - half, w1 + 1, low, z + half); m.stop(w0 - 1, floor + RISE + 4, z - 4, w0, -0.55, z + 4); m.stop(w1, low - 0.55, z - half, from + 0.4, low, z + half); m.stop(w0, high, z - 5, from, -0.55, z + 5);
  for (const s of [-1, 1]) m.stop(from - 0.95, low, z + s * half, from - 0.75, high, z + s * 0.85);
}

/** A way around the vault, along the tubes that carried the bank's letters, and the room where they were sorted. */
function tubes(m: Mason): void {
  const { z, x0, x1 } = TUBES, w = 3.4, P = Y + 1.05, high = 3.5, sort = [20, 38, 52, 54] as const;
  const way = (r: readonly [number, number, number, number], y: number, o: Parameters<typeof room>[4], h = high): void => { m.use('panel', 0x7c7468, { dirt: 0.5 }); room(m, r, y, y + h, o); m.use('checker', 0x5a5850, { dirt: 0.5 }).plate(rect(...r), y); m.use('concrete', 0x6a665e, { dirt: 0.5 }).plate(rect(...r), y + h, [], false); };
  m.section('tubes', 260, 1.6, () => {
    way([x0 - w, STATION[3] + 0.2, x0, z + w / 2], P, { n: [[x0 - w, x0, P, P + high]], e: [[z - w / 2, z + w / 2, P, P + high]] }); way([x0, z - w / 2, sort[0], z + w / 2], P, { w: [[z - w / 2, z + w / 2, P, P + high]], e: [[z - w / 2, z + w / 2, P, P + high]] }); way([...sort], P, { w: [[z - w / 2, z + w / 2, P, P + high]], e: [[z - w / 2, z + w / 2, P, P + high]] }, 6.4); way([sort[2], z - w / 2, x1, z + w / 2], P, { w: [[z - w / 2, z + w / 2, P, P + high]], n: [[110.3, 113.7, P, P + high]] });
    m.use('panel', 0x7c7468, { dirt: 0.5 }); room(m, [110.3, CISTERN.z1, 113.7, z - w / 2], Y - 0.1, P + high, { n: [[110.3, 113.7, Y, P + high]], s: [[110.3, 113.7, P, P + high]] }); for (let k = 0; k < 7; k++) m.use('checker', 0x5a5850, { dirt: 0.5 }).box(110.3, Y, z - w / 2 - (7 - k) * 0.6, 113.7, Y + (k + 1) * 0.15, z - w / 2 - (6 - k) * 0.6, 0.01); m.use('concrete', 0x6a665e).plate(rect(110.3, CISTERN.z1, 113.7, z - w / 2), Y + 0.005).plate(rect(110.3, CISTERN.z1, 113.7, z - w / 2), P + high, [], false);
    for (let x = x0 + 4; x < x1; x += 8) if (x < sort[0] || x > sort[2]) { m.light(WARM, 6, 6).box(x - 0.6, P + high - 0.05, z + 0.6, x + 0.6, P + high - 0.01, z + 0.75, 0, 'Y'); }
    // The sorting room: a wall of mouths, and a machine in its middle.
    const [a, b] = sort; m.use('metal', 0xd09a48, { metal: 0.9, rough: 0.6, dirt: 0.2 }); for (let j = 0; j < 4; j++) for (let k = 0; k < 20; k++) m.put(a + 2 + k * 1.45, P + 1 + j * 1.05, b + 0.02, 0, () => { m.lathe([[0.3, 0], [0.34, 0.2], [0.26, 0.24], [0.24, 0.02]], 0, 0, 0, 14); }, 90); for (let j = 0; j < 4; j++) for (let k = 0; k < 20; k++) m.light([JADE, WARM, RED, BLUE, PINK, WARM, WARM][(k * 3 + j * 5) % 7], 2.2, 1.2).put(a + 2 + k * 1.45, P + 1 + j * 1.05, b + 0.05, 0, () => m.plate(circle(0.22, 12), 0), 90);
    for (let k = 0; k < 3; k++) { const x = a + 7 + k * 9; m.use('painted', 0x24443c, { dirt: 0.3 }).lathe([[1.7, P], [1.7, P + 1], [1.2, P + 1.3], [1.2, P + 2.2], [0.5, P + 2.8], [0, P + 2.8]], x, 0, z + 3, 24); m.use('metal', 0xd09a48, { metal: 0.9, rough: 0.6 }); for (let i = 0; i < 12; i++) { const q = (i / 12) * 6.283; m.tube([[x + Math.sin(q) * 1, P + 2.2, z + 3 + Math.cos(q)], [x + Math.sin(q) * 1.3, P + 3.4, z + 3 + Math.cos(q) * 1.3], [x + Math.sin(q) * 2.2, P + 6.4, z + 3 + Math.cos(q) * 2.2]], 0.1, 8, 0.6, false); } m.light(JADE, 3, 4).lathe([[1.22, P + 1.6], [1.22, P + 1.8]], x, 0, z + 3, 24); m.pillar(1.7, x, z + 3, P, P + 6); m.light(PALE, 6, 9).box(x + 3.6, P + 6.3, z - 3, x + 3.9, P + 6.36, z + 6, 0, 'Y'); }
  });
  for (let x = x0 + 4; x + 4 <= x1; x += 8) if (x + 4 <= sort[0] || x - 4 >= sort[2]) m.copy('tubes', x, P, z + w / 2 - 0.01, 180);
  m.part('capsule', 120, () => { m.light(WARM, 5, 1).put(0, 0, -0.2, 0, () => m.lathe([[0, 0], [0.13, 0.04], [0.13, 0.36], [0, 0.4]], 0, 0, 0, 10), 90); }, 'same'); for (let k = 0; k < 6; k++) m.movers.push({ part: 'capsule', path: [[x0, P + 0.45 + k * 0.6 % 2.4, z + w / 2 - 0.34], [sort[0], P + 0.45 + k * 0.6 % 2.4, z + w / 2 - 0.34]], seconds: 5 + k * 1.3, phase: k * 0.3, turn: 90 });
  const box = ([a, b, c, d]: readonly [number, number, number, number], h: number, open: string): void => { m.stop(a - 1, P - 1, b - (open.includes('n') ? 0 : 1), c + 1, P, d + 1); m.stop(a - 1, P + h, b - 1, c + 1, P + h + 1, d + 1); if (!open.includes('n')) m.stop(a, P, b - 1, c, P + h, b); if (!open.includes('s')) m.stop(a, P, d, c, P + h, d + 1); if (!open.includes('w')) m.stop(a - 1, P, b - 1, a, P + h, d + 1); if (!open.includes('e')) m.stop(c, P, b - 1, c + 1, P + h, d + 1); };
  box([x0 - w, STATION[3] + 0.2, x0, z - w / 2], high, 'ns'); m.stop(x0 - w, P - 1, z - w / 2, x0, P, z + w / 2); m.stop(x0 - w - 1, P, z - w / 2, x0 - w, P + high, z + w / 2 + 1); box([x0, z - w / 2, sort[0], z + w / 2], high, 'we'); m.stop(x0 - w, P, z + w / 2, x0, P + high, z + w / 2 + 1); box([...sort], 6.4, 'we'); for (const e of [sort[0] - 0.5, sort[2]]) { m.stop(e, P, sort[1], e + 0.5, P + 6.4, z - w / 2); m.stop(e, P, z + w / 2, e + 0.5, P + 6.4, sort[3]); m.stop(e, P + high, z - w / 2, e + 0.5, P + 6.4, z + w / 2); }
  box([sort[2], z - w / 2, x1, z + w / 2], high, 'wn'); m.stop(sort[2], P, z - w / 2 - 1, 110.3, P + high, z - w / 2); m.stop(113.7, P, z - w / 2 - 1, x1, P + high, z - w / 2); for (const e of [109.3, 113.7]) m.stop(e, Y - 1, CISTERN.z1 + 1, e + 1, P + high, z - w / 2 - 1); m.stop(110.3, P + high, CISTERN.z1, 113.7, P + high + 1, z - w / 2); m.stop(110.3, Y - 1, CISTERN.z1, 113.7, Y, z - w / 2); m.slant('z', z - w / 2 - 4.2, z - w / 2, 110.3, 113.7, Y, P);
  m.copy('lift', x1 - 2.2, P, z - w / 2 + 0.25, 0);
}
