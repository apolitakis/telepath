import { Quaternion, Vector3, type Bone } from 'three';
import type { Player } from '../sim/player.ts';
import { B, JOINTS } from './figures.ts';

/** You in the air, as somebody close behind sees you. Everything follows from how you move, so nothing is ever played twice. */

type Pose = Record<'armR' | 'armL' | 'foreR' | 'foreL' | 'thighR' | 'thighL' | 'shinR' | 'shinL' | 'footR' | 'footL' | 'spine' | 'chest' | 'head', readonly [x: number, y: number, z: number]>;
type Part = keyof Pose;
/** Where a figure's bones meet while it rests. */
type Joints = Record<keyof typeof JOINTS, readonly [number, number, number]>;

/** Angles from standing with the arms down. Ahead is +x for a limb, and the right side's outward is +z. */
const HANG: Pose = {
  armR: [0.1, 0, 0.5], armL: [0.16, 0, -0.56], foreR: [0.42, 0, 0.1], foreL: [0.5, 0, -0.1],
  thighR: [0.5, 0, 0.05], thighL: [0.06, 0, -0.05], shinR: [-1.05, 0, 0], shinL: [-0.3, 0, 0], footR: [-0.6, 0, 0], footL: [-0.75, 0, 0],
  spine: [0.03, 0, 0], chest: [0.06, 0, 0], head: [-0.08, 0, 0],
};
/** At a walking pace through the air: leaning in, one knee still up. */
const GLIDE: Pose = {
  armR: [-0.34, 0, 0.52], armL: [-0.28, 0, -0.58], foreR: [0.3, 0, 0], foreL: [0.36, 0, 0],
  thighR: [0.34, 0, 0.04], thighL: [-0.12, 0, -0.05], shinR: [-0.78, 0, 0], shinL: [-0.3, 0, 0], footR: [-0.8, 0, 0], footL: [-0.85, 0, 0],
  spine: [0.1, 0, 0], chest: [0.12, 0, 0], head: [0.3, 0, 0],
};
/** How you fly: flat like a plane, and the arms are its wings, swept back. */
const WING: Pose = {
  armR: [-0.3, 0, 0.82], armL: [-0.3, 0, -0.82], foreR: [0.12, 0, 0], foreL: [0.12, 0, 0],
  thighR: [-0.05, 0, 0.05], thighL: [-0.13, 0, -0.05], shinR: [-0.12, 0, 0], shinL: [-0.24, 0, 0], footR: [-1.0, 0, 0], footL: [-1.0, 0, 0],
  spine: [0.12, 0, 0], chest: [0.16, 0, 0], head: [0.72, 0, 0],
};
/** With a boost: everything tucked in, one long line. */
const DART: Pose = {
  armR: [-0.24, 0, 0.14], armL: [-0.24, 0, -0.14], foreR: [0.06, 0, 0], foreL: [0.06, 0, 0],
  thighR: [-0.08, 0, 0.0], thighL: [-0.1, 0, 0.0], shinR: [-0.06, 0, 0], shinL: [-0.1, 0, 0], footR: [-1.05, 0, 0], footL: [-1.05, 0, 0],
  spine: [0.12, 0, 0], chest: [0.16, 0, 0], head: [0.72, 0, 0],
};
/** Stopping: the legs come through and the hands push against the air. */
const BRAKE: Pose = {
  armR: [1.05, 0, 0.55], armL: [1.0, 0, -0.6], foreR: [0.5, 0, 0], foreL: [0.55, 0, 0],
  thighR: [0.85, 0, 0.1], thighL: [0.42, 0, -0.1], shinR: [-1.0, 0, 0], shinL: [-0.7, 0, 0], footR: [-0.25, 0, 0], footL: [-0.3, 0, 0],
  spine: [-0.12, 0, 0], chest: [-0.1, 0, 0], head: [0.05, 0, 0],
};
/** Nothing holds you anymore. */
const FALL: Pose = {
  armR: [0.5, 0, 1.75], armL: [0.3, 0, -1.9], foreR: [0.7, 0, 0.3], foreL: [0.8, 0, -0.3],
  thighR: [0.75, 0, 0.18], thighL: [0.1, 0, -0.2], shinR: [-1.1, 0, 0], shinL: [-0.9, 0, 0], footR: [-0.4, 0, 0], footL: [-0.5, 0, 0],
  spine: [-0.14, 0, 0], chest: [-0.16, 0, 0], head: [-0.25, 0, 0],
};
/** Back on the ground, deep in the knees. */
const LAND: Pose = {
  armR: [-0.2, 0, 0.75], armL: [0.55, 0, -0.35], foreR: [0.35, 0, 0], foreL: [0.6, 0, 0],
  thighR: [1.35, 0, 0.14], thighL: [0.7, 0, -0.14], shinR: [-1.75, 0, 0], shinL: [-1.9, 0, 0], footR: [0.4, 0, 0], footL: [0.1, 0, 0],
  spine: [-0.3, 0, 0], chest: [-0.24, 0, 0], head: [0.4, 0, 0],
};
/** Off the ground by your own legs: one knee still comes up, and the arms have swung. */
const JUMP: Pose = {
  armR: [0.75, 0, 0.3], armL: [-0.45, 0, -0.35], foreR: [0.8, 0, 0], foreL: [0.5, 0, 0],
  thighR: [-0.28, 0, 0.03], thighL: [0.95, 0, -0.06], shinR: [-0.35, 0, 0], shinL: [-1.35, 0, 0], footR: [-0.75, 0, 0], footL: [-0.4, 0, 0],
  spine: [-0.06, 0, 0], chest: [-0.06, 0, 0], head: [0.06, 0, 0],
};
/** A leap that no legs could do: the body long, the arms left behind, and the chin up. */
const LEAP: Pose = {
  armR: [-0.5, 0, 0.42], armL: [-0.42, 0, -0.48], foreR: [0.22, 0, 0], foreL: [0.25, 0, 0],
  thighR: [-0.2, 0, 0.03], thighL: [0.7, 0, -0.05], shinR: [-0.16, 0, 0], shinL: [-1.15, 0, 0], footR: [-1.0, 0, 0], footL: [-0.7, 0, 0],
  spine: [0.08, 0, 0], chest: [0.1, 0, 0], head: [0.25, 0, 0],
};
/** Coming down and looking for the ground. */
const SETTLE: Pose = {
  armR: [0.25, 0, 0.85], armL: [0.1, 0, -0.95], foreR: [0.55, 0, 0.1], foreL: [0.6, 0, -0.1],
  thighR: [0.5, 0, 0.07], thighL: [0.2, 0, -0.08], shinR: [-0.7, 0, 0], shinL: [-0.5, 0, 0], footR: [-0.25, 0, 0], footL: [-0.35, 0, 0],
  spine: [-0.1, 0, 0], chest: [-0.1, 0, 0], head: [-0.16, 0, 0],
};
/** Throwing yourself at the ground: knees up, and a fist over the head that will be first. */
const PLUNGE: Pose = {
  armR: [2.5, 0, 0.35], armL: [-0.55, 0, -0.9], foreR: [0.75, 0, 0], foreL: [0.5, 0, 0],
  thighR: [1.5, 0, 0.12], thighL: [0.75, 0, -0.14], shinR: [-1.9, 0, 0], shinL: [-1.7, 0, 0], footR: [-0.3, 0, 0], footL: [-0.7, 0, 0],
  spine: [-0.22, 0, 0], chest: [-0.25, 0, 0], head: [0.05, 0, 0],
};
/** A lunge at somebody: one line from the heel to the fist. */
const LUNGE: Pose = {
  armR: [1.3, 0, 0.1], armL: [-0.6, 0, -0.5], foreR: [0.3, 0, 0], foreL: [0.9, 0, 0],
  thighR: [-0.45, 0, 0.03], thighL: [1.15, 0, -0.06], shinR: [-0.3, 0, 0], shinL: [-1.5, 0, 0], footR: [-0.9, 0, 0], footL: [-0.5, 0, 0],
  spine: [-0.15, 0, 0], chest: [-0.12, 0, 0], head: [0.35, 0, 0],
};
/** Up a wall, one foot against it and the other hanging, and then the other way around. */
const UPON: Pose = {
  armR: [2.6, 0, 0.2], armL: [2.6, 0, -0.2], foreR: [0.3, 0, 0], foreL: [0.3, 0, 0],
  thighR: [1.35, 0, 0.16], thighL: [0.1, 0, -0.06], shinR: [-1.75, 0, 0], shinL: [-0.35, 0, 0], footR: [0.25, 0, 0], footL: [-0.5, 0, 0],
  spine: [-0.1, 0, 0], chest: [-0.05, 0, 0], head: [0.15, 0, 0],
};
const STAND: Pose = {
  armR: [0.02, 0, 0.1], armL: [0.02, 0, -0.1], foreR: [0.2, 0, 0], foreL: [0.2, 0, 0],
  thighR: [0, 0, 0], thighL: [0, 0, 0], shinR: [0, 0, 0], shinL: [0, 0, 0], footR: [0, 0, 0], footL: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0],
};
const BONE: Record<Part, number> = { armR: B.armR, armL: B.armL, foreR: B.foreR, foreL: B.foreL, thighR: B.thighR, thighL: B.thighL, shinR: B.shinR, shinL: B.shinL, footR: B.footR, footL: B.footL, spine: B.spine, chest: B.chest, head: B.head };
const PARTS = Object.keys(BONE) as Part[];

const UP = new Vector3(0, 1, 0);
const ease = (from: number, to: number, rate: number, dt: number): number => from + (to - from) * (1 - Math.exp(-rate * dt));
const clamp = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** The middle of the body, around which it turns. */
const WAIST = 1;

export class Flier {
  /** Where the figure stands and how it is turned, for the group that holds it. */
  readonly place = new Vector3();
  readonly turn = new Quaternion();
  /** How fast you go, eased, in meters a second, and which way. */
  readonly way = new Vector3();
  /** The ground under your feet, how long the last frame was, and whether it was the first one in the air. For the coat. */
  floor = -1e3;
  passed = 0;
  began = true;
  private readonly axis = new Vector3(0, 1, 0);
  private readonly angles = Object.fromEntries(PARTS.map((p) => [p, [...STAND[p]]])) as Record<Part, number[]>;
  private yaw = 0;
  private boost = 0;
  private before = new Vector3();
  private brake = 0;
  private knees = 0;
  private sunk = 0;
  private seconds = 0;
  private fresh = true;

  /** Starts from standing, the next time you take off. */
  rest(): void {
    this.fresh = true;
  }

  /** `at` is where the feet are in this frame and how far you lean into a turn, `yaw` and `pitch` where the eyes point. */
  update(p: Player, at: { x: number; y: number; z: number; bank: number; hard?: number }, yaw: number, pitch: number, dt: number): void {
    const { way, axis, before } = this;
    this.seconds += dt;
    this.passed = dt;
    this.began = this.fresh;
    this.floor = p.grounded ? at.y + 0.02 : -1e3;
    if (this.fresh) {
      this.fresh = false;
      way.set(p.vx, p.vy, p.vz);
      before.copy(way);
      axis.copy(UP);
      this.yaw = yaw;
      this.boost = this.brake = this.knees = this.sunk = 0;
      for (const part of PARTS) this.angles[part] = [...STAND[part]];
    }
    const k = 1 - Math.exp(-9 * dt);
    way.x += (p.vx - way.x) * k;
    way.y += (p.vy - way.y) * k;
    way.z += (p.vz - way.z) * k;
    const speed = way.length();
    const turned = yaw - this.yaw - Math.PI * 2 * Math.round((yaw - this.yaw) / (Math.PI * 2));
    this.yaw += turned * (1 - Math.exp(-(8 + 10 * smooth(5, 14, speed)) * dt));

    // The body lies along the way it goes, as far as that is where you look. Sideways and backward it only leans.
    const flat = Math.cos(pitch);
    const ahead = tmp[0].set(-Math.sin(this.yaw) * flat, Math.sin(pitch), -Math.cos(this.yaw) * flat);
    const dir = tmp[1].copy(way).divideScalar(Math.max(speed, 0.01));
    const along = dir.dot(ahead);
    const air = p.grounded ? 0 : 1;
    // Whoever only jumps stays upright, and leans into where it goes.
    this.flew = p.flying || (this.flew && !p.grounded && !p.climb);
    const hops = this.flew ? 0 : air;
    let lie = smooth(1.5, 13, speed) * 0.97 * (0.22 + 0.78 * smooth(0, 0.8, along)) * air;
    if (dir.y < 0 && along < 0.5) lie *= 0.25;
    const strikes = hops * (p.dash > 2 ? 1 : 0);
    if (hops) lie = p.climb ? 0 : strikes ? 0.5 : 0.1 * smooth(2, 9, Math.hypot(way.x, way.z));
    // The nose goes first into a turn, and the way you go comes after it.
    const leads = yaw - at.bank * 0.24;
    const nose = tmp[3].set(-Math.sin(leads) * flat, Math.sin(pitch), -Math.cos(leads) * flat);
    nose.lerp(dir, 1 - 0.85 * smooth(0.3, 0.75, along)).normalize();
    const want = tmp[2].copy(UP).lerp(nose, lie).addScaledVector(ahead, 0.02).normalize();
    axis.lerp(want, 1 - Math.exp(-(6.5 + 8 * smooth(5, 14, speed)) * dt)).normalize();

    const pull = tmp[3].copy(way).sub(before).divideScalar(Math.max(dt, 1e-3));
    before.copy(way);
    const right = tmp[4].set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.boost = ease(this.boost, p.running ? 1 : 0, 6, dt);
    this.brake = ease(this.brake, air * smooth(7, 26, -pull.dot(dir)) * smooth(3, 9, speed), 7, dt);
    this.sunk = ease(this.sunk, !p.flying && !p.grounded && !p.climb ? (hops ? (p.drop ? 0 : smooth(13, 22, -p.vy)) : 1) : 0, 5, dt);
    this.knees = p.grounded ? ease(this.knees, 0, 4.2, dt) : (at.hard ?? 1);

    this.turn.setFromUnitVectors(UP, axis).multiply(q1.setFromAxisAngle(UP, this.yaw));
    // Into a turn like a plane: the inner shoulder goes down. Around the way you go, and while you hang around where you face.
    const around = tmp[2].set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).lerp(axis, smooth(0.3, 0.8, lie)).normalize();
    this.turn.premultiply(q1.setFromAxisAngle(around, at.bank * air));
    // A body that hangs is never quite still.
    const still = (1 - smooth(1, 8, speed)) * (air - hops);
    const t = this.seconds;
    this.place.set(at.x + Math.sin(t * 0.7) * 0.05 * still, at.y + Math.sin(t * 1.35) * 0.06 * still - this.knees * (1 - air) * 0.36, at.z);
    this.place.y += WAIST;
    this.place.sub(tmp[5].set(0, WAIST, 0).applyQuaternion(this.turn));

    // A mix of what it does: each pose counts as far as it's true.
    const level = smooth(0.4, 0.85, lie);
    const dart = level * this.boost;
    const wing = level - dart;
    const glide = smooth(0.06, 0.4, lie) * (1 - level);
    const list: [Pose, number][] = p.grounded ? [[LAND, this.knees], [STAND, 1 - this.knees]]
      : hops ? this.hop(p, strikes)
      : [[DART, dart], [WING, wing], [GLIDE, glide], [HANG, Math.max(0, 1 - level - glide)]];
    const shake = Math.sin(t * 23) * (0.006 * wing + 0.016 * dart);
    // Rudders: the wing inside the turn drops, and the legs swing out.
    const steers = clamp(at.bank, -1, 1) * level;
    for (const part of PARTS) for (const i of [0, 1, 2]) {
      let sum = 0;
      for (const [pose, much] of list) sum += pose[part][i] * much;
      if (air) {
        sum += (BRAKE[part][i] - sum) * this.brake;
        sum += (FALL[part][i] - sum) * this.sunk;
      }
      // Limbs come after the body, legs later than arms.
      this.angles[part][i] = ease(this.angles[part][i], sum, part.startsWith('thigh') || part.startsWith('shin') ? 6.5 : 9, dt);
    }
    const { angles } = this;
    this.sway = {
      armR: Math.sin(t * 1.3) * 0.07 * still + shake + steers * 0.2, armL: Math.sin(t * 1.3 + 0.9) * 0.07 * still - shake - steers * 0.2,
      thighR: Math.sin(t * 1.1 + 2) * 0.09 * still + shake - steers * 0.1, thighL: Math.sin(t * 1.1 + 3.4) * 0.09 * still - shake + steers * 0.1,
      shinR: Math.sin(t * 1.1 + 1.2) * 0.12 * still, shinL: Math.sin(t * 1.1 + 2.6) * 0.12 * still,
    };
    if (this.sunk > 0.05) for (const [i, part] of (['armR', 'armL', 'thighR', 'thighL'] as const).entries()) this.sway[part] = (this.sway[part] ?? 0) + Math.sin(t * (7 + i) + i * 2) * 0.28 * this.sunk;
    // The head turns to where you look, as far as a neck goes.
    const up = clamp(Math.asin(clamp(ahead.y, -1, 1)) - Math.asin(clamp(-tmp[2].copy(UP).applyQuaternion(this.turn).cross(right).y, -1, 1)), -0.5, 0.5);
    this.sway.head = lie < 0.3 ? up * 0.5 : 0;
    this.glance = clamp(turned * 0.8, -0.8, 0.8) + angles.head[1];
  }

  private flew = false;
  /** What a jump looks like, from how fast it goes up or down. */
  private hop(p: Player, strikes: number): [Pose, number][] {
    if (p.climb) {
      const k = smooth(0.3, 0.6, p.climb.t);
      return [[UPON, 1 - k], [PLUNGE, 0], [SETTLE, k * 0.4], [STAND, k * 0.6]];
    }
    if (p.drop) return [[PLUNGE, 1]];
    if (strikes) return [[LUNGE, 1]];
    const [up, leap] = [smooth(-3, 3, p.vy), smooth(7.5, 13, p.vy)];
    return [[LEAP, leap], [JUMP, up - leap * up], [SETTLE, (1 - up) * (1 - leap)]];
  }

  private sway: Partial<Record<Part, number>> = {};
  private glance = 0;

  /** Puts the figure's bones where the pose wants them. */
  bend(bones: readonly Bone[], joints: Joints): void {
    bones[B.hips].position.set(...joints.hips);
    bones[B.hips].rotation.set(0, 0, 0);
    for (const part of PARTS) {
      const [x, y, z] = this.angles[part];
      bones[BONE[part]].rotation.set(x + (this.sway[part] ?? 0), part === 'head' ? this.glance : y, z);
    }
    // A figure rests with its arms a little out, and the poses count from arms that hang.
    const { shoulder, elbow, wrist } = joints;
    for (const [side, upper, lower] of [[1, B.armR, B.foreR], [-1, B.armL, B.foreL]] as const) {
      q1.setFromUnitVectors(tmp[0].set(side * (elbow[0] - shoulder[0]), elbow[1] - shoulder[1], elbow[2] - shoulder[2]).normalize(), DOWN);
      q2.setFromUnitVectors(tmp[0].set(side * (wrist[0] - elbow[0]), wrist[1] - elbow[1], wrist[2] - elbow[2]).normalize(), DOWN);
      bones[upper].quaternion.multiply(q1);
      bones[lower].quaternion.premultiply(q1.invert()).multiply(q2);
    }
  }
}
const tmp = Array.from({ length: 6 }, () => new Vector3());
const [q1, q2] = [new Quaternion(), new Quaternion()];
const DOWN = new Vector3(0, -1, 0);
