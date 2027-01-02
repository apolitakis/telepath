import { ROAD, SIGNALS } from './district.ts';
import { HALF, mile, type Street } from './mile/plan.ts';
import type { Streets } from '../sim/streets.ts';
import type { Spot } from '../sim/paths.ts';
import { KINDS_OF_FLYER, landedBoxes, someCoat, type FlyerId, type Pose } from './traffic.ts';

/**
 * Cars that drive, and the lights they stop for. Every block of a wide street has a small group of cars at its line. At green they go on to the next
 * line, all of them within one turn of the lights, so where a car is follows from the time alone, as with everything else that moves in the city. Once
 * in each turn all cars stand, and whoever is on foot has the street.
 */

/** Seconds of one turn of the lights. First the cars that go north and south, then those that go east and west, and then everybody on foot. */
export const TURN = 60;
const NS = 0, EW = 20, GREEN = 15, AMBER = 2.5;
export const WALK = { from: 45.5, to: 58.5, /** From here on it blinks, and nobody begins to cross. */ hurry: 49 } as const;

const within = (time: number): number => ((time % TURN) + TURN) % TURN;
export type Light = 'green' | 'amber' | 'red';
/** What the lights say to cars that go that way. */
export function lightAt(way: 'ns' | 'ew', time: number): Light {
  const t = within(time) - (way === 'ns' ? NS : EW);
  return t >= 0 && t < GREEN ? 'green' : t >= GREEN && t < GREEN + AMBER ? 'amber' : 'red';
}
/** And to people: whether they may begin to cross, and how long it lasts or takes until then. */
export function walkAt(time: number): { go: boolean; blinks: boolean; left: number } {
  const t = within(time), go = t >= WALK.from && t < WALK.hurry;
  return { go, blinks: t >= WALK.hurry && t < WALK.to, left: go ? WALK.to - t : t < WALK.from ? WALK.from - t : WALK.from + TURN - t };
}

// --- The cars ---

/** How fast, how hard they pull away and brake, and how long each waits for the one before it. */
const FAST = 13.9, PULL = 2.6, BRAKE = 3, LATE = 1.1;
/** Meters between two cars at a light, and how high they float. */
const GAP = 1.7;
export const LOW = 0.3;
/** From the middle of the street to the middle of a lane, by half the width of the road. */
const laneOf = (road: number): number => (road > 6 ? 2.3 : 1.65);
/** Who drives there, and how often. Trucks and buses need the wide ones. */
const WHO: readonly (readonly [FlyerId, number])[] = [['hailer', 0.3], ['swan', 0.3], ['wedge', 0.15], ['barge', 0.09], ['mule', 0.09], ['tram', 0.07]];

interface Drive { way: 'ns' | 'ew'; /** 1 if it goes to larger numbers. */ dir: 1 | -1; off: number; /** Where it begins, every line at which it may have to stop, and where it ends. */ lines: readonly number[] }
export interface Driver { drive: Drive; kind: FlyerId; coat: number; /** Which group it is in, its place in it, and how far its middle is behind the line. */ group: number; place: number; back: number; turn: number }

const chance = (n: number): number => { const k = Math.sin(n * 91.7 + 4.1) * 43758.5453; return k - Math.floor(k); };
const long = (kind: FlyerId): [back: number, front: number] => { const { body, cabin } = KINDS_OF_FLYER[kind]; return [-Math.min(body[2], cabin[2]), Math.max(body[3], cabin[3])]; };

/** Whether two streets have lights where they meet: one of them has cars, and the other is no lane. */
export const lit = (a: Street, b: Street): boolean => Math.max(a.road, b.road) > 5 && Math.min(a.road, b.road) > 4.5;

/** On the crossing's own street people dig. Cars that go north there drive around it. */
const DUG = { off: -2.3, from: 28, to: 43, back: 54, end: 69, by: 2.3 } as const;
const ease = (k: number): number => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
const around = (along: number): number => DUG.by * (ease((along - DUG.from) / (DUG.to - DUG.from)) - ease((along - DUG.back) / (DUG.end - DUG.back)));

let known: readonly Driver[] | null = null;
/** Every car that drives in the square mile. */
export function drivers(): readonly Driver[] {
  if (known) return known;
  const { ns, ew } = mile(), out: Driver[] = [];
  let n = 0;
  for (const [way, own, across] of [['ns', ns, ew], ['ew', ew, ns]] as const) for (const s of own) {
    if (s.road < 5) continue;
    for (const side of [-1, 1] as const) {
      // They keep left.
      const dir = way === 'ns' ? side : (-side as 1 | -1), stops = across.filter((c) => lit(s, c)).map((c) => c.at - dir * (c.line + 1.5)).toSorted((a, b) => (a - b) * dir);
      const drive: Drive = { way, dir, off: s.at + side * laneOf(s.road), lines: [stops[0] - dir * 110, ...stops, stops.at(-1)! + dir * 92] };
      for (let group = 0; group < stops.length + 1; group++) {
        const many = Math.floor(chance(++n) * 4.4);
        let back = 0;
        for (let place = 0; place < many; place++) {
          let k = chance(++n), kind: FlyerId = 'swan';
          for (const [id, share] of WHO) { if (k < share) { kind = id; break; } k -= share; }
          // The wide ones don't fit into a narrow street, nor past the roadworks.
          if ((s.road < 6 || drive.off === DUG.off) && (kind === 'tram' || kind === 'mule' || kind === 'barge')) kind = 'hailer';
          const [tail, front] = long(kind);
          out.push({ drive, kind, coat: someCoat(kind, chance(++n)), group, place, back: back + front, turn: way === 'ns' ? (dir > 0 ? 0 : 180) : dir > 0 ? 90 : -90 });
          back += front + tail + GAP;
        }
      }
    }
  }
  return (known = out);
}

/** How far a car has come after so many seconds on its way to a line `far` meters on, and how fast it is. */
function gone(t: number, far: number): [way: number, speed: number, push: number] {
  if (t <= 0) return [0, 0, 0];
  const top = Math.min(FAST, Math.sqrt((2 * far * PULL * BRAKE) / (PULL + BRAKE))), up = top / PULL, down = top / BRAKE;
  const even = (far - (top * up) / 2 - (top * down) / 2) / top;
  if (t < up) return [(PULL * t * t) / 2, PULL * t, 1];
  if (t < up + even) return [(top * up) / 2 + top * (t - up), top, 0];
  const left = up + even + down - t;
  return left > 0 ? [far - (BRAKE * left * left) / 2, BRAKE * left, -1] : [far, 0, 0];
}

export interface Driven { /** How far it turns from its lane, in radians. */ swerve: number; x: number; z: number; speed: number; /** 1 pulling away, -1 braking, 0 otherwise. */ push: number; /** How much of it there is: cars come and go where the square mile ends. */ size: number }
/** Where one of them is. */
export function driverAt({ drive: { way, dir, off, lines }, group, place, back }: Driver, time: number): Driven {
  const since = time - (way === 'ns' ? NS : EW), round = Math.floor(since / TURN), hops = lines.length - 1;
  const hop = (((group + round) % hops) + hops) % hops, from = lines[hop], to = lines[hop + 1];
  const [far, speed, push] = gone(since - round * TURN - 0.5 - place * LATE, Math.abs(to - from));
  const along = from + dir * (far - back), ends = Math.min(Math.abs(along - lines[0]) - 24, Math.abs(along - lines[hops]) - 24, 24) / 24;
  const size = (along - lines[0]) * dir < 24 || (lines[hops] - along) * dir < 24 ? 0 : Math.max(0, Math.min(1, ends));
  if (way === 'ew') return { x: along, z: off, speed, push, size, swerve: 0 };
  const dug = off === DUG.off && along > DUG.from && along < DUG.end, aside = dug ? around(along) : 0;
  return { x: off + aside, z: along, speed, push, size, swerve: dug ? Math.atan((around(along + 0.5) - around(along - 0.5))) : 0 };
}
/** The same for whoever draws them. */
export function driverPose(d: Driver, time: number, out: Pose): Pose {
  const { x, z, speed, push, size, swerve } = driverAt(d, time), k = d.place + d.group * 1.7 + d.back;
  const bob = Math.sin(time * 1.6 + k) * 0.018;
  return Object.assign(out, { x, y: ROAD + LOW + bob, z, yaw: (d.turn * Math.PI) / 180 + swerve, pitch: -push * Math.min(1, speed / 3) * 0.022, roll: Math.sin(time * 1.1 + k) * 0.006, legs: 0, /** Over 1, it brakes. */ lit: push < 0 || speed === 0 ? 1.5 : 1, up: LOW + bob, size });
}

/** One lane after another, each with its cars, and the numbers they go by. */
let lanes: { way: 'ns' | 'ew'; off: number; from: number; to: number }[] | null = null;
function lanesOf(): NonNullable<typeof lanes> {
  if (lanes) return lanes;
  lanes = [];
  drivers().forEach(({ drive }, i) => {
    const last = lanes!.at(-1);
    if (last && last.way === drive.way && last.off === drive.off) last.to = i + 1;
    else lanes!.push({ way: drive.way, off: drive.off, from: i, to: i + 1 });
  });
  return lanes;
}
/** The cars within `far` meters of a place. */
function near(time: number, x: number, z: number, far: number): { d: Driver; i: number; at: Driven }[] {
  const out: { d: Driver; i: number; at: Driven }[] = [], all = drivers();
  for (const { way, off, from, to } of lanesOf()) {
    if (Math.abs(off - (way === 'ns' ? x : z)) > far + 3) continue;
    for (let i = from; i < to; i++) {
      const at = driverAt(all[i], time);
      if (at.size === 1 && Math.abs(at.x - x) < far && Math.abs(at.z - z) < far) out.push({ d: all[i], i, at });
    }
  }
  return out;
}

const sides = ({ kind, drive }: Driver): { half: number; back: number; front: number; top: number } => { const [back, front] = long(kind), { body, cabin } = KINDS_OF_FLYER[kind]; return { half: body[0], ...(drive.dir > 0 ? { back, front } : { back: front, front: back }), top: Math.max(body[1], cabin[1]) }; };
const WIDE = 0.3;
const comes: Streets['comes'] = (time, x, y, z) => (y > 12 ? [] : near(time, x, z, 16).flatMap(({ d, at }) => {
  const boxes = landedBoxes(d.kind, [at.x, ROAD + LOW, at.z], d.turn);
  // Whoever is in one already isn't walled in.
  return boxes.some((b) => x > b.x0 - 0.35 && x < b.x1 + 0.35 && z > b.z0 - 0.35 && z < b.z1 + 0.35 && y < b.y1 - 0.12 && y + 1.75 > b.y0) ? [] : boxes;
}));

const on: Streets['on'] = (time, x, y, z) => {
  if (y > ROAD + 4 || y < ROAD + LOW + 0.5) return null;
  for (const { d, i, at } of near(time, x, z, 8)) {
    const { half, back, front, top } = sides(d), [a, o] = d.drive.way === 'ns' ? [z - at.z, x - at.x] : [x - at.x, z - at.z];
    if (Math.abs(o) < half + WIDE && a > -back - WIDE && a < front + WIDE && y < ROAD + LOW + top + 0.4) return i;
  }
  return null;
};

const moved: Streets['moved'] = (i, from, to) => {
  const d = drivers()[i], [a, b] = [driverAt(d, from), driverAt(d, to)], [dx, dz] = [b.x - a.x, b.z - a.z];
  // At the end of its way a car begins again somewhere else, without you.
  return Math.abs(dx) + Math.abs(dz) > 3 ? { dx: 0, dz: 0 } : { dx, dz };
};

const hits: Streets['hits'] = (time, x, y, z) => {
  const t = within(time);
  if (y > ROAD + 1.3 || y < ROAD - 1 || t > WALK.from || !onRoad(x, z)) return null;
  for (const { d, at } of near(time, x, z, 8)) {
    if (at.speed < 2) continue;
    const { way, dir } = d.drive, { half } = sides(d), front = long(d.kind)[1], [a, o] = way === 'ns' ? [(z - at.z) * dir, x - at.x] : [(x - at.x) * dir, z - at.z];
    if (Math.abs(o) > half + WIDE || a < front - 1.2 || a > front + 0.45) continue;
    // On, and out of its way to the nearer side.
    const aside = (o < 0 ? -1 : 1) * at.speed * 0.35;
    return way === 'ns' ? { vx: aside, vz: dir * at.speed } : { vx: dir * at.speed, vz: aside };
  }
  return null;
};

/** What one hears of the cars from a place: those nearest by. One that comes at somebody in its lane sounds its horn. */
export function carsNear(time: number, x: number, y: number, z: number, most = 6): { id: number; x: number; y: number; z: number; speed: number; push: number; large: boolean; honks: boolean }[] {
  if (y > 45) return [];
  return near(time, x, z, 55).map(({ d, i, at }) => {
    const { way, dir } = d.drive, [a, o] = way === 'ns' ? [(z - at.z) * dir, x - at.x] : [(x - at.x) * dir, z - at.z];
    return { id: i, x: at.x, y: 0.7, z: at.z, speed: at.speed, push: at.push, large: d.kind === 'tram' || d.kind === 'mule' || d.kind === 'barge', honks: y < 1.5 && at.speed > 4 && a > 3 && a < 8 + at.speed * 1.6 && Math.abs(o) < 1.4 };
  }).toSorted((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, most);
}

let masts: readonly (readonly [number, number, number])[] | null = null;
/** The two speakers nearest to somebody that say when to cross, in the masts of the lights. */
export function speakersNear(x: number, z: number): { x: number; y: number; z: number }[] {
  masts ??= [...SIGNALS.map(([a, b]) => [a, 3, b] as const), ...mile().props.filter((p) => p.file === 'signal').map(({ at: [a, , b] }) => [a, 3, b] as const)];
  return masts.filter(([a, , b]) => Math.hypot(a - x, b - z) < 45).toSorted((a, b) => Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z)).slice(0, 2).map(([a, b, c]) => ({ x: a, y: b, z: c }));
}

// --- People on foot ---

/** The streets with cars, and all others that cross them. */
const wide = (list: readonly Street[]): Street[] => list.filter((s) => s.road > 5);
/** Whether a place is on a road where cars drive. */
export function onRoad(x: number, z: number): boolean {
  if (Math.abs(x) > HALF + 20 || Math.abs(z) > HALF + 20) return false;
  const { ns, ew } = mile();
  return ns.some((s) => s.road > 5 && Math.abs(x - s.at) < s.road + 0.3) || ew.some((s) => s.road > 5 && Math.abs(z - s.at) < s.road + 0.3);
}

/** People cross a little faster than they stroll, and run if it blinks. */
const PACE = 1.55, RUN = 2.6;
/** How each of them differs from the next: a number from 0 to 1. */
const own = (id: number, n: number): number => { const k = (id * 0.618034 + n * 0.381966 * (id % 7)) % 1; return k; };

const step: Streets['step'] = (time, id, x, z, to) => {
  const { ns, ew } = mile();
  if (Math.abs(x) > HALF + 20 || Math.abs(z) > HALF + 20) return null;
  const t = within(time) - own(id, 1) * 1.3, go = t >= WALK.from && t < WALK.hurry, late = t >= WALK.hurry - 1 && t < TURN;
  const pace = late ? RUN : PACE;
  // From corner to corner over the crossing, where nothing drives while people walk.
  const [a, b] = [ns.find((s) => s.at === 0)!, ew.find((s) => s.at === 0)!], [sx, sz] = [x < 0 ? -1 : 1, z < 0 ? -1 : 1];
  if (x * to.x < 0 && z * to.z < 0 && Math.max(Math.abs(x), Math.abs(to.x)) < a.line + 1 && Math.max(Math.abs(z), Math.abs(to.z)) < b.line + 1) {
    const on = Math.abs(x) < a.road - 1.3 || Math.abs(z) < b.road - 1.3;
    const at = (u: number, v: number): Spot => ({ x: u * (a.road + 1 + own(id, 2) * 2.4), y: 0, z: v * (b.road + 1 + own(id, 3) * 2.4) });
    return go || on ? { to: at(-sx, -sz), waits: false, yaw: 0, pace } : { to: at(sx, sz), waits: true, yaw: Math.atan2(x, z), pace: 1.3 };
  }
  for (const way of ['ns', 'ew'] as const) {
    const [list, others, p, q, p1, q1] = way === 'ns' ? [ns, ew, x, z, to.x, to.z] : [ew, ns, z, x, to.z, to.x];
    for (const s of wide(list)) {
      const [d, e] = [p - s.at, p1 - s.at], side = d < 0 ? -1 : 1;
      // Only for somebody near this street who wants to be on its other side, straight across.
      if (d * e >= 0 || Math.abs(d) > s.line + 1 || Math.abs(e) > s.line + 1 || Math.abs(q - q1) > 9) continue;
      const other = others.find((o) => Math.abs(q1 - o.at) < o.line + 1);
      // Side by side over the whole zebra, not in a row.
      const along = other ? q1 - Math.sign(q1 - other.at) * own(id, 2) * Math.max(0, other.line - other.road - 1.7) : q1;
      const at = (a: number): Spot => (way === 'ns' ? { x: s.at + a, y: 0, z: along } : { x: along, y: 0, z: s.at + a });
      // Whoever was pushed off the curb steps back.
      if (go || Math.abs(d) < s.road - (late ? 0 : 1.3)) return { to: at(-side * (s.road + 1.1)), waits: false, yaw: 0, pace };
      return { to: at(side * (s.road + 0.95 + own(id, 3) * 1.7)), waits: true, yaw: way === 'ns' ? (side * Math.PI) / 2 : side < 0 ? Math.PI : 0, pace: 1.3 };
    }
  }
  return null;
};

/** The streets of the square mile, for the rules. */
export const STREETS: Streets = { comes, on, moved, hits, step, rests: (time) => within(time) >= WALK.from - 0.3 && within(time) < WALK.from };
