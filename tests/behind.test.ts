import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { Behind } from '../src/app/behind.ts';
import { steer } from '../src/app/steer.ts';
import { Flier } from '../src/render/flier.ts';
import { STILL } from '../src/sim/input.ts';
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

test.each([[1, 'right'], [-1, 'left']])('a turn rolls the body into it like a plane, and the horizon the other way (%i, %s)', (side) => {
  const [b, p, body] = [new Behind(), flier(), new Flier()];
  let yaw = 0;
  let view = b.look(eyes, feet, p, open, 0, 1, 1 / 60);
  for (let i = 0; i < 60; i++) {
    yaw -= side * 1.5 / 60;
    [p.vx, p.vz] = [-Math.sin(yaw) * 19, -Math.cos(yaw) * 19];
    view = b.look({ ...eyes, yaw }, feet, p, open, 0, 1, 1 / 60);
    body.update(p, view.body!, yaw, 0, 1 / 60);
  }
  // The shoulder inside the turn is the lower one, by half a right angle at least.
  const shoulder = new Vector3(side, 0, 0).applyQuaternion(body.turn);
  expect(shoulder.y).toBeLessThan(-0.7);
  // The body lies flat, without any boost, and its back is up.
  expect(Math.abs(new Vector3(0, 1, 0).applyQuaternion(body.turn).y)).toBeLessThan(0.25);
  expect(new Vector3(0, 0, 1).applyQuaternion(body.turn).y).toBeGreaterThan(0.1);
  expect(view.roll * side).toBeLessThan(-0.1);
});

test('leaning aside at speed turns you, and hanging in place it only drifts', () => {
  const p = flier();
  const from = { ...STILL, moveX: 127, moveY: 0 };
  expect(steer(p, from, 1 / 60)).toEqual({ input: from, turn: 0 });
  p.vz = -19;
  const { input, turn } = steer(p, { ...STILL, moveX: 90, moveY: 90 }, 1 / 60);
  expect(turn).toBeLessThan(0);
  expect(input.moveX).toBeLessThan(40);
  expect(input.moveY).toBeGreaterThan(110);
});

const walker = (): ReturnType<typeof newPlayer> => newPlayer(0, 0, 0, 0);
const stand = (b: Behind, space: Space, frames: number, foot: Partial<Parameters<Behind['look']>[7]> = {}, at = { x: 0, z: 0, pitch: 0 }): ReturnType<Behind['look']> => {
  const [p, head, soles] = [walker(), { ...eyes, ...at, y: 1.62 }, { x: at.x, y: 0, z: at.z, tall: 1.62 }];
  let view = head as ReturnType<Behind['look']>;
  for (let i = 0; i < frames; i++) view = b.look(head, soles, p, space, 0, 1, 1 / 60, { level: 1, aims: 0, own: false, ...foot });
  return view;
};

test('on foot the view stays in your head unless you ask for the other one', () => {
  expect(stand(new Behind(), open, 60, { level: 0 }).body).toBeUndefined();
  const [near, far, gun] = [{}, { level: 2 }, { aims: 1 }].map((foot) => stand(new Behind(), open, 90, foot));
  expect(near.body?.shown).toBe(true);
  expect(near.x).toBeGreaterThan(0.4);
  expect(far.z).toBeGreaterThan(near.z + 1);
  expect(gun.z).toBeLessThan(near.z - 0.5);
  // Somebody else's eyes are not for looking at yourself.
  const b = new Behind();
  stand(b, open, 60);
  expect(stand(b, open, 60, { own: true }).body).toBeUndefined();
  expect(b.off).toBeNull();
});

test('a wall at your back pushes the camera in beside you, one at your right over the other shoulder', () => {
  const back = stand(new Behind(), new Space([...floor, box(-9, 0, 0.35, 9, 4, 1, 'trim')], []), 90);
  expect(back.z).toBeLessThan(0.2);
  expect(back.x).toBeGreaterThan(0.4);
  expect(back.body?.shown).toBe(true);
  const right = stand(new Behind(), new Space([...floor, box(0.35, 0, -9, 1, 4, 9, 'trim')], []), 120);
  expect(right.x).toBeLessThan(-0.4);
  expect(right.z).toBeGreaterThan(2);
});

test('in a cupboard it goes back into your head, and out again when there is room', () => {
  const cupboard = new Space([...floor, box(-1, 0, 0.35, 1, 3, 1, 'trim'), box(0.35, 0, -1, 1, 3, 1, 'trim'), box(-1, 0, -1, -0.35, 3, 1, 'trim')], []);
  const b = new Behind();
  expect(stand(b, cupboard, 90).body).toBeUndefined();
  expect(stand(b, open, 90).body?.shown).toBe(true);
});

test('wherever you look and stand, the camera never ends in a wall', () => {
  const walls = [box(-2, 0, -2, -1.5, 3, 2, 'trim'), box(1.2, 0, -2, 1.6, 3, 2, 'trim'), box(-2, 0, 1.4, 2, 3, 1.8, 'trim'), box(-2, 2.5, -2, 2, 2.8, 2, 'trim')];
  const room = new Space([...floor, ...walls], []);
  for (const x of [-1.1, 0, 0.8]) for (const z of [-1, 0, 1]) for (let yaw = 0; yaw < 6.2; yaw += 0.7) for (const pitch of [-1.2, -0.4, 0.5, 1.3]) {
    const b = new Behind();
    const view = stand(b, room, 45, {}, { x, z, pitch, yaw } as never);
    expect([...floor, ...walls].some((w) => view.x > w.x0 && view.x < w.x1 && view.y > w.y0 && view.y < w.y1 && view.z > w.z0 && view.z < w.z1), `${x} ${z} ${yaw} ${pitch}`).toBe(false);
  }
});

test('in a narrow corridor it looks over your head, and never through it', () => {
  const walls = [box(-0.7, 0, -20, -0.5, 4, 20, 'trim'), box(0.5, 0, -20, 0.7, 4, 20, 'trim')];
  const hall = new Space([...floor, ...walls], []);
  const view = stand(new Behind(), hall, 90);
  expect(view.z).toBeGreaterThan(1.5);
  expect(view.y).toBeGreaterThan(1.62 + 0.4);
});
