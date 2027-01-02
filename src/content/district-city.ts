import { DISTRICT_BACKS, DISTRICT_ENTRANCES, DISTRICT_LIFTS } from './district-ways.ts';
import { LOT_ENTRANCES, LOT_LIFTS } from './mile/lots.ts';
import type { Area, AreaRoom, Lane } from './area.ts';
import { AW, BOOTHS, BULB_CORDS, CORDS, CW, DECK_TOP, DEEP, DISTRICT, DISTRICT_DOORS, DISTRICT_STALLS, EATING, EDGE, FARM, FLEA, GATES, HALL, HALL_ROOF, LAMPS, LEVELS, placed, PODIUM, RACK, ROAD, SHELTERS, SIGNALS, STOOD, TOROS, TRADES, TREES, WALK } from './district.ts';
import { AIR, GAPS } from './flat.ts';
import { SKY, SKY_SHINES, SKY_VENTS, SKYDECK } from './skydeck.ts';
import { INDOORS, type Prop, type Shine, type Tower, type Wear } from './night.ts';

/** The crossing by night: what shines in it, what its rooms are made of, and the towers on it and around it. */

/** Over the middle of every table, and along the front of the noodle shop. */
const EATEN = EATING.map(([x0, z0, x1, z1]) => [(x0 + x1) / 2, (z0 + z1) / 2] as const);
/** The boards over the shops in the mall: lamps, sweets, fish, hats, records, televisions. */
const NAMES = [0.02, WALK].flatMap((y, k) => [19.4, 30.2, 42.8].map((x, i) => [x, y + 3.5, [[0xff9a34, 0xff4a86, 0x28b8ff], [0x4aff78, 0xff8a1c, 0xff4028]][k][i]] as const));
const HUNG = [-23.6, -21.1, -13.5] as const;
const COOL = [0.94, 1, 1.08] as const;
const DARK_CEILING: Wear = { of: 'concrete_layers_02', bright: 0.45, color: 0.3 };
const inside = (id: string, from: string): Omit<AreaRoom, 'lo' | 'hi'> => ({ id, ...INDOORS[from] });
/** Rooms, those inside others first. */
const ROOMS: readonly AreaRoom[] = [
  { ...inside('vault', 'vault'), lo: [-42, WALK, -16.5], hi: [-36.1, 10.6, -10.55] },
  { ...inside('records', 'archive'), lo: [-46, 0, -20], hi: [-36, 5.15, -10.55] },
  { ...inside('guards', 'break'), lo: [-46, 0, -34], hi: [-36, 5.15, -20] },
  { id: 'registry', lo: [-46, 0, -34], hi: [-12.55, 10.6, -10.55], wall: { of: 'concrete_layers_02', bright: 0.75, color: 0.2, tint: COOL }, floor: { of: 'granite_tile_03', bright: 0.42, color: 0.1, rough: 0.16 }, ceiling: { of: 'metal_plate_02', bright: 0.8, color: 0.1 }, lamp: 0xd6e6ff, power: 0.95 },
  { ...inside('kitchen', 'kitchen'), lo: [22.6, 0, -26], hi: [29, 3.65, -10.55] },
  { ...inside('noodle', 'noodle'), lo: [12.55, 0, -26], hi: [22.6, 3.65, -10.55] },
  { id: 'arcade', lo: [12.55, 3.6, -26], hi: [29, 8.75, -10.55], wall: { of: 'dirty_carpet', bright: 1.6, color: 0.3 }, floor: { of: 'dirty_carpet', bright: 2.2, color: 0.4, tint: [1.15, 0.9, 1] }, ceiling: { of: 'metal_plate_02', bright: 0.5, color: 0.1 }, lamp: 0xff8a5c, power: 0.45 },
  { id: 'market', lo: [32, 0, -26], hi: [62, 7.55, -10.55], wall: { of: 'long_white_tiles', bright: 0.42, color: 0.7, rough: 0.85 }, floor: { of: 'hangar_concrete_floor', bright: 1.8, color: 0.4, rough: 0.35 }, ceiling: { of: 'rusty_metal_04', bright: 0.6, color: 0.5, metal: 0.4 }, lamp: 0xeefaea, power: 0.9 },
  { id: 'shops', lo: [14, 0, 45], hi: [50, 10.6, 50], wall: { of: 'worn_plaster_wall', bright: 0.9, color: 0.4 }, floor: { of: 'dark_wooden_planks', bright: 1.4, color: 0.7, rough: 0.6 }, ceiling: DARK_CEILING, lamp: 0xffe0bd, power: 1.1 },
  { id: 'mall', lo: [14, 0, 30.05], hi: [62, 10.6, 50], wall: { of: 'rectangular_facade_tiles', bright: 1.9, color: 0.2, tint: COOL, rough: 0.4 }, floor: { of: 'granite_tile_03', bright: 0.85, color: 0.25, rough: 0.2 }, ceiling: { of: 'concrete_layers_02', bright: 0.7, color: 0.2 }, lamp: 0xe8f0ff, power: 0.8 },
  { id: 'garage', lo: [-44, 0, 12], hi: [-14, 7.85, 48], wall: { of: 'concrete_wall_006', bright: 1.1, color: 0.3 }, floor: { of: 'hangar_concrete_floor', bright: 1.7, color: 0.3, rough: 0.45 }, ceiling: { of: 'concrete_layers_02', bright: 0.5, color: 0.2 }, lamp: 0xe4f2d4, power: 1.9 },
  { id: 'train', lo: [3, -4.52, -9.65], hi: [37.6, -1.9, -6.75], wall: { of: 'metal_plate_02', bright: 1.5, color: 0.1, rough: 0.5, metal: 0.5 }, floor: { of: 'dirty_carpet', bright: 1.8, color: 0.3 }, ceiling: { of: 'metal_plate_02', bright: 1.6, color: 0.1 }, lamp: 0xf4f8ff, power: 1.3 },
  { id: 'station', lo: [-45, -6, -40], hi: [41, -0.45, 24], wall: { of: 'long_white_tiles', bright: 0.5, color: 0.7, rough: 0.6 }, floor: { of: 'granite_tile_03', bright: 0.75, color: 0.3, rough: 0.35 }, ceiling: { of: 'concrete_layers_02', bright: 0.5, color: 0.3 }, lamp: 0xe9f3ff, power: 0.85 },
];

type Row = readonly [x: number, y: number, z: number, wide: number, high: number, way: number, color: number, power: number, wall?: number];
const blade = ([x, y, z, w, h, way, color, power, wall]: Row, i: number): Shine => ({ at: [x, y, z], size: [w, h], way, color, power, wall: wall ?? -0.2, both: true, kind: 'tubes', seed: 300 + i });
const board = ([x, y, z, w, h, way, color, power]: Row, i: number): Shine => ({ at: [x, y, z], size: [w, h], way, color, power, wall: 0.1, kind: 'tubes', seed: 360 + i });
const lamp = (x: number, y: number, z: number, color: number, power: number, w = 0.7, d = 0.35): Shine => ({ at: [x, y, z], size: [w, d], way: 'down', color, power, kind: 'lamp' });
const [EX, EZ] = EDGE;

/** Maps of the underground: the middle of their back. */
const MAPS = [[-21.8, DEEP + 1.55, -14, 0], [-23.98, DEEP + 1.55, 5.6, 90], [1, DEEP + 1.6, 6, 180], [8.52, DEEP + 1.55, -20, 90]] as const;
/** Every street has hues of its own, and every sign one that its neighbors don't have. */
const SHINES: readonly Shine[] = [
  // The screens: on the Registry's tower, on the twins' podium, and over the mall.
  { at: [-29, 22.4, -12.7], size: [18, 9.6], way: 0, color: 0xc4bcd6, power: 2.3, kind: 'screen' },
  { at: [-16.7, 18.2, -21], size: [10, 5.6], way: 90, color: 0xc98a66, power: 1.7, kind: 'screen' },
  { at: [53, 18.6, 10.8], size: [12, 6.6], way: 180, color: 0xc9a285, power: 2, kind: 'screen' },
  // Names of houses.
  { at: [-11.8, 8, -27.6], size: [1.5, 4.2], way: 0, color: 0x19e6c8, power: 3.4, both: true, kind: 'box', says: 'MEM|ORY|BANK', wall: -0.1 },
  { at: [12.36, 4.35, -21.6], size: [6, 1.25], way: -90, color: 0xff3b24, power: 4.6, kind: 'tubes', says: 'NOODLE' },
  { at: [11.8, 7.2, -27.8], size: [1, 3.6], way: 0, color: 0xfff0d2, power: 2.6, both: true, kind: 'box', says: 'OPEN|ALL|NIGHT', wall: 0.1 },
  { at: [-13.9, 3.6, 23.5], size: [2.8, 0.86], way: 90, color: 0xffe24a, power: 3.2, kind: 'box', says: 'PARK IN' },
  { at: [-26.5, 3.5, 11.9], size: [2.8, 0.86], way: 180, color: 0xffe24a, power: 3.2, kind: 'box', says: 'PARK IN' },
  { at: [63.1, 5.6, -27.6], size: [1.1, 4.8], way: 0, color: 0xff7a2a, power: 2.8, both: true, kind: 'box', says: 'QUI|ET|ROO|MS', wall: -0.1 },
  { at: [-45.2, 4.6, 11.1], size: [1.3, 3.8], way: 90, color: 0x36ff6a, power: 3, both: true, kind: 'tubes', says: '+', wall: 0.1 },
  // Blades over the avenue, from the crossing outward. The wall is on the side of the minus or the plus.
  ...([
    [11.7, 15.6, -31, 1.3, 5.4, 0, 0xff2f8e, 3.4, 0.2], [11.6, 24.5, -37.5, 1.6, 7.4, 0, 0xffa01c, 3.4, 0.2], [11.8, 13.4, -45, 1, 3.6, 0, 0x20d4ff, 3, 0.2], [11.6, 34, -46.5, 1.7, 8, 0, 0x35ff8e, 3.2, 0.2],
    [-11.7, 9.6, -41, 1.2, 4.8, 0, 0xff5a1c, 3.3, -0.2], [-11.8, 11.2, -47.6, 0.9, 3.2, 0, 0xa57bff, 3, -0.2],
    [-13.2, 13.4, 20, 1.3, 4.4, 0, 0xff1f3a, 3.2, -0.2], [-13.2, 12.8, 40, 1.2, 4, 0, 0x4f7dff, 3.2, -0.2], [13.2, 7.8, 33, 1, 3.6, 0, 0xffe14a, 3, 0.2], [13.2, 8.2, 42, 1.1, 4, 0, 0xff4fc4, 3.2, 0.2],
    // And over the street that crosses it.
    [34, 11.6, -9.8, 1.2, 4.4, 90, 0x19e6c8, 3.2, 0.2], [44, 11, -9.8, 1, 3.6, 90, 0xff3b24, 3.2, 0.2], [60.8, 10.6, -9.8, 1.2, 4.2, 90, 0xffb21a, 3.2, 0.2],
    [-48.5, 15, 11.3, 1.4, 5.6, 90, 0x20d4ff, 3.2, 0.2], [-60, 13.6, 11.3, 1.2, 4.6, 90, 0xff5a8a, 3.2, 0.2], [-34, 13.8, 11.2, 1.2, 4.4, 90, 0xff8a1c, 3, 0.2],
  ] as Row[]).map(blade),
  // Boards flat on the walls.
  ...([
    // North-east: over the market's gates, on the arcade, in the alleys.
    [36.5, 5.3, -10.4, 4.6, 1.2, 0, 0xffa21f, 4.2], [46.5, 5.3, -10.4, 4.6, 1.2, 0, 0xff2d3d, 4], [56.5, 5.3, -10.4, 4.6, 1.2, 0, 0x3df0ff, 3.8], [24.5, 7.2, -10.4, 7.4, 1.7, 0, 0xff4fa0, 4.2], [12.4, 8.95, -15.6, 4.6, 1.25, -90, 0x9a4dff, 4],
    [29.15, 3.3, -12.6, 1.9, 0.6, 90, 0xff3a5e, 3.4], [31.9, 4.3, -18.4, 2.6, 0.8, -90, 0x35ff8e, 3.4], [24.2, 2.9, -26.15, 2, 0.62, 180, 0xffc14a, 3.2], [36.5, 4, -26.15, 2.6, 0.8, 180, 0x20d4ff, 3.2], [46.5, 4, -26.15, 2.6, 0.8, 180, 0xff6a1f, 3.2], [45.9, 3.9, -36, 2.4, 0.8, 90, 0xff2f8e, 3.4], [49.1, 5.6, -31.5, 1.1, 3, -90, 0xffe14a, 3.2],
    // North-west: the annex, and what looks at the park.
    [-22, 9.4, -36.85, 5, 1.4, 0, 0xff1f3a, 3.4], [-46.1, 4.6, -30, 4, 1.1, -90, 0xffb21a, 3.2], [-12.4, 6.8, -44, 4.4, 1.3, 90, 0xffe14a, 3.4],
    // South-east: the mall, both floors, and the tower's feet.
    [28, 5, 29.85, 5.6, 1.3, 180, 0x4f9dff, 4], [48, 9.4, 29.85, 4.4, 1, 180, 0xffa01c, 3.4], [20, 9.2, 29.85, 4.6, 1.4, 180, 0xff2f6e, 3.8], [37, 9.2, 29.85, 4.6, 1.4, 180, 0x3dffa0, 3.6], [13.85, 5.2, 37.5, 4.2, 1.1, -90, 0xff6a1f, 3.8], [13.85, 9, 47, 3.6, 1.1, -90, 0x20d4ff, 3.4], [62.15, 4.4, 32.7, 2, 0.7, 90, 0xff3a5e, 3.2],
    // South-west: the parking house and the twins.
    [-13.85, 9.6, 30, 6.4, 1.5, 90, 0xff8a1c, 3.6], [-53, 7.6, 11.85, 8, 1.9, 180, 0xff3b52, 3.8], [-62.15, 5, 24, 4.4, 1.2, -90, 0x35e0c0, 3.4], [-62.15, 7, 40, 1.4, 4.6, -90, 0xffd23f, 3.2],
    // Under the street: where the trains went.
    [-12, -1.45, 7.85, 5, 0.62, 180, 0xffb45a, 3], [-23.85, -2.2, 0, 3.2, 0.9, 90, 0x4fd0ff, 3], [-14, -1.7, -13.85, 5, 0.7, 0, 0xff5a3c, 3], [9, -1.5, 5.85, 4, 0.7, 180, 0x7dffb0, 2.8], [25, -1.5, 5.85, 4, 0.7, 180, 0xff7ab0, 2.8], [39.85, -2, 0, 4, 1, -90, 0xffa21f, 3],
    // Houses on the way around, one or two to a side.
    [-56, 13, -EZ + 0.1, 6, 1.6, 0, 0x3df0ff, 3.4], [-38, 8.4, -EZ + 0.1, 1.4, 5, 0, 0xffa21f, 3.2], [-20, 15, -EZ + 0.1, 1.7, 6.4, 0, 0xff2d3d, 3.4], [20, 9.6, -EZ + 0.1, 5.4, 1.5, 0, 0x35ff8e, 3.4], [37, 17, -EZ + 0.1, 7, 2, 0, 0xff4fa0, 3.6], [57, 8, -EZ + 0.1, 1.4, 4.6, 0, 0xffe14a, 3.2],
    [-57, 9.4, EZ - 0.1, 5, 1.5, 180, 0xff6a1f, 3.4], [-36, 17, EZ - 0.1, 1.8, 7, 180, 0x19e6c8, 3.4], [-20, 8.6, EZ - 0.1, 5, 1.4, 180, 0xff4fc4, 3.4], [21, 15, EZ - 0.1, 1.7, 6.4, 180, 0xffb21a, 3.4], [41, 9, EZ - 0.1, 6, 1.6, 180, 0xa57bff, 3.4], [60, 12, EZ - 0.1, 1.5, 5.4, 180, 0xff2d3d, 3.4],
    [-EX + 0.1, 12, -45, 1.6, 6, 90, 0xff5a8a, 3.4], [-EX + 0.1, 15, -22, 8, 2.2, 90, 0xffb21a, 3.6], [-EX + 0.1, 11, 21, 1.6, 5.6, 90, 0x6a8dff, 3.4], [-EX + 0.1, 8, 44, 5, 1.5, 90, 0xff3b24, 3.4],
    [EX - 0.1, 14, -43, 7, 2, -90, 0x20d4ff, 3.6], [EX - 0.1, 8.6, -20, 1.4, 4.8, -90, 0xff8a1c, 3.4], [EX - 0.1, 10.6, 20, 5.6, 1.6, -90, 0xff2f8e, 3.6], [EX - 0.1, 17, 43, 1.8, 7, -90, 0x35ff8e, 3.4],
  ] as Row[]).map(board),
  // High on the walls of the towers, where only the haze is close.
  ...([[20.8, 38, -29.05, 2.2, 12, 0, 0xff4fc4, 3], [55.5, 46, -29.05, 2.4, 14, 0, 0x4f9dff, 3], [44.35, 40, 30, 12, 3, -90, 0xff5a1c, 2.8], [-44.35, 34, 21, 2.4, 13, 90, 0xffe14a, 3], [-53, 30, 12.35, 9, 2.6, 180, 0x35ff8e, 2.8]] as Row[]).map((r, i): Shine => ({ ...board(r, 90 + i), power: r[7] * 0.7 })),
  // Street lamps hang over the road from the end of their arms.
  ...LAMPS.map(([x, z, turn, color]): Shine => {
    const [u, v] = placed(x, z, turn, 0, 1.99);
    return { ...lamp(u, 6.87, v, color, 190, turn % 180 === 0 ? 0.32 : 0.8, turn % 180 === 0 ? 0.8 : 0.32), own: true };
  }),
  // A small one on the back of the post is for the sidewalk.
  ...LAMPS.map(([x, z, turn]): Shine => {
    const [u, v] = placed(x, z, turn, 0, -0.66);
    return { ...lamp(u, 4.38, v, 0xffdcae, 34, 0.24, 0.24), own: true };
  }),
  // Bus stops: a tube under the roof, and a poster that lights the sidewalk.
  ...SHELTERS.flatMap(([x, z, turn]): Shine[] => {
    const [[tx, tz], [px, pz]] = [placed(x, z, turn, 0, 0.7), placed(x, z, turn, 1.37, 0.27)];
    return [{ ...lamp(tx, 2.28, tz, 0xe6f2ff, 46, turn % 180 === 0 ? 3.3 : 0.1, turn % 180 === 0 ? 0.1 : 3.3), own: true }, { at: [px, 1.22, pz], size: [1.13, 1.71], way: turn, color: 0xd6dcff, power: 1.5, kind: 'box', own: true }];
  }),
  // Phone boxes, maps of the underground, and the strings of bulbs in the trees.
  ...BOOTHS.map(([x, y, z]): Shine => ({ ...lamp(x, y + 2.16, z, 0xfff0d6, 44, 0.5, 0.5), own: true })),
  // The Registry: the wire in the first jar, lamps over the chairs, the machines and the lists, and light strips in the listening desks.
  ...STOOD.filter((q) => q.file === 'firstjar').flatMap(({ x, y, z }) => [0, 90, 180, -90].map((way): Shine => ({ at: [x + Math.sin((way * Math.PI) / 180) * 0.6, y + 2.65, z + Math.cos((way * Math.PI) / 180) * 0.6], size: [0.7, 2], way, color: 0xff9a3c, power: 5, kind: 'box', own: true }))),
  ...STOOD.filter((q) => q.file === 'recliner').map(({ x, y, z, turn }): Shine => { const [u, v] = placed(x, z, turn, 0, 0.4); return { ...lamp(u, y + 1.42, v, 0xfff0dc, 26, 0.3, 0.3), own: true }; }),
  ...STOOD.filter((q) => q.file === 'teller').map(({ x, y, z, turn }): Shine => { const [u, v] = placed(x, z, turn, 0, -0.18); return { at: [u, y + 1.81, v], size: [0.84, 0.22], way: turn + 180, color: 0x6affde, power: 2.5, kind: 'box', own: true }; }),
  ...STOOD.filter((q) => q.file === 'carrel').map(({ x, y, z, turn }): Shine => { const [u, v] = placed(x, z, turn, 0, 0.12); return { ...lamp(u, y + 1.08, v, 0xffe0b0, 14, 1, 0.05), own: true }; }),
  ...STOOD.filter((q) => q.file === 'directory').map(({ x, y, z, turn }): Shine => { const [u, v] = placed(x, z, turn, 0, -0.08); return { at: [u, y + 1.37, v], size: [0.76, 1.56], way: turn + 180, color: 0xaab4ff, power: 0.8, kind: 'box', own: true }; }),
  ...MAPS.map(([x, y, z, turn]): Shine => { const [u, v] = placed(x, z, turn, 0, 0.16); return { ...lamp(u, y + 0.64, v, 0xf0f4ff, 9, turn % 180 === 0 ? 1.4 : 0.08, turn % 180 === 0 ? 0.08 : 1.4), own: true }; }),
  ...TREES.map(([x, z]): Shine => ({ ...lamp(x, 3.3, z, 0xffb869, 22, 1.2, 1.2), own: true })),
  // A bulb under the roof of every stall.
  ...DISTRICT_STALLS.map(([x, z], i): Shine => lamp(x, 2.35, z, i % 5 === 3 ? 0xe9fff4 : 0xffb46a, 30, 0.55, 0.55)),
  // Over back doors, and along the alleys.
  ...([[-41.9, 2.9, -34.3, 0xffb46a, 0.7], [-24, 4.4, -36.7, 0xe6efff, 0.9], [24.2, 3.6, -26.3, 0xffc890, 0.6], [29.3, 4.8, -23, 0xe6efff, 0.8], [30.6, 5.6, -31, 0xffc890, 0.8], [47.5, 5.4, -40, 0xe6efff, 0.9], [47.5, 5, -30.2, 0xffb46a, 0.7], [50.9, 3, 50.3, 0xffc890, 0.8], [25, 4.6, 50.3, 0xe6efff, 0.9], [-28.5, 3.2, 48.3, 0xffc890, 0.8], [-53, 4.4, 48.3, 0xe6efff, 0.9], [-62.3, 4.6, 32, 0xffc890, 0.9], [62.3, 4.6, 45, 0xe6efff, 0.9], [62.3, 4.4, -35, 0xffc890, 0.9], [-30, 4.4, -50.3, 0xe6efff, 0.9], [20, 4.6, -50.3, 0xffc890, 0.9], [39, 4.4, -50.3, 0xe6efff, 0.9]] as const).map(([x, y, z, c, k]): Shine => lamp(x, y, z, c, 90 * k)),
  // Under the strings of bulbs on the mall's roof.
  ...[[27, 36.2], [35, 43.6], [31, 47.1], [23.1, 40]].map(([x, z]): Shine => lamp(x, PODIUM + 2.3, z, 0xffb869, 42, 0.5, 0.5)),
  // The builder's lamp on that roof, and the one letter of the bar's sign that is plugged in.
  ...STOOD.filter((q) => q.file === 'worksite').flatMap(({ x, y, z, turn }): Shine[] => {
    const [[u, v], [p, q]] = [placed(x, z, turn, -0.95, 0.12), placed(x, z, turn, 0.02, -0.3)];
    return [{ at: [u, y + 1.49, v], size: [0.5, 0.16], way: turn + 28, color: 0xfff0d0, power: 26, kind: 'box', own: true }, { at: [p, y + 0.34, q], size: [0.6, 0.56], way: turn, color: 0x8affc0, power: 3, kind: 'box', own: true }];
  }),
  // In the parking house: the screens of the chargers and of the machine that wants money, and the robot's face.
  ...STOOD.filter((q) => q.file === 'charger').flatMap(({ x, y, z, turn }): Shine[] => { const [u, v] = placed(x, z, turn, 0, -0.15); return [{ at: [u, y + 1.33, v], size: [0.23, 0.26], way: turn + 180, color: 0x6ab8e8, power: 2.5, kind: 'box', own: true }, { at: [u, y + 1.555, v], size: [0.3, 0.05], way: turn + 180, color: 0x35c8ff, power: 5, kind: 'box', own: true }]; }),
  ...STOOD.filter((q) => q.file === 'paystation').flatMap(({ x, y, z, turn }): Shine[] => { const [u, v] = placed(x, z, turn, 0, -0.3); return [{ at: [u, y + 1.73, v], size: [0.6, 0.15], way: turn + 180, color: 0xff6a58, power: 5, kind: 'box', own: true }]; }),
  ...STOOD.filter((q) => q.file === 'scrubber').map(({ x, y, z, turn }): Shine => { const [u, v] = placed(x, z, turn, 0, -0.56); return { at: [u, y + 0.6, v], size: [0.33, 0.12], way: turn + 180, color: 0x8ff6ff, power: 1.5, kind: 'box', own: true }; }),
  // The lamp in the tent of foil, and the red ones on top of the masts.
  ...STOOD.filter((q) => q.file === 'quiettent').map(({ x, y, z, turn }): Shine => { const [u, v] = placed(x, z, turn, -0.38, -0.45); return { ...lamp(u, y + 0.42, v, 0xffb060, 9, 0.16, 0.16), own: true }; }),
  ...STOOD.filter((q) => q.file === 'mast').map(({ x, y, z }): Shine => ({ ...lamp(x, y + 6.3, z, 0xff3020, 7, 0.12, 0.12), own: true })),
  // The skywalk: paper lanterns on cords, the fortune teller's own, the doors of the shrine, the box on the signpost.
  ...CORDS.flatMap((c) => c.lanterns).map(([x, y, z]): Shine => ({ at: [x, y - 0.4, z], size: [0.28, 0.46], way: Math.abs(z) > 6.7 ? 0 : 90, color: 0xff5a2c, power: 9, both: true, kind: 'lamp', own: true })),
  { at: [-3.67, WALK + 1.53, 9.78], size: [0.24, 0.34], way: 180, color: 0xffb060, power: 16, both: true, kind: 'lamp', own: true }, { at: [-11.55, WALK + 0.84, 17.18], size: [0.44, 0.3], way: 180, color: 0xffb060, power: 4, kind: 'box', own: true },
  { ...lamp(11.55, WALK + 2.8, 9.55, 0xdfeaff, 16, 0.3, 0.3), own: true }, { at: [-9.6, WALK + 1.33, -9.96], size: [1, 0.3], way: 0, color: 0xbcd8ff, power: 2.5, kind: 'box', own: true },
  // Noodles: a lamp over every table, lanterns in front, a fridge, a machine for tickets and a small TV.
  ...TOROS.map(([x, z]): Shine => ({ at: [x, 1.94, z + 0.19], size: [0.17, 0.2], way: 0, color: 0xffb060, power: 34, both: true, kind: 'lamp', own: true })),
  // Bulbs and lanterns over the dry square and the camp on the roof, and lamps among the tomatoes.
  ...BULB_CORDS.flatMap((c) => c.bulbs).filter((b) => b.main).map(({ at: [x, y, z] }): Shine => ({ at: [x, y - 0.12, z], size: [0.4, 0.4], way: 'down', color: 0xffb46a, power: 70, kind: 'lamp', own: true })),
  ...BULB_CORDS.flatMap((c) => c.bulbs).filter((b) => b.red).map(({ at: [x, y, z] }): Shine => ({ at: [x, y - 0.5, z], size: [0.28, 0.46], way: 180, color: 0xff4a24, power: 9, both: true, kind: 'lamp', own: true })),
  ...FARM.map(([x, y, z]): Shine => ({ at: [x, y + 2.3, z], size: [0.5, 0.3], way: 'down', color: 0xe4f0ff, power: 60, kind: 'lamp', own: true })),
  ...EATEN.map(([x, z]): Shine => ({ at: [x, 2.12, z], size: [0.34, 0.34], way: 'down', color: 0xffcf98, power: 46, kind: 'lamp', own: true })),
  ...HUNG.map((z): Shine => ({ at: [AW - 0.45, 2.92, z], size: [0.28, 0.46], way: -90, color: 0xff4a24, power: 9, both: true, kind: 'lamp', own: true })),
  { at: [21.7, 0.95, -25.02], size: [0.5, 1.25], way: 0, color: 0xd6ecff, power: 2.6, kind: 'box', own: true }, { at: [13.24, 1.24, -21], size: [0.55, 0.68], way: 90, color: 0xfff0d0, power: 2.4, kind: 'box', own: true }, { at: [13.4, 2.62, -25], size: [0.28, 0.22], way: 30, color: 0x9ac4ff, power: 7, kind: 'box', own: true },
  // Every game lights whoever stands before it: a name on top, a picture under it. The claws hang in white light.
  ...STOOD.filter((t) => t.file.startsWith('arcade')).flatMap(({ file, x, y, z, turn }): Shine[] => {
    const color = [0xff3f8e, 0xffb21a, 0x35d0ff, 0x7dff9a][Number(file.slice(-1)) - 1];
    const [[u, v], [p, q]] = [placed(x, z, turn, 0, 0.2), placed(x, z, turn, 0, 0.15)];
    return [{ at: [u, y + 1.6, v], size: [0.68, 0.16], way: turn, color, power: 7, kind: 'box', own: true }, { at: [p, y + 1.2, q], size: [0.5, 0.38], way: turn, color, power: 4, kind: 'box', own: true }];
  }),
  ...STOOD.filter((t) => t.file === 'crane').map(({ x, y, z, turn }): Shine => { const [u, v] = placed(x, z, turn, 0, 0.47); return { at: [u, y + 1.35, v], size: [0.8, 0.8], way: turn, color: 0xfff0e4, power: 3.5, kind: 'box', own: true }; }),
  { at: [17.05, WALK + 1.28, -12.48], size: [1.4, 0.34], way: 180, color: 0xffe0c0, power: 2.4, kind: 'box', own: true },
  // Six trades in the mall, each in its own light, and its name in neon over the door.
  ...NAMES.map(([x, y, color]): Shine => ({ at: [x, y, 44.7], size: [4.6, 0.56], way: 180, color, power: 4.5, kind: 'box', own: true })),
  ...[...TRADES, ...FLEA].map(([file, y, x, z, turn]): Shine => {
    const [u, v] = placed(x, z, turn, 0, file === 'fishtank' ? 0.6 : 0.48);
    const [high, tall, wide, color, power] = ({ lampwall: [1.15, 1.8, 1.5, 0xffc07a, 3.4], sweets: [1.15, 1.8, 1.5, 0xffe2d4, 2.6], hatwall: [1.15, 1.8, 1.5, 0xffecd2, 2.4], tvwall: [1.15, 1.8, 1.5, 0xa9c4ff, 2.6], fishtank: [1.12, 0.6, 1.4, 0x5fb8ff, 3.4], records: [0.9, 0.1, 1, 0xffc890, 0.6] } as Record<string, [number, number, number, number, number]>)[file];
    return { at: [u, y + high, v], size: [wide, tall], way: turn, color, power, kind: 'box', own: true };
  }),
  ...[18.2, 19.8].map((x): Shine => ({ at: [x, 2.12, 46.8], size: [0.34, 0.34], way: 'down', color: 0xffcf98, power: 40, kind: 'lamp', own: true })),
  ...[-14.75, -13.1, -11.45, -9.8].map((x): Shine => ({ at: [x, DEEP + 1.15, 7.49], size: [1.5, 1.8], way: 180, color: 0xe8f4ff, power: 2.6, kind: 'box', own: true })),
  // Over the mechanic's bench, and the lamp in a cage under the car.
  { at: [-43.64, 2.7 + 2.05, 40.3], size: [0.5, 1.5], way: 'down', color: 0xe4f0ff, power: 12, kind: 'lamp', own: true }, { at: [RACK.x - 0.52, RACK.y + 0.6, RACK.z - 0.35], size: [0.14, 0.14], way: 'down', color: 0xffcc86, power: 60, kind: 'lamp', own: true },
  // The games are played in the dark, but not in that much of it.
  ...([[15.6, -24, 0xff4f9a, 1], [20.6, -24, 0x3fa8ff, 1], [14.6, -12.4, 0xffb06a, 0.9], [20, -12.2, 0xffa070, 0.9], [24.9, -17, 0xffb06a, 0.8], [17.6, -18, 0x3fc8ff, 0.8]] as const).map(([x, z, color, k]): Shine => lamp(x, 8.62, z, color, 62 * k)),
  // On the roofs, by the doors of the stairs.
  ...([[-44.5, 13.3, -22.9, 0.7], [25.4, 11.2, -17.1, 0.7], [16, 13.1, 43.6, 0.7], [30, 12.6, 47.4, 0.7], [-29, 11, 46.6, 0.8], [57, 9.7, -12.8, 0.6], [42, 10.3, -41.8, 0.6], [-43.7, 11.2, 20, 1.8], [-43.7, 11.2, 39, 1.8], [-24, 11.2, 47.7, 1.2]] as const).map(([x, y, z, k]): Shine => lamp(x, y, z, 0xe6efff, 62 * k)),
  ...SKY_SHINES,
];

/** Towers on the four corners, rising from their podiums, and those on the houses along the streets that go on. The rest of the city is src/content/mile. */
export const TOWERS: readonly Tower[] = ((): Tower[] => {
  const near: Omit<Tower, 'seed'>[] = [
    { x: -29, z: -22, w: 24, d: 18, h: 268, y: PODIUM, plan: 'curtain' },
    { x: 20.75, z: -39.5, w: 16.1, d: 20.6, h: 91.9, y: PODIUM, plan: 'homes', bare: true, gaps: GAPS }, { x: 55.5, z: -39.5, w: 12.6, d: 20.6, h: 124, y: PODIUM, plan: 'homes' },
    { x: 53.25, z: 30, w: 17.5, d: 38, h: 214, y: PODIUM, plan: 'spire' },
    { x: -53, z: 30, w: 17, d: 35, h: 236, y: PODIUM, plan: 'twins' },
    // On the houses along the streets that go on.
    { x: -21.6, z: -90, w: 15, d: 38, h: 150, y: 17, plan: 'homes' }, { x: 21.6, z: -92, w: 15, d: 36, h: 196, y: 20, plan: 'stepped' }, { x: -21.6, z: 92, w: 15, d: 36, h: 122, y: 20, plan: 'stack' }, { x: 21.6, z: 90, w: 15, d: 38, h: 172, y: 17, plan: 'frame' },
    { x: -96, z: -19.5, w: 38, d: 15, h: 134, y: 20, plan: 'frame' }, { x: -98, z: 19.5, w: 36, d: 15, h: 178, y: 17, plan: 'homes' }, { x: 98, z: -19.5, w: 36, d: 15, h: 160, y: 17, plan: 'stack' }, { x: 96, z: 19.5, w: 38, d: 15, h: 118, y: 20, plan: 'homes' },
  ];
  return near.map((t, i) => ({ ...t, seed: 400 + i }));
})();

/** Props without a box: over heads, flat on walls, or too low to stop at. */
const hung = (file: string, list: readonly (readonly [x: number, y: number, z: number, turn: number])[], size?: number): Prop[] => list.map(([x, y, z, turn]) => ({ file, at: [x, y, z], turn, size }));
const PROPS: readonly Prop[] = [
  ...STOOD.map(({ file, x, y, z, turn, size }): Prop => ({ file, at: [x, y, z], turn, size })),
  ...([['streetlamp', LAMPS], ['signal', SIGNALS], ['shelter', SHELTERS]] as const).flatMap(([file, list]) => list.map(([x, z, turn]): Prop => ({ file, at: [x, 0, z], turn }))),
  ...hung('chimepole', SIGNALS.slice(0, 2).map(([x, z, turn]) => [x, 0, z, turn])), ...BOOTHS.map(([x, y, z, turn]): Prop => ({ file: 'booth', at: [x, y, z], turn })), ...GATES.map((z): Prop => ({ file: 'gate', at: [-2.4, DEEP, z], turn: -90 })),
  ...hung('wallmap', MAPS), ...hung('corkboard', [[-38.3, 1.65, -20.12, 0], [-30.2, 1.65, -27, 0], [-29.7, WALK + 1.65, -27, 0]]), ...hung('banners', [[-23.3, 1.95, -33.7, 180], [-28.7, 1.95, -33.7, 180], [-20.6, WALK + 1.9, -33.7, 180], [-33.6, WALK + 1.9, -33.7, 180], [-32.8, WALK + 1.9, -27, 0]]),
  ...hung('plant-tall', [[-13.4, 0.02, -11.5, 20], [-35.3, 0.02, -33.1, 80], [-18.6, 0.02, -33.2, 140], [-13.4, WALK, -12, 200], [-31.2, WALK, -33.2, 30]]), ...hung('wallpics', [[-36.13, 1.7, -32.7, -90], [-33.4, 1.95, -27, 180]]),
  // The noodle shop: lamps over its tables, lanterns in front, its dishes on the wall, the regulars' bottles.
  ...hung('pendant', EATEN.map(([x, z], i) => [x, 3.6, z, i * 70])), ...hung('lantern', BULB_CORDS.flatMap((c) => c.bulbs).filter((b) => b.red).map(({ at: [x, y, z] }, i) => [x, y - 0.1, z, 55 * i] as const)), ...hung('lantern', CORDS.flatMap((c, k) => c.lanterns.map(([x, y, z], i) => [x, y, z, k * 90 + i * 23] as const))), ...hung('lantern', HUNG.map((z, i) => [AW - 0.45, 3.32, z, [-96, -84, -90][i]])),
  ...hung('condiments', [...EATEN.map(([x, z], i) => [x + 0.1, 0.74, z - 0.08, i * 50] as const), [19.66, 1.02, -19.05, -88], [19.66, 1.02, -16.3, -94]]),
  ...hung('menutags', [[22.47, 1.5, -21.7, -90]]), ...hung('keepshelf', [[22.477, 1.3, -13.8, -90]]), ...hung('noren', [[22.47, 2.2, -24, -90], [22.47, 2.2, -12, -90], [21.2, 2.4, -10.79, 180]]),
  ...hung('prizecase', [[17.05, WALK + 1.05, -12.27, 180]]),
  ...NAMES.map(([x, y], i): Prop => ({ file: `name${i + 1}`, at: [x, y, 44.9], turn: 180 })),
  ...hung('plant-tall', [[19.78, 0.02, 49.3, 0], [23.4, WALK, 46.1, 70], [23.5, 0.02, 46, 120], [46.9, WALK, 49.2, 40], [33.9, 0.02, 49.2, 200]]),
  // On the counters of the mall, and over them.
  ...hung('prizecase', [[29.6, 1.02, 46.8, 180]]), ...hung('tv', [[18.1, 1.02, 46.85, 200], [41.5, WALK + 1, 46.85, 160]]), ...hung('bowl', [[41.6, 1.02, 46.75, 40], [29.4, WALK + 1, 46.7, 10]]), ...hung('condiments', [[18.2, WALK + 1, 46.8, 90]]),
  ...hung('lantern', [[16, 3.9, 47.2, 0], [22.6, 3.9, 47.2, 30]]), ...hung('pendant', [[18.2, 3.6, 46.8, 0], [19.8, 3.6, 46.8, 90]]), ...hung('wallpics', [[29.6, WALK + 1.95, 49.69, 180]]),
  ...hung('wallfan', [[19.6, 2.62, -10.81, 180], [12.81, 7.9, -11.9, 90], [28.69, 7.9, -25, -90]]), ...hung('tv', [[13.3, 2.45, -25.2, 30]]),
  ...hung('cctv', [[-17.4, 3.5, -10.35, 0], [-26.4, 3.5, -10.35, 0], [-12.35, 3.5, -19.6, 90], [-12.35, 3.5, -25.2, 90], [-40.6, 2.7, -34.15, 180], [12.35, 3.3, -13.4, -90], [25.2, 4, 29.85, 180], [45.2, 4, 29.85, 180], [-13.85, 2.9, 21.2, 90], [-38, 9.6, -16.7, 180], [-23.85, -1.4, -5, 90], [16.9, -1.5, 5.85, 180], [39.85, -1.4, 4.6, -90], [-4.5, -1.4, -13.3, 0], [33.2, 4.4, -10.3, 0]]),
  ...hung('transformer', [[28.95, 4.1, -25, 90], [31.95, 4.4, -12, -90], [46.1, 5, -42, 90], [-46.15, 5.4, -20, -90], [-62.1, 5, 16, -90]]),
  ...hung('hood', [[25.4, 3, -26.15, 180], [29.1, 3, -17.6, 90], [22.2, 3, -50.15, 180], [44, 3, -50.15, 180]]),
  ...([[29.05, 1.35, -14.6, 90], [31.95, 1.35, -21.8, -90], [12.4, 1.35, -30.2, -90], [46.1, 1.35, -32.4, 90], [-62.1, 1.35, 14.4, -90], [61.95, 1.4, -27.5, 90], [-25.4, 1.35, -50.1, 180], [34, 1.35, -50.1, 180]] as const).flatMap(([x, y, z, turn]) => [0, 1, 2, 3, 4, 5].map((i): Prop => {
    const a = (turn * Math.PI) / 180;
    const along = (i >> 1) * 0.3;
    return { file: 'meter', at: [x + Math.cos(a) * along, y + (i % 2) * 0.42, z - Math.sin(a) * along], turn };
  })),
  ...hung('manhole', [[-3.4, ROAD, -22, 0], [3.2, ROAD, 27, 40], [1.4, ROAD, -44, 80], [-24, ROAD, 1.6, 10], [30, ROAD, -1.8, 60], [52, ROAD, 2, 30], [-46, ROAD, -2.4, 0], [30.4, 0, -28, 20], [47.6, 0, -36, 70], [-28, 0, -35.5, 0]].map(([x, y, z, t]) => [x, y + 0.012, z, t] as const)),
];

const VENTS: Area['vents'] = [
  // Grates: the station breathes out through the street.
  [-10.2, 0, -21, 1.4, 4.2, 0.55], [9.8, 0, -24.6, 1.2, 3.2, 0.4], [22, 0, -8.6, 1.3, 3.8, 0.5], [13.4, 0, 21, 1.4, 4, 0.5], [-24, 0, 8.6, 1.3, 3.6, 0.45], [3, ROAD, -33, 1.5, 4.6, 0.5], [-3.6, ROAD, 24, 1.4, 4.2, 0.45], [40, ROAD, 2.4, 1.4, 4.4, 0.5], [-40, ROAD, -3, 1.4, 4, 0.4],
  // Alleys and kitchens.
  [30.4, 0, -19, 1.3, 4.4, 0.6], [47.4, 0, -34, 1.4, 4.6, 0.6], [36, 0, -27.6, 1.2, 3.6, 0.5], [-31, 0, -35.5, 1.4, 4.4, 0.6], [25.4, 3.2, -26.9, 0.7, 2.6, 0.55], [24.4, 1.1, -18.6, 0.45, 1.4, 0.6], [24.4, 1.1, -16.2, 0.45, 1.4, 0.5],
  ...([[26.5, 14.6], [39.6, 19], [41, -14.4], [50, -22.6]] as const).map(([x, z]): Area['vents'][number] => [x + 0.5, 1, z, 0.4, 1.3, 0.55]),
  // Roofs.
  [20.4, 10.9, -13.4, 1.3, 4.4, 0.5], [57, 9.9, -15, 1.4, 4.6, 0.5], [37.4, 9.2, -13, 1.1, 3.6, 0.4], [39.5, 12.8, 36, 1.4, 4.6, 0.5], [42, 10.5, -44, 1.2, 4, 0.45], [-15.2, 2.3, 43.5, 0.8, 2.4, 0.4],
  ...SKY_VENTS,
  // The way around, and the track.
  [-64.8, 0, -27, 1.4, 4.4, 0.5], [65, 0, 33, 1.4, 4.4, 0.5], [-20, 0, 53, 1.4, 4.2, 0.5], [34, 0, -53, 1.4, 4.4, 0.5], [0.6, -5.5, -8.4, 1.2, 2.6, 0.4], [39, -5.5, -8.4, 1.2, 2.6, 0.35],
];
const MISTS: Area['mists'] = [
  [0, ROAD, 0, 9, 0.8, 0.1], [0, ROAD, -30, 9, 1, 0.13], [0, ROAD, 32, 9, 1, 0.13], [-38, ROAD, 0, 10, 0.9, 0.12], [38, ROAD, 0, 10, 0.9, 0.12], [30.5, 0, -24, 5, 1.1, 0.18], [47.5, 0, -40, 5.5, 1.1, 0.18], [40, 0, -27.5, 6, 1, 0.16], [-29, 0, -35.5, 7, 1.1, 0.18],
  [-54, 0, -30, 9, 1.1, 0.16], [56, 0, 20, 8, 0.8, 0.12], [-50, 0, -53, 9, 1.1, 0.16], [44, 0, 53, 9, 1.1, 0.16], [-65, 0, 34, 7, 1, 0.16], [65, 0, -34, 7, 1, 0.16], [0, ROAD, -76, 12, 1.6, 0.16], [0, ROAD, 76, 12, 1.6, 0.16], [-88, ROAD, 0, 12, 1.6, 0.16], [88, ROAD, 0, 12, 1.6, 0.16],
  [20, -5.5, -8.4, 9, 0.9, 0.14], [-15, PODIUM, -18, 5, 0.6, 0.09], [24, PODIUM, 44, 7, 0.6, 0.09], [-28, DECK_TOP, 28, 8, 0.5, 0.08],
];
/** Cars in the air go along the streets, one way on each side, and over the roofs. */
const LANES: readonly Lane[] = [
  { at: [-4.5, 25, 0], way: 0, long: 430, speed: 20, cars: 22 }, { at: [4.5, 29, 0], way: 180, long: 430, speed: 22, cars: 22 },
  { at: [0, 33, 3.6], way: 90, long: 430, speed: 21, cars: 20 }, { at: [0, 37, -3.6], way: -90, long: 430, speed: 23, cars: 20 },
  // Between the storeys of the mile's own traffic. Around the corners, towers are in the way.
  { at: [-4, 61, 0], way: 180, long: 900, speed: 29, cars: 40 }, { at: [4, 65.5, 0], way: 0, long: 900, speed: 31, cars: 40 }, { at: [0, 72, -4], way: 90, long: 900, speed: 30, cars: 38 }, { at: [0, 76, 4], way: -90, long: 900, speed: 28, cars: 38 },
  { at: [-4, 104, 0], way: 180, long: 1200, speed: 38, cars: 36 }, { at: [0, 110, 4], way: -90, long: 1200, speed: 40, cars: 36 },
];

const FAR_SIGNS: Area['farSigns'] = [
  [-29, 96, -12.6, 5, 26, 0, 0x3df0ff], [-16.6, 70, -22, 9, 3, 90, 0xff2d3d], [44.1, 88, 30, 5, 28, -90, 0xff4fa0], [53, 66, 10.6, 9, 3, 180, 0xffa21f], [-44.2, 90, 38, 5, 24, 90, null], [20.8, 70, -28.9, 8, 2.6, 0, null], [55.5, 88, -28.9, 4, 20, 0, 0xff5a1f],
  [-13.9, 48, -84, 4, 20, 90, 0xff5a8a], [13.9, 62, -96, 5, 26, -90, 0xffd23f], [13.9, 34, -80, 9, 3, -90, 0x35e0c0], [-13.9, 52, 86, 9, 3, 90, 0xff2f8e], [13.9, 44, 92, 4, 20, -90, 0x6a8dff], [-13.9, 30, 104, 4, 12, 90, 0xffa21f],
  [-88, 40, -11.8, 9, 3, 0, 0xff1f3a], [-102, 56, 11.8, 4, 22, 180, 0x35ff8e], [90, 38, -11.8, 4, 18, 0, 0x20d4ff], [102, 46, 11.8, 9, 3, 180, 0xff8a1c],
];

export const CROSSING: Area = {
  id: 'crossing', boxes: DISTRICT, doors: DISTRICT_DOORS, entrances: [...DISTRICT_ENTRANCES, ...DISTRICT_BACKS, ...LOT_ENTRANCES], lifts: [...DISTRICT_LIFTS, ...LOT_LIFTS],
  sheet: { density: 6, width: 4096, most: 1200, deep: true, between: 1e9 },
  home: AIR,
  grids: [{ x0: -69, y0: -5.4, z0: -57, cell: 1.25, nx: 110, ny: 15, nz: 92 }, { x0: -48, y0: SKYDECK - 2.5, z0: -53.25, cell: 1.25, nx: 110, ny: 15, nz: 22 }], between: 1e9, high: 60,
  rooms: ROOMS,
  under: [
    [[-46, -0.1, -34], [-AW, PODIUM - 0.3, -CW]], [[AW, -0.1, -26], [29, 8.72, -CW]], [[HALL[0], -0.1, HALL[1]], [HALL[2], HALL_ROOF - 0.28, HALL[3]]], [[14, -0.1, 30], [62, PODIUM - 0.3, 50]],
    [[-44, -0.1, 12], [-14, LEVELS[3] - 0.28, 48]], [[-45, -6, -40], [41, -0.45, 24]], [[44, -0.1, CW], [62, PODIUM - 0.3, 30]],
  ],
  // Mirrors see the crossing as it is from its middle, under the ring.
  // Up on the skywalk nobody sees the lamps under it.
  // And up on the roof, everything is far away.
  mirror: (y) => y > 60 ? { lo: [-60, 20, -130], hi: [110, 220, 60], eye: [20.75, SKYDECK + 2.2, -33] } : ({ lo: [-AW, ROAD, -CW - 14], hi: [AW, 24, CW + 14], eye: [0, y > 6.4 ? 7.6 : 2.6, 0] }),
  wet: (y, z, x) => (y > SKYDECK - 3 && Math.hypot(x - SKY.x, z - SKY.z) < 45 ? SKYDECK : y < -2 ? DEEP : ROAD),
  shade: { half: 86, x: 0, z: 0 },
  shines: SHINES, props: PROPS, vents: VENTS, mists: MISTS, lanes: LANES, farSigns: FAR_SIGNS, towers: TOWERS, middle: [0, 0], mile: true,
};
