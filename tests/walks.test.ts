import { expect, test } from 'vitest';
import { DISTRICT, DISTRICT_DOORS, DISTRICT_SITUATIONS, DISTRICT_START, farBoxes, KINDS, MILE_AIR, mileHulls, mileWalks, RESPONSE } from '../src/content/index.ts';
import { CITY_AIR, cityThrong, cityTiles, cityWalks, landAt, rectOf, riversIn, tileAt, TILES } from '../src/content/city/index.ts';
import { mile } from '../src/content/mile/index.ts';
import { want } from '../src/sim/alarm.ts';
import { Space } from '../src/sim/solid.ts';
import { Ways } from '../src/sim/ways.ts';
import { createWorld, step, type Place } from '../src/sim/world.ts';

const place: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: DISTRICT_START, reach: [-68, -56, 68, 56, 12], air: MILE_AIR, far: farBoxes(), walks: mileWalks() };
const w = createWorld(place, 'walks', DISTRICT_SITUATIONS[0], KINDS);
const ways = w.paths as Ways;
const NONE = { moveX: 0, moveY: 0, buttons: 0, yaw: 0, pitch: 0 };

test('every sidewalk of the square mile can be walked from end to end', () => {
  const { spots, links } = mileWalks();
  const shut = links.filter(([a, b]) => {
    const [p, q] = [spots[a], spots[b]];
    // On the crossing itself people walk around what stands there, but not far.
    if (Math.abs(p.x + q.x) < 90 && Math.abs(p.z + q.z) < 90) {
      const way = [p, ...(ways.find(p, q) ?? [])];
      return way.length < 2 || way.reduce((sum, o, i) => sum + (i ? Math.hypot(o.x - way[i - 1].x, o.z - way[i - 1].z) : 0), 0) > Math.hypot(q.x - p.x, q.z - p.z) * 1.15;
    }
    const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 40);
    const at = (i: number): typeof p => ({ x: p.x + ((q.x - p.x) * i) / n, y: 0, z: p.z + ((q.z - p.z) * i) / n });
    return Array.from({ length: n }, (_, i) => ways.open(at(i), at(i + 1))).includes(false);
  }).map(([a, b]) => `${spots[a].x.toFixed(1)},${spots[a].z.toFixed(1)} to ${spots[b].x.toFixed(1)},${spots[b].z.toFixed(1)}`);
  expect(links.length).toBeGreaterThan(1500);
  expect(shut.slice(0, 12)).toEqual([]);
});

test('ways lead out of the crossing, across the city and back', () => {
  const far = mileWalks().spots.reduce((m, s) => (s.x + s.z > m.x + m.z ? s : m));
  const out = ways.find(DISTRICT_START, far)!;
  expect(out.at(-1)).toMatchObject({ x: far.x, z: far.z });
  const back = ways.find(far, DISTRICT_START)!;
  expect(Math.hypot(back.at(-1)!.x - DISTRICT_START.x, back.at(-1)!.z - DISTRICT_START.z)).toBeLessThan(1);
});

test('wherever you are, people walk the streets around you', () => {
  const { from, many } = w.passers!;
  const crowd = w.people.slice(from, from + many);
  const near = (): number => crowd.filter((p) => Math.hypot(p.x - w.player.x, p.z - w.player.z) < 160).length;
  expect(near()).toBeGreaterThan(many * 0.8);
  const was = crowd.map((p) => [p.x, p.z]);
  for (let i = 0; i < 600; i++) step(w, NONE as never);
  expect(crowd.filter((p, i) => Math.hypot(p.x - was[i][0], p.z - was[i][1]) > 4 || p.since).length).toBeGreaterThan(many * 0.8);
  const s = mile().ew[3], a = mile().ns[3];
  Object.assign(w.player, { x: a.at, y: -0.1, z: s.at, vx: 0, vy: 0, vz: 0 });
  for (let i = 0; i < 600; i++) step(w, NONE as never);
  expect(near()).toBeGreaterThan(many * 0.9);
  // They stand on sidewalks or cross a street, not in a wall or on a car.
  for (const p of crowd) expect(Math.abs(p.y)).toBeLessThan(0.3);
});

const everywhere: Place = { ...place, air: CITY_AIR, tiles: cityTiles, walksAt: cityWalks };
test('the sidewalks of every part of the city can be walked too, and hang together', () => {
  const space = new Space(DISTRICT, DISTRICT_DOORS, farBoxes(), cityTiles);
  const out = new Ways(space, -1, -1, 1, 1, 0.02, 0.01, { spots: [], links: [] }), closed: string[] = [];
  for (let j = 0; j < TILES; j++) for (let i = 0; i < TILES; i++) {
    // Every tile with a river, and one in four of the others.
    if (landAt(i, j) === 'sea' || landAt(i, j) === 'mile' || (i % 4 !== j % 4 && !riversIn(rectOf(i, j)).length)) continue;
    const [x0, z0, x1, z1] = rectOf(i, j), name = `${landAt(i, j)} ${i} ${j}`;
    const { spots, links } = cityWalks((x0 + x1) / 2, (z0 + z1) / 2);
    space.move((x0 + x1) / 2, (z0 + z1) / 2);
    const shut = links.filter(([a, b]) => {
      const [p, q] = [spots[a], spots[b]], [mx, mz] = [(p.x + q.x) / 2, (p.z + q.z) / 2];
      if (mx < x0 - 15 || mx > x1 + 15 || mz < z0 - 15 || mz > z1 + 15) return false;
      const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 40);
      const at = (k: number): typeof p => ({ x: p.x + ((q.x - p.x) * k) / n, y: 0, z: p.z + ((q.z - p.z) * k) / n });
      return Array.from({ length: n }, (_, k) => out.open(at(k), at(k + 1))).includes(false);
    }).map(([a, b]) => `${spots[a].x.toFixed(1)},${spots[a].z.toFixed(1)} to ${spots[b].x.toFixed(1)},${spots[b].z.toFixed(1)}`);
    closed.push(...shut.map((s) => `${name}: ${s}`));
    const next = spots.map((): number[] => []), met = new Set([0]), open = [0];
    for (const [a, b] of links) { next[a].push(b); next[b].push(a); }
    while (open.length) for (const k of next[open.pop()!]) if (!met.has(k)) { met.add(k); open.push(k); }
    expect(met.size, name).toBe(spots.length);
  }
  expect(closed.slice(0, 20), `${closed.length} in all`).toEqual([]);
});

test('people walk around you far outside the mile, and on the ground', () => {
  const far = createWorld(everywhere, 'walks', DISTRICT_SITUATIONS[0], KINDS);
  const { from, many } = far.passers!;
  for (const [i, j] of [[12, 7], [14, 3], [12, 19]]) {
    const { spots } = cityWalks(...(rectOf(i, j).slice(0, 2) as [number, number]));
    Object.assign(far.player, { x: spots[0].x, y: 0, z: spots[0].z, vx: 0, vy: 0, vz: 0 });
    for (let t = 0; t < 600; t++) step(far, NONE as never);
    const crowd = far.people.slice(from, from + many);
    expect(crowd.filter((p) => Math.hypot(p.x - far.player.x, p.z - far.player.z) < 160).length, `${landAt(i, j)}`).toBeGreaterThan(many * 0.9);
    expect(crowd.filter((p) => Math.abs(p.y) > 0.3).length, `${landAt(i, j)}`).toBe(0);
  }
});

test('every part of the city has its own share of people, and they come and go on the way', () => {
  const far = createWorld({ ...everywhere, throng: cityThrong }, 'throng', DISTRICT_SITUATIONS[0], KINDS);
  const { from, many } = far.passers!;
  const here = (): number => far.people.slice(from, from + many).filter((p) => !p.gone).length;
  const due = (): number => Math.round(many * cityThrong(far.player.x, far.player.z));
  expect(here()).toBe(due());
  const [neon, works] = ['neon', 'works'].map((id) => Array.from({ length: TILES * TILES }, (_, n) => [n % TILES, Math.floor(n / TILES)] as const).find(([i, j]) => landAt(i, j) === id)!);
  for (const [i, j] of [works, neon, works]) {
    const { spots } = cityWalks(...(rectOf(i, j).slice(0, 2) as [number, number]));
    const spot = spots.find((s) => landAt(...tileAt(s.x, s.z)) === landAt(i, j))!;
    Object.assign(far.player, { x: spot.x, y: 0, z: spot.z, vx: 0, vy: 0, vz: 0 });
    for (let t = 0; t < 900; t++) step(far, NONE as never);
    expect(Math.abs(here() - due()), `${landAt(i, j)}: ${here()} of ${due()}`).toBeLessThan(5);
  }
  // Somebody who stayed away is no free number for the police.
  const away = far.people.slice(from, from + many).filter((p) => p.gone).length;
  far.alarm.response = { ...RESPONSE, towers: mileHulls() };
  want(far, 3);
  for (let t = 0; t < 1200; t++) { step(far, NONE as never); far.player.health = 100; }
  expect(far.people.slice(from, from + many).some((p) => p.police)).toBe(false);
  expect(away).toBeGreaterThan(50);
});

test.each([[12, 7], [14, 3], [20, 9]])('police find you outside the mile, and their flyers land there: tile %i %i', (i, j) => {
  const far = createWorld(everywhere, 'police', DISTRICT_SITUATIONS[0], KINDS);
  far.alarm.response = { ...RESPONSE, towers: mileHulls() };
  const { spots } = cityWalks(...(rectOf(i, j).slice(0, 2) as [number, number]));
  Object.assign(far.player, { x: spots[0].x, y: 0, z: spots[0].z, vx: 0, vy: 0, vz: 0 });
  for (let t = 0; t < 40; t++) step(far, NONE as never);
  want(far, 5);
  const came = new Set<string>();
  for (let t = 0; t < 2400 && came.size < 3; t++) {
    step(far, NONE as never);
    far.player.health = 100;
    for (const v of far.alarm.vehicles) if (Math.hypot(v.x - far.player.x, v.z - far.player.z) < 120) came.add(v.kind);
  }
  expect([...came].toSorted(), landAt(i, j)).toEqual(['gunship', 'patrol', 'tank']);
});
