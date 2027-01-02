import type { Rect } from '../../mile/plan.ts';
import { dice } from '../../mile/tower.ts';
import type { Kit, V3 } from './kit.ts';
import { airliner, container, jetway, tetrapods } from './models.ts';

/**
 * Tsubame Airport, an island of concrete off Canalside: one runway from west to east, a road for planes beside it, a hall with piers for 17 of
 * them, a tower, hangars and tanks. All places are in meters of the map.
 */
export const ISLAND: Rect = [-4800, 2800, -2800, 4000];
export const RUNWAY = { z: 3700, x0: -4720, x1: -2880, half: 22.5 } as const;
/** The road for planes along the runway, and the one in front of the gates. */
export const TAXI = { z: 3560, half: 11.5 } as const;
/** Where a plane stands at the gate with this number: its nose looks north, at the hall. */
export const GATE = { z: 3228, first: -4280, step: 64, many: 17 } as const;
export const gateX = (n: number): number => GATE.first + n * GATE.step;
/** These gates belong to the planes that come and go. */
export const BUSY = [3, 7, 11, 14] as const;
/** The road from Canalside, over the water and up to the hall. */
export const CAUSEWAY: Rect = [-2800, 3186, -2400, 3200];
const HALL = { x0: -4360, x1: -3200, z0: 3112, z1: 3180 } as const;
const range = (n: number): number[] => Array.from({ length: n }, (_, k) => k);

/** The ground of the island: what is asphalt, and what is grass. The rest is concrete. */
export const ASPHALT: readonly Rect[] = [
  [RUNWAY.x0 - 30, RUNWAY.z - 30, RUNWAY.x1 + 30, RUNWAY.z + 30], [RUNWAY.x0, TAXI.z - TAXI.half, RUNWAY.x1, TAXI.z + TAXI.half],
  ...[RUNWAY.x0 + 12, -3960, -3500, RUNWAY.x1 - 12].map((x): Rect => [x - 12, TAXI.z + TAXI.half, x + 12, RUNWAY.z - 30]),
  [-3150, 3186, -2800, 3200], [-3150, 3086, -3136, 3186], [-4400, 3086, -3150, 3104],
];
export const GRASS: readonly Rect[] = [
  ...[[RUNWAY.x0 + 28, -3976], [-3944, -3516], [-3484, RUNWAY.x1 - 28]].map(([a, b]): Rect => [a, 3580, b, 3660]), [-4760, 3742, -2840, 3975], [-4350, 2830, -3160, 2900], [-3120, 3000, -2840, 3170],
];
export const CARPARKS: readonly Rect[] = range(4).map((k): Rect => [-4330 + k * 290, 2968, -4070 + k * 290, 3068]);
/** Where masts with floodlights stand. */
export const MASTS: readonly (readonly [x: number, z: number])[] = [...range(9).map((k) => [-4440 + k * 155, 3330] as const), ...range(5).map((k) => [-4660, 2860 + k * 110] as const), [-3000, 3260], [-2900, 2960]];

export function mast(m: Kit, x: number, z: number, high = 27): void {
  m.at(x, 0, z, 0, () => {
    m.use('steel', 0x7d8486).tube([0, 0, 0], [0, high, 0], 0.34, 8, 0.18).use('steel', 0x4a4e50).box(-2.2, high, -0.3, 2.2, high + 0.3, 0.3).solid(-0.4, 0, -0.4, 0.4, high, 0.4);
    for (const s of [-1, 1]) for (const k of range(4)) m.use('lamp', 0xffe6bc).box(-1.9 + k * 1.1, high - 0.15, s * 0.5 - 0.25, -1.1 + k * 1.1, high + 0.25, s * 0.5 + 0.25);
    m.glow([0, high, 0], 0xffe0b0, 5);
  });
}

export function hall(m: Kit): void {
  const { x0, x1, z0, z1 } = HALL, [mid, half] = [(x0 + x1) / 2, (x1 - x0) / 2];
  // Glass on both sides, seven meters of it on the street's and eleven on the planes'.
  m.use('glass', 0xffdcaa).box(x0 + 2, 0, z0 + 2, x1 - 2, 15, z1 - 2).use('concrete', 0x8a8a84).box(x0, 0, z0, x1, 0.7, z1).box(x0 + 1, 7.1, z0 + 1, x1 - 1, 8, z1 - 1);
  for (let x = x0; x < x1; x += 145) m.solid(x, 0, z0, Math.min(x1, x + 145), 20, z1);
  // A roof in waves, like wings one after the other.
  const many = 8;
  for (const k of range(many)) {
    const [a, b] = [x0 - 8 + (k / many) * (half * 2 + 16), x0 - 8 + ((k + 1) / many) * (half * 2 + 16)];
    const rib = (x: number, lift: number): V3[] => { const top = range(13).map((n): V3 => { const t = n / 12; return [x, 15 + lift + Math.sin(t * Math.PI * 0.86 + 0.2) * 7.4, z0 - 13 + t * (z1 - z0 + 20)]; }); return [...top, ...top.toReversed().map(([p, q, r]): V3 => [p, q - 0.8, r])]; };
    m.use('paint', 0xa9adab).loft(range(9).map((n) => rib(a + ((b - a) * n) / 8 - (n === 8 ? 1.5 : 0), Math.sin((n / 8) * Math.PI) * 3.4)).toReversed());
    for (const z of [z0 - 7, z1 + 3]) m.use('steel', 0xc4c7c5).tube([a + 4, 0, z], [a + 4, 17, z], 0.45, 10).solid(a + 3.4, 0, z - 0.6, a + 4.6, 17, z + 0.6);
    m.use('lamp', 0xffd6a0).box(a + 6, 14.6, z0 - 5, b - 8, 14.8, z0 - 4.6).glow([(a + b) / 2, 13.6, z0 - 4], 0xffcf96, 4).glow([(a + b) / 2, 9, z1 + 1], 0xffcf96, 4);
  }
  // Doors with canopies, and a strip of light that runs the length of the hall.
  m.use('tint', 0x2a86a8).box(x0 - 1, 15.2, z1 + 6.6, x1 + 1, 15.7, z1 + 7);
  m.use('lamp', 0x44c8ff).box(x0, 15.8, z1 + 6.5, x1, 16, z1 + 7.1).box(x0, 16.2, z0 - 13.4, x1, 16.4, z0 - 12.9);
  for (const n of range(GATE.many)) {
    const x = gateX(n);
    m.at(x - 7, 0, z1, 180, () => jetway(m, 21));
    // The number of the gate as bars of light, one for each.
    m.use('lamp', 0xffb02a).box(x - 2, 10, z1 - 1.9, x + 2, 11.6, z1 - 1.6);
  }
  // The tower where they watch it all.
  m.at(mid - 640, 0, 3140, 0, () => {
    m.use('concrete', 0x96968e).turned([[5.4, 0], [4, 8], [3.5, 46], [5, 52], [7.6, 55]], 24).use('glass', 0xbfe0e0).turned([[7, 55], [8.4, 60.4]], 24).use('paint', 0x8f9594).turned([[9.2, 60.4], [9.2, 61.2], [5, 62.2]], 24);
    m.use('rooms', 0x8e918c).turned([[6.1, 51.9], [7.5, 55]], 24, false).use('steel', 0xc4c7c5).tube([0, 62, 0], [0, 76, 0], 0.18, 7).tube([-3, 62, 1], [-3, 68, 1], 0.09, 6).tube([3, 62, -2], [3, 70, -2], 0.09, 6);
    m.glow([0, 76, 0], 0xff2a14, 4, 2).glow([0, 58, 0], 0xbfeef0, 6).solid(-4.5, 0, -4.5, 4.5, 55, 4.5).solid(-8, 52, -8, 8, 62, 8);
    m.use('rooms', 0x8a8d88).box(-16, 0, -12, 16, 7, 12).solid(-16, 0, -12, 16, 7, 12);
  });
}

export function field(m: Kit): void {
  const rnd = dice(7712);
  // Three hangars with their doors open, and a plane in one of them.
  for (const k of range(3)) m.at(-4590 + k * 92, 0, 2906, 0, () => {
    const arch = (z: number, r: number): V3[] => { const up = range(17).map((n): V3 => { const a = Math.PI * (n / 16); return [Math.cos(a) * r, 1 + Math.sin(a) * r * 0.62, z]; }); return [...up, ...up.toReversed().map(([x, y, q]): V3 => [x * 0.975, Math.max(0, y - 0.8), q])]; };
    m.use('ribbed', [0x6e7678, 0x5f6a70, 0x7a7770][k]).loft([arch(36, 41), arch(-36, 41)]);
    m.use('ribbed', 0x50585c).lid(range(17).map((n): V3 => { const a = Math.PI * (n / 16); return [Math.cos(a) * 40, 1 + Math.sin(a) * 24.8, -35.6]; }));
    for (const s of [-1, 1]) m.use('ribbed', 0x565e62).box(s * 34 - 7, 0, 35.4, s * 34 + 7, 13, 36.4).solid(s * 40.5 - 1, 0, -36, s * 40.5 + 1, 16, 36);
    m.solid(-41, 0, -36.4, 41, 24, -35).solid(-33, 17, -36, 33, 27, 36);
    for (const z of [-20, 0, 20]) for (const x of [-18, 0, 18]) m.use('lamp', 0xe6f0ff).box(x - 1.6, 20.6 - Math.abs(x) * 0.22, z - 0.3, x + 1.6, 20.9 - Math.abs(x) * 0.22, z + 0.3);
    m.glow([0, 15, 20], 0xdfeaff, 7).use('tint', [0x2a86a8, 0xb5422a, 0xb58a2a][k]).box(-16, 26.4, 36.2, 16, 27.6, 36.6);
    if (k === 1) m.at(0, 0, 3, 180, () => airliner(m));
  });
  // Tanks for fuel behind a wall, with a stair around each.
  for (const a of range(3)) for (const b of range(2)) m.at(-3080 + a * 44, 0, 2850 + b * 44, 0, () => {
    m.use('paint', 0xb4b6b0).turned([[16, 0], [16, 14], [15.6, 14.4], [0.4, 16.6]], 32).solid(-15, 0, -15, 15, 14, 15);
    for (const k of range(22)) { const t = k * 0.13, r = 16.6; m.use('steel', 0x7d8486).box(Math.cos(t) * r - 0.5, 0.3 + k * 0.63, Math.sin(t) * r - 0.5, Math.cos(t) * r + 0.5, 0.36 + k * 0.63, Math.sin(t) * r + 0.5); }
    m.glow([0, 17, 0], 0xff2a14, 1.8, 3);
  });
  m.use('concrete', 0x77776f);
  for (const [x0, z0, x1, z1] of [[-3104, 2826, -2964, 2827], [-3104, 2918, -2964, 2919], [-3104, 2826, -3103, 2919], [-2965, 2826, -2964, 2919]]) m.box(x0, 0, z0, x1, 1.6, z1).solid(x0, 0, z0, x1, 1.6, z1);
  // Freight, carts in rows, and stairs on wheels.
  for (const k of range(40)) { const x = -2990 + (k % 8) * 14, z = 3330 + Math.floor(k / 8) * 9; container(m, x, 0, z, [0x8d8f8c, 0x9aa0a2, 0x7a6a3a][k % 3], 6); if (k % 3 === 0) container(m, x, 2.6, z, 0x8a8c88, 6); m.solid(x - 3, 0, z - 1.2, x + 3, 2.6, z + 1.2); }
  for (const n of range(GATE.many)) {
    const x = gateX(n);
    for (const k of range(5)) m.use('steel', 0x6a6256).box(x + 12 + k * 3.4, 0.5, 3196, x + 14.6 + k * 3.4, 0.8, 3197.8).use('tint', [0x8a3a2a, 0x3a5a7a, 0x5a5a52][(n + k) % 3]).box(x + 12.2 + k * 3.4, 0.8, 3196.2, x + 14.4 + k * 3.4, 0.8 + rnd() * 1.3, 3197.6);
    m.use('paint', 0xb8902a).box(x + 7.4, 0.5, 3196, x + 10.6, 1.9, 3198).use('blink', 0xffa020).box(x + 8.9, 1.9, 3196.9, x + 9.2, 2.1, 3197.2);
    m.use('paint', 0xb0b4b4).box(x - 20, 0.6, 3222, x - 11, 3.4, 3224.5).solid(x - 20, 0, 3222, x - 11, 3.4, 3224.5);
  }
  for (const [x, z] of MASTS) mast(m, x, z);
  // A house for the radar, whose dish turns in render/shore.ts, and socks that show the wind.
  m.at(RADAR[0], 0, RADAR[2], 0, () => { m.use('paint', 0xb5452a).box(-5, 0, -4, 5, 4.5, 4).solid(-5, 0, -4, 5, 4.5, 4).use('steel', 0xa8acac); for (const x of [-2.4, 2.4]) for (const z of [-2.4, 2.4]) m.beam([x, 4.5, z], [x * 0.5, RADAR[1] - 1, z * 0.5], 0.24); m.box(-2, RADAR[1] - 1.1, -2, 2, RADAR[1] - 0.8, 2); });
  for (const x of [-4560, -3040]) m.at(x, 0, 3626, 0, () => { m.use('steel', 0xc8c8c4).tube([0, 0, 0], [0, 7, 0], 0.09, 7).use('paint', 0xd05a1e).loft([[0, 0.5], [1.1, 0.42], [2.2, 0.34], [3.3, 0.22]].map(([u, r]) => range(9).map((k): V3 => [0.1 + u, 6.7 - u * 0.16 + Math.sin((k / 9) * 6.283) * r, Math.cos((k / 9) * 6.283) * r]))); });
  // Blocks against the waves, in the south and the west.
  tetrapods(m, [-4790, 0, 4007], [-2810, 0, 4007], 520, 9, 88);
  tetrapods(m, [-4807, 0, 3560], [-4807, 0, 3990], 110, 9, 89);
}
export const RADAR: V3 = [-4690, 13, 3900];

/** Lines and lamps on the ground. These are drawn a little over it. */
export function markings(m: Kit): void {
  const { z, x0, x1, half } = RUNWAY, line = (a: number, b: number, c: number, d: number, y = 0.03): unknown => m.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b]);
  m.use('marking', 0xb9b9b0);
  for (const s of [-1, 1]) line(x0, z + s * (half - 1) - 0.45, x1, z + s * (half - 1) + 0.45);
  for (let x = x0 + 130; x < x1 - 130; x += 60) line(x, z - 0.45, x + 36, z + 0.45);
  for (const [end, way] of [[x0, 1], [x1, -1]] as const) {
    for (const k of range(12)) { const v = z - 19.4 + k * 3.35 + (k > 5 ? 2 : 0), [a, b] = [end + way * 6, end + way * 36]; line(Math.min(a, b), v, Math.max(a, b), v + 1.7); }
    for (const [d, n] of [[300, 3], [450, 2], [600, 1]]) for (const s of [-1, 1]) for (const k of range(n)) { const [a, b] = [end + way * d, end + way * (d + 22)], v = z + s * (9 + k * 3.2); line(Math.min(a, b), v - 1, Math.max(a, b), v + 1); }
    for (const s of [-1, 1]) { const [a, b] = [end + way * 400, end + way * 445], v = z + s * 11; line(Math.min(a, b), v - 3, Math.max(a, b), v + 3, 0.034); }
    // Two digits: 09 for those who land toward the east, 27 from the other side.
    const digit = (rows: string, v: number): void => { for (const [r, row] of rows.split('/').entries()) for (const [c, bit] of [...row].entries()) if (bit === '#') { const a = end + way * (64 - r * 3.4), b = a - way * 3.4, w = v + way * (c - 1) * 2.6; line(Math.min(a, b), w - 1.3, Math.max(a, b), w + 1.3); } };
    const [one, two] = way > 0 ? ['###/#.#/#.#/#.#/###', '###/#.#/###/..#/###'] : ['###/..#/###/#../###', '###/..#/..#/.#./.#.'];
    digit(one, z - way * 5); digit(two, z + way * 5);
  }
  m.use('marking', 0xb58a1e);
  line(x0, TAXI.z - 0.15, x1, TAXI.z + 0.15);
  for (const x of [x0 + 12, -3960, -3500, x1 - 12]) { line(x - 0.15, TAXI.z, x + 0.15, z - half); for (const k of range(4)) line(x - 11, z - 44 - k * 0.9, x + 11, z - 43.7 - k * 0.9); }
  for (const n of range(GATE.many)) { const x = gateX(n); line(x - 0.15, GATE.z - 14, x + 0.15, TAXI.z); line(x - 1.6, GATE.z - 14.2, x + 1.6, GATE.z - 13.8); }
  m.use('marking', 0x9a2a1e);
  for (const n of range(GATE.many + 1)) { const x = gateX(n) - GATE.step / 2; line(x - 0.12, 3186, x + 0.12, 3262); }
  // Lamps: white along the runway, green and red at its ends, blue along the other roads, and a row of flashes out on the water.
  for (let x = x0; x <= x1; x += 60) for (const s of [-1, 1]) m.use('lamp', 0xfff0d0).box(x - 0.15, 0, z + s * (half + 1.5) - 0.15, x + 0.15, 0.3, z + s * (half + 1.5) + 0.15).glow([x, 0.4, z + s * (half + 1.5)], 0xfff0d0, 1.5);
  for (let x = x0 + 30; x <= x1 - 30; x += 30) m.glow([x, 0.1, z], 0xfff6e6, 0.7);
  for (const k of range(16)) { const v = z - half + k * 3; m.glow([x0 - 2, 0.3, v], 0x2aff7a, 1.4).glow([x1 + 2, 0.3, v], 0xff2a14, 1.4); }
  for (let x = x0; x <= x1; x += 40) for (const s of [-1, 1]) m.glow([x, 0.3, TAXI.z + s * (TAXI.half + 1)], 0x2a5cff, 0.9);
  for (const k of range(20)) { const x = -4826 - k * 30; m.use('steel', 0xa86a2a).beam([x, -6, z - 3], [x, 0.6, z], 0.3).beam([x, -6, z + 3], [x, 0.6, z], 0.3).beam([x, 0.5, z - (k % 5 === 4 ? 12 : 4)], [x, 0.5, z + (k % 5 === 4 ? 12 : 4)], 0.24).solid(x - 0.6, -5, z - 4, x + 0.6, 1, z + 4); for (const q of range(k % 5 === 4 ? 9 : 4)) m.glow([x, 0.9, z + (q - (k % 5 === 4 ? 4 : 1.5)) * 2.7], 0xfff2d8, 1.3); }
}
/** The road over the water to Canalside, with its rails and lamps. */
export function causeway(m: Kit): void {
  const [x0, z0, x1, z1] = CAUSEWAY;
  m.use('concrete', 0x6a6a64).box(x0 - 1, -1.1, z0, x1 + 1, 0, z1).solid(x0 - 1, -1.1, z0, x1 + 1, 0, z1).use('marking', 0x232426).quad([x0 - 1, 0.02, z1 - 1], [x1 + 1, 0.02, z1 - 1], [x1 + 1, 0.02, z0 + 1], [x0 - 1, 0.02, z0 + 1]);
  for (let x = x0 + 4; x < x1; x += 8) m.use('marking', 0xa8a8a0).quad([x, 0.03, 3193.1], [x + 4, 0.03, 3193.1], [x + 4, 0.03, 3192.9], [x, 0.03, 3192.9]);
  for (let x = x0 + 20; x < x1; x += 40) { for (const z of [z0 + 2, z1 - 2]) m.use('concrete', 0x66665f).tube([x, -6, z], [x, -1.1, z], 1.1, 12); m.use('steel', 0x7d8486).tube([x, 0, z0 + 0.4], [x, 7.4, z0 + 0.4], 0.12, 7).beam([x, 7.4, z0 + 0.4], [x, 7.6, z0 + 3], 0.1).use('lamp', 0xffd9a8).box(x - 0.25, 7.4, z0 + 2.2, x + 0.25, 7.55, z0 + 3.2).glow([x, 7.3, z0 + 2.7], 0xffcf96, 2.6); }
  for (const z of [z0 + 0.2, z1 - 0.2]) { m.solid(x0, 0, z - 0.1, x1, 1.1, z + 0.1).use('steel', 0x8d9498).beam([x0, 1.05, z], [x1, 1.05, z], 0.1).beam([x0, 0.6, z], [x1, 0.6, z], 0.06); for (let x = x0; x <= x1; x += 2.5) m.beam([x, 0, z], [x, 1.05, z], 0.07); }
}
