/**
 * What the two hands can do. A kit has a half for each hand, and halves of different kits work together.
 *
 *   take   pulls the strongest feeling out of a mind. What is left there is its opposite, and what you carry works on you
 *   throw  puts it into another mind, about whoever that mind is looking at. With nothing to throw, it tears out your own
 *   tie    ties two minds together. They walk to each other, and from then on whatever happens to one happens to both
 *   knot   ties a mind to you. While you walk, they walk
 *   place  drags where a mind thinks you are to somewhere else
 *   trade  puts two minds into each other's bodies
 *   forget empties a mind of the last half minute, and yours can't read others for a while
 *   echo   plays your last five seconds again, and people take that for you. Your hands are gone until it ends
 *   enter  goes behind somebody's eyes, while your body stands empty
 *   twitch makes somebody's hands do their one thing
 *   borrow and give are one gesture for four things: a feeling, the memory of you, somebody's legs, or a whole self.
 *          The left hand takes it out of a mind, holding it has its price, and the right hand puts it into another
 *
 * Five whole systems live in files of their own:
 *   whom and wish     suggest.ts: you pick who and point at what, and they think it was their idea
 *   dream and send    mirage.ts:  you set down something that isn't there, and send it across the street
 *   join and conduct  choir.ts:   minds sing along with you, and you lead them all at once
 *   hold and push     lucid.ts:   the ones that change your own mind: weight, bullets and time are only habits
 *   pour and burst    vivid.ts:   color, given back all at once
 *
 * Whoever has a half of the last two also has the black hole of orb.ts, which has a button of its own.
 *
 * One rule holds for all of them: minds that are tied count as one.
 */
import { can } from './growth.ts';
import { ASKS, BUTTON, type InputFrame } from './input.ts';
import { knows } from './known.ts';
import { cos, length, length3, sin } from './math.ts';
import { believe, copyMind, NOBODY, OPPOSITE, PLAYER, remember, ruling, sideOf, STRONG, type Feeling } from './mind.ts';
import { headOf, hit, HEAD, landed, say, shoot, shove, stride, type Person } from './people.ts';
import { conduct, join, stepChoir } from './choir.ts';
import { hold, lucid, push, stepLucid, type Grip } from './lucid.ts';
import { dream, send, SHAPES, stepMirages, type Dream, type Mirage, type Shape } from './mirage.ts';
import { DT, PLAIN, type Gait } from './player.ts';
import { moveBody } from './solid.ts';
import { gathers, newOrb, stepOrb, type Orb } from './orb.ts';
import { mindAhead } from './spike.ts';
import { whom, wish } from './suggest.ts';
import { burst, pour, stepVivid, type Arc, type Flow } from './vivid.ts';
import { eyesOf, tell, tellHand, type World } from './world.ts';

export type HalfId = 'take' | 'throw' | 'tie' | 'knot' | 'place' | 'trade' | 'forget' | 'echo' | 'enter' | 'twitch' | 'borrow' | 'give' | 'whom' | 'wish' | 'dream' | 'send' | 'join' | 'conduct' | 'hold' | 'push' | 'pour' | 'burst';
/** What Borrow takes, in the order of the keys. */
export const THINGS = ['feeling', 'memory', 'legs', 'self'] as const;
export type Thing = (typeof THINGS)[number];
export type Side = 'left' | 'right';

export interface Wire {
  a: number;
  b: number;
  tick: number;
}
/** A belief on its way: which mind, and where the eyes have dragged it. */
export interface Draft {
  who: number;
  half: 'place' | 'trade';
  hand: Side;
  x: number; y: number; z: number;
  /** Whose body it would be, or NOBODY. */
  to: number;
  held: number;
}
/** One tick of where you were, and whom a Spike found then. */
export interface Trace {
  x: number; y: number; z: number;
  yaw: number;
  low: number;
  fast: boolean;
  spike?: number;
}
export interface Powers {
  left: HalfId | null;
  right: HalfId | null;
  /** Ticks until each hand can cast again, and how long that was in all. */
  rest: Record<Side, number>;
  rested: Record<Side, number>;
  /** A press waits a few ticks for a hand that is nearly ready. */
  want: Record<Side, number>;
  /** Which button asked each hand last. Some of them mean only one of the things it can do. */
  by: Record<Side, number>;
  carry: { what: Feeling; much: number } | null;
  wires: Wire[];
  /** The first of two minds that Tie has hold of, or -1. */
  loose: number;
  draft: Draft | null;
  ride: { who: number; tick: number } | null;
  /** The last five seconds, and the same walking by itself. */
  trail: Trace[];
  echo: { trail: Trace[]; t: number } | null;
  /** Ticks in which you can't read minds, because you forgot along with somebody. */
  blank: number;
  /** Ticks in which a Listener has shut you up. */
  hushed: number;
  /** Where the eyes pointed a tick ago, for those who turn as you turn. */
  turned: number;
  /** What Borrow reaches for. */
  thing: Thing;
  /** Somebody's last memory of you, out of their head and in your hand: whose, where you stood in it, and how long it lasts. */
  memory: { who: number; x: number; y: number; z: number; left: number } | null;
  /** Suggest: whom you speak to, or -1, and in which tone. */
  whom: number;
  rough: boolean;
  /** Mirage: what the next one is, where it's about to stand, and those that stand. */
  shape: Shape;
  dream: Dream | null;
  mirages: Mirage[];
  /** Choir: who sings, and the breath you're drawing. */
  choir: number[];
  swell: { hand: Side; t: number } | null;
  /** Lucid: what the left hand holds, how far time has slowed down, 0 to 1, and whether the store ran dry meanwhile. */
  grip: Grip | null;
  slow: number;
  spent: boolean;
  /** Whether it crawls right now, and whether your body pays for it. */
  crawls: boolean;
  strains: boolean;
  /** Ticks in which the next strike follows from the last. */
  chain: number;
  /** Lightning on its way from one to the next. */
  arcs: Arc[];
  /** Vivid: a hand that pours, and whose color your hands have, or nobody's. */
  flow: Flow | null;
  /** Its own button is down, and it hasn't begun. */
  pours: boolean;
  hue: Feeling | null;
  /** Black Hole: in the hand, out there, and in the sky. */
  orb: Orb;
  /** Whether you fly with any powers in your hands, and not with Lucid alone. */
  wings: boolean;
  /** Only the plain powers: leap, fly, slow time, stop bullets, strike, burst and stream. Nothing else is there. */
  basic: boolean;
  /** The last mind each hand reached, for the eyes to follow. */
  last: Record<Side, number>;
}

export const REACH = 20;
/** How far a wire goes before it snaps. */
export const TAUT = 22;
/** What a tied mind gets of a wound, and what you get of one through a wire. */
const SHARED = 0.7;
const FELT = 0.3;
/** Five seconds. */
export const TRAIL = 300;
/** Carried feelings are gone after about fifteen seconds. */
const FADE = 1 / 900;

export function newPowers(old?: Powers): Powers {
  return {
    left: old?.left ?? null, right: old?.right ?? null, rest: { left: 0, right: 0 }, rested: { left: 1, right: 1 }, want: { left: 0, right: 0 }, by: { left: BUTTON.left, right: BUTTON.right },
    carry: null, wires: [], loose: -1, draft: null, ride: null, trail: [], echo: null, blank: 0, hushed: 0, turned: 0, last: { left: -1, right: -1 },
    thing: old?.thing ?? 'feeling', memory: null, whom: -1, rough: old?.rough ?? false, shape: old?.shape ?? 'you', dream: null, mirages: [], choir: [], swell: null, grip: null, slow: 0, spent: false, crawls: false, strains: false, chain: 0, arcs: [], flow: null, pours: false, orb: newOrb(), hue: old?.hue ?? null, wings: old?.wings ?? true, basic: old?.basic ?? false,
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
  const s = w.powers;
  // Everybody who sings along hangs on you a little.
  const free = lucid(w);
  // While time crawls you crawl less than everybody else.
  const slow = (s.draft || s.dream ? 0.55 : free ? 1 + s.slow * (w.growth.now.own - 1) : listening ? 0.62 : 1) * (1 - s.choir.length * 0.045);
  return { speed: (c?.speed ?? 1) * slow, jump: PLAIN.jump, run: slow > 0.63, fly: (free || s.wings) && knows(w, 'leap') && can(w.growth, s.basic, 'fly'), free: free && knows(w, 'leap'), walls: free && can(w.growth, s.basic, 'walls'), drops: free && can(w.growth, s.basic, 'hammer'), glides: free && w.growth.moves.has('glide'), grown: w.growth.now, frail: true, busy: s.slow > 0 || s.grip !== null || (s.flow?.t ?? 0) > 0 || gathers(w) };
}

/** Everybody tied to this one, themselves first. The player is 0. */
export function together(w: World, who: number): number[] {
  const all = [who];
  for (let i = 0; i < all.length; i++) for (const { a, b } of w.powers.wires) {
    if (a === all[i] && !all.includes(b)) all.push(b);
    if (b === all[i] && !all.includes(a)) all.push(a);
  }
  // Those who share one mind are always together.
  if (all.some((id) => id !== PLAYER && w.people[id - 1].kind.choir)) {
    for (const p of w.people) if (p.kind.choir && !p.down && !all.includes(p.id)) all.push(p.id);
  }
  return all;
}
export const minds = (w: World, p: Person): Person[] => together(w, p.id).filter((id) => id !== PLAYER).map((id) => w.people[id - 1]).filter((o) => !o.down);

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
export function refuses(w: World, p: Person, hand: Side): boolean {
  if (!p.shut) return false;
  tellHand(w, 'refuse', 1, p.x, headOf(p), p.z, p.id, hand);
  tire(w, hand, 20);
  return true;
}

export function tire(w: World, hand: Side, ticks: number): void {
  w.powers.rest[hand] = w.powers.rested[hand] = ticks;
}

/** The mind a hand would reach for. Whoever you ride doesn't count. */
export function aimed(w: World, input: InputFrame): Person | null {
  return mindAhead(w, { ...input, help: (input.help ?? 0.05) * (carried(w)?.help ?? 1) }, REACH, (p) => p.id !== w.powers.ride?.who);
}

/** Whether the hands are there to cast with. */
export function idle(w: World): boolean {
  return w.powers.hushed === 0 && !w.powers.echo;
}

/** How far each half rings in a Listener's ears, in meters. */
const LOUD: Record<HalfId, number> = { take: 14, throw: 18, tie: 9, knot: 10, place: 11, trade: 22, forget: 20, echo: 7, enter: 14, twitch: 14, borrow: 14, give: 14, whom: 5, wish: 11, dream: 10, send: 6, join: 12, conduct: 8, hold: 12, push: 20, pour: 16, burst: 20 };

/** A cast is heard by those who listen for it, unless a crowd hums around whoever cast it. */
export function ring(w: World, far: number): void {
  if (!w.people.some((p) => p.kind.ears && !p.down)) return;
  const who = w.powers.ride?.who ?? PLAYER;
  const at = who === PLAYER ? w.player : w.people[who - 1];
  let loud = far * (carried(w)?.loud ?? 1);
  const cover = w.people.filter((p) => p.id !== who && !p.down && !p.mind.trained && !p.kind.flies && ruling(p.mind) !== 'fear' && Math.abs(p.y - at.y) < 2 && length(p.x - at.x, p.z - at.z) < COVER);
  for (const p of cover) tell(w, 'cover', 1, p.x, headOf(p), p.z, p.id);
  if (cover.length > 0) loud *= 0.2;
  for (const p of w.people) {
    if (!p.kind.ears || p.down || p.id === who || length(p.x - at.x, p.z - at.z) > loud) continue;
    tell(w, 'ring', 1, p.x, headOf(p), p.z, p.id);
    p.mind.sides.set(who, 'foe');
    believe(p.mind, who, at.x, at.y, at.z, 0.9, w.tick);
    say(w, p, 'ring');
  }
}
/** How close a crowd has to be. */
export const COVER = 4.5;

/** A Listener's hand on a forehead. Nothing gets out of that head for a while. */
export function hush(w: World, p: Person, who: number): boolean {
  const at = who === PLAYER ? w.player : w.people[who - 1];
  if (length(at.x - p.x, at.z - p.z) > 1.7 || Math.abs(at.y - p.y) > 1.2) return false;
  const s = w.powers;
  tell(w, 'hush', 1, at.x, at.y + 1.5, at.z, who);
  say(w, p, 'hush');
  if (who !== PLAYER) {
    if (s.ride?.who === who) leave(w, true);
    hit(w, w.people[who - 1], { hurt: 0, daze: 70, dx: 0, dz: 0, by: NOBODY });
  } else {
    if (s.ride) leave(w, true);
    s.hushed = 270;
    s.carry = s.draft = s.echo = s.memory = s.dream = s.swell = s.grip = s.flow = null;
    Object.assign(s.orb, { held: null, sky: null, want: 0 });
    s.wires = [];
    s.mirages = [];
    s.choir = [];
    s.whom = NOBODY;
    s.loose = NOBODY;
  }
  // It's quiet now. That was all they wanted.
  p.mind.where.delete(who);
  p.mind.sides.set(who, 'none');
  p.mind.wants = { do: 'post' };
  p.way = null;
  return true;
}

export function stepPowers(w: World, input: InputFrame): void {
  const s = w.powers;
  if (s.blank > 0) s.blank--;
  if (s.hushed > 0) s.hushed--;
  const own = wheel(s);
  if (own) {
    const n = own.list.length;
    const at = own.list.findIndex((_, i) => w.player.pressed & (BUTTON.one << i));
    const by = w.player.pressed & BUTTON.next ? 1 : w.player.pressed & BUTTON.prev ? n - 1 : 0;
    const to = at >= 0 ? at : (own.at + by) % n;
    if (to !== own.at || at >= 0) {
      own.set(to);
      tell(w, 'thing', 1, w.player.x, w.player.y, w.player.z, PLAYER);
    }
  }
  if (s.memory) {
    // With somebody else's memory in your head there is no room to read minds.
    s.blank = Math.max(s.blank, 2);
    if (--s.memory.left <= 0) s.memory = null;
  }
  if (s.carry && (s.carry.much -= FADE) < 0.12) s.carry = null;
  for (const hand of ['left', 'right'] as const) {
    if (s.rest[hand] > 0) s.rest[hand]--;
    // A press that came too early counts for a moment, and for as long as it's held.
    if (s.want[hand] > 0 && !(s.rest[hand] > 0 && w.player.held & ASKS[hand])) s.want[hand]--;
    // Some buttons mean only one power, whatever the hand holds.
    const by = w.player.pressed & (hand === 'left' && s.left !== 'hold' ? BUTTON.left : ASKS[hand]);
    if (by) [s.want[hand], s.by[hand]] = [10, by & -by];
    const half = s[hand];
    if (!half || s.want[hand] === 0 || s.rest[hand] > 0 || s.draft || s.dream || s.swell || s.grip?.hand === hand || (s.flow?.hand === hand && s.flow.t > 0) || (hand === 'right' && gathers(w))) continue;
    s.want[hand] = 0;
    if (s.echo && half === 'echo') endEcho(w);
    else if (!idle(w)) nothing(w, input, hand);
    else {
      DO[half](w, input, hand);
      if (!w.happened.some((e) => e.what === 'fizzle' || e.what === 'empty')) ring(w, LOUD[half]);
    }
  }
  if (s.draft) drag(w, input, s.draft);
  if (s.whom > 0 && w.people[s.whom - 1].down) s.whom = -1;
  stepMirages(w, input);
  stepChoir(w, input);
  stepLucid(w, input);
  stepVivid(w, input);
  stepOrb(w, input);
  stepWires(w);
  stepRide(w, input);
  stepKnots(w, input);
  stepEcho(w);
}

/** What the wheel and the number keys choose between, if the hands hold something with a choice. */
export function wheel(s: Powers): { list: readonly string[]; at: number; set(i: number): void } | null {
  if (s.left === 'borrow' || s.right === 'give') return { list: THINGS, at: THINGS.indexOf(s.thing), set: (i) => void (s.thing = THINGS[i]) };
  if (s.left === 'dream') return { list: SHAPES, at: SHAPES.indexOf(s.shape), set: (i) => void (s.shape = SHAPES[i]) };
  if (s.right === 'wish') return { list: ['kind', 'rough'], at: s.rough ? 1 : 0, set: (i) => void (s.rough = i === 1) };
  return null;
}

const DO: Record<HalfId, (w: World, input: InputFrame, hand: Side) => void> = {
  whom, wish, dream, send, join, conduct, hold, push, pour, burst,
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
      // What was under it comes up, unless your hand was full: then they get what was in it.
      const { carry } = w.powers;
      o.mind.feels = { what: carry && carry.what !== what ? carry.what : OPPOSITE[f.what], much: 0.78, about: f.about === NOBODY ? mindful(w, o) : f.about };
      o.mind.wants = { do: 'post' };
      o.way = null;
      hit(w, o, { hurt: 0, daze: 24, dx: (w.player.x - o.x) * 0.1, dz: (w.player.z - o.z) * 0.1, by: PLAYER });
    }
    const { carry } = w.powers;
    w.powers.carry = { what, much: Math.min(1.5, much + (carry?.what === what ? carry.much : 0)) };
    tell(w, 'take', much, p.x, headOf(p), p.z, p.id, 0, what);
    if (carry && carry.what !== what) tell(w, 'given', 1, p.x, headOf(p), p.z, p.id, 0, carry.what);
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
      if (player.health > 14) w.hurtPlayer(12, PLAYER, 0, 0, 'mind');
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
  trade(w, input, hand) {
    draft(w, input, hand, 'trade');
  },
  forget(w, input, hand) {
    const p = aimed(w, input);
    if (!p) return nothing(w, input, hand);
    if (refuses(w, p, hand)) return;
    w.powers.last[hand] = p.id;
    tire(w, hand, 40);
    for (const o of minds(w, p)) {
      const { mind } = o;
      mind.sees.clear();
      mind.where.clear();
      mind.sides.set(PLAYER, o.kind.player);
      mind.feels = { ...mind.temper };
      mind.wants = { do: 'post' };
      mind.next = null;
      mind.wary = 0;
      mind.remembers = [];
      remember(mind, 'blank', w.tick, PLAYER, o.x, o.y, o.z);
      Object.assign(o, { way: null, cover: null, called: -9999, blind: 80 });
      hit(w, o, { hurt: 0, daze: 40, dx: 0, dz: 0, by: NOBODY });
      say(w, o, 'blank');
      tell(w, 'forget', 1, o.x, headOf(o), o.z, o.id);
    }
    // You went through that half minute as well, and now it's gone.
    w.powers.blank = 300;
  },
  echo(w, input, hand) {
    const s = w.powers;
    if (s.trail.length < 40 || s.ride) return nothing(w, input, hand);
    s.echo = { trail: s.trail, t: 0 };
    s.trail = [];
    const [at] = s.echo.trail;
    tell(w, 'echo', 1, at.x, at.y + 1.2, at.z, PLAYER);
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
    for (const o of minds(w, p)) o.twitch = o.kind.gun && !o.disarmed ? 21 : 6;
  },
  borrow(w, input, hand) {
    const s = w.powers;
    if (s.thing === 'feeling') return DO.take(w, input, hand);
    if (s.thing === 'legs') return DO.knot(w, input, hand);
    if (s.thing === 'self') return DO.enter(w, input, hand);
    const p = aimed(w, input);
    const old = p?.mind.where.get(PLAYER);
    const { x, y, z } = old ?? w.player;
    DO.forget(w, input, hand);
    if (p && !p.shut) {
      s.memory = { who: p.id, x, y, z, left: MEMORY };
      s.blank = 2;
    }
  },
  give(w, input, hand) {
    const s = w.powers;
    if (s.thing === 'feeling') return DO.throw(w, input, hand);
    const p = aimed(w, input);
    if (p && refuses(w, p, hand)) return;
    if (p) s.last[hand] = p.id;
    if (s.thing === 'memory') {
      if (!s.memory) return empty(w, hand);
      tire(w, hand, 24);
      // Into a mind: you're where the memory says. On the ground: you're there, for the one it came from.
      const to = p ?? w.people[s.memory.who - 1];
      const at = p ? s.memory : ground(w, input);
      if (!to.down) for (const o of minds(w, to)) lie(w, o, at, 260);
      tell(w, 'lie', 1, at.x, at.y + 1.2, at.z, to.id);
      s.memory = null;
    } else if (s.thing === 'legs') {
      const at = s.wires.findLastIndex((o) => o.a === PLAYER && o.b !== p?.id);
      if (at < 0) return empty(w, hand);
      tire(w, hand, 20);
      const [{ b }] = s.wires.splice(at, 1);
      if (p) {
        wire(w, b, p.id);
        tell(w, 'given', 1, p.x, headOf(p), p.z, p.id);
      }
      else tell(w, 'cut', 1, w.people[b - 1].x, headOf(w.people[b - 1]), w.people[b - 1].z, b);
    } else {
      if (!s.ride) return empty(w, hand);
      tire(w, hand, 30);
      const host = w.people[s.ride.who - 1];
      leave(w, false);
      if (p) trade(w, host, p);
    }
  },
};

/** How long a memory stays in your hand. */
const MEMORY = 900;

/** There is nothing in the hand to give. */
function empty(w: World, hand: Side): void {
  tellHand(w, 'empty', 1, w.player.x, w.player.y + 1.2, w.player.z, PLAYER, hand);
  tire(w, hand, 14);
}

export function nothing(w: World, input: InputFrame, hand: Side): void {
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
  if (a === PLAYER) return;
  // They feel the other one at the end of the line, and go to see who it is.
  const all = together(w, a).filter((id) => id !== PLAYER);
  for (const id of all) {
    const o = w.people[id - 1];
    o.mind.wants = { do: 'meet', who: id === a ? b : a, until: w.tick + MEET };
    o.gun.phase = 'down';
    o.call = 0;
    o.way = null;
  }
}
/** How long two people wonder about each other. */
const MEET = 270;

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
  if (w.sharing || (w.powers.wires.length === 0 && !w.people[who - 1]?.kind.choir)) return;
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
  w.powers.draft = { who: p.id, half, hand, x: p.x, y: p.y, z: p.z, to: NOBODY, held: 0 };
  tell(w, 'draft', 1, p.x, headOf(p), p.z, p.id);
}

/** The place the eyes rest on, on the ground. */
export function ground(w: World, input: InputFrame): { x: number; y: number; z: number } {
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
  if (d.half === 'trade') d.to = mindAhead(w, input, 30, (o) => o !== p && !o.shut)?.id ?? closest(w, p);
  if (w.player.held & BUTTON[d.hand] && d.held < 600) return;
  w.powers.draft = null;
  tire(w, d.hand, 30);
  if (d.half === 'place') {
    // A quick press puts you behind their back.
    if (d.held < 12) Object.assign(d, behind(w, p));
    for (const o of minds(w, p)) lie(w, o, d);
    tell(w, 'lie', 1, d.x, d.y + 1.2, d.z, p.id);
  } else if (d.to === NOBODY) nothing(w, input, d.hand);
  else trade(w, p, w.people[d.to - 1]);
}

/** Whoever stands nearest, when the eyes rest on nobody else. */
function closest(w: World, p: Person): number {
  let best = NOBODY;
  let least = 12;
  for (const o of w.people) {
    const far = length(o.x - p.x, o.z - p.z) + Math.abs(o.y - p.y) * 2;
    if (o === p || o.down || o.shut || o.ridden || far > least) continue;
    least = far;
    best = o.id;
  }
  return best;
}

/** Two minds change bodies. Hands, guns and helmets stay with the body. Courage, training and enemies go with the mind. */
function trade(w: World, a: Person, b: Person): void {
  if (Math.max(a.mind.wary, b.mind.wary) > 0.8) {
    const p = a.mind.wary > 0.8 ? a : b;
    tell(w, 'refuse', 1, p.x, headOf(p), p.z, p.id);
    return;
  }
  [a.mind, b.mind] = [b.mind, a.mind];
  [a.post, b.post] = [b.post, a.post];
  [a.route, b.route] = [b.route, a.route];
  [a.leg, b.leg] = [b.leg, a.leg];
  for (const [p, old] of [[a, b], [b, a]]) {
    const { mind } = p;
    // The one it knew stands where it used to stand.
    mind.sides.set(old.id, sideOf(mind, p.id));
    for (const m of [mind.sides, mind.sees, mind.where]) m.delete(p.id);
    mind.sees.clear();
    mind.where.delete(old.id);
    if (mind.feels.about === p.id) mind.feels.about = old.id;
    mind.wants = { do: 'post' };
    mind.wary = Math.min(1, mind.wary + 0.45);
    Object.assign(p, { way: null, cover: null, call: 0, wait: 0 });
    hit(w, p, { hurt: 0, daze: 44, dx: 0, dz: 0, by: NOBODY });
    tell(w, 'trade', 1, p.x, headOf(p), p.z, p.id);
    if (p.kind.choir) for (const o of w.people) if (o !== p && o.kind.choir && !o.down) o.mind = copyMind(mind);
    say(w, p, 'hands');
  }
}

function behind(w: World, p: Person): { x: number; y: number; z: number } {
  const [dx, dz] = [sin(p.yaw + p.look), cos(p.yaw + p.look)];
  const far = Math.max(1.5, Math.min(7, (w.space.ray(p.x, p.y + 1, p.z, dx, 0, dz, 7.5)?.t ?? 7.5) - 0.5));
  return { x: p.x + dx * far, y: p.y, z: p.z + dz * far };
}

/** You are over there now. The eyes follow the belief, so for a moment they miss the real you. */
function lie(w: World, p: Person, at: { x: number; y: number; z: number }, holds = 100): void {
  const { mind } = p;
  if (mind.wary > 0.8) {
    tell(w, 'refuse', 1, p.x, headOf(p), p.z, p.id);
    return;
  }
  believe(mind, PLAYER, at.x, at.y, at.z, 1, w.tick, true);
  mind.sees.delete(PLAYER);
  p.blind = Math.round(holds * (1 - mind.wary));
  p.gun.phase = 'down';
  p.call = 0;
  p.cover = p.way = null;
  mind.wants = { do: 'post' };
  if (sideOf(mind, PLAYER) === 'foe') say(w, p, 'there');
}

// --- Echo ---

function endEcho(w: World): void {
  const { echo } = w.powers;
  if (!echo) return;
  const at = echo.trail[Math.min(echo.t, echo.trail.length - 1)];
  w.powers.echo = null;
  tell(w, 'faded', 1, at.x, at.y + 1.2, at.z, PLAYER);
}

/** The street remembers you and plays it once more. Whoever sees it, sees you there and not here. */
function stepEcho(w: World): void {
  const s = w.powers;
  const p = w.player;
  if (!s.echo) {
    if (s.ride) return;
    s.trail.push({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, low: p.low, fast: length(p.vx, p.vz) > 4.5 });
    if (s.trail.length > TRAIL) s.trail.shift();
    return;
  }
  const { trail, t } = s.echo;
  if (t >= trail.length || p.gone) return endEcho(w);
  s.echo.t++;
  const at = trail[t];
  for (const o of w.people) {
    if (o.down || o.kind.flies || o.kind.ears || sideOf(o.mind, PLAYER) !== 'foe') continue;
    const [dx, dz] = [at.x - o.x, at.z - o.z];
    const away = length(dx, dz);
    const near = at.fast && away < 9;
    if (!near) {
      if (away > o.kind.far || (away > 1 && (dx * -sin(o.yaw + o.look) + dz * -cos(o.yaw + o.look)) / away < 0.3)) continue;
      if (!w.space.clear(o.x, headOf(o), o.z, at.x, at.y + 1.3, at.z)) continue;
    }
    if (!o.mind.where.get(PLAYER)?.lie) say(w, o, 'there');
    believe(o.mind, PLAYER, at.x, at.y, at.z, 1, w.tick, true, at.low);
    o.mind.sees.delete(PLAYER);
    o.blind = Math.max(o.blind, 24);
  }
  // Its blows land once more, wherever that mind is now.
  const o = at.spike === undefined ? null : w.people[at.spike - 1];
  if (!o || o.down || o.shut) return;
  hit(w, o, { hurt: 17, daze: 21, dx: 0, dz: 0, by: PLAYER });
  tell(w, 'jab', 1, o.x, headOf(o), o.z, o.id);
  o.mind.sides.set(PLAYER, 'foe');
  believe(o.mind, PLAYER, at.x, at.y, at.z, 1, w.tick, true, at.low);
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
  w.hurtPlayer(20, ride.who, 0, 0, 'mind');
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

/** Whoever is knotted to you walks as you walk and turns as you turn. Stand still, and they are their own again. */
function stepKnots(w: World, input: InputFrame): void {
  const s = w.powers;
  const { player } = w;
  const turned = input.yaw - s.turned;
  s.turned = input.yaw;
  if (s.ride || !s.wires.some((o) => o.a === PLAYER)) return;
  // The one they follow: you, or what the street plays of you.
  const [now, old] = [s.echo?.trail[s.echo.t], s.echo?.trail[s.echo.t - 1]];
  const lead = now && old ? { vx: (now.x - old.x) / DT, vz: (now.z - old.z) / DT, low: now.low } : player;
  const fast = length(lead.vx, lead.vz);
  const jumps = w.happened.some((e) => e.what === 'jump' || e.what === 'climb');
  if (fast < 0.7 && !jumps) return;
  const much = Math.min(1, 6 / Math.max(0.1, fast));
  for (const id of together(w, PLAYER)) {
    if (id === PLAYER) continue;
    const p = w.people[id - 1];
    if (p.down || p.daze > 0) continue;
    p.yaw += turned;
    p.look *= 0.9;
    p.vx += (lead.vx * much - p.vx) * 0.25;
    p.vz += (lead.vz * much - p.vz) * 0.25;
    p.low += (lead.low - p.low) * 0.15;
    if (jumps && p.grounded) p.vy = 6;
    p.gun.phase = 'down';
    p.call = 0;
    p.way = null;
    // It takes them a moment to find their own feet.
    p.led = 12;
  }
}

/** A body that somebody else moves: legs, gravity and doors. */
export function carryBody(w: World, p: Person): void {
  const [x, z] = [p.x, p.z];
  p.vy -= 19 * DT;
  landed(w, p, moveBody(w.space, p, DT));
  stride(w, p, x, z, 0.5);
}

/** The hands do their one thing, wherever they point. */
export function stepTwitch(w: World, p: Person): void {
  if (p.twitch <= 0) return;
  p.twitch--;
  if (p.twitch % 7 !== 0) return;
  const flat = cos(p.pitch);
  const yaw = p.yaw + p.look * 0.5;
  const [dx, dy, dz] = [-sin(yaw) * flat, sin(p.pitch), -cos(yaw) * flat];
  if (p.kind.gun && !p.disarmed) {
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
