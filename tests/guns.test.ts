import { describe, expect, it } from 'vitest';
import { ARMOR, BLOCK, DOORS, GUNS, KINDS, START } from '../src/content/index.ts';
import { platesOf } from '../src/sim/guns.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { PLAYER, sideOf } from '../src/sim/mind.ts';
import { HEAD, type Cast, type Person } from '../src/sim/people.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, step, type Happening, type World } from '../src/sim/world.ts';

const place = { boxes: BLOCK, doors: DOORS, start: START };
const spare = createWorld(place, 'spare');

function scene(people: Cast[], guns = true): { w: World; log: Happening[]; run: (ticks: number, input?: Partial<InputFrame>) => void; shoot: (p: Person, high?: number, more?: number) => void } {
  const w = createWorld(place, 'test', { id: 'test', name: 'Test', people, start: { x: 0, y: 0, z: 6, yaw: 0 } }, KINDS, spare);
  Object.assign(w.arm, { kinds: guns ? GUNS : null, armor: ARMOR, rounds: 9, kept: 9 });
  w.mercy = true;
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, { ...STILL, yaw: w.player.yaw, ...input });
      log.push(...w.happened);
    }
  };
  /** One shot by somebody who waits until the barrel points at it. */
  const shoot = (p: Person, high = 1.2, more = 0): void => {
    const way = (): { yaw: number; pitch: number } => ({ yaw: turnTo(p.x - w.player.x, p.z - w.player.z) - w.arm.yaw, pitch: Math.atan2(p.y + high - p.low * 0.5 - 1.62, Math.hypot(p.x - w.player.x, p.z - w.player.z)) - w.arm.pitch });
    w.arm.kickPitch = w.arm.kickYaw = 0;
    run(1, { ...way(), buttons: more });
    run(1, { ...way(), buttons: BUTTON.spike | more });
    run(20, { buttons: more });
  };
  return { w, log, run, shoot };
}
const draw = (run: (ticks: number, input?: Partial<InputFrame>) => void): void => {
  run(1, { buttons: BUTTON.gun });
  run(30);
};
const guard: Cast = { kind: 'guard', at: [0, 0, 0], yaw: 180 };
const count = (log: Happening[], what: Happening['what']): number => log.filter((e) => e.what === what).length;

describe('the gun', () => {
  it('stays away until it is drawn, and Spike is Spike again once it is put away', () => {
    const { w, log, run } = scene([guard]);
    run(20, { buttons: BUTTON.spike });
    expect(count(log, 'cast')).toBeGreaterThan(0);
    draw(run);
    run(20);
    log.length = 0;
    run(2, { buttons: BUTTON.spike });
    expect(count(log, 'fire')).toBe(1);
    expect(count(log, 'cast')).toBe(0);
    run(1, { buttons: BUTTON.gun });
    run(40);
    log.length = 0;
    run(2, { buttons: BUTTON.spike });
    expect(count(log, 'cast')).toBe(1);
    expect(w.arm.rounds).toBe(8);
  });
  it('does nothing at all without guns in the game', () => {
    const { log, run } = scene([guard], false);
    draw(run);
    run(2, { buttons: BUTTON.spike });
    expect(count(log, 'fire') + count(log, 'draw')).toBe(0);
    expect(count(log, 'cast')).toBe(1);
  });
  it('has nine rounds, loads by itself on the tenth press, and faster with somebody else’s training', () => {
    const { w, log, run } = scene([]);
    draw(run);
    for (let i = 0; i < 10; i++) {
      run(2, { buttons: BUTTON.spike });
      run(14);
    }
    expect(count(log, 'fire')).toBe(9);
    expect(count(log, 'dry')).toBe(1);
    expect(w.arm.load).toBeGreaterThan(0);
    run(120);
    expect(w.arm.rounds).toBe(9);
  });
  it('goes down while the right hand casts, and comes back', () => {
    const { w, log, run } = scene([guard]);
    [w.powers.left, w.powers.right] = ['take', 'throw'];
    draw(run);
    run(1, { buttons: BUTTON.right });
    run(12);
    expect(w.arm.up).toBeLessThan(0.1);
    expect(log.some((e) => e.what === 'throw' || e.what === 'fizzle' || e.what === 'empty' || e.what === 'soak')).toBe(true);
    run(60);
    expect(w.arm.up).toBe(1);
  });
});

describe('armor', () => {
  it('takes four bullets to break a guard’s chest plate, and then a few more go in', () => {
    const { w, log, run, shoot } = scene([guard]);
    const [g] = w.people;
    draw(run);
    w.still = false;
    for (let i = 0; i < 3; i++) {
      w.arm.rounds = 9;
      shoot(g);
    }
    expect(count(log, 'ping')).toBe(3);
    expect(g.health).toBeGreaterThan(90);
    shoot(g);
    expect(count(log, 'plate')).toBe(1);
    expect(platesOf(w, g).chest).toBe(0);
    const before = g.health;
    // Still in front of you, and dazed.
    shoot(g);
    expect(count(log, 'flesh')).toBe(1);
    expect(before - g.health).toBeCloseTo(24);
  });
  it('wears plates that break one by one', () => {
    const { w, run, shoot } = scene([guard]);
    const [g] = w.people;
    draw(run);
    shoot(g, HEAD);
    expect(platesOf(w, g).head).toBeLessThan(44);
    expect(platesOf(w, g).chest).toBe(92);
  });
  it('leaves somebody without armor on the ground after three', () => {
    const { w, run, shoot } = scene([{ kind: 'bystander', at: [0, 0, 1], yaw: 180 }]);
    const [p] = w.people;
    draw(run);
    for (let i = 0; i < 3; i++) {
      p.daze = 60;
      shoot(p);
    }
    expect(p.down).toBe(true);
  });
  it('doesn’t stop what comes through a wire', () => {
    const { w, run, shoot } = scene([{ kind: 'bystander', at: [0, 0, 1], yaw: 180 }, { kind: 'guard', at: [5, 0, 0], yaw: 180 }]);
    const [p, g] = w.people;
    w.powers.wires.push({ a: 1, b: 2, tick: 0 });
    draw(run);
    p.daze = 60;
    shoot(p);
    expect(100 - g.health).toBeGreaterThan(14);
    expect(platesOf(w, g).chest).toBe(92);
  });
  it('makes a guard run who lost two plates', () => {
    const { w, run, shoot } = scene([guard]);
    const [g] = w.people;
    draw(run);
    Object.assign(platesOf(w, g), { chest: 1, head: 1 });
    shoot(g);
    g.daze = 5;
    shoot(g, HEAD);
    run(60);
    expect(g.mind.feels.what).toBe('fear');
    expect(g.mind.wants.do).toBe('flee');
  });
});

describe('a hand that never learned it', () => {
  const stray = (setup: (w: World) => number): number => {
    const { w, run } = scene([{ ...guard, side: 'none' }]);
    w.still = true;
    const held = setup(w);
    draw(run);
    run(40, { buttons: held });
    let sum = 0;
    for (let i = 0; i < 300; i++) {
      run(1, { buttons: held });
      sum += Math.hypot(w.arm.yaw, w.arm.pitch);
    }
    return sum / 300;
  };
  it('wanders, less so when calm, more when afraid, and hardly with a guard’s training', () => {
    const own = stray(() => 0);
    expect(own).toBeGreaterThan(0.008);
    expect(stray((w) => ((w.powers.carry = { what: 'calm', much: 1 }), 0))).toBeLessThan(own * 0.6);
    expect(stray((w) => ((w.powers.carry = { what: 'fear', much: 1 }), 0))).toBeGreaterThan(own * 1.4);
    expect(stray(() => BUTTON.listen)).toBeLessThan(own * 0.2);
  });
  it('is on its own again after the bang, for half a second', () => {
    const { w, run } = scene([{ ...guard, side: 'none' }]);
    w.still = true;
    draw(run);
    run(60, { buttons: BUTTON.listen });
    expect(w.arm.from).toBe(1);
    run(2, { buttons: BUTTON.listen | BUTTON.spike });
    expect(w.arm.from).toBe(-1);
    run(60, { buttons: BUTTON.listen });
    expect(w.arm.from).toBe(1);
  });
});

describe('a bang', () => {
  it('fills a street with fear, which Take can carry away', () => {
    const { w, run } = scene([{ kind: 'bystander', at: [3, 0, 2], yaw: 180 }]);
    const [p] = w.people;
    draw(run);
    run(2, { pitch: 1.2, buttons: BUTTON.spike });
    run(10, { pitch: 1.2 });
    expect(p.mind.feels.what).toBe('fear');
    expect(p.mind.feels.much).toBeGreaterThan(0.5);
  });
  it('brings a guard who looked the other way', () => {
    const { w, run } = scene([{ kind: 'guard', at: [0, 0, -5], yaw: 0 }]);
    draw(run);
    run(2, { pitch: 1.2, buttons: BUTTON.spike });
    run(60);
    expect(w.people[0].mind.wants.do).not.toBe('post');
  });
});

describe('a guard’s own gun', () => {
  it('can be taken from him when he’s down, and thrown when it’s empty', () => {
    const { w, log, run, shoot } = scene([{ ...guard, at: [0, 0, 5] }, { kind: 'officer', at: [0, 0, 0], yaw: 180 }]);
    const [g, o] = w.people;
    Object.assign(g, { down: true, health: 0 });
    run(1, { buttons: BUTTON.gun });
    run(30);
    expect(w.arm.kind).toBe('taken');
    expect(w.arm.rounds).toBe(30);
    w.arm.rounds = 0;
    o.daze = 90;
    shoot(o, 1.3);
    run(40);
    expect(count(log, 'toss')).toBe(1);
    expect(w.arm.kind).toBe('pistol');
    expect(o.shut).toBe(false);
  });
  it('fires from behind his eyes, and his friends blame him', () => {
    const { w, log, run } = scene([guard, { kind: 'guard', at: [0, 0, -5], yaw: 0 }]);
    w.powers.ride = { who: 1, tick: 0 };
    w.people[0].ridden = true;
    draw(run);
    run(30, { yaw: 0, buttons: BUTTON.spike });
    expect(count(log, 'shot')).toBeGreaterThan(2);
    expect(count(log, 'fire')).toBe(0);
    expect(sideOf(w.people[1].mind, PLAYER)).toBe('foe');
  });
});
