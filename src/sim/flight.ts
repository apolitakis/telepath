import { weaker, type Grown } from './growth.ts';
import { CRASH } from './health.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { clamp, cos, length, length3, sin } from './math.ts';
import { DIPS, DT, type Gait, type MoveEvent, type Player } from './player.ts';
import { moveBody, type Space } from './solid.ts';

/**
 * Flying. You hang in the air as long as you are sure that you do, and `lift` is how sure: climbing and speed use it up,
 * hanging still uses less, and coming down costs nothing. Without any you fall, and standing somewhere brings it back.
 */

/** How far up and to the sides one can fly. Outside it there are houses without a way in. */
export interface Air {
  x0: number; z0: number; x1: number; z1: number;
  top: number;
}

/** Flat out like a plane, that is how everybody flies. Sprint only adds to it. How fast both are is in growth.ts: 19 and 34 at the plain level, 36 and 72 at the top. Sideways or backward there is no flying, only drifting. */
const DRIFT = 9;
/** As fast as Sprint is at the plain level. */
export const PLAIN_TOP = 34;
/**
 * From a hover you move gently, so that a tap lines you up with a ledge: you want no more speed than this much, and this many
 * times what you have. So it builds the longer you push, and it's the same however strong you are. Sprint is the strong push.
 */
const EASY = { start: 2.5, build: 1.35 }, HARD = { start: 15, build: 2.2 };
/** How fast you let go of your speed, and how much more of it below walking pace, so that you stop where you meant to. */
const COAST = 2.8, HALT = 4.6;
/** How hard you brake by leaning the other way. */
const BRAKE = 5.5;
/** Straight up or down, by button. */
const RISE = 9;
const FAST_RISE = 20;
const BURST = 15;
const BURST_REST = 40;
/**
 * Lift used a second: always, for every meter climbed, and for going fast. From the street that is a bit under 300 m up in
 * one go when you fly steeply and 200 by the button alone, so the tallest towers take one rest on a lower roof.
 */
const HANG = 0.03;
const CLIMB = 0.0014;
const SPEED = 0.03;
const BURST_COST = 0.05;
/** From here up there are only roofs, in meters. */
const ROOFS = 16;
/** How wide a thing overhead one still slides out from under, in meters. */
const SLIDE = 2.4;
/** And given back by standing. */
const REST = 1 / 3;
/** With less than this you take off without the help of your focus, slower, and your body pays. */
export const LEAST = 0.15;
/** Without focus your arms do it, and that is hard work. */
const LABOR = 2;
/** How much of the speed that a wall takes from you it gives back, the other way. */
const BOUNCE = 0.3;

/** A press in the air takes off, unless the ground is so close that the press was meant for the next jump. */
export function mayFly(space: Space, p: Player, gait: Gait, air: Air | undefined): boolean {
  if (!air || !gait.fly || p.grounded) return false;
  return p.vy >= 0 || space.floor(p.x, p.y + 0.12, p.z, p.r) < p.y + p.vy * DT * 7;
}

export function takeOff(p: Player, tell: (what: MoveEvent, how: number) => void): void {
  p.flying = true;
  p.strains = p.lift < LEAST;
  p.flown = 0;
  p.wantJump = p.dash = 0;
  p.running = false;
  // High enough to hang clear of everybody.
  p.vy = Math.max(p.vy, 7.5);
  tell('soar', 1);
}

/** Nobody leaves the city by air either. */
export function keepIn(p: Player, air: Air | undefined): void {
  if (!air) return;
  const [x, z] = [clamp(p.x, air.x0 + p.r, air.x1 - p.r), clamp(p.z, air.z0 + p.r, air.z1 - p.r)];
  // Some floors go on past the air, so walking is free. Only the back edge of a roof, where flying got you, holds you.
  if (p.grounded && (p.y < ROOFS || length(x - p.x, z - p.z) > 0.5)) return;
  if (x !== p.x) p.vx = 0;
  if (z !== p.z) p.vz = 0;
  p.x = x;
  p.z = z;
  // However fast, this tick ends inside too.
  p.vx = clamp(p.vx, (air.x0 + p.r - x) / DT, (air.x1 - p.r - x) / DT);
  p.vz = clamp(p.vz, (air.z0 + p.r - z) / DT, (air.z1 - p.r - z) / DT);
  // The air gets thin over the last few meters, so nobody hits their head on nothing.
  if (p.vy > 0) p.vy = Math.min(p.vy, Math.max(0, (air.top - p.y) * 2.5));
}

export function regain(p: Player, { refill }: Grown): void {
  if (p.grounded) p.lift = Math.min(1, p.lift + REST * refill * DT);
}

/** Whoever goes up under a ledge or a beam swings out around its nearest edge, with some room to spare. Under a real ceiling nothing happens. */
function around(space: Space, p: Player): void {
  const w = p.r + 0.35;
  for (const b of space.around(p.x - w, p.z - w, p.x + w, p.z + w)) {
    const over = b.y0 - p.y - p.h;
    if (over < -0.05 || over > 0.1 + p.vy * 0.12 || b.x0 >= p.x + w || b.x1 <= p.x - w || b.z0 >= p.z + w || b.z1 <= p.z - w) continue;
    const ways = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]] as const;
    let best: (typeof ways)[number] | null = null;
    for (const way of ways) {
      const far = way[0] + w;
      if (far > SLIDE || (best && way[0] >= best[0])) continue;
      if (space.fits(p.x + way[1] * far, p.y, p.z + way[2] * far, p.r, p.h)) best = way;
    }
    if (!best) continue;
    if (best[1] !== 0) p.vx = best[1] * 5;
    else p.vz = best[2] * 5;
  }
}

/** One tick in the air. `mx` and `my` are where the stick leans, right and ahead. */
export function fly(space: Space, p: Player, input: InputFrame, mx: number, my: number, gait: Gait, air: Air, tell: (what: MoveEvent, how: number) => void): void {
  p.flown++;
  const held = (b: number): number => ((input.buttons & b) !== 0 ? 1 : 0);
  const [s, c, flat, rise] = [sin(p.yaw), cos(p.yaw), cos(p.pitch), sin(p.pitch)];
  const up = held(BUTTON.jump) - held(BUTTON.crouch);
  const moves = length(mx, my);
  const grown = p.strains ? weaker(gait.grown) : gait.grown;
  const fast = gait.run && !p.strains && held(BUTTON.sprint) === 1 && moves + Math.abs(up) > 0.3;
  // You go where you look, and sideways stays level.
  const [dx, dy, dz] = [mx * c - my * s * flat, my * rise, -mx * s - my * c * flat];
  const ahead = moves > 0.01 ? Math.max(0, my / moves) : 0;
  p.running = fast && ahead > 0.3;
  // Down is faster than up.
  const top = (DRIFT + ((fast ? grown.fast : grown.cruise) * (1 + (dy < 0 ? -0.4 : -0.2) * dy) - DRIFT) * ahead) * gait.speed;
  let [wx, wy, wz] = [dx * top, dy * top + up * (fast ? FAST_RISE : RISE) * (1 - 0.6 * Math.abs(dy)), dz * top];
  // The button for down sets you on the ground and doesn't drop you there.
  if (up < 0 && !fast) wy = Math.max(wy, -2 - 2 * Math.max(0, p.y - space.floor(p.x, p.y + 0.12, p.z, p.r)));
  const [speed, wish, push] = [length3(p.vx, p.vy, p.vz), length3(wx, wy, wz), fast ? HARD : EASY];
  const eased = Math.min(1, (push.start + push.build * speed) / Math.max(wish, 0.01));
  [wx, wy, wz] = [wx * eased, wy * eased, wz * eased];

  if (p.pressed & BUTTON.dash && p.dashRest === 0) {
    const l = length3(dx, dy, dz);
    const [bx, by, bz] = l > 0.1 ? [dx / l, dy / l, dz / l] : up !== 0 ? [0, up, 0] : [-s * flat, rise, -c * flat];
    p.vx += bx * BURST;
    p.vy += by * BURST;
    p.vz += bz * BURST;
    p.dashRest = BURST_REST;
    p.lift -= BURST_COST / gait.grown.store;
    tell('dash', 1);
  }

  // Fast flight has weight: it swings around behind your eyes instead of turning with them.
  const quick = clamp((length(p.vx, p.vz) - 6) / 10, 0, 1);
  // Past the plain top speed it grips the air better, or no street would be wide enough for a turn.
  const grip = clamp((length(p.vx, p.vz) - PLAIN_TOP) / PLAIN_TOP, 0, 1);
  const back = wx * p.vx + wy * p.vy + wz * p.vz < -0.5 * wish * eased * speed;
  const k = (moves + Math.abs(up) > 0.1 ? (back ? BRAKE : 4 - 1.1 * quick + 1.1 * grip) : COAST + HALT * clamp(1 - speed / 14, 0, 1)) * DT;
  p.vx += (wx - p.vx) * k;
  p.vz += (wz - p.vz) * k;
  p.vy += (wy - p.vy) * k * 1.2;

  // Close to the ground: at speed you skim over it, and left alone you come down.
  // Over water it's the surface that you skim.
  const level = gait.waters?.level ?? 0, wet = gait.waters !== undefined && p.y < level + 3 && gait.waters.at(p.x, p.z) !== null;
  const floor = space.floor(p.x, p.y + 0.12, p.z, p.r), under = p.y - (wet ? Math.max(floor, level) : floor);
  const pace = length(p.vx, p.vz);
  const landing = up < 0 || (pace < 5 && dy <= 0.1 && up === 0);
  if (under < 1.4 && p.flown > 20) {
    const skims = (0.5 - under) * 9;
    // Too steep to skim over it.
    const steep = gait.frail && !landing && skims - p.vy > CRASH;
    // Water takes even a dive, so there you go on down.
    if (steep && !wet) {
      p.blow = { what: 'crash', speed: skims - p.vy, x: 0, z: 0 };
      p.vy = (skims - p.vy) * BOUNCE;
    } else if (!landing && !steep) p.vy = Math.max(p.vy, skims);
    else if (landing && up === 0) p.vy = Math.min(p.vy, -1.6);
  }
  keepIn(p, air);

  if (p.vy > 1) around(space, p);
  const [ox, oz, pushes] = [p.x, p.z, length(dx, dz)];
  const [vx, vy, vz] = [p.vx, p.vy, p.vz];
  const falls = moveBody(space, p, DT);
  if (wet && p.flown > 20 && vy <= 0 && p.y < level - DIPS) {
    Object.assign(p, { flying: false, running: false, offGround: 0, airDash: true, swims: true, vx: vx * 0.25, vy: 0, vz: vz * 0.25 });
    tell('splash', Math.max(3, -vy, length(vx, vz) * 0.5));
    return;
  }
  let low = false;
  // Flying against something no higher than your chest lifts you over it.
  if (pushes > 0.4 && up >= 0 && length(p.x - ox, p.z - oz) < pushes * top * DT * 0.5) {
    const [x, z] = [p.x + (dx / pushes) * 0.5, p.z + (dz / pushes) * 0.5];
    const edge = space.floor(x, p.y + 1.45, z, p.r) - p.y;
    if (edge > 0.05 && edge <= 1.45 && space.fits(x, p.y + edge + 0.05, z, p.r, p.h)) {
      p.vy = Math.max(p.vy, 5);
      low = true;
    }
  }
  if (p.grounded && landing) {
    p.flying = p.running = false;
    p.offGround = 0;
    p.airDash = true;
    tell('land', Math.max(3, falls));
    return;
  }
  // What a wall takes from you is what hurts, so along it you only scrape.
  const [kx, ky, kz] = [vx - p.vx, low ? 0 : vy - p.vy, vz - p.vz];
  const lost = length3(kx, ky, kz);
  if (gait.frail && !low && lost > CRASH) {
    p.blow = { what: 'crash', speed: lost, x: kx / lost, z: kz / lost };
    p.vx -= kx * BOUNCE;
    p.vy -= ky * BOUNCE;
    p.vz -= kz * BOUNCE;
  }
  p.grounded = false;
  p.offGround = 99;
  p.lift -= (p.vy < -2 ? 0 : HANG + Math.max(0, p.vy) * CLIMB + (fast ? SPEED : 0)) * DT / gait.grown.store;
  if (p.lift > 0) return;
  if (p.strains) {
    p.owes -= p.lift * LABOR;
    p.lift = 0;
    return;
  }
  p.lift = 0;
  p.flying = p.running = false;
  tell('sink', 1);
}
