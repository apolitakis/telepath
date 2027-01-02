import { describe, expect, it } from 'vitest';
import { fracture } from '../src/render/fracture.ts';
import { KINDS } from '../src/content/index.ts';
import { BUTTON, STILL } from '../src/sim/input.ts';
import type { Cast } from '../src/sim/people.ts';
import { Rng } from '../src/sim/rng.ts';
import { createWorld, step, type Happening, type Place } from '../src/sim/world.ts';

const street: Place = { boxes: [{ x0: -40, y0: -1, z0: -40, x1: 40, y1: 0, z1: 40, skin: 'paving' }], doors: [], start: { x: 0, y: 0, z: 0, yaw: 0 }, air: { x0: -30, z0: -30, x1: 30, z1: 30, top: 90 } };

/** Falls from so many meters up, and tells what came of it. */
function fall(up: number, people: Cast[] = [], buttons = 0) {
  const w = createWorld(street, 'fall', { id: 't', name: 't', people, start: street.start }, KINDS);
  [w.powers.left, w.powers.right] = ['hold', 'push'];
  Object.assign(w.player, { y: up, grounded: false });
  const log: Happening[] = [];
  for (let i = 0; i < 400 && !log.some((e) => e.what === 'land' || e.what === 'slam'); i++) {
    step(w, { ...STILL, buttons: i > 2 ? buttons : 0 });
    log.push(...w.happened);
  }
  return { w, craters: log.filter((e) => e.what === 'crater') };
}

describe('Ground that breaks', () => {
  it('holds under a step down, and breaks once under a long fall, more the longer it was', () => {
    expect(fall(4).craters).toHaveLength(0);
    const [low, high] = [fall(12).craters, fall(60).craters];
    expect(low).toHaveLength(1);
    expect(high).toHaveLength(1);
    expect(high[0].how).toBeGreaterThan(low[0].how * 1.5);
    expect(high[0].y).toBeCloseTo(0, 1);
  });
  it('breaks as much when you throw yourself down from high up as when you only fall', () => {
    const [thrown, fell] = [fall(60, [], BUTTON.crouch).craters, fall(60).craters];
    expect(thrown).toHaveLength(1);
    expect(thrown[0].how).toBeGreaterThanOrEqual(fell[0].how);
  });
  it('takes the feet from under whoever stands close, and nobody farther off', () => {
    const at = (x: number): Cast => ({ kind: 'guard', at: [x, 0, 0], yaw: 0, side: 'none' });
    const { w } = fall(60, [at(1.5), at(14)]);
    step(w, STILL);
    expect(w.people.map((p) => p.down || p.limp !== null)).toEqual([true, false]);
  });
});

describe('A fracture', () => {
  it('has sound numbers that stay near the blow, and plates only where the blow was hard', () => {
    for (let i = 0; i < 24; i++) {
      const rng = new Rng(`fracture ${i}`, 'looks');
      const wide = 1.15 + i * 0.26;
      const f = fracture(wide, () => rng.next());
      const ends = f.cracks.flatMap((c) => c.slice(0, 4));
      expect(f.cracks.length).toBeGreaterThan(10);
      expect([...f.cracks.flat(), ...f.plates, ...f.lips.flat()].every(Number.isFinite)).toBe(true);
      expect(Math.max(...ends.map(Math.abs))).toBeLessThan(1.2);
      expect(f.plates.length % 9).toBe(0);
      expect(f.plates.length > 0).toBe(wide >= 1.7);
    }
  });
});
