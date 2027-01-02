import { BUSY, GATE, gateX, RUNWAY, TAXI } from './airport.ts';
import { SEA } from './models.ts';
import type { V3 } from './kit.ts';

/** Where the planes and the ships are at any second. They follow their round whether somebody looks or not. */
export interface Pose { x: number; y: number; z: number; /** Turned to the left, its nose up, and leaning to the right, in radians. */ yaw: number; pitch: number; roll: number }

/** A smooth line through points, by meters along it. */
class Line {
  private readonly p: V3[] = [];
  private readonly far: number[] = [0];
  constructor(points: readonly V3[], closed = false, round = 0) {
    if (round) { this.turnings(points, round); return; }
    const n = points.length, at = (k: number): V3 => (closed ? points[((k % n) + n) % n] : points[Math.max(0, Math.min(n - 1, k))]);
    for (let k = 0; k < (closed ? n : n - 1); k++) for (let s = 0; s < 16; s++) this.p.push(mix(at(k - 1), at(k), at(k + 1), at(k + 2), s / 16));
    this.p.push(closed ? points[0] : points[n - 1]);
    this.measure();
  }
  /** Straight roads, with a bend of so many meters wherever two meet. */
  private turnings(points: readonly V3[], round: number): void {
    const toward = (a: V3, b: V3, d: number): V3 => { const t = d / Math.hypot(b[0] - a[0], b[2] - a[2]); return [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t]; };
    const long = (a: V3, b: V3): number => Math.hypot(b[0] - a[0], b[2] - a[2]);
    points.forEach((o, k) => {
      const [a, b] = [points[k - 1], points[k + 1]];
      if (!a || !b) { this.p.push(o); return; }
      const [q, r] = [toward(o, a, Math.min(round, long(o, a) / 2)), toward(o, b, Math.min(round, long(o, b) / 2))];
      for (let n = 0; n <= 20; n++) { const t = n / 20, [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t]; this.p.push([q[0] * u + o[0] * v + r[0] * w, 0, q[2] * u + o[2] * v + r[2] * w]); }
    });
    this.measure();
  }
  private measure(): void {
    for (let k = 1; k < this.p.length; k++) this.far.push(this.far[k - 1] + Math.hypot(...[0, 1, 2].map((q) => this.p[k][q] - this.p[k - 1][q])));
  }
  get long(): number { return this.far[this.far.length - 1]; }
  at(d: number): V3 {
    const u = Math.max(0, Math.min(this.long, d));
    let [lo, hi] = [0, this.p.length - 1];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.far[m] <= u) lo = m; else hi = m; }
    const t = (u - this.far[lo]) / (this.far[hi] - this.far[lo] || 1), [a, b] = [this.p[lo], this.p[hi]];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  /** Where something is that looks along the line, and leans into its bends by `lean`. */
  pose(d: number, lean = 0, step = 6): Pose {
    const [a, o, b] = [this.at(d - step), this.at(d), this.at(d + step)], yaw = Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]));
    const before = this.at(d - step * 8), after = this.at(d + step * 8);
    let bend = Math.atan2(-(after[0] - o[0]), -(after[2] - o[2])) - Math.atan2(-(o[0] - before[0]), -(o[2] - before[2]));
    bend = Math.atan2(Math.sin(bend), Math.cos(bend));
    return { x: o[0], y: o[1], z: o[2], yaw, pitch: Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]) || 1), roll: -bend * lean };
  }
}
function mix(a: V3, b: V3, c: V3, d: V3, t: number): V3 {
  return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)) as unknown as V3;
}

const { z: RZ, x0, x1 } = RUNWAY;
/** In over the harbor south of Old Battery, a wide turn over the sea in the west, and down onto the runway toward the east. */
const COME: readonly V3[] = [[2600, 420, 6500], [200, 370, 6900], [-2600, 320, 6900], [-5200, 250, 6400], [-7000, 190, 5400], [-7350, 140, 4500], [-6900, 102, 3850], [-6100, 66, RZ], [-5400, 31, RZ], [-4860, 7, RZ], [-4600, 0, RZ]];
/** Off to the east, and round over the harbor before the towers. */
const GO: readonly V3[] = [[x0 + 1250, 0, RZ], [x0 + 1500, 14, RZ + 2], [x0 + 1900, 62, RZ + 30], [-2250, 150, 3900], [-1500, 250, 4500], [-600, 350, 5400], [900, 470, 6300], [3400, 640, 6900], [7400, 820, 7200]];
const come = new Line(COME), go = new Line(GO);
const ROUND = 800, EVERY = ROUND / BUSY.length;
const [LAND, ROLL] = [come.long / 78, 27];
const ground = BUSY.map((g) => {
  const x = gateX(g);
  return {
    inward: new Line([[x1 - 260, 0, RZ], [x1 - 12, 0, RZ], [x1 - 12, 0, TAXI.z], [x, 0, TAXI.z], [x, 0, GATE.z]], false, 42),
    back: new Line([[x, 0, GATE.z], [x, 0, TAXI.z], [x + 90, 0, TAXI.z]], false, 42),
    outward: new Line([[x + 90, 0, TAXI.z], [x0 + 12, 0, TAXI.z], [x0 + 12, 0, RZ], [x0 + 110, 0, RZ]], false, 42),
  };
});
/** How many planes come and go. */
export const PLANES = BUSY.length;
/** Where a plane is, or nothing while it is far away behind the smog. */
export function planeAt(n: number, seconds: number): Pose | null {
  let t = (((seconds + n * EVERY) % ROUND) + ROUND) % ROUND;
  const path = ground[n], flat = (p: Pose): Pose => ({ ...p, pitch: 0, roll: 0 });
  if (t < LAND) {
    const d = (t / LAND) * come.long, p = come.pose(d, 1.6, 20), low = Math.max(0, 1 - p.y / 60);
    // It raises its nose just before it touches the ground.
    return { ...p, pitch: p.pitch * 0.55 + 0.035 + 0.05 * low * Math.min(1, p.y / 4 + 0.35) };
  }
  t -= LAND;
  if (t < ROLL) {
    const s = t / ROLL, from = COME[COME.length - 1][0], to = x1 - 260, u = (from + (to - from) * (1.72 * s - 0.72 * s * s));
    return { x: u, y: 0, z: RZ, yaw: -Math.PI / 2, pitch: 0.055 * Math.max(0, 1 - t / 5), roll: 0 };
  }
  t -= ROLL;
  const inward = path.inward.long / 11;
  // Slower and slower up to the gate.
  if (t < inward) { const s = t / inward; return flat(path.inward.pose(path.inward.long * (s < 0.86 ? s * 1.075 : 0.9245 + 0.0755 * (1 - ((1 - s) / 0.14) ** 2)), 0, 9)); }
  t -= inward;
  const [back, out] = [34, path.outward.long / 11], leave = ROUND - LAND - ROLL - inward - back - out - 168;
  if (t < leave) return { x: gateX(BUSY[n]), y: 0, z: GATE.z, yaw: 0, pitch: 0, roll: 0 };
  t -= leave;
  if (t < back) { const s = t / back, e = s * s * (3 - 2 * s), p = path.back.pose(path.back.long * e, 0, 9); return { ...flat(p), yaw: p.yaw + Math.PI }; }
  t -= back;
  if (t < out) return flat(path.outward.pose((t / out) * path.outward.long, 0, 9));
  t -= out + 6;
  const begin = x0 + 110;
  if (t < 0) return { x: begin, y: 0, z: RZ, yaw: -Math.PI / 2, pitch: 0, roll: 0 };
  const run = GO[0][0] - begin, pull = 2.35, until = Math.sqrt((2 * run) / pull);
  if (t < until) return { x: begin + (pull * t * t) / 2, y: 0, z: RZ, yaw: -Math.PI / 2, pitch: 0.13 * Math.max(0, (t - until + 3) / 3), roll: 0 };
  const fast = pull * until, d = (t - until) * (fast + (t - until) * 0.3);
  if (d > go.long) return null;
  const p = go.pose(d, 1.5, 20);
  return { ...p, pitch: p.pitch + 0.06 + 0.07 * Math.max(0, 1 - d / 500) };
}

export type ShipKind = 'ferry' | 'tug' | 'freighter';
/** Boats on their rounds in the harbor, with how many meters they make in a second. */
export const SHIPS: readonly { kind: ShipKind; line: Line; speed: number; from: number }[] = [
  ...[0, 0.5].map((from) => ({ kind: 'ferry' as const, speed: 7, from, line: new Line([[-2000, SEA, 4200], [-1200, SEA, 4560], [-300, SEA, 5000], [900, SEA, 5020], [1900, SEA, 4520], [2560, SEA, 4260], [2100, SEA, 4640], [1000, SEA, 5300], [-500, SEA, 5320], [-1500, SEA, 4760], [-2400, SEA, 4380], [-2500, SEA, 4180]], true) })),
  { kind: 'ferry', speed: 7, from: 0.2, line: new Line([[4300, SEA, 2700], [4560, SEA, 2820], [5000, SEA, 3300], [4300, SEA, 4000], [3400, SEA, 4300], [3000, SEA, 4260], [3500, SEA, 3800], [4000, SEA, 3150]], true) },
  { kind: 'tug', speed: 4, from: 0, line: new Line([[4900, SEA, 1300], [4960, SEA, 1700], [4940, SEA, 2200], [4960, SEA, 2560], [5060, SEA, 2760], [5190, SEA, 2600], [5240, SEA, 2150], [5220, SEA, 1860], [5060, SEA, 1810], [4930, SEA, 1740], [4900, SEA, 1560]], true) },
  { kind: 'tug', speed: 5, from: 0.4, line: new Line([[-2300, SEA, 3500], [-2100, SEA, 4100], [-2500, SEA, 4500], [-3300, SEA, 4400], [-4300, SEA, 4320], [-4300, SEA, 4700], [-2900, SEA, 4760], [-2050, SEA, 4460], [-1990, SEA, 3800]], true) },
  { kind: 'freighter', speed: 5, from: 0.1, line: new Line([[5900, SEA, -5400], [5820, SEA, -2400], [5700, SEA, 200], [5640, SEA, 2000], [5400, SEA, 4200], [3800, SEA, 5900], [600, SEA, 6300], [-2800, SEA, 6200], [-5600, SEA, 5900], [-6900, SEA, 6900], [1500, SEA, 7600], [6900, SEA, 6400], [7100, SEA, 0]], true) },
  { kind: 'freighter', speed: 4.4, from: 0.62, line: new Line([[5900, SEA, -5400], [5820, SEA, -2400], [5700, SEA, 200], [5640, SEA, 2000], [5400, SEA, 4200], [3800, SEA, 5900], [600, SEA, 6300], [-2800, SEA, 6200], [-5600, SEA, 5900], [-6900, SEA, 6900], [1500, SEA, 7600], [6900, SEA, 6400], [7100, SEA, 0]], true) },
];
export function shipAt(n: number, seconds: number): Pose {
  const { line, speed, from, kind } = SHIPS[n], d = (from * line.long + seconds * speed) % line.long, p = line.pose(d, 0, kind === 'freighter' ? 60 : 14), small = kind === 'freighter' ? 0.25 : 1;
  return { ...p, y: p.y + Math.sin(seconds * 0.9 + n) * 0.12 * small, pitch: Math.sin(seconds * 0.7 + n * 2) * 0.012 * small, roll: Math.sin(seconds * 0.55 + n * 3) * 0.03 * small };
}
/** Buoys along the ways into the harbor: red on one side, green on the other. */
export const BUOYS: readonly { x: number; z: number; red: boolean }[] = [
  ...Array.from({ length: 7 }, (_, k) => [-1, 1].map((s) => ({ x: -1100 + k * 480 + s * 30, z: 5160 + s * 120 - Math.abs(k - 3) * 34, red: s > 0 }))).flat(),
  ...Array.from({ length: 5 }, (_, k) => [-1, 1].map((s) => ({ x: 5230 + k * 60, z: 1810 + s * (70 + k * 12), red: s > 0 }))).flat(),
  ...Array.from({ length: 4 }, (_, k) => [-1, 1].map((s) => ({ x: -2380 + s * 60 - k * 40, z: 4060 + k * 210, red: s > 0 }))).flat(),
];
