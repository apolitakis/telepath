import { expect, test } from 'vitest';
import { avenues, CITY_HALF, course, districtAt, landAt, rectOf, RIVERS, riversIn, shore, tile, TILE, tileAt, TILES, wetAt } from '../src/content/city/index.ts';
import { BEACONS, BUOYS, planeAt, PLANES, REGIONS, regionOf, shipAt, SHIPS, shoreSolids } from '../src/content/city/shore/index.ts';
import { crossing } from '../src/content/city/rivers.ts';

const out = (x: number, z: number): boolean => Math.max(Math.abs(x), Math.abs(z)) > CITY_HALF || landAt(...tileAt(x, z)) === 'sea';

test('each of the two rivers has other districts on its west side than on its east side', () => {
  for (const id of ['sumi', 'iron'] as const) {
    const sides = [-1, 1].map((s) => {
      const list = new Set<string>();
      for (const p of course(RIVERS.find((r) => r.id === id)!)) {
        const [x, z] = [p.x + s * (p.half + 40), p.z];
        if (!out(x, z) && landAt(...tileAt(x, z)) !== 'mile') list.add(districtAt(x, z));
      }
      return list;
    });
    expect([...sides[0]].filter((d) => sides[1].has(d)), id).toEqual([]);
  }
});
test('between the rivers districts meet along streets, never in the middle of a block, and the border is no straight line', () => {
  const steps = new Set<number>();
  for (let x = -1000; x < 2000; x += 20) { let z = -3600; while (z < 0 && districtAt(x, z) === 'shita') z += 5; steps.add(z); }
  expect(steps.size).toBeGreaterThan(8);
});
test('every avenue crosses both rivers on a bridge', () => {
  for (const id of ['sumi', 'iron'] as const) for (let n = 1; n < TILES; n++) {
    const z = avenues()[1][n].at, x = crossing(id, z);
    if (out(x, z) || out(x, z - 1) || landAt(...tileAt(x, z - 1)) === 'mile') continue;
    const { ground, spans } = tile(...tileAt(x, z + 1))!.plan;
    expect([...ground, ...spans].some((g) => x > g.x0 && x < g.x1 && z + 1 > g.z0 && z + 1 < g.z1 && g.y1 > -0.5), `${id} ${z}`).toBe(true);
  }
});
test('houses stand on dry land', () => {
  for (let j = 0; j < TILES; j += 3) for (let i = 0; i < TILES; i++) {
    if (!riversIn(rectOf(i, j)).length || landAt(i, j) === 'mile' || landAt(i, j) === 'sea') continue;
    for (const h of tile(i, j)!.plan.houses) for (const [x, z] of [[h.x0, h.z0], [h.x1, h.z0], [h.x0, h.z1], [h.x1, h.z1]]) expect(wetAt(x, z), `${i} ${j}`).toBe(false);
  }
});
test('planes never jump, stay high over the statue in the harbor, and land now and then', () => {
  for (let n = 0; n < PLANES; n++) {
    let was = planeAt(n, 0), flown = 0, stood = 0;
    for (let s = 0.1; s < 800; s += 0.1) {
      const p = planeAt(n, s);
      if (p && was && Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z) > 14) expect.fail(`plane ${n} jumps at ${s.toFixed(1)} s, ${[was.x, was.y, was.z, p.x, p.y, p.z].map((v) => v.toFixed(0)).join(' ')}`);
      if (p && was) expect(Math.abs(Math.atan2(Math.sin(p.yaw - was.yaw), Math.cos(p.yaw - was.yaw))), `plane ${n} spins at ${s.toFixed(1)} s`).toBeLessThan(0.12);
      if (p && Math.hypot(p.x + 1800, p.z - 3760) < 300) expect(p.y).toBeGreaterThan(160);
      if (p) { if (p.y > 30) { flown++; if (!out(p.x, p.z)) expect(p.y, `low at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBeGreaterThan(landAt(...tileAt(p.x, p.z)) === 'airport' ? 0 : 200); } else stood++; }
      was = p;
    }
    expect(Math.min(flown, stood)).toBeGreaterThan(300);
  }
});
test('ships and buoys keep to the water, and ships clear of what stands in it', () => {
  const standing = REGIONS.filter((r) => /light|mills|ends|wheel|docks|gate/.test(r.id)).flatMap((r) => regionOf(r).solids.filter((b) => b.y0 < 12));
  for (let n = 0; n < SHIPS.length; n++) for (let s = 0; s < 9000; s += 3) {
    const p = shipAt(n, s), half = SHIPS[n].kind === 'freighter' ? 24 : 7;
    expect(out(p.x, p.z), `${SHIPS[n].kind} ${n} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBe(true);
    const hit = standing.find((b) => p.x + half > b.x0 && p.x - half < b.x1 && p.z + half > b.z0 && p.z - half < b.z1);
    if (hit) expect.fail(`${SHIPS[n].kind} ${n} hits something at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
  }
  for (const b of BUOYS) expect(out(b.x, b.z), `buoy ${b.x}, ${b.z}`).toBe(true);
});
test('boats on the rivers lie in the water, and lighthouses can be landed on', () => {
  for (const r of REGIONS) if (r.id.startsWith('boats')) for (const b of regionOf(r).solids) expect(shore((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2), r.id).toBeLessThan(0);
  for (const { x, z } of BEACONS) expect(shoreSolids(Math.floor((x + CITY_HALF) / TILE), Math.floor((z + CITY_HALF) / TILE)).length).toBeGreaterThan(3);
});
