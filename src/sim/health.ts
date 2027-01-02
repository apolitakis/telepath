/**
 * What hurts you, what brings you back, and how you go down.
 *
 *   falling   free from as high as two full leaps on top of each other, so a leap up onto a ledge and another off it cost
 *             nothing, and no fall takes everything. A dive with Crouch is a power, and your focus catches you
 *   crashing  only the speed that a wall takes from you counts, so a graze is free
 *   straining a power without focus works, weaker, and your body pays the rest (`strain` and `drain` in lucid.ts)
 *   resting   stand still and it comes back fast
 *
 * Nothing here counts in a race, in god mode, or where the powers are at their strongest to play around with.
 */
import type { Grown } from './growth.ts';
import { PLAIN_TOP } from './flight.ts';
import { dolls, goOut, lieAlong, stepLimp } from './limp.ts';
import { length, length3, sin, cos } from './math.ts';
import { PLAYER } from './mind.ts';
import { newPerson, type Kind, type Person } from './people.ts';
import { DT } from './player.ts';
import { leave, share } from './powers.ts';
import { racing } from './race.ts';
import { fighting } from './rival.ts';
import { tell, type World } from './world.ts';

/** What it was, for the last screen. */
export type Cause = 'hit' | 'shot' | 'fall' | 'crash' | 'strain' | 'train' | 'car' | 'blast' | 'drone' | 'mind';

/** Meters a second that a wall or the ground has to take from you in flight before it hurts. */
export const CRASH = 15;
/** What a whole ring of focus costs when your body pays for it. */
const STRAIN = 60;
/** Without a scratch or a strain for so many ticks, whoever stands still gets well fast, and everybody else slowly. */
const SOON = 75;
const LATER = 240;
const RESTED = 30;
const WALKED = 5;
/** Slower than this is standing still, in meters a second. */
const STILL = 0.8;
/** As far as anything can wear you down where nobody is knocked out. */
const MERCY = 30;
const GRAVITY = 19;

const heights = new WeakMap<Grown, number>();
/** How high a whole leap goes, in meters: the same steps as in player.ts, straight up. */
export function leapHeight(g: Grown): number {
  let high = heights.get(g);
  if (high !== undefined) return high;
  high = 0;
  let v = 6.7;
  for (let t = 0; v > 0; t++) {
    if (t >= 4 && t < Math.round(g.rise)) v += (g.leap - v) * 0.24;
    v -= GRAVITY * DT * (v < 3.5 ? 0.5 : 1);
    high += Math.max(0, v) * DT;
  }
  heights.set(g, high);
  return high;
}
/** From how high you can drop without a scratch. */
export const safeDrop = (g: Grown): number => 2 * leapHeight(g);
/** How high a fall was that ends this fast. */
export const dropOf = (speed: number): number => (speed * speed) / (2 * GRAVITY);

/** What a landing costs, in health out of 100. */
export function fallHurts(speed: number, g: Grown): number {
  const over = dropOf(speed) - safeDrop(g);
  return over <= 0 ? 0 : Math.min(60, 4 + over * 0.8);
}
/** And what running into something in flight costs: about 37 at full speed, however fast you have become. Only a dive costs more. */
export const crashHurts = (lost: number, g: Grown): number => (lost < CRASH ? 0 : Math.min(70, 5 + ((lost - CRASH) * 32) / (Math.max(PLAIN_TOP, g.fast) - CRASH)));

/** Whether anything can hurt you at all. */
export const endless = (w: World): boolean => w.god || w.place.strength === 'full';

export function hurtPlayer(w: World, much: number, by: number, dx: number, dz: number, cause: Cause = 'hit'): void {
  const p = w.player;
  if (p.gone) return;
  if (!endless(w)) p.health -= much;
  if (w.mercy) p.health = Math.max(p.health, MERCY);
  p.hurtAt = w.tick;
  p.hurtX = dx;
  p.hurtZ = dz;
  p.cause = cause;
  tell(w, 'hurt', much / 20, p.x, p.y + 1.2, p.z, by);
  // A wound to the empty body calls you home. The host's wounds don't.
  if (w.powers.ride && !endless(w) && by !== PLAYER && by !== w.powers.ride.who) leave(w, true);
  share(w, PLAYER, { hurt: much, daze: 18, dx, dz, by: PLAYER });
  if (p.health <= 0) goDown(w, by);
}

/** One tick: what the body ran into, what it pays for powers, and what comes back. */
export function stepHealth(w: World): void {
  const p = w.player;
  const { blow, owes } = p;
  p.blow = null;
  p.owes = 0;
  if (blow && !racing(w)) {
    const { speed } = blow;
    const hurt = blow.what === 'fall' ? fallHurts(speed, w.growth.now) : crashHurts(speed, w.growth.now);
    if (blow.what === 'crash' && hurt > 0) tell(w, 'crash', speed, p.x, p.y + 1, p.z, PLAYER, 14);
    if (hurt > 0) {
      p.fell = blow.what === 'fall' ? dropOf(speed) : speed;
      hurtPlayer(w, hurt, PLAYER, blow.x, blow.z, blow.what);
    }
  }
  if (p.gone) return;
  if (owes > 0 && !racing(w)) {
    // A larger store makes focus last longer. Your body stays the same.
    if (!endless(w)) p.health -= owes * STRAIN * w.growth.now.store;
    if (w.mercy) p.health = Math.max(p.health, MERCY);
    // Once at the start of it, and then twice a second.
    if (w.tick - p.strainedAt > 30 || w.tick % 30 === 0) tell(w, 'strain', Math.min(1, owes * 8), p.x, p.y + 1.4, p.z, PLAYER);
    p.strainedAt = w.tick;
    if (p.health <= 0) {
      p.cause = 'strain';
      return goDown(w, PLAYER);
    }
  }
  if (endless(w)) p.health = 100;
  if (p.health >= 100) return;
  const since = w.tick - Math.max(p.hurtAt, p.strainedAt);
  const { slow, grip, flow } = w.powers;
  const rests = p.grounded && !p.climb && length(p.vx, p.vz) < STILL && slow === 0 && !grip && !flow;
  // Nobody gets to rest in front of somebody like themselves.
  const gain = fighting(w) ? (since > SOON ? WALKED : 0) : rests && since > SOON ? RESTED : since > LATER ? WALKED : 0;
  p.health = Math.min(100, p.health + gain * DT);
}

/** You, as others see you when there is nobody in there. */
export const YOU: Kind = { id: 'you', name: 'You', health: 100, stroll: 1, hurry: 1, temper: { what: 'grief', much: 1 }, player: 'none', gun: false, far: 0, quick: 0 };

/** The body does the rest by itself. */
function goDown(w: World, by: number): void {
  const p = w.player;
  p.health = 0;
  p.gone = true;
  Object.assign(w.powers, { draft: null, grip: null, flow: null });
  if (w.powers.ride) leave(w, true);
  const body: Person = newPerson(PLAYER, YOU, { kind: YOU.id, at: [p.x, p.y, p.z], yaw: (p.yaw * 180) / Math.PI });
  Object.assign(body, { down: true, health: 0, vx: p.vx, vy: p.vy, vz: p.vz, low: p.low, steps: p.strode / 0.95 });
  // Shot, you go the way the bullet went. Worn out, you go over forward.
  const pushed = length(p.hurtX, p.hurtZ) > 0.1 && p.cause !== 'strain';
  goOut(w, body, pushed ? p.hurtX : -sin(p.yaw) * 0.5, pushed ? p.hurtZ : -cos(p.yaw) * 0.5, by);
  const fast = length3(p.vx, p.vy, p.vz);
  if (p.flying && fast > 4) lieAlong(body.limp!.doll, p.vx / fast, p.vy / fast, p.vz / fast);
  w.fallen = body;
  Object.assign(p, { flying: false, climb: null, dash: 0, drop: false, wall: null });
  tell(w, 'out', 1, p.x, p.y, p.z, by);
}

/** One tick of lying there, or still on the way down. */
export function stepDown(w: World): void {
  const p = w.player;
  // Time takes its usual course again.
  w.powers.slow = Math.max(0, w.powers.slow - 0.05);
  const body = w.fallen;
  if (!body?.limp) return;
  stepLimp(w, body, body.limp, dolls(w));
  Object.assign(p, { x: body.x, y: body.y, z: body.z, vx: body.vx, vy: body.vy, vz: body.vz, grounded: body.grounded });
}
