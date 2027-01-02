import type { Tower } from '../night.ts';
import { box, type Box } from '../shape.ts';

/**
 * What a tower is made of, in boxes: for whoever flies into it, and for whoever lands on it. The same numbers draw it, in
 * src/lab/art/grow/city.ts, so what you see is what you stand on. Places are from the tower's middle, heights from the street.
 */

/** The same numbers every time from the same seed. */
export function dice(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type P2 = readonly [x: number, z: number];
type Rect = readonly [x0: number, z0: number, x1: number, z1: number];
type Solid = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, plan?: readonly P2[]];

export const TOWER_PLANS = ['curtain', 'stepped', 'drum', 'twins', 'homes', 'spire', 'stack', 'frame'] as const;

/** Closed outlines, counterclockwise from above when x is right and z comes toward you. */
export const rect = (w: number, d: number): P2[] => [[-w, d], [w, d], [w, -d], [-w, -d]];
export const chamfer = (w: number, d: number, c: number): P2[] => [[-w + c, d], [w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c]];
export const wings = (w: number, d: number, a: number): P2[] => [[-a * w, d], [a * w, d], [a * w, a * d], [w, a * d], [w, -a * d], [a * w, -a * d], [a * w, -d], [-a * w, -d], [-a * w, -a * d], [-w, -a * d], [-w, a * d], [-a * w, a * d]];

/** How a front is made, and how far its posts, balconies and machines stand out. Whoever flies against it stops before the camera is in them. */
export type Make = 'fine' | 'heavy' | 'black' | 'bands' | 'flats' | 'slabs';
export const COAT: Readonly<Record<Make, number>> = { fine: 0, heavy: 0.5, black: 0.75, bands: 0.35, flats: 0.45, slabs: 0.85 };
const STACKED: readonly Make[] = ['fine', 'heavy', 'slabs', 'black'];
/** What the fronts of a tower are, from its seed. */
export function makeOf(t: Tower, plan: string): Make {
  const rnd = dice(t.seed * 101 + 7);
  for (let i = t.plan ? 3 : 4; i > 0; i--) rnd();
  const k = rnd();
  if (plan === 'homes') return k > 0.5 ? 'flats' : 'slabs';
  if (plan === 'stepped') return k > 0.4 ? 'heavy' : 'bands';
  if (plan === 'drum') return k > 0.5 ? 'bands' : 'fine';
  if (plan === 'twins') return k > 0.5 ? 'fine' : 'black';
  if (plan === 'curtain') return (['fine', 'bands', 'heavy'] as const)[Math.floor(k * 3)];
  return plan === 'frame' ? 'black' : 'fine';
}
export const makeOfBlock = (b: Block): Make => STACKED[b.style];
/** The same for a house. */
export const HOUSE_MAKES: Readonly<Record<string, readonly Make[]>> = { old: ['flats', 'slabs', 'flats'], homes: ['flats', 'slabs', 'bands', 'heavy'], money: ['fine', 'heavy', 'bands', 'black'], works: ['heavy', 'flats', 'bands'] };
export function makeOfHouse(quarter: string, seed: number): Make {
  const list = HOUSE_MAKES[quarter];
  return list[Math.floor(dice(seed * 53 + 29)() * list.length)];
}

/** One box of a tower that somebody put together in a hurry: its middle, half its size, from where to where, and how it is built. */
export interface Block { x: number; z: number; w: number; d: number; y0: number; y1: number; style: number }
export function stackOf(t: Tower): Block[] {
  const rnd = dice(t.seed * 149 + 3);
  const [w, d, ground] = [t.w / 2, t.d / 2, t.y ?? 0];
  const top = ground + t.h;
  const out: Block[] = [];
  for (let y = ground; y < top - 12;) {
    let h = Math.min(top - y, t.h * (0.12 + rnd() * 0.16));
    // Nothing thinner than three floors on top.
    if (top - y - h < 12) h = top - y;
    const k = 0.68 + rnd() * 0.3;
    out.push({ x: (rnd() - 0.5) * w * 0.35, z: (rnd() - 0.5) * d * 0.35, w: w * k, d: d * k, y0: y, y1: y + h, style: Math.floor(rnd() * 4) });
    y += h;
  }
  return out;
}

/** What stands on a roof. `turn` is where its front looks: 0 is +z, 90 is +x. */
export type ThingKind = 'house' | 'unit' | 'tank' | 'duct' | 'pole' | 'mast' | 'pad' | 'bed' | 'bench' | 'panel' | 'crane';
export interface Thing { kind: ThingKind; x0: number; z0: number; x1: number; z1: number; y: number; h: number; turn: number; seed: number }
/** A flat piece of roof: where it is, what its edge looks like from above, and what it is for. */
export interface Deck { at: P2; outline: readonly P2[]; free: Rect; y: number; rim: boolean }
export type Roof = 'works' | 'pad' | 'garden' | 'panels' | 'bare';

/** Puts things on a roof so that one can walk between them. `taken` is where something stands already. */
export function furnish([x0, z0, x1, z1]: Rect, y: number, seed: number, what: Roof, taken: readonly Rect[] = [], mast = 0): Thing[] {
  const rnd = dice(seed * 211 + 19);
  const out: Thing[] = [];
  const [w, d] = [x1 - x0, z1 - z0];
  if (what === 'bare' || w < 5 || d < 5) return out;
  const busy: Rect[] = [...taken];
  const open = (r: Rect, gap: number): boolean => r[0] >= x0 + 0.6 && r[2] <= x1 - 0.6 && r[1] >= z0 + 0.6 && r[3] <= z1 - 0.6 && busy.every((b) => r[0] - gap >= b[2] || r[2] + gap <= b[0] || r[1] - gap >= b[3] || r[3] + gap <= b[1]);
  const put = (kind: ThingKind, cx: number, cz: number, wide: number, deep: number, h: number, turn: number, gap = 0.9): boolean => {
    const [a, b] = turn % 180 ? [deep / 2, wide / 2] : [wide / 2, deep / 2];
    const r: Rect = [cx - a, cz - b, cx + a, cz + b];
    if (!open(r, gap)) return false;
    busy.push(r);
    out.push({ kind, x0: r[0], z0: r[1], x1: r[2], z1: r[3], y, h, turn, seed: Math.floor(rnd() * 1e6) });
    return true;
  };
  const some = (kind: ThingKind, many: number, size: () => [wide: number, deep: number, h: number], gap?: number, edge = false): void => {
    for (let i = 0, tries = 0; i < many && tries < many * 7; tries++) {
      const [a, b, h] = size();
      const turn = Math.floor(rnd() * 4) * 90;
      let [cx, cz] = [x0 + rnd() * w, z0 + rnd() * d];
      // Aerials want the edge, where the street can see them.
      if (edge) { if (rnd() < 0.5) cx = rnd() < 0.5 ? x0 + 0.9 : x1 - 0.9; else cz = rnd() < 0.5 ? z0 + 0.9 : z1 - 0.9; }
      if (put(kind, cx, cz, a, b, h, turn, gap)) i++;
    }
  };
  const large = w * d;
  // A landing ring wants the middle, everything else makes room for it.
  const side = Math.min(w, d);
  if (what === 'pad' && side > 13) {
    const s = Math.min(18, side - 4);
    put('pad', (x0 + x1) / 2, (z0 + z1) / 2, s, s, 0.55, 0, 0.3);
  }
  // Every roof has the house where its stairs and lifts come out, in a corner so that the middle stays open.
  const [hw, hd] = [Math.min(7, w * 0.34), Math.min(4.6, d * 0.34)];
  for (let i = 0; i < 12; i++) {
    const [u, v] = [i < 4 ? i & 1 : rnd(), i < 4 ? i >> 1 : rnd()];
    if (put('house', x0 + 1 + hw / 2 + u * (w - 2 - hw), z0 + 1 + hd / 2 + v * (d - 2 - hd), hw, hd, 3.1 + (seed % 3) * 0.5, v > 0.5 ? 180 : 0, 1.1)) break;
  }
  if (mast > 8 && large > 120) some('mast', 1, () => [2.4, 2.4, mast], 0.8);
  if (what === 'garden') {
    some('bed', 2 + Math.floor(large / 70), () => [2.4 + rnd() * 3.4, 1.3 + rnd() * 1, 0.5], 1.5);
    some('bench', 1 + Math.floor(large / 140), () => [1.9, 0.6, 0.48], 0.7);
    some('unit', 1, () => [1.7, 1.2, 1.5]);
  } else if (what === 'panels') {
    some('panel', Math.min(9, Math.floor(large / 26)), () => [3.3, 1.7, 1.2], 0.8);
    some('unit', 2, () => [1.9, 1.3, 1.6]);
  } else {
    some('unit', Math.min(8, 2 + Math.floor(large / 55)), () => { const s = 1.6 + rnd() * 1.6; return [s, s * 0.7, 1.5 + rnd() * 1]; });
    some('duct', large > 160 ? 2 : 1, () => [Math.min(9, side * 0.45), 1, 1.35], 0.9);
  }
  if (what !== 'pad' && large > 60) some('tank', 1, () => [3, 3, 4.6]);
  some('pole', 2 + Math.floor(rnd() * 3), () => [0.3, 0.3, 3 + rnd() * 4], 0.5, true);
  return out;
}

export interface Built { solids: Solid[]; decks: Deck[]; things: Thing[]; blocks: Block[] }

const ROOFS: readonly Roof[] = ['works', 'works', 'garden', 'pad', 'panels', 'works'];
/** How high the edge of a roof is, and how thick. */
export const RIM = 0.96;

/** Everything about a tower that one can bump into or stand on. */
export function built(t: Tower): Built {
  const rnd = dice(t.seed * 307 + 11);
  const [w, d, ground] = [t.w / 2, t.d / 2, t.y ?? 0];
  const top = ground + t.h;
  const at = (part: number): number => ground + t.h * part;
  const out: Built = { solids: [], decks: [], things: [], blocks: [] };
  const solid = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void => void out.solids.push([x0, y0, z0, x1, y1, z1]);
  const roof = t.bare ? 'bare' : ROOFS[Math.floor(rnd() * ROOFS.length)];
  const mast = t.h > 110 && rnd() < 0.6 ? 10 + rnd() * 24 : 0;
  const deck = (x: number, z: number, outline: readonly P2[], free: Rect, y: number, what: Roof, pole = 0, taken: readonly Rect[] = [], rim = true): void => {
    out.decks.push({ at: [x, z], outline, free: [free[0] + x, free[1] + z, free[2] + x, free[3] + z], y, rim });
    out.things.push(...furnish([free[0] + x, free[1] + z, free[2] + x, free[3] + z], y, t.seed * 7 + out.decks.length, what, taken, pole));
  };
  const square = (x: number, z: number, a: number, b: number, y0: number, y1: number): void => solid(x - a, y0, z - b, x + a, y1, z + b);
  /** What stands out of a front, up to just under its roof. */
  const coated = (x: number, z: number, a: number, b: number, y0: number, y1: number, out_: number): void => {
    square(x, z, a, b, y0, y1);
    if (out_ > 0) square(x, z, a + out_, b + out_, y0, y1 - 0.4);
  };
  /** Walls that stand at an angle: the same outline that is drawn. */
  const shaped = (o: readonly P2[], y0: number, y1: number): void => {
    const [xs, zs] = [o.map((p) => p[0]), o.map((p) => p[1])];
    out.solids.push([Math.min(...xs), y0, Math.min(...zs), Math.max(...xs), y1, Math.max(...zs), o]);
  };
  const plan = t.plan ?? TOWER_PLANS[Math.floor(dice(t.seed * 101 + 7)() * TOWER_PLANS.length)];
  const coat = COAT[makeOf(t, plan)];
  if (plan === 'homes') {
    coated(0, 0, w, d, ground, ground + 16, COAT.heavy);
    coated(0, 0, w, d * 0.45, ground + 16, top, coat);
    coated(0, 0, w * 0.45, d, ground + 16, top, coat);
    deck(0, 0, rect(w, d), [-w, -d, w, d], ground + 16, 'bare');
    if (t.bare) out.decks.push({ at: [0, 0], outline: wings(w, d, 0.45), free: [0, 0, 0, 0], y: top, rim: false });
    else {
      const long = d > w;
      deck(0, 0, wings(w, d, 0.45), long ? [-w * 0.45, -d, w * 0.45, d] : [-w, -d * 0.45, w, d * 0.45], top, roof === 'pad' ? 'garden' : roof, mast);
    }
  } else if (plan === 'stepped') {
    const cuts = [[0, 0.42, 1], [0.42, 0.72, 0.82], [0.72, 0.9, 0.62], [0.9, 1, 0.4]] as const;
    for (const [i, [a, b, k]] of cuts.entries()) {
      const c = Math.min(w, d) * 0.12;
      shaped(chamfer(w * k, d * k, c), at(a), at(b));
      shaped(chamfer(w * k + coat, d * k + coat, c + coat * 0.586), at(a), at(b) - 0.4);
      const over = (cuts[i + 1]?.[2] ?? 0) * 1;
      const free: Rect = [-w * k + c * 0.4, -d * k + c * 0.4, w * k - c * 0.4, d * k - c * 0.4];
      deck(0, 0, chamfer(w * k, d * k, c), free, at(b), i === 3 ? (roof === 'pad' ? 'works' : roof) : i === 0 ? 'bare' : 'bare', i === 3 ? mast : 0, over ? [[-w * over, -d * over, w * over, d * over]] : []);
    }
  } else if (plan === 'drum') {
    const s = 0.8 * 0.7;
    const round = (k: number): P2[] => Array.from({ length: 24 }, (_, i): P2 => [Math.sin(((i + 0.5) / 24) * Math.PI * 2) * w * k, Math.cos(((i + 0.5) / 24) * Math.PI * 2) * d * k]);
    shaped(round(1), ground, top);
    if (coat > 0) shaped(round(1 + coat / Math.min(w, d)), ground, top - 0.4);
    shaped(round(0.8), top, top + 9);
    out.decks.push({ at: [0, 0], outline: round(1), free: [0, 0, 0, 0], y: top, rim: true });
    deck(0, 0, round(0.8), [-w * s, -d * s, w * s, d * s], top + 9, roof, mast);
  } else if (plan === 'twins') {
    for (const [side, k] of [[-1, 1], [1, 0.9]] as const) {
      const x = side * w * 0.58;
      coated(x, 0, w * 0.42, d, ground, at(k), coat);
      deck(x, 0, rect(w * 0.42, d), [-w * 0.42, -d, w * 0.42, d], at(k), side < 0 ? roof : 'works', side < 0 ? mast : 0);
    }
    square(0, 0, w * 0.17, d * 0.7, ground, at(0.86));
    for (const k of [0.3, 0.62]) square(0, 0, w * 0.17, d * 0.86, at(k), at(k) + 9);
  } else if (plan === 'spire') {
    const c = Math.min(w, d) * 0.28;
    const cuts = [[0, 1], [0.35, 0.93], [0.7, 0.74], [0.92, 0.45], [0.92, 0.369], [1, 0.06]];
    for (let j = 1; j < cuts.length; j++) {
      const [[v0, k0], [v1, k1]] = [cuts[j - 1], cuts[j]];
      // A step for every 30 cm that it leans in, so that the glass is never further off than that.
      const n = v1 > v0 ? Math.max(1, Math.ceil((Math.max(w, d) * (k0 - k1)) / 0.3)) : 0;
      for (let i = 0; i < n; i++) {
        const k = k0 + ((k1 - k0) * i) / n;
        shaped(chamfer(w * k, d * k, c * k), at(v0 + ((v1 - v0) * i) / n), at(v0 + ((v1 - v0) * (i + 1)) / n));
      }
    }
  } else if (plan === 'stack') {
    out.blocks = stackOf(t);
    out.blocks.forEach((b, i) => {
      square(b.x, b.z, b.w * 0.8, b.d * 0.8, b.y0, b.y0 + 2.5);
      coated(b.x, b.z, b.w, b.d, b.y0 + 2.5, b.y1, COAT[makeOfBlock(b)]);
      const next = out.blocks[i + 1];
      // What the next one leaves free has its low edge and nothing else.
      deck(b.x, b.z, rect(b.w, b.d), [-b.w, -b.d, b.w, b.d], b.y1, next ? 'bare' : roof, next ? 0 : mast);
    });
  } else {
    const c = plan === 'frame' ? 0 : Math.min(w, d) * 0.18;
    if (c) {
      shaped(chamfer(w, d, c), ground, top);
      if (coat > 0) shaped(chamfer(w + coat, d + coat, c + coat * 0.586), ground, at(0.94) - 0.4);
    // Crossed braces as thick as a person stand around it.
    } else coated(0, 0, w, d, ground, top, 1.15);
    deck(0, 0, c ? chamfer(w, d, c) : rect(w, d), [-w + c * 0.5, -d + c * 0.5, w - c * 0.5, d - c * 0.5], top, roof, mast);
  }
  return out;
}

/** The low wall along the edges of a roof, as boxes around the tower's middle. */
function rims(deck: Deck): Solid[] {
  const o = deck.outline;
  return o.flatMap(([ax, az], i): Solid[] => {
    const [bx, bz] = o[(i + 1) % o.length];
    const [x, z] = deck.at;
    const t = 0.2;
    if (Math.abs(ax - bx) > 1e-6 && Math.abs(az - bz) > 1e-6) {
      const l = Math.hypot(bx - ax, bz - az);
      const [nx, nz] = [((bz - az) / l) * t, (-(bx - ax) / l) * t];
      const plan: P2[] = [[x + ax + nx, z + az + nz], [x + bx + nx, z + bz + nz], [x + bx - nx, z + bz - nz], [x + ax - nx, z + az - nz]];
      const [xs, zs] = [plan.map((p) => p[0]), plan.map((p) => p[1])];
      return [[Math.min(...xs), deck.y, Math.min(...zs), Math.max(...xs), deck.y + RIM, Math.max(...zs), plan]];
    }
    return Math.abs(ax - bx) + Math.abs(az - bz) < 0.5 ? [] : [[x + Math.min(ax, bx) - t, deck.y, z + Math.min(az, bz) - t, x + Math.max(ax, bx) + t, deck.y + RIM, z + Math.max(az, bz) + t]];
  });
}

/** What of a thing on a roof is solid. Poles are too thin to matter. */
function solidThings({ kind, x0, z0, x1, z1, y, h, turn }: Thing): Solid[] {
  if (kind === 'pole') return [];
  if (kind === 'tank') return [[x0 + 0.1, y, z0 + 0.1, x1 - 0.1, y + h, z1 - 0.1]];
  if (kind === 'mast') return [[x0 + 0.5, y, z0 + 0.5, x1 - 0.5, y + h * 0.45, z1 - 0.5]];
  // A landing ring lies on a low step, so that one walks onto it.
  if (kind === 'pad') return [[x0, y, z0, x1, y + 0.3, z1], [x0 + 0.5, y, z0 + 0.5, x1 - 0.5, y + h, z1 - 0.5]];
  if (kind === 'panel') return turn % 180 ? [[x0 + 0.3, y, z0, x1 - 0.3, y + h, z1]] : [[x0, y, z0 + 0.3, x1, y + h, z1 - 0.3]];
  return [[x0, y, z0, x1, y + h, z1]];
}

/** All of it in the world, for the rules: nothing of it is drawn by the block. */
export function towerBoxes(t: Tower, b: Built = built(t)): Box[] {
  return [...b.solids, ...b.decks.filter((k) => k.rim).flatMap(rims), ...b.things.flatMap(solidThings)].map(([x0, y0, z0, x1, y1, z1, plan]) => box(x0 + t.x, y0, z0 + t.z, x1 + t.x, y1, z1 + t.z, 'plaster2', plan ? { hidden: true, plan: plan.flatMap(([x, z]) => [x + t.x, z + t.z]) } : { hidden: true }));
}
/** A roof's things in the world, where no tower is under them. */
export const thingBoxes = (things: readonly Thing[]): Box[] => things.flatMap(solidThings).map(([x0, y0, z0, x1, y1, z1]) => box(x0, y0, z0, x1, y1, z1, 'metal', { hidden: true }));
