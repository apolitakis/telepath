import { describe, expect, it } from 'vitest';
import { aboard, carried, carAt, DISTRICT, DISTRICT_DOORS, farBoxes, MILE_AIR, mileComes, struck } from '../src/content/index.ts';
import { FLOOR, LEG, LOOP, railBoxes, railTakes, STATIONS, trackAt, trainAt, WAIT } from '../src/content/rail.ts';
import { mile } from '../src/content/mile/index.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { Space } from '../src/sim/solid.ts';
import { createWorld, step, type Place, type World } from '../src/sim/world.ts';

const CITY: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: { x: 0, y: FLOOR, z: -130, yaw: 0 }, air: MILE_AIR, far: farBoxes(), reach: [-68, -56, 68, 56, 12], comes: mileComes, aboard, carried, struck };
const at = (x: number, y: number, z: number, sky: number): World => {
  const w = createWorld({ ...CITY }, 'rail');
  w.sky = sky;
  Object.assign(w.player, { x, y, z });
  return w;
};
const run = (w: World, seconds: number, input: Partial<InputFrame> = {}): void => { for (let i = 0; i < seconds * 60; i++) step(w, { ...STILL, yaw: 0, pitch: 0, ...input }); };

describe('the line', () => {
  it('closes, and never jumps', () => {
    for (let s = 0; s < LOOP; s += 0.5) {
      const [a, b] = [trackAt(s), trackAt(s + 0.5)];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(0.5, 2);
      expect(Math.cos(Math.atan2(b.x - a.x, b.z - a.z) - a.yaw)).toBeGreaterThan(0.999);
    }
    for (let t = 0; t < LEG * 2; t += 0.1) for (const k of [0, 1]) {
      const [a, b] = [trainAt(k, t), trainAt(k, t + 0.1)], went = (((b.s - a.s) % LOOP) + LOOP) % LOOP;
      expect(went).toBeLessThan(1.11);
      expect(Math.abs(went / 0.1 - (a.speed + b.speed) / 2)).toBeLessThan(0.2);
      if (a.open > 0) expect(a.speed).toBe(0);
    }
  });
  it('touches no house, no sign of the crossing and nothing in the streets', () => {
    const own = new Set(railBoxes().map((b) => JSON.stringify(b)));
    const rest = new Space(DISTRICT, [], farBoxes().filter((b) => !own.has(JSON.stringify(b))));
    for (let s = 0; s < LOOP; s += 1) for (const car of [0, 1]) {
      const c = carAt(s, car);
      for (const u of [-8.3, -4, 0, 4, 8.3]) for (const v of [-1, 1]) {
        const [x, z] = [c.x + u * Math.cos(c.turn) + v * Math.sin(c.turn), c.z - u * Math.sin(c.turn) + v * Math.cos(c.turn)];
        expect(rest.fits(x, FLOOR - 2.05, z, 1.2, 5), `${x.toFixed(1)} ${z.toFixed(1)}`).toBe(true);
      }
    }
    for (const b of railBoxes()) {
      if (b.y0 > 0.5) continue;
      const touched = rest.around(b.x0, b.z0, b.x1, b.z1).filter((o) => o.y1 > 0.05 && o.y0 < b.y1 && o.x1 > b.x0 + 0.01 && o.x0 < b.x1 - 0.01 && o.z1 > b.z0 + 0.01 && o.z0 < b.z1 - 0.01);
      expect(touched, `${b.x0.toFixed(1)} ${b.z0.toFixed(1)}`).toEqual([]);
    }
    expect(mile().lamps.filter((l) => railTakes(l.x, l.z, 0.2))).toEqual([]);
  });
});

describe('a ride', () => {
  it.each(STATIONS.map((s) => [s.name, s.side === 0 ? -1 : 1] as const))('takes you from %s to the other station', (_, s) => {
    // On the platform before the middle door, and in as soon as it opens.
    const w = at(8.8, FLOOR, s * 132.6, 0.5);
    run(w, 3);
    expect(w.aboard).toBeNull();
    for (let i = 0; i < 200 && Math.abs(w.player.z) > 130.2; i++) step(w, { ...STILL, yaw: s < 0 ? Math.PI : 0, pitch: 0, moveY: 127 });
    expect(w.aboard).not.toBeNull();
    run(w, LEG - 1.5);
    expect(w.aboard).not.toBeNull();
    expect(w.player.y).toBeCloseTo(FLOOR, 2);
    expect(w.player.z * s).toBeLessThan(-129);
    expect(Math.abs(w.player.x)).toBeCloseTo(8.8, 1);
    // The doors open on the same side there.
    for (let i = 0; i < 200 && Math.abs(w.player.z) < 132.6; i++) step(w, { ...STILL, yaw: s < 0 ? Math.PI : 0, pitch: 0, moveY: 127 });
    expect(w.aboard).toBeNull();
    expect(w.player.y).toBeCloseTo(FLOOR, 2);
  });
  it('carries whoever stands on the roof, and gives a jump its speed', () => {
    const w = at(5, FLOOR + 2.62, -130, 1);
    run(w, WAIT + 14);
    expect(w.aboard).not.toBeNull();
    expect(w.player.y).toBeCloseTo(FLOOR + 2.62, 2);
    const from = { x: w.player.x, z: w.player.z };
    run(w, 1);
    expect(Math.hypot(w.player.x - from.x, w.player.z - from.z)).toBeGreaterThan(9);
    run(w, 0.5, { buttons: BUTTON.jump });
    expect(w.player.y).toBeGreaterThan(FLOOR + 2.62);
  });
  it('hurts on the track', () => {
    const w = at(60, FLOOR - 1.13, -130, WAIT);
    run(w, 11);
    expect(w.player.health).toBeLessThan(80);
    expect(w.player.gone).toBe(false);
  });
  it('can be reached from the street, over the stairs', () => {
    const w = at(40.4, 0, -138.9, 0);
    for (let i = 0; i < 60 * 12 && w.player.x > 20; i++) step(w, { ...STILL, yaw: Math.PI / 2, pitch: 0, moveY: 127 });
    expect(w.player.y).toBeCloseTo(FLOOR, 2);
  });
});
