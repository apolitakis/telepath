import { describe, expect, it } from 'vitest';
import { KINDS } from '../src/content/index.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { headOf, type Cast, type Person } from '../src/sim/people.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Happening, type Place } from '../src/sim/world.ts';

/** A street with a wall across it at z = -20, and one behind which nobody can be hit, at x = 6. */
const street: Place = { boxes: [{ x0: -40, y0: -1, z0: -40, x1: 40, y1: 0, z1: 40, skin: 'paving' }, { x0: -40, y0: 0, z0: -21, x1: 40, y1: 6, z1: -20, skin: 'plaster' }, { x0: 6, y0: 0, z0: -10, x1: 7, y1: 4, z1: 10, skin: 'plaster' }], doors: [], start: { x: 0, y: 0, z: 8, yaw: 0 } };
const spare = createWorld(street, 'spare');
const guard = (x: number, z: number, side: Cast['side'] = 'none'): Cast => ({ kind: 'guard', at: [x, 0, z], yaw: 180, side });

function scene(people: Cast[] = [], basic = false) {
  const w = createWorld(street, 'vivid', { id: 't', name: 't', people }, KINDS, spare);
  [w.powers.left, w.powers.right] = basic ? ['hold', 'push'] : ['pour', 'burst'];
  w.powers.basic = basic;
  w.mercy = true;
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
      log.push(...w.happened);
    }
  };
  const look = (p: Person): Partial<InputFrame> => {
    const [ex, ey, ez] = eyesOf(w);
    return { yaw: turnTo(p.x - ex, p.z - ez), pitch: Math.atan2(headOf(p) - 0.4 - ey, Math.hypot(p.x - ex, p.z - ez)) };
  };
  return { w, run, look, log, did: (what: Happening['what']): number => log.filter((e) => e.what === what).length };
}

describe('Burst', () => {
  it('throws whoever is close, and hardly moves whoever is far', () => {
    const { w, run, look, did } = scene([guard(0, 5), guard(0.2, -4)]);
    run(2, { ...look(w.people[0]), buttons: BUTTON.right });
    run(60);
    const [near, far] = w.people;
    expect(near.down).toBe(true);
    expect(near.z).toBeLessThan(3);
    expect(far.down).toBe(false);
    expect(far.soak).toBeGreaterThan(0);
    expect(far.soak).toBeLessThan(near.soak);
    expect(did('bloom')).toBe(1);
  });
  it('takes the color of whoever fell, and keeps it on them', () => {
    const { w, run, look } = scene([{ ...guard(0, 5), temper: { what: 'grief', much: 0.8 } }]);
    expect(w.powers.hue).toBe(null);
    run(2, { ...look(w.people[0]), buttons: BUTTON.right });
    run(900);
    expect(w.powers.hue).toBe('grief');
    expect(w.people[0].soak).toBe(1);
  });
  it('goes through nobody behind you and nobody behind a wall', () => {
    const { w, run } = scene([guard(0, 11), guard(8, 5)]);
    run(2, { yaw: -1.2, pitch: 0, buttons: BUTTON.right });
    run(2, { yaw: 0, pitch: 0 });
    expect(w.people.map((p) => p.soak)).toEqual([0, 0]);
  });
  it('costs Focus, and without any it is weaker and costs health', () => {
    const { w, run, did } = scene();
    run(2, { buttons: BUTTON.right });
    expect(w.player.lift).toBeLessThan(0.9);
    run(60);
    w.player.lift = 0.02;
    run(1, { buttons: BUTTON.right });
    expect([did('bloom'), did('spent'), did('strain')]).toEqual([2, 0, 1]);
    expect(w.player.health).toBeLessThan(96);
    expect(w.player.lift).toBe(0);
  });
  it('lifts you when it hits the ground below you', () => {
    const { w, run } = scene();
    run(14, { buttons: BUTTON.jump });
    run(2, { pitch: -1.4, buttons: BUTTON.right });
    expect(w.player.vy).toBeGreaterThan(3);
  });
});

describe('Stream', () => {
  it('fills somebody until they run over, and that fills whoever stands beside them', () => {
    const { w, run, look, did } = scene([guard(0, 3), guard(1.9, 3.4), guard(-12, 3)]);
    for (let i = 0; i < 240 && did('brim') === 0; i++) run(1, { ...look(w.people[0]), buttons: BUTTON.left });
    expect(did('brim')).toBe(1);
    expect(w.people[0].down).toBe(true);
    expect(w.people[1].soak).toBeGreaterThan(0.3);
    expect(w.people[2].soak).toBe(0);
    expect(w.powers.hue).toBe(w.people[0].mind.feels.what);
  });
  it('goes on from one to the next through a crowd', () => {
    const { w, run, look, did } = scene([guard(0, 3), guard(0.8, 2.2), guard(1.5, 1.4), guard(2.3, 0.7)]);
    for (const p of w.people.slice(1)) p.soak = 0.7;
    for (let i = 0; i < 240 && did('brim') === 0; i++) run(1, { ...look(w.people[0]), buttons: BUTTON.left });
    run(90);
    expect(did('brim')).toBe(4);
  });
  it('fades out of whoever gets away', () => {
    const { w, run, look } = scene([guard(0, 3)]);
    run(30, { ...look(w.people[0]), buttons: BUTTON.left });
    const had = w.people[0].soak;
    expect(had).toBeGreaterThan(0.15);
    run(700);
    expect(w.people[0].soak).toBe(0);
  });
  it('ends with the button, and with the Focus', () => {
    const { w, run, did } = scene();
    run(30, { buttons: BUTTON.left });
    expect(w.powers.flow).not.toBe(null);
    run(2);
    expect(w.powers.flow).toBe(null);
    run(600, { buttons: BUTTON.left });
    expect(w.powers.flow).toBe(null);
    expect(did('spent')).toBeGreaterThan(0);
  });
});

describe('With only the basic powers', () => {
  it('a press is a Burst, and holding on is a Stream', () => {
    const tap = scene([], true);
    tap.run(3, { buttons: BUTTON.right });
    tap.run(60);
    expect([tap.did('bloom'), tap.did('pour')]).toEqual([1, 0]);
    const hold = scene([], true);
    hold.run(60, { buttons: BUTTON.right });
    expect(hold.did('bloom')).toBe(1);
    expect(hold.did('pour')).toBeGreaterThan(5);
  });
  it('a button pressed too early and held on to still works', () => {
    const { run, did } = scene([], true);
    run(3, { buttons: BUTTON.right });
    run(5);
    run(70, { buttons: BUTTON.right });
    expect(did('bloom')).toBe(2);
    expect(did('pour')).toBeGreaterThan(3);
  });
  it('still returns bullets that hang in the air', () => {
    const { w, run, look, did } = scene([guard(0, -4, 'foe')], true);
    for (let i = 0; i < 900 && !w.shots.some((s) => s.held); i++) run(1, { ...look(w.people[0]), buttons: BUTTON.left });
    run(2, { ...look(w.people[0]), buttons: BUTTON.left | BUTTON.right });
    expect([did('return'), did('bloom')]).toEqual([1, 0]);
  });
});
