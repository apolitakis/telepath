import { climberAt, climbers, climbs, WALLS } from './climbers.ts';
import { mile } from './mile/plan.ts';
import { isSite, LOAD, OVER, siteOf, type Crane, type Site } from './mile/sites.ts';
import { RIDING } from './rail.ts';
import { cabMoves, cabOf, cabsBy, cabsNear, cabSeat, cabSeats, cabAt, CABINS, ROPE } from './ropeway.ts';
import { box, type Box } from './shape.ts';
import { ON_A_WALL, type Hoists, type Riding, type Seat } from '../sim/riders.ts';

/**
 * The cranes on the building sites. Each lifts one thing from the yard to the top floor and back, since nobody can decide where it goes. Where its arm
 * and its load are follows from the time alone. Both carry whoever stands on them, so a load is the slowest and finest way up in the city.
 */
export interface Hook {
  /** Which way the arm points, in radians: 0 is +x, a quarter turn is +z. */
  angle: number;
  /** How far out the trolley is, and where the floor of the load is. */
  far: number; x: number; y: number; z: number;
}
/** Seconds: how long a load lies still, how long the arm turns, and how long it goes down to the top floor. */
const STILL = 15, TURN = 17, DOWN = 9, SPEED = 3.3;

let all: readonly Site[] | null = null;
export const sites = (): readonly Site[] => (all ??= mile().open.filter(({ seed }) => isSite(seed)).map(siteOf));

/** Something on its way from 0 to 1 that starts and stops gently, for a long way and for a short one. */
const ease = (p: number): number => p * p * p * (p * (p * 6 - 15) + 10);
/** The same with an even speed between. */
function glide(t: number, long: number): number {
  const ramp = Math.min(3, long / 2), full = long - ramp, k = Math.max(0, Math.min(long, t));
  if (k < ramp) return (k * k) / (2 * ramp * full);
  return k > long - ramp ? 1 - ((long - k) * (long - k)) / (2 * ramp * full) : (k - ramp / 2) / full;
}
const lifts = (c: Crane): number => 3 + (c.to.y + OVER - c.from.y) / SPEED;
/** Seconds of one round. */
export const roundOf = (c: Crane): number => 2 * (STILL + lifts(c) + TURN + DOWN);

/** How far it is on its way: how high above each end, how far around, and how hard it turns. */
export function hookAt(c: Crane, time: number): Hook {
  const lift = lifts(c), round = roundOf(c), high = c.to.y + OVER;
  let t = (time + (c.seed % 97)) % round, y: number, p = 0;
  const back = t > round / 2;
  // The way down is the way up, backward.
  if (back) t = round - t + STILL;
  if (t < STILL) y = c.from.y;
  else if ((t -= STILL) < lift) y = c.from.y + (high - c.from.y) * glide(t, lift);
  else if ((t -= lift) < TURN) [y, p] = [high, t / TURN];
  else [y, p] = [high - OVER * glide(t - TURN, DOWN), 1];
  const k = ease(p), way = c.to.angle - c.from.angle, angle = c.from.angle + way * k, far = c.from.far + (c.to.far - c.from.far) * k;
  // The load hangs behind while the arm gathers speed, and swings ahead as it stops.
  const hard = (way * (60 * p - 180 * p * p + 120 * p * p * p)) / (TURN * TURN), lag = (-hard * far * (c.y - y - LOAD.sling)) / 9.8;
  return { angle, far, y, x: c.x + Math.cos(angle) * far - Math.sin(angle) * lag, z: c.z + Math.sin(angle) * far + Math.cos(angle) * lag };
}

/** The arm: how high it is, half of its width, where it begins in front and ends behind. */
export const BOOM = { high: 1.3, half: 0.55, back: 9.4 } as const;
/** The cabin: along the arm, aside, and its floor below the arm. */
export const CAB = { u: 0.55, v: 2.15, down: 2.45, long: 0.95, half: 0.68, high: 2.3 } as const;
/** From a crane's own space, x along the arm, into the world. */
const around = (c: Crane, angle: number, u: number, v: number): [x: number, z: number] => [c.x + u * Math.cos(angle) - v * Math.sin(angle), c.z + u * Math.sin(angle) + v * Math.cos(angle)];
const turned = (s: Site): boolean => s.turn % 180 !== 0;

/** What hangs on the hook of each: a file, half of how deep and how wide it is, how high, and how far its own middle is off. It looks at whoever rides along. */
interface Cargo { file: string; w: number; d: number; h: number; off?: number; size?: number; /** Its back was made for a wall, so a board stands behind it. */ board?: boolean }
export const CARGO: Readonly<Record<number, Cargo>> = {
  2483: { file: 'vending', w: 0.4, d: 0.5, h: 1.85, off: -0.375, board: true }, 2502: { file: 'tree', w: 0.5, d: 0.5, h: 1.2, size: 0.72 }, 1525: { file: 'photobooth1', w: 0.75, d: 0.95, h: 2.1, board: true },
  2587: { file: 'fishtank', w: 0.3, d: 0.76, h: 1.53, off: -0.28, board: true }, 2259: { file: 'shrine', w: 0.47, d: 0.56, h: 1.71, board: true }, 2620: { file: 'arcade1', w: 0.4, d: 0.39, h: 1.72, board: true }, 1602: { file: 'oldtree', w: 0.5, d: 0.5, h: 1.2, size: 0.6 },
};
export const CARGO_AT = -1.15;

/** What of a load is solid: its floor, a rail on each long side, and what it carries. Both ends are open. */
function loadBoxes(s: Site, h: Hook): Box[] {
  const { w, d, rail } = LOAD, g = CARGO[s.seed], flip = s.turn === 90 || s.turn === 180 ? -1 : 1;
  const part = (u0: number, y0: number, v0: number, u1: number, y1: number, v1: number): Box => {
    // A quarter turn lays what runs along x along z.
    const [a, b, e, f] = turned(s) ? [v0, u0 * flip, v1, u1 * flip] : [u0 * flip, v0, u1 * flip, v1];
    return box(h.x + Math.min(a, e), h.y + y0, h.z + Math.min(b, f), h.x + Math.max(a, e), h.y + y1, h.z + Math.max(b, f), 'metal', { hidden: true });
  };
  return [part(-w, -0.2, -d, w, 0, d), part(-w, 0, -d, w, rail, -d + 0.06), part(-w, 0, d - 0.06, w, rail, d), part(CARGO_AT - g.w, 0, -g.d, CARGO_AT + g.w, g.h, g.d)];
}
/** The arm as a row of upright blocks near somebody, and the cabin under it. */
function armBoxes(c: Crane, angle: number, x: number, z: number): Box[] {
  const out: Box[] = [], on = (x - c.x) * Math.cos(angle) + (z - c.z) * Math.sin(angle);
  for (let u = Math.max(-BOOM.back, Math.round(on / 0.7) * 0.7 - 7); u < Math.min(c.long, on + 7); u += 0.7) {
    const [a, b] = around(c, angle, u, 0), r = BOOM.half;
    out.push(box(a - r, c.y, b - r, a + r, c.y + BOOM.high, b + r, 'metal', { hidden: true, clear: true }));
  }
  const [a, b] = around(c, angle, CAB.u, CAB.v);
  out.push(box(a - 0.75, c.y - CAB.down, b - 0.75, a + 0.75, c.y - CAB.down + CAB.high, b + 0.75, 'metal', { hidden: true, clear: true }));
  return out;
}

/** From here on, a hoist's number means a crane: even ones its load, odd ones its arm. */
export const CRANES = 1000;
const craneOf = (i: number): { s: Site; arm: boolean } => ({ s: sites()[(i - CRANES) >> 1], arm: (i - CRANES) % 2 === 1 });

/** Whether somebody isn't in the middle of a box. */
const apart = (b: Box, x: number, y: number, z: number): boolean => !(x > b.x0 - 0.22 && x < b.x1 + 0.22 && z > b.z0 - 0.22 && z < b.z1 + 0.22 && y < b.y1 - 0.14 && y + 1.75 > b.y0);

/** Everything that lifts people: what hangs on walls, the cranes, and the cabins of the ropeway. */
export const HOISTS: Hoists = {
  comes: (time, x, y, z) => [...WALLS.comes(time, x, y, z), ...cabsBy(time, x, y, z).filter((b) => apart(b, x, y, z)), ...sites().flatMap((s) => {
    const c = s.crane;
    if (Math.abs(c.x - x) > c.long + 8 || Math.abs(c.z - z) > c.long + 8) return [];
    const h = hookAt(c, time), load = Math.abs(h.x - x) < 8 && Math.abs(h.z - z) < 8 && Math.abs(h.y - y) < 8 ? loadBoxes(s, h) : [];
    // Nobody under it or in its way gets walled in.
    return [...load, ...(Math.abs(c.y - y) < 9 ? armBoxes(c, h.angle, x, z) : [])].filter((b) => apart(b, x, y, z));
  })],
  on(time, x, y, z) {
    const wall = WALLS.on(time, x, y, z);
    if (wall !== null) return wall;
    const cab = cabOf(time, x, y, z);
    if (cab !== null) return ROPE + cab;
    const all = sites();
    for (let i = 0; i < all.length; i++) {
      const s = all[i], c = s.crane;
      if (Math.abs(c.x - x) > c.long + 2 || Math.abs(c.z - z) > c.long + 2) continue;
      const h = hookAt(c, time), [w, d] = turned(s) ? [LOAD.d, LOAD.w] : [LOAD.w, LOAD.d], up = y - h.y;
      if (Math.abs(x - h.x) < w + 0.15 && Math.abs(z - h.z) < d + 0.15 && up > -0.3 && up < 3.6) return CRANES + i * 2;
      const [cos, sin] = [Math.cos(h.angle), Math.sin(h.angle)], u = (x - c.x) * cos + (z - c.z) * sin, v = (z - c.z) * cos - (x - c.x) * sin, over = y - c.y - BOOM.high;
      if (over > -0.3 && over < 2 && u > -BOOM.back - 0.5 && u < c.long + 0.5 && Math.abs(v) < BOOM.half + 0.4) return CRANES + i * 2 + 1;
    }
    return null;
  },
  moved(i, from, to, x, z) {
    if (i < CRANES) return WALLS.moved(i, from, to, x, z);
    if (i >= ROPE) return cabMoves(i - ROPE, from, to, x, z);
    const { s, arm } = craneOf(i), [a, b] = [hookAt(s.crane, from), hookAt(s.crane, to)];
    if (!arm) return [b.x - a.x, b.y - a.y, b.z - a.z];
    const t = b.angle - a.angle, [cos, sin] = [Math.cos(t), Math.sin(t)], [u, v] = [x - s.crane.x, z - s.crane.z];
    return [u * cos - v * sin - u, 0, u * sin + v * cos - v];
  },
  seats: (i) => (i < CRANES ? WALLS.seats(i) : i >= ROPE ? cabSeats(i - ROPE).map((s): Seat => ({ ...s, train: ON_A_WALL })) : [{ u: CAB.u, v: CAB.v, yaw: 0, how: 'sit' }, welderAt(craneOf(i).s)].map((s): Seat => ({ ...s, how: s.how as Seat['how'], train: ON_A_WALL, car: i }))),
  near(time, x, y, z, second) {
    const walls = WALLS.near(time, x, y, z, second);
    if (!second) return walls;
    const cabs = Array.from({ length: CABINS }, (_, i) => { const c = cabAt(i, time); return { i: ROPE + i, far: Math.hypot(c.x - x, c.y - y, c.z - z) }; });
    return [...walls, ...cabs, ...sites().map((s, i) => ({ i: CRANES + i * 2, far: Math.hypot(s.crane.x - x, Math.min(0, s.top - y), s.crane.z - z) * 0.8 }))].toSorted((a, b) => a.far - b.far).slice(0, 2);
  },
};

/** The column on the top floor that somebody welds at, near the edge toward the street. They stand beside it. */
export const weldOn = (s: Site): readonly [number, number] => s.columns.filter(([x]) => x * s.side < 0).toSorted((a, b) => b[1] - a[1] || b[0] * s.side - a[0] * s.side)[0];
const welderAt = (s: Site): Omit<Seat, 'train' | 'car'> => { const [x, z] = weldOn(s); return { u: x + s.side * 0.98, v: z, yaw: (s.side * Math.PI) / 2, how: 'wash' }; };
/** Whether the arc burns at a moment: a few seconds on, one or two off. src/render/sites.ts has the same. */
export const arcAt = ({ seed }: Site, time: number): boolean => { const t = time % 3600, k = seed % 97; return Math.sin(t * 0.9 + k) + 0.6 * Math.sin(t * 2.3 + k * 2) + 0.25 > 0; };

/** Everybody who is taken along: in the trains, on their platforms, on the walls and by the cranes. */
export const RIDERS: Riding = {
  ...RIDING,
  at(seat, time) {
    if (seat.train !== ON_A_WALL) return RIDING.at(seat, time);
    if (seat.car < CRANES) {
      const c = climbers()[seat.car], [x, z] = climberAt(c, seat.u, seat.v);
      return { x, y: climbs(c, time), z, yaw: c.turn + seat.yaw };
    }
    if (seat.car >= ROPE) return cabSeat(seat, time);
    const { s } = craneOf(seat.car), c = s.crane;
    if (seat.how !== 'sit') {
      const a = (s.turn * Math.PI) / 180;
      return { x: s.x + seat.u * Math.cos(a) + seat.v * Math.sin(a), y: s.top, z: s.z - seat.u * Math.sin(a) + seat.v * Math.cos(a), yaw: a + seat.yaw };
    }
    const { angle } = hookAt(c, time), [x, z] = around(c, angle, seat.u, seat.v);
    return { x, y: c.y - CAB.down + 0.06, z, yaw: Math.atan2(-Math.cos(angle), -Math.sin(angle)) };
  },
};

/** What one hears of them from a place: the winch where the load hangs, and the arc on the top floor. `warns` is the beeping near both ends of its way. */
export const cranesNear = (time: number, x: number, y: number, z: number): { id: number; x: number; y: number; z: number; speed: number; cradle: boolean; kind: 'winch' | 'arc' | 'rope'; warns: boolean }[] => [...cabsNear(time, x, y, z), ...sites().flatMap((s, i) => {
  const c = s.crane, out: ReturnType<typeof cranesNear> = [];
  if (Math.abs(c.x - x) > 75 || Math.abs(c.z - z) > 75) return out;
  const h = hookAt(c, time), [a, b] = [hookAt(c, time - 0.05), hookAt(c, time + 0.05)], speed = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 0.1, id = CRANES + i * 2;
  if (Math.abs(h.y - y) < 60) out.push({ id, x: h.x, y: h.y + 4, z: h.z, speed: b.y < a.y ? -speed : speed, cradle: false, kind: 'winch', warns: Math.abs(b.y - a.y) > 0.02 && (h.y < c.from.y + 9 || Math.abs(h.angle - c.to.angle) < 0.01) });
  const w = RIDERS.at(HOISTS.seats(id)[1], time);
  if (Math.abs(w.y - y) < 50 && arcAt(s, time)) out.push({ id: id + 1, x: w.x, y: w.y + 1.2, z: w.z, speed: 0, cradle: false, kind: 'arc', warns: false });
  return out;
})];
