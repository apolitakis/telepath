import { box, wall, type Box, type Hole, type Skin } from './shape.ts';
import type { Shine } from './night.ts';

/**
 * The one roof high up that somebody who flies can stand on: a tower of flats in the shape of a cross. North is -z.
 *
 *                 +-------+
 *                 | lifts |            the sign stands on their house and looks south
 *          +------+       +------+
 *          | where people sit,   |
 *          | over the avenue     |  what hums, and water
 *          +------+       +------+
 *                 |  ring |            where you come down
 *                 +---|---+
 *                     |                a board over nothing, toward the crossing
 */

/** How high it lies. */
export const SKYDECK = 102.8;
const D = SKYDECK;
/** Its middle, and half the width of each arm. The slab stands out from the walls a little. */
export const SKY = { x: 20.75, z: -39.5, wide: 8.25, deep: 10.5, x0: 16.95, x1: 24.55, z0: -44.3, z1: -34.7 } as const;
const [W, E, N, S] = [SKY.x - SKY.wide, SKY.x + SKY.wide, SKY.z - SKY.deep, SKY.z + SKY.deep];
const { x0, x1, z0, z1 } = SKY;
/** The house the lifts come up in, and the board. */
export const HOUSE = { x0: 18.6, z0: -49.4, x1: 22.9, z1: -45.7, top: D + 2.9 } as const;
export const BOARD = { x0: 19.95, x1: 21.55, out: S + 2.9 } as const;
/** Where one comes down: a ring on the ground. */
export const RING = { x: 20.75, z: -35.6, r: 2.6 } as const;
/** What stands about: beds, benches along the view, a low table, and machines. */
export const SKY_BEDS = [[W + 0.35, z0 + 0.35, W + 1.15, z0 + 3.1], [W + 0.35, z1 - 2.9, W + 1.15, z1 - 0.35], [15.1, -44, 16.8, -42.3]] as const;
export const SKY_BENCHES = [[W + 1.9, -41.2], [W + 1.9, -38.3]] as const;
export const SKY_TABLE = [15.9, -39.7] as const;
export const COOLERS = [[27.25, -41.9, 1.7, 1.75, 2.3], [27.25, -39.1, 1.7, 1.4, 1.9]] as const;

const CURB = 0.42;
/** A curb around every edge, and over it glass where there is something to see. */
const edge = (way: 'x' | 'z', at: number, from: number, to: number, glass: boolean, gap?: readonly [number, number]): Box[] => {
  const holes: Hole[] = gap ? [[gap[0], gap[1], 0, 9]] : [];
  const open = (lo: number, hi: number): Hole[] => holes.map(([a, b]) => [a, b, 0, hi - lo]);
  return [
    ...wall(way, at, from, to, D, D + (glass ? CURB : 1.05), 'trim', open(D, D + (glass ? CURB : 1.05)), 0.14),
    ...(glass ? [
      ...wall(way, at, from, to, D + CURB, D + 1.02, 'glass', open(D + CURB, D + 1.02), 0.025).map((b) => ({ ...b, clear: true })),
      ...wall(way, at, from, to, D + 1.02, D + 1.08, 'metal', open(D + 1.02, D + 1.08), 0.04).map((b) => ({ ...b, clear: true })),
    ] : []),
  ];
};
const slab = (a: number, b: number, c: number, d: number, skin: Skin): Box => box(a, D - 0.3, b, c, D, d, skin);
const T = 0.14;

export const SKY_BOXES: readonly Box[] = [
  slab(x0, N, x1, z0, 'roof'), slab(x0, z0, x1, S, 'paving'), slab(W, z0, x0, z1, 'wood'), slab(x1, z0, E, z1, 'roof'),
  // Around the edge, arm by arm.
  ...edge('x', N + T, x0, x1, false), ...edge('z', x0 + T, N + 2 * T, z0, false), ...edge('z', x1 - T, N + 2 * T, z0, false),
  ...edge('x', z0 + T, W, x0 + 2 * T, true), ...edge('z', W + T, z0 + 2 * T, z1 - 2 * T, true), ...edge('x', z1 - T, W, x0 + 2 * T, true),
  ...edge('x', z0 + T, x1 - 2 * T, E, true), ...edge('z', E - T, z0 + 2 * T, z1 - 2 * T, true), ...edge('x', z1 - T, x1 - 2 * T, E, true),
  ...edge('z', x0 + T, z1, S - 2 * T, true), ...edge('z', x1 - T, z1, S - 2 * T, true), ...edge('x', S - T, x0, x1, true, [BOARD.x0, BOARD.x1]),
  // The board.
  box(BOARD.x0, D - 0.1, S, BOARD.x1, D, BOARD.out, 'wood'),
  // The house of the lifts, with a lid that stands out.
  box(HOUSE.x0, D, HOUSE.z0, HOUSE.x1, HOUSE.top, HOUSE.z1, 'plaster3'), box(HOUSE.x0 - 0.18, HOUSE.top, HOUSE.z0 - 0.1, HOUSE.x1 + 0.18, HOUSE.top + 0.2, HOUSE.z1 + 0.5, 'trim'),
  ...SKY_BEDS.map(([a, b, c, d]) => box(a, D, b, c, D + 0.55, d, 'planter')),
  ...SKY_BENCHES.map(([x, z]) => box(x - 0.3, D, z - 0.9, x + 0.3, D + 0.45, z + 0.9, 'wood', { own: true })),
  box(SKY_TABLE[0] - 0.42, D, SKY_TABLE[1] - 0.42, SKY_TABLE[0] + 0.42, D + 0.5, SKY_TABLE[1] + 0.42, 'wood', { own: true }),
  ...COOLERS.map(([x, z, w, h, d]) => box(x - w / 2, D, z - d / 2, x + w / 2, D + h, z + d / 2, 'metal')),
];

/** Things from files that one can bump into. */
export const SKY_STOOD = [
  { file: 'vending', x: 25.35, y: D, z: z0 + 0.3, turn: 0 }, { file: 'tank', x: 27.6, y: D, z: -35.75, turn: 40 }, { file: 'tree', x: 15.9, y: D + 0.5, z: -43.15, turn: 70 },
  { file: 'bin', x: 24.2, y: D, z: -43.6, turn: 0 }, { file: 'tub', x: 23.5, y: D, z: -45.2, turn: 0 }, { file: 'bicycle', x: 23.75, y: D, z: -47.4, turn: 4 }, { file: 'gas', x: HOUSE.x0, y: D, z: -47.8, turn: -90 },
] as const;

const lamp = (x: number, y: number, z: number, color: number, power: number, w = 0.5, d = 0.5): Shine => ({ at: [x, y, z], size: [w, d], way: 'down', color, power, kind: 'lamp', own: true });
/** Two poles, and where the cords between them, the sign and the house hang. */
export const POLES = [[W + 0.75, z0 + 0.7], [W + 0.75, z1 - 0.7], [x1 - 0.4, z1 + 0.5], [x0 + 0.4, z1 + 0.5]] as const;
export const FRONT = [['WAKE', D - 4.4, 7.4], ['UP', D - 10, 3.9]] as const;
export const FRONT_Z = S + 1.15;
export const SKY_SHINES: readonly Shine[] = [
  // Over the edge of the lid, so that it also lights the ring. Flying in, you see it behind where you land.
  { at: [SKY.x, D + 5.1, HOUSE.z1 + 0.1], size: [7.8, 1.9], way: 0, color: 0xff3a1c, power: 3.6, both: true, kind: 'tubes', says: 'WAKE UP', wall: 0 },
  // From the street the roof's edge hides that one, so the same words hang down the front, as high as a house.
  ...FRONT.map(([says, y, wide]): Shine => ({ at: [SKY.x, y, FRONT_Z], size: [wide, 4.7], way: 0, color: 0xff3a1c, power: 3.2, both: true, kind: 'tubes', says, wall: 0 })),
  lamp(20.75, D + 2.75, HOUSE.z1 + 0.28, 0xffd9a8, 62, 1.2, 0.3),
  // Bulbs on cords.
  ...[[14.6, -42.2], [14.6, -36.8], [18.6, -40.2], [22.6, -38.6], [17.9, -32.4], [23.4, -32.2]].map(([x, z]) => lamp(x, D + 2.55, z, 0xffb469, 34)),
  // The drinks, and the cool side where the machines are.
  { at: [25.35, D + 1.1, z0 + 1.08], size: [0.8, 1.1], way: 0, color: 0xbfe0ff, power: 1.3, kind: 'lamp', own: true },
  lamp(27.3, D + 3.4, -37.3, 0x9fd0ff, 46, 0.4, 0.4),
  // Light in the ground around the ring.
  { at: [RING.x, D + 0.05, RING.z], size: [0.1, 0.1], way: 0, color: 0x7fd8ff, power: 0.01, kind: 'lamp', own: true },
];
export const SKY_VENTS = [[27.25, D + 1.8, -41.9, 0.8, 3.2, 0.45], [19.4, D + 3.1, -48.2, 0.7, 2.6, 0.4]] as const;
/** Somebody comes up here after work. */
export const SKY_GUEST = { at: [15.75, D, -37.9], yaw: 75 } as const;
