import { box, type Box } from './shape.ts';

/**
 * The flat where the game begins: third floor of the building on the crossing's north east corner, with that corner blown out. It stands in the
 * city like any other room, so one can come back to it. Its shapes and its light are made by tools/landmarks/towers/flat.ts, in meters from the
 * middle of its rooms, and docs/OPENING.md says what happens in it.
 */

/** The middle of its rooms, its floor and its ceiling. */
export const AT = [17.5, -33.5] as const;
export const FLOOR = 19, CEILING = 21.75;
/** What is its own, walls and all, in meters from there. */
export const ROOMS = { x0: -4.8, x1: 4.86, z0: -6.4, z1: 4.3 } as const;
/** Inner faces of the walls: the one room, the hall behind it, the bath beside that, and the landing outside the front door. */
export const ROOM = [-4.3, -2.1, 4.5, 3.8] as const;
export const HALL = [1.35, -4.3, 2.75, -2.1] as const;
export const BATH = [-1.1, -4.3, 1.2, -2.25] as const;
export const NOOK = [-4.3, -4.3, -1.25, -2.1] as const;
export const LANDING = [-4.3, -6.2, 6.4, -4.5] as const;
/** The holes for its doors, from and to. */
export const FRONT_DOOR = [1.6, 2.55] as const;
export const BATH_DOOR = [-3.75, -2.95] as const;
export const DOOR_HIGH = 2.1;

/** All the air that its own light is known in, in the city's meters. */
export const AIR = { lo: [AT[0] + ROOMS.x0 - 1, FLOOR - 1, AT[1] + ROOMS.z0], hi: [AT[0] + LANDING[2], CEILING + 1.2, AT[1] + ROOMS.z1 + 1] } as const;

/** Where it went off, in the city's own meters: between the table and the corner. */
export const BLAST = [14.6, 20.6, -30.6] as const;
/** How far it reached. */
const REACH = 3.35;
const wave = (v: number): number => Math.abs(v - Math.floor(v) - 0.5) * 2;
/**
 * How far beyond the edge of the hole a place is, in meters, below 0 in the hole. Three lines that jag in different ways.
 */
export function blown(x: number, y: number, z: number): number {
  const [dx, dy, dz] = [x - BLAST[0], (y - BLAST[1]) * 1.55, z - BLAST[2]];
  const u = x - z;
  return Math.hypot(dx, dy, dz) - REACH - 0.42 * wave(y * 0.83 + u * 0.21) - 0.2 * wave(y * 2.7 - u * 1.3 + 0.3) - 0.1 * wave(y * 6.1 + u * 4.3);
}

/** Where color still hangs in the air: its middle, how wide, and how much light it gives. The seven of the notes, around where it went off. */
export const EMBERS = ([[-1.5, 0.9, 0.4, 0xff1f48], [-0.5, 1.5, -1.5, 0xff7a10], [1.2, 1.2, -0.9, 0xffc814], [0.3, -0.7, -0.9, 0x1fe070], [1.5, -0.5, 0.5, 0x12d4ee], [-1.3, -0.5, -0.9, 0x2a5cff], [0.5, 0.5, 0.5, 0xc830ff]] as const)
  .map(([x, y, z, color]) => ({ at: [BLAST[0] + x, BLAST[1] + y * 0.8, BLAST[2] + z] as const, r: 0.06, color, glow: 46 }));

/** What its tower leaves out for it. The south wall's bays count from the west and the west wall's from the north. Cast pieces around its two windows stay. */
export const GAPS = [{ wall: 0, floor: 2, glass: [0, 3], cast: [0, 2] }, { wall: 3, floor: 2, glass: [4, 7], cast: [5, 7] }] as const;
/** Its windows: the south one over the desk, and the west one in the nook with the bed. From and to along the wall, then sill and head over the floor. */
export const SOUTH_WINDOW = [2.05, 4.3, 0.75, 2.5] as const;
export const WEST_WINDOW = [-3.95, -2.35, 0.75, 2.5] as const;

/** Furniture that one can stand on or behind: where, and how high. Turned and broken things are a little smaller than they look. */
const THINGS: readonly (readonly [x0: number, z0: number, x1: number, z1: number, high: number])[] = [
  // The kitchen along the east wall, its fridge, the sofa on its back, half of the table, the desk, the bed, and what fell from the shelves.
  [3.88, -1.3, 4.5, 1.3, 0.9], [3.82, -2.05, 4.5, -1.35, 1.8], [-0.9, -1.75, 1.05, -1.0, 0.72], [1.75, 3.05, 3.5, 3.75, 0.74], [-4.3, -4.25, -2.25, -2.75, 0.5],
];

/** What the rules know of it, in place of the solid foot of its tower, which `foot` is. */
export function rooms(foot: Box): Box[] {
  const [X, Z] = AT;
  const solid = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box => box(x0, y0, z0, x1, y1, z1, foot.skin, { hidden: true });
  const wall = (x0: number, z0: number, x1: number, z1: number, y0 = FLOOR, y1 = CEILING): Box => solid(X + x0, y0, Z + z0, X + x1, y1, Z + z1);
  const [west, south, back, east] = [foot.x0, foot.z1, Z + LANDING[1], X + ROOM[2]];
  /** Where the corner is open: along the south wall up to here, and along the west wall from here. */
  const [open, from] = [-0.35, 0.2];
  // The floor ends a little before the corner does.
  const gone = 0.75;
  return [
    solid(foot.x0, foot.y0, foot.z0, foot.x1, FLOOR - 0.45, foot.z1),
    solid(foot.x0, CEILING, foot.z0, foot.x1, foot.y1, foot.z1),
    solid(foot.x0, FLOOR - 0.45, foot.z0, foot.x1, CEILING, back),
    solid(X + LANDING[2], FLOOR - 0.45, back, foot.x1, CEILING, foot.z1),
    solid(west + gone, FLOOR - 0.45, back, X + LANDING[2], FLOOR, south), solid(west, FLOOR - 0.45, back, west + gone, FLOOR, south - gone),
    wall(ROOMS.x0, LANDING[1], LANDING[0], LANDING[3]),
    // Between the landing and the flat, with the front door's hole.
    wall(ROOMS.x0, -4.5, FRONT_DOOR[0], -4.3), wall(FRONT_DOOR[1], -4.5, LANDING[2], -4.3), wall(FRONT_DOOR[0], -4.5, FRONT_DOOR[1], -4.3, FLOOR + DOOR_HIGH),
    // East of the hall, and everything behind the kitchen.
    wall(HALL[2], -4.3, LANDING[2], -2.1), solid(east, FLOOR, Z - 2.1, X + LANDING[2], CEILING, south),
    // The bath and the nook.
    wall(1.2, -4.3, 1.35, BATH_DOOR[0]), wall(1.2, BATH_DOOR[1], 1.35, -2.1), wall(1.2, BATH_DOOR[0], 1.35, BATH_DOOR[1], FLOOR + DOOR_HIGH),
    wall(-1.25, -2.25, 1.2, -2.1), wall(-1.25, -4.3, -1.1, -2.25),
    wall(ROOMS.x0, -4.3, ROOM[0], from), wall(open, ROOM[3], ROOM[2], ROOMS.z1),
    ...THINGS.map(([x0, z0, x1, z1, high]) => wall(x0, z0, x1, z1, FLOOR, FLOOR + high)),
  ];
}
