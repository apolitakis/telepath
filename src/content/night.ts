/**
 * The night city: what its surfaces are, what shines in it, and the towers around it.
 * The baker, the shapes and the shaders all read this, so what is seen is what lights the walls.
 */
import type { Skin } from './shape.ts';
import { BOLLARDS, SCOOTERS, STANDS, TABLES, TAXI, UP } from './block.ts';

/** Photographed surfaces: the file, how many meters one picture covers, and its average in linear light (tools/surfaces.py prints it). */
export const SURFACES = [
  { id: 'granite_tile_03', wide: 1.8, mean: [0.125, 0.102, 0.083] },
  { id: 'asphalt_02', wide: 3, mean: [0.076, 0.075, 0.067] },
  { id: 'concrete_wall_006', wide: 3, mean: [0.071, 0.056, 0.042] },
  { id: 'worn_plaster_wall', wide: 3, mean: [0.177, 0.151, 0.109] },
  { id: 'dirty_concrete', wide: 3, mean: [0.183, 0.169, 0.141] },
  { id: 'concrete_layers_02', wide: 2.4, mean: [0.2, 0.19, 0.171] },
  { id: 'rectangular_facade_tiles', wide: 1.5, mean: [0.083, 0.079, 0.067] },
  { id: 'long_white_tiles', wide: 1.3, mean: [0.582, 0.543, 0.466] },
  { id: 'worn_shutter', wide: 1.8, mean: [0.043, 0.037, 0.03] },
  { id: 'metal_plate_02', wide: 2, mean: [0.085, 0.063, 0.046] },
  { id: 'rusty_painted_metal', wide: 2, mean: [0.146, 0.042, 0.023] },
  { id: 'green_metal_rust', wide: 1.5, mean: [0.042, 0.063, 0.029] },
  { id: 'dark_wooden_planks', wide: 2, mean: [0.086, 0.068, 0.049] },
  { id: 'wood_table_worn', wide: 1.5, mean: [0.083, 0.028, 0.008] },
  { id: 'hangar_concrete_floor', wide: 3, mean: [0.03, 0.026, 0.024] },
  { id: 'dirty_carpet', wide: 1.6, mean: [0.022, 0.018, 0.012] },
  { id: 'dark_paneled_wood', wide: 1.8, mean: [0.023, 0.007, 0.006] },
  { id: 'rusty_metal_04', wide: 1.4, mean: [0.105, 0.074, 0.056] },
  { id: 'brick_wall_10', wide: 1.45, mean: [0.047, 0.029, 0.023] },
  { id: 'castle_brick_07', wide: 2.2, mean: [0.099, 0.046, 0.024] },
  { id: 'grey_roof_tiles', wide: 2.6, mean: [0.081, 0.074, 0.053] },
  { id: 'corrugated_iron_02', wide: 1.9, mean: [0.082, 0.081, 0.069] },
  { id: 'weathered_brown_planks', wide: 1.7, mean: [0.114, 0.071, 0.043] },
] as const;
export type SurfaceId = (typeof SURFACES)[number]['id'];

/** How a part of the block wears a surface: how bright, how much of its own color stays, how smooth, and how much metal. */
export interface Wear { of: SurfaceId; bright: number; color?: number; tint?: readonly [number, number, number]; rough?: number; metal?: number }

const COOL = [0.94, 1, 1.08] as const;
export const WEAR: Record<Skin, Wear> = {
  paving: { of: 'granite_tile_03', bright: 0.62, color: 0.35, tint: COOL, rough: 0.55 },
  road: { of: 'asphalt_02', bright: 0.62, color: 0.3, tint: COOL, rough: 0.75 },
  plaster: { of: 'concrete_wall_006', bright: 0.95, color: 0.45, tint: [1.05, 0.98, 0.88] },
  plaster2: { of: 'rectangular_facade_tiles', bright: 1.15, color: 0.2, tint: COOL, rough: 0.42 },
  plaster3: { of: 'dirty_concrete', bright: 0.62, color: 0.45 },
  trim: { of: 'concrete_layers_02', bright: 0.5, color: 0.3 },
  tile: { of: 'long_white_tiles', bright: 0.55, color: 0.6, rough: 0.7 },
  floor: { of: 'hangar_concrete_floor', bright: 1.7, color: 0.3, rough: 0.5 },
  wood: { of: 'dark_wooden_planks', bright: 0.8, color: 0.8 },
  counter: { of: 'metal_plate_02', bright: 2.2, color: 0.15, rough: 0.55, metal: 0.8 },
  metal: { of: 'metal_plate_02', bright: 1, color: 0.3, rough: 0.75, metal: 0.5 },
  pipe: { of: 'rusty_metal_04', bright: 0.8, color: 0.6, metal: 0.4 },
  roof: { of: 'hangar_concrete_floor', bright: 1.5, color: 0.3 },
  glass: { of: 'metal_plate_02', bright: 1 },
  cloth: { of: 'rusty_painted_metal', bright: 0.6, color: 0.4 },
  cloth2: { of: 'green_metal_rust', bright: 0.8, color: 0.3 },
  crate: { of: 'green_metal_rust', bright: 1.1, color: 0.4 },
  planter: { of: 'concrete_layers_02', bright: 0.45, color: 0.3 },
  leaf: { of: 'green_metal_rust', bright: 0.5 },
  sign: { of: 'metal_plate_02', bright: 1, color: 0.2 },
  screen: { of: 'metal_plate_02', bright: 1, color: 0.2 },
  prize: { of: 'metal_plate_02', bright: 1 },
  lamp: { of: 'metal_plate_02', bright: 1 },
};

/** The rooms of the block, by their names in src/content/rooms.ts, and the color of their lamps. */
export const INDOORS: Record<string, { wall: Wear; floor: Wear; ceiling: Wear; lamp: number; power: number }> = {
  kitchen: { wall: { of: 'long_white_tiles', bright: 0.6, color: 0.7, rough: 0.8 }, floor: { of: 'granite_tile_03', bright: 0.8, color: 0.4, rough: 0.5 }, ceiling: { of: 'concrete_layers_02', bright: 0.5, color: 0.3 }, lamp: 0xfff0d6, power: 1 },
  noodle: { wall: { of: 'dark_wooden_planks', bright: 1.3, color: 1 }, floor: { of: 'hangar_concrete_floor', bright: 2, color: 0.6, rough: 0.45 }, ceiling: { of: 'dark_wooden_planks', bright: 0.7, color: 1 }, lamp: 0xffa860, power: 1.5 },
  lobby: { wall: { of: 'concrete_layers_02', bright: 0.7, color: 0.2, tint: COOL }, floor: { of: 'granite_tile_03', bright: 0.45, color: 0.1, rough: 0.16 }, ceiling: { of: 'metal_plate_02', bright: 0.8, color: 0.1 }, lamp: 0xcfe4ff, power: 0.9 },
  break: { wall: { of: 'worn_plaster_wall', bright: 0.9, color: 0.6 }, floor: { of: 'granite_tile_03', bright: 0.9, color: 0.4, rough: 0.6 }, ceiling: { of: 'concrete_layers_02', bright: 0.6, color: 0.3 }, lamp: 0xe2ffd2, power: 0.6 },
  stairs: { wall: { of: 'dirty_concrete', bright: 0.6, color: 0.3 }, floor: { of: 'metal_plate_02', bright: 1.2, color: 0.2, rough: 0.7, metal: 0.6 }, ceiling: { of: 'concrete_layers_02', bright: 0.4, color: 0.3 }, lamp: 0xffd9a8, power: 0.5 },
  archive: { wall: { of: 'concrete_wall_006', bright: 1.3, color: 0.4 }, floor: { of: 'hangar_concrete_floor', bright: 1.8, color: 0.3, rough: 0.6 }, ceiling: { of: 'concrete_layers_02', bright: 0.4, color: 0.3 }, lamp: 0xfff2cc, power: 1 },
  vault: { wall: { of: 'metal_plate_02', bright: 1.3, color: 0.1, rough: 0.5, metal: 0.75 }, floor: { of: 'metal_plate_02', bright: 0.9, color: 0.1, rough: 0.4, metal: 0.6 }, ceiling: { of: 'metal_plate_02', bright: 0.7, color: 0.1 }, lamp: 0xffcaa6, power: 1.5 },
  upstairs: { wall: { of: 'concrete_layers_02', bright: 0.8, color: 0.2, tint: COOL }, floor: { of: 'dirty_carpet', bright: 2.4, color: 0.3 }, ceiling: { of: 'concrete_layers_02', bright: 0.7, color: 0.2 }, lamp: 0xbfd6ff, power: 0.7 },
};

export const LUMA = [0.25, 0.6, 0.15] as const;
/** The average of a surface as worn, in linear light. */
export function worn(w: Wear): [number, number, number] {
  const m = SURFACES.find((s) => s.id === w.of)!.mean;
  const gray = m[0] * LUMA[0] + m[1] * LUMA[1] + m[2] * LUMA[2];
  const [c, t] = [w.color ?? 1, w.tint ?? [1, 1, 1]];
  return [0, 1, 2].map((k) => (gray + (m[k] - gray) * c) * w.bright * t[k]) as [number, number, number];
}
export const layerOf = (w: Wear): number => SURFACES.findIndex((s) => s.id === w.of);

/** Something that shines and is large enough to light what stands near it. */
export interface Shine {
  /** The middle, and which way it looks, in degrees around y: 0 south, 90 east, 180 north, -90 west. `down` looks at the ground. */
  at: readonly [number, number, number];
  size: readonly [wide: number, high: number];
  way: number | 'down';
  color: number;
  power: number;
  /** Shines out of its back too, as a blade over a street does. */
  both?: boolean;
  /** What is there: letters bent from glass tubes, a lit box with print, a screen, or a plain lamp the shapes draw. */
  kind: 'tubes' | 'box' | 'screen' | 'lamp';
  says?: string;
  /** In the city's own script instead of ours. src/lab/art/grow/boards.ts makes those, and this number decides what they say. */
  seed?: number;
  /** How far past its edge the wall is that holds a grown one, or behind it. Left is negative. */
  wall?: number;
  /** Goes out now and then. Its light on the walls stays, so only for weak ones. */
  sick?: boolean;
  /** The thing it belongs to is a model and looks lit by itself, so only its light is needed. */
  own?: boolean;
}

/** Bulbs on the strings over the roof. */
export const BULBS: readonly (readonly [number, number, number])[] = [70.5, 76, 81.5].flatMap((z) => [0.2, 5.4, 10.6, 15.8].map((x): readonly [number, number, number] => [x, 16.72 - 0.25 * Math.sin(((x + 3) / 24) * Math.PI), z])).concat([[-10.4, 16.7, 84.2], [-5.6, 16.7, 79.9], [-10.4, 16.7, 68], [-5.6, 16.7, 69.4]]);

/** Three cords over the terrace, from the noodle bar's wall to three posts at the canal, and where along each a bulb hangs, 0 to 1. Every fourth place has a red lantern instead. */
export const TERRACE = { x: [-26.3, -21.4, -16.6], from: [4.05, 10.16], to: [4.5, 22.35], sag: 0.34, at: Array.from({ length: 9 }, (_, i) => (i + 0.75) / 9.5) } as const;
const overTerrace = TERRACE.x.flatMap((x, k) => TERRACE.at.map((t, i) => ({
  red: (i + k) % 4 === 2, main: (i + k) % 4 === 0,
  at: [x, TERRACE.from[0] + (TERRACE.to[0] - TERRACE.from[0]) * t - TERRACE.sag * 4 * t * (1 - t), TERRACE.from[1] + (TERRACE.to[1] - TERRACE.from[1]) * t] as [number, number, number],
})));

/** Lamps over the tables of the noodle bar, x and z, and red lanterns along its awning, z. */
const DINERS = TABLES.map(([x0, z0, x1, z1]) => [(x0 + x1) / 2, (z0 + z1) / 2] as const);
const LANTERNS = [-4.4, -1.7, 1, 3.7, 6.4] as const;
/** More of them in the old tree, where the cords of art/props/oldtree.py end. */
const HANGING = [[23.996, 3.602, 15.125], [24.597, 3.58, 17.276], [25.139, 3.436, 14.739]] as const;

/** Every sign has its own hue, and most of the city has none. */
export const SHINES: readonly Shine[] = [
  // Noodle bar: over the opening, and a blade at its corner.
  { at: [-13.72, 6.1, -1.6], size: [6.6, 1.5], way: 90, color: 0xff3b24, power: 5, kind: 'tubes', says: 'NOODLE' },
  { at: [-13.1, 6.6, 8.6], size: [1.1, 4], way: 0, color: 0xfff0d2, power: 2.6, both: true, kind: 'box', says: 'OPEN|ALL|NIGHT' },
  // The office: a company that buys memories.
  { at: [2.6, 14.6, -8.7], size: [13, 7], way: 0, color: 0xc4bcd6, power: 2.6, kind: 'screen' },
  { at: [-7.2, 6.1, -7.1], size: [1.5, 4.2], way: 90, color: 0x19e6c8, power: 3.4, both: true, kind: 'box', says: 'MEM|ORY|BANK' },
  // The workshop side: a pharmacy and a dentist.
  { at: [17.1, 4.3, 3.4], size: [1.3, 3.8], way: 0, color: 0x36ff6a, power: 3, both: true, kind: 'tubes', says: '+' },
  { at: [17.86, 4.1, -3.4], size: [4.6, 1.2], way: -90, color: 0xffb21a, power: 4, kind: 'tubes', seed: 21 },
  // West alley: one magenta door light. East alley: a parking hall. Back: a lamp that is dying.
  { at: [-13.2, 3.9, -15], size: [1.1, 2.6], way: 0, color: 0xff2f8e, power: 3.6, both: true, kind: 'tubes', seed: 5, wall: 0.25 },
  { at: [17.86, 3.6, -15.5], size: [2.6, 0.8], way: -90, color: 0xffe24a, power: 3.2, kind: 'box', says: 'PARK IN' },
  { at: [-1, 5.2, -29.7], size: [0.9, 0.25], way: 'down', color: 0xffa75a, power: 60, kind: 'lamp' },
  { at: [17.6, 4.2, -26.6], size: [0.6, 0.3], way: 'down', color: 0xdcefff, power: 40, kind: 'lamp', sick: true },
  // Two doors in the back alley that want to be found.
  { at: [6.4, 3.5, -29.35], size: [0.9, 2.3], way: 90, color: 0x19d8ff, power: 3.4, both: true, kind: 'tubes', seed: 27, wall: 0.25 },
  { at: [11.2, 2.9, -29.75], size: [2.4, 0.75], way: 0, color: 0xff3a5e, power: 3.2, wall: 0.1, kind: 'tubes', seed: 53 },
  // High on the old houses.
  { at: [-29.2, 11.6, -4], size: [1.6, 7.5], way: 0, color: 0x9a4dff, power: 4, both: true, kind: 'tubes', seed: 33, wall: -0.2 },
  { at: [29.1, 12.6, 6], size: [1.8, 8], way: 0, color: 0xff6a1f, power: 4, both: true, kind: 'tubes', seed: 12, wall: 0.2 },
  { at: [6, 15.5, -29.8], size: [7.5, 1.6], way: 0, color: 0x2f8dff, power: 5, kind: 'tubes', seed: 45 },
  // Blades and boards all the way up the houses, each street with hues of its own.
  ...([
    [-28.3, 9.4, 13.5, 1, 3.4, 0, 0x20d4ff, 3, -0.2], [-28.2, 16.5, 4.5, 1.3, 5.2, 0, 0xff4fc4, 3.2, -0.2], [-28.3, 8.8, -13, 0.9, 2.8, 0, 0xffa01c, 3, -0.2], [-28.2, 18.5, -17.5, 1.5, 6, 0, 0xff1f3a, 3.4, -0.2],
    [28.3, 9.6, -17, 1, 3.4, 0, 0xffe14a, 3, 0.2], [28.2, 17.5, -7, 1.4, 5.6, 0, 0x35ff8e, 3, 0.2], [28.3, 9.2, 15, 0.9, 3, 0, 0x4f7dff, 3.2, 0.2], [28.2, 20, 13.5, 1.5, 6, 0, 0xff4fc4, 3.2, 0.2],
  ] as const).map(([x, y, z, w, h, way, color, power, wall], i): Shine => ({ at: [x, y, z], size: [w, h], way, color, power, wall, both: true, kind: 'tubes', seed: 60 + i })),
  ...([[-15, 10.5, -29.75, 4.6, 1.2, 0xff5a1c], [18.5, 9.4, -29.75, 1.2, 3.6, 0x20d4ff], [-5.5, 18.5, -29.75, 1.6, 5, 0xa57bff], [13.5, 21, -29.75, 5.4, 1.5, 0xff1f3a]] as const)
    .map(([x, y, z, w, h, color], i): Shine => ({ at: [x, y, z], size: [w, h], way: 0, color, power: 3.2, wall: 0.1, kind: 'tubes', seed: 80 + i })),
  // Bulbs under the market's roofs.
  ...([[-7.5, 3], [-7.5, 8.4], [-3.6, 16.6], [9.6, 3.4], [9.6, 9], [3.4, 17.6]] as const).map(([x, z], i): Shine => ({ at: [x, 2.35, z], size: [0.55, 0.55], way: 'down', color: i === 3 ? 0xe9fff4 : 0xffb46a, power: 30, kind: 'lamp' })),
  // White lamps on the walls, where a city puts them.
  ...([[-10.4, 4.6, -8.1, 0.9], [12.6, 3.4, -7.4, 0.9], [18.1, 5.4, 12.4, 1], [-15.2, 4.6, 16, 1], [24, 5.4, 9, 1], [-21, 4.9, -8.8, 0.6], [14.5, 5, -14.6, 0.8], [-8.6, 4.4, -22, 0.5]] as const).map(([x, y, z, k]): Shine => ({ at: [x, y, z], size: [0.7, 0.35], way: 'down', color: 0xffe3c0, power: 62 * k, kind: 'lamp' })),
  // Under the hood of the noodle kitchen.
  ...[-1.6, 0.4, 2.4].map((z): Shine => ({ at: [-25.6, 2.24, z], size: [0.18, 0.8], way: 'down', color: 0xffe6c4, power: 26, kind: 'lamp' })),
  // Where people eat: a lamp over each table, lanterns along the awning, the fridge, the ticket machine and the television.
  ...DINERS.map(([x, z]): Shine => ({ at: [x, 2.62, z], size: [0.34, 0.34], way: 'down', color: 0xffcf98, power: 46, kind: 'lamp', own: true })),
  // In the garden: two stone lanterns, and the memory that somebody left in the tree.
  ...[[23.1, 11.9], [23.5, 20.6]].map(([x, z]): Shine => ({ at: [x, 1.94, z - 0.19], size: [0.17, 0.2], way: 180, color: 0xffb060, power: 34, both: true, kind: 'lamp', own: true })),
  ...HANGING.map(([x, y, z]): Shine => ({ at: [x, y - 0.4, z], size: [0.28, 0.46], way: 180, color: 0xff4a24, power: 9, both: true, kind: 'lamp', own: true })),
  { at: [24.62, 1.9, 15.5], size: [0.14, 0.24], way: 180, color: 0xffa040, power: 40, kind: 'lamp', own: true },
  // Over the terrace: one bulb in four throws the light of four, and red lanterns between them.
  ...overTerrace.filter((b) => b.main).map(({ at: [x, y, z] }): Shine => ({ at: [x, y - 0.12, z], size: [0.4, 0.4], way: 'down', color: 0xffb46a, power: 70, kind: 'lamp', own: true })),
  ...overTerrace.filter((b) => b.red).map(({ at: [x, y, z] }): Shine => ({ at: [x, y - 0.5, z], size: [0.28, 0.46], way: 180, color: 0xff4a24, power: 9, both: true, kind: 'lamp', own: true })),
  ...LANTERNS.map((z): Shine => ({ at: [-12.32, 2.64, z], size: [0.28, 0.46], way: 90, color: 0xff4a24, power: 9, both: true, kind: 'lamp', own: true })),
  { at: [-18.35, 0.95, 9.08], size: [0.5, 1.25], way: 180, color: 0xd6ecff, power: 2.6, kind: 'box', own: true },
  { at: [-14.71, 1.24, -4.9], size: [0.55, 0.68], way: -90, color: 0xfff0d0, power: 2.4, kind: 'box', own: true },
  { at: [-20.8, 2.72, -7.2], size: [0.28, 0.22], way: 12, color: 0x9ac4ff, power: 7, kind: 'box', own: true },
  // The Memory Bank's machines, by the door that nobody means to come back through.
  ...[-13.1, -12.12, -11.14].map((z): Shine => ({ at: [-7.05, 1.81, z], size: [0.84, 0.22], way: 90, color: 0x19c8b0, power: 3, kind: 'box', own: true })),
  ...[-19.3, -22.9].map((z): Shine => ({ at: [-1.95, UP + 1.42, z], size: [0.3, 0.3], way: 'down', color: 0xfff0dc, power: 26, kind: 'lamp', own: true })),
  { at: [-5.9, 1.9, -20], size: [0.9, 0.3], way: 'down', color: 0xffe2b8, power: 20, kind: 'lamp', own: true },
  // Behind it: a machine with drinks, and the lantern of somebody who guesses thoughts.
  { at: [-7.15, 1.2, -29.2], size: [0.8, 1.1], way: 0, color: 0xe6f2ff, power: 2.6, kind: 'box', own: true },
  { at: [4.77, 1.53, -29.43], size: [0.24, 0.3], way: 0, color: 0xff9a50, power: 30, both: true, kind: 'lamp', own: true },
  // The Bank takes things back, but only at the back.
  { at: [-5, 2.62, -26.3], size: [0.3, 0.2], way: 'down', color: 0xffd9a6, power: 26, kind: 'lamp' },
  { at: [-3.95, 3.3, -26.45], size: [0.44, 2.5], way: -90, color: 0xbfeee6, power: 3, both: true, wall: -0.2, kind: 'box', says: 'RETURNS' },
  // Two street lamps by the water.
  ...[-7.8, 10.9].map((x): Shine => ({ at: [x, 6.85, 20.3], size: [0.32, 0.8], way: 'down', color: 0xffd9a6, power: 150, kind: 'lamp' })),
  // The roof across the canal: what the tall house beside it sells, the sign over the city, and the lift.
  ...([
    [-12.9, 18.4, 80.5, 1.5, 3.9, 90, 0xff2f8e, 3.4], [-12.9, 18.9, 69, 5.4, 1.4, 90, 0x20d4ff, 3.2], [-3.2, 16.1, 82.5, 3, 0.8, -90, 0xffa01c, 3],
    [9, 21.2, 87.4, 9, 2.2, 180, 0x9a4dff, 2.2], [-8, 20.2, 87.4, 1.3, 4.4, 180, 0xff5a1c, 3], [18, 19.4, 87.4, 1.3, 4, 180, 0x19e6c8, 3.2],
    [20.9, 16.2, 71.4, 1, 2.2, -90, 0xff1f3a, 3.2], [20.9, 16.72, 82, 1.9, 0.62, -90, 0x36ff6a, 3.4], [-17.2, 24.4, 65.4, 8, 3.4, 180, 0xff4fc4, 3.4],
  ] as const).map(([x, y, z, w, h, way, color, power], i): Shine => ({ at: [x, y, z], size: [w, h], way, color, power, wall: 0.1, both: i === 8, kind: 'tubes', seed: 110 + i })),
  ...BULBS.map(([x, y, z]): Shine => ({ at: [x, y, z], size: [0.4, 0.4], way: 'down', color: 0xffb46a, power: 120, kind: 'lamp', seed: 0 })),
  ...([[-8, 17.06, 87, 0.8], [-8, 16.95, 74.4, 1], [-8, 17, 71.6, 1.9], [19.9, 16.9, 75.6, 0.7]] as const).map(([x, y, z, k]): Shine => ({ at: [x, y, z], size: [0.7, 0.3], way: 'down', color: 0xe6efff, power: 75 * k, kind: 'lamp' })),
  // Small ones along the canal wall.
  ...[-20, -4, 4, 20].map((x): Shine => ({ at: [x, 1.9, 22.35], size: [0.35, 0.2], way: 'down', color: 0xd8e8ff, power: 34, kind: 'lamp' })),
];

/** A thing from public/props: where its foot is, how it is turned in degrees (0 looks to +z), and whether it has a `-far` file. */
export interface Prop { file: string; at: readonly [number, number, number]; turn: number; size?: number; light?: boolean }

export const PROPS: readonly Prop[] = [
  // Each stands around a box of the block that nobody walks through.
  { file: 'vending', at: [18, 0, 8.6], turn: -90 }, { file: 'snacks', at: [18, 0, 9.66], turn: -90 }, { file: 'vending', at: [-14, 0, 12.6], turn: 90 },
  { file: 'canbin', at: [18, 0, 10.64], turn: -90 }, { file: 'canbin', at: [-14, 0, 11.62], turn: 90 }, { file: 'capsules', at: [18, 0, 11.64], turn: -90 }, { file: 'capsules', at: [-13.99, 0, 7.1], turn: 90 },
  { file: 'gas', at: [-14, 0, -17], turn: 90 }, { file: 'gas', at: [18, 0, -19.4], turn: -90 },
  // Out of the kitchen, over the gas.
  { file: 'hood', at: [-14, 2.9, -18.2], turn: 90 }, { file: 'hood', at: [-21, 3.1, 10], turn: 0 }, { file: 'hood', at: [18, 3, -20.6], turn: -90 },
  // The noodle kitchen: where it's hot, where it's cold and where it's wet, shelves behind, and the small things on counter and tables.
  { file: 'prep', at: [-26.6, 0, 3.5], turn: 90 }, { file: 'range', at: [-26.6, 0, 0.5], turn: 90 }, { file: 'sink', at: [-26.6, 0, -2.5], turn: 90 },
  { file: 'larder', at: [-27.7, 0, -0.25], turn: 90 }, { file: 'larder', at: [-27.7, 0, -2.75], turn: 90 }, { file: 'larder', at: [-24.25, 0, 7.02], turn: 0 },
  ...[-1.75, 1.25, 2.75].map((z, i): Prop => ({ file: 'condiments', at: [-21.46, 1.02, z], turn: 88 + i * 3 })),
  // On its walls: orders over the window, bottles, two fans.
  { file: 'menutags', at: [-22.125, 2.62, 0.5], turn: -90 }, { file: 'keepshelf', at: [-27.695, 1.35, 2.7], turn: 90 }, { file: 'wallfan', at: [-27.7, 2.75, 4.6], turn: 90 }, { file: 'wallfan', at: [-22.125, 2.75, -5.3], turn: -90 },
  // Where people eat. What's on the menu, whose bottle is whose, who has been here, and something to read.
  { file: 'menutags', at: [-21.875, 1.5, 6.1], turn: 90 }, { file: 'keepshelf', at: [-21.877, 1.3, -4.6], turn: 90 }, { file: 'wallpics', at: [-17.5, 2.02, -7.695], turn: 0 },
  { file: 'mealticket', at: [-14.315, 0, -4.9], turn: -90 }, { file: 'beerfridge', at: [-18.35, 0, 9.68], turn: 180 }, { file: 'mangashelf', at: [-17.3, 0, 9.675], turn: 180 }, { file: 'extinguisher', at: [-16.55, 0, 9.69], turn: 180 },
  { file: 'wallfan', at: [-14.3, 2.62, 7.45], turn: -90 }, { file: 'tv', at: [-20.8, 2.55, -7.4], turn: 12 },
  ...DINERS.map(([x, z], i): Prop => ({ file: 'pendant', at: [x, 4.1, z], turn: i * 70 })),
  ...HANGING.map(([x, y, z], i): Prop => ({ file: 'lantern', at: [x, y, z], turn: 40 * i })),
  ...overTerrace.filter((b) => b.red).map(({ at: [x, y, z] }, i): Prop => ({ file: 'lantern', at: [x, y - 0.1, z], turn: 55 * i })),
  ...LANTERNS.map((z, i): Prop => ({ file: 'lantern', at: [-12.32, 3.04, z], turn: 90 + [4, -7, 2, 9, -3][i] })),
  // A curtain in every doorway.
  { file: 'noren', at: [-21.87, 2.2, -6.6], turn: 90 }, { file: 'noren', at: [-21.87, 2.2, 8.6], turn: 90 }, { file: 'noren', at: [-19.4, 2.2, 9.63], turn: 180 },
  // Behind the kitchens, and where scooters get a full battery.
  { file: 'dumpster', at: [-13.8, 0, -23.8], turn: 90 }, { file: 'dumpster', at: [17.95, 0, -12.2], turn: -90 }, { file: 'battery', at: [-13.8, 0, -21.8], turn: 90 },
  // What nobody has come to fetch.
  { file: 'bags', at: [-13.45, 0, -20.4], turn: 90 }, { file: 'bags', at: [17.45, 0, -10.1], turn: -90 }, { file: 'bags', at: [13.2, 0, -29.4], turn: 0 }, { file: 'bags', at: [-8.55, 0, -13.8], turn: -90 },
  // Meters, for everybody who has a room behind this wall.
  ...[0, 1, 2, 3, 4, 5].map((i): Prop => ({ file: 'meter', at: [-8, 1.35 + (i % 2) * 0.42, -9.5 - (i >> 1) * 0.3], turn: -90 })),
  ...[0, 1, 2, 3].map((i): Prop => ({ file: 'meter', at: [18, 1.35 + (i % 2) * 0.42, -4 - (i >> 1) * 0.3], turn: -90 })),
  ...[0, 1, 2, 3, 4, 5].map((i): Prop => ({ file: 'meter', at: [1.2 + (i >> 1) * 0.3, 1.35 + (i % 2) * 0.42, -26], turn: 180 })), { file: 'transformer', at: [3.4, 3.1, -26], turn: 180 },
  { file: 'vending', at: [-7.15, 0, -30], turn: 0 },
  // The company watches its own doors.
  { file: 'cctv', at: [4.9, 3.3, -7.72], turn: 0 }, { file: 'cctv', at: [-7.65, 3.2, -12.5], turn: 90 }, { file: 'cctv', at: [8.6, 3.1, -15.94], turn: 0 }, { file: 'cctv', at: [18, 3.4, -9.4], turn: -90 }, { file: 'cctv', at: [6.67, 7.4, -9.4], turn: 90 },
  { file: 'transformer', at: [18, 4.1, -14.6], turn: -90 },
  { file: 'taxi', at: [TAXI[0], 0, TAXI[1]], turn: 90 },
  ...STANDS.map(([file, x, z, turn, y = 0]): Prop => ({ file, at: [x, y, z], turn })), { file: 'gravel', at: [20.95, 0.55, 18.6], turn: 0 },
  ...SCOOTERS.map(([x, z, turn]): Prop => ({ file: 'scooter', at: [x, 0, z], turn })),
  ...BOLLARDS.map(([x, z], i): Prop => ({ file: 'bollard', at: [x, 0, z], turn: i * 90 })),
];

/** Where steam comes up: place, how wide, how high it gets, how thick. */
export const VENTS: readonly (readonly [x: number, y: number, z: number, wide: number, high: number, much: number])[] = [
  // Grates in the street and the alleys.
  [-6.2, 0, -2.4, 1.3, 3.6, 0.5], [12.3, 2.3, 1.2, 0.5, 3.4, 0.5], [-11, 0, -18.4, 1.4, 4.4, 0.6], [15.9, 0, -22.5, 1.4, 4.2, 0.6], [-3.4, 0, 19.2, 1.1, 2.6, 0.35],
  // The noodle kitchen, inside and out through its wall.
  [-21.6, 1.15, -1.8, 0.45, 1.5, 0.6], [-21.6, 1.15, 1.6, 0.45, 1.5, 0.6], [-13.7, 4.7, 5.4, 0.8, 2.6, 0.5],
  // Roofs.
  [4, 11.4, -22.5, 1.4, 5, 0.5], [-26.5, 8.3, -15.2, 1.3, 4.5, 0.5], [26, 9.5, -5.5, 1.3, 4.5, 0.5],
  // Across the canal.
  [-10.6, 15.2, 77.3, 0.9, 3, 0.5], [13.2, 14.55, 66.9, 1.2, 3.4, 0.35], [24.6, 18.4, 70, 1.5, 5, 0.5], [19.8, 15.4, 86.6, 0.7, 2.8, 0.5],
];

/** Mist that creeps over wet ground: the middle of a patch, how wide it reaches, how high it stands, how thick. */
export const MISTS: readonly (readonly [x: number, y: number, z: number, wide: number, high: number, much: number])[] = [
  [-7, 0, -3, 5, 0.9, 0.14], [11, 0, 2, 5, 0.8, 0.12], [-10.5, 0, -19, 5, 1.1, 0.18], [14, 0, -22.4, 5.5, 1.1, 0.18], [1, 0, 20.5, 7, 0.9, 0.14], [-19, 0, 19.5, 5, 0.8, 0.13], [21, 0, 18.5, 5, 0.8, 0.13],
  // Over the canal, and on the roof across it.
  [-18, -3.2, 34, 15, 1.9, 0.14], [9, -3.2, 42, 17, 2.1, 0.14], [34, -3.2, 33, 14, 1.8, 0.13], [-8, 14, 72, 4.5, 0.7, 0.12], [12, 14, 77, 6, 0.55, 0.055],
];

/** Lanes of flying cars: the middle, which way they go in degrees (0 is +z), how long, meters a second, and how many. */
export const LANES: readonly { at: readonly [number, number, number]; way: number; long: number; speed: number; cars: number }[] = [
  { at: [0, 23, 47], way: 90, long: 420, speed: 21, cars: 22 }, { at: [0, 30, 55], way: -90, long: 420, speed: 23, cars: 20 },
  { at: [0, 31, -35], way: -90, long: 460, speed: 26, cars: 20 }, { at: [0, 38, -37], way: 90, long: 460, speed: 24, cars: 19 },
  { at: [-36, 29, 0], way: 0, long: 460, speed: 22, cars: 19 }, { at: [36.5, 33, 0], way: 180, long: 460, speed: 24, cars: 19 },
  { at: [20, 84, 0], way: 35, long: 620, speed: 34, cars: 24 },
];

/** Signs too far away to light anything here: across the water and on the towers. Place, width, height, where they look, and a color or a box of print. */
export const FAR_SIGNS: readonly (readonly [x: number, y: number, z: number, wide: number, high: number, yaw: number, color: number | null])[] = [
  [-49, 14, 63.5, 9, 2.6, 180, 0xff2d3d], [-31, 27, 63.5, 3, 15, 180, 0x3df0ff], [-12, 9, 64.2, 7, 2.2, 180, 0xffa21f], [4, 6.6, 64.2, 11, 2, 180, 0xff4fa0], [39, 10, 63.5, 8, 2.4, 180, null],
  [57, 22, 63.5, 3, 12, 180, 0xff5a1f], [74, 13, 63.5, 9, 2.6, 180, 0x6a8dff], [-67, 23, 63.5, 3.2, 14, 180, 0xffd23f], [-84, 9, 63.5, 8, 2.4, 180, 0x35e0c0], [92, 26, 63.5, 3, 13, 180, 0xff2f8e], [-102, 15, 63.5, 9, 2.6, 180, null],
  [17, 8, 64.2, 2.2, 6.5, 180, null], [-19.6, 13, 64.2, 2.2, 7, 180, null], [35, 20, 63.5, 2.6, 9, 180, 0xffe14a], [-40, 8, 63.5, 5, 1.6, 180, null], [48, 31, 63.5, 7, 2.4, 180, 0xff1f3a], [-58, 12, 63.5, 2.4, 7, 180, null],
  [3, 58, 88.4, 9, 27, 180, 0xff4fa0], [-32, 84, 90, 20, 6, 180, 0x3df0ff], [37, 70, 95, 6, 30, 180, null], [74, 64, 88.6, 16, 5, 180, 0xffa21f], [-70, 52, 88.4, 6, 24, 180, 0xff2d3d],
  [21, 54, -43.5, 5, 22, 0, 0x20d4ff], [-24, 44, -40.6, 14, 4.4, 0, 0xff1f3a], [46, 60, -39.6, 5, 20, 0, 0xffe14a], [-41.6, 44, -20, 14, 4.6, 90, 0xa57bff], [-42.6, 38, 18, 4.6, 18, 90, null], [41.6, 42, -16, 4.6, 18, -90, 0xff4fc4], [42.6, 36, 24, 13, 4.2, -90, 0x35ff8e],
];

/** The water past the block's wall: how low it lies, from where to where, and half its length. */
export const CANAL = { y: -3.2, z0: 23.4, z1: 60, wide: 190 } as const;

/** A tower: the middle of its foot, how wide, deep and high it is. Its plan is one of those in src/lab/art/grow/city.ts. */
export interface Tower { x: number; z: number; w: number; d: number; h: number; y?: number; plan?: 'curtain' | 'stepped' | 'drum' | 'twins' | 'homes' | 'spire' | 'stack' | 'frame'; seed: number; /** Nothing stands on its roof, because something else does. */ bare?: boolean; /** Bays of its foot that somebody else builds. */ gaps?: readonly Gap[] }
/** Which wall (0 south, 3 west), which floor, and from and to for the glass and for what is cast around it. */
export interface Gap { wall: number; floor: number; glass: readonly [number, number]; cast: readonly [number, number] }

/** Towers in rings around the block. Close ones are placed by hand, far ones by numbers that never change. */
export const TOWERS: readonly Tower[] = ((): Tower[] => {
  const near: Omit<Tower, 'seed'>[] = [
    // The far bank: houses that stand with their feet in the light of the quay.
    ...[-158, -139, -121, -102, -84, -67, -49, -31, -14, 4, 21, 39, 57, 74, 92, 111, 129, 148].map((x, i) => ({ x, z: 72, w: 15.4 + (i % 3) * 0.7, d: 13, h: [34, 22, 41, 27, 19, 38, 30, 46, 24, 33, 52, 21, 36, 28, 44, 25, 39, 31][i], plan: (['homes', 'stack', 'homes', 'frame'] as const)[i % 4] })),
    // Behind them, from west to east.
    { x: -70, z: 104, w: 34, d: 30, h: 158, plan: 'homes' }, { x: -32, z: 108, w: 28, d: 34, h: 244, plan: 'stepped' }, { x: 3, z: 102, w: 30, d: 26, h: 132, plan: 'frame' },
    { x: 37, z: 112, w: 30, d: 32, h: 318, plan: 'spire' }, { x: 74, z: 104, w: 32, d: 30, h: 182, plan: 'drum' }, { x: 110, z: 104, w: 30, d: 30, h: 128, plan: 'stack' }, { x: -108, z: 106, w: 30, d: 30, h: 202, plan: 'twins' },
    // Behind the block to the north, straight up from the back alley's houses.
    { x: -24, z: -54, w: 28, d: 26, h: 126, plan: 'homes' }, { x: 11, z: -60, w: 32, d: 32, h: 276, plan: 'curtain' }, { x: 46, z: -54, w: 26, d: 28, h: 150, plan: 'stack' },
    // West and east.
    { x: -58, z: -20, w: 32, d: 30, h: 212, plan: 'stepped' }, { x: -56, z: 16, w: 26, d: 32, h: 96, plan: 'homes' }, { x: 57, z: -14, w: 30, d: 34, h: 232, plan: 'twins' }, { x: 58, z: 24, w: 30, d: 28, h: 112, plan: 'frame' },
  ];
  // The roof's own house stands where three of them would.
  const out: Tower[] = near.map((t, i) => ({ ...t, seed: i + 1 })).filter((t) => t.z !== 72 || t.x < -22 || t.x > 29);
  let s = 77;
  const next = (): number => ((s = (s * 48271) % 2147483647) % 10007) / 10007;
  for (let ring = 0; ring < 5; ring++) {
    const r = 165 + ring * 80;
    const n = Math.round((r * 6.283) / 54);
    for (let i = 0; i < n; i++) {
      const a = ((i + next() * 0.7) / n) * 6.283;
      const [x, z] = [Math.sin(a) * r * (0.9 + 0.2 * next()), Math.cos(a) * r * (0.9 + 0.2 * next()) + 20];
      const [w, d] = [24 + next() * 22, 24 + next() * 22];
      const tall = next();
      // The canal goes on to both sides.
      if (z > 10 && z < 64) continue;
      if (out.some((t) => Math.abs(t.x - x) < (t.w + w) / 2 + 4 && Math.abs(t.z - z) < (t.d + d) / 2 + 4)) continue;
      out.push({ x, z, w, d, h: 80 + 130 * next() + 200 * tall ** 4, seed: 100 + out.length });
    }
  }
  return out;
})();
