import { NOWHERE, type Area } from '../area.ts';
import { ISLAND_LIFTS } from './lifts.ts';
import { box } from '../shape.ts';

/** Far off and under the water, since a map has to have at least one box of its own. */
const NOTHING = [box(-9000, -60, 20000, -8999, -59, 20001, 'road')];
const ROAD = -0.15;

/** The real Manhattan, as src/content/island reads it from its file. Nothing here was baked: all its light is worked out as you go. */
export const MANHATTAN: Area = {
  id: 'manhattan', boxes: NOTHING, doors: [], lifts: ISLAND_LIFTS,
  sheet: { density: 1, width: 64, most: 8, deep: true, between: 1e9 },
  grids: [{ x0: -9000, y0: -60, z0: 20000, cell: 1, nx: 2, ny: 2, nz: 2 }], between: 1e9,
  rooms: [NOWHERE], under: [],
  mirror: () => ({ lo: [-1e5, -3, -1e5], hi: [1e5, 300, 1e5], eye: [0, 2, 0] }),
  wet: () => ROAD,
  shade: { half: 2, x: -9000, z: 20000 },
  shines: [], props: [], vents: [], mists: [], lanes: [], farSigns: [], towers: [], middle: [-660, -690], mile: true, island: true,
};
