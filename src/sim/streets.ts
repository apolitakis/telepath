import { length } from './math.ts';
import { PLAYER } from './mind.ts';
import { fling } from './lucid.ts';
import type { Person } from './people.ts';
import { DT } from './player.ts';
import type { Spot } from './paths.ts';
import type { Box } from './types.ts';
import { tell, type World } from './world.ts';

/**
 * Streets with cars and lights. Where a car is follows from the streets' own clock, which stops at red for everybody as long as the police are after you.
 * People on foot wait at the curb for the walk signal. Cars don't wait for whoever runs.
 */

/** Where somebody on foot goes next: to their place at the curb, where they wait, or over the street. */
export interface Step { to: Spot; /** They stand there until the lights change, and look this way. */ waits: boolean; yaw: number; /** Meters a second. */ pace: number }
export interface Streets {
  comes(time: number, x: number, y: number, z: number): readonly Box[];
  /** The number of the car whose roof somebody stands on. */
  on(time: number, x: number, y: number, z: number): number | null;
  moved(car: number, from: number, to: number): { dx: number; dz: number };
  hits(time: number, x: number, y: number, z: number): { vx: number; vz: number } | null;
  /** What the lights ask of somebody who wants to go from one place to another, and nothing away from a street. */
  step(time: number, id: number, x: number, z: number, to: Spot): Step | null;
  /** All cars stand, and nobody on foot has begun to cross. */
  rests(time: number): boolean;
}
export interface Traffic { /** Seconds on the streets' own clock. */ time: number; /** The police hold all lights at red. */ held: boolean; /** The car you stand on. */ on: number | null }
export const newTraffic = (time: number): Traffic => ({ time, held: false, on: null });

/** Somebody on their way comes to a street. False if nothing there asks them to wait, and they go on as they were. */
export function crosses(w: World, p: Person, to: Spot, walk: (to: Spot, pace: number, close: number) => boolean, face: (yaw: number) => void): boolean {
  const at = p.y < 1 && Math.abs(p.y - to.y) < 1 ? w.place.streets?.step(w.street.time, p.id, p.x, p.z, to) : null;
  if (!at) return false;
  // Straight there, since a way around something at the curb would lead them over the road.
  if (!p.way || p.way.length !== 1 || length(p.way[0].x - at.to.x, p.way[0].z - at.to.z) > 0.01) Object.assign(p, { way: [{ ...at.to }], wayTo: { ...at.to }, wayAge: 0, stuck: 0 });
  // Where others stand already, near it will do.
  const full = at.waits && p.stuck > 24 && length(at.to.x - p.x, at.to.z - p.z) < 3;
  if (full) [p.vx, p.vz] = [p.vx * 0.8, p.vz * 0.8];
  if ((full || walk(at.to, at.pace, 0.3)) && at.waits) face(at.yaw);
  return true;
}

/** Cars drive on and take along whoever stands on them. Whoever stands in front of one gets out of its way in the air. */
export function stepStreets(w: World): void {
  const { streets } = w.place, { street, player: p } = w;
  const before = street.time;
  if (!streets) return void Object.assign(street, { time: before + DT, held: false, on: null });
  street.held = w.alarm.level > 0 && w.alarm.vehicles.some((v) => v.phase !== 'wreck');
  if (!street.held || !streets.rests(before)) street.time += DT;
  const now = street.time;
  const was = street.on;
  street.on = w.aboard || p.flying || (!p.grounded && was === null) ? null : streets.on(before, p.x, p.y, p.z);
  const taken = street.on ?? was;
  if (taken !== null) {
    const { dx, dz } = streets.moved(taken, before, now);
    // Whoever jumps off keeps its speed.
    if (street.on === null) [p.vx, p.vz] = [p.vx + dx / DT, p.vz + dz / DT];
    else [p.x, p.z] = [p.x + dx, p.z + dz];
  }
  if (now === before) return;
  for (const o of w.people) {
    if (o.down || o.aboard || o.borne || o.rides || Math.abs(o.x - p.x) > 90 || Math.abs(o.z - p.z) > 90) continue;
    const hit = streets.hits(now, o.x, o.y, o.z);
    if (!hit) continue;
    fling(w, o, hit.vx * 0.8, 2.4, hit.vz * 0.8);
    tell(w, 'bump', length(hit.vx, hit.vz) / 14, o.x, o.y + 1, o.z, o.id);
  }
  if (street.on !== null || p.gone || w.tick - p.hurtAt < 40) return;
  const hit = streets.hits(now, p.x, p.y, p.z);
  if (!hit) return;
  const speed = length(hit.vx, hit.vz);
  w.hurtPlayer(speed * 3, PLAYER, hit.vx / speed, hit.vz / speed, 'car');
  Object.assign(p, { vx: hit.vx * 1.1, vy: 4.5, vz: hit.vz * 1.1, grounded: false });
  tell(w, 'bump', speed / 14, p.x, p.y + 1, p.z, PLAYER);
}
