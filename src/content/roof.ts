import { BLOCK } from './block.ts';
import { KITS } from './kits.ts';
import { box, type Box } from './shape.ts';
import type { Cast } from '../sim/people.ts';
import type { Stand } from '../sim/world.ts';

/**
 * The roof across the canal, where telepaths learn. North is -z, down to the market.
 *
 *              canal, the market below
 *   -----------------------------------------
 *   tall  |  course    >      deck       | lift
 *   house |  (-13..-3) |    (-3..21)     | house
 *   -------- a tower's wall ----------------
 */

/** How high it lies. */
export const ROOF = 14;
const R = ROOF;
const [Z0, Z1] = [64.5, 87.5];

/** Where the two long fans of the ventilation lie: climb over the first, crawl under the second. */
export const DUCTS = [[76.6, 78.1, R, R + 1.15], [72.6, 73.8, R + 1.05, R + 3.2]] as const;
/** Planters: x, z and x, z. */
export const BEDS = [[-2.5, 73.2, -1.5, 78.6], [17.7, 69.4, 18.7, 74.4], [-2.4, 84.6, -1.4, 87.1]] as const;
/** Where people sit: the middle of a low table. */
export const SEATS = [[1.6, 67.6], [6.4, 67.4]] as const;

export const ROOFTOP: readonly Box[] = [
  // The house, its street, and what is paved up here.
  box(-21.5, -3.2, Z0, 28.5, R - 0.4, Z1, 'plaster2'),
  box(-13, R - 0.4, Z0, -3, R, Z1, 'roof'),
  box(-3, R - 0.4, Z0, 21, R, 80, 'paving'),
  box(-3, R - 0.4, 80, 21, R, Z1, 'wood'),
  box(21, R - 0.4, Z0, 28.5, R, 66, 'roof'),
  // Higher parts of it on both sides, and the tower behind.
  box(-21.5, R - 0.4, Z0, -13, R + 6.5, Z1, 'plaster'), box(-21.7, R + 6.5, Z0 - 0.2, -12.8, R + 6.8, Z1 + 0.2, 'trim'),
  box(21, R - 0.4, 66, 28.5, R + 3.2, Z1, 'plaster3'), box(20.8, R + 3.2, 65.8, 28.7, R + 3.45, Z1 + 0.2, 'trim'),
  box(-13, R - 0.4, Z1, 21, R + 10, Z1 + 1, 'plaster2'),
  // Nobody falls off.
  box(-13, R, Z0, 28.5, R + 0.95, Z0 + 0.35, 'trim'), box(28.2, R, Z0 + 0.35, 28.5, R + 0.95, 66, 'trim'),
  box(-13, R + 0.95, Z0, 28.5, R + 20, Z0 + 0.3, 'trim', { hidden: true, clear: true }), box(28.2, R + 0.95, Z0, 28.5, R + 20, 66, 'trim', { hidden: true, clear: true }),
  // The course: a wall beside it, something to climb over, something to crawl under.
  box(-3.15, R, 70.5, -2.85, R + 3.2, Z1, 'plaster'),
  ...DUCTS.map(([z0, z1, y0, y1]) => box(-13, y0, z0, -3.15, y1, z1, 'metal')),
  // The deck. Its middle stays free for lessons.
  ...BEDS.map(([x0, z0, x1, z1]) => box(x0, R, z0, x1, R + 0.7, z1, 'planter')),
  box(11.4, R, 65.9, 15, R + 0.5, 67.9, 'trim'),
  ...SEATS.map(([x, z]) => box(x - 0.45, R, z - 0.45, x + 0.45, R + 0.5, z + 0.45, 'wood', { own: true })),
  box(20.25, R, 75.2, 21, R + 1.85, 77.4, 'metal', { hidden: true }),
  box(19.6, R, 67, 20.8, R + 1.2, 69, 'crate', { own: true }),
  // A stump the tower's pipes come out of.
  box(18.6, R, 85.6, 21, R + 1.3, Z1, 'metal'),
];

/** Everything that stands still, as it is drawn and lit. What comes after the block starts at z = 45. */
export const ALL: readonly Box[] = [...BLOCK, ...ROOFTOP];

/** Where one can fly up here. */
export const ROOF_AIR = { x0: -12.9, z0: Z0 + 0.4, x1: 28, z1: Z1, top: R + 20 } as const;

/** Where lessons start, and where the first one does. */
export const DECK = { x: 9, y: R, z: 86, yaw: 0 };
export const COURSE = { x: -8, y: R, z: 86, yaw: 0 };
/** What calls the lift down to the market, beside its doors. */
export const LIFT = { x: 20.5, y: R, z: 83.7 };

/** The whole systems in front, and the kits that mix on the right. */
const SPOTS = [[9, 82.3], [4.6, 84], [6, 83.3], [7.5, 82.6], [10.5, 82.6], [12, 83.3], [14.4, 83.6], [15.7, 83.6], [17, 83.6], [14.9, 86], [16.3, 86]] as const;
export const TEACHERS: readonly Stand[] = KITS.map(({ id, left, right }, i) => ({ kit: id, left, right, x: SPOTS[i][0], y: R, z: SPOTS[i][1] }));

/** Who is up here between lessons. None of them minds. */
export const ROOF_PEOPLE: readonly Cast[] = [
  { kind: 'bystander', at: [1.2, R, 69.2], yaw: 190, temper: { what: 'calm', much: 0.5 } }, { kind: 'bystander', at: [2.6, R, 68.9], yaw: 120, temper: { what: 'grief', much: 0.5 } },
  { kind: 'bystander', at: [8.2, R, 66.2], yaw: 0, temper: { what: 'longing', much: 0.5 } }, { kind: 'guard', at: [12.4, R, 72.5], yaw: 160, side: 'none' }, { kind: 'officer', at: [15.6, R, 70.6], yaw: 200, side: 'none' },
];
