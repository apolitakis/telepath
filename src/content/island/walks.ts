import type { Walks } from '../../sim/ways.ts';
import { footOf } from '../mile/plan.ts';
import { CELL, islandChart, islandCrossings, islandTile, tileOf, TILE, X0, Z0, type IslandTile, type Piece } from './index.ts';
import { near, type Stretch } from './streets.ts';

/**
 * Where people of the island walk, worked out around the player: a line on each side of every street, between the corners where it meets others,
 * zebras across the arms of each meeting, the paths of parks, and links between them. Nothing goes through a house, a trunk, a lamp or along a road.
 */

interface Spot { x: number; y: number; z: number }
type Xz = readonly [number, number];
/** A line of sidewalk or some links, with spots of its own and names for the ones it shares. */
interface Part { spots: [name: string, x: number, z: number][]; links: [string, string][] }

/** Sidewalks up to this far from a place are known there. People come into the world closer than that. */
const AROUND = 210;
/** The window moves in steps of this. */
const STEP = 64;
/** How far from the curb people walk, the best first. */
const OFFS = [2.5, 3.2, 1.8, 4.0, 1.3, 5.0, 0.9];
/** What a line keeps off walls and things, with room for the lines of their own that people keep. */
const WALL = 0.55, ROOM = 0.4;
/** Things in the street with no box of their own, by how far they reach. */
const ROUND: Record<string, number> = { shelter: 1.7, tree: 0.3 };

// ---------------------------------------------------------------- What is there, tile by tile.

const BUCKET = 8;
/** How far a house or a thing of one tile may reach into the next. */
const OVER = 40, SIDE = Math.ceil((TILE + 2 * OVER) / BUCKET);
interface Index {
  /** Walls as ax, az, bx, bz, by bucket, and the outlines whose inside is no place. */
  walls: number[][][]; houses: number[][][];
  /** Circles as x, z, r, and boxes as x0, z0, x1, z1. */
  round: number[][][]; boxes: number[][][];
  pieces: Piece[][];
}
const indexes = new Map<number, Index | null>();

const bucket = (i: number, j: number, x: number, z: number): number => {
  const a = Math.floor((x - X0 - i * TILE + OVER) / BUCKET), b = Math.floor((z - Z0 - j * TILE + OVER) / BUCKET);
  return a < 0 || b < 0 || a >= SIDE || b >= SIDE ? -1 : b * SIDE + a;
};
function eachBucket(i: number, j: number, x0: number, z0: number, x1: number, z1: number, what: (k: number) => void): void {
  const [ox, oz] = [X0 + i * TILE - OVER, Z0 + j * TILE - OVER];
  const a = Math.max(0, Math.floor((x0 - ox) / BUCKET)), b = Math.min(SIDE - 1, Math.floor((x1 - ox) / BUCKET));
  for (let q = Math.max(0, Math.floor((z0 - oz) / BUCKET)); q <= Math.min(SIDE - 1, Math.floor((z1 - oz) / BUCKET)); q++) for (let p = a; p <= b; p++) what(q * SIDE + p);
}
const add = <T>(list: T[][], k: number, v: T): void => { (list[k] ??= []).push(v); };

function indexOf(i: number, j: number): Index | null {
  const key = j * 100 + i;
  let x = indexes.get(key);
  if (x !== undefined) return x;
  const t: IslandTile | null = islandTile(i, j);
  x = null;
  if (t) {
    const own: Index = (x = { walls: [], houses: [], round: [], boxes: [], pieces: [] });
    for (const h of t.houses) for (const q of h.tiers) {
      if (q.y0 > 2.5) continue;
      for (const { at } of q.rings) {
        const abs = at.map((v, k) => v + (k % 2 ? h.z : h.x));
        for (let n = 0, m = abs.length - 2; n < abs.length; m = n, n += 2) {
          const w = [abs[m], abs[m + 1], abs[n], abs[n + 1]];
          eachBucket(i, j, Math.min(w[0], w[2]) - 2.4, Math.min(w[1], w[3]) - 2.4, Math.max(w[0], w[2]) + 2.4, Math.max(w[1], w[3]) + 2.4, (k) => add(own.walls, k, w));
        }
      }
      const out = q.rings[0].at.map((v, k) => v + (k % 2 ? h.z : h.x));
      let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let n = 0; n < out.length; n += 2) [x0, z0, x1, z1] = [Math.min(x0, out[n]), Math.min(z0, out[n + 1]), Math.max(x1, out[n]), Math.max(z1, out[n + 1])];
      eachBucket(i, j, x0, z0, x1, z1, (k) => add(own.houses, k, out));
    }
    const circle = (cx: number, cz: number, r: number): void => eachBucket(i, j, cx - r - 1.5, cz - r - 1.5, cx + r + 1.5, cz + r + 1.5, (k) => add(own.round, k, [cx, cz, r]));
    for (const p of t.trees) circle(p.x, p.z, Math.max(0.14, Math.min(0.55, p.high * 0.018)) * 1.2);
    for (const p of t.lamps) circle(p.x, p.z, 0.22);
    for (const p of t.props) {
      if (ROUND[p.file]) circle(p.at[0], p.at[2], ROUND[p.file]);
      else for (const b of footOf(p)) eachBucket(i, j, b.x0 - 1.5, b.z0 - 1.5, b.x1 + 1.5, b.z1 + 1.5, (k) => add(own.boxes, k, [b.x0, b.z0, b.x1, b.z1]));
    }
    for (const p of t.pieces) {
      let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let n = 0; n < p.at.length; n += 2) [x0, z0, x1, z1] = [Math.min(x0, p.at[n]), Math.min(z0, p.at[n + 1]), Math.max(x1, p.at[n]), Math.max(z1, p.at[n + 1])];
      eachBucket(i, j, x0, z0, x1, z1, (k) => add(own.pieces, k, p));
    }
  }
  indexes.set(key, x);
  if (indexes.size > 24) indexes.delete(indexes.keys().next().value!);
  return x;
}

function inside(at: readonly number[], x: number, z: number): boolean {
  let odd = false;
  for (let n = 0, m = at.length - 2; n < at.length; m = n, n += 2) if (at[n + 1] > z !== at[m + 1] > z && x < at[n] + ((z - at[n + 1]) / (at[m + 1] - at[n + 1])) * (at[m] - at[n])) odd = !odd;
  return odd;
}

/** What one stands on there, or nothing over water and off the map. */
function groundAt(x: number, z: number): Piece['skin'] | null {
  const [i, j] = tileOf(x, z), own = indexOf(i, j);
  if (own) for (const p of own.pieces[bucket(i, j, x, z)] ?? []) if (inside(p.at, x, z)) return p.skin;
  return null;
}

/** How much room there is to the nearest wall and the nearest thing, up to 2 and 1 meters. Nothing inside a house. Asked very often, so it makes nothing new but its answer. */
function room(x: number, z: number): { wall: number; thing: number } {
  let wall = 2, thing = 1;
  const ti = Math.floor((x - X0) / TILE), tj = Math.floor((z - Z0) / TILE), dx0 = x - X0 - ti * TILE, dz0 = z - Z0 - tj * TILE;
  // Whatever stands on a neighbor tile may reach over the line.
  for (let i = dx0 < OVER ? ti - 1 : ti; i <= (dx0 > TILE - OVER ? ti + 1 : ti); i++) for (let j = dz0 < OVER ? tj - 1 : tj; j <= (dz0 > TILE - OVER ? tj + 1 : tj); j++) {
    const own = indexOf(i, j);
    const k = own ? bucket(i, j, x, z) : -1;
    if (!own || k < 0) continue;
    const houses = own.houses[k], walls = own.walls[k], round = own.round[k], boxes = own.boxes[k];
    if (houses) for (let n = 0; n < houses.length; n++) if (inside(houses[n], x, z)) return { wall: 0, thing };
    if (walls) for (let n = 0; n < walls.length; n++) {
      const w = walls[n], dx = w[2] - w[0], dz = w[3] - w[1], t = Math.max(0, Math.min(1, ((x - w[0]) * dx + (z - w[1]) * dz) / (dx * dx + dz * dz || 1)));
      const ex = x - w[0] - dx * t, ez = z - w[1] - dz * t, d = Math.sqrt(ex * ex + ez * ez);
      if (d < wall) wall = d;
    }
    if (round) for (let n = 0; n < round.length; n++) {
      const c = round[n], ex = x - c[0], ez = z - c[1];
      thing = Math.min(thing, Math.sqrt(ex * ex + ez * ez) - c[2]);
    }
    if (boxes) for (let n = 0; n < boxes.length; n++) {
      const q = boxes[n], ex = Math.max(q[0] - x, 0, x - q[2]), ez = Math.max(q[1] - z, 0, z - q[3]);
      thing = Math.min(thing, Math.sqrt(ex * ex + ez * ez));
    }
  }
  return { wall, thing };
}

const free = (x: number, z: number): boolean => {
  const r = room(x, z);
  return r.wall >= WALL && r.thing >= ROOM;
};
/** Which ground a link may run over: 0 sidewalks, 1 roads too, 2 only paths and paving. */
type Over = 0 | 1 | 2;
function walkable(x: number, z: number, over: Over): boolean {
  const g = groundAt(x, z);
  if (g === null || g === 'water') return false;
  if (g === 'road') return over === 1;
  return over !== 2 || g === 'path' || g === 'paving';
}
function clear([ax, az]: Xz, [bx, bz]: Xz, over: Over): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.6));
  for (let k = 0; k <= n; k++) {
    const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
    if (!free(x, z) || !walkable(x, z, over)) return false;
  }
  return true;
}

/** A way from a to b, around whatever is in it by a step to one side, as the spots between them. Null where there is none. */
function around(a: Xz, b: Xz, over: Over, depth = 3): Xz[] | null {
  if (clear(a, b, over)) return [];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (depth === 0 || long < 1.5) return null;
  const [nx, nz] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long], [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (const off of [0, 0.8, -0.8, 1.7, -1.7, 2.8, -2.8]) {
    const m: Xz = [mx + nx * off, mz + nz * off];
    if (!free(m[0], m[1]) || !walkable(m[0], m[1], over)) continue;
    const first = around(a, m, over, depth - 1);
    if (!first) continue;
    const then = around(m, b, over, depth - 1);
    if (then) return [...first, m, ...then];
  }
  return null;
}
/** Joins two named spots of a part, by way of more spots where needed. */
function join(out: Part, name: string, a: string, at: Xz, b: string, bt: Xz, over: Over, depth = 3): boolean {
  const way = around(at, bt, over, depth);
  if (!way) return false;
  let last = a;
  way.forEach(([x, z], k) => {
    const own = `${name}+${k}`;
    out.spots.push([own, x, z]);
    out.links.push([last, own]);
    last = own;
  });
  out.links.push([last, b]);
  return true;
}

// ---------------------------------------------------------------- Streets.

const nodeKey = (x: number, z: number): string => `${Math.round(x * 2)} ${Math.round(z * 2)}`;
interface Arm { s: Stretch; end: 0 | 1; angle: number; ux: number; uz: number }
interface Meeting { arms: Arm[]; /** The corner after each arm, turning on. */ corners: ([name: string, x: number, z: number] | null)[]; across: Part }
const meetings = new Map<string, Meeting>();

const streetsOnly = (x: number, z: number, reach: number): Stretch[] => [...near(x, z, reach)].filter((s) => !s.path);

/** Where streets meet: the arms in turn, the corner of sidewalk between each two, and the zebras across. */
function meetingAt(x: number, z: number): Meeting {
  const key = nodeKey(x, z);
  let m = meetings.get(key);
  if (m) return m;
  const arms: Arm[] = [];
  for (const s of streetsOnly(x, z, 1)) for (const end of [0, 1] as const) {
    const [ax, az, bx, bz] = end ? [s.x1, s.z1, s.x0, s.z0] : [s.x0, s.z0, s.x1, s.z1];
    const long = Math.hypot(bx - ax, bz - az);
    if (long < 0.5 || nodeKey(ax, az) !== key) continue;
    arms.push({ s, end, angle: Math.atan2(bz - az, bx - ax), ux: (bx - ax) / long, uz: (bz - az) / long });
  }
  arms.sort((a, b) => a.angle - b.angle);
  const across: Part = { spots: [], links: [] };
  const corners = arms.map((a, k): Meeting['corners'][number] => {
    const b = arms[(k + 1) % arms.length];
    if (arms.length < 2) return null;
    const det = a.ux * b.uz - a.uz * b.ux;
    let best: [number, number, number] | null = null;
    for (const off of OFFS) {
      const da = a.s.wide / 2 + off, db = b.s.wide / 2 + off;
      // Left of the one and right of the other. Where they run almost straight, halfway between the two lines.
      const [px, pz] = [-a.uz * da, a.ux * da], [qx, qz] = [b.uz * db, -b.ux * db];
      let [cx, cz] = [x + (px + qx) / 2, z + (pz + qz) / 2];
      if (Math.abs(det) > 0.25) {
        const t = ((qx - px) * b.uz - (qz - pz) * b.ux) / det;
        [cx, cz] = [x + px + a.ux * t, z + pz + a.uz * t];
        if (Math.hypot(cx - x, cz - z) > (da + db) * 1.6) continue;
      }
      if (!walkable(cx, cz, 0)) continue;
      const r = room(cx, cz);
      if (r.wall < WALL || r.thing < ROOM) continue;
      const score = Math.min(r.wall, 2) + r.thing - Math.abs(off - 2.5) * 0.25;
      if (!best || score > best[0]) best = [score, cx, cz];
    }
    return best && [`c ${key} ${k}`, best[1], best[2]];
  });
  m = { arms, corners, across };
  for (const c of corners) if (c) across.spots.push(c);
  if (arms.length >= 3) arms.forEach((_, k) => {
    const [a, b] = [corners[(k + arms.length - 1) % arms.length], corners[k]];
    if (a && b && Math.hypot(a[1] - b[1], a[2] - b[2]) < 45) join(across, `z ${key} ${k}`, a[0], [a[1], a[2]], b[0], [b[1], b[2]], 1);
  });
  meetings.set(key, m);
  if (meetings.size > 3000) meetings.delete(meetings.keys().next().value!);
  return m;
}

const sides = new Map<Stretch, Part>();
/** Both sidewalks of one piece of street, from corner to corner. */
function sidesOf(s: Stretch): Part {
  let out = sides.get(s);
  if (out) return out;
  out = { spots: [], links: [] };
  const long = Math.hypot(s.x1 - s.x0, s.z1 - s.z0);
  if (long >= 0.5) {
    const [ux, uz] = [(s.x1 - s.x0) / long, (s.z1 - s.z0) / long];
    const [from, to] = [meetingAt(s.x0, s.z0), meetingAt(s.x1, s.z1)];
    const [a, b] = [from.arms.findIndex((m) => m.s === s && m.end === 0), to.arms.findIndex((m) => m.s === s && m.end === 1)];
    const prev = (m: Meeting, k: number): number => (k + m.arms.length - 1) % m.arms.length;
    for (const side of [1, -1]) {
      // Seen from the first end, side 1 is the left; from the other end it is the right.
      const c0 = from.corners[side > 0 ? a : prev(from, a)] ?? null, c1 = to.corners[side > 0 ? prev(to, b) : b] ?? null;
      const along = (c: Meeting['corners'][number], or: number): number => (c ? (c[1] - s.x0) * ux + (c[2] - s.z0) * uz : or);
      const [t0, t1] = [along(c0, 3), along(c1, long - 3)];
      const line: [string, number, number][] = [];
      if (c0) line.push(c0);
      const n = Math.max(1, Math.round((t1 - t0) / 11));
      const last = t1 > t0 ? (c1 ? n - 1 : n) : -1;
      for (let k = c0 ? 1 : 0; k <= last; k++) {
        const t = t0 + ((t1 - t0) * k) / n;
        let best: [number, number, number] | null = null;
        for (const off of OFFS) {
          const d = (s.wide / 2 + off) * side, x = s.x0 + ux * t - uz * d, z = s.z0 + uz * t + ux * d;
          if (!walkable(x, z, 0)) continue;
          const r = room(x, z);
          if (r.wall < WALL || r.thing < ROOM) continue;
          const score = Math.min(r.wall, 2) + r.thing - Math.abs(off - 2.5) * 0.25;
          if (!best || score > best[0]) best = [score, x, z];
        }
        if (best) {
          const name = `s ${nodeKey(s.x0, s.z0)} ${nodeKey(s.x1, s.z1)} ${side} ${k}`;
          out.spots.push([name, best[1], best[2]]);
          line.push([name, best[1], best[2]]);
        }
      }
      if (c1) line.push(c1);
      for (let k = 1; k < line.length; k++) {
        const [p, q] = [line[k - 1], line[k]];
        // Over a gap of more than a few spots nothing goes.
        if (Math.hypot(p[1] - q[1], p[2] - q[2]) < 30) join(out, `${p[0]}>${q[0]}`, p[0], [p[1], p[2]], q[0], [q[1], q[2]], 0);
      }
    }
  }
  sides.set(s, out);
  if (sides.size > 4000) sides.delete(sides.keys().next().value!);
  return out;
}

// ---------------------------------------------------------------- Paths of parks, and plain spots that stand near each other.

/** Cells of path are worked out one at a time. */
const PATCH = 200;
/** How far apart spots on paths are at least, and how far a link goes. */
const APART = 5.5, REACH = 11;
const patches = new Map<string, Part>();

/** Spots by where they are, to find those near a place. */
class Near {
  private readonly cells = new Map<number, number[]>();
  private readonly at: readonly Xz[];
  constructor(at: readonly Xz[]) {
    this.at = at;
    at.forEach((_, i) => this.put(i));
  }

  put(i: number): void {
    const key = this.key(this.at[i][0], this.at[i][1]);
    const list = this.cells.get(key);
    if (list) list.push(i);
    else this.cells.set(key, [i]);
  }

  private key(x: number, z: number): number {
    return Math.floor(z / REACH) * 100000 + Math.floor(x / REACH);
  }

  within(x: number, z: number, far: number): [number, number][] {
    const out: [number, number][] = [], n = Math.ceil(far / REACH);
    for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) for (const i of this.cells.get(this.key(x + a * REACH, z + b * REACH)) ?? []) {
      const d = Math.hypot(this.at[i][0] - x, this.at[i][1] - z);
      if (d <= far) out.push([d, i]);
    }
    return out.toSorted((p, q) => p[0] - q[0]);
  }
}

function patch(ci: number, cj: number): Part {
  const key = `${ci} ${cj}`;
  let out = patches.get(key);
  if (out) return out;
  out = { spots: [], links: [] };
  const [x0, z0] = [ci * PATCH, cj * PATCH], [x1, z1] = [x0 + PATCH, z0 + PATCH];
  const found: Xz[] = [], taken = new Near(found);
  const take = (x: number, z: number): void => {
    if (x < x0 || x >= x1 || z < z0 || z >= z1 || taken.within(x, z, APART).length || !free(x, z) || !walkable(x, z, 2)) return;
    found.push([x, z]);
    taken.put(found.length - 1);
  };
  const [i0, j0] = tileOf(x0, z0), [i1, j1] = tileOf(x1, z1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const p of islandTile(i, j)?.pieces ?? []) {
    if (p.skin !== 'path') continue;
    let [sx, sz] = [0, 0];
    const n = p.at.length / 2;
    for (let k = 0; k < p.at.length; k += 2) [sx, sz] = [sx + p.at[k], sz + p.at[k + 1]];
    take(sx / n, sz / n);
    for (let k = 0; k < p.at.length; k += 2) {
      const m = (k + 2) % p.at.length;
      take((p.at[k] + p.at[m]) / 2, (p.at[k + 1] + p.at[m + 1]) / 2);
    }
  }
  const name = (i: number): string => `p ${key} ${i}`;
  found.forEach(([x, z], i) => out!.spots.push([name(i), x, z]));
  const linked: Set<number>[] = found.map(() => new Set());
  found.forEach(([x, z], i) => {
    for (const [d, j] of taken.within(x, z, REACH)) {
      if (j <= i) continue;
      // Not where a third spot lies between the two that is joined to both already.
      if ([...linked[i]].some((k) => linked[j].has(k) && Math.hypot(found[k][0] - x, found[k][1] - z) < d && Math.hypot(found[k][0] - found[j][0], found[k][1] - found[j][1]) < d)) continue;
      // A path bends, so a link may go by way of a spot or two more.
      if (!join(out!, `q ${key} ${i} ${j}`, name(i), [x, z], name(j), found[j], 2, 1)) continue;
      linked[i].add(j);
      linked[j].add(i);
    }
  });
  patches.set(key, out);
  if (patches.size > 120) patches.delete(patches.keys().next().value!);
  return out;
}

// ---------------------------------------------------------------- Put together.

let zebras: Float64Array | null = null;
const onRoad = (x: number, z: number): boolean => groundAt(x, z) === 'road';

/** Works out a tile's sidewalks and paths ahead of time, in small steps, so that nobody waits for them on arrival. */
export function* warmWalks(i: number, j: number): Generator<void, void> {
  indexOf(i, j);
  yield;
  const [x, z] = [X0 + (i + 0.5) * TILE, Z0 + (j + 0.5) * TILE];
  for (const s of streetsOnly(x, z, TILE / 2)) {
    sidesOf(s);
    yield;
  }
  for (let cj = Math.floor((z - TILE / 2) / PATCH); cj * PATCH < z + TILE / 2; cj++) for (let ci = Math.floor((x - TILE / 2) / PATCH); ci * PATCH < x + TILE / 2; ci++) {
    patch(ci, cj);
    yield;
  }
  shopsIn(i, j);
  yield;
}

const made = new Map<string, Walks>();

/** The sidewalks around a place. The same list again as long as you stay near it. */
export function islandWalks(x: number, z: number): Walks {
  const [mx, mz] = [Math.round(x / STEP) * STEP, Math.round(z / STEP) * STEP];
  const key = `${mx} ${mz}`;
  let walks = made.get(key);
  if (walks) return walks;
  const spots: Spot[] = [], xz: Xz[] = [], links: [number, number][] = [], ids = new Map<string, number>(), seen = new Set<number>();
  const inWindow = (px: number, pz: number): boolean => Math.abs(px - mx) < AROUND && Math.abs(pz - mz) < AROUND;
  const link = (a: number, b: number): void => {
    const k = a < b ? a * 65536 + b : b * 65536 + a;
    if (a !== b && !seen.has(k)) {
      seen.add(k);
      links.push([a, b]);
    }
  };
  const take = (part: Part): void => {
    for (const [name, px, pz] of part.spots) if (!ids.has(name) && inWindow(px, pz)) {
      ids.set(name, spots.push({ x: px, y: 0, z: pz }) - 1);
      xz.push([px, pz]);
    }
    for (const [a, b] of part.links) {
      const [i, j] = [ids.get(a), ids.get(b)];
      if (i !== undefined && j !== undefined) link(i, j);
    }
  };
  const meets = new Set<Meeting>(), parts: Part[] = [];
  for (const s of streetsOnly(mx, mz, AROUND)) {
    if (Math.min(s.x0, s.x1) > mx + AROUND || Math.max(s.x0, s.x1) < mx - AROUND || Math.min(s.z0, s.z1) > mz + AROUND || Math.max(s.z0, s.z1) < mz - AROUND) continue;
    meets.add(meetingAt(s.x0, s.z0)).add(meetingAt(s.x1, s.z1));
    parts.push(sidesOf(s));
  }
  for (const m of meets) take(m.across);
  for (const p of parts) take(p);
  for (let cj = Math.floor((mz - AROUND) / PATCH); cj <= Math.floor((mz + AROUND) / PATCH); cj++) for (let ci = Math.floor((mx - AROUND) / PATCH); ci <= Math.floor((mx + AROUND) / PATCH); ci++) take(patch(ci, cj));

  // Lines that end short of each other, paths that reach a sidewalk, and one patch of path the next.
  const index = new Near(xz), degree = new Int32Array(spots.length);
  const group = spots.map((_, i) => i);
  const root = (i: number): number => {
    while (group[i] !== i) i = group[i] = group[group[i]];
    return i;
  };
  const unite = (a: number, b: number): void => { group[root(a)] = root(b); };
  for (const [a, b] of links) {
    unite(a, b);
    degree[a]++;
    degree[b]++;
  }
  const bridge = (far: number, wants: (i: number) => boolean): void => {
    for (let i = 0; i < spots.length; i++) {
      if (!wants(i)) continue;
      let joined = 0;
      for (const [, j] of index.within(xz[i][0], xz[i][1], far)) {
        if (root(i) === root(j) || !clear(xz[i], xz[j], 0)) continue;
        link(i, j);
        unite(i, j);
        degree[i]++;
        degree[j]++;
        if (++joined === 2) break;
      }
    }
  };
  bridge(12, (i) => degree[i] < 2);
  bridge(12, () => true);
  // Zebras of the data, in the middle of blocks and over the drives of parks.
  zebras ??= islandCrossings();
  for (let k = 0; k + 3 < zebras.length; k += 4) {
    const [ax, az, bx, bz] = zebras.subarray(k, k + 4);
    if (!inWindow(ax, az) || !inWindow(bx, bz)) continue;
    const ends = ([[ax, az, bx, bz], [bx, bz, ax, az]] as const).map(([px, pz, qx, qz]) => {
      const l = Math.hypot(px - qx, pz - qz) || 1;
      return [px + ((px - qx) / l) * 1.2, pz + ((pz - qz) / l) * 1.2] as const;
    });
    const [i, j] = ends.map(([px, pz]) => index.within(px, pz, 9).find(([, n]) => clear(xz[n], [px, pz], 0))?.[1]);
    if (i === undefined || j === undefined || root(i) === root(j) || !clear(ends[0], ends[1], 1)) continue;
    const from = spots.length;
    for (const [px, pz] of ends) {
      spots.push({ x: px, y: 0, z: pz });
      xz.push([px, pz]);
      group.push(group.length);
    }
    for (const [a, b] of [[i, from], [from, from + 1], [from + 1, j]]) {
      link(a, b);
      unite(a, b);
    }
  }
  // Little islands that lead nowhere are left out.
  const size = new Map<number, number>();
  for (let i = 0; i < spots.length; i++) size.set(root(i), (size.get(root(i)) ?? 0) + 1);
  const number = new Int32Array(spots.length).fill(-1), kept: Spot[] = [];
  for (let i = 0; i < spots.length; i++) if (size.get(root(i))! >= 12) number[i] = kept.push(spots[i]) - 1;
  walks = { spots: kept, links: links.filter(([a]) => number[a] >= 0).map(([a, b]) => [number[a], number[b]] as const), road: onRoad };
  made.set(key, walks);
  if (made.size > 24) made.delete(made.keys().next().value!);
  return walks;
}

// ---------------------------------------------------------------- How full.

/** Shops this close count, per tile kept as their places. */
const SHOPS = 130;
const shopsOf = new Map<number, Float32Array>();
function shopsIn(i: number, j: number): Float32Array {
  const key = j * 100 + i;
  let out = shopsOf.get(key);
  if (out) return out;
  const found: number[] = [];
  for (const h of islandTile(i, j)?.houses ?? []) for (const f of h.fronts) {
    const open = f.shops.filter((s) => s.open).length;
    if (open) found.push((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, open);
  }
  out = Float32Array.from(found);
  shopsOf.set(key, out);
  return out;
}

const full = new Map<string, number>();
/** How many of the people who can walk around you do so here, 0 to 1: by the open shops around, and in parks by the green. */
export function islandThrong(x: number, z: number): number {
  const [mx, mz] = [Math.round(x / 40) * 40, Math.round(z / 40) * 40], key = `${mx} ${mz}`;
  let v = full.get(key);
  if (v !== undefined) return v;
  let shops = 0;
  const [i0, j0] = tileOf(mx - SHOPS, mz - SHOPS), [i1, j1] = tileOf(mx + SHOPS, mz + SHOPS);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const s = shopsIn(i, j);
    for (let k = 0; k < s.length; k += 3) if (Math.hypot(s[k] - mx, s[k + 1] - mz) < SHOPS) shops += s[k + 2];
  }
  const { cells, wide } = islandChart();
  let green = 0, all = 0;
  for (let b = -10; b <= 10; b += 2) for (let a = -10; a <= 10; a += 2) {
    all++;
    if (cells[Math.floor((mz + b * CELL - Z0) / CELL) * wide + Math.floor((mx + a * CELL - X0) / CELL)] === 3) green++;
  }
  v = Math.min(1, Math.max(0.15, (shops - 55) / 100, (green / all) * 0.6));
  full.set(key, v);
  if (full.size > 400) full.delete(full.keys().next().value!);
  return v;
}
