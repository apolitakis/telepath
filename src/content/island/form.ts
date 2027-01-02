/** How the island lies in its file. Both the tool that writes it (tools/manhattan/pack.ts) and the game read this. */
export const ISLAND = 'manhattan/island.ktx2';
/** Corners are whole steps of five centimeters. */
export const STEP = 0.05;
/** The square of one tile, in meters, and where the first one starts. */
export const TILE = 400, X0 = -4200, Z0 = -16400, WIDE = 20, LONG = 61;
/** One cell of the chart, in meters. */
export const CELL = 10;

export const MAKES = ['brick', 'apartment', 'stone', 'brown', 'flats', 'fine', 'slabs', 'deco', 'shed', 'estate', 'bands', 'iron', 'mill', 'heavy', 'black'] as const;
export type IslandMake = (typeof MAKES)[number];
export const SKIN_OF = ['road', 'paving', 'leaf', 'path', 'water', 'floor'] as const;
export const ROOFS = ['house', 'tank', 'unit'] as const;
/** What a side of a house looks at. Above these it is a neighbor, and the number is how high that one stands, in decimeters. */
export const STREET = 0, YARD = -1;

/** How many numbers each thing has in its list. */
export const LONG_OF = {
  /** Which tile: i, j, and the first of its pieces, houses, things and curbs. */
  tiles: 6,
  /** x, z, height of the ground in cm, turn in tenths, make, color, year, floors, class, tiers, things on the roof, bin. */
  houses: 12,
  /** From and to in cm, and how high a slope goes on over it. */
  tiers: 3,
  /** kind, x, z, w, d, y, h, all in steps. */
  roofs: 7,
  /** kind, x, z, turn, size in hundredths. */
  things: 5,
  /** house, the wall's x0, z0, x1, z1, shops. */
  fronts: 6,
  /** along and width in cm, trade, and whether it is open. */
  shops: 4,
  /** name, width in cm, way, lanes, kind, corners. */
  streets: 6,
  crossings: 4,
} as const;

export interface IslandAbout {
  /** Kinds of things, trades and streets by number. */
  things: string[];
  trades: string[];
  streets: string[];
  classes: string;
  /** What the chart covers, in cells. */
  chart: [wide: number, long: number];
  from: string[];
}
