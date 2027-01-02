import { describe, expect, it } from 'vitest';
import { BUTTON } from '../src/sim/input.ts';
import type { Player } from '../src/sim/player.ts';
import { Space } from '../src/sim/solid.ts';
import type { Box } from '../src/sim/types.ts';
import { danger, read } from '../src/ui/gauges.ts';

const wall: Box = { x0: -40, y0: 0, z0: -32, x1: 40, y1: 90, z1: -30, skin: 'roof' };
const ground: Box = { x0: -90, y0: -1, z0: -90, x1: 90, y1: 0, z1: 90, skin: 'road' };
const space = new Space([wall, ground], []);
const flyer = (at: Partial<Player>): Player => ({ x: 0, y: 30, z: 0, vx: 0, vy: 0, vz: 0, r: 0.35, h: 1.8, flying: true, held: 0, ...at }) as Player;

describe('flight instruments', () => {
  it('read north at yaw 0 and count up to the right', () => {
    expect(read(flyer({ vz: -19 }), 0).heading).toBe(0);
    expect(read(flyer({}), -Math.PI / 2).heading).toBeCloseTo(90);
    expect(read(flyer({}), Math.PI / 2 + Math.PI * 4).heading).toBeCloseTo(270);
    expect(read(flyer({ vz: -19 }), 0).knots).toBeCloseTo(36.9, 1);
    expect(read(flyer({ vy: 10 }), 0).climb).toBeCloseTo(1968.5, 0);
  });

  it('warn about a second before a wall, and not along it, far from it or when you already turn away', () => {
    expect(danger(space, flyer({ z: -8, vz: -34 }), 0, 0)).toBe(true);
    expect(danger(space, flyer({ z: 40, vz: -34 }), 0, 0)).toBe(false);
    expect(danger(space, flyer({ z: -28, vx: 34, vz: -4 }), -Math.PI / 2, 0)).toBe(false);
    expect(danger(space, flyer({ z: 2, vz: -34 }), -Math.PI * 0.75, 0)).toBe(false);
    expect(danger(space, flyer({ z: -18, vz: -12 }), 0, 0)).toBe(false);
  });

  it('warn of the ground in a dive, unless you land on purpose', () => {
    const dive = { z: 40, y: 18, vy: -30 };
    expect(danger(space, flyer(dive), 0, -1.5)).toBe(true);
    expect(danger(space, flyer({ ...dive, held: BUTTON.crouch }), 0, -1.5)).toBe(false);
  });
});
