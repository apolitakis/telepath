import { readFileSync } from 'node:fs';
import { rect, type Mason, type P2, type P3 } from './mason.ts';

/** What the sketches of the districts' structures share: letters of light, tiled roofs, arches and small lamps. */

interface Glyph { wide: number; rings: [number, number][][] }
const GLYPHS = JSON.parse(readFileSync('tools/landmarks/glyphs.json', 'utf8')) as Record<'dela' | 'zena', Record<string, Glyph>>;
const turned = (r: readonly (readonly [number, number])[]): number => r.reduce((a, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return a + x * v - u * y; }, 0);
const holds = (r: readonly (readonly [number, number])[], [x, y]: readonly [number, number]): boolean => { let on = false; r.forEach(([a, b], i) => { const [c, d] = r[(i + 1) % r.length]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on; }); return on; };

export interface Lettering { font?: 'dela' | 'zena'; color: number; glow?: number; down?: boolean; deep?: number; power?: number; back?: number; gap?: number }
/** Letters `size` meters high that stand off a wall, their middle at x, y, z, looking along +z. */
export function letters(m: Mason, text: string, size: number, x: number, y: number, z: number, turn: number, { font = 'dela', color, glow = 3, down = false, deep = 0.35, power = 1, back = 0x1a1c20, gap = 1 }: Lettering): void {
  const list = [...text].map((c) => GLYPHS[font][c] ?? { wide: 0.4, rings: [] });
  const long = down ? list.length * gap : list.reduce((a, g) => a + g.wide * gap, 0);
  let at = -long / 2;
  m.put(x, y, z, turn, () => m.fine(60, () => {
    for (const g of list) {
      const [ox, oy] = down ? [-g.wide / 2, -at - 0.88] : [at, -0.38];
      const sign = Math.sign(g.rings.reduce((a, r) => (Math.abs(turned(r)) > Math.abs(a) ? turned(r) : a), 0));
      const solid = g.rings.filter((r) => Math.sign(turned(r)) === sign), empty = g.rings.filter((r) => Math.sign(turned(r)) !== sign);
      const put = (r: readonly (readonly [number, number])[]): P2[] => r.map(([a, b]): P2 => [(a + ox) * size, -(b + oy) * size]);
      for (const s of solid) {
        const mine = empty.filter((e) => holds(s, e[0]));
        m.light(color, glow, power).plate(put(s), deep, mine.map(put));
        const edge = put(s); m.use('painted', back, { dirt: 0.2 }).wall(turned(edge) < 0 ? edge : edge.toReversed(), 0, deep);
      }
      at += down ? gap : g.wide * gap;
    }
  }), 90);
}

/** A roof of tiles over a rectangle: its eaves swing up at the corners. It rises to an inner rectangle, or to a ridge where that has no width. */
export function roof(m: Mason, x: number, z: number, hx: number, hz: number, ix: number, iz: number, y: number, rise: number, tint = 0x34383c, lift = 0.7, lamp = 0): void {
  const sag = (t: number): number => t * 0.55 + t * t * 0.45;
  for (const [turn, ox, oz, tx, tz] of [[0, hx, hz, ix, iz], [180, hx, hz, ix, iz], [90, hz, hx, iz, ix], [270, hz, hx, iz, ix]]) m.put(x, y, z, turn, () => {
    const at = (s: number, t: number): P3 => [(s * 2 - 1) * (ox + (tx - ox) * t), sag(t) * rise + lift * Math.abs(s * 2 - 1) ** 5 * (1 - t) ** 2, oz + (tz - oz) * t];
    m.use('corrugated', tint, { dirt: 0.35, metal: 0, rough: 0.8 }).sheet(Math.max(8, Math.round(ox)), 6, at, true, 0.24);
    // The ends of the tiles along the eaves, and the ridge down the corner.
    m.use('painted', 0x22262a, { dirt: 0.3 }).tube(Array.from({ length: 13 }, (_, i): P3 => { const p = at(i / 12, 0); return [p[0], p[1], p[2]]; }), 0.16, 6, 0, false);
    m.tube(Array.from({ length: 7 }, (_, i): P3 => { const p = at(1, i / 6); return [p[0], p[1] + 0.16, p[2]]; }), 0.24, 7, 0);
    if (lamp) m.light(lamp, 2.4, 1.5).tube(Array.from({ length: 13 }, (_, i): P3 => { const p = at(0.02 + (i / 12) * 0.96, 0.03); return [p[0], p[1] - 0.3, p[2]]; }), 0.05, 4, 0, false);
  });
  if (ix + iz > 0.2 && Math.min(ix, iz) < 0.6) m.use('painted', 0x22262a, { dirt: 0.3 }).box(x - ix - 0.3, y + rise - 0.1, z - iz - 0.3, x + ix + 0.3, y + rise + 0.55, z + iz + 0.3, 0.12);
}

/** The outline of an opening with a round head, its foot at x, y, for a wall that `face` draws. */
export const arch = (x: number, y: number, wide: number, high: number, sides = 14): P2[] => [[x - wide / 2, -y], [x + wide / 2, -y], ...Array.from({ length: sides + 1 }, (_, i): P2 => { const a = (i / sides) * Math.PI; return [x + (Math.cos(a) * wide) / 2, -(y + high - wide / 2 + (Math.sin(a) * wide) / 2)]; })];
export const door = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, -y0], [x1, -y0], [x1, -y1], [x0, -y1]];
/** An upright wall with openings, `thick` deep, its front on z looking along +z before the turn. */
export function face(m: Mason, x: number, z: number, turn: number, x0: number, y0: number, x1: number, y1: number, holes: readonly P2[][], thick: number): void {
  m.put(x, 0, z, turn, () => {
    m.plate(door(x0, y0, x1, y1), 0, holes).plate(door(x0, y0, x1, y1), -thick, holes, false);
    for (const h of holes) m.wall(h.toReversed(), -thick, 0, false, true);
  }, 90);
}

/** A small lamp on a stub, by the hundred: what makes works look like a town at night. */
export function hasDot(m: Mason, name: string, color: number, r = 0.16, glow = 9, power = 5, reach = 1200): void {
  m.part(name, reach, () => m.fine(9, () => m.light(color, glow, power).lathe([[0, -r], [r, 0], [0, r]], 0, 0, 0, 6)), 'same');
}
/** A paper lantern that hangs from its top. */
export function hasLantern(m: Mason, name: string, color: number, high = 0.9): void {
  m.part(name, 700, () => m.fine(9, () => {
    const r = high * 0.36;
    m.light(color, 2.6, 2.4).lathe([[r * 0.6, -high], [r * 0.95, -high * 0.8], [r, -high * 0.5], [r * 0.95, -high * 0.2], [r * 0.6, 0]], 0, 0, 0, 10);
    m.use('painted', 0x141414).lathe([[0, 0.09], [r * 0.64, 0.08], [r * 0.64, -0.02], [0, -0.02]], 0, 0, 0, 10).lathe([[0, -high - 0.08], [r * 0.62, -high - 0.08], [r * 0.62, -high + 0.02], [0, -high + 0.02]], 0, 0, 0, 10);
  }), 'same');
}
/** A floor of boxes: outline, height and how thick it is. */
export const deck = (m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, thick = 0.3): void => { m.slab(rect(x0, z0, x1, z1), y - thick, y); };
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

export type Hole = readonly [from: number, to: number, low: number, high: number];
/** An upright wall that is seen from one side, with openings given as they lie in the building: on z it looks along +z or -z, on x likewise. */
export function wall(m: Mason, axis: 'x' | 'z', at: number, way: 1 | -1, a: number, b: number, y0: number, y1: number, holes: readonly Hole[] = []): void {
  const turn = axis === 'z' ? (way > 0 ? 0 : 180) : way > 0 ? 90 : -90, flip = axis === 'z' ? way : -way;
  const cut = ([p, q, l, h]: Hole): P2[] => door(Math.min(p * flip, q * flip), l, Math.max(p * flip, q * flip), h);
  m.put(axis === 'x' ? at : 0, 0, axis === 'z' ? at : 0, turn, () => m.plate(cut([a, b, y0, y1]), 0, holes.map(cut)), 90);
}
/** A room from inside: walls with openings to -z, +x, +z and -x. */
export function room(m: Mason, [x0, z0, x1, z1]: readonly number[], y0: number, y1: number, { n, e, s, w }: Partial<Record<'n' | 'e' | 's' | 'w', readonly Hole[]>>): void {
  wall(m, 'z', z0, 1, x0, x1, y0, y1, n);
  wall(m, 'x', x1, -1, z0, z1, y0, y1, e);
  wall(m, 'z', z1, -1, x0, x1, y0, y1, s);
  wall(m, 'x', x0, 1, z0, z1, y0, y1, w);
}
/** The way through a wall from one side to the other, along `axis`. */
export function through(m: Mason, axis: 'x' | 'z', [x0, z0, x1, z1]: readonly number[], y0: number, y1: number): void {
  if (axis === 'z') { wall(m, 'x', x0, 1, z0, z1, y0, y1); wall(m, 'x', x1, -1, z0, z1, y0, y1); }
  else { wall(m, 'z', z0, 1, x0, x1, y0, y1); wall(m, 'z', z1, -1, x0, x1, y0, y1); }
  m.plate(rect(x0, z0, x1, z1), y0).plate(rect(x0, z0, x1, z1), y1, [], false);
}

/** Steps of solid blocks from one height to another, along x or z. `a` is where they begin, `b` where they end. Whoever walks them needs `slope` as a ramp. */
export function steps(m: Mason, axis: 'x' | 'z', a: number, b: number, from: number, to: number, y0: number, y1: number): void {
  const n = Math.round((y1 - y0) / 0.19), d = (b - a) / n, h = (y1 - y0) / n;
  for (let k = 0; k < n; k++) {
    const [p, q] = [a + k * d, a + (k + 1) * d].toSorted((x, y) => x - y), low = Math.max(y0, y0 + (k - 2) * h), top = y0 + (k + 1) * h;
    if (axis === 'x') m.box(p, low, from, q, top, to, 0.01); else m.box(from, low, p, to, top, q, 0.01);
  }
}
/** The same steps for `boxes.ts`. */
export const slope = (axis: 'x' | 'z', a: number, b: number, from: number, to: number, y0: number, y1: number) => (x: number, z: number): number | null => {
  const [u, w] = axis === 'x' ? [x, z] : [z, x], t = (u - a) / (b - a);
  return w > from && w < to && t > -0.02 && t < 1.02 ? y0 + Math.min(1, Math.max(0, t)) * (y1 - y0) : null;
};
