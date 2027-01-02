import type { Box } from '../shape.ts';
import { islandCrossings, islandRoads, islandTile, islandTiles, solidsOf, tileOf, TILE, X0, Z0, type IslandTile } from './index.ts';
import { near, stretches, type Stretch } from './streets.ts';

/** The cars of New York: which there are, and where they stand at the curbs. Those that drive are in drive.ts. */

/** The road lies a step below the sidewalk. */
export const ROAD = -0.15;
export const NYCARS = ['nycab', 'nycross', 'nysedan', 'nyvan'] as const;
export type NyCar = (typeof NYCARS)[number];
type V3 = readonly [x: number, y: number, z: number];
/** Half as wide, back and front end, how high the body and the cabin, where the cabin begins and ends, and where the lamps sit on both sides. */
export const NYCAR: Record<NyCar, { half: number; back: number; front: number; body: number; high: number; cabin: readonly [number, number]; head: V3; tail: V3 }> = {
  nycab: { half: 0.94, back: -2.3, front: 2.33, body: 1.05, high: 1.9, cabin: [-2.1, 0.9], head: [0.61, 0.79, 2.34], tail: [0.67, 1.0, -2.31] },
  nycross: { half: 0.94, back: -2.3, front: 2.33, body: 1.05, high: 1.76, cabin: [-2.1, 0.9], head: [0.61, 0.79, 2.34], tail: [0.67, 1.0, -2.31] },
  nysedan: { half: 0.92, back: -2.42, front: 2.45, body: 0.98, high: 1.48, cabin: [-1.6, 0.9], head: [0.58, 0.63, 2.45], tail: [0.58, 0.88, -2.44] },
  nyvan: { half: 1.11, back: -3.03, front: 2.87, body: 1.4, high: 2.75, cabin: [-2.9, 2.4], head: [0.75, 0.99, 2.82], tail: [0.97, 1.06, -2.92] },
};
export const longOf = (k: NyCar): number => NYCAR[k].front - NYCAR[k].back;

/** Paints, as light. */
export const NYCOATS: readonly V3[] = [[0.74, 0.40, 0.004], [0.60, 0.59, 0.56], [0.010, 0.010, 0.012], [0.36, 0.37, 0.39], [0.11, 0.115, 0.125], [0.010, 0.022, 0.085], [0.28, 0.012, 0.012]];
export const YELLOW = 0, WHITE = 1;
/** The others of `NYCOATS` by how often one sees them. */
const COMMON: readonly number[] = [1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 6];
export const someCoat = (k: number): number => COMMON[Math.min(COMMON.length - 1, Math.floor(k * COMMON.length))];

/** A number from 0 to 1 that follows from others. */
export function dice(a: number, b = 0, c = 0): number {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 0.5) * 43758.5453;
  return v - Math.floor(v);
}

export interface Parked { kind: NyCar; coat: number; x: number; z: number; yaw: number }

/** Where another street meets a piece: how far along it, and half as wide as that street is. */
export interface Meet { along: number; half: number; x: number; z: number }
const met = new Map<Stretch, Meet[]>();
export function meets(s: Stretch): Meet[] {
  let out = met.get(s);
  if (out) return out;
  met.set(s, (out = []));
  const [dx, dz] = [s.x1 - s.x0, s.z1 - s.z0], long = Math.hypot(dx, dz);
  if (long < 0.5) return out;
  const [ux, uz] = [dx / long, dz / long];
  for (const o of near((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, long / 2 + 20)) {
    if (o.path || o.name === s.name) continue;
    const [ex, ez] = [o.x1 - o.x0, o.z1 - o.z0], den = ux * ez - uz * ex, other = Math.hypot(ex, ez);
    if (Math.abs(den) < 0.35 * other) continue;
    const [px, pz] = [o.x0 - s.x0, o.z0 - s.z0], along = (px * ez - pz * ex) / den, on = ((px * uz - pz * ux) / den) * other;
    // A meter or two of slack, since corners in the data don't always quite touch.
    if (along < -3 || along > long + 3 || on < -3 || on > other + 3) continue;
    out.push({ along, half: o.wide / 2, x: s.x0 + ux * along, z: s.z0 + uz * along });
  }
  return out;
}

let zebras: Map<number, number[][]> | null = null;
const ZEBRA = 40;
const cell = (x: number, z: number): number => Math.floor(z / ZEBRA) * 1000 + Math.floor(x / ZEBRA);
function zebrasNear(x: number, z: number): number[][] {
  if (!zebras) {
    zebras = new Map();
    const c = islandCrossings();
    for (let k = 0; k < c.length; k += 4) {
      const line = [c[k], c[k + 1], c[k + 2], c[k + 3]], keys = new Set<number>();
      for (const t of [0, 0.5, 1]) keys.add(cell(line[0] + (line[2] - line[0]) * t, line[1] + (line[3] - line[1]) * t));
      for (const key of keys) (zebras.get(key) ?? zebras.set(key, []).get(key)!).push(line);
    }
  }
  const out: number[][] = [];
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) out.push(...(zebras.get(cell(x + a * ZEBRA, z + b * ZEBRA)) ?? []));
  return out;
}
export function toLine(x: number, z: number, x0: number, z0: number, x1: number, z1: number): number {
  const [dx, dz] = [x1 - x0, z1 - z0], t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - x0 - dx * t, z - z0 - dz * t);
}

function inside(at: readonly number[], x: number, z: number): boolean {
  let odd = false;
  for (let n = 0, m = at.length - 2; n < at.length; m = n, n += 2) if (at[n + 1] > z !== at[m + 1] > z && x < at[n] + ((z - at[n + 1]) / (at[m + 1] - at[n + 1])) * (at[m] - at[n])) odd = !odd;
  return odd;
}
/** What of a tile is in the way of a car, in heaps of so many meters, so that each car asks only what is close. */
const HEAP = 20;
const heapOf = (x: number, z: number): number => Math.floor(z / HEAP) * 4096 + Math.floor(x / HEAP);
interface Heaps { ground: Map<number, IslandTile['pieces']>; things: Map<number, { file: string; x: number; z: number }[]>; houses: { x: number; z: number; r: number; at: number[] }[] }
const heaped = new WeakMap<IslandTile, Heaps>();
function heapsOf(t: IslandTile): Heaps {
  let h = heaped.get(t);
  if (h) return h;
  heaped.set(t, (h = { ground: new Map(), things: new Map(), houses: [] }));
  // Now and then a house stands out over what the data calls road.
  for (const house of t.houses) for (const q of house.tiers) {
    if (q.y0 > 1) continue;
    const at = q.rings[0].at;
    h.houses.push({ x: house.x, z: house.z, r: Math.max(...at.map(Math.abs)), at });
  }
  for (const p of t.pieces) {
    const xs = p.at.filter((_, k) => !(k % 2)), zs = p.at.filter((_, k) => k % 2);
    for (let j = Math.floor(Math.min(...zs) / HEAP); j <= Math.floor(Math.max(...zs) / HEAP); j++) for (let i = Math.floor(Math.min(...xs) / HEAP); i <= Math.floor(Math.max(...xs) / HEAP); i++) {
      const key = j * 4096 + i;
      (h.ground.get(key) ?? h.ground.set(key, []).get(key)!).push(p);
    }
  }
  const things = [...t.props.map(({ file, at: [x, , z] }) => ({ file, x, z })), ...t.trees.map(({ x, z }) => ({ file: 'tree', x, z }))];
  for (const o of things) (h.things.get(heapOf(o.x, o.z)) ?? h.things.set(heapOf(o.x, o.z), []).get(heapOf(o.x, o.z))!).push(o);
  return h;
}
/** Whether there is road there, and not sidewalk, plaza, grass or water. */
export function onTarmac(x: number, z: number): boolean {
  const t = islandTile(...tileOf(x, z));
  if (!t) return false;
  let road = false;
  for (const p of heapsOf(t).ground.get(heapOf(x, z)) ?? []) if (inside(p.at, x, z)) {
    if (p.skin !== 'road') return false;
    road = true;
  }
  return road;
}

/** How far the road reaches from a place in one direction, to the curb. The data's widths of streets are often a meter or two more than its road. */
export function curbAt(x: number, z: number, ux: number, uz: number, most: number): number {
  let lo = 0;
  while (lo < most && onTarmac(x + ux * (lo + 0.5), z + uz * (lo + 0.5))) lo += 0.5;
  if (lo >= most) return most;
  for (let step = 0.25; step > 0.04; step /= 2) if (onTarmac(x + ux * (lo + step), z + uz * (lo + step))) lo += step;
  return lo;
}
const widths = new Map<Stretch, number>();
/** How wide the road of a piece of street really is, around its middle line: the same to both sides. */
export function roadWide(s: Stretch): number {
  let w = widths.get(s);
  if (w !== undefined) return w;
  // Measured when the island was packed, since it takes all of its ground.
  const known = islandRoads();
  if (known.length === stretches().length) return known[numberOf(s)] / 10;
  const [dx, dz] = [s.x1 - s.x0, s.z1 - s.z0], long = Math.hypot(dx, dz) || 1, [ux, uz] = [dx / long, dz / long], most = s.wide / 2 + 1;
  const found = [0.35, 0.5, 0.65].map((t) => 2 * Math.min(curbAt(s.x0 + dx * t, s.z0 + dz * t, -uz, ux, most), curbAt(s.x0 + dx * t, s.z0 + dz * t, uz, -ux, most))).toSorted((a, b) => a - b);
  widths.set(s, (w = found[1]));
  return w;
}

/** How far a place is from the footprint of a car. */
export function gapTo({ kind, x, z, yaw }: Parked, px: number, pz: number): number {
  const { half, back, front } = NYCAR[kind], [s, c] = [Math.sin(yaw), Math.cos(yaw)], [dx, dz] = [px - x, pz - z];
  const ahead = dx * s + dz * c, side = dx * c - dz * s;
  return Math.hypot(Math.max(0, Math.abs(side) - half), Math.max(0, back - ahead, ahead - front));
}
/** The four corners of a car on the ground, from `from` to `to` along it. */
export function cornersOf({ kind, x, z, yaw }: Parked, from = NYCAR[kind].back, to = NYCAR[kind].front): number[] {
  const { half } = NYCAR[kind], [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return [[-half, from], [half, from], [half, to], [-half, to]].flatMap(([side, ahead]) => [x + side * c + ahead * s, z - side * s + ahead * c]);
}

/** One every so many meters of curb, and this share of the places taken. */
const STEP = 6.2, FULL = 0.85;
/** How far the tires stay off the curb. */
const OFF = 0.25;
/** The stretches in a fixed order, so that a car's dice don't depend on who asks. */
let order: Map<Stretch, number> | null = null;
const numberOf = (s: Stretch): number => (order ??= new Map(stretches().map((q, i) => [q, i]))).get(s)!;

/** What stands at the curbs within a stretch, as far as it lies in one tile. */
function along(s: Stretch, t: IslandTile, out: Parked[]): void {
  const [dx, dz] = [s.x1 - s.x0, s.z1 - s.z0], long = Math.hypot(dx, dz);
  if (s.path || s.wide < 5.5 || long < 8) return;
  const [ux, uz] = [dx / long, dz / long], n = numberOf(s), crossed = meets(s);
  // Both curbs where there is room, and one on a narrow street.
  for (const side of s.wide >= 7.4 ? [-1, 1] : [1]) {
    // Which way the one at this curb looks: with a one-way street, and on the right of a two-way one.
    const way = s.way === 1 ? 1 : s.way === 2 ? -1 : -side;
    for (let k = 0; ; k++) {
      const d = 3.1 + k * STEP + (dice(n, side, 99) - 0.5) * 1.5;
      if (d > long - 2.6) break;
      if (dice(n, side * 2 + k * 5, 1) > FULL) continue;
      const van = dice(n, side + k * 7, 2) < 0.1, roll = dice(n, side + k * 11, 3);
      const kind: NyCar = van ? 'nyvan' : roll < 0.04 ? 'nycab' : roll < 0.52 ? 'nycross' : 'nysedan';
      const { half, back, front } = NYCAR[kind];
      // From the middle of the street out to where the road ends on this side.
      const [mx, mz] = [s.x0 + ux * d, s.z0 + uz * d];
      if (mx < t.x0 - 20 || mx >= t.x1 + 20 || mz < t.z0 - 20 || mz >= t.z1 + 20) continue;
      const curb = curbAt(mx, mz, -uz * side, ux * side, s.wide / 2 + 1.5);
      if (curb < OFF + half * 2) continue;
      const off = side * (curb - OFF - half);
      // Right of the way from the first end to the second.
      const [x, z] = [mx - uz * off + (dice(n, k, side + 4) - 0.5) * 0.06, mz + ux * off];
      if (x < t.x0 || x >= t.x1 || z < t.z0 || z >= t.z1) continue;
      const car: Parked = { kind, coat: kind === 'nycab' ? YELLOW : kind === 'nyvan' ? (roll < 0.75 ? WHITE : 3) : someCoat(dice(n, side + k * 13, 5)), x, z, yaw: Math.atan2(ux * way, uz * way) + (dice(n, k, side + 8) - 0.5) * 0.03 };
      const size = (front - back) / 2;
      if (crossed.some((m) => Math.abs(d - m.along) < m.half + 9 + size)) continue;
      if (!fits(car, size, out, t)) continue;
      out.push(car);
    }
  }
}

function fits(car: Parked, size: number, taken: readonly Parked[], t: IslandTile): boolean {
  if (zebrasNear(car.x, car.z).some(([x0, z0, x1, z1]) => toLine(car.x, car.z, x0, z0, x1, z1) < size + 6)) return false;
  const c = cornersOf(car);
  for (const [x, z] of [[c[0], c[1]], [c[2], c[3]], [c[4], c[5]], [c[6], c[7]], [car.x, car.z]]) if (!onTarmac(x, z)) return false;
  // The tiles next door too, since a lamp can stand across the line.
  const [i, j] = [t.i, t.j], around: IslandTile[] = [t];
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const edge = a ? Math.abs(car.x - (a < 0 ? t.x0 : t.x1)) < 12 : Math.abs(car.z - (b < 0 ? t.z0 : t.z1)) < 12;
    const o = edge && islandTile(i + a, j + b);
    if (o) around.push(o);
  }
  for (const q of around) {
    const { things, houses } = heapsOf(q);
    for (const h of houses) {
      if (Math.abs(h.x - car.x) > h.r + 4 || Math.abs(h.z - car.z) > h.r + 4) continue;
      for (let k = 0; k < 10; k += 2) if (inside(h.at, (k < 8 ? c[k] : car.x) - h.x, (k < 8 ? c[k + 1] : car.z) - h.z)) return false;
    }
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const { file, x, z } of things.get(heapOf(car.x + a * HEAP, car.z + b * HEAP)) ?? []) {
      const gap = gapTo(car, x, z);
      if (gap < 0.45 || (file === 'nyhydrant' && gap < 4) || ((file === 'shelter' || file === 'nyshelter' || file === 'busstop') && gap < 5)) return false;
    }
  }
  return taken.every((o) => Math.hypot(o.x - car.x, o.z - car.z) > (longOf(o.kind) + longOf(car.kind)) / 2 + 0.4 || !overlap(o, car));
}

/** Whether two footprints share ground. */
export function overlap(a: Parked, b: Parked): boolean {
  const [p, q] = [cornersOf(a), cornersOf(b)];
  for (const yaw of [a.yaw, b.yaw]) for (const [ax, az] of [[Math.sin(yaw), Math.cos(yaw)], [Math.cos(yaw), -Math.sin(yaw)]]) {
    let [a0, a1, b0, b1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let k = 0; k < 8; k += 2) {
      const u = p[k] * ax + p[k + 1] * az, v = q[k] * ax + q[k + 1] * az;
      [a0, a1, b0, b1] = [Math.min(a0, u), Math.max(a1, u), Math.min(b0, v), Math.max(b1, v)];
    }
    if (a1 < b0 || b1 < a0) return false;
  }
  return true;
}

const kept = new Map<number, Parked[]>();
const keyOf = (i: number, j: number): number => (j + 4) * 64 + i + 4;
/** Every car at the curbs of one tile, worked out in small steps, so that no frame waits long. The same tile always gives the same. */
export function* parkedSteps(i: number, j: number): Generator<void, readonly Parked[]> {
  const key = keyOf(i, j), had = kept.get(key);
  if (had) return had;
  const out: Parked[] = [];
  const t = islandTile(i, j);
  if (t) {
    const own = [...near(X0 + (i + 0.5) * TILE, Z0 + (j + 0.5) * TILE, TILE / 2 + 30)].toSorted((a, b) => numberOf(a) - numberOf(b));
    let many = 0;
    for (const s of own) {
      along(s, t, out);
      if (++many % 8 === 0) yield;
    }
  }
  kept.set(key, out);
  if (kept.size > 60) kept.delete(kept.keys().next().value!);
  return out;
}
export function parkedCars(i: number, j: number): readonly Parked[] {
  const steps = parkedSteps(i, j);
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

/** What is solid of a car: the whole of it up to its shoulders, and the cabin on that. */
export function boxesOf(car: Parked): Box[] {
  const { back, front, body, high, cabin } = NYCAR[car.kind];
  return ([[back, front, ROAD, ROAD + body], [cabin[0], cabin[1], ROAD + body, ROAD + high]] as const).map(([from, to, y0, y1]) => {
    const plan = cornersOf(car, from, to);
    const xs = plan.filter((_, k) => !(k % 2)), zs = plan.filter((_, k) => k % 2);
    return { x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), y0, y1, plan, skin: 'metal' as const, hidden: true, clear: true };
  });
}

/** Works out a tile's parked cars ahead of time, in small steps. */
export function* warmCars(i: number, j: number): Generator<void, void> {
  const cars = yield* parkedSteps(i, j);
  yield;
  solid.set(keyOf(i, j), cars.flatMap(boxesOf));
  yield;
  solidsOf(i, j);
  yield;
}

const solid = new Map<number, Box[]>();
/** Everything solid around a place: the island's own, and the cars at its curbs. The same place always gives the same lists. */
export function islandTilesWithCars(x: number, z: number): readonly (readonly Box[])[] {
  const out = [...islandTiles(x, z)];
  const [a, b] = tileOf(x - 180, z - 180), [c, d] = tileOf(x + 180, z + 180);
  for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) {
    const key = keyOf(i, j);
    let list = solid.get(key);
    if (!list) solid.set(key, (list = parkedCars(i, j).flatMap(boxesOf)));
    if (solid.size > 60) solid.delete(solid.keys().next().value!);
    out.push(list);
  }
  return out;
}
