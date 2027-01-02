import { TOWERS } from '../district-city.ts';
import type { Lane } from '../area.ts';
import type { Tower } from '../night.ts';
import type { Box } from '../shape.ts';
import { standing } from '../traffic.ts';
import { builtOf, HALF, mile, type Mile } from './plan.ts';
import { dice, towerBoxes } from './tower.ts';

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

/** Where the mile ends, the city doesn't: three rows of towers on every side, for the skyline only. */
export const BEYOND: readonly Tower[] = ((): Tower[] => {
  const rnd = dice(990);
  const out: Tower[] = [];
  for (let row = 0; row < 4; row++) {
    const off = HALF + 46 + row * 74;
    for (const side of [0, 1, 2, 3]) for (let along = -off - 20; along < off + 20; along += 40 + rnd() * 34) {
      const [w, d] = [24 + rnd() * 20, 24 + rnd() * 20];
      const [a, b] = [along + rnd() * 10, (side & 1 ? 1 : -1) * (off + (rnd() - 0.5) * 30)];
      const [x, z] = side < 2 ? [a, b] : [b, a];
      const h = 40 + 90 * rnd() + 190 * rnd() ** 4;
      if (out.some((t) => Math.abs(t.x - x) < (t.w + w) / 2 + 3 && Math.abs(t.z - z) < (t.d + d) / 2 + 3)) continue;
      out.push({ x, z, w, d, h, y: -1, seed: 9000 + out.length });
    }
  }
  return out;
})();
export { frontsOf, onSide } from './fronts.ts';
export { mileSigns, NEON, type MileSign } from './signs.ts';
export { address, districtAt, DISTRICTS, LANDMARKS, kanji, openName, streetAt, streetName, towerName, type Name } from './names.ts';
export { shopsOf, type Shop } from './shops.ts';
export { TRADES, type Group, type Trade } from './trades.ts';

/**
 * Cars in the air go along the wide streets, one way on each side, in storeys: most of them low, fewer and faster ones over the roofs. Those that
 * run north and south have storeys of their own, so that nobody meets at a corner. The crossing's own streets have their own low ones.
 */
export const mileLanes = (): Lane[] => [['ns', mile().ns], ['ew', mile().ew]].flatMap(([way, list]) => (list as Mile['ns']).filter((s) => s.road > 4).flatMap((s, i): Lane[] => [0, 1, 2].filter((storey) => storey < (s.road > 5 ? 3 : 1) && !(s.at === 0 && storey === 0)).flatMap((storey) => [-1, 1].map((side): Lane => {
  const y = (way === 'ns' ? [26, 47, 74] : [37.5, 59, 88])[storey] + (side < 0 ? 0 : 3.6) + (storey ? (i % 3) * 1.2 : 0), off = s.at + side * 3.8;
  const long = HALF * 2 + 300, speed = [18, 26, 36][storey] + (i % 4) * 2, cars = [s.road > 5 ? 44 : 30, 30, 20][storey];
  return way === 'ns' ? { at: [off, y, 0], way: side < 0 ? 180 : 0, long, speed, cars } : { at: [0, y, off], way: side < 0 ? 90 : -90, long, speed, cars };
}))));
/** Cars that have landed near a place for now. */
export const mileComes = (time: number, x: number, y: number, z: number): Box[] => standing(mile().stops, time, x, y, z, 24);
export { mileWalks } from './walks.ts';
