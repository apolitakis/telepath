import { BUTTON, type InputFrame } from './input.ts';
import { clamp, length, length3 } from './math.ts';
import { pace } from './lucid.ts';
import type { Player } from './player.ts';
import { tell, type World } from './world.ts';

/**
 * Time trials: markers in the city, and from each a way through gates before the time runs out. One gate counts at a time.
 * Every gate fills some of what flying uses up, so whoever goes from gate to gate can boost nearly all the way.
 * Nothing here knows the city. The courses are in src/content/trials.ts.
 */

export interface Gate {
  /** Its middle. For one to land on, a place on the ground. */
  x: number; y: number; z: number;
  r: number;
  /** The way through it. Both ways count, since nobody should turn around for that. */
  dx: number; dy: number; dz: number;
  /** Feet on the ground inside it count, not flying past. */
  land?: boolean;
  /** It runs away along the course's `way`, so many meters a second, and starts so far ahead of where you caught the last one. */
  flees?: { speed: number; ahead: number };
}
export interface Point { x: number; y: number; z: number }

export interface Trial {
  id: string;
  name: string;
  /** What is special about it, in a line. */
  line: string;
  color: number;
  /** The marker: on the ground, and which way the first gate lies. */
  start: { x: number; y: number; z: number; yaw: number };
  gates: readonly Gate[];
  /** For gates that run away: a round through the city. */
  way?: readonly Point[];
  /** In seconds. Within `limit` is bronze. */
  limit: number;
  silver: number;
  gold: number;
  /** Out of reach until Tempo has made you faster than the others were measured with. */
  platinum: number;
}

export interface Run {
  trial: Trial;
  /** Hanging over the marker, flying, through the last gate, or out of time. */
  phase: 'ready' | 'go' | 'done' | 'lost';
  /** Ticks in this phase. */
  t: number;
  /** The time so far, in seconds of your own. Slow time doesn't stretch it. */
  clock: number;
  /** Which gate is next. */
  at: number;
  /** Since when, by the clock. */
  since: number;
  /** Where the one before it was passed, and for one that ran away, how far along the way that was. */
  last: Point;
  along: number;
  /** When each gate was passed. */
  splits: number[];
  /** For how many ticks the button to start over has been held. */
  hold: number;
}
export type Race = { run: Run | null };

/** Ticks for each of the three counts. */
export const COUNT = 45;
/** How high over the marker you hang while it counts. */
export const HANG = 6;
/** What a gate gives back for every meter since the last one, and for every meter up: what a boost costs. Bursts come out of your own. */
const REFILL = 0.0018, LIFTED = 0.0016;
/** Hold for this many ticks to start over. */
export const AGAIN = 36;
/** How long the result can be answered with another try, in ticks. */
export const AFTER = 60 * 10;
/** How close to a marker counts as standing in it, and how high up. */
export const MARK = { r: 3.2, high: 5 } as const;

export const newRun = (trial: Trial): Run => ({ trial, phase: 'ready', t: 0, clock: 0, at: 0, since: 0, last: only(trial.start), along: 0, splits: [], hold: 0 });

/** 4 platinum, 3 gold, 2 silver, 1 bronze, 0 too late. */
export function medal(trial: Trial, seconds: number): number {
  return seconds <= trial.platinum ? 4 : seconds <= trial.gold ? 3 : seconds <= trial.silver ? 2 : seconds <= trial.limit ? 1 : 0;
}

/** A place so far along a course's way, and which way it goes there. Past its end it begins again. */
export function onWay(way: readonly Point[], far: number, out: Point & { dx: number; dy: number; dz: number }): void {
  let left = far;
  for (let i = 0; ; i++) {
    const [a, b] = [way[i % way.length], way[(i + 1) % way.length]];
    const l = length3(b.x - a.x, b.y - a.y, b.z - a.z);
    if (left > l) {
      left -= l;
      continue;
    }
    const k = l > 0 ? left / l : 0;
    return void Object.assign(out, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, dx: (b.x - a.x) / l, dy: (b.y - a.y) / l, dz: (b.z - a.z) / l });
  }
}

/** Where a gate is right now and how it stands, which only matters for those that run away. One that isn't next yet hides. */
export function gateNow(run: Run, i: number): Gate {
  const g = run.trial.gates[i];
  if (!g.flees) return g;
  const out = { ...g };
  onWay(run.trial.way!, run.along + g.flees.ahead + (run.clock - run.since) * g.flees.speed + (i - run.at) * 40, out);
  return out;
}

/** Puts a player over the marker, hanging in the air. */
export function lineUp(p: Player, { start }: Trial): void {
  Object.assign(p, { x: start.x, y: start.y + HANG, z: start.z, vx: 0, vy: 0, vz: 0, yaw: start.yaw, pitch: 0, grounded: false, flying: true, running: false, lift: 1, flown: 99, offGround: 99, climb: null, dash: 0, dashRest: 0, wall: null, drop: false, low: 0, h: 1.75 });
}

/** Whether the way from `from` to where the player is now went through the next gate, with a little goodwill. */
function through(run: Run, p: Player, from: Point): boolean {
  const g = gateNow(run, run.at);
  if (g.land) return p.grounded && length(p.x - g.x, p.z - g.z) < g.r && Math.abs(p.y - g.y) < 1.2;
  // The middle of the body is what has to fit.
  const [ax, ay, az] = [from.x - g.x, from.y + 0.9 - g.y, from.z - g.z];
  const [bx, by, bz] = [p.x - g.x, p.y + 0.9 - g.y, p.z - g.z];
  const [a, b] = [ax * g.dx + ay * g.dy + az * g.dz, bx * g.dx + by * g.dy + bz * g.dz];
  const k = clamp(Math.abs(a - b) > 1e-6 ? a / (a - b) : 1, 0, 1);
  const off = length3(ax + (bx - ax) * k, ay + (by - ay) * k, az + (bz - az) * k);
  // Right through it, or, for one that moves and for whoever scrapes along it, as good as in its middle.
  return (a * b <= 0 && off < g.r + 0.4) || off < (g.flees ? g.r * 0.9 : g.r * 0.4);
}

/** What a run just did. */
export type RaceEvent = 'count' | 'off' | 'gate' | 'finish' | 'late';

/** One tick of a run, after the player moved from `from`. `rate` is how fast the world's time goes against yours. */
export function stepRun(run: Run, p: Player, from: Point, rate: number, say: (what: RaceEvent, how: number) => void): void {
  const { trial } = run;
  if (run.phase === 'ready') {
    if (run.t % COUNT === 0 && run.t < COUNT * 3) say('count', 3 - run.t / COUNT);
    if (++run.t < COUNT * 3) return;
    Object.assign(run, { phase: 'go', t: 0 });
    return say('off', 1);
  }
  run.t++;
  if (run.phase !== 'go') return;
  run.clock += 1 / 60 / rate;
  // A gate in the last moment still counts.
  if (through(run, p, from)) {
    const { flees } = trial.gates[run.at];
    if (flees) run.along += flees.ahead + (run.clock - run.since) * flees.speed;
    run.splits.push(run.clock);
    run.at++;
    run.since = run.clock;
    const { x, y, z } = p;
    p.lift = Math.min(1, p.lift + length3(x - run.last.x, y - run.last.y, z - run.last.z) * REFILL + Math.max(0, y - run.last.y) * LIFTED);
    run.last = { x, y, z };
    if (run.at < trial.gates.length) return say('gate', run.at / trial.gates.length);
    Object.assign(run, { phase: 'done', t: 0 });
    return say('finish', Math.max(1, medal(trial, run.clock)));
  }
  if (run.clock < trial.limit) return;
  Object.assign(run, { phase: 'lost', t: 0 });
  say('late', run.at / trial.gates.length);
}

/** The marker you stand in, or null. */
export function markerNear(w: World): Trial | null {
  const { player: p } = w;
  if (w.powers.ride || p.gone || (w.race.run && w.race.run.phase !== 'done' && w.race.run.phase !== 'lost')) return null;
  return w.place.trials?.find(({ start: s }) => length(p.x - s.x, p.z - s.z) < MARK.r && p.y > s.y - 1 && p.y < s.y + MARK.high) ?? null;
}
/** Whether a race is on, so that nothing else wants your hands. */
export const racing = (w: World): boolean => w.race.run?.phase === 'ready' || w.race.run?.phase === 'go';

export function beginRace(w: World, trial: Trial): void {
  w.race.run = newRun(trial);
  lineUp(w.player, trial);
  // What was in your hands stays behind.
  w.powers.slow = 0;
}

/** Before anybody moves: markers, another try, and hanging still while it counts. True while you can't move. */
export function readyRace(w: World, input: InputFrame): boolean {
  const { race, player: p } = w;
  const { run } = race;
  const use = (input.buttons & BUTTON.use) !== 0;
  const pressed = use && !(p.held & BUTTON.use);
  const marker = markerNear(w);
  // Nobody races with the police behind them.
  if (pressed && marker && w.alarm.level === 0) beginRace(w, marker);
  else if (run && (run.phase === 'done' || run.phase === 'lost')) {
    if (pressed && !marker && run.t > 20) beginRace(w, run.trial);
    else if (run.t > AFTER) race.run = null;
  } else if (run?.phase === 'go') {
    run.hold = use ? run.hold + 1 : 0;
    if (run.hold >= AGAIN) beginRace(w, run.trial);
  }
  if (race.run?.phase !== 'ready') return false;
  const { x, y, z } = race.run.trial.start;
  Object.assign(p, { held: input.buttons, pressed: 0, yaw: input.yaw, pitch: clamp(input.pitch, -1.5, 1.5), x, y: y + HANG, z, vx: 0, vy: 0, vz: 0 });
  return true;
}

export function stepRace(w: World, from: Point): void {
  const { run } = w.race;
  if (!run) return;
  const p = w.player;
  if (p.gone && racing(w)) return void (w.race.run = null);
  stepRun(run, p, from, pace(w), (what, how) => tell(w, what, how, p.x, p.y + 1, p.z, 0));
}

/** What a map shows of all this: every marker, or while you race the next gate and the one after it. */
export interface Blip { x: number; y: number; z: number; kind: 'trial' | 'gate' | 'next'; color: number; name: string }
export function blips(w: World): Blip[] {
  const { run } = w.race;
  if (!run || !racing(w)) return (w.place.trials ?? []).map(({ start: { x, y, z }, color, name }) => ({ x, y, z, kind: 'trial', color, name }));
  const { gates, color, name } = run.trial;
  return gates.slice(run.at, run.at + 2).map((_, i) => ({ ...only(gateNow(run, run.at + i)), kind: i === 0 ? 'gate' : 'next', color, name }));
}
const only = ({ x, y, z }: Point): Point => ({ x, y, z });
