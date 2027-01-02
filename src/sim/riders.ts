import { cos, length, sin } from './math.ts';
import { newPerson, type Kind, type Person } from './people.ts';
import { become, held, vanish } from './passers.ts';
import { DT } from './player.ts';
import type { Rng } from './rng.ts';
import type { World } from './world.ts';

/**
 * People in a train and on its platform. They sit, sleep or hold on to a strap, and it takes them along. So many of them are in whichever train is nearest
 * to you, and a few wait at a station near you. Whoever gets a reason to stand up does, and is somebody like anybody else from then on.
 */

/** A place to sit or stand: in a car, in the car's own space, or on a platform, where `train` is -1 and `car` is the station. */
export interface Seat {
  train: number;
  car: number;
  u: number;
  v: number;
  /** Radians, as the car sees it. */
  yaw: number;
  how: 'sit' | 'doze' | 'strap' | 'stand';
}
export interface Riding {
  /** All places of a train, or of a station. */
  seats(train: number, station: number): readonly Seat[];
  /** Whether somebody with this number can sit down in what they wear. */
  sits(id: number): boolean;
  /** Where such a place is at a moment. */
  at(seat: Seat, time: number): { x: number; y: number; z: number; yaw: number };
  /** The train and the station nearest to somebody, each with how far it is. */
  near(time: number, x: number, z: number): { train: number; far: number; others: number; station: number; away: number };
  /** The place where somebody stands in a car. */
  from(time: number, ride: { train: number; car: number }, x: number, z: number, yaw: number): Seat;
}
export interface Riders { from: number; many: number; /** How many of them wait on the platform. */ wait: number; train: number; station: number }

/** Meters up to which a train has people in it, and a station. */
const REACH = 230, NEAR = 110;
/** How much nearer the other train has to be before they change over. */
const CHANGE = 30;
const MOODS = ['calm', 'calm', 'longing', 'longing', 'grief', 'fear', 'anger'] as const;

/** They begin nowhere, and the first tick gives them their places. */
export function newRiders(kind: Kind, many: number, first: number): Person[] {
  return Array.from({ length: many }, (_, i) => Object.assign(newPerson(first + i, kind, { kind: kind.id, at: [0, -60, 0] }), { gone: true, down: true }));
}

/** Somebody new on a free place, out of reach of your feet. */
function seated(w: World, p: Person, seats: readonly Seat[], rng: Rng): void {
  const on = w.place.riding!, now = w.sky + w.tick * DT, fit = on.sits(p.id) ? seats : seats.filter(({ how }) => how === 'strap' || how === 'stand');
  for (let n = 0; n < 20; n++) {
    const seat = fit[rng.int(fit.length)], at = on.at(seat, now);
    if (length(at.x - w.player.x, at.z - w.player.z) < 1 || w.people.some((o) => o !== p && !o.gone && o.rides && o.rides.train === seat.train && o.rides.car === seat.car && length(o.rides.u - seat.u, o.rides.v - seat.v) < 0.45)) continue;
    const other = newPerson(p.id, p.kind, { kind: p.kind.id, at: [at.x, at.y, at.z], temper: { what: MOODS[rng.int(MOODS.length)], much: rng.range(0.4, 0.52) } });
    other.rides = seat;
    return become(w, p, other);
  }
  vanish(w, p);
}

/** Once a tick, after the trains have moved. */
export function stepRiders(w: World): void {
  const { riders, people, player } = w, on = w.place.riding;
  if (!riders || !on) return;
  const now = w.sky + w.tick * DT, { train, far, others, station, away } = on.near(now, player.x, player.z);
  const next = far > REACH ? -1 : riders.train < 0 || others - far > CHANGE ? train : riders.train, stop = away > NEAR ? -1 : station;
  const fill = (from: number, many: number, seats: readonly Seat[] | null): void => {
    for (let i = from; i < from + many; i++) if (!held(w, people[i])) if (seats) seated(w, people[i], seats, w.dice); else vanish(w, people[i]);
  };
  if (next !== riders.train) fill(riders.from + riders.wait, riders.many - riders.wait, next < 0 ? null : on.seats(next, -1));
  if (stop !== riders.station) fill(riders.from, riders.wait, stop < 0 ? null : on.seats(-1, stop));
  Object.assign(riders, { train: next, station: stop });
  for (const p of people) {
    if (p.gone || !p.rides) continue;
    const at = on.at(p.rides, now);
    if (!stays(p)) { stands(p, at); continue; }
    Object.assign(p, { x: at.x, y: at.y, z: at.z, yaw: at.yaw, vx: 0, vy: 0, vz: 0, grounded: true, post: at, low: p.rides.how === 'sit' || p.rides.how === 'doze' ? SAT : 0 });
  }
}
/** How far down somebody's head is who sits, as a part of how far it goes in cover. */
const SAT = 0.7;

/** Whether nothing makes them leave their place. */
export const stays = (p: Person): boolean => !p.down && !p.borne && !p.limp && !p.ridden && p.led === 0 && ['post', 'look', 'mourn'].includes(p.mind.wants.do);

/** They get up, which takes them one step away from the seat. */
function stands(p: Person, at: { x: number; y: number; z: number; yaw: number }): void {
  const step = p.rides!.how === 'sit' || p.rides!.how === 'doze' ? 0.62 : 0;
  Object.assign(p, { x: at.x - sin(at.yaw) * step, y: at.y + 0.02, z: at.z - cos(at.yaw) * step, low: 0, rides: null, way: null, route: [], post: { x: at.x, y: at.y, z: at.z, yaw: at.yaw } });
}

/** Whoever walks or lies in a car goes along with it. Once all is well again, they hold on to something where they are. */
export function takeOthers(w: World, before: number, now: number, move: (p: Person, dx: number, dz: number) => void): void {
  const { aboard, carried, riding } = w.place;
  if (!aboard || !carried || !riding || !w.riders) return;
  for (const p of w.people) {
    if (p.gone || p.rides || p.aboard || p.y < 7.5 || p.y > 14) continue;
    const on = aboard(before, p.x, p.y, p.z, p.grounded || p.limp !== null);
    if (!on) continue;
    const at = carried(on, before, now, p.x, p.z);
    move(p, at.x - p.x, at.z - p.z);
    p.yaw += at.turn;
    p.post = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
    p.route = [];
    if (!stays(p) || !p.grounded || p.daze > 0 || p.mind.wants.do !== 'post' || p.kind.gun) continue;
    const seat = riding.from(now, on, p.x, p.z, p.yaw);
    // The roof is nobody's place.
    if (p.y < riding.at(seat, now).y + 1) p.rides = seat;
  }
}
