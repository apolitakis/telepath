import { describe, expect, it } from 'vitest';
import { BLOCK, BLOCK_AIR, DISTRICT, DISTRICT_DOORS, DISTRICT_SITUATIONS, DOORS, farBoxes, KINDS, MILE_AIR, START } from '../src/content/index.ts';
import { BOARD, SKY, SKYDECK } from '../src/content/skydeck.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { grownAt, levels } from '../src/sim/growth.ts';
import { movePlayer, newPlayer, PLAIN, type Player } from '../src/sim/player.ts';
import { Rng } from '../src/sim/rng.ts';
import { Space } from '../src/sim/solid.ts';
import { createWorld, step, type Place, type World } from '../src/sim/world.ts';

const CITY: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: { x: 0, y: -0.15, z: -40, yaw: 0 }, air: MILE_AIR, far: farBoxes(), reach: [-68, -56, 68, 56, 12] };
const city = (at: Partial<Place['start']> = {}): World => createWorld({ ...CITY, start: { ...CITY.start, ...at } }, 'flight');
const run = (w: World, ticks: number, input: Partial<InputFrame> = {}): string[] => {
  const heard: string[] = [];
  for (let i = 0; i < ticks; i++) {
    step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
    heard.push(...w.happened.map((e) => e.what));
  }
  return heard;
};
const off = (w: World): void => {
  run(w, 2, { buttons: BUTTON.jump });
  run(w, 14);
  run(w, 2, { buttons: BUTTON.jump });
};

describe('flying', () => {
  it('starts with a second press of jump, and not with the one that waits for the ground', () => {
    const w = city();
    off(w);
    expect(w.player.flying).toBe(true);
    const late = city();
    run(late, 2, { buttons: BUTTON.jump });
    while (late.player.vy > -5.9) run(late, 1);
    run(late, 1, { buttons: BUTTON.jump });
    run(late, 6);
    expect(late.player.flying).toBe(false);
    expect(late.player.vy).toBeGreaterThan(0);
  });

  it('gets to the roof of the tower from the street, with lift to spare', () => {
    const w = city();
    off(w);
    let ticks = 0;
    while (w.player.y < SKYDECK + 3 && ticks++ < 60 * 9) run(w, 1, { buttons: BUTTON.sprint, moveY: 127, pitch: 1.45, yaw: -0.05 });
    expect(w.player.y).toBeGreaterThan(SKYDECK + 2);
    expect(w.player.lift).toBeGreaterThan(0.2);
    for (let i = 0; i < 600 && !w.player.grounded; i++) {
      const [dx, dz] = [20.75 - w.player.x, -32 - w.player.z];
      run(w, 1, { yaw: Math.atan2(-dx, -dz), pitch: 0, moveY: Math.hypot(dx, dz) > 2 ? 127 : 0, buttons: Math.hypot(dx, dz) < 2 ? BUTTON.crouch : 0 });
    }
    expect(w.player.y).toBeGreaterThan(SKYDECK - 0.5);
    expect(w.player.flying).toBe(false);
    run(w, 200);
    expect(w.player.lift).toBe(1);
  });

  it('swings around the board when it comes up under it, however it steers', () => {
    for (const [x, z, yaw, pitch] of [[0.9, -1.6, 0, 0.6], [0.8, -1.6, 0, 0.8], [0.4, -2.2, 0.3, 0.7], [0.8, -0.5, 0, 1.2], [1.5, -2.6, 0.2, 0.9], [-2, -2, 0, 0.9], [4, -2.5, 0, 0.6]]) {
      const w = city({ x: BOARD.x0 + x, y: SKYDECK - 9, z: BOARD.out + z, yaw });
      w.player.flying = true;
      w.player.grounded = false;
      let ticks = 0;
      while (w.player.y < SKYDECK + 1.2 && ticks++ < 240) run(w, 1, { moveY: 127, yaw, pitch });
      expect(w.player.y, `from ${x}, ${z}`).toBeGreaterThan(SKYDECK + 1);
    }
  });

  it('sails over a rail and the edge of a roof', () => {
    const w = city({ x: BOARD.x0 - 1.4, y: SKYDECK - 0.2, z: BOARD.out, yaw: 0 });
    w.player.flying = true;
    w.player.grounded = false;
    run(w, 90, { moveY: 127 });
    expect(w.player.z).toBeLessThan(SKY.z + SKY.deep - 1.5);
  });

  it('gets to the roof without hurrying too', () => {
    const w = city();
    off(w);
    let ticks = 0;
    while (w.player.y < SKYDECK + 3 && ticks++ < 60 * 20) run(w, 1, { buttons: BUTTON.jump });
    expect(w.player.y).toBeGreaterThan(SKYDECK + 2);
    expect(w.player.lift).toBeGreaterThan(0.2);
  });

  it('reaches the top of a 350 meter tower with one rest on the way', () => {
    const [half, top] = [180, 350];
    const boxes = [[half, 12], [top, 0]].map(([y, x]) => ({ x0: x - 6, y0: y - 1, z0: -6, x1: x + 6, y1: y, z1: 6, skin: 'roof' as const }));
    const open = { x0: -60, z0: -60, x1: 60, z1: 60, top: 420 };
    const w = createWorld({ boxes: [{ x0: -60, y0: -1, z0: -60, x1: 60, y1: 0, z1: 60, skin: 'roof' as const }, ...boxes], doors: [], start: { x: -20, y: 0, z: 0, yaw: 0 }, air: open }, 'high');
    for (const roof of [half, top]) {
      w.player.lift = 1;
      if (!w.player.flying) off(w);
      let ticks = 0;
      while (w.player.y < roof + 2 && ticks++ < 60 * 40) run(w, 1, { buttons: BUTTON.jump });
      expect(w.player.y).toBeGreaterThan(roof + 1);
      expect(w.player.lift).toBeGreaterThan(0);
    }
  });

  it('ends when nobody is sure anymore, and comes back by standing', () => {
    const w = city();
    off(w);
    const heard = run(w, 60 * 40, { buttons: 0, moveX: 40 });
    expect(heard).toContain('sink');
    run(w, 400);
    expect(w.player.grounded).toBe(true);
    expect(w.player.lift).toBe(1);
  });

  it('skims over the street at speed and lands when left alone', () => {
    const w = city();
    off(w);
    run(w, 60, { buttons: BUTTON.sprint, moveY: 127, yaw: Math.PI, pitch: -0.3 });
    expect(w.player.flying).toBe(true);
    run(w, 200);
    expect(w.player.grounded).toBe(true);
  });

  it('holds both hands', () => {
    const w = city();
    w.powers.left = 'take';
    off(w);
    const heard = run(w, 30, { buttons: BUTTON.spike | BUTTON.left });
    expect(heard).not.toContain('cast');
    expect(heard).not.toContain('fizzle');
  });

  it.each(['crossing', 'plaza'])('never leaves %s or ends up inside a wall', (map) => {
    const plaza = map === 'plaza';
    const air = plaza ? BLOCK_AIR : MILE_AIR;
    const w = plaza ? createWorld({ boxes: BLOCK, doors: DOORS, start: START, air }, 'a') : createWorld(CITY, 'a', DISTRICT_SITUATIONS[1], KINDS);
    w.mercy = true;
    const rng = new Rng(map, 'world');
    let input = STILL;
    let high = 0;
    for (let i = 0; i < 60 * 150; i++) {
      if (i % 24 === 0) input = { moveX: Math.round(rng.range(-127, 127)), moveY: Math.round(rng.range(20, 127)), yaw: rng.range(-3, 3), pitch: rng.range(-0.8, 1.2), buttons: [BUTTON.sprint, BUTTON.dash, BUTTON.jump, BUTTON.crouch].filter(() => rng.range(0, 1) < 0.35).reduce((a, b) => a | b, 0) };
      w.player.lift = Math.max(w.player.lift, 0.5);
      step(w, input);
      const p = w.player;
      high = Math.max(high, p.y);
      if (p.x < air.x0 - 0.01 || p.x > air.x1 + 0.01 || p.z < air.z0 - 0.01 || p.z > air.z1 + 0.6 || p.y > air.top + 1 || p.y < -6) throw new Error(`Out at ${p.x}, ${p.y}, ${p.z}, tick ${i}`);
      if (!p.climb && !w.space.fits(p.x, p.y + 0.35, p.z, p.r * 0.8, p.h - 0.4)) throw new Error(`Inside a wall at ${p.x}, ${p.y}, ${p.z}, tick ${i}`);
    }
    expect(high).toBeGreaterThan(20);
  });
});

/** From a hover, as Alex asked on 2 January: gentle enough to line up with something and set down, however strong you are. */
describe.each([0, 10, 20])('flying from a hover with every stat at level %i', (level) => {
  const air = { x0: -900, z0: -900, x1: 900, z1: 900, top: 900 };
  const floor = { x0: -900, y0: -1, z0: -900, x1: 900, y1: 0, z1: 900, skin: 'roof' as const };
  /** A beam two steps deep, twenty meters up, five meters ahead. */
  const space = new Space([floor, { x0: -4, y0: 19, z0: -6.6, x1: 4, y1: 20, z1: -5, skin: 'roof' as const }], []);
  const gait = { ...PLAIN, grown: grownAt(levels(level)) };
  const hangs = (y: number): Player => Object.assign(newPlayer(0, y, 0, 0), { flying: true, grounded: false, flown: 99 });
  const go = (p: Player, ticks: number, input: Partial<InputFrame> = {}): Player => {
    for (let i = 0; i < ticks; i++) movePlayer(space, p, { ...STILL, yaw: 0, pitch: 0, ...input }, gait, () => {}, air);
    return p;
  };

  it('moves a step for a tap, and comes to rest', () => {
    const p = go(hangs(200), 15, { moveY: 127 });
    expect(-p.vz).toBeLessThan(4);
    go(p, 90);
    expect(-p.z).toBeGreaterThan(0.5);
    expect(-p.z).toBeLessThan(1.3);
    expect(Math.abs(p.vz)).toBeLessThan(0.1);
  });

  it('still gets going when you mean it, and at once with Sprint', () => {
    expect(-go(hangs(200), 120, { moveY: 127 }).vz).toBeGreaterThan(gait.grown.cruise * 0.9);
    expect(-go(hangs(200), 60, { moveY: 127, buttons: BUTTON.sprint }).vz).toBeGreaterThan(gait.grown.fast * 0.9);
    expect(-go(hangs(200), 240, { moveY: 64 }).vz).toBeGreaterThan(gait.grown.cruise * 0.45);
  });

  it('brakes within a street when you pull back', () => {
    const p = go(hangs(200), 180, { moveY: 127, buttons: BUTTON.sprint });
    const from = p.z;
    for (let i = 0; i < 120 && p.vz < -1; i++) go(p, 1, { moveY: -127 });
    expect(from - p.z).toBeLessThan(12);
  });

  it('lands on a beam with a push, a wait and the button for down', () => {
    const p = hangs(23);
    while (p.z > -4) go(p, 1, { moveY: 127 });
    go(p, 40);
    let hard = 0;
    for (let i = 0; i < 200 && p.flying; i++) {
      hard = -p.vy;
      go(p, 1, { buttons: BUTTON.crouch });
    }
    expect(p.y).toBeCloseTo(20);
    expect(p.grounded).toBe(true);
    expect(hard).toBeLessThan(6);
  });
});
