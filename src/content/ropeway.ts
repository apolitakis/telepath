import { box, type Box } from './shape.ts';
import type { Seat } from '../sim/riders.ts';

/**
 * The Skyline Ropeway: cabins on a cable from a roof in Midtown East, over the large shrine, to the sports field at the edge of the square mile. They never
 * stop. At both ends they let go of the cable and creep around the platform, so one steps in as they pass. Where each is follows from the time alone.
 */
export const WEST = { x: 212, z: 163, floor: 70, roof: 65.8 } as const, EAST = { x: 740, z: -163, floor: 5.2, roof: 0 } as const;
const [DX, DZ] = [EAST.x - WEST.x, EAST.z - WEST.z];
/** From the middle of one station to that of the other, and which way that is. */
export const LONG = Math.hypot(DX, DZ), WAY = [DX / LONG, DZ / LONG] as const;
/** The way as an angle in the picture: a shape that runs along +x lies along the line once it's turned by this. */
export const TURN = Math.atan2(-WAY[1], WAY[0]);
/** From the middle to each of both cables, and from a cabin's floor up to its cable. */
export const GAUGE = 2.7, HANG = 4.6;
/** Half of a cabin along the line and across it, and how high it is inside. */
export const CABIN = { long: 1.5, wide: 1.08, high: 2.3, door: 0.58, wall: 0.92 } as const;

/** Masts: how far along, what they stand on, and how high a cabin's floor is as it passes. Chosen so that no cabin meets a roof or a flying car. */
export const MASTS: readonly { s: number; foot: number; floor: number }[] = [
  { s: 120, foot: 69.4, floor: 86.5 }, { s: 323.7, foot: 0, floor: 81.5 }, { s: 408, foot: 16.2, floor: 55 }, { s: 476, foot: 31.2, floor: 42 }, { s: 531, foot: 25.2, floor: 32 },
];
/** The floor runs level in a station, this far from its middle. */
const LEVEL = 11;
const heights: number[] = (() => {
  const ends: readonly (readonly [s: number, y: number])[] = [[-20, WEST.floor], [LEVEL, WEST.floor], ...MASTS.map(({ s, floor }) => [s, floor] as const), [LONG - LEVEL, EAST.floor], [LONG + 20, EAST.floor]];
  const at = (s: number): number => {
    const k = Math.max(1, ends.findIndex(([e]) => e >= s)), [[a, ya], [b, yb]] = [ends[k - 1], ends[k]], t = (s - a) / (b - a), w = b - a;
    // A cable hangs through between two masts, more the further they stand apart.
    return ya + (yb - ya) * t - (k === 1 || k === ends.length - 1 ? 0 : t * (1 - t) * w * w * 0.0003);
  };
  // Nobody feels a bend at a mast, since its wheels round it off.
  return Array.from({ length: Math.ceil(LONG) + 1 }, (_, s) => { let sum = 0; for (let k = -5; k <= 5; k++) sum += at(Math.min(LONG + 19, s + k)); return sum / 11; });
})();
/** How high a cabin's floor is, so far along. */
export function floorAt(s: number): number {
  const u = Math.max(0, Math.min(heights.length - 1.001, s)), k = Math.floor(u);
  return heights[k] + (heights[k + 1] - heights[k]) * (u - k);
}

// --- The clock ---

/** Meters a second on the cable and in a station, how long it takes from one to the other, and how far from the middle of a station that begins. */
export const FAST = 7, CREEPS = 0.8, GAIN = 6, ZONE = 7.5;
const HALF_TURN = Math.PI * GAUGE, SLOW = (ZONE * 2 + HALF_TURN) / CREEPS, RAMP = ((FAST + CREEPS) / 2) * GAIN, CRUISE = (LONG - ZONE * 2 - RAMP * 2) / FAST;
const SIDE = SLOW + GAIN * 2 + CRUISE;
/** Seconds of a whole round, and how many cabins there are, about 75 meters apart. */
export const ROUND = SIDE * 2, CABINS = Math.round(ROUND / 12.5);

export interface Cab { x: number; y: number; z: number; /** Where its front looks, as x and z. */ dx: number; dz: number; /** How far along the line, which way, and meters a second. */ s: number; back: boolean; speed: number }
/** Meters after speeding up for `t` seconds. It begins and ends gently. */
const gained = (t: number): number => { const u = t / GAIN; return CREEPS * t + (FAST - CREEPS) * GAIN * (u ** 3 - u ** 4 / 2); };
/** Where a cabin is. Its round begins as it comes into the station in the west. */
export function cabAt(i: number, time: number): Cab {
  const all = ((((time + (i * ROUND) / CABINS) % ROUND) + ROUND) % ROUND), back = all >= SIDE, t = back ? all - SIDE : all;
  // On its way out of a station: first around the platform, then along the cable to the other one.
  let s: number, speed = CREEPS, turn = 1;
  if (t < SLOW) {
    const far = t * CREEPS;
    if (far < ZONE) [s, turn] = [ZONE - far, 0];
    else if (far > ZONE + HALF_TURN) s = far - ZONE - HALF_TURN;
    else [s, turn] = [0, (far - ZONE) / HALF_TURN];
  } else {
    const go = t - SLOW, left = SIDE - t, u = Math.min(1, go / GAIN, left / GAIN);
    speed = CREEPS + (FAST - CREEPS) * u * u * (3 - 2 * u);
    s = go < GAIN ? ZONE + gained(go) : left < GAIN ? LONG - ZONE - gained(left) : ZONE + RAMP + (go - GAIN) * FAST;
  }
  // Seen from the station it left: `a` runs toward the other one, `b` to the right of that.
  const angle = turn * Math.PI, a = turn > 0 && turn < 1 ? -Math.sin(angle) * GAUGE : s, b = Math.cos(angle) * GAUGE, flip = back ? -1 : 1, [ux, uz] = [WAY[0] * flip, WAY[1] * flip], from = back ? EAST : WEST;
  // It came in looking at the station and leaves looking away from it.
  const [da, db] = [-Math.cos(angle), -Math.sin(angle)], along = back ? LONG - a : a;
  return { x: from.x + ux * a - uz * b, y: floorAt(along) + STEP, z: from.z + uz * a + ux * b, dx: ux * da - uz * db, dz: uz * da + ux * db, s: along, back: turn < 0.5 ? !back : back, speed };
}
/** A cabin's floor is this much above the platform, so nothing of it has to sink into it. */
const STEP = 0.2;

// --- What is solid ---

/** A rectangle that lies at any angle, as upright boxes side by side: its middle, which way it runs, and half of both its sides. */
export function slabs(x: number, z: number, dx: number, dz: number, a: number, b: number, y0: number, y1: number, step = 0.4): Box[] {
  const wide = Math.abs(dx) * a + Math.abs(dz) * b, n = Math.max(1, Math.round((wide * 2) / step)), out: Box[] = [];
  for (let i = 0; i < n; i++) {
    const u = -wide + ((i + 0.5) * wide * 2) / n;
    // Where a line from north to south cuts it.
    let [lo, hi] = [-1e9, 1e9];
    for (const [p, q, r] of [[u * dx, dz, a], [-u * dz, dx, b]]) {
      if (Math.abs(q) < 1e-6) continue;
      const [s, t] = [(-r - p) / q, (r - p) / q];
      [lo, hi] = [Math.max(lo, Math.min(s, t)), Math.min(hi, Math.max(s, t))];
    }
    if (hi - lo > 0.02) out.push(box(x + u - wide / n, y0, z + lo, x + u + wide / n, y1, z + hi, 'metal', { hidden: true, clear: true }));
  }
  return out;
}

/** Of a station, seen from its middle: `a` runs toward the other one and `b` to the right. The platform, its stairs, and the posts of its roof. */
export const STAND = { from: -8.4, to: 9.4, wide: 6.2, roof: 6.9, stair: [3.9, 5.9], post: [[-7.4, 0], [8.2, 0]] } as const;
export const RISE = 0.2, TREAD = 0.3;
export const stairsIn = ({ floor, roof }: { floor: number; roof: number }): number => Math.round((floor - roof) / RISE);
/** Where stairs lead away, as a gap in the rail around the platform. */
type Station = typeof WEST | typeof EAST;
export const STATIONS: readonly { at: Station; flip: 1 | -1 }[] = [{ at: WEST, flip: 1 }, { at: EAST, flip: -1 }];

/** The rails around a platform: from, to, in its own space. Open where the cabins leave, and where the stairs are. */
export const railsOf = (): readonly (readonly [a0: number, b0: number, a1: number, b1: number])[] => {
  const { from, to, wide, stair: [b0, b1] } = STAND;
  return [[from, -wide, to, -wide], [from, wide, to, wide], [from, -wide, from, b0 - 0.05], [from, b1 + 0.05, from, wide], [to, -wide, to, -4.1], [to, -1.3, to, 1.3], [to, 4.1, to, wide]];
};

let solid: Box[] | null = null;
/** What stands still of it: both stations and the masts. */
export function ropewayBoxes(): readonly Box[] {
  if (solid) return solid;
  solid = [];
  for (const { at, flip } of STATIONS) {
    const [ux, uz] = [WAY[0] * flip, WAY[1] * flip], put = (a0: number, b0: number, a1: number, b1: number, y0: number, y1: number, step?: number): void => {
      const [a, b] = [(a0 + a1) / 2, (b0 + b1) / 2];
      solid!.push(...slabs(at.x + ux * a - uz * b, at.z + uz * a + ux * b, ux, uz, Math.abs(a1 - a0) / 2, Math.abs(b1 - b0) / 2, y0, y1, step));
    };
    const { from, to, wide, roof, stair: [s0, s1], post } = STAND;
    put(from, -wide, to, wide, at.floor - 0.34, at.floor);
    put(from, -wide + 0.6, to, wide - 0.6, at.floor + roof, at.floor + roof + 0.4, 0.8);
    for (const [a0, b0, a1, b1] of railsOf()) put(Math.min(a0, a1) - 0.04, Math.min(b0, b1) - 0.04, Math.max(a0, a1) + 0.04, Math.max(b0, b1) + 0.04, at.floor, at.floor + 1.05, 0.35);
    for (const [a, b] of post) put(a - 0.45, b - 0.45, a + 0.45, b + 0.45, at.roof, at.floor + roof);
    for (const a of [from + 1, to - 1]) for (const b of [-wide + 0.8, wide - 0.8]) put(a - 0.2, b - 0.2, a + 0.2, b + 0.2, at.roof, at.floor - 0.3);
    const n = stairsIn(at);
    for (let k = 1; k < n; k++) put(from - k * TREAD, s0, from - (k - 1) * TREAD, s1, at.floor - k * RISE - 0.3, at.floor - k * RISE, 0.5);
  }
  for (const { s, foot, floor } of MASTS) {
    const [x, z] = [WEST.x + WAY[0] * s, WEST.z + WAY[1] * s], top = floor + HANG + 0.9;
    // Narrower toward the top, in three pieces.
    for (const [r, y0, y1] of [[mastAt(0), foot, foot + (top - foot) / 3], [mastAt(0.33), foot + (top - foot) / 3, foot + ((top - foot) * 2) / 3], [mastAt(0.67), foot + ((top - foot) * 2) / 3, top]]) solid.push(...slabs(x, z, ...WAY, r, r, y0, y1));
    solid.push(...slabs(x, z, ...WAY, 0.3, GAUGE + 0.5, floor + HANG + 0.3, floor + HANG + 0.8));
  }
  return solid;
}
/** Whether a mast takes this place on a sidewalk, for a thing so large. */
export const ropewayTakes = (x: number, z: number, r: number): boolean => MASTS.some(({ s, foot }) => foot === 0 && Math.hypot(x - WEST.x - WAY[0] * s, z - WEST.z - WAY[1] * s) < r + 1.5);
/** Half as wide as a mast is, from its foot at 0 to its top at 1. */
export const mastAt = (k: number): number => 0.95 - 0.4 * k;

/** What somebody made of a cabin. Most are plain. A thing stands at the wall across from the door, in the shape of a box: half its length, its depth and height. */
export type Home = 'plain' | 'garden' | 'arcade' | 'fish' | 'tea' | 'books' | 'song';
const HOMES: Readonly<Partial<Record<number, Home>>> = { 2: 'garden', 5: 'arcade', 8: 'fish', 11: 'tea', 14: 'books', 17: 'song' };
export const homeOf = (i: number): Home => HOMES[i] ?? 'plain';
const STANDS: Readonly<Partial<Record<Home, readonly [half: number, deep: number, high: number]>>> = { arcade: [0.38, 0.77, 1.72], fish: [0.77, 0.57, 1.53], books: [0.46, 0.24, 1.69], song: [0.3, 0.3, 1.3] };

/** From here on, a hoist's number means a cabin. */
export const ROPE = 2000;
/** What of a cabin is solid: floor, roof, walls up to the windows, and a bench at each end. The bar across its door is only there between stations. */
export function cabBoxes(c: Cab, home: Home = 'plain'): Box[] {
  const { long, wide, high, door, wall } = CABIN, out: Box[] = [], shut = c.s > ZONE + 1 && c.s < LONG - ZONE - 1;
  // `b` is to the right of where it looks. Its door is on the left, away from the middle of the platform.
  const put = (a0: number, b0: number, a1: number, b1: number, y0: number, y1: number, step = 0.3): void => {
    const [a, b] = [(a0 + a1) / 2, (b0 + b1) / 2];
    out.push(...slabs(c.x + c.dx * a - c.dz * b, c.z + c.dz * a + c.dx * b, c.dx, c.dz, (a1 - a0) / 2, (b1 - b0) / 2, c.y + y0, c.y + y1, step));
  };
  put(-long, -wide, long, wide, -0.14, 0);
  put(-long, -wide, long, wide, high, high + 0.12);
  put(-long, wide - 0.07, long, wide, 0, wall);
  for (const k of [-1, 1]) {
    put(Math.min(k * long, k * (long - 0.07)), -wide, Math.max(k * long, k * (long - 0.07)), wide, 0, wall);
    put(Math.min(k * long, k * door), -wide, Math.max(k * long, k * door), -wide + 0.07, 0, wall);
    put(Math.min(k * long, k * (long - 0.52)), -wide, Math.max(k * long, k * (long - 0.52)), wide, 0, 0.45);
  }
  const stands = STANDS[home];
  if (stands) put(-stands[0], wide - 0.07 - stands[1], stands[0], wide - 0.07, 0, stands[2]);
  if (shut) put(-door, -wide, door, -wide + 0.07, 0, 0.86);
  return out;
}
/** Somewhere near the line at all. */
const near = (x: number, z: number, r: number): boolean => { const [px, pz] = [x - WEST.x, z - WEST.z]; return Math.abs(px * WAY[1] - pz * WAY[0]) < r && px * WAY[0] + pz * WAY[1] > -r - 6 && px * WAY[0] + pz * WAY[1] < LONG + r + 6; };
const into = (c: Cab, x: number, z: number): [a: number, b: number] => [(x - c.x) * c.dx + (z - c.z) * c.dz, (z - c.z) * c.dx - (x - c.x) * c.dz];

export function cabsBy(time: number, x: number, y: number, z: number): Box[] {
  if (!near(x, z, 9)) return [];
  const out: Box[] = [];
  for (let i = 0; i < CABINS; i++) {
    const c = cabAt(i, time);
    if (Math.abs(c.x - x) < 7 && Math.abs(c.z - z) < 7 && Math.abs(c.y - y) < 8) out.push(...cabBoxes(c, homeOf(i)));
  }
  return out;
}
/** The cabin that somebody stands in or on. */
export function cabOf(time: number, x: number, y: number, z: number): number | null {
  if (!near(x, z, GAUGE + 2)) return null;
  for (let i = 0; i < CABINS; i++) {
    const c = cabAt(i, time), up = y - c.y;
    if (up < -0.1 || up > CABIN.high + 1.6) continue;
    const [a, b] = into(c, x, z);
    if (Math.abs(a) < CABIN.long + 0.12 && Math.abs(b) < CABIN.wide + 0.12) return i;
  }
  return null;
}
/** How far a place in a cabin goes between two moments. */
export function cabMoves(i: number, from: number, to: number, x: number, z: number): [number, number, number] {
  const [p, q] = [cabAt(i, from), cabAt(i, to)], [a, b] = into(p, x, z);
  return [q.x + q.dx * a - q.dz * b - x, q.y - p.y, q.z + q.dz * a + q.dx * b - z];
}
/** Two on the benches who look at each other, or one of them stands at the window instead. `yaw` counts from where the cabin looks, to the right. */
export const cabSeats = (i: number): Omit<Seat, 'train'>[] => {
  const car = ROPE + i, side = i % 2 ? 0.34 : -0.34, last: Omit<Seat, 'train'> = homeOf(i) !== 'plain' || i % 3 ? { car, u: CABIN.long - 0.34, v: side, yaw: Math.PI, how: 'sit' } : { car, u: 0.1, v: 0.66, yaw: Math.PI / 2, how: 'stand' };
  // A third place, for whoever has legs too long for a bench.
  return [{ car, u: 0.34 - CABIN.long, v: -side, yaw: 0, how: 'sit' }, last, { car, u: -0.32, v: homeOf(i) === 'plain' ? 0.62 : 0.05, yaw: Math.PI / 2 - 0.3, how: 'stand' }];
};
export function cabSeat({ car, u, v, yaw }: Seat, time: number): { x: number; y: number; z: number; yaw: number } {
  const c = cabAt(car - ROPE, time), [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  return { x: c.x + c.dx * u - c.dz * v, y: c.y, z: c.z + c.dz * u + c.dx * v, yaw: Math.atan2(c.dz * sin - c.dx * cos, -c.dz * cos - c.dx * sin) };
}
/** What one hears: a hum while it runs, and a clatter as it goes over the wheels of a mast. */
export const cabsNear = (time: number, x: number, y: number, z: number): { id: number; x: number; y: number; z: number; speed: number; cradle: boolean; kind: 'rope'; warns: boolean }[] => near(x, z, 60) ? Array.from({ length: CABINS }, (_, i) => ({ i, c: cabAt(i, time) })).filter(({ c }) => Math.hypot(c.x - x, c.y - y, c.z - z) < 45)
  .map(({ i, c }) => ({ id: ROPE + i, x: c.x, y: c.y + HANG, z: c.z, speed: c.speed, cradle: false, kind: 'rope' as const, warns: MASTS.some(({ s }) => Math.abs(c.s - s) < 2.2) })) : [];
