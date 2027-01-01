import { Quaternion, Vector3, type Bone, type Group } from 'three';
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
    thighR: [1.45, 0, 0.1], shinR: [-1.75, 0, 0], footR: [0.1, 0, 0], thighL: [1.1, 0, -0.16], shinL: [-1.1, 0, 0], footL: [-0.2, 0, 0],
  },
};
/** From the belly: both hands on the ground, and the hips on their way up. */
const PUSH: Key = {
  hips: [0.46, 0.16],
  turns: {
    hips: [-1.25, 0, 0], spine: [0.05, 0, 0], chest: [0.05, 0, 0], head: [0.45, 0, 0], armR: [1.35, 0, 0.2], foreR: [0.35, 0, 0], armL: [1.35, 0, -0.2], foreL: [0.35, 0, 0],
    thighR: [1.3, 0, 0.05], shinR: [-1.55, 0, 0], footR: [-0.7, 0, 0], thighL: [1.15, 0, -0.05], shinL: [-1.45, 0, 0], footL: [-0.7, 0, 0],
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
const WAYS = { back: [[SIT, 0, 0.36], [KNEEL, 0.26, 0.66]], front: [[PUSH, 0, 0.38], [KNEEL, 0.28, 0.66]], quick: [] } as const satisfies Record<string, readonly (readonly [Key, number, number])[]>;

const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const [q1, q2, q3] = [new Quaternion(), new Quaternion(), new Quaternion()];
const [a, b] = [new Vector3(), new Vector3()];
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
      this.since = this.drawn ? 0 : BLEND;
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
    // Nothing goes through the ground on the way.
    bones[B.hips].updateMatrixWorld(true);
    let low = 0;
    for (const [i, r] of [[B.shinL, 0.06], [B.shinR, 0.06], [B.footL, 0.085], [B.footR, 0.085], [B.hips, 0.12]] as const) low = Math.min(low, bones[i].getWorldPosition(a).y - r);
    bones[B.hips].position.y -= low;
  }

  /** Remembers what is drawn now. */
  private keep(bones: readonly Bone[], group: Group): void {
    ON.forEach((on, i) => this.shown[i].copy(on < 0 ? group.quaternion : this.shown[on]).multiply(bones[i].quaternion));
    this.hips.copy(bones[B.hips].position).multiplyScalar(group.scale.y).applyQuaternion(group.quaternion).add(group.position);
    this.drawn = true;
  }

  /** Where the gun is, in the space of the group: in the hand, or wherever it went. */
  gun(d: Doll, group: Group, part: number, place: Vector3, turn: Quaternion): boolean {
    if (d.n <= PARTS) return false;
    placeOf(d, PART.gun, FIST, part, place).sub(group.position).divideScalar(group.scale.y);
    turnOf(d, PART.gun, part, turn).multiply(AIMED);
    return true;
  }
}
