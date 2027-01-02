/**
 * Black Hole: every thought in the city pulls a little, and you put all of them into one place the size of a fist.
 *
 *   in the hand   a press gathers it, and holding on makes it larger. What hangs in the air around you falls into it
 *   on its way    let go and it flies where you look. It pulls at whoever it passes and eats the bullets it meets, and
 *                 every bullet makes it heavier
 *   the end       at a wall, a body or nothing at all it closes, draws everybody near into one spot, and lets go of
 *                 everything at once. It hurts nobody who threw it, and carries you if you stand close
 *   meteors       halfway up it learns to leave. Hold on, and it opens again over whoever you look at, as far from you
 *                 as you can see, and rocks come down through it for as long as you hold
 *
 * With `powers.basic`, and with any half of Lucid, it has a button of its own and uses the right hand. How far it
 * pulls, how fast it gathers and how fast rocks fall is in growth.ts.
 */
import { armed } from './guns.ts';
import { can, weaker, type Grown } from './growth.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { hurl } from './doll.ts';
import { knows, lacks } from './known.ts';
import { awe, breach, drain, fling, lucid, spend } from './lucid.ts';
import { clamp, cos, length, length3, sin } from './math.ts';
import { believe, feel, NOBODY, PLAYER, sideOf } from './mind.ts';
import { headOf, hit, unhelm, type Person } from './people.ts';
import { DT } from './player.ts';
import { ring, tire, wheel } from './powers.ts';
import { mindAhead } from './spike.ts';
import { dent, hullAhead } from './vehicles.ts';
import { eyesOf, tell, tellHand, type World } from './world.ts';

interface Point { x: number; y: number; z: number }
/** One in the hand. `full` is how far it has gathered, and `much` what its focus was worth. */
export interface Held { t: number; full: number; much: number; let: boolean }
/** One that is out there: on its way, or closing when `shut` is over 0. */
export interface Hole extends Point { vx: number; vy: number; vz: number; t: number; shut: number; size: number; much: number; ate: number; had: Set<number> }
/** Where rocks come down, and the hole above it they come through. `who` is whom it follows, or nobody. */
export interface Sky extends Point { who: number; t: number; next: number; from: Point; found: boolean; strains: boolean }
export interface Meteor extends Point { id: number; dx: number; dy: number; dz: number; t: number; much: number }
export interface Orb {
  held: Held | null;
  out: Hole[];
  sky: Sky | null;
  rocks: Meteor[];
  want: number;
  /** Counts the rocks. */
  many: number;
}
export const newOrb = (): Orb => ({ held: null, out: [], sky: null, rocks: [], want: 0, many: 0 });
/** Whether the right hand has it. */
export const gathers = (w: World): boolean => w.powers.orb.held !== null || w.powers.orb.sky !== null;

const COST = { orb: 0.2, rock: 0.058 } as const;
/** A short press gathers for this long, in ticks, and throws what there is by then. */
const LEAST = 11;
export const SPEED = 27;
/** So long it flies, in ticks. */
const LASTS = 130;
/** From touching something until it lets go. */
export const SHUTS = 26;
const REST = 26;
/** How long after it is full the hole leaves for the sky, in ticks. */
const LEAVES = 12;
/** How far off rocks can be called down, and how fast they come. */
export const FAR = 90;
export const FALLS = 38;
/** How wide a rock hits, and how far beside the middle. */
const ROCK = 3.4;
const STRAY = 2.4;

const ahead = (input: InputFrame): [number, number, number] => {
  const flat = cos(input.pitch);
  return [-sin(input.yaw) * flat, sin(input.pitch), -cos(input.yaw) * flat];
};
/** Where the middle of somebody is. */
function middle(p: Person): [number, number, number] {
  if (p.limp) return [p.limp.doll.p[0], p.limp.doll.p[1], p.limp.doll.p[2]];
  return [p.x, p.y + (p.kind.flies ? 0 : 1.05), p.z];
}
/** Where it is in the hand, for what leaves it. */
export function palmOf(w: World, yaw: number, pitch: number): [number, number, number] {
  const [ex, ey, ez] = eyesOf(w);
  const flat = cos(pitch);
  return [ex - sin(yaw) * flat * 0.6 + cos(yaw) * 0.24, ey + sin(pitch) * 0.6 - 0.16, ez - cos(yaw) * flat * 0.6 - sin(yaw) * 0.24];
}

/** They know who that was, unless they were in no state to look. */
function told(w: World, p: Person): void {
  if (p.down || p.kind.flies) return;
  if (sideOf(p.mind, PLAYER) !== 'friend') p.mind.sides.set(PLAYER, 'foe');
  believe(p.mind, PLAYER, w.player.x, w.player.y, w.player.z, 0.9, w.tick);
  if (!p.mind.trained) feel(p.mind, 'fear', 0.8, PLAYER);
}

// --- The hand ---

export function stepOrb(w: World, input: InputFrame): void {
  const { powers: s, player: me } = w;
  const o = s.orb;
  if (o.want > 0) o.want--;
  const free = lucid(w) && !me.gone && !me.climb && !w.race.run && !s.echo;
  if (me.pressed & BUTTON.orb && !wheel(s)) o.want = 10;
  if (!free) {
    // Whatever takes your hands away takes it along.
    if (o.held) tell(w, 'seal', 1, me.x, me.y + 1.3, me.z, PLAYER);
    if (o.sky) close(w, o.sky);
    o.held = null;
    o.want = 0;
    return;
  }
  if (o.want > 0 && !o.held && !o.sky && s.rest.right === 0 && !s.draft && !s.dream && !s.swell && s.grip?.hand !== 'right' && !s.flow) {
    o.want = 0;
    if (!knows(w, 'orb')) return lacks(w, 'orb');
    o.held = { t: 0, full: 0, much: spend(w, COST.orb), let: false };
    tellHand(w, 'conjure', o.held.much, me.x, me.y + 1.4, me.z, PLAYER, 'right');
    awe(w, 0.6);
    ring(w, 18);
  }
  if (o.held) gather(w, input, o.held);
  else if (o.sky) call(w, input, o.sky);
}

function gather(w: World, input: InputFrame, h: Held): void {
  const { powers: s, player: me, growth } = w;
  const { conjure } = growth.now;
  h.t++;
  h.full = Math.min(1, h.t / conjure);
  if (!(me.held & BUTTON.orb)) h.let = true;
  if (h.let && h.t >= Math.min(LEAST, conjure)) return toss(w, input, h);
  if (h.let || h.t < conjure + LEAVES || !can(growth, s.basic, 'meteors')) return;
  s.orb.held = null;
  const sky: Sky = { x: 0, y: 0, z: 0, who: NOBODY, t: 0, next: 16, from: { x: 0, y: 0, z: 0 }, found: false, strains: h.much < 1 };
  s.orb.sky = sky;
  seek(w, input, sky);
  tellHand(w, 'summon', 1, sky.from.x, sky.from.y, sky.from.z, PLAYER, 'right');
}

/** It goes to whatever is under the crosshair, and whoever stands close to that line. */
function toss(w: World, input: InputFrame, h: Held): void {
  const { powers: s, player: me } = w;
  const [x, y, z] = palmOf(w, input.yaw, input.pitch), [ex, ey, ez] = eyesOf(w), [dx, dy, dz] = ahead(input);
  const p = mindAhead(w, { ...input, help: Math.max(0.03, input.help ?? 0) }, 60);
  const t = w.space.ray(ex, ey, ez, dx, dy, dz, 60)?.t ?? 60;
  const [tx, ty, tz] = p ? [p.x, headOf(p) - 0.45, p.z] : [ex + dx * t, ey + dy * t, ez + dz * t];
  let [vx, vy, vz] = [tx - x, ty - y, tz - z];
  const l = length3(vx, vy, vz);
  // Right before a wall the hand is closer to it than the eyes.
  if (l < 1) [vx, vy, vz] = [dx, dy, dz];
  else [vx, vy, vz] = [vx / l, vy / l, vz / l];
  const inside = !w.space.clear(ex, ey, ez, x, y, z), at = inside ? { x: ex, y: ey, z: ez } : { x, y, z };
  s.orb.held = null;
  s.orb.out.push({ ...at, vx: vx * SPEED, vy: vy * SPEED, vz: vz * SPEED, t: 0, shut: 0, size: 0.45 + 0.55 * h.full, much: h.much, ate: 0, had: new Set() });
  tire(w, 'right', REST);
  tellHand(w, 'orb', 0.45 + 0.55 * h.full, at.x, at.y, at.z, PLAYER, 'right');
  tell(w, 'boom', 0.3, me.x, me.y + 1.3, me.z, PLAYER, 12);
  if (!me.grounded && !me.flying) Object.assign(me, { vx: me.vx - vx * 2, vz: me.vz - vz * 2 });
}

// --- Out there ---

const grown = (w: World, much: number): Grown => (much < 1 ? weaker(w.growth.now) : w.growth.now);
/** How far it pulls. */
export const wellOf = (w: World, h: Hole): number => grown(w, h.much).well * (0.55 + 0.45 * h.size) * (1 + Math.min(8, h.ate) * 0.05);

export function stepHoles(w: World): void {
  const { orb } = w.powers;
  for (const h of orb.out.slice()) {
    h.t++;
    const well = wellOf(w, h);
    if (h.shut > 0) {
      draw(w, h, well * 1.25, 1 - h.shut / SHUTS);
      if (--h.shut === 0) {
        orb.out.splice(orb.out.indexOf(h), 1);
        nova(w, h, well);
      }
      continue;
    }
    draw(w, h, well, 0);
    fly(w, h);
  }
  for (const m of orb.rocks.slice()) fall(w, m);
}

function fly(w: World, h: Hole): void {
  const far = SPEED * DT, [dx, dy, dz] = [h.vx / SPEED, h.vy / SPEED, h.vz / SPEED];
  const wall = w.space.ray(h.x, h.y, h.z, dx, dy, dz, far + 0.25);
  const hull = hullAhead(w, h.x, h.y, h.z, dx, dy, dz, far + 0.25);
  const go = Math.max(0, Math.min(far, (wall?.t ?? 99) - 0.25, (hull?.t ?? 99) - 0.25));
  h.x += dx * go;
  h.y += dy * go;
  h.z += dz * go;
  let met: Person | null = null;
  for (const p of w.people) {
    if (p.down || p.gone || p.ridden || p.aboard) continue;
    const reach = 0.5 + 0.25 * h.size, top = p.kind.flies ? 0.4 : headOf(p) - p.y + 0.2;
    if (length(p.x - h.x, p.z - h.z) < reach && h.y > p.y - 0.4 && h.y < p.y + top) met = p;
  }
  if (!met && !wall && !hull && h.t < LASTS) return;
  const door = wall && w.space.doors.find((d) => wall.box === d.box && !d.wide);
  if (door) breach(w, door);
  if (met) hit(w, met, { hurt: 30 * grown(w, h.much).bang * h.size, daze: 60, dx: dx * 0.3, dz: dz * 0.3, by: PLAYER });
  h.shut = SHUTS;
  tell(w, 'fold', h.size, h.x, h.y, h.z, met?.id ?? NOBODY);
}

/** Everything near falls toward it, the harder the closer. `closing` is how far it has closed. */
function draw(w: World, h: Hole, well: number, closing: number): void {
  for (let i = w.shots.length - 1; i >= 0; i--) {
    const o = w.shots[i];
    if (o.by === PLAYER || o.held || length3(o.x - h.x, o.y - h.y, o.z - h.z) > well * 0.8) continue;
    w.shots.splice(i, 1);
    h.ate += o.shell ? 4 : 1;
    tell(w, 'gulp', 1, o.x, o.y, o.z, NOBODY);
  }
  const strong = closing > 0 ? 1.7 : 1;
  for (const p of w.people) {
    if (p.gone || p.ridden || p.aboard || (p.down && !p.limp) || p.borne === 'held') continue;
    const [px, py, pz] = middle(p), [x, y, z] = [h.x - px, h.y - py, h.z - pz], l = Math.max(0.4, length3(x, y, z));
    if (l > well || !w.space.clear(h.x, h.y, h.z, px, py + 0.3, pz)) continue;
    const near = 1 - l / well, g = (26 + 70 * near) * strong * DT;
    if (p.limp) {
      // Close to the middle they go around it, and don't shoot out on the other side.
      const slow = l < 1.3 ? 0.86 : 0.975, { doll } = p.limp;
      for (let i = 0; i < doll.n * 3; i++) doll.v[i] *= slow;
      hurl(doll, (x / l) * g, (y / l) * g + 9 * DT, (z / l) * g);
      p.daze = Math.max(p.daze, 50);
    } else if (p.kind.flies) {
      p.vx += (x / l) * g;
      p.vy += (y / l) * g;
      p.vz += (z / l) * g;
    } else if (near > 0.3 || closing > 0) {
      // Off their feet, and after it.
      if (!h.had.has(p.id)) hit(w, p, { hurt: 6, daze: 60, dx: x / l, dz: z / l, by: PLAYER });
      h.had.add(p.id);
      told(w, p);
      fling(w, p, (x / l) * 5 + h.vx * 0.16, 2.6 + (y / l) * 4, (z / l) * 5 + h.vz * 0.16);
    } else {
      p.vx += (x / l) * g;
      p.vz += (z / l) * g;
      p.daze = Math.max(p.daze, 6);
    }
  }
}

/** It lets go of everything it took. */
function nova(w: World, h: Hole, well: number): void {
  const { bang } = grown(w, h.much), full = h.size * (1 + Math.min(8, h.ate) * 0.08);
  tell(w, 'nova', full * h.much, h.x, h.y, h.z, NOBODY);
  shatter(w, h, well, 150 * bang * full, (6 + 6 * full) * Math.sqrt(bang));
  const floor = w.space.floor(h.x, h.y + 0.2, h.z, 0.3);
  if (h.y - floor < 1.6) tell(w, 'crater', 18 + 9 * full * bang, h.x, floor, h.z, NOBODY);
  awe(w, 1);
}

/** Whoever is near one point gets hurt and thrown, and things get dents. You only get thrown. */
function shatter(w: World, at: Point, wide: number, hurt: number, fast: number): void {
  tell(w, 'boom', 1, at.x, at.y, at.z, PLAYER, 30);
  for (const v of w.alarm.vehicles) {
    const l = length3(v.x - at.x, v.y + 1 - at.y, v.z - at.z);
    if (l < wide + 2 && v.phase !== 'come') dent(w, v, hurt * 0.75 * (1 - l / (wide + 3)) + 8, at.x, at.y, at.z);
  }
  for (const p of w.people) {
    if (p.gone || p.ridden || p.aboard || (p.down && !p.limp)) continue;
    const [px, py, pz] = middle(p), [x, y, z] = [px - at.x, py - at.y, pz - at.z], l = Math.max(0.35, length3(x, y, z));
    if (l > wide || !w.space.clear(at.x, at.y, at.z, px, py + 0.3, pz)) continue;
    const near = clamp(1.35 * (1 - l / wide), 0.15, 1), was = p.down;
    if (!was) {
      unhelm(w, p);
      hit(w, p, { hurt: hurt * near, daze: 70, dx: x / l, dz: z / l, by: PLAYER });
      told(w, p);
    }
    p.soak = Math.min(p.down ? 1 : 0.92, p.soak + 0.3 + 0.6 * near);
    if (p.kind.flies) Object.assign(p, { vx: p.vx + (x / l) * fast * near, vy: p.vy + 2, vz: p.vz + (z / l) * fast * near });
    else fling(w, p, (x / l) * fast * (0.35 + 0.65 * near), 3 + 4.5 * near, (z / l) * fast * (0.35 + 0.65 * near));
  }
  for (const d of w.space.doors) {
    const [x, y, z] = [(d.def.x0 + d.def.x1) / 2, d.def.y0 + 1, (d.def.z0 + d.def.z1) / 2];
    if (!d.wide && !d.locked && length3(x - at.x, y - at.y, z - at.z) < wide * 0.6) breach(w, d);
  }
  const { player: me } = w, [x, y, z] = [me.x - at.x, me.y + 0.9 - at.y, me.z - at.z], l = Math.max(0.4, length3(x, y, z));
  if (l > wide || me.gone || me.flying || w.powers.ride || !w.space.clear(at.x, at.y, at.z, me.x, me.y + 1, me.z)) return;
  const near = 1 - l / wide;
  Object.assign(me, { vx: me.vx + (x / l) * fast * near, vz: me.vz + (z / l) * fast * near, vy: Math.max(me.vy, 0) * 0.5 + (3 + fast * 0.8) * near, grounded: false, offGround: 30 });
}

// --- The sky ---

/** Where rocks should land, and a hole with nothing between it and that place. */
function seek(w: World, input: InputFrame, k: Sky): void {
  const [ex, ey, ez] = eyesOf(w), [dx, dy, dz] = ahead(input);
  // Whoever it has, it keeps for as long as you look there roughly.
  let p: Person | null = k.who > 0 ? w.people[k.who - 1] : null;
  if (p) {
    const [px, py, pz] = middle(p), [x, y, z] = [px - ex, py - ey, pz - ez], l = Math.max(0.5, length3(x, y, z));
    if (p.gone || p.down || l > FAR || (x * dx + y * dy + z * dz) / l < 0.985 - 0.5 / l) p = null;
  }
  p ??= mindAhead(w, { ...input, help: Math.max(0.08, input.help ?? 0) }, FAR);
  const hull = hullAhead(w, ex, ey, ez, dx, dy, dz, FAR), t = Math.min(w.space.ray(ex, ey, ez, dx, dy, dz, FAR)?.t ?? FAR, hull?.t ?? FAR);
  // Looking at the street in front of you means the street, and not somebody small far behind it.
  if (p && t < length3(p.x - ex, p.y - ey, p.z - ez) * 0.55) p = null;
  k.who = p?.id ?? NOBODY;
  let to: [number, number, number];
  if (p) to = [p.x, p.kind.flies ? p.y : Math.max(p.y - 3, w.space.floor(p.x, p.y + 0.3, p.z, 0.2)), p.z];
  else {
    const [x, y, z] = [ex + dx * (t - 0.3), ey + dy * (t - 0.3), ez + dz * (t - 0.3)];
    // Into the sky or at a wall it is whatever lies below.
    const floor = hull ? -Infinity : w.space.floor(x, y + 0.2, z, 0.2);
    to = [x, floor > y - 60 ? floor : y, z];
  }
  // A new place at once, and the same one softly.
  const soft = !k.found || length3(to[0] - k.x, to[1] - k.y, to[2] - k.z) > 14 ? 1 : 0.25;
  k.x += (to[0] - k.x) * soft;
  k.y += (to[1] - k.y) * soft;
  k.z += (to[2] - k.z) * soft;
  if (k.found && soft < 1 && k.t % 8 !== 0) return;
  const open = (x: number, y: number, z: number): boolean => w.space.clear(x, y, z, k.x, k.y + 0.7, k.z);
  if (k.found && soft < 1 && length(k.from.x - k.x, k.from.z - k.z) < 32 && open(k.from.x, k.from.y, k.from.z)) return;
  // From behind them where that goes, so that you see it come. Under a roof it opens under the roof.
  const l = Math.max(1, length(k.x - ex, k.z - ez)), [ax, az] = [(k.x - ex) / l, (k.z - ez) / l];
  // Far enough back and low enough that it stands in the upper part of the view while you aim below it.
  const back = Math.min(24, 12 + l * 0.2), high = clamp(0.44 * (l + back) + ey - k.y, 12, 34);
  k.found = false;
  for (const [out, side, up] of [[back, 0, high], [back * 0.85, back * 0.5, high], [back * 0.85, -back * 0.5, high], ...SPOTS] as const) {
    const [x, y, z] = [k.x + ax * out - az * side, k.y + up, k.z + az * out + ax * side];
    if (!open(x, y, z)) continue;
    Object.assign(k, { found: true, from: { x, y, z } });
    return;
  }
}
/** Beyond, aside and above, in meters, for where that is built over. */
const SPOTS: readonly (readonly [number, number, number])[] = [
  [9, 9, 22], [9, -9, 22], [0, 13, 22], [0, -13, 22], [-9, 0, 22], [0, 0, 22],
  [6, 0, 13], [0, 7, 13], [0, -7, 13], [-5, 0, 13], [0, 0, 13], [3, 0, 6], [-3, 0, 6], [0, 0, 6], [1, 0, 2.6], [-1, 0, 2.6], [0, 0, 2.6],
];

function call(w: World, input: InputFrame, k: Sky): void {
  const { player: me, powers: s } = w;
  k.t++;
  if (!(me.held & BUTTON.orb)) return close(w, k);
  seek(w, input, k);
  if (--k.next > 0) return;
  if (!k.found) {
    k.next = 6;
    return;
  }
  drain(w, COST.rock, k.strains);
  if (me.lift === 0 && !k.strains) {
    tellHand(w, 'spent', 1, me.x, me.y + 1.2, me.z, PLAYER, 'right');
    return close(w, k);
  }
  const now = grown(w, k.strains ? 0.5 : 1);
  k.next = Math.round(now.hail * (k.strains ? 1.5 : 1));
  // The first comes straight at them, and ahead of them if they run.
  const p = k.who > 0 ? w.people[k.who - 1] : null, r = s.orb.many++ % 3 === 0 ? 0.3 : STRAY * Math.sqrt(w.rng.next()), turn = w.rng.next() * Math.PI * 2;
  const l = length3(k.x - k.from.x, k.y - k.from.y, k.z - k.from.z), soon = Math.min(0.7, l / FALLS);
  const aim = { x: k.x + cos(turn) * r + (p?.vx ?? 0) * soon, y: k.y + (p?.kind.flies ? 0 : 0.3), z: k.z + sin(turn) * r + (p?.vz ?? 0) * soon };
  const wide = Math.min(4, (k.from.y - k.y) * 0.3), from = { x: k.from.x + w.rng.range(-wide, wide), y: k.from.y + w.rng.range(-0.4, 0.4) * wide, z: k.from.z + w.rng.range(-wide, wide) };
  if (!w.space.clear(from.x, from.y, from.z, aim.x, aim.y + 0.4, aim.z)) Object.assign(from, k.from);
  const [x, y, z] = [aim.x - from.x, aim.y - from.y, aim.z - from.z], far = Math.max(0.5, length3(x, y, z));
  s.orb.rocks.push({ id: s.orb.many, ...from, dx: x / far, dy: y / far, dz: z / far, t: 0, much: k.strains ? 0.5 : 1 });
  tell(w, 'meteor', 1, from.x, from.y, from.z, PLAYER);
  if (s.orb.many % 4 === 1) awe(w, 0.7);
}

function close(w: World, k: Sky): void {
  w.powers.orb.sky = null;
  tire(w, 'right', REST);
  tellHand(w, 'seal', 1, k.from.x, k.from.y, k.from.z, PLAYER, 'right');
}

function fall(w: World, m: Meteor): void {
  const { rocks } = w.powers.orb, far = FALLS * DT;
  m.t++;
  const wall = w.space.ray(m.x, m.y, m.z, m.dx, m.dy, m.dz, far), hull = hullAhead(w, m.x, m.y, m.z, m.dx, m.dy, m.dz, far);
  const go = Math.min(far, wall?.t ?? far, hull?.t ?? far);
  m.x += m.dx * go;
  m.y += m.dy * go;
  m.z += m.dz * go;
  const met = w.people.some((p) => !p.down && !p.gone && !p.aboard && length(p.x - m.x, p.z - m.z) < 0.6 && m.y > p.y - 0.3 && m.y < p.y + (p.kind.flies ? 0.6 : 1.8));
  if (!wall && !hull && !met && m.t < 240) return;
  rocks.splice(rocks.indexOf(m), 1);
  if (m.t >= 240) return;
  const { bang } = grown(w, m.much), at = { x: m.x - m.dx * 0.25, y: m.y - m.dy * 0.25, z: m.z - m.dz * 0.25 };
  tell(w, 'meteorite', bang, at.x, at.y, at.z, NOBODY);
  shatter(w, at, ROCK * Math.sqrt(0.5 + 0.5 * bang), 95 * bang, 8 * Math.sqrt(bang));
  if (wall && wall.ny > 0.7) tell(w, 'crater', 21 + 4 * bang, at.x, m.y, at.z, NOBODY);
}
