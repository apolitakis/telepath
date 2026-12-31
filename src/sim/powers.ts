/**
 * What the two hands can do. A kit has a half for each hand, and halves of different kits work together.
 *
 *   take   pulls the strongest feeling out of a mind. What is left there is its opposite, and what you carry works on you
 *   throw  puts it into another mind, about whoever that mind is looking at. With nothing to throw, it tears out your own
 *   tie    ties two minds together. Whatever happens to one happens to both
 *   knot   ties a mind to you
 *   place  drags where a mind thinks you are to somewhere else
 *   swap   turns friend and foe around in a mind: about whoever you drag it to, or about you
 *   enter  goes behind somebody's eyes, while your body stands empty
 *   twitch makes somebody's hands do their one thing
 *
 * One rule holds for all of them: minds that are tied count as one.
 */
import { BUTTON, type InputFrame } from './input.ts';
import { cos, length, length3, sin } from './math.ts';
import { believe, NOBODY, OPPOSITE, PLAYER, remember, sideOf, STRONG, type Feeling } from './mind.ts';
import { headOf, hit, HEAD, say, shoot, shove, type Person } from './people.ts';
import { DT, PLAIN, type Gait } from './player.ts';
import { moveBody } from './solid.ts';
import { mindAhead } from './spike.ts';
import { eyesOf, tell, tellHand, type World } from './world.ts';

export type HalfId = 'take' | 'throw' | 'tie' | 'knot' | 'place' | 'swap' | 'enter' | 'twitch';
export type Side = 'left' | 'right';

export interface Wire {
  a: number;
  b: number;
  tick: number;
}
/** A belief on its way: which mind, and where the eyes have dragged it. */
export interface Draft {
  who: number;
  half: 'place' | 'swap';
  hand: Side;
  x: number; y: number; z: number;
  /** Who is under the eyes, or the player. */
  to: number;
  held: number;
}
export interface Powers {
  left: HalfId | null;
  right: HalfId | null;
  /** Ticks until each hand can cast again, and how long that was in all. */
  rest: Record<Side, number>;
  rested: Record<Side, number>;
  /** A press waits a few ticks for a hand that is nearly ready. */
  want: Record<Side, number>;
  carry: { what: Feeling; much: number } | null;
  wires: Wire[];
  /** The first of two minds that Tie has hold of, or -1. */
  loose: number;
  draft: Draft | null;
  ride: { who: number; tick: number } | null;
  /** The last mind each hand reached, for the eyes to follow. */
  last: Record<Side, number>;
}

export const REACH = 20;
/** How far a wire goes before it snaps. */
export const TAUT = 22;
/** What a tied mind gets of a wound, and what you get of one through a wire. */
const SHARED = 0.7;
const FELT = 0.3;
/** Carried feelings are gone after about fifteen seconds. */
const FADE = 1 / 900;

export function newPowers(old?: Powers): Powers {
  return {
    left: old?.left ?? null, right: old?.right ?? null, rest: { left: 0, right: 0 }, rested: { left: 1, right: 1 }, want: { left: 0, right: 0 },
    carry: null, wires: [], loose: -1, draft: null, ride: null, last: { left: -1, right: -1 },
  };
}

/** What a carried feeling does to the one who carries it. */
export const CARRIED: Record<Feeling, { speed: number; spike: number; seen: number; loud: number; help: number }> = {
  // Fast and jumpy, and everybody hears you breathe.
  fear: { speed: 1.28, spike: 0.8, seen: 1.1, loud: 1.7, help: 0.7 },
  anger: { speed: 1.08, spike: 1.7, seen: 1.4, loud: 1.3, help: 0.8 },
  calm: { speed: 0.8, spike: 0.6, seen: 0.45, loud: 0.6, help: 1.2 },
  grief: { speed: 0.72, spike: 1, seen: 0.8, loud: 0, help: 1 },
  // Drawn to every mind, and unable to hurt one much.
  longing: { speed: 1, spike: 0.5, seen: 1, loud: 1, help: 2.6 },
};

export function carried(w: World): (typeof CARRIED)[Feeling] | null {
  return w.powers.carry ? CARRIED[w.powers.carry.what] : null;
}

/** How the player moves right now. */
export function gaitOf(w: World, listening: boolean): Gait {
  const c = carried(w);
  const slow = w.powers.draft ? 0.55 : listening ? 0.62 : 1;
  return { speed: (c?.speed ?? 1) * slow, jump: PLAIN.jump, run: slow === 1 };
}

/** Everybody tied to this one, themselves first. The player is 0. */
export function together(w: World, who: number): number[] {
  const all = [who];
  for (let i = 0; i < all.length; i++) for (const { a, b } of w.powers.wires) {
    if (a === all[i] && !all.includes(b)) all.push(b);
    if (b === all[i] && !all.includes(a)) all.push(a);
  }
  return all;
}
const minds = (w: World, p: Person): Person[] => together(w, p.id).filter((id) => id !== PLAYER).map((id) => w.people[id - 1]).filter((o) => !o.down);

/** Puts a feeling into a mind and everybody tied to it. */
export function infect(w: World, p: Person, what: Feeling, much: number, about: number): void {
  for (const o of minds(w, p)) {
    o.mind.feels = { what, much: o === p ? much : Math.max(STRONG + 0.05, much * 0.85), about: about === o.id ? p.id : about };
    o.mind.wants = { do: 'post' };
    o.way = null;
    tell(w, 'soak', much, o.x, headOf(o), o.z, o.id, 0, what);
  }
  if (together(w, p.id).includes(PLAYER) && w.powers.carry?.what !== what) w.powers.carry = { what, much: 0.6 };
}

/** Whom somebody has in mind: the clearest thing in view, closest to where the eyes point. */
function mindful(w: World, p: Person): number {
  let best = NOBODY;
  let most = 0.35;
  const [fx, fz] = [-sin(p.yaw + p.look), -cos(p.yaw + p.look)];
  for (const [who, much] of p.mind.sees) {
    const at = who === PLAYER ? w.player : w.people[who - 1];
    if (who !== PLAYER && w.people[who - 1].down) continue;
    const l = Math.max(0.1, length(at.x - p.x, at.z - p.z));
    const s = much * (0.4 + ((at.x - p.x) * fx + (at.z - p.z) * fz) / l) + 0.6 / (1 + l * 0.3);
    if (s > most) {
      most = s;
      best = who;
    }
  }
  return best;
}

/** A closed mind lets nothing in, and gives you away a little. */
function refuses(w: World, p: Person, hand: Side): boolean {
  if (!p.shut) return false;
  tellHand(w, 'refuse', 1, p.x, headOf(p), p.z, p.id, hand);
  tire(w, hand, 20);
  return true;
}

function tire(w: World, hand: Side, ticks: number): void {
  w.powers.rest[hand] = w.powers.rested[hand] = ticks;
}

/** The mind a hand would reach for. Whoever you ride doesn't count. */
export function aimed(w: World, input: InputFrame): Person | null {
  return mindAhead(w, { ...input, help: (input.help ?? 0.05) * (carried(w)?.help ?? 1) }, REACH, (p) => p.id !== w.powers.ride?.who);
}

export function stepPowers(w: World, input: InputFrame): void {
  const s = w.powers;
  if (s.carry && (s.carry.much -= FADE) < 0.12) s.carry = null;
  for (const hand of ['left', 'right'] as const) {
    if (s.rest[hand] > 0) s.rest[hand]--;
    if (s.want[hand] > 0) s.want[hand]--;
    if (w.player.pressed & BUTTON[hand]) s.want[hand] = 10;
    const half = s[hand];
    if (!half || s.want[hand] === 0 || s.rest[hand] > 0 || s.draft) continue;
    s.want[hand] = 0;
    DO[half](w, input, hand);
  }
  if (s.draft) drag(w, input, s.draft);
  stepWires(w);
  stepRide(w, input);
}

const DO: Record<HalfId, (w: World, input: InputFrame, hand: Side) => void> = {
  take(w, input, hand) {
    const p = aimed(w, input);
    tire(w, hand, p ? 26 : 14);
    if (!p) return nothing(w, input, hand);
    if (refuses(w, p, hand)) return;
    w.powers.last[hand] = p.id;
    const { what } = p.mind.feels;
    let much = 0;
    for (const o of minds(w, p)) {
      const f = o.mind.feels;
      much += f.what === what ? Math.max(0.5, f.much) : 0;
      if (o !== p && f.what !== what) continue;
      // What was under it comes up.
      o.mind.feels = { what: OPPOSITE[f.what], much: 0.78, about: f.about === NOBODY ? mindful(w, o) : f.about };
      o.mind.wants = { do: 'post' };
      o.way = null;
      hit(w, o, { hurt: 0, daze: 24, dx: (w.player.x - o.x) * 0.1, dz: (w.player.z - o.z) * 0.1, by: PLAYER });
    }
    const { carry } = w.powers;
    w.powers.carry = { what, much: Math.min(1.5, much + (carry?.what === what ? carry.much : 0)) };
    tell(w, 'take', much, p.x, headOf(p), p.z, p.id, 0, what);
  },
  throw(w, input, hand) {
    const p = aimed(w, input);
    if (!p) {
      tire(w, hand, 14);
      return nothing(w, input, hand);
    }
    tire(w, hand, 24);
    const s = w.powers;
    let f = s.carry;
    if (!f) {
      // Your own will do. It hurts to tear it out.
      const { player } = w;
      f = { what: player.health < 45 ? 'fear' : w.tick - player.hurtAt < 420 ? 'anger' : 'calm', much: 0.85 };
      if (player.health > 14) w.hurtPlayer(12, PLAYER, 0, 0);
    }
    s.carry = null;
    tell(w, 'throw', f.much, p.x, headOf(p), p.z, p.id, 0, f.what);
    s.last[hand] = p.id;
    if (refuses(w, p, hand)) return;
    hit(w, p, { hurt: 0, daze: 16, dx: (p.x - w.player.x) * 0.1, dz: (p.z - w.player.z) * 0.1, by: NOBODY });
    infect(w, p, f.what, 1, mindful(w, p));
    // What spills over goes to whoever stands close, and a big armful spills far.
    const tied = minds(w, p);
    for (const o of w.people) {
      if (o.down || o.shut || tied.includes(o) || length(o.x - p.x, o.z - p.z) > 1.2 + f.much * 1.6 || Math.abs(o.y - p.y) > 1.5) continue;
      infect(w, o, f.what, 0.7, mindful(w, o));
    }
  },
  tie(w, input, hand) {
    const s = w.powers;
    const p = aimed(w, input);
    if (!p) {
      if (s.loose < 0) return nothing(w, input, hand);
      const at = end(w, s.loose);
      tell(w, 'cut', 0.6, at.x, at.y, at.z, s.loose);
      s.loose = -1;
      return;
    }
    if (refuses(w, p, hand)) return;
    s.last[hand] = p.id;
    if (s.loose === p.id) return;
    if (s.loose < 0 || w.people[s.loose - 1].down) {
      s.loose = p.id;
      tell(w, 'tie', 0.4, p.x, headOf(p), p.z, p.id);
      return;
    }
    wire(w, s.loose, p.id);
    s.loose = -1;
    tire(w, hand, 12);
  },
  knot(w, input, hand) {
    const s = w.powers;
    const p = aimed(w, input);
    if (!p) return nothing(w, input, hand);
    if (refuses(w, p, hand)) return;
    s.last[hand] = p.id;
    tire(w, hand, 16);
    const at = s.wires.findIndex((o) => o.a === PLAYER && o.b === p.id);
    if (at >= 0) {
      s.wires.splice(at, 1);
      tell(w, 'cut', 1, p.x, headOf(p), p.z, p.id);
      return;
    }
    wire(w, PLAYER, p.id);
    // What you carry is theirs now as well.
    if (s.carry) infect(w, p, s.carry.what, 0.9, mindful(w, p));
  },
  place(w, input, hand) {
    draft(w, input, hand, 'place');
  },
  swap(w, input, hand) {
    draft(w, input, hand, 'swap');
  },
  enter(w, input, hand) {
    const s = w.powers;
    const p = aimed(w, input);
    if (!p) {
      if (s.ride) leave(w, false);
      else nothing(w, input, hand);
      tire(w, hand, 14);
      return;
    }
    if (refuses(w, p, hand)) return;
    if (s.ride) w.people[s.ride.who - 1].ridden = false;
    s.last[hand] = p.id;
    s.ride = { who: p.id, tick: w.tick };
    p.ridden = true;
    p.gun.phase = 'down';
    p.call = 0;
    p.says = null;
    p.way = null;
    tire(w, hand, 16);
    tell(w, 'enter', 1, p.x, headOf(p), p.z, p.id);
  },
  twitch(w, input, hand) {
    const s = w.powers;
    // Through somebody's eyes the hands are right there.
    const p = s.ride ? w.people[s.ride.who - 1] : aimed(w, input);
    if (!p) return nothing(w, input, hand);
    if (refuses(w, p, hand)) return;
    s.last[hand] = p.id;
    // Your own hand goes numb meanwhile.
    tire(w, hand, s.ride ? 26 : 80);
    tell(w, 'twitch', 1, p.x, headOf(p), p.z, p.id);
    for (const o of minds(w, p)) o.twitch = o.kind.gun ? 21 : 6;
  },
};

function nothing(w: World, input: InputFrame, hand: Side): void {
  const far = mindAhead(w, input, 60, (p) => p.id !== w.powers.ride?.who);
  const [x, y, z] = eyesOf(w);
  const flat = cos(input.pitch);
  if (far) tellHand(w, 'fizzle', 1, far.x, headOf(far), far.z, far.id, hand);
  else tellHand(w, 'fizzle', 0, x - sin(input.yaw) * flat * 3, y + sin(input.pitch) * 3, z - cos(input.yaw) * flat * 3, PLAYER, hand);
}

// --- Wires ---

const MANY = 5;

function wire(w: World, a: number, b: number): void {
  const s = w.powers;
  if (together(w, a).includes(b)) return;
  if (s.wires.length >= MANY) s.wires.shift();
  s.wires.push({ a, b, tick: w.tick });
  const p = w.people[b - 1];
  tell(w, a === PLAYER ? 'knot' : 'tie', 1, p.x, headOf(p), p.z, b);
}

const end = (w: World, who: number): { x: number; y: number; z: number } => {
  if (who === PLAYER) return { x: w.player.x, y: w.player.y + 1.2, z: w.player.z };
  const p = w.people[who - 1];
  return { x: p.x, y: headOf(p) - 0.25, z: p.z };
};

function stepWires(w: World): void {
  const s = w.powers;
  if (s.loose > 0 && w.people[s.loose - 1].down) s.loose = -1;
  for (let i = s.wires.length - 1; i >= 0; i--) {
    const { a, b } = s.wires[i];
    const [p, q] = [end(w, a), end(w, b)];
    const gone = (a !== PLAYER && w.people[a - 1].down) || w.people[b - 1].down;
    // A door that shuts on it cuts it.
    const cut = w.space.doors.some((d) => !d.wide && d.swing < 0.5 && across(d.def, p, q));
    if (!gone && !cut && length3(p.x - q.x, p.y - q.y, p.z - q.z) < TAUT) continue;
    s.wires.splice(i, 1);
    tell(w, 'cut', 1, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, b);
  }
}

/** Whether the line between two points goes through a door's frame. */
function across(d: { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }, p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }): boolean {
  let [lo, hi] = [0, 1];
  for (const [from, to, a, b] of [[p.x, q.x, d.x0, d.x1], [p.y, q.y, d.y0, d.y1], [p.z, q.z, d.z0, d.z1]]) {
    if (Math.abs(to - from) < 1e-6) {
      if (from < a || from > b) return false;
      continue;
    }
    const [t0, t1] = [(a - from) / (to - from), (b - from) / (to - from)];
    lo = Math.max(lo, Math.min(t0, t1));
    hi = Math.min(hi, Math.max(t0, t1));
  }
  return lo <= hi;
}

/** A wound goes down every wire. Called by whatever hurts somebody, with -1 for the player's own wounds. */
export function share(w: World, who: number, how: { hurt: number; daze: number; dx: number; dz: number; by: number }): void {
  if (w.powers.wires.length === 0 || w.sharing) return;
  w.sharing = true;
  for (const id of together(w, who)) {
    if (id === who) continue;
    if (id === PLAYER) {
      if (how.hurt > 0) w.hurtPlayer(how.hurt * FELT, who, how.dx, how.dz);
      // Your own wounds reach them in full, and then some.
    } else if (!w.people[id - 1].down) {
      const o = w.people[id - 1];
      tell(w, 'share', how.hurt / 20, o.x, headOf(o), o.z, id);
      hit(w, o, { ...how, hurt: how.hurt * (who === PLAYER ? 1.6 : SHARED), by: how.by === PLAYER ? PLAYER : NOBODY });
    }
  }
  w.sharing = false;
}

// --- Lies ---

function draft(w: World, input: InputFrame, hand: Side, half: Draft['half']): void {
  const p = aimed(w, input);
  if (!p) return nothing(w, input, hand);
  if (refuses(w, p, hand)) return;
  w.powers.last[hand] = p.id;
  w.powers.draft = { who: p.id, half, hand, x: p.x, y: p.y, z: p.z, to: PLAYER, held: 0 };
  tell(w, 'draft', 1, p.x, headOf(p), p.z, p.id);
}

/** The place the eyes rest on, on the ground. */
function ground(w: World, input: InputFrame): { x: number; y: number; z: number } {
  const [ex, ey, ez] = eyesOf(w);
  const flat = cos(input.pitch);
  const [dx, dy, dz] = [-sin(input.yaw) * flat, sin(input.pitch), -cos(input.yaw) * flat];
  const seen = w.space.ray(ex, ey, ez, dx, dy, dz, 26)?.t ?? 26;
  // A little off the wall, and then down.
  const t = Math.max(0.5, seen - 0.45);
  const [x, y, z] = [ex + dx * t, ey + dy * t, ez + dz * t];
  const down = w.space.ray(x, y + 0.3, z, 0, -1, 0, 14)?.t ?? 0.3;
  return { x, y: y + 0.3 - down, z };
}

function drag(w: World, input: InputFrame, d: Draft): void {
  const p = w.people[d.who - 1];
  if (p.down || w.player.gone) {
    w.powers.draft = null;
    return;
  }
  d.held++;
  Object.assign(d, ground(w, input));
  const over = mindAhead(w, input, 30, (o) => o !== p);
  d.to = d.half === 'swap' && over ? over.id : PLAYER;
  if (w.player.held & BUTTON[d.hand] && d.held < 600) return;
  w.powers.draft = null;
  tire(w, d.hand, 30);
  if (d.half === 'place') {
    // A quick press puts you behind their back.
    if (d.held < 12) Object.assign(d, behind(w, p));
    for (const o of minds(w, p)) lie(w, o, d);
    tell(w, 'lie', 1, d.x, d.y + 1.2, d.z, p.id);
  } else {
    for (const o of minds(w, p)) turnCoat(w, o, d.to);
    tell(w, 'swap', 1, p.x, headOf(p), p.z, p.id);
  }
}

function behind(w: World, p: Person): { x: number; y: number; z: number } {
  const [dx, dz] = [sin(p.yaw + p.look), cos(p.yaw + p.look)];
  const far = Math.max(1.5, Math.min(7, (w.space.ray(p.x, p.y + 1, p.z, dx, 0, dz, 7.5)?.t ?? 7.5) - 0.5));
  return { x: p.x + dx * far, y: p.y, z: p.z + dz * far };
}

/** You are over there now. The eyes follow the belief, so for a moment they miss the real you. */
function lie(w: World, p: Person, at: { x: number; y: number; z: number }): void {
  const { mind } = p;
  if (mind.wary > 0.8) {
    tell(w, 'refuse', 1, p.x, headOf(p), p.z, p.id);
    return;
  }
  believe(mind, PLAYER, at.x, at.y, at.z, 1, w.tick, true);
  mind.sees.delete(PLAYER);
  p.blind = Math.round(100 * (1 - mind.wary));
  p.gun.phase = 'down';
  p.call = 0;
  p.cover = p.way = null;
  mind.wants = { do: 'post' };
  if (sideOf(mind, PLAYER) === 'foe') say(w, p, 'there');
}

/** Friend becomes foe, and foe becomes friend. It lasts until something contradicts it. */
function turnCoat(w: World, p: Person, about: number): void {
  const { mind } = p;
  if (about === p.id) return;
  if (mind.wary > 0.8) {
    tell(w, 'refuse', 1, p.x, headOf(p), p.z, p.id);
    return;
  }
  // Said twice, it holds longer.
  const told = mind.lies.get(about);
  const was = told?.was ?? sideOf(mind, about);
  const now = was === 'foe' ? 'friend' : 'foe';
  mind.lies.set(about, { was, tick: w.tick });
  mind.sides.set(about, now);
  mind.wants = { do: 'post' };
  p.way = null;
  p.gun.phase = 'down';
  const at = about === PLAYER ? w.player : w.people[about - 1];
  if (now === 'friend') {
    say(w, p, 'friend');
    if (mind.feels.about === about) mind.feels = { ...mind.temper, much: 0.3 };
  } else {
    believe(mind, about, at.x, at.y, at.z, 1, w.tick, false);
    say(w, p, 'there');
  }
}

/** Something happened that a lie can't explain. The mind learns where it came from. */
export function contradict(w: World, p: Person, about: number): void {
  const { mind } = p;
  const l = mind.lies.get(about);
  if (!l) return;
  mind.lies.delete(about);
  mind.sides.set(about, l.was);
  mind.wary = Math.min(1, mind.wary + 0.45);
  remember(mind, 'lied', w.tick, about, p.x, p.y, p.z);
  tell(w, 'doubt', 1, p.x, headOf(p), p.z, p.id);
  say(w, p, 'what');
  if (sideOf(mind, PLAYER) !== 'foe') return;
  // Whoever lied to it left a door open. It looks back through.
  believe(mind, PLAYER, w.player.x, w.player.y, w.player.z, 0.9, w.tick);
}

// --- Riding ---

const HOST_SPEED = 3.9;

/** Back into your own body. `torn` when something threw you out. */
export function leave(w: World, torn: boolean): void {
  const { ride } = w.powers;
  if (!ride) return;
  const p = w.people[ride.who - 1];
  p.ridden = false;
  w.powers.ride = null;
  w.spike.t = Math.min(w.spike.t, 4);
  if (!p.down) hit(w, p, { hurt: 0, daze: 34, dx: 0, dz: 0, by: NOBODY });
  tell(w, 'leave', torn ? 1 : 0.5, w.player.x, w.player.y + 1.6, w.player.z, PLAYER);
}

/** A host who falls throws you out, and that hurts. Checked once everybody has moved. */
export function losesHost(w: World): void {
  const { ride } = w.powers;
  if (!ride || !w.people[ride.who - 1].down) return;
  leave(w, true);
  w.hurtPlayer(20, ride.who, 0, 0);
}

function stepRide(w: World, input: InputFrame): void {
  const { ride } = w.powers;
  if (!ride) return;
  const host = w.people[ride.who - 1];
  if (length(host.x - w.player.x, host.z - w.player.z) > 60) return leave(w, true);
  // Everybody tied to the host walks in step.
  let mx = input.moveX / 127;
  let my = input.moveY / 127;
  const tilt = Math.max(1, length(mx, my));
  mx /= tilt;
  my /= tilt;
  for (const p of minds(w, host)) {
    if (p !== host && (p.daze > 0 || p.twitch > 0)) continue;
    p.yaw = input.yaw;
    p.pitch = input.pitch;
    p.look = 0;
    const [s, c] = [sin(p.yaw), cos(p.yaw)];
    const v = p.daze > 0 ? 0 : (input.buttons & BUTTON.sprint ? HOST_SPEED * 1.25 : HOST_SPEED * 0.72);
    p.vx += ((mx * c - my * s) * v - p.vx) * 0.2;
    p.vz += ((-mx * s - my * c) * v - p.vz) * 0.2;
    p.low += ((input.buttons & BUTTON.crouch ? 1 : 0) - p.low) * 0.15;
    if (p === host) continue;
    // They are walked by the wire, not by their own wants.
    p.led = 2;
  }
}

/** A body that somebody else moves: legs, gravity and doors. */
export function carryBody(w: World, p: Person): void {
  const before = Math.floor(p.strode / 1.6);
  const [x, z] = [p.x, p.z];
  p.vy -= 19 * DT;
  moveBody(w.space, p, DT);
  p.strode += length(p.x - x, p.z - z);
  if (Math.floor(p.strode / 1.6) !== before) tell(w, 'tread', 0.5, p.x, p.y, p.z, p.id);
}

/** The hands do their one thing, wherever they point. */
export function stepTwitch(w: World, p: Person): void {
  if (p.twitch <= 0) return;
  p.twitch--;
  if (p.twitch % 7 !== 0) return;
  const flat = cos(p.pitch);
  const yaw = p.yaw + p.look * 0.5;
  const [dx, dy, dz] = [-sin(yaw) * flat, sin(p.pitch), -cos(yaw) * flat];
  if (p.kind.gun) {
    // Straight at what the eyes rest on.
    const eye = p.y + HEAD - p.low * 0.62;
    const far = w.space.ray(p.x, eye, p.z, dx, dy, dz, 40)?.t ?? 40;
    Object.assign(p.gun, { x: p.x + dx * far, y: eye + dy * far, z: p.z + dz * far });
    if (w.powers.ride?.who !== p.id) {
      // Without your eyes behind it, the gun goes to whoever stands in front.
      const who = mindful(w, p);
      const at = who === PLAYER ? w.player : who > 0 ? w.people[who - 1] : null;
      if (at) Object.assign(p.gun, { x: at.x, y: at.y + 1.2, z: at.z });
    }
    shoot(w, p, 0.02);
  } else {
    let best = -1;
    for (const o of w.people) if (o !== p && !o.down && length(o.x - p.x, o.z - p.z) < 1.6 && ((o.x - p.x) * dx + (o.z - p.z) * dz) > 0) best = o.id;
    if (best > 0) shove(w, p, best);
    else tell(w, 'call', 1, p.x, headOf(p), p.z, p.id, 18);
  }
}
