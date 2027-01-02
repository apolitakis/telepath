/**
 * A body as weight on joints: fourteen parts, each as heavy as the real one, with the reach of real joints and with
 * muscles that pull toward a pose as hard as they are told to. At full strength somebody stands, at none they are limp,
 * and everything worth looking at happens in between.
 *
 * The method is Erin Catto's from Box2D v3, in 3D: eight short steps a tick, impulses that start from the last ones,
 * and soft constraints that are relaxed after each step. The reasons for having our own are in docs/RAGDOLL.md.
 */
import { atan2, cos, sin } from './math.ts';
import { edge, rim, topAt, type Space } from './solid.ts';
import type { Box } from './types.ts';

type Triple = readonly [number, number, number];

/** Where the joints of a standing figure are. It faces -z, and its right is +x. */
export const JOINTS = {
  hips: [0, 0.95, 0], spine: [0, 1.08, 0.01], chest: [0, 1.27, 0.015], head: [0, 1.5, 0],
  shoulder: [0.185, 1.415, 0.01], elbow: [0.265, 1.16, 0.035], wrist: [0.3, 0.92, -0.01],
  hip: [0.092, 0.92, 0], knee: [0.105, 0.5, -0.012], ankle: [0.11, 0.09, 0.02],
} as const satisfies Record<string, Triple>;

/** The parts, in the order of the drawn bones. The gun is only there for those who carry one. */
export const PART = { hips: 0, spine: 1, chest: 2, head: 3, armL: 4, foreL: 5, armR: 6, foreR: 7, thighL: 8, shinL: 9, footL: 10, thighR: 11, shinR: 12, footR: 13, gun: 14 } as const;
export type PartName = keyof typeof PART;
export const PARTS = 14;

/** One direction a limb can't go further in: no more than `max` of it points along `n`, in the space of what it hangs on. */
interface Edge { n: Triple; max: number }
type Joint =
  /** Bends around the x axis only. */
  | { how: 'hinge'; lo: number; hi: number }
  /** A little of everything: angles around x, y and z. */
  | { how: 'stack'; lo: Triple; hi: Triple }
  /** Points anywhere between its edges, and twists. `mid` is the middle of where it can point. */
  | { how: 'ball'; mid: Triple; edges: readonly Edge[]; twist: number };
interface Part {
  on: number;
  /** Where it hangs on that, and its two ends, on the standing figure. */
  at: Triple;
  a: Triple;
  b: Triple;
  r: number;
  mass: number;
  joint: Joint;
  /** What its muscles can do at most, in newton meters, and what the joint swallows when they do nothing. */
  force: number;
  rub: number;
}

const unit = ([x, y, z]: Triple): Triple => { const l = Math.sqrt(x * x + y * y + z * z); return [x / l, y / l, z / l]; };
const flip = ([x, y, z]: Triple): Triple => [-x, y, z];
const cone = (mid: Triple, cosine: number): Edge => ({ n: [-mid[0], -mid[1], -mid[2]], max: -cosine });

function bodyParts(): Part[] {
  const J = JOINTS;
  const stack = (x0: number, x1: number, y: number, z: number): Joint => ({ how: 'stack', lo: [x0, -y, -z], hi: [x1, y, z] });
  const trunk: Part[] = [
    { on: -1, at: J.hips, a: [-0.07, 0.95, 0], b: [0.07, 0.95, 0], r: 0.115, mass: 12, joint: stack(0, 0, 0, 0), force: 0, rub: 0 },
    { on: 0, at: J.spine, a: [-0.05, 1.11, 0.005], b: [0.05, 1.11, 0.005], r: 0.11, mass: 11, joint: stack(-0.6, 0.3, 0.3, 0.3), force: 330, rub: 9 },
    { on: 1, at: J.chest, a: [-0.085, 1.3, 0.005], b: [0.085, 1.3, 0.005], r: 0.125, mass: 18, joint: stack(-0.5, 0.25, 0.35, 0.28), force: 330, rub: 9 },
    { on: 2, at: J.head, a: [0, 1.57, -0.015], b: [0, 1.66, -0.01], r: 0.1, mass: 5.5, joint: stack(-0.75, 0.6, 1, 0.5), force: 60, rub: 2 },
  ];
  const wide: Triple = unit([0.55, -0.25, -0.8]);
  const fore: Triple = unit([0.12, -0.62, -0.77]);
  const limbs = [-1, 1].map((side) => {
    const m = (t: Triple): Triple => (side < 0 ? flip(t) : t);
    const first = side < 0 ? PART.armL : PART.armR;
    const leg = side < 0 ? PART.thighL : PART.thighR;
    const arm: Part[] = [
      { on: 2, at: m(J.shoulder), a: m(J.shoulder), b: m(J.elbow), r: 0.045, mass: 2.4, joint: { how: 'ball', mid: m(wide), edges: [cone(m(wide), -0.38)], twist: 1.4 }, force: 110, rub: 2.2 },
      // The hand is part of it, and reaches past the wrist.
      { on: first, at: m(J.elbow), a: m(J.elbow), b: m([0.305, 0.86, -0.02]), r: 0.037, mass: 2, joint: { how: 'hinge', lo: -0.02, hi: 2.45 }, force: 75, rub: 1.3 },
    ];
    const low: Part[] = [
      { on: 0, at: m(J.hip), a: m([0.094, 0.87, 0]), b: m(J.knee), r: 0.068, mass: 9, joint: { how: 'ball', mid: m(fore), edges: [cone(m(fore), 0.28), { n: m([1, 0, 0]), max: 0.68 }, { n: m([-1, 0, 0]), max: 0.3 }], twist: 0.6 }, force: 300, rub: 5 },
      { on: leg, at: m(J.knee), a: m(J.knee), b: m(J.ankle), r: 0.047, mass: 4, joint: { how: 'hinge', lo: -2.4, hi: 0.02 }, force: 260, rub: 3 },
      { on: leg + 1, at: m(J.ankle), a: m([0.11, 0.045, 0.055]), b: m([0.12, 0.04, -0.12]), r: 0.036, mass: 1.3, joint: { how: 'stack', lo: [-0.85, -0.2, -0.3], hi: [0.4, 0.2, 0.3] }, force: 110, rub: 1.2 },
    ];
    return [arm, low];
  });
  return [...trunk, ...limbs[0][0], ...limbs[1][0], ...limbs[0][1], ...limbs[1][1],
    // In the right hand, until that hand lets go of it. At rest it points down along the forearm.
    { on: PART.foreR, at: [0.303, 0.885, -0.015], a: [0.303, 0.95, -0.05], b: [0.303, 0.63, -0.05], r: 0.032, mass: 2.6, joint: stack(-0.5, 0.35, 0.3, 0.3), force: 60, rub: 2 }];
}
const BODY: readonly Part[] = bodyParts();

/** Everything that follows from the parts and never changes: middles, lengths, what it takes to move and to turn them. */
const FIXED = BODY.map((o) => {
  const mid: Triple = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2, (o.a[2] + o.b[2]) / 2];
  const [x, y, z] = [o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]];
  const long = Math.sqrt(x * x + y * y + z * z);
  const all = long + 1.3 * o.r;
  // Thin parts turn a little heavier than they are, or they would whirl.
  const across = o.mass * (all * all / 12 + o.r * o.r / 4) * 1.25;
  const around = Math.max(o.mass * o.r * o.r * 0.5, across * 0.22);
  const on = o.on < 0 ? null : BODY[o.on];
  const om: Triple = on ? [(on.a[0] + on.b[0]) / 2, (on.a[1] + on.b[1]) / 2, (on.a[2] + on.b[2]) / 2] : mid;
  return {
    mid, way: [x / long, y / long, z / long] as Triple, half: long / 2, im: 1 / o.mass, across: 1 / across, more: 1 / around - 1 / across,
    /** The joint, from the middle of this part and of the one it hangs on. */
    mine: [o.at[0] - mid[0], o.at[1] - mid[1], o.at[2] - mid[2]] as Triple, theirs: [o.at[0] - om[0], o.at[1] - om[1], o.at[2] - om[2]] as Triple,
    ref: o.joint.how === 'ball' ? between(unit([x, y, z]), o.joint.mid) : [0, 0, 0, 1],
  };
});

/** The shortest turn from one direction to another. */
function between(a: Triple, b: Triple): number[] {
  const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]];
  const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return q.map((k) => k / l);
}

/** Parts of one body that can't pass through each other. Neighbors overlap, so they aren't here. */
const APART: readonly (readonly [number, number])[] = (() => {
  const P = PART;
  const out: [number, number][] = [[P.foreL, P.foreR], [P.thighL, P.thighR], [P.shinL, P.shinR], [P.shinL, P.thighR], [P.shinR, P.thighL], [P.footL, P.footR], [P.footL, P.shinR], [P.footR, P.shinL]];
  for (const fore of [P.foreL, P.foreR]) out.push([fore, P.hips], [fore, P.spine], [fore, P.chest], [fore, P.head], [fore, P.thighL], [fore, P.thighR]);
  for (const arm of [P.armL, P.armR]) out.push([arm, P.spine], [arm, P.head]);
  for (const o of [P.hips, P.spine, P.chest, P.thighL, P.thighR, P.shinL, P.shinR, P.head]) out.push([P.gun, o]);
  return out;
})();

interface Contact {
  i: number;
  /** The other part, or -1 for the world, which may move. */
  j: number;
  /** Where they touch, from the middle of each part and as it was turned at the start of the tick. */
  lx: number; ly: number; lz: number;
  ox: number; oy: number; oz: number;
  /** Away from the other. */
  nx: number; ny: number; nz: number;
  gap: number;
  vx: number; vy: number; vz: number;
  /** Impulses so far: out, and along the surface. */
  n: number; t: number; u: number;
  rub: number;
  key: number;
  /** Somebody else's body, and which part of it. It feels this one later. */
  who: Doll | null;
  part: number;
}

/** What holds a body up by one of its parts. */
export interface Hook {
  part: number;
  /** Where on the part, from its middle, where that should be, and how fast that place goes itself. */
  at: [number, number, number];
  to: [number, number, number];
  go: [number, number, number];
}

export interface Doll {
  /** How many parts. */
  readonly n: number;
  /** The middle of each part, how it is turned from standing, and how fast. */
  readonly p: Float64Array;
  readonly q: Float64Array;
  readonly v: Float64Array;
  readonly w: Float64Array;
  /** The same one tick ago, to draw between. */
  readonly p0: Float64Array;
  readonly q0: Float64Array;
  /** The turn each joint's muscles want, as the part is turned from what it hangs on. */
  readonly goal: Float64Array;
  /** How strong the muscles are, 0 to 1, for each part. */
  readonly tone: Float64Array;
  hook: Hook | null;
  /** The gun has left the hand. */
  loose: boolean;
  /** Ticks without moving, and whether nobody has to think about it anymore. */
  still: number;
  asleep: boolean;
  /** Which way the world pushed back in this tick, and how hard, in newton seconds: floors, and walls. */
  floor: number;
  wall: number;
  /** The same for head and trunk alone. */
  trunk: number;
  /** Anything of it touches something, and which parts touch the world. */
  touches: boolean;
  readonly on: Uint8Array;
  contacts: Contact[];
  readonly joints: Float64Array;
}

const SLOTS = 12;
const STEPS = 8;
const TICK = 1 / 60;
const H = TICK / STEPS;
/** Above this a body is torn loose from what it does, rather than through a wall. */
const FASTEST = 45;

/** How a soft constraint answers: how fast it closes a gap, how much of the impulse it gives, and how much it takes back. */
function soft(hertz: number, damp: number): readonly [number, number, number] {
  const o = 2 * Math.PI * hertz;
  const a1 = 2 * damp + H * o;
  const a2 = H * o * a1;
  return [o / a1, a2 / (1 + a2), 1 / (1 + a2)];
}
const HARD = soft(60, 5);
const TOUCH = soft(30, 10);
const MUSCLE = soft(4.2, 0.9);

/** Somebody who stands there, as weight. */
export function newDoll(x: number, y: number, z: number, yaw: number, vx: number, vy: number, vz: number, gun: boolean): Doll {
  const n = gun ? PARTS + 1 : PARTS;
  const d: Doll = {
    n, p: new Float64Array(n * 3), q: new Float64Array(n * 4), v: new Float64Array(n * 3), w: new Float64Array(n * 3), p0: new Float64Array(n * 3), q0: new Float64Array(n * 4),
    goal: new Float64Array(n * 4), tone: new Float64Array(n).fill(1), hook: null, loose: false, still: 0, asleep: false, floor: 0, wall: 0, trunk: 0, touches: false, on: new Uint8Array(n), contacts: [], joints: new Float64Array(n * SLOTS),
  };
  const [s, c] = [sin(yaw), cos(yaw)];
  const [hs, hc] = [sin(yaw / 2), cos(yaw / 2)];
  for (let i = 0; i < n; i++) {
    const [mx, my, mz] = FIXED[i].mid;
    d.p.set([x + mx * c + mz * s, y + my, z - mx * s + mz * c], i * 3);
    d.q.set([0, hs, 0, hc], i * 4);
    d.v.set([vx, vy, vz], i * 3);
    d.goal[i * 4 + 3] = 1;
  }
  d.p0.set(d.p);
  d.q0.set(d.q);
  return d;
}

/** What the muscles of one part want: angles around x, y and z from how it hangs on a standing figure. Ahead is +x for a limb, and backward for what stands up. */
export function want(d: Doll, i: number, x: number, y: number, z: number): void {
  const [a, b, c, e, f, g] = [sin(x / 2), cos(x / 2), sin(y / 2), cos(y / 2), sin(z / 2), cos(z / 2)];
  d.goal[i * 4] = a * e * g + b * c * f;
  d.goal[i * 4 + 1] = b * c * g - a * e * f;
  d.goal[i * 4 + 2] = b * e * f + a * c * g;
  d.goal[i * 4 + 3] = b * e * g - a * c * f;
}

/** Puts the body into the pose its muscles want, with its lowest place where its feet are. */
export function strikePose(d: Doll, feet: number): void {
  const { p, q, goal } = d;
  for (let i = 1; i < d.n; i++) {
    const on = BODY[i].on;
    const [a, b, c, w] = [q[on * 4], q[on * 4 + 1], q[on * 4 + 2], q[on * 4 + 3]];
    const [x, y, z, o] = [goal[i * 4], goal[i * 4 + 1], goal[i * 4 + 2], goal[i * 4 + 3]];
    q.set([w * x + a * o + b * z - c * y, w * y - a * z + b * o + c * x, w * z + a * y - b * x + c * o, w * o - a * x - b * y - c * z], i * 4);
    const t = turn(q, on, ...FIXED[i].theirs);
    const at = [p[on * 3] + t[0], p[on * 3 + 1] + t[1], p[on * 3 + 2] + t[2]];
    turn(q, i, ...FIXED[i].mine);
    p.set([at[0] - o3[0], at[1] - o3[1], at[2] - o3[2]], i * 3);
  }
  const up = feet - lowest(d);
  for (let i = 0; i < d.n; i++) p[i * 3 + 1] += up;
  d.p0.set(p);
  d.q0.set(q);
}

// --- Small things the solver needs, without making anything new ---

const o3 = new Float64Array(3);
/** Turns a place by the turn of part i. Into o3. */
function turn(q: Float64Array, i: number, x: number, y: number, z: number): Float64Array {
  const [a, b, c, w] = [q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]];
  const tx = 2 * (b * z - c * y);
  const ty = 2 * (c * x - a * z);
  const tz = 2 * (a * y - b * x);
  o3[0] = x + w * tx + b * tz - c * ty;
  o3[1] = y + w * ty + c * tx - a * tz;
  o3[2] = z + w * tz + a * ty - b * tx;
  return o3;
}
function back(q: Float64Array, i: number, x: number, y: number, z: number): Float64Array {
  const [a, b, c, w] = [-q[i * 4], -q[i * 4 + 1], -q[i * 4 + 2], q[i * 4 + 3]];
  const tx = 2 * (b * z - c * y);
  const ty = 2 * (c * x - a * z);
  const tz = 2 * (a * y - b * x);
  o3[0] = x + w * tx + b * tz - c * ty;
  o3[1] = y + w * ty + c * tx - a * tz;
  o3[2] = z + w * tz + a * ty - b * tx;
  return o3;
}
/** The long axis of every part in the world, in this step. */
const axis = new Float64Array((PARTS + 1) * 3);
/** What an angular push does to part i. Into o3. */
function spin(i: number, x: number, y: number, z: number): Float64Array {
  const f = FIXED[i];
  const [ax, ay, az] = [axis[i * 3], axis[i * 3 + 1], axis[i * 3 + 2]];
  const k = (ax * x + ay * y + az * z) * f.more;
  o3[0] = x * f.across + ax * k;
  o3[1] = y * f.across + ay * k;
  o3[2] = z * f.across + az * k;
  return o3;
}
/** An impulse at a place, seen from the middle of the part. */
function shove(d: Doll, i: number, rx: number, ry: number, rz: number, x: number, y: number, z: number): void {
  const { im } = FIXED[i];
  d.v[i * 3] += x * im;
  d.v[i * 3 + 1] += y * im;
  d.v[i * 3 + 2] += z * im;
  const t = spin(i, ry * z - rz * y, rz * x - rx * z, rx * y - ry * x);
  d.w[i * 3] += t[0];
  d.w[i * 3 + 1] += t[1];
  d.w[i * 3 + 2] += t[2];
}
function twist(d: Doll, i: number, x: number, y: number, z: number): void {
  const t = spin(i, x, y, z);
  d.w[i * 3] += t[0];
  d.w[i * 3 + 1] += t[1];
  d.w[i * 3 + 2] += t[2];
}
/** What it takes to move a place of a part: the matrix K, added into `k`. */
function weigh(k: Float64Array, i: number, rx: number, ry: number, rz: number): void {
  const { im } = FIXED[i];
  for (let e = 0; e < 3; e++) {
    const [x, y, z] = [e === 0 ? 1 : 0, e === 1 ? 1 : 0, e === 2 ? 1 : 0];
    const t = spin(i, ry * z - rz * y, rz * x - rx * z, rx * y - ry * x);
    const [a, b, c] = [t[0], t[1], t[2]];
    k[e * 3] += b * rz - c * ry;
    k[e * 3 + 1] += c * rx - a * rz;
    k[e * 3 + 2] += a * ry - b * rx;
    k[e * 4] += im;
  }
}
/** Turns a symmetric matrix around in place. */
function invert(k: Float64Array, at: number): void {
  const [a, b, c, e, f, i] = [k[at], k[at + 1], k[at + 2], k[at + 4], k[at + 5], k[at + 8]];
  const A = e * i - f * f;
  const B = c * f - b * i;
  const C = b * f - c * e;
  const det = 1 / (a * A + b * B + c * C);
  k[at] = A * det;
  k[at + 1] = k[at + 3] = B * det;
  k[at + 2] = k[at + 6] = C * det;
  k[at + 4] = (a * i - c * c) * det;
  k[at + 5] = k[at + 7] = (b * c - a * f) * det;
  k[at + 8] = (a * e - b * b) * det;
}

// --- Rows: one line of pushing around an axis, made fresh in every step ---

const ROWS = 90;
const row = { many: 0, i: new Int32Array(ROWS), slot: new Int32Array(ROWS), x: new Float64Array(ROWS), y: new Float64Array(ROWS), z: new Float64Array(ROWS), gap: new Float64Array(ROWS), k: new Float64Array(ROWS), both: new Uint8Array(ROWS) };
function addRow(d: Doll, i: number, slot: number, x: number, y: number, z: number, gap: number, both: boolean): void {
  // Far from its limit, it has nothing to say.
  if (!both && gap > 0.5) {
    d.joints[i * SLOTS + slot] = 0;
    return;
  }
  const r = row.many++;
  const on = BODY[i].on;
  row.i[r] = i;
  row.slot[r] = i * SLOTS + slot;
  row.x[r] = x;
  row.y[r] = y;
  row.z[r] = z;
  row.gap[r] = gap;
  row.both[r] = both ? 1 : 0;
  let t = spin(i, x, y, z);
  let k = t[0] * x + t[1] * y + t[2] * z;
  t = spin(on, x, y, z);
  k += t[0] * x + t[1] * y + t[2] * z;
  row.k[r] = 1 / k;
  const old = d.joints[i * SLOTS + slot];
  twist(d, i, x * old, y * old, z * old);
  twist(d, on, -x * old, -y * old, -z * old);
}
function solveRows(d: Doll, bias: boolean): void {
  const { w, joints } = d;
  for (let r = 0; r < row.many; r++) {
    const i = row.i[r];
    const on = BODY[i].on;
    const [x, y, z, gap] = [row.x[r], row.y[r], row.z[r], row.gap[r]];
    const rate = (w[i * 3] - w[on * 3]) * x + (w[i * 3 + 1] - w[on * 3 + 1]) * y + (w[i * 3 + 2] - w[on * 3 + 2]) * z;
    let [push, much, ease] = [0, 1, 0];
    if (gap > 0 && !row.both[r]) push = gap / H;
    else if (bias) {
      push = Math.max(-6, Math.min(6, gap * HARD[0]));
      [, much, ease] = HARD;
    }
    const old = joints[row.slot[r]];
    let now = old - row.k[r] * much * (rate + push) - ease * old;
    if (!row.both[r] && now < 0) now = 0;
    joints[row.slot[r]] = now;
    const by = now - old;
    twist(d, i, x * by, y * by, z * by);
    twist(d, on, -x * by, -y * by, -z * by);
  }
}

/** For each joint in this step: both arms, the gap, what it weighs, and how far the muscles are off. */
const arms = new Float64Array((PARTS + 1) * 6);
const gaps = new Float64Array((PARTS + 1) * 3);
const mass = new Float64Array((PARTS + 1) * 9);
const offs = new Float64Array((PARTS + 1) * 3);
const inert = new Float64Array((PARTS + 1) * 9);
const k9 = new Float64Array(9);

/** How part i is turned from what it hangs on, in that one's space. */
const rel = [0, 0, 0, 1];
function relative(q: Float64Array, i: number, on: number): void {
  const [ax, ay, az, aw] = [-q[on * 4], -q[on * 4 + 1], -q[on * 4 + 2], q[on * 4 + 3]];
  const [bx, by, bz, bw] = [q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]];
  const s = aw * bw - ax * bx - ay * by - az * bz < 0 ? -1 : 1;
  rel[0] = s * (aw * bx + ax * bw + ay * bz - az * by);
  rel[1] = s * (aw * by - ax * bz + ay * bw + az * bx);
  rel[2] = s * (aw * bz + ax * by - ay * bx + az * bw);
  rel[3] = s * (aw * bw - ax * bx - ay * by - az * bz);
}

function prepareJoint(d: Doll, i: number): void {
  const { p, q, joints } = d;
  const { on, joint } = BODY[i];
  const f = FIXED[i];
  const s = i * SLOTS;
  let t = turn(q, i, ...f.mine);
  const [bx, by, bz] = [t[0], t[1], t[2]];
  t = turn(q, on, ...f.theirs);
  const [ax, ay, az] = [t[0], t[1], t[2]];
  arms.set([ax, ay, az, bx, by, bz], i * 6);
  gaps[i * 3] = p[i * 3] + bx - p[on * 3] - ax;
  gaps[i * 3 + 1] = p[i * 3 + 1] + by - p[on * 3 + 1] - ay;
  gaps[i * 3 + 2] = p[i * 3 + 2] + bz - p[on * 3 + 2] - az;
  k9.fill(0);
  weigh(k9, i, bx, by, bz);
  weigh(k9, on, ax, ay, az);
  mass.set(k9, i * 9);
  invert(mass, i * 9);
  shove(d, i, bx, by, bz, joints[s], joints[s + 1], joints[s + 2]);
  shove(d, on, ax, ay, az, -joints[s], -joints[s + 1], -joints[s + 2]);

  // Muscles: the turn that is left to go, in the world.
  relative(q, i, on);
  const g = i * 4;
  const [gx, gy, gz, gw] = [-d.goal[g], -d.goal[g + 1], -d.goal[g + 2], d.goal[g + 3]];
  const [x, y, z, w] = rel;
  let ew = w * gw - x * gx - y * gy - z * gz;
  const sign = ew < 0 ? -1 : 1;
  ew *= sign;
  const ex = sign * (w * gx + x * gw + y * gz - z * gy);
  const ey = sign * (w * gy - x * gz + y * gw + z * gx);
  const ez = sign * (w * gz + x * gy - y * gx + z * gw);
  const l = Math.sqrt(ex * ex + ey * ey + ez * ez);
  const big = l < 1e-6 ? 2 : (2 * atan2(l, ew)) / l;
  t = turn(q, on, ex * big, ey * big, ez * big);
  offs[i * 3] = t[0];
  offs[i * 3 + 1] = t[1];
  offs[i * 3 + 2] = t[2];
  for (let e = 0; e < 3; e++) {
    const [u, v, o] = [e === 0 ? 1 : 0, e === 1 ? 1 : 0, e === 2 ? 1 : 0];
    t = spin(i, u, v, o);
    inert[i * 9 + e * 3] = t[0];
    inert[i * 9 + e * 3 + 1] = t[1];
    inert[i * 9 + e * 3 + 2] = t[2];
    t = spin(on, u, v, o);
    inert[i * 9 + e * 3] += t[0];
    inert[i * 9 + e * 3 + 1] += t[1];
    inert[i * 9 + e * 3 + 2] += t[2];
  }
  invert(inert, i * 9);
  twist(d, i, joints[s + 3], joints[s + 4], joints[s + 5]);
  twist(d, on, -joints[s + 3], -joints[s + 4], -joints[s + 5]);

  // Limits.
  if (joint.how === 'hinge') {
    t = turn(q, on, 1, 0, 0);
    const [hx, hy, hz] = [t[0], t[1], t[2]];
    t = turn(q, i, 1, 0, 0);
    // Both halves share one axis.
    const [cx, cy, cz] = [hy * t[2] - hz * t[1], hz * t[0] - hx * t[2], hx * t[1] - hy * t[0]];
    t = turn(q, on, 0, 1, 0);
    addRow(d, i, 6, t[0], t[1], t[2], cx * t[0] + cy * t[1] + cz * t[2], true);
    t = turn(q, on, 0, 0, 1);
    addRow(d, i, 7, t[0], t[1], t[2], cx * t[0] + cy * t[1] + cz * t[2], true);
    const bent = 2 * atan2(rel[0], rel[3]);
    addRow(d, i, 8, hx, hy, hz, bent - joint.lo, false);
    addRow(d, i, 9, -hx, -hy, -hz, joint.hi - bent, false);
  } else if (joint.how === 'stack') {
    const r = Math.sqrt(x * x + y * y + z * z);
    const k = r < 1e-6 ? 2 : (2 * atan2(r, w)) / r;
    for (let e = 0; e < 3; e++) {
      const at = rel[e] * k;
      const low = at - joint.lo[e];
      const high = joint.hi[e] - at;
      t = turn(q, on, e === 0 ? 1 : 0, e === 1 ? 1 : 0, e === 2 ? 1 : 0);
      if (low < high) addRow(d, i, 6 + e, t[0], t[1], t[2], low, false);
      else addRow(d, i, 9 + e, -t[0], -t[1], -t[2], high, false);
      joints[s + (low < high ? 9 : 6) + e] = 0;
    }
  } else {
    const [lx, ly, lz] = [axis[i * 3], axis[i * 3 + 1], axis[i * 3 + 2]];
    joint.edges.forEach((edge, e) => {
      t = turn(q, on, ...edge.n);
      const [nx, ny, nz] = [t[0], t[1], t[2]];
      const [cx, cy, cz] = [ny * lz - nz * ly, nz * lx - nx * lz, nx * ly - ny * lx];
      const c = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (c > 0.05) addRow(d, i, 6 + e, cx / c, cy / c, cz / c, (edge.max - (lx * nx + ly * ny + lz * nz)) / c, false);
    });
    // Twist is counted from the middle of its reach, where no swing is ever near half a turn.
    const [rx, ry, rz, rw] = f.ref;
    const [ux, uy, uz, uw] = [w * -rx + x * rw + y * -rz - z * -ry, w * -ry - x * -rz + y * rw + z * -rx, w * -rz + x * -ry - y * -rx + z * rw, w * rw + x * rx + y * ry + z * rz];
    const [mx, my, mz] = joint.mid;
    const along = ux * mx + uy * my + uz * mz;
    const turned = 2 * atan2(uw < 0 ? -along : along, Math.abs(uw));
    t = turn(q, on, mx, my, mz);
    const [sx, sy, sz] = [t[0] + lx, t[1] + ly, t[2] + lz];
    const c = Math.sqrt(sx * sx + sy * sy + sz * sz);
    if (c > 0.3) {
      addRow(d, i, 10, sx / c, sy / c, sz / c, turned + joint.twist, false);
      addRow(d, i, 11, -sx / c, -sy / c, -sz / c, joint.twist - turned, false);
    }
  }
}

function solveJoint(d: Doll, i: number, bias: boolean): void {
  const { v, w, joints } = d;
  const { on, force, rub } = BODY[i];
  const s = i * SLOTS;
  const m = i * 9;
  // Muscles first, since everything else is stronger. Limp, a joint only rubs.
  const tone = d.tone[i];
  let [x, y, z] = [w[i * 3] - w[on * 3], w[i * 3 + 1] - w[on * 3 + 1], w[i * 3 + 2] - w[on * 3 + 2]];
  const [rate, much, ease] = MUSCLE;
  const toward = tone > 0.01 ? rate : 0;
  const give = tone > 0.01 ? much : 1;
  const take = tone > 0.01 ? ease : 0;
  x += offs[i * 3] * toward;
  y += offs[i * 3 + 1] * toward;
  z += offs[i * 3 + 2] * toward;
  const old = [joints[s + 3], joints[s + 4], joints[s + 5]];
  let a = old[0] * (1 - take) - give * (inert[m] * x + inert[m + 1] * y + inert[m + 2] * z);
  let b = old[1] * (1 - take) - give * (inert[m + 3] * x + inert[m + 4] * y + inert[m + 5] * z);
  let c = old[2] * (1 - take) - give * (inert[m + 6] * x + inert[m + 7] * y + inert[m + 8] * z);
  const most = (rub + force * tone) * H;
  const l = Math.sqrt(a * a + b * b + c * c);
  if (l > most) {
    a *= most / l;
    b *= most / l;
    c *= most / l;
  }
  joints[s + 3] = a;
  joints[s + 4] = b;
  joints[s + 5] = c;
  twist(d, i, a - old[0], b - old[1], c - old[2]);
  twist(d, on, old[0] - a, old[1] - b, old[2] - c);

  // And the joint itself.
  const r = i * 6;
  const [ax, ay, az, bx, by, bz] = [arms[r], arms[r + 1], arms[r + 2], arms[r + 3], arms[r + 4], arms[r + 5]];
  const [pushes, gives, takes] = bias ? HARD : [0, 1, 0];
  x = v[i * 3] + w[i * 3 + 1] * bz - w[i * 3 + 2] * by - v[on * 3] - w[on * 3 + 1] * az + w[on * 3 + 2] * ay + gaps[i * 3] * pushes;
  y = v[i * 3 + 1] + w[i * 3 + 2] * bx - w[i * 3] * bz - v[on * 3 + 1] - w[on * 3 + 2] * ax + w[on * 3] * az + gaps[i * 3 + 1] * pushes;
  z = v[i * 3 + 2] + w[i * 3] * by - w[i * 3 + 1] * bx - v[on * 3 + 2] - w[on * 3] * ay + w[on * 3 + 1] * ax + gaps[i * 3 + 2] * pushes;
  a = -gives * (mass[m] * x + mass[m + 1] * y + mass[m + 2] * z) - takes * joints[s];
  b = -gives * (mass[m + 3] * x + mass[m + 4] * y + mass[m + 5] * z) - takes * joints[s + 1];
  c = -gives * (mass[m + 6] * x + mass[m + 7] * y + mass[m + 8] * z) - takes * joints[s + 2];
  joints[s] += a;
  joints[s + 1] += b;
  joints[s + 2] += c;
  shove(d, i, bx, by, bz, a, b, c);
  shove(d, on, ax, ay, az, -a, -b, -c);
}

// --- Touching ---

const ends = new Float64Array((PARTS + 1) * 6);
/** Both ends of every part. */
export function endsOf(d: Doll, out = ends): Float64Array {
  for (let i = 0; i < d.n; i++) {
    const { way, half } = FIXED[i];
    const t = turn(d.q, i, way[0] * half, way[1] * half, way[2] * half);
    for (let k = 0; k < 3; k++) {
      out[i * 6 + k] = d.p[i * 3 + k] - t[k];
      out[i * 6 + 3 + k] = d.p[i * 3 + k] + t[k];
    }
  }
  return out;
}
export const thick = (i: number): number => BODY[i].r;
export const heavy = (i: number): number => BODY[i].mass;

function touch(d: Doll, old: Contact[], i: number, j: number, x: number, y: number, z: number, nx: number, ny: number, nz: number, gap: number, rub: number, key: number): Contact {
  const was = old.find((c) => c.key === key);
  const { p, q } = d;
  let t = back(q, i, x - p[i * 3], y - p[i * 3 + 1], z - p[i * 3 + 2]);
  const c: Contact = { i, j, lx: t[0], ly: t[1], lz: t[2], ox: 0, oy: 0, oz: 0, nx, ny, nz, gap, vx: 0, vy: 0, vz: 0, n: was?.n ?? 0, t: was?.t ?? 0, u: was?.u ?? 0, rub, key, who: null, part: -1 };
  if (j >= 0) {
    t = back(q, j, x - p[j * 3], y - p[j * 3 + 1], z - p[j * 3 + 2]);
    [c.ox, c.oy, c.oz] = [t[0], t[1], t[2]];
  }
  d.contacts.push(c);
  return c;
}

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);
const near: Box[] = [];
const found = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, gap: 0 };
/** A ball against a box: the closest place on it, which way is out, and how far apart they are. */
function ball(b: Box, x: number, y: number, z: number, r: number): number {
  const within = b.plan ? rim(b.plan, x, z) : false;
  const high = topAt(b, x, z);
  const [cx, cy, cz] = [!b.plan ? clamp(x, b.x0, b.x1) : within ? x : edge.x, clamp(y, b.y0, high), !b.plan ? clamp(z, b.z0, b.z1) : within ? z : edge.z];
  const [dx, dy, dz] = [x - cx, y - cy, z - cz];
  const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (within && l <= 1e-5) {
    const [ex, ez] = [edge.x - x, edge.z - z];
    const side = Math.sqrt(ex * ex + ez * ez) + 1e-9;
    const up = high - y;
    return Object.assign(found, up < side ? { x, y, z, nx: 0, ny: 1, nz: 0, gap: -up - r } : { x, y, z, nx: ex / side, ny: 0, nz: ez / side, gap: -side - r }).gap;
  }
  if (l > 1e-5) return Object.assign(found, { x: cx, y: cy, z: cz, nx: dx / l, ny: dy / l, nz: dz / l, gap: l - r }).gap;
  // The middle is inside, so it leaves by the nearest side, and rather up than down.
  const out = [x - b.x0, b.x1 - x, y - b.y0 + 0.4, high - y, z - b.z0, b.z1 - z];
  let k = 0;
  for (let n = 1; n < 6; n++) if (out[n] < out[k]) k = n;
  const s = k % 2 === 0 ? -1 : 1;
  return Object.assign(found, { x, y, z, nx: k < 2 ? s : 0, ny: k === 2 || k === 3 ? s : 0, nz: k > 3 ? s : 0, gap: -out[k] - r }).gap;
}

/** Everything solid that the body touches, or will within the tick. */
function touchWorld(d: Doll, old: Contact[], space: Space): void {
  let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < d.n * 6; i += 3) {
    x0 = Math.min(x0, ends[i]);
    x1 = Math.max(x1, ends[i]);
    y0 = Math.min(y0, ends[i + 1]);
    y1 = Math.max(y1, ends[i + 1]);
    z0 = Math.min(z0, ends[i + 2]);
    z1 = Math.max(z1, ends[i + 2]);
  }
  const reach = 0.25 + Math.sqrt(d.v[0] * d.v[0] + d.v[1] * d.v[1] + d.v[2] * d.v[2]) * TICK * 1.5;
  near.length = 0;
  for (const b of space.around(x0 - reach, z0 - reach, x1 + reach, z1 + reach)) if (b.y1 > y0 - reach && b.y0 < y1 + reach) near.push(b);
  for (let i = 0; i < d.n; i++) {
    const { r } = BODY[i];
    const e = i * 6;
    const fast = Math.sqrt(d.v[i * 3] * d.v[i * 3] + d.v[i * 3 + 1] * d.v[i * 3 + 1] + d.v[i * 3 + 2] * d.v[i * 3 + 2]);
    const margin = 0.02 + fast * TICK * 1.2;
    for (let k = 0; k < 3; k++) {
      near.forEach((b, n) => {
        let t = k;
        if (k === 2) {
          // Somewhere along it, for the edge of a step or a rail.
          let [lo, hi] = [0, 1];
          for (let s = 0; s < 12; s++) {
            const [m0, m1] = [lo + (hi - lo) * 0.382, lo + (hi - lo) * 0.618];
            if (far2(b, e, m0) < far2(b, e, m1)) hi = m1;
            else lo = m0;
          }
          t = (lo + hi) / 2;
          if (t < 0.12 || t > 0.88 || far2(b, e, t) > Math.min(far2(b, e, 0), far2(b, e, 1)) - 1e-4) return;
        }
        const [x, y, z] = [ends[e] + (ends[e + 3] - ends[e]) * t, ends[e + 1] + (ends[e + 4] - ends[e + 1]) * t, ends[e + 2] + (ends[e + 5] - ends[e + 2]) * t];
        if (ball(b, x, y, z, r) > margin) return;
        const { x: cx, y: cy, z: cz, nx, ny, nz, gap } = found;
        // Where two boxes meet flush there is no edge to trip over.
        if (Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz)) < 0.9999 && near.some((o) => o !== b && cx > o.x0 - 1e-3 && cx < o.x1 + 1e-3 && cy > o.y0 - 1e-3 && cy < topAt(o, cx, cz) + 1e-3 && cz > o.z0 - 1e-3 && cz < o.z1 + 1e-3)) return;
        touch(d, old, i, -1, x - nx * r, y - ny * r, z - nz * r, nx, ny, nz, gap, 0.75, i * 4096 + k * 1024 + (n % 1000));
      });
    }
  }
}
function far2(b: Box, e: number, t: number): number {
  const [x, y, z] = [ends[e] + (ends[e + 3] - ends[e]) * t, ends[e + 1] + (ends[e + 4] - ends[e + 1]) * t, ends[e + 2] + (ends[e + 5] - ends[e + 2]) * t];
  const dy = y - clamp(y, b.y0, topAt(b, x, z));
  if (b.plan) return dy * dy + (rim(b.plan, x, z) ? 0 : (x - edge.x) * (x - edge.x) + (z - edge.z) * (z - edge.z));
  const [dx, dz] = [x - clamp(x, b.x0, b.x1), z - clamp(z, b.z0, b.z1)];
  return dx * dx + dy * dy + dz * dz;
}

/** The closest places of two lines with ends, as parts of each. */
const pair = [0, 0];
function closest(a: Float64Array, i: number, b: Float64Array, j: number): void {
  const [ux, uy, uz] = [a[i + 3] - a[i], a[i + 4] - a[i + 1], a[i + 5] - a[i + 2]];
  const [vx, vy, vz] = [b[j + 3] - b[j], b[j + 4] - b[j + 1], b[j + 5] - b[j + 2]];
  const [rx, ry, rz] = [a[i] - b[j], a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]];
  const uu = ux * ux + uy * uy + uz * uz + 1e-9;
  const vv = vx * vx + vy * vy + vz * vz + 1e-9;
  const uv = ux * vx + uy * vy + uz * vz;
  const ur = ux * rx + uy * ry + uz * rz;
  const vr = vx * rx + vy * ry + vz * rz;
  const den = uu * vv - uv * uv;
  let s = den > 1e-7 ? clamp((uv * vr - ur * vv) / den, 0, 1) : 0.5;
  const t = clamp((uv * s + vr) / vv, 0, 1);
  s = clamp((uv * t - ur) / uu, 0, 1);
  pair[0] = s;
  pair[1] = t;
}
function touchParts(d: Doll, old: Contact[], i: number, other: Float64Array, j: number, r: number, key: number, mine: boolean): Contact | null {
  closest(ends, i * 6, other, j * 6);
  const [s, t] = pair;
  const e = i * 6;
  const f = j * 6;
  const [ax, ay, az] = [ends[e] + (ends[e + 3] - ends[e]) * s, ends[e + 1] + (ends[e + 4] - ends[e + 1]) * s, ends[e + 2] + (ends[e + 5] - ends[e + 2]) * s];
  const [bx, by, bz] = [other[f] + (other[f + 3] - other[f]) * t, other[f + 1] + (other[f + 4] - other[f + 1]) * t, other[f + 2] + (other[f + 5] - other[f + 2]) * t];
  const [x, y, z] = [ax - bx, ay - by, az - bz];
  const l = Math.sqrt(x * x + y * y + z * z);
  const gap = l - r - BODY[i].r;
  if (gap > 0.03 || l < 1e-4) return null;
  return touch(d, old, i, mine ? j : -1, ax - (x / l) * BODY[i].r, ay - (y / l) * BODY[i].r, az - (z / l) * BODY[i].r, x / l, y / l, z / l, gap, 0.4, key);
}

const theirs = new Float64Array((PARTS + 1) * 6);
/** Another body, in the way. It lies still for this tick, and feels what happened afterward. */
function touchOther(d: Doll, old: Contact[], o: Doll, n: number): void {
  const [x, y, z] = [d.p[0] - o.p[0], d.p[1] - o.p[1], d.p[2] - o.p[2]];
  if (x * x + y * y + z * z > 4.5) return;
  endsOf(o, theirs);
  for (let i = 0; i < PARTS; i++) for (let j = 0; j < PARTS; j++) {
    const c = touchParts(d, old, i, theirs, j, BODY[j].r, 100_000 + n * 1000 + i * 20 + j, false);
    if (!c) continue;
    c.who = o;
    c.part = j;
    [c.vx, c.vy, c.vz] = [o.v[j * 3], o.v[j * 3 + 1], o.v[j * 3 + 2]];
  }
}

/** Somebody upright who walks into it. */
export interface Post { x: number; y: number; z: number; vx: number; vz: number; h: number; r: number }

const reach = { ix: 0, iy: 0, iz: 0, ox: 0, oy: 0, oz: 0 };
function place(d: Doll, c: Contact): void {
  let t = turn(d.q, c.i, c.lx, c.ly, c.lz);
  [reach.ix, reach.iy, reach.iz] = [t[0], t[1], t[2]];
  if (c.j < 0) return;
  t = turn(d.q, c.j, c.ox, c.oy, c.oz);
  [reach.ox, reach.oy, reach.oz] = [t[0], t[1], t[2]];
}
/** How heavy the two are against a push in this direction. */
function against(c: Contact, x: number, y: number, z: number): number {
  const one = (i: number, rx: number, ry: number, rz: number): number => {
    const [cx, cy, cz] = [ry * z - rz * y, rz * x - rx * z, rx * y - ry * x];
    const t = spin(i, cx, cy, cz);
    return FIXED[i].im + t[0] * cx + t[1] * cy + t[2] * cz;
  };
  return 1 / (one(c.i, reach.ix, reach.iy, reach.iz) + (c.j < 0 ? 0 : one(c.j, reach.ox, reach.oy, reach.oz)));
}
function press(d: Doll, c: Contact, x: number, y: number, z: number): void {
  shove(d, c.i, reach.ix, reach.iy, reach.iz, x, y, z);
  if (c.j >= 0) shove(d, c.j, reach.ox, reach.oy, reach.oz, -x, -y, -z);
}
const slip = [0, 0, 0];
function slides(d: Doll, c: Contact): void {
  const { v, w } = d;
  const i = c.i * 3;
  slip[0] = v[i] + w[i + 1] * reach.iz - w[i + 2] * reach.iy - c.vx;
  slip[1] = v[i + 1] + w[i + 2] * reach.ix - w[i] * reach.iz - c.vy;
  slip[2] = v[i + 2] + w[i] * reach.iy - w[i + 1] * reach.ix - c.vz;
  if (c.j < 0) return;
  const j = c.j * 3;
  slip[0] -= v[j] + w[j + 1] * reach.oz - w[j + 2] * reach.oy;
  slip[1] -= v[j + 1] + w[j + 2] * reach.ox - w[j] * reach.oz;
  slip[2] -= v[j + 2] + w[j] * reach.oy - w[j + 1] * reach.ox;
}
/** Two directions along the surface. */
const flat = [0, 0, 0, 0, 0, 0];
function surface(c: Contact): void {
  const { nx, ny, nz } = c;
  const [x, y, z] = Math.abs(ny) < 0.8 ? [0, 1, 0] : [1, 0, 0];
  let [ax, ay, az] = [ny * z - nz * y, nz * x - nx * z, nx * y - ny * x];
  const l = 1 / Math.sqrt(ax * ax + ay * ay + az * az);
  [ax, ay, az] = [ax * l, ay * l, az * l];
  flat[0] = ax;
  flat[1] = ay;
  flat[2] = az;
  flat[3] = ny * az - nz * ay;
  flat[4] = nz * ax - nx * az;
  flat[5] = nx * ay - ny * ax;
}
function solveContact(d: Doll, c: Contact, start: Float64Array, bias: boolean): void {
  place(d, c);
  const { nx, ny, nz } = c;
  const i = c.i * 3;
  // How far apart they are now: what it was, and what both have moved since.
  let moved = (d.p[i] + reach.ix - start[i]) * nx + (d.p[i + 1] + reach.iy - start[i + 1]) * ny + (d.p[i + 2] + reach.iz - start[i + 2]) * nz;
  const t0 = turn(d.q0, c.i, c.lx, c.ly, c.lz);
  moved -= t0[0] * nx + t0[1] * ny + t0[2] * nz;
  if (c.j >= 0) {
    const j = c.j * 3;
    const t = turn(d.q0, c.j, c.ox, c.oy, c.oz);
    moved -= (d.p[j] + reach.ox - start[j] - t[0]) * nx + (d.p[j + 1] + reach.oy - start[j + 1] - t[1]) * ny + (d.p[j + 2] + reach.oz - start[j + 2] - t[2]) * nz;
  }
  const gap = c.gap + moved;
  let [push, much, ease] = [0, 1, 0];
  if (gap > 0) push = gap / H;
  else if (bias) {
    push = Math.max(-3, gap * TOUCH[0]);
    [, much, ease] = TOUCH;
  }
  slides(d, c);
  let by = -against(c, nx, ny, nz) * much * (slip[0] * nx + slip[1] * ny + slip[2] * nz + push) - ease * c.n;
  const n = Math.max(0, c.n + by);
  by = n - c.n;
  c.n = n;
  press(d, c, nx * by, ny * by, nz * by);
  // Rubbing, as much as it is pressed.
  slides(d, c);
  surface(c);
  const [ax, ay, az, bx, by_, bz] = flat;
  let t = c.t - against(c, ax, ay, az) * (slip[0] * ax + slip[1] * ay + slip[2] * az);
  let u = c.u - against(c, bx, by_, bz) * (slip[0] * bx + slip[1] * by_ + slip[2] * bz);
  const l = Math.sqrt(t * t + u * u);
  const most = c.rub * n;
  if (l > most) {
    t *= most / l;
    u *= most / l;
  }
  const [dt, du] = [t - c.t, u - c.u];
  c.t = t;
  c.u = u;
  press(d, c, ax * dt + bx * du, ay * dt + by_ * du, az * dt + bz * du);
}

/** How fast a held body comes to where the hand wants it, and what a hand can do at most, as a multiple of its weight in a second. */
const EAGER = 10;
const STRONGEST = 130;
const pull = [0, 0, 0];
/** Reckoned once a tick, from the whole body: it hangs on one part, but all of it has to come along. */
function reckon(d: Doll, h: Hook, gravity: number): void {
  const c = weight(d, heft);
  const t = turn(d.q, h.part, ...h.at);
  const i = h.part * 3;
  for (let k = 0; k < 3; k++) pull[k] = (h.to[k] - d.p[i + k] - t[k]) * EAGER * EAGER + (h.go[k] - c[k + 3]) * EAGER * 1.9;
  pull[1] += gravity;
  // Whoever is held swings, but not like a bell.
  for (let n = 0; n < d.n; n++) for (let k = 0; k < 3; k++) {
    d.v[n * 3 + k] += (h.go[k] - d.v[n * 3 + k]) * 0.035;
    d.w[n * 3 + k] *= 0.95;
  }
  const l = Math.sqrt(pull[0] * pull[0] + pull[1] * pull[1] + pull[2] * pull[2]);
  const k = (WEIGHT * Math.min(1, STRONGEST / Math.max(l, 1e-6))) * H;
  for (let e = 0; e < 3; e++) pull[e] *= k;
}
const heft: number[] = [];
const WEIGHT = BODY.slice(0, PARTS).reduce((sum, o) => sum + o.mass, 0);

// --- One tick ---

/** Where every part was when the tick began. */
const start = new Float64Array((PARTS + 1) * 3);

export function stepDoll(d: Doll, space: Space, gravity: number, others: readonly Doll[] = [], posts: readonly Post[] = []): void {
  d.p0.set(d.p);
  d.q0.set(d.q);
  if (d.asleep) return;
  const { p, q, v, w, n } = d;
  start.set(p);
  for (let i = 0; i < n * 3; i++) {
    v[i] = clamp(v[i], -FASTEST, FASTEST);
    w[i] = clamp(w[i], -40, 40);
  }
  endsOf(d);
  const old = d.contacts;
  d.contacts = [];
  touchWorld(d, old, space);
  for (const [i, j] of APART) if (i < n && j < n) touchParts(d, old, i, ends, j, BODY[j].r, 50_000 + i * 20 + j, true);
  others.forEach((o, k) => o !== d && touchOther(d, old, o, k));
  posts.forEach((o, k) => {
    theirs.set([o.x, o.y + o.r, o.z, o.x, o.y + o.h - o.r, o.z]);
    for (let i = 0; i < n; i++) {
      const c = touchParts(d, old, i, theirs, 0, o.r, 90_000 + k * 20 + i, false);
      if (c) Object.assign(c, { vx: o.vx, vz: o.vz, rub: 0.1 });
    }
  });
  d.floor = d.wall = d.trunk = 0;
  d.touches = d.contacts.length > 0;
  d.on.fill(0);
  for (const c of d.contacts) if (c.j < 0 && c.gap < 0.005) d.on[c.i] = 1;
  if (d.hook) reckon(d, d.hook, gravity);
  const last = d.loose ? PARTS : n;
  for (let s = 0; s < STEPS; s++) {
    for (let i = 0; i < n; i++) {
      const t = turn(q, i, ...FIXED[i].way);
      axis.set(t, i * 3);
      v[i * 3 + 1] -= gravity * H;
      // Air, and everything soft inside a body.
      // Round things on a street would roll forever, and arms don't.
      const slow = 1 - (d.on[i] ? (i < PARTS ? 5 : 24) : 0.9) * H;
      for (let k = 0; k < 3; k++) {
        v[i * 3 + k] *= 1 - 0.06 * H;
        w[i * 3 + k] *= slow;
      }
    }
    row.many = 0;
    for (let i = 1; i < last; i++) prepareJoint(d, i);
    for (const c of d.contacts) {
      place(d, c);
      surface(c);
      press(d, c, c.nx * c.n + flat[0] * c.t + flat[3] * c.u, c.ny * c.n + flat[1] * c.t + flat[4] * c.u, c.nz * c.n + flat[2] * c.t + flat[5] * c.u);
    }
    if (d.hook) {
      const t = turn(q, d.hook.part, ...d.hook.at);
      shove(d, d.hook.part, t[0], t[1], t[2], pull[0], pull[1], pull[2]);
    }
    for (const bias of [true, false]) {
      for (let i = 1; i < last; i++) solveJoint(d, i, bias);
      solveRows(d, bias);
      for (const c of d.contacts) solveContact(d, c, start, bias);
      if (bias) for (let i = 0; i < n; i++) move(d, i);
    }
    for (const c of d.contacts) if (c.j < 0) {
      if (c.ny > 0.5) d.floor += c.n;
      else d.wall += c.n;
      if (c.i < 4) d.trunk += c.n;
    }
  }
  for (const c of d.contacts) if (c.who && c.n > 0.05) {
    // What they gave, they also get.
    const o = c.who;
    const much = Math.min(12, c.n * STEPS) * 0.8;
    if (much * FIXED[c.part].im > 0.25) wake(o);
    if (!o.asleep) for (const [k, a] of [c.nx, c.ny, c.nz].entries()) o.v[c.part * 3 + k] -= a * much * FIXED[c.part].im;
  }
  rest(d);
}

function move(d: Doll, i: number): void {
  const { p, q, v, w } = d;
  for (let k = 0; k < 3; k++) p[i * 3 + k] += v[i * 3 + k] * H;
  const [x, y, z, o] = [q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]];
  const [a, b, c] = [w[i * 3] * H * 0.5, w[i * 3 + 1] * H * 0.5, w[i * 3 + 2] * H * 0.5];
  const nx = x + a * o + b * z - c * y;
  const ny = y + b * o + c * x - a * z;
  const nz = z + c * o + a * y - b * x;
  const no = o - a * x - b * y - c * z;
  const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + no * no);
  q[i * 4] = nx * l;
  q[i * 4 + 1] = ny * l;
  q[i * 4 + 2] = nz * l;
  q[i * 4 + 3] = no * l;
}

/** Whoever lies still for a while costs nothing anymore. */
function rest(d: Doll): void {
  let most = 0;
  // A gun that rocks on the edge of a step keeps nobody awake.
  for (let i = 0; i < d.n * 3; i++) most = Math.max(most, Math.max(Math.abs(d.v[i]), Math.abs(d.w[i]) * 0.12) * (i < PARTS * 3 ? 1 : 0.25));
  d.still = most < 0.14 && !d.hook && d.touches ? d.still + 1 : 0;
  // What is left of the rocking goes, as it would in flesh.
  if (d.floor > 0 && most < 0.3) for (let i = 0; i < d.n * 3; i++) {
    d.v[i] *= 0.97;
    d.w[i] *= 0.95;
  }
  if (d.still > 30 || d.p[1] < -12) {
    d.asleep = true;
    d.v.fill(0);
    d.w.fill(0);
  }
}

export function wake(d: Doll): void {
  d.asleep = false;
  d.still = 0;
}

// --- From outside ---

/** An impulse in newton seconds, at a place in the world or in the middle of a part. */
export function strike(d: Doll, i: number, x: number, y: number, z: number, at?: Triple): void {
  wake(d);
  const t = turn(d.q, i, ...FIXED[i].way);
  axis.set(t, i * 3);
  shove(d, i, at ? at[0] - d.p[i * 3] : 0, at ? at[1] - d.p[i * 3 + 1] : 0, at ? at[2] - d.p[i * 3 + 2] : 0, x, y, z);
}

/** The whole body goes faster by this. */
export function hurl(d: Doll, vx: number, vy: number, vz: number): void {
  wake(d);
  for (let i = 0; i < d.n; i++) {
    d.v[i * 3] += vx;
    d.v[i * 3 + 1] += vy;
    d.v[i * 3 + 2] += vz;
  }
}

/** Takes the whole body along, as the floor of a train does. */
export function shift(d: Doll, x: number, z: number): void {
  for (let i = 0; i < d.n; i++) for (const at of [d.p, d.p0]) {
    at[i * 3] += x;
    at[i * 3 + 2] += z;
  }
}

/** Where the weight of the body is and how fast it goes: x, y, z, and the same for speed. The gun doesn't count. */
export function weight(d: Doll, out: number[] = []): number[] {
  out.length = 6;
  out.fill(0);
  let all = 0;
  for (let i = 0; i < PARTS; i++) {
    const m = BODY[i].mass;
    all += m;
    for (let k = 0; k < 3; k++) {
      out[k] += d.p[i * 3 + k] * m;
      out[k + 3] += d.v[i * 3 + k] * m;
    }
  }
  for (let k = 0; k < 6; k++) out[k] /= all;
  return out;
}

/** The lowest place of the body. */
export function lowest(d: Doll): number {
  const e = endsOf(d);
  let y = Infinity;
  for (let i = 0; i < PARTS; i++) y = Math.min(y, e[i * 6 + 1] - BODY[i].r, e[i * 6 + 4] - BODY[i].r);
  return y;
}

/** Which way a direction of the standing figure points now, for one part. */
export function way(d: Doll, i: number, x: number, y: number, z: number): [number, number, number] {
  const t = turn(d.q, i, x, y, z);
  return [t[0], t[1], t[2]];
}

/** Where a place of the standing figure is now, for one part. */
export function spot(d: Doll, i: number, [x, y, z]: Triple): [number, number, number] {
  const { mid } = FIXED[i];
  const t = turn(d.q, i, x - mid[0], y - mid[1], z - mid[2]);
  return [d.p[i * 3] + t[0], d.p[i * 3 + 1] + t[1], d.p[i * 3 + 2] + t[2]];
}

/** How far the worst joint has come apart, in meters. For tests. */
export function torn(d: Doll): number {
  let most = 0;
  for (let i = 1; i < (d.loose ? PARTS : d.n); i++) {
    const a = spot(d, i, BODY[i].at);
    const b = spot(d, BODY[i].on, BODY[i].at);
    most = Math.max(most, Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2])));
  }
  return most;
}

/** The first part a line meets before `far`, with how far along it is. `grow` makes the body thicker. */
export function hitPart(d: Doll, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, grow = 0): { part: number; t: number } | null {
  const e = endsOf(d);
  theirs.set([x, y, z, x + dx * far, y + dy * far, z + dz * far]);
  let best: { part: number; t: number } | null = null;
  for (let i = 0; i < PARTS; i++) {
    closest(theirs, 0, e, i * 6);
    const [s, t] = pair;
    const k = i * 6;
    const [cx, cy, cz] = [x + dx * far * s - e[k] - (e[k + 3] - e[k]) * t, y + dy * far * s - e[k + 1] - (e[k + 4] - e[k + 1]) * t, z + dz * far * s - e[k + 2] - (e[k + 5] - e[k + 2]) * t];
    const r = BODY[i].r + grow;
    const l = cx * cx + cy * cy + cz * cz;
    if (l > r * r) continue;
    const at = Math.max(0, s * far - Math.sqrt(r * r - l));
    if (!best || at < best.t) best = { part: i, t: at };
  }
  return best;
}
