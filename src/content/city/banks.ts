import { box, type Box, type Skin } from '../shape.ts';
import type { Rect } from '../mile/plan.ts';
import { riversIn, walkOf, type River, type Sample } from './rivers.ts';

/**
 * Cuts the ground of a tile along its rivers. Everything else in the city is square to the map, and a bank is not: so the ground is cut into thin
 * strips across the river, whose ends follow the bank. They fit together without a gap, since a strip ends wherever a bank has a corner.
 */

type Outline = readonly number[];
/** Where a strip begins or ends: at its two edges. */
type End = readonly [at0: number, at1: number];
interface Strip { v0: number; v1: number; a: End; b: End }

/** The outline of a stretch of a river, `out` meters beyond its banks. */
function around(line: readonly Sample[], out: number): number[] {
  const one: number[] = [], two: number[] = [];
  for (const { x, z, dx, dz, half } of line) {
    one.push(x - dz * (half + out), z + dx * (half + out));
    two.unshift(z - dx * (half + out));
    two.unshift(x + dz * (half + out));
  }
  return [...one, ...two];
}

/** A tile's water. */
export interface Water {
  rivers: readonly { river: River; line: readonly Sample[] }[];
  /** Outlines of the water itself, and of the water with its walks. */
  wet: readonly Outline[];
  walks: readonly Outline[];
  /** Strips run from west to east if a river runs north and south, and the other way round. */
  turned: boolean;
}
export function waterIn(at: Rect): Water | null {
  const rivers = riversIn(at);
  if (!rivers.length) return null;
  // The widest one decides.
  const main = rivers.reduce((a, b) => (b.line[0].half > a.line[0].half ? b : a)).line, [p, q] = [main[0], main[main.length - 1]];
  return { rivers, wet: rivers.map(({ line }) => around(line, 0)), walks: rivers.map(({ river, line }) => around(line, walkOf(river))), turned: Math.abs(q.x - p.x) > Math.abs(q.z - p.z) };
}

/** Cuts a rectangle into strips. `pick` says which part of each strip to keep, from where the outlines cross its middle. */
function strips([x0, z0, x1, z1]: Rect, w: Water, sets: readonly (readonly Outline[])[], pick: (...spans: (readonly [End, End])[][]) => (readonly [End, End])[]): Strip[] {
  const { turned } = w, [u0, v0, u1, v1] = turned ? [z0, x0, z1, x1] : [x0, z0, x1, z1];
  interface Line { u0: number; v0: number; u1: number; v1: number }
  const cuts = [v0, v1];
  const cut = (v: number): void => { if (v > v0 && v < v1) cuts.push(v); };
  const edges = sets.map((set) => set.map((o) => {
    const out: Line[] = [];
    for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) {
      const [pu, pv, qu, qv] = turned ? [o[j + 1], o[j], o[i + 1], o[i]] : [o[j], o[j + 1], o[i], o[i + 1]];
      if (Math.max(pv, qv) < v0 || Math.min(pv, qv) > v1 || Math.abs(pv - qv) < 1e-9) continue;
      out.push(pv < qv ? { u0: pu, v0: pv, u1: qu, v1: qv } : { u0: qu, v0: qv, u1: pu, v1: pv });
    }
    return out;
  }));
  const all = edges.flat(2), at = (l: Line, v: number): number => l.u0 + ((l.u1 - l.u0) * (v - l.v0)) / (l.v1 - l.v0);
  all.forEach((l, k) => {
    cut(l.v0);
    cut(l.v1);
    for (const side of [u0, u1]) if ((l.u0 - side) * (l.u1 - side) < 0) cut(l.v0 + ((l.v1 - l.v0) * (side - l.u0)) / (l.u1 - l.u0));
    // Where two banks meet.
    for (let n = k + 1; n < all.length; n++) {
      const o = all[n], a = Math.max(l.v0, o.v0), b = Math.min(l.v1, o.v1);
      if (b - a < 1e-6) continue;
      const [p, q] = [at(l, a) - at(o, a), at(l, b) - at(o, b)];
      if (p * q < 0) cut(a + ((b - a) * p) / (p - q));
    }
  });
  cuts.sort((a, b) => a - b);
  const rows = cuts.filter((v, k) => k === 0 || k === cuts.length - 1 || (v - cuts[k - 1] > 1e-4 && v1 - v > 0.02));
  const out: Strip[] = [];
  const keep = (u: number): number => Math.max(u0, Math.min(u1, u));
  for (let k = 0; k + 1 < rows.length; k++) {
    const [from, to] = [rows[k], rows[k + 1]], mid = (from + to) / 2;
    if (to - from < 1e-4) continue;
    const spans = edges.map((set) => {
      const list = set.flatMap((lines) => {
        const hit = lines.filter((l) => l.v0 <= mid && l.v1 >= mid).map((l) => [at(l, mid), l] as const).toSorted((a, b) => a[0] - b[0]);
        const end = (l: Line): End => [keep(at(l, Math.max(from, l.v0))), keep(at(l, Math.min(to, l.v1)))];
        const pairs: { a: number; b: number; span: readonly [End, End] }[] = [];
        for (let n = 0; n + 1 < hit.length; n += 2) pairs.push({ a: hit[n][0], b: hit[n + 1][0], span: [end(hit[n][1]), end(hit[n + 1][1])] });
        return pairs;
      }).filter((s) => s.b > u0 && s.a < u1).toSorted((a, b) => a.a - b.a);
      const joined: typeof list = [];
      for (const s of list) {
        const last = joined.at(-1);
        if (!last || s.a > last.b) joined.push(s);
        else if (s.b > last.b) joined[joined.length - 1] = { a: last.a, b: s.b, span: [last.span[0], s.span[1]] };
      }
      return joined.map((s) => s.span);
    });
    for (const [a, b] of pick(...spans)) if (b[0] - a[0] > 0.01 || b[1] - a[1] > 0.01) out.push({ v0: from, v1: to, a, b });
  }
  return out;
}

const mid = (e: End): number => (e[0] + e[1]) / 2;
/** What is left of a line from end to end without some spans of it. */
function without(from: readonly [End, End], spans: readonly (readonly [End, End])[]): (readonly [End, End])[] {
  const out: (readonly [End, End])[] = [];
  let edge = from[0];
  for (const [a, b] of spans) {
    if (mid(b) <= mid(edge)) continue;
    if (mid(a) >= mid(from[1])) break;
    if (mid(a) > mid(edge)) out.push([edge, a]);
    edge = b;
  }
  if (mid(edge) < mid(from[1])) out.push([edge, from[1]]);
  return out;
}

/** Strips as boxes. What is square to the map becomes as few plain boxes as it can, and only the slanted ends keep an outline of their own. */
function boxesOf(list: readonly Strip[], turned: boolean, y0: number, y1: number, skin: Skin): Box[] {
  const out: Box[] = [], open: { u0: number; u1: number; v0: number; v1: number }[] = [];
  const plain = (u0: number, u1: number, v0: number, v1: number): void => {
    if (u1 - u0 < 0.01) return;
    const before = open.find((o) => Math.abs(o.v1 - v0) < 1e-6 && Math.abs(o.u0 - u0) < 1e-6 && Math.abs(o.u1 - u1) < 1e-6);
    if (before) before.v1 = v1;
    else open.push({ u0, u1, v0, v1 });
  };
  const slanted = (v0: number, v1: number, a: End, b: End): void => {
    const q = [[a[0], v0], [b[0], v0], [b[1], v1], [a[1], v1]].filter(([u, v], k, all) => { const [pu, pv] = all[(k + 3) % 4]; return Math.hypot(u - pu, v - pv) > 1e-4; });
    if (q.length < 3) return;
    out.push(outlined(q.flatMap(([u, v]) => (turned ? [v, u] : [u, v])), y0, y1, skin));
  };
  const GRID = 8;
  for (const { v0, v1, a, b } of list) {
    const straightA = Math.abs(a[0] - a[1]) < 1e-6, straightB = Math.abs(b[0] - b[1]) < 1e-6;
    // The plain part lies between two lines of a wide grid, so that the next strip's can go on with it.
    const from = straightA ? a[0] : Math.ceil(Math.max(a[0], a[1]) / GRID) * GRID, to = straightB ? b[0] : Math.floor(Math.min(b[0], b[1]) / GRID) * GRID;
    if (to - from < 2) { slanted(v0, v1, a, b); continue; }
    if (!straightA) slanted(v0, v1, a, [from, from]);
    plain(from, to, v0, v1);
    if (!straightB) slanted(v0, v1, [to, to], b);
  }
  return [...out, ...open.map(({ u0, u1, v0, v1 }) => (turned ? box(v0, y0, u0, v1, y1, u1, skin) : box(u0, y0, v0, u1, y1, v1, skin)))];
}

/** A box with an outline of its own. */
export function outlined(plan: readonly number[], y0: number, y1: number, skin: Skin, extra: Partial<Box> = {}): Box {
  const xs = plan.filter((_, k) => k % 2 === 0), zs = plan.filter((_, k) => k % 2 === 1);
  return { ...box(Math.min(...xs), y0, Math.min(...zs), Math.max(...xs) + 1e-6, y1, Math.max(...zs) + 1e-6, skin), plan, ...extra };
}

/** The part of a rectangle that no river and no walk along one takes. */
export const inland = (at: Rect, w: Water, y0: number, y1: number, skin: Skin): Box[] => {
  const [u0, u1] = w.turned ? [at[1], at[3]] : [at[0], at[2]];
  return boxesOf(strips(at, w, [w.walks], (walks) => without([[u0, u0], [u1, u1]], walks)), w.turned, y0, y1, skin);
};
/** The walks along the water inside a rectangle. */
export const alongside = (at: Rect, w: Water, y0: number, y1: number, skin: Skin): Box[] =>
  boxesOf(strips(at, w, [w.walks, w.wet], (walks, wet) => walks.flatMap((s) => without(s, wet))), w.turned, y0, y1, skin);
