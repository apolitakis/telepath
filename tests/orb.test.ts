import { describe, expect, it } from 'vitest';
import { KINDS } from '../src/content/index.ts';
import { tally } from '../src/sim/growth.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { SHUTS } from '../src/sim/orb.ts';
import { headOf, type Cast, type Person } from '../src/sim/people.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Happening, type Place } from '../src/sim/world.ts';

/** A street with a wall across it at z = -20, one to hide behind at x = 6, and a room with a low roof at x = -20. */
const street: Place = { boxes: [{ x0: -40, y0: -1, z0: -40, x1: 40, y1: 0, z1: 40, skin: 'paving' }, { x0: -40, y0: 0, z0: -21, x1: 40, y1: 6, z1: -20, skin: 'plaster' }, { x0: 6, y0: 0, z0: -10, x1: 7, y1: 4, z1: 10, skin: 'plaster' }, { x0: -26, y0: 3.4, z0: -12, x1: -14, y1: 3.8, z1: 4, skin: 'plaster' }], doors: [], start: { x: 0, y: 0, z: 8, yaw: 0 } };
const spare = createWorld(street, 'spare');
const guard = (x: number, z: number, side: Cast['side'] = 'none'): Cast => ({ kind: 'guard', at: [x, 0, z], yaw: 180, side });

function scene(people: Cast[] = [], full = false) {
  const w = createWorld(street, 'orb', { id: 't', name: 't', people }, KINDS, spare);
  [w.powers.left, w.powers.right] = ['hold', 'push'];
  w.powers.basic = w.mercy = true;
  w.growth.strength = full ? 'full' : 'plain';
  tally(w.growth);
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
const orb = { buttons: BUTTON.orb };

describe('Black Hole', () => {
  it('gathers in the hand for as long as you hold, and flies when you let go', () => {
    const { w, run, did } = scene();
    run(1, orb);
    expect(w.powers.orb.held?.full).toBeLessThan(0.1);
    expect(w.player.lift).toBeLessThan(0.85);
    run(200, orb);
    expect(w.powers.orb.held?.full).toBe(1);
    expect([did('conjure'), did('orb')]).toEqual([1, 0]);
    run(1);
    expect(w.powers.orb.held).toBe(null);
    expect(w.powers.orb.out[0].size).toBe(1);
    run(90);
    expect([did('orb'), did('fold'), did('nova')]).toEqual([1, 1, 1]);
    expect(w.powers.orb.out).toHaveLength(0);
  });
  it('comes out of a short press too, only smaller', () => {
    const { w, run, did } = scene();
    run(2, orb);
    run(10);
    expect(did('orb')).toBe(1);
    expect(w.powers.orb.out[0].size).toBeLessThan(0.75);
  });
  it('knocks out whoever it hits, and takes those beside them along', () => {
    const { w, run, look } = scene([guard(0, -8), guard(2.2, -8.5), guard(9, -8)]);
    run(40, { ...look(w.people[0]), ...orb });
    run(120);
    const [hit, beside, hidden] = w.people;
    expect(hit.down).toBe(true);
    expect(beside.health).toBeLessThan(60);
    expect(hidden.soak).toBe(0);
    expect(hidden.health).toBe(100);
  });
  it('pulls them together before it lets go', () => {
    const { w, run, look } = scene([guard(-1.6, -9), guard(1.6, -9)]);
    run(40, { yaw: 0, pitch: look(w.people[0]).pitch, ...orb });
    const apart = (): number => Math.hypot(w.people[0].x - w.people[1].x, w.people[0].z - w.people[1].z);
    let least = apart();
    for (let i = 0; i < 90 && w.powers.orb.out.length + w.powers.orb.rocks.length >= 0; i++) {
      run(1);
      least = Math.min(least, apart());
    }
    expect(least).toBeLessThan(2);
  });
  it('eats bullets on its way, and is heavier for it', () => {
    const { w, run, did } = scene();
    run(40, orb);
    run(8);
    const [h] = w.powers.orb.out;
    for (let i = 0; i < 3; i++) w.shots.push({ x: h.x + 0.5, y: h.y, z: h.z - 3 - i * 0.4, dx: 0, dy: 0, dz: 1, by: 99, age: 0 });
    run(4);
    expect(w.shots).toHaveLength(0);
    expect(did('gulp')).toBe(3);
    expect(h.ate).toBe(3);
  });
  it('never hurts you, and carries you off the ground', () => {
    const { w, run } = scene();
    run(40, { pitch: -1.3, ...orb });
    run(SHUTS + 6, { pitch: -1.3 });
    expect(w.player.health).toBe(100);
    expect(w.player.y).toBeGreaterThan(0.2);
  });
  it('is weaker without Focus and costs health', () => {
    const { w, run, did } = scene();
    w.player.lift = 0;
    run(2, orb);
    run(20);
    expect(w.powers.orb.out[0].much).toBe(0.5);
    expect(did('strain')).toBe(1);
    expect(w.player.health).toBeLessThan(97);
  });
  it('keeps the right hand, and goes when a Listener shuts you up', () => {
    const { w, run, did } = scene();
    run(10, orb);
    run(2, { buttons: BUTTON.orb | BUTTON.right });
    expect(did('bloom')).toBe(0);
    w.powers.hushed = 50;
    run(1, orb);
    expect(w.powers.orb.held).toBe(null);
  });
});

describe('Meteor Shower', () => {
  it('opens over whoever you look at for as long as you hold, and lets rocks fall on them', () => {
    const { w, run, look, did } = scene([guard(0, -14)], true);
    run(40, { ...look(w.people[0]), ...orb });
    expect(w.powers.orb.sky?.who).toBe(1);
    expect(w.powers.orb.sky!.from.y).toBeGreaterThan(12);
    run(60, { ...look(w.people[0]), ...orb });
    expect(did('meteor')).toBeGreaterThan(3);
    expect(did('meteorite')).toBeGreaterThan(0);
    expect(w.people[0].down).toBe(true);
    run(1);
    expect(w.powers.orb.sky).toBe(null);
    const many = did('meteor');
    run(120);
    expect([did('meteor'), did('orb'), w.powers.orb.rocks.length]).toEqual([many, 0, 0]);
  });
  it('lands on the street in front of you, and not on somebody far behind it', () => {
    const { w, run } = scene([guard(0, -40)], true);
    const from = w.player.z;
    run(50, { yaw: 0, pitch: -0.11, ...orb });
    expect(w.powers.orb.sky?.who).toBe(-1);
    expect(from - w.powers.orb.sky!.z).toBeLessThan(18);
  });
  it('still throws the orb after a short press', () => {
    const { run, did } = scene([], true);
    run(8, orb);
    run(8);
    expect([did('orb'), did('summon')]).toEqual([1, 0]);
  });
  it('has to be learned', () => {
    const { run, did } = scene([guard(0, -14)]);
    run(200, orb);
    expect(did('summon')).toBe(0);
  });
  it('opens under a low roof, and not through it', () => {
    const { w, run } = scene([], true);
    Object.assign(w.player, { x: -20, z: 3 });
    run(40, { yaw: 0, pitch: -0.3, ...orb });
    expect(w.powers.orb.sky?.found).toBe(true);
    expect(w.powers.orb.sky!.from.y).toBeLessThan(3.4);
  });
  it('ends with your Focus', () => {
    const { w, run, did } = scene([], true);
    run(2000, { pitch: -0.1, ...orb });
    expect(w.powers.orb.sky).toBe(null);
    expect(did('spent')).toBe(1);
    expect(did('meteor')).toBeLessThan(60);
  });
  it('comes down the same way twice', () => {
    const play = (): string => {
      const { w, run } = scene([guard(0, -14), guard(3, -12)], true);
      run(140, { pitch: -0.05, ...orb });
      return JSON.stringify(w.people.map((p) => [p.x, p.z, p.health]));
    };
    expect(play()).toBe(play());
  });
});
