import { describe, expect, it } from 'vitest';
import { KINDS } from '../src/content/index.ts';
import { endsOf, newDoll, PART, stepDoll, strike, thick, torn, type Doll } from '../src/sim/doll.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { RISE } from '../src/sim/limp.ts';
import { fling } from '../src/sim/lucid.ts';
import { hit, type Cast, type Person } from '../src/sim/people.ts';
import type { Box } from '../src/sim/types.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Place } from '../src/sim/world.ts';

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box => ({ x0, y0, z0, x1, y1, z1, skin: 'paving' });
/** A floor, a flight of stairs that goes up toward -z, and a wall at z = -12. */
const boxes = [box(-40, -1, -40, 40, 0, 40), ...Array.from({ length: 8 }, (_, i) => box(-3, 0, -4 - i * 0.3, 3, 0.18 * (i + 1), -3.7 - i * 0.3)), box(-3, 0, -8, 3, 1.44, -6.4), box(-40, 0, -13, 40, 6, -12)];
const place: Place = { boxes, doors: [], start: { x: 0, y: 0, z: 8, yaw: 0 } };
const spare = createWorld(place, 'spare');

function scene(people: Cast[], seed = 'limp') {
  const w = createWorld(place, seed, { id: 't', name: 't', people }, KINDS, spare);
  [w.powers.left, w.powers.right] = ['hold', 'push'];
  const run = (ticks: number, input: Partial<InputFrame> = {}, each: () => void = () => {}): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
      each();
    }
  };
  /** Eyes on a place. */
  const at = (x: number, y: number, z: number): Partial<InputFrame> => {
    const [ex, ey, ez] = eyesOf(w);
    return { yaw: turnTo(x - ex, z - ez), pitch: Math.atan2(y - ey, Math.hypot(x - ex, z - ez)) };
  };
  return { w, run, at };
}
const someone = (kind: string, x: number, y: number, z: number): Cast => ({ kind, at: [x, y, z], yaw: 180, side: 'none' });
const out = { hurt: 999, daze: 20, by: 0 };
/** How deep the worst part is in anything solid. */
function sunk(d: Doll): number {
  const ends = endsOf(d);
  let worst = 0;
  for (let i = 0; i < d.n; i++) for (const k of [0, 3]) {
    const [x, y, z] = ends.slice(i * 6 + k, i * 6 + k + 3);
    for (const b of boxes) worst = Math.max(worst, Math.min(x - b.x0, b.x1 - x, b.y1 - y, y - b.y0, z - b.z0, b.z1 - z) + thick(i));
  }
  return worst;
}

describe('A body that fell', () => {
  it('holds together, stays out of walls and floors, and comes to rest', () => {
    for (const [x, y, z, dx, dz] of [[0, 0, 0, 0, -1], [0, 1.44, -6.6, 0, 2.5], [1, 0.9, -5.1, 2, 1], [0, 0, -11.2, 0, -3]]) {
      const { w, run } = scene([someone('guard', x, y, z)]);
      const [p] = w.people;
      run(2);
      hit(w, p, { ...out, dx, dz });
      let [gap, deep] = [0, 0];
      run(400, {}, () => {
        gap = Math.max(gap, torn(p.limp!.doll));
        deep = Math.max(deep, sunk(p.limp!.doll));
      });
      expect(gap).toBeLessThan(0.06);
      expect(deep).toBeLessThan(0.08);
      expect(p.limp!.doll.asleep).toBe(true);
      // And it lies: the head is no higher than on a step.
      expect(p.limp!.doll.p[PART.head * 3 + 1] - y).toBeLessThan(0.45);
    }
  });
  it('never falls the same way twice, and always the same way for the same seed', () => {
    const fall = (x: number, dx: number): number[] => {
      const { w, run } = scene([someone('guard', x, 0, 2)]);
      run(3);
      hit(w, w.people[0], { ...out, dx, dz: -0.5 });
      run(160);
      const { p } = w.people[0].limp!.doll;
      return [...p].map((v, i) => v - p[i % 3]);
    };
    const apart = (a: number[], b: number[]): number => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    expect(fall(0, 0.4)).toEqual(fall(0, 0.4));
    expect(apart(fall(0, 0.4), fall(0, -0.8))).toBeGreaterThan(0.3);
  });
  it('costs nothing once it is still, until somebody shoves it', () => {
    const { w, run } = scene([someone('guard', 0, 0, 0)]);
    const [p] = w.people;
    hit(w, p, { ...out, dx: 0, dz: -1 });
    run(400);
    const { doll } = p.limp!;
    const before = [...doll.p];
    run(30);
    expect([...doll.p]).toEqual(before);
    Object.assign(w.player, { x: doll.p[0], z: doll.p[2] + 1.6 });
    run(60, { moveY: 127, yaw: 0 });
    expect(Math.hypot(doll.p[0] - before[0], doll.p[2] - before[2])).toBeGreaterThan(0.05);
  });
  it('takes a blow where it lands', () => {
    const d = newDoll(0, 5, 0, 0, 0, 0, 0, false);
    d.tone.fill(0);
    strike(d, PART.footR, 0, 0, -12);
    for (let i = 0; i < 12; i++) stepDoll(d, spare.space, 0, [], []);
    expect(d.p[PART.footR * 3 + 2]).toBeLessThan(d.p[PART.footL * 3 + 2] - 0.15);
  });
});

describe('The hand that holds somebody', () => {
  const held = (kind: string, aim: number, down = false): { p: Person; w: ReturnType<typeof scene>['w'] } => {
    const { w, run, at } = scene([someone(kind, 0, 0, 3)]);
    const [p] = w.people;
    if (down) {
      hit(w, p, { ...out, dx: 0.3, dz: -0.5 });
      run(200);
    }
    const aimed = down ? at(p.limp!.doll.p[PART.chest * 3], p.limp!.doll.p[PART.chest * 3 + 1], p.limp!.doll.p[PART.chest * 3 + 2]) : at(0.08, aim, 3);
    run(4, aimed);
    run(3, { ...aimed, buttons: BUTTON.left });
    run(75, { yaw: 0, pitch: 0.2, buttons: BUTTON.left });
    return { p, w };
  };
  it('takes them by the part it is pointed at', () => {
    const chest = held('guard', 1.35).p.limp!.doll;
    expect(chest.hook!.part).toBe(PART.chest);
    expect(chest.p[PART.head * 3 + 1]).toBeGreaterThan(chest.p[PART.hips * 3 + 1]);
    const leg = held('guard', 0.3).p.limp!.doll;
    expect([PART.shinL, PART.shinR]).toContain(leg.hook!.part);
    // By the leg, the head is the lowest of it.
    expect(leg.p[PART.head * 3 + 1]).toBeLessThan(leg.p[PART.hips * 3 + 1]);
  });
  it('lifts whoever lies there, and they stay out', () => {
    const { p } = held('guard', 0, true);
    expect(p.borne).toBe('held');
    expect(p.limp!.doll.p[PART.chest * 3 + 1]).toBeGreaterThan(1);
    expect(p.down).toBe(true);
  });
});

it('whoever is thrown gets up again where they lie, with room to stand', () => {
  for (const [vx, vz] of [[0, -9], [7, 2], [-3, -6], [0, 5]]) {
    const { w, run } = scene([someone('officer', 0, 0, -1)]);
    const [p] = w.people;
    run(2);
    fling(w, p, vx, 5, vz);
    let lay = new Float64Array();
    run(600, {}, () => {
      if (p.limp) lay = p.limp.doll.p.slice(0, 3);
    });
    expect(p.limp).toBeNull();
    expect(p.down).toBe(false);
    expect(w.tick - p.rise!.tick).toBeGreaterThan(RISE);
    expect(w.space.fits(p.x, p.y, p.z, p.r, p.h)).toBe(true);
    expect(lay).toHaveLength(3);
  }
});
