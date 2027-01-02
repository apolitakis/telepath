import { rooms } from './flat.ts';
import { SKY_BOXES, SKY_STOOD, SKYDECK } from './skydeck.ts';
import { box, rim, stairs as steps, wall, type Box, type DoorDef, type Extra, type Hole, type Skin } from './shape.ts';

/**
 * The crossing: two wide streets and a skyscraper on every corner, 136 by 112 meters. North is -z.
 *
 *    park  |  the Registry    |  a  |  old houses, narrow alleys,
 *          |  lobby, 2 floors |  v  |  noodles, a covered market
 *    ------+---- skywalk ring over the crossing, station under it ------
 *    twins |  parking house   |  e  |  station square, a tower on stilts
 *          |  4 decks         |     |  over it, and a mall of 2 floors
 *
 * Three levels join all four corners: the station below, the street, and the skywalk. Over them run the roofs, by planks and bridges.
 */

/** Half the avenue's road, and where the houses start. The same for the street that crosses it. */
export const AV = 7, AW = 12.5, CR = 5.5, CW = 10.5;
/** Where the houses end, and where the way around them does. */
export const LOT = [62, 50] as const, EDGE = [68, 56] as const;
/** The road lies a curb lower than the pavement. */
export const ROAD = -0.15;
/** The station's floor, the skywalk, and the tops of the podiums. */
export const DEEP = -4.5, WALK = 5.4, PODIUM = 10.8, DECK_TOP = 8.1;

/** What stands in the rooms. The dress draws each where its box is, by its kind. */
export type PieceKind = 'desk-stone' | 'gate' | 'bench' | 'shelf' | 'table' | 'units' | 'desk' | 'stool' | 'empties' | 'till' | 'kiosk';
export const PIECES: { kind: PieceKind; box: Box }[] = [];
function piece(kind: PieceKind, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box {
  const b = box(x0, y0, z0, x1, y1, z1, 'metal', { own: true });
  PIECES.push({ kind, box: b });
  return b;
}

/** Every flight of stairs, so that the dress can give it sides, an underside and edges. */
export const FLIGHTS: Parameters<typeof steps>[] = [];
function stairs(...how: Parameters<typeof steps>): Box[] {
  FLIGHTS.push(how);
  return steps(...how);
}

type Rect = readonly [x0: number, z0: number, x1: number, z1: number];

/** A rectangle with holes, as a few smaller ones. */
function cut(r: Rect, holes: readonly Rect[]): Rect[] {
  let out: Rect[] = [r];
  for (const [a0, b0, a1, b1] of holes) out = out.flatMap(([x0, z0, x1, z1]): Rect[] => {
    if (a0 >= x1 || a1 <= x0 || b0 >= z1 || b1 <= z0) return [[x0, z0, x1, z1]];
    const [n, s] = [Math.max(z0, b0), Math.min(z1, b1)];
    return ([[x0, z0, x1, n], [x0, s, x1, z1], [x0, n, Math.max(x0, a0), s], [Math.min(x1, a1), n, x1, s]] as Rect[]).filter(([p, q, u, v]) => u - p > 1e-6 && v - q > 1e-6);
  });
  return out;
}
const slab = (r: Rect, y0: number, y1: number, skin: Skin, holes: readonly Rect[] = [], extra?: Extra): Box[] => cut(r, holes).map(([x0, z0, x1, z1]) => box(x0, y0, z0, x1, y1, z1, skin, extra));
/** Bays of glass along a wall, with piers between them, leaving out what is taken. */
const bays = (from: number, to: number, wide: number, pier: number, bottom: number, top: number, taken: readonly (readonly [number, number])[] = []): Hole[] => {
  const n = Math.max(1, Math.round((to - from) / wide));
  const w = (to - from) / n;
  return Array.from({ length: n }, (_, i): Hole => [from + i * w + pier / 2, from + (i + 1) * w - pier / 2, bottom, top, 'glass']).filter(([a, b]) => taken.every(([p, q]) => b <= p || a >= q));
};
/** A glass balustrade with a steel rail on it. */
const rail = (way: 'x' | 'z', at: number, from: number, to: number, y: number): Box[] => [
  ...wall(way, at, from, to, y, y + 0.98, 'glass', [], 0.025).map((b) => ({ ...b, clear: true })),
  ...wall(way, at, from, to, y + 0.98, y + 1.04, 'metal', [], 0.04).map((b) => ({ ...b, clear: true })),
];
const post = (x: number, z: number, y0: number, y1: number, r: number, skin: Skin = 'trim'): Box => box(x - r, y0, z - r, x + r, y1, z + r, skin);
const lamp = (x: number, y: number, z: number, w: number, d: number): Box => box(x - w / 2, y - 0.07, z - d / 2, x + w / 2, y, z + d / 2, 'lamp');
/** A smooth ramp is made of steps nobody feels. The dress draws one sheet over them. */
const ramp = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number): Box[] => {
  const n = Math.round((y1 - y0) / 0.1);
  return Array.from({ length: n }, (_, i) => box(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n - 0.25, z0, x0 + ((x1 - x0) * (i + 1)) / n, y0 + ((y1 - y0) * (i + 1)) / n, z1, 'road', { hidden: true }));
};

// --- The ground, with the ways down to the station cut out of it ---

/** Where stairs come up: the hole, and which way they climb. */
export const EXITS = [
  { at: [17, 14, 21, 22.5], way: '+z' }, { at: [-42, -9.7, -33, -7.5], way: '-x' }, { at: [8.5, -36.5, 10.7, -28], way: '-z' }, { at: [-20, 12, -17.5, 20.5], way: '+z' },
] as const;
const HOLES: readonly Rect[] = EXITS.map((e) => e.at);
const [EX, EZ] = EDGE;
const FAR = 118;
const ground: Box[] = [
  // Streets go on past the barriers, until the haze has them.
  box(-AV, -0.5, -FAR, AV, ROAD, FAR, 'road'),
  box(-FAR, -0.5, -CR, -AV, ROAD, CR, 'road'), box(AV, -0.5, -CR, FAR, ROAD, CR, 'road'),
  ...([[-FAR, -CW, -AV, -CR], [-FAR, CR, -AV, CW], [AV, -CW, FAR, -CR], [AV, CR, FAR, CW], [-AW, -FAR, -AV, -CW], [AV, -FAR, AW, -CW], [-AW, CW, -AV, FAR], [AV, CW, AW, FAR]] as Rect[]).flatMap((r) => slab(r, -0.5, 0, 'paving', HOLES)),
  // The four lots, and the way around them.
  ...([[-62, -50, -AW, -CW], [AW, -50, 62, -CW], [-62, CW, -AW, 50], [AW, CW, 62, 50]] as Rect[]).flatMap((r) => slab(r, -0.5, 0, 'paving', HOLES)),
  ...([[-EX, -EZ, -AW, -50], [AW, -EZ, EX, -50], [-EX, 50, -AW, EZ], [AW, 50, EX, EZ], [-EX, -50, -62, -CW], [62, -50, EX, -CW], [-EX, CW, -62, 50], [62, CW, EX, 50]] as Rect[]).flatMap((r) => slab(r, -0.5, 0, 'road')),
];

// --- The houses around it ---

/** Houses past the way around: x and z of two corners, how high, and what they are made of. */
export const AROUND: readonly (readonly [number, number, number, number, number, Skin])[] = [
  [-EX, -EZ - 6, -48, -EZ, 20, 'plaster'], [-48, -EZ - 6, -30, -EZ, 14, 'plaster3'], [-30, -EZ - 6, -AW, -EZ, 23, 'plaster2'],
  [AW, -EZ - 6, 27, -EZ, 17, 'plaster3'], [27, -EZ - 6, 47, -EZ, 26, 'plaster'], [47, -EZ - 6, EX, -EZ, 14, 'plaster2'],
  [-EX, EZ, -46, EZ + 6, 17, 'plaster3'], [-46, EZ, -28, EZ + 6, 26, 'plaster2'], [-28, EZ, -AW, EZ + 6, 14, 'plaster'],
  [AW, EZ, 30, EZ + 6, 23, 'plaster'], [30, EZ, 52, EZ + 6, 14, 'plaster3'], [52, EZ, EX, EZ + 6, 20, 'plaster2'],
  [-EX - 6, -EZ - 6, -EX, -34, 17, 'plaster2'], [-EX - 6, -34, -EX, -CW, 23, 'plaster3'], [-EX - 6, CW, -EX, 32, 20, 'plaster'], [-EX - 6, 32, -EX, EZ + 6, 14, 'plaster2'],
  [EX, -EZ - 6, EX + 6, -30, 23, 'plaster'], [EX, -30, EX + 6, -CW, 14, 'plaster2'], [EX, CW, EX + 6, 30, 17, 'plaster3'], [EX, 30, EX + 6, EZ + 6, 26, 'plaster'],
];
/** Where the houses along the streets go on, out of the crossing. The mile in src/content/mile draws those. */
export const ALONG = { x0: EX + 6, z0: EZ + 6, far: FAR } as const;
const around: Box[] = AROUND.map(([x0, z0, x1, z1, h, skin]) => box(x0, -0.5, z0, x1, h, z1, skin));

// --- North-west: the Registry, which keeps what people remember ---

const [RX0, RX1, RZ0, RZ1] = [-46, -AW, -34, -CW];
/** Each level's walls start at its slab's underside. */
const M0 = WALK - 0.3;
const TOP = PODIUM - 0.3;
/** Where stairs go through a floor. */
const BACK_STAIRS: Rect = [-45.5, -32, -43.6, -23.5];
/** The shafts of the lifts. */
export const LIFTS = [-36, -27, -28, -20] as const;
/** The locked room. */
export const VAULT = [-42, -16.5, -36.1, -10.8] as const;
const registry: Box[] = [
  box(RX0, 0, RZ0, RX1, 0.02, RZ1, 'floor'),
  ...wall('x', RZ1 - 0.15, RX0, RX1, 0, M0, 'plaster2', [...bays(-36, RX1, 3.35, 0.45, 0.35, 4.5, [[-25, -18.8]]), [-24.4, -19.4, 0, 3.1]]),
  ...wall('x', RZ1 - 0.15, RX0, RX1, M0, TOP, 'plaster2', [...bays(-36, -18, 3, 0.35, 0.9, 4.9), [-17, -14.2, 0.3, 3.1], [-40, -38.6, 1.2, 2.6]]),
  ...wall('z', RX1 - 0.15, RZ0 + 0.3, RZ1 - 0.3, 0, M0, 'plaster2', [...bays(RZ0 + 0.3, RZ1 - 0.3, 3.3, 0.45, 0.35, 4.5, [[-24.2, -20.8]]), [-24, -21, 0, 3.1]]),
  ...wall('z', RX1 - 0.15, RZ0 + 0.3, RZ1 - 0.3, M0, TOP, 'plaster2', bays(RZ0 + 0.3, RZ1 - 0.3, 3.3, 0.35, 0.9, 4.9)),
  ...wall('x', RZ0 + 0.15, RX0, RX1, 0, TOP, 'plaster2', [[-42.6, -41.2, 0, 2.2]]),
  ...wall('z', RX0 + 0.15, RZ0 + 0.3, RZ1 - 0.3, 0, TOP, 'plaster2'),
  // Behind the lobby, downstairs: where records come in, and where guards sit.
  ...wall('z', -36, RZ0 + 0.3, RZ1 - 0.3, 0, M0, 'plaster', [[-31.4, -30.2, 0, 2.2], [-15.4, -14.2, 0, 2.2]], 0.12),
  ...wall('x', -20, RX0 + 0.3, -36.12, 0, M0, 'plaster', [[-41, -39.8, 0, 2.2]], 0.12),
  // Lifts nobody without a card gets into.
  box(LIFTS[0], 0, LIFTS[1], LIFTS[2], TOP, LIFTS[3], 'plaster2'),
  // The gallery around the hall.
  ...slab([RX0 + 0.3, RZ0 + 0.3, -36, RZ1 - 0.3], M0, WALK, 'floor', [BACK_STAIRS]),
  box(-36, M0, RZ0 + 0.3, RX1 - 0.3, WALK, -27, 'floor'), box(-18, M0, -27, RX1 - 0.3, WALK, RZ1 - 0.3, 'floor'),
  ...rail('z', -35.95, -20, RZ1 - 0.3, WALK), ...rail('z', -18.05, -27, RZ1 - 0.3, WALK), ...rail('x', -27.05, -28, -26.5, WALK), ...rail('x', -27.05, -23, -18, WALK),
  ...rail('z', -43.55, -32, -23.5, WALK),
  ...stairs(-26.5, -27, -23, -18, 0.02, WALK, '-z', 'trim'),
  ...stairs(-45.4, -32, -43.7, -23.5, 0.02, WALK, '-z', 'metal'), ...stairs(-45.4, -32, -43.7, -23.5, WALK, PODIUM, '-z', 'metal'),
  // The locked room, and what it is for.
  ...wall('x', VAULT[1], VAULT[0], -36, WALK, TOP, 'plaster', [[-38.6, -37.4, 0, 2.2]], 0.12),
  ...wall('z', VAULT[0], VAULT[1] + 0.12, RZ1 - 0.3, WALK, TOP, 'plaster', [], 0.12), ...wall('z', -36.2, VAULT[1] + 0.12, RZ1 - 0.3, WALK, TOP, 'plaster', [], 0.1),
  box(-39.7, WALK, -14.2, -38.5, WALK + 0.95, -13, 'prize', { own: true }),
  // The lobby's desk and gates, benches, and columns two floors high.
  piece('desk-stone', -21.6, 0, -17.4, -17, 1.1, -16.5), piece('desk-stone', -21.6, 0, -16.5, -20.8, 1.1, -14.6),
  ...[-34.6, -33.4, -32.2, -31, -29.8, -28.6, -27.4].map((x) => piece('gate', x - 0.14, 0, -18.6, x + 0.14, 1.02, -17.3)),
  ...[[-18, -12.6], [-18, -20], [-18, -27], [-27, -12.6], [-35.4, -12.6]].map(([x, z]) => post(x, z, 0.02, TOP, 0.35)),
  ...[-31.5, -14.6].map((x) => piece('bench', x - 0.9, 0, -13.2, x + 0.9, 0.45, -12.5)),
  ...[-29.5, -26.4].map((z) => piece('bench', -14.1, 0, z - 0.9, -13.4, 0.45, z + 0.9)),
  // Shelves and desks.
  ...[-44.2, -41.8, -39.4].map((x) => piece('shelf', x - 0.3, 0, -18.6, x + 0.3, 2.2, -12.4)),
  piece('table', -40.6, 0, -24.8, -38.8, 0.74, -23.4), piece('units', -37, 0, -28, -36.3, 0.92, -21),
  ...[[-33, -30.6], [-28, -30.6], [-23, -30.6], [-40, -21], [-40, -27]].map(([x, z]) => piece('desk', x - 0.8, WALK, z - 0.45, x + 0.8, WALK + 0.76, z + 0.45)),
  // A ledge under the south windows, from the skywalk to the one that won't shut.
  box(-41, WALK - 0.2, RZ1, -18, WALK, RZ1 + 0.55, 'trim'),
  // The roof garden around the tower's foot.
  ...slab([RX0, RZ0, RX1, RZ1], TOP, PODIUM, 'roof', [BACK_STAIRS]),
  ...rim(RX0, RZ0, RX1, RZ1, PODIUM, 1.05, 'trim', { e: [[-24.8, -22.8, 0, 1.05]] }),
  box(-41, PODIUM, -31, -17, 60, -13, 'plaster2', { hidden: true }),
  box(-45.6, PODIUM, -23.5, -43.4, PODIUM + 2.6, -23.3, 'metal'), box(-43.55, PODIUM, -32, -43.4, PODIUM + 2.6, -23.5, 'metal'), box(-45.7, PODIUM + 2.6, -32.2, -43.3, PODIUM + 2.75, -23.2, 'metal'),
  ...[[-16.6, -32.6, -14.4, -30.2], [-16.6, -20, -14.4, -16], [-38, -12.6, -32, -11.4], [-28, -12.6, -22, -11.4]].map(([x0, z0, x1, z1]) => box(x0, PODIUM, z0, x1, PODIUM + 0.6, z1, 'planter')),
  // An annex behind a service alley.
  box(RX0, 0, -50, RX1, 14, -37, 'plaster3'),
  // The park beside it: beds, a hut with a transformer, and a low wall to sit on.
  box(-60.5, 0, -48.5, -54, 3.2, -42.5, 'plaster3'),
  ...[[-59, -38, -50, -35.6], [-59, -29, -56.6, -18], [-51.4, -29, -49, -18]].map(([x0, z0, x1, z1]) => box(x0, 0, z0, x1, 0.55, z1, 'planter')),
  box(-55.4, 0, -25.2, -52.6, 0.4, -21.8, 'trim'),
  ...wall('x', -11, -61.8, -57, 0, 0.9, 'trim'), ...wall('x', -11, -51, -46, 0, 0.9, 'trim'),
];

// --- North-east: old houses, and alleys between them ---

/** A tower of flats: a broad foot of 16 meters, and over it a cross, as its plan `homes` is drawn. */
function cross(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, skin: Skin): Box[] {
  const [x, z, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, ((x1 - x0) / 2) * 0.45, ((z1 - z0) / 2) * 0.45];
  const foot = PODIUM + 16;
  return [
    ...(y0 < foot ? [box(x0, y0, z0, x1, foot, z1, skin, { hidden: true })] : []),
    box(x0, Math.max(y0, foot), z - d, x1, y1, z + d, skin, { hidden: true }), box(x - w, Math.max(y0, foot), z0, x + w, y1, z1, skin, { hidden: true }),
  ];
}

const NOODLE: Rect = [AW, -26, 29, -CW];
const UP_STAIRS: Rect = [26.6, -23.5, 28.5, -14.5];
const ROOF_STAIRS: Rect = [24.5, -23.5, 26.3, -17.5];
const LOW_ROOF = 9;
export const HALL = [32, -26, 62, -CW] as const;
export const HALL_ROOF = 7.8;
/** Stalls in the covered market, and on the station square: x, z and which way they lie. */
export const DISTRICT_STALLS = [
  [36.5, -22.6, 'x'], [41, -22.6, 'x'], [50, -22.6, 'x'], [54.5, -22.6, 'x'], [36.5, -14.4, 'x'], [41, -14.4, 'x'], [50, -14.4, 'x'], [54.5, -14.4, 'x'], [39, -18.5, 'x'], [52.4, -18.5, 'x'],
  [26.5, 14.6, 'x'], [31, 16.8, 'x'], [35.6, 14.8, 'z'], [39.6, 19, 'z'], [26, 24.6, 'x'], [32, 25.6, 'x'],
] as const;
const stall = ([x, z, way]: readonly [number, number, 'x' | 'z']): Box[] => {
  const [w, d] = way === 'x' ? [1.7, 0.95] : [0.95, 1.7];
  return [
    box(x - w, 0, z - d * 0.55, x + w, 0.92, z + d * 0.55, 'crate'),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => box(x + i * w - 0.05, 0, z + j * d - 0.05, x + i * w + 0.05, 2.5, z + j * d + 0.05, 'wood')),
    box(x - w - 0.35, 2.5, z - d - 0.35, x + w + 0.35, 2.62, z + d + 0.35, 'cloth', { hidden: true }),
  ];
};
/** Where the noodle shop's guests eat. */
export const EATING = [[15, -24.8, 16.6, -23.8], [18.4, -24.8, 20, -23.8], [14.6, -12.6, 16.2, -11.6], [18.2, -12.6, 19.8, -11.6]] as const;
/** Arcade cabinets: two rows back to back, and one along the wall. Which game, and which way it looks. */
const GAMES: readonly (readonly [game: 1 | 2 | 3 | 4, x: number, z: number, turn: number])[] = [
  ...([1, 3, 2, 4, 1, 2, 3] as const).map((n, i) => [n, 14.2 + i * 1.1, -24.95, 0] as const),
  ...([4, 2, 3, 1] as const).map((n, i) => [n, 19 + i * 1.1, -18.4, 0] as const), ...([3, 1, 4, 2] as const).map((n, i) => [n, 19 + i * 1.1, -19.24, 180] as const),
];
/** Boxes full of plush moles, with a claw that lets go. */
const CRANES = [[20.9, -11.55], [21.95, -11.55], [23, -11.55]] as const;
const houses: Box[] = [
  // The noodle shop. Its roof is the floor of the arcade.
  box(NOODLE[0], 0, NOODLE[1], NOODLE[2], 0.02, NOODLE[3], 'floor'),
  ...wall('z', AW + 0.15, -26, -CW, 0, 3.6, 'plaster', [[-20.6, -14, 0.95, 3], [-23, -21.4, 0, 2.5]]),
  ...wall('x', -CW - 0.15, AW + 0.3, 29, 0, 3.6, 'plaster', [[20.4, 22, 0, 2.4], [14, 18.6, 0.9, 2.9, 'glass']]),
  ...wall('z', 29 - 0.15, -26, -CW - 0.3, 0, 3.6, 'plaster', [[-13.4, -12.2, 0, 2.2]]),
  ...wall('x', -25.85, AW + 0.3, 28.7, 0, 3.6, 'plaster', [[23.6, 24.8, 0, 2.2]]),
  ...wall('z', 22.6, -25.7, -10.8, 0, 3.6, 'tile', [[-24.6, -23.4, 0, 2.2], [-20, -15, 1.05, 2.5], [-12.6, -11.4, 0, 2.2]], 0.12),
  box(19.4, 0, -20.6, 20.4, 1.02, -14, 'counter'),
  ...[-20, -18.5, -17, -15.5].map((z) => piece('stool', 18.5, 0, z - 0.2, 18.9, 0.62, z + 0.2)),
  ...EATING.map(([x0, z0, x1, z1]) => piece('table', x0, 0, z0, x1, 0.74, z1)),
  ...slab([AW, -26, 29, -CW], 3.6, WALK, 'roof', [UP_STAIRS]),
  ...stairs(UP_STAIRS[0], UP_STAIRS[1], UP_STAIRS[2], UP_STAIRS[3], 0.02, WALK, '-z', 'wood'),
  // The arcade over it, straight off the skywalk.
  ...wall('z', AW + 0.15, -26, -CW, WALK, LOW_ROOF - 0.3, 'plaster', [[-17, -14.2, 0, 2.8], [-24.6, -18.6, 0.9, 2.6, 'glass']]),
  ...wall('x', -CW - 0.15, AW + 0.3, 29, WALK, LOW_ROOF - 0.3, 'plaster', [[14.4, 20, 0.9, 2.6, 'glass']]),
  ...wall('z', 29 - 0.15, -26, -CW - 0.3, WALK, LOW_ROOF - 0.3, 'plaster'), ...wall('x', -25.85, AW + 0.3, 28.7, WALK, LOW_ROOF - 0.3, 'plaster'),
  ...rail('z', UP_STAIRS[0] - 0.05, UP_STAIRS[1], UP_STAIRS[3], WALK), ...rail('x', UP_STAIRS[3] + 0.05, UP_STAIRS[0], 28.7, WALK),
  piece('desk-stone', 13.4, WALK, -12.6, 18, WALK + 1.05, -11.9),
  ...stairs(ROOF_STAIRS[0], ROOF_STAIRS[1], ROOF_STAIRS[2], ROOF_STAIRS[3], WALK, LOW_ROOF, '-z', 'metal'),
  ...slab([AW, -26, 29, -CW], LOW_ROOF - 0.3, LOW_ROOF, 'roof', [ROOF_STAIRS]),
  ...rim(AW, -26, 29, -CW, LOW_ROOF, 0.6, 'trim', { w: [[-24.6, -23, 0, 0.6]], e: [[-20.6, -19, 0, 0.6]] }),
  box(ROOF_STAIRS[2], LOW_ROOF, -23.5, ROOF_STAIRS[2] + 0.12, LOW_ROOF + 2.3, -17.5, 'metal'), box(24.38, LOW_ROOF, -23.5, 24.5, LOW_ROOF + 2.3, -17.5, 'metal'), box(24.3, LOW_ROOF + 2.3, -23.7, 26.5, LOW_ROOF + 2.42, -17.3, 'metal'), box(24.5, LOW_ROOF, -17.5, 26.3, LOW_ROOF + 2.3, -17.38, 'metal'),
  box(19, LOW_ROOF, -14.6, 22, LOW_ROOF + 1.9, -12.4, 'metal'),
  // From here a pipe bridge goes over the avenue to the Registry's roof.
  ...stairs(12.8, -24.6, 16.8, -23, LOW_ROOF, PODIUM, '-x', 'metal'), box(-AW, PODIUM - 0.3, -24.6, AW + 0.3, PODIUM, -23, 'pipe'),
  ...rail('x', -24.55, -AW, AW, PODIUM), ...rail('x', -23.05, -AW, AW, PODIUM),
  // The covered market.
  box(HALL[0], 0, HALL[1], HALL[2], 0.02, HALL[3], 'floor'),
  ...wall('x', -CW - 0.15, 32, 62, 0, HALL_ROOF - 0.3, 'plaster3', [[34, 39, 0, 4.2], [44, 49, 0, 4.2], [54, 59, 0, 4.2]]),
  ...wall('x', -25.85, 32, 62, 0, HALL_ROOF - 0.3, 'plaster3', [[35, 38, 0, 3], [45, 48, 0, 3], [55, 58, 0, 3]]),
  ...wall('z', 32.15, -25.7, -10.8, 0, HALL_ROOF - 0.3, 'plaster3', [[-20, -16.6, 0, 3.4]]), ...wall('z', 61.85, -25.7, -10.8, 0, HALL_ROOF - 0.3, 'plaster3', [[-20, -16.6, 0, 3.4]]),
  ...[38.8, 45.6, 48.6, 57.2].flatMap((x) => [-21, -16].map((z) => post(x, z, 0.02, HALL_ROOF - 0.3, 0.22, 'metal'))),
  ...slab([32, -26, 62, -CW], HALL_ROOF - 0.3, HALL_ROOF, 'roof', [[43, -19.6, 51, -17]]), ...rim(43, -19.6, 51, -17, HALL_ROOF, 0.4, 'trim').slice(0),
  ...rim(32, -26, 62, -CW, HALL_ROOF, 0.6, 'trim', { w: [[-20.6, -19, 0, 0.6]], n: [[35.6, 37.2, 0, 0.6]] }),
  box(36, HALL_ROOF, -14, 39, HALL_ROOF + 1.4, -12, 'metal'),
  ...DISTRICT_STALLS.slice(0, 10).flatMap(stall),
  // Steps and a plank from its roof to the arcade's.
  ...stairs(32.4, -20.6, 34.8, -19, HALL_ROOF, LOW_ROOF, '-x', 'metal'), box(28.7, LOW_ROOF - 0.12, -20.5, 32.4, LOW_ROOF, -19.1, 'wood'),
  // Three more houses. People live in the two towers on them.
  box(AW, 0, -50, 29, PODIUM, -29, 'plaster'), ...cross(AW + 0.2, -49.8, 28.8, -29.2, PODIUM, SKYDECK - 0.3, 'plaster').flatMap((b, i) => (i ? [b] : rooms(b))),
  box(32, 0, -50, 46, DECK_TOP, -29, 'plaster2'),
  box(49, 0, -50, 62, PODIUM, -29, 'plaster3'), ...cross(49.2, -49.8, 61.8, -29.2, PODIUM, 60, 'plaster3'),
  ...rim(32, -50, 46, -29, DECK_TOP, 0.6, 'trim', { w: [[-48.6, -47, 0, 0.6]], s: [[35.6, 37.2, 0, 0.6]] }),
  // The fire escape up the alley, and a plank back to the market's roof.
  ...stairs(30.6, -47, 32, -33, 0, DECK_TOP, '-z', 'metal'), box(30.6, DECK_TOP - 0.15, -48.6, 32, DECK_TOP, -47, 'metal'),
  box(35.7, DECK_TOP - 0.12, -29.1, 37.1, DECK_TOP, -26.6, 'wood'), box(35.6, HALL_ROOF, -26.7, 37.2, DECK_TOP - 0.15, -25.6, 'wood'),
  box(34, DECK_TOP, -42, 36, DECK_TOP + 1.5, -39, 'crate', { own: true }),
  // What stands about in the alleys.
  piece('empties', 12.7, 0, -28.6, 15, 1.2, -27.4), piece('empties', 46.1, 0, -40, 47, 1.2, -37.6), piece('empties', 29.05, 0, -16.6, 29.5, 1.2, -15.4),
];

// --- South-east: the station square, a tower on stilts, and the mall ---

const [CX0, CX1] = [44, 62];
export const [SX0, SZ0, SZ1] = [14, 30, 50];
const MALL_ROOF_STAIRS: Rect = [15, 34, 17, 43];
const ATRIUM: Rect = [25, 35.5, 37, 42.5];
/** Where the escalator begins, and its middle. */
export const ESCALATOR = [28, 39] as const;
/** What holds the tower up. */
export const STILTS = [45.4, 52.9, 60.6].flatMap((x) => [12, 20.4, 28.8].map((z) => [x, z] as const));
const square: Box[] = [
  ...DISTRICT_STALLS.slice(10).flatMap(stall),
  // The mouth of the station.
  box(16.7, 0, 13.7, 17, 1, 22.5, 'trim'), box(21, 0, 13.7, 21.3, 1, 22.5, 'trim'), box(17, 0, 13.7, 21, 1, 14, 'trim'),
  box(16.7, 3, 13.4, 21.3, 3.2, 23.6, 'metal'), ...[[16.85, 13.85], [21.15, 13.85], [16.85, 22.35], [21.15, 22.35]].map(([x, z]) => post(x, z, 1, 3, 0.1, 'metal')),
  // A column of screens in a ring of benches.
  box(41 - 0.9, 0, 25.6 - 0.9, 41 + 0.9, 1.3, 25.6 + 0.9, 'trim'), box(41 - 0.6, 1.3, 25.6 - 0.6, 41 + 0.6, 6.2, 25.6 + 0.6, 'sign', { hidden: true }),
  ...[[13.4, 24, 14.4, 28.6], [23.4, 11.6, 24.4, 12.8]].map(([x0, z0, x1, z1]) => box(x0, 0, z0, x1, 0.6, z1, 'planter')),
  // Under the tower: stilts, and the slab they carry.
  ...STILTS.map(([x, z]) => post(x, z, 0, TOP, 0.75)),
  box(CX0, TOP, CW, CX1, PODIUM, SZ0, 'roof'),
  box(CX0, M0, 7, 48.5, WALK, SZ0 + 0.3, 'floor'), ...rail('z', 48.45, 7, SZ0, WALK), ...rail('z', 44.05, CW, SZ0, WALK), ...rail('x', 7.05, AW, 48.5, WALK),
  box(CX0 + 0.5, PODIUM, 11, CX1, 60, 49, 'plaster2', { hidden: true }),
];
const mall: Box[] = [
  box(SX0, 0, SZ0, CX1, 0.02, SZ1, 'floor'),
  // Something to sit on, something green, and somebody who sells batteries.
  ...[[19, 35.6, 21, 37.2, 0.02], [38.5, 35.6, 40.5, 37.2, 0.02], [46, 41, 48, 42.6, 0.02], [31, 30.5, 33, 31.3, WALK]].map(([x0, z0, x1, z1, y]) => box(x0, y, z0, x1, y + 0.6, z1, 'planter')),
  ...[[19.1, 34.6, 0.02], [19.1, 37.5, 0.02], [38.6, 34.6, 0.02], [46.1, 40.1, 0.02], [25, 30.6, WALK], [38, 30.6, WALK]].map(([x, z, y]) => piece('bench', x, y, z, x + 1.8, y + 0.45, z + 0.7)),
  piece('kiosk', 45, 0.02, 34.6, 48.6, 1.07, 35.5),
  ...wall('x', SZ0 + 0.15, SX0, CX1, 0, M0, 'plaster2', [...bays(SX0, CX1, 4, 0.4, 0.35, 4.4, [[25.9, 30.1], [45.9, 50]]), [26, 30, 0, 3.2], [46, 50, 0, 3.2]]),
  ...wall('x', SZ0 + 0.15, SX0, CX1, M0, TOP, 'plaster2', [...bays(SX0, 44, 3.75, 0.4, 1.2, 4.8), [44.6, 48, 0.3, 3.4]]),
  ...wall('x', SZ1 - 0.15, SX0, CX1, 0, TOP, 'plaster2', [[50.2, 51.6, 0, 2.2]]),
  ...wall('z', SX0 + 0.15, SZ0 + 0.3, SZ1 - 0.3, 0, M0, 'plaster2', [[36, 39, 0, 3.1], ...bays(39.6, 49, 3.1, 0.4, 0.35, 4.4)]), ...wall('z', SX0 + 0.15, SZ0 + 0.3, SZ1 - 0.3, M0, TOP, 'plaster2', bays(43.5, 49.5, 3, 0.4, 1.2, 4.8)),
  ...wall('z', CX1 - 0.15, SZ0 + 0.3, SZ1 - 0.3, 0, TOP, 'plaster2', [[32, 33.4, 0, 2.2]]),
  box(52, 0, 35, 59, TOP, 45, 'plaster2'),
  ...slab([SX0 + 0.3, SZ0 + 0.3, CX1 - 0.3, SZ1 - 0.3], M0, WALK, 'floor', [ATRIUM, [52, 35, 59, 45]]),
  ...rail('x', 35.45, 25, 37, WALK), ...rail('x', 42.55, 25, 37, WALK), ...rail('z', 24.95, 35.5, 42.5, WALK), ...rail('z', 37.05, 35.5, 38, WALK), ...rail('z', 37.05, 40, 42.5, WALK),
  // Stairs that used to move. What one sees of them is art/props/mall.md.
  ...steps(ESCALATOR[0], 38, 37, 40, 0.02, WALK, '+x', 'metal').map((b) => ({ ...b, hidden: true })),
  // Shops at the back of both floors.
  ...[0.02, WALK].flatMap((y) => [
    ...wall('x', 45, SX0 + 0.3, 50, y, y + 5.08, 'plaster', [[15, 17.6, 0, 2.8], [18.4, 23.4, 0.5, 2.8, 'glass'], [25, 27.6, 0, 2.8], [28.4, 34.4, 0.5, 2.8, 'glass'], [36.4, 39, 0, 2.8], [40, 48.6, 0.5, 2.8, 'glass']], 0.1),
    ...[24.2, 35.4].flatMap((x) => wall('z', x, 45.1, SZ1 - 0.3, y, y + 5.08, 'plaster', [], 0.1)),
    ...[[19, 46.8], [30.4, 46.8], [42.4, 46.8]].map(([x, z]) => piece('till', x - 1.5, y, z - 0.35, x + 1.5, y + 1, z + 0.35)),
  ]).map((b) => (b.y1 > TOP ? { ...b, y1: TOP } : b)),
  ...[[22, 33], [39.6, 33], [22, 43.6], [39.6, 43.6]].map(([x, z]) => post(x, z, 0.02, TOP, 0.3)),
  ...stairs(MALL_ROOF_STAIRS[0], MALL_ROOF_STAIRS[1], MALL_ROOF_STAIRS[2], MALL_ROOF_STAIRS[3], WALK, PODIUM, '+z', 'metal'),
  // Its roof, where a bar will open one day.
  ...slab([SX0, SZ0, CX1, SZ1], TOP, PODIUM, 'roof', [MALL_ROOF_STAIRS, [28, 36.5, 34, 41.5]]),
  ...rim(SX0, SZ0, CX0 + 0.5, SZ1, PODIUM, 1.05, 'trim', { w: [[45, 46.6, 0, 1.05]] }), ...rim(28, 36.5, 34, 41.5, PODIUM, 0.5, 'trim'),
  box(17, PODIUM, 34, 17.12, PODIUM + 2.5, 43, 'metal'), box(14.88, PODIUM, 34, 15, PODIUM + 2.5, 43, 'metal'), box(14.8, PODIUM + 2.5, 33.8, 17.2, PODIUM + 2.62, 43.4, 'metal'), box(15, PODIUM, 33.88, 17, PODIUM + 2.5, 34, 'metal'),
  ...[[20, 32, 26, 33.2], [36, 46.6, 42, 47.8], [20, 46.6, 26, 47.8]].map(([x0, z0, x1, z1]) => box(x0, PODIUM, z0, x1, PODIUM + 0.6, z1, 'planter')),
];

// --- South-west: the parking house, and the twins behind it ---

const [GX0, GX1, GZ0, GZ1] = [-44, -14, 12, 48];
/** One ramp over the other. */
export const RAMP = [-41, 27, -27, 33] as const;
const GARAGE_STAIRS: Rect = [-43.6, 14.5, -42, 19];
export const LEVELS = [0, 2.7, WALK, DECK_TOP] as const;
const garage: Box[] = [
  ...slab([GX0, GZ0, GX1, GZ1], 0, 0.02, 'road', HOLES),
  ...[1, 2, 3].flatMap((i) => [
    ...slab([GX0, GZ0, GX1, GZ1], LEVELS[i] - 0.3, LEVELS[i], 'road', [RAMP, GARAGE_STAIRS]),
    ...ramp(RAMP[0], RAMP[1], RAMP[2], RAMP[3], LEVELS[i - 1], LEVELS[i]),
    ...stairs(GARAGE_STAIRS[0], GARAGE_STAIRS[1], GARAGE_STAIRS[2], GARAGE_STAIRS[3], LEVELS[i - 1], LEVELS[i], '+z', 'metal'),
    ...rim(GX0, GZ0, GX1, GZ1, LEVELS[i], 1.05, 'trim', i === 2 ? { e: [[14, 17, 0, 1.05]] } : i === 3 ? { e: [[45, 46.6, 0, 1.05]] } : {}),
    // Curbs along the hole, so that nobody drives into it.
    ...wall('x', RAMP[1] - 0.1, RAMP[0], RAMP[2], LEVELS[i], LEVELS[i] + 0.9, 'trim', [], 0.08), ...wall('x', RAMP[3] + 0.1, RAMP[0], RAMP[2], LEVELS[i], LEVELS[i] + 0.9, 'trim', [], 0.08),
  ]),
  ...rim(GX0, GZ0, GX1, GZ1, 0.02, 0.9, 'trim', { e: [[22, 25, 0, 0.9], [35, 43, 0, 0.9]], n: [[-28, -25, 0, 0.9]], s: [[-30, -27, 0, 0.9]] }),
  ...[-43.6, -34, -24.2, -14.4].flatMap((x) => [12.4, 24, 36.4, 47.6].map((z) => post(x, z, 0.02, DECK_TOP - 0.3, 0.28))),
  box(-16, 0, 42.6, -14.6, 2.3, 44.4, 'metal'),
  // Up from the top deck, and over the avenue to the mall's roof.
  ...stairs(-19, 45, -14.3, 46.6, DECK_TOP, PODIUM, '+x', 'metal'), box(-14.3, PODIUM - 0.3, 45, 14.3, PODIUM, 46.6, 'pipe'), ...rail('x', 45.05, -14.3, 14, PODIUM), ...rail('x', 46.55, -14.3, 14, PODIUM),
  // The twins' podium.
  box(-62, 0, 12, GX0, PODIUM, 48, 'plaster2'), box(-61.5, PODIUM, 12.5, -44.5, 60, 47.5, 'plaster2', { hidden: true }),
];

// --- The skywalk: a ring over the crossing, with an arm to every corner ---

const D0 = M0;
const S0 = 6.5;
const skywalk: Box[] = [
  box(-18, D0, -CW, 12.5, WALK, -S0, 'trim'), box(-AW, D0, S0, CX0, WALK, CW, 'trim'),
  box(-AW, D0, -S0, -8.5, WALK, S0, 'trim'), box(8.5, D0, -S0, AW, WALK, S0, 'trim'),
  box(8.5, D0, -18, AW, WALK, -CW, 'trim'), box(-AW, D0, CW, -8.5, WALK, 18, 'trim'), box(-14.1, D0, 14, -AW, WALK, 17, 'trim'),
  // Ways up: one at each corner.
  ...stairs(-27, -8.5, -18, -S0, 0, WALK, '+x', 'metal'), ...stairs(8.5, -27, 10.5, -18, 0, WALK, '+z', 'metal'), ...stairs(-10.5, 18, -8.5, 27, 0, WALK, '-z', 'metal'),
  box(28, D0, CW, 30, WALK, 12.5, 'trim'), ...stairs(30, CW, 39, 12.5, 0, WALK, '-x', 'metal'),
  // Glass on both edges.
  ...rail('x', -CW + 0.05, -18, -17, WALK), ...rail('x', -CW + 0.05, -14.2, 8.5, WALK), ...rail('x', -S0 - 0.05, -18, -8.5, WALK), ...rail('x', -S0 - 0.05, -8.5, 8.5, WALK), ...rail('z', -17.95, -CW, -8.5, WALK),
  ...rail('x', S0 + 0.05, -8.5, 8.5, WALK), ...rail('x', CW - 0.05, -8.5, 28, WALK), ...rail('x', CW - 0.05, 30, CX0, WALK),
  ...rail('z', -AW + 0.05, -CW, 14, WALK), ...rail('z', -AW + 0.05, 17, 18, WALK), ...rail('z', -8.55, -S0, S0, WALK), ...rail('z', -8.55, CW, 18, WALK), ...rail('x', 17.95, -AW, -10.5, WALK),
  ...rail('z', 8.55, -S0, S0, WALK), ...rail('z', 8.55, -18, -CW, WALK), ...rail('z', AW - 0.05, -CW, S0, WALK), ...rail('x', -17.95, 10.5, AW, WALK),
  ...rail('x', 14.05, -14.1, -AW, WALK), ...rail('x', 16.95, -14.1, -AW, WALK), ...rail('z', 28.05, CW, 12.5, WALK), ...rail('x', 12.45, 28, 30, WALK),
  // Legs, out of everybody's way.
  ...[[-11.9, -9.9], [11.9, -9.9], [-11.9, 9.9], [11.9, 9.9], [-17.4, -9.9], [20, 9.9], [33, 9.9], [39.4, 9.9], [11.9, -17.4], [-11.9, 17.4]].map(([x, z]) => post(x, z, 0, D0, 0.3)),
];

// --- The station ---

const CEIL = -0.8;
/** The one train that still waits: x from and to of its cars. */
export const TRAIN = [[3, 20], [20.6, 37.6]] as const;
/** The middles of its seats from where a car begins, and half their length. */
export const SEATS = [[1.3, 0.95], [5.9, 1.87], [11.1, 1.87], [15.7, 0.95]] as const;
/** Gates between the hall and the platform, by z. */
export const GATES = [-5.4, -4.35, -3.3, -2.25, -1.2, -0.15, 0.9, 1.95] as const;
const deep = (x0: number, z0: number, x1: number, z1: number, skin: Skin = 'tile'): Box => box(x0, DEEP, z0, x1, -0.5, z1, skin);
const station: Box[] = [
  ...([[-24, -14, -4, 8], [-4, -6.6, 40, 6], [17, 6, 21, 14], [-33, -9.7, -24, -7.5], [-4, -13.5, 10.7, -11], [8.5, -28, 10.7, -13.5], [-20, 8, -17.5, 12]] as Rect[]).flatMap((r) => [
    ...slab(r, DEEP - 0.3, DEEP, 'floor'), ...slab(r, CEIL, -0.5, 'roof'),
  ]),
  // Tracks, and the tunnel's mouth at the east end.
  box(-4, -5.9, -10, 40, -5.6, -6.6, 'road'), box(-4, CEIL, -10, 40, -0.5, -6.6, 'roof'),
  box(-4, -5.6, -6.75, 40, DEEP - 0.3, -6.6, 'trim'),
  // Walls around everything, with a gap where a way goes on.
  deep(-24.3, -14, -24, -9.7), deep(-24.3, -7.5, -24, 8), box(-24.3, DEEP, -14.3, -4, -0.5, -14, 'tile'), box(-4, DEEP, -13.8, 8.5, -0.5, -13.5, 'tile'),
  box(-4, DEEP, -11, 8.5, -0.5, -10.3, 'tile'), box(8.5, DEEP, -10.99, 11, -0.5, -10.3, 'tile'), box(-4.3, DEEP, -14, -4, -0.5, -13.5, 'tile'), box(-4.3, -5.9, -11, -4, -0.5, -6.6, 'tile'),
  box(-4, -5.9, -10.3, 40, -0.5, -10, 'tile'), box(40, -5.9, -10.3, 40.3, -0.5, 6.3, 'tile'),
  deep(-24.3, 8, -20, 8.3), deep(-17.5, 8, -4, 8.3), deep(-4, 6, -3.7, 8.3), deep(-3.7, 6, 17, 6.3), deep(21, 6, 40, 6.3),
  deep(16.7, 6.3, 17, 14), deep(21, 6.3, 21.3, 14), deep(-20.3, 8.3, -20, 12), deep(-17.5, 8.3, -17.2, 12),
  deep(-33, -10, -24.3, -9.7), deep(-33, -7.5, -24.3, -7.2), deep(8.2, -28, 8.5, -13.8), deep(10.7, -28, 11, -11),
  // The ways up.
  ...EXITS.flatMap(({ at: [x0, z0, x1, z1], way }) => [
    ...stairs(x0, z0, x1, z1, DEEP, 0, way, 'trim'),
    ...(way === '-x' ? [deep(x0, z0 - 0.3, x1, z0), deep(x0, z1, x1, z1 + 0.3)] : [deep(x0 - 0.3, z0, x0, z1), deep(x1, z0, x1 + 0.3, z1)]),
  ]),
  // Low walls around the two that open in a sidewalk.
  box(-42, 0, -9.9, -33, 1, -9.7, 'trim'), box(-42, 0, -7.5, -33, 1, -7.3, 'trim'), box(-33, 0, -9.9, -32.8, 1, -7.3, 'trim'),
  box(8.3, 0, -36.5, 8.5, 1, -28, 'trim'), box(10.7, 0, -36.5, 10.9, 1, -28, 'trim'), box(8.3, 0, -28, 10.9, 1, -27.8, 'trim'),
  box(-20.2, 0.02, 12.3, -20, 1, 20.5, 'trim'), box(-17.5, 0.02, 12.3, -17.3, 1, 20.5, 'trim'),
  // Gates, pillars, benches, a kiosk.
  ...GATES.map((z) => box(-3.25, DEEP, z - 0.13, -1.55, DEEP + 1.02, z + 0.13, 'metal', { hidden: true })), box(-2.5, DEEP, -6.6, -2.3, DEEP + 1.1, -5.54, 'metal', { clear: true }),
  box(-2.5, DEEP, 3.6, -2.3, DEEP + 1.1, 6, 'metal', { clear: true }),
  ...[3, 10, 17, 24, 31, 38].map((x) => post(x, -1.2, DEEP, CEIL, 0.3, 'tile')), ...[-18, -10].flatMap((x) => [-8, 1].map((z) => post(x, z, DEEP, CEIL, 0.35, 'tile'))),
  ...[6.5, 27.5, 34.5].map((x) => piece('bench', x - 1.2, DEEP, -1.45, x + 1.2, DEEP + 0.45, -0.95)),
  piece('kiosk', -15.6, DEEP, 4.4, -8.4, DEEP + 1.05, 5.3),
  // The train. Its doors stand open. What one sees of it is art/props/train.md, so its boxes only stop people and rays.
  ...TRAIN.flatMap(([a, b]) => {
    const [n, s, y] = [-9.6, -6.8, DEEP];
    const doors = [a + 2.6, a + 7.8, a + 13];
    const panes: Hole[] = [[1.3, 0.85], [5.9, 1.45], [11.1, 1.45], [15.7, 0.85]].map(([x, half]) => [a + x - half, a + x + half, 0.9, 1.85, 'glass']);
    return [
      ...[
        box(a, y - 0.35, n, b, y, s, 'metal'), box(a, y + 2.4, n, b, y + 2.62, s, 'metal'),
        ...wall('x', s - 0.05, a, b, y, y + 2.4, 'metal', [...doors.map((x): Hole => [x, x + 1.4, 0, 2.05]), ...panes], 0.05),
        ...wall('x', n + 0.05, a, b, y, y + 2.4, 'metal', [...doors.map((x): Hole => [x + 0.14, x + 1.26, 0.92, 1.72, 'glass']), ...panes], 0.05),
        ...wall('z', a + 0.05, n + 0.1, s - 0.1, y, y + 2.4, 'metal', a > 10 ? [[-8.7, -7.7, 0, 2]] : [], 0.05), ...wall('z', b - 0.05, n + 0.1, s - 0.1, y, y + 2.4, 'metal', a < 10 ? [[-8.7, -7.7, 0, 2]] : [], 0.05),
        // Benches on both sides, between the doors.
        ...SEATS.flatMap(([x, half]) => [box(a + x - half, y, n + 0.1, a + x + half, y + 0.42, n + 0.6, 'metal'), box(a + x - half, y, s - 0.6, a + x + half, y + 0.42, s - 0.1, 'metal')]),
      ].map((q) => (q.clear ? q : { ...q, hidden: true })),
      lamp((a + b) / 2, y + 2.4, (n + s) / 2, b - a - 2, 0.22),
    ];
  }),
  box(20, DEEP - 0.1, -8.8, 20.6, DEEP, -7.6, 'metal'),
];

// --- Lamps under ceilings ---

const lamps: Box[] = [
  // The Registry.
  ...[-32, -24.5, -21].map((x) => lamp(x, TOP, -15, 0.4, 6)), ...[-15.4].flatMap((x) => [-14, -20, -26].map((z) => lamp(x, TOP, z, 2.4, 0.3))), ...[-34, -28, -22, -16].map((x) => lamp(x, TOP, -30.4, 3, 0.35)),
  ...[-34, -28, -22, -16].map((x) => lamp(x, M0, -30.4, 3, 0.3)), ...[-15, -21, -26].map((z) => lamp(-15.4, M0, z, 2.6, 0.3)), ...[-16, -23, -30].map((z) => lamp(-40.4, M0, z, 3, 0.4)),
  lamp(-39, TOP, -13.6, 2.4, 0.4), lamp(-40, TOP, -21, 3, 0.35), lamp(-40, TOP, -28, 3, 0.35),
  // Noodles, and the games upstairs.
  lamp(16, 3.6, -24, 2, 0.4), lamp(16, 3.6, -17.4, 2, 0.5), lamp(16, 3.6, -12.4, 2, 0.4), lamp(25.4, 3.6, -18, 0.5, 3), lamp(25, 3.6, -12.4, 2, 0.4),
  lamp(17, LOW_ROOF - 0.3, -21.4, 3, 0.2), lamp(17, LOW_ROOF - 0.3, -14.6, 3, 0.2), lamp(23.4, LOW_ROOF - 0.3, -14, 0.2, 3),
  // The mall.
  ...[18.5, 22.6, 31, 41, 47].map((x) => lamp(x, M0, 33, 3, 0.3)), ...[19.4, 41, 46.4].map((x) => lamp(x, M0, 40, 0.3, 5)), ...[19.4, 30, 42].flatMap((x) => [M0, TOP].map((y) => lamp(x, y, 47.6, 4, 0.5))),
  ...[22, 41, 47].map((x) => lamp(x, TOP, 33, 3, 0.3)), ...[20, 40, 47].map((x) => lamp(x, TOP, 40, 0.3, 5)), lamp(55, M0, 32.6, 4, 0.3), lamp(55, M0, 47.4, 4, 0.3), lamp(60.4, TOP, 40, 0.3, 6),
  // Under the tower on stilts.
  ...[49.2, 56.8].flatMap((x) => [14, 20.4, 26.6].map((z) => lamp(x, TOP, z, 3, 0.3))), ...[13, 20, 27].map((z) => lamp(46.2, M0, z, 0.3, 4)),
  // Tubes in the parking house.
  ...[1, 2, 3].flatMap((i) => [-38, -29.2, -19.2].flatMap((x) => [15.4, 22.6, 37.2, 44.6].map((z) => lamp(x, LEVELS[i] - 0.3, z, 0.18, 2.4)))), ...[1, 2, 3].map((i) => lamp(-20.4, LEVELS[i] - 0.3, 30, 0.18, 2.4)),
  // The market's strip lights, and the station's.
  ...[36, 42, 52, 58].flatMap((x) => [-22.8, -14.2].map((z) => lamp(x, HALL_ROOF - 0.3, z, 3, 0.25))),
  ...[-20, -14, -8].flatMap((x) => [-11, -3.5, 4.6].map((z) => lamp(x, CEIL, z, 3, 0.3))), ...[1, 7, 14, 21, 28, 35].flatMap((x) => [-4.4, 2.4].map((z) => lamp(x, CEIL, z, 3, 0.25))),
  lamp(19, CEIL, 10, 0.3, 3), lamp(-28.6, CEIL, -8.6, 3, 0.3), lamp(2, CEIL, -12.2, 3, 0.3), lamp(9.6, CEIL, -17, 0.3, 3), lamp(9.6, CEIL, -24, 0.3, 3), lamp(-18.7, CEIL, 10, 0.3, 2),
  // Under the skywalk.
  ...[-10.5, 10.5].flatMap((x) => [-4, 4].map((z) => lamp(x, D0, z, 0.25, 2.4))), ...[-4, 4].flatMap((x) => [-8.5, 8.5].map((z) => lamp(x, D0, z, 2.4, 0.25))), lamp(-15, D0, -9.6, 2.4, 0.25), lamp(20, D0, 8.6, 2.4, 0.25), lamp(34, D0, 8.6, 2.4, 0.25), lamp(11.4, D0, -14.4, 0.25, 2.4), lamp(-11.4, D0, 14.4, 0.25, 2.4),
];

// --- What stands in the street ---

/** Street lamps: where the post is, which way its arm reaches in degrees (0 is +z), and the color of its light. They have a curb at their feet. */
export const LAMPS: readonly (readonly [x: number, z: number, turn: number, color: number])[] = [
  ...[-51, -39, -26, 28, 39, 50].flatMap((z, i) => [[-7.45, z, 90, i % 2 ? 0xffd2a0 : 0xffe6cc] as const, [7.45, z + 5.5 * Math.sign(z) * (Math.abs(z) > 48 ? 0 : 1), -90, i % 2 ? 0xffe6cc : 0xffd2a0] as const]),
  ...[-60, -46, -31, 31, 46, 60].flatMap((x, i) => [[x, -5.95, 0, i % 2 ? 0xffe6cc : 0xffd2a0] as const, [x + 6 * -Math.sign(x), 5.95, 180, 0xffe6cc] as const]),
  // The park and the square have white ones.
  [-55.5, -15, 90, 0xdbe8ff], [-50.2, -32, -90, 0xdbe8ff], [27.6, 20.5, 90, 0xdbe8ff], [42.6, 14.4, -90, 0xdbe8ff],
];
/** Signals at the crossing: post, and its turn. At 0 the arm reaches toward +x and its lights look south. Cars keep left, and everybody walks at once. */
export const SIGNALS: readonly (readonly [x: number, z: number, turn: number])[] = [[-7.5, 11.2, 0], [7.5, -11.2, 180], [12.9, 6, 90], [-12.9, -6, -90]];
/** Bus stops: the middle of their back, and their turn. At 0 they're open to the south. */
export const SHELTERS: readonly (readonly [x: number, z: number, turn: number])[] = [[8.95, 22, -90], [-8.95, -20, 90], [46.5, 7.35, 180], [-37, -7.27, 0]];
/** From a thing's own place to the map's: x to its right, z out of its front. */
export const placed = (x: number, z: number, turn: number, u: number, v: number): [x: number, z: number] => {
  const a = (turn * Math.PI) / 180;
  return [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)];
};

/** A file from public/props with a box around it: x, y, z, its turn in quarters, and how large it is. */
export interface Stood { file: string; x: number; y: number; z: number; turn: number; size?: number }
/** Half as wide, how high, and from where to where it goes forward. */
const FOOT: Record<string, readonly [half: number, high: number, back: number, front: number]> = {
  newsboxes: [0.62, 1.15, -0.24, 0.2], parkmeter: [0.2, 1.45, -0.1, 0.1], busstop: [0.6, 2.35, -0.26, 0.34], steamstack: [0.62, 2.36, -0.62, 0.43],
  photobooth1: [0.95, 2.1, -0.72, 0.75], photobooth2: [0.75, 2, -0.4, 0.45], mallmap: [0.52, 2.1, -0.085, 0.085], massage: [0.42, 1.1, -0.5, 0.5], kadomatsu: [0.26, 1.5, -0.26, 0.26], lottery: [0.97, 0.8, -0.4, 0.4], crepes: [1, 2, -0.5, 0.46],
  foodstall1: [1.5, 1.5, -0.35, 0.35], foodstall2: [1.5, 1.52, -0.35, 0.35], foodback1: [1.5, 2.62, -0.25, 0.25], foodback2: [1.5, 2.62, -0.25, 0.25], foodtable1: [0.55, 0.72, -0.55, 0.55], foodtable2: [0.55, 0.72, -0.55, 0.55], traypoint: [1.2, 1.02, -0.28, 0.32], moleride: [0.38, 1, -0.64, 0.6],
  fortune: [0.72, 0.75, -0.35, 0.7], busker: [0.9, 0.9, -0.4, 0.5], viewer: [0.2, 1.5, -0.2, 0.25], walkpost: [0.25, 2, -0.2, 0.2], umbrellarack: [0.65, 1.5, -0.23, 0.18], shrine: [0.55, 1.5, -0.47, 0.42],
  vending: [0.5, 1.83, 0, 0.75], taxi: [0.86, 0.95, -2.35, 2.35], kei: [0.7, 0.87, -1.64, 1.66], coupe: [0.87, 0.9, -2.2, 2.2], workbench: [0.95, 0.9, 0, 0.68], tyres: [1.15, 1.86, 0, 0.6], scooter: [0.32, 1, -0.8, 0.8], dumpster: [1.29, 1.29, 0, 1.37], battery: [0.63, 2.16, 0, 1.16], gas: [0.5, 1.98, 0, 0.41],
  van: [0.76, 1.98, -1.72, 1.74], bollard: [0.1, 0.95, -0.1, 0.1], bags: [0.5, 0.7, 0, 0.9], tank: [0.56, 2.1, -0.56, 0.56],
  ticket: [0.43, 1.9, 0, 0.6], lockers: [0.75, 1.85, 0, 0.55], newsrack: [0.45, 1.25, 0, 0.5], hydrant: [0.21, 0.86, -0.18, 0.18], bin: [0.25, 1, -0.25, 0.25], tub: [0.6, 0.55, -0.3, 0.3],
  bicycle: [0.28, 1.06, -0.87, 0.87], wreck: [0.28, 1, -0.87, 0.87], barrier: [0.95, 1, -0.3, 0.3], cone: [0.18, 0.7, -0.18, 0.18], tree: [0.2, 4, -0.2, 0.2], postbox: [0.24, 1.37, -0.21, 0.24],
  arcade1: [0.38, 1.72, -0.38, 0.39], arcade2: [0.38, 1.72, -0.38, 0.39], arcade3: [0.38, 1.72, -0.38, 0.39], arcade4: [0.38, 1.72, -0.38, 0.39], crane: [0.45, 2.02, -0.45, 0.45], capsules: [0.51, 1.44, 0, 0.5], stool: [0.17, 0.45, -0.17, 0.17],
  mealticket: [0.31, 1.62, 0, 0.38], beerfridge: [0.31, 1.95, 0, 0.62], mangashelf: [0.5, 1.7, 0, 0.32], extinguisher: [0.11, 1.3, 0, 0.21],
  range: [1.5, 0.95, 0, 0.98], prep: [1.5, 0.95, 0, 0.95], sink: [1.5, 0.95, 0, 0.98], larder: [1.23, 1.9, 0, 0.63],
  lampwall: [0.81, 2.34, 0, 0.44], sweets: [0.81, 2.34, 0, 0.44], hatwall: [0.81, 2.34, 0, 0.44], tvwall: [0.81, 2.34, 0, 0.44], kioskwall: [0.81, 2.34, 0, 0.44], fishtank: [0.75, 1.53, 0, 0.56], records: [0.58, 0.98, 0, 0.74],
  roofbar: [1.53, 1.1, -0.37, 0.44], worksite: [1.25, 0.6, -0.62, 0.62], beertable: [0.55, 0.73, -0.55, 0.55],
  pigeonloft: [1.1, 2.1, -0.75, 0.75], roofgarden: [1.3, 0.8, -0.5, 0.5], quiettent: [1.1, 1.4, -0.9, 1], laundry: [1.6, 2, -0.3, 0.3], coolingtower: [1.5, 2.2, -1.2, 1.1], mast: [0.75, 1.1, -0.75, 0.75],
  scanner: [1.36, 1.3, -0.45, 0.45], directory: [0.5, 2.2, -0.22, 0.22], queue: [0.24, 2.2, -0.24, 0.2], waiting: [1.4, 0.85, -0.3, 0.3], firstjar: [0.92, 4.5, -0.92, 0.92], catalogue: [0.82, 1.26, -0.25, 0.24],
  carrel: [0.64, 1.38, -0.5, 0.35], steps: [0.36, 1.1, -0.6, 0.56], armorrack: [0.92, 2.05, -0.27, 0.3], ropes: [0.82, 0.95, -0.06, 0.06], pallet: [0.48, 0.95, -0.72, 0.72],
  teller: [0.47, 1.96, -0.36, 0.43], recliner: [0.5, 0.75, -0.96, 0.7], jarcart: [0.42, 0.98, -0.21, 0.21], copier: [0.48, 1.05, -0.36, 0.36], watercooler: [0.22, 1.4, -0.24, 0.17], whiteboard: [0.96, 1.84, -0.28, 0.28], fridge: [0.31, 1.64, -0.33, 0.33], breaktable: [0.95, 0.74, -0.8, 0.8],
  toro: [0.3, 1.95, -0.3, 0.3], basin: [0.46, 0.64, -0.46, 0.5], bench: [0.9, 0.44, -0.26, 0.26], jizo: [0.24, 0.8, -0.24, 0.2], 'plant-tall': [0.2, 1.5, -0.2, 0.2], 'plant-low': [0.2, 0.8, -0.2, 0.2],
  drumkit: [0.75, 1, -0.6, 0.35], amps: [1.25, 0.85, -0.25, 0.3], charger: [0.42, 1.66, -0.26, 0.26], paystation: [0.5, 1.84, -0.35, 0.3], scrubber: [0.36, 0.8, -0.55, 0.55], covercar: [0.8, 1, -1.7, 1.7],
};
const parked = (y: number, list: readonly (readonly [n: number, south: 0 | 1, file?: string])[]): Stood[] => list.map(([n, south, file = 'taxi']) => ({ file, x: -44 + 2.72 * (n + 0.5), y, z: south ? 45 : 15, turn: south ? 180 : 0 }));
/** The mechanic's corner on the garage's first floor: two posts that hold a car in the air, and how high its wheels hang. */
export const RACK = { x: -38.4, y: 2.7, z: 43.6, up: 0.79 } as const;
const stand = (file: string, y: number, list: readonly (readonly [x: number, z: number, turn: number])[]): Stood[] => list.map(([x, z, turn]) => ({ file, x, y, z, turn }));
/** What the Registry has in its halls. The ground floor first, then the gallery. */
const REGISTRY: readonly Stood[] = [
  // In from the crossing: through the arch, with the bags beside it. What one sees first is the first memory anybody kept.
  ...stand('scanarch', 0.02, [[-23.2, -14.2, 180]]), ...stand('scanner', 0.02, [[-25, -14.3, -90]]), ...stand('firstjar', 0.02, [[-31.2, -14.5, -135]]), ...stand('umbrellarack', 0.02, [[-25.7, -11.15, 0]]),
  ...stand('directory', 0.02, [[-18.9, -12.2, 180]]), ...stand('queue', 0.02, [[-16.9, -14.5, 180]]), ...stand('ropes', 0.02, [[-19, -13.9, 0], [-17.1, -31.2, 90]]),
  // Under the gallery: seats back to back, machines in the wall, the index, and desks to listen at.
  ...stand('waiting', 0.02, [[-15.1, -17.2, 90], [-14.5, -17.2, -90], [-33.4, -27.4, 0]]), ...stand('teller', 0.02, [[-16.3, -33.25, 180], [-15.2, -33.25, 180], [-14.1, -33.25, 180]]),
  ...stand('catalogue', 0.02, [[-29.6, -33.44, 180], [-27.75, -33.44, 180]]), ...stand('steps', 0.02, [[-31.4, -33.02, 180]]),
  ...stand('carrel', 0.02, [-24.7, -23.35, -22].flatMap((x) => [[x, -30.7, 0], [x, -30, 180]] as const)), ...stand('whiteboard', 0.02, [[-21.6, -33.25, 180]]), ...stand('watercooler', 0.02, [[-19.9, -33.5, 180]]),
  // Where records come in, and where the guards put on what they wear.
  ...stand('pallet', 0.02, [[-37.5, -18.5, 180]]), ...stand('steps', 0.02, [[-40.6, -13.9, 180]]), ...stand('jarcart', 0.02, [[-36.75, -12.3, 90]]),
  ...stand('armorrack', 0.02, [[-39.2, -33.38, 180]]), ...stand('lockers', 0.02, [[-42.5, -20.13, 180], [-44, -20.13, 180]]), ...stand('fridge', 0.02, [[-36.48, -29.35, 90]]), ...stand('watercooler', 0.02, [[-36.4, -20.55, 90]]), ...stand('breaktable', 0.02, [[-40.7, -29.6, 90]]),
  // Upstairs: two chairs at the window where memories are taken, more of the index, and an office that has had a long year.
  ...stand('recliner', WALK, [[-13.9, -14.6, 90], [-13.9, -17, 90]]), ...stand('jarcart', WALK, [[-13.5, -15.8, 84], [-34.9, -27.35, 3]]), ...stand('catalogue', WALK, [[-13.12, -31.2, 90], [-13.12, -29.35, 90]]), ...stand('steps', WALK, [[-13.6, -27.6, -90]]),
  ...stand('copier', WALK, [[-29, -33.3, 180]]), ...stand('whiteboard', WALK, [[-26.6, -33.3, 180]]), ...stand('watercooler', WALK, [[-24.4, -33.5, 180]]), ...stand('waiting', WALK, [[-39.6, -33.35, 180]]),
];
/** Trees along the curbs, where no walkway runs over them, and on the square. */
export const TREES = [[-8.2, -34], [-8.2, -43.5], [-8.2, 34.5], [-8.2, 44.5], [8.2, 29], [8.2, 39.5], [8.2, -46.5], [50.5, 6.6], [-22, 6.5], [-50, 6.5], [27, -6.6], [52, -6.6], [-50, -6.6], [43, 23.4], [35.9, 27.8], [-60.6, -15.2], [-60.6, -32], [-47.6, -34], [-47.7, -19]] as const;
/** Lit boxes to telephone from, open toward their front. */
export const BOOTHS: readonly (readonly [x: number, y: number, z: number, turn: number])[] = [[-11.7, 0, -24, 90], [22.3, 0, 9.7, 180], [-47.8, 0, 11.2, 180], [-28.4, DEEP, -9.1, 0]];
/** Paper lanterns on four cords around the hole in the skywalk: where each cord is tied, and where each lantern hangs. */
export const CORDS = ([[-8.72, -6.72, 8.72, -6.72, 8], [8.72, -6.72, 8.72, 6.72, 6], [8.72, 6.72, -8.72, 6.72, 8], [-8.72, 6.72, -8.72, -6.72, 6]] as const).map(([x0, z0, x1, z1, n]) => {
  const at = (t: number): readonly [x: number, y: number, z: number] => [x0 + (x1 - x0) * t, WALK + 3.1 - 2 * t * (1 - t), z0 + (z1 - z0) * t];
  return { at, lanterns: Array.from({ length: n }, (_, i) => at((i + 0.5) / n)) };
});
/** Bulbs on cords: over the dry square under the tower, and over the roof where people camp. Every fourth one throws light, and every fourth place has a red lantern. */
export const BULB_CORDS = ([
  [53.2, 5, 12.3, 60.3, 5, 20.1, 9], [60.3, 5, 20.7, 53.2, 5, 28.5, 9], [28.8, 11.2, -37.4, 49.2, 11.4, -35.6, 15], [28.8, 11.3, -44.6, 49.2, 11.1, -42.6, 15],
  // And from lamp to lamp through the park.
  [-55.5, 6.3, -15, -50.2, 6.3, -32, 12], [-45.9, 5.9, -24, -67.9, 6.6, -23, 16],
  // And over somebody's tent behind the mall's lifts.
  [52.1, 8.9, 49.6, 61.6, 8.9, 45.4, 8],
] as const).map(([x0, y0, z0, x1, y1, z1, n], k) => {
  const at = (t: number): readonly [x: number, y: number, z: number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - (k < 2 ? 0.3 : 0.55) * 4 * t * (1 - t), z0 + (z1 - z0) * t];
  return { at, bulbs: Array.from({ length: n }, (_, i) => ({ at: at((i + 0.7) / (n + 0.4)), red: (i + k) % 4 === 2, main: (i + k) % 4 === 0 })) };
});
/** Lamps on poles among the vegetables on the market's roof. */
export const FARM = [[46.1, HALL_ROOF, -14.7], [55, HALL_ROOF, -20.7]] as const;
/** What the six shops in the mall sell, along their back walls and one side: lamps, sweets and fish below, hats, records and televisions above. */
export const TRADES: readonly (readonly [file: string, y: number, x: number, z: number, turn: number])[] = [
  ...[16.7, 18.35, 21.2].flatMap((x) => [['lampwall', 0.02, x, 49.68, 180], ['hatwall', WALK, x, 49.68, 180]] as const), ['lampwall', 0.02, 24.08, 48, -90], ['hatwall', WALK, 24.08, 48, -90],
  ...[27.6, 29.25, 32.6].map((x) => ['sweets', 0.02, x, 49.68, 180] as const), ['sweets', 0.02, 35.28, 48, -90],
  ...[37.6, 39.2, 40.8, 42.6, 44.2].map((x) => ['fishtank', 0.02, x, 49.68, 180] as const), ['fishtank', 0.02, 35.52, 47.6, 90],
  ...[27, 28.25, 29.5, 31.2, 32.45].map((x) => ['records', WALK, x, 49.68, 180] as const), ...[47, 48.25].map((z) => ['records', WALK, 35.28, z, -90] as const),
  ...[38.2, 39.85, 41.5, 43.15].map((x) => ['tvwall', WALK, x, 49.68, 180] as const), ['tvwall', WALK, 35.52, 47.8, 90],
];
/** And what stands on shelves in the dry, under the tower. */
export const FLEA: typeof TRADES = [
  ['lampwall', 0, 54.85, 16.6, 0], ['tvwall', 0, 56.5, 16.6, 0], ['hatwall', 0, 54.85, 16.6, 180], ['lampwall', 0, 56.5, 16.6, 180], ['tvwall', 0, 55.1, 24.6, 0], ['hatwall', 0, 56.75, 24.6, 0], ['lampwall', 0, 55.1, 24.6, 180], ['tvwall', 0, 56.75, 24.6, 180],
];
/** Stone lanterns in the park, around its water. */
export const TOROS = [[-56, -26.2], [-52, -26.2], [-56, -20.8], [-52, -20.8]] as const;
export const STOOD: readonly Stood[] = [
  ...TRADES.map(([file, y, x, z, turn]): Stood => ({ file, x, y, z, turn })),
  // Behind the kiosk in the station.
  ...stand('kioskwall', DEEP, [-14.75, -13.1, -11.45, -9.8].map((x) => [x, 7.97, 180])),
  // Between them: moles in capsules for children, comics for those who wait.
  ...stand('capsules', 0.02, [[25.3, 49.68, 180], [30.9, 49.68, 180]]), ...stand('mangashelf', WALK, [[33.9, 49.68, 180]]), ...stand('beerfridge', 0.02, [[46, 49.68, 180]]), ...stand('stool', WALK, [[40.4, 47.9, 30], [41.4, 48.1, 75], [19.8, 49.2, 10]]),
  // Cars at the curbs, and cars nobody has come back for.
  { file: 'taxi', x: 5.5, y: ROAD, z: 35, turn: 0 }, { file: 'kei', x: 5.5, y: ROAD, z: 41, turn: 0 }, { file: 'taxi', x: -5.5, y: ROAD, z: -31, turn: 180 }, { file: 'taxi', x: -29, y: ROAD, z: 4.2, turn: -90 }, { file: 'coupe', x: 47.5, y: ROAD, z: -4.2, turn: 90 },
  { file: 'kei', x: -66.4, y: 0, z: -40, turn: 0 }, { file: 'taxi', x: 64, y: 0, z: 42, turn: 180 },
  ...parked(0.02, [[2, 1, 'kei'], [5, 1], [7, 0, 'coupe'], [9, 1, 'kei']]), ...parked(2.7, [[3, 0], [6, 1, 'kei'], [9, 0, 'coupe'], [9, 1]]), ...parked(WALK, [[2, 1, 'coupe'], [4, 0, 'kei'], [7, 1], [9, 0]]), ...parked(DECK_TOP, [[3, 0, 'kei'], [8, 0]]),
  // Somebody repairs cars up there, and somebody else's black one hangs in the air.
  { file: 'lift', x: RACK.x, y: RACK.y, z: RACK.z, turn: 180 }, { file: 'coupe', x: RACK.x, y: RACK.y + RACK.up, z: RACK.z, turn: 180 }, { file: 'workbench', x: -43.97, y: 2.7, z: 40.3, turn: 90 }, { file: 'tyres', x: -43.97, y: 2.7, z: 44.2, turn: 90 }, { file: 'stool', x: -42.6, y: 2.7, z: 41.6, turn: 25 },
  ...stand('gas', 2.7, [[-43.95, 38.5, 90]]), ...stand('cone', 2.7, [[-36.4, 41, 20], [-40.4, 40.9, 70]]), ...stand('tub', 2.7, [[-35.9, 47.5, 180]]), ...stand('bin', 2.7, [[-43.6, 37.5, 90]]),
  // What else a garage collects: cabinets that swap batteries, drinks, lockers, a red bottle at every other post.
  ...stand('battery', 0.02, [[-43.95, 38.4, 90], [-43.95, 39.8, 90]]), ...stand('vending', 0.02, [[-43.95, 41.2, 90]]), ...stand('lockers', WALK, [[-43.95, 38, 90], [-43.95, 39.6, 90]]), ...stand('vending', WALK, [[-43.95, 41.3, 90], [-43.95, 42.4, 90]]),
  ...[0.02, 2.7, WALK].flatMap((y) => stand('extinguisher', y, [[-33.72, 24, 90], [-24.48, 36.4, -90]])), ...stand('wreck', WALK, [[-43.5, 21.5, 4], [-42.9, 22.2, -8]]), ...stand('cone', WALK, [[-26.4, 27.2, 10], [-26.3, 32.8, 50]]), ...stand('scooter', 0.02, [0, 1, 2, 3].map((i) => [-31.6 - i * 0.95, 40.6, 180])),
  // What New York and Tokyo have at a curb.
  ...stand('newsboxes', 0, [[18, -6.15, 180], [-30, 6.15, 0], [7.75, -19, 90]]), ...stand('parkmeter', 0, [[35, -5.85, 180], [41, -5.85, 180], [-34.5, 5.85, 0], [-44, 5.85, 0], [7.4, -35, 90], [7.4, -41, 90], [-7.4, 31.5, -90]]),
  ...stand('busstop', 0, [[21, 6.2, 0], [-7.8, -22, -90]]), ...stand('steamstack', 0, [[-7.85, -30.5, -90], [46.3, 6.3, 0]]),
  // A band rehearses in two bays, as quietly as it can. Posts where cars drink, a machine that wants money, a robot that washes the floor, and two cars nobody has come back for.
  ...stand('drumkit', 2.7, [[-26.5, 14.7, 180]]), ...stand('amps', 2.7, [[-29.4, 14.3, 180]]), ...stand('charger', 0.02, [[-22.24, 12.8, 180]]), ...stand('charger', 2.7, [[-16.8, 47.2, 0]]), ...stand('paystation', 0.02, [[-15.3, 33.2, 90]]),
  ...stand('scrubber', WALK, [[-20.5, 21.5, 35]]), ...stand('covercar', WALK, [[-29.04, 45, 180]]), ...stand('covercar', 0.02, [[-34.48, 15, 0]]),
  // Vans whose drivers will be right back.
  { file: 'van', x: 20, y: ROAD, z: -4.3, turn: 90 }, { file: 'van', x: -52, y: ROAD, z: -4.3, turn: 90 }, { file: 'van', x: 5.6, y: ROAD, z: -29.5, turn: 0 }, { file: 'van', x: -5.6, y: ROAD, z: 31, turn: 180 }, { file: 'van', x: 64, y: 0, z: -30, turn: 180 }, { file: 'van', x: -15, y: 0, z: -36, turn: 90 }, { file: 'van', x: 56, y: 0, z: 48, turn: 90 }, { file: 'van', x: -18.16, y: 0.02, z: 45, turn: 180 },
  // Drinks, by twos and threes.
  ...[-57.6, -56.5, -55.4].map((x): Stood => ({ file: 'vending', x, y: 0, z: 12, turn: 180 })), ...[2, 3.1, 30, 31.1].map((x): Stood => ({ file: 'vending', x, y: DEEP, z: 6, turn: 180 })), ...[-6.6, -5.5].map((x): Stood => ({ file: 'vending', x, y: DEEP, z: 8, turn: 180 })),
  ...[-33.4, -32.3].map((z): Stood => ({ file: 'vending', x: 12.5, y: 0, z, turn: -90 })), { file: 'vending', x: 62, y: 0, z: 22.9, turn: -90 }, { file: 'vending', x: 51.4, y: 0, z: 30, turn: 180 }, { file: 'vending', x: 24.6, y: 0, z: 30, turn: 180 }, { file: 'vending', x: -46, y: 0, z: -14.2, turn: -90 },
  // Scooters in rows.
  ...[0, 1, 2, 3, 4].map((i): Stood => ({ file: 'scooter', x: 11.5, y: 0, z: -39.2 - i * 0.95, turn: -90 })), ...[0, 1, 2, 3].map((i): Stood => ({ file: 'scooter', x: 52.5 + i * 0.95, y: 0, z: 9.3, turn: 180 })), ...[0, 1, 2].map((i): Stood => ({ file: 'scooter', x: -47.6 - i, y: 0, z: 9.2, turn: 180 })), { file: 'scooter', x: 31.2, y: 0, z: -14, turn: 0 },
  // Behind the houses.
  { file: 'dumpster', x: -20, y: 0, z: -37, turn: 0 }, { file: 'dumpster', x: 29, y: 0, z: -21, turn: 90 }, { file: 'dumpster', x: 54, y: 0, z: 50, turn: 0 }, { file: 'dumpster', x: -36, y: 0, z: -50, turn: 180 }, { file: 'dumpster', x: 22, y: 0, z: -50, turn: 180 }, { file: 'dumpster', x: 49, y: 0, z: -44, turn: -90 }, { file: 'dumpster', x: -54, y: 0, z: 48, turn: 0 },
  { file: 'bags', x: -24.6, y: 0, z: -37, turn: 0 }, { file: 'bags', x: 29, y: 0, z: -23.6, turn: 90 }, { file: 'bags', x: 57, y: 0, z: 50, turn: 0 }, { file: 'bags', x: 19.6, y: 0, z: -50, turn: 180 }, { file: 'bags', x: 46, y: 0, z: -34, turn: 90 }, { file: 'bags', x: 11.6, y: 0, z: -48, turn: 0 }, { file: 'bags', x: -33, y: 0, z: 48, turn: 0 },
  { file: 'battery', x: -14, y: 0, z: 30.5, turn: 90 }, { file: 'battery', x: 33, y: 0, z: -29, turn: 0 }, { file: 'gas', x: 32, y: 0, z: -23, turn: -90 }, { file: 'gas', x: 32, y: 0, z: -14, turn: -90 }, { file: 'gas', x: 27, y: 0, z: -26, turn: 180 }, { file: 'gas', x: -30, y: 0, z: -37, turn: 0 },
  // What a sidewalk collects.
  ...stand('hydrant', 0, [[-34.4, -5.95, 180], [7.5, -24, 90], [-7.5, 36.5, -90], [30.5, 5.95, 0]]), ...stand('newsrack', 0, [[-12.5, -26, 90], [12.4, -24.6, -90]]), ...stand('newsrack', DEEP, [[33, 6, 180]]),
  ...stand('bin', 0, [[-7.6, -16.9, 90], [7.6, 25.6, -90], [43.2, 6.1, 180], [-41, -6.2, 0], [12, -27, -90], [25.2, 13.4, 0], [-20, 8.9, 0]]), ...stand('bin', DEEP, [[3.9, -1.2, 0], [24.9, -1.2, 0], [-9.2, -1, 0]]),
  ...stand('tub', 0, [[-26, -9.9, 0], [-24.4, -9.9, 0], [-22.8, -9.9, 0], [29.8, 9.9, 180], [31.4, 9.9, 180], [-11.9, -33, 90], [-11.9, -35, 90], [-11.9, -37, 90], [47.4, 11.6, 0]]),
  ...stand('bicycle', 0, [0, 1, 2, 3, 4, 5, 6].map((i) => [-11.6, 24 + i * 0.62, 86 + (i % 3) * 4])), ...stand('bicycle', 0, [0, 1, 2, 3].map((i) => [35.6 + i * 0.6, -9.5, 180 + (i % 2) * 6])),
  ...stand('bicycle', 0, [0, 1, 2].map((i) => [26.6 + i * 0.62, 10, i * 8 - 6])), ...stand('bicycle', 0, [0, 1, 2, 3].map((i) => [-49.4 + i * 0.55, -9, (i % 3) * 5])), ...stand('wreck', 0, [[-11.6, 28.5, 92], [-42.9, -8.9, 12]]),
  ...stand('postbox', 0, [[7.6, 13.4, -90], [-29, -6.2, 0], [38, 6.2, 180]]), ...stand('tree', 0, TREES.map(([x, z]) => [x, z, (x * 37 + z * 11) % 360])),
  // Somebody dug up the avenue, and left.
  ...stand('barrier', ROAD, [[-2.4, 46, 180], [-4.9, 46, 180], [-2.4, 50.5, 0], [-4.9, 50.5, 0]]), ...stand('cone', ROAD, [[-1.2, 46.4, 10], [-1.1, 47.8, 80], [-1.2, 49.2, 200], [-1.1, 50.2, 140], [18.1, -3.1, 30], [22, -3.3, 60]]),
  // For those who take the train, or leave something behind.
  ...stand('vending', DEEP, [[-15.2, -14, 0], [-14.1, -14, 0]]), ...stand('ticket', DEEP, [-20.1, -19.1, -18.1].map((x) => [x, -14, 0])), ...stand('lockers', DEEP, [[-16.6, -14, 0], [-24, -5.5, 90], [-31, -9.7, 0]]),
  // Upstairs, over the noodles: games, moles in boxes, and something to sit on while you lose.
  ...GAMES.map(([n, x, z, turn]): Stood => ({ file: `arcade${n}`, x, y: WALK, z, turn })), ...stand('crane', WALK, CRANES.map(([x, z]) => [x, z, 180])),
  ...stand('stool', WALK, [[14.25, -24.15, 20], [16.5, -24.1, 75], [17.45, -24.2, 4], [20.85, -23.9, 40], [19.05, -17.65, 12], [22.2, -17.5, 50], [20.2, -20.05, 33], [21.15, -20.1, 8]]),
  ...stand('capsules', WALK, [[12.82, -13.6, 90], [24.3, -10.82, 180]]), ...stand('vending', WALK, [[12.82, -17.75, 90]]),
  // The noodle shop below: pay at the door, take a bottle, read something.
  ...stand('mealticket', 0, [[12.81, -21, 90]]), ...stand('beerfridge', 0, [[21.7, -25.69, 0]]), ...stand('mangashelf', 0, [[17.9, -25.68, 0]]), ...stand('extinguisher', 0, [[19.6, -10.81, 180]]),
  // Its kitchen: cold counter, stove and sink in a row, stock along the walls.
  ...stand('range', 0, [[25.05, -17.5, -90]]), ...stand('prep', 0, [[25.05, -20.55, -90]]), ...stand('sink', 0, [[25.05, -14.45, -90]]), ...stand('larder', 0, [[26.5, -25.68, 0], [25, -10.82, 180]]),
  // The mall's hall: booths under the escalator, a row of chairs for the tired, a map, pine and bamboo at the doors, a lottery, a cart that is closed.
  ...stand('photobooth1', 0.02, [[34.3, 38.8, 0]]), ...stand('photobooth2', 0.02, [[36.15, 38.95, 0]]), ...stand('massage', 0.02, [[33.2, 31.3, 180], [34.5, 31.3, 180], [35.8, 31.3, 180]]), ...stand('mallmap', 0.02, [[24.3, 41.3, 90]]),
  ...stand('kadomatsu', 0, [[25.55, 29.55, 0], [30.45, 29.55, 0], [45.55, 29.55, 0], [50.45, 29.55, 0], [13.6, 35.5, 90], [13.6, 39.5, 90]]), ...stand('lottery', 0.02, [[43.2, 41.4, 0]]), ...stand('crepes', 0.02, [[19.4, 41.4, 0]]),
  // The food court over it: two counters with their kitchens against the lifts, tables, a place for the trays, a mole to ride on.
  ...[36.65, 40.55].flatMap((z, i) => [...stand(`foodstall${i + 1}`, WALK, [[50.28, z, 90]]), ...stand(`foodback${i + 1}`, WALK, [[51.73, z, 90]])]),
  ...stand('foodtable1', WALK, [[46.3, 38.7, 96], [42.1, 35.1, -20]]), ...stand('foodtable2', WALK, [[42.1, 38.4, 4], [42.1, 41.8, 80], [46.3, 35.2, 170], [46.3, 42.2, -8]]), ...stand('traypoint', WALK, [[50, 30.66, 180]]),
  ...stand('moleride', WALK, [[20.2, 32.4, 180], [23.4, 37, -90]]),
  // The skywalk: a shrine for those who dig, where its west arm ends, a fortune teller, a guitar whose player is gone, and binoculars over the crossing.
  ...stand('shrine', WALK, [[-11.55, 17.45, 0]]), ...stand('fortune', WALK, [[-3.4, 9.5, 0]]), ...stand('busker', WALK, [[20.5, 9.85, 0]]), ...stand('walkpost', WALK, [[11.55, 9.55, 0]]),
  ...stand('viewer', WALK, [[-2.6, -6.95, 0], [3.1, -6.95, 0], [-12.05, 1.2, -90], [12.05, -1.6, 90]]), ...stand('umbrellarack', WALK, [[-9.6, -10.2, 180]]), ...stand('vending', WALK, [[3.6, -10.35, 0], [4.65, -10.35, 0], [24.6, 10.35, 180]]),
  ...stand('capsules', WALK, [[6.2, -10.35, 0]]), ...stand('newsrack', WALK, [[-6.9, -10.35, 0]]), ...stand('stool', WALK, [[18.7, 9.3, 20], [18.1, 8.8, 70]]), ...stand('bin', WALK, [[5.5, 10.05, 0], [1.6, -10.1, 0]]), ...stand('lockers', WALK, [[35.4, 10.3, 180], [36.95, 10.3, 180]]),
  // On the mall's roof somebody is building a bar, and went home with the lamp on.
  ...stand('roofbar', PODIUM, [[24.8, 44.4, 180]]), ...stand('worksite', PODIUM, [[28.7, 44.8, 180]]), ...stand('beertable', PODIUM, [[22, 38.6, 24]]),
  // What cools the houses, two masts that listen, and what people keep up here: pigeons, leeks, shirts, and a tent of foil to dream in unheard.
  ...stand('coolingtower', PODIUM, [[39.5, 36, 90]]), ...stand('coolingtower', DECK_TOP, [[42, -44, 90]]), ...stand('coolingtower', HALL_ROOF, [[57, -15, 180], [41.5, -23.9, 180]]),
  ...stand('mast', HALL_ROOF, [[53.4, -23.9, 0]]), ...stand('mast', DECK_TOP, [[-42.4, 45.6, -90]]), ...stand('pigeonloft', DECK_TOP, [[-16.2, 36.5, 90]]), ...stand('quiettent', DECK_TOP, [[43.3, -39, 90]]),
  ...stand('roofgarden', DECK_TOP, [[-15.4, 31.5, 90]]), ...stand('roofgarden', LOW_ROOF, [[26, -12.4, 0]]), ...stand('laundry', LOW_ROOF, [[20.4, -21.4, 0]]), ...stand('laundry', DECK_TOP, [[-22.5, 46.9, 0]]),
  // Under the tower it never rains. So people sell here what fell off the mall: lamps, televisions, hats, records, comics. Somebody mends it, somebody waits.
  ...FLEA.map(([file, y, x, z, turn]): Stood => ({ file, x, y, z, turn })),
  ...stand('records', 0, [[58.1, 16.6, 0], [58.1, 16.6, 180], [58.35, 24.6, 0]]), ...stand('mangashelf', 0, [[58.35, 24.6, 180]]), ...stand('workbench', 0, [[61.98, 14.6, -90]]), ...stand('stool', 0, [[60.7, 14.3, 30], [56.2, 18, 10], [55.2, 22.9, 65]]),
  ...stand('waiting', 0, [[57.8, 20.4, 0], [57.8, 21.06, 180]]), ...stand('capsules', 0, [[61.98, 17.6, -90], [61.98, 18.7, -90]]), ...stand('photobooth2', 0, [[61.5, 26.6, 90]]), ...stand('umbrellarack', 0, [[51, 11, 0], [49.5, 11, 0]]),
  ...stand('foodtable1', 0, [[50.3, 15.4, 12], [50.5, 24.9, -25]]), ...stand('foodtable2', 0, [[50.2, 19.4, 70]]), ...stand('busker', 0, [[52.9, 18.6, 180]]), ...stand('pallet', 0, [[59.4, 29, 90]]), ...stand('bicycle', 0, [0, 1, 2].map((i) => [57.2 + i * 0.6, 11.4, i * 7 - 5])),
  // Somebody lives on the old house: two more tents, a fridge that hums on the city's power, comics, a mole that got away, and shirts.
  ...stand('quiettent', DECK_TOP, [[37.6, -45.2, 0], [34, -33.6, 90]]), ...stand('beertable', DECK_TOP, [[39.6, -34.4, 15]]), ...stand('stool', DECK_TOP, [[40.5, -34.6, 0], [39.3, -33.5, 40], [38.7, -34.7, 70], [39.9, -35.3, 20]]), ...stand('fridge', DECK_TOP, [[35.4, -38.65, 180]]),
  ...stand('mangashelf', DECK_TOP, [[36.02, -40.6, 90]]), ...stand('massage', DECK_TOP, [[39.2, -39.3, 180], [40.4, -39.2, 180]]), ...stand('moleride', DECK_TOP, [[38, -36, 110]]), ...stand('laundry', DECK_TOP, [[39.4, -48.4, 0]]), ...stand('roofgarden', DECK_TOP, [[45, -33.6, 90]]),
  // And somebody grows tomatoes on the market's roof, for the stalls under it.
  ...stand('roofgarden', HALL_ROOF, [[44.8, -13, 0], [47.6, -13, 0], [50.4, -13, 0], [53.2, -18.6, 0], [56, -18.6, 0]]), ...stand('pigeonloft', HALL_ROOF, [[60.9, -19.2, -90]]), ...stand('tub', HALL_ROOF, [[42.6, -13, 90]]), ...stand('laundry', HALL_ROOF, [[39.6, -17.4, 90]]), ...stand('stool', HALL_ROOF, [[46.9, -15.2, 25]]),
  // The park: water between four stone lanterns, a row of stone men for everybody who forgot the way home, tables for chess, moles for children, and drinks at the hut.
  ...stand('basin', 0.4, [[-54, -23.5, 180]]), ...stand('toro', 0, TOROS.map(([x, z]) => [x, z, 180])), ...stand('jizo', 0, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [-58.1 + i * 1.02, -35.1, 180 + [4, -9, 2, 12, -3, 7, -14, 0, 5][i]])),
  ...stand('bench', 0, [[-55.1, -18.9, 0], [-52.9, -18.9, 0], [-55.1, -28, 0], [-52.9, -28, 0]]), ...stand('foodtable2', 0, [[-52.3, -31.6, 14]]), ...stand('foodtable1', 0, [[-55.9, -31.7, 50]]), ...stand('moleride', 0, [[-49.6, -45.2, 140], [-48.4, -42.4, 100]]),
  ...stand('capsules', 0, [[-59.6, -42.48, 0], [-58.5, -42.48, 0]]), ...stand('vending', 0, [[-57.1, -42.48, 0], [-56, -42.48, 0]]), ...stand('bin', 0, [[-54.9, -42.1, 0]]),
  // The mall's upper floor: machines full of moles under the stairs, pictures of you as you were, green things that are mostly plastic, and seats at the rail.
  ...stand('crane', WALK, [[17.75, 37.4, 90], [17.75, 38.4, 90], [17.75, 39.4, 90]]), ...stand('photobooth1', WALK, [[23.9, 40.9, 90]]), ...stand('capsules', WALK, [[24.88, 38.6, -90]]), ...stand('massage', WALK, [[19.6, 42, 0], [20.6, 42, 0]]),
  ...stand('waiting', WALK, [[28, 34.9, 0], [34, 34.9, 0], [28, 43.1, 180], [34, 43.1, 180]]), ...stand('plant-tall', WALK, [[21.3, 33, 0], [39, 34.1, 40], [21.3, 43.6, 80], [40.3, 43.6, 10]]), ...stand('plant-low', WALK, [[30, 34.9, 0], [32, 34.9, 50], [30, 43.1, 20], [32, 43.1, 70]]), ...stand('bin', WALK, [[37.5, 34.6, 0]]),
  // Behind the lifts: what the shops have too much of. And upstairs, at the end, somebody who never went home.
  ...stand('lockers', 0.02, [[59.02, 37, 90], [59.02, 38.55, 90]]), ...stand('larder', 0.02, [[59.02, 42, 90]]), ...stand('extinguisher', 0.02, [[61.68, 36, -90]]), ...stand('watercooler', 0.02, [[61.5, 39.8, 90]]),
  ...stand('larder', WALK, [[59.02, 37.4, 90], [59.02, 41.6, 90]]), ...stand('scrubber', WALK, [[61, 34.2, 180]]), ...stand('extinguisher', WALK, [[61.68, 36, -90]]), ...stand('moleride', WALK, [[60.8, 47.2, 200], [60, 48.6, 160]]),
  ...stand('quiettent', WALK, [[53.2, 48.2, 0]]), ...stand('stool', WALK, [[55, 47.4, 20]]), ...stand('mangashelf', WALK, [[55.6, 49.68, 180]]), ...stand('fridge', WALK, [[56.8, 49.3, 0]]),
  // What came with the van behind the mall.
  ...stand('pallet', 0.02, [[60.9, 46.4, 0]]), ...stand('larder', 0.02, [[60.2, 49.68, 180]]), ...stand('lockers', 0.02, [[53.4, 45.02, 0], [55, 45.02, 0]]),
  // Water on the roofs.
  { file: 'tank', x: 15, y: LOW_ROOF, z: -12.6, turn: 0 }, { file: 'tank', x: 43, y: DECK_TOP, z: -31, turn: 30 }, { file: 'tank', x: 59.6, y: HALL_ROOF, z: -23.6, turn: 90 }, { file: 'tank', x: 41.6, y: PODIUM, z: 41.6, turn: 200 },
  ...SKY_STOOD, ...REGISTRY,
  // Corners of the crossing, so that nobody cuts them.
  ...[-1, 1].flatMap((i) => [-1, 1].flatMap((k) => [0, 1, 2].map((n): Stood => ({ file: 'bollard', x: i * (7.35 + n * 0.9), y: 0, z: k * (5.75 + [0.35, 0, 0.35][n]), turn: 0 })))).filter(({ x, z }) => !(x > 0 && z > 0 && x > 8.4)),
];
/** What light goes around. */
const THIN = new Set(['newsboxes', 'parkmeter', 'busstop', 'steamstack', 'scooter', 'bollard', 'bicycle', 'wreck', 'barrier', 'cone', 'tree', 'hydrant', 'stool', 'extinguisher', 'foodtable1', 'foodtable2', 'moleride', 'laundry', 'mast', 'quiettent', 'viewer', 'walkpost', 'fortune', 'busker', 'ropes', 'steps', 'recliner', 'jarcart']);
/** The cabin on top of each car: half as wide, from where to where, and how high above the ground it ends. */
const CABIN: Record<string, readonly [half: number, back: number, front: number, high: number]> = { taxi: [0.7, -1.5, 0.9, 1.5], kei: [0.6, -1.5, 0.75, 1.52], coupe: [0.62, -1.6, 0.8, 1.22], covercar: [0.62, -1.5, 0.75, 1.55] };
const stoodIn = ({ file, x, y, z, turn }: Stood): Box[] => {
  if (file === 'lift') return [-1, 1].map((i) => box(x + i * 1.345 - 0.125, y, z - 0.15, x + i * 1.345 + 0.125, y + 2.32, z + 0.15, 'metal', { hidden: true }));
  // An arch lets you through.
  if (file === 'scanarch') return [-1, 1].map((i) => box(x + i * 0.47 - 0.055, y, z - 0.32, x + i * 0.47 + 0.055, y + 2.02, z + 0.32, 'metal', { hidden: true }));
  const [w, h, back, front] = FOOT[file];
  // Boxes only turn by quarters.
  const a = (Math.round(turn / 90) * Math.PI) / 2;
  const [c, s] = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
  const at = (u: number, v: number): [number, number] => [x + u * c + v * s, z - u * s + v * c];
  const [[ax, az], [bx, bz]] = [at(-w, back), at(w, front)];
  const body = box(Math.min(ax, bx), y, Math.min(az, bz), Math.max(ax, bx), y + h, Math.max(az, bz), 'metal', { hidden: true, clear: THIN.has(file) });
  const cabin = CABIN[file];
  if (!cabin) return [body];
  const [[px, pz], [qx, qz]] = [at(-cabin[0], cabin[1]), at(cabin[0], cabin[2])];
  return [body, box(Math.min(px, qx), y + h, Math.min(pz, qz), Math.max(px, qx), y + cabin[3], Math.max(pz, qz), 'metal', { hidden: true, clear: true })];
};
const shelter = ([x, z, turn]: readonly [number, number, number]): Box[] => ([
  // Two panes and a lit poster behind, one pane to the side, a bench, and a roof to climb on.
  [-1.98, 0, 0.06, 0.72, 2.12, 0.13, true], [0.72, 0, 0.06, 2, 2.14, 0.25, false], [-1.98, 0, 0.13, -1.9, 2.12, 1.2, true], [-1.86, 0, 0.2, 0.55, 0.47, 0.55, false], [-2.02, 2.36, -0.02, 2, 2.44, 1.47, false],
] as const).map(([u0, y0, v0, u1, y1, v1, clear]) => {
  const [[ax, az], [bx, bz]] = [placed(x, z, turn, u0, v0), placed(x, z, turn, u1, v1)];
  return box(Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), 'metal', { hidden: true, clear });
});
const posts: Box[] = [
  ...SHELTERS.flatMap(shelter),
  ...BOOTHS.flatMap(([x, y, z, turn]) => ([[-0.48, 0, -0.48, 0.48, 2.32, -0.42], [-0.48, 0, -0.42, -0.42, 2.32, 0.48], [0.42, 0, -0.42, 0.48, 2.32, 0.48], [-0.48, 2.2, -0.42, 0.48, 2.32, 0.48]] as const).map(([u0, y0, v0, u1, y1, v1], i) => {
    const [[ax, az], [bx, bz]] = [placed(x, z, turn, u0, v0), placed(x, z, turn, u1, v1)];
    return box(Math.min(ax, bx), y + y0, Math.min(az, bz), Math.max(ax, bx), y + y1, Math.max(az, bz), 'metal', { hidden: true, clear: i < 3 });
  })),
  ...LAMPS.map(([x, z]) => box(x - 0.1, 0, z - 0.1, x + 0.1, 7, z + 0.1, 'metal', { hidden: true, clear: true })), ...SIGNALS.map(([x, z]) => box(x - 0.11, 0, z - 0.11, x + 0.11, 5.9, z + 0.11, 'metal', { hidden: true, clear: true })),
  ...STOOD.flatMap(stoodIn),
];

/** Things that only the dress draws and that nobody should walk through: racks, fences, ends of handrails. */
const kept: Box[] = ([
  [-41.3, WALK, VAULT[1] + 0.15, -39.8, WALK + 2, VAULT[1] + 0.95], [-35.2, WALK, -33.65, -31.8, WALK + 2.1, -33.05], [-21.7, WALK, -33.65, -18.3, WALK + 2.1, -33.05], [-37.8, 0, -33.65, -36.2, 2.1, -33.05],
  [-14.62, 0, 25.08, -14.22, 1.27, 25.47],
  ...[37.97, 40.03].flatMap((z) => [[27.15, 0, z - 0.05, 28, 1.05, z + 0.05], [37, WALK, z - 0.05, 37.75, WALK + 1.05, z + 0.05]]),
] as [number, number, number, number, number, number][]).map(([x0, y0, z0, x1, y1, z1]) => box(x0, y0, z0, x1, y1, z1, 'metal', { hidden: true, clear: true }));

export const DISTRICT: readonly Box[] = [...posts, ...lamps, ...ground, ...around, ...registry, ...houses, ...square, ...mall, ...garage, ...skywalk, ...station, ...kept, ...SKY_BOXES];

const D = 0.05;
const inX = (id: string, z: number, x0: number, x1: number, y: number, extra: Partial<DoorDef> = {}): DoorDef => ({ id, x0, x1, z0: z - D, z1: z + D, y0: y, y1: y + 2.2, ...extra });
const inZ = (id: string, x: number, z0: number, z1: number, y: number, extra: Partial<DoorDef> = {}): DoorDef => ({ id, x0: x - D, x1: x + D, z0, z1, y0: y, y1: y + 2.2, ...extra });
export const DISTRICT_DOORS: readonly DoorDef[] = [
  inX('registry-back', RZ0 + 0.15, -42.6, -41.2, 0, { locked: true, room: [0, 1] }), inZ('guards', -36, -31.4, -30.2, 0), inZ('records', -36, -15.4, -14.2, 0), inX('records-back', -20, -41, -39.8, 0),
  inX('registry-vault', VAULT[1], -38.6, -37.4, WALK, { locked: true, room: [0, 1] }),
  inZ('noodle-alley', 28.85, -13.4, -12.2, 0), inX('noodle-back', -25.85, 23.6, 24.8, 0), inX('mall-back', SZ1 - 0.15, 50.2, 51.6, 0), inZ('mall-side', CX1 - 0.15, 32, 33.4, 0),
];

export const DISTRICT_PRIZE = { x: -39.1, y: WALK + 1.15, z: -13.6 };
/** Where you come up: out of the station, with the square and the crossing ahead. */
export const DISTRICT_START = { x: 19, y: 0, z: 25, yaw: 0.62 };
/** What calls the next situation: a phone at the station's mouth. */
export const DISTRICT_POST = { x: 22.6, y: 0, z: 23.4 };
