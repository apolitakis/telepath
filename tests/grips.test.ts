import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { armFor, GRIPS, type Hold } from '../src/render/grips.ts';

const gun = new Matrix4().makeRotationFromEuler(new Euler(0.4, 0.3, -0.5)).setPosition(0.1, -0.1, -0.43);
const arm = () => ({ at: new Vector3(), turn: new Quaternion(), wrist: 0, bend: 0 });

describe('hands on a gun', () => {
  for (const left of [false, true]) it(`lays the ${left ? 'left' : 'right'} palm where the grip has it, wherever the elbow is`, () => {
    for (const hold of Object.keys(GRIPS) as Hold[]) for (const elbow of [[0.2, -0.45, 0.87], [-0.42, -0.5, 0.76], [0, 1, 0]] as const) {
      const a = armFor(hold, gun, elbow, left, arm());
      const mirror = new Matrix4().makeScale(left ? -1 : 1, 1, 1);
      const palm = new Matrix4().compose(a.at, a.turn, new Vector3(1, 1, 1)).multiply(new Matrix4().makeRotationFromEuler(new Euler(a.wrist, -a.bend, 0)));
      const want = new Matrix4().copy(gun).multiply(mirror).multiply(GRIPS[hold].palm).premultiply(mirror);
      palm.elements.forEach((v, i) => expect(v).toBeCloseTo(want.elements[i], 3));
      // And no wrist breaks.
      expect(Math.abs(a.wrist)).toBeLessThanOrEqual(0.9);
      expect(Math.abs(a.bend)).toBeLessThanOrEqual(0.6);
    }
  });
});
