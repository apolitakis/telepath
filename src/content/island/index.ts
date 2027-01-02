import type { Prop } from '../night.ts';
import type { Box } from '../shape.ts';
import type { Lamp } from '../mile/plan.ts';
import { footOf } from '../mile/plan.ts';
import { CELL, GROWN, LONG, LONG_OF, MAKES, ROOFS, SKIN_OF, STEP, TILE, TREE_STEP, WIDE, X0, YOUNG, Z0, type IslandAbout, type IslandMake } from './form.ts';
import { bridgeSolids } from './bridges.ts';
import { parkOf, pathEdges } from './parks.ts';
import { PERCHES } from './landmarks.ts';
import { stepsOf } from './lean.ts';
import { shaftsOn } from './lifts.ts';
import { shoreSolids, shoresFrom, type ShoreList } from './shores.ts';
import { ENTRANCES } from './subway.ts';

export { CELL, LONG, STEP, TILE, WIDE, X0, Z0, ISLAND, type IslandAbout, type IslandMake } from './form.ts';

/** The real Manhattan. Its numbers come from one file, which has to be there before anything here is asked. How it is made: docs/MANHATTAN.md. */

type Numbers = Int32Array | Uint16Array | Uint8Array | Int8Array;
export type IslandLists = Record<'tiles' | 'skins' | 'tops' | 'sides' | 'corners' | 'houses' | 'tiers' | 'rings' | 'around' | 'walls' | 'looks' | 'cuts' | 'cut' | 'roofs' | 'things' | 'fronts' | 'shops' | 'said' | 'streets' | 'lines' | 'crossings' | 'chart' | 'groves' | 'treeAt' | 'treeSize' | 'roads' | ShoreList, Numbers>;

/** A flat piece of ground without dents. */
export interface Piece { skin: (typeof SKIN_OF)[number]; y: number; at: number[] }
/** One storey or more of a house with the same outline. Corners are in meters from the middle of the house: x, z, x, z. */
export interface Tier {
  y0: number; y1: number;
  /** How much higher a slope goes on over it. */
  up: number;
  /** The way it falls, if it's one slope: an angle from +x to +z. Otherwise every wall slopes to the middle. */
  lean?: number;
  /** The outline, and holes in it, with what each side looks at: 0 a street, -1 a yard, and above that how high the neighbor there stands. */
  rings: { at: number[]; looks: number[] }[];
  /** The same as parts without dents. */
  parts: number[][];
}
export interface Shop { /** Meters along the wall, and how wide. */ along: number; wide: number; trade: string; name: string; open: boolean }
export interface Front { x0: number; z0: number; x1: number; z1: number; shops: Shop[] }
export interface IslandHouse {
  id: number; x: number; z: number;
  /** In degrees. */
  turn: number;
  make: IslandMake; wall: number; year: number; floors: number;
  /** The city's own class of building, such as D for flats with a lift. */
  kind: string;
  tiers: Tier[];
  roofs: { kind: (typeof ROOFS)[number]; x: number; z: number; w: number; d: number; y: number; h: number }[];
  top: number;
  fronts: Front[];
}
/** A grown tree: where, how high and wide, and 0 a plane or an oak, 1 an elm, 2 a cherry or crabapple. */
export interface IslandTree { x: number; z: number; high: number; wide: number; kind: 0 | 1 | 2 }
export interface IslandTile {
  i: number; j: number;
  x0: number; z0: number; x1: number; z1: number;
  pieces: Piece[];
  houses: IslandHouse[];
  props: Prop[];
  lamps: Lamp[];
  trees: IslandTree[];
}
export interface IslandStreet { name: string; wide: number; way: 0 | 1 | 2; lanes: number; kind: number; level: number; line: number[] }

interface Held { about: IslandAbout; l: IslandLists; tiles: Map<number, number>; starts: Record<'corner' | 'tier' | 'ring' | 'wall' | 'cuts' | 'cut' | 'roof' | 'front' | 'shop' | 'tree', Int32Array>; said: string[] }
let held: Held | null = null;
export const islandHere = (): boolean => held !== null;
const all = (): Held => {
  if (!held) throw new Error('The island was not loaded');
  return held;
};

/** Where each begins, when `many` says how long they are. */
function sums(many: ArrayLike<number>, stride = 1, at = 0): Int32Array {
  const n = many.length / stride, out = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) out[i + 1] = out[i] + many[i * stride + at];
  return out;
}

export function islandFrom(about: IslandAbout, l: IslandLists): void {
  const tiles = new Map<number, number>();
  for (let t = 0; t < l.tiles.length / LONG_OF.tiles; t++) tiles.set(l.tiles[t * LONG_OF.tiles + 1] * WIDE + l.tiles[t * LONG_OF.tiles], t);
  const tier = sums(l.houses, LONG_OF.houses, 9), ring = sums(l.rings), cuts = sums(l.cuts);
  // A cut says how long it is before its corners.
  const cut = new Int32Array(l.cuts.length + 1);
  for (let t = 0, at = 0; t < l.cuts.length; t++) {
    for (let k = 0; k < l.cuts[t]; k++) at += 1 + l.cut[at];
    cut[t + 1] = at;
  }
  const many = l.houses.length / LONG_OF.houses, front = new Int32Array(many + 1);
  for (let f = 0; f < l.fronts.length; f += LONG_OF.fronts) front[l.fronts[f] + 1]++;
  for (let h = 0; h < many; h++) front[h + 1] += front[h];
  const said: string[] = [];
  let word = '';
  // The names, without a decoder, since the rules have none.
  for (let i = 0; i <= l.said.length; i++) {
    const c = l.said[i];
    if (c === undefined || c === 10) { said.push(word); word = ''; continue; }
    const more = c < 0x80 ? 0 : c < 0xe0 ? 1 : c < 0xf0 ? 2 : 3;
    let code = more ? c & (0x3f >> more) : c;
    for (let k = 0; k < more; k++) code = (code << 6) | (l.said[++i] & 63);
    word += String.fromCodePoint(code);
  }
  held = { about, l, tiles, said, starts: { corner: sums(l.sides), tier, ring, wall: sums(l.around), cuts, cut, roof: sums(l.houses, LONG_OF.houses, 10), front, shop: sums(l.fronts, LONG_OF.fronts, 5), tree: sums(l.groves ?? []) } };
  shoresFrom(l);
}

export const tileOf = (x: number, z: number): [i: number, j: number] => [Math.floor((x - X0) / TILE), Math.floor((z - Z0) / TILE)];
export const hasTile = (i: number, j: number): boolean => i >= 0 && i < WIDE && all().tiles.has(j * WIDE + i);
/** Every tile with land on it. */
export const islandTilesAll = (): [i: number, j: number][] => [...all().tiles.keys()].map((k) => [k % WIDE, Math.floor(k / WIDE)]);

/** What stands there, by the file of its model. What has no model yet is left out. */
const FILES: Record<string, string> = {
  tree: 'tree', lamp: 'nylamp', signal: 'nysignal', hydrant: 'nyhydrant', bench: 'bench', parkmeter: 'parkmeter', bicycle: 'bicycle', bin: 'nybin', busstop: 'busstop', bollard: 'bollard',
  shelter: 'shelter', postbox: 'postbox', booth: 'booth', charger: 'charger', newsboxes: 'newsboxes', vending: 'vending',
};
/** The post along the paths of parks, whose light is this high, and how far from the next one and from a street lamp it stands. */
const PARK_HEAD = [0, 3.95] as const, PARK_APART = 20, PARK_POWER = 3, PARK_LAMP = 0xffc07a;
/** The grown trees by their kind, and their light models. See tools/forge/grove.py. */
export const GROVE = ['oak', 'elm', 'cherry'] as const;
export const ISLAND_PROPS = [...new Set([...Object.values(FILES), 'nysignalr', 'nysubway', 'nybench', 'nyparklamp', 'nycab', 'nycross', 'nysedan', 'nyvan', ...GROVE])];
/** A signal whose arm reaches along the avenues' way stands over a side street, and shows red while the avenue has green. */
const signalOf = (turn: number): string => (Math.abs(Math.sin((turn * Math.PI) / 180)) > 0.7 ? 'nysignalr' : 'nysignal');
const LAMP = 0xffc98a;
/** Where the light of `nylamp` is, as art/props/nylamp.py has it: along the arm, and how high. */
const LAMP_HEAD = [2.35, 8.84] as const;

const kept = new Map<number, IslandTile>();
/** So many tiles stay unpacked. */
const KEEP = 48;
export function islandTile(i: number, j: number): IslandTile | null {
  const key = j * WIDE + i, t = i >= 0 && i < WIDE ? all().tiles.get(key) : undefined;
  if (t === undefined) return null;
  let tile = kept.get(key);
  if (tile) kept.delete(key);
  else tile = unpack(i, j, t);
  kept.set(key, tile);
  if (kept.size > KEEP) kept.delete(kept.keys().next().value!);
  return tile;
}

/** The same tile for a look from above, which mustn't push out of memory what the streets around you are built from. */
export function islandTileAside(i: number, j: number): IslandTile | null {
  const key = j * WIDE + i, t = i >= 0 && i < WIDE ? all().tiles.get(key) : undefined;
  return t === undefined ? null : kept.get(key) ?? unpack(i, j, t);
}

function unpack(i: number, j: number, t: number): IslandTile {
  const { l, about, starts, said } = all();
  const from = (k: number): number => l.tiles[t * LONG_OF.tiles + k], next = (t + 1) * LONG_OF.tiles < l.tiles.length ? (k: number): number => l.tiles[(t + 1) * LONG_OF.tiles + k] : (k: number): number => [0, 0, l.skins.length, l.houses.length / LONG_OF.houses, l.things.length / LONG_OF.things][k];
  const pieces: Piece[] = [], houses: IslandHouse[] = [], props: Prop[] = [], lamps: Lamp[] = [], trees: IslandTree[] = [];
  // A file from before the trees has none of these lists.
  for (let n = starts.tree[t] ?? 0; n < (starts.tree[t + 1] ?? 0); n++) {
    trees.push({ x: X0 + i * TILE + l.treeAt[n * 2] * TREE_STEP, z: Z0 + j * TILE + l.treeAt[n * 2 + 1] * TREE_STEP, high: l.treeSize[n * 3] * TREE_STEP, wide: l.treeSize[n * 3 + 1] * TREE_STEP, kind: l.treeSize[n * 3 + 2] as 0 | 1 | 2 });
  }
  for (let p = from(2); p < next(2); p++) {
    const skin = SKIN_OF[l.skins[p]], at = Array.from(l.corners.subarray(starts.corner[p] * 2, starts.corner[p + 1] * 2), (v) => v * STEP);
    // What the data calls a square is, inside Central Park, its paths and walks, as are the blocks of stone around it.
    pieces.push({ skin: skin === 'paving' && at[0] > -790 && at[0] < -5 && at[1] > -6225 && at[1] < -2070 ? 'path' : skin, y: l.tops[p] / 100, at });
  }
  for (let h = from(3); h < next(3); h++) houses.push(houseAt(h));
  const park = parkOf(pieces);
  for (let q = from(4); q < next(4); q++) {
    const [kind, x, z, turn, size] = l.things.subarray(q * LONG_OF.things, (q + 1) * LONG_OF.things), what = about.things[kind], file = FILES[what];
    if (what === 'lamp') lamps.push({ x: x * STEP, z: z * STEP, turn, color: LAMP, head: LAMP_HEAD });
    // A street tree that has grown up is a plane, now and then an elm, with its crown as wide as such trees are.
    if (what === 'tree' && size >= GROWN) {
      const high = (size / 100) * YOUNG;
      trees.push({ x: x * STEP, z: z * STEP, high, wide: Math.min(14, high * 0.62), kind: (x * 7 + z * 13) % 11 === 0 ? 1 : 0 });
    } else if (file) {
      // In and beside parks the benches are the wooden ones.
      const green = what === 'bench' && [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].some(([a, b]) => park(x * STEP + a, z * STEP + b));
      props.push({ file: what === 'signal' ? signalOf(turn) : green ? 'nybench' : file, at: [x * STEP, 0, z * STEP], turn, ...(size === 100 ? {} : { size: size / 100 }) });
    }
  }
  // Lamps stand along the paths of parks, on whichever side there is room for the next.
  const lit: [number, number][] = lamps.map((p) => [p.x, p.z]);
  for (const e of pathEdges(pieces, park)) {
    const x = (e.ax + e.bx) / 2 + e.nx * 0.45, z = (e.az + e.bz) / 2 + e.nz * 0.45;
    if (lit.some(([a, b]) => Math.abs(a - x) < PARK_APART && Math.abs(b - z) < PARK_APART && Math.hypot(a - x, b - z) < PARK_APART) || !park(x, z, ['leaf'])) continue;
    lit.push([x, z]);
    lamps.push({ x, z, turn: 0, color: PARK_LAMP, head: PARK_HEAD, power: PARK_POWER });
    props.push({ file: 'nyparklamp', at: [x, 0, z], turn: 0 });
  }
  for (const [x, z, turn] of ENTRANCES) if (tileOf(x, z)[0] === i && tileOf(x, z)[1] === j) props.push({ file: 'nysubway', at: [x, 0, z], turn });
  return { i, j, x0: X0 + i * TILE, z0: Z0 + j * TILE, x1: X0 + (i + 1) * TILE, z1: Z0 + (j + 1) * TILE, pieces, houses, props, lamps, trees };

  function houseAt(h: number): IslandHouse {
    const [ax, az, , turn, make, wall, year, floors, kind, , , id] = l.houses.subarray(h * LONG_OF.houses, (h + 1) * LONG_OF.houses);
    const tiers: Tier[] = [];
    for (let n = starts.tier[h]; n < starts.tier[h + 1]; n++) {
      const rings: Tier['rings'] = [], corners: number[] = [];
      for (let r = starts.ring[n]; r < starts.ring[n + 1]; r++) {
        const at: number[] = [];
        for (let c = starts.wall[r]; c < starts.wall[r + 1]; c++) at.push((l.walls[c * 2] - ax) * STEP, (l.walls[c * 2 + 1] - az) * STEP);
        rings.push({ at, looks: Array.from(l.looks.subarray(starts.wall[r], starts.wall[r + 1]), (v) => (v > 0 ? v / 10 : v)) });
        corners.push(...at);
      }
      const parts: number[][] = [];
      for (let c = starts.cut[n]; c < starts.cut[n + 1]; c += l.cut[c] + 1) parts.push(Array.from(l.cut.subarray(c + 1, c + 1 + l.cut[c])).flatMap((k) => [corners[k * 2], corners[k * 2 + 1]]));
      const [from, to, up, lean] = l.tiers.subarray(n * LONG_OF.tiers, (n + 1) * LONG_OF.tiers);
      tiers.push({ y0: from / 100, y1: to / 100, up: up / 100, ...(lean >= 0 && { lean: (lean * Math.PI) / 1800 }), rings, parts });
    }
    const roofs: IslandHouse['roofs'] = [];
    for (let r = starts.roof[h]; r < starts.roof[h + 1]; r++) {
      const [what, x, z, w, d, y, high] = l.roofs.subarray(r * LONG_OF.roofs, (r + 1) * LONG_OF.roofs);
      roofs.push({ kind: ROOFS[what], x: (x - ax) * STEP, z: (z - az) * STEP, w: w * STEP, d: d * STEP, y: y * STEP, h: high * STEP });
    }
    const fronts: Front[] = [];
    for (let f = starts.front[h]; f < starts.front[h + 1]; f++) {
      const [, x0, z0, x1, z1] = l.fronts.subarray(f * LONG_OF.fronts, (f + 1) * LONG_OF.fronts);
      const shops: Shop[] = [];
      for (let s = starts.shop[f]; s < starts.shop[f + 1]; s++) {
        const [along, wide, trade, open] = l.shops.subarray(s * LONG_OF.shops, (s + 1) * LONG_OF.shops);
        shops.push({ along: along / 100, wide: wide / 100, trade: about.trades[trade], name: said[s], open: open === 1 });
      }
      fronts.push({ x0: x0 * STEP, z0: z0 * STEP, x1: x1 * STEP, z1: z1 * STEP, shops });
    }
    return { id, x: ax * STEP, z: az * STEP, turn: turn / 10, make: MAKES[make], wall, year, floors, kind: about.classes[kind], tiers, roofs, top: Math.max(...tiers.map((q) => q.y1)), fronts };
  }
}

/** What the ground is every ten meters: 0 water, 1 stone, 2 road, 3 green. */
export const islandChart = (): { cells: Uint8Array; wide: number; long: number } => ({ cells: all().l.chart as Uint8Array, wide: (WIDE * TILE) / CELL, long: (LONG * TILE) / CELL });

let streets: IslandStreet[] | null = null;
export function islandStreets(): readonly IslandStreet[] {
  if (streets) return streets;
  const { l, about } = all();
  streets = [];
  for (let s = 0, at = 0; s < l.streets.length; s += LONG_OF.streets) {
    const [name, wide, way, lanes, kind, many] = l.streets.subarray(s, s + LONG_OF.streets);
    streets.push({ name: about.streets[name], wide: wide / 100, way: way as 0 | 1 | 2, lanes, kind: Math.floor(kind / 100), level: kind % 100, line: Array.from(l.lines.subarray(at * 2, (at + many) * 2), (v) => v * STEP) });
    at += many;
  }
  return streets;
}
/** Where people cross: from one curb to the other. */
/** How wide the road of every piece of street is, in steps of 10 cm, in the order of `stretches`. Empty in a file from before that. */
export const islandRoads = (): Numbers => all().l.roads ?? [];
export const islandCrossings = (): Float64Array => Float64Array.from(all().l.crossings, (v) => v * STEP);

// What is solid.
const DEEP = -4.3, NEAR = 180;
function around(at: readonly number[], x = 0, z = 0): Pick<Box, 'x0' | 'z0' | 'x1' | 'z1'> & { plan: number[] } {
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  const plan: number[] = [];
  for (let k = 0; k < at.length; k += 2) {
    const [px, pz] = [at[k] + x, at[k + 1] + z];
    plan.push(px, pz);
    [x0, z0, x1, z1] = [Math.min(x0, px), Math.min(z0, pz), Math.max(x1, px), Math.max(z1, pz)];
  }
  return { x0, z0, x1, z1, plan };
}
const solids = new Map<number, readonly Box[]>();
/** What is solid of a tile. The same list as long as it is kept. */
export function solidsOf(i: number, j: number): readonly Box[] {
  // Also asked for tiles far outside the island's own, across the water.
  const key = (j + 200) * 512 + i + 200;
  let s = solids.get(key);
  if (s) return s;
  const t = islandTile(i, j), out: Box[] = [{ x0: X0 + i * TILE, z0: Z0 + j * TILE, x1: X0 + (i + 1) * TILE, z1: Z0 + (j + 1) * TILE, y0: DEEP - 1, y1: DEEP, skin: 'road', hidden: true }];
  if (t) {
    for (const p of t.pieces) if (p.skin !== 'water') out.push({ ...around(p.at), y0: DEEP, y1: p.y, skin: p.skin === 'leaf' ? 'planter' : p.skin === 'road' ? 'road' : 'paving', hidden: true });
    for (const h of t.houses) {
      // What is all slope is left to the eye.
      const perch = PERCHES.get(h.id), cut = perch?.cut ?? 1e9;
      for (const q of h.tiers) if (Math.min(cut, q.y1) - q.y0 > 0.2) for (const p of q.parts) out.push({ ...around(p, h.x, h.z), y0: q.y0 < 1 ? -1 : q.y0, y1: Math.min(cut, q.y1), skin: 'plaster', hidden: true });
      if (!perch) for (const q of h.tiers) if (q.lean !== undefined && q.up > 3) for (const s of stepsOf(q, 14)) for (const p of s.parts) out.push({ ...around(p, h.x, h.z), y0: s.y0, y1: s.y1, skin: 'plaster', hidden: true });
      for (const [x0, x1, z0, z1, y0, y1] of perch?.boxes ?? []) out.push({ ...around([x0, z0, x1, z0, x1, z1, x0, z1], h.x, h.z), y0, y1, skin: 'plaster', hidden: true });
    }
    for (const p of t.props) out.push(...footOf(p));
    // Trunks. A crown is no wall: one flies and climbs through it.
    for (const { x, z, high } of t.trees) {
      const r = Math.max(0.12, Math.min(0.55, high * 0.018));
      out.push({ x0: x - r, z0: z - r, x1: x + r, z1: z + r, y0: -0.2, y1: Math.min(6, high * 0.35), skin: 'plaster', hidden: true });
    }
  }
  out.push(...bridgeSolids(i, j), ...shaftsOn(i, j));
  solids.set(key, (s = out));
  if (solids.size > 60) solids.delete(solids.keys().next().value!);
  return s;
}
/** Everything solid on the tiles around a place. The same place always gives the same lists. */
export function islandTiles(x: number, z: number): readonly (readonly Box[])[] {
  const [a, b] = tileOf(x - NEAR, z - NEAR), [c, d] = tileOf(x + NEAR, z + NEAR), out: (readonly Box[])[] = [];
  for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) out.push(solidsOf(i, j));
  out.push(...shoreSolids(x, z));
  return out;
}
/** How far and how high one can fly: over the island and what stands across its rivers, and half again as high as its tallest tower. */
export const ISLAND_AIR = { x0: -6500, z0: -17000, x1: 9500, z1: 9500, top: 800 } as const;
/** On the red steps' side of Times Square, looking downtown. */
export const ISLAND_START = { x: -503, y: 0, z: -1060, yaw: Math.PI } as const;
