import { expect, test } from 'vitest';
import { aboard, carried, DISTRICT, DISTRICT_DOORS, DISTRICT_SITUATIONS, farBoxes, hookAt, HOISTS, KINDS, MILE_AIR, mileComes, mileWalks, RIDERS, roundOf, sites, struck } from '../src/content/index.ts';
import { BOOM } from '../src/content/cranes.ts';
import { CORE, FLOOR, LOAD, stairsOf } from '../src/content/mile/sites.ts';
import { Space } from '../src/sim/solid.ts';
import { createWorld, step, type Place } from '../src/sim/world.ts';

const all = sites(), far = farBoxes(), space = new Space(DISTRICT, [], far);
const CITY: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: { x: 0, y: 0, z: 0, yaw: 0 }, air: MILE_AIR, far, walks: mileWalks(), reach: [-68, -56, 68, 56, 12], comes: mileComes, aboard, carried, struck, riding: RIDERS, hoists: HOISTS };
const NONE = { moveX: 0, moveY: 0, buttons: 0, yaw: 0, pitch: 0 };

test('a load goes from the yard to the top floor and back with nothing in its way, and so does the arm', () => {
  expect(all.length).toBe(7);
  const caught = new Set<string>();
  for (const { seed, crane: c, turn, top } of all) {
    let last = hookAt(c, 0);
    for (let t = 0; t < roundOf(c); t += 0.25) {
      const h = hookAt(c, t), [w, d] = turn % 180 ? [LOAD.d, LOAD.w] : [LOAD.w, LOAD.d];
      for (const o of space.around(h.x - w, h.z - d, h.x + w, h.z + d)) if (o.y1 > h.y - 0.2 && o.y0 < h.y + 3.4) caught.add(`load of ${seed} at ${h.y.toFixed(0)}: ${o.skin} ${[o.x0, o.y0, o.z0, o.x1, o.y1, o.z1].map((v) => v.toFixed(1)).join(' ')}`);
      for (let u = -BOOM.back; u < c.long; u += 1) {
        const [x, z] = [c.x + u * Math.cos(h.angle), c.z + u * Math.sin(h.angle)];
        for (const o of space.around(x - 0.6, z - 0.6, x + 0.6, z + 0.6)) if (o.y1 > c.y + 0.05) caught.add(`arm of ${seed} at ${u.toFixed(0)}: ${o.y1.toFixed(0)} over ${c.y.toFixed(0)}`);
      }
      expect(Math.hypot(h.x - last.x, h.y - last.y, h.z - last.z)).toBeLessThan(1.6);
      last = h;
    }
    expect(Math.max(...Array.from({ length: 300 }, (_, i) => hookAt(c, i).y))).toBeCloseTo(top + 6.3, 0);
  }
  expect([...caught].slice(0, 12)).toEqual([]);
});

test('a load takes you from the street to the top floor, and its arm carries whoever walks on it', () => {
  const s = all[0], c = s.crane, round = roundOf(c), w = createWorld(CITY, 'crane', { ...DISTRICT_SITUATIONS[0], people: [], passers: 40 }, KINDS);
  // To where the load has just come down.
  w.tick = Math.ceil((round * 3 - (c.seed % 97)) * 60);
  // One tick near it, so that it is there to stand on.
  const now = (): number => w.sky + (w.tick - 1) / 60, h = hookAt(c, now());
  Object.assign(w.player, { x: h.x, y: h.y + 3, z: h.z });
  step(w, NONE as never);
  const along = s.turn % 180 ? [0, 1] : [1, 0], flip = s.turn === 90 || s.turn === 180 ? -1 : 1;
  Object.assign(w.player, { x: h.x + along[0] * 1.2 * flip, y: h.y + 0.04, z: h.z + along[1] * 1.2 * flip, grounded: true });
  let off = 0;
  for (let n = 0; n < 60 * (round / 2 - 2); n++) {
    step(w, NONE as never);
    const at = hookAt(c, now());
    off = Math.max(off, Math.hypot(w.player.x - at.x, w.player.y - at.y, w.player.z - at.z));
  }
  expect({ off: off < 1.5, up: w.player.y > s.top }, `${off} ${w.player.y} ${s.top}`).toEqual({ off: true, up: true });
  const crew = w.people.filter((p) => p.rides && p.rides.car >= 1000);
  expect(crew.length).toBe(2);
  // On the arm, while it turns.
  w.tick = Math.ceil((round * 4 - (c.seed % 97) + round / 2 - 27) * 60);
  const g = hookAt(c, now()), put = 9;
  Object.assign(w.player, { x: c.x, y: c.y + 4, z: c.z });
  step(w, NONE as never);
  Object.assign(w.player, { x: c.x + Math.cos(g.angle) * put, y: c.y + BOOM.high + 0.03, z: c.z + Math.sin(g.angle) * put, vx: 0, vy: 0, vz: 0, grounded: true });
  for (let n = 0; n < 60 * 14; n++) step(w, NONE as never);
  const e = hookAt(c, now());
  expect(Math.abs(e.angle - g.angle)).toBeGreaterThan(0.8);
  expect(Math.hypot(w.player.x - c.x - Math.cos(e.angle) * put, w.player.y - c.y - BOOM.high, w.player.z - c.z - Math.sin(e.angle) * put)).toBeLessThan(0.5);
});

test('stairs lead from the yard to the top', () => {
  for (const s of all) {
    const a = (s.turn * Math.PI) / 180, flat = new Space(DISTRICT, [], far);
    const into = (u: number, v: number): [number, number] => [s.x + u * Math.cos(a) + v * Math.sin(a), s.z - u * Math.sin(a) + v * Math.cos(a)];
    for (const k of [0, 1, s.floors - 1]) for (const [x0, , z0, x1, y1, z1] of stairsOf(s, k)) {
      const [x, z] = into((x0 + x1) / 2, (z0 + z1) / 2);
      const over = flat.around(x - 0.2, z - 0.2, x + 0.2, z + 0.2).filter((o) => o.y1 > y1 + 0.05 && o.y0 < y1 + 1.75);
      // Only the next step may be in front of whoever climbs.
      expect(over.filter((o) => o.y0 > y1 + 0.35), `${s.seed} floor ${k}`).toEqual([]);
    }
    expect(s.top).toBe(s.floors * FLOOR);
    expect(CORE.w).toBeGreaterThan(1);
  }
});
