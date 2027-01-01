import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import worked from '../assets/grips.json';
import type { Pose } from './hands.ts';

/**
 * How a hand closes around a thing. tools/grip.py worked these out: the palm is laid on, and every joint bends until its
 * finger touches. All are written for a right hand. A left one has them mirrored, like its poses.
 */
export type Hold = keyof typeof worked;
export type Triple = readonly [number, number, number];

interface Grip {
  /** From the thing to the palm. */
  palm: Matrix4;
  /** From the palm to the thing. */
  thing: Matrix4;
  /** The three joints of the thumb and each finger. */
  bones: Quaternion[];
}

const MIRROR = new Matrix4().makeScale(-1, 1, 1);
export const GRIPS = Object.fromEntries(Object.entries(worked).map(([name, { palm, bones }]) => {
  const [a, b, c, d, e, f, g, h, i, j, k, l] = palm;
  const from = new Matrix4().set(a, b, c, d, e, f, g, h, i, j, k, l, 0, 0, 0, 1);
  return [name, {
    palm: from, thing: from.clone().invert(),
    bones: Array.from({ length: 15 }, (_, n) => new Quaternion().setFromEuler(new Euler(bones[n * 3], bones[n * 3 + 1], bones[n * 3 + 2]))),
  }];
})) as Record<Hold, Grip>;

/** Where a forearm has to be so that its palm lies where it lies, with the elbow over there. */
export interface Arm { at: Vector3; turn: Quaternion; wrist: number; bend: number }

const [m, v, one] = [new Matrix4(), new Vector3(), new Vector3()];
const q = new Quaternion();
const e = new Euler();
const within = (x: number, most: number): number => Math.max(-most, Math.min(most, x));

/** `thing` and `elbow` are in the eyes' space, and so is what comes out, all of it mirrored for a left hand. */
export function armFor(hold: Hold, thing: Matrix4, elbow: Triple, left: boolean, out: Arm): Arm {
  m.copy(thing).multiply(left ? MIRROR : one4).multiply(GRIPS[hold].palm);
  if (left) m.premultiply(MIRROR);
  m.decompose(out.at, out.turn, one);
  // Seen from the palm, the forearm leaves the way the wrist lets it.
  v.set(elbow[0] * (left ? -1 : 1), elbow[1], elbow[2]).normalize().applyQuaternion(q.copy(out.turn).invert());
  out.wrist = within(Math.asin(within(v.y, 1)), 0.9);
  out.bend = within(Math.atan2(v.x, v.z), 0.6);
  out.turn.multiply(q.setFromEuler(e.set(out.wrist, -out.bend, 0, 'XYZ')).invert());
  return out;
}
const one4 = new Matrix4();

/** The pose of a right hand that holds a thing. */
export function holding(hold: Hold, at: Triple, turn: Triple, elbow: Triple): Pose {
  const thing = new Matrix4().makeRotationFromEuler(new Euler(...turn, 'YXZ')).setPosition(...at);
  const arm = armFor(hold, thing, elbow, false, { at: new Vector3(), turn: new Quaternion(), wrist: 0, bend: 0 });
  const { x, y, z } = new Euler().setFromQuaternion(arm.turn, 'YXZ');
  return { at: [arm.at.x, arm.at.y, arm.at.z], turn: [x, y, z], curl: [0.4, 0.42, 0.75, 0.8, 0.85], spread: 0, wrist: arm.wrist, bend: arm.bend };
}
