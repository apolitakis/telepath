/**
 * What landmarks are made of: photographs of real surfaces, two pictures each, in art/landmarks/surfaces (tools/landmarks/surfaces.py makes them).
 * `wide` is how many meters one picture shows, `mean` its average in linear light, `hue` how much of its own color stays under paint,
 * `much` how strongly it shows, `rough` times its own roughness and `metal` how much of it is bare metal.
 */
export interface Stuff { file: string; wide: number; mean: readonly [number, number, number]; hue: number; much: number; rough: number; metal: number }
import means from './surfaces.json' with { type: 'json' };

const s = (file: keyof typeof means, wide: number, hue: number, much: number, rough: number, metal = 0): Stuff => ({ file, wide, mean: means[file] as [number, number, number], hue, much, rough, metal });
export const STUFF = {
  /** Smooth paint and enamel. */
  paint: s('hangar_concrete_floor', 3, 0, 0.25, 0.75),
  concrete: s('brushed_concrete', 3, 0.5, 0.9, 1),
  rawConcrete: s('concrete_wall_006', 3, 0.5, 1, 1),
  panel: s('concrete_panels', 3, 0.4, 0.9, 1),
  asphalt: s('asphalt_02', 3, 0.4, 1, 0.9),
  paving: s('granite_tile_03', 1.8, 0.4, 0.8, 0.7),
  granite: s('granite_tile', 2.4, 0.6, 0.8, 0.32),
  marble: s('marble_01', 2.5, 0.9, 0.9, 0.3),
  terrazzo: s('terrazzo_tiles', 2, 0.8, 0.9, 0.5),
  brick: s('brick_wall_10', 2.2, 0.8, 1, 1),
  plaster: s('grey_plaster', 3, 0.4, 0.6, 1),
  metal: s('metal_plate_02', 2, 0.15, 0.55, 0.55, 0.85),
  steel: s('hangar_concrete_floor', 3, 0, 0.22, 0.5, 0.95),
  /** Plate with a raised pattern, for steps and hatches. */
  checker: s('metal_plate', 2.4, 0.1, 0.35, 0.5, 0.95),
  painted: s('rusty_painted_metal', 2, 0.15, 0.45, 0.8, 0.1),
  corrugated: s('corrugated_iron', 2, 0.2, 0.9, 0.7, 0.5),
  tread: s('rusty_metal_grid', 1.2, 0.1, 0.9, 0.7, 0.8),
  parquet: s('herringbone_parquet', 1.5, 0.95, 1, 0.55),
  veneer: s('walnut_veneer', 1.6, 0.9, 1, 0.6),
  planks: s('dark_wooden_planks', 2, 0.8, 1, 0.9),
  leather: s('brown_leather', 0.7, 0.3, 0.9, 0.8),
  cloth: s('rough_linen', 0.5, 0.1, 0.8, 1),
  carpet: s('dirty_carpet', 1.6, 0.2, 0.7, 1),
  soil: s('brown_mud_leaves_01', 2, 1, 1, 1),
  grass: s('leafy_grass', 2, 1, 1, 1),
  pebbles: s('clean_pebbles', 1.5, 0.7, 1, 0.8),
  tiles: s('long_white_tiles', 1.3, 0.3, 0.7, 0.5),
  facade: s('rectangular_facade_tiles', 1.5, 0.3, 0.8, 0.5),
} as const;
export type Surface = keyof typeof STUFF;
export const SURFACE_NAMES = Object.keys(STUFF) as Surface[];
export const layerOf = (s: Surface): number => SURFACE_NAMES.indexOf(s);
/** Files, each once. Several surfaces may share one. */
export const FILES = [...new Set(SURFACE_NAMES.map((n) => STUFF[n].file))];
/** Which of them are loaded, in the order of their layers. The game keeps only those that its towers wear, and says so before anything is made. */
export const layers = { files: FILES as readonly string[], /** All in one file, tools/landmarks/game.ts. */ packed: false };
