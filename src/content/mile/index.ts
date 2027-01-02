import { DISTRICT_DOORS } from '../district.ts';
import { TOWERS } from '../district-city.ts';
import { DISTRICT_GLASS, DISTRICT_LIFTS, DISTRICT_PANES } from '../district-ways.ts';
import type { Lift } from '../entrances.ts';
import type { Lane } from '../area.ts';
import type { Box, DoorDef } from '../shape.ts';
import { railBoxes, railComes } from '../rail.ts';
import { ropewayBoxes } from '../ropeway.ts';
import { standing } from '../traffic.ts';
import { LOT_DOORS, LOT_LIFTS, LOTS } from './lots.ts';
import { builtOf, HALF, mile, type Mile } from './plan.ts';
import { hullOf, isSite } from './sites.ts';
import { ENDS } from './size.ts';
import { towerBoxes } from './tower.ts';

export { builtOf, HALF, INNER, mile, type House, type Lamp, type Mile, type Open, type Quarter, type Rect, type Side, type Street } from './plan.ts';
export { LOT_DOORS, LOT_ENTRANCES, LOT_LIFTS, lotAt, LOTS, OUTER, under, type Lot } from './lots.ts';
export { built, dice, RIM, type Block, type Built, type Deck, type P2, type Thing, type ThingKind } from './tower.ts';

/** How far and how high one can fly. Past the last street the city goes on, but only to look at. */
export const MILE_AIR = { x0: -HALF, z0: -HALF, x1: HALF, z1: HALF, top: 400 } as const;

let solids: Box[] | null = null;
/** Everything solid that the crossing's own boxes don't have: the mile, and the towers over the crossing. The one with the landing roof has boxes of its own. */
export function farBoxes(): readonly Box[] {
  return (solids ??= [...mile().solids, ...DISTRICT_PANES, ...railBoxes(), ...ropewayBoxes(), ...TOWERS.filter((t) => !t.bare).flatMap((t) => towerBoxes(t, builtOf(t)))]);
}

/** Every door of the city that opens, and every elevator. */
export const CITY_DOORS: readonly DoorDef[] = [...DISTRICT_DOORS, ...DISTRICT_GLASS, ...LOT_DOORS];
export const CITY_LIFTS: readonly Lift[] = [...DISTRICT_LIFTS, ...LOT_LIFTS];

/** Every house and tower as one upright block, for flyers to keep off. */
export const mileHulls = (): { x: number; z: number; w: number; d: number; h: number }[] => [
  ...[...TOWERS, ...mile().houses.flatMap((h) => h.tower ?? [])].map(({ x, z, w, d, h, y = 0 }) => ({ x, z, w, d, h: Math.max(0, y) + h })),
  ...LOTS.flatMap(({ at: [x, z], hulls }) => hulls.map(([x0, z0, x1, z1, top]) => ({ x: x + (x0 + x1) / 2, z: z + (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: top }))),
  ...mile().open.filter(({ seed }) => isSite(seed)).map(hullOf).map(([x0, z0, x1, z1, top]) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: top })),
  ...mile().houses.map(({ x0, z0, x1, z1, top }) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: top })),
];

export { frontsOf, onSide } from './fronts.ts';
export { whole } from './steps.ts';
export { NOBORI, mileSigns, NEON, signsIn, type Line, type MileSign } from './signs.ts';
export { address, districtAt, DISTRICTS, LANDMARKS, kanji, openName, streetAt, streetName, towerName, type Name } from './names.ts';
export { CELL, EM, known, long, PAD, SHEET_HIGH, SHEET_WIDE, spotOf, FACES, type Face } from './letters.ts';
export { PHRASES, RUNNING } from './phrases.ts';
export { shopsIn, shopsKnown, shopsOf, stairsOf, units, type Shop } from './shops.ts';
export { TRADES, type Group, type Trade } from './trades.ts';

/**
 * Cars in the air go along the wide streets, one way on each side, in storeys: most of them low, fewer and faster ones over the roofs. Those that
 * run north and south have storeys of their own, so that nobody meets at a corner. The crossing's own streets have their own low ones.
 */
export const mileLanes = (): Lane[] => [['ns', mile().ns], ['ew', mile().ew]].flatMap(([way, list]) => (list as Mile['ns']).filter((s) => s.road > 4).flatMap((s, i): Lane[] => [0, 1, 2].filter((storey) => storey < (s.road > 5 ? 3 : 1) && !(s.at === 0 && storey === 0)).flatMap((storey) => [-1, 1].map((side): Lane => {
  const y = (way === 'ns' ? [26, 47, 74] : [37.5, 59, 88])[storey] + (side < 0 ? 0 : 3.6) + (storey ? (i % 3) * 1.2 : 0), off = s.at + side * 3.8;
  // Only the widest avenues go on behind the mile. Over the others stand houses there.
  const ends = s.at === 0 || s === list[0] || s === list[list.length - 1] ? undefined : ENDS[way as 'ns' | 'ew'];
  const long = HALF * 2 + 300, speed = [18, 26, 36][storey] + (i % 4) * 2, cars = [s.road > 5 ? 44 : 30, 30, 20][storey];
  return way === 'ns' ? { at: [off, y, 0], way: side < 0 ? 180 : 0, long, speed, cars, ends } : { at: [0, y, off], way: side < 0 ? 90 : -90, long, speed, cars, ends };
}))));
/** Cars that have landed near a place for now, and trains that go by. */
export const mileComes = (time: number, x: number, y: number, z: number): Box[] => [...standing(mile().stops, time, x, y, z, 24), ...railComes(time, x, y, z)];
export { mileWalks } from './walks.ts';
export { isSite } from './sites.ts';
export { placeOf, THEMES, type Glow, type Piece, type PieceKind, type Place, type Theme } from './places.ts';
