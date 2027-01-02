import { crosses } from './streets.ts';
import { dream, dreams, gazes } from './chime.ts';
import { clamp, cos, length, sin } from './math.ts';
import {
  believe, feel, newMind, NOBODY, PLAYER, recall, remember, ruling, settle, sideOf, STRONG,
  type Belief, type Feeling, type Mind, type Side,
} from './mind.ts';
import type { Spot } from './paths.ts';
import { DT } from './player.ts';
import { moveBody, type Body } from './solid.ts';
import { turnTo } from './walker.ts';
import { carried, carryBody, hush, share, stepTwitch } from './powers.ts';
import { stepDrone } from './drone.ts';
import { cutOff } from './alarm.ts';
import { fireAboard, offBoard } from './vehicles.ts';
import { dolls, giveWay, goOut, type Limp } from './limp.ts';
import { stepBorne, stepFallen } from './lucid.ts';
import { hurl } from './doll.ts';
import { hitRival, isRival, stepRival } from './rival.ts';
import { braced, breathe, newAgent, stepAgent, type Agent } from './agents.ts';
import { stays, type Seat } from './riders.ts';
import { believeMirages, hides, stopsAt } from './mirage.ts';
import { doWish, holdsWish } from './wishes.ts';
import { tell, type World } from './world.ts';

/** What sets one kind of person apart. Written down in src/content/people.ts. */
export interface Kind {
  id: string;
  name: string;
  health: number;
  /** Meters a second: strolling, and in a hurry. */
  stroll: number;
  hurry: number;
  temper: { what: Feeling; much: number };
  /** How they see the player before anything happens. */
  player: Side;
  gun: boolean;
  /** How far they see, and how fast they notice, 1 is a guard. */
  far: number;
  quick: number;
  /** Wears a helmet that no thought gets through. */
  shut?: boolean;
  /** Fights without a gun. */
  trained?: boolean;
  /** Hears casting and little else. */
  ears?: boolean;
  /** All of this kind share one mind. */
  choir?: boolean;
  /** Has no mind. It flies, and does what its pilot feels. */
  flies?: boolean;
  /** Runs, leaps and dodges like nobody should. See agents.ts. */
  agent?: boolean;
}

/** One person at the start of a situation. */
export interface Cast {
  kind: string;
  at: readonly [x: number, y: number, z: number];
  /** Degrees, 0 looks north and it grows to the left. */
  yaw?: number;
  /** Places to walk between instead of standing. */
  route?: readonly (readonly [x: number, y: number, z: number])[];
  temper?: { what: Feeling; much: number };
  /** How they see the player, when it isn't what their kind does. */
  side?: Side;
  /** What they think about when nothing is wrong, for those who Listen. */
  knows?: readonly string[];
  /** Whose mind flies it, by their place in the list, from 1. */
  pilot?: number;
}

export interface Gun {
  /** Down, coming up onto a place, firing, or waiting for the next round. */
  phase: 'down' | 'aim' | 'fire' | 'rest';
  t: number;
  left: number;
  /** Where it points: at a belief, which may be wrong. */
  x: number; y: number; z: number;
}

export interface Person extends Body {
  readonly id: number;
  readonly kind: Kind;
  mind: Mind;
  yaw: number;
  /** Where the eyes point, apart from the shoulders. */
  look: number;
  pitch: number;
  health: number;
  down: boolean;
  /** Ticks left of being unable to do anything, and how hard it was. */
  daze: number;
  dazed: number;
  /** The last push, for the body to answer: a direction and how hard. */
  knock: { x: number; z: number; how: number; tick: number };
  /** 0 standing, 1 in cover. */
  low: number;
  post: Spot & { yaw: number };
  /** Ticks without a way back to it. */
  lost: number;
  route: readonly Spot[];
  /** How long they stand at each stop of it, in ticks. */
  rests: number;
  leg: number;
  /** The tick they came into the world, if it wasn't the first. */
  since: number;
  wait: number;
  way: Spot[] | null;
  wayTo: Spot | null;
  wayAge: number;
  stuck: number;
  gun: Gun;
  /** Where to stand while fighting. */
  cover: Spot | null;
  coverAge: number;
  /** Ticks until a call for others gets out, or 0. Breaking concentration stops it. */
  call: number;
  called: number;
  says: { text: Bark; tick: number } | null;
  /** Steps taken so far. The right foot lands at even numbers, the left one at odd ones. */
  steps: number;
  /** Somebody else looks through these eyes and walks these legs. */
  ridden: boolean;
  /** Ticks in which a wire walks them, in step with whoever is ridden. */
  led: number;
  /** The helmet is on, so nothing gets into this mind. */
  shut: boolean;
  /** Ticks until a lifted helmet goes back on. */
  bare: number;
  /** Ticks in which a fresh lie hides the player from these eyes. */
  blind: number;
  /** Ticks left in which the hands act on their own. */
  twitch: number;
  readonly pilot: number;
  /** Off the ground because somebody wants it: held there, or on the way down. And for how long. */
  borne: 'held' | 'flung' | null;
  flew: number;
  /** The body itself, while it doesn't stand by itself. */
  limp: Limp | null;
  /** When they began to get up, and whether from their back. `quick` if they only found their feet again. */
  rise: { tick: number; back: boolean; quick: boolean } | null;
  /** Their gun is gone, and they fight with their hands. */
  disarmed: boolean;
  /** Which of the police's vehicles they work in, or 0. */
  aboard: number;
  /** Their place in a train or on its platform, as long as they keep it. See riders.ts. */
  rides: Seat | null;
  /** Came because somebody called. */
  police: boolean;
  /** How full of color they are, 0 to 1. At 1 they run over. */
  soak: number;
  /** What an agent is up to, for those who are one. */
  agent: Agent | null;
  /** Left the map. Another may take the number. */
  gone: boolean;
  /** Ticks left of telling the police, and how long it takes in all. */
  report: number;
  reports: number;
}

export type Bark = 'what' | 'there' | 'gone' | 'nobody' | 'friend' | 'watch' | 'help' | 'run' | 'no' | 'sigh' | 'miss' | 'huh' | 'know' | 'hands' | 'blank' | 'hush' | 'ring' | 'cry' | 'idea' | 'talk' | 'wall' | 'beast'
  // On the phone: that it begins, that it was nothing after all, and that they forgot why they called.
  | 'report' | 'nothing' | 'why';

export const HEAD = 1.62;
const CHEST = 1.2;
const LOW = 0.62;
/** Ticks between shots of one burst, and how long the gun needs to settle on a place. */
const BETWEEN = 7;
export const AIM = 48;
const CALL = 42;
/** Falling faster than this, somebody loses their footing. That is about a floor down. */
const TRIP = -8;
/** Meters around the start. */
const HAVEN = 5.5;
/** How far a voice carries along the way sound walks. */
const VOICE = 18;

export function newPerson(id: number, kind: Kind, cast: Cast): Person {
  const [x, y, z] = cast.at;
  const yaw = ((cast.yaw ?? 0) * Math.PI) / 180;
  const temper = { ...(cast.temper ?? kind.temper), about: NOBODY };
  const mind = newMind(temper, kind.trained ?? kind.gun);
  mind.sides.set(PLAYER, cast.side ?? kind.player);
  if (cast.knows) mind.knows = cast.knows;
  return {
    id, kind, mind, x, y, z, vx: 0, vy: 0, vz: 0, r: 0.3, h: kind.flies ? 0.4 : 1.75, grounded: true, yaw, look: 0, pitch: 0, health: kind.health, down: false,
    lost: 0, daze: 0, dazed: 0, knock: { x: 0, z: 0, how: 0, tick: -999 }, low: 0, post: { x, y, z, yaw }, route: (cast.route ?? []).map(([x, y, z]) => ({ x, y, z })),
    rests: 150, leg: 0, since: 0, wait: 0, way: null, wayTo: null, wayAge: 0, stuck: 0, gun: { phase: 'down', t: 0, left: 0, x: 0, y: 0, z: 0 }, cover: null, coverAge: 0,
    call: 0, called: -9999, says: null, steps: 0, ridden: false, led: 0, shut: (kind.shut || kind.flies) ?? false, bare: 0, blind: 0, twitch: 0, pilot: cast.pilot ?? 0, borne: null, flew: 0, limp: null, rise: null, disarmed: false, aboard: 0, rides: null, police: false, soak: 0, agent: kind.agent ? newAgent() : null, gone: false, report: 0, reports: 1,
  };
}

export function headOf(p: Person): number {
  return p.kind.flies ? p.y + 0.2 : p.y + HEAD - p.low * LOW;
}

/** Whether somebody is busy with something that a jab can shatter. */
export function focused(p: Person): boolean {
  return p.gun.phase === 'aim' || p.call > 0;
}

/** Hurts somebody, or just startles them. `from` is where it came from, `by` who did it. */
export function hit(w: World, p: Person, how: { hurt: number; daze: number; dx: number; dz: number; by: number }): void {
  if (p.down) return;
  if (isRival(w, p)) return hitRival(w, p, how);
  if (p.agent) {
    const [hurt, daze] = braced(p, how.hurt, how.daze);
    how = { ...how, hurt, daze };
  }
  if (p.limp && length(how.dx, how.dz) > 0.5) hurl(p.limp.doll, how.dx * 0.4, 0, how.dz * 0.4);
  p.knock = { x: how.dx, z: how.dz, how: how.daze, tick: w.tick };
  p.daze = Math.max(p.daze, how.daze);
  p.dazed = p.daze;
  p.call = 0;
  if (p.report > 0) cutOff(w, p);
  p.says = null;
  p.health -= how.hurt;
  if (how.hurt > 0) share(w, p.id, how);
  if (how.hurt > 0 && w.powers.choir.includes(p.id)) w.hurtPlayer(how.hurt * 0.4, p.id, how.dx, how.dz);
  if (p.ridden && how.hurt > 0) w.hurtPlayer(how.hurt * 0.5, p.id, how.dx, how.dz);
  if (how.hurt > 0) remember(p.mind, 'hurt', w.tick, how.by, p.x, p.y, p.z);
  if (p.health > 0) {
    p.gun.phase = 'down';
    return;
  }
  p.health = 0;
  p.down = true;
  p.way = null;
  // Whoever is in the air stays there a little longer.
  if (p.kind.flies) p.borne = null;
  else goOut(w, p, how.dx, how.dz, how.by);
  p.gun.phase = 'down';
  p.says = null;
  tell(w, 'fall', 1, p.x, p.y, p.z, p.id, 9);
}

/** Everybody else who can be met: people, and the player as number 0. */
function placeOf(w: World, who: number): (Spot & { low: number; vx: number; vz: number }) | null {
  if (who === PLAYER) return { x: w.player.x, y: w.player.y, z: w.player.z, low: w.player.low, vx: w.player.vx, vz: w.player.vz };
  const p = w.people[who - 1];
  return p ? { x: p.x, y: p.y, z: p.z, low: p.down ? 2 : p.low, vx: p.vx, vz: p.vz } : null;
}

export function stepPeople(w: World): void {
  const bodies = dolls(w);
  for (const p of w.people) {
    if (p.gone) continue;
    if (isRival(w, p) && stepRival(w, p)) continue;
    if (p.aboard && (p.down || p.borne)) offBoard(w, p);
    if (p.agent) breathe(p);
    // Nobody lands a long fall on their feet, except those who were taught to.
    if ((!p.agent || p.daze > 0) && !p.limp && !p.down && !p.borne && !p.kind.flies && !p.ridden && p.vy < TRIP) Object.assign(p, { borne: 'flung', flew: 0, limp: giveWay(w, p, NOBODY) });
    if (p.limp) {
      stepFallen(w, p, p.limp, bodies);
      continue;
    }
    if (p.down) {
      p.vx *= 0.9;
      p.vz *= 0.9;
      moveBody(w.space, fall(p), DT);
      continue;
    }
    if (p.borne) {
      stepBorne(w, p);
      continue;
    }
    if (p.kind.flies) {
      stepDrone(w, p);
      continue;
    }
    settle(p.mind, w.tick);
    // Eyes take turns, so that a crowd costs no more than a few people.
    if ((w.tick + p.id) % 3 === 0) see(w, p, 3);
    if ((w.tick + p.id) % 9 === 0) believeMirages(w, p);
    if (p.blind > 0) p.blind--;
    if (p.led > 0) p.led--;
    // Somebody else is about to stand here.
    if (w.alarm.agents.taking?.who === p.id) {
      p.vx = p.vz = 0;
      moveBody(w.space, fall(p), DT);
      continue;
    }
    stepTwitch(w, p);
    if (p.kind.shut && !p.agent) helmet(w, p);
    if (p.ridden || p.led > 0) {
      if (p.daze > 0) p.daze--;
      if (p.aboard) continue;
      openDoors(w, p);
      carryBody(w, p);
      continue;
    }
    if (p.daze > 0) {
      p.daze--;
      if (p.aboard || p.rides) continue;
      p.vx *= 0.86;
      p.vz *= 0.86;
      moveBody(w.space, fall(p), DT);
      continue;
    }
    p.flew = 0;
    decide(w, p);
    // Whoever sits in a vehicle wants things like anybody else, and the vehicle does them.
    if (p.rides && stays(p)) { glance(w, p); continue; }
    if (p.agent && stepAgent(w, p)) continue;
    if (!p.aboard) act(w, p);
  }
}

/** Heavy, hot and proof against thoughts. It comes off for a moment when nothing has happened for a while. */
function helmet(w: World, p: Person): void {
  if (p.bare > 0) {
    if (--p.bare === 0) p.shut = true;
    return;
  }
  if (p.shut && p.mind.wants.do === 'post' && p.daze === 0 && (w.tick + p.id * 131) % 720 === 600) {
    p.shut = false;
    p.bare = 260;
    tell(w, 'helmet', 0.5, p.x, headOf(p), p.z, p.id);
  }
}

/** Something heavy knocks it off, for good. */
export function unhelm(w: World, p: Person): void {
  // Glasses stay on until whoever wears them wants them off.
  if (!p.kind.shut || p.agent || (!p.shut && p.bare === 0)) return;
  p.shut = false;
  p.bare = 0;
  tell(w, 'helmet', 1, p.x, headOf(p), p.z, p.id);
}

/** A long way down hurts. Those who are walked off a roof don't look first. */
export function landed(w: World, p: Person, how: number): void {
  if (how < 7.5) return;
  hit(w, p, { hurt: (how - 6) * 9, daze: 62, dx: 0, dz: 0, by: NOBODY });
  tell(w, 'land', how / 12, p.x, p.y, p.z, p.id, 9);
}

function fall(p: Person): Person {
  p.vy -= 19 * DT;
  return p;
}

// --- Seeing and hearing ---

/** How fast somebody at this distance and angle is noticed, a second. Sharp ahead, weak at the sides. */
function notice(p: Person, away: number, straight: number): number {
  const far = p.kind.far;
  if (away > far || straight < -0.1) return 0;
  if (straight > 0.82) return away < 7 ? 5 : 4.2 * (1 - away / far) + 0.55;
  if (away > far * 0.45) return 0;
  return straight > 0.4 ? 1.9 * (1 - away / (far * 0.5)) : away < 4 ? 0.9 : 0;
}

function see(w: World, p: Person, ticks: number): void {
  const { mind } = p;
  const eye = headOf(p);
  const [fx, fz] = [-sin(p.yaw + p.look), -cos(p.yaw + p.look)];
  for (let who = 0; who <= w.people.length; who++) {
    if (who === p.id) continue;
    // Most of a crowd is too far off to matter, and that should cost nothing.
    const o = who === PLAYER ? w.player : w.people[who - 1];
    if ((Math.abs(o.x - p.x) >= p.kind.far || Math.abs(o.z - p.z) >= p.kind.far) && !mind.sees.has(who)) continue;
    if (who === PLAYER && (w.player.gone || p.blind > 0 || safe(w, p))) continue;
    const at = placeOf(w, who)!;
    const [dx, dz] = [at.x - p.x, at.z - p.z];
    const away = length(dx, dz);
    let rate = 0;
    if (away < p.kind.far) {
      const straight = away < 0.6 ? 1 : (dx * fx + dz * fz) / away;
      rate = notice(p, away, straight);
      if (rate > 0 && hides(w, p, at.x, at.y + 1.2, at.z)) rate = 0;
      if (rate > 0) {
        const head = at.y + (at.low === 2 ? 0.3 : HEAD - at.low * 0.8);
        const chest = at.y + (at.low === 2 ? 0.2 : CHEST - at.low * 0.6);
        const parts = (clearView(w, p.x, eye, p.z, at.x, head, at.z) ? 0.55 : 0) + (clearView(w, p.x, eye, p.z, at.x, chest, at.z) ? 0.45 : 0);
        rate *= parts * (at.low > 0.5 && at.low <= 1 ? 0.6 : 1) * (length(at.vx, at.vz) > 5 ? 1.35 : 1) * p.kind.quick;
        if (mind.wants.do !== 'post' || mind.wary > 0.3) rate *= 1.7;
        if (ruling(mind) === 'calm') rate *= 0.45;
        if (who === PLAYER) rate *= carried(w)?.seen ?? 1;
        if (rate > 0) rate *= gazes(w, p);
      }
    }
    const before = mind.sees.get(who) ?? 0;
    const now = clamp(before + (rate > 0 ? rate : -0.7) * ticks * DT, 0, 1);
    if (now === 0) mind.sees.delete(who);
    else mind.sees.set(who, now);
    if (rate > 0) spot(w, p, who, before, now, at);
    else if (before === 1 && who === PLAYER) remember(mind, 'lost', w.tick, who, at.x, at.y, at.z);
  }
  checkBeliefs(w, p, eye, fx, fz, ticks);
}

/** Nobody picks a fight with whoever is still choosing a kit. */
function safe(w: World, p: Person): boolean {
  if (w.place.stands && w.tick < 60) return true;
  const { start, stands } = w.place;
  return stands !== undefined && length(w.player.x - start.x, w.player.z - start.z) < HAVEN && !p.mind.where.has(PLAYER);
}

/** Somebody is in view. What was only a shape becomes a belief once there is no doubt. */
function spot(w: World, p: Person, who: number, before: number, now: number, at: Spot & { low: number; vx: number; vz: number }): void {
  const { mind } = p;
  const side = sideOf(mind, who);
  if (now >= 1) {
    const old = mind.where.get(who);
    // What one of them sees, all of them know.
    if (p.kind.choir) for (const o of w.people) if (o !== p && o.kind.choir && !o.down && who !== o.id) {
      believe(o.mind, who, at.x, at.y, at.z, 1, w.tick, false, Math.min(1, at.low));
      o.mind.sides.set(who, side);
    }
    // Truth pushes a lie about the same person out, and that stings.
    if (old?.lie && length(old.x - at.x, old.z - at.z) > 2.5) broken(w, p, old);
    believe(mind, who, at.x, at.y, at.z, 1, w.tick, false, Math.min(1, at.low));
    if (who !== PLAYER && at.low === 2 && !w.people[who - 1].kind.flies && !mind.remembers.some((m) => m.what === 'fell' && m.who === who)) {
      remember(mind, 'fell', w.tick, who, at.x, at.y, at.z);
      if (sideOf(mind, who) !== 'foe') {
        feel(mind, mind.temper.what === 'fear' ? 'fear' : 'grief', 0.35, who);
        say(w, p, 'no');
        if (!known(mind, PLAYER)) mind.wants = { do: 'search', x: at.x, y: at.y, z: at.z, left: 3 };
      }
    }
    if (before < 1 && who === PLAYER) {
      remember(mind, 'saw', w.tick, who, at.x, at.y, at.z);
      if (side === 'foe') {
        say(w, p, 'there');
        if (mind.trained && !p.kind.ears && w.tick - p.called > 600) p.call = CALL;
        if (mind.temper.what === 'fear') feel(mind, 'fear', 0.2, who);
      }
    }
  } else if (before < 0.3 && now >= 0.3 && who === PLAYER && side === 'foe' && !known(mind, who, 0.6)) {
    believe(mind, who, at.x, at.y, at.z, 0.35, w.tick);
    say(w, p, 'huh');
  }
}

/** Looking at the place where somebody should be, and seeing nobody, ends the belief. */
function checkBeliefs(w: World, p: Person, eye: number, fx: number, fz: number, ticks: number): void {
  const { mind } = p;
  for (const b of mind.where.values()) {
    if (b.sure <= 0) continue;
    if ((mind.sees.get(b.who) ?? 0) >= 1) continue;
    b.sure = Math.max(0, b.sure - 0.03 * ticks * DT);
    if (w.tick - b.tick < 35) continue;
    const [dx, dz] = [b.x - p.x, b.z - p.z];
    const away = length(dx, dz);
    // Somebody is there, they just can't say who yet.
    const there = !b.lie && (mind.sees.get(b.who) ?? 0) > 0 ? placeOf(w, b.who) : null;
    if (there && length(there.x - b.x, there.z - b.z) < 2.5) continue;
    // A good lie holds from afar for a while, and up close it's only air.
    if (b.lie && away > 4.5 && w.tick - b.tick < 330) continue;
    // Those who only listen have to feel around for you.
    if (p.kind.ears && away > 1.3) continue;
    // A vague belief has to be walked up to.
    if (away > (b.sure > 0.6 ? 14 : 6) || (away > 1 && (dx * fx + dz * fz) / away < 0.75)) continue;
    if (!clearView(w, p.x, eye, p.z, b.x, b.y + 1, b.z)) continue;
    broken(w, p, b);
  }
}

function broken(w: World, p: Person, b: Belief): void {
  const { mind } = p;
  mind.where.delete(b.who);
  if (b.lie) {
    mind.wary = Math.min(1, mind.wary + 0.45);
    remember(mind, 'lied', w.tick, b.who, b.x, b.y, b.z);
    say(w, p, 'what');
    tell(w, 'doubt', 1, p.x, headOf(p), p.z, p.id);
  }
  if (sideOf(mind, b.who) === 'foe') {
    if (!b.lie) say(w, p, 'nobody');
    mind.next = null;
    mind.wants = { do: 'search', x: b.x, y: b.y, z: b.z, left: 2 + Math.round(mind.wary * 2) };
  }
}

export function clearView(w: World, ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
  return w.space.clear(ax, ay, az, bx, by, bz);
}

/** Whether a mind has an idea where somebody is. */
export function known(m: Mind, who: number, sure = 0.25): Belief | null {
  const b = m.where.get(who);
  return b && b.sure >= sure ? b : null;
}

/** Everybody within `loud` meters of walking hears it. */
export function sound(w: World, what: string, x: number, y: number, z: number, who: number, loud: number): void {
  if (!w.people.some((p) => !p.down && p.id !== who && length(p.x - x, p.z - z) < loud)) return;
  w.paths.flood({ x, y, z }, loud);
  for (const p of w.people) {
    if (p.down || p.id === who) continue;
    const far = w.paths.heardAt(p);
    if (far > loud) continue;
    hear(w, p, what, x, y, z, who, far / loud);
  }
}

function hear(w: World, p: Person, what: string, x: number, y: number, z: number, who: number, faint: number): void {
  const { mind } = p;
  if (what === 'call') {
    // A stranger's scream is worth a look.
    if (sideOf(mind, who) === 'none' && mind.wants.do === 'post' && ruling(mind) !== 'calm') {
      if (mind.trained) mind.wants = { do: 'search', x, y: y - HEAD, z, left: 1 };
      else feel(mind, 'fear', 0.3);
    }
    // Friends pass on what they believe, true or not.
    const caller = w.people[who - 1];
    if (sideOf(mind, who) !== 'friend') return;
    for (const b of caller.mind.where.values()) {
      if (b.who === p.id || sideOf(caller.mind, b.who) !== 'foe') continue;
      if (known(mind, b.who, 0.8)) continue;
      believe(mind, b.who, b.x, b.y, b.z, 0.85, w.tick, b.lie);
      remember(mind, 'told', w.tick, who, b.x, b.y, b.z);
      if (sideOf(mind, b.who) === 'none') mind.sides.set(b.who, 'foe');
    }
    return;
  }
  if (p.kind.ears || (ruling(mind) === 'calm' && what !== 'shot')) return;
  if (what === 'cry') {
    // Every guard knows what that means.
    if (p.ridden || !p.kind.gun) return;
    remember(mind, 'heard', w.tick, who, x, y, z);
    if (mind.wants.do === 'post' || mind.wants.do === 'look') mind.wants = { do: 'search', x, y, z, left: 2 };
    p.way = null;
    say(w, p, 'cry');
    return;
  }
  if (what === 'shot' || what === 'fall') {
    remember(mind, what === 'shot' ? 'shot' : 'heard', w.tick, who, x, y, z);
    if (mind.wants.do === 'post') mind.wants = { do: 'look', x, y: y + 1, z, until: w.tick + 100 };
    if (mind.temper.what === 'fear') feel(mind, 'fear', 0.25 * (1 - faint));
    return;
  }
  // Steps of people one knows are nothing.
  if (who !== PLAYER || sideOf(mind, PLAYER) !== 'foe' || (mind.sees.get(PLAYER) ?? 0) >= 1) return;
  const old = mind.where.get(PLAYER);
  if (old && old.sure > 0.6 && w.tick - old.tick < 240) return;
  // The fainter, the vaguer.
  const off = 0.4 + faint * 2.6;
  believe(mind, PLAYER, x + w.dice.range(-off, off), y, z + w.dice.range(-off, off), old && old.sure > 0.4 ? 0.55 : 0.42, w.tick);
  remember(mind, 'heard', w.tick, who, x, y, z);
  if (!old) say(w, p, 'huh');
}

export function say(w: World, p: Person, text: Bark): void {
  if (p.says && w.tick - p.says.tick < 50 && text !== 'there') return;
  if (p.says?.text === text && w.tick - p.says.tick < 240) return;
  for (const o of p.kind.choir ? w.people : [p]) if (o === p || (o.kind.choir && !o.down)) {
    o.says = { text, tick: w.tick };
    tell(w, 'say', 1, o.x, headOf(o), o.z, o.id);
  }
}

// --- Wanting ---

/** Chooses what to want from what is seen, believed, felt and remembered. */
function decide(w: World, p: Person): void {
  const { mind } = p;
  const rules = ruling(mind);
  const { about } = mind.feels;
  const set = (want: Mind['wants']): void => {
    if (mind.wants.do === want.do && 'who' in want && 'who' in mind.wants && mind.wants.who === want.who) {
      Object.assign(mind.wants, want);
      return;
    }
    mind.wants = want;
    p.way = null;
    p.cover = null;
    if (want.do !== 'fight') p.gun.phase = 'down';
  };
  if (mind.wants.do === 'wish' && holdsWish(w, p)) return;
  const foe = nearestFoe(p);
  if (mind.wants.do === 'meet') {
    if (w.tick < mind.wants.until && !isDown(w, mind.wants.who) && !recall(mind, 'hurt', w.tick, 60)) return;
    set({ do: 'post' });
  }
  if (rules === 'anger' && (about === NOBODY || isDown(w, about))) {
    // Anger finds somebody.
    let near = 9;
    for (const [who, much] of mind.sees) {
      const at = placeOf(w, who);
      if (much < 0.3 || !at || isDown(w, who) || length(at.x - p.x, at.z - p.z) > near) continue;
      near = length(at.x - p.x, at.z - p.z);
      mind.feels.about = who;
      believe(mind, who, at.x, at.y, at.z, 1, w.tick);
    }
  }

  if (rules === 'fear') {
    const scary = about !== NOBODY ? mind.where.get(about) : foe ?? undefined;
    const last = scary ?? recall(mind, 'hurt', w.tick, 600) ?? recall(mind, 'shot', w.tick, 600);
    if (mind.wants.do !== 'flee') {
      say(w, p, 'run');
      // Those without a gun have a voice.
      if (!mind.trained && w.tick - p.called > 500) p.call = 24;
    }
    set({ do: 'flee', who: scary?.who ?? NOBODY, x: last?.x ?? p.x, y: last?.y ?? p.y, z: last?.z ?? p.z });
    return;
  }
  if (rules === 'grief') {
    const at = about !== NOBODY ? mind.where.get(about) : undefined;
    if (mind.wants.do !== 'mourn') say(w, p, 'sigh');
    set({ do: 'mourn', x: at?.x ?? p.x, y: at?.y ?? p.y, z: at?.z ?? p.z });
    return;
  }
  if (rules === 'longing') {
    const at = about !== NOBODY ? mind.where.get(about) : undefined;
    const to = at ?? w.place.sea ?? p.post;
    if (mind.wants.do !== 'go') say(w, p, 'miss');
    set({ do: 'go', who: at ? about : NOBODY, x: to.x, y: to.y, z: to.z });
    return;
  }
  if (rules === 'calm' && !recall(mind, 'hurt', w.tick, 90)) {
    if (mind.wants.do !== 'post') set({ do: 'post' });
    return;
  }
  // Strong anger needs somebody to be about, and doesn't care whose side they are on.
  if (rules === 'anger' && about !== NOBODY && known(mind, about, 0.1) && !isDown(w, about)) {
    set({ do: 'fight', who: about });
    return;
  }
  if (foe && foe.sure > 0.6) {
    if (mind.trained) set({ do: 'fight', who: foe.who });
    else {
      feel(mind, 'fear', 0.7, foe.who);
    }
    return;
  }
  if (foe && mind.trained) {
    // A vague idea is worth a look, and a second one is worth a walk.
    if (foe.sure > 0.5 || w.tick - foe.tick > 70) {
      if (mind.wants.do !== 'search') set({ do: 'search', x: foe.x, y: foe.y, z: foe.z, left: 1 });
    } else if (mind.wants.do !== 'search') set({ do: 'look', x: foe.x, y: foe.y + 1.4, z: foe.z, until: w.tick + 80 });
    return;
  }
  if (mind.wants.do === 'look' && w.tick < mind.wants.until) return;
  if (mind.wants.do === 'search' && mind.wants.left > 0) return;
  if (mind.wants.do === 'search') say(w, p, 'gone');
  if (mind.wants.do !== 'post') set(mind.next ?? { do: 'post' });
  mind.next = null;
}

function isDown(w: World, who: number): boolean {
  return who === PLAYER ? w.player.gone : w.people[who - 1]?.down ?? true;
}

/** The foe a mind is surest about. */
function nearestFoe(p: Person): Belief | null {
  let best: Belief | null = null;
  let score = 0.2;
  for (const b of p.mind.where.values()) {
    if (sideOf(p.mind, b.who) !== 'foe' || p.mind.remembers.some((m) => m.what === 'fell' && m.who === b.who)) continue;
    const s = b.sure + 0.3 / (1 + length(b.x - p.x, b.z - p.z));
    if (b.sure > 0.2 && s > score) {
      score = s;
      best = b;
    }
  }
  return best;
}

// --- Doing ---

function act(w: World, p: Person): void {
  const { mind } = p;
  const want = mind.wants;
  let low = 0;
  if (p.call > 0 && --p.call === 0) {
    p.called = w.tick;
    tell(w, 'call', 1, p.x, headOf(p), p.z, p.id, VOICE);
  }
  switch (want.do) {
    case 'post': {
      if (w.place.speaker && dreams(w, p)) {
        dream(w, p);
        break;
      }
      const stops = p.route.length > 0 ? p.route : [p.post];
      const to = stops[p.leg % stops.length];
      if (p.route.length > 0 && crosses(w, p, to, (spot, pace, close) => walk(w, p, spot, pace, close), (yaw) => face(p, yaw, 2.5))) glance(w, p);
      else if (walk(w, p, to, p.kind.stroll, 0.5)) {
        if (p.route.length === 0) face(p, p.post.yaw, 2.5);
        if (p.route.length > 0 && ++p.wait > p.rests) {
          p.wait = 0;
          p.leg++;
        }
        // Somewhere they can't get back from, they make themselves at home.
        if (p.way?.length === 0 && length(to.x - p.x, to.z - p.z) > 1.5 && ++p.lost > 900) {
          p.post = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
          p.route = [];
          p.lost = 0;
        }
        glance(w, p);
      } else p.look *= 0.94;
      break;
    }
    case 'look':
      stop(p);
      faceTo(p, want.x, want.z, 5);
      break;
    case 'search': {
      if (walk(w, p, want, p.kind.stroll * 1.35, 1.6)) {
        glance(w, p, 1.6);
        if (++p.wait > 100) {
          p.wait = 0;
          want.left--;
          if (want.left > 0) Object.assign(want, near(w, want, 7));
          p.way = null;
        }
      } else glance(w, p, 0.9);
      break;
    }
    case 'flee': {
      const from = want.who !== NOBODY ? mind.where.get(want.who) ?? want : want;
      if (!p.wayTo || p.way === null) p.wayTo = away(w, p, from);
      if (walk(w, p, p.wayTo, p.kind.hurry, 0.8)) {
        low = 1;
        faceTo(p, from.x, from.z, 6);
        if (length(from.x - p.x, from.z - p.z) < 9 && ++p.wait > 40) {
          p.wait = 0;
          p.way = null;
        }
      }
      break;
    }
    case 'mourn':
      if (walk(w, p, want, p.kind.stroll * 0.7, 1.2)) low = 1;
      p.look *= 0.95;
      break;
    case 'meet': {
      const at = placeOf(w, want.who)!;
      if (walk(w, p, at, p.kind.hurry * 0.72, 1.25)) {
        faceTo(p, at.x, at.z, 7);
        say(w, p, 'know');
      }
      break;
    }
    case 'go':
      if (walk(w, p, want, p.kind.stroll, want.who === NOBODY ? 0.6 : 1.8)) {
        if (want.who === NOBODY) face(p, w.place.sea?.yaw ?? p.yaw, 2);
        else faceTo(p, want.x, want.z, 4);
      }
      break;
    case 'wish':
      low = doWish(w, p, want);
      break;
    case 'fight':
      low = fight(w, p, want.who);
      break;
  }
  p.low += clamp(low - p.low, -0.09, 0.09);
  if (want.do !== 'fight' && !(want.do === 'wish' && want.act === 'hit') && !(w.place.speaker && dreams(w, p))) p.pitch *= 0.9;
  const [ox, oz] = [p.x, p.z];
  avoid(w, p);
  careful(w, p);
  if (stopsAt(w, p)) p.vx = p.vz = 0;
  landed(w, p, moveBody(w.space, fall(p), DT));
  stride(w, p, ox, oz, length(p.vx, p.vz) > 3 ? 0.8 : 0.4);
}

/** How long a step is at this speed: short when strolling, long when running. `aside` is how much of it goes sideways, where feet would cross. */
export const stepOf = (speed: number, aside = 0): number => Math.max(0.25, 0.62 * Math.sqrt(speed)) * (1 - 0.5 * aside);
/** How much of somebody's way goes to their side, from 0 to 1. */
export const asideOf = (p: { vx: number; vz: number; yaw: number }): number => Math.min(1, Math.abs(p.vx * cos(p.yaw) - p.vz * sin(p.yaw)) / Math.max(0.2, length(p.vx, p.vz)));

/** Counts the steps on the way from `x` and `z`, and a foot is heard with each. */
export function stride(w: World, p: Person, x: number, z: number, loud: number): void {
  const before = Math.floor(p.steps);
  p.steps += length(p.x - x, p.z - z) / stepOf(length(p.vx, p.vz), asideOf(p));
  if (Math.floor(p.steps) !== before) tell(w, 'tread', loud, p.x, p.y, p.z, p.id);
}

/** Nobody steps off an edge by themselves, however much they want to be over there. */
function careful(w: World, p: Person): void {
  if (!p.grounded || p.y < 0.8) return;
  const drops = (x: number, z: number): boolean => w.space.floor(x, p.y + 0.5, z, 0.12) < p.y - 0.7;
  if (drops(p.x + p.vx * 0.14, p.z)) p.vx = 0;
  if (drops(p.x + p.vx * DT, p.z + p.vz * 0.14)) p.vz = 0;
}

export function stop(p: Person): void {
  p.vx *= 0.8;
  p.vz *= 0.8;
}

function turn(from: number, to: number): number {
  const d = to - from;
  return d - Math.PI * 2 * Math.floor(d / (Math.PI * 2) + 0.5);
}

function face(p: Person, yaw: number, speed: number): number {
  const d = turn(p.yaw, yaw);
  p.yaw += clamp(d * 0.16, -speed * DT, speed * DT);
  p.look *= 0.9;
  return Math.abs(d);
}

export function faceTo(p: Person, x: number, z: number, speed: number): number {
  if (length(x - p.x, z - p.z) < 0.05) return 0;
  return face(p, turnTo(x - p.x, z - p.z, p.yaw), speed);
}

/** Looks around without moving the shoulders. */
export function glance(w: World, p: Person, more = 1): void {
  const t = (w.tick + p.id * 97) / 150;
  const s = sin(t * 2.1) + 0.6 * sin(t * 1.3 + p.id);
  p.look += (clamp(s * 0.55 * more, -1.1, 1.1) - p.look) * 0.06;
}

/** Walks to a place. True once there. */
export function walk(w: World, p: Person, to: Spot, speed: number, close: number): boolean {
  if (length(to.x - p.x, to.z - p.z) < close && Math.abs(to.y - p.y) < 1.2) {
    stop(p);
    p.way = null;
    return true;
  }
  p.wayAge++;
  const moved = p.wayTo && length(p.wayTo.x - to.x, p.wayTo.z - to.z) > 0.8;
  if (!p.way || (moved && p.wayAge > 25)) {
    // One path a tick for the whole crowd.
    if (w.pathAt === w.tick) {
      stop(p);
      return false;
    }
    w.pathAt = w.tick;
    p.way = w.paths.find(p, to, p.kind.gun, true) ?? [];
    p.wayTo = { x: to.x, y: to.y, z: to.z };
    p.wayAge = p.stuck = 0;
  }
  while (p.way.length > 0 && length(p.way[0].x - p.x, p.way[0].z - p.z) < 0.32) p.way.shift();
  const next = p.way[0];
  if (!next) {
    stop(p);
    // As near as it gets.
    return true;
  }
  const [dx, dz] = [next.x - p.x, next.z - p.z];
  const l = length(dx, dz);
  faceTo(p, next.x, next.z, 7);
  // Turning on the spot looks better than walking sideways.
  const ahead = (-sin(p.yaw) * dx - cos(p.yaw) * dz) / l;
  const v = speed * clamp(0.25 + ahead, 0.15, 1);
  p.vx += ((dx / l) * v - p.vx) * 0.16;
  p.vz += ((dz / l) * v - p.vz) * 0.16;
  openDoors(w, p);
  p.stuck = length(p.vx, p.vz) < 0.2 ? p.stuck + 1 : 0;
  if (p.stuck > 60) p.way = null;
  return false;
}

export function openDoors(w: World, p: Person): void {
  for (const door of w.space.doors) {
    const { def } = door;
    if (door.wide || p.y > def.y1 || p.y + 1 < def.y0) continue;
    const [x, z] = [(def.x0 + def.x1) / 2, (def.z0 + def.z1) / 2];
    const [dx, dz] = [x - p.x, z - p.z];
    if (length(dx, dz) > 1.25 || dx * p.vx + dz * p.vz < 0 || (door.locked && !p.kind.gun)) continue;
    door.wide = true;
    // Nobody shuts doors behind them when they run at somebody.
    const { do: does } = p.mind.wants;
    door.shutAt = does === 'fight' || does === 'search' ? 0 : w.tick + 110;
    tell(w, 'door', 1, x, def.y0 + 1, z, p.id);
  }
}

/** Keeps bodies out of each other. */
function avoid(w: World, p: Person): void {
  const push = (x: number, y: number, z: number, r: number): void => {
    const [dx, dz] = [p.x - x, p.z - z];
    const l = length(dx, dz);
    if (l >= r || l < 1e-4 || Math.abs(y - p.y) > 1.5) return;
    const k = ((r - l) / r) * 2.2;
    // Sideways too, so that two people who meet head on get past.
    p.vx += (dx / l) * k - (dz / l) * k * 0.6;
    p.vz += (dz / l) * k + (dx / l) * k * 0.6;
  };
  for (const o of w.people) if (Math.abs(o.x - p.x) < 0.85 && Math.abs(o.z - p.z) < 0.85 && o !== p && !o.aboard) push(o.x, o.y, o.z, o.down ? 0.5 : 0.85);
  if (!w.player.gone) push(w.player.x, w.player.y, w.player.z, 0.8);
}

/** A free place near another. */
function near(w: World, at: Spot, far: number): Spot {
  for (let i = 0; i < 60; i++) {
    const n = w.paths.some(w.dice, at, far);
    if (length(n.x - at.x, n.z - at.z) < far && Math.abs(n.y - at.y) < 0.8) return { ...n };
  }
  return { x: at.x, y: at.y, z: at.z };
}

/** A place far from something, best out of its sight. */
export function away(w: World, p: Person, from: Spot): Spot {
  let best: Spot = p.post;
  let score = -Infinity;
  for (let i = 0; i < 40; i++) {
    const n = w.paths.some(w.dice, p, 26);
    const walkTo = length(n.x - p.x, n.z - p.z);
    if (Math.abs(n.y - p.y) > 1 || walkTo > 26) continue;
    const s = Math.min(18, length(n.x - from.x, n.z - from.z)) - walkTo * 0.35 + (w.space.clear(from.x, from.y + 1.5, from.z, n.x, n.y + 1, n.z) ? 0 : 7);
    if (s > score) {
      score = s;
      best = n;
    }
  }
  return { ...best };
}

/** A place to crouch behind something, from which one can still shoot when standing. */
function coverFrom(w: World, p: Person, foe: Spot): Spot | null {
  let best: Spot | null = null;
  let score = -Infinity;
  for (let i = 0; i < 260; i++) {
    const n = w.paths.some(w.dice, p, 9);
    const walkTo = length(n.x - p.x, n.z - p.z);
    const toFoe = length(n.x - foe.x, n.z - foe.z);
    if (walkTo > 9 || toFoe < 4 || toFoe > 20 || Math.abs(n.y - p.y) > 0.8) continue;
    if (w.space.clear(n.x, n.y + 0.85, n.z, foe.x, foe.y + 1.5, foe.z) || !w.space.clear(n.x, n.y + 1.5, n.z, foe.x, foe.y + 1.3, foe.z)) continue;
    const s = -walkTo - Math.abs(toFoe - 9) * 0.4;
    if (s > score && !w.people.some((o) => o !== p && o.cover && length(o.cover.x - n.x, o.cover.z - n.z) < 1.5)) {
      score = s;
      best = { ...n };
    }
  }
  return best;
}

/** Shoots at where it believes the foe to be. Returns how low to stand. */
export function fight(w: World, p: Person, who: number): number {
  const { mind, gun } = p;
  const b = mind.where.get(who);
  if (!b) return 0;
  const angry = mind.feels.what === 'anger' && mind.feels.much >= STRONG;
  const toFoe = length(b.x - p.x, b.z - p.z);
  if (p.kind.ears) {
    // A hand on your forehead, and it's quiet in there.
    if (walk(w, p, b, p.kind.hurry, 1.4) && w.tick - p.called > 150 && hush(w, p, who)) p.called = w.tick;
    return 0;
  }
  if (!p.kind.gun || p.disarmed || !mind.trained) {
    // Bare hands: up close, and a shove.
    if (walk(w, p, b, p.kind.hurry, 1.45) && (w.tick + p.id * 7) % 50 === 0) shove(w, p, who);
    return 0;
  }
  const eye = headOf(p);
  const chest = b.y + CHEST - b.low * 0.55;
  const seesPlace = w.space.clear(p.x, p.y + 1.5, p.z, b.x, chest, b.z);
  const settled = gun.phase === 'aim' || gun.phase === 'fire';

  // Where to stand. Anger walks up to people and forgets about cover.
  if (angry) {
    if (toFoe > 5 || !seesPlace) walk(w, p, b, p.kind.hurry * 0.8, 4.5);
    else stop(p);
  } else if (!settled) {
    if (!p.cover && w.tick - p.coverAge > 90) {
      p.coverAge = w.tick;
      p.cover = coverFrom(w, p, b);
    } else if (p.cover && w.tick - p.coverAge > 420) p.cover = null;
    if (p.cover) {
      if (!walk(w, p, p.cover, p.kind.hurry, 0.4)) {
        gun.phase = 'rest';
        gun.t = 14;
        return 0;
      }
    } else if (!seesPlace) {
      walk(w, p, b, p.kind.hurry * 0.8, 2);
      gun.phase = 'rest';
      gun.t = 14;
      return 0;
    } else stop(p);
  } else stop(p);

  const inWay = seesPlace && blocked(p, b, who);
  if (inWay && !settled) {
    // A step to the side, to get past a friend.
    const k = (p.id % 2 ? 1 : -1) * p.kind.stroll;
    p.vx = (-(b.z - p.z) / Math.max(1, toFoe)) * k;
    p.vz = ((b.x - p.x) / Math.max(1, toFoe)) * k;
  }

  const off = faceTo(p, b.x, b.z, angry ? 8 : 5.5);
  p.pitch = clamp((chest - eye) / Math.max(1, toFoe), -1, 1);

  switch (gun.phase) {
    case 'down':
    case 'rest':
      if (gun.phase === 'down') Object.assign(gun, { phase: 'rest', t: angry ? 14 : 38 });
      if (--gun.t <= 0 && seesPlace && off < 0.5 && !inWay) {
        Object.assign(gun, { phase: 'aim', t: angry ? AIM * 0.6 : AIM });
        tell(w, 'aim', 1, p.x, eye, p.z, p.id);
      }
      break;
    case 'aim': {
      // It follows for most of the way, then stays. That is the moment to move.
      if (gun.t > 9) Object.assign(gun, { x: b.x, y: chest, z: b.z });
      if (--gun.t <= 0) Object.assign(gun, { phase: 'fire', t: 0, left: 3 });
      if (inWay) Object.assign(gun, { phase: 'rest', t: 20 });
      break;
    }
    case 'fire':
      if (--gun.t <= 0) {
        gun.t = BETWEEN;
        gun.left--;
        shoot(w, p, angry ? 0.05 : mind.feels.what === 'fear' ? 0.045 : 0.018);
        if (gun.left <= 0) Object.assign(gun, { phase: 'rest', t: angry ? 24 : 55 + w.dice.int(40) });
      }
      break;
  }
  return p.cover && gun.phase === 'rest' ? 1 : 0;
}

/** Whether a friend, as far as this mind knows, stands in the line of fire. */
function blocked(p: Person, b: Spot, foe: number): boolean {
  const [dx, dz] = [b.x - p.x, b.z - p.z];
  const l = length(dx, dz);
  for (const f of p.mind.where.values()) {
    if (f.who === foe || f.who === PLAYER || p.mind.remembers.some((m) => m.what === 'fell' && m.who === f.who) || sideOf(p.mind, f.who) !== 'friend' || f.sure < 0.5) continue;
    const t = ((f.x - p.x) * dx + (f.z - p.z) * dz) / (l * l);
    if (t <= 0 || t >= 1) continue;
    if (length(p.x + dx * t - f.x, p.z + dz * t - f.z) < 0.7) return true;
  }
  return false;
}

/** One bullet from somebody's gun, at whatever it points at. */
export function shoot(w: World, p: Person, spread: number): void {
  if (p.aboard) return fireAboard(w, p);
  const side = 0.2;
  const [x, y, z] = [p.x + cos(p.yaw) * side - sin(p.yaw) * 0.7, p.y + 1.42 - p.low * LOW, p.z - sin(p.yaw) * side - cos(p.yaw) * 0.7];
  const [dx, dy, dz] = [p.gun.x - x, p.gun.y - y, p.gun.z - z];
  const l = Math.max(0.1, Math.sqrt(dx * dx + dy * dy + dz * dz));
  const d = w.dice;
  w.shots.push({
    x, y, z, by: p.id, age: 0,
    dx: dx / l + d.range(-spread, spread), dy: dy / l + d.range(-spread, spread) * 0.7, dz: dz / l + d.range(-spread, spread),
  });
  tell(w, 'shot', 1, x, y, z, p.id, 45);
}

export function shove(w: World, p: Person, who: number): void {
  const at = placeOf(w, who);
  if (!at || length(at.x - p.x, at.z - p.z) > 1.6) return;
  const [dx, dz] = [-sin(p.yaw), -cos(p.yaw)];
  tell(w, 'shove', 1, at.x, at.y + 1.2, at.z, p.id, 8);
  if (who !== PLAYER) unhelm(w, w.people[who - 1]);
  if (who === PLAYER) w.hurtPlayer(12, p.id, dx, dz);
  else hit(w, w.people[who - 1], { hurt: 15, daze: 16, dx: dx * 2, dz: dz * 2, by: p.id });
}

/** Being hurt by somebody changes what one thinks of them. Once is an accident between friends. */
export function blame(w: World, p: Person, by: number): void {
  const { mind } = p;
  if (by === p.id) return;
  const at = placeOf(w, by);
  if (!at) return;
  if (sideOf(mind, by) === 'friend') {
    const times = mind.remembers.filter((m) => m.what === 'hurt' && m.who === by).length;
    if (times < 2 && ruling(mind) !== 'anger') {
      say(w, p, 'watch');
      feel(mind, 'anger', 0.3, by);
      return;
    }
  }
  if (ruling(mind) !== 'calm' && ruling(mind) !== 'longing') mind.sides.set(by, 'foe');
  if (!known(mind, by, 0.6)) believe(mind, by, at.x, at.y, at.z, 0.7, w.tick);
}
