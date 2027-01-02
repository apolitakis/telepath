import { expect, test } from 'vitest';
import { aimed, type Off } from '../src/app/aim.ts';
import { KINDS } from '../src/content/index.ts';
import { BUTTON, STILL } from '../src/sim/input.ts';
import type { Cast } from '../src/sim/people.ts';
import { mindAhead } from '../src/sim/spike.ts';
import { createWorld, eyesOf, step, type Place, type World } from '../src/sim/world.ts';

/** A street with a wall across it at z = -20, and a post between you and that, a little to the left. */
const street: Place = { boxes: [{ x0: -40, y0: -1, z0: -40, x1: 40, y1: 0, z1: 40, skin: 'paving' }, { x0: -40, y0: 0, z0: -21, x1: 40, y1: 9, z1: -20, skin: 'plaster' }, { x0: -9, y0: 0, z0: 2, x1: -5, y1: 4, z1: 3, skin: 'plaster' }], doors: [], start: { x: 0, y: 0, z: 8, yaw: 0 } };
const scene = (people: Cast[] = [], x = 0): World => createWorld(street, 'aim', { id: 't', name: 't', people, start: { x, y: 0, z: 8, yaw: 0 } }, KINDS);
const SHOULDER: Off = { right: 0.56, up: 0.1, back: 2.3 };
const guard = (x: number, z: number): Cast => ({ kind: 'guard', at: [x, 0, z], yaw: 180, side: 'none' });

/** Where a line from the camera and one from the eyes are after so many meters. */
const along = (from: readonly number[], yaw: number, pitch: number, t: number): number[] => [from[0] - Math.sin(yaw) * Math.cos(pitch) * t, from[1] + Math.sin(pitch) * t, from[2] - Math.cos(yaw) * Math.cos(pitch) * t];

test.each([[0, 0], [0.4, 0.1], [-0.7, 0.02], [0.2, -0.25]])('your eyes aim at the very spot on a wall that the crosshair covers (%f, %f)', (yaw, pitch) => {
  const w = scene();
  const { yaw: y, pitch: p, far } = aimed(w, SHOULDER, yaw, pitch);
  const at = along(eyesOf(w), y, p, far);
  const [s, c, flat, rise] = [Math.sin(yaw), Math.cos(yaw), Math.cos(pitch), Math.sin(pitch)];
  const [ex, ey, ez] = eyesOf(w);
  const cam = [ex + 0.56 * c + 0.1 * s * rise + 2.3 * s * flat, ey + 0.1 * flat - 2.3 * rise, ez - 0.56 * s + 0.1 * c * rise + 2.3 * c * flat];
  // The spot lies on the camera's line, and on something solid.
  const t = Math.hypot(at[0] - cam[0], at[1] - cam[1], at[2] - cam[2]);
  along(cam, yaw, pitch, t).forEach((v, i) => expect(v).toBeCloseTo(at[i], 4));
  expect(Math.min(Math.abs(at[2] + 20), Math.abs(at[1]))).toBeLessThan(1e-3);
});

test('somebody near under the crosshair is who a power finds, and without that turn it would miss', () => {
  const w = scene([guard(0.56, 5)]);
  const { yaw, pitch } = aimed(w, SHOULDER, 0, 0, 0);
  expect(mindAhead(w, { ...STILL, yaw, pitch, help: 0 })?.id).toBe(1);
  // Aim help goes on meaning the same: nearly on them is on them.
  const near = aimed(w, SHOULDER, 0.2, 0, 0.1);
  expect(mindAhead(w, { ...STILL, yaw: near.yaw, pitch: near.pitch, help: 0.1 })?.id).toBe(1);
  expect(mindAhead(w, { ...STILL, yaw: 0, pitch: 0, help: 0 })).toBeNull();
});

test('the nearer of two is meant, and never somebody between the camera and you', () => {
  const w = scene([guard(0.56, -4), guard(0.56, 4), guard(0.56, 9.4)]);
  expect(aimed(w, SHOULDER, 0, 0).far).toBeLessThan(4.5);
  expect(aimed(w, SHOULDER, 0, 0).far).toBeGreaterThan(3.2);
});

test('it says so when a corner is in your way and not in the camera’s', () => {
  const w = scene([], -5.4);
  expect(aimed(w, SHOULDER, 0, 0).blocked).toBe(true);
  expect(aimed(scene(), SHOULDER, 0, 0).blocked).toBe(false);
});

test('feet go where the camera looks, whatever the eyes aim at', () => {
  const [a, b] = [scene(), scene()];
  for (let i = 0; i < 40; i++) {
    step(a, { ...STILL, moveY: 127, yaw: 0.3 });
    step(b, { ...STILL, moveY: 127, yaw: 0.9, way: { yaw: 0.3, pitch: 0 } });
  }
  expect([b.player.x, b.player.z]).toEqual([a.player.x, a.player.z]);
  expect(b.player.yaw).toBe(0.9);
  for (const w of [a, b]) Object.assign(w.player, { flying: true, grounded: false, y: 5 });
  for (let i = 0; i < 20; i++) {
    step(a, { ...STILL, moveY: 127, yaw: 0.3, pitch: 0.2, buttons: BUTTON.jump });
    step(b, { ...STILL, moveY: 127, yaw: 0.9, pitch: 0, way: { yaw: 0.3, pitch: 0.2 }, buttons: BUTTON.jump });
  }
  expect(b.player.y).toBe(a.player.y);
});
