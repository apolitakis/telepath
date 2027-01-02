import { expect, it } from 'vitest';
import { cityTiles, DISTRICT, DISTRICT_DOORS, farBoxes, KINDS, mileWalks, WATCHES } from '../src/content/index.ts';
import { STILL } from '../src/sim/input.ts';
import type { Person } from '../src/sim/people.ts';
import { Space } from '../src/sim/solid.ts';
import { createWorld, step, type World } from '../src/sim/world.ts';

const [X, Z] = WATCHES[0].at;
const at = (x: number, y: number, z: number): World => {
  const w = createWorld({ boxes: DISTRICT, doors: DISTRICT_DOORS, start: { x, y, z, yaw: 0 }, far: farBoxes(), walks: mileWalks(), reach: [-68, -56, 68, 56, 12], tiles: cityTiles, watches: WATCHES }, 'posts', { id: 'crowd', name: '', people: [], passers: 20 }, KINDS);
  w.god = true;
  return w;
};
const run = (w: World, seconds: number): void => { for (let i = 0; i < seconds * 60; i++) step(w, STILL); };
const guards = (w: World): Person[] => w.people.slice(w.posts!.from, w.posts!.from + w.posts!.many);
const go = (w: World, x: number, y: number, z: number): void => void Object.assign(w.player, { x, y, z, vy: 0 });

it('The Vault has guards on its bridges while you are near, and they stay on them', () => {
  const w = at(0, 0.1, 12);
  run(w, 1);
  expect(guards(w).every((p) => p.gone)).toBe(true);
  go(w, X, 1.3, Z);
  run(w, 1);
  const on = guards(w).map((p) => [p.x, p.y, p.z]);
  expect(guards(w).filter((p) => !p.gone)).toHaveLength(WATCHES[0].people.length);
  let walked = 0;
  for (let s = 0; s < 40; s++) {
    run(w, 1);
    guards(w).forEach((p, i) => { expect(p.y, `guard ${i} after ${s} s`).toBeCloseTo(on[i][1], 1); walked = Math.max(walked, Math.hypot(p.x - on[i][0], p.z - on[i][2])); });
  }
  expect(walked).toBeGreaterThan(12);
  go(w, 0, 0.1, 12);
  run(w, 1);
  expect(guards(w).every((p) => p.gone)).toBe(true);
});

it('Who steps onto their bridge in the open is seen', () => {
  const w = at(X, 50.1, Z - 5);
  run(w, 4);
  expect(guards(w)[0].mind.where.has(0)).toBe(true);
  expect(guards(w).every((p) => p.gone || p.y > 48)).toBe(true);
});

it('Whoever keeps a house has floor under every step of their way', () => {
  const wrong: string[] = [];
  for (const { people } of WATCHES) for (const { at: here, route, kind } of people) {
    const space = new Space([...cityTiles(here[0], here[2]).flat(), ...farBoxes().filter((b) => Math.abs(b.x0 - here[0]) < 200 && Math.abs(b.z0 - here[2]) < 200)], []), to = route?.at(-1) ?? here, far = Math.hypot(to[0] - here[0], to[2] - here[2]);
    for (let s = 0; s <= far; s += 0.5) {
      const [x, z] = [0, 2].map((k) => here[k] + ((to[k] - here[k]) * s) / Math.max(far, 1)), y = space.floor(x, here[1] + 0.4, z, 0.35);
      if (Math.abs(y - here[1]) > 0.25 || !space.fits(x, y + 0.01, z, 0.35, 1.75)) { wrong.push(`${kind} ${here.join(' ')} after ${s} m: ${y.toFixed(2)}`); break; }
    }
  }
  expect(wrong).toEqual([]);
});
