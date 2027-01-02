import type { Lane } from './area.ts';
import { box, type Box } from './shape.ts';

/**
 * Every flying car of the city, as data and as a clock: where each one is at any moment follows from the time alone. So the picture
 * and the rules agree without telling each other, and a car that has landed is as solid as it looks. The models are in public/props,
 * and src/render/traffic.ts draws them.
 */
export const FLYERS = ['swan', 'hailer', 'wedge', 'barge', 'mule', 'tram'] as const;
export type FlyerId = (typeof FLYERS)[number];

type V3 = readonly [x: number, y: number, z: number];
/** One kind of car, in meters. Its front looks to +z, and y = 0 is the ground when it stands on its legs. */
export interface FlyerKind {
  /** Half as wide, how high, and from where to where: the body and the cabin on it. */
  body: readonly [half: number, high: number, back: number, front: number];
  cabin: readonly [half: number, high: number, back: number, front: number];
  /** Where its legs are, on both sides. */
  legs: readonly (readonly [x: number, z: number])[];
  /** Lamps on both sides, and the beacon under it. */
  head: V3;
  tail: V3;
  beacon: V3;
  coats: readonly number[];
}

/** Paints, as light: the city has little color of its own, so most of them are quiet and a few are not. */
export const COATS: readonly V3[] = [
  [0.012, 0.012, 0.014], [0.045, 0.047, 0.052], [0.15, 0.155, 0.165], [0.36, 0.37, 0.38], [0.56, 0.55, 0.52], [0.50, 0.43, 0.30], [0.014, 0.028, 0.085], [0.014, 0.060, 0.036],
  [0.130, 0.011, 0.014], [0.105, 0.050, 0.024], [0.030, 0.170, 0.170], [0.560, 0.150, 0.018], [0.430, 0.018, 0.016], [0.620, 0.360, 0.025], [0.150, 0.290, 0.420], [0.100, 0.115, 0.050],
];
const [BLACK, COAL, GRAY, SILVER, WHITE, CREAM, NAVY, BOTTLE, WINE, BROWN, TEAL, ORANGE, RED, YELLOW, SKY, OLIVE] = COATS.keys();

export const KINDS_OF_FLYER: Record<FlyerId, FlyerKind> = {
  swan: { body: [0.96, 0.95, -2.5, 2.45], cabin: [0.72, 1.42, -1.7, 0.75], legs: [[0.46, 0.86], [0.46, -0.86]], head: [0.40, 0.47, 2.42], tail: [0.37, 0.57, -2.48], beacon: [0, 0.10, -0.12], coats: [BLACK, COAL, COAL, GRAY, GRAY, SILVER, SILVER, WHITE, CREAM, CREAM, NAVY, NAVY, BOTTLE, BOTTLE, WINE, BROWN, BROWN, TEAL, SKY, RED, OLIVE] },
  hailer: { body: [0.94, 1.02, -2.33, 2.37], cabin: [0.74, 1.7, -1.75, 0.8], legs: [[0.46, 0.86], [0.46, -0.86]], head: [0.43, 0.60, 2.32], tail: [0.61, 0.66, -2.27], beacon: [0, 0.10, -0.12], coats: [YELLOW, YELLOW, YELLOW, BOTTLE, BOTTLE, BLACK, ORANGE, WINE] },
  wedge: { body: [0.97, 0.9, -2.15, 2.28], cabin: [0.66, 1.17, -1.0, 0.65], legs: [[0.44, 0.74], [0.44, -0.62]], head: [0.515, 0.374, 2.24], tail: [0.40, 0.60, -2.18], beacon: [0, 0.10, -0.12], coats: [BLACK, BLACK, BLACK, COAL, SILVER, WHITE, WHITE, RED, RED, RED, ORANGE, YELLOW, TEAL, SKY, NAVY, WINE] },
  barge: { body: [1.02, 0.98, -3.3, 3.2], cabin: [0.79, 1.48, -1.95, 1.0], legs: [[0.50, 1.44], [0.50, -0.78]], head: [0.51, 0.64, 3.16], tail: [0.66, 0.66, -3.25], beacon: [0, 0.09, -0.12], coats: [BLACK, BLACK, BLACK, BLACK, COAL, NAVY, WINE, WHITE, SILVER, BOTTLE] },
  mule: { body: [1.06, 2.8, -3.38, 1.5], cabin: [0.99, 2.15, 1.5, 3.32], legs: [[0.52, 1.62], [0.52, -2.95]], head: [0.72, 0.87, 3.28], tail: [0.77, 0.65, -3.4], beacon: [0, 0.50, -0.5], coats: [NAVY, NAVY, WINE, WINE, BROWN, OLIVE, GRAY, WHITE, TEAL, ORANGE, BOTTLE, CREAM] },
  tram: { body: [1.3, 2.85, -5.34, 5.34], cabin: [0.7, 3.0, -3.7, 3.7], legs: [[0.70, 2.10], [0.70, -2.20]], head: [0.76, 0.87, 5.32], tail: [0.90, 0.93, -5.32], beacon: [0, 0.28, -0.12], coats: [BOTTLE, BOTTLE, NAVY, WINE, TEAL] },
};

/** One that has landed for good. */
export interface Landed { kind: FlyerId; coat: number; at: V3; turn: number; /** How much of its lamps are on. */ lit: number }
/** One that follows a lane from end to end, and begins again. */
export interface Ride { kind: FlyerId; coat: number; lane: Lane; /** Where along it, 0 to 1. */ at: number; aside: number; above: number; sway: number }
/** One that comes along a street, stops, sets itself down for a while, and goes on. */
export interface Stop {
  kind: FlyerId; coat: number;
  /** Where it stands, and where it looks. */
  at: V3; turn: number;
  /** How far to its left it hovers before it slides over to its place, and less than nothing is to its right. Street lamps hang over the curb. */
  aside: number;
  /** How high it flies, and how far to the left of its place. */
  up: number; lane: number;
  /** Whether it comes straight down, as on a roof, or glides. */
  steep: boolean;
  /** How far it comes and how far it goes, in meters, and how fast. */
  from: number; to: number; speed: number;
  /** Seconds it stands, and where in its round it begins. */
  wait: number; phase: number;
  /** How far from the middle of the map it is gone, along its way. Behind it stand other houses. */
  ends?: number;
}

export interface Pose {
  x: number; y: number; z: number;
  yaw: number; pitch: number; roll: number;
  /** How far its legs are out, and how bright its lamps and turbines are, 0 to 1. */
  legs: number; lit: number;
  /** How far over the place where it lands. */
  up: number;
  /** How large it is: at the ends of its way it grows in and shrinks away. */
  size: number;
}
/** Over how many meters it does. */
const GROWS = 70;
const sizeAt = (along: number, ends: number): number => Math.max(0, Math.min(1, (ends - Math.abs(along)) / GROWS));
export const newPose = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, legs: 0, lit: 1, up: 99, size: 1 });

const ease = (k: number): number => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
const pick = <T>(list: readonly T[], k: number): T => list[Math.min(list.length - 1, Math.floor(k * list.length))];

/** Who flies where, out of a hundred: families and cabs most of all, buses only where the streets are wide. */
const SHARE: readonly (readonly [kind: FlyerId, share: number])[] = [['swan', 36], ['hailer', 27], ['wedge', 14], ['mule', 13], ['barge', 6], ['tram', 4]];
export function someFlyer(k: number, without: readonly FlyerId[] = []): FlyerId {
  const list = SHARE.filter(([kind]) => !without.includes(kind));
  let left = k * list.reduce((n, [, share]) => n + share, 0);
  for (const [kind, share] of list) if ((left -= share) < 0) return kind;
  return 'swan';
}
export const someCoat = (kind: FlyerId, k: number): number => pick(KINDS_OF_FLYER[kind].coats, k);

/** All cars of a lane keep their distance, since they are equally fast. */
export function ridesOf(lanes: readonly Lane[]): Ride[] {
  return lanes.flatMap((lane, l) => Array.from({ length: lane.cars }, (_, i): Ride => {
    const k = (n: number): number => { const v = Math.sin((l * 31 + i * 7 + n) * 78.233) * 43758.5453; return v - Math.floor(v); };
    const kind = someFlyer(k(1));
    return { kind, coat: someCoat(kind, k(2)), lane, at: (i + k(3) * 0.6) / lane.cars, aside: (k(4) - 0.5) * 1.5, above: (k(5) - 0.5) * 1.6, sway: k(6) * 50 };
  }));
}

export function rideAt({ lane, at, aside, above, sway }: Ride, time: number, out: Pose): Pose {
  const t = (((at + (time * lane.speed) / lane.long) % 1) + 1) % 1;
  const s = (t - 0.5) * lane.long;
  const yaw = (lane.way * Math.PI) / 180;
  const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
  // Nobody flies as straight as a rail.
  const a = time * 0.4 + sway;
  const off = aside + Math.sin(a * 0.7) * 0.35;
  out.x = lane.at[0] + dx * s + dz * off;
  out.y = lane.at[1] + above + Math.sin(a) * 0.25;
  out.z = lane.at[2] + dz * s - dx * off;
  out.yaw = yaw + Math.cos(a * 0.7) * 0.012;
  out.pitch = 0.035 - Math.cos(a) * 0.008;
  out.roll = Math.sin(a * 0.7 + 0.5) * 0.02;
  out.legs = 0;
  out.lit = 1;
  out.size = lane.open ? 1 : sizeAt(s, lane.ends ?? lane.long / 2);
  return out;
}

/** Where it is but for a meter or two, for asking whether anybody sees it. */
export function roughly({ lane, at }: Ride, time: number, out: { x: number; y: number; z: number }): void {
  const t = (((at + (time * lane.speed) / lane.long) % 1) + 1) % 1, s = (t - 0.5) * lane.long, yaw = (lane.way * Math.PI) / 180;
  out.x = lane.at[0] + Math.sin(yaw) * s;
  out.y = lane.at[1];
  out.z = lane.at[2] + Math.cos(yaw) * s;
}

/** Seconds to set down from a hand's height, to slide over, and to brake. */
const [SET, SLIDE, BRAKE] = [1.6, 3, 7];
/** How high it hovers before it sets down. */
const HOVER = 0.75;
/** How long it takes straight down, or up. */
const down = (s: Stop): number => (s.steep ? 3 + (s.up - s.at[1]) / 9 : 0);
/** How long one round of it takes. */
const away = (s: Stop, far: number): number => SET + (s.aside ? SLIDE : 0) + down(s) + BRAKE + Math.max(0, far - (s.speed * BRAKE) / 2) / s.speed;
export const roundOf = (s: Stop): number => away(s, s.from) + s.wait + away(s, s.to);

export function stopAt(s: Stop, time: number, out: Pose): Pose {
  const coming = away(s, s.from), round = coming + s.wait + away(s, s.to);
  const t = (((time + s.phase * round) % round) + round) % round;
  // Seconds until it stands, or since it stood. Going is coming backward.
  const goes = t > coming + s.wait / 2;
  let q = goes ? t - coming - s.wait : coming - t;
  const yaw = (s.turn * Math.PI) / 180;
  const way = goes ? 1 : -1;
  let [ahead, side, up, pitch, roll] = [0, 0, 0, 0, 0];
  out.legs = 1;
  out.lit = 1;
  if (q <= 0) out.lit = Math.max(0.06, 1 + q / 2.5);
  else {
    up = HOVER * ease(q / SET);
    q -= SET;
    if (s.aside && q > 0) {
      side = s.aside * ease(q / SLIDE);
      roll = -Math.sign(s.aside) * way * 0.06 * Math.sin(Math.min(1, q / SLIDE) * Math.PI);
      q -= SLIDE;
    }
    const high = s.up - s.at[1] - HOVER;
    if (q > 0) out.legs = 1 - ease((q - 1) / 2);
    if (s.steep && q > 0) {
      up += high * ease(q / down(s));
      q -= down(s);
    }
    if (q > 0) {
      const b = Math.min(1, q / BRAKE);
      if (!s.steep) up += high * ease(b);
      side += (s.lane - s.aside) * ease(b);
      ahead = s.speed * BRAKE * 0.5 * b * b + Math.max(0, q - BRAKE) * s.speed;
      // It leans back to brake, and forward to go.
      pitch = way * 0.13 * Math.sin(b * Math.PI) + 0.035 * b;
    }
  }
  const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
  out.x = s.at[0] + dx * ahead * way + dz * side;
  out.y = s.at[1] + up + (up > 0.1 ? Math.sin(time * 1.3 + s.phase * 40) * 0.04 : 0);
  out.z = s.at[2] + dz * ahead * way - dx * side;
  out.up = up;
  out.yaw = yaw;
  out.pitch = pitch;
  out.roll = roll;
  out.size = s.ends ? sizeAt(Math.abs(s.turn) === 90 ? out.x : out.z, s.ends) : 1;
  return out;
}

/** What is solid of one that stands. Boxes only turn by quarters. */
export function landedBoxes(kind: FlyerId, [x, y, z]: V3, turn: number): Box[] {
  const { body, cabin } = KINDS_OF_FLYER[kind];
  const a = (Math.round(turn / 90) * Math.PI) / 2;
  const [c, s] = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
  const one = ([half, high, back, front]: FlyerKind['body']): Box => {
    const [ax, az, bx, bz] = [x - half * c + back * s, z + half * s + back * c, x + half * c + front * s, z - half * s + front * c];
    return box(Math.min(ax, bx), y, Math.min(az, bz), Math.max(ax, bx), y + high, Math.max(az, bz), 'metal', { hidden: true, clear: high < 1.6 });
  };
  return [one(body), one(cabin)];
}

const pose = newPose();
/** Cars that come and go, where they stand right now within `far` meters of somebody. Whoever is in the way when one sets down isn't walled in. */
export function standing(stops: readonly Stop[], time: number, x: number, y: number, z: number, far: number): Box[] {
  const out: Box[] = [];
  for (const s of stops) {
    if (Math.abs(s.at[0] - x) > far || Math.abs(s.at[2] - z) > far || Math.abs(s.at[1] - y) > far) continue;
    stopAt(s, time, pose);
    if (pose.y - s.at[1] > 0.05) continue;
    const boxes = landedBoxes(s.kind, s.at, s.turn);
    if (boxes.some((b) => x > b.x0 - 0.35 && x < b.x1 + 0.35 && z > b.z0 - 0.35 && z < b.z1 + 0.35 && y < b.y1 - 0.05 && y + 1.75 > b.y0)) continue;
    out.push(...boxes);
  }
  return out;
}
