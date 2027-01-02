import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { hasTile, islandCrossings, islandFrom, islandTile, tileOf, type IslandAbout, type IslandLists } from '../src/content/island/index.ts';
import { gapTo, NYCAR, overlap, parkedCars, toLine, type Parked } from '../src/content/island/cars.ts';
import { allRuns, CYCLE, drivingNear, islandStruck, lightAt, setTraffic, slotsOf } from '../src/content/island/drive.ts';
import { opened } from '../src/landmarks/pack.ts';

const FILE = 'public/manhattan/island.ktx2';
const PLACES = [[-503, -1060], [262, 2990], [440, -2455], [-487, 2135]] as const;

describe.skipIf(!existsSync(FILE))('the cars of the island', () => {
  beforeAll(async () => {
    const raw = readFileSync(FILE);
    const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
    islandFrom(about, lists as IslandLists);
    setTraffic(2);
  });

  it('parks them clear of each other, of crossings, of houses and of trees', () => {
    // Five tiles around each place, twenty in all.
    const tiles = PLACES.flatMap(([x, z]) => {
      const [i, j] = tileOf(x, z);
      return [[i, j], [i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]];
    }).filter(([i, j]) => hasTile(i, j));
    expect(tiles.length).toBeGreaterThanOrEqual(18);
    const cars = [...new Set(tiles.flatMap(([i, j]) => parkedCars(i, j)))];
    expect(cars.length).toBeGreaterThan(3000);
    const heaps = new Map<string, Parked[]>(), key = (x: number, z: number): string => `${Math.floor(x / 20)} ${Math.floor(z / 20)}`;
    let together = 0;
    for (const car of cars) {
      for (const a of [-20, 0, 20]) for (const b of [-20, 0, 20]) for (const o of heaps.get(key(car.x + a, car.z + b)) ?? []) if (overlap(car, o)) together++;
      (heaps.get(key(car.x, car.z)) ?? heaps.set(key(car.x, car.z), []).get(key(car.x, car.z))!).push(car);
    }
    expect(together).toBe(0);
    const c = islandCrossings();
    for (const car of cars) {
      for (let k = 0; k < c.length; k += 4) if (Math.abs(c[k] - car.x) < 40 && Math.abs(c[k + 1] - car.z) < 40) expect(toLine(car.x, car.z, c[k], c[k + 1], c[k + 2], c[k + 3])).toBeGreaterThan(6);
    }
    for (const [i, j] of tiles) {
      const t = islandTile(i, j)!;
      for (const car of parkedCars(i, j)) {
        for (const tree of t.trees) if (Math.abs(tree.x - car.x) < 5 && Math.abs(tree.z - car.z) < 5) expect(gapTo(car, tree.x, tree.z)).toBeGreaterThan(0.4);
        for (const h of t.houses) {
          if (Math.abs(h.x - car.x) > 150 || Math.abs(h.z - car.z) > 150) continue;
          for (const q of h.tiers) {
            if (q.y0 > 1) continue;
            const at = q.rings[0].at;
            let odd = false;
            const [x, z] = [car.x - h.x, car.z - h.z];
            for (let n = 0, m = at.length - 2; n < at.length; m = n, n += 2) if (at[n + 1] > z !== at[m + 1] > z && x < at[n] + ((z - at[n + 1]) / (at[m + 1] - at[n + 1])) * (at[m] - at[n])) odd = !odd;
            expect(odd).toBe(false);
          }
        }
      }
    }
  });

  it('keeps those that drive apart on their lanes', () => {
    let seen = 0, together = 0;
    for (const [x, z] of PLACES) for (let t = 100; t < 220; t += 0.5) {
      const cars = drivingNear(t, x, z, 200).filter((c) => c.size > 0.9);
      seen += cars.length;
      for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
        const [p, q] = [cars[a], cars[b]];
        // Only those of one lane: where two streets cross, the lights keep them apart, and the slant of Broadway isn't looked after.
        if (Math.floor(p.id / 64) !== Math.floor(q.id / 64) || Math.hypot(p.x - q.x, p.z - q.z) > 8 || Math.cos(p.yaw - q.yaw) < 0.8) continue;
        if (overlap(p, q)) together++;
      }
    }
    expect(seen).toBeGreaterThan(20_000);
    expect(together).toBe(0);
  });

  it('stops them at red', () => {
    let runsSeen = 0, waited = 0, ran = 0, crossed = 0;
    for (const r of allRuns()) {
      if (!['7 Av', 'Park Av', 'W 47 St', 'Spring St'].includes(r.name) || r.long < 200 || runsSeen > 11) continue;
      runsSeen++;
      for (const { from, way, van } of slotsOf(r, 0)) {
        const half = (van ? 6 : 4.8) / 2;
        for (const stop of r.stops) for (let i = 1; i < way.length; i++) {
          if (way[i - 1] + half > stop.at + 0.01 || way[i] + half <= stop.at + 0.01) continue;
          const t = 2 * CYCLE + from + i * 0.25;
          crossed++;
          // Whoever couldn't stop at amber is through a moment later.
          if (lightAt(t, stop.offset, r.avenue) === 'red' && lightAt(t - 2, stop.offset, r.avenue) === 'red') ran++;
        }
        for (let i = 40; i < way.length; i++) if (way[i] === way[i - 8] && way[i] > 1) waited++;
      }
    }
    expect(runsSeen).toBeGreaterThan(3);
    expect(crossed).toBeGreaterThan(100);
    expect(ran).toBe(0);
    expect(waited).toBeGreaterThan(100);
  });

  it('pushes whoever stands in their lane', () => {
    let hits = 0;
    for (let t = 0; t < 120; t += 1 / 60) if (islandStruck(t, 300, -0.15, 2992.5)) hits++;
    expect(hits).toBeGreaterThan(0);
  });

  it('says where each is by the clock alone', () => {
    const [x, z] = PLACES[0], once = drivingNear(500, x, z, 100);
    expect(drivingNear(500, x, z, 100)).toEqual(once);
    for (const c of once) expect(NYCAR[c.kind]).toBeDefined();
  });
});
