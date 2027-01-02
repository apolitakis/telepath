import type { Box } from '../shape.ts';
import { boxesOf, dice, islandTilesWithCars, meets, NYCAR, ROAD, roadWide, someCoat, WHITE, YELLOW, type NyCar, type Parked } from './cars.ts';
import { TILE, X0, Z0 } from './index.ts';
import { near, stretches, type Stretch } from './streets.ts';

/**
 * The cars that drive, and the lights they stop at. Where every one is follows from the clock alone, as with the flying cars of the city, so the
 * picture and the rules agree without telling each other. A street of many blocks is a loop in time: its cars start at set offsets of one cycle
 * of the lights, drive, wait at red and behind each other, and the next cycle's do the same.
 */

/** One round of all lights, in seconds: green for the avenues, amber, all red, green for the side streets, amber, all red. */
export const CYCLE = 85;
const [AVENUE, CROSS] = [45, 30];
/** The avenues' green comes a little later at every corner, as a wave that runs with their traffic, at so many meters a second. */
const WAVE = 11;
export type Light = 'red' | 'amber' | 'green';
export function lightAt(time: number, offset: number, avenue: boolean): Light {
  const t = (((time - offset) % CYCLE) + CYCLE) % CYCLE, from = avenue ? 0 : AVENUE + 5, long = avenue ? AVENUE : CROSS;
  return t >= from && t < from + long ? 'green' : t >= from + long && t < from + long + 3 ? 'amber' : 'red';
}
/** Whether a piece of street runs up and down the island, which makes it one of the avenues. */
export const isAvenue = (s: { x0: number; z0: number; x1: number; z1: number }): boolean => Math.abs(s.z1 - s.z0) > Math.abs(s.x1 - s.x0);
const offsets = new Map<number, number>();
/** How much later the lights of a corner are: by how far down the island it is, the way the avenue there drives. */
export function offsetAt(x: number, z: number): number {
  const key = Math.round(z / 12) * 10000 + Math.round(x / 12);
  let out = offsets.get(key);
  if (out !== undefined) return out;
  let best = Infinity, way = 1;
  for (const s of near(x, z, 30)) {
    if (s.path || !isAvenue(s)) continue;
    const far = Math.hypot((s.x0 + s.x1) / 2 - x, (s.z0 + s.z1) / 2 - z) - s.wide;
    if (far < best) [best, way] = [far, s.way ? Math.sign(s.z1 - s.z0) * (s.way === 1 ? 1 : -1) : 1];
  }
  offsets.set(key, (out = (way * z) / WAVE));
  return out;
}

/** A stop: where along the way the front of a car waits, and the corner's lights. */
interface Stop { at: number; offset: number }
export interface Run {
  name: string; avenue: boolean;
  /** Corners of the way as it is driven, x and z, and how far along each lies. */
  line: number[]; along: number[];
  long: number;
  /** How far to the right of the middle line each lane is. */
  lanes: number[];
  stops: Stop[];
  seed: number;
}

interface Leg { s: Stretch; way: 1 | -1 }
const head = ({ s, way }: Leg): [number, number] => (way > 0 ? [s.x0, s.z0] : [s.x1, s.z1]);
const tail = ({ s, way }: Leg): [number, number] => (way > 0 ? [s.x1, s.z1] : [s.x0, s.z0]);
const heading = ({ s, way }: Leg): number => Math.atan2((s.z1 - s.z0) * way, (s.x1 - s.x0) * way);
const turn = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

let runs: Run[] | null = null;
const grid = new Map<number, Run[]>();
const CELL = 200;
const keyAt = (x: number, z: number): number => Math.floor(z / CELL) * 1000 + Math.floor(x / CELL);

/** Every way that cars drive: the pieces of a street strung together, each the way of its traffic, and both ways where it has both. */
export function allRuns(): readonly Run[] {
  if (runs) return runs;
  const legs: Leg[] = [];
  for (const s of stretches()) {
    if (s.path || s.wide < 5.5 || Math.hypot(s.x1 - s.x0, s.z1 - s.z0) < 0.5) continue;
    if (s.way !== 2) legs.push({ s, way: 1 });
    if (s.way !== 1) legs.push({ s, way: -1 });
  }
  const starts = new Map<string, Leg[]>();
  for (const l of legs) {
    const [x, z] = head(l), key = `${l.s.name} ${Math.round(x / 4)} ${Math.round(z / 4)}`;
    (starts.get(key) ?? starts.set(key, []).get(key)!).push(l);
  }
  const next = new Map<Leg, Leg>(), before = new Set<Leg>();
  for (const l of legs) {
    const [x, z] = tail(l);
    let best: Leg | undefined, least = 0.7;
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const o of starts.get(`${l.s.name} ${Math.round(x / 4) + a} ${Math.round(z / 4) + b}`) ?? []) {
      const [px, pz] = head(o), bend = turn(heading(l), heading(o));
      if (o === l || o.s === l.s || before.has(o) || Math.hypot(px - x, pz - z) > 3 || bend >= least) continue;
      [best, least] = [o, bend];
    }
    if (best) {
      next.set(l, best);
      before.add(best);
    }
  }
  runs = [];
  const done = new Set<Leg>();
  const walk = (first: Leg): void => {
    const chain: Leg[] = [];
    for (let l: Leg | undefined = first; l && !done.has(l); l = next.get(l)) {
      done.add(l);
      chain.push(l);
    }
    const run = runOf(chain);
    if (run) runs!.push(run);
  };
  for (const l of legs) if (!before.has(l)) walk(l);
  for (const l of legs) if (!done.has(l)) walk(l);
  for (const r of runs) {
    const keys = new Set<number>();
    for (let k = 0; k + 3 < r.line.length; k += 2) {
      const n = Math.max(1, Math.ceil(Math.hypot(r.line[k + 2] - r.line[k], r.line[k + 3] - r.line[k + 1]) / 100));
      for (let i = 0; i <= n; i++) keys.add(keyAt(r.line[k] + ((r.line[k + 2] - r.line[k]) * i) / n, r.line[k + 1] + ((r.line[k + 3] - r.line[k + 1]) * i) / n));
    }
    for (const key of keys) (grid.get(key) ?? grid.set(key, []).get(key)!).push(r);
  }
  return runs;
}

function runOf(chain: readonly Leg[]): Run | null {
  const line = [...head(chain[0])], along = [0];
  const crossed: { at: number; half: number; x: number; z: number }[] = [];
  let long = 0, narrow = Infinity;
  for (const leg of chain) {
    const [x, z] = tail(leg), l = Math.hypot(x - line.at(-2)!, z - line.at(-1)!);
    const own = Math.hypot(leg.s.x1 - leg.s.x0, leg.s.z1 - leg.s.z0);
    for (const m of meets(leg.s)) crossed.push({ at: long + (leg.way > 0 ? m.along : own - m.along), half: m.half, x: m.x, z: m.z });
    if (own > 20) {
      const wide = roadWide(leg.s);
      // What has no road at all at its middle says nothing.
      if (wide > 4) narrow = Math.min(narrow, wide);
    }
    long += l;
    line.push(x, z);
    along.push(long);
  }
  if (long < 60) return null;
  if (narrow === Infinity) narrow = Math.min(...chain.map((l) => l.s.wide));
  const { s } = chain[0];
  // The parked cars take their part of both curbs, and the lanes share what is left.
  const free = narrow >= 7.4 ? narrow - 4.5 : narrow - 2.3;
  const lanes: number[] = [];
  if (s.way) {
    const n = Math.max(1, Math.min(3, Math.floor(free / 3.1))), wide = Math.min(3.4, free / n);
    for (let k = 0; k < n; k++) lanes.push((k - (n - 1) / 2) * wide);
  } else {
    const n = Math.max(1, Math.min(2, Math.floor(free / 2 / 3))), wide = Math.max(1.3, Math.min(3.3, free / 2 / n));
    for (let k = 0; k < n; k++) lanes.push((k + 0.5) * wide);
  }
  const avenue = isAvenue({ x0: line[0], z0: line[1], x1: line.at(-2)!, z1: line.at(-1)! });
  const stops: Stop[] = [];
  for (const m of crossed.toSorted((a, b) => a.at - b.at)) {
    const at = m.at - m.half - 3.6;
    // One street of two halves makes one corner.
    if (at < 4 || at > long || (stops.length && at - stops.at(-1)!.at < 14)) continue;
    stops.push({ at, offset: offsetAt(m.x, m.z) });
  }
  return { name: s.name, avenue, line, along, long, lanes, stops, seed: Math.round(line[0] * 7 + line[1] * 13 + line.at(-2)! * 3) % 100_000 };
}

/** A place so far along a way, and so far to the right of it. */
function spot(r: Run, s: number, aside: number): [x: number, z: number, ux: number, uz: number] {
  const { along, line } = r;
  let lo = 0, hi = along.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (along[mid] <= s) lo = mid;
    else hi = mid - 1;
  }
  const k = lo * 2, l = along[lo + 1] - along[lo] || 1, t = (s - along[lo]) / l;
  const [dx, dz] = [line[k + 2] - line[k], line[k + 3] - line[k + 1]], [ux, uz] = [dx / l, dz / l];
  return [line[k] + dx * t - uz * aside, line[k + 1] + dz * t + ux * aside, ux, uz];
}

/** Seconds between two samples of a car's way. */
const DT = 0.25;
/** One car of a lane's cycle: when it sets out, and how far it is every quarter second after. */
export interface Slot { from: number; way: Float32Array; van: boolean }
/** How many cars set out on each lane in one cycle. The setting takes some of them away. */
const AVENUES = 10, SIDES = 7;
/** A car is this far behind the back of the one ahead. */
const ROOM = 1.8, ACCEL = 2.2, BRAKE = 2.6;
const VAN = 6, CAR = 4.8;

/** Works out ahead of time how the cars of a tile drive, in small steps. */
export function* warmDriving(i: number, j: number): Generator<void, void> {
  allRuns();
  yield;
  for (let b = 0; b * CELL < TILE; b++) for (let a = 0; a * CELL < TILE; a++) for (const r of grid.get(keyAt(X0 + i * TILE + (a + 0.5) * CELL, Z0 + j * TILE + (b + 0.5) * CELL)) ?? []) {
    for (let lane = 0; lane < r.lanes.length; lane++) if (!lanes.get(r)?.[lane]) {
      slotsOf(r, lane);
      yield;
    }
  }
}

const lanes = new Map<Run, Slot[][]>();
/** What sets out on one lane. It is driven once, for a few cycles so that the queues settle, and the last is kept. */
export function slotsOf(r: Run, lane: number): Slot[] {
  let all = lanes.get(r);
  if (!all) lanes.set(r, (all = []));
  if (all[lane]) return all[lane];
  const seed = r.seed + lane * 977;
  // A street that can't take its cars would queue for ever, and never be the same from one cycle to the next: it gets fewer.
  for (let n = r.avenue ? AVENUES : SIDES; ; n--) {
    const made = driven(r, seed, n);
    if (made) return (all[lane] = made);
    if (n <= 1) return (all[lane] = []);
  }
}

/** So many cars a cycle on one lane, cycle after cycle until one is like the one before. Nothing if that doesn't happen. */
function driven(r: Run, seed: number, n: number): Slot[] | null {
  const set = Array.from({ length: n }, (_, k) => ({ from: Math.round((((k + dice(seed, k, 1) * 0.6) / n) * CYCLE) / DT) * DT, top: (r.avenue ? 10.2 : 7.5) + dice(seed, k, 2) * 3.6, van: dice(seed, k, 3) < 0.1 }));
  let before: Slot[] = [];
  let ahead: { from: number; way: Float32Array; long: number } | null = null;
  const most = Math.ceil((r.long / 3 + 240) / DT);
  const held = new Float32Array(most);
  for (let c = 0; c < 7; c++) {
    const made: Slot[] = [];
    for (let k = 0; k < n; k++) {
      const { from, top, van } = set[k], long = van ? VAN : CAR, start = c * CYCLE + from;
      /** The farthest the one ahead lets this one be. */
      const behind = (t: number): number => {
        if (!ahead) return Infinity;
        const i = Math.round((t - ahead.from) / DT);
        if (i >= ahead.way.length) return Infinity;
        return ahead.way[Math.max(0, i)] - (ahead.long + long) / 2 - ROOM;
      };
      let s = Math.min(0, behind(start)), v = s < 0 ? 0 : top * 0.8, many = 0, next = 0;
      // Where it enters, what it sets out behind may keep it back.
      for (; many < most; many++) {
        held[many] = s;
        if (s >= r.long) {
          many++;
          break;
        }
        const t = start + (many + 1) * DT;
        let room = behind(t) - s;
        while (next < r.stops.length && r.stops[next].at < s + long / 2 - 0.6) next++;
        const stop = r.stops[next];
        if (stop) {
          const to = stop.at - s - long / 2, light = lightAt(t, stop.offset, r.avenue);
          // Whoever is too close to stop at amber goes on through.
          if (light !== 'green' && to > -0.6 && (light === 'red' ? to > (v * v) / 14 - 0.6 : to > (v * v) / (2 * 3))) room = Math.min(room, Math.max(0, to));
        }
        room = Math.max(0, room);
        v = Math.min(top, v + ACCEL * DT, Math.sqrt(2 * BRAKE * room));
        const step = Math.min(v * DT, room);
        s += step;
        v = step / DT;
      }
      const way = held.slice(0, many);
      ahead = { from: start, way, long };
      made.push({ from, way, van });
    }
    if (c > 1 && made.every((m, k) => Math.abs(m.way.length - before[k].way.length) <= 2 && m.way.every((s, i) => i >= before[k].way.length || Math.abs(s - before[k].way[i]) < 0.7))) return made;
    before = made;
  }
  return null;
}

/** How much of the traffic there is, by the setting Traffic Density. */
export const SHARE = [0.4, 0.7, 1] as const;
let much = 2;
export const setTraffic = (level: number): void => void (much = level);
export const trafficLevel = (): number => much;

export interface Driving extends Parked { speed: number; /** 0 to 1: it grows in at the start of its way and shrinks away at the end. */ size: number; braking: boolean; id: number }
/** Midtown, where every fourth car is a cab. Elsewhere it's every twelfth. */
const midtown = (x: number, z: number): boolean => z > -2100 && z < 300 && x > -1200 && x < 900;

/** Every moving car within `reach` meters of a place, at a time on the clock of the world. */
export function drivingNear(time: number, x: number, z: number, reach: number): Driving[] {
  allRuns();
  const found = new Set<Run>(), out: Driving[] = [];
  for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) for (const r of grid.get(j * 1000 + i) ?? []) found.add(r);
  for (const r of found) {
    // Which part of the way can be that close at all.
    let s0 = Infinity, s1 = -Infinity;
    for (let k = 0; k + 3 < r.line.length; k += 2) {
      const [ax, az, bx, bz] = r.line.slice(k, k + 4);
      if (Math.min(ax, bx) > x + reach + 8 || Math.max(ax, bx) < x - reach - 8 || Math.min(az, bz) > z + reach + 8 || Math.max(az, bz) < z - reach - 8) continue;
      s0 = Math.min(s0, r.along[k / 2]);
      s1 = Math.max(s1, r.along[k / 2 + 1]);
    }
    if (s0 > s1) continue;
    const cab = r.avenue && midtown(x, z) ? 0.25 : 1 / 12;
    for (let lane = 0; lane < r.lanes.length; lane++) {
      const slots = slotsOf(r, lane), aside = r.lanes[lane];
      for (let k = 0; k < slots.length; k++) {
        const seed = r.seed + lane * 977;
        if (dice(seed, k, 9) >= SHARE[much]) continue;
        const { from, way, van } = slots[k], lasts = (way.length - 1) * DT;
        const since = (((time - from) % CYCLE) + CYCLE) % CYCLE;
        for (let age = since; age <= lasts; age += CYCLE) {
          const i = Math.min(way.length - 2, Math.floor(age / DT)), t = age / DT - i;
          const s = way[i] + (way[i + 1] - way[i]) * t;
          if (s < 0 || s < s0 - 4 || s > s1 + 4) continue;
          const [px, pz, ux, uz] = spot(r, s, aside);
          if (Math.abs(px - x) > reach || Math.abs(pz - z) > reach) continue;
          // Which of the endless row it is, so that it stays what it is while it drives.
          const cycle = Math.round((time - from - age) / CYCLE), roll = dice(seed, k + cycle * 31, 5);
          const kind: NyCar = van ? 'nyvan' : roll < cab ? 'nycab' : roll < cab + (1 - cab) / 2 ? 'nycross' : 'nysedan';
          const coat = kind === 'nycab' ? YELLOW : kind === 'nyvan' ? WHITE : someCoat(dice(seed, k + cycle * 17, 6));
          // The heading over a few meters, so that a bend in the way is no jerk.
          const [ax, az] = spot(r, Math.max(0, s - 2), aside), [bx, bz] = spot(r, Math.min(r.long, s + 2), aside);
          const yaw = Math.hypot(bx - ax, bz - az) > 0.5 ? Math.atan2(bx - ax, bz - az) : Math.atan2(ux, uz);
          const speed = (way[i + 1] - way[i]) / DT, before = i > 0 ? (way[i] - way[i - 1]) / DT : speed;
          out.push({ kind, coat, x: px, z: pz, yaw, speed, braking: speed < before - 0.2 || speed < 0.3, size: Math.min(1, Math.max(0.01, Math.min(s + 1, r.long - s) / 10)), id: seed * 64 + k * 8 + ((cycle % 8) + 8) % 8 });
        }
      }
    }
  }
  return out;
}

/** What drives comes and goes, and is solid while it does. Whoever is inside one isn't walled in: they are pushed out by `struck`. */
export function islandComes(time: number, x: number, y: number, z: number): Box[] {
  if (y > 6) return [];
  return drivingNear(time, x, z, 14).filter((c) => c.size > 0.9).flatMap(boxesOf).filter((b) => !(x > b.x0 - 0.4 && x < b.x1 + 0.4 && z > b.z0 - 0.4 && z < b.z1 + 0.4 && y < b.y1 - 0.05 && y + 1.75 > b.y0));
}

/** A car that comes at somebody pushes them aside. */
export function islandStruck(time: number, x: number, y: number, z: number): { vx: number; vz: number } | null {
  if (y > ROAD + 1.6) return null;
  for (const c of drivingNear(time, x, z, 10)) {
    if (c.speed < 2.5) continue;
    const { half, front } = NYCAR[c.kind], [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)], [dx, dz] = [x - c.x, z - c.z];
    const ahead = dx * s + dz * k, side = dx * k - dz * s;
    if (ahead < front - 1.2 || ahead > front + 0.35 + c.speed * 0.05 || Math.abs(side) > half + 0.3) continue;
    const out = side < 0 ? -4 : 4, along = Math.min(6, c.speed * 0.6);
    return { vx: s * along + k * out, vz: k * along - s * out };
  }
  return null;
}

/** What `Place` in the game asks for where cars drive. Nobody rides in them. */
export const ISLAND_CARS = {
  tiles: islandTilesWithCars, comes: islandComes, struck: islandStruck,
  aboard: (): null => null, carried: (_: unknown, _from: number, _to: number, x: number, z: number) => ({ x, z, turn: 0 }),
};
