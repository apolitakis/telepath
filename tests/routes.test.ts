import { describe, expect, it } from 'vitest';
import { BLOCK, DOORS, PRIZE, START } from '../src/content/index.ts';
import { UP } from '../src/content/block.ts';
import { Walker, type Waypoint } from '../src/sim/walker.ts';
import { createWorld, step } from '../src/sim/world.ts';

const at = (x: number, y: number, z: number, how?: Waypoint['how']): Waypoint => ({ x, y, z, how });

/** Every way through the block that looks like one. If one of these fails, the block lies to the player. */
const ROUTES: Record<string, { from: Waypoint; way: Waypoint[] }> = {
  'terrace to the noodle bar roof': { from: at(-12, 0, 15), way: [at(-16.6, 1.2, 14), at(-16.3, 2.1, 11), at(-17.8, 2.9, 11.1), at(-17.5, 4.4, 8.8)] },
  'pipe over the passage': { from: at(-24, 4.4, -6), way: [at(-24, 4.95, -9.5), at(-24, 5.2, -12.4)] },
  'pipe bridge through the office window': { from: at(-16, 5.2, -18.3), way: [at(-13, 5.3, -18.3), at(-9, 5.3, -18.3), at(-6.6, UP, -18.3)] },
  'pipe bridge to the office roof': { from: at(-12, 5.3, -18.3), way: [at(-8.7, 5.3, -18.1), at(-8.25, 6.85, -17), at(-7, 8.4, -17.2)] },
  'workshop stairs to its roof': { from: at(29.4, 0, 8.9), way: [at(29.3, 0, 7.2), at(19.4, 5.6, 7.2), at(19.4, 5.6, 4)] },
  'over the plank and down the skylight': { from: at(22.4, 5.6, -17), way: [at(20.8, 7, -17), at(19, 8.1, -17), at(16, 8.35, -17), at(12.8, 8.4, -17), at(10.2, 8.4, -15.4), at(9.2, 8.4, -13.6), at(9.2, UP, -12.6)] },
  'low hole, archive, duct, locked room': {
    from: at(16, 0, -23.8),
    way: [at(14.4, 0, -23.8, 'crouch'), at(12.8, 0, -23.8, 'crouch'), at(12.8, 0, -20), at(12.2, 1.4, -18.3), at(13.2, 2.5, -18.2), at(13.2, UP, -17), at(12.7, UP, -15.8, 'crouch'), at(12, UP, -15, 'crouch')],
  },
  'lower pipe to the side door': { from: at(17.2, 4.2, -21), way: [at(14.6, 4.2, -21)] },
  'office stairs': { from: at(3, 0, -5), way: [at(3, 0, -10), at(2.4, 0, -14), at(2.2, 0, -17), at(0.3, 0, -17.2), at(0.3, 2.2, -24.4), at(4.6, 2.2, -24.4), at(4.6, UP, -16)] },
  'terrace steps': { from: at(-12, 0, 15), way: [at(-17, 1.2, 15)] },
  'noodle counter from the plaza': { from: at(-10, 0, -2), way: [at(-16, 0, -2), at(-19, 0, 0)] },
};

describe('the block', () => {
  it.each(Object.entries(ROUTES))('%s', (_, { from, way }) => {
    const w = createWorld({ boxes: BLOCK, doors: DOORS, start: { ...from, yaw: 0 } }, 'routes');
    const walker = new Walker(way);
    for (let i = 0; i < 60 * 14 && !walker.done; i++) step(w, walker.read(w.player));
    const p = w.player;
    expect(walker.done, `stopped at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)} on the way to ${JSON.stringify(walker.next)}`).toBe(true);
  });

  it('starts in a free place and keeps the prize behind locks', () => {
    const w = createWorld({ boxes: BLOCK, doors: DOORS, start: START }, 'a');
    expect(w.space.fits(START.x, START.y, START.z, 0.3, 1.75)).toBe(true);
    const inside = { x: PRIZE.x + 1.6, y: UP, z: PRIZE.z };
    expect(w.paths.find(START, inside)).toBeNull();
    expect(w.paths.find(START, inside, true)).not.toBeNull();
  });

  it('never lets a random walker out of the block or into a wall', () => {
    const w = createWorld({ boxes: BLOCK, doors: DOORS, start: START }, 'fuzz');
    let input = { moveX: 0, moveY: 127, yaw: 0, pitch: 0, buttons: 0 };
    for (let i = 0; i < 60 * 240; i++) {
      if (i % 25 === 0) input = { moveX: w.rng.int(255) - 127, moveY: w.rng.int(200) - 73, yaw: w.rng.range(-3, 3), pitch: 0, buttons: w.rng.int(32) };
      step(w, input);
      const p = w.player;
      expect(w.happened.some((e) => e.what === 'back'), `fell out near ${p.x}, ${p.z}`).toBe(false);
      if (!p.climb) expect(w.space.fits(p.x, p.y + 0.33, p.z, p.r - 0.04, p.h - 0.35), `in a wall at ${p.x}, ${p.y}, ${p.z}`).toBe(true);
    }
  });

  it('gives the same world for the same keys', () => {
    const run = (): string => {
      const w = createWorld({ boxes: BLOCK, doors: DOORS, start: START }, 'same');
      for (let i = 0; i < 600; i++) step(w, { moveX: 40, moveY: 127, yaw: i / 90, pitch: 0, buttons: i % 70 < 3 ? 3 : 8 });
      return JSON.stringify(w.player);
    };
    expect(run()).toBe(run());
  });
});
