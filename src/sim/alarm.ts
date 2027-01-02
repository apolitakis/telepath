/**
 * The police. Nobody counts stars: they only know what somebody told them.
 *
 * Whoever sees you do something that people can't do keeps it as a tale, and after a moment picks up the phone. Until
 * they are through, the city knows nothing, so the call is the thing to stop: knock it out of their hands, take the
 * memory, or change how they feel. What a caller feels decides what arrives. Fear makes you bigger than you are, calm
 * calls everything off, and longing forgets why it called. They also say where they think you are, true or not.
 *
 * What was told, and how much of it, decides who comes, in src/content/alarm.ts. Police are people with radios, so they
 * call as well. A squad that stops answering is news too. When nobody has anything to say, the city slowly forgets.
 */
import { clamp, cos, length, sin } from './math.ts';
import { believe, PLAYER, recall, ruling, sideOf, STRONG, type Deed, type Feeling, type Tale } from './mind.ts';
import { headOf, known, newPerson, say, type Kind, type Person } from './people.ts';
import type { Spot } from './paths.ts';
import { Rng } from './rng.ts';
import { tell, type World } from './world.ts';
import { newAgent, presents } from './agents.ts';
import { vanish } from './passers.ts';
import { turnTo } from './walker.ts';
import { stepVehicles, summon, type Vehicle } from './vehicles.ts';

/** One step up, and whom it brings. */
export interface Threat {
  /** What they think you are. */
  name: string;
  /** How much has to be told before they think so. */
  from: number;
  /** How many of them on foot at once, and who sits in each flyer, in turn. */
  feet: number;
  squads: readonly (readonly string[])[];
  /** How many of these are around at once. */
  gunships: number;
  tanks: number;
  /** And how many agents, who come on their own. See agents.ts. */
  agents: number;
}
export interface Response {
  /** The first is what comes at 1. */
  threats: readonly Threat[];
  kinds: Record<string, Kind>;
  /** Towers that only flyers have to mind: the middle, how wide and deep, and how high. */
  towers?: readonly { x: number; z: number; w: number; d: number; h: number }[];
  /** What each thing you do is worth once it is told. */
  worth: Record<Deed, number>;
}

export interface Alarm {
  /** Without it nobody ever calls. */
  response: Response | null;
  /** 0 to the number of threats. */
  level: number;
  /** How much they have been told. */
  points: number;
  /** When they last heard of you, or saw you. */
  news: number;
  /** Where they think you are. */
  at: Spot;
  /** Which way you were going then, a second. */
  drift: Spot;
  /** What they have been told you do, by kind. */
  file: Record<Deed, number>;
  /** Things that somebody has told already. */
  heard: Set<number>;
  vehicles: Vehicle[];
  squads: { ids: number[]; since: number; told: number }[];
  /** When the next flyer may leave, and how many have. */
  next: number;
  waves: number;
  /** How often in a row no place was found to land. They look further each time. */
  tries: number;
  /** Goes up by one for every vehicle, for its number. */
  made: number;
  /** Agents: when the next may come, whether by a caller's place, and who is being taken from it right now. How many came, fell, and went home. */
  agents: { next: number; swap: number; taking: { who: number; since: number } | null; came: number; fell: number; freed: number; /** What was left of your focus a moment ago, and where you last used a power. */ left: number; heard: { x: number; y: number; z: number; tick: number } };
  dice: Rng;
}

/** Ticks it takes to tell it: with a radio, and with a phone in a shaking hand. */
const RADIO = 84;
const PHONE = 168;
/** Ticks until somebody gets over it far enough to call. */
const BREATH = 80;
/** Police don't pick up the radio for every single thing. */
const SETTLED = 260;
const STANDS: Spot = { x: 0, y: 0, z: 0 };
/** Without news for this long, they begin to forget, this much a tick. */
const QUIET = 1200;
const FORGET = 1 / 200;
/** How much a caller's feeling changes the story. */
const TELLS: Record<Feeling, number> = { fear: 1.7, anger: 1.15, calm: 0, grief: 0.8, longing: 0 };
const NO_FILE: Record<Deed, number> = { gun: 0, flight: 0, force: 0, mind: 0, hurt: 0, body: 0, war: 0 };
/** What people see when it happens. */
const SHOWN: Partial<Record<string, readonly [Deed, number]>> = {
  fire: ['gun', 1], leap: ['flight', 0.5], soar: ['flight', 1], slam: ['flight', 1.2], kickoff: ['flight', 0.4],
  grip: ['force', 1], push: ['force', 1], recoil: ['force', 0.6], kick: ['hurt', 0.8], stopped: ['force', 0.5], return: ['force', 1.2], snatch: ['force', 0.8], burst: ['force', 0.8], wreck: ['war', 1],
};
/** What only the one it happens to knows of. */
const FELT: Partial<Record<string, number>> = { jab: 0.2, crack: 0.45, take: 0.3, throw: 0.3, enter: 0.9, twitch: 0.6, shout: 0.8, trade: 0.8 };
/** The most they keep track of, and the most police there are on the map. */
const MOST_TALES = 10;
const MOST = 16;

export function newAlarm(seed: string, old?: Alarm): Alarm {
  return { response: old?.response ?? null, level: 0, points: 0, news: 0, at: { x: 0, y: 0, z: 0 }, drift: { ...STANDS }, file: { ...NO_FILE }, heard: new Set(), vehicles: [], squads: [], next: 0, waves: 0, tries: 0, made: 0, agents: { next: 0, swap: 0, taking: null, came: 0, fell: 0, freed: 0, left: 0, heard: { x: 0, y: 0, z: 0, tick: -9999 } }, dice: new Rng(seed, 'police') };
}

// --- What people saw ---

function witness(w: World, p: Person, what: Deed, much: number, at: Spot, tick = w.tick): void {
  const { mind } = p;
  const response = w.alarm.response!;
  const worth = much * response.worth[what];
  const tale: Tale = (mind.tale ??= { deeds: [], x: at.x, y: at.y, z: at.z, from: w.tick + (p.police ? SETTLED : mind.trained ? BREATH / 2 : BREATH) });
  Object.assign(tale, { x: at.x, y: at.y, z: at.z });
  // A burst is one thing to tell, not thirty.
  if (tale.deeds.some((d) => d.what === what && tick - d.tick < (what === 'gun' ? 50 : 1))) return;
  tale.deeds.push({ what, much: worth, tick });
  if (tale.deeds.length > MOST_TALES) tale.deeds.shift();
}

const canTell = (p: Person): boolean => p.agent?.does !== 'free' && !p.down && !p.gone && !p.kind.flies && !p.kind.ears && !p.ridden && p.borne === null && sideOf(p.mind, PLAYER) !== 'friend';

function watch(w: World): void {
  for (const e of w.happened) {
    const felt = FELT[e.what];
    if (felt !== undefined) {
      const p = w.people[e.who - 1];
      if (p && canTell(p)) witness(w, p, 'mind', felt, p);
      continue;
    }
    let deed = SHOWN[e.what];
    if (e.what === 'fall') {
      const fallen = w.people[e.who - 1];
      if (fallen && !fallen.kind.flies && recall(fallen.mind, 'hurt', w.tick, 300)?.who === PLAYER) deed = ['hurt', 1.6];
    }
    if (!deed || (e.what === 'push' && e.how < 0.5)) continue;
    for (const p of w.people) {
      if (!canTell(p) || p.id === e.who) continue;
      if ((p.mind.sees.get(PLAYER) ?? 0) >= 0.6) witness(w, p, deed[0], deed[1], w.player);
      // A shot is heard where it isn't seen, and only tells half of it.
      else if (e.what === 'fire' && e.gun !== 'dart' && length(p.x - e.x, p.z - e.z) < 24 && Math.abs(p.y - e.y) < 6) witness(w, p, 'gun', 0.5, e);
    }
  }
  if (w.tick % 30 !== 0) return;
  // Somebody lies there, and nobody is beside them.
  for (const p of w.people) {
    if (!canTell(p)) continue;
    // Whoever fights you has a reason to call, once.
    const { wants } = p.mind;
    if (p.mind.trained && !p.police && wants.do === 'fight' && wants.who === PLAYER && (p.mind.sees.get(PLAYER) ?? 0) >= 0.6 && !w.alarm.heard.has(-1000 - p.id)) {
      w.alarm.heard.add(-1000 - p.id);
      witness(w, p, 'mind', 1, w.player);
    }
    const body = p.mind.remembers.find((m) => m.what === 'fell' && w.tick - m.tick < 40);
    if (body && !w.alarm.heard.has(-body.who) && !p.mind.tale) {
      w.alarm.heard.add(-body.who);
      witness(w, p, 'body', 1, body);
    }
  }
}

// --- The call ---

/** Something knocks the phone out of their hand. They try again later. */
export function cutOff(w: World, p: Person): void {
  p.report = 0;
  if (p.mind.tale) p.mind.tale.from = w.tick + 240;
  tell(w, 'cutoff', 1, p.x, headOf(p), p.z, p.id);
}

function call(w: World, p: Person, busy: number): void {
  const { mind } = p;
  const { tale } = mind;
  if (!tale) {
    // Whatever it was, it's gone, in the middle of the sentence.
    if (p.report > 0) {
      p.report = 0;
      say(w, p, 'why');
      tell(w, 'hungup', 1, p.x, headOf(p), p.z, p.id);
    }
    return;
  }
  if (!canTell(p)) {
    if (p.report > 0) cutOff(w, p);
    return;
  }
  if (p.report > 0) {
    if (--p.report === 0) finish(w, p, tale);
    return;
  }
  if (w.tick < tale.from || busy >= 2 || p.daze > 0 || p.call > 0 || p.gun.phase === 'aim' || p.gun.phase === 'fire') return;
  if (tale.deeds.reduce((sum, d) => sum + d.much, 0) < 0.8) {
    // Too little to bother anybody with, and after a while it is nothing.
    if (w.tick - tale.from > 900) mind.tale = null;
    return;
  }
  if (w.alarm.level === 0 && ruling(mind) === 'calm') {
    mind.tale = null;
    return;
  }
  p.report = p.reports = p.mind.trained ? RADIO : PHONE;
  say(w, p, 'report');
  tell(w, 'report', p.reports / 60, p.x, headOf(p), p.z, p.id, p.mind.trained ? 0 : 6);
}

function finish(w: World, p: Person, tale: Tale): void {
  const { alarm } = w;
  const { mind } = p;
  mind.tale = null;
  const feels = mind.feels.much >= STRONG * 0.8 ? mind.feels.what : null;
  if (feels === 'longing') {
    say(w, p, 'why');
    return tell(w, 'hungup', 1, p.x, headOf(p), p.z, p.id);
  }
  if (feels === 'calm') {
    // Somebody who sounds like that is believed.
    say(w, p, 'nothing');
    tell(w, 'nothing', 1, p.x, headOf(p), p.z, p.id);
    alarm.points = Math.max(0, threat(alarm, alarm.level - 1)?.from ?? 0);
    if (alarm.level <= 1) alarm.points = 0;
    return settleLevel(w);
  }
  let much = 0;
  for (const d of tale.deeds) {
    much += d.much * (alarm.heard.has(d.tick) ? 0.2 : 1);
    alarm.heard.add(d.tick);
    alarm.file[d.what] += d.much;
  }
  much *= feels ? TELLS[feels] : 1;
  const where = known(mind, PLAYER, 0.2) ?? tale;
  hear(w, { x: where.x, y: where.y, z: where.z }, much, feels === 'fear' ? 2 : 1);
  tell(w, 'reported', much, p.x, headOf(p), p.z, p.id);
  // Sometimes the Office doesn't just pick up.
  if (answers(w, p)) {
    alarm.agents.taking = { who: p.id, since: w.tick };
    p.led = 0;
    tell(w, 'taken', 1, p.x, headOf(p), p.z, p.id);
  }
}

/** News. One call never changes their mind by more than `steps`. */
function hear(w: World, at: Spot, much: number, steps: number): void {
  const { alarm } = w;
  const top = threat(alarm, alarm.level + steps + 1)?.from ?? Infinity;
  Object.assign(alarm, { at, news: w.tick, drift: { ...STANDS }, points: Math.min(alarm.points + much, top - 0.01) });
  settleLevel(w);
}

const threat = (a: Alarm, level: number): Threat | undefined => a.response?.threats[level - 1];

function settleLevel(w: World): void {
  const { alarm } = w;
  const { threats } = alarm.response!;
  let level = 0;
  while (level < threats.length && alarm.points >= threats[level].from) level++;
  if (level === alarm.level) return;
  const up = level > alarm.level;
  alarm.level = level;
  if (up) alarm.next = Math.min(alarm.next, w.tick + 90);
  if (up && (threats[level - 1].agents > (threats[level - 2]?.agents ?? 0))) alarm.agents.next = Math.max(alarm.agents.next, w.tick);
  if (level === 0) {
    alarm.heard.clear();
    alarm.file = { ...NO_FILE };
  }
  tell(w, up ? 'wanted' : 'cooler', level, alarm.at.x, alarm.at.y, alarm.at.z);
}

/** As if somebody had just told them exactly that much. For trying things out. */
export function want(w: World, level: number): void {
  const { alarm } = w;
  if (!alarm.response) return;
  const { x, y, z } = w.player;
  Object.assign(alarm, { points: threat(alarm, level)?.from ?? 0, at: { x, y, z }, news: w.tick, drift: { ...STANDS } });
  settleLevel(w);
}

// --- Those who come ---

/** Whether the player would see it vanish. */
export function inSight(w: World, x: number, y: number, z: number): boolean {
  const { player: p } = w;
  const l = length(x - p.x, z - p.z);
  if (l < 12) return true;
  const ahead = ((x - p.x) * -sin(p.yaw) + (z - p.z) * -cos(p.yaw)) / l;
  return l < 90 && ahead > 0.3 && w.space.clear(p.x, p.y + 1.6, p.z, x, y + 1, z);
}

/** A place to stand near another, or null. */
export function spotNear(w: World, at: Spot, from: number, to: number): Spot | null {
  const { dice } = w.alarm;
  const [turn, far] = [dice.range(0, 6.283), dice.range(from, to)];
  const [x, z] = [at.x + cos(turn) * far, at.z + sin(turn) * far];
  for (const y of at.y > 1 ? [at.y, 0] : [at.y]) {
    const i = w.paths.node(x, y, z, 3);
    if (i >= 0) return { ...w.paths.nodes[i] };
    // Out in the city nobody knows every step, so anywhere with room will do.
    const reach = w.place.walks && w.place.reach;
    if (!reach || (x > reach[0] && z > reach[1] && x < reach[2] && z < reach[3])) continue;
    const top = w.space.floor(x, y + 0.5, z, 0.3);
    if (top > y - 1 && w.space.fits(x, top + 0.05, z, 0.35, 1.7, false)) return { x, y: top, z };
  }
  return null;
}

/** The same, for whoever needs a place now. Closer if nothing is free that far out. */
export function surelyNear(w: World, at: Spot, from: number, to: number): Spot | null {
  for (let i = 0; i < 24; i++) {
    const near = i < 12 ? 1 : 0.5;
    const spot = spotNear(w, at, from * near, to * near);
    if (spot) return spot;
  }
  return null;
}

/** Somebody new, who already knows why they are here. Takes the number of somebody who left. */
export function enlist(w: World, kind: string, at: Spot, yaw: number): Person | null {
  const { alarm } = w;
  const k = alarm.response!.kinds[kind];
  // Those who walk the streets keep their numbers, for when there are more of them again.
  const free = w.people.find((p, i) => p.gone && !(w.passers && i >= w.passers.from && i < w.passers.from + w.passers.many));
  if (!k || (!free && w.people.length >= 60 + (w.passers?.many ?? 0))) return null;
  const id = free?.id ?? w.people.length + 1;
  const p = newPerson(id, k, { kind, at: [at.x, at.y, at.z], yaw: (yaw * 180) / Math.PI, side: 'foe' });
  p.police = true;
  // Nobody keeps what they knew of the one before.
  for (const o of w.people) {
    for (const m of [o.mind.where, o.mind.sides, o.mind.sees]) m.delete(id);
    o.mind.remembers = o.mind.remembers.filter((m) => m.who !== id);
  }
  w.arm.plates.delete(id);
  const robbed = w.arm.robbed.indexOf(id);
  if (robbed >= 0) w.arm.robbed.splice(robbed, 1);
  w.people[id - 1] = p;
  for (const o of w.people) if (o !== p && !o.gone && o.mind.trained) {
    o.mind.sides.set(id, 'friend');
    p.mind.sides.set(o.id, 'friend');
  }
  brief(w, p);
  return p;
}

/** Tells somebody where to look. */
function brief(w: World, p: Person): void {
  const { at, dice } = w.alarm;
  if (p.kind.ears) return;
  believe(p.mind, PLAYER, at.x + dice.range(-1.5, 1.5), at.y, at.z + dice.range(-1.5, 1.5), 0.58, w.tick);
  p.route = [spotNear(w, at, 3, 12), spotNear(w, at, 3, 14), spotNear(w, at, 2, 10)].filter((s) => s !== null);
  p.leg = 0;
}

const onDuty = (p: Person): boolean => p.police && !p.gone && !p.down && p.agent?.does !== 'free';
/** Too far from the last news to be of use. Others come down nearer. */
export const behind = (w: World, at: { x: number; z: number }): boolean => length(at.x - w.alarm.at.x, at.z - w.alarm.at.z) > 110;

function dispatch(w: World): void {
  const { alarm } = w;
  const now = threat(alarm, alarm.level);
  if (!now || w.tick < alarm.next || w.player.gone) return;
  const feet = w.people.filter((p) => onDuty(p) && !p.agent && !p.aboard && !behind(w, p)).length;
  const coming = alarm.vehicles.reduce((sum, v) => sum + v.load.length, 0);
  const ships = alarm.vehicles.filter((v) => v.kind === 'gunship' && v.crew > 0).length;
  const tanks = alarm.vehicles.filter((v) => v.kind === 'tank' && v.crew > 0).length;
  // Whoever is said to fly gets somebody who can follow.
  const shipsNow = Math.max(now.gunships, alarm.level >= 3 && alarm.file.flight >= 2 ? 1 : 0);
  let sent = false;
  if (ships < shipsNow) sent = summon(w, 'gunship', ['crew']);
  else if (tanks < now.tanks) sent = summon(w, 'tank', ['crew']);
  if (!sent && feet + coming < now.feet && feet < MOST) {
    const squad = [...now.squads[alarm.waves % now.squads.length]];
    // Whoever is said to get into heads meets somebody with a helmet.
    if (alarm.level >= 2 && alarm.file.mind >= 2 && !squad.includes('officer')) squad[0] = 'officer';
    sent = summon(w, 'patrol', squad);
    if (sent) alarm.waves++;
  }
  alarm.next = w.tick + (sent ? 300 : 45);
}

// --- Agents ---

/** Ticks in which a caller stands there stiffly, before somebody else does. Whoever hits them in time cuts the line. */
export const TAKING = 54;
/** And until the next caller may be taken, a new agent comes after one fell, and after one went home. */
const AGAIN = 420;
const AFTER_FALL = 1500;
const AFTER_FREE = 2700;
/** With nobody on the phone, one comes on foot, this much later. */
const ON_FOOT = 720;

const agentsOn = (w: World): Person[] => w.people.filter((p) => p.agent && onDuty(p));
/** The one who is furthest from you and does nothing about you, if that is far enough to send them around. */
function idleAgent(w: World): Person | null {
  const far = (p: Person): number => length(p.x - w.player.x, p.z - w.player.z);
  const best = agentsOn(w).filter((p) => far(p) > 34 && (p.agent!.does === 'hunts' || p.agent!.does === 'leaps') && !p.limp && !p.borne).toSorted((a, b) => far(b) - far(a))[0];
  return best ?? null;
}
const shortOf = (w: World): boolean => agentsOn(w).length < (threat(w.alarm, w.alarm.level)?.agents ?? 0) && w.tick >= w.alarm.agents.next;

/** Whether an agent takes this call, in person. */
function answers(w: World, p: Person): boolean {
  const { agents } = w.alarm, { player: me } = w;
  if (agents.taking || w.tick < agents.swap || p.mind.trained || p.rides || p.borne || p.limp || length(p.x - me.x, p.z - me.z) > 75 || Math.abs(p.y - me.y) > 60) return false;
  return shortOf(w) || (idleAgent(w) !== null && (threat(w.alarm, w.alarm.level)?.agents ?? 0) > 0);
}

function stepAgents(w: World): void {
  const { alarm, player: me } = w, { agents } = alarm;
  for (const e of w.happened) if ((e.what === 'fall' || e.what === 'freed') && w.people[e.who - 1]?.agent) {
    const free = e.what === 'freed';
    if (!free && w.people[e.who - 1].agent!.does === 'free') continue;
    agents[free ? 'freed' : 'fell']++;
    agents.next = w.tick + (free ? AFTER_FREE : AFTER_FALL);
  }
  // Sparks call to sparks: every power you use tells them where you are.
  if (me.lift < agents.left - 1e-6 || me.flying || w.happened.some((e) => e.what === 'cast' && e.who === PLAYER)) Object.assign(agents.heard, { x: me.x, y: me.y, z: me.z, tick: w.tick });
  agents.left = me.lift;
  const { taking } = agents;
  if (taking) {
    const p = w.people[taking.who - 1];
    const hurt = p.down || p.gone || p.limp || p.borne || p.ridden || (p.knock.tick >= taking.since && p.daze > 0);
    if (hurt || alarm.level < 3) {
      Object.assign(agents, { taking: null, swap: w.tick + AGAIN });
      return tell(w, 'untaken', 1, p.x, headOf(p), p.z, p.id);
    }
    p.vx = p.vz = 0;
    if (w.tick - taking.since >= TAKING) trade(w, p);
    return;
  }
  // Nobody phones, so somebody walks.
  if (w.tick % 30 !== 0 || me.gone || !shortOf(w) || w.tick < agents.next + ON_FOOT || w.tick - alarm.news > QUIET) return;
  const at = spotNear(w, alarm.at, 26, 60);
  if (!at || inSight(w, at.x, at.y, at.z)) return;
  const agent = enlist(w, 'agent', at, turnTo(me.x - at.x, me.z - at.z));
  if (agent) arrives(w, agent, 0.4);
}

/** The caller is where the agent was, and the agent is here. */
function trade(w: World, p: Person): void {
  const { agents } = w.alarm, { player: me } = w;
  Object.assign(agents, { taking: null, swap: w.tick + AGAIN });
  const { x, y, z } = p, yaw = turnTo(me.x - x, me.z - z);
  const far = shortOf(w) ? null : idleAgent(w);
  const from = far ? { x: far.x, y: far.y, z: far.z } : surelyNear(w, p, 45, 80);
  const agent = far ?? enlist(w, 'agent', p, yaw);
  if (!agent) return;
  if (far) Object.assign(far, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, grounded: true, way: null, since: w.tick, agent: { ...newAgent(), breath: far.agent!.breath } });
  believe(agent.mind, PLAYER, me.x, me.y, me.z, 0.9, w.tick);
  presents(agent);
  // They find themselves somewhere else, and have no idea why.
  if (from) Object.assign(p, { ...from, way: null, since: w.tick, vx: 0, vz: 0 });
  else if (w.passers) vanish(w, p);
  p.mind.where.delete(PLAYER);
  p.mind.sees.delete(PLAYER);
  p.mind.wants = { do: 'post' };
  arrives(w, agent, 1);
}

function arrives(w: World, p: Person, how: number): void {
  const { agents } = w.alarm;
  p.since = w.tick;
  agents.came++;
  agents.next = Math.max(agents.next, w.tick + 240);
  tell(w, 'arrives', how, p.x, p.y + 1.2, p.z, p.id);
}

/** One of them sees you, and all of them know. What is handed on may be a lie. */
function radio(w: World): void {
  const { alarm } = w;
  let best: { x: number; y: number; z: number; tick: number; lie: boolean } | null = null;
  for (const p of w.people) {
    if (!onDuty(p)) continue;
    const b = known(p.mind, PLAYER, 0.8);
    if (b && w.tick - b.tick < 100 && (!best || b.tick > best.tick)) best = b;
  }
  if (!best) return;
  const { x, y, z, tick, lie } = best;
  Object.assign(alarm, { at: { x, y, z }, news: w.tick, drift: lie ? { ...STANDS } : { x: w.player.vx, y: w.player.vy, z: w.player.vz } });
  for (const p of w.people) if (onDuty(p) && !p.kind.ears && !known(p.mind, PLAYER, 0.5)) believe(p.mind, PLAYER, x, y, z, 0.7, tick, lie);
}

/** Those who lie there are carried off when nobody looks, and those who aren't needed anymore go home. */
function tidy(w: World): void {
  const { alarm } = w;
  for (const p of w.people) {
    if (!p.police || p.gone || p.aboard) continue;
    if (p.down) {
      if (w.tick - p.knock.tick < 900 || w.powers.ride?.who === p.id) continue;
    } else if (p.agent?.does === 'free') {
      // Home, wherever that is now.
      if (length(p.x - w.player.x, p.z - w.player.z) < 45) continue;
    } else if (alarm.level > 0 && behind(w, p)) {
      if (p.ridden || p.borne || inSight(w, p.x, p.y, p.z)) continue;
      // Called back, which nobody takes for silence.
      for (const s of alarm.squads) s.ids = s.ids.filter((id) => id !== p.id);
    } else {
      if (alarm.level > 0 || p.ridden || p.borne || p.mind.wants.do === 'fight') continue;
      if (p.route.length !== 1) {
        const out = spotNear(w, p, 30, 50);
        if (out) Object.assign(p, { route: [out], leg: 0 });
      }
      if (w.tick - alarm.news < QUIET) continue;
    }
    if (inSight(w, p.x, p.y, p.z)) continue;
    Object.assign(p, { gone: true, down: true, y: -60, report: 0, call: 0, says: null, limp: null, rise: null, borne: null, vx: 0, vz: 0, vy: 0 });
    p.mind.tale = null;
    w.powers.wires = w.powers.wires.filter((o) => o.a !== p.id && o.b !== p.id);
  }
}

/** A squad that doesn't answer says enough. */
function roll(w: World): void {
  const { alarm } = w;
  for (const s of alarm.squads) {
    if (s.told > 0) {
      if (w.tick < s.told || s.told === Infinity) continue;
      s.told = Infinity;
      const last = w.people[s.ids[0] - 1];
      hear(w, last.gone ? alarm.at : { x: last.x, y: last.y, z: last.z }, 1.5, 1);
      tell(w, 'silence', 1, alarm.at.x, alarm.at.y, alarm.at.z);
    } else if (s.ids.every((id) => !onDuty(w.people[id - 1]))) s.told = w.tick + 600;
  }
  alarm.squads = alarm.squads.filter((s) => s.told !== Infinity && s.ids.length > 0);
}

export function stepAlarm(w: World): void {
  const { alarm } = w;
  if (!alarm.response) return;
  watch(w);
  let busy = w.people.reduce((n, p) => n + (p.report > 0 ? 1 : 0), 0);
  for (const p of w.people) {
    const before = p.report;
    call(w, p, busy);
    busy += (p.report > 0 ? 1 : 0) - (before > 0 ? 1 : 0);
  }
  if (w.tick % 20 === 0) radio(w);
  if (w.tick % 30 === 0) {
    roll(w);
    tidy(w);
  }
  if (alarm.points > 0 && w.tick - alarm.news > QUIET) {
    alarm.points = clamp(alarm.points - FORGET, 0, Infinity);
    settleLevel(w);
  }
  dispatch(w);
  stepAgents(w);
  stepVehicles(w);
}
