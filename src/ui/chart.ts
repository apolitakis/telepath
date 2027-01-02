import { AREAS } from '../content/areas.ts';
import { LOT, ROAD } from '../content/district.ts';
import { address, districtAt, DISTRICTS, frontsOf, HALF, INNER, LANDMARKS, mile, onSide, openName, shopsOf, streetAt, streetName, THEMES, towerName, TRADES, type Group, type House, type Name, type Open, type Shop } from '../content/mile/index.ts';
import type { Box } from '../sim/types.ts';

/**
 * Draws the city as a map, from the same plan that the streets are built from, so that it can't be wrong. The page in the game, the small map
 * on the screen and the map that stands alone all use it. Tiles are drawn once for each scale and kept.
 */
export type Here = 'crossing' | 'plaza';
/** Groups of shops, what the map calls them, and their colors. */
export const KINDS: Record<Group, { name: string; color: string }> = {
  food: { name: 'Food and Coffee', color: '#ff9a3c' }, drinks: { name: 'Bars', color: '#ff4f6d' }, night: { name: 'Nightlife', color: '#c46bff' }, shops: { name: 'Shops', color: '#35c8ff' },
  style: { name: 'Fashion', color: '#ff7fd0' }, daily: { name: 'Daily Needs', color: '#57e08a' }, care: { name: 'Health and Beauty', color: '#9fe8e0' }, business: { name: 'Services', color: '#ffe14a' },
};
export const GROUP_IDS = Object.keys(KINDS) as Group[];
/** What the map can point at. */
export interface Found { name: Name; what: string; where: Name; district: Name; x: number; z: number; shop?: Shop; house?: House; roof?: number; /** Which way to stand to have it in front of you, in degrees. */ facing?: number; /** The marker of a time trial, and how high it stands. */ pin?: Pin }
/** The marker of a time trial: a stopwatch in its color. */
export interface Pin { x: number; y: number; z: number; /** The way to its first gate, in radians. */ yaw: number; color: string; name: string; line: string; /** The best time, for the card. */ best: string }

const SIDE = 256;
/** Pixels a meter at which tiles are kept. */
const SCALES = [0.0625, 0.125, 0.25, 0.5, 1, 2, 4, 8, 16];
const INK = { void: '#08090b', road: '#1a1c21', line: '#3a3d45', walk: '#2a2d33', lot: '#22252b', park: '#17352a', tree: '#2f6b4c', square: '#33363d', parking: '#1e2025', edge: '#0a0b0d' };
/** How bright a roof is, by its height in meters. Towers stand out from their houses. */
function roof(y: number): string {
  const t = Math.min(1, Math.sqrt(Math.max(0, y) / 300));
  const [r, g, b] = [52 + 150 * t, 56 + 152 * t, 66 + 158 * t];
  return `rgb(${r.toFixed(0)},${g.toFixed(0)},${b.toFixed(0)})`;
}
const CELL = 128;
type Cell = { houses: House[]; shops: Shop[]; open: Open[]; trees: [number, number][] };

export class Chart {
  readonly here: Here;
  /** Which shops are colored. */
  shown = new Set<Group>(GROUP_IDS);
  /** How far the map goes from the middle. */
  readonly half: number;
  private readonly tiles = new Map<string, HTMLCanvasElement>();
  private readonly cells = new Map<string, Cell>();
  private readonly boxes: Box[];

  constructor(here: Here) {
    this.here = here;
    this.half = here === 'crossing' ? HALF : 90;
    const all = AREAS[here === 'crossing' ? 1 : 0].boxes;
    this.boxes = all.filter((b) => !b.hidden && !b.soft && !b.clear && (b.y1 > -0.5 || here === 'plaza')).toSorted((a, b) => a.y1 - b.y1);
    if (here === 'plaza') return;
    const { houses, open, props } = mile();
    for (const house of houses) this.over(house.x0, house.z0, house.x1, house.z1, (c) => c.houses.push(house));
    for (const o of open) this.over(...o.at, (c) => c.open.push(o));
    for (const p of props) if (p.file === 'tree') this.over(p.at[0] - 3, p.at[2] - 3, p.at[0] + 3, p.at[2] + 3, (c) => c.trees.push([p.at[0], p.at[2]]));
    for (const list of shopsOf().values()) for (const s of list) this.over(s.x - 5, s.z - 5, s.x + 5, s.z + 5, (c) => c.shops.push(s));
  }

  private over(x0: number, z0: number, x1: number, z1: number, each: (c: Cell) => void): void {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const key = `${i} ${j}`;
      let c = this.cells.get(key);
      if (!c) this.cells.set(key, (c = { houses: [], shops: [], open: [], trees: [] }));
      each(c);
    }
  }
  private in(x0: number, z0: number, x1: number, z1: number): { houses: Set<House>; shops: Set<Shop>; open: Set<Open>; trees: [number, number][] } {
    const out = { houses: new Set<House>(), shops: new Set<Shop>(), open: new Set<Open>(), trees: [] as [number, number][] };
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const c = this.cells.get(`${i} ${j}`);
      if (!c) continue;
      for (const a of c.houses) out.houses.add(a);
      for (const a of c.shops) out.shops.add(a);
      for (const a of c.open) out.open.add(a);
      out.trees.push(...c.trees);
    }
    return out;
  }

  /** Forgets what was drawn, after other shops are shown. */
  clear(): void {
    this.tiles.clear();
  }

  /** Draws the ground around a place into a picture of `wide` by `high` pixels, turned so that `turn` radians is up. Returns whether all of it was there. */
  ground(c: CanvasRenderingContext2D, x: number, z: number, scale: number, turn: number, wide: number, high: number, most = 1e9): boolean {
    c.save();
    c.fillStyle = INK.void;
    c.fillRect(0, 0, wide, high);
    c.translate(wide / 2, high / 2);
    c.rotate(turn);
    const reach = (turn ? Math.hypot(wide, high) : 0) / 2;
    const [rx, rz] = [(reach || wide / 2) / scale, (reach || high / 2) / scale];
    const level = SCALES.find((s) => s >= scale * 0.75) ?? SCALES.at(-1)!;
    const meters = SIDE / level;
    let whole = true;
    const until = performance.now() + most;
    for (let i = Math.floor((x - rx) / meters); i <= Math.floor((x + rx) / meters); i++) for (let j = Math.floor((z - rz) / meters); j <= Math.floor((z + rz) / meters); j++) {
      if (Math.min(Math.abs(i), Math.abs(i + 1)) * meters > this.half + 30 || Math.min(Math.abs(j), Math.abs(j + 1)) * meters > this.half + 30) continue;
      const tile = this.tile(level, i, j, performance.now() < until);
      if (!tile) whole = false;
      // A hair larger than it is, or the seams show.
      else c.drawImage(tile, (i * meters - x) * scale - 0.3, (j * meters - z) * scale - 0.3, meters * scale + 0.6, meters * scale + 0.6);
    }
    c.restore();
    return whole;
  }

  private tile(level: number, i: number, j: number, may: boolean): HTMLCanvasElement | null {
    const key = `${level} ${i} ${j}`;
    let t = this.tiles.get(key);
    if (t || !may) return t ?? null;
    if (this.tiles.size > 700) this.tiles.delete(this.tiles.keys().next().value!);
    t = document.createElement('canvas');
    t.width = t.height = SIDE;
    const c = t.getContext('2d')!;
    const meters = SIDE / level;
    c.scale(level, level);
    c.translate(-i * meters, -j * meters);
    this.paint(c, level, i * meters, j * meters, (i + 1) * meters, (j + 1) * meters);
    this.tiles.set(key, t);
    return t;
  }

  private paint(c: CanvasRenderingContext2D, s: number, x0: number, z0: number, x1: number, z1: number): void {
    const rect = (a: number, b: number, d: number, e: number, color: string): void => { c.fillStyle = color; c.fillRect(a, b, d - a, e - b); };
    if (this.here === 'plaza') return this.raw(c, x0, z0, x1, z1);
    const out = HALF + 30;
    rect(Math.max(-out, x0), Math.max(-out, z0), Math.min(out, x1), Math.min(out, z1), INK.road);
    const { ground, ns, ew } = mile();
    const hit = (a: number, b: number, d: number, e: number): boolean => a < x1 && d > x0 && b < z1 && e > z0;
    for (const g of ground) if (g.skin !== 'road' && hit(g.x0, g.z0, g.x1, g.z1)) rect(g.x0, g.z0, g.x1, g.z1, g.skin === 'leaf' ? INK.park : INK.walk);
    const near = this.in(x0 - 12, z0 - 12, x1 + 12, z1 + 12);
    for (const { at: [a, b, d, e], kind } of near.open) if (kind !== 'park') rect(a + 0.3, b + 0.3, d - 0.3, e - 0.3, INK[kind]);
    // The line in the middle of a road.
    if (s >= 1) {
      c.fillStyle = INK.line;
      for (const { at, road } of ns) if (road > 4 && at + 1 > x0 && at - 1 < x1) for (let z = Math.floor(z0 / 8) * 8; z < z1; z += 8) if (Math.abs(z) < HALF && ew.every((o) => Math.abs(o.at - z - 2) > o.line)) c.fillRect(at - 0.12, z, 0.24, 4);
      for (const { at, road } of ew) if (road > 4 && at + 1 > z0 && at - 1 < z1) for (let x = Math.floor(x0 / 8) * 8; x < x1; x += 8) if (Math.abs(x) < HALF && ns.every((o) => Math.abs(o.at - x - 2) > o.line)) c.fillRect(x, at - 0.12, 4, 0.24);
    }
    // The crossing in the middle has been built by hand, so it is drawn from its boxes.
    if (hit(-LOT[0] - 6, -LOT[1] - 6, LOT[0] + 6, LOT[1] + 6)) this.raw(c, x0, z0, x1, z1);
    const houses = [...near.houses].toSorted((a, b) => a.top - b.top);
    const edge = Math.max(0.35, 0.8 / s);
    // A shadow to the south-east says how high something is.
    const shade = (a: number, b: number, d: number, e: number, h: number): void => {
      const o = Math.min(26, h * 0.085);
      c.fillStyle = '#0007';
      c.beginPath();
      for (const [x, z] of [[a, e], [a + o, e + o], [d + o, e + o], [d + o, b + o], [d, b], [a, b]]) c.lineTo(x, z);
      c.fill();
    };
    for (const h of houses) shade(h.x0, h.z0, h.x1, h.z1, h.top);
    for (const h of houses) {
      rect(h.x0, h.z0, h.x1, h.z1, INK.edge);
      rect(h.x0 + edge / 2, h.z0 + edge / 2, h.x1 - edge / 2, h.z1 - edge / 2, roof(h.top));
    }
    if (s >= 0.25) for (const k of near.shops) {
      if (k.floor > 0 || !this.shown.has(TRADES[k.trade].group)) continue;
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
    const towers = [...houses.flatMap((h) => h.tower ?? []), ...AREAS[1].towers.filter((t) => hit(t.x - t.w, t.z - t.d, t.x + t.w, t.z + t.d))].toSorted((a, b) => (a.y ?? 0) + a.h - (b.y ?? 0) - b.h);
    for (const t of towers) {
      const [a, b, d, e] = [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2];
      shade(a, b, d, e, t.h);
      rect(a, b, d, e, INK.edge);
      rect(a + edge / 2, b + edge / 2, d - edge / 2, e - edge / 2, roof((t.y ?? 0) + t.h));
      // A lighter rim on the side the light comes from.
      c.fillStyle = '#fff3';
      c.fillRect(a + edge / 2, b + edge / 2, t.w - edge, edge);
      c.fillRect(a + edge / 2, b + edge / 2, edge, t.d - edge);
    }
    if (s >= 0.5) for (const [x, z] of near.trees) if (x > x0 - 4 && x < x1 + 4 && z > z0 - 4 && z < z1 + 4) {
      c.fillStyle = INK.tree;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.arc(x, z, 2.1, 0, 7);
      c.fill();
      c.globalAlpha = 1;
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
    const taken: [number, number, number, number][] = [];
    const put = (text: string, small: string, wx: number, wz: number, px: number, color: string, turn = 0, face = '700'): boolean => {
      const [u, v] = [(wx - x) * scale + wide / 2, (wz - z) * scale + high / 2];
      c.font = `${face} ${px}px ${face === '400' ? "'Dela Gothic One'" : "'Schibsted Grotesk Variable'"}, 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Noto Sans JP', sans-serif`;
      const long = Math.max(c.measureText(text).width, small ? c.measureText(small).width * 0.82 : 0) + 10, tall = px * (small ? 2.1 : 1.25);
      const [hw, hh] = turn ? [tall / 2, long / 2] : [long / 2, tall / 2];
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
    const [rx, rz] = [wide / 2 / scale, high / 2 / scale];
    // No name lies over a marker, and one that has no room under its marker stands over it.
    for (const p of pins) {
      const [u, v] = [(p.x - x) * scale + wide / 2, (p.z - z) * scale + high / 2];
      taken.push([u - size * 0.7, v - size * 0.9, u + size * 0.7, v + size * 0.7]);
    }
    if (scale > 0.45) for (const p of pins) for (const by of [1.45, -1.7]) if (put(p.name, '', p.x, p.z + (size * by) / scale, size * 0.9, p.color, 0, '800')) break;
    if (scale < 1.3) for (const d of DISTRICTS) put(d.en, d.ja, d.x, d.z + (scale > 0.5 ? 0 : 0), size * 1.5, '#ffd21a', 0, '400');
    const { ns, ew } = mile();
    if (scale > 0.32) {
      // Once on each stretch that one sees at a time.
      const step = Math.max(200, 420 / scale);
      for (const [way, list] of [['ns', ns], ['ew', ew]] as const) for (const s of list) {
        if (s.road < 6 && scale < 0.8) continue;
        const { en, ja } = streetName(way, s);
        const [from, to] = way === 'ns' ? [z - rz, z + rz] : [x - rx, x + rx];
        for (let a = Math.ceil(from / step) * step + step * 0.31; a < to; a += step) if (Math.abs(a) < HALF) {
          const px = size * (s.road > 6 ? 0.86 : 0.76);
          if (way === 'ns') put(`${en}  ${ja}`, '', s.at, a, px, '#efece3', -Math.PI / 2, '600');
          else put(`${en}  ${ja}`, '', a, s.at, px, '#efece3', 0, '600');
        }
      }
    }
    if (scale > 1) for (const l of LANDMARKS) put(l.en, l.ja, l.x, l.z, size * 0.95, '#ffd21a');
    if (scale > 0.7) {
      const near = this.in(x - rx, z - rz, x + rx, z + rz);
      for (const o of near.open) if (o.kind !== 'parking' || scale > 2) {
        const n = openName(o.seed, o.kind, o.theme);
        put(n.en, n.ja, (o.at[0] + o.at[2]) / 2, (o.at[1] + o.at[3]) / 2, size * 0.82, o.kind === 'park' ? '#8fe0b0' : '#cfd3da');
      }
      if (scale > 1.6) for (const h of [...near.houses].toSorted((a, b) => (b.tower?.h ?? 0) - (a.tower?.h ?? 0))) if (h.tower) {
        const n = towerName(h.seed, h.quarter);
        put(n.en, n.ja, h.tower.x, h.tower.z, size * 0.8, '#f4f5f8', 0, '600');
      }
      if (scale > 4.5) for (const s of near.shops) if (s.floor === 0 && this.shown.has(TRADES[s.trade].group)) {
        const [u, v] = [Math.sin((s.turn * Math.PI) / 180), Math.cos((s.turn * Math.PI) / 180)];
        put(s.en, s.ja, s.x - u * 5, s.z - v * 5, size * 0.74, KINDS[TRADES[s.trade].group].color, 0, '600');
      }
    }
  }

  /** What is at a place, most exactly first: a shop, a landmark, a house, a park, or the street. */
  at(x: number, z: number, scale: number): Found | null {
    if (this.here === 'plaza' || Math.max(Math.abs(x), Math.abs(z)) > HALF) return null;
    const near = this.in(x - 8, z - 8, x + 8, z + 8);
    const district = districtAt(x, z);
    let best: Shop | null = null, far = Math.max(3.4, 7 / scale);
    for (const s of near.shops) if (s.floor === 0 && this.shown.has(TRADES[s.trade].group)) {
      const a = (s.turn * Math.PI) / 180;
      const [dx, dz] = [x - s.x + Math.sin(a) * 1.2, z - s.z + Math.cos(a) * 1.2];
      const d = Math.max(Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - s.wide / 2, 0) + Math.abs(dx * Math.sin(a) + dz * Math.cos(a));
      if (d < far) [best, far] = [s, d];
    }
    if (best) {
      const s = best, t = TRADES[s.trade];
      const house = [...near.houses].find((h) => h.seed === s.house);
      const [ox, oz] = onSide([s.x, s.z, s.turn, 0], 0, 2.2);
      return { name: s, what: `${title(t.en)}  ${t.ja}`, where: house ? address(house, s.side, s.along) : streetName('ew', streetAt(x, z).street), district, x: ox, z: oz, shop: s, house, facing: s.turn };
    }
    if (Math.abs(x) < INNER && Math.abs(z) < INNER) {
      const l = LANDMARKS.toSorted((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      if (Math.hypot(l.x - x, l.z - z) < 16) return { name: l, what: l.kind, where: streetName('ns', streetAt(0, 0).street), district, x: Math.sign(l.x) * 10, z: Math.sign(l.z) * 20 };
    }
    for (const h of near.houses) if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) {
      const side = h.sides.indexOf('street');
      const f = frontsOf(h)[Math.max(0, side)];
      const [ox, oz] = onSide(f, f[3] / 2, 1.6);
      const t = h.tower;
      const high = Math.round(t ? (t.y ?? 0) + t.h : h.top);
      const n = towerName(h.seed, h.quarter);
      return { name: t ? n : address(h, Math.max(0, side), f[3] / 2), what: `${Math.round(high / 3.3)} floors, ${high} m`, where: t ? address(h, Math.max(0, side), f[3] / 2) : n, district, x: ox, z: oz, house: h, roof: high, facing: f[2] };
    }
    for (const { at: [a, b, d, e], kind, seed, theme } of near.open) if (x > a && x < d && z > b && z < e) return { name: openName(seed, kind, theme), what: kind === 'parking' ? 'Parking' : THEMES[theme].what, where: this.street(x, z), district, x: (a + d) / 2, z: (b + e) / 2 };
    const name = this.street(x, z);
    return { name, what: 'Street', where: district, district, x, z };
  }

  /** The name of the street around here. */
  street(x: number, z: number): Name {
    const { way, street } = streetAt(x, z);
    return streetName(way, street);
  }
}
/** PARKING as Parking, for the map's lists. */
const title = (s: string): string => s.toLowerCase().replace(/(^|[ &])\w/g, (c) => c.toUpperCase());
