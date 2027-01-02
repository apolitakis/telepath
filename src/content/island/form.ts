/** How the island lies in its file. Both the tool that writes it (tools/manhattan/pack.ts) and the game read this. */
export const ISLAND = 'manhattan/island.ktx2';
/** Corners are whole steps of five centimeters. */
export const STEP = 0.05;
/** The square of one tile, in meters, and where the first one starts. */
export const TILE = 400, X0 = -4200, Z0 = -16400, WIDE = 20, LONG = 61;
/** One cell of the chart, in meters. */
export const CELL = 10;

/** Trees stand on whole steps of 20 cm, and their sizes are kept in them too. 0 is a plane or an oak, 1 an elm, 2 a cherry or crabapple. */
export const TREE_STEP = 0.2;
/** A street tree is `thing` size times this high. From GROWN on it is drawn and read as a grown tree, not as a young one on its stakes. */
export const YOUNG = 6, GROWN = 150;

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
  /** From and to in cm, how high a slope goes on over it, and the way one slope falls in tenths of a degree, or -1. */
  tiers: 4,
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
  /** How many trees each tile has, in the order of the tiles. Then each tree: x and z from the tile's corner, and height, crown width, kind. */
  groves: 1,
  treeAt: 2,
  treeSize: 3,
  /** Across the water (tools/manhattan/shores.py). Pieces of flat ground: corners, kind (0 land, 1 park), height in m. Then their corners. */
  shorePiece: 3,
  /** Outlines that drop to the water or down a cliff: corners, foot and top in m. Then their corners. */
  shoreRing: 3,
  /** Main streets: corners, width in m. Then their corners. */
  shoreRoadOf: 2,
  /** A house as one box: x, z in steps of SHORE_STEP; width, depth in m, turn in degrees, kind; height in dm and the ground under it in m. */
  shoreBox: 2,
  shoreShape: 4,
  shoreHigh: 2,
  /** A crown in a park: x, z in SHORE_STEP; height and the ground under it in m. */
  shoreTree: 2,
  shoreCrown: 2,
} as const;
/** Boxes and trees across the water stand on whole half meters. */
export const SHORE_STEP = 0.5;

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
