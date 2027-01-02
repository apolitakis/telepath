import type { Box } from '../shape.ts';
import { box } from '../shape.ts';
import { CITY_HALF, landAt, TILES } from './districts.ts';
import { rectOf, tileAt } from './streets.ts';
import { tile } from './tile.ts';

/** How far and how high one can fly. Past the harbor there is only smog. */
export const CITY_AIR = { x0: -CITY_HALF - 300, z0: -CITY_HALF - 300, x1: CITY_HALF + 300, z1: CITY_HALF + 300, top: 400 } as const;

/** Around a place, tiles up to this far off are solid. Farther than any bullet, and than the last of the people who walk around you. */
const NEAR = 180;
/** The bottom of the harbor, a little under its water, so that whoever falls in stands up to the chest in it. */
const DEEP = -4.3;
const seas = new Map<number, readonly Box[]>();
const sea = (i: number, j: number): readonly Box[] => {
  const key = (j + 2) * (TILES + 4) + i + 2;
  let s = seas.get(key);
  if (!s) {
    const [x0, z0, x1, z1] = i >= 0 && j >= 0 && i < TILES && j < TILES ? rectOf(i, j) : [i * 400 - CITY_HALF, j * 400 - CITY_HALF, (i + 1) * 400 - CITY_HALF, (j + 1) * 400 - CITY_HALF];
    seas.set(key, (s = [box(x0, DEEP - 1, z0, x1, DEEP, z1, 'road', { hidden: true })]));
  }
  return s;
};

/** Everything solid on the tiles around a place, except on the square mile, which is always there. */
export function cityTiles(x: number, z: number): readonly (readonly Box[])[] {
  const [a, b] = tileAt(x - NEAR, z - NEAR), [c, d] = tileAt(x + NEAR, z + NEAR);
  const out: (readonly Box[])[] = [];
  for (let j = z - NEAR < -CITY_HALF ? -1 : b; j <= (z + NEAR > CITY_HALF ? TILES : d); j++) for (let i = x - NEAR < -CITY_HALF ? -1 : a; i <= (x + NEAR > CITY_HALF ? TILES : c); i++) {
    const land = landAt(i, j);
    if (land === 'sea') out.push(sea(i, j));
    else if (land !== 'mile') out.push(tile(i, j)!.plan.solids);
  }
  return out;
}
