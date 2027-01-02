import type { Cells, Part, Wall } from '../cells.ts';
import type { Builder } from '../city.ts';
import type { P2 } from '../../../../content/mile/tower.ts';
import type { Skin } from '../surfaces.ts';

/** What the house behind a front is like, as far as its front needs to know. */
export interface About { seed: number; /** Of the whole house, in meters. */ top: number; year: number; /** What the city calls its class: A one family, B two, C walk-up, D elevator, K shop, O office and so on. */ kind: string; shops: boolean }

/** One wall of a house, in the house's own meters: from a to b, as you look at it from outside. */
export interface Front { a: P2; b: P2; y0: number; y1: number; floors: number; bays: number; seed: number; paint: number; skin: number; /** People look at it from a street. */ street: boolean }

/**
 * How one kind of New York house looks from outside. One file each, listed in index.ts. Everything is optional but the grid of windows:
 * a wall is cut in bays and floors near `size`, `glass` says where the pane lies in each of them, and `dress` hangs parts on the grid.
 */
export interface Manner {
  /** The bay and the floor the parts were drawn for, in meters. */
  size: [bay: number, floor: number];
  /** Where the glass lies in a bay, as parts of it: left, bottom, right, top. Parts must leave this hole open. */
  glass: [x0: number, y0: number, x1: number, y1: number];
  /** The window that the shader draws in the hole from afar, and its rooms: 0 offices, 1 flats, 4 a loft with small panes, 5 two sashes. */
  like: 0 | 1 | 4 | 5;
  /** A curtain wall: `walls` is then the color of its glass. */
  glazed?: boolean;
  /** Parts that stand there thousands of times, by name. Names start with the manner's own, such as `tenementWindow`. */
  parts: Record<string, Part>;
  /** What covers a corner where two fronts meet, and how thick. */
  corner: [part: string, wide: number];
  /** The color of its walls, where the data's guess isn't good enough. */
  walls?: (about: About, wall: number) => number;
  /** Colors of its trim. The house's seed picks one. */
  paints: readonly number[];
  /** What its walls without windows are made of. */
  bare: Skin;
  /** Part of its windows with light on at night. */
  awake: number;
  /** Hangs parts on a front. `wall` is its grid. */
  dress: (cells: Cells, wall: Wall, front: Front, about: About) => void;
  /** The top edge over a street, in place of the plain cornice. Near you only. */
  crown?: (b: Builder, front: Front, about: About) => void;
  /**
   * The ground floor toward a street where no shop is: stoops, doors, areas with railings. Draw into `b.kit` what is seen from afar and hang parts
   * for the rest. Gives back how high it is, and the grid begins there.
   */
  foot?: { high: (about: About) => number; draw: (b: Builder, front: Front, about: About) => void };
  /** Where shops are, this stands over them: a sign band, or nothing. */
  over?: (b: Builder, front: Front, about: About) => void;
}
