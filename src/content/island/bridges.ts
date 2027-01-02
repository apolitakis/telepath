import type { Box } from '../shape.ts';
import { TILE, X0, Z0 } from './form.ts';
import { PIERS } from './piers.ts';

/**
 * The bridges of New York: where they run (bridge lines and supports of the map data, turned like everything else), their true dimensions, and
 * what of them is solid. Heights are given in meters over the water, as engineers give them, and become heights of the game with `up`.
 */

/** Where the water of the rivers lies, as far.ts draws it. */
export const WATER = -3.2;
const up = (h: number): number => h + WATER;

export type P2 = readonly [x: number, z: number];
/** Heights along a bridge: pairs of meters along it and height in the game. */
export type Profile = readonly (readonly [s: number, y: number])[];

/** The middle of a bridge, a line with bends. Meters along it are counted from `zero`, its first tower or pier. */
export class Course {
  private readonly at0: number[] = [0];
  private readonly sides: P2[];
  readonly pts: readonly P2[];
  readonly from: number;
  readonly to: number;
  constructor(pts: readonly P2[], zero: P2) {
    this.pts = pts;
    for (let i = 1; i < pts.length; i++) this.at0.push(this.at0[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    let best = Infinity, origin = 0;
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], l = this.at0[i] - this.at0[i - 1];
      const t = Math.max(0, Math.min(1, ((zero[0] - a[0]) * (b[0] - a[0]) + (zero[1] - a[1]) * (b[1] - a[1])) / (l * l)));
      const d = Math.hypot(a[0] + (b[0] - a[0]) * t - zero[0], a[1] + (b[1] - a[1]) * t - zero[1]);
      if (d < best) [best, origin] = [d, this.at0[i - 1] + l * t];
    }
    for (let i = 0; i < this.at0.length; i++) this.at0[i] -= origin;
    [this.from, this.to] = [this.at0[0], this.at0.at(-1)!];
    const way = (i: number): P2 => {
      const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    };
    this.sides = pts.map((_, i) => {
      const [a, b] = [way(Math.max(0, i - 1)), way(Math.min(pts.length - 2, i))], l = Math.hypot(a[0] + b[0], a[1] + b[1]);
      return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
    });
  }
  private leg(s: number): [i: number, t: number] {
    let i = 1;
    while (i < this.at0.length - 1 && s > this.at0[i]) i++;
    return [i - 1, (s - this.at0[i - 1]) / (this.at0[i] - this.at0[i - 1])];
  }
  /** The place `s` meters along and `off` meters to the side. */
  at(s: number, off = 0): [number, number] {
    const [i, t] = this.leg(s), [a, b] = [this.pts[i], this.pts[i + 1]], k = Math.max(0, Math.min(1, t));
    const [m, n] = [this.sides[i], this.sides[i + 1]];
    return [a[0] + (b[0] - a[0]) * t + (m[0] + (n[0] - m[0]) * k) * off, a[1] + (b[1] - a[1]) * t + (m[1] + (n[1] - m[1]) * k) * off];
  }
  /** Degrees to turn something by, so that its x runs across the bridge and its z along it. */
  turn(s: number): number {
    const [i] = this.leg(s), [a, b] = [this.pts[i], this.pts[i + 1]];
    return (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  }
}

export function heightAt(p: Profile, s: number): number {
  if (s <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (s <= p[i][0]) return p[i - 1][1] + ((s - p[i - 1][0]) / (p[i][0] - p[i - 1][0])) * (p[i][1] - p[i - 1][1]);
  return p.at(-1)![1];
}

export type Kind = 'brooklyn' | 'manhattan' | 'williamsburg' | 'queensboro' | 'gwb' | 'triboro' | 'hellgate' | 'low' | 'highbridge';
export interface Bridge {
  kind: Kind;
  name: string;
  course: Course;
  /** The roadway, or the upper of two decks. */
  road: Profile;
  /** Half as wide. */
  half: number;
  /** A second deck so far under the first. */
  lower?: number;
  /** The promenade of the Brooklyn Bridge, above the traffic. */
  walk?: Profile;
  /** Meters along of the towers or the piers of a cantilever. */
  towers: readonly number[];
  /** Where the cables come down and the side spans end. */
  ends: readonly [number, number];
  /** How high the towers reach, in the game. */
  top: number;
  /** Where the main cables run, to both sides of the middle, and how far over the road they are at mid span. */
  cables: readonly number[];
  low: number;
  /** Paint of its steel. */
  paint: number;
}

const course = (pts: readonly P2[], zero: P2): Course => new Course(pts, zero);
/** A road that climbs from the ground at both ends to the anchorages, and on to the towers and the middle. */
function arched(c: Course, ends: readonly [number, number], towers: readonly number[], anchor: number, tower: number, mid: number): Profile {
  const [a, b] = [towers[0], towers.at(-1)!];
  return [[c.from, 0], [ends[0], up(anchor)], [a, up(tower)], [(a + b) / 2, up(mid)], [b, up(tower)], [ends[1], up(anchor)], [c.to, 0]];
}

function suspension(kind: Kind, name: string, c: Course, more: { span: number; sides: readonly [number, number]; heights: readonly [anchor: number, tower: number, mid: number]; top: number; half: number; cables: readonly number[]; low: number; paint: number; lower?: number }): Bridge {
  const { span, sides, heights, ...rest } = more, towers = [0, span], ends = [-sides[0], span + sides[1]] as const;
  return { kind, name, course: c, road: arched(c, ends, towers, ...heights), towers, ends, ...rest, top: up(more.top) };
}

// Brooklyn Bridge, 1883. Granite and limestone towers 84 m over the water, main span 486.3 m, side spans 283.5 m, deck 26 m wide and 41 m
// over the water at mid span, four cables of 40 cm, and the promenade 5.5 m above the roadways.
const brooklyn = suspension('brooklyn', 'Brooklyn Bridge', course([[663, 4323], [1008, 4426], [1279, 4510], [1744, 4655], [2030, 4744], [2392, 4849], [2470, 4950]], [1279, 4510]),
  { span: 486, sides: [284, 284], heights: [27, 37, 41], top: 84, half: 13, cables: [-13.2, -3.4, 3.4, 13.2], low: 4.6, paint: 0x5a4c3e });
brooklyn.walk = [[brooklyn.course.from, 0.2], [brooklyn.ends[0], up(27) + 5.5], ...brooklyn.road.slice(2, 5).map(([s, y]) => [s, y + 5.5] as const), [brooklyn.ends[1], up(27) + 5.5], [brooklyn.course.to, 0.2]];
// Manhattan Bridge, 1909: blue steel towers 98 m, main span 448 m, side spans 221 m, two decks, 36 m wide, four cables of 54 cm.
const manhattan = suspension('manhattan', 'Manhattan Bridge', course([[1040, 3561], [1137, 3637], [2590, 4778], [2800, 4943]], [1702, 4070]),
  { span: 448, sides: [221, 221], heights: [30, 40, 43], top: 98, half: 18, cables: [-14.6, -5.4, 5.4, 14.6], low: 4, paint: 0x2f4d74, lower: 8.5 });
// Williamsburg Bridge, 1903: steel lattice towers 102 m, main span 488 m, side spans 182 m on their own piers, a truss 12 m deep, 36 m wide.
const williamsburg = suspension('williamsburg', 'Williamsburg Bridge', course([[1660, 2990], [2288, 2900], [2633, 2856], [3117, 2795], [3500, 2747], [3860, 2700]], [2633, 2856]),
  { span: 488, sides: [182, 182], heights: [34, 40, 43], top: 102, half: 18, cables: [-13.5, -10.5, 10.5, 13.5], low: 3, paint: 0x5e6368 });
// Queensboro Bridge, 1909: a cantilever of spans 360, 192 and 300 m with anchor arms of 143 and 140 m, four towers 106 m over the water.
const queensboroCourse = course([[995, -2108], [1398, -2105], [2250, -2095], [2736, -2092], [3190, -2078]], [1398, -2105]);
const queensboro: Bridge = { kind: 'queensboro', name: 'Queensboro Bridge', course: queensboroCourse, road: arched(queensboroCourse, [-143, 992], [0, 852], 43, 47, 48), half: 15, lower: 8.5, towers: [0, 360, 552, 852], ends: [-143, 992], top: up(106), cables: [], low: 0, paint: 0x6e6455 };
// George Washington Bridge, 1931: bare steel towers 184 m, main span 1,067 m, side spans 186 and 198 m, deck 36 m wide, 65 m over the water,
// two levels, four cables of 91 cm.
const gwb = suspension('gwb', 'George Washington Bridge', course([[-1400, -11825], [-2395, -11566], [-3428, -11298], [-4180, -11103]], [-2395, -11566]),
  { span: 1067, sides: [186, 198], heights: [60, 65, 69], top: 184, half: 18.5, cables: [-17, -15, 15, 17], low: 4, paint: 0x6c7379, lower: 9 });
// Triborough (Robert F. Kennedy) Bridge, 1936, its span to Queens: towers 96 m, main span 421 m, side spans 214 m, deck 30 m wide, 43 m up.
const triboro = suspension('triboro', 'Triborough Bridge', course([[2103, -5997], [2119, -5885], [2176, -5782], [2273, -5698], [3211, -5121], [3345, -5065], [3568, -5024]], [2496, -5561]),
  { span: 421, sides: [214, 214], heights: [34, 42, 44], top: 96, half: 15, cables: [-14, 14], low: 5, paint: 0x5b6975 });
// Hell Gate Bridge, 1916: a steel arch of 310 m, its crown 93 m over the water, between stone towers 76 m high. Four tracks, 41 m up.
const hellCourse = course([[2450, -6040], [2712, -5967], [3010, -5882], [3300, -5800]], [2712, -5967]);
const hellgate: Bridge = { kind: 'hellgate', name: 'Hell Gate Bridge', course: hellCourse, road: [[hellCourse.from, 0], [0, up(42)], [310, up(42)], [hellCourse.to, 0]], half: 14, towers: [0, 310], ends: [0, 310], top: up(76), cables: [], low: 0, paint: 0x5e241c };

/** The small bridges over the Harlem River: a low deck on piers with a steel truss over the channel. */
function low(name: string, a: P2, b: P2, paint: number, kind: Kind = 'low', high = 8): Bridge {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), ramp = Math.min(long * 0.3, high * 12);
  const c = course([a, b], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  return { kind, name, course: c, road: [[c.from, 0], [c.from + ramp, up(high + 3)], [c.to - ramp, up(high + 3)], [c.to, 0]], half: 9, towers: [-45, 45], ends: [c.from + ramp, c.to - ramp], top: up(high + 14), cables: [], low: 0, paint };
}

export const BRIDGES: readonly Bridge[] = [
  brooklyn, manhattan, williamsburg, queensboro, gwb, triboro, hellgate,
  low('Willis Avenue Bridge', [1346, -7500], [1372, -8222], 0x8d9298),
  low('Third Avenue Bridge', [660, -8215], [866, -7785], 0x8a4434),
  low('Madison Avenue Bridge', [232, -8235], [491, -8562], 0x55606a),
  low('145th Street Bridge', [-215, -9018], [250, -9156], 0x6a7a86),
  low('Macombs Dam Bridge', [-500, -9840], [-125, -10372], 0x74786a),
  low('Washington Bridge', [-1300, -11945], [-560, -11905], 0x5c6670, 'low', 30),
  low('High Bridge', [-1100, -11492], [-709, -11340], 0x8c8270, 'highbridge', 30),
  low('University Heights Bridge', [-1035, -14002], [-850, -14002], 0x5f7a6a),
  low('Broadway Bridge', [-1270, -15300], [-1215, -15120], 0x6d767e),
];

export const bridgeAt = (kind: Kind): Bridge => BRIDGES.find((b) => b.kind === kind)!;

// ---------------------------------------------------------------- Decks

/** A strip of deck: from where to where, its two edges by meters to the side, its height, and which edges have a parapet. */
export interface Strip {
  from: number; to: number;
  edges: (s: number) => readonly [left: number, right: number];
  y: Profile;
  thick: number;
  rails: readonly [boolean, boolean];
  walk: boolean;
}

/** Around each tower of the Brooklyn Bridge the promenade parts in two and goes through the arches, past the middle shaft. */
export const SPLIT = { begin: 34, full: 14, inner: 4.4, outer: 7.4, half: 2.6 } as const;

export function stripsOf(b: Bridge): Strip[] {
  const { course: c } = b, out: Strip[] = [];
  const whole = (half: number, y: Profile, thick: number): Strip => ({ from: c.from, to: c.to, edges: () => [-half, half], y, thick, rails: [true, true], walk: false });
  out.push(whole(b.half, b.road, 1.2));
  if (b.lower) out.push({ ...whole(b.half - 1, b.road.map(([s, y], i) => [s, i === 0 || i === b.road.length - 1 ? 0 : y - b.lower!] as const), 1), from: b.ends[0] - 60, to: b.ends[1] + 60 });
  if (!b.walk) return out;
  const walk = (from: number, to: number, edges: Strip['edges']): void => void out.push({ from, to, edges, y: b.walk!, thick: 0.5, rails: [true, true], walk: true });
  let at = c.from;
  for (const t of b.towers) {
    walk(at, t - SPLIT.begin, () => [-SPLIT.half, SPLIT.half]);
    for (const side of [-1, 1]) {
      const edges = (k: number): readonly [number, number] => {
        const inner = SPLIT.inner * k, outer = SPLIT.half + (SPLIT.outer - SPLIT.half) * k;
        return side < 0 ? [-outer, -inner] : [inner, outer];
      };
      walk(t - SPLIT.begin, t - SPLIT.full, (s) => edges((s - t + SPLIT.begin) / (SPLIT.begin - SPLIT.full)));
      walk(t - SPLIT.full, t + SPLIT.full, () => edges(1));
      walk(t + SPLIT.full, t + SPLIT.begin, (s) => edges((t + SPLIT.begin - s) / (SPLIT.begin - SPLIT.full)));
    }
    at = t + SPLIT.begin;
  }
  walk(at, c.to, () => [-SPLIT.half, SPLIT.half]);
  return out;
}

/** The stations of a strip: close enough that no step between two pieces is higher than `rise`, and never farther apart than `most`. */
export function stations(strip: Strip, most: number, rise = 0.22): number[] {
  const marks = [strip.from, ...strip.y.map(([s]) => s).filter((s) => s > strip.from && s < strip.to), strip.to];
  const out = [strip.from];
  for (let i = 1; i < marks.length; i++) {
    const [a, b] = [marks[i - 1], marks[i]];
    if (b - a < 0.01) continue;
    const slope = Math.abs(heightAt(strip.y, b) - heightAt(strip.y, a)) / (b - a);
    const n = Math.max(1, Math.ceil((b - a) / Math.min(most, slope > 0 ? rise / slope : most)));
    for (let k = 1; k <= n; k++) out.push(a + ((b - a) * k) / n);
  }
  return out;
}

/** The walkway of the Brooklyn Bridge from its Manhattan end to the far one, on the right through the towers. */
export function promenade(): [x: number, z: number][] {
  const b = bridgeAt('brooklyn'), c = b.course, out: [number, number][] = [];
  const offset = (s: number): number => {
    const d = Math.min(...b.towers.map((t) => Math.abs(s - t))), k = Math.min(1, (SPLIT.begin - d) / (SPLIT.begin - SPLIT.full));
    if (d >= SPLIT.begin) return (SPLIT.half / 2) * Math.max(0, 1 - (d - SPLIT.begin) / 10);
    return SPLIT.half / 2 + ((SPLIT.inner + SPLIT.outer) / 2 - SPLIT.half / 2) * k;
  };
  for (let s = c.from + 1; s < c.to - 1; s += 2) out.push(c.at(s, offset(s)));
  return out;
}

// ---------------------------------------------------------------- What is solid

/** A four-cornered solid from one station of a course to another, between offsets to the side. */
function slab(c: Course, s0: number, s1: number, a0: number, b0: number, a1: number, b1: number, y0: number, y1: number): Box {
  const plan = [...c.at(s0, a0), ...c.at(s0, b0), ...c.at(s1, b1), ...c.at(s1, a1)];
  const xs = [plan[0], plan[2], plan[4], plan[6]], zs = [plan[1], plan[3], plan[5], plan[7]];
  return { x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), y0, y1, skin: 'paving', hidden: true, plan };
}
/** A block standing across a bridge: `a` and `b` to the side, `deep` along it. */
export const block = (c: Course, s: number, a: number, b: number, deep: number, y0: number, y1: number): Box => slab(c, s - deep / 2, s + deep / 2, a, b, a, b, y0, y1);

/** The Brooklyn towers: 43 m across and 17 m along at the road, two pointed arches 10 m wide between three shafts. */
export const STONE = { half: 21, deep: 17, middle: 4.2, open: 14.4, spring: 22, apex: 35 } as const;

function towerBoxes(b: Bridge, t: number): Box[] {
  const c = b.course, road = heightAt(b.road, t), foot = WATER - 2;
  if (b.kind === 'brooklyn') {
    const { half, deep, middle, open, spring, apex } = STONE;
    return [
      block(c, t, -half - 1, half + 1, deep + 3, foot, road - 1.4),
      block(c, t, -middle, middle, deep, road - 1.4, road + apex),
      block(c, t, -half, -open, deep, road - 1.4, road + apex),
      block(c, t, open, half, deep, road - 1.4, road + apex),
      // The arches close in steps.
      block(c, t, -open, -open + 3, deep, road + spring + 5, road + apex),
      block(c, t, open - 3, open, deep, road + spring + 5, road + apex),
      block(c, t, -middle, -middle - 3, deep, road + spring + 5, road + apex),
      block(c, t, middle, middle + 3, deep, road + spring + 5, road + apex),
      block(c, t, -half, half, deep - 1, road + apex, b.top),
    ];
  }
  if (b.kind === 'hellgate') return [block(c, t + (t ? 12 : -12), -b.half - 3, b.half + 3, 22, foot, b.top)];
  if (b.kind === 'low' || b.kind === 'highbridge') return [block(c, t, -b.half, b.half, 6, foot, road - 1.2)];
  // Steel towers: a leg under each side, a platform on top and a pier under the whole.
  const leg = b.kind === 'gwb' ? 9 : 4.5, deep = b.kind === 'gwb' ? 16 : 9, out = b.half + 0.5;
  return [
    block(c, t, -out - leg - 1, out + leg + 1, deep + 5, foot, up(8)),
    block(c, t, -out - leg, -out, deep, up(8), b.top),
    block(c, t, out, out + leg, deep, up(8), b.top),
    block(c, t, -out, out, deep * 0.6, b.top - 6, b.top),
  ];
}

/** The arch of 1915 at Canal Street, astride the first meters of the road. */
export const ARCH = { back: 14, open: 11, half: 19, deep: 7, high: 24 } as const;

/** Where the masonry approaches have their piers: one every 22 m wherever the deck is high enough for an arch. */
export function approachPiers(b: Bridge): number[] {
  const out: number[] = [], c = b.course;
  for (const [from, to] of [[c.from, b.ends[0]], [b.ends[1], c.to]]) for (let s = from + 11; s < to - 8; s += 22) if (heightAt(b.road, s) > 4) out.push(s);
  return out;
}

function boxesOfBridge(b: Bridge): Box[] {
  const c = b.course, out: Box[] = [];
  for (const strip of stripsOf(b)) {
    const at = stations(strip, 14);
    for (let i = 1; i < at.length; i++) {
      const [s0, s1] = [at[i - 1], at[i]], [a0, b0] = strip.edges(s0), [a1, b1] = strip.edges(s1);
      const y = heightAt(strip.y, (s0 + s1) / 2);
      out.push(slab(c, s0, s1, a0, b0, a1, b1, y - strip.thick, y));
      // No parapet where the deck meets the street.
      if (y < 1) continue;
      if (strip.rails[0]) out.push(slab(c, s0, s1, a0, a0 + 0.2, a1, a1 + 0.2, y, y + 1.1));
      if (strip.rails[1]) out.push(slab(c, s0, s1, b0 - 0.2, b0, b1 - 0.2, b1, y, y + 1.1));
    }
  }
  for (const t of b.towers) out.push(...towerBoxes(b, t));
  if (b.cables.length) {
    // The anchorages, which the cables go into.
    for (const s of b.ends) {
      const way = s < 0 ? -1 : 1;
      out.push(block(c, s + way * 25, -b.half - 2, b.half + 2, 46, WATER - 2, heightAt(b.road, s) - 1.4));
    }
  }
  if (b.kind === 'manhattan') for (const side of [-1, 1]) out.push(block(c, c.from + ARCH.back, side * ARCH.open, side * ARCH.half, ARCH.deep, WATER, ARCH.high));
  for (const s of approachPiers(b)) out.push(block(c, s, -b.half + 1, b.half - 1, 5, WATER - 2, heightAt(b.road, s) - 1.4 - (b.lower ?? 0)));
  return out;
}

// ---------------------------------------------------------------- Piers and the statue

/** The deck of a pier lies level with the street. */
export interface Shed { x: number; z: number; /** Degrees, its z along the shed. */ turn: number; wide: number; long: number; high: number; name: string }
const SHEDS: Record<string, number> = { 'Pier 59': 11, 'Pier 60': 11, 'Pier 61': 11, 'Pier 57': 13, 'Pier 88': 13, 'Pier 90': 13, 'Pier 92': 13, 'Pier 94': 12, 'Pier 40': 9, 'Pier 76': 8, 'Pier 11': 4 };
/** Sheds stand along the longest edge of their pier, a walk's width in from its sides. */
export function sheds(): Shed[] {
  return PIERS.filter(([name]) => SHEDS[name]).map(([name, ring]) => {
    let best = 0, u: P2 = [1, 0];
    for (let i = 0; i < ring.length; i += 2) {
      const j = (i + 2) % ring.length, l = Math.hypot(ring[j] - ring[i], ring[j + 1] - ring[i + 1]);
      if (l > best) [best, u] = [l, [(ring[j] - ring[i]) / l, (ring[j + 1] - ring[i + 1]) / l]];
    }
    const along: number[] = [], across: number[] = [];
    for (let i = 0; i < ring.length; i += 2) {
      along.push(ring[i] * u[0] + ring[i + 1] * u[1]);
      across.push(ring[i + 1] * u[0] - ring[i] * u[1]);
    }
    const [a0, a1, b0, b1] = [Math.min(...along), Math.max(...along), Math.min(...across), Math.max(...across)];
    const [m, n] = [(a0 + a1) / 2, (b0 + b1) / 2];
    return { name, x: m * u[0] - n * u[1], z: m * u[1] + n * u[0], turn: (Math.atan2(u[0], u[1]) * 180) / Math.PI, wide: Math.max(8, (b1 - b0) * 0.66), long: Math.max(10, (a1 - a0) * 0.82), high: SHEDS[name] };
  });
}

/** Little Island, 2021: a park on 132 concrete tulips in the Hudson, rolling from 4.5 to 19 m over the water. */
export function tulips(): { x: number; z: number; r: number; y: number }[] {
  const out: { x: number; z: number; r: number; y: number }[] = [];
  const ring = PIERS.find(([name]) => name === 'Little Island')?.[1];
  if (!ring) return out;
  const xs = ring.filter((_, i) => i % 2 === 0), zs = ring.filter((_, i) => i % 2 === 1);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const inside = (x: number, z: number): boolean => {
    let odd = false;
    for (let n = 0, m = ring.length - 2; n < ring.length; m = n, n += 2) if (ring[n + 1] > z !== ring[m + 1] > z && x < ring[n] + ((z - ring[n + 1]) / (ring[m + 1] - ring[n + 1])) * (ring[m] - ring[n])) odd = !odd;
    return odd;
  };
  for (let k = 0, z = z0 + 5; z < z1; z += 7.8, k++) for (let x = x0 + 5 + (k % 2) * 4.5; x < x1; x += 9) {
    if (!inside(x, z)) continue;
    // High toward three of its corners, low in the middle.
    const rise = Math.max(0, ...[[x0, z0, 13], [x0, z1, 9], [x1, z1, 6]].map(([a, b, h]) => h * Math.max(0, 1 - Math.hypot(x - a, z - b) / ((x1 - x0) * 0.75))));
    out.push({ x, z, r: 5, y: 1.6 + rise });
  }
  return out;
}

/**
 * The Statue of Liberty, 1886, on her island where she really stands in the harbor. 93 m from the ground to the flame: the eleven points of
 * old Fort Wood, a pedestal to 47 m, and 46 m of copper from her heel to the tip of the torch. She faces the harbor's mouth.
 */
export const LIBERTY = { x: -1167, z: 8151, island: 95, fort: 6, base: 20, heel: 47, torch: 93 } as const;

function around(ring: readonly number[], y0: number, y1: number): Box {
  const xs = ring.filter((_, i) => i % 2 === 0), zs = ring.filter((_, i) => i % 2 === 1);
  return { x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), y0, y1, skin: 'paving', hidden: true, plan: [...ring] };
}
const circle = (x: number, z: number, r: number, n: number): number[] => Array.from({ length: n }, (_, k) => [x + Math.sin(((k + 0.5) / n) * Math.PI * 2) * r, z + Math.cos(((k + 0.5) / n) * Math.PI * 2) * r]).flat();

function harborBoxes(): Box[] {
  const out: Box[] = [];
  for (const [, , parts] of PIERS) for (const p of parts) out.push(around(p, -0.8, 0));
  for (const p of tulips()) out.push(around(circle(p.x, p.z, p.r, 6), 0, p.y));
  for (const s of sheds()) {
    const a = (s.turn * Math.PI) / 180, [ux, uz] = [Math.sin(a), Math.cos(a)];
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [s.x + ux * (s.long / 2) * j + uz * (s.wide / 2) * i, s.z + uz * (s.long / 2) * j - ux * (s.wide / 2) * i]);
    out.push(around(c, 0, s.high));
  }
  const { x, z, island, fort, base, heel, torch } = LIBERTY;
  const square = (half: number, y0: number, y1: number): Box => around([x - half, z - half, x + half, z - half, x + half, z + half, x - half, z + half], y0, y1);
  out.push(around(circle(x, z, island, 12), WATER - 2, 0), around(circle(x, z, 30, 11), 0, fort), square(14, fort, base), square(9.5, base, heel));
  out.push(around(circle(x, z, 5, 8), heel, heel + 30), square(2.2, heel + 30, heel + 35), around(circle(x - 3.6, z - 0.5, 2.4, 8), torch - 7, torch - 5));
  return out;
}

let byTile: Map<number, Box[]> | null = null;
/** What of the bridges is solid on one tile. */
export function bridgeSolids(i: number, j: number): readonly Box[] {
  if (!byTile) {
    byTile = new Map();
    for (const box of [...BRIDGES.flatMap(boxesOfBridge), ...harborBoxes()]) {
      for (let q = Math.floor((box.z0 - Z0) / TILE); q <= Math.floor((box.z1 - Z0) / TILE); q++) for (let p = Math.floor((box.x0 - X0) / TILE); p <= Math.floor((box.x1 - X0) / TILE); p++) {
        const key = q * 1000 + p;
        (byTile.get(key) ?? byTile.set(key, []).get(key)!).push(box);
      }
    }
  }
  return byTile.get(j * 1000 + i) ?? [];
}
