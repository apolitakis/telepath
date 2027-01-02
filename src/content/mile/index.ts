import { TOWERS } from '../district-city.ts';
import type { Lane } from '../area.ts';
import type { Box } from '../shape.ts';
import { builtOf, HALF, mile, type Mile } from './plan.ts';
import { towerBoxes } from './tower.ts';

export { builtOf, HALF, INNER, mile, type House, type Lamp, type Mile, type Open, type Quarter, type Side, type Street } from './plan.ts';
export { built, dice, RIM, type Block, type Built, type Deck, type P2, type Thing, type ThingKind } from './tower.ts';

/** How far and how high one can fly. Past the last street the city goes on, but only to look at. */
export const MILE_AIR = { x0: -HALF, z0: -HALF, x1: HALF, z1: HALF, top: 400 } as const;

let solids: Box[] | null = null;
/** Everything solid that the crossing's own boxes don't have: the mile, and the towers over the crossing. The one with the landing roof has boxes of its own. */
export function farBoxes(): readonly Box[] {
  return (solids ??= [...mile().solids, ...TOWERS.filter((t) => !t.bare).flatMap((t) => towerBoxes(t, builtOf(t)))]);
}

/** Every house and tower as one upright block, for flyers to keep off. */
export const mileHulls = (): { x: number; z: number; w: number; d: number; h: number }[] => [
  ...[...TOWERS, ...mile().houses.flatMap((h) => h.tower ?? [])].map(({ x, z, w, d, h, y = 0 }) => ({ x, z, w, d, h: Math.max(0, y) + h })),
  ...mile().houses.map(({ x0, z0, x1, z1, top }) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: top })),
];

export { frontsOf, onSide } from './fronts.ts';
export { mileSigns, NEON, type Line, type MileSign } from './signs.ts';
export { address, districtAt, DISTRICTS, LANDMARKS, kanji, openName, streetAt, streetName, towerName, type Name } from './names.ts';
export { CELL, EM, known, long, PAD, SHEET_HIGH, SHEET_WIDE, spotOf, FACES, type Face } from './letters.ts';
export { PHRASES, RUNNING } from './phrases.ts';
export { shopsOf, stairsOf, units, type Shop } from './shops.ts';
export { TRADES, type Group, type Trade } from './trades.ts';

/** Cars in the air go along the wide streets, one way on each side, in two storeys. The crossing's own streets have theirs. */
export const mileLanes = (): Lane[] => [['ns', mile().ns], ['ew', mile().ew]].flatMap(([way, list]) => (list as Mile['ns']).filter((s) => s.road > 4 && s.at !== 0).flatMap((s, i): Lane[] => [-1, 1].map((side): Lane => {
  const y = (way === 'ns' ? 27 : 36) + (i % 3) * 5 + (side < 0 ? 0 : 3.5), off = s.at + side * 3.8;
  const long = HALF * 2 + 300;
  return way === 'ns'
    ? { at: [off, y, 0], way: side < 0 ? 180 : 0, long, speed: 18 + (i % 4) * 2, cars: s.road > 6 ? 26 : 13 }
    : { at: [0, y, off], way: side < 0 ? 90 : -90, long, speed: 19 + (i % 3) * 2, cars: s.road > 6 ? 26 : 13 };
})));
export { mileWalks } from './walks.ts';
export { placeOf, THEMES, type Piece, type PieceKind, type Place, type Theme } from './places.ts';
