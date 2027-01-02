import type { Walks } from '../../sim/ways.ts';
import type { Street } from '../mile/plan.ts';
import { placeOf } from '../mile/places.ts';
import { joinWays } from '../mile/shrine.ts';
import { mileWalks } from '../mile/walks.ts';
import { landAt, TILES, type DistrictId } from './districts.ts';
import { rectOf, streetsIn, tile, tileAt } from './tile.ts';

/** From the wall, clear of machines on one side and of trees and bicycles on the other. */
const OFF = 1.24;
/** Sidewalks up to this far from a place are known there. People come into the world closer than that. */
const AROUND = 230;

interface Spot { x: number; y: number; z: number }
/** The sidewalks of a tile, and which of its corners lie on the avenue on each side: north, east, south, west. */
interface Part { spots: Spot[]; links: (readonly [number, number])[]; rims: readonly [number[], number[], number[], number[]] }

/** How far from its middle people walk along a street. Lanes have no cars, so there they take the road. */
const off = (s: Street): number => (s.road < 4 ? s.road * 0.55 : s.line - OFF);

const known = new Map<number, Part>();
function part(i: number, j: number): Part | null {
  const id = landAt(i, j);
  if (id === 'sea' || id === 'mile') return null;
  const key = j * TILES + i, had = known.get(key);
  if (had) return had;
  const { ns, ew } = streetsIn(i, j, id);
  const out: Part = { spots: [], links: [], rims: [[], [], [], []] };
  const at = new Map<string, number>();
  const corner = (a: number, b: number, sx: number, sz: number): number | null => {
    // Of the avenues around it, a tile has the near side only.
    if (!ns[a] || !ew[b] || (a === 0 && sx < 0) || (a === ns.length - 1 && sx > 0) || (b === 0 && sz < 0) || (b === ew.length - 1 && sz > 0)) return null;
    const name = `${a} ${b} ${sx} ${sz}`, old = at.get(name);
    if (old !== undefined) return old;
    const n = out.spots.push({ x: ns[a].at + sx * off(ns[a]), y: 0, z: ew[b].at + sz * off(ew[b]) }) - 1;
    at.set(name, n);
    if (b === 0) out.rims[0].push(n);
    if (a === ns.length - 1) out.rims[1].push(n);
    if (b === ew.length - 1) out.rims[2].push(n);
    if (a === 0) out.rims[3].push(n);
    return n;
  };
  const join = (a: number | null, b: number | null): void => { if (a !== null && b !== null) out.links.push([a, b]); };
  ns.forEach((_, a) => ew.forEach((__, b) => {
    for (const s of [-1, 1]) {
      join(corner(a, b, -1, s), corner(a, b, 1, s));
      join(corner(a, b, s, -1), corner(a, b, s, 1));
      join(corner(a, b, 1, s), corner(a + 1, b, -1, s));
      join(corner(a, b, s, 1), corner(a, b + 1, s, -1));
    }
  }));
  // Parks that people walk through.
  for (const o of tile(i, j)!.plan.open) { const ways = o.kind === 'parking' ? null : placeOf(o).ways; if (ways) joinWays(out.spots, out.links, o.at, ways); }
  known.set(key, out);
  return out;
}

const made = new Map<string, Walks>();
/** The sidewalks around a place: those of the tiles nearby, joined over the avenues between them, and those of the square mile if it isn't far. */
export function cityWalks(x: number, z: number): Walks {
  const near = ([x0, z0, x1, z1]: readonly [number, number, number, number]): boolean => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) < AROUND;
  const keys: [i: number, j: number][] = [];
  let mile = false;
  for (let j = 0; j < TILES; j++) for (let i = 0; i < TILES; i++) {
    const land = landAt(i, j);
    if (land === 'sea' || !near(rectOf(i, j))) continue;
    if (land === 'mile') mile = true;
    else keys.push([i, j]);
  }
  // Far out over the water the last ones will do, since nobody walks there.
  if (!mile && !keys.length) return mileWalks();
  if (!keys.length) return mileWalks();
  const name = `${mile} ${keys.join(' ')}`, had = made.get(name);
  if (had) return had;
  const spots: Spot[] = [], links: (readonly [number, number])[] = [];
  const take = (w: { spots: readonly Spot[]; links: Walks['links'] }): number => {
    const from = spots.length;
    spots.push(...w.spots);
    for (const [a, b] of w.links) links.push([a + from, b + from]);
    return from;
  };
  const own = mile ? mileWalks() : null;
  if (own) take(own);
  const from = new Map<string, number>();
  for (const [i, j] of keys) from.set(`${i} ${j}`, take(part(i, j)!));
  for (const [i, j] of keys) {
    const me = part(i, j)!, base = from.get(`${i} ${j}`)!;
    for (const [side, dx, dz] of [[1, 1, 0], [2, 0, 1]] as const) {
      const other = from.get(`${i + dx} ${j + dz}`);
      if (other === undefined) continue;
      const they = part(i + dx, j + dz)!;
      // Where a street goes on behind the avenue, people cross.
      for (const a of me.rims[side]) for (const b of they.rims[side === 1 ? 3 : 0]) if (Math.abs(dx ? me.spots[a].z - they.spots[b].z : me.spots[a].x - they.spots[b].x) < 1.2) links.push([a + base, b + other]);
    }
    if (!own) continue;
    // The far side of its outermost avenues belongs to both, so there the two meet on the same sidewalk.
    for (const [side, dx, dz] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]] as const) {
      if (landAt(i + dx, j + dz) !== 'mile') continue;
      for (const a of me.rims[side]) {
        const p = me.spots[a];
        let best = -1, far = 120;
        own.spots.forEach((q, k) => {
          const d = Math.abs(dx ? q.z - p.z : q.x - p.x);
          if (Math.abs(dx ? q.x - p.x : q.z - p.z) < 0.6 && d < far) [best, far] = [k, d];
        });
        if (best >= 0) links.push([a + base, best]);
      }
    }
  }
  const walks: Walks = { spots, links };
  made.set(name, walks);
  if (made.size > 12) made.delete(made.keys().next().value!);
  return walks;
}

/** How full the sidewalks of each part are at night. Kagura never empties, and nobody lives between the sheds. */
const THRONG: Record<DistrictId, number> = { neon: 1, mid: 0.56, garden: 0.39, shita: 0.35, finance: 0.31, lofts: 0.28, heights: 0.21, park: 0.21, works: 0.11 };
/** How many of the people who can walk around you do so here, 0 to 1. */
export function cityThrong(x: number, z: number): number {
  const id = landAt(...tileAt(x, z));
  return id === 'sea' ? 0 : id === 'mile' ? THRONG.mid : THRONG[id];
}
