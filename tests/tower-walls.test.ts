import { describe, expect, it } from 'vitest';
import { DISTRICT, DISTRICT_DOORS } from '../src/content/index.ts';
import { dice, farBoxes, mile, MILE_AIR } from '../src/content/mile/index.ts';
import { TOWER_PLANS } from '../src/content/mile/tower.ts';
import { TOWERS } from '../src/content/district-city.ts';
import { Cells } from '../src/lab/art/grow/cells.ts';
import { Builder } from '../src/lab/art/grow/city.ts';
import { moveBody, Space, type Body } from '../src/sim/solid.ts';

const space = new Space(DISTRICT, DISTRICT_DOORS, farBoxes());

/** Every sheet of windows that is drawn, as its middle, its corners and where it looks. */
function* sheets(build: (b: Builder) => void): Generator<{ corners: number[][]; n: number[] }> {
  const b = new Builder(new Cells([]));
  [b.far, b.near] = [true, false];
  build(b);
  const g = b.windows.geometry();
  const [p, n] = [g.getAttribute('position').array, g.getAttribute('normal').array];
  for (let q = 0; q < p.length; q += 12) yield { corners: [0, 3, 6, 9].map((k) => [p[q + k], p[q + k + 1], p[q + k + 2]]), n: [n[q], n[q + 1], n[q + 2]] };
}

/** Flies straight at a sheet of windows from two meters off, and says how far in one gets where it is worst. */
function deepest(build: (b: Builder) => void): { deep: number; at: string } {
  let worst = { deep: -1, at: '' };
  for (const { corners: [a, b, c, d], n } of sheets(build)) {
    const [nu, nv] = [Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 4)), Math.max(1, Math.round((d[1] - a[1]) / 14))];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const [u, v] = [(i + 0.5) / nu, (j + 0.5) / nv];
      const m = [0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v);
      if (m[1] < 3 || m[1] > MILE_AIR.top) continue;
      const body: Body = { x: m[0] + n[0] * 2, y: m[1] - 1.6, z: m[2] + n[2] * 2, vx: 0, vy: 0, vz: 0, r: 0.35, h: 1.75, grounded: false };
      if (!space.fits(body.x, body.y, body.z, body.r, body.h)) continue;
      for (let k = 0; k < 24; k++) {
        [body.vx, body.vy, body.vz] = [-n[0] * 12, 0, -n[2] * 12];
        moveBody(space, body, 1 / 60);
      }
      // How far its eyes are behind the glass.
      const deep = -((body.x - m[0]) * n[0] + (body.z - m[2]) * n[2]);
      if (deep > worst.deep) worst = { deep, at: m.map((q) => q.toFixed(1)).join(', ') };
    }
  }
  return worst;
}

describe('the walls of the city', () => {
  const towers = [...TOWERS.filter((t) => !t.bare), ...mile().houses.flatMap((h) => h.tower ?? [])];
  for (const plan of TOWER_PLANS) it(`stop whoever flies into a tower of the kind ${plan}`, () => {
    const some = towers.filter((t) => (t.plan ?? TOWER_PLANS[Math.floor(dice(t.seed * 101 + 7)() * TOWER_PLANS.length)]) === plan).slice(0, 14);
    expect(some.length).toBeGreaterThan(5);
    for (const t of some) {
      const { deep, at } = deepest((b) => b.at(t.x, t.z, 0, () => b.build({ x: t.x, z: t.z, wide: t.w, deep: t.d, high: t.h, seed: t.seed, y: t.y, plan: t.plan })));
      expect(deep, `a ${plan} at ${at}`).toBeLessThan(-0.2);
    }
  });
  it('stop whoever flies into a house', () => {
    for (const h of mile().houses.filter((_, i) => i % 23 === 0)) {
      const { deep, at } = deepest((b) => b.at((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2, 0, () => b.house(h)));
      expect(deep, `a house at ${at}`).toBeLessThan(-0.2);
    }
  });
});
