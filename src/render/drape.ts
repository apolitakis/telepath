import { Matrix4, Quaternion, Vector3, type Bone, type Group, type Object3D } from 'three';
import { PART, PARTS, spot, type Doll } from '../sim/doll.ts';
import { RISE } from '../sim/limp.ts';
import type { Person } from '../sim/people.ts';
import { B, JOINTS } from './figures.ts';

/** Puts a body that fell onto the drawn bones, and leads it back into its own pose when somebody gets up. */

/** What each drawn bone hangs on. The first fourteen are the doll's own parts. */
const ON = [-1, 0, 1, 2, 2, 4, 2, 6, 0, 8, 9, 0, 11, 12];
/** Seconds until a pose is all weight and no will. Short enough not to be seen. */
const BLEND = 0.11;

type Turn = readonly [x: number, y: number, z: number];
/** A pose on the way up: how high the hips are, how far back they are from the feet, and every bone from standing. */
interface Key { hips: readonly [number, number]; turns: Partial<Record<keyof typeof B, Turn>> }
/** From the back: sitting up, one hand behind. */
const SIT: Key = {
  hips: [0.17, 0.1],
  turns: {
    hips: [0.3, 0, 0], spine: [-0.35, 0.1, 0], chest: [-0.35, 0.15, 0], head: [-0.25, 0, 0], armR: [-0.95, 0, 0.35], foreR: [0.15, 0, 0], armL: [0.75, 0, -0.1], foreL: [0.7, 0, 0],
    thighR: [2, 0, 0.1], shinR: [-1.95, 0, 0], footR: [-0.3, 0, 0], thighL: [1.95, 0, -0.25], shinL: [-2.25, 0, 0], footL: [-0.1, 0, 0],
  },
};
/** From the belly: both hands on the ground, and the hips on their way up. */
const PUSH: Key = {
  hips: [0.48, 0.2],
  turns: {
    hips: [-1.5, 0, 0], spine: [0.05, 0, 0], chest: [0.05, 0, 0], head: [0.5, 0, 0], armR: [1.5, 0, 0.15], foreR: [0.1, 0, 0], armL: [1.4, 0, -0.15], foreL: [0.15, 0, 0],
    thighR: [1.6, 0, 0.05], shinR: [-1.6, 0, 0], footR: [-0.7, 0, 0], thighL: [1.45, 0, -0.05], shinL: [-1.5, 0, 0], footL: [-0.7, 0, 0],
  },
};
/** The right foot comes through under them. */
const STEP: Key = {
  hips: [0.52, 0.14],
  turns: {
    hips: [-1, 0, 0], spine: [-0.1, 0, 0], chest: [-0.1, 0, 0], head: [0.4, 0, 0], armR: [1.2, 0, 0.1], foreR: [0.3, 0, 0], armL: [1.25, 0, -0.1], foreL: [0.2, 0, 0],
    thighR: [2, 0, 0.1], shinR: [-2.35, 0, 0], footR: [0.1, 0, 0], thighL: [0.95, 0, -0.05], shinL: [-1.5, 0, 0], footL: [-0.6, 0, 0],
  },
};
/** One knee on the ground, a hand on the other. */
const KNEEL: Key = {
  hips: [0.53, 0.08],
  turns: {
    hips: [-0.4, 0, 0], spine: [-0.22, 0, 0], chest: [-0.18, 0, 0], head: [0.3, 0, 0], armR: [1.05, 0, 0.05], foreR: [0.45, 0, 0], armL: [0.55, 0, -0.15], foreL: [0.5, 0, 0],
    thighR: [1.95, 0, 0.06], shinR: [-1.6, 0, 0], footR: [0.05, 0, 0], thighL: [0.35, 0, -0.05], shinL: [-1.5, 0, 0], footL: [-0.55, 0, 0],
  },
};
/** Which poses on the way, and when each of them begins and is reached, as parts of the whole. */
const WAYS = { back: [[SIT, 0, 0.36], [KNEEL, 0.28, 0.66]], front: [[PUSH, 0, 0.34], [STEP, 0.28, 0.5], [KNEEL, 0.44, 0.66]], quick: [] } as const satisfies Record<string, readonly (readonly [Key, number, number])[]>;

/** What can carry somebody: places on the bones, and how thick they are there. */
const CARRY = [
  ...[B.footL, B.footR].flatMap((i) => [[i, 0, -0.05, 0.05, 0.035], [i, 0, -0.05, -0.13, 0.035]] as const), [B.shinL, 0, 0, 0, 0.055], [B.shinR, 0, 0, 0, 0.055],
  [B.foreL, -0.04, -0.29, -0.04, 0.03], [B.foreR, 0.04, -0.29, -0.04, 0.03], [B.hips, 0, 0, 0.03, 0.1], [B.chest, 0, 0.05, 0, 0.12], [B.head, 0, 0.1, 0, 0.1],
] as const;

const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const [q1, q2, q3] = [new Quaternion(), new Quaternion(), new Quaternion()];
const [a, b] = [new Vector3(), new Vector3()];
const m = new Matrix4();
/** The gun of the rules points down along the arm that holds it. The drawn one points ahead. */
const AIMED = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
const FIST = [0.303, 0.87, -0.045] as const;

/** Part i, between the last two ticks. */
const turnOf = (d: Doll, i: number, part: number, out: Quaternion): Quaternion => out.fromArray(d.q0, i * 4).slerp(q3.fromArray(d.q, i * 4), d.asleep ? 1 : part);
function placeOf(d: Doll, i: number, rest: readonly [number, number, number], part: number, out: Vector3): Vector3 {
  const now = spot(d, i, rest);
  if (d.asleep) return out.set(...now);
  return out.set(...spot({ ...d, p: d.p0, q: d.q0 }, i, rest)).lerp(b.set(...now), part);
}

export class Drape {
  /** What was drawn last: how every bone is turned in the world, and where the hips are. */
  private readonly shown = Array.from({ length: PARTS }, () => new Quaternion());
  private readonly hips = new Vector3();
  /** The same when the body began to fall, or to get up. */
  private readonly from = Array.from({ length: PARTS }, () => new Quaternion());
  private readonly fromHips = new Vector3();
  private mode: 'up' | 'limp' | 'rise' = 'up';
  private since = 0;
  private drawn = false;

  /** After the bones have their usual pose. Changes them if the body has other plans, and tells whether it is limp. */
  lay(p: Person, bones: readonly Bone[], group: Group, tick: number, part: number, dt: number): boolean {
    const age = p.rise ? tick + part - p.rise.tick : 0;
    const rises = p.rise !== null && age < (p.rise.quick ? 16 : RISE);
    const mode = p.limp ? 'limp' : rises ? 'rise' : 'up';
    if (mode !== this.mode) {
      this.mode = mode;
      // Whoever was never seen standing starts as they lie.
      this.since = this.drawn ? 0 : 1;
      this.from.forEach((q, i) => q.copy(this.shown[i]));
      this.fromHips.copy(this.hips);
    }
    this.since += dt;
    if (p.limp) this.fall(p.limp.doll, bones, group, part);
    else if (rises && this.drawn) this.rise(p, bones, group, age);
    this.keep(bones, group);
    return p.limp !== null;
  }

  private fall(d: Doll, bones: readonly Bone[], group: Group, part: number): void {
    const k = smooth(this.since / BLEND);
    const at = placeOf(d, PART.hips, JOINTS.hips, part, a);
    if (k < 1) at.lerp(this.fromHips, 1 - k);
    const rest = bones[B.hips].position.set(0, JOINTS.hips[1], 0);
    group.position.copy(at).addScaledVector(rest, -group.scale.y);
    group.quaternion.identity();
    const turns = ON.map((_, i) => {
      const q = turnOf(d, i, part, new Quaternion());
      return k < 1 ? q.slerp(this.from[i], 1 - k) : q;
    });
    ON.forEach((on, i) => bones[i].quaternion.copy(on < 0 ? q1.identity() : q1.copy(turns[on]).invert()).multiply(turns[i]));
    // A coat goes where the legs go.
    for (const [tail, leg] of [[B.tail, B.thighL], [B.tailL, B.thighL], [B.tailR, B.thighR]]) bones[tail].quaternion.identity().slerp(bones[leg].quaternion, 0.7);
  }

  private rise(p: Person, bones: readonly Bone[], group: Group, age: number): void {
    const { quick, back } = p.rise!;
    const t = age / (quick ? 16 : RISE);
    const way = WAYS[quick ? 'quick' : back ? 'back' : 'front'];
    const last = smooth(quick ? t : (t - 0.5) / 0.5);
    // Everything in the space of the group, which already stands where they will.
    const home = q2.copy(group.quaternion).invert();
    const turns = this.from.map((q) => new Quaternion().multiplyQuaternions(home, q));
    const local = ON.map((on, i) => (on < 0 ? turns[i].clone() : turns[on].clone().invert().multiply(turns[i])));
    const hips = this.fromHips.clone().sub(group.position).applyQuaternion(home).divideScalar(group.scale.y);
    for (const [key, begin, end] of way) {
      const k = smooth((t - begin) / (end - begin));
      for (const [name, angles] of Object.entries(key.turns)) local[B[name as keyof typeof B]].slerp(q1.setFromEuler(bones[0].rotation.clone().set(...angles)), k);
      hips.lerp(a.set(0, key.hips[0], key.hips[1]), k);
    }
    ON.forEach((_, i) => bones[i].quaternion.copy(local[i].slerp(bones[i].quaternion, last)));
    bones[B.hips].position.copy(hips.lerp(bones[B.hips].position, last));
    // Something always carries the weight: a knee, a hand, a foot. And nothing goes through the ground.
    bones[B.hips].updateMatrixWorld(true);
    let low = Infinity;
    for (const [i, x, y, z, r] of CARRY) low = Math.min(low, a.set(x, y, z).applyMatrix4(bones[i].matrixWorld).y - r);
    bones[B.hips].position.y -= low < 0 ? low : quick ? 0 : low * smooth(t / 0.15) * (1 - smooth((t - 0.8) / 0.2));
  }

  /** Remembers what is drawn now. */
  private keep(bones: readonly Bone[], group: Group): void {
    ON.forEach((on, i) => this.shown[i].copy(on < 0 ? group.quaternion : this.shown[on]).multiply(bones[i].quaternion));
    this.hips.copy(bones[B.hips].position).multiplyScalar(group.scale.y).applyQuaternion(group.quaternion).add(group.position);
    this.drawn = true;
  }

  /** How the gun lies in the lower arm, in the last pose of somebody standing. */
  private readonly grip = new Matrix4();
  private readonly gunAt = new Vector3();
  private readonly gunTurn = new Quaternion();
  private readonly gunFrom = new Vector3();
  private readonly gunWas = new Quaternion();
  private gunMode: 'up' | 'limp' | 'rise' = 'up';

  /** Before `lay`, while the gun is where the pose wants it. Bones hang on nothing, so their world is the group. */
  hold(gun: Object3D, arm: Bone, hips: Bone): void {
    hips.updateMatrixWorld(true);
    gun.updateMatrix();
    this.grip.copy(arm.matrixWorld).invert().multiply(gun.matrix);
  }

  /** Puts the gun where it is: in the hand, or wherever it went. `palm` is from the wrist to the grip. */
  gun(d: Doll | null, gun: Object3D, arm: Bone, group: Group, part: number, palm: Vector3): void {
    if (this.gunMode !== this.mode) {
      this.gunMode = this.mode;
      this.gunFrom.copy(this.gunAt);
      this.gunWas.copy(this.gunTurn);
    }
    if (d && d.n > PARTS) {
      turnOf(d, PART.gun, part, q1).multiply(AIMED);
      placeOf(d, PART.gun, FIST, part, a).add(b.copy(palm).multiplyScalar(group.scale.y).applyQuaternion(q1));
    } else {
      if (this.mode === 'rise') m.multiplyMatrices(arm.matrixWorld, this.grip).decompose(gun.position, gun.quaternion, b);
      a.copy(gun.position).multiplyScalar(group.scale.y).applyQuaternion(group.quaternion).add(group.position);
      q1.copy(group.quaternion).multiply(gun.quaternion);
    }
    if (this.mode !== 'up' && this.drawn) {
      const k = smooth(this.since / (this.mode === 'rise' ? 0.3 : BLEND));
      a.lerp(this.gunFrom, 1 - k);
      q1.slerp(this.gunWas, 1 - k);
      gun.position.copy(a).sub(group.position).applyQuaternion(q2.copy(group.quaternion).invert()).divideScalar(group.scale.y);
      gun.quaternion.copy(q2).multiply(q1);
    }
    this.gunAt.copy(a);
    this.gunTurn.copy(q1);
  }
}
