import { circle, dice, rect, type Mason, type P3 } from '../mason.ts';
import { hasBench, rail } from '../things.ts';
import { hasDot, letters, slope, steps } from '../sketch.ts';

/** After the Higashida furnace in Kitakyushu and the works of Zollverein in Essen: a blast furnace with its stoves, pipes and a hundred lamps. */
const RUST = 0x7a4a34, IRON = 0x50545a, WARM = 0xffb860, HOT = 0xff6420, GREEN = 0x80ffc8;
const FX = 2, FZ = -6, LEVELS = [13, 21, 29, 38, 47, 56] as const;
/** Stairs up the side of it, one flight over the other: each begins at the back and comes out at the front of the next level. */
const LANE = [FX + 13.6, FX + 15.2] as const, FLIGHT = [FZ - 9.5, FZ + 9.5] as const;
const FLIGHTS = LEVELS.map((y, k) => [k ? LEVELS[k - 1] : 0.02, y] as const);
export const ramps = FLIGHTS.map(([y0, y1]) => slope('z', FLIGHT[0], FLIGHT[1], LANE[0], LANE[1], y0, y1));
/** The hole the iron ran out of, which is a door now: half as wide as this many degrees, and how high. */
const TAP = 15, HIGH = 3.2;

export function build(m: Mason): void {
  m.pen.dirt = 0.6;
  hasDot(m, 'lamp', WARM, 0.19, 14, 16); hasDot(m, 'cold', GREEN, 0.17, 12, 12); hasDot(m, 'red', 0xff3030, 0.34, 14, 8);
  furnace(m); stoves(m); hoist(m); house(m); chimneys(m); racks(m); crane(m); ground(m); within(m); climb(m);
}

function furnace(m: Mason): void {
  m.section('furnace', 1e9, 2.4, () => {
    m.use('metal', RUST, { dirt: 0.7, metal: 0.25, rough: 1.3 }).lathe([[6.4, 9], [6.8, 11], [6.6, 16], [7.4, 21], [7.2, 24], [5.2, 41], [4, 45], [4, 49], [2.6, 52], [2.6, 56], [0, 57]], FX, 0, FZ, 32);
    m.use('metal', 0x5c3828, { dirt: 0.8, metal: 0.25, rough: 1.3 }); for (let y = 12; y < 44; y += 2.6) { const r = y < 21 ? 7.3 : 7.5 - (y - 21) * 0.11; m.lathe([[r - 0.3, y - 0.14], [r, y - 0.14], [r, y + 0.14], [r - 0.3, y + 0.14]], FX, 0, FZ, 32); }
    // The ring of hot wind and the pipes that lead it in.
    m.use('metal', 0x8a8478, { dirt: 0.5, metal: 0.25, rough: 1.3 }).tube(Array.from({ length: 41 }, (_, i): P3 => { const a = (i / 40) * 6.283; return [FX + Math.sin(a) * 10, 15, FZ + Math.cos(a) * 10]; }), 0.9, 12, 0, false);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, [s, c] = [Math.sin(a), Math.cos(a)]; m.tube([[FX + s * 10, 14.4, FZ + c * 10], [FX + s * 9, 12.2, FZ + c * 9], [FX + s * 6.4, 11.2, FZ + c * 6.4]], 0.26, 7, 0.4); m.light(HOT, 4, 6).lathe([[0, -0.3], [0.3, 0], [0, 0.3]], FX + s * 6.9, 11.3, FZ + c * 6.9, 6); m.use('metal', 0x8a8478, { dirt: 0.5, metal: 0.25, rough: 1.3 }); }
    // Hearth of brick, glowing through its cracks.
    m.use('brick', 0x6a4a3c, { dirt: 0.8 }).spin([[7.6, 0], [7.6, HIGH]], FX, 0, FZ, 28, TAP, 360 - TAP).lathe([[7.6, HIGH], [7.6, 6], [6.6, 9]], FX, 0, FZ, 28); m.light(HOT, 3.6, 9).lathe([[7.62, 5.6], [7.66, 5.8], [7.62, 6]], FX, 0, FZ, 28);
    // Four legs and the floors between them.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.use('metal', IRON, { dirt: 0.6, metal: 0.25, rough: 1.3 }).beam([FX + sx * 11, 0, FZ + sz * 11], [FX + sx * 11, 64, FZ + sz * 11], 1, 1, 0.16);
    LEVELS.forEach((y, k) => {
      m.use('metal', IRON, { dirt: 0.6, metal: 0.25, rough: 1.3 });
      for (const s of [-1, 1]) { m.beam([FX - 11, y - 0.5, FZ + s * 11], [FX + 11, y - 0.5, FZ + s * 11], 0.5, 0.9, 0.1).beam([FX + s * 11, y - 0.5, FZ - 11], [FX + s * 11, y - 0.5, FZ + 11], 0.5, 0.9, 0.1); const y0 = k ? LEVELS[k - 1] : 0; m.beam([FX - 11, y0, FZ + s * 11], [FX + 11, y - 1, FZ + s * 11], 0.3, 0.3).beam([FX + 11, y0, FZ + s * 11], [FX - 11, y - 1, FZ + s * 11], 0.3, 0.3); if (s > 0) m.beam([FX + s * 11, y0, FZ - 11], [FX + s * 11, y - 1, FZ + 11], 0.3, 0.3); }
      m.use('checker', 0x5c5a58, { dirt: 0.7 }).slab(rect(FX - 12.5, FZ - 12.5, FX + 13.5, FZ + 12.5), y - 0.16, y, [circle(8.4, 24, FX, FZ)]);
    });
    // The crown: four pipes up, two big ones down.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.use('metal', RUST, { dirt: 0.7, metal: 0.25, rough: 1.3 }).tube([[FX + sx * 2.4, 47, FZ + sz * 2.4], [FX + sx * 5, 58, FZ + sz * 4], [FX + sx * 5, 72, FZ + sz * 1.4], [FX, 79, FZ]], 1.15, 14, 3);
    m.tube([[FX, 78, FZ], [FX - 4, 80, FZ], [FX - 27, 42, FZ], [FX - 27, 34, FZ]], 1.9, 18, 6).lathe([[0, 82.5], [1.3, 82], [1.5, 76]], FX, 0, FZ, 16);
    m.use('metal', IRON, { dirt: 0.6, metal: 0.25, rough: 1.3 }).box(FX - 7, 66, FZ - 6, FX + 7, 66.3, FZ + 6, 0.03);
    // Where the dust falls out of the gas.
    m.use('metal', 0x6a5448, { dirt: 0.7, metal: 0.25, rough: 1.3 }).lathe([[1.9, 36], [5.6, 32], [5.6, 19], [1.4, 11], [1.4, 9]], FX - 27, 0, FZ, 28); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; m.use('metal', IRON, { metal: 0.25, rough: 1.3 }).beam([FX - 27 + Math.sin(a) * 5.6, 0, FZ + Math.cos(a) * 5.6], [FX - 27 + Math.sin(a) * 5.6, 24, FZ + Math.cos(a) * 5.6], 0.6, 0.6, 0.1); }
    m.flood(FX + 16, 1, FZ + 18, [-0.6, 1, -0.7], 0xffc890, 1400, 0.9); m.flood(FX - 14, 1, FZ + 20, [0.5, 1, -0.7], 0xff9a50, 1200, 0.9); m.flood(FX, 48, FZ + 13, [0, 1, -0.35], 0xffd8b0, 500, 0.6);
  });
  for (const y of LEVELS) { m.section('rails', 320, 2, () => {
    // Open where the stairs arrive and where the next ones begin.
    const [a, b, x, far] = [FLIGHT[0], FLIGHT[1], FX + 13.3, LANE[1] - 0.05], last = y === LEVELS[LEVELS.length - 1];
    rail(m, [...(last ? [[x, a - 1.5]] as const : [[far, a], [far, FZ - 12.3]] as const), [x, FZ - 12.3], [FX - 12.3, FZ - 12.3], [FX - 12.3, FZ + 12.3], [x, FZ + 12.3], [far, FZ + 12.3], [far, b]], y, false, 0);
    rail(m, [[x, last ? a - 1.5 : a + 0.1], [x, b - 0.1]], y, false, 0);
  }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { m.copy('lamp', FX - 11 + i * 5.5, y + 2.6, FZ + s * 12.3); m.copy(i % 2 ? 'cold' : 'lamp', FX + s * 12.3, y + 2.6, FZ - 11 + i * 5.5); } }
  for (const [x, z] of [[-5, 4], [5, 4], [-5, -4], [5, -4]]) m.copy('red', FX + x, 73.4, FZ + z * 0.4);
  letters(m, '九', 9, FX, 32, FZ + 12.8, 0, { color: HOT, glow: 2.2, deep: 0.3 });
}

/** Four stoves that heat the wind, in a row, joined by a pipe as wide as a bus. */
function stoves(m: Mason): void {
  m.section('stoves', 1e9, 2.6, () => {
    for (let k = 0; k < 4; k++) {
      const [x, z] = [27 + k * 11.4, -14];
      m.use('metal', k === 2 ? 0x8a4c34 : 0x74685c, { dirt: 0.65, metal: 0.25, rough: 1.3 }).lathe([[4.4, 0], [4.4, 33], [4, 36], [2.6, 38.6], [0, 39.6]], x, 0, z, 30);
      m.use('metal', 0x50483e, { dirt: 0.7, metal: 0.25, rough: 1.3 }); for (let y = 4; y < 34; y += 5) m.lathe([[4.3, y - 0.12], [4.55, y - 0.12], [4.55, y + 0.12], [4.3, y + 0.12]], x, 0, z, 30);
      m.use('metal', 0x8a8478, { dirt: 0.5, metal: 0.25, rough: 1.3 }).tube([[x, 12, z + 4], [x, 12, z + 8]], 0.9, 12).tube([[x, 37, z], [x, 43, z], [x, 43, z + 6]], 0.5, 9, 1.2);
      m.use('checker', 0x5c5a58, { dirt: 0.7 }).slab(circle(6.2, 30, x, z), 33.8, 34, [circle(4.2, 30, x, z)], true);
    }
    m.use('metal', 0x8a8478, { dirt: 0.55, metal: 0.25, rough: 1.3 }).tube([[64, 12, -6], [13, 12, -6]], 1.3, 16).tube([[64, 45.5, -8], [22, 45.5, -8], [22, 45.5, -6], [9.5, 45.5, -6]], 0.7, 12, 2);
    for (let k = 0; k < 4; k++) m.flood(30 + k * 11.4, 0.8, -3, [-0.1, 1, -0.5], k % 2 ? 0xffc890 : 0xb0ffe0, 620, 0.6);
  });
  for (let k = 0; k < 4; k++) { m.section('rails', 320, 2, () => rail(m, circle(6, 20, 27 + k * 11.4, -14), 34, true, 0)); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; m.copy(k % 2 ? 'cold' : 'lamp', 27 + k * 11.4 + Math.sin(a) * 6, 36, -14 + Math.cos(a) * 6); } m.copy('red', 27 + k * 11.4, 40, -14); }
  '九号炉'.split('').forEach((c, k) => letters(m, c, 5.2, 27 + (k + 1) * 11.4, 24, -9.45, 0, { color: 0xffe8d0, glow: 1.3, deep: 0.3, power: 0.6 }));
}

/** A bridge at a slant that carries ore to the top. One can run up it. */
function hoist(m: Mason): void {
  const [a, b]: [P3, P3] = [[FX, 1, 46], [FX, 62, FZ + 6]], n = 15, at = (t: number, x: number, up: number): P3 => [a[0] + x, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
  m.section('hoist', 1e9, 2.4, () => {
    m.use('metal', IRON, { dirt: 0.6, metal: 0.25, rough: 1.3 });
    for (const x of [-2.6, 2.6]) for (const up of [0, 5]) m.beam(at(0, x, up), at(1, x, up), 0.5, 0.5, 0.1);
    for (let k = 0; k < n; k++) for (const x of [-2.6, 2.6]) m.beam(at(k / n, x, k % 2 ? 5 : 0), at((k + 1) / n, x, k % 2 ? 0 : 5), 0.26, 0.26).beam(at(k / n, x, 0), at(k / n, x, 5), 0.2, 0.2);
    for (let k = 0; k <= n; k++) m.beam(at(k / n, -2.6, 5), at(k / n, 2.6, 5), 0.2, 0.2);
    m.use('checker', 0x5c5a58, { dirt: 0.7 }).quad(at(0, -2.4, 0.3), at(0, 2.4, 0.3), at(1, 2.4, 0.3), at(1, -2.4, 0.3), true);
    m.use('metal', RUST, { dirt: 0.7, metal: 0.25, rough: 1.3 }).box(FX - 1.6, 26.6, 23.4, FX + 1.6, 29.6, 27, 0.1);
    for (const t of [0.35, 0.68]) for (const x of [-3.4, 3.4]) { const p = at(t, x, 0); m.use('metal', IRON, { metal: 0.25, rough: 1.3 }).beam([p[0], 0, p[2]], p, 0.7, 0.7, 0.12); }
  });
  for (let k = 0; k <= 16; k++) for (const x of [-2.9, 2.9]) { const p = at(k / 16, x, 5.4); m.copy('lamp', ...p); }
}

/** The hall where the iron ran out. It's open to the yard, and somebody has made a fire in the channel. */
function house(m: Mason): void {
  const [x0, z0, x1, z1] = [-54, 8, -14, 44];
  m.section('house', 1e9, 2.6, () => {
    m.use('metal', IRON, { dirt: 0.6, metal: 0.25, rough: 1.3 }); for (let k = 0; k <= 5; k++) for (const x of [x0, x1]) m.beam([x, 0, z0 + k * 7.2], [x, 13, z0 + k * 7.2], 0.7, 0.7, 0.12); for (let k = 0; k <= 5; k++) { const z = z0 + k * 7.2; m.beam([x0, 13, z], [-34, 19, z], 0.4, 0.5).beam([-34, 19, z], [x1, 13, z], 0.4, 0.5).beam([x0, 13, z], [x1, 13, z], 0.3, 0.3); for (const x of [-46, -34, -22]) m.beam([x, 13, z], [x, 13 + (x === -34 ? 6 : 3), z], 0.2, 0.2); }
    m.use('corrugated', 0x6a5a50, { dirt: 0.7 }).quad([x0 - 1, 13, z1 + 1], [-36, 18.6, z1 + 1], [-36, 18.6, z0 - 1], [x0 - 1, 13, z0 - 1], true).quad([-32, 18.6, z1 + 1], [x1 + 1, 13, z1 + 1], [x1 + 1, 13, z0 - 1], [-32, 18.6, z0 - 1], true).box(-37, 20.4, z0 - 1, -31, 20.6, z1 + 1, 0).box(x0 - 0.2, 5.4, z0, x0, 13, z1, 0);
    m.use('brick', 0x7c5442, { dirt: 0.6 }).box(x0 - 0.3, 0, z0, x0 + 0.1, 5.4, z1, 0, 'y');
    m.light(HOT, 4, 16).box(-35, 0.3, 11, -33.6, 0.36, 38, 0, 'y').box(-46, 0.3, 24, -22, 0.36, 25, 0, 'y'); m.use('brick', 0x50382c, { dirt: 0.9 }); for (const x of [-35.6, -33.6]) m.box(x, 0, 11, x + 0.6, 0.8, 23.4, 0.04, 'y').box(x, 0, 25.6, x + 0.6, 0.8, 38, 0.04, 'y');
    // A bucket for a hundred tons, still hanging from its rail.
    m.use('metal', 0x3c3430, { dirt: 0.8, metal: 0.25, rough: 1.3 }).lathe([[0, 4.4], [1.6, 4.5], [2.2, 8.4], [2.4, 8.4], [2.4, 8.7], [2, 8.7], [1.5, 5]], -40, 0, 33, 24); m.light(HOT, 3, 8).lathe([[0, 8.1], [2, 8.1], [2, 8.15]], -40, 0, 33, 20); m.use('steel', 0x9aa0a6).tube([[-42.3, 8.5, 33], [-40, 12.4, 33], [-37.7, 8.5, 33]], 0.14, 6);
  });
  for (let k = 0; k < 6; k++) for (const x of [-50, -18]) m.copy('lamp', x, 11.6, z0 + k * 7.2);
}

function chimneys(m: Mason): void {
  for (const [x, z, r, h] of [[-48, -40, 3.6, 100], [-34, -46, 2.8, 82], [-62, -44, 2.6, 74]] as const) {
    m.section('chimneys', 1e9, 4, () => { for (let k = 0; k < 10; k++) { const [y0, y1] = [(k / 10) * h, ((k + 1) / 10) * h], q = (y: number): number => r * (1 - 0.34 * (y / h)); m.use('metal', k > 4 && k % 2 ? 0xb83828 : k > 4 ? 0xd8d4c8 : 0x8c8478, { dirt: 0.55, metal: 0.25, rough: 1.3 }).lathe([[q(y0), y0], [q(y1), y1]], x, 0, z, 26); } m.use('painted', 0x282624).lathe([[r * 0.66, h], [r * 0.5, h], [r * 0.5, h - 2]], x, 0, z, 26); m.flood(x + 5, 0.8, z + 8, [-0.35, 1, -0.5], 0xffc890, 900, 0.7); });
    for (const y of [h - 1, h * 0.66, h * 0.33]) for (let i = 0; i < 4; i++) { const a = i * 1.571; m.copy('red', x + Math.sin(a) * r * 0.86, y, z + Math.cos(a) * r * 0.86); }
  }
}

/** Pipes over the yard, on frames. */
function racks(m: Mason): void {
  const rnd = dice(19);
  m.section('racks', 1e9, 2.6, () => {
    for (let k = 0; k <= 9; k++) { const x = -70 + k * 15; m.use('metal', IRON, { dirt: 0.6, metal: 0.25, rough: 1.3 }); for (const z of [-34, -26]) m.beam([x, 0, z], [x, 11, z], 0.5, 0.5, 0.1); m.beam([x, 7, -35], [x, 7, -25], 0.4, 0.4).beam([x, 11, -35], [x, 11, -25], 0.4, 0.4); }
    for (let i = 0; i < 9; i++) { const y = i % 2 ? 7.7 : 11.7, z = -34 + i, r = 0.22 + rnd() * 0.3; m.use('metal', [0x8a8478, 0x9c5a3c, 0x6c7c74, 0xa89048][Math.floor(rnd() * 4)], { dirt: 0.55, metal: 0.25, rough: 1.3 }).tube([[-72, y, z], [68, y, z]], r, 10); }
    for (const [x, z, r, h] of [[56, 20, 7, 11], [56, 40, 7, 11], [38, 44, 5, 8]] as const) { m.use('metal', 0xb4aea0, { dirt: 0.6, metal: 0.25, rough: 1.3 }).lathe([[r, 0], [r, h], [r * 0.7, h + 1.2], [0, h + 1.6]], x, 0, z, 30); m.use('painted', 0x5c5850).lathe([[r, h - 0.3], [r + 0.2, h - 0.3], [r + 0.2, h], [r, h]], x, 0, z, 30); m.flood(x - r - 3, 0.8, z + 4, [0.6, 1, -0.3], 0xb0ffe0, 260, 0.5); }
  });
  for (let k = 0; k < 30; k++) m.copy(k % 4 ? 'lamp' : 'cold', -70 + k * 4.7, 12.8, k % 2 ? -35.4 : -24.6);
  for (const [x, z] of [[56, 20], [56, 40]]) for (let i = 0; i < 8; i++) m.copy('cold', x + Math.sin(i * 0.785) * 7.1, 12, z + Math.cos(i * 0.785) * 7.1);
}

/** A crane with an arm like a hammer, from the docks. */
function crane(m: Mason): void {
  const [x, z] = [34, 24];
  m.section('crane', 1e9, 2.6, () => {
    m.use('metal', 0x4c8c84, { dirt: 0.6, metal: 0.25, rough: 1.3 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.beam([x + sx * 6, 0, z + sz * 6], [x + sx * 4, 44, z + sz * 4], 0.8, 0.8, 0.14);
    for (let k = 0; k < 6; k++) { const [y0, y1, w0, w1] = [k * 7.3, (k + 1) * 7.3, 6 - k / 3, 6 - (k + 1) / 3]; for (const s of [-1, 1]) m.beam([x - w0, y0, z + s * w0], [x + w1, y1, z + s * w1], 0.3, 0.3).beam([x + w0, y0, z + s * w0], [x - w1, y1, z + s * w1], 0.3, 0.3).beam([x + s * w0, y0, z - w0], [x + s * w1, y1, z + w1], 0.3, 0.3); }
    m.box(x - 5, 44, z - 5, x + 5, 45.4, z + 5, 0.1);
    for (const s of [-2, 2]) { m.beam([x - 20, 46.4, z + s], [x + 38, 46.4, z + s], 0.6, 0.8, 0.12).beam([x - 20, 51.4, z + s], [x + 22, 51.4, z + s], 0.5, 0.5).beam([x + 22, 51.4, z + s], [x + 38, 47, z + s], 0.5, 0.5); for (let k = 0; k < 11; k++) m.beam([x - 20 + k * 4, k % 2 ? 51.4 : 46.4, z + s], [x - 16 + k * 4, k % 2 ? 46.4 : 51.4, z + s], 0.26, 0.26); }
    m.box(x - 24, 43, z - 3.4, x - 17, 49, z + 3.4, 0.1); m.use('steel', 0x9aa0a6).tube([[x + 28, 46, z], [x + 28, 20, z]], 0.1, 5); m.use('painted', 0xe0b020).box(x + 27, 18, z - 1, x + 29, 20, z + 1, 0.1);
    m.flood(x - 9, 0.8, z + 9, [0.4, 1, -0.4], 0xb0ffe0, 800, 0.7);
  });
  for (let k = 0; k < 15; k++) for (const s of [-2.6, 2.6]) m.copy('lamp', x - 20 + k * 4, 52, z + s); m.copy('red', x + 38, 48, z); m.copy('red', x, 53, z);
}

function ground(m: Mason): void {
  m.section('ground', 1e9, 3, () => {
    m.use('asphalt', 0x3c3a38, { kind: 'wet', dirt: 0.8 }).plate(rect(-80, -66, 80, 66), 0.01);
    m.use('steel', 0x8c8884, { dirt: 0.5 }); for (const z of [52, 53.5, 57, 58.5]) m.box(-80, 0, z - 0.05, 80, 0.16, z + 0.05, 0, 'y');
    for (let k = 0; k < 3; k++) { m.use('metal', [0x6c3c2c, 0x50545a, 0x7c5a38][k], { dirt: 0.7, metal: 0.25, rough: 1.3 }).box(-60 + k * 15, 1, 51.4, -47 + k * 15, 4, 54.2, 0.1); for (const x of [-57, -50]) m.use('painted', 0x242424).box(x + k * 15 - 1.4, 0.15, 51.7, x + k * 15 + 1.4, 1, 53.9, 0.1); }
    for (let k = 0; k < 7; k++) { const a = k * 1.9; m.use('soil', 0x5c4034, { dirt: 1 }).lathe([[6, 0], [3.4, 1.9], [0, 3.2 + (k % 3)]], -62 + (k % 2) * 7, 0, -14 + k * 3.4 + Math.sin(a), 14); }
  });
}

/** The stairs on the outside, as a grate one sees through between its steps. */
function climb(m: Mason): void {
  m.section('stairs', 700, 2, () => {
    for (const [y0, y1] of FLIGHTS) {
      m.use('checker', 0x6c6a66, { dirt: 0.6 }); steps(m, 'z', FLIGHT[0], FLIGHT[1], LANE[0], LANE[1], y0, y1);
      for (const x of LANE) m.use('metal', IRON, { dirt: 0.6, metal: 0.25, rough: 1.3 }).beam([x, y0 - 0.1, FLIGHT[0]], [x, y1 - 0.1, FLIGHT[1]], 0.12, 0.4);
      m.use('steel', 0x9a9690, { dirt: 0.4 }); for (const h of [0.6, 1.1]) m.tube([[LANE[1], y0 + h, FLIGHT[0]], [LANE[1], y1 + h, FLIGHT[1]]], 0.03, 6); for (let k = 0; k <= 10; k++) { const t = k / 10, y = y0 + (y1 - y0) * t; m.box(LANE[1] - 0.025, y, FLIGHT[0] + 19 * t - 0.025, LANE[1] + 0.025, y + 1.1, FLIGHT[0] + 19 * t + 0.025, 0, 'y'); }
      // Where it arrives, and where the next one starts.
      m.use('checker', 0x5c5a58, { dirt: 0.7 }).box(FX + 13.5, y1 - 0.16, FLIGHT[1], LANE[1], y1, FZ + 12.5, 0.01); if (y1 < LEVELS[5]) m.box(FX + 13.5, y1 - 0.16, FZ - 12.5, LANE[1], y1, FLIGHT[0], 0.01);
    }
    for (const z of [FZ - 12, FZ + 12]) m.use('metal', IRON, { dirt: 0.6, metal: 0.25, rough: 1.3 }).beam([LANE[1], 0, z], [LANE[1], LEVELS[5], z], 0.3, 0.3);
  });
  for (const [y0, y1] of FLIGHTS) for (const t of [0.08, 0.5, 0.92]) m.copy(t === 0.5 ? 'cold' : 'lamp', LANE[1] + 0.1, y0 + (y1 - y0) * t + 1.5, FLIGHT[0] + 19 * t);
  // The top level: two chairs and somebody who comes for the view.
  hasBench(m, 'bench', 2, WARM); m.copy('bench', FX - 9.6, LEVELS[5], FZ + 9.6, 180); m.copy('bench', FX - 9.6, LEVELS[5], FZ - 9.4); m.place('passer', FX + 6, LEVELS[5] + 0.02, FZ + 11, 20);
  letters(m, '立入禁止', 0.5, LANE[0] + 0.8, 3.1, FLIGHT[0] - 0.2, 180, { color: HOT, glow: 1.6, deep: 0.03 });
}

/** Inside the furnace. Iron was white here for sixty years. Now it's a round room with a fire in the middle and a throat forty meters high. */
function within(m: Mason): void {
  const S = 40, half = Math.sin((TAP * Math.PI) / 180) * 7.6;
  m.section('within', 420, 1.1, () => {
    m.use('brick', 0x54382e, { dirt: 0.9 }).spin([[6.6, HIGH], [6.6, 0]], FX, 0, FZ, S, TAP * 1.15, 360 - TAP * 1.15).spin([[3.2, 46], [4.2, 41], [6.5, 23], [6.2, 16], [5.9, 9], [6.6, 6], [6.6, HIGH]], FX, 0, FZ, S);
    // The tap hole: a short way through a meter of brick.
    for (const s of [-1, 1]) m.box(s > 0 ? FX + half - 0.06 : FX - half - 0.5, 0, FZ + 6.1, s > 0 ? FX + half + 0.5 : FX - half + 0.06, HIGH + 0.2, FZ + 7.62, 0.03, 'y'); m.box(FX - half - 0.5, HIGH - 0.04, FZ + 6.1, FX + half + 0.5, HIGH + 0.5, FZ + 7.64, 0.03);
    m.use('pebbles', 0x2c2624, { dirt: 0.8 }).plate(circle(6.62, S, FX, FZ), 0.05); m.plate(rect(FX - half, FZ + 6.1, FX + half, FZ + 9), 0.06);
    // Slag runs down the walls like wax, and glows where it is thin.
    const rnd = dice(23); for (let k = 0; k < 22; k++) { const a = 0.45 + (k / 22) * 5.38, y = 5 + rnd() * 9, r = 6.5; m.use('granite', 0x2c2422, { dirt: 0.8, rough: 0.5 }).tube([[FX + Math.sin(a) * (y > 9 ? 6.05 : r - 0.06), y, FZ + Math.cos(a) * (y > 9 ? 6.05 : r - 0.06)], [FX + Math.sin(a) * r, 2 + rnd() * 2, FZ + Math.cos(a) * r], [FX + Math.sin(a) * r, 0, FZ + Math.cos(a) * r]], (t) => 0.14 + t * 0.22, 8, 0.5); }
    // The holes where the wind came in, still warm.
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, [s, c] = [Math.sin(a), Math.cos(a)]; m.light(HOT, 3.4, 8).lathe([[0, -0.24], [0.24, 0], [0, 0.24]], FX + s * 5.98, 11.3, FZ + c * 5.98, 8); m.use('painted', 0x9c6c40, { metal: 0.6, dirt: 0.5 }).put(FX + s * 5.9, 11.3, FZ + c * 5.9, (a * 180) / Math.PI, () => m.lathe([[0.3, -0.1], [0.46, -0.1], [0.46, 0.1], [0.3, 0.1]], 0, 0, 0, 12), 90); }
    // The fire, in a ring of stones, and light from far up.
    for (let k = 0; k < 13; k++) { const a = (k / 13) * 6.283; m.use('granite', 0x5c5650, { dirt: 0.8 }).lathe([[0, 0.34], [0.24, 0.24], [0.28, 0]], FX + Math.sin(a) * 1.3, 0.05, FZ + Math.cos(a) * 1.3, 7); }
    for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.2 + (k % 3) * 0.28; m.light(k % 3 ? HOT : 0xffb040, 5, 24).lathe([[0.16, 0], [0.2, 0.2], [0.1, 0.55], [0, 0.9 + (k % 4) * 0.16]], FX + Math.sin(a) * r, 0.1, FZ + Math.cos(a) * r, 7); }
    m.light(0xb0d8ff, 3, 30).lathe([[0, 46], [1.1, 46], [1.1, 45.9], [0, 45.9]], FX, 0, FZ, 20);
    for (let k = 0; k < 4; k++) m.flood(FX + Math.sin(k * 1.57 + 0.8) * 4.6, 0.3, FZ + Math.cos(k * 1.57 + 0.8) * 4.6, [-Math.sin(k * 1.57 + 0.8) * 0.1, 1, -Math.cos(k * 1.57 + 0.8) * 0.1], 0xff8a48, 160, 0.3);
    // Crates to sit on.
    for (let k = 0; k < 5; k++) { const a = 1.1 + k * 0.98; m.use('planks', 0x8c6848, { dirt: 0.5 }).put(FX + Math.sin(a) * 3, 0.05, FZ + Math.cos(a) * 3, (a * 180) / Math.PI, () => m.box(-0.36, 0, -0.24, 0.36, 0.44, 0.24, 0.02)); }
  });
  m.section('over the hole', 500, 1.4, () => m.light(HOT, 3, 6).box(FX - half, HIGH + 0.52, FZ + 7.66, FX + half, HIGH + 0.6, FZ + 7.74, 0));
  letters(m, '火気厳禁', 0.7, FX, HIGH + 1.25, FZ + 7.72, 0, { color: 0xffe0c0, glow: 1.5, deep: 0.04 });
  for (const [who, a, r] of [['courier', 2.1, 3.7], ['passer', 4.05, 3.7], ['cook', 5.02, 2.4]] as const) m.place(who, FX + Math.sin(a) * r, 0.07, FZ + Math.cos(a) * r, (a * 180) / Math.PI + 180);
}
