import type { Box } from '../shape.ts';
import { box } from '../shape.ts';
import { CITY_HALF, landAt, TILE, TILES } from './districts.ts';
import { DEEP, lotBoxes } from '../mile/lots.ts';
import { rectOf, tileAt } from './streets.ts';
import type { Waters } from '../../sim/player.ts';
import { shore } from './rivers.ts';
import { shoreSolids } from './shore/index.ts';
import { SEA as SEA_LEVEL } from './shore/models.ts';
import { tile } from './tile.ts';

/** How far past the last quay one can fly. Behind that there is only smog. */
const SEA = 1200, OUT = SEA / TILE + 1;
export const CITY_AIR = { x0: -CITY_HALF - SEA, z0: -CITY_HALF - SEA, x1: CITY_HALF + SEA, z1: CITY_HALF + SEA, top: 400 } as const;

/** Around a place, tiles up to this far off are solid. Farther than any bullet, and than the last of the people who walk around you. */
const NEAR = 180;
/** The bottom of the harbor, a little under its water, so that whoever falls in stands up to the chest in it. */
const BED = -4.3;
const seas = new Map<number, readonly Box[]>();
const sea = (i: number, j: number): readonly Box[] => {
  const key = (j + OUT) * (TILES + OUT * 2) + i + OUT;
  let s = seas.get(key);
  if (!s) {
    const [x0, z0, x1, z1] = i >= 0 && j >= 0 && i < TILES && j < TILES ? rectOf(i, j) : [i * 400 - CITY_HALF, j * 400 - CITY_HALF, (i + 1) * 400 - CITY_HALF, (j + 1) * 400 - CITY_HALF];
    seas.set(key, (s = [box(x0, BED - 1, z0, x1, BED, z1, 'road', { hidden: true })]));
  }
  return s;
};

let deep: Map<string, Box[]> | null = null;
/** What lies under a tile: the tunnels, which run on from tile to tile. */
function below(i: number, j: number): readonly Box[] {
  if (!deep) {
    deep = new Map();
    for (const b of DEEP.flatMap(lotBoxes)) {
      const [a, c] = [tileAt(b.x0, b.z0), tileAt(b.x1, b.z1)];
      for (let v = a[1]; v <= c[1]; v++) for (let u = a[0]; u <= c[0]; u++) { const key = `${u} ${v}`, list = deep.get(key); if (list) list.push(b); else deep.set(key, [b]); }
    }
  }
  return deep.get(`${i} ${j}`) ?? [];
}

/** Everything solid on the tiles around a place, except on the square mile, which is always there. */
export function cityTiles(x: number, z: number): readonly (readonly Box[])[] {
  // Out over the sea the tiles count on.
  const at = (v: number, k: number): number => (Math.abs(v) < CITY_HALF ? k : Math.max(-OUT, Math.min(TILES - 1 + OUT, Math.floor((v + CITY_HALF) / TILE))));
  const [a, b] = tileAt(x - NEAR, z - NEAR), [c, d] = tileAt(x + NEAR, z + NEAR);
  const out: (readonly Box[])[] = [];
  for (let j = at(z - NEAR, b); j <= at(z + NEAR, d); j++) for (let i = at(x - NEAR, a); i <= at(x + NEAR, c); i++) {
    const land = landAt(i, j);
    if (land === 'sea') out.push(sea(i, j));
    else if (land !== 'mile') out.push(tile(i, j)!.plan.solids);
    const more = shoreSolids(i, j);
    if (more.length) out.push(more);
    const low = below(i, j);
    if (low.length) out.push(low);
  }
  return out;
}

/** The water of the city, for whoever swims in it. Off the sea's shore it also says which way land is, and in a river any way is right. */
export const cityWaters: Waters = {
  level: SEA_LEVEL,
  at(x, z) {
    const [i, j] = [Math.floor((x + CITY_HALF) / TILE), Math.floor((z + CITY_HALF) / TILE)];
    const inside = Math.abs(x) < CITY_HALF && Math.abs(z) < CITY_HALF;
    if (inside && landAt(...tileAt(x, z)) !== 'sea') { const off = shore(x, z); return off < 0 ? { far: -off, dx: 0, dz: 0 } : null; }
    let far = Infinity, [dx, dz] = [-x, -z];
    for (let b = Math.max(0, j - 4); b <= Math.min(TILES - 1, j + 4); b++) for (let a = Math.max(0, i - 4); a <= Math.min(TILES - 1, i + 4); a++) {
      if (landAt(a, b) === 'sea') continue;
      const [x0, z0, x1, z1] = rectOf(a, b), [ox, oz] = [Math.max(x0, Math.min(x1, x)) - x, Math.max(z0, Math.min(z1, z)) - z], l = Math.hypot(ox, oz);
      if (l < far) [far, dx, dz] = [l, ox, oz];
    }
    const l = Math.hypot(dx, dz) || 1;
    return { far: Math.min(far, 2000), dx: dx / l, dz: dz / l };
  },
};
