/**
 * Elevators. Nobody rides in one: you press the button and stand at the doors of another floor. Its doors slide open as you walk up to
 * them, which shows that they work, and looking at them is what calls it. Anybody who flies can use one without landing first.
 */
import { cos, sin } from './math.ts';
import { PLAYER } from './mind.ts';
import type { LiftDef, LiftFront } from './types.ts';
import { eyesOf, tell, type World } from './world.ts';

/** An elevator that waits for you: the doors in front of you, where it goes, and which doors open there. */
export interface Call { lift: LiftDef; front: LiftFront; name: string; to: LiftFront }

/** How close one has to stand, and how far in front of the doors one comes out. */
const NEAR = 2.7;
export const OUT = 1.15;
const RAD = Math.PI / 180;

/** Which way a front looks. */
export const facing = (turn: number): readonly [x: number, z: number] => [sin(turn * RAD), cos(turn * RAD)];

/** The elevator the player looks at within reach, or null. */
export function liftAhead(w: World): Call | null {
  const p = w.player;
  if (!w.place.lifts || p.gone || w.powers.ride || w.race.run || w.aboard || w.hoist) return null;
  const [ex, ey, ez] = eyesOf(w);
  const [dx, dz] = [-sin(p.yaw), -cos(p.yaw)];
  let best: Call | null = null, least = 0.55;
  for (const lift of w.place.lifts) lift.stops.forEach(({ fronts }, i) => {
    for (const front of fronts) {
      const [ox, oz] = [front.x - ex, front.z - ez];
      if (Math.abs(ox) > 4 || Math.abs(oz) > 4 || ey < front.y + 0.2 || ey > front.y + front.high + 0.9) continue;
      const [nx, nz] = facing(front.turn);
      // How far out from the wall, and how far to the side of its middle.
      const [out, off] = [-(ox * nx + oz * nz), Math.abs(ox * nz - oz * nx)];
      if (out < 0.05 || out > NEAR || off > front.wide / 2 + 0.45) continue;
      const straight = -(dx * nx + dz * nz) - off * 0.1;
      if (straight <= least) continue;
      least = straight;
      const next = lift.stops[(i + 1) % lift.stops.length];
      best = { lift, front, name: next.name, to: next.fronts[0] };
    }
  });
  return best;
}

/** Once a tick: doors open to whoever walks up to them, and a press takes them along. */
export function stepLifts(w: World): void {
  const was = w.lift?.front;
  w.lift = liftAhead(w);
  if (w.lift && w.lift.front !== was) tell(w, 'ding', 1, w.lift.front.x, w.lift.front.y + 2, w.lift.front.z);
}

/** Takes the player where the elevator ahead goes. Says whether it did. */
export function takeLift(w: World): boolean {
  const call = liftAhead(w);
  if (!call) return false;
  const { to } = call, p = w.player;
  const [nx, nz] = facing(to.turn);
  w.space.move(to.x, to.z);
  // Closer to the doors where something stands in front of them.
  const ways = [OUT, 0.9, 0.7].map((out) => {
    const [x, z] = [to.x + nx * out, to.z + nz * out];
    return [x, w.space.floor(x, to.y + 0.4, z, p.r), z] as const;
  });
  const [x, y, z] = ways.find(([a, b, c]) => Math.abs(b - to.y) < 0.4 && w.space.fits(a, b + 0.01, c, p.r, p.h)) ?? ways[0];
  Object.assign(p, { x, y: Number.isFinite(y) ? y : to.y, z, vx: 0, vy: 0, vz: 0, flying: false, climb: null, wall: null, dash: 0, drop: false, grounded: true, offGround: 0, yaw: to.turn * RAD + Math.PI });
  // Out of the doors, with your back to them.
  tell(w, 'lift', p.yaw, x, p.y, z, PLAYER, 5);
  w.lift = null;
  w.arrived = { front: to, until: w.tick + 80 };
  return true;
}

