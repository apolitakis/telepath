import { ROAD } from '../district.ts';
import type { Lamp, Rect, Street } from '../mile/plan.ts';
import type { Prop } from '../night.ts';
import { box, type Box, type Skin } from '../shape.ts';
import { alongside, inland, outlined, waterIn, type Water } from './banks.ts';
import type { DistrictId } from './districts.ts';
import { quayside, shore, walkOf } from './rivers.ts';

/** How deep the water is where its walls end. */
const DEEP = -5;
/** The underside of a bridge, which a boat still fits under. */
const UNDER = -1.1;
/** Rails along the water and on bridges. */
const RAIL = 1.05;

interface Draft { ground: Box[]; spans: Box[]; lamps: Lamp[]; props: Prop[] }

/** A street over the water: half of an avenue, as each tile has it, or a whole street inside a tile. It reaches from the walk on one bank to that on the other. */
export interface Crossing { way: 'ns' | 'ew'; street: Street; sides: readonly (-1 | 1)[]; from: number; to: number; at: Rect }

/** The water of one tile. Between its bridges lies open ground, which the river cuts. */
export interface Riverside {
  water: Water;
  crossings: readonly Crossing[];
  /** The tile without its bridges. */
  open: readonly Rect[];
}

/** Whether a street crosses only narrow water, and so squarely that a bridge makes sense. */
function crosses(s: Street, way: 'ns' | 'ew', from: number, to: number): boolean {
  let long = 0, most = 0, other = 0;
  for (let a = from; a <= to; a += 2) {
    const wet = (off: number): boolean => (way === 'ns' ? shore(s.at + off, a) : shore(a, s.at + off)) < 0;
    const here = wet(0);
    long = here ? long + 2 : 0;
    most = Math.max(most, long);
    // Where the two edges differ from the middle, the river runs along the street.
    if (here !== wet(-s.line) || here !== wet(s.line)) other += 2;
  }
  return most > 0 && most < 46 && other < 40;
}

/** Cuts some rectangles out of another one, and gives back what is left as rectangles. */
function minus(whole: Rect, holes: readonly Rect[]): Rect[] {
  let out: Rect[] = [whole];
  for (const h of holes) out = out.flatMap((r) => {
    const m = meet(r, h);
    return m ? ([[r[0], r[1], r[2], m[1]], [r[0], m[3], r[2], r[3]], [r[0], m[1], m[0], m[3]], [m[2], m[1], r[2], m[3]]] as Rect[]).filter((q) => q[2] - q[0] > 1e-3 && q[3] - q[1] > 1e-3) : [r];
  });
  return out;
}

/** `ns` and `ew` are the streets that may get bridges inside the tile, with its avenues first and last. */
export function riverside(at: Rect, ns: readonly Street[], ew: readonly Street[]): Riverside | null {
  const water = waterIn(at);
  if (!water) return null;
  const crossings: Crossing[] = [];
  const over = (list: readonly Street[], way: 'ns' | 'ew', from: number, to: number): void => {
    let last = -1e9;
    list.forEach((street, k) => {
      const edge = k === 0 ? 1 : k === list.length - 1 ? -1 : 0;
      if (!edge) {
        // Two bridges side by side would hide the water between them.
        if (street.at - last < 62 || list[list.length - 1].at - street.at < 50 || street.at - list[0].at < 50 || !crosses(street, way, from, to)) return;
        last = street.at;
      }
      const sides = edge ? [edge as -1 | 1] : ([-1, 1] as const), offs = edge ? [0, 4, 8, street.line].map((v) => v * edge) : [-street.line, 0, street.line];
      const found = offs.flatMap((off) => stretches(from, to, (a) => (way === 'ns' ? [street.at + off, a] : [a, street.at + off]), true, true)).toSorted((a, b) => a[0] - b[0]);
      const joined: [number, number][] = [];
      for (const [a, b] of found) { const was = joined.at(-1); if (was && a <= was[1] + 1) was[1] = Math.max(was[1], b); else joined.push([a, b]); }
      for (const [a, b] of joined) {
        const [e0, e1] = edge ? [Math.min(street.at, street.at + edge * street.line), Math.max(street.at, street.at + edge * street.line)] : [street.at - street.line, street.at + street.line];
        crossings.push({ way, street, sides, from: a, to: b, at: way === 'ns' ? [e0, a, e1, b] : [a, e0, b, e1] });
      }
    });
  };
  over(ns, 'ns', at[1], at[3]);
  over(ew, 'ew', at[0], at[2]);
  return { water, crossings, open: minus(at, crossings.map((c) => c.at)) };
}

const meet = (a: Rect, b: Rect): Rect | null => {
  const r: Rect = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  return r[2] - r[0] > 1e-3 && r[3] - r[1] > 1e-3 ? r : null;
};
const midOf = (b: Box): [x: number, z: number] => (b.plan ? [b.plan.reduce((n, v, k) => n + (k % 2 ? 0 : v), 0) / (b.plan.length / 2), b.plan.reduce((n, v, k) => n + (k % 2 ? v : 0), 0) / (b.plan.length / 2)] : [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]);
/** A piece of ground without what the river takes of it, as far as it is on the right side. Under bridges there is none. */
export const cutGround = (r: Riverside, mine: (x: number, z: number) => boolean, at: Rect, y0: number, y1: number, skin: Skin): Box[] =>
  r.open.flatMap((o) => { const m = meet(o, at); return m ? inland(m, r.water, y0, y1, skin) : []; }).filter((b) => mine(...midOf(b)));

/** The largest part of a rectangle that is left beside the water, if one is worth building on. */
export function beside([x0, z0, x1, z1]: Rect, least: number, mine: (x: number, z: number) => boolean, taken: (r: Rect) => boolean): { at: Rect; side: 0 | 1 | 2 | 3 | -1 } | null {
  const free = (r: Rect): boolean => {
    if (!mine((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) || taken(r)) return false;
    const [w, l] = [r[2] - r[0], r[3] - r[1]], [nx, nz] = [Math.max(1, Math.ceil(w / 4)), Math.max(1, Math.ceil(l / 4))];
    for (let a = 0; a <= nx; a++) for (let b = 0; b <= nz; b++) if (quayside(r[0] + (w * a) / nx, r[1] + (l * b) / nz) < 0.7) return false;
    return true;
  };
  if (free([x0, z0, x1, z1])) return { at: [x0, z0, x1, z1], side: -1 };
  let best: { at: Rect; side: 0 | 1 | 2 | 3 } | null = null, most = 0;
  for (const side of [0, 1, 2, 3] as const) {
    const long = side % 2 ? x1 - x0 : z1 - z0;
    for (let off = 1; off < long - least; off += 1) {
      const r: Rect = side === 0 ? [x0, z0 + off, x1, z1] : side === 1 ? [x0, z0, x1 - off, z1] : side === 2 ? [x0, z0, x1, z1 - off] : [x0 + off, z0, x1, z1];
      if (!free(r)) continue;
      const size = (r[2] - r[0]) * (r[3] - r[1]);
      if (size > most && Math.min(r[2] - r[0], r[3] - r[1]) >= least) [best, most] = [{ at: r, side }, size];
      break;
    }
  }
  return best;
}

/** Where a straight line is dry, or wet, as stretches from and to. `near` counts the walks along the water as wet too. */
export function stretches(from: number, to: number, spot: (a: number) => readonly [x: number, z: number], wet: boolean, near = false): [from: number, to: number][] {
  const out: [number, number][] = [], is = (a: number): boolean => { const [x, z] = spot(a); return (near ? quayside(x, z) < 0.5 : shore(x, z) < 0) === wet; };
  let start: number | null = null, last = from, was = false;
  for (let n = 0, many = Math.max(1, Math.ceil((to - from) / 2)); n <= many; n++) {
    const a = from + ((to - from) * n) / many, now = is(a);
    if (now !== was && n > 0) {
      // Exactly where it changes.
      let [lo, hi] = [last, a];
      for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (is(m) === was) lo = m; else hi = m; }
      if (now) start = (lo + hi) / 2;
      else if (start !== null) { out.push([start, (lo + hi) / 2]); start = null; }
    } else if (now && start === null) start = a;
    [was, last] = [now, a];
  }
  if (start !== null && to - start > 0.01) out.push([start, to]);
  return out;
}

/** What is left of a bridge's edge where another bridge meets it. */
function apart(whole: [number, number], way: 'ns' | 'ew', edge: number, crossings: readonly Crossing[]): [number, number][] {
  let out = [whole];
  for (const { way: other, at: [x0, z0, x1, z1] } of crossings) {
    const [e0, e1, a, b] = way === 'ns' ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
    if (other === way || edge < e0 - 1 || edge > e1 + 1) continue;
    out = out.flatMap(([p, q]): [number, number][] => (b < p || a > q ? [[p, q]] : ([[p, a], [b, q]] as [number, number][]).filter(([c, d]) => d - c > 1)));
  }
  return out;
}

/** A thin upright slab from one point to another, `from` to `to` meters off to its left. */
function slab(ax: number, az: number, bx: number, bz: number, from: number, to: number, y0: number, y1: number, skin: Skin, extra: Partial<Box> = {}): Box {
  const l = Math.hypot(bx - ax, bz - az), [nx, nz] = [(bz - az) / l, -(bx - ax) / l];
  return outlined([ax + nx * from, az + nz * from, bx + nx * from, bz + nz * from, bx + nx * to, bz + nz * to, ax + nx * to, az + nz * to], y0, y1, skin, extra);
}
/** Posts and three rails. Only one plain slab of it is in the way. */
export function railing(ground: Box[], ax: number, az: number, bx: number, bz: number, y = 0): void {
  const l = Math.hypot(bx - ax, bz - az);
  if (l < 0.05) return;
  for (const [lo, hi, thick] of [[RAIL - 0.07, RAIL, 0.04], [0.56, 0.6, 0.02], [0.14, 0.18, 0.02]]) ground.push(slab(ax, az, bx, bz, -thick, thick, y + lo, y + hi, 'metal', { soft: true }));
  const n = Math.max(1, Math.round(l / 1.7)), [ux, uz] = [(bx - ax) / l, (bz - az) / l];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * l;
    ground.push(slab(ax + ux * (a - 0.03), az + uz * (a - 0.03), ax + ux * (a + 0.03), az + uz * (a + 0.03), -0.03, 0.03, y, y + RAIL - 0.07, 'metal', { soft: true }));
  }
  ground.push(slab(ax, az, bx, bz, -0.05, 0.05, y, y + RAIL, 'metal', { hidden: true, clear: true }));
}

/** Rungs down a quay into the water, for whoever fell in. `x` and `z` are on the face of the wall, `nx` and `nz` point toward land, and `top` is what one climbs over. */
export function ladder(ground: Box[], x: number, z: number, nx: number, nz: number, top: number): void {
  const [ux, uz] = [-nz, nx], bar = (along: number, out: number, wide: number, deep: number, y0: number, y1: number): void => {
    const [cx, cz] = [x + ux * along - nx * out, z + uz * along - nz * out];
    ground.push(slab(cx - ux * wide, cz - uz * wide, cx + ux * wide, cz + uz * wide, -deep, deep, y0, y1, 'metal', { soft: true }));
  };
  for (const side of [-1, 1]) {
    bar(side * 0.25, 0.17, 0.028, 0.014, -4.6, top + 0.06);
    // What holds it to the wall, and a handle over the top.
    for (const y of [-2.9, -1.4, -0.16]) bar(side * 0.25, 0.085, 0.014, 0.085, y, y + 0.05);
    bar(side * 0.25, 0.02, 0.022, 0.17, top + 0.02, top + 0.06);
  }
  for (let y = -4.3; y < top - 0.1; y += 0.3) bar(0, 0.17, 0.25, 0.016, y, y + 0.032);
}

/** Everything of a tile that belongs to its water: the walks along it, its walls and rails, lamps and trees, and the bridges. */
export function banks(out: Draft, r: Riverside, at: Rect, rnd: () => number, districtOf: (x: number, z: number) => DistrictId): void {
  const [x0, z0, x1, z1] = at, { ground, spans, lamps, props } = out, { water, crossings } = r;
  const within = (x: number, z: number, rects: readonly Rect[], room = 0): boolean => rects.some((k) => x > k[0] - room && x < k[2] + room && z > k[1] - room && z < k[3] + room);
  const kept = crossings.map((c) => c.at);
  for (const o of r.open) ground.push(...alongside(o, water, -0.5, 0, 'paving'));
  const xs = [...new Set(kept.flatMap((o) => [o[0], o[2]])), x0, x1], zs = [...new Set(kept.flatMap((o) => [o[1], o[3]])), z0, z1];
  for (const { river, line } of water.rivers) for (const side of [-1, 1]) {
    const bank = line.map((s) => [s.x - side * s.dz * s.half, s.z + side * s.dx * s.half] as const), walk = walkOf(river);
    let gone = rnd() * 21, next = 0;
    for (let k = 0; k + 1 < bank.length; k++) {
      const [[ax, az], [bx, bz]] = [bank[k], bank[k + 1]], l = Math.hypot(bx - ax, bz - az);
      // Away from the water.
      const [nx, nz] = [((az - bz) / l) * side, ((bx - ax) / l) * side];
      const cuts = [0, 1];
      for (const x of xs) if ((ax - x) * (bx - x) < 0) cuts.push((x - ax) / (bx - ax));
      for (const z of zs) if ((az - z) * (bz - z) < 0) cuts.push((z - az) / (bz - az));
      // Where another river joins, in small steps.
      const dry = (t: number): boolean => shore(ax + (bx - ax) * t + nx * 0.6, az + (bz - az) * t + nz * 0.6) > 0;
      if (!dry(0) || !dry(1) || !dry(0.5)) for (let t = 1; t < 12; t++) cuts.push(t / 12);
      cuts.sort((a, b) => a - b);
      for (let c = 0; c + 1 < cuts.length; c++) {
        const [t0, t1] = [cuts[c], cuts[c + 1]], m = (t0 + t1) / 2, [mx, mz] = [ax + (bx - ax) * m, az + (bz - az) * m];
        if ((t1 - t0) * l < 0.01 || mx < x0 || mx > x1 || mz < z0 || mz > z1 || !dry(m)) continue;
        const [px, pz, qx, qz] = [ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1];
        const bridged = within(mx, mz, kept), inward = side;
        ground.push(slab(px, pz, qx, qz, inward * 0.5, 0, DEEP, bridged ? UNDER : 0, 'plaster3'));
        if (bridged) continue;
        // A cap of stone, and the rail on it.
        ground.push(slab(px, pz, qx, qz, inward * 0.58, -inward * 0.34, 0, 0.16, 'trim'));
        railing(ground, px - nx * 0.12, pz - nz * 0.12, qx - nx * 0.12, qz - nz * 0.12, 0.16);
      }
      // What stands along the walk.
      for (gone += l; next < gone; next += 7) {
        const t = 1 - (gone - next) / l;
        if (t < 0) continue;
        const [x, z] = [ax + (bx - ax) * t, az + (bz - az) * t], put = (off: number): [number, number] => [x + nx * off, z + nz * off];
        const [cx, cz] = put(walk / 2);
        if (within(cx, cz, kept, 3.5) || cx < x0 || cx > x1 || cz < z0 || cz > z1 || shore(...put(1.2)) < 0.8) continue;
        const look = Math.round((Math.atan2(-nx, -nz) * 180) / Math.PI), what = Math.round(next / 7) % 3, plain = districtOf(cx, cz) === 'works';
        if (what === 0) { const [lx, lz] = put(0.62); lamps.push({ x: lx, z: lz, turn: look + 180, color: river.lamp }); const [rx, rz] = put(-0.58); ladder(ground, rx - nz * 1.3, rz + nx * 1.3, nx, nz, 1.21); }
        else if (what === 1 && !plain && rnd() < 0.85) { const [tx, tz] = put(walk - 1); props.push({ file: 'tree', at: [tx, 0, tz], turn: Math.floor(rnd() * 360), size: 0.85 + rnd() * 0.5 }); }
        else if (what === 2 && rnd() < 0.55) { const [sx, sz] = put(plain ? 0.6 : walk - 0.6); props.push({ file: plain ? 'bollard' : 'bench', at: [sx, 0, sz], turn: look }); }
      }
    }
  }
  for (const { way, street: s, sides, from, to, at: [a0, b0, a1, b1] } of crossings) {
    const spot = (a: number, off: number): readonly [number, number] => (way === 'ns' ? [s.at + off, a] : [a, s.at + off]);
    const long = (e0: number, e1: number, a: number, b: number, lo: number, hi: number, skin: Skin): Box => (way === 'ns' ? box(e0, lo, a, e1, hi, b, skin) : box(a, lo, e0, b, hi, e1, skin));
    const [e0, e1] = way === 'ns' ? [a0, a1] : [b0, b1], half = sides.length === 1;
    ground.push(long(half && sides[0] > 0 ? e0 : s.at - s.road, half && sides[0] < 0 ? e1 : s.at + s.road, from, to, -0.5, ROAD, 'road'));
    for (const side of sides) {
      const [k0, k1] = side < 0 ? [s.at - s.line, s.at - s.road] : [s.at + s.road, s.at + s.line], edge = s.at + side * s.line;
      ground.push(long(k0, k1, from, to, -0.5, 0, 'paving'));
      for (const [a, b] of stretches(from, to, (v) => spot(v, side * (s.line + 0.2)), true).flatMap((r) => apart(r, way, edge, crossings))) {
        ground.push(long(Math.min(edge, edge + side * 0.3), Math.max(edge, edge + side * 0.3), a - 0.4, b + 0.4, UNDER, 0.16, 'trim'));
        const [p, q] = [spot(a - 0.3, side * (s.line + 0.15)), spot(b + 0.3, side * (s.line + 0.15))];
        railing(ground, p[0], p[1], q[0], q[1], 0.16);
        const many = Math.max(1, Math.round((b - a) / 19));
        for (let k = 0; k < many; k++) {
          const [x, z] = spot(a + ((k + 0.5) / many) * (b - a), side * (s.line - 0.5));
          lamps.push({ x, z, turn: way === 'ns' ? (side < 0 ? 90 : -90) : side < 0 ? 0 : 180, color: water.rivers[0].river.lamp });
        }
      }
    }
    // The deck from below, and what it stands on.
    ground.push(long(e0, e1, from, to, UNDER, -0.5, 'plaster3'));
    spans.push(long(e0, e1, from, to, UNDER, 0.1, 'road'));
    const many = Math.ceil((to - from) / 26);
    for (let k = 1; k < many; k++) {
      const p = from + ((to - from) * k) / many;
      if ([e0, e1].every((e) => shore(...spot(p, e - s.at)) < -2)) ground.push(long(e0 + 0.6, e1 - 0.6, p - 0.9, p + 0.9, DEEP, UNDER, 'plaster3'));
    }
  }
  // Whoever falls in stands on the bottom.
  ground.push({ ...box(x0, -5.3, z0, x1, -4.3, z1, 'road'), hidden: true });
}
