import { describe, expect, it } from 'vitest';
import type { Player } from '../src/sim/player.ts';
import { read } from '../src/ui/gauges.ts';

const flyer = (at: Partial<Player>): Player => ({ x: 0, y: 30, z: 0, vx: 0, vy: 0, vz: 0, r: 0.35, h: 1.8, flying: true, held: 0, ...at }) as Player;

describe('flight instruments', () => {
  it('read north at yaw 0 and count up to the right', () => {
    expect(read(flyer({ vz: -19 }), 0).heading).toBe(0);
    expect(read(flyer({}), -Math.PI / 2).heading).toBeCloseTo(90);
    expect(read(flyer({}), Math.PI / 2 + Math.PI * 4).heading).toBeCloseTo(270);
    expect(read(flyer({ vz: -19 }), 0).knots).toBeCloseTo(36.9, 1);
    expect(read(flyer({ vy: 10 }), 0).climb).toBeCloseTo(1968.5, 0);
  });
});
