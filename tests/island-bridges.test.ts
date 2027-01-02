import { describe, expect, it } from 'vitest';
import { bridgeAt, bridgeSolids, heightAt, promenade, stations, stripsOf, WATER } from '../src/content/island/bridges.ts';
import { TILE, X0, Z0 } from '../src/content/island/form.ts';
import type { Box } from '../src/content/shape.ts';
import { moveBody, Space, STEP, type Body } from '../src/sim/solid.ts';

/** What the bridges alone make solid around a place. The same place gives the same lists. */
const lists = new Map<string, readonly (readonly Box[])[]>();
function tiles(x: number, z: number): readonly (readonly Box[])[] {
  const i = Math.floor((x - X0) / TILE), j = Math.floor((z - Z0) / TILE), key = `${i} ${j}`;
  let out = lists.get(key);
  if (!out) lists.set(key, (out = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => bridgeSolids(i + a, j + b)))));
  return out;
}

describe('the bridges', () => {
  it('have no step that is higher than a walker takes', () => {
    for (const kind of ['brooklyn', 'manhattan', 'williamsburg', 'gwb'] as const) {
      for (const strip of stripsOf(bridgeAt(kind))) {
        const at = stations(strip, 14);
        for (let i = 2; i < at.length; i++) expect(Math.abs(heightAt(strip.y, (at[i] + at[i - 1]) / 2) - heightAt(strip.y, (at[i - 1] + at[i - 2]) / 2))).toBeLessThan(STEP);
      }
    }
  });

  it('let a walker cross the Brooklyn Bridge on its promenade', () => {
    const way = promenade(), space = new Space([], [], [], tiles);
    const b: Body = { x: way[0][0], y: 0.4, z: way[0][1], vx: 0, vy: 0, vz: 0, r: 0.35, h: 1.8, grounded: true };
    let next = 1, highest = 0;
    for (let tick = 0; tick < 60 * 500 && next < way.length; tick++) {
      const [x, z] = way[next], d = Math.hypot(x - b.x, z - b.z);
      if (d < 1.2) { next++; continue; }
      space.move(b.x, b.z);
      [b.vx, b.vz] = [((x - b.x) / d) * 5, ((z - b.z) / d) * 5];
      b.vy -= 20 / 60;
      moveBody(space, b, 1 / 60);
      highest = Math.max(highest, b.y);
      expect(b.y, `fell at waypoint ${next} of ${way.length}`).toBeGreaterThan(-0.5);
    }
    expect(next).toBe(way.length);
    expect(highest).toBeGreaterThan(38 + WATER + 4);
  });
});
