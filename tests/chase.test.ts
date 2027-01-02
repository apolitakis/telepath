import { expect, test } from 'vitest';
import { DISTRICT, DISTRICT_DOORS, DISTRICT_SITUATIONS, DISTRICT_START, farBoxes, KINDS, MILE_AIR, mileWalks, RESPONSE } from '../src/content/index.ts';
import { mile } from '../src/content/mile/index.ts';
import { want } from '../src/sim/alarm.ts';
import { BUTTON, STILL } from '../src/sim/input.ts';
import { createWorld, step, type Place, type World } from '../src/sim/world.ts';

const place: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: DISTRICT_START, reach: [-68, -56, 68, 56, 12], air: MILE_AIR, far: farBoxes(), walks: mileWalks() };
const { ns, ew } = mile();
const street = { x: ns[3].at, z: ew[6].at - 12 };

/** Blocks away from the crossing, with the police already after you. */
function hunted(level: number): World {
  const w = createWorld(place, 'chase', DISTRICT_SITUATIONS[0], KINDS);
  w.alarm.response = RESPONSE;
  Object.assign(w.player, { ...street, y: 0, vx: 0, vy: 0, vz: 0 });
  want(w, level);
  for (let i = 0; i < 900; i++) {
    step(w, STILL);
    w.player.health = 100;
  }
  return w;
}
const far = (w: World, o: { x: number; z: number }): number => Math.hypot(o.x - w.player.x, o.z - w.player.z);

test('police come several blocks out, and keep up with somebody who runs down a street', () => {
  const w = hunted(5);
  let silence = 0;
  for (let i = 0; i < 2400; i++) {
    step(w, { ...STILL, moveY: 127, buttons: BUTTON.sprint });
    w.player.health = 100;
    silence += w.happened.filter((e) => e.what === 'silence').length;
  }
  expect(Math.abs(w.player.z - street.z)).toBeGreaterThan(200);
  expect(far(w, w.alarm.vehicles.find((v) => v.kind === 'gunship')!)).toBeLessThan(45);
  // Those left behind went home, which isn't the same as a squad that was beaten.
  expect(w.people.filter((p) => p.police && !p.gone && far(w, p) > 200)).toEqual([]);
  expect(w.people.some((p) => p.police && !p.gone && !p.aboard && far(w, p) < 110)).toBe(true);
  expect(silence).toBe(0);
// Alone it takes 80 seconds in the cloud, and more with the build beside it.
}, 240_000);

test('a gunship follows a flight down a street, and loses you behind a corner', () => {
  const w = hunted(4);
  const at = { ...street, y: 24 };
  const hold = (ticks: number, dx: number, dz: number): void => {
    for (let i = 0; i < ticks; i++) {
      at.x += dx;
      at.z += dz;
      Object.assign(w.player, { ...at, vx: dx * 60, vy: 0, vz: dz * 60 });
      step(w, STILL);
      w.player.health = 100;
    }
  };
  hold(1200, 0, -0.2);
  expect(far(w, w.alarm.vehicles.find((v) => v.kind === 'gunship')!)).toBeLessThan(45);
  // Out of everybody's sight, in a street two blocks over.
  Object.assign(at, { x: ns[5].at, y: 0, z: ew[2].at + 30 });
  const { level, points } = w.alarm;
  hold(2100, 0, 0);
  expect(w.alarm.points).toBeLessThan(points);
  expect(w.alarm.level).toBeLessThan(level);
}, 240_000);
