/**
 * Vivid: what people no longer let themselves feel stays behind in the air, as color. A telepath gathers it and gives it
 * back, all at once. That is what flies off your hands.
 *
 *   burst  a wide blast at close range. Whoever it finds feels everything in one moment, and it throws them. Later on,
 *          lightning leaves them and carries what they felt from one person to the next
 *   pour   a stream for as long as you hold on. It fills people up, and who is full runs over onto everybody beside them
 *
 * With `powers.basic` both are on the right hand: a press is the burst, and holding on pours. Both are paid out of
 * `player.lift`, like everything in lucid.ts. Your hands take on the color of whoever fell last.
 */
import { can, weaker } from './growth.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { hurl } from './doll.ts';
import { knows, lacks } from './known.ts';
import { awe, breach, drain, fling, lucid, refund, spend } from './lucid.ts';
import { clamp, cos, length, length3, sin } from './math.ts';
import { believe, feel, NOBODY, PLAYER, sideOf, type Feeling } from './mind.ts';
import { headOf, hit, unhelm, type Person } from './people.ts';
import { DT } from './player.ts';
import { gathers } from './orb.ts';
import { idle, tire, type Side } from './powers.ts';
import { eyesOf, tell, tellHand, type World } from './world.ts';

/** A hand that pours, or is about to: ticks below 0 are the moment between the burst and the stream. `strains` when it began without focus. */
export interface Flow { hand: Side; t: number; strains: boolean; by: number }

/** How wide each is, as the cosine of the angle. How far they reach is in growth.ts: 13 and 11 meters at the plain level. */
const BURST_WIDE = 0.925;
const POUR_WIDE = 0.965;
const COST = { burst: 0.13, pour: 0.0042 } as const;
/** Between two bursts, in ticks, and from a burst to the stream. */
const BURST_REST = 32;
const GAP = 15;
/** What the stream puts into somebody close by, per tick. About a second until they are full. */
const FILL = 0.016;
/** How far somebody full runs over. */
export const SPILL = 3.2;
/** How fast it fades out of somebody awake. Who lies there keeps it. */
const FADE = 0.0016;

const ahead = (input: InputFrame): [number, number, number] => {
  const flat = cos(input.pitch);
  return [-sin(input.yaw) * flat, sin(input.pitch), -cos(input.yaw) * flat];
};

interface Found { p: Person; l: number; x: number; y: number; z: number; near: number }
/** Everybody in front of the hand, the nearest first. `near` is 1 right before you and 0 at the end of its reach. */
function inFront(w: World, input: InputFrame, far: number, wide: number): Found[] {
  const [ex, ey, ez] = eyesOf(w);
  const [dx, dy, dz] = ahead(input);
  const out: Found[] = [];
  for (const p of w.people) {
    if (p.gone || p.ridden || (p.down && !p.limp)) continue;
    const [x, y, z] = [p.x - ex, (p.kind.flies ? p.y : p.down ? p.y + 0.2 : headOf(p) - 0.5) - ey, p.z - ez];
    const l = Math.max(0.3, length3(x, y, z));
    if (l > far) continue;
    // A body has a width, which counts for more up close.
    const along = (x * dx + y * dy + z * dz) / l;
    if (along < wide - 0.14 / l || along < 0.2) continue;
    if (!w.space.clear(ex, ey, ez, p.x, p.y + (p.down ? 0.3 : 1.2), p.z) && !w.space.clear(ex, ey, ez, p.x, headOf(p), p.z)) continue;
    out.push({ p, l, x: x / l, y: y / l, z: z / l, near: 1 - l / far });
  }
  return out.toSorted((a, b) => a.l - b.l);
}

/** They know who that was. */
function told(w: World, p: Person): void {
  if (p.down || p.kind.flies) return;
  if (sideOf(p.mind, PLAYER) !== 'friend') p.mind.sides.set(PLAYER, 'foe');
  believe(p.mind, PLAYER, w.player.x, w.player.y, w.player.z, 0.9, w.tick);
  if (!p.mind.trained) feel(p.mind, 'fear', 0.7, PLAYER);
}

/** What they held back is out, and your hands have it now. */
function released(w: World, p: Person): void {
  p.soak = 1;
  if (p.kind.flies) return;
  const { what } = p.mind.feels;
  w.powers.hue = what;
  tell(w, 'release', 1, p.x, headOf(p), p.z, p.id, 0, what);
}

export function burst(w: World, input: InputFrame, hand: Side): void {
  const { player: me, powers: s } = w;
  const left = spend(w, COST.burst);
  tire(w, hand, BURST_REST);
  // Held, it goes on as a stream, unless the stream has a button of its own.
  if (s.left !== 'pour' && s.by[hand] === BUTTON[hand] && knows(w, 'pour')) s.flow = { hand, t: -GAP, strains: left < 1, by: BUTTON[hand] };
  const [dx, dy, dz] = ahead(input);
  const [ex, ey, ez] = eyesOf(w);
  const { burst: far, bang } = left < 1 ? weaker(w.growth.now) : w.growth.now;
  const found = inFront(w, input, far, BURST_WIDE);
  const wall = w.space.ray(ex, ey, ez, dx, dy, dz, far);
  const reach = found[0]?.l ?? wall?.t ?? far;
  w.happened.push({ what: 'bloom', how: left, x: ex + dx * reach, y: ey + dy * reach, z: ez + dz * reach, who: found[0]?.p.id ?? PLAYER, hand, feeling: s.carry?.what ?? s.hue ?? undefined });
  tell(w, 'boom', 0.5, me.x, me.y + 1.3, me.z, PLAYER, 15);
  for (const { p, x, y, z, near } of found) {
    const much = clamp(near * 1.75, 0.12, 1);
    const was = p.down;
    if (!was) hit(w, p, { hurt: 115 * much * bang, daze: 30 + 30 * much, dx: x, dz: z, by: PLAYER });
    // Almost full. It takes a drop more until they run over.
    p.soak = Math.min(0.92, p.soak + 0.35 + much * 0.65);
    if (much > 0.45) unhelm(w, p);
    if (!p.kind.flies && (much > 0.6 || was)) fling(w, p, x * (3 + 10 * much) * bang, (1.8 + 2.6 * much) * (0.5 + 0.5 * bang) + Math.max(0, y) * 5, z * (3 + 10 * much) * bang);
    if (p.down && !was) released(w, p);
    else told(w, p);
  }
  const door = w.space.doors.find((d) => wall?.box === d.box && !d.wide);
  if (door && wall!.t < 4.5) breach(w, door);
  // It kicks. In the air, or against the ground close by, it carries you.
  const close = wall ? clamp(1 - wall.t / 5, 0, 1) : 0;
  const kick = me.grounded ? 1.2 : 3.5;
  if (!me.flying) {
    me.vx -= dx * (kick + close * 4);
    me.vz -= dz * (kick + close * 4);
    if (close > 0 && dy < -0.5) Object.assign(me, { vy: Math.max(me.vy, 0) * 0.5 - dy * close * 11 * (0.6 + 0.4 * bang), grounded: false, offGround: 30 });
  }
  awe(w, 0.8, found[0]?.p.id ?? NOBODY);
  if (w.growth.moves.has('arc')) strikeOut(w, found.map((f) => f.p));
}

/**
 * Chain lightning, which a burst learns halfway up. It leaves the nearest few it hit, each with what that one feels, and
 * jumps to whoever is nearest, who then feels the same. Nobody is struck twice, and every jump is a little weaker.
 */
export interface Arc { from: number; left: number; t: number; much: number; what: Feeling; struck: Set<number> }
/** Ticks from one to the next, how many of them it leaves at once, and what every jump takes off. */
const HOPS = 5;
const FORKS = 3;
const WEARS = 0.9;
function strikeOut(w: World, hit: readonly Person[]): void {
  const struck = new Set(hit.map((p) => p.id)), from = hit.slice(0, FORKS);
  const jumps = Math.round(w.growth.now.jumps);
  from.forEach((p, i) => {
    const left = Math.floor((jumps + from.length - 1 - i) / from.length);
    if (left > 0) w.powers.arcs.push({ from: p.id, left, t: HOPS + i * 2, much: 1, what: p.mind.feels.what, struck });
  });
}
const chest = (p: Person): number => p.y + (p.kind.flies ? 0 : p.down ? 0.3 : 1.2);
function stepArcs(w: World): void {
  const { jump, bang } = w.growth.now;
  for (const arc of w.powers.arcs.slice()) {
    if (--arc.t > 0) continue;
    const p = w.people[arc.from - 1];
    let next: Person | null = null, best = jump;
    for (const o of w.people) {
      if (o.gone || o.down || o.ridden || arc.struck.has(o.id)) continue;
      const l = length3(o.x - p.x, chest(o) - chest(p), o.z - p.z);
      if (l < best && w.space.clear(p.x, chest(p) + 0.2, p.z, o.x, chest(o), o.z)) [next, best] = [o, l];
    }
    if (next) {
      const { x, z } = p, l = Math.max(0.3, length(next.x - x, next.z - z)), [dx, dz] = [(next.x - x) / l, (next.z - z) / l];
      arc.struck.add(next.id);
      tell(w, 'arc', arc.much, next.x, chest(next), next.z, p.id, 10, arc.what);
      feel(next.mind, arc.what, 0.8, PLAYER);
      hit(w, next, { hurt: 75 * bang * arc.much, daze: 50, dx, dz, by: PLAYER });
      next.soak = Math.min(0.92, next.soak + 0.5 * arc.much);
      if (next.down) {
        if (!next.kind.flies) fling(w, next, dx * 3.5 * arc.much, 3, dz * 3.5 * arc.much);
        released(w, next);
      } else told(w, next);
      Object.assign(arc, { from: next.id, left: arc.left - 1, t: HOPS, much: arc.much * WEARS });
    }
    if (!next || arc.left === 0) w.powers.arcs.splice(w.powers.arcs.indexOf(arc), 1);
  }
}

export function pour(w: World, _input: InputFrame, hand: Side): void {
  w.powers.flow = { hand, t: 0, strains: w.player.lift < 0.04, by: w.powers.by[hand] };
}

/** Full, and then some. It goes over onto whoever stands close, and from them onto the next. */
function overflow(w: World, p: Person): void {
  const floods = can(w.growth, w.powers.basic, 'flood');
  tell(w, 'brim', floods ? 1 : 0.4, p.x, p.y + 1.1, p.z, p.id, floods ? 12 : 6, p.mind.feels.what);
  // Before that is learned it stays with whoever it filled.
  if (floods) for (const o of w.people) {
    if (o === p || o.gone || o.down || o.ridden) continue;
    const [x, y, z] = [o.x - p.x, o.y - p.y, o.z - p.z];
    const l = Math.max(0.3, length3(x, y, z));
    if (l > SPILL || !w.space.clear(p.x, p.y + 1.2, p.z, o.x, o.y + 1.2, o.z)) continue;
    const much = 1 - l / (SPILL + 1);
    hit(w, o, { hurt: 22 * much, daze: 46, dx: x / l, dz: z / l, by: PLAYER });
    o.soak = Math.min(1.2, o.soak + 0.75 * much);
    told(w, o);
  }
  const from = length(p.x - w.player.x, p.z - w.player.z) || 1;
  hit(w, p, { hurt: 999, daze: 90, dx: (p.x - w.player.x) / from, dz: (p.z - w.player.z) / from, by: PLAYER });
  unhelm(w, p);
  released(w, p);
  // Learned: what they let go of isn't all lost to you.
  if (w.growth.moves.has('siphon')) refund(w, 0.24, p.x, p.y + 1.2, p.z);
}

/** The stream by its own button. It waits for the hand to be done with what it does. */
function ask(w: World): void {
  const { powers: s, player: me } = w;
  if (me.pressed & BUTTON.pour) s.pours = true;
  if (!(me.held & BUTTON.pour)) s.pours = false;
  if (!s.pours || s.flow || s.rest.right > 0 || s.grip || s.draft || s.dream || s.swell || gathers(w) || !idle(w) || !lucid(w) || me.gone || me.climb) return;
  s.pours = false;
  if (!knows(w, 'pour')) return lacks(w, 'pour');
  s.flow = { hand: 'right', t: 0, strains: me.lift < 0.04, by: BUTTON.pour };
}

export function stepVivid(w: World, input: InputFrame): void {
  const { powers: s, player: me } = w;
  ask(w);
  const { flow } = s;
  if (s.arcs.length > 0) stepArcs(w);
  if (flow) {
    flow.t++;
    if (!(me.held & flow.by) || me.gone || s.hushed > 0 || s.ride || me.climb) s.flow = null;
    else if (flow.t > 0) stream(w, input, flow);
  }
  for (const p of w.people) {
    if (p.soak === 0) continue;
    if (p.soak >= 1 && !p.down && !p.gone) overflow(w, p);
    else if (!p.down) p.soak = Math.max(0, p.soak - FADE);
  }
}

function stream(w: World, input: InputFrame, flow: Flow): void {
  const { player: me } = w;
  drain(w, COST.pour, flow.strains);
  if (me.lift === 0 && !flow.strains) {
    w.powers.flow = null;
    return tellHand(w, 'spent', 1, me.x, me.y + 1.2, me.z, PLAYER, flow.hand);
  }
  const [dx, dy, dz] = ahead(input);
  const [ex, ey, ez] = eyesOf(w);
  const { pour: far, fill } = flow.strains ? weaker(w.growth.now) : w.growth.now;
  const found = inFront(w, input, far, POUR_WIDE);
  for (const { p, x, z, near } of found) {
    if (p.limp) hurl(p.limp.doll, x * 0.16, 0.05, z * 0.16);
    if (p.down) {
      p.soak = Math.min(1, p.soak + FILL);
      continue;
    }
    const much = 0.5 + 0.5 * near;
    p.soak = Math.min(1, p.soak + FILL * fill * much * (p.kind.flies ? 2 : 1));
    // They can hardly stand in it, let alone aim.
    if (flow.t % 6 === 0) hit(w, p, { hurt: 2 * much, daze: 16, dx: x * 0.5, dz: z * 0.5, by: PLAYER });
    if (flow.t % 30 === 1) told(w, p);
    if (!p.limp && !p.borne) {
      p.vx += x * 5 * DT;
      p.vz += z * 5 * DT;
    }
  }
  const wall = w.space.ray(ex, ey, ez, dx, dy, dz, far);
  if (flow.t % 4 === 1) tellHand(w, 'pour', wall ? 1 : 0, ex + dx * (wall?.t ?? far), ey + dy * (wall?.t ?? far), ez + dz * (wall?.t ?? far), found[0]?.p.id ?? PLAYER, flow.hand);
  if (flow.t % 40 === 1) awe(w, 0.5, found[0]?.p.id ?? NOBODY);
  // Held at the ground from the air, it lets you down slowly.
  if (!me.grounded && !me.flying && dy < -0.4) me.vy = Math.max(me.vy, me.vy + (-2.2 - me.vy) * 0.12);
}
