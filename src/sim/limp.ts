/**
 * Bodies that no longer stand by themselves: thrown, held in the air, knocked out. Each is a doll (doll.ts) with
 * muscles, and what the muscles try tells who is still in there. Somebody who flies throws their arms about, somebody
 * about to land covers their head, somebody held kicks, and whoever is out goes slack one limb after the other.
 *
 * From the moment of the fall, where the body is decides where the person is. Whoever wakes up stands up from there.
 */
import { hitPart, hurl, lowest, newDoll, PART, PARTS, stepDoll, strike, strikePose, wake, want, way, weight, type Doll, type Post } from './doll.ts';
import type { Zone } from './guns.ts';
import { clamp, cos, length, length3, sin } from './math.ts';
import type { Person } from './people.ts';
import { turnTo } from './walker.ts';
import type { World } from './world.ts';

const P = PART;
/** How strongly things fall here, as for everybody else. */
const GRAVITY = 19;
/** Whoever goes down where they stand takes long enough to be seen going, and a held body is half carried. */
const SINKS = 13.5;
const HANGS = 11;
/** Ticks it takes to stand up again, out of the daze that is left then. */
export const RISE = 46;
/** So many ticks are remembered, to tell a wall from a brake. */
const AGO = 5;

export interface Limp {
  readonly doll: Doll;
  /** Ticks since it began, and since the lights went out, or -1. */
  age: number;
  out: number;
  /** When each leg, the trunk and the arms give way after that, in ticks. */
  readonly gives: readonly [legL: number, legR: number, trunk: number, arms: number];
  /** The speed of the whole body in the last ticks, x, y and z. */
  readonly past: number[];
  /** How fast it came down, which a body only loses over a few ticks. */
  drop: number;
  /** Ticks until another wall counts. */
  spared: number;
  /** Whose doing it is. */
  by: number;
  /** Ticks on the ground. */
  lies: number;
  /** A number of its own, so that no two fall alike. */
  readonly luck: number;
}

/** What it just hit: a wall, or the ground, and how fast it was. */
export interface Blow { wall: number; ground: number; vx: number; vz: number }

/** The same number for the same fall, from 0 to 1. */
const chance = (luck: number, n: number): number => {
  const k = sin(luck * 12.9898 + n * 78.233) * 43758.5453;
  return k - Math.floor(k);
};

/** Takes somebody off their feet, in the pose they are in. */
export function giveWay(w: World, p: Person, by: number): Limp {
  if (p.limp) {
    wake(p.limp.doll);
    p.limp.by = by;
    return p.limp;
  }
  const doll = newDoll(p.x, p.y, p.z, p.yaw, p.vx, p.vy, p.vz, p.kind.gun && !p.disarmed);
  const luck = (p.id * 7.31 + w.tick * 0.617) % 1000;
  const step = cos(p.steps * Math.PI) * clamp(length(p.vx, p.vz) / 3, 0, 1) * 0.5;
  stand(doll, p, step, chance(luck, 1));
  strikePose(doll, p.y);
  const quick = (n: number, lo: number, hi: number): number => Math.floor(lo + chance(luck, n) * (hi - lo));
  p.limp = { doll, age: 0, out: -1, gives: [quick(2, 0, 16), quick(3, 0, 16), quick(4, 5, 22), quick(5, 2, 18)], past: [], drop: 0, spared: 0, by, lies: 0, luck };
  p.rise = null;
  return p.limp;
}

/** The moment somebody is out. `dx` and `dz` say which way they are knocked. */
export function goOut(w: World, p: Person, dx: number, dz: number, by: number): void {
  const fresh = !p.limp;
  const limp = giveWay(w, p, by);
  limp.out = 0;
  if (!fresh) return;
  // It starts at the chest, a little to one side, so they turn as they go.
  const { doll } = limp;
  const side = (chance(limp.luck, 6) - 0.5) * 0.3;
  const at = way(doll, P.chest, side, 0.08, 0);
  strike(doll, P.chest, dx * 34, 0, dz * 34, [doll.p[P.chest * 3] + at[0], doll.p[P.chest * 3 + 1] + at[1], doll.p[P.chest * 3 + 2] + at[2]]);
  hurl(doll, dx * 0.35, 0, dz * 0.35);
}

/** Turns a body that stands so that its head points along x, y and z, as somebody lies who flies. */
export function lieAlong(d: Doll, x: number, y: number, z: number): void {
  // The shortest turn from straight up to there.
  const k = Math.sqrt(Math.max(0.02, 2 + 2 * y));
  const [qx, qz, qw] = [z / k, -x / k, k / 2];
  const l = Math.sqrt(qx * qx + qz * qz + qw * qw);
  const [a, c, w] = [qx / l, qz / l, qw / l];
  const [mx, my, mz] = [d.p[0], d.p[1], d.p[2]];
  for (const [p, q] of [[d.p, d.q], [d.p0, d.q0]] as const) for (let i = 0; i < d.n; i++) {
    const [ox, oy, oz] = [p[i * 3] - mx, p[i * 3 + 1] - my, p[i * 3 + 2] - mz];
    // v + 2w(u x v) + 2u x (u x v), and u has no y.
    const [tx, ty, tz] = [-2 * c * oy, 2 * (c * ox - a * oz), 2 * a * oy];
    p[i * 3] = mx + ox + w * tx - c * ty;
    p[i * 3 + 1] = my + oy + w * ty + c * tx - a * tz;
    p[i * 3 + 2] = mz + oz + w * tz + a * ty;
    const [bx, by, bz, bw] = [q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]];
    q[i * 4] = w * bx + a * bw - c * by;
    q[i * 4 + 1] = w * by + c * bx - a * bz;
    q[i * 4 + 2] = w * bz + c * bw + a * by;
    q[i * 4 + 3] = w * bw - a * bx - c * bz;
  }
}

// --- What muscles want ---

function stand(d: Doll, p: Person, step: number, lead: number): void {
  const armed = p.kind.gun && !p.disarmed;
  const low = p.low;
  want(d, P.spine, -0.05 - low * 0.2, 0, 0);
  want(d, P.chest, -0.04 - low * 0.2, 0, 0);
  want(d, P.head, 0.05 + low * 0.3, p.look, 0);
  // A gun is carried low until it is meant.
  const aims = armed && p.gun.phase !== 'down';
  want(d, P.armR, aims ? 0.9 : armed ? 0.2 : 0.1 - step, 0, armed ? -0.05 : 0);
  want(d, P.foreR, aims ? 0.9 : armed ? 0.75 : 0.3, 0, 0);
  want(d, P.armL, aims ? 1.1 : armed ? 0.5 : 0.1 + step, 0, armed ? 0.35 : 0);
  want(d, P.foreL, aims ? 0.5 : armed ? 0.8 : 0.3, 0, 0);
  for (const [thigh, s, l] of [[P.thighL, -step, lead], [P.thighR, step, 1 - lead]] as const) {
    want(d, thigh, 0.1 + s + low * 1.5 + l * 0.1, 0, 0);
    want(d, thigh + 1, -0.14 - Math.max(0, -s) * 0.6 - low * 2 - l * 0.1, 0, 0);
    want(d, thigh + 2, 0.05 + low * 0.3, 0, 0);
  }
}

/** In the air and awake: arms go round for something to hold, legs run. */
function flail(d: Doll, t: number, luck: number, much: number): void {
  const f = 0.19 + chance(luck, 7) * 0.05;
  want(d, P.spine, 0.1 * sin(t * 0.07), 0.12 * sin(t * f), 0);
  want(d, P.chest, 0.08, -0.15 * sin(t * f), 0.1 * sin(t * f * 0.7));
  want(d, P.head, -0.25, 0.25 * sin(t * 0.09 + luck), 0);
  for (const [side, arm, thigh, off] of [[-1, P.armL, P.thighL, 0], [1, P.armR, P.thighR, 2.3]] as const) {
    const a = t * f + off + luck;
    want(d, arm, 0.9 + 0.95 * much * sin(a), 0, side * (0.95 + 0.5 * much * sin(a + 1.5)));
    want(d, arm + 1, 0.65 + 0.4 * sin(a + 0.8), 0, 0);
    want(d, thigh, 0.45 + 0.65 * much * sin(a * 1.05 + 3), 0, side * 0.12);
    want(d, thigh + 1, -0.9 - 0.55 * much * sin(a * 1.05 + 1.9), 0, 0);
    want(d, thigh + 2, -0.35, 0, 0);
  }
}

/** Held by a hand nobody can see. They feel for it where it has them, and kick at the air. */
function struggle(d: Doll, t: number, luck: number): void {
  flail(d, t * 0.72, luck, 0.55);
  const by = d.hook?.part ?? P.chest;
  // Bursts of it, and then a breath.
  const burst = Math.max(0, sin(t * 0.045 + luck));
  if (by <= P.head) {
    const pull = 0.25 * burst * sin(t * 0.55);
    want(d, P.armR, 1.15 + pull, 0, -0.25);
    want(d, P.foreR, 2 - pull, 0, 0);
    want(d, P.armL, 1.1 - pull, 0, 0.3);
    want(d, P.foreL, 2.05 + pull, 0, 0);
  } else if (by === P.foreL || by === P.foreR || by === P.armL || by === P.armR) {
    // The free arm reaches for the one that is held.
    const left = by === P.foreR || by === P.armR;
    want(d, left ? P.armL : P.armR, 2.2, 0, left ? 0.5 : -0.5);
    want(d, left ? P.foreL : P.foreR, 0.5 + 0.3 * burst, 0, 0);
  } else if (by >= P.thighL) {
    // By a leg, head down: they double up to reach it, and fall back.
    want(d, P.spine, -0.15 - 0.45 * burst, 0, 0);
    want(d, P.chest, -0.1 - 0.4 * burst, 0, 0);
    want(d, P.head, -0.2 - 0.5 * burst, 0, 0);
  }
}

/** The ground or a wall is close: head in, arms up, knees in. */
function brace(d: Doll): void {
  want(d, P.spine, -0.35, 0, 0);
  want(d, P.chest, -0.32, 0, 0);
  want(d, P.head, -0.5, 0, 0);
  for (const [side, arm, thigh] of [[-1, P.armL, P.thighL], [1, P.armR, P.thighR]] as const) {
    want(d, arm, 1.75, 0, side * 0.25);
    want(d, arm + 1, 1.5, 0, 0);
    want(d, thigh, 0.95, 0, side * 0.08);
    want(d, thigh + 1, -1.35, 0, 0);
    want(d, thigh + 2, 0, 0, 0);
  }
}

/** On the ground and awake. It hurts where they landed. */
function ache(d: Doll, t: number, luck: number): void {
  const roll = sin(t * 0.06 + luck);
  const left = chance(luck, 8) > 0.5;
  want(d, P.spine, -0.22 - 0.08 * roll, 0, 0);
  want(d, P.chest, -0.2, 0.1 * roll, 0);
  want(d, P.head, -0.15, 0.3 * roll, 0);
  want(d, left ? P.armL : P.armR, 0.75, 0, left ? 0.35 : -0.35);
  want(d, left ? P.foreL : P.foreR, 1.7, 0, 0);
  want(d, left ? P.armR : P.armL, 0.3, 0, left ? 0.6 : -0.6);
  want(d, left ? P.foreR : P.foreL, 0.8, 0, 0);
  for (const [thigh, k] of [[P.thighL, left ? 1 : 0.3], [P.thighR, left ? 0.3 : 1]] as const) {
    want(d, thigh, 0.75 * k + 0.1 * roll, 0, 0);
    want(d, thigh + 1, -1.2 * k, 0, 0);
    want(d, thigh + 2, -0.3, 0, 0);
  }
}

function muscles(w: World, p: Person, l: Limp, v: readonly number[]): void {
  const { doll: d } = l;
  if (l.out >= 0) {
    // Nobody home. What held them up lets go, one thing after the other, and the last of it is soft.
    const t = l.out++;
    const left = (from: number, over: number): number => clamp(1 - (t - from) / over, 0, 1);
    const [legL, legR, trunk, arms] = l.gives;
    d.tone[P.spine] = d.tone[P.chest] = left(trunk, 20) * 0.7;
    d.tone[P.head] = left(2, 12) * 0.5;
    for (const i of [P.armL, P.armR, P.foreL, P.foreR]) d.tone[i] = left(arms, 14) * 0.5;
    for (const i of [P.thighL, P.shinL, P.footL]) d.tone[i] = left(legL, 12);
    for (const i of [P.thighR, P.shinR, P.footR]) d.tone[i] = left(legR, 12);
    if (d.n > PARTS) {
      d.tone[P.gun] = left(arms, 10);
      // The fingers open.
      if (t > arms + 8) d.loose = true;
    }
    return;
  }
  const fast = length3(v[3], v[4], v[5]);
  if (p.borne === 'held') {
    struggle(d, l.age, l.luck);
    d.tone.fill(0.3);
    d.tone[P.head] = 0.6;
    // Whatever they are held by is pulled straight.
    const by = d.hook?.part ?? 0;
    if (by >= P.foreL) for (const i of [by, by - 1]) d.tone[i] = 0.04;
  } else if (p.borne === 'flung') {
    const soon = fast > 3 && w.space.ray(v[0], v[1], v[2], v[3] / fast, v[4] / fast, v[5] / fast, fast * 0.3 + 0.5, false) !== null;
    if (soon && l.age > 8) brace(d);
    else flail(d, l.age, l.luck, 1);
    d.tone.fill(soon ? 0.55 : 0.3);
  } else {
    ache(d, l.age, l.luck);
    // The blow takes the strength first, and it comes back.
    d.tone.fill(clamp((l.lies - 14) / 40, 0, 1) * 0.13);
  }
  if (d.n > PARTS) d.tone[P.gun] = 1;
}

// --- Every tick ---

const now: number[] = [];

/** One tick of a body that fell. Says what it ran into. */
export function stepLimp(w: World, p: Person, l: Limp, others: readonly Doll[]): Blow {
  const { doll } = l;
  const { player: me } = w;
  const blow: Blow = { wall: 0, ground: 0, vx: 0, vz: 0 };
  const close = !me.gone && length(me.x - doll.p[0], me.z - doll.p[2]) < 1.5 && Math.abs(me.y - doll.p[1]) < 2;
  // Your feet move whoever lies in the way, and so does whatever else you walk into them with.
  const wades = close && p.borne !== 'held' && !(p.borne === 'flung' && l.age < 20) && length(me.vx, me.vz) > 0.6;
  if (doll.asleep) {
    if (!wades || !hitPart(doll, me.x, me.y + 0.15, me.z, 0, 1, 0, 0.8, me.r + 0.02)) return blow;
    wake(doll);
  }
  l.age++;
  if (l.spared > 0) l.spared--;
  weight(doll, now);
  muscles(w, p, l, now);
  const posts: Post[] = wades ? [{ x: me.x, y: me.y, z: me.z, vx: clamp(me.vx, -3, 3), vz: clamp(me.vz, -3, 3), h: me.h, r: me.r }] : [];
  stepDoll(doll, w.space, p.borne === 'held' ? HANGS : l.out >= 0 && !p.borne ? SINKS : GRAVITY, others, posts);
  weight(doll, now);
  [p.vx, p.vy, p.vz] = [now[3], now[4], now[5]];
  p.x = doll.p[0];
  p.z = doll.p[2];
  p.y = Math.max(lowest(doll), doll.p[P.chest * 3 + 1] - 1.17);
  p.grounded = doll.floor > 0;

  // A wall takes the speed away within a few ticks, limb by limb, so the whole of it counts.
  const { past } = l;
  past.push(p.vx, p.vy, p.vz);
  if (past.length > AGO * 3) past.splice(0, 3);
  const [vx, , vz] = past;
  const was = length(vx, vz);
  const lost = was < 0.1 ? 0 : was - Math.max(0, (p.vx * vx + p.vz * vz) / was);
  if (doll.wall > 0 && lost > 4.2 && l.spared === 0) {
    l.spared = 14;
    Object.assign(blow, { wall: lost, vx, vz });
  }
  l.drop = Math.max(-p.vy, l.drop * 0.99);
  const down = doll.floor > 0 && (doll.trunk > 0 || p.vy > -1);
  if (p.borne === 'flung' && p.flew > 8 && down && p.vy > -2.5) Object.assign(blow, { ground: Math.max(0.1, l.drop), vx, vz });
  if (p.borne) l.lies = 0;
  else if (doll.floor > 0) l.lies++;
  return blow;
}

// --- Back on their feet ---

/** Where there is room to stand, as close to the body as it gets. */
function room(w: World, p: Person, x: number, y: number, z: number): [number, number, number] | null {
  for (const far of [0, 0.25, 0.5, 0.8, 1.2]) for (let k = 0; k < (far ? 8 : 1); k++) {
    const [dx, dz] = [sin((k * Math.PI) / 4) * far, sin((k * Math.PI) / 4 + Math.PI / 2) * far];
    const top = w.space.floor(x + dx, y + 0.3, z + dz, p.r);
    if (top < y - 1.3 || !w.space.fits(x + dx, top, z + dz, p.r, p.h)) continue;
    if (far && !w.space.clear(x, y + 0.25, z, x + dx, top + 0.6, z + dz)) continue;
    return [x + dx, top, z + dz];
  }
  return null;
}

/** Gives the body back to the one who lives in it. False while there is no room, or while it still tumbles. */
export function getUp(w: World, p: Person, quick = false): boolean {
  const l = p.limp;
  if (!l) return true;
  const { doll } = l;
  if (!quick && length3(p.vx, p.vy, p.vz) > 1.1 && l.lies < 200) return false;
  const at = room(w, p, doll.p[0], doll.p[1], doll.p[2]);
  if (!at) return false;
  // On their back they sit up toward their feet. On their belly they push up toward where the head lies.
  const ahead = way(doll, P.chest, 0, 0, -1);
  const up = way(doll, P.chest, 0, 1, 0);
  const lies = Math.abs(up[1]) < 0.75;
  const back = ahead[1] > 0;
  if (!quick) p.yaw = lies ? turnTo(back ? -up[0] : up[0], back ? -up[2] : up[2], p.yaw) : turnTo(ahead[0], ahead[2], p.yaw);
  [p.x, p.y, p.z] = at;
  Object.assign(p, { vx: 0, vy: 0, vz: 0, grounded: true, low: 0, look: 0, limp: null, rise: { tick: w.tick, back, quick } });
  return true;
}

// --- Hands and bullets ---

const ZONES: readonly Zone[] = ['legs', 'chest', 'chest', 'head', 'chest', 'chest', 'chest', 'chest', 'legs', 'legs', 'legs', 'legs', 'legs', 'legs'];

/** Where a bullet meets a body that is off its feet. */
export function throughLimp(l: Limp, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, grow = 0): { t: number; zone: Zone; part: number } | null {
  const found = hitPart(l.doll, x, y, z, dx, dy, dz, far, grow);
  if (!found) return null;
  const ahead = way(l.doll, found.part, 0, 0, -1);
  const zone = ZONES[found.part];
  return { ...found, zone: zone === 'chest' && ahead[0] * dx + ahead[1] * dy + ahead[2] * dz > 0 ? 'back' : zone };
}

/** What a bullet does to the body itself. The head is light, and a neck is not a spring. */
const KICK: Record<Zone, number> = { head: 16, chest: 46, back: 46, legs: 24 };
export function knock(w: World, p: Person, zone: Zone, x: number, y: number, z: number, dx: number, dy: number, dz: number, much = 1): void {
  const l = p.limp;
  if (!l || much <= 0) return;
  const found = throughLimp(l, x - dx, y - dy, z - dz, dx, dy, dz, 2, 0.15);
  const part = found?.part ?? (zone === 'head' ? P.head : zone === 'legs' ? (w.tick % 2 ? P.shinL : P.shinR) : P.chest);
  const k = KICK[zone] * much;
  const at = part === P.head ? undefined : ([x, y, z] as const);
  strike(l.doll, part, dx * k, dy * k, dz * k, at && length3(x - l.doll.p[part * 3], y - l.doll.p[part * 3 + 1], z - l.doll.p[part * 3 + 2]) < 0.4 ? at : undefined);
}

/** The parts a hand can get hold of. Whoever is taken by the head is taken by the collar. */
const HOLDS = [P.chest, P.hips, P.foreL, P.foreR, P.shinL, P.shinR] as const;

/** Takes the part closest to a line from the eyes. */
export function seize(l: Limp, x: number, y: number, z: number, dx: number, dy: number, dz: number): void {
  const { doll } = l;
  let best = Infinity;
  let part: number = P.chest;
  for (const i of HOLDS) {
    const [ox, oy, oz] = [doll.p[i * 3] - x, doll.p[i * 3 + 1] - y, doll.p[i * 3 + 2] - z];
    const along = ox * dx + oy * dy + oz * dz;
    // Trunks are wide, and what most people mean.
    const off = length3(ox - dx * along, oy - dy * along, oz - dz * along) - (i === P.chest ? 0.3 : i === P.hips ? 0.08 : 0);
    if (off < best) [best, part] = [off, i];
  }
  const at: [number, number, number] = part === P.chest ? [0, 0.08, 0] : part === P.hips ? [0, 0.05, 0] : [0, -0.14, 0];
  doll.hook = { part, at, to: [doll.p[part * 3], doll.p[part * 3 + 1], doll.p[part * 3 + 2]], go: [0, 0, 0] };
}

/** Somebody lying there, or the legs of somebody who stands, near enough to where the eyes point. */
export function bodyAhead(w: World, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, help: number): Person | null {
  let least = Infinity;
  let best: Person | null = null;
  const look = (p: Person, px: number, py: number, pz: number): void => {
    const [ox, oy, oz] = [px - x, py - y, pz - z];
    const l = length3(ox, oy, oz);
    const along = ox * dx + oy * dy + oz * dz;
    if (l > far || along <= 0) return;
    const angle = Math.max(0, Math.sqrt(Math.max(0, l * l - along * along)) - 0.2) / l;
    if (angle > help || angle >= least || !w.space.clear(x, y, z, px, py + 0.1, pz)) return;
    least = angle;
    best = p;
  };
  for (const p of w.people) {
    if (p.borne || p.ridden || p.kind.flies) continue;
    if (p.limp) for (const i of HOLDS) look(p, p.limp.doll.p[i * 3], p.limp.doll.p[i * 3 + 1], p.limp.doll.p[i * 3 + 2]);
    else if (!p.down) for (const up of [0.25, 0.6]) look(p, p.x, p.y + up, p.z);
  }
  return best;
}

/** Everybody's dolls, for bodies that fall on bodies. */
export const dolls = (w: World): Doll[] => w.people.flatMap((p) => (p.limp ? [p.limp.doll] : []));
