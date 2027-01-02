import type { Box } from '../shape.ts';
import { LONG_OF, SHORE_STEP, STEP, TILE, X0, Z0 } from './form.ts';

/**
 * What stands across the water: flat land, its edges, main streets, park trees, and every house as one box. It is seen from the island, and walked
 * on in a simple way. How it is made: tools/manhattan/shores.py.
 */
export type ShoreList = 'shorePiece' | 'shoreAt' | 'shoreRing' | 'shoreWall' | 'shoreRoadOf' | 'shoreRoad' | 'shoreBox' | 'shoreShape' | 'shoreHigh' | 'shoreTree' | 'shoreCrown';
type Lists = Partial<Record<ShoreList, ArrayLike<number>>>;

export interface ShorePiece { park: boolean; y: number; at: number[] }
export interface ShoreBox { x: number; z: number; wide: number; deep: number; /** In radians: the way the wide side runs, from x toward z. */ turn: number; kind: number; high: number; base: number }
export interface Shores {
  pieces: ShorePiece[];
  walls: { y0: number; y1: number; at: number[] }[];
  streets: { wide: number; at: number[] }[];
  boxes: ShoreBox[];
  trees: { x: number; z: number; high: number; base: number }[];
  /** Everything it covers. */
  x0: number; z0: number; x1: number; z1: number;
}

/** The water lies this low, as floor in far.ts has it. */
export const WATER = -3.2;
/** What is solid reaches this far around you. */
const NEAR = 300;

let lists: Lists = {};
let held: Shores | null = null;
export function shoresFrom(l: Lists): void {
  [lists, held] = [l, null];
  cells = null;
  solids.clear();
}

/** All of it, unpacked once. Empty for a file from before it. */
export function shores(): Shores {
  if (held) return held;
  const l = lists, out: Shores = { pieces: [], walls: [], streets: [], boxes: [], trees: [], x0: 0, z0: 0, x1: 0, z1: 0 };
  const run = (list: ArrayLike<number>, from: number, many: number, step: number): number[] => {
    const at = Array.from({ length: many * 2 }, (_, k) => list[from * 2 + k] * step);
    return at;
  };
  const piece = l.shorePiece ?? [], ring = l.shoreRing ?? [], road = l.shoreRoadOf ?? [], box = l.shoreBox ?? [], tree = l.shoreTree ?? [];
  for (let n = 0, at = 0; n < piece.length; at += piece[n], n += LONG_OF.shorePiece) out.pieces.push({ park: piece[n + 1] === 1, y: piece[n + 2], at: run(l.shoreAt!, at, piece[n], STEP) });
  for (let n = 0, at = 0; n < ring.length; at += ring[n], n += LONG_OF.shoreRing) out.walls.push({ y0: ring[n + 1] < 0 ? WATER : ring[n + 1], y1: ring[n + 2], at: run(l.shoreWall!, at, ring[n], SHORE_STEP) });
  for (let n = 0, at = 0; n < road.length; at += road[n], n += LONG_OF.shoreRoadOf) out.streets.push({ wide: road[n + 1], at: run(l.shoreRoad!, at, road[n], SHORE_STEP) });
  for (let n = 0; n < box.length / 2; n++) {
    out.boxes.push({
      x: box[n * 2] * SHORE_STEP, z: box[n * 2 + 1] * SHORE_STEP, wide: l.shoreShape![n * 4], deep: l.shoreShape![n * 4 + 1], turn: (l.shoreShape![n * 4 + 2] * Math.PI) / 180,
      kind: l.shoreShape![n * 4 + 3], high: l.shoreHigh![n * 2] / 10, base: l.shoreHigh![n * 2 + 1],
    });
  }
  for (let n = 0; n < tree.length / 2; n++) out.trees.push({ x: tree[n * 2] * SHORE_STEP, z: tree[n * 2 + 1] * SHORE_STEP, high: l.shoreCrown![n * 2], base: l.shoreCrown![n * 2 + 1] });
  for (const w of out.walls) for (let k = 0; k < w.at.length; k += 2) {
    [out.x0, out.z0, out.x1, out.z1] = [Math.min(out.x0, w.at[k]), Math.min(out.z0, w.at[k + 1]), Math.max(out.x1, w.at[k]), Math.max(out.z1, w.at[k + 1])];
  }
  return (held = out);
}

/** The four corners of a box. */
export function cornersOfBox({ x, z, wide, deep, turn }: ShoreBox): number[] {
  const [ux, uz] = [(Math.cos(turn) * wide) / 2, (Math.sin(turn) * wide) / 2], [vx, vz] = [(-Math.sin(turn) * deep) / 2, (Math.cos(turn) * deep) / 2];
  return [x - ux - vx, z - uz - vz, x + ux - vx, z + uz - vz, x + ux + vx, z + uz + vz, x - ux + vx, z - uz + vz];
}

const solid = (plan: number[], y0: number, y1: number, skin: Box['skin']): Box => {
  const xs = plan.filter((_, k) => !(k % 2)), zs = plan.filter((_, k) => k % 2);
  return { x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), y0, y1, plan, skin, hidden: true };
};

/** Pieces and boxes by the island's cells of 400 m, by where their middle lies. */
let cells: Map<string, { pieces: ShorePiece[]; boxes: ShoreBox[] }> | null = null;
const cellOf = (x: number, z: number): [number, number] => [Math.floor((x - X0) / TILE), Math.floor((z - Z0) / TILE)];
function sorted(): NonNullable<typeof cells> {
  if (cells) return cells;
  cells = new Map();
  const at = (x: number, z: number) => {
    const key = cellOf(x, z).join(' ');
    let c = cells!.get(key);
    if (!c) cells!.set(key, (c = { pieces: [], boxes: [] }));
    return c;
  };
  for (const p of shores().pieces) {
    let [x, z] = [0, 0];
    for (let k = 0; k < p.at.length; k += 2) { x += p.at[k]; z += p.at[k + 1]; }
    at((x * 2) / p.at.length, (z * 2) / p.at.length).pieces.push(p);
  }
  for (const b of shores().boxes) at(b.x, b.z).boxes.push(b);
  return cells;
}

const solids = new Map<string, readonly Box[]>();
/** Everything solid across the water around a place. The same place always gives the same lists. */
export function shoreSolids(x: number, z: number): (readonly Box[])[] {
  const [a, b] = cellOf(x - NEAR, z - NEAR), [c, d] = cellOf(x + NEAR, z + NEAR), out: (readonly Box[])[] = [];
  for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) {
    const key = `${i} ${j}`, cell = sorted().get(key);
    if (!cell) continue;
    let list = solids.get(key);
    if (!list) {
      solids.set(key, (list = [
        ...cell.pieces.map((p) => solid(p.at, WATER - 1, p.y, p.park ? 'planter' : 'paving')),
        ...cell.boxes.map((q) => solid(cornersOfBox(q), q.base ? q.base - 1 : WATER, q.base + q.high, 'plaster')),
      ]));
      if (solids.size > 60) solids.delete(solids.keys().next().value!);
    }
    out.push(list);
  }
  return out;
}
