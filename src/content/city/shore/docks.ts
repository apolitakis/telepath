import type { Rect } from '../../mile/plan.ts';
import { mast } from './airport.ts';
import type { Kit, V3 } from './kit.ts';
import { containerShip, quayCrane, stack, tetrapods, trolley, yardCrane } from './models.ts';

/** The East Docks: a quay with six cranes and two ships, and a yard full of containers behind it. All places are in meters of the map. */
export const YARD: Rect = [4000, 1200, 4800, 2400];
export const CRANES: readonly { z: number; color: number }[] = [1330, 1440, 1560, 1800, 1930, 2080].map((z, k) => ({ z, color: [0x9a2a22, 0x9a2a22, 0x2c5a7a, 0x2c5a7a, 0xa8742a, 0xa8742a][k] }));
export const CRANE_X = 4778;
const range = (n: number): number[] => Array.from({ length: n }, (_, k) => k);
/** The roads between the stacks, for trucks. */
export const LANES: readonly Rect[] = [[4012, 1212, 4792, 1226], [4012, 1572, 4750, 1592], [4012, 1972, 4750, 1992], [4012, 2376, 4792, 2392], [4040, 1226, 4056, 2376], [4214, 1226, 4226, 2376], [4386, 1226, 4398, 2376], [4558, 1226, 4570, 2376], [4730, 1226, 4752, 2376]];
export const MASTS: readonly (readonly [number, number])[] = range(5).flatMap((a) => range(6).map((b) => [4034 + a * 172, 1236 + b * 228] as const));

export function docks(m: Kit): void {
  for (const a of range(4)) for (const b of range(34)) {
    const z = 1246 + b * 33.2;
    if (z > 2356 || LANES.slice(0, 4).some((l) => z + 9 > l[1] && z - 9 < l[3])) continue;
    stack(m, 4136 + a * 172, z, 11, 6, a === 3 ? 3 : 4.4, a * 100 + b);
  }
  for (const [x, z] of [[4136, 1346], [4308, 1710], [4480, 2110], [4652, 1478], [4652, 2210]]) m.at(x + 20, 0, 1246 + Math.round((z - 1246) / 33.2) * 33.2, 0, () => yardCrane(m));
  for (const { z, color } of CRANES) m.at(CRANE_X, 0, z, 0, () => quayCrane(m, color));
  for (const [x, z] of MASTS) mast(m, x, z, 32);
  // Rails for the cranes, posts to tie ships to, and rubber where they touch the quay.
  for (const x of [CRANE_X - 15, CRANE_X + 15]) m.use('steel', 0x5a5650).box(x - 0.14, 0, 1215, x + 0.14, 0.05, 2385);
  for (let z = 1220; z < 2390; z += 15) { m.use('steel', 0x2a2b2a).turned([[0.34, 0], [0.26, 0.5], [0.46, 0.55], [0.4, 0.8]], 9, true, 4798.4, z).use('paint', 0x141514).box(4800, -2.6, z + 6, 4801.1, -0.4, z + 7.6); }
  m.at(4820.5, -3.2, 1500, 0, () => containerShip(m, 0x23384e, 41));
  m.at(4820.5, -3.2, 1935, 180, () => containerShip(m, 0x6a2420, 42, 0.6));
  // Where trucks drive in: a roof over eight gates, and the office.
  m.use('steel', 0x8d9498).box(4014, 6.2, 1700, 4036, 7.2, 1764);
  for (const k of range(9)) m.use('concrete', 0x77776f).box(4016, 0, 1700 + k * 7.6, 4034, 0.3, 1701.4 + k * 7.6).use('rooms', 0x8a8d88).box(4022, 0.3, 1700 + k * 7.6, 4026, 2.9, 1701.4 + k * 7.6).solid(4022, 0, 1700 + k * 7.6, 4026, 6.2, 1701.4 + k * 7.6).use('lamp', k % 3 ? 0x2aff7a : 0xff3a20).box(4013.7, 6.4, 1703 + k * 7.6, 4014, 7, 1706 + k * 7.6);
  m.solid(4014, 6.2, 1700, 4036, 7.2, 1764).use('rooms', 0x77807e).box(4014, 0, 1800, 4032, 17, 1860).use('paint', 0x6a7270).box(4013, 17, 1799, 4033, 17.8, 1861).solid(4014, 0, 1800, 4032, 17.8, 1860);
  // A wall of blocks out in the water, open in the middle, for ships to come in.
  for (const [a, b] of WALLS) {
    m.use('concrete', 0x6a6a64).box(a[0] - 4, -6, a[2], a[0] + 4, 0.8, b[2]).box(a[0] + 2.4, 0.8, a[2], a[0] + 4, 2.4, b[2]);
    for (let z = a[2]; z < b[2]; z += 150) m.solid(a[0] - 4, -6, z, a[0] + 4, 1.4, Math.min(b[2], z + 150));
    tetrapods(m, [a[0] + 9, 0, a[2]], [b[0] + 9, 0, b[2]], Math.round((b[2] - a[2]) / 2.6), 12, a[2] + 9);
  }
}
/** The wall against the sea, in two pieces, from north to south. */
export const WALLS: readonly (readonly [V3, V3])[] = [[[5060, 0, 1000], [5060, 0, 1690]], [[5060, 0, 1930], [5060, 0, 2620]]];
export const load = trolley;
