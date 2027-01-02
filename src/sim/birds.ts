import { atan2, clamp, cos, length, sin } from './math.ts';
import { DT } from './player.ts';
import { Rng } from './rng.ts';
import { turnTo } from './walker.ts';
import { tell, type World } from './world.ts';

/**
 * Pigeons. They walk about and peck where there's something to eat, step aside for whoever strolls past, and all take off at once if somebody runs, falls
 * from the sky or fires near them. People hear that. After a round over the street they come back.
 */
export interface Roost { x: number; y: number; z: number; many: number }
export interface Bird {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  yaw: number;
  /** Leaning into a turn, in radians. */
  roll: number;
  flies: boolean;
  /** How far its wings or its feet are in their beat, and how hard the wings work: 0 is gliding. */
  beat: number;
  works: number;
  /** Its head is down, 0 to 1. */
  pecks: number;
  /** Ticks until it does something else, and where it walks to. */
  rest: number;
  to: { x: number; z: number };
  /** Which coat it wears, 0 to 1, and how large it is. */
  look: number;
  /** Ticks until it follows the others up. */
  late: number;
}
export interface Flock { roost: Roost; birds: Bird[]; /** Ticks in the air, or 0 on the ground. */ up: number; /** Which way around it flies. */ way: 1 | -1 }
export interface Birds { flocks: Flock[]; dice: Rng }
export const newBirds = (seed: string): Birds => ({ flocks: [], dice: new Rng(seed, 'birds') });

/** They are there up to this far from you, at most so many flocks, and a new one never lands before your eyes closer than NEW. */
const REACH = 95, GONE = 120, FLOCKS = 5, NEW = 26;
/** Somebody faster than this scares them from so far away. Whoever walks slowly only has to keep a step away. */
const QUICK = 3.2, SCARE = 7.5, STEP = 1.5;
const BANGS = new Set<string>(['shot', 'fire', 'boom', 'burst', 'slam', 'crater', 'bump', 'land', 'cannon', 'blast', 'wreck', 'nova', 'meteorite']);
/** How long they stay up, in ticks, how high, and how far around. */
const ROUND = 60 * 14, HIGH = 15, WIDE = 8.5;
/** Meters from which a guard hears the wings. */
const LOUD = 13;

function land(w: World, roost: Roost, dice: Rng): Flock | null {
  const birds: Bird[] = [];
  for (let i = 0; i < roost.many * 3 && birds.length < roost.many; i++) {
    const a = dice.range(0, Math.PI * 2), r = Math.sqrt(dice.next()) * 2.8, [x, z] = [roost.x + cos(a) * r, roost.z + sin(a) * r];
    const y = w.space.floor(x, roost.y + 0.6, z, 0.05);
    if (Math.abs(y - roost.y) > 0.4 || !w.space.fits(x, y + 0.03, z, 0.14, 0.3) || birds.some((b) => length(b.x - x, b.z - z) < 0.3)) continue;
    birds.push({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: dice.range(0, Math.PI * 2), roll: 0, flies: false, beat: dice.next(), works: 0, pecks: 0, rest: dice.int(120), to: { x, z }, look: dice.next(), late: 0 });
  }
  return birds.length < 3 ? null : { roost, birds, up: 0, way: dice.next() < 0.5 ? 1 : -1 };
}

/** Everybody goes up, whoever is nearest first. */
function rise(w: World, f: Flock, x: number, z: number): void {
  f.up = 1;
  const { dice } = w.birds;
  for (const b of f.birds) {
    const [dx, dz] = [b.x - x, b.z - z], l = Math.max(0.3, length(dx, dz));
    b.late = Math.min(40, Math.round(l * 3 + dice.int(9)));
    b.to = { x: dx / l, z: dz / l };
  }
  const { roost } = f;
  tell(w, 'flock', clamp(f.birds.length / 14, 0.3, 1), roost.x, roost.y + 1, roost.z, -1, LOUD);
}

/** Something near enough that frightens them, and where it is. */
function fright(w: World, { roost }: Flock): { x: number; z: number } | null {
  const p = w.player, near = (x: number, y: number, z: number, far: number): boolean => length(x - roost.x, z - roost.z) < far && Math.abs(y - roost.y) < 6;
  const fast = length(p.vx, p.vz) + Math.max(0, -p.vy);
  if (!p.gone && near(p.x, p.y, p.z, SCARE + Math.min(6, fast * 0.35)) && fast > QUICK) return p;
  for (const o of w.people) if (!o.gone && near(o.x, o.y, o.z, SCARE - 2) && (length(o.vx, o.vz) > QUICK || (o.down && Math.abs(o.vy) > 1))) return o;
  // Shots and blasts carry far.
  for (const h of w.happened) if (BANGS.has(h.what) && near(h.x, h.y, h.z, h.what === 'land' ? 9 : 34) && (h.what !== 'land' || h.how > 0.5)) return h;
  return null;
}

function feed(w: World, f: Flock, b: Bird): void {
  const { dice } = w.birds, p = w.player;
  // A step aside for feet, yours or anybody's.
  let push = 0;
  for (const o of [p, ...w.people]) {
    if (o.gone || Math.abs(o.x - b.x) > STEP || Math.abs(o.z - b.z) > STEP || Math.abs(o.y - b.y) > 1) continue;
    const [dx, dz] = [b.x - o.x, b.z - o.z], l = Math.max(0.05, length(dx, dz));
    if (l > STEP) continue;
    push = 1;
    b.to = { x: b.x + (dx / l) * 1.2, z: b.z + (dz / l) * 1.2 };
  }
  const [dx, dz] = [b.to.x - b.x, b.to.z - b.z], l = length(dx, dz);
  if (!push && --b.rest < 0) {
    // Mostly pecks, and now and then a few steps to where it might be better.
    b.rest = 18 + dice.int(70);
    const walks = dice.next() < 0.45, a = dice.range(0, Math.PI * 2), r = Math.sqrt(dice.next()) * 2.6;
    if (walks) b.to = { x: f.roost.x + cos(a) * r, z: f.roost.z + sin(a) * r };
  }
  const walks = l > 0.06, speed = push ? 1.15 : 0.32;
  b.pecks += ((walks ? 0 : b.rest % 34 < 17 ? 1 : 0) - b.pecks) * 0.3;
  if (!walks) return void (b.vx = b.vz = 0);
  [b.vx, b.vz] = [(dx / l) * speed, (dz / l) * speed];
  const [x, z] = [b.x + b.vx * DT, b.z + b.vz * DT], y = w.space.floor(x, b.y + 0.25, z, 0.05);
  if (Math.abs(y - b.y) > 0.22 || !w.space.fits(x, y + 0.03, z, 0.1, 0.25)) return void (b.to = { x: b.x, z: b.z });
  [b.x, b.y, b.z] = [x, y, z];
  b.yaw = eased(b.yaw, turnTo(dx, dz), 0.2);
  b.beat = (b.beat + speed * DT * 7) % 1;
}

const eased = (a: number, to: number, k: number): number => { const d = to - a; return a + (d - Math.round(d / (Math.PI * 2)) * Math.PI * 2) * k; };

function fly(w: World, f: Flock, b: Bird, i: number): void {
  if (b.late > 0 && --b.late > 0) return;
  const { roost } = f, k = f.up / ROUND, mine = b.look * 6.28 + i * 0.7;
  if (!b.flies) {
    b.flies = true;
    [b.vx, b.vy, b.vz] = [b.to.x * 3.2, 4.2 + b.look, b.to.z * 3.2];
  }
  // Up and away, around over the street, and down again one after the other.
  const home = k > 0.72, a = f.way * f.up * 0.0145 + sin(mine) * 0.55, r = WIDE + sin(mine * 1.7) * 2.2;
  const to = home ? { x: b.to.x, y: roost.y, z: b.to.z } : { x: roost.x + cos(a) * r, y: roost.y + HIGH * (0.75 + 0.3 * sin(mine * 2.3)) + sin(f.up * 0.011 + mine) * 1.4, z: roost.z + sin(a) * r };
  const [dx, dy, dz] = [to.x - b.x, to.y - b.y, to.z - b.z], flat = length(dx, dz);
  const fast = home ? clamp(flat * 0.9 + Math.abs(dy) * 0.3, 1.1, 9) : 8.5, l = Math.max(0.2, flat);
  const pull = f.up < 50 ? 0.01 : home ? 0.07 : 0.035;
  const was = atan2(-b.vx, -b.vz);
  b.vx += ((dx / l) * fast - b.vx) * pull;
  b.vz += ((dz / l) * fast - b.vz) * pull;
  b.vy += (clamp(dy * (home ? 1.1 : 0.9), home ? -4.2 : -3, 5.2) - b.vy) * (f.up < 50 ? 0.02 : 0.06);
  // Out of the way of walls: back toward the middle, and up.
  if (!w.space.fits(b.x + b.vx * 0.22, b.y + b.vy * 0.22, b.z + b.vz * 0.22, 0.3, 0.3)) {
    b.vx += (roost.x - b.x) * 0.16 - b.vx * 0.12;
    b.vz += (roost.z - b.z) * 0.16 - b.vz * 0.12;
    b.vy += home ? 0 : 0.25;
  }
  // Whoever got caught under something may leave it any way.
  const caught = !w.space.fits(b.x, b.y, b.z, 0.1, 0.2), free = (x: number, y: number, z: number): boolean => caught || w.space.fits(x, y, z, 0.1, 0.2);
  const [x, y, z] = [b.x + b.vx * DT, b.y + b.vy * DT, b.z + b.vz * DT];
  if (free(x, b.y, b.z)) b.x = x;
  else b.vx *= -0.5;
  if (free(b.x, b.y, z)) b.z = z;
  else b.vz *= -0.5;
  if (free(b.x, y, b.z)) b.y = y;
  const now = atan2(-b.vx, -b.vz), turn = now - was - Math.round((now - was) / (Math.PI * 2)) * Math.PI * 2;
  b.yaw = eased(b.yaw, now, 0.25);
  b.roll += (clamp(turn * 22, -0.9, 0.9) - b.roll) * 0.1;
  // Hard work on the way up and right before the ground, and long glides between.
  const hard = b.vy > 1.2 || (home && b.y - roost.y < 3.5) ? 1 : sin(f.up * 0.05 + mine * 3) > 0.1 ? 0.55 : 0;
  b.works += (hard - b.works) * 0.12;
  b.beat = (b.beat + DT * (4.5 + b.works * 4.5)) % 1;
  b.pecks = 0;
  const floor = w.space.floor(b.x, b.y + 0.3, b.z, 0.05);
  if (home && b.y < floor + 0.16 && b.vy <= 0) Object.assign(b, { flies: false, y: floor, vx: 0, vy: 0, vz: 0, roll: 0, works: 0, rest: 20 + i * 3, to: { x: b.x, z: b.z } });
  else if (b.y < floor + 0.1 && free(b.x, floor + 0.1, b.z)) b.y = floor + 0.1;
}

export function stepBirds(w: World): void {
  const { place, player: p, birds } = w;
  if (!place.roosts) return;
  const { flocks, dice } = birds;
  for (const f of flocks) {
    if (f.up === 0) {
      const from = fright(w, f);
      if (from) rise(w, f, from.x, from.z);
    } else {
      f.up++;
      // Before they come down each picks a free place. If somebody is there, they fly another round.
      if (f.up === Math.round(ROUND * 0.72)) {
        if (fright(w, f) || length(p.x - f.roost.x, p.z - f.roost.z) < 5) f.up = Math.round(ROUND * 0.3);
        else for (const b of f.birds) {
          const a = dice.range(0, Math.PI * 2), r = Math.sqrt(dice.next()) * 2.6;
          b.to = { x: f.roost.x + cos(a) * r, z: f.roost.z + sin(a) * r };
        }
      }
      if (f.up > ROUND * 0.8 && f.birds.every((b) => !b.flies)) f.up = 0;
    }
    f.birds.forEach((b, i) => (f.up > 0 && (b.flies || f.up < ROUND * 0.72) ? fly(w, f, b, i) : feed(w, f, b)));
  }
  if (w.tick % 20 !== 0) return;
  birds.flocks = flocks.filter((f) => length(f.roost.x - p.x, f.roost.z - p.z) < GONE);
  if (birds.flocks.length >= FLOCKS) return;
  // Another flock, where you can't see it come.
  const free = place.roosts().filter((r) => Math.abs(r.x - p.x) < REACH && Math.abs(r.z - p.z) < REACH && Math.abs(r.y - p.y) < 60 && length(r.x - p.x, r.z - p.z) > (w.tick < 60 ? 9 : NEW) && !birds.flocks.some((f) => length(f.roost.x - r.x, f.roost.z - r.z) < 14));
  if (!free.length) return;
  const f = land(w, free[dice.int(free.length)], dice);
  if (f) birds.flocks.push(f);
}
