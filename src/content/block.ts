import { box, rim, stairs, wall, type Box, type DoorDef } from './shape.ts';

/**
 * The city block, about 60 meters across. North is -z.
 *
 *            back alley
 *   shutters | west  |   office    | east  | workshop
 *   passage  | alley |  2 floors   | alley |  roof 5.6
 *   noodle   |-------------------------------|
 *   bar      |            plaza              |
 *   terrace  |                               | garden
 *            ~~~~~~~~~~~~ sea ~~~~~~~~~~~~~~~
 */

/** Floor of the office's upper level and its roof. */
export const UP = 4.2;
export const OFFICE_ROOF = 8.4;

const ground: Box[] = [
  box(-30, -0.5, -8, 30, 0, 23, 'paving'),
  box(-30, -0.5, -30, 30, 0, -8, 'road'),
  // The sea wall. Beyond it there is only water.
  box(-30, 0, 22.6, 30, 1.05, 23, 'trim'),
  ...[-24, -16, -8, 0, 8, 16, 24].map((x) => box(x - 0.35, 1.05, 22.5, x + 0.35, 1.5, 23.1, 'trim')),
  // Nobody leaves the block.
  box(-30, 1.05, 22.9, 30, 20, 23.4, 'trim', { hidden: true, clear: true }),
];

/** Tall fronts on three sides. */
const edges: Box[] = [
  box(-34, 0, -34, -30, 17, 2, 'plaster2'),
  box(-34, 0, 2, -30, 11, 23.4, 'plaster'),
  box(-30, 0, -34, -6, 14, -30, 'plaster3'),
  box(-6, 0, -34, 12, 21, -30, 'plaster'),
  box(12, 0, -34, 34, 16, -30, 'plaster2'),
  box(30, 0, -30, 34, 13, -4, 'plaster'),
  box(30, 0, -4, 34, 19, 23.4, 'plaster3'),
];

const NX0 = -28;
const NX1 = -14;
const NOODLE_ROOF = 4.4;
/** Where people eat: x and z of two corners. */
export const TABLES = [[-18.4, -6.6, -16.6, -5.6], [-18.4, 6.6, -16.6, 7.6], [-17.4, 2.4, -16, 3.8]] as const;
const noodle: Box[] = [
  box(NX0, 0, -8, NX1, 0.02, 10, 'floor'),
  // Wide open to the plaza, with the counter's stools in the sun.
  ...wall('z', NX1 - 0.15, -8, 10, 0, 4.1, 'plaster', [[-4, 0.6, 0, 3], [1.4, 6, 0.95, 3]]),
  ...wall('z', NX0 + 0.15, -8, 10, 0, 4.1, 'plaster'),
  // The staff door, into the passage.
  ...wall('x', -7.85, NX0 + 0.3, NX1 - 0.3, 0, 4.1, 'plaster', [[-26, -24.8, 0, 2.2]]),
  ...wall('x', 9.85, NX0 + 0.3, NX1 - 0.3, 0, 4.1, 'plaster', [[-20, -18.8, 0, 2.2], [-24.5, -22, 1.2, 2.6, 'glass']]),
  box(NX0, 4.1, -8, NX1, NOODLE_ROOF, 10, 'roof'),
  // The kitchen behind the counter.
  ...wall('z', -22, -7.7, 9.7, 0, 4.1, 'tile', [[-7.2, -6, 0, 2.2], [-3, 4, 1.05, 2.5], [8, 9.2, 0, 2.2]], 0.12),
  box(-21.88, 0, -3.2, -20.9, 1.02, 4.2, 'counter'),
  box(-26.6, 0, -4, -25.6, 0.92, 5, 'metal', { own: true }),
  box(-27.7, 0, -4, -27, 1.9, 1, 'metal', { own: true }),
  box(-25.5, 0, 7, -23, 2, 7.7, 'wood', { own: true }),
  ...[-2.5, -1, 0.5, 2, 3.5].map((z) => box(-20.45, 0, z - 0.2, -20.05, 0.62, z + 0.2, 'metal', { own: true })),
  ...TABLES.map(([x0, z0, x1, z1]) => box(x0, 0, z0, x1, 0.74, z1, 'wood', { own: true })),
  // Along the walls where people eat: the ticket machine, the fridge, the comics, a fire extinguisher.
  box(-14.69, 0, -5.21, -14.3, 1.62, -4.59, 'metal', { own: true }),
  box(-18.66, 0, 9.1, -18.04, 1.88, 9.7, 'metal', { own: true }),
  box(-17.77, 0, 9.44, -16.84, 1.28, 9.7, 'wood', { own: true }),
  box(-16.66, 0, 9.47, -16.44, 0.5, 9.7, 'metal', { own: true }),
  // Awning over the opening. Strong enough to stand on.
  box(-14, 3.05, -5, -12.1, 3.2, 7, 'cloth', { hidden: true }),
  ...rim(NX0, -8, NX1, 10, NOODLE_ROOF, 0.55, 'trim', { n: [[-24.6, -23.4, 0, 0.55]], e: [[-3, 2, 0, 0.55]], s: [[-19, -16, 0, 0.55]] }),
  box(-26, NOODLE_ROOF, -5, -23.4, 5.7, -2.6, 'metal', { own: true }),
  box(-19.6, NOODLE_ROOF, 4, -18.2, 5.3, 5.4, 'metal', { own: true }),
];

/** South of the noodle bar: a raised terrace, and the easy climb to its roof. */
const terrace: Box[] = [
  box(-28, 0, 10.2, -15.4, 1.2, 22.6, 'paving'),
  ...stairs(-15.4, 13, -13.6, 17, 0, 1.2, '-x', 'trim'),
  box(-18.6, 1.2, 10.3, -17, 2.9, 11.9, 'crate', { own: true }),
  box(-16.9, 1.2, 10.3, -15.7, 2.1, 11.6, 'crate', { own: true }),
  ...[[-24, 14.5], [-20.5, 18], [-25, 19.5]].map(([x, z]) => box(x - 0.6, 1.2, z - 0.6, x + 0.6, 1.94, z + 0.6, 'wood', { own: true })),
  box(-27.9, 1.2, 12, -27, 1.8, 21, 'planter'),
  box(-27.95, 1.8, 11.9, -26.9, 2.7, 21.1, 'leaf', { soft: true }),
];

/** Closed shops with a flat roof, between the passage and the back alley. */
const SHUT_ROOF = 5.2;
const shutters: Box[] = [
  box(-30, 0, -26, -14, SHUT_ROOF, -11, 'plaster3'),
  ...rim(-30, -26, -14, -11, SHUT_ROOF, 0.6, 'trim', { s: [[-24.6, -23.4, 0, 0.6]], e: [[-19, -17.6, 0, 0.6]] }),
  box(-22, SHUT_ROOF, -23, -18.5, 7.4, -20, 'metal', { own: true }),
  box(-27.5, SHUT_ROOF, -16.5, -25.5, 6.5, -14, 'metal', { own: true }),
  // A pipe bridge over the passage, and one over the west alley to the office windows.
  box(-24.4, 4.6, -11, -23.6, 4.95, -8, 'pipe'),
  box(-14, 5, -18.7, -8, 5.3, -17.9, 'pipe'),
  // A closed end to the passage.
  box(-30, 0, -11, -28, 4.2, -8, 'plaster2'),
];

const OX0 = -8;
const OX1 = 14;
const OZ0 = -26;
const OZ1 = -8;
/** Screens of felt between the desks upstairs, along z. */
export const SCREENS: readonly (readonly [x: number, z: number])[] = [[-4.3, -12.2], [-0.5, -12.6]];
const office: Box[] = [
  box(OX0, 0, OZ0, OX1, 0.02, OZ1, 'floor'),
  // Ground floor, outside walls.
  ...wall('x', OZ1 - 0.15, OX0, OX1, 0, 3.9, 'plaster2', [[-6.6, -3.4, 0.9, 2.9, 'glass'], [1.8, 4.2, 0, 2.6], [6.6, 11.6, 0.9, 2.9, 'glass']]),
  ...wall('x', OZ0 + 0.15, OX0, OX1, 0, 3.9, 'plaster2', [[-5.6, -4.4, 0, 2.2]]),
  ...wall('z', OX0 + 0.15, OZ0 + 0.3, OZ1 - 0.3, 0, 3.9, 'plaster2'),
  ...wall('z', OX1 - 0.15, OZ0 + 0.3, OZ1 - 0.3, 0, 3.9, 'plaster2', [[-24.4, -23.2, 0, 1.05]]),
  // Lobby to the south. Behind it: break room, stair hall, archive.
  ...wall('x', -16, OX0 + 0.3, OX1 - 0.3, 0, 3.9, 'plaster', [[-4.6, -3.4, 0, 2.2], [1.2, 3.2, 0, 2.5], [9, 10.2, 0, 2.2]], 0.12),
  ...wall('z', -1, OZ0 + 0.3, -16.12, 0, 3.9, 'plaster', [[-24.6, -23.4, 0, 2.2]], 0.12),
  ...wall('z', 6, OZ0 + 0.3, -16.12, 0, 3.9, 'plaster', [], 0.12),
  // Guard post in the lobby.
  box(-1.6, 0, -13.4, -0.8, 1.1, -10.4, 'counter', { own: true }),
  box(-0.8, 0, -11.2, 0.6, 1.1, -10.4, 'counter', { own: true }),
  box(6.4, 0, -14.6, 8.8, 0.45, -13.6, 'wood', { own: true }),
  box(9.6, 0, -14.6, 12, 0.45, -13.6, 'wood', { own: true }),
  box(12.6, 0, -11, 13.5, 0.6, -9, 'planter'),
  box(12.5, 0.6, -11.1, 13.6, 2.1, -8.9, 'leaf', { soft: true }),
  ...[[-5.4, -14.4], [5, -14.6]].map(([x, z]) => box(x - 0.3, 0, z - 0.3, x + 0.3, 3.9, z + 0.3, 'trim')),
  // Break room.
  box(-6.8, 0, -20.6, -5, 0.74, -19.4, 'wood', { own: true }),
  box(-7.6, 0, -24, -7, 0.92, -17, 'counter', { own: true }),
  // Archive: shelves, and a duct that climbs to the floor above.
  ...[-23.2, -20.8].map((z) => box(8, 0, z - 0.25, 12, 2.2, z + 0.25, 'metal', { own: true })),
  box(11.6, 0, -19, 12.8, 1.4, -17.6, 'crate', { own: true }), box(12.8, 0, -19, 13.6, 2.5, -17.5, 'metal'),
  // Stairs up, in two flights.
  ...stairs(-0.7, -23.6, 1.2, -18, 0, 2.2, '-z', 'wood'),
  box(-0.7, 1.8, -25.7, 5.7, 2.2, -23.6, 'wood'),
  ...stairs(3.6, -23.6, 5.7, -17.4, 2.2, UP, '+z', 'wood'),
  // The floor between, open over the stairs and over the duct.
  box(OX0, 3.9, -17.4, OX1, UP, OZ1, 'floor'),
  box(OX0, 3.9, OZ0, -0.88, UP, -17.4, 'floor'),
  box(5.88, 3.9, OZ0, 12, UP, -17.4, 'floor'),
  box(12, 3.9, OZ0, OX1, UP, -19.2, 'floor'),
  box(1.2, 3.9, -18.4, 3.6, UP, -17.4, 'floor'),
  ...wall('x', -17.46, -0.9, 3.4, UP, UP + 1, 'trim', [], 0.06),
  ...wall('z', -0.94, -25.7, -17.4, UP, UP + 1, 'trim', [], 0.06),
  ...wall('z', 5.94, -25.7, -17.4, UP, UP + 1, 'trim', [], 0.06),
  // Upper floor, outside walls.
  ...wall('x', OZ1 - 0.15, OX0, OX1, UP, 8.1, 'plaster2', [[-6.8, -1, 0.9, 2.9, 'glass'], [0.4, 3.4, 0.9, 2.9, 'glass'], [10, 11.4, 0, 2.2]]),
  ...wall('x', OZ0 + 0.15, OX0, OX1, UP, 8.1, 'plaster2', [[7, 11, 1, 2.6, 'glass']]),
  ...wall('z', OX0 + 0.15, OZ0 + 0.3, OZ1 - 0.3, UP, 8.1, 'plaster2', [[-19, -17.6, 0.9, 2.5]]),
  ...wall('z', OX1 - 0.15, OZ0 + 0.3, OZ1 - 0.3, UP, 8.1, 'plaster2', [[-21.6, -20.4, 0, 2.2]]),
  // The locked room, with the door inside and a balcony door outside. The duct comes up beside it.
  ...wall('z', 6.6, -16.4, OZ1 - 0.3, UP, 8.1, 'plaster', [[-13.4, -12.2, 0, 2.2]], 0.12),
  ...wall('x', -16.5, 6.48, OX1 - 0.3, UP, 8.1, 'plaster', [[12.2, 13.2, 0, 1.05]], 0.12),
  box(9.6, UP, -13.2, 10.8, UP + 0.95, -12, 'prize', { own: true }),
  box(7.2, UP, -8.9, 9.2, UP + 1.9, -8.4, 'metal', { own: true }),
  box(12.9, UP, -15.6, 13.6, UP + 1.6, -13, 'metal', { own: true }),
  // Shelves and machines upstairs, and the table below where memories come in.
  box(-6.85, UP, -25.66, -1.85, UP + 2.2, -25.03, 'metal', { own: true }), box(7.2, UP, -17.2, 11, UP + 2.05, -16.6, 'metal', { own: true }), box(6.4, 0, -20.2, 7.8, 1, -18.4, 'wood', { own: true }),
  // Desks upstairs.
  ...[[-6, -13], [-6, -22], [-2.6, -11.4], [1.6, -13.4]].map(([x, z]) => box(x - 0.8, UP, z - 0.45, x + 0.8, UP + 0.76, z + 0.45, 'wood', { own: true })),
  box(3.4, UP, -9.6, 5.6, UP + 1.2, -9.1, 'planter'),
  // Screens of felt between the desks.
  ...SCREENS.map(([x, z]) => box(x - 0.04, UP, z - 1, x + 0.04, UP + 1.4, z + 1, 'trim', { own: true })),
  // Roof, with a skylight over the locked room.
  box(OX0, 8.1, OZ0, 8.8, OFFICE_ROOF, OZ1, 'roof'),
  box(8.8, 8.1, OZ0, 11.6, OFFICE_ROOF, -14.2, 'roof'),
  box(8.8, 8.1, -11, 11.6, OFFICE_ROOF, OZ1, 'roof'),
  box(11.6, 8.1, OZ0, OX1, OFFICE_ROOF, OZ1, 'roof'),
  ...rim(OX0, OZ0, OX1, OZ1, OFFICE_ROOF, 0.6, 'trim', { w: [[-19.4, -17.2, 0, 0.6]], e: [[-17.8, -16.2, 0, 0.6]] }),
  box(8.6, OFFICE_ROOF, -14.4, 8.8, 8.75, -10.8, 'trim'), box(11.6, OFFICE_ROOF, -14.4, 11.8, 8.75, -10.8, 'trim'),
  box(8.8, OFFICE_ROOF, -14.4, 11.6, 8.75, -14.2, 'trim'), box(8.8, OFFICE_ROOF, -11, 11.6, 8.75, -10.8, 'trim'),
  box(-4, OFFICE_ROOF, -22, -0.5, 10.4, -18.5, 'metal', { own: true }),
  box(3, OFFICE_ROOF, -24, 5, 9.6, -21, 'metal', { own: true }),
  // Balcony over the front door side.
  box(8.6, 3.9, -8, 12.8, UP, -6.2, 'trim'),
  box(8.6, UP, -6.3, 12.8, UP + 0.95, -6.2, 'metal', { clear: true }), box(8.6, UP, -8, 8.7, UP + 0.95, -6.3, 'metal', { clear: true }),
  box(12.7, UP, -8, 12.8, UP + 0.95, -6.3, 'metal', { clear: true }),
  // Ledges up the west wall, from the pipe bridge to the roof.
  box(-8.5, 6.6, -17.3, -8, 6.85, -15.6, 'trim'),
];

const SHOP_ROOF = 5.6;
const workshop: Box[] = [
  box(18, 0, -26, 30, SHOP_ROOF, 6, 'plaster3'),
  ...rim(18, -26, 30, 6, SHOP_ROOF, 0.6, 'trim', { w: [[-17.8, -16.2, 0, 0.6]], s: [[18.3, 20.7, 0, 0.6]] }),
  // Outside stairs to its roof, from the plaza.
  ...stairs(20.4, 6, 29, 8.4, 0, SHOP_ROOF, '-x', 'trim'),
  box(18, 5.2, 6, 20.4, SHOP_ROOF, 8.4, 'trim'),
  box(18, SHOP_ROOF, 8.3, 20.4, 6.6, 8.4, 'metal', { clear: true }), box(18, SHOP_ROOF, 6, 18.1, 6.6, 8.3, 'metal', { clear: true }),
  box(18.2, 0, 6.2, 18.7, 5.2, 6.7, 'trim'), box(18.2, 0, 7.7, 18.7, 5.2, 8.2, 'trim'),
  // Steps up to a plank across the east alley, onto the office roof.
  box(18.4, SHOP_ROOF, -18.4, 21.6, 7, -15.6, 'metal'),
  box(18.2, 7, -18, 20, 8.1, -16, 'metal'),
  box(14, 8.15, -17.5, 18.2, 8.35, -16.5, 'wood'),
  // A lower pipe to the side door upstairs.
  box(14, 3.95, -21.7, 18, UP, -20.3, 'pipe'),
  box(24, SHOP_ROOF, -8, 28, 7.7, -3, 'metal', { own: true }),
  box(22, SHOP_ROOF, -24, 27, 8.6, -20, 'metal', { own: true }),
  box(23.5, SHOP_ROOF, 1.4, 25.1, 6.7, 3, 'crate', { own: true }),
];

/** The top of the roof over the row of shops that closes the garden off from the plaza. */
export const ROW_ROOF = 3.5;

const garden: Box[] = [
  box(18, ROW_ROOF - 0.14, 6, 19.25, ROW_ROOF, 19.1, 'roof'),
  box(19, 0, 11, 29.6, 0.55, 21.6, 'planter'),
  box(19.6, 0.55, 11.6, 22.4, 1.5, 15, 'leaf', { soft: true }),
  box(26.4, 0.55, 17.4, 29.4, 1.7, 21.4, 'leaf', { soft: true }),
  // The largest rock in the raked gravel. The tree stands in STANDS.
  box(20.05, 0.55, 19.05, 20.85, 1.15, 19.75, 'metal', { hidden: true, clear: true }),
  box(20.6, 4.4, 12, 28.8, 7.4, 20.2, 'leaf', { soft: true }),
];

/** Where the market stands, for whatever a look hangs over it. */
export const STALLS = [
  [-7.5, 3, 'z', 'cloth'], [-7.5, 8.4, 'z', 'cloth2'], [-3.6, 16.6, 'x', 'cloth'],
  [9.6, 3.4, 'z', 'cloth2'], [9.6, 9, 'z', 'cloth'], [3.4, 17.6, 'x', 'cloth2'],
] as const;

/** Market stalls and what stands between them. Awnings and the tall thing in the fountain are hidden here, and each look draws its own. */
function stall(x: number, z: number, way: 'x' | 'z', cloth: 'cloth' | 'cloth2'): Box[] {
  const [w, d] = way === 'x' ? [1.7, 0.95] : [0.95, 1.7];
  return [
    box(x - w, 0, z - d * 0.55, x + w, 0.92, z + d * 0.55, 'crate'),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => box(x + i * w - 0.05, 0, z + j * d - 0.05, x + i * w + 0.05, 2.5, z + j * d + 0.05, 'wood')),
    box(x - w - 0.35, 2.5, z - d - 0.35, x + w + 0.35, 2.62, z + d + 0.35, cloth, { hidden: true }),
  ];
}
const plaza: Box[] = [
  ...STALLS.flatMap(([x, z, way, cloth]) => stall(x, z, way, cloth)),
  // The old fountain, dry now, around something tall.
  box(-1.4, 0, 5, 4.4, 0.5, 5.5, 'trim'), box(-1.4, 0, 10.3, 4.4, 0.5, 10.8, 'trim'),
  box(-1.4, 0, 5.5, -0.9, 0.5, 10.3, 'trim'), box(3.9, 0, 5.5, 4.4, 0.5, 10.3, 'trim'),
  box(-0.9, 0, 5.5, 3.9, 0.12, 10.3, 'tile'),
  box(0.6, 0.12, 7, 2.4, 1.3, 8.8, 'trim'),
  box(0.9, 1.3, 7.3, 2.1, 6.2, 8.5, 'sign', { hidden: true }),
  // Benches and planters to hide behind.
  box(-12.6, 0, 11.6, -10, 0.85, 12.8, 'planter'), box(-12.7, 0.85, 11.5, -9.9, 1.7, 12.9, 'leaf', { soft: true }),
  box(13, 0, 13.4, 15.8, 0.85, 14.6, 'planter'), box(12.9, 0.85, 13.3, 15.9, 1.7, 14.7, 'leaf', { soft: true }),
  box(-4.6, 0, -4.4, -2, 0.95, -3.4, 'planter'), box(6.6, 0, -4.4, 9.2, 0.95, -3.4, 'planter'),
  box(-4.7, 0.95, -4.5, -1.9, 1.5, -3.3, 'leaf', { soft: true }), box(6.5, 0.95, -4.5, 9.3, 1.5, -3.3, 'leaf', { soft: true }),
  box(-11, 0, 20.4, -8.6, 0.45, 21, 'wood'), box(6, 0, 20.4, 8.4, 0.45, 21, 'wood'),
];

const alleys: Box[] = [
  // Drinks machines, and gas bottles for the kitchens.
  box(17.35, 0, 8.15, 18, 1.75, 9.15, 'metal', { hidden: true }), box(17.2, 0, 9.2, 18, 1.75, 10.1, 'metal', { hidden: true }), box(-14, 0, 12.15, -13.4, 1.75, 13.05, 'metal', { hidden: true }),
  // Full recycling boxes beside them, and machines that sell toys in capsules.
  box(17.6, 0, 10.3, 18, 0.9, 10.98, 'metal', { hidden: true }), box(-14, 0, 11.28, -13.6, 0.9, 11.96, 'metal', { hidden: true }),
  box(17.66, 0, 11.16, 18, 1.35, 12.12, 'metal', { hidden: true }), box(-14, 0, 6.62, -13.66, 1.35, 7.58, 'metal', { hidden: true }),
  box(-13.98, 0, -17.4, -13.65, 1.25, -16.6, 'metal'), box(17.65, 0, -19.8, 17.98, 1.25, -19, 'metal'),
  box(-13.7, 0, -25, -12.4, 1.2, -22.6, 'crate', { own: true }), box(-13.7, 0, -22.4, -12.6, 2.1, -21.2, 'crate', { own: true }),
  box(-9.4, 0, -13, -8.2, 1.3, -11.4, 'metal', { own: true }),
  box(16.7, 0, -13.4, 17.9, 1.2, -11, 'crate', { own: true }), box(14.2, 0, -25.8, 15.6, 1.1, -25, 'crate', { own: true }),
  // Drinks at the back, where it's darkest.
  box(-7.6, 0, -30, -6.6, 1.75, -29.25, 'metal', { hidden: true }),
  // Crates under the duct's outside end.
  box(-1, 0, -29.8, 2.4, 1.4, -28.6, 'metal', { own: true }),
];

/** Iron posts that keep cars off the pavement. */
export const BOLLARDS = [[0.9, -5], [5.1, -5], [12.4, -5], [-7, -5]] as const;
/** Where people leave their scooters, by the water: x, z and how they are turned. */
export const SCOOTERS = [[-6.7, 21.1, 172], [-5.8, 21, 180], [-4.95, 21.15, 169], [9.6, 21, 186]] as const;
/** The one yellow taxi, side on. */
export const TAXI = [14.4, 20.9] as const;
/** The desks upstairs: x, z and how they are turned. */
export const DESKS = [[-6, -13, 0], [-6, -22, 180], [-2.6, -11.4, 180], [1.6, -13.4, 0]] as const;
/** The chair at each: x and z from the middle of the desk, and how it is turned. */
export const CHAIRS = [[-0.2, 0.72, 165], [-0.1, 0.8, 215], [-0.15, 0.7, 184], [-0.25, 0.85, 140]] as const;
/** What else a city puts on its sidewalks, in its offices and on its roofs: file, x, z, how it is turned, and how high its floor is. */
export const STANDS: readonly (readonly [file: string, x: number, z: number, turn: number, y?: number])[] = [
  // In front of the office: a last phone box, post, a planter, and a van that is only here for a minute.
  ['booth', -7.35, -7.35, 0], ['postbox', 5.3, -7.72, 0], ['tub', 0.95, -7.6, 0], ['hydrant', -11.2, -6.6, 20], ['van', 12.6, -2.7, 93],
  // Somebody is remembering the road, round the steam.
  ['barrier', 13, 2.35, 4], ['cone', 11.5, 0.2, 31], ['cone', 14, 0.2, -12], ['steamstack', 12.3, 1.2, 180],
  // What is good today at the noodle bar, papers, a stone man at the corner that everybody cuts, cans, a drum of cable. It's the second of January.
  ['menuboard', -12.9, 1.15, -78], ['newsboxes', 17.74, 14.25, 90], ['jizo', 17.72, -8.7, 90], ['ashcans', -13.45, -15.7, -90], ['reel', 9.4, -28.9, 180], ['kadomatsu', 1.52, -7.62, 0], ['kadomatsu', 4.48, -7.62, 0],
  // The Memory Bank: machines that take and give memories, somewhere to wait, fish to look at.
  ['teller', -7.26, -13.1, -90], ['teller', -7.26, -12.12, -90], ['teller', -7.26, -11.14, -90], ['fishtank', 13.68, -12.55, -90], ['umbrellarack', 5, -8.55, 0], ['plant-tall', -7.2, -8.85, 0], ['plant-tall', 13.15, -15.4, 90],
  // Its break room, and the archive behind the other door.
  ['fridge', -7.34, -24.36, -90], ['watercooler', -1.37, -17.1, 90], ['lockers', -3.4, -25.66, 0], ['lockers', -1.9, -25.66, 0], ['mangashelf', -1.125, -18.6, -90], ['extinguisher', -2.9, -16.125, 180], ['bench', -1.4, -21.1, -90], ['canbin', -6.4, -25.68, 0], ['jarcart', 6.75, -17.1, 74],
  // Upstairs: two chairs where memories are taken, what an office needs, and what has left people already.
  ['recliner', -2.35, -19.3, 90, UP], ['recliner', -2.35, -22.9, 90, UP], ['jarcart', -1.75, -21.15, 84, UP], ['whiteboard', 6.1, -15.1, 90, UP], ['copier', -7.3, -15.5, -90, UP], ['watercooler', -7.42, -10.2, -90, UP], ['plant-tall', -7.2, -25.1, 20, UP], ['plant-low', 6.05, -8.75, 0, UP], ['plant-tall', 13.2, -25.1, 50, UP],
  // Where they sit afterwards, until somebody tells them which train is theirs.
  ['massage', 8, -22.6, 180, UP], ['massage', 9.6, -22.6, 180, UP], ['vending', 13.68, -23.6, -90, UP], ['records', 11.9, -25.68, 0, UP], ['plant-low', 6.3, -25.3, 70, UP],
  // On the roofs: somebody's quiet, somebody's pigeons, the cook's herbs and the cook's aprons.
  ['quiettent', 9.6, -20.6, 0, OFFICE_ROOF], ['mast', -6.5, -9.9, 0, OFFICE_ROOF], ['beertable', 5.4, -10.4, 12, OFFICE_ROOF], ['pigeonloft', 20.6, -8.6, 90, SHOP_ROOF], ['roofgarden', 29.05, -1, 90, SHOP_ROOF], ['roofgarden', -26.9, 3.2, -90, NOODLE_ROOF], ['laundry', -16.7, -25.1, 180, SHUT_ROOF],
  // Papers beside the machines, bicycles along the garden, and one that nobody will fetch.
  ['newsrack', 17.95, 12.72, -90], ['bicycle', 17.85, 16.6, -86], ['bicycle', 17.95, 17.25, -93], ['bicycle', 17.8, 17.9, -88], ['wreck', 17.95, 18.6, -97],
  // The garden: a tree older than the plaza, wishes, water, and gravel that a robot rakes.
  ['oldtree', 24.6, 16, 0, 0.55], ['wishes', 27, 12.35, 0, 0.55], ['basin', 28.2, 15.1, 0, 0.55], ['toro', 23.1, 11.9, 0, 0.55], ['toro', 23.5, 20.6, 0, 0.55], ['bench', 25.2, 19, -90, 0.55],
  // The terrace has a bar beside the kitchen's window, and a band that plays for three tables.
  ['roofbar', -26.25, 10.62, 0, 1.2], ['drumkit', -18.4, 20.9, 180, 1.2], ['amps', -18.5, 22.05, 180, 1.2], ['busker', -16.5, 20.1, 180, 1.2], ['kadomatsu', -15.85, 12.5, 0, 1.2], ['kadomatsu', -15.85, 17.5, 0, 1.2],
  // Behind the Memory Bank: what it sells in front, somebody offers here, and nobody is there. Jars on the way to the back door, a stall that comes back tomorrow.
  ['pallet', -2.7, -26.75, 90], ['fortune', 4.5, -29.15, 180], ['crepes', -9.3, -29.45, 180], ['scooter', 15.3, -28.9, 160],
  // In the kitchen: what the cooks keep away from the stove.
  ['beerfridge', -22.13, 5.3, -90], ['larder', -22.13, -4.5, -90], ['gas', -27.7, 6.1, 90], ['greens', -27.2, -5.9, 90], ['extinguisher', -22.13, 4.65, -90],
  // By the water: lamps, bins that were full last week, and two trees with bulbs in them.
  ['streetlamp', -7.8, 22.2, 180], ['streetlamp', 10.9, 22.2, 180], ['bin', -8.05, 20.7, 15], ['bin', 11.25, 20.95, -140], ['tree', -9.2, 15.7, 40], ['tree', 10.7, 14.7, 0],
];
/** How much room each takes: half as wide, how high, and from where to where it goes forward. */
const ROOM: Record<string, readonly [half: number, high: number, back: number, front: number]> = {
  booth: [0.48, 2.32, -0.48, 0.48], postbox: [0.24, 1.38, -0.2, 0.22], tub: [0.6, 0.55, -0.3, 0.3], hydrant: [0.19, 0.86, -0.18, 0.19], van: [0.75, 1.95, -1.7, 1.7], barrier: [0.95, 0.75, -0.16, 0.2], cone: [0.17, 0.7, -0.17, 0.17],
  newsrack: [0.45, 1.27, 0, 0.47], bicycle: [0.28, 1.05, -0.88, 0.92], wreck: [0.28, 0.95, -0.88, 0.62], streetlamp: [0.1, 7, -0.1, 0.1], bin: [0.24, 1, -0.24, 0.24], tree: [0.14, 4, -0.14, 0.14],
  steamstack: [0.62, 2.36, -0.62, 0.43], menuboard: [0.34, 1.1, -0.3, 0.3], newsboxes: [0.62, 1.15, -0.24, 0.2], jizo: [0.24, 0.8, -0.24, 0.2], ashcans: [0.72, 0.8, -0.28, 0.28], reel: [0.95, 1.05, -0.6, 0.55], kadomatsu: [0.26, 1.5, -0.26, 0.26],
  teller: [0.47, 1.96, -0.36, 0.43], recliner: [0.5, 0.75, -0.96, 0.7], jarcart: [0.42, 0.98, -0.21, 0.21], copier: [0.48, 1.05, -0.36, 0.36], watercooler: [0.22, 1.4, -0.24, 0.17], whiteboard: [0.96, 1.84, -0.28, 0.28], fridge: [0.31, 1.64, -0.33, 0.33],
  fishtank: [0.75, 1.53, 0, 0.56], massage: [0.42, 1.1, -0.5, 0.5], bench: [0.9, 0.44, -0.26, 0.26], canbin: [0.37, 1.12, 0, 0.62], vending: [0.5, 1.83, 0, 0.75], records: [0.58, 0.98, 0, 0.74], umbrellarack: [0.65, 1.5, -0.23, 0.18], lockers: [0.75, 1.85, 0, 0.55], mangashelf: [0.5, 1.7, 0, 0.32], extinguisher: [0.11, 1.3, 0, 0.21], 'plant-tall': [0.2, 1.5, -0.2, 0.2], 'plant-low': [0.2, 0.8, -0.2, 0.2],
  oldtree: [0.6, 4.05, -0.6, 0.6], wishes: [1.05, 2, -0.3, 0.3], basin: [0.46, 0.64, -0.46, 0.5], toro: [0.3, 1.95, -0.3, 0.3],
  roofbar: [1.53, 1.1, -0.37, 0.44], drumkit: [0.75, 1, -0.6, 0.35], amps: [1.25, 0.85, -0.25, 0.3], busker: [0.9, 0.9, -0.4, 0.5], beerfridge: [0.31, 1.95, 0, 0.62], gas: [0.5, 1.98, 0, 0.41], greens: [0.81, 1.2, -0.44, 0.42], larder: [1.23, 1.9, 0, 0.63], pallet: [0.48, 0.95, -0.72, 0.72], fortune: [0.72, 0.75, -0.35, 0.7], crepes: [1, 2, -0.5, 0.46], scooter: [0.32, 1, -0.8, 0.8],
  quiettent: [1.1, 1.4, -0.9, 1], mast: [0.75, 1.1, -0.75, 0.75], beertable: [0.55, 0.73, -0.55, 0.55], pigeonloft: [1.1, 2.1, -0.75, 0.75], roofgarden: [1.3, 0.8, -0.5, 0.5], laundry: [1.6, 2, -0.3, 0.3],
};
/** What somebody can see over or past, though nobody walks through it. */
const SLIM = ['wishes', 'basin', 'toro', 'cone', 'bicycle', 'wreck', 'streetlamp', 'tree', 'menuboard', 'jizo', 'kadomatsu', 'recliner', 'jarcart', 'umbrellarack', 'extinguisher', 'plant-tall', 'plant-low', 'mast', 'beertable', 'roofgarden', 'laundry'];
const room = ([file, x, z, turn, y = 0]: (typeof STANDS)[number]): Box => {
  const [w, h, back, front] = ROOM[file];
  const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][((Math.round(turn / 90) % 4) + 4) % 4];
  const [a, b] = [[x - w * c + back * s, z + w * s + back * c], [x + w * c + front * s, z - w * s + front * c]];
  return box(Math.min(a[0], b[0]), y, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y + h, Math.max(a[1], b[1]), 'metal', { hidden: true, clear: SLIM.includes(file) });
};
/** Things in the way that only some looks draw, from files. */
const street: Box[] = [
  // A slit in the office wall beside the duct, just high enough for a drone.
  box(13.7, 3.9, -19.2, 14, 4.2, -17.4, 'floor', { hidden: true }),
  ...DESKS.map(([x, z, turn], i) => {
    const k = turn ? -1 : 1;
    const [cx, cz] = [x + CHAIRS[i][0] * k, z + CHAIRS[i][1] * k];
    return box(cx - 0.24, 4.2, cz - 0.24, cx + 0.24, 5.15, cz + 0.24, 'metal', { hidden: true, clear: true });
  }),
  ...BOLLARDS.map(([x, z]) => box(x - 0.1, 0, z - 0.1, x + 0.1, 0.95, z + 0.1, 'metal', { hidden: true })),
  box(TAXI[0] - 2.35, 0, TAXI[1] - 0.86, TAXI[0] + 2.35, 0.95, TAXI[1] + 0.86, 'metal', { hidden: true }),
  box(TAXI[0] - 1.5, 0.95, TAXI[1] - 0.7, TAXI[0] + 0.9, 1.5, TAXI[1] + 0.7, 'metal', { hidden: true, clear: true }),
  ...SCOOTERS.map(([x, z]) => box(x - 0.32, 0, z - 0.8, x + 0.32, 1, z + 0.8, 'metal', { hidden: true, clear: true })),
  ...STANDS.map(room),
];

/** Dishes and old machines on top of the roofs' boxes. Each look draws its own, or nothing. */
const tops: Box[] = [
  ...[[-24.7, 5.7, -3.8, 0.1], [-20.2, 7.4, -21.5, 0.12], [24.5, 8.6, -22, 0.13], [-18.9, 5.3, 4.7, 0.06]].map(([x, y, z, r]) => box(x - r, y, z - r, x + r, y + 2.4, z + r, 'metal', { hidden: true })),
  ...[[-26.5, 6.5, -15.2], [4, 9.6, -22.5], [26, 7.7, -5.5], [24.3, 6.7, 2.2]].map(([x, y, z]) => box(x - 0.6, y, z - 0.5, x + 0.6, y + 1.95, z + 0.5, 'metal', { hidden: true })),
];

/** Panels that glow, under ceilings. They light the rooms in the bake. */
const lamp = (x: number, y: number, z: number, w: number, d: number): Box => box(x - w / 2, y - 0.07, z - d / 2, x + w / 2, y, z + d / 2, 'lamp');
const lamps: Box[] = [
  // Noodle bar and kitchen.
  lamp(-18, 4.1, -4.5, 2, 0.5), lamp(-18, 4.1, 1, 2, 0.5), lamp(-18, 4.1, 6.5, 2, 0.5), lamp(-25, 4.1, -1, 0.5, 3), lamp(-25, 4.1, 6, 0.5, 2),
  // Office, ground floor.
  lamp(-4.5, 3.9, -12, 3, 0.5), lamp(2.6, 3.9, -12, 3, 0.5), lamp(10, 3.9, -12, 3, 0.5), lamp(-4.5, 3.9, -21, 0.5, 3), lamp(10, 3.9, -22, 3, 0.4), lamp(2.4, 3.9, -17.9, 1.2, 0.3),
  // And above.
  lamp(-3.6, 8.1, -12, 3, 0.5), lamp(-4.6, 8.1, -21.5, 3, 0.5), lamp(2.4, 8.1, -15.4, 3, 0.4), lamp(2.4, 8.1, -22, 2, 0.4), lamp(9.6, 8.1, -21, 2.4, 0.4), lamp(12.7, 8.1, -12, 0.4, 2.4),
];

export const BLOCK: readonly Box[] = [
  ...lamps,
  ...ground, ...edges, ...noodle, ...terrace, ...shutters, ...office, ...workshop, ...garden, ...plaza, ...alleys, ...tops, ...street,
];

const D = 0.05;
export const DOORS: readonly DoorDef[] = [
  { id: 'staff', x0: -26, x1: -24.8, z0: -7.85 - D, z1: -7.85 + D, y0: 0, y1: 2.2 },
  { id: 'kitchen', x0: -22 - D, x1: -22 + D, z0: -7.2, z1: -6, y0: 0, y1: 2.2 },
  { id: 'bar-south', x0: -20, x1: -18.8, z0: 9.85 - D, z1: 9.85 + D, y0: 0, y1: 2.2 },
  { id: 'office-back', x0: -5.6, x1: -4.4, z0: -25.85 - D, z1: -25.85 + D, y0: 0, y1: 2.2, locked: true, room: [0, 1] },
  { id: 'break-room', x0: -4.6, x1: -3.4, z0: -16 - D, z1: -16 + D, y0: 0, y1: 2.2 },
  { id: 'archive', x0: 9, x1: 10.2, z0: -16 - D, z1: -16 + D, y0: 0, y1: 2.2 },
  { id: 'vault', x0: 6.6 - D, x1: 6.6 + D, z0: -13.4, z1: -12.2, y0: UP, y1: UP + 2.2, locked: true, room: [1, 0] },
  { id: 'balcony', x0: 10, x1: 11.4, z0: -8.15 - D, z1: -8.15 + D, y0: UP, y1: UP + 2.2, locked: true, room: [0, -1] },
  { id: 'side', x0: 13.85 - D, x1: 13.85 + D, z0: -21.6, z1: -20.4, y0: UP, y1: UP + 2.2 },
];

/** Where one can fly: between the fronts, and well over the roofs that can be walked on. */
export const BLOCK_AIR = { x0: -30, z0: -30, x1: 30, z1: 22.6, top: 36 } as const;

export const PRIZE = { x: 10.2, y: UP + 1.15, z: -12.6 };
export const START = { x: 0, y: 0, z: 21, yaw: 0 };
