import { expect, test } from 'vitest';
import { Behind } from '../src/app/behind.ts';
import { box } from '../src/content/shape.ts';
import { newPlayer } from '../src/sim/player.ts';
import { Space } from '../src/sim/solid.ts';

const floor = [box(-20, -1, -20, 20, 0, 20, 'trim')];
const open = new Space(floor, []);
const eyes = { x: 0, y: 11.62, z: 0, yaw: 0, pitch: 0, roll: 0 };
const feet = { x: 0, y: 10, z: 0 };
const run = (b: Behind, p: ReturnType<typeof newPlayer>, space: Space, frames: number, level = 0): ReturnType<Behind['look']> => {
  let view = b.look(eyes, feet, p, space, level, 1, 1 / 60);
  for (let i = 1; i < frames; i++) view = b.look(eyes, feet, p, space, level, 1, 1 / 60);
  return view;
};
const flier = (): ReturnType<typeof newPlayer> => Object.assign(newPlayer(0, 10, 0, 0), { grounded: false, flying: true });

test('the view leaves your head when you fly, and comes back when you stand', () => {
  const [b, p, space] = [new Behind(), flier(), open];
  expect(run(b, p, space, 60).z).toBeGreaterThan(2.5);
  // Falling out of the sky, you still see yourself.
  p.flying = false;
  expect(run(b, p, space, 60).body?.shown).toBe(true);
  p.grounded = true;
  const home = run(b, p, space, 60);
  expect(home.body).toBeUndefined();
  expect([home.x, home.y, home.z]).toEqual([0, 11.62, 0]);
});

test('a wall behind you never hides you', () => {
  const view = run(new Behind(), flier(), new Space([...floor, box(-9, 0, 1.5, 9, 40, 2, 'trim')], []), 120);
  expect(view.z).toBeLessThan(1.5 - 0.2);
  expect(view.z).toBeGreaterThan(0.2);
});

test('whoever likes their own eyes better keeps them', () => {
  const view = run(new Behind(), flier(), open, 60, 2);
  expect(view.body).toBeUndefined();
  expect(view.z).toBe(0);
});
