import type { Street, Rect } from '../mile/plan.ts';
import { riverside, type Riverside } from './bridges.ts';
import { gridAt, gridsOn, landAt, TILES } from './districts.ts';
import { quayside, shore, walkOf } from './rivers.ts';
import { bridged, rectOf, streetsIn } from './streets.ts';

/** From the wall, clear of machines on one side and of trees and bicycles on the other. */
const OFF = 1.24;
interface Spot { x: number; y: number; z: number }
/** The sidewalks of a tile, and which of its corners lie on the avenue on each side: north, east, south, west. */
interface Part { spots: Spot[]; links: (readonly [number, number])[]; rims: readonly number[][]; /** Where its bridges on the avenues around it begin and end, by side as well. */ heads: readonly number[][]; /** The first of its links that has to do with water. */ wet: number; /** How many of its spots, the first ones, are corners of streets. */ corners: number }

/** How far from its middle people walk along a street. Lanes have no cars, so there they take the road. */
const off = (s: Street): number => (s.road < 4 ? s.road * 0.55 : s.line - OFF);

const known = new Map<number, Part>();
export function part(i: number, j: number): Part | null {
  const land = landAt(i, j);
  if (land === 'sea' || land === 'mile') return null;
  const key = j * TILES + i, had = known.get(key);
  if (had) return had;
  const out: Part = { spots: [], links: [], rims: [[], [], [], []], heads: [[], [], [], []], wet: 0, corners: 0 };
  // Nobody strolls where planes and cranes move.
  if (land === 'airport' || land === 'docks') { known.set(key, out); return out; }
  const at = rectOf(i, j), water = riverside(at, ...bridged(i, j)), ids = gridsOn(i, j);
  const add = (x: number, z: number): number => out.spots.push({ x, y: 0, z }) - 1;
  const join = (a: number | null, b: number | null): void => { if (a !== null && b !== null && a !== b) out.links.push([a, b]); };
  /** What lies along the near sidewalk of each avenue: corners, and the heads of bridges. */
  const along: [number, number][][] = [[], [], [], []];
  for (const id of ids) {
    const { ns, ew } = streetsIn(i, j, id), names = new Map<string, number>();
    const corner = (a: number, b: number, sx: number, sz: number): number | null => {
      // Of the avenues around it, a tile has the near side only.
      if (!ns[a] || !ew[b] || (a === 0 && sx < 0) || (a === ns.length - 1 && sx > 0) || (b === 0 && sz < 0) || (b === ew.length - 1 && sz > 0)) return null;
      const name = `${a} ${b} ${sx} ${sz}`, old = names.get(name);
      if (old !== undefined) return old;
      const x = ns[a].at + sx * off(ns[a]), z = ew[b].at + sz * off(ew[b]), edges = [b === 0, a === ns.length - 1, b === ew.length - 1, a === 0];
      // Where the avenues themselves meet, all parts of a tile share the corner.
      const outer = edges.filter(Boolean).length > 1;
      if (water && ((ids.length > 1 && gridAt(x, z) !== id) || (!outer && quayside(x, z) < 0.3))) return null;
      const n = add(x, z);
      names.set(name, n);
      edges.forEach((on, side) => {
        if (!on) return;
        out.rims[side].push(n);
        along[side].push([side % 2 ? z : x, n]);
      });
      return n;
    };
    const inner = (a: number | null, b: number | null, edge: boolean): void => {
      if (a === null || b === null || (edge && water)) return;
      if (water && !dry(out.spots[a], out.spots[b])) return;
      join(a, b);
    };
    ns.forEach((_, a) => ew.forEach((__, b) => {
      for (const s of [-1, 1]) {
        // Along an avenue with a bridge, the links come later.
        const [onEW, onNS] = [b === 0 || b === ew.length - 1, a === 0 || a === ns.length - 1];
        inner(corner(a, b, -1, s), corner(a, b, 1, s), onEW);
        inner(corner(a, b, s, -1), corner(a, b, s, 1), onNS);
        inner(corner(a, b, 1, s), corner(a + 1, b, -1, s), onEW);
        inner(corner(a, b, s, 1), corner(a, b + 1, s, -1), onNS);
      }
    }));
  }
  out.corners = out.spots.length;
  if (water) {
    out.wet = out.links.length;
    riverWalks(out, water, at, along);
    mend(out);
  }
  known.set(key, out);
  return out;
}

const dry = (a: Spot, b: Spot): boolean => {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2);
  for (let k = 0; k <= n; k++) if (quayside(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n) < 0.3) return false;
  return true;
};
/** People stroll along the water too. They come onto its walks from every street that ends there, and from the ends of the bridges. */
function riverWalks(out: Part, { water, crossings }: Riverside, [x0, z0, x1, z1]: Rect, along: [number, number][][]): void {
  const add = (x: number, z: number): number => out.spots.push({ x, y: 0, z }) - 1, corners = out.spots.length;
  /** The stretches of the walks, from spot to spot. */
  const walk: [number, number][] = [];
  const over = (x: number, z: number, room: number): boolean => crossings.some(({ at: [a, b, c, d] }) => x > a - room && x < c + room && z > b - room && z < d + room);
  for (const { river, line } of water.rivers) for (const side of [-1, 1]) {
    let last = -1, gone = 1e9;
    const wide = walkOf(river) * 0.43;
    line.forEach((s, k) => {
      const x = s.x - side * s.dz * (s.half + wide), z = s.z + side * s.dx * (s.half + wide), was = last < 0 ? null : out.spots[last];
      if (k > 0) gone += Math.hypot(s.x - line[k - 1].x, s.z - line[k - 1].z);
      if (x < x0 || z < z0 || x > x1 || z > z1 || shore(x, z) < wide * 0.5 || over(x, z, 0.5)) { last = -1; gone = 1e9; return; }
      if (gone < 26 && was && k + 1 < line.length) {
        const next = line[k + 1], [nx, nz] = [next.x - side * next.dz * (next.half + wide), next.z + side * next.dx * (next.half + wide)];
        if (nx > x0 && nz > z0 && nx < x1 && nz < z1 && shore(nx, nz) > wide * 0.5 && !over(nx, nz, 0.5)) return;
      }
      const n = add(x, z);
      walk.push([was ? last : n, n]);
      [last, gone] = [n, 0];
    });
  }
  /** The nearest place on the walks that one gets to without a swim, as a spot of its own if it lies between two others. */
  const nearest = (p: Spot, most: number, good: (q: Spot) => boolean = () => true): number => {
    let best: { k: number; t: number; x: number; z: number } | null = null, far = most;
    walk.forEach(([a, b], k) => {
      const [q, r] = [out.spots[a], out.spots[b]], n = Math.max(1, Math.round(Math.hypot(r.x - q.x, r.z - q.z)));
      for (let t = 0; t <= n; t++) {
        const o = { x: q.x + ((r.x - q.x) * t) / n, y: 0, z: q.z + ((r.z - q.z) * t) / n }, d = Math.hypot(o.x - p.x, o.z - p.z);
        if (d < far && good(o) && dryWay(p, o)) [best, far] = [{ k, t: t / n, x: o.x, z: o.z }, d];
      }
    });
    if (!best) return -1;
    const { k, t, x, z } = best as { k: number; t: number; x: number; z: number }, [a, b] = walk[k];
    if (t < 0.06) return a;
    if (t > 0.94) return b;
    const n = add(x, z);
    walk.splice(k, 1, [a, n], [n, b]);
    return n;
  };
  for (const { way, street: s, sides, from, to } of crossings) for (const side of sides) {
    const o = s.at + side * off(s), heads = [from, to].map((a) => (way === 'ns' ? add(o, a) : add(a, o)));
    const rim = way === 'ns' ? (side > 0 ? 3 : 1) : side > 0 ? 0 : 2;
    if (sides.length === 1) {
      along[rim].push([from, heads[0]], [to, heads[1]]);
      out.heads[rim].push(...heads);
    } else out.links.push([heads[0], heads[1]], ...(side > 0 ? heads.map((h) => [h - 2, h] as const) : []));
    for (const h of heads) {
      const n = nearest(out.spots[h], 30);
      if (n >= 0) out.links.push([h, n]);
      out.spots.forEach((q, k) => { if (k < h && Math.hypot(q.x - out.spots[h].x, q.z - out.spots[h].z) < 4) out.links.push([k, h]); });
    }
  }
  for (const list of along) {
    list.sort((a, b) => a[0] - b[0]);
    for (let k = 0; k + 1 < list.length; k++) out.links.push([list[k][1], list[k + 1][1]]);
  }
  // Streets that end at the water, and corners next to it.
  for (let n = 0; n < corners; n++) {
    const p = out.spots[n];
    if (quayside(p.x, p.z) > 45) continue;
    const q = nearest(p, 46, (o) => walkable(p, o));
    if (q >= 0) out.links.push([n, q]);
  }
  for (const [a, b] of walk) if (a !== b) out.links.push([a, b]);
}
/** Any stretch of sidewalk that still lies on its own is joined to the nearest other one, over dry ground. */
function mend({ spots, links }: Part): void {
  for (let tries = 0; tries < 12; tries++) {
    const next = spots.map((): number[] => []), of = spots.map(() => -1);
    for (const [a, b] of links) { next[a].push(b); next[b].push(a); }
    const sizes = spots.flatMap((_, s) => {
      if (of[s] >= 0) return [];
      const open = [s];
      let n = 0;
      for (of[s] = s; open.length; n++) for (const k of next[open.pop()!]) if (of[k] < 0) { of[k] = s; open.push(k); }
      return [[s, n]];
    }).toSorted((a, b) => b[1] - a[1]);
    // Across a corner there may be a house, so straight ways come first.
    let best: [number, number] | null = null, far = 90;
    for (const [s] of sizes.slice(1)) spots.forEach((p, a) => {
      if (of[a] !== s) return;
      spots.forEach((q, b) => {
        const [dx, dz] = [Math.abs(q.x - p.x), Math.abs(q.z - p.z)], d = dx + dz > 45 ? 99 : Math.max(dx, dz) + Math.min(dx, dz) * 3;
        if (of[b] !== s && d < far && dryWay(p, q)) [best, far] = [[a, b], d];
      });
    });
    if (!best) return;
    links.push(best);
  }
}
const dryWay = (a: Spot, b: Spot): boolean => {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z));
  for (let k = 1; k < n; k++) if (shore(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n) < 0.6) return false;
  return true;
};
/** Straight down the street or close by. Anything else would lead through a house. */
const walkable = (a: Spot, b: Spot): boolean => Math.min(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) < 1.2 || Math.hypot(a.x - b.x, a.z - b.z) < 9;


/** Whether something at a place leaves room for those who walk along the water, over its bridges or from one to the other. */
export function clear(i: number, j: number): (x: number, z: number, room: number) => boolean {
  const { spots, links, wet, heads } = part(i, j)!, ways = links.slice(wet).map(([a, b]) => [spots[a], spots[b]] as const);
  // At the ends of a bridge people also cross the avenue, toward the next tile.
  const ends = heads.flat().map((n) => spots[n]);
  return (x, z, room) => quayside(x, z) > 46 || !ends.some((p) => Math.hypot(p.x - x, p.z - z) < 6.6) && !ways.some(([p, q]) => {
    const [dx, dz] = [q.x - p.x, q.z - p.z], t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(p.x + dx * t - x, p.z + dz * t - z) < room;
  });
}
/** Whether a house may stand somewhere without closing one of those ways. */
export function shuts(i: number, j: number): (r: Rect) => boolean {
  const { spots, links, wet } = part(i, j)!, ways = links.slice(wet).map(([a, b]) => [spots[a], spots[b]] as const);
  return ([x0, z0, x1, z1]) => ways.some(([p, q]) => {
    let [from, to] = [0, 1];
    for (const [o, d, lo, hi] of [[p.x, q.x - p.x, x0, x1], [p.z, q.z - p.z, z0, z1]]) {
      if (Math.abs(d) < 1e-6) { if (o <= lo - 0.4 || o >= hi + 0.4) return false; continue; }
      const [s, t] = [(lo - 0.4 - o) / d, (hi + 0.4 - o) / d];
      [from, to] = [Math.max(from, Math.min(s, t)), Math.min(to, Math.max(s, t))];
    }
    return from < to;
  });
}
