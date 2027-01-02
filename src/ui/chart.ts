import { AREAS } from '../content/areas.ts';
import { LOT, ROAD } from '../content/district.ts';
import { CITY_DISTRICTS, CITY_HALF, cityAddress, cityStreet, course, districtAt, districtsOn, gridAt, HARBOR, landAt, lately, lay, outline, partAt, PARTS, rectOf, RIVERS, riversIn, shore, streetsOf, tileAt, type Called, type DistrictId, type River } from '../content/city/index.ts';
import { BEACONS, regionOf, REGIONS, RUNWAY, SIGHTS, TAXI, type Region } from '../content/city/shore/index.ts';
import { DISTRICTS, frontsOf, INNER, isSite, LANDMARKS, lotAt, LOTS, mile, onSide, openName, OUTER, shopsKnown, shopsOf, streetName, THEMES, towerName, TRADES, type Group, type House, type Mile, type Name, type Open, type Rect, type Shop } from '../content/mile/index.ts';
import { BEND, ON, PLATFORM, RING, STATIONS, STEPS } from '../content/rail.ts';
import type { Box } from '../sim/types.ts';

/**
 * Draws the city as a map, from the same plan that the streets are built from, so that it can't be wrong. The page in the game, the small map
 * on the screen and the map that stands alone all use it. Tiles are drawn once for each scale and kept.
 */
export type Here = 'crossing' | 'plaza';

/** What the large map and the small one draw from: a place that can show its ground and its names, and say what is where. */
export interface Sheet {
  readonly here: Here | 'manhattan';
  /** Which shops are colored, on a map that sorts them. */
  shown: Set<Group>;
  readonly sorts: boolean;
  /** The edges of what can be looked at, in meters. */
  readonly bounds: Rect;
  /** The way to north, x and z. Up on the map needn't be it. */
  readonly north: readonly [number, number];
  ground(c: CanvasRenderingContext2D, x: number, z: number, scale: number, turn: number, wide: number, high: number, most?: number, make?: boolean): boolean;
  names(c: CanvasRenderingContext2D, x: number, z: number, scale: number, wide: number, high: number, size: number, pins?: readonly Pin[]): void;
  at(x: number, z: number, scale: number): Found | null;
  street(x: number, z: number): Name;
  /** What stands under the small map, if anything. */
  caption(x: number, z: number): Name | null;
  count(x: number, z: number, scale: number, wide: number, high: number): Map<Group, number> | null;
  clear(): void;
}
/** Groups of shops, what the map calls them, and their colors. */
export const KINDS: Record<Group, { name: string; color: string }> = {
  food: { name: 'Food and Coffee', color: '#ff9a3c' }, drinks: { name: 'Bars', color: '#ff4f6d' }, night: { name: 'Nightlife', color: '#c46bff' }, shops: { name: 'Shops', color: '#35c8ff' },
  style: { name: 'Fashion', color: '#ff7fd0' }, daily: { name: 'Daily Needs', color: '#57e08a' }, care: { name: 'Health and Beauty', color: '#9fe8e0' }, business: { name: 'Services', color: '#ffe14a' },
};
export const GROUP_IDS = Object.keys(KINDS) as Group[];
/** What the map can point at. */
export interface Found { name: Name; what: string; where: Name; district: Name; x: number; z: number; shop?: Shop; house?: House; roof?: number; /** Where up there, if it isn't the middle. */ top?: readonly [number, number]; /** Which way to stand to have it in front of you, in degrees. */ facing?: number; /** The marker of a time trial, and how high it stands. */ pin?: Pin }
/** The marker of a time trial: a stopwatch in its color. */
export interface Pin { x: number; y: number; z: number; /** The way to its first gate, in radians. */ yaw: number; color: string; name: string; line: string; /** The best time, for the card. */ best: string }

const SIDE = 256;
/** Pixels a meter at which tiles are kept. */
const SCALES = [0.0625, 0.125, 0.25, 0.5, 1, 2, 4, 8, 16];
/** The color of the railway's stations. */
const RAILWAY = '#ff8a3a';
/** From this scale on, shops are drawn. */
const SHOPS = 0.25;
export const INK = { void: '#08090b', sea: '#0e2431', wave: '#8fb8cf', road: '#1a1c21', line: '#3a3d45', walk: '#2a2d33', lot: '#22252b', park: '#17352a', tree: '#2f6b4c', square: '#33363d', parking: '#1e2025', edge: '#0a0b0d' };
/** How bright a roof is, by its height in meters. Towers stand out from their houses. */
export function roof(y: number): string {
  const t = Math.min(1, Math.sqrt(Math.max(0, y) / 300));
  const [r, g, b] = [52 + 150 * t, 56 + 152 * t, 66 + 158 * t];
  return `rgb(${r.toFixed(0)},${g.toFixed(0)},${b.toFixed(0)})`;
}
/** What the map keeps of one tile of the city, or of the square mile: only what it draws. */
interface Sketch {
  id: DistrictId | 'mile';
  at: Rect;
  ground: readonly Box[];
  houses: readonly House[];
  open: readonly Open[];
  trees: readonly (readonly [x: number, z: number])[];
  streets: readonly Called[];
  /** Shops take longer to work out, and the map of everything does without them. */
  shops: readonly Shop[] | null;
}
/** One square picture of the map, and the parts of the city on it that aren't drawn yet. */
interface Tile { picture: HTMLCanvasElement; left: string[] }
const MILE = 'mile';
type Hit = (a: number, b: number, d: number, e: number) => boolean;
const meets = ([a, b, d, e]: Rect, x0: number, z0: number, x1: number, z1: number): boolean => a < x1 && d > x0 && b < z1 && e > z0;

export class Chart implements Sheet {
  readonly here: Here;
  readonly sorts: boolean;
  readonly bounds: Rect;
  readonly north = [0, -1] as const;
  /** Which shops are colored. */
  shown = new Set<Group>(GROUP_IDS);
  /** How far the map goes from the middle. */
  private readonly half: number;
  private readonly tiles = new Map<string, Tile>();
  private readonly sketches = new Map<string, Sketch>();
  private readonly boxes: readonly Box[];
  /** The square mile, from the middle of one outermost avenue to the other. */
  private readonly mile: Rect = [0, 0, 0, 0];

  constructor(here: Here) {
    this.here = here;
    this.half = here === 'crossing' ? CITY_HALF : 90;
    this.bounds = [-this.half, -this.half, this.half, this.half];
    this.sorts = here === 'crossing';
    const all = AREAS[here === 'crossing' ? 1 : 0].boxes;
    this.boxes = all.filter((b) => !b.hidden && !b.soft && !b.clear && (b.y1 > -0.5 || here === 'plaza')).toSorted((a, b) => a.y1 - b.y1);
    if (here === 'plaza') return;
    const plan = mile(), { ns, ew } = plan;
    this.mile = [ns[0].at, ew[0].at, ns[ns.length - 1].at, ew[ew.length - 1].at];
    const streets = ([['ns', ns], ['ew', ew]] as const).flatMap(([way, list]) => list.map((street, k): Called => ({ way, street, name: streetName(way, street), edge: k === 0 || k === list.length - 1 })));
    this.sketches.set(MILE, { ...sketch(plan), id: MILE, at: this.mile, streets, shops: atStreet(plan) });
  }

  /** What is known of a part of the city. `make` says whether it may be worked out now, which takes some milliseconds, and more with its shops. */
  private known(key: string, shops: boolean, make: boolean): Sketch | null {
    let s = this.sketches.get(key);
    if (s && (s.shops || !shops)) return s;
    const [i, j] = key.split(' ').map(Number);
    const id = landAt(i, j) as DistrictId;
    // The city around the player has been made already.
    const plan = lately(i, j)?.plan ?? (make ? lay(i, j) : null);
    if (!plan) return null;
    if (!s) this.sketches.set(key, (s = { ...sketch(plan), id, at: rectOf(i, j), streets: streetsOf(i, j), shops: null }));
    if (!shops) return s;
    if (!shopsKnown(plan) && !make) return null;
    s.shops = atStreet(plan);
    return s;
  }
  /** The parts of the city between four lines, those that are land. */
  private parts(x0: number, z0: number, x1: number, z1: number): string[] {
    const [a, b] = tileAt(x0, z0), [d, e] = tileAt(x1, z1);
    const out = new Set<string>();
    if (x1 < -CITY_HALF - 12 || z1 < -CITY_HALF - 12 || x0 > CITY_HALF + 12 || z0 > CITY_HALF + 12) return [];
    for (let j = b; j <= e; j++) for (let i = a; i <= d; i++) {
      const land = landAt(i, j);
      if (land !== 'sea') out.add(land === 'mile' ? MILE : `${i} ${j}`);
    }
    return [...out];
  }
  /** Those of them that have been worked out. */
  private *there(x0: number, z0: number, x1: number, z1: number): Generator<Sketch> {
    for (const key of this.parts(x0, z0, x1, z1)) {
      const s = this.sketches.get(key);
      if (s) yield s;
    }
  }
  /** How many shops of each group are in view, or nothing where the map is too small to show them. */
  count(x: number, z: number, scale: number, wide: number, high: number): Map<Group, number> | null {
    if (this.here === 'plaza' || this.level(scale) < SHOPS) return null;
    const many = new Map<Group, number>();
    const [rx, rz] = [wide / 2 / scale, high / 2 / scale];
    for (const s of this.there(x - rx, z - rz, x + rx, z + rz)) for (const k of s.shops ?? []) {
      if (Math.abs(k.x - x) > rx || Math.abs(k.z - z) > rz) continue;
      const { group } = TRADES[k.trade];
      many.set(group, (many.get(group) ?? 0) + 1);
    }
    return many;
  }

  /** Forgets what was drawn, after other shops are shown. */
  clear(): void {
    this.tiles.clear();
  }

  private level(scale: number): number {
    return SCALES.find((s) => s >= scale * 0.75) ?? SCALES.at(-1)!;
  }
  /**
   * Draws the ground around a place into a picture of `wide` by `high` pixels, turned so that `turn` radians is up, for at most `most` milliseconds.
   * Returns whether all of it was there. With `make`, parts of the city that nobody has made yet are worked out, the nearest first. Until then
   * they show as the color of their district.
   */
  ground(c: CanvasRenderingContext2D, x: number, z: number, scale: number, turn: number, wide: number, high: number, most = 1e9, make = true): boolean {
    c.save();
    c.fillStyle = this.here === 'plaza' ? INK.void : INK.sea;
    c.fillRect(0, 0, wide, high);
    c.translate(wide / 2, high / 2);
    c.rotate(turn);
    const reach = (turn ? Math.hypot(wide, high) : 0) / 2;
    const [rx, rz] = [(reach || wide / 2) / scale, (reach || high / 2) / scale];
    const level = this.level(scale);
    const meters = SIDE / level;
    const until = performance.now() + most;
    const left = new Set<string>();
    const seen: [tile: Tile, i: number, j: number][] = [];
    for (let i = Math.floor((x - rx) / meters); i <= Math.floor((x + rx) / meters); i++) for (let j = Math.floor((z - rz) / meters); j <= Math.floor((z + rz) / meters); j++) {
      if (Math.min(Math.abs(i), Math.abs(i + 1)) * meters > this.half + 30 || Math.min(Math.abs(j), Math.abs(j + 1)) * meters > this.half + 30) continue;
      const tile = this.tile(level, i, j);
      seen.push([tile, i, j]);
      for (const key of tile.left) left.add(key);
    }
    const away = (key: string): number => {
      const [a, b, d, e] = key === MILE ? this.mile : rectOf(...(key.split(' ').map(Number) as [number, number]));
      return Math.hypot((a + d) / 2 - x, (b + e) / 2 - z);
    };
    for (const key of [...left].toSorted((a, b) => away(a) - away(b))) {
      if (performance.now() > until) break;
      const s = this.known(key, level >= SHOPS, make);
      if (!s) continue;
      left.delete(key);
      for (const [tile, i, j] of seen) if (tile.left.includes(key)) {
        tile.left = tile.left.filter((k) => k !== key);
        this.paint(this.pen(tile.picture, level, i, j), level, s, i * meters, j * meters, (i + 1) * meters, (j + 1) * meters);
      }
    }
    // A hair larger than it is, or the seams show.
    for (const [tile, i, j] of seen) c.drawImage(tile.picture, (i * meters - x) * scale - 0.3, (j * meters - z) * scale - 0.3, meters * scale + 0.6, meters * scale + 0.6);
    c.restore();
    return !left.size;
  }

  private pen(picture: HTMLCanvasElement, level: number, i: number, j: number): CanvasRenderingContext2D {
    const c = picture.getContext('2d')!;
    c.setTransform(level, 0, 0, level, -i * SIDE, -j * SIDE);
    return c;
  }
  /** A picture with the sea and the plain ground of each district, and a list of what is still to be drawn on it. */
  private tile(level: number, i: number, j: number): Tile {
    const key = `${level} ${i} ${j}`;
    let t = this.tiles.get(key);
    if (t) return t;
    if (this.tiles.size > 700) this.tiles.delete(this.tiles.keys().next().value!);
    const picture = document.createElement('canvas');
    picture.width = picture.height = SIDE;
    const c = this.pen(picture, level, i, j), meters = SIDE / level;
    const [x0, z0, x1, z1] = [i * meters, j * meters, (i + 1) * meters, (j + 1) * meters];
    t = { picture, left: [] };
    this.tiles.set(key, t);
    if (this.here === 'plaza') {
      this.raw(c, x0, z0, x1, z1);
      return t;
    }
    this.shore(c, level, x0, z0, x1, z1);
    t.left = this.parts(x0, z0, x1, z1);
    for (const part of t.left) {
      if (part === MILE) continue;
      const [a, b] = part.split(' ').map(Number);
      const [p, q, r, o] = rectOf(a, b);
      c.fillStyle = INK.road;
      c.fillRect(p, q, r - p, o - q);
      // Where a river is the border, each side has its own color.
      const many = districtsOn(a, b).length > 1 ? 16 : 1, [w, l] = [(r - p - 24) / many, (o - q - 24) / many];
      for (let u = 0; u < many; u++) for (let v = 0; v < many; v++) {
        const [x, z] = [p + 12 + u * w, q + 12 + v * l];
        c.fillStyle = CITY_DISTRICTS[many > 1 ? districtAt(x + w / 2, z + l / 2) : landAt(a, b) as DistrictId].ink;
        c.fillRect(x, z, w + 0.5, l + 0.5);
      }
      if (riversIn([p, q, r, o]).length) {
        c.save();
        c.beginPath();
        c.rect(p + 12, q + 12, r - p - 24, o - q - 24);
        c.clip();
        c.fillStyle = INK.sea;
        for (const river of RIVERS) c.fill(banksOf(river));
        c.restore();
      }
    }
    return t;
  }

  /** Draws one part of the city as far as it lies on a picture. */
  private paint(c: CanvasRenderingContext2D, s: number, { id, at, ground, houses: all, open, trees, streets, shops }: Sketch, x0: number, z0: number, x1: number, z1: number): void {
    const rect = (a: number, b: number, d: number, e: number, color: string): void => { c.fillStyle = color; c.fillRect(a, b, d - a, e - b); };
    const hit: Hit = (a, b, d, e) => a < x1 && d > x0 && b < z1 && e > z0;
    c.save();
    c.beginPath();
    c.rect(at[0], at[1], at[2] - at[0], at[3] - at[1]);
    c.clip();
    const wet = id !== MILE && riversIn(at).length > 0, several = id !== MILE && districtsOn(...tileAt((at[0] + at[2]) / 2, (at[1] + at[3]) / 2)).length > 1;
    rect(...at, INK.road);
    if (wet) {
      c.fillStyle = INK.sea;
      for (const river of RIVERS) c.fill(banksOf(river));
      // The bridges over it.
      for (const g of ground) if (g.skin === 'road' && hit(g.x0, g.z0, g.x1, g.z1)) rect(g.x0, g.z0, g.x1, g.z1, INK.road);
    }
    const inkAt = (x: number, z: number): string => (id === MILE ? INK.walk : CITY_DISTRICTS[several ? districtAt(x, z) : id].ink);
    for (const g of ground) if (g.skin !== 'road' && hit(g.x0, g.z0, g.x1, g.z1)) {
      const color = g.skin === 'leaf' ? INK.park : inkAt((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2), { plan } = g;
      if (!plan) { rect(g.x0, g.z0, g.x1, g.z1, color); continue; }
      c.fillStyle = color;
      c.beginPath();
      for (let k = 0; k < plan.length; k += 2) c.lineTo(plan[k], plan[k + 1]);
      c.fill();
    }
    for (const { at: [a, b, d, e], kind } of open) if (kind !== 'park' && hit(a, b, d, e)) rect(a + 0.3, b + 0.3, d - 0.3, e - 0.3, INK[kind]);
    for (const { at: o, kind } of open) if (kind === 'park' && id === 'park' && hit(...o)) rect(...o, INK.park);
    // The line in the middle of a road.
    if (s >= 1) {
      c.fillStyle = INK.line;
      for (const way of ['ns', 'ew'] as const) {
        const [a0, a1, b0, b1] = way === 'ns' ? [x0, x1, z0, z1] : [z0, z1, x0, x1], [from, to] = way === 'ns' ? [at[1], at[3]] : [at[0], at[2]];
        const over = streets.filter((o) => o.way !== way);
        for (const { way: own, street: { at: mid, road }, of } of streets) if (own === way && road > 4 && mid + 1 > a0 && mid - 1 < a1) for (let v = Math.floor(b0 / 8) * 8; v < b1; v += 8) {
          if (v < from || v > to || over.some((o) => Math.abs(o.street.at - v - 2) <= o.street.line)) continue;
          if (of && (shore(...spotOn(way, mid, v)) < 0 || gridAt(...spotOn(way, mid, v)) !== of)) continue;
          if (way === 'ns') c.fillRect(mid - 0.12, v, 0.24, 4);
          else c.fillRect(v, mid - 0.12, 4, 0.24);
        }
      }
    }
    // The crossing in the middle has been built by hand, so it is drawn from its boxes.
    if (id === MILE && hit(-LOT[0] - 6, -LOT[1] - 6, LOT[0] + 6, LOT[1] + 6)) this.raw(c, x0, z0, x1, z1);
    const houses = all.filter((h) => hit(h.x0 - 30, h.z0 - 30, h.x1 + 30, h.z1 + 30)).toSorted((a, b) => a.top - b.top);
    const edge = Math.max(0.35, 0.8 / s);
    // A shadow to the south-east says how high something is.
    const shade = (a: number, b: number, d: number, e: number, h: number): void => {
      const o = Math.min(26, h * 0.085);
      if (o * s < 0.5) return;
      c.fillStyle = '#0007';
      c.beginPath();
      for (const [x, z] of [[a, e], [a + o, e + o], [d + o, e + o], [d + o, b + o], [d, b], [a, b]]) c.lineTo(x, z);
      c.fill();
    };
    for (const h of houses) shade(h.x0, h.z0, h.x1, h.z1, h.top);
    for (const h of houses) {
      // Seen from far off, houses of a few meters would be nothing but edges.
      if (Math.min(h.x1 - h.x0, h.z1 - h.z0) < edge * 4) { rect(h.x0, h.z0, h.x1 - edge / 2, h.z1 - edge / 2, roof(h.top)); continue; }
      rect(h.x0, h.z0, h.x1, h.z1, INK.edge);
      rect(h.x0 + edge / 2, h.z0 + edge / 2, h.x1 - edge / 2, h.z1 - edge / 2, roof(h.top));
    }
    if (s >= SHOPS) for (const k of shops ?? []) {
      if (!hit(k.x - 5, k.z - 5, k.x + 5, k.z + 5) || !this.shown.has(TRADES[k.trade].group)) continue;
      // A strip inside the front, as deep as one can still see.
      const a = (k.turn * Math.PI) / 180, deep = Math.max(1.7, 1.8 / s);
      c.save();
      c.translate(k.x, k.z);
      c.rotate(-a);
      c.fillStyle = KINDS[TRADES[k.trade].group].color;
      c.globalAlpha = s < 0.5 ? 0.75 : 0.92;
      c.fillRect(-k.wide / 2 + 0.2, -deep - 0.3, k.wide - 0.4, deep);
      c.restore();
    }
    const towers = [...houses.flatMap((h) => h.tower ?? []), ...(id === MILE ? AREAS[1].towers.filter((t) => hit(t.x - t.w, t.z - t.d, t.x + t.w, t.z + t.d)) : [])].toSorted((a, b) => (a.y ?? 0) + a.h - (b.y ?? 0) - b.h);
    const hulls = (id === MILE ? LOTS : OUTER).flatMap(({ at: [x, z], hulls: list }) => list.map(([a, b, d, e, top]) => ({ x: x + (a + d) / 2, z: z + (b + e) / 2, w: d - a, d: e - b, y: 0, h: top }))).filter((t) => hit(t.x - t.w, t.z - t.d, t.x + t.w, t.z + t.d)).toSorted((a, b) => a.h - b.h);
    for (const t of [...towers, ...hulls]) {
      const [a, b, d, e] = [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2];
      shade(a, b, d, e, t.h);
      rect(a, b, d, e, INK.edge);
      rect(a + edge / 2, b + edge / 2, d - edge / 2, e - edge / 2, roof((t.y ?? 0) + t.h));
      // A lighter rim on the side the light comes from.
      c.fillStyle = '#fff3';
      c.fillRect(a + edge / 2, b + edge / 2, t.w - edge, edge);
      c.fillRect(a + edge / 2, b + edge / 2, edge, t.d - edge);
    }
    if (s >= 0.5) for (const [x, z] of trees) if (x > x0 - 4 && x < x1 + 4 && z > z0 - 4 && z < z1 + 4) {
      c.fillStyle = INK.tree;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.arc(x, z, 2.1, 0, 7);
      c.fill();
      c.globalAlpha = 1;
    }
    if (id !== MILE) this.shore(c, s, x0, z0, x1, z1);
    if (id === MILE && hit(-RING - 12, -RING - 12, RING + 12, RING + 12)) this.railway(c, s);
    c.restore();
  }

  /** What stands along the sea and lies in the rivers: halls, cranes, containers, ships and lighthouses. */
  private shore(c: CanvasRenderingContext2D, s: number, x0: number, z0: number, x1: number, z1: number): void {
    const hit: Hit = (a, b, d, e) => a < x1 && d > x0 && b < z1 && e > z0;
    if (hit(RUNWAY.x0, TAXI.z - 20, RUNWAY.x1, RUNWAY.z + 30)) {
      c.fillStyle = '#c9ccd2';
      for (let x = RUNWAY.x0 + 100; x < RUNWAY.x1 - 100; x += 60) c.fillRect(x, RUNWAY.z - 1.5, 36, Math.max(3, 1 / s));
    }
    for (const r of REGIONS) if (!r.flat && hit(r.at[0] - 40, r.at[1] - 40, r.at[2] + 40, r.at[3] + 40)) for (const { from, color, path } of outlines(r)) if (s >= from) { c.fillStyle = color; c.fill(path); }
    for (const b of BEACONS) if (hit(b.x - 60, b.z - 60, b.x + 60, b.z + 60)) {
      // Two arms of light around a dot.
      const long = Math.max(38, 9 / s);
      c.fillStyle = '#ffe9b0';
      c.beginPath();
      for (const way of [1, -1]) { c.moveTo(b.x, b.z); c.lineTo(b.x + way * long, b.z - long * 0.42); c.lineTo(b.x + way * long, b.z + long * 0.1); }
      c.globalAlpha = 0.6;
      c.fill();
      c.globalAlpha = 1;
      c.beginPath();
      c.arc(b.x, b.z, Math.max(5, 3 / s), 0, 7);
      c.fill();
    }
  }

  /** The Loop Line, as every map draws a railway: black with white ties, and a bar for each platform. */
  private railway(c: CanvasRenderingContext2D, s: number): void {
    const wide = Math.max(4.2, 3.4 / s), ring = new Path2D();
    ring.roundRect(-RING, -RING, RING * 2, RING * 2, BEND);
    c.lineWidth = wide;
    c.strokeStyle = '#0a0b0e';
    c.stroke(ring);
    c.lineWidth = wide * 0.56;
    c.strokeStyle = '#e9e6dc';
    c.setLineDash([wide * 2.2, wide * 1.6]);
    c.stroke(ring);
    c.setLineDash([]);
    for (const { side } of STATIONS) {
      const [[a, b], [d, e]] = [ON[side](-PLATFORM.half, PLATFORM.near), ON[side](PLATFORM.half, Math.max(PLATFORM.far, PLATFORM.near + 3 / s))];
      c.fillStyle = RAILWAY;
      c.fillRect(Math.min(a, d), Math.min(b, e), Math.abs(d - a), Math.abs(e - b));
    }
  }

  /** A map built by hand, from its boxes: the higher, the lighter. */
  private raw(c: CanvasRenderingContext2D, x0: number, z0: number, x1: number, z1: number): void {
    for (const b of this.boxes) {
      if (b.x0 > x1 || b.x1 < x0 || b.z0 > z1 || b.z1 < z0) continue;
      c.fillStyle = b.y1 < ROAD - 0.6 ? '#101c26' : b.y1 <= ROAD + 0.02 ? INK.road : b.y1 < 0.5 ? (b.skin === 'leaf' ? INK.park : INK.walk) : roof(b.y1 * 1.4);
      c.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
    }
  }

  /** Names over the ground, upright and never on top of each other. */
  names(c: CanvasRenderingContext2D, x: number, z: number, scale: number, wide: number, high: number, size: number, pins: readonly Pin[] = []): void {
    if (this.here === 'plaza') return;
    const { put, taken } = labeller(c, x, z, scale, wide, high);
    const [rx, rz] = [wide / 2 / scale, high / 2 / scale];
    // No name lies over a marker, and one that has no room under its marker stands over it.
    for (const p of pins) {
      const [u, v] = [(p.x - x) * scale + wide / 2, (p.z - z) * scale + high / 2];
      taken.push([u - size * 0.7, v - size * 0.9, u + size * 0.7, v + size * 0.7]);
    }
    if (scale > 0.45) for (const p of pins) for (const by of [1.45, -1.7]) if (put(p.name, '', p.x, p.z + (size * by) / scale, size * 0.9, p.color, 0, '800')) break;
    // Parts of the city once each while one sees much of it, and again every few streets from closer up.
    if (scale < 0.42) for (const d of PARTS) put(d.en, d.ja, d.x, d.z, size * 1.5, '#ffd21a', 0, '400');
    else if (scale < 1.3) {
      for (const d of DISTRICTS) put(d.en, d.ja, d.x, d.z, size * 1.5, '#ffd21a', 0, '400');
      for (const key of this.parts(x - rx, z - rz, x + rx, z + rz)) {
        const [i, j] = key.split(' ').map(Number);
        if (key === MILE || (i + (j % 4) * 2) % 4 || j % 2) continue;
        const [a, b, d, e] = rectOf(i, j), { en, ja } = CITY_DISTRICTS[districtAt((a + d) / 2, (b + e) / 2)];
        put(en, ja, (a + d) / 2, (b + e) / 2, size * 1.5, '#ffd21a', 0, '400');
      }
    }
    if (scale > 0.07) for (const l of SIGHTS) put(l.en, l.ja, l.x, l.z + size * 1.4 / scale, size * 0.85, '#ffe9b0');
    // Rivers, along their course.
    if (scale > 0.05) for (const r of RIVERS) {
      const line = course(r), wide = r.id === 'sumi' || r.id === 'iron';
      if (scale < (wide ? 0.05 : 0.12)) continue;
      const step = Math.max(10, Math.round((wide ? 620 : 480) / scale / 15));
      for (let k = Math.round(step * 0.4) % line.length; k < line.length; k += step) {
        const { x: u, z: v, dx, dz } = line[k];
        if (Math.abs(u) > CITY_HALF || Math.abs(v) > CITY_HALF) continue;
        put(`${r.en}  ${r.ja}`, '', u, v, size * 0.9, INK.wave, Math.abs(dz) > Math.abs(dx) ? -Math.PI / 2 : 0, '600');
      }
    }
    if (scale > 0.6) for (const { name, kanji, side } of STATIONS) { const [u, v] = ON[side](0, 12); put(name, kanji, u, v, size, RAILWAY); }
    if (scale > 0.24) {
      // Once on each stretch that one sees at a time.
      const step = Math.max(200, 420 / scale);
      const had = new Set<string>();
      for (const key of this.parts(x - rx, z - rz, x + rx, z + rz)) {
        const [i, j] = key.split(' ').map(Number), mine = key === MILE, [x0, z0, x1, z1] = mine ? this.mile : rectOf(i, j);
        for (const { way, street: s, name: { en, ja }, edge, of } of mine ? this.sketches.get(MILE)!.streets : streetsOf(i, j)) {
          if (scale < (edge || s.at === 0 ? 0 : s.road < 4 ? 1 : s.road < 6 ? 0.8 : 0.45)) continue;
          const [from, to] = way === 'ns' ? [Math.max(z - rz, z0), Math.min(z + rz, z1)] : [Math.max(x - rx, x0), Math.min(x + rx, x1)];
          // Inside a tile a street may be shorter than that.
          const every = edge || mine ? step : Math.min(step, 400);
          for (let a = Math.ceil((from - every * 0.31) / every) * every + every * 0.31; a < to; a += every) {
            const px = size * (s.road > 6 ? 0.86 : 0.76), spot = `${way} ${s.at.toFixed(0)} ${a.toFixed(0)}`;
            if (had.has(spot) || (of && gridAt(...spotOn(way, s.at, a)) !== of)) continue;
            had.add(spot);
            if (way === 'ns') put(`${en}  ${ja}`, '', s.at, a, px, '#efece3', -Math.PI / 2, '600');
            else put(`${en}  ${ja}`, '', a, s.at, px, '#efece3', 0, '600');
          }
        }
      }
    }
    if (scale > 0.55) for (const { en, ja, at } of [...LOTS, ...OUTER]) put(en, ja, at[0], at[1], size, '#ffd21a');
    if (scale > 1) for (const l of LANDMARKS) put(l.en, l.ja, l.x, l.z, size * 0.95, '#ffd21a');
    if (scale > 0.7) {
      const view: Rect = [x - rx, z - rz, x + rx, z + rz];
      const near = [...this.there(...view)];
      for (const s of near) for (const o of s.open) if (meets(o.at, ...view) && (o.kind !== 'parking' || scale > 2)) {
        const n = openName(o.seed, o.kind, o.theme);
        put(n.en, n.ja, (o.at[0] + o.at[2]) / 2, (o.at[1] + o.at[3]) / 2, size * 0.82, o.kind === 'park' ? '#8fe0b0' : '#cfd3da');
      }
      if (scale > 1.6) for (const h of near.flatMap((s) => s.houses.filter((h) => h.tower && meets([h.x0, h.z0, h.x1, h.z1], ...view))).toSorted((a, b) => b.tower!.h - a.tower!.h)) {
        const n = towerName(h.seed, h.quarter);
        put(n.en, n.ja, h.tower!.x, h.tower!.z, size * 0.8, '#f4f5f8', 0, '600');
      }
      if (scale > 4.5) for (const { shops } of near) for (const s of shops ?? []) if (Math.abs(s.x - x) < rx && Math.abs(s.z - z) < rz && this.shown.has(TRADES[s.trade].group)) {
        const [u, v] = [Math.sin((s.turn * Math.PI) / 180), Math.cos((s.turn * Math.PI) / 180)];
        put(s.en, s.ja, s.x - u * 5, s.z - v * 5, size * 0.74, KINDS[TRADES[s.trade].group].color, 0, '600');
      }
    }
  }

  /** What is at a place, most exactly first: a shop, a landmark, a house, a park, or the street. */
  at(x: number, z: number, scale: number): Found | null {
    const sight = this.here === 'plaza' ? null : SIGHTS.find((l) => Math.hypot(l.x - x, l.z - z) < Math.max(40, 12 / scale));
    if (sight) return { name: sight, what: sight.what, where: HARBOR, district: HARBOR, x: sight.x, z: sight.z };
    const [part] = this.here === 'plaza' ? [] : this.parts(x, z, x, z);
    if (!part) return null;
    const near = this.sketches.get(part) ?? { houses: [], open: [], shops: null };
    const district = partAt(x, z);
    let best: Shop | null = null, far = Math.max(3.4, 7 / scale);
    for (const s of near.shops ?? []) if (Math.abs(s.x - x) < 24 && Math.abs(s.z - z) < 24 && this.shown.has(TRADES[s.trade].group)) {
      const a = (s.turn * Math.PI) / 180;
      const [dx, dz] = [x - s.x + Math.sin(a) * 1.2, z - s.z + Math.cos(a) * 1.2];
      const d = Math.max(Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - s.wide / 2, 0) + Math.abs(dx * Math.sin(a) + dz * Math.cos(a));
      if (d < far) [best, far] = [s, d];
    }
    if (best) {
      const s = best, t = TRADES[s.trade];
      const house = near.houses.find((h) => h.seed === s.house);
      const [ox, oz] = onSide([s.x, s.z, s.turn, 0], 0, 2.2);
      return { name: s, what: `${title(t.en)}  ${t.ja}`, where: house ? cityAddress(house, s.side, s.along) : this.street(x, z), district, x: ox, z: oz, shop: s, house, facing: s.turn };
    }
    if (Math.abs(x) < INNER && Math.abs(z) < INNER) {
      const l = LANDMARKS.toSorted((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      if (Math.hypot(l.x - x, l.z - z) < 16) return { name: l, what: l.kind, where: this.street(0, 0), district, x: Math.sign(l.x) * 10, z: Math.sign(l.z) * 20 };
    }
    const station = STATIONS.find(({ side }) => Math.abs(x) < STEPS.to && Math.abs(z - ON[side](0, 4)[1]) < 7);
    if (station) {
      const [ox, oz] = ON[station.side](STEPS.to + 2.2, (STEPS.near + STEPS.far) / 2);
      return { name: { en: station.name, ja: station.kanji }, what: 'Loop Line', where: this.street(x, z), district, x: ox, z: oz, facing: station.side ? -90 : 90 };
    }
    const lot = lotAt(x, z);
    if (lot) {
      const [cx, cz] = lot.at;
      return { name: lot, what: `${lot.kind}, ${lot.high} m`, where: this.street(x, z), district, x: cx + lot.door[0], z: cz + lot.door[1], roof: lot.top[2], top: [cx + lot.top[0], cz + lot.top[1]], facing: lot.door[2] };
    }
    for (const h of near.houses) if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) {
      const side = h.sides.indexOf('street');
      const f = frontsOf(h)[Math.max(0, side)];
      const [ox, oz] = onSide(f, f[3] / 2, 1.6);
      const t = h.tower;
      const high = Math.round(t ? (t.y ?? 0) + t.h : h.top);
      const n = towerName(h.seed, h.quarter);
      return { name: t ? n : cityAddress(h, Math.max(0, side), f[3] / 2), what: `${Math.round(high / 3.3)} floors, ${high} m`, where: t ? cityAddress(h, Math.max(0, side), f[3] / 2) : n, district, x: ox, z: oz, house: h, roof: high, facing: f[2] };
    }
    for (const { at: [a, b, d, e], kind, seed, theme } of near.open) if (x > a && x < d && z > b && z < e) return { name: openName(seed, kind, theme), what: isSite(seed) ? 'Building Site' : kind === 'parking' ? 'Parking' : THEMES[theme].what, where: this.street(x, z), district, x: (a + d) / 2, z: (b + e) / 2 };
    const name = this.street(x, z);
    return { name, what: 'Street', where: district, district, x, z };
  }

  /** The name of the street around here. */
  street(x: number, z: number): Name {
    return cityStreet(x, z).name;
  }
  /** The plaza has one street, so it says nothing. */
  caption(x: number, z: number): Name | null {
    return this.here === 'crossing' ? this.street(x, z) : null;
  }
}

/** Puts names over a map, upright and never on top of each other. `taken` is what is covered already. */
export function labeller(c: CanvasRenderingContext2D, x: number, z: number, scale: number, wide: number, high: number): { put: (text: string, small: string, wx: number, wz: number, px: number, color: string, turn?: number, face?: string) => boolean; taken: [number, number, number, number][] } {
  const taken: [number, number, number, number][] = [];
  const put = (text: string, small: string, wx: number, wz: number, px: number, color: string, turn = 0, face = '700'): boolean => {
    const [u, v] = [(wx - x) * scale + wide / 2, (wz - z) * scale + high / 2];
    c.font = `${face} ${px}px ${face === '400' ? "'Dela Gothic One'" : "'Schibsted Grotesk Variable'"}, 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Noto Sans JP', sans-serif`;
    const long = Math.max(c.measureText(text).width, small ? c.measureText(small).width * 0.82 : 0) + 10, tall = px * (small ? 2.1 : 1.25);
    // The room that a turned name takes up.
    const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
    const [hw, hh] = [(cos * long + sin * tall) / 2, (sin * long + cos * tall) / 2];
    if (u + hw < 0 || v + hh < 0 || u - hw > wide || v - hh > high) return false;
    if (taken.some(([a, b, d, e]) => u - hw < d && u + hw > a && v - hh < e && v + hh > b)) return false;
    taken.push([u - hw, v - hh, u + hw, v + hh]);
    c.save();
    c.translate(u, v);
    c.rotate(turn);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = px * 0.3;
    c.strokeStyle = '#08090bd9';
    c.fillStyle = color;
    const y = small ? -px * 0.42 : 0;
    c.strokeText(text, 0, y);
    c.fillText(text, 0, y);
    if (small) {
      c.font = c.font.replace(`${px}px`, `${px * 0.82}px`);
      c.strokeText(small, 0, px * 0.6);
      c.fillText(small, 0, px * 0.6);
    }
    c.restore();
    return true;
  };
  return { put, taken };
}
/** What is solid in a place by the sea, as shapes to fill: what is large from everywhere, and what is small only from close by. */
const drawn = new Map<Region, { from: number; color: string; path: Path2D }[]>();
function outlines(r: Region): { from: number; color: string; path: Path2D }[] {
  let list = drawn.get(r);
  if (!list) {
    const by = new Map<string, { from: number; color: string; path: Path2D; top: number }>();
    for (const b of regionOf(r).solids) {
      const wide = Math.min(b.x1 - b.x0, b.z1 - b.z0), from = wide > 9 ? 0 : wide > 2 ? 0.2 : 1, top = Math.round(Math.max(0, b.y1) / 12) * 12, key = `${from} ${top}`;
      let one = by.get(key);
      if (!one) by.set(key, (one = { from, top, color: roof(8 + top * 1.5), path: new Path2D() }));
      if (b.plan) { b.plan.forEach((_, k) => { if (k % 2 === 0) one.path[k ? 'lineTo' : 'moveTo'](b.plan![k], b.plan![k + 1]); }); one.path.closePath(); }
      else one.path.rect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
    }
    drawn.set(r, (list = [...by.values()].toSorted((a, b) => a.top - b.top)));
  }
  return list;
}
/** What the map draws of a plan. */
function sketch({ ground, houses, open, props, spans }: Mile): Pick<Sketch, 'ground' | 'houses' | 'open' | 'trees'> {
  return {
    // Of the roads only bridges, which are boxes over the water.
    ground: ground.filter((g) => !g.hidden && g.y1 > -0.2 && (g.skin === 'leaf' || g.skin === 'paving' || (g.skin === 'road' && !g.plan && spans.length > 0 && g.y0 > -0.6 && (g.x1 - g.x0 < 130 || g.z1 - g.z0 < 130)))), open,
    houses: houses.map((h) => ({ ...h, things: [] })),
    trees: props.filter((p) => p.file === 'tree').map((p) => [p.at[0], p.at[2]] as const),
  };
}
const spotOn = (way: 'ns' | 'ew', at: number, along: number): [x: number, z: number] => (way === 'ns' ? [at, along] : [along, at]);
/** The water of a river as a shape to fill. */
const shapes = new Map<River, Path2D>();
function banksOf(r: River): Path2D {
  let p = shapes.get(r);
  if (!p) {
    shapes.set(r, (p = new Path2D()));
    const o = outline(r);
    for (let k = 0; k < o.length; k += 2) p.lineTo(o[k], o[k + 1]);
    p.closePath();
  }
  return p;
}
/** The shops that one sees from the street. */
const atStreet = (plan: Mile): Shop[] => [...shopsOf(plan).values()].flatMap((list) => list.filter((s) => s.floor === 0));
/** PARKING as Parking, for the map's lists. */
const title = (s: string): string => s.toLowerCase().replace(/(^|[ &])\w/g, (c) => c.toUpperCase());
