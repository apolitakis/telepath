/**
 * Mako: somebody who can do what you can. The same powers, paid out of the same kind of store, seen from the other side.
 *
 * Every move begins with a moment in which the hands light up. In it you can get out of the way, or hit Mako and break it
 * off. What misses costs Mako focus, and so does every bullet that Mako stops. Without focus Mako comes down and has to
 * breathe, and only then does a blow go all the way in.
 *
 * Whoever is knocked out here catches hold of the world next door, as you do. So the fight goes through three of them.
 */
import { clamp, cos, length, length3, sin } from './math.ts';
import { goOut } from './limp.ts';
import { PLAYER } from './mind.ts';
import { headOf, newPerson, type Kind, type Person } from './people.ts';
import { DT } from './player.ts';
import { Rng } from './rng.ts';
import { moveBody } from './solid.ts';
import { turnTo } from './walker.ts';
import { tell, type World } from './world.ts';

/** A roof to fight on, with a hole in its middle. `round` is the way around it, as the halves of an ellipse along x and z. */
export interface Arena { x: number; y: number; z: number; hole: number; round: readonly [number, number]; waits: Stands; comes: Stands }
interface Stands { x: number; y: number; z: number; yaw: number }

export type Move = 'strike' | 'burst' | 'pour' | 'slam';
export interface Rival {
  who: number;
  readonly arena: Arena;
  /** Stands and talks, fights, lies there while the picture breaks up, is done, or has let go. */
  state: 'waits' | 'fights' | 'slips' | 'beaten' | 'leaves' | 'gone';
  /** Which world this is, from 0. */
  world: number;
  t: number;
  /** Between moves, about to, in the middle of it, catching breath after a miss, and without focus. */
  does: 'moves' | 'winds' | 'acts' | 'rests' | 'spent';
  move: Move;
  last: Move | null;
  /** Ticks in `does`, and how many it lasts. */
  at: number;
  lasts: number;
  /** What the move has done already, so that it does it once. */
  done: boolean;
  focus: number;
  flying: boolean;
  /** Which way around the roof. */
  way: 1 | -1;
  /** Where the move goes: a direction, or a place. */
  dx: number; dy: number; dz: number;
  /** A hand is up against bullets for so many ticks, and how many it has. */
  palm: number;
  caught: number;
  /** Was off their feet. */
  fell: boolean;
  /** Comes again at once, without a moment to breathe. */
  again: boolean;
  /** How often you were hit by each, for whoever wants to know. */
  readonly landed: Record<Move | 'shot', number>;
  readonly dice: Rng;
}

/** Ticks of warning, and of the move, and of breath after it. In the last world Mako is quicker. */
const WINDS: Record<Move, number> = { strike: 34, burst: 32, pour: 30, slam: 44 };
const RESTS: Record<Move, number> = { strike: 46, burst: 40, pour: 44, slam: 60 };
const PRICE: Record<Move, number> = { strike: 0.14, burst: 0.18, pour: 0.24, slam: 0.22 };
const HURTS: Record<Move, number> = { strike: 16, burst: 20, pour: 0.24, slam: 20 };
const LUNGE = 30;
const LUNGES = 30;
export const RIVAL_BURST = 10.5;
export const RIVAL_POUR = 12;
const POURS = 84;
export const RIVAL_SLAM = 6.5;
/** How long Mako has to breathe without focus, and how much of a blow goes in otherwise. */
export const SPENT = 190;
const GUARDED = 0.14;
const OPEN = 1.5;
/** No single blow takes more than this. */
const MOST = 50;
const BULLET = 0.035;
const AIR = 0.00055;
export const SLIPS = 160;
const MOVES: readonly (readonly Move[])[] = [['strike', 'burst'], ['strike', 'burst', 'pour', 'slam'], ['strike', 'burst', 'pour', 'slam']];
export const LAST = MOVES.length - 1;
/** This far below the roof you have lost hold of it. */
const FELL = 22;
const FAR = 120;

const at = (w: World): Person => w.people[w.rival!.who - 1];
export const isRival = (w: World, p: Person): boolean => w.rival?.who === p.id;
/** Nothing holds a blow off. */
export const openTo = (r: Rival): boolean => r.does === 'spent';
export const fighting = (w: World): boolean => w.rival?.state === 'fights' || w.rival?.state === 'slips';

/** Somebody waits on the roof. `world` is where the two of you left off. */
export function meetRival(w: World, arena: Arena, kind: Kind, world = 0): Rival {
  const { waits } = arena;
  // Nobody else has any business up here, and a number that is free keeps the streets as they are.
  const free = w.people.find((p, i) => p.gone && !(w.passers && i >= w.passers.from) && !(w.riders && i >= w.riders.from && i < w.riders.from + w.riders.many));
  const id = free?.id ?? w.people.length + 1;
  const p = newPerson(id, kind, { kind: kind.id, at: [waits.x, waits.y, waits.z], yaw: (waits.yaw * 180) / Math.PI });
  p.shut = true;
  p.since = w.tick + 1;
  w.people[id - 1] = p;
  const r: Rival = {
    who: id, arena, state: 'waits', world, t: 0, does: 'moves', move: 'strike', last: null, at: 0, lasts: 50, done: false, focus: 1, flying: false, way: 1,
    dx: 0, dy: 0, dz: 0, palm: 0, caught: 0, fell: false, again: false, landed: { strike: 0, burst: 0, pour: 0, slam: 0, shot: 0 }, dice: new Rng(`${world}/${w.dice.int(1e9)}`, 'rival'),
  };
  w.rival = r;
  return r;
}

export function challenge(w: World): void {
  const r = w.rival;
  if (!r || r.state !== 'waits') return;
  Object.assign(r, { state: 'fights', t: 0 });
  go(r, 'moves', 40);
  tell(w, 'rival', r.world, at(w).x, at(w).y + 1.2, at(w).z, r.who);
}

/** Mako has said everything, and lets go of this world. */
export function letGoOf(w: World): void {
  const r = w.rival;
  if (r?.state === 'beaten') Object.assign(r, { state: 'leaves', t: 0 });
}

function go(r: Rival, does: Rival['does'], lasts: number): void {
  Object.assign(r, { does, lasts, at: 0, done: false });
}

// --- What you do to Mako ---

/** In place of `hit` in people.ts. */
export function hitRival(w: World, p: Person, how: { hurt: number; daze: number; dx: number; dz: number; by: number }): void {
  const r = w.rival!;
  if (r.state !== 'fights') {
    // Whoever hits first has heard enough.
    if (r.state === 'waits' && how.by === PLAYER && how.hurt > 1) challenge(w);
    return;
  }
  const open = openTo(r), strong = how.hurt >= 8;
  const hurt = Math.min(MOST, how.hurt * (open ? (p.limp ? 0.8 : OPEN) : GUARDED));
  p.health -= hurt;
  p.knock = { x: how.dx, z: how.dz, how: strong ? 45 : 8, tick: w.tick };
  if (strong && !open) {
    r.focus = Math.max(0, r.focus - 0.05);
    if (r.does === 'winds') {
      // Caught with both hands full.
      r.focus = Math.max(0, r.focus - 0.22);
      go(r, 'rests', 70);
      p.daze = p.dazed = 34;
      r.flying = false;
      tell(w, 'broken', 1, p.x, p.y + 1.2, p.z, p.id, 0);
    } else tell(w, 'parry', hurt / 20, p.x, p.y + 1.2, p.z, p.id);
    if (!p.limp) [p.vx, p.vz] = [p.vx + how.dx * 3, p.vz + how.dz * 3];
    // Off and away with it, and the next thing comes soon.
    if (!p.limp && (r.does === 'moves' || r.does === 'rests') && p.daze === 0) {
      Object.assign(p, { vx: how.dx * 15, vz: how.dz * 15, vy: Math.max(p.vy, 5), grounded: false });
      go(r, 'moves', 26);
    }
  }
  if (p.health > 0) return;
  p.health = 0;
  Object.assign(r, { state: 'slips', t: 0, flying: false, palm: 0, caught: 0 });
  w.shots.splice(0, w.shots.length, ...w.shots.filter((s) => s.by !== p.id));
  p.down = true;
  goOut(w, p, how.dx, how.dz, how.by);
  tell(w, 'fall', 1, p.x, p.y, p.z, p.id);
}

/** Filled to the brim with color, nobody can hold on to anything. */
export function drained(w: World, p: Person): void {
  p.soak = 0;
  w.rival!.focus = 0;
}

/** Whether a shot of yours ends in Mako's open hand. */
export function parries(w: World, p: Person): boolean {
  const r = w.rival!;
  if (r.state === 'waits') { challenge(w); return true; }
  if (r.state !== 'fights') return true;
  const l = Math.max(0.1, length(w.player.x - p.x, w.player.z - p.z));
  const sees = ((w.player.x - p.x) * -sin(p.yaw) + (w.player.z - p.z) * -cos(p.yaw)) / l > 0.1;
  if (openTo(r) || p.limp || p.daze > 0 || !sees || r.focus <= 0) return false;
  r.focus -= BULLET;
  r.palm = 46;
  r.caught = Math.min(8, r.caught + 1);
  tell(w, 'halted', r.caught, p.x + ((w.player.x - p.x) / l) * 0.9, p.y + 1.35, p.z + ((w.player.z - p.z) / l) * 0.9, p.id);
  return true;
}

// --- Every tick ---

/** One tick of Mako. Says whether anything is left for stepPeople to do. */
export function stepRival(w: World, p: Person): boolean {
  const r = w.rival!, { player: me } = w, { arena: a } = r;
  r.t++;
  catchYou(w, r);
  if (r.state === 'gone') return true;
  if (r.state === 'slips') {
    // The body lies there until the world gives way.
    if (r.t < SLIPS) return false;
    slip(w, r, p);
    return true;
  }
  if (r.state === 'leaves') {
    if (r.t === 1) {
      // Backward, into the hole.
      const l = Math.max(0.1, length(a.x - p.x, a.z - p.z));
      Object.assign(p, { vx: ((a.x - p.x) / l) * 4.4, vz: ((a.z - p.z) / l) * 4.4, vy: 3.6, grounded: false, rise: null });
    }
    // Nothing here holds them anymore.
    p.vy -= 12 * DT;
    Object.assign(p, { x: p.x + p.vx * DT, y: p.y + p.vy * DT, z: p.z + p.vz * DT });
    if (p.y < a.y - 14 || r.t > 240) {
      tell(w, 'slip', 3, p.x, p.y, p.z, p.id);
      Object.assign(p, { gone: true, down: true });
      r.state = 'gone';
    }
    return true;
  }
  // Off the roof, Mako does what you do, and is back.
  if (p.y < a.y - 6 && (r.state === 'fights')) {
    const [x, z] = spot(a, turnOf(a, me.x, me.z) + Math.PI * 0.6 * r.way);
    Object.assign(p, { x, z, y: Math.max(a.y - 2, w.space.floor(x, a.y + 2, z, 0.3)), limp: null, borne: null, rise: null, daze: 0, vx: 0, vy: 0, vz: 0, grounded: true, since: w.tick });
    Object.assign(r, { flying: false, fell: false, focus: Math.max(0.5, r.focus) });
    go(r, 'moves', 50);
    tell(w, 'caught', 0.5, x, p.y + 1.2, z, p.id);
    return true;
  }
  if (p.limp) {
    r.fell = true;
    return false;
  }
  if (r.fell) {
    r.fell = false;
    if (r.does !== 'moves') recover(r, p);
  }
  if (r.state === 'waits' || r.state === 'beaten') {
    if (r.state === 'waits' && length(me.x - p.x, me.z - p.z) > 9) look(p, a.x - p.x, a.z - p.z, 0.05);
    else look(p, me.x - p.x, me.z - p.z, 0.05);
    settleDown(w, p);
    return true;
  }
  if (p.daze > 0) {
    p.daze--;
    settleDown(w, p);
    return true;
  }
  // Time crawls for everybody, and for Mako less, who showed you how.
  const twice = w.powers.slow > 0.5 && r.world > 0 && w.tick % (r.world === 1 ? 3 : 2) === 0;
  think(w, r, p);
  if (twice) think(w, r, p);
  return true;
}

function recover(r: Rival, p: Person): void {
  p.daze = p.dazed = Math.min(p.daze, 30);
  Object.assign(r, { focus: 0.75, palm: 0, caught: 0 });
  go(r, 'moves', 40);
}

/** You went over the edge. The same thing happens as when you are knocked out, only sooner. */
function catchYou(w: World, r: Rival): void {
  const { player: me } = w, { arena: a } = r;
  if (me.gone || !fighting(w)) return;
  const off = length(me.x - a.x, me.z - a.z);
  if (off > FAR) {
    // You left. It waits, where you stopped.
    Object.assign(at(w), { gone: true, down: true });
    r.state = 'gone';
    return tell(w, 'left', r.world, me.x, me.y, me.z, r.who);
  }
  // Nor does a ledge under the rim count as the roof.
  const ledge = me.grounded && me.y < a.y - 3.5;
  if (me.flying || (me.y > a.y - FELL && !ledge) || off > 60) return;
  const { comes } = a;
  Object.assign(me, { x: comes.x, y: comes.y + 0.02, z: comes.z, vx: 0, vy: 0, vz: 0, grounded: true, drop: false, dash: 0, rise: 0, blow: null });
  tell(w, 'caught', 1, me.x, me.y, me.z, PLAYER);
  if (!ledge) w.hurtPlayer(12, r.who, 0, 0, 'fall');
}

function slip(w: World, r: Rival, p: Person): void {
  const { player: me } = w, { arena: a } = r, over = r.world >= LAST;
  const l = Math.max(1, length(me.x - a.x, me.z - a.z));
  // On the rim of the hole, as near to you as that goes, or on the far side of it.
  const [x, z] = over ? [a.x + ((me.x - a.x) / l) * (a.hole + 0.28), a.z + ((me.z - a.z) / l) * (a.hole + 0.28)] : spot(a, turnOf(a, me.x, me.z) + Math.PI * 0.55 * r.way);
  const y = w.space.floor(x, a.y + 3, z, 0.3);
  Object.assign(p, { x, y: Math.max(y, a.y - 2), z, vx: 0, vy: 0, vz: 0, down: false, limp: null, borne: null, rise: null, daze: 0, health: p.kind.health * (over ? 0.02 : 1 + 0.15 * (r.world + 1)), soak: 0, grounded: true, since: w.tick });
  p.yaw = turnTo(me.x - x, me.z - z, p.yaw);
  Object.assign(r, { state: over ? 'beaten' : 'fights', world: over ? r.world : r.world + 1, t: 0, focus: 1, last: null, flying: false });
  go(r, 'moves', 70);
  me.health = Math.min(100, me.health + 60);
  me.lift = 1;
  tell(w, 'slip', over ? LAST + 1 : r.world, x, y + 1.2, z, p.id);
}

const turnOf = (a: Arena, x: number, z: number): number => {
  // Without an arc tangent, since the closest of a few steps will do.
  let best = 0, least = Infinity;
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2, [px, pz] = spot(a, t), l = length(px - x, pz - z);
    if (l < least) [best, least] = [t, l];
  }
  return best;
};
const spot = (a: Arena, t: number): [number, number] => [a.x + cos(t) * a.round[0], a.z + sin(t) * a.round[1]];

function look(p: Person, dx: number, dz: number, quick: number): void {
  p.yaw += (turnTo(dx, dz, p.yaw) - p.yaw) * quick;
}

function settleDown(w: World, p: Person): void {
  p.vx *= 0.86;
  p.vz *= 0.86;
  p.vy -= 19 * DT;
  moveBody(w.space, p, DT);
}

/** Toward a speed, on the ground or through the air. */
function steer(w: World, r: Rival, p: Person, vx: number, vy: number, vz: number, k: number): void {
  p.vx += (vx - p.vx) * k;
  p.vz += (vz - p.vz) * k;
  if (r.flying) p.vy += (vy - p.vy) * k;
  else p.vy -= 19 * DT;
  const [x, z, wants] = [p.x, p.z, length(p.vx, p.vz)];
  moveBody(w.space, p, DT);
  // Against something: over it.
  if (!r.flying && p.grounded && wants > 2 && length(p.x - x, p.z - z) < wants * DT * 0.4) leap(w, p, 8.5);
  if (p.grounded) p.steps += (length(p.vx, p.vz) * DT) / 0.95;
}
function leap(w: World, p: Person, up: number): void {
  p.vy = up;
  p.grounded = false;
  tell(w, 'rises', 1, p.x, p.y, p.z, p.id);
}

/** Between you and the chest of Mako, and how far. */
function toYou(w: World, p: Person): [x: number, y: number, z: number, l: number] {
  const { player: me } = w;
  const [x, y, z] = [me.x - p.x, me.y + me.h * 0.6 - p.y - 1.2, me.z - p.z];
  const l = Math.max(0.3, length3(x, y, z));
  return [x / l, y / l, z / l, l];
}

function think(w: World, r: Rival, p: Person): void {
  r.at++;
  const { player: me } = w, [ux, , uz, l] = toYou(w, p);
  if (r.palm > 0) halt(w, r, p);
  if (r.flying) r.focus -= AIR;
  else if (p.grounded && r.does === 'moves') r.focus = Math.min(1, r.focus + 0.0009);
  if (me.gone) {
    look(p, ux, uz, 0.05);
    r.flying = false;
    return settleDown(w, p);
  }
  if (r.focus <= 0 && r.does !== 'spent' && r.does !== 'acts') {
    Object.assign(r, { focus: 0, flying: false, palm: 0, caught: 0, again: false });
    go(r, 'spent', SPENT);
    tell(w, 'spentout', 1, p.x, p.y + 1.2, p.z, p.id);
  }
  switch (r.does) {
    case 'spent':
      settleDown(w, p);
      look(p, ux, uz, 0.03);
      if (r.at >= r.lasts) {
        recover(r, p);
        // And pushes you off.
        if (l < 6) begin(w, r, p, 'burst');
      }
      return;
    case 'moves': return wander(w, r, p, l);
    case 'winds': return wind(w, r, p);
    case 'acts': return act(w, r, p);
    case 'rests':
      look(p, ux, uz, 0.05);
      steer(w, r, p, 0, r.flying ? clamp(r.arena.y + 2.5 - p.y, -3, 3) : 0, 0, 0.12);
      if (r.at >= r.lasts) go(r, 'moves', r.again ? 1 : Math.round(r.dice.range(46, 96) * (1 - 0.22 * r.world)));
  }
}

/** Around the roof at a distance, and then something. */
function wander(w: World, r: Rival, p: Person, l: number): void {
  const { arena: a } = r, { player: me } = w;
  const mine = turnOf(a, p.x, p.z);
  if (r.at === 1 && r.dice.next() < 0.45) r.way = r.way === 1 ? -1 : 1;
  const near = l < 8, far = l > 18;
  // Away from you if you are close, toward you if you are far off, and around otherwise.
  if (near || far) {
    const yours = turnOf(a, me.x, me.z), off = ((yours - mine + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    r.way = (off > 0) === far ? 1 : -1;
  }
  // You hide, and Mako comes to look, over the top of it.
  const hunts = r.at > r.lasts + 50 && !w.space.clear(p.x, p.y + 1.3, p.z, me.x, me.y + 1.1, me.z);
  if (hunts && !r.flying) {
    r.flying = true;
    leap(w, p, 7);
  }
  const [tx, tz] = r.at > r.lasts + 50 ? [me.x, me.z] : spot(a, mine + r.way * 0.3);
  const d = Math.max(0.1, length(tx - p.x, tz - p.z));
  const fast = p.kind.hurry * (r.flying ? 1.35 : 1) * (near ? 1.15 : 0.8);
  const high = (hunts ? me.y + 5 : a.y + 3.2) + sin(w.tick * 0.03) * 0.9;
  look(p, me.x - p.x, me.z - p.z, 0.14);
  p.pitch += (clamp((me.y + 1.5 - headOf(p)) / Math.max(1, l), -0.8, 0.8) - p.pitch) * 0.1;
  steer(w, r, p, ((tx - p.x) / d) * fast, (high - p.y) * 2.4, ((tz - p.z) / d) * fast, 0.1);
  if (r.at < r.lasts) return;
  const [ex, ey, ez] = [p.x, p.y + 1.3, p.z];
  if (!w.space.clear(ex, ey, ez, me.x, me.y + 1.1, me.z)) return;
  // In the air now and then, from the second world on.
  if (r.world > 0 && !r.flying && r.focus > 0.45 && r.dice.next() < 0.4) {
    r.flying = true;
    leap(w, p, 6);
  } else if (r.flying && (r.focus < 0.3 || r.dice.next() < 0.3)) r.flying = false;
  const fits = MOVES[r.world].filter((m) => (m === 'burst' ? l < 9 : m === 'pour' ? l < 14 && !r.flying : m === 'slam' ? l < 24 && me.y < a.y + 4 : l > 4 && l < 24));
  const others = fits.filter((m) => m !== r.last);
  const from = others.length > 0 ? others : fits;
  if (from.length === 0) return go(r, 'moves', 30);
  begin(w, r, p, from[r.dice.int(from.length)]);
}

const quicker = (r: Rival): number => (r.world === LAST ? 0.8 : 1);
export const windOf = (r: Rival, m: Move): number => Math.round(WINDS[m] * quicker(r));

function begin(w: World, r: Rival, p: Person, move: Move): void {
  r.move = r.last = move;
  r.focus -= PRICE[move];
  // Something is always left to end it with.
  r.again = r.world === LAST && !r.again && r.focus > 0.3 && r.dice.next() < 0.45;
  go(r, 'winds', windOf(r, move));
  w.happened.push({ what: 'winds', how: r.lasts, x: p.x, y: p.y + 1.2, z: p.z, who: p.id, of: move });
  if (move === 'slam') {
    r.flying = true;
    leap(w, p, 9);
  }
}

function wind(w: World, r: Rival, p: Person): void {
  const [ux, uy, uz] = toYou(w, p), { arena: a } = r;
  look(p, ux, uz, 0.25);
  p.pitch += (clamp(uy, -0.8, 0.8) - p.pitch) * 0.2;
  // The last moments of it follow nobody, and that is when to move.
  if (r.at < r.lasts - 9) Object.assign(r, { dx: ux, dy: uy, dz: uz });
  if (r.move === 'slam') {
    const { player: me } = w, still = r.at > r.lasts - 14;
    steer(w, r, p, still ? 0 : clamp((me.x - p.x) * 3, -16, 16), clamp((a.y + 11 - p.y) * 5, -4, 22), still ? 0 : clamp((me.z - p.z) * 3, -16, 16), 0.2);
  } else steer(w, r, p, 0, 0, 0, 0.16);
  if (r.at < r.lasts) return;
  if (r.move === 'strike') lead(w, r, p);
  go(r, 'acts', r.move === 'strike' ? LUNGES : r.move === 'pour' ? POURS : r.move === 'slam' ? 60 : 8);
  w.happened.push({ what: 'strikes', how: 1, x: p.x, y: p.y + 1.2, z: p.z, who: p.id, of: r.move });
}

/** A little ahead of you, if you run straight on. */
function lead(w: World, r: Rival, p: Person): void {
  const { player: me } = w, ahead = clamp(length(me.x - p.x, me.z - p.z) / LUNGE, 0, 0.5) * (r.world === LAST ? 0.8 : 0.4);
  const [x, y, z] = [r.dx, r.dy, r.dz], l = length3(me.x - p.x, me.y - p.y, me.z - p.z);
  const [tx, ty, tz] = [x * l + me.vx * ahead, y * l, z * l + me.vz * ahead], k = Math.max(0.1, length3(tx, ty, tz));
  Object.assign(r, { dx: tx / k, dy: ty / k, dz: tz / k });
}

/** Hurts you, and sends you off. Somebody who dashes isn't there. */
function land(w: World, r: Rival, hurt: number, dx: number, dz: number, out: number, up: number): void {
  const { player: me } = w;
  r.landed[r.move]++;
  w.hurtPlayer(hurt, r.who, dx, dz);
  if (out === 0) return;
  Object.assign(me, { vx: dx * out, vz: dz * out, vy: Math.max(me.vy, up), grounded: false, offGround: 30, dash: 0, drop: false });
  tell(w, 'shove', 1, me.x, me.y + 1, me.z, PLAYER);
}

function act(w: World, r: Rival, p: Person): void {
  const { player: me } = w, [ux, uy, uz, l] = toYou(w, p);
  const over = (): void => go(r, 'rests', Math.round((r.again ? 12 : RESTS[r.move]) * quicker(r)));
  switch (r.move) {
    case 'strike': {
      const [x, z] = [p.x, p.z];
      Object.assign(p, { vx: r.dx * LUNGE, vy: clamp(r.dy, -0.7, 0.7) * LUNGE, vz: r.dz * LUNGE, grounded: false });
      moveBody(w.space, p, DT);
      look(p, r.dx, r.dz, 0.5);
      if (!r.done && l < 1.9) {
        r.done = true;
        // Two fists meet.
        if (me.dash > 0) {
          r.focus = Math.max(0, r.focus - 0.25);
          [p.vx, p.vz] = [-r.dx * 9, -r.dz * 9];
          Object.assign(me, { vx: r.dx * 9, vz: r.dz * 9, vy: 3, dash: 0, grounded: false });
          p.daze = p.dazed = 36;
          tell(w, 'clash', 1, (p.x + me.x) / 2, me.y + 1.2, (p.z + me.z) / 2, p.id);
        } else land(w, r, HURTS.strike, r.dx, r.dz, 12, 4.5);
        [p.vx, p.vz] = [p.vx * 0.2, p.vz * 0.2];
        return over();
      }
      if (r.at >= r.lasts || length(p.x - x, p.z - z) < LUNGE * DT * 0.3) {
        [p.vx, p.vy, p.vz] = [p.vx * 0.3, 0, p.vz * 0.3];
        over();
      }
      return;
    }
    case 'burst':
      if (r.at === 1) {
        const straight = ux * r.dx + uy * r.dy + uz * r.dz;
        // Yours in the same moment eats it.
        if (w.happened.some((e) => e.what === 'bloom') && straight > 0.8) tell(w, 'clash', 1, (p.x + me.x) / 2, me.y + 1.2, (p.z + me.z) / 2, p.id);
        else if (l < RIVAL_BURST && straight > 0.86 - 0.2 / l && w.space.clear(p.x, p.y + 1.3, p.z, me.x, me.y + 1.1, me.z)) {
          const near = 1 - l / RIVAL_BURST;
          land(w, r, HURTS.burst * (0.35 + 0.8 * near), ux, uz, 7 + 9 * near, 3 + 2 * near);
        }
      }
      steer(w, r, p, 0, 0, 0, 0.2);
      if (r.at >= r.lasts) over();
      return;
    case 'pour': {
      // The stream turns after you, slower than you run.
      const k = 0.028 + 0.008 * r.world;
      Object.assign(r, { dx: r.dx + (ux - r.dx) * k, dy: r.dy + (uy - r.dy) * k, dz: r.dz + (uz - r.dz) * k });
      look(p, r.dx, r.dz, 0.4);
      steer(w, r, p, 0, 0, 0, 0.2);
      const k2 = Math.max(0.1, length3(r.dx, r.dy, r.dz));
      const along = l * ((ux * r.dx + uy * r.dy + uz * r.dz) / k2), off = Math.sqrt(Math.max(0, l * l - along * along));
      if (along > 0 && l < RIVAL_POUR && off < 0.55 + along * 0.1 && w.space.clear(p.x, p.y + 1.3, p.z, me.x, me.y + 1.1, me.z)) {
        // In sips, so that each of them can be felt.
        if (r.at % 8 === 0) land(w, r, HURTS.pour * 8, ux, uz, 0, 0);
        me.vx += ux * 14 * DT;
        me.vz += uz * 14 * DT;
      }
      if (r.at >= r.lasts) over();
      return;
    }
    case 'slam': {
      [p.vx, p.vy, p.vz] = [0, -34, 0];
      moveBody(w.space, p, DT);
      if (!p.grounded && r.at < r.lasts) return;
      r.flying = false;
      tell(w, 'quakes', RIVAL_SLAM, p.x, p.y, p.z, p.id);
      const flat = length(me.x - p.x, me.z - p.z);
      // Over it in the air, you only feel the wind.
      if (flat < RIVAL_SLAM && me.y - p.y < 1.1 && me.y - p.y > -1.5) land(w, r, HURTS.slam * (1.1 - flat / RIVAL_SLAM * 0.6), (me.x - p.x) / Math.max(0.3, flat), (me.z - p.z) / Math.max(0.3, flat), 9, 7);
      over();
    }
  }
}

/** Bullets wait in front of the hand, and go home. You can do the same with them. */
function halt(w: World, r: Rival, p: Person): void {
  if (--r.palm > 0) return;
  const { caught } = r;
  r.caught = 0;
  if (r.does === 'spent' || w.player.gone) return;
  const [ux, uy, uz] = toYou(w, p);
  for (let i = 0; i < caught; i++) {
    const [a, b, c] = [r.dice.range(-0.05, 0.05), r.dice.range(-0.03, 0.03), r.dice.range(-0.05, 0.05)];
    const k = length3(ux + a, uy + b, uz + c);
    w.shots.push({ x: p.x + ux * 0.9 + uz * (i - caught / 2) * 0.12, y: p.y + 1.35 + (i % 3) * 0.12, z: p.z + uz * 0.9 - ux * (i - caught / 2) * 0.12, dx: (ux + a) / k, dy: (uy + b) / k, dz: (uz + c) / k, by: p.id, age: 0 });
  }
  tell(w, 'returns', caught, p.x, p.y + 1.3, p.z, p.id);
}
