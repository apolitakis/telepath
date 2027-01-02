import { describe, expect, it } from 'vitest';
import { KINDS } from '../src/content/index.ts';
import { grownAt, levels, PLAINLY, TOP, weaker } from '../src/sim/growth.ts';
import { CRASH, crashHurts, dropOf, fallHurts, leapHeight, safeDrop } from '../src/sim/health.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { beginRace, type Trial } from '../src/sim/race.ts';
import { createWorld, step, type Happening, type Place, type World } from '../src/sim/world.ts';

/** A street, with a wall across it at z = -60 and another along it at x = 20. */
const street: Place = { boxes: [{ x0: -60, y0: -1, z0: -70, x1: 60, y1: 0, z1: 60, skin: 'paving' }, { x0: -60, y0: 0, z0: -61, x1: 20, y1: 90, z1: -60, skin: 'plaster' }, { x0: 20, y0: 0, z0: -60, x1: 21, y1: 90, z1: 60, skin: 'plaster' }], doors: [], start: { x: 0, y: 0, z: 8, yaw: 0 }, air: { x0: -55, z0: -66, x1: 55, z1: 55, top: 300 } };
const spare = createWorld(street, 'spare');

function scene(place = street) {
  const w = createWorld(place, 'health', { id: 't', name: 't', people: [] }, KINDS, spare);
  [w.powers.left, w.powers.right] = ['pour', 'burst'];
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}, until: (w: World) => boolean = () => false): void => {
    for (let i = 0; i < ticks && !until(w); i++) {
      step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
      log.push(...w.happened);
    }
  };
  const fly = (x: number, y: number, z: number): void => void Object.assign(w.player, { x, y, z, flying: true, flown: 60, grounded: false });
  const drop = (y: number): void => {
    Object.assign(w.player, { y, vy: 0, grounded: false });
    run(900, {}, () => w.player.grounded);
  };
  return { w, run, fly, drop, log, did: (what: Happening['what']): number => log.filter((e) => e.what === what).length };
}

describe('falling', () => {
  it('knows how high a leap goes, at every strength', () => {
    for (const level of [0, 10, 20]) {
      const { w, run } = scene();
      w.growth.now = grownAt(levels(level));
      let top = 0;
      run(300, { buttons: BUTTON.jump }, () => ((top = Math.max(top, w.player.y)), w.player.vy < 0));
      expect(Math.abs(leapHeight(w.growth.now) - top), `level ${level}: ${top}`).toBeLessThan(1);
    }
  });
  it('never hurts from as high as you can leap, and a leap higher', () => {
    for (const level of [0, 10, 20]) {
      const { w, drop } = scene();
      w.growth.now = grownAt(levels(level));
      drop(leapHeight(w.growth.now) * 1.95);
      expect(w.player.health).toBe(100);
    }
  });
  it('hurts from higher up, more with every meter, and never takes everything', () => {
    const hurts = [1.5, 3, 20].map((k) => {
      const { w, drop } = scene();
      drop(safeDrop(PLAINLY) * k);
      return 100 - w.player.health;
    });
    expect(hurts[0]).toBeGreaterThan(4);
    expect(hurts[1]).toBeGreaterThan(hurts[0]);
    expect(hurts[2]).toBeGreaterThan(hurts[1]);
    expect(hurts[2]).toBeLessThan(61);
    expect(fallHurts(1000, PLAINLY)).toBe(60);
  });
  it('costs nothing for whoever dives', () => {
    const { w, run, did } = scene();
    Object.assign(w.player, { y: 60, grounded: false });
    run(600, { buttons: BUTTON.crouch }, () => w.player.grounded);
    run(2);
    expect(did('slam')).toBe(1);
    expect(w.player.health).toBe(100);
  });
  it('knocks out whoever was hurt already, and says from how high', () => {
    const { w, drop, did } = scene();
    w.player.health = 20;
    w.player.hurtAt = 0;
    drop(70);
    expect([w.player.gone, w.player.cause, did('out')]).toEqual([true, 'fall', 1]);
    expect(w.player.fell).toBeGreaterThan(60);
    expect(w.player.fell).toBeLessThan(75);
  });
});

describe('crashing', () => {
  it('hurts when you fly into a wall fast, and throws you back', () => {
    const { w, run, fly, did } = scene();
    fly(0, 30, 20);
    run(300, { moveY: 127, buttons: BUTTON.sprint }, () => did('crash') > 0);
    expect(did('crash')).toBe(1);
    expect(w.player.health).toBeLessThan(75);
    expect(w.player.health).toBeGreaterThan(25);
    expect(w.player.vz).toBeGreaterThan(3);
    expect([w.player.cause, w.player.flying]).toEqual(['crash', true]);
  });
  it('spares whoever only grazes one', () => {
    const { w, run, fly, did } = scene();
    fly(17, 30, 30);
    run(140, { moveY: 127, yaw: -0.2, buttons: BUTTON.sprint });
    expect(w.player.x).toBeGreaterThan(19);
    expect(did('crash')).toBe(0);
    expect(w.player.health).toBe(100);
  });
  it('counts the street too, unless you mean to land', () => {
    for (const [buttons, crashes] of [[BUTTON.sprint, 1], [BUTTON.sprint | BUTTON.crouch, 0]]) {
      const { w, run, fly, did } = scene();
      fly(0, 50, 0);
      run(200, { moveY: 127, pitch: -1.3, buttons }, () => did('crash') > 0 || w.player.grounded);
      expect(did('crash')).toBe(crashes);
      expect(w.player.health < 100).toBe(crashes === 1);
    }
  });
  it('costs nothing at a walk or in a race, and starts at CRASH', () => {
    expect(crashHurts(CRASH - 0.1, PLAINLY)).toBe(0);
    expect(crashHurts(CRASH, PLAINLY)).toBeGreaterThan(3);
    expect(crashHurts(500, PLAINLY)).toBe(70);
    // Whoever has grown faster isn't more fragile for it.
    const top = grownAt(levels(TOP));
    expect(crashHurts(top.fast, top)).toBeCloseTo(crashHurts(PLAINLY.fast, PLAINLY));
    const { w, run, fly } = scene();
    const trial: Trial = { id: 't', name: 't', line: '', color: 0, start: { x: 0, y: 0, z: 8, yaw: 0 }, gates: [{ x: 50, y: 200, z: 50, dx: 0, dy: 0, dz: 1, r: 2 }, { x: -50, y: 200, z: 50, dx: 0, dy: 0, dz: 1, r: 2 }] as Trial['gates'], limit: 90, silver: 60, gold: 30, platinum: 20 };
    beginRace(w, trial);
    run(260);
    fly(0, 30, 20);
    run(200, { moveY: 127, buttons: BUTTON.sprint });
    expect(w.player.z).toBeLessThan(-55);
    expect(w.player.health).toBe(100);
  });
});

describe('without Focus', () => {
  it('leaps lower, and pays in health', () => {
    const high = (lift: number): [number, number] => {
      const { w, run } = scene();
      w.player.lift = lift;
      let top = 0;
      run(200, { buttons: BUTTON.jump }, () => ((top = Math.max(top, w.player.y)), w.player.vy < 0));
      return [top, 100 - w.player.health];
    };
    const [full, free] = high(1);
    const [weak, paid] = high(0);
    expect(free).toBe(0);
    expect(weak).toBeLessThan(full * 0.7);
    expect(weak).toBeGreaterThan(full * 0.25);
    expect(paid).toBeGreaterThan(2);
    expect(paid).toBeLessThan(10);
  });
  it('sinks at the end of it, and flies on slower at another press, until the body gives up', () => {
    const { w, run, fly, did } = scene();
    fly(0, 200, 0);
    w.player.lift = 0.02;
    run(200, {}, () => !w.player.flying);
    expect([did('sink'), w.player.health]).toEqual([1, 100]);
    run(2);
    run(2, { buttons: BUTTON.jump });
    expect(w.player.flying).toBe(true);
    run(40, { moveY: 127, buttons: BUTTON.sprint });
    expect(Math.hypot(w.player.vx, w.player.vz)).toBeLessThan(weaker(PLAINLY).cruise + 1);
    const before = w.player.health;
    run(60);
    expect(before - w.player.health).toBeGreaterThan(2);
    expect(before - w.player.health).toBeLessThan(8);
    run(60 * 60, {}, () => w.player.gone);
    expect([w.player.gone, w.player.cause]).toEqual([true, 'strain']);
  });
  it('slows time less, at a second press', () => {
    const { w, run } = scene();
    w.player.lift = 0.05;
    run(120, { buttons: BUTTON.listen });
    expect([w.powers.slow, w.player.health]).toEqual([0, 100]);
    w.player.lift = 0;
    run(1);
    run(60, { buttons: BUTTON.listen });
    expect(w.powers.slow).toBeCloseTo(0.6);
    expect(w.player.health).toBeLessThan(98);
  });
  it('costs nothing where the powers are at their strongest, and with god mode', () => {
    for (const w0 of [{ strength: 'full' as const }, {}]) {
      const { w, run, drop } = scene({ ...street, ...w0 });
      w.god = !('strength' in w0);
      drop(250);
      w.player.lift = 0;
      run(200, { buttons: BUTTON.jump });
      w.hurtPlayer(500, 0, 1, 0);
      run(1);
      expect([w.player.health, w.player.gone]).toEqual([100, false]);
    }
    expect(grownAt(levels(TOP)).leap).toBeGreaterThan(PLAINLY.leap);
  });
});

describe('resting', () => {
  it('heals fast for whoever stands still, and slowly for whoever runs', () => {
    const after = (input: Partial<InputFrame>): number => {
      const { w, run } = scene();
      run(1);
      w.hurtPlayer(80, 0, 1, 0);
      run(60 * 5, input);
      return w.player.health;
    };
    expect(after({})).toBe(100);
    const ran = after({ moveX: 60 });
    expect(ran).toBeGreaterThan(20);
    expect(ran).toBeLessThan(40);
  });
});

describe('going down', () => {
  const end = (setup: (s: ReturnType<typeof scene>) => void): ReturnType<typeof scene> => {
    const s = scene();
    setup(s);
    s.run(1);
    s.w.player.health = 1;
    s.w.hurtPlayer(9, 0, 0, 1, 'shot');
    s.log.push(...s.w.happened);
    return s;
  };
  it('leaves a body that falls, and takes the eyes with it', () => {
    const s = end(() => {});
    expect(s.w.fallen?.limp).toBeTruthy();
    const head = (): number => s.w.fallen!.limp!.doll.p[3 * 3 + 1];
    const from = head();
    s.run(150);
    expect(head()).toBeLessThan(from - 0.8);
    expect(s.w.player.y).toBeGreaterThan(-0.2);
    expect(s.w.player.y).toBeLessThan(0.3);
    expect(s.did('out')).toBe(1);
    expect(s.w.player.health).toBe(0);
  });
  it('lets whoever flies go on falling the way they went', () => {
    const s = end(({ fly, run }) => {
      fly(0, 60, 40);
      run(60, { moveY: 127 });
    });
    const { z } = s.w.player;
    s.run(60);
    expect(s.w.player.z).toBeLessThan(z - 8);
    expect(s.w.player.y).toBeLessThan(56);
    for (const n of s.w.fallen!.limp!.doll.p) expect(Number.isFinite(n)).toBe(true);
  });
  it('goes the same way every time', () => {
    const where = (): number[] => {
      const s = end(() => {});
      s.run(120);
      return [...s.w.fallen!.limp!.doll.p];
    };
    expect(where()).toEqual(where());
  });
});

it('turns a speed into a height', () => expect(dropOf(19)).toBeCloseTo(9.5));
