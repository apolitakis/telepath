import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { DataUtils } from 'three';
import { expect, it } from 'vitest';
import { DISTRICT, DISTRICT_DOORS, farBoxes } from '../src/content/index.ts';
import { tile, tileAt } from '../src/content/city/index.ts';
import { DEEP, LOTS, mile, OUTER } from '../src/content/mile/index.ts';
import type { About } from '../src/landmarks/file.ts';
import { DISTRICT_LANDMARKS, LANDMARKS } from '../src/landmarks/landmarks.ts';
import { opened } from '../src/landmarks/pack.ts';
import { whole } from '../src/landmarks/thin.ts';
import WORN from '../src/landmarks/worn.json' with { type: 'json' };
import { Space } from '../src/sim/solid.ts';
import { lotBoxes } from '../src/content/mile/lots.ts';
import { VAULT } from '../tools/landmarks/towers/carp.ts';
import { PATH } from '../tools/landmarks/towers/gates.ts';
import { along, BROOK, dug, LAST } from '../tools/landmarks/towers/under.ts';
import { GARDENS } from '../tools/landmarks/towers/well.ts';

const middle = new Space(DISTRICT, DISTRICT_DOORS, farBoxes()), space = middle;
/** The tile of a landmark in one of the districts. */
const planOf = (id: string): ReturnType<typeof mile> => tile(...tileAt(...OUTER.find((l) => l.id === id)!.at))!.plan;
const [R, H] = [0.35, 1.75];
/** Goes straight from one place to another and says where a body first gets stuck. */
function way(id: string, from: readonly [number, number, number], to: readonly [number, number, number], walks: boolean, space = middle): string | null {
  const { at } = [...LOTS, ...OUTER].find((l) => l.id === id)!;
  const far = Math.hypot(...to.map((v, k) => v - from[k]));
  let y = from[1];
  for (let s = 0; s <= far; s += 0.1) {
    const [x, h, z] = [0, 1, 2].map((k) => from[k] + ((to[k] - from[k]) * s) / far);
    y = walks ? space.floor(at[0] + x, y + 0.32, at[1] + z, R) : h;
    if (!space.fits(at[0] + x, y + 0.01, at[1] + z, R, H)) return `${x.toFixed(1)}, ${y.toFixed(2)}, ${z.toFixed(1)}`;
  }
  return walks && Math.abs(y - to[1]) > 0.1 ? `ends at ${y.toFixed(2)}` : null;
}

it('The Loop lets a flyer up through the open hole into its hall, and carries them there', () => {
  expect(way('loop', [2.5, 0.1, -21.9], [2.5, 152.4, -21.9], false)).toBeNull();
  expect(way('loop', [2.5, 152.4, -21.9], [-6, 152.4, -21.9], false)).toBeNull();
  expect(way('loop', [-6, 150.05, -21.9], [-6, 150.05, -13], true)).toBeNull();
  // The glass in the other two holds.
  expect(way('loop', [12.6, 150.05, -21.9], [20, 150.05, -21.9], true)).toBeNull();
});

it('The Crown can be entered from the street and from its ledge', () => {
  expect(way('crown', [1.05, 0, 51.5], [1.05, 0.05, 32], true)).toBeNull();
  expect(way('crown', [-2.75, 222.05, 20], [-2.75, 222.05, 8], true)).toBeNull();
});

it('Floating Garden has a hole to fly up through, paths to land on and two lobbies to walk into', () => {
  expect(way('halo', [0, 20, 4], [0, 175, 4], false)).toBeNull();
  // Over the rail and along the path.
  expect(way('halo', [0, 170.2, 4], [0, 170.2, 20.8], false)).toBeNull();
  expect(way('halo', [0, 168.05, 21.4], [18, 168.05, 21.4], true)).toBeNull();
  for (const s of [-1, 1]) expect(way('halo', [s * 31.9, 0, 27], [s * 31.9, 0.05, 15.5], true), `the lobby on side ${s}`).toBeNull();
});

it('The Twist can be walked into, and flown through up to the sky beside its bridges', () => {
  for (const s of [-1, 1]) expect(way('twist', [0.6, 0, s * 33], [0.6, 0.05, s * 20], true), `the door on side ${s}`).toBeNull();
  // The gap turns on its way up, and so does the flyer.
  const beside = (y: number): [number, number, number] => { const t = -0.32 + (y / 190.4) * 1.25; return [Math.sin(t) * 9, y, Math.cos(t) * 9]; };
  for (let y = 4; y < 200; y += 14) expect(way('twist', beside(y), beside(y + 14), false), `from ${y} m`).toBeNull();
});

it('Hung House is open underneath, and its escalators lead through the glass into the hall', () => {
  expect(way('hung', [0, 0, 37], [0, 0, -37], true)).toBeNull();
  for (const s of [-1, 1]) {
    // Up over the steps, and then up the hall.
    const z = s < 0 ? 5.6 : -12.9;
    expect(way('hung', [s * 19.6, 1.1, z], [s * 7.1, 16.9, z], false), `the escalator on side ${s}`).toBeNull();
    expect(way('hung', [s * 7.1, 16.9, z], [s * 4, 18.3, z], false)).toBeNull();
    expect(way('hung', [s * 4, 18.3, z], [s * 4, 18.3, 0], false)).toBeNull();
  }
  expect(way('hung', [4, 18.3, 0], [4, 58, 0], false)).toBeNull();
  // Onto a gallery, over its rail.
  expect(way('hung', [4, 33.6, 0], [12, 33.6, 0], false)).toBeNull();
});

it('Ten Thousand Rooms has alleys between its shafts, and a front desk to walk up to', () => {
  expect(way('rooms', [0.4, 0, 42], [0.4, 0, -42], true)).toBeNull();
  expect(way('rooms', [0.4, 3, 0], [0.4, 150, 0], false)).toBeNull();
  expect(way('rooms', [-13.1, 0, 30], [-13.1, 0, 23.5], true)).toBeNull();
});

it('The newer towers let somebody stand and walk at every place that their page shows', () => {
  for (const { id, at, en } of LOTS.slice(6)) for (const v of LANDMARKS.find((l) => l.id === id)!.views) {
    if (v.around) continue;
    const [x, y, z] = v.feet ?? v.at, floor = space.floor(at[0] + x, y - 0.7, at[1] + z, R);
    expect(y - floor, `${en}, ${v.name}: eyes over the floor`).toBeLessThan(3.3);
    expect(y - floor, `${en}, ${v.name}: a floor under it, and not a roof over it`).toBeGreaterThan(0.5);
    // A bench or a trunk may stand at the very spot, so a step to any side counts too.
    const near = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [x + Math.cos(k * 0.785) * 0.8, z + Math.sin(k * 0.785) * 0.8]).filter(([a, b]) => space.fits(at[0] + a, floor + 0.3, at[1] + b, R, 1.5));
    expect(near.length, `${en}, ${v.name}: ways to go`).toBeGreaterThan(2);
  }
});

it('The Moon Bar, the toll hall and the dining room of White Sail have a way in', () => {
  for (const s of [-1, 1]) expect(way('moon', [5 + s * 15, 70.05, 0.6], [5 + s * 10.5, 70.05, 0.6], true), `the door on side ${s}`).toBeNull();
  // From the square up the escalators, and by the stairs in the cage to the bar.
  const up: [number, number, number][] = [[25.5, 0, 33], [-11, 44, 15], [-12, 44, 12], [-12, 44, 8], [-22.7, 44, 8], [-22.7, 44, 5], [-22.7, 51, -5.3], [-19.5, 51, -5.3], [-19.5, 58, 7], [-22.7, 58, 7], [-22.7, 58, 4.7], [-22.7, 64, -5.4], [-19.5, 64, -5.4], [-19.5, 70, 5.3], [-17.1, 70, 5.3], [-17.1, 70, 0.6], [-4, 70, 0.6]];
  for (let i = 1; i < up.length; i++) expect(way('moon', up[i - 1], up[i], true), `the way to ${up[i].join(', ')}`).toBeNull();
  expect(way('toll', [33, 25.3, 1.2], [-11.5, 25.3, 5.2], true)).toBeNull();
  expect(way('sail', [22.5, 190.1, -31], [16, 190.1, -31], true)).toBeNull();
});

it('The Stack, Standing Forest, Eightfold and The Cocoon have a way in, from the street and from the air', () => {
  expect(way('stack', [-2, 0, 30], [-2, 0.05, 10], true)).toBeNull();
  expect(way('stack', [-22, 176.2, 4], [-12, 176.2, 4], false)).toBeNull();
  expect(way('forest', [-23.5, 0, 12], [-23.5, 0.05, 8], true)).toBeNull();
  expect(way('forest', [-23.5, 0.05, 8], [-18, 0.05, 7.4], true)).toBeNull();
  // Along the whole net between its two towers.
  expect(way('forest', [-4, 89.4, 1], [4, 88.98, 1], true)).toBeNull();
  for (let i = 0; i < 4; i++) { const [s, c] = [[0, 1], [1, 0], [0, -1], [-1, 0]][i]; expect(way('eight', [s * 17 + c, 205.6, c * 17 - s], [s * 10 + c, 205.6, c * 10 - s], false), `the opening on side ${i}`).toBeNull(); }
  expect(way('eight', [0.5, 205.6, 7], [0.5, 199.1, 7], false)).toBeNull();
  expect(way('cocoon', [0, 206, 0], [0, 171.2, 0], false)).toBeNull();
});

it('The Pair and Willow can be flown into: the open middle of the bridge, and the crown of the net', () => {
  for (const s of [-1, 1]) expect(way('pair', [1, 104.9, s * 20], [1, 104.9, s * 0.5], false), `the bridge from side ${s}`).toBeNull();
  expect(way('pair', [2.5, 0, 30], [2.5, 0.05, 11], true)).toBeNull();
  expect(way('willow', [10, 255, 12], [10, 243.5, 12], false)).toBeNull();
  expect(way('willow', [-2, 0, 34], [-2, 0.05, 18], true)).toBeNull();
});

it('all can be landed on and keep everybody out of their walls', () => {
  for (const { at, top, door, half, en } of LOTS) {
    const y = space.floor(at[0] + top[0], 500, at[1] + top[1], R);
    expect.soft(Math.abs(y - top[2]), `the top of ${en} at ${y}`).toBeLessThan(12);
    expect(space.fits(at[0] + top[0], y + 0.02, at[1] + top[1], R, H), en).toBe(true);
    expect(space.fits(at[0] + door[0], 0.02, at[1] + door[1], R, H), en).toBe(true);
    // Under no step is there a hole.
    for (let x = -half[0]; x <= half[0]; x += 3.7) for (let z = -half[1]; z <= half[1]; z += 3.3) expect(space.floor(at[0] + x, 500, at[1] + z, R)).toBeGreaterThan(-0.01);
  }
});

it('The Vault can be walked into from the street, up to the drawer and through the eleven rooms, and flown into by its vents', () => {
  const here = new Space(planOf('vault').solids, []), F = 1.28;
  const goes = (walks: boolean, ...points: [number, number, number][]): void => { for (let i = 1; i < points.length; i++) expect(way('vault', points[i - 1], points[i], walks, here), `from ${points[i - 1].join(', ')}`).toBeNull(); };
  goes(true, [0, 0, 32.6], [0, F, 25], [0, F, 12], [0, F, 0]);
  for (const s of [-1, 1]) goes(true, [0, F, 13], [s * 9, F, 13], [s * 9, F, 11.4], [s * 14, F, 11.4], [s * 17.6, F, 9.4], [s * 17.6, F, 6], [s > 0 ? 20.6 : -17.6, F, 5], [s > 0 ? 20.6 : -17.6, F, -5], [s * 17.6, F, -6], [s * 17.6, F, -9.2], [0, F, -9.6]);
  for (let i = 0; i < 11; i++) { const x = -22.2 + (i * 44.4) / 11 + 0.91; goes(true, [x, F, -9.6], [x, F, -12.5], [x + 1.4, F, -12.8]); }
  // From the lift's third stop along the bridge, up the stairs and to the drawer.
  goes(true, [-11.3, 105.25, 0], [10.7, 105.25, 0], [10.7, 105.25, 5.95], [-10.7, 117.25, 5.95], [-10.7, 117.25, 4.55], [0, 122.25, 4.55], [0, 122.25, -5.8]);
  for (const [y, s] of [[50, 1], [50, -1], [142, 1], [142, -1]]) goes(false, [-7.2 * s, y + 0.9, s * 24], [-7.2 * s, y + 0.9, s * 11], [0, y + 0.9, s * 11], [0, y + 0.9, 0]);
  goes(false, [0, F + 0.3, 0], [6.5, F + 0.3, -4], [6.5, 170, -4]);
});

/** Walks or flies through a list of places in a landmark of the districts. */
const tour = (id: string): ((walks: boolean, ...points: [number, number, number][]) => void) => {
  const here = new Space(planOf(id).solids, []);
  return (walks, ...points) => { for (let i = 1; i < points.length; i++) expect(way(id, points[i - 1], points[i], walks, here), `${id} from ${points[i - 1]} to ${points[i]}`).toBeNull(); };
};

it('Union Central leads from the square through its hall up to the oysters, to what was lost, and out to the trains', () => {
  const goes = tour('central');
  for (const s of [-1, 1]) for (const x of [4, 16, 24]) goes(true, [s * x, 0, 33], [s * x, 0.1, 20]);
  for (const s of [-1, 1]) goes(true, [s * 4, 0.1, 20], [s * 4, 0.1, 10], [s * 20, 0.1, 5], [s * 23, 0.1, 0], [s * 32, 4.86, 0], [s * 37, 4.86, 0]);
  goes(true, [37, 4.86, 0], [38, 4.86, 4.3], [55, 4.86, 4.3]);
  goes(true, [-37, 4.86, 0], [-37, 4.86, 14.3], [-41.7, 4.86, 14.3], [-41.7, 4.86, -14]);
  goes(true, [4, 0.1, -20], [4, 0.15, -26.5], [4, 1.1, -30], [4, 1.1, -68]);
});

it('The House of a Thousand Baths lets one in by both cloths, to the baths, up the stairs and out over the roofs', () => {
  const goes = tour('bath');
  for (const x of [-3, 2.7]) goes(true, [x, 0, 24], [x, 0.8, 12], [x, 0.8, 8.9]);
  goes(true, [-3, 0.8, 8.9], [-2.3, 0.8, 8.4], [-2.3, 0.8, 3.6], [0, 0.8, 3.6], [0, 0.8, -4.2]);
  goes(true, [-3, 0.8, 8.9], [13.4, 0.8, 8.9], [13.4, 0.8, 6.7], [1.6, 6.6, 6.7], [-1, 6.6, 6.7], [-1, 6.5, 8.9], [12, 6.5, 8.9]);
  goes(true, [-1, 6.6, 6.7], [-1, 6.6, -3.5], [13, 6.6, -3.5]);
});

it('The All Night Wheel has open aisles, and a bar on its roof', () => {
  const goes = tour('wheel');
  goes(true, [-6.2, 0, 40], [-6.2, 0.06, 17], [-6, 0.06, 10], [-6, 0.06, -39], [0, 0.06, -39.5]);
  for (const s of [-1, 1]) goes(true, [s * 10, 0, 40], [s * 12, 0.06, 26], [s * 12, 0.06, 22.6]);
  goes(true, [6, 46.6, -5], [10, 46.6, 8.6], [14.2, 46.6, 9.6], [18, 46.7, 8.2], [24, 46.7, 8.2]);
});

it('Furnace Nine can be climbed by its stairs, and entered where the iron ran out', () => {
  const goes = tour('furnace');
  goes(true, [2, 0, 24], [2, 0.05, 2], [2, 0.05, -3.4]);
  const levels = [0, 13, 21, 29, 38, 47, 56];
  for (let k = 1; k < levels.length; k++) {
    const [y0, y1] = [levels[k - 1], levels[k]];
    goes(true, [16.64, y0, -17], [16.64, y1, 4.1], [16.64, y1, 5]);
    goes(true, [16.64, y1, 5], [14.3, y1, 4], [14.3, y1, -17], ...(k < 6 ? [[16.64, y1, -17] as [number, number, number]] : []));
  }
});

it('The Well lets everybody through between its legs, and over each bridge', () => {
  const goes = tour('well'), at = (a: number, r: number, y: number): [number, number, number] => [Math.sin(a) * r, y, Math.cos(a) * r];
  goes(true, at(0.95, 42, 0.02), at(0.95, 17.4, 0.02));
  goes(true, at(0.589, 31, 0.02), at(0.589, 28.6, 0.06));
  for (const { y, mid, from, to } of GARDENS) {
    for (const a of [from, to]) goes(true, at(a + (a === from ? 0.055 : -0.055), 22.1, y), at(mid, 22.1, y));
    goes(true, at(mid, 22.1, y), at(mid, 17, y), at(mid + Math.PI, 16.8, y));
    goes(false, at(mid - 0.065, 24.5, y + 3.7), at(mid - 0.065, 40, y + 3.7));
  }
});

it('Thousand Gates has one path from the lake to the shrine', () => {
  const goes = tour('gates'), on: [number, number, number][] = [];
  for (let k = 0; k < PATH.length; k += 20) { const [x, y, z] = PATH[k]; on.push([x, Math.hypot(x + 6, z + 24) > 8.8 ? y + 0.12 : 34.4, z]); }
  goes(true, ...on);
  goes(true, [-6, 34.4, -17], [-6, 35, -20.9]);
});

it('Raindrop can be walked into and flown into, and has a cave behind its fall', () => {
  const goes = tour('raindrop');
  goes(true, [0, 0, 96], [0, 0.1, 57], [0, 0.1, 54]);
  // Round the path to the back of the mountain, and in.
  goes(true, ...Array.from({ length: 12 }, (_, k): [number, number, number] => { const a = (k / 11) * 2.92; return [Math.sin(-a) * 54, 0.12, Math.cos(a) * 54]; }));
  goes(true, [-12, 0, -45], [-12, 0.05, -23], [-7, 0.05, -23], [-3.4, 0.05, -16]);
  goes(true, [-4, 0.05, -8], [-12 + Math.sin(0.72) * 24, 0.05, -16 + Math.cos(0.72) * 24]);
  // In through the film, high up, and along the two walks.
  for (const a of [0.3, 1.9, 4.2]) expect([-0.06, 0, 0.06].some((b) => way('raindrop', [Math.sin(a + b) * 90, 50, Math.cos(a + b) * 90], [Math.sin(a + b) * 62, 50, Math.cos(a + b) * 62], false, new Space(planOf('raindrop').solids, [])) === null), `in from ${a}`).toBe(true);
  for (const [y, r] of [[16, 47], [30, 50]]) { goes(true, ...Array.from({ length: 12 }, (_, k): [number, number, number] => [Math.sin(k * 0.11) * r, y, Math.cos(k * 0.11) * r])); goes(true, [-12, y, -r + 2], [-12, y, -41]); }
});

it('the base has a gate, hangars to fly into, and a room with the city on a table', () => {
  const goes = tour('fort');
  goes(true, [0, 0, 187], [0, 0, 150], [0, 0, 124]);
  goes(true, [0, 0.05, 115], [0, 0.05, 104]);
  goes(false, [-74, 8, -80], [-74, 8, -120]);
});

it('the steelworks is one hall from end to end', () => {
  const goes = tour('foundry');
  goes(true, [-166, 0, 12], [-120, 0, 12]);
  goes(false, [-165, 30, 0], [-60, 30, 0]);
});

it('the bank lets a flyer fall from its hall into the vault, and the tunnels lead out of it three ways', () => {
  const { y: Y } = VAULT, P = Y + 1.05, goes = (walks: boolean, ...on: [number, number, number][]): void => { for (let i = 1; i < on.length; i++) expect(way('carp', on[i - 1], on[i], walks, below), `from ${on[i - 1].map((v) => v.toFixed(1)).join(', ')}`).toBeNull(); };
  const below = new Space([...new Set([[1250, 2990], [1500, 3100], [1942, 3144], [2250, 3144], [2558, 3125]].map(([x, z]) => tile(...tileAt(x, z))!))].flatMap((t) => t.plan.solids).concat(DEEP.flatMap(lotBoxes)), []);
  goes(true, [0, 0, 42], [0, 0.05, 15]);
  goes(false, [0, 3, 14], [0, 3, 0], [0, Y + 0.5, 0]);
  // To the gold, out through the wall, and to the market.
  goes(true, [0, Y + 0.45, 0], [0, Y + 0.45, -8], [0, Y, -12], [0, Y, -31.75], [14.5, Y, -31.75]);
  goes(true, ...Array.from({ length: 21 }, (_, k): [number, number, number] => [15 + k * 3.05, Y, dug(15 + k * 3.05)]), [79, Y, -32]);
  goes(true, [79, Y, -32], [112, Y, -32], [112, Y, 30], [112, P, 44]);
  // Along the tubes, around the vault, to the trains, and back in the way the gold goes.
  goes(true, [112, P, 44], [-57, P, 44], [-57, P, 8], [-45, P, 8], [-45, P, 0], [-20, Y, 0], [-14, Y, 0]);
  goes(false, ...Array.from({ length: 58 }, (_, k): [number, number, number] => { const q = along(k * 10 - 4); return [q.x, Y + 2, q.z]; }), [LAST[0] + 20, Y + 2, -154]);
  // Up the old river and out of the quay.
  goes(true, [152, Y, -10], [152, Y, -15.9], [178, Y, -15.7], [240, Y, -15.7], [300, Y + 3.075, -15.7], [400, Y + 6.15, -15.7], [480, Y + 9.225, -15.7], [590, BROOK.floor, -15.7]);
  goes(false, [590, -11, -17], [600, -11, -19], [600, -3.3, -19], [625, -3.3, -19]);
});

it('the landmarks of the districts have their place to themselves, and land to stand on', () => {
  for (const { id, at, half, top, door, en, pit } of OUTER) {
    const plan = planOf(id), here = new Space(plan.solids, []);
    const on = (x: number, z: number): boolean => Math.abs(x - at[0]) < half[0] - 0.1 && Math.abs(z - at[1]) < half[1] - 0.1;
    expect(plan.houses.filter((h) => h.x1 > at[0] - half[0] + 0.4 && h.x0 < at[0] + half[0] - 0.4 && h.z1 > at[1] - half[1] + 0.4 && h.z0 < at[1] + half[1] - 0.4), en).toEqual([]);
    expect([...plan.props, ...plan.landed].filter((p) => on(p.at[0], p.at[2])), en).toEqual([]);
    expect(plan.lamps.filter((p) => on(p.x, p.z)), en).toEqual([]);
    const y = here.floor(at[0] + top[0], 500, at[1] + top[1], R);
    expect.soft(Math.abs(y - top[2]), `the top of ${en} at ${y}`).toBeLessThan(12);
    expect(here.fits(at[0] + top[0], y + 0.02, at[1] + top[1], R, H), en).toBe(true);
    expect(here.fits(at[0] + door[0], here.floor(at[0] + door[0], 2, at[1] + door[1], R) + 0.02, at[1] + door[1], R, H), en).toBe(true);
    for (let x = -half[0] - 4; x <= half[0] + 4; x += 3.7) for (let z = -half[1] - 4; z <= half[1] + 4; z += 3.3) if (!pit || Math.hypot(x, z) > 9) expect(here.floor(at[0] + x, 500, at[1] + z, R), `${x}, ${z}`).toBeGreaterThan(-0.2);
    for (const v of DISTRICT_LANDMARKS.find((l) => l.id === id)!.views) {
      if (v.around) continue;
      const [vx, vy, vz] = v.feet ?? v.at, floor = here.floor(at[0] + vx, vy - 0.7, at[1] + vz, R);
      expect.soft(Math.abs(vy - floor - 1.7), `${en}, ${v.name}: eyes over the floor ${floor}`).toBeLessThan(0.5);
    }
  }
});

it('nothing of the city stands on their blocks', () => {
  for (const { at, half, en } of LOTS) {
    const on = (x: number, z: number): boolean => Math.abs(x - at[0]) < half[0] - 0.1 && Math.abs(z - at[1]) < half[1] - 0.1;
    const { houses, open, props, landed, lamps } = mile();
    expect(houses.filter((h) => on((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2)).length + open.filter((o) => on((o.at[0] + o.at[2]) / 2, (o.at[1] + o.at[3]) / 2)).length, en).toBe(0);
    expect([...props, ...landed].filter((p) => on(p.at[0], p.at[2])), en).toEqual([]);
    expect(lamps.filter((p) => on(p.x, p.z)), en).toEqual([]);
  }
});

it('loads the towers that were built last, with every surface they wear', async () => {
  for (const { id } of [...LOTS, ...OUTER, ...DEEP]) {
    const file = readFileSync(`art/landmarks/${id}.ktx2`);
    const [real, game] = await Promise.all([file, readFileSync(`public/landmarks/${id}.ktx2`)].map((f) => opened<About>(new Uint8Array(f).buffer)));
    expect(game.about.thin, `run node tools/landmarks/game.ts for ${id}`).toBe(createHash('sha256').update(file).digest('hex').slice(0, 16));
    // Its light comes back as it was, but for a few percent.
    const back = whole(game.about, game.lists);
    expect(Object.keys(back)).toEqual(Object.keys(real.lists));
    const glow = (e: number): number[] => [0, 9, 18].map((k) => ((e >>> k) & 511) * 2 ** ((e >>> 27) - 24));
    for (const [name, list] of Object.entries(real.lists)) {
      const got = back[name];
      let worst = 0;
      if (got.length !== list.length) throw new Error(name);
      if (/^section\d+ e$/.test(name)) for (let i = 0; i < list.length; i++) { const [a, b] = [glow(got[i]), glow(list[i])]; worst = Math.max(worst, ...a.map((v, c) => Math.abs(v - b[c]) / (Math.max(...b) + 0.001))); }
      else if (/^section\d+ w$/.test(name)) for (let i = 0; i < list.length; i++) worst = Math.max(worst, Math.abs(got[i] - list[i]) / 127);
      else if (name.startsWith('volume')) for (let i = 0; i < list.length; i++) { const [a, b] = [DataUtils.fromHalfFloat(got[i]), DataUtils.fromHalfFloat(list[i])]; worst = Math.max(worst, Math.abs(a - b) / Math.max(1, Math.abs(b))); }
      else if (/^(section|part)\d+ (far )?(p|uv)$/.test(name)) { for (let i = 0; i < list.length; i++) if (Math.abs(got[i] - list[i]) > 2) throw new Error(`${name} at ${i}`); }
      else for (let i = 0; i < list.length; i++) if (got[i] !== list[i]) throw new Error(`${name} at ${i}`);
      expect(worst, `${id}, ${name}`).toBeLessThan(0.15);
    }
  }
  const { lists } = await opened(new Uint8Array(readFileSync('public/landmarks/surfaces.ktx2')).buffer);
  expect(Object.keys(lists)).toEqual(WORN.filter((f) => !existsSync(`public/night/${f}.glb`)).flatMap((f) => [`${f}-c`, `${f}-n`]).concat('signs'));
});
