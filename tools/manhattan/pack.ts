/** Puts the island into one file that the game reads: `node tools/manhattan/pack.ts [folder]`. What goes in comes from the .py files beside this one. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { deflateSync } from 'node:zlib';
import { ShapeUtils, Vector2 } from 'three';
import { CELL, GROWN, LONG, LONG_OF, MAKES, ROOFS, SHORE_STEP, SKIN_OF, STEP, TILE, TREE_STEP, WIDE, YOUNG, X0, Z0, type IslandAbout } from '../../src/content/island/form.ts';
import { roadWide } from '../../src/content/island/cars.ts';
import { islandFrom, type IslandLists } from '../../src/content/island/index.ts';
import { PERCHES } from '../../src/content/island/landmarks.ts';
import type { ShoreList } from '../../src/content/island/shores.ts';
import { stretches } from '../../src/content/island/streets.ts';
import { along, Solid, type Storey } from './solid.ts';
import { packed, sealed, type List } from '../../src/landmarks/pack.ts';

const DATA = process.argv[2] ?? process.env.MANHATTAN ?? `${homedir()}/ny`;
const read = <T>(name: string): T => JSON.parse(readFileSync(`${DATA}/${name}.json`, 'utf8')) as T;
interface Tier { r: number[][]; y: [number, number]; s: number[]; up?: number; lean?: number }
interface House { id: number; at: [number, number]; g: number; src: string; make: string; wall: number; turn: number; year: number; class: string; floors: number; tiers: Tier[]; roof: [string, number, number, number, number, number, number][] }
const houses = read<House[]>('houses');
const ground = read<{ tiles: Record<string, { pieces: [string, number, number[]][] }>; streets: { name: string; width: number; way: string; lanes: number; kind: number; level?: number[]; line: number[] }[]; crossings: [number, number, number, number][] }>('ground');
const things = read<{ tiles: Record<string, [string, number, number, number, number][]> }>('things').tiles;
const trees = read<{ tiles: Record<string, [number, number, number, number, number][]>; street: [number, number, number][] }>('trees');
/** What the scan read of the street trees' heights, by where they stand. */
const heights = new Map(trees.street.map(([x, z, h]) => [`${x.toFixed(2)} ${z.toFixed(2)}`, h]));
const shops = read<Record<string, { fronts: { wall: [number, number, number, number]; shops: [number, number, string, string, boolean][] }[] }>>('shops');

const step = (v: number): number => Math.round(v / STEP);
const key = (x: number, z: number): string => `${Math.floor((x - X0) / TILE)},${Math.floor((z - Z0) / TILE)}`;

type P = [number, number];
const turn = (a: P, b: P, c: P): number => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
/** Cuts an outline with holes into parts without dents, as few as come easily. */
function parts(rings: P[][]): number[][] {
  const pts = rings.flat();
  const faces = ShapeUtils.triangulateShape(rings[0].map(([x, z]) => new Vector2(x, z)), rings.slice(1).map((r) => r.map(([x, z]) => new Vector2(x, z))));
  const out: (number[] | null)[] = faces.map(([a, b, c]) => (turn(pts[a], pts[b], pts[c]) > 0 ? [a, b, c] : [a, c, b])).filter(([a, b, c]) => turn(pts[a], pts[b], pts[c]) > 0);
  const owner = new Map<number, number>();
  const edge = (a: number, b: number): number => a * 4096 + b;
  out.forEach((f, i) => f!.forEach((a, k) => owner.set(edge(a, f![(k + 1) % 3]), i)));
  const round = (f: number[]): boolean => f.every((_, k) => turn(pts[f[k]], pts[f[(k + 1) % f.length]], pts[f[(k + 2) % f.length]]) >= 0);
  for (let i = 0; i < out.length; i++) for (let again = true; again;) {
    again = false;
    const f = out[i];
    if (!f) break;
    for (let k = 0; k < f.length; k++) {
      const [a, b] = [f[k], f[(k + 1) % f.length]], j = owner.get(edge(b, a));
      if (j === undefined || j === i) continue;
      const g = out[j]!, m = g.indexOf(b);
      // The other part goes in between a and b, from a's side to b's.
      const between = Array.from({ length: g.length - 2 }, (_, n) => g[(m + 2 + n) % g.length]);
      const one = [...f.slice(0, k + 1), ...between, ...f.slice(k + 1)];
      if (one.length > 24 || new Set(one).size !== one.length || !round(one)) continue;
      out[i] = one;
      out[j] = null;
      one.forEach((p, n) => owner.set(edge(p, one[(n + 1) % one.length]), i));
      again = true;
      break;
    }
  }
  return out.filter((f) => f !== null);
}

const names = (all: Iterable<string>): string[] => {
  const many = new Map<string, number>();
  for (const a of all) many.set(a, (many.get(a) ?? 0) + 1);
  return [...many].toSorted((a, b) => b[1] - a[1]).map(([a]) => a);
};
const about: IslandAbout = {
  things: names(Object.values(things).flatMap((t) => t.map((q) => q[0]).filter((k) => k !== 'parktree'))), trades: names(Object.values(shops).flatMap((s) => s.fronts.flatMap((f) => f.shops.map((q) => q[2])))),
  streets: names(ground.streets.map((s) => s.name)), classes: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', chart: [(WIDE * TILE) / CELL, (LONG * TILE) / CELL],
  from: ['New York City Open Data', 'NOAA 2017 NYC topobathy lidar', 'Overture Maps, OpenStreetMap contributors'],
};

const tiles: number[] = [], skins: number[] = [], tops: number[] = [], many: number[] = [], sides: number[] = [], corners: number[] = [];
const house: number[] = [], tiers: number[] = [], rings: number[] = [], around: number[] = [], walls: number[] = [], looks: number[] = [], cuts: number[] = [], cut: number[] = [], roofs: number[] = [];
const groves: number[] = [], treeAt: number[] = [], treeSize: number[] = [];
const thing: number[] = [], fronts: number[] = [], shop: number[] = [], said: string[] = [];
const chart = new Uint8Array(about.chart[0] * about.chart[1]);
/** Paints a part into the chart, by the middle of every cell. */
const paint = (q: number[], what: number): void => {
  const [xs, zs] = [q.filter((_, i) => !(i & 1)), q.filter((_, i) => i & 1)];
  for (let k = Math.floor((Math.min(...zs) - Z0) / CELL); k <= (Math.max(...zs) - Z0) / CELL; k++) for (let i = Math.floor((Math.min(...xs) - X0) / CELL); i <= (Math.max(...xs) - X0) / CELL; i++) {
    const [x, z] = [X0 + (i + 0.5) * CELL, Z0 + (k + 0.5) * CELL];
    let [low, high] = [0, 0];
    for (let n = 0; n < q.length; n += 2) {
      const m = (n + 2) % q.length, side = (q[m] - q[n]) * (z - q[n + 1]) - (q[m + 1] - q[n + 1]) * (x - q[n]);
      if (side > 0) high++; else if (side < 0) low++;
    }
    if (!(low && high) && i >= 0 && k >= 0 && i < about.chart[0] && k < about.chart[1]) chart[k * about.chart[0] + i] = what;
  }
};

/**
 * What stands before each wall, from the storeys as they are built. The city's own number for a neighbor is its highest roof, and a wall that leaves
 * away everything below that is a hole wherever the neighbor steps back. `walls.ts` looks for what is left.
 */
const solid = new Solid(houses.flatMap((h) => (PERCHES.get(h.id)?.cut === 0 ? [] : h.tiers.map((t): Storey => ({ id: h.id, y0: t.y[0], y1: t.y[1], rings: t.r })))));
let [mended, lowered] = [0, 0];
for (const h of houses) {
  if (PERCHES.has(h.id)) continue;
  for (const t of h.tiers) {
    let at = 0, least = t.y[0];
    for (const r of t.r) for (let n = 0; n < r.length; n += 2, at++) {
      const m = (n + 2) % r.length, [ax, az, bx, bz] = [r[n], r[n + 1], r[m], r[m + 1]];
      if (Math.hypot(bx - ax, bz - az) < 0.05) continue;
      if (t.s[at] > 0) {
        const high = Math.min(...along(ax, az, bx, bz, 0.5).map(([x, z]) => solid.high(x, z, (id) => id !== h.id)));
        if (high < t.s[at] - 0.3) mended++;
        // Where nothing covers it, it's a wall like any other, with windows.
        t.s[at] = high > Math.max(2, t.y[0] + 0.3) ? Math.min(high, t.s[at]) : -1;
      }
      if (t.y[0] > 0.5) for (const [x, z] of along(ax, az, bx, bz, -0.5)) least = Math.min(least, Math.max(0, ...solid.at(x, z).filter((q) => q.id === h.id && q.y0 < t.y[0] - 0.1).map((q) => q.y1)));
    }
    // A step that the scan put a little over the one below it goes down to it. What hangs far out does so in truth.
    if (least < t.y[0] - 0.05 && (h.src === 'scan' || t.y[0] - least < 6)) { t.y[0] = least; lowered++; }
  }
}
console.log(`${mended} walls reach lower than the city's numbers say, ${lowered} storeys go down to the one below`);

const homes = new Map<string, House[]>();
for (const h of houses) { const k = key(...h.at); homes.set(k, [...(homes.get(k) ?? []), h]); }
let [pieces, stood, put, lost] = [0, 0, 0, 0];
for (let j = 0; j < LONG; j++) for (let i = 0; i < WIDE; i++) {
  const k = `${i},${j}`, own = homes.get(k) ?? [], g = ground.tiles[k]?.pieces ?? [], t = (things[k] ?? []).filter((q) => q[0] !== 'parktree');
  // In rows ten meters wide, there and back, so that each tree is a short step from the one before.
  const row = (q: [number, ...number[]]): number => Math.floor((q[0] - X0) / 10);
  const grove = (trees.tiles[k] ?? []).toSorted((a, b) => row(a) - row(b) || (row(a) % 2 ? b[1] - a[1] : a[1] - b[1]));
  if (!own.length && !g.length && !grove.length) continue;
  groves.push(grove.length);
  for (const [x, z, high, wide, kind] of grove) {
    treeAt.push(Math.round((x - X0 - i * TILE) / TREE_STEP), Math.round((z - Z0 - j * TILE) / TREE_STEP));
    treeSize.push(Math.round(high / TREE_STEP), Math.round(wide / TREE_STEP), kind);
  }
  tiles.push(i, j, pieces, stood, put, 0);
  for (const [skin, top, q] of g) {
    const what = SKIN_OF.indexOf(skin as (typeof SKIN_OF)[number]);
    const c: number[] = [];
    for (let n = 0; n < q.length; n += 2) { const [a, b] = [step(q[n]), step(q[n + 1])]; if (a !== c.at(-2) || b !== c.at(-1)) c.push(a, b); }
    while (c.length > 2 && c[0] === c.at(-2) && c[1] === c.at(-1)) c.length -= 2;
    if (c.length < 6) continue;
    skins.push(what);
    tops.push(Math.round(top * 100));
    sides.push(c.length / 2);
    corners.push(...c);
    pieces++;
    paint(q, [2, 1, 3, 1, 0, 1][what]);
  }
  for (const h of own) {
    const from = tiers.length, top = roofs.length;
    for (const { r, y, s, up, lean } of h.tiers) {
      // Corners that fall on the same step are one, and the side between them is gone.
      let at = 0;
      const now: P[][] = [], how: number[][] = [];
      for (const ring of r) {
        const [pts, hs]: [P[], number[]] = [[], []];
        for (let n = 0; n < ring.length; n += 2, at++) {
          const p: P = [step(ring[n]), step(ring[n + 1])], m = (n + 2) % ring.length;
          if (p[0] === step(ring[m]) && p[1] === step(ring[m + 1])) continue;
          pts.push(p);
          hs.push(s[at] > 0 ? Math.round(s[at] * 10) : s[at]);
        }
        if (pts.length > 2) { now.push(pts); how.push(hs); } else if (ring === r[0]) break;
      }
      if (!now.length) continue;
      const cutted = parts(now);
      if (!cutted.length) { lost++; continue; }
      tiers.push(Math.round(y[0] * 100), Math.round(y[1] * 100), Math.round((up ?? 0) * 100), up && lean !== undefined ? Math.round(lean * 10) % 3600 : -1);
      rings.push(now.length);
      for (const p of now) { around.push(p.length); walls.push(...p.flat()); }
      looks.push(...how.flat());
      cuts.push(cutted.length);
      for (const c of cutted) cut.push(c.length, ...c);
    }
    if (tiers.length === from) { lost++; continue; }
    for (const [kind, ...v] of h.roof) roofs.push(ROOFS.indexOf(kind as (typeof ROOFS)[number]), ...v.map(step));
    house.push(step(h.at[0]), step(h.at[1]), Math.round(h.g * 100), Math.round(h.turn * 10), MAKES.indexOf(h.make as (typeof MAKES)[number]), h.wall, h.year, Math.round(h.floors), about.classes.indexOf((h.class || 'Z')[0]), (tiers.length - from) / LONG_OF.tiers, (roofs.length - top) / 7, h.id);
    for (const f of shops[h.id]?.fronts ?? []) {
      if (!f.shops.length) continue;
      fronts.push(stood, ...f.wall.map(step), f.shops.length);
      for (const [along, wide, trade, name, open] of f.shops) { shop.push(Math.round(along * 100), Math.round(wide * 100), about.trades.indexOf(trade), open ? 1 : 0); said.push((name ?? '').replaceAll('\n', ' ')); }
    }
    stood++;
  }
  for (const [kind, x, z, way, size] of t) {
    // Street trees are as high as the scan saw them. Where it saw nothing they stay young.
    const high = kind === 'tree' ? heights.get(`${x.toFixed(2)} ${z.toFixed(2)}`) : undefined;
    const now = kind !== 'tree' ? Math.round(size * 100) : high ? Math.round(Math.max(0.6, Math.min(5, high / YOUNG)) * 100) : Math.min(GROWN - 20, Math.round(size * 100));
    thing.push(about.things.indexOf(kind), step(x), step(z), Math.round(way), now);
    put++;
  }
}
many.push(0);
const line: number[] = [], street: number[] = [];
for (const s of ground.streets) {
  street.push(about.streets.indexOf(s.name), Math.round(s.width * 100), ['TW', 'FT', 'TF'].indexOf(s.way), s.lanes ?? 0, s.kind * 100 + Math.max(0, ...(s.level ?? [13])), s.line.length / 2);
  line.push(...s.line.map(step));
}
const i32 = (a: number[]): Int32Array => Int32Array.from(a), u8 = (a: number[]): Uint8Array => {
  if (a.some((v) => v > 255 || v < 0)) throw new Error('Too large for a byte');
  return Uint8Array.from(a);
};
const lists: Record<string, readonly [List, number]> = {
  tiles: [i32(tiles), LONG_OF.tiles], skins: [u8(skins), 1], tops: [Int8Array.from(tops), 1], sides: [u8(sides), 1], corners: [i32(corners), 2],
  houses: [i32(house), LONG_OF.houses], tiers: [i32(tiers), LONG_OF.tiers], rings: [u8(rings), 1], around: [Uint16Array.from(around), 1], walls: [i32(walls), 2], looks: [i32(looks), 1],
  cuts: [Uint16Array.from(cuts), 1], cut: [Uint16Array.from(cut), 1], roofs: [i32(roofs), LONG_OF.roofs], things: [i32(thing), LONG_OF.things],
  fronts: [i32(fronts), LONG_OF.fronts], shops: [i32(shop), LONG_OF.shops], said: [new Uint8Array(new TextEncoder().encode(said.join('\n'))), 1],
  streets: [i32(street), LONG_OF.streets], lines: [i32(line), 2], crossings: [i32(ground.crossings.flat().map(step)), LONG_OF.crossings], chart: [chart, 1],
  groves: [i32(groves), LONG_OF.groves], treeAt: [i32(treeAt), LONG_OF.treeAt], treeSize: [u8(treeSize), LONG_OF.treeSize],
};
// Across the water, from shores.py.
const shores = read<{ pieces: [number, number, number[]][]; walls: [number, number, number[]][]; streets: [number, number[]][]; trees: [number, number, number, number][]; boxes: number[][] }>('shores');
const half = (v: number): number => Math.round(v / SHORE_STEP);
Object.assign(lists, {
  shorePiece: [u8(shores.pieces.flatMap(([kind, high, q]) => [q.length / 2, kind, high])), LONG_OF.shorePiece], shoreAt: [i32(shores.pieces.flatMap((p) => p[2].map(step))), 2],
  shoreRing: [i32(shores.walls.flatMap(([from, to, q]) => [q.length / 2, from, to])), LONG_OF.shoreRing], shoreWall: [i32(shores.walls.flatMap((w) => w[2].map(half))), 2],
  shoreRoadOf: [i32(shores.streets.flatMap(([wide, q]) => [q.length / 2, wide])), LONG_OF.shoreRoadOf], shoreRoad: [i32(shores.streets.flatMap((s) => s[1].map(half))), 2],
  shoreBox: [i32(shores.boxes.flatMap((b) => [half(b[0]), half(b[1])])), LONG_OF.shoreBox],
  shoreShape: [u8(shores.boxes.flatMap((b) => [Math.max(1, Math.round(b[2])), Math.max(1, Math.round(b[3])), Math.round(b[4]) % 180, b[7]])), LONG_OF.shoreShape],
  shoreHigh: [Uint16Array.from(shores.boxes.flatMap((b) => [Math.round(b[6] * 10), Math.round(b[5])])), LONG_OF.shoreHigh],
  shoreTree: [i32(shores.trees.flatMap((t) => [half(t[0]), half(t[1])])), LONG_OF.shoreTree], shoreCrown: [u8(shores.trees.flatMap((t) => [Math.round(t[2]), Math.round(t[3])])), LONG_OF.shoreCrown],
} satisfies Record<ShoreList, [List, number]>);
// The roads' widths take the whole ground, so the island is opened once without them.
islandFrom(about, Object.fromEntries(Object.entries(lists).map(([name, [list]]) => [name, list])) as unknown as IslandLists);
lists.roads = [u8(stretches().map((s) => Math.min(255, Math.round(roadWide(s) * 10)))), 1];
for (const [name, [list, stride]] of Object.entries(lists)) {
  const one = deflateSync(packed({}, { [name]: [list, stride] }), { level: 9 });
  console.log(name.padEnd(10), String(list.length / stride).padStart(9), `${(one.length / 1e6).toFixed(2)} MB`);
}
const file = sealed(packed(about, lists), (b) => deflateSync(b, { level: 9 }));
mkdirSync('public/manhattan', { recursive: true });
writeFileSync('public/manhattan/island.ktx2', file);
console.log(`${stood} houses, ${pieces} pieces of ground, ${put} things, ${said.length} shops, ${treeSize.length / 3} trees, ${lost} lost, ${(file.length / 1e6).toFixed(2)} MB`);
