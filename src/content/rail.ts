import { box, stairs, type Box, type Extra, type Skin } from './shape.ts';
import type { Riding, Seat } from '../sim/riders.ts';

/**
 * The Loop Line: one track on steel legs, all the way around the crossing over the four wide streets at 130 meters, with a station in the north and one
 * in the south. Two trains go round it, and where each one is follows from the time alone, as with the cars in traffic.ts. So the picture and the
 * rules agree, and a train carries whoever stands in it or on its roof. No plan of the city knows about it but for `railTakes`.
 */

/** How far its straights are from the middle, and how wide its corners turn. Wider, and it would cut through the houses inside them. */
export const RING = 130, BEND = 30;
/** The height of a train's floor and of the platforms, of the top of the rails, and of the underside of what carries them. */
export const FLOOR = 8.5, RAILS = FLOOR - 0.97, UNDER = FLOOR - 2.05;
const SIDE = (RING - BEND) * 2, ARC = (BEND * Math.PI) / 2;
export const LOOP = (SIDE + ARC) * 4;

/** A car, half as long as it is, half as wide, and how high it is inside. Two make a train. */
export const CAR = { long: 8.5, wide: 1.4, high: 2.4 } as const;
/** The middles of both cars, seen from the middle of the train. Less than nothing is ahead. */
const CARS = [-8.8, 8.8] as const;
/** Where the doors are in a car, and half their width. */
export const DOORS = [-5.2, 0, 5.2] as const, DOOR = 0.7;
/** The middles of its benches, and half their length. */
const SEATS = [[-7.2, 0.95], [-2.6, 1.87], [2.6, 1.87], [7.2, 0.95]] as const;

// --- The clock ---

/** Meters a second, and how many seconds it takes to get there. */
const FAST = 11, GAIN = 10;
/** Seconds at a station. */
export const WAIT = 19;
const HALF_WAY = LOOP / 2;
/** Seconds from one station to the next, with the wait. */
export const LEG = WAIT + GAIN * 2 + (HALF_WAY - FAST * GAIN) / FAST;
export const TRAINS = [0, 1] as const;

/** Meters after so many seconds of speeding up. It begins and ends gently. */
const gained = (t: number): number => { const u = Math.max(0, Math.min(1, t / GAIN)); return FAST * GAIN * (u ** 3 - u ** 4 / 2); };

/** Where a train is in its round: how far its middle has come, how fast it is, and how far its doors stand open. Both trains wait at the same time, each at one station. */
export function trainAt(train: number, time: number): { s: number; speed: number; open: number; /** Seconds since it stopped, or until it does as less than nothing. */ since: number; station: number } {
  const round = LEG * 2, t = (((time + train * LEG) % round) + round) % round;
  const station = t < LEG ? 0 : 1, r = t - station * LEG, go = r - WAIT, left = LEG - r;
  const u = (k: number): number => { const v = Math.max(0, Math.min(1, k / GAIN)); return v * v * (3 - 2 * v); };
  const far = go <= 0 ? 0 : left < GAIN ? HALF_WAY - gained(left) : gained(go) + Math.max(0, go - GAIN) * FAST;
  const open = Math.max(0, Math.min(1, (r - 1.2) / 1.1, (WAIT - 2.6 - r) / 1.1));
  return { s: station * HALF_WAY + far, speed: go <= 0 ? 0 : FAST * Math.min(u(go), u(left)), open, since: r < WAIT ? r : -left, station };
}

/** A place on the track, from the middle of the north station on, clockwise as seen from above. */
export function trackAt(s: number): { x: number; z: number; yaw: number } {
  const part = SIDE + ARC, on = (((s + SIDE / 2) % LOOP) + LOOP) % LOOP, side = Math.floor(on / part), a = on - side * part;
  // Worked out for the north side, where it goes east, and then turned.
  const turn = Math.max(0, (a - SIDE) / BEND);
  const x = Math.min(a, SIDE) - SIDE / 2 + Math.sin(turn) * BEND, z = -RING + (1 - Math.cos(turn)) * BEND;
  const [c, d] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side];
  return { x: x * c - z * d, z: x * d + z * c, yaw: Math.PI / 2 - turn - (side * Math.PI) / 2 };
}

/** How hard it turns there, 0 on a straight and 1 in a corner. */
const bendAt = (s: number): number => { const a = ((((s + SIDE / 2) % LOOP) + LOOP) % LOOP) % (SIDE + ARC); return a > SIDE ? Math.min(1, (a - SIDE) / 8, (SIDE + ARC - a) / 8) : 0; };

export interface CarPose { x: number; z: number; /** How far it is turned, in radians: its own x points back along the train, its own z to the platforms. */ turn: number }
/** One car of a train whose middle has come so far. It hangs between its two bogies. */
export function carAt(s: number, car: number): CarPose {
  const a = trackAt(s - CARS[car] + 6), b = trackAt(s - CARS[car] - 6);
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, turn: Math.atan2(a.z - b.z, b.x - a.x) };
}
const out = ({ x, z, turn }: CarPose, u: number, v: number): [number, number] => [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)];
const into = ({ x, z, turn }: CarPose, px: number, pz: number): [number, number] => [(px - x) * Math.cos(turn) - (pz - z) * Math.sin(turn), (px - x) * Math.sin(turn) + (pz - z) * Math.cos(turn)];

/** An upright box that stands at an angle. */
function askew(corners: readonly (readonly [number, number])[], y0: number, y1: number, skin: Skin, extra: Extra = {}): Box {
  const [xs, zs] = [corners.map(([x]) => x), corners.map(([, z]) => z)];
  return box(Math.min(...xs), y0, Math.min(...zs), Math.max(...xs), y1, Math.max(...zs), skin, { ...extra, plan: corners.flat() });
}

/** What of a car is in the way, in its own space: from x, height, z to x, height, z. The cab is at the end that looks away from the other car. */
function partsOf(car: number, open: number): [number, number, number, number, number, number][] {
  const { long: l, wide: w, high: h } = CAR, t = 0.1, cab = car === 0 ? -1 : 1;
  const list: [number, number, number, number, number, number][] = [
    [-l, -0.9, -w, l, 0, w], [-l, h, -w, l, h + 0.22, w], [-l, 0, -w, l, h, -w + t],
    ...DOORS.map((d): [number, number, number, number, number, number] => [d - DOOR, 2.05, w - t, d + DOOR, h, w]),
    ...[-l, ...DOORS.map((d) => d + DOOR)].map((a, i): [number, number, number, number, number, number] => [a, 0, w - t, i < 3 ? DOORS[i] - DOOR : l, h, w]),
    ...SEATS.flatMap(([x, half]) => [-1, 1].map((s): [number, number, number, number, number, number] => [x - half, 0, s < 0 ? -w + t : w - 0.6, x + half, 0.42, s < 0 ? -w + 0.6 : w - t])),
  ];
  const end = (s: number, z0: number, z1: number, y0: number): void => void list.push([s < 0 ? -l : l - t, y0, z0, s < 0 ? -l + t : l, h, z1]);
  end(cab, -w + t, w - t, 0);
  end(-cab, -w + t, -0.5, 0);
  end(-cab, 0.5, w - t, 0);
  end(-cab, -0.5, 0.5, 2);
  // Over to the other car: a plate to walk on, between two walls of rubber.
  const [g0, g1] = -cab > 0 ? [l, l + 0.3] : [-l - 0.3, -l];
  list.push([g0, -0.3, -0.7, g1, 0, 0.7], [g0, 0, -1.3, g1, 2.1, -0.5], [g0, 0, 0.5, g1, 2.1, 1.3], [g0, 2, -0.7, g1, 2.2, 0.7]);
  if (open < 0.6) for (const d of DOORS) list.push([d - DOOR, 0, w - t, d + DOOR, 2.05, w]);
  return list;
}

/** The trains near a place, as boxes. */
export function railComes(time: number, x: number, y: number, z: number): Box[] {
  if (y > FLOOR + 30 || Math.abs(Math.max(Math.abs(x), Math.abs(z)) - RING) > 40) return [];
  return TRAINS.flatMap((train) => {
    const { s, open } = trainAt(train, time);
    return CARS.flatMap((_, car) => {
      const at = carAt(s, car);
      if (Math.abs(at.x - x) > 24 || Math.abs(at.z - z) > 24) return [];
      return partsOf(car, open).map(([x0, y0, z0, x1, y1, z1]) => askew([out(at, x0, z0), out(at, x1, z0), out(at, x1, z1), out(at, x0, z1)], FLOOR + y0, FLOOR + y1, 'metal', { hidden: true }));
    });
  });
}

/** Which car somebody is in, or stands on. */
export function aboard(time: number, x: number, y: number, z: number, stands: boolean): { train: number; car: number } | null {
  const up = y - FLOOR;
  if (up < -0.3 || up > CAR.high + 1.2 || (up > CAR.high && !stands)) return null;
  for (const train of TRAINS) for (const car of [0, 1]) {
    const [u, v] = into(carAt(trainAt(train, time).s, car), x, z);
    if (Math.abs(u) <= CAR.long + 0.3 && Math.abs(v) <= CAR.wide + (up > CAR.high ? 0.1 : -0.02)) return { train, car };
  }
  return null;
}
/** Where that car takes a place between two moments, and how far it turns it. */
export function carried({ train, car }: { train: number; car: number }, from: number, to: number, x: number, z: number): { x: number; z: number; turn: number } {
  const [a, b] = [carAt(trainAt(train, from).s, car), carAt(trainAt(train, to).s, car)];
  const [nx, nz] = out(b, ...into(a, x, z));
  const turn = b.turn - a.turn;
  return { x: nx, z: nz, turn: turn - Math.round(turn / (Math.PI * 2)) * Math.PI * 2 };
}

/** A train that is about to run somebody over. */
export function struck(time: number, x: number, y: number, z: number): { vx: number; vz: number } | null {
  if (y < RAILS - 0.5 || y > FLOOR + 1.6) return null;
  for (const train of TRAINS) {
    const { s, speed } = trainAt(train, time);
    if (speed < 2) continue;
    const at = carAt(s, 0), [u, v] = into(at, x, z);
    if (u < -CAR.long + 0.2 && u > -CAR.long - 0.8 && Math.abs(v) < CAR.wide + 0.3) {
      // Forward, and off the track to the side they stand on.
      const aside = v < 0 ? -7 : 7;
      return { vx: -Math.cos(at.turn) * speed + Math.sin(at.turn) * aside, vz: Math.sin(at.turn) * speed + Math.cos(at.turn) * aside };
    }
  }
  return null;
}

/** What one hears of the trains from a place: the nearest point of each. */
export function trainsNear(time: number, x: number, z: number, inside: { train: number } | null): { id: number; x: number; y: number; z: number; speed: number; bend: number; since: number; wait: number; inside: boolean }[] {
  if (Math.max(Math.abs(x), Math.abs(z)) > RING + 260) return [];
  return TRAINS.map((train) => {
    const { s, speed, since } = trainAt(train, time), [a, b] = [carAt(s, 0), carAt(s, 1)];
    const near = Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b;
    return { id: train, x: near.x, y: FLOOR, z: near.z, speed, bend: bendAt(s), since, wait: WAIT, inside: inside?.train === train };
  });
}

// --- What stands still ---

/** One side of the ring, from its middle: `a` along the way the trains go, `o` outward from the track. */
type On = (a: number, o: number) => [x: number, z: number];
export const ON: readonly On[] = [(a, o) => [a, -RING - o], (a, o) => [RING + o, a], (a, o) => [-a, RING + o], (a, o) => [-RING - o, -a]];
/** The stations, each with its side of the ring and how far everything in it is turned from the north one. */
export const STATIONS = [{ name: 'North Station', kanji: '北駅', side: 0, turn: 0 }, { name: 'South Station', kanji: '南駅', side: 2, turn: 180 }] as const;
/** Half a platform, and its edges. */
export const PLATFORM = { half: 18, near: 1.52, far: 4.6 } as const;
/** The landing at both ends of it, and the stairs down to the sidewalk: how far along, and how far out. */
export const LANDING = { from: 18, to: 22, far: 9.8 } as const, STEPS = { to: 39, near: 7.95, far: 9.8 } as const;
/** The roof over it. */
export const CANOPY = { near: 1.1, far: 5, y: FLOOR + 3.05 } as const;
/** Where its posts stand, along it. */
export const POSTS = [-15, -9, -3, 3, 9, 15] as const;

/** Legs: the two feet of each, and the place on the track between them that it carries. Under the corners there is one foot. */
export interface Leg { feet: readonly (readonly [x: number, z: number])[]; at: readonly [x: number, z: number] }
const FOOT = 7.55;
export const LEGS: readonly Leg[] = ON.flatMap((on, i): Leg[] => [
  ...[-90, -71, -52, -33, -14, 14, 33, 52, 71, 90].map((a) => ({ feet: [on(a, -FOOT), on(a, FOOT)], at: on(a, 0) })),
  ...[-1, 1].map((s) => ({ feet: [on(s * 111.5, -FOOT), on(s * 111.5, FOOT)], at: on(s * 111.5, -2.3) })),
  { feet: [ON[i](RING - 8.8, -8.8)], at: ON[i](RING - 8.8, -8.8) },
]);

const square = ([x0, z0]: readonly [number, number], [x1, z1]: readonly [number, number], y0: number, y1: number, skin: Skin, extra: Extra = {}): Box =>
  box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), skin, extra);

/** Everything of it that one can stand on or bump into. */
export function railBoxes(): Box[] {
  const list: Box[] = [];
  const own: Extra = { hidden: true }, thin: Extra = { hidden: true, clear: true };
  ON.forEach((on, i) => {
    const station = STATIONS.find((s) => s.side === i), end = RING - BEND;
    list.push(square(on(-end, -2.2), on(end, 2.2), UNDER, RAILS - 0.16, 'metal', own), square(on(-end, -2.2), on(end, -1.95), RAILS - 0.16, FLOOR - 0.5, 'metal', own));
    if (!station) list.push(square(on(-end, 1.95), on(end, 2.2), RAILS - 0.16, FLOOR - 0.5, 'metal', own));
    else for (const s of [-1, 1]) list.push(square(on(s * LANDING.to, 1.95), on(s * end, 2.2), RAILS - 0.16, FLOOR - 0.5, 'metal', own));
    // The corner after it, in ten straight pieces.
    const mid = on(end, -BEND), first = on(end, 0), a0 = Math.atan2(first[1] - mid[1], first[0] - mid[0]);
    const rim = (r: number, k: number): [number, number] => [mid[0] + Math.cos(a0 + (k * Math.PI) / 20) * r, mid[1] + Math.sin(a0 + (k * Math.PI) / 20) * r];
    for (let k = 0; k < 10; k++) for (const [r0, r1, y0, y1] of [[BEND - 2.2, BEND + 2.2, UNDER, RAILS - 0.16], [BEND - 2.2, BEND - 1.95, RAILS - 0.16, FLOOR - 0.5], [BEND + 1.95, BEND + 2.2, RAILS - 0.16, FLOOR - 0.5]]) {
      list.push(askew([rim(r0, k), rim(r1, k), rim(r1, k + 1), rim(r0, k + 1)], y0, y1, 'metal', own));
    }
    if (!station) return;
    const { half, near, far } = PLATFORM, high = FLOOR + 1.1;
    list.push(square(on(-LANDING.to, near), on(LANDING.to, far), FLOOR - 0.35, FLOOR, 'paving', own), square(on(-half + 1, CANOPY.near), on(half - 1, CANOPY.far), CANOPY.y, CANOPY.y + 0.16, 'metal', own));
    list.push(square(on(-half, far), on(half, far + 0.08), FLOOR, FLOOR + 1.05, 'metal', thin));
    for (const a of POSTS) list.push(square(on(a - 0.11, far - 0.3), on(a + 0.11, far - 0.08), FLOOR, CANOPY.y, 'metal', own));
    for (const s of [-1, 1]) {
      const { to } = LANDING;
      list.push(square(on(s * half, far), on(s * to, LANDING.far), FLOOR - 0.35, FLOOR, 'paving', own));
      // Rails around the landing, open toward the stairs.
      list.push(square(on(s * to, near), on(s * (to + 0.06), STEPS.near), FLOOR, high, 'metal', thin), square(on(s * half, far + 0.08), on(s * (half - 0.06), LANDING.far), FLOOR, high, 'metal', thin), square(on(s * half, LANDING.far), on(s * to, LANDING.far + 0.06), FLOOR, high, 'metal', thin));
      const [p, q] = [on(s * to, STEPS.near), on(s * STEPS.to, STEPS.far)];
      const up = q[0] > p[0] ? '-x' : '+x';
      list.push(...stairs(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), 0, FLOOR, up, 'metal').map((b) => ({ ...b, hidden: true })));
      for (let k = 0; k < 17; k++) for (const o of [STEPS.near - 0.06, STEPS.far]) {
        const y = FLOOR * (1 - (k + 1) / 17);
        list.push(square(on(s * (to + k), o), on(s * (to + k + 1), o + 0.06), y, y + FLOOR / 17 + 1, 'metal', thin));
      }
    }
  });
  for (const { feet, at } of LEGS) {
    for (const [x, z] of feet) list.push(box(x - 0.26, 0, z - 0.26, x + 0.26, UNDER - 0.7, z + 0.26, 'metal', own));
    const all = feet.length > 1 ? feet : [[at[0] - 1.6, at[1] - 1.6], [at[0] + 1.6, at[1] + 1.6]];
    const [xs, zs] = [all.map(([x]) => x), all.map(([, z]) => z)];
    list.push(box(Math.min(...xs) - 0.3, UNDER - 0.7, Math.min(...zs) - 0.3, Math.max(...xs) + 0.3, UNDER, Math.max(...zs) + 0.3, 'metal', own));
  }
  return list;
}

/** Whether a thing on a sidewalk, so wide from its middle, would stand in a leg or under the stairs. */
export function railTakes(x: number, z: number, r: number): boolean {
  if (Math.abs(Math.max(Math.abs(x), Math.abs(z)) - RING) > 14) return false;
  if (LEGS.some(({ feet }) => feet.some(([a, b]) => Math.abs(a - x) < 0.3 + r && Math.abs(b - z) < 0.3 + r))) return true;
  return STATIONS.some(({ side }) => {
    const s = side === 0 ? 1 : -1, a = Math.abs(x), o = -z * s - RING;
    return a > LANDING.from - r && a < STEPS.to + 1.2 + r && o > STEPS.near - 0.1 - r && o < STEPS.far + 0.1 + r;
  });
}
/** Whether a car could come down there without flying through the track. */
export const railOver = (x: number, z: number): boolean => Math.abs(Math.max(Math.abs(x), Math.abs(z)) - RING) < 7.5;

/** What stands on a platform: which thing, how far along and out, how high over its floor, and its turn. */
export const ON_PLATFORM: readonly (readonly [file: string, a: number, o: number, y: number, turn: number])[] = [
  ['bench', -12, 4.1, 0, 0], ['bench', 6, 4.1, 0, 0], ['bench', 12.2, 4.1, 0, 0], ['vending', -6.6, 4.5, 0, 0], ['vending', -5.5, 4.5, 0, 0], ['canbin', -4.3, 4.5, 0, 0],
  ['nextboard', -10.5, 2.9, 2.25, 90], ['nextboard', 10.5, 2.9, 2.25, 90], ['umbrellarack', 2, 4.1, 0, 0], ['newsboxes', 16.4, 4.15, 0, 0], ['ashcans', -16.6, 4.1, 0, 0],
];
/** The lamps that hang under a station, over the street. */
export const railLamps = (): { x: number; z: number; turn: number; color: number }[] => STATIONS.flatMap(({ side, turn }) => [-17, -6, 6, 17].map((a) => {
  const [x, z] = ON[side](a, 1.31);
  return { x, z, turn: turn + 180, color: 0xdbe8ff };
}));

// --- Who rides ---

const BACK = Math.PI, AHEAD = Math.PI / 2;
/** Eight seats in a row under each window, four at the ends of a car, straps before them, and room at the doors that stay shut. */
const IN_A_CAR: readonly Omit<Seat, 'train' | 'car'>[] = [-7.2, -2.6, 2.6, 7.2].flatMap((x) => [-1, 1].flatMap((side) => [
  ...[0, 1, 2, 3, 4, 5, 6, 7].slice(0, Math.abs(x) > 5 ? 4 : 8).flatMap((k): Omit<Seat, 'train' | 'car'>[] => {
    const at = { u: x - (Math.abs(x) > 5 ? 0.69 : 1.61) + k * 0.46, v: side * 1.08, yaw: side > 0 ? 0 : BACK };
    return [{ ...at, how: 'sit' }, { ...at, how: k % 3 ? 'sit' : 'doze' }];
  }),
  ...(Math.abs(x) > 5 ? [-0.3] : [-1, 0.2, 1.3]).map((k): Omit<Seat, 'train' | 'car'> => ({ u: x + k, v: side * 0.36, yaw: side > 0 ? BACK : 0, how: 'strap' })),
]));
const AT_DOORS: readonly Omit<Seat, 'train' | 'car'>[] = DOORS.flatMap((d) => [{ u: d - 0.35, v: -1.02, yaw: 0.35, how: 'stand' }, { u: d + 0.4, v: -0.98, yaw: AHEAD, how: 'stand' }] as const);
const IN_A_TRAIN = [0, 1].flatMap((car) => [...IN_A_CAR, ...AT_DOORS].map((s) => ({ ...s, car })));
/** On a platform `u` goes along it and `v` outward, and 0 looks at the track. */
const WAITING: readonly Omit<Seat, 'train' | 'car'>[] = [
  ...ON_PLATFORM.filter(([file]) => file === 'bench').flatMap(([, a, o]) => [-0.6, 0, 0.6].map((k): Omit<Seat, 'train' | 'car'> => ({ u: a + k, v: o, yaw: 0, how: 'sit' }))),
  ...[-14, -9.2, -3.1, -1.6, 3.4, 8.6, 14.5].map((u, i): Omit<Seat, 'train' | 'car'> => ({ u, v: 2.3 + (i % 3) * 0.35, yaw: [0, 0.5, -0.4, 0.15][i % 4], how: 'stand' })),
];
const far = (a: { x: number; z: number }, x: number, z: number): number => Math.hypot(a.x - x, a.z - z);

/** Where people sit and stand in the trains and on the platforms. */
export const RIDING: Riding = {
  seats: (train, station) => (train < 0 ? WAITING.map((s) => ({ ...s, train, car: station })) : IN_A_TRAIN.map((s) => ({ ...s, train }))),
  // Every fourth one wears a coat down to the shins, which stands out like a board from somebody who sits: `CAST` in src/render/real.ts.
  sits: (id) => id % 4 !== 0,
  at({ train, car, u, v, yaw }, time) {
    if (train >= 0) {
      const pose = carAt(trainAt(train, time).s, car), [x, z] = out(pose, u, v);
      return { x, y: FLOOR, z, yaw: pose.turn + yaw };
    }
    const { side, turn } = STATIONS[car], [x, z] = ON[side](u, v);
    return { x, y: FLOOR, z, yaw: BACK - (turn * Math.PI) / 180 + yaw };
  },
  near(time, x, z) {
    const trains = TRAINS.map((t) => far(trackAt(trainAt(t, time).s), x, z)), stops = STATIONS.map(({ side }) => { const [sx, sz] = ON[side](0, 3); return far({ x: sx, z: sz }, x, z); });
    const train = trains[0] <= trains[1] ? 0 : 1, station = stops[0] <= stops[1] ? 0 : 1;
    return { train, far: trains[train], others: trains[1 - train], station, away: stops[station] };
  },
  from(time, { train, car }, x, z, yaw) {
    const pose = carAt(trainAt(train, time).s, car), [u, v] = into(pose, x, z);
    return { train, car, u, v, yaw: yaw - pose.turn, how: 'stand' };
  },
};
