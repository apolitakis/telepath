import { expect, it } from 'vitest';
import { EXTRA, foundIn, POWER, STAT } from '../src/content/growing.ts';
import { DISTRICT, DISTRICT_DOORS, farBoxes } from '../src/content/index.ts';
import { cityTiles } from '../src/content/city/index.ts';
import { keepsakes, rides } from '../src/content/keepsakes.ts';
import { RARE, EXTRAS, COSTS, meaning, POWER_IDS, STATS } from '../src/sim/growth.ts';
import { Space } from '../src/sim/solid.ts';

const all = keepsakes();

it('There are more than a thousand, each once, and enough of every kind for the highest level', () => {
  expect(all.length).toBeGreaterThan(1000);
  expect(new Set(all.map((k) => k.id)).size).toBe(all.length);
  const points = Object.fromEntries(STATS.map((s) => [s, 0]));
  for (const { id } of all) {
    const what = meaning(id);
    expect(what, id).not.toBe(null);
    if (what && 'stat' in what) points[what.stat] += what.rare ? RARE : 1;
  }
  const top = COSTS.reduce((a, b) => a + b, 0);
  for (const s of STATS) expect(points[s], s).toBeGreaterThan(top * 1.3);
  for (const e of EXTRAS) expect(all.some((k) => k.id === `extra-${e}`), e).toBe(true);
});

it('They lie where one can reach them. If this fails, run `node tools/keepsakes.ts`', () => {
  const space = new Space(DISTRICT, DISTRICT_DOORS, farBoxes(), cityTiles);
  const shut = all.filter(({ x, y, z, on }) => {
    if (on) return false;
    space.move(x, z);
    return !space.fits(x, y - 0.88, z, 0.35, 1.5);
  });
  // A few may be built over, since those move aside by themselves. Lanterns may not.
  expect(shut.filter((k) => k.id.startsWith('extra')).map((k) => k.id)).toEqual([]);
  expect(shut.length, shut.slice(0, 9).map((k) => k.id).join(' ')).toBeLessThan(all.length * 0.04);
});

it('Near the start there are some of every kind that one gets on foot', () => {
  for (const s of STATS) expect(all.filter((k) => k.id.startsWith(s) && k.y < 5 && Math.hypot(k.x - 19, k.z - 25) < 160).length, s).toBeGreaterThanOrEqual(4);
});

it('One rides on a train', () => {
  const ride = { train: 0, car: 1 };
  expect(rides(ride, 30)).not.toEqual(rides(ride, 60));
});

it('Everything has words, and every part of the city has its count', () => {
  for (const t of [...STATS.map((s) => STAT[s].does), ...POWER_IDS.map((p) => POWER[p].how), ...EXTRAS.map((e) => EXTRA[e].how)]) expect(t.length).toBeLessThan(75);
  const parts = foundIn(new Set(['force-mile-0']));
  expect(parts).toHaveLength(10);
  expect(parts.reduce((n, p) => n + p.of, 0)).toBe(all.length);
  expect(parts.reduce((n, p) => n + p.has, 0)).toBe(1);
});
