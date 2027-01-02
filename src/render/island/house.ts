import type { IslandHouse, Tier } from '../../content/island/index.ts';
import type { P2, Thing } from '../../content/mile/tower.ts';
import { SHOPS, type Builder, type Other, type Style } from '../../lab/art/grow/city.ts';
import { kindOfManner, NEW_YORK } from '../../lab/art/grow/newyork/index.ts';
import type { About, Front } from '../../lab/art/grow/newyork/manner.ts';
import type { Skin } from '../../lab/art/grow/surfaces.ts';
import { isStone } from '../../lab/art/grow/newyork/pieces.ts';
import { LANDMARKS } from './landmarks/index.ts';
import { leaning } from './leaning.ts';
import { storefronts } from './shopfront.ts';
import { keyOf, storesOf } from './storeplan.ts';

/** How a house of the island is built: the style of its walls, how high its floors usually are, what its bare walls are made of, and its roof. */
interface Way { style: Style; bare: Skin; lid: number; cornice: boolean }
/** A house with a front of New York's own. */
export const aboutOf = (h: IslandHouse): About => ({ seed: lotOf(h), top: h.top, year: h.year, kind: h.kind, shops: h.fronts.length > 0 });
const own = (name: string, h: IslandHouse): Way => {
  const m = NEW_YORK[name], seed = lotOf(h);
  return { style: { make: 'brick', bay: m.size[0], floor: m.size[1], kind: kindOfManner(name), awake: m.awake, wall: m.walls?.(aboutOf(h), h.wall) ?? h.wall, post: [1, 0.1, 0.1], slab: [1, 0.1, 0.1], metal: m.paints[seed % m.paints.length], manner: { name, about: aboutOf(h) } }, bare: m.bare, lid: 0x45443f, cornice: true };
};
/** Which front a house wears: its year, what the city calls its class and its height decide. */
export const mannerOf = (h: IslandHouse): string => chosen(h);
export const wayOf = (h: IslandHouse): Way => own(mannerOf(h), h);
export const lotOf = (h: IslandHouse): number => h.id % 8191;
/** A wall without windows over a neighbor's roof. */
const BARE = [0x7a6a5e, 0x6b6660, 0x86705f, 0x7c5a4c];
/** Blank walls under this are left away: two roofs are never quite as high as each other. */
const LEAST = 0.4;
/** The sloped roofs of the parks. */
const SLATE = 0x4c584f;

export const pairs = (at: readonly number[]): P2[] => Array.from({ length: at.length / 2 }, (_, k): P2 => [at[k * 2], at[k * 2 + 1]]);

/** Whether a point lies in an outline made of parts without dents. */
function holds(t: Tier, x: number, z: number): boolean {
  return t.parts.some((q) => {
    for (let k = 0; k < q.length; k += 2) {
      const m = (k + 2) % q.length;
      if ((q[m] - q[k]) * (z - q[k + 1]) - (q[m + 1] - q[k + 1]) * (x - q[k]) < 0) return false;
    }
    return true;
  });
}

/** One wall of a house, and what it shows from where to where. */
export interface Side { ring: number; i: number; a: P2; b: P2; /** 0 a street, 1 a yard. */ toward: 0 | 1; /** From here down a neighbor covers it. */ from: number; y0: number; y1: number; /** The top of the wall is free, so a roof ends there. */ edge: boolean; joined: boolean }
/** All walls of a storey that anybody can see. */
export function sidesOf(h: IslandHouse, t: Tier): Side[] {
  const out: Side[] = [];
  const over = h.tiers.filter((o) => o !== t && o.y1 > t.y1 + 0.5 && o.y0 <= t.y1 + 0.6);
  t.rings.forEach(({ at, looks }, ring) => {
    const o = pairs(at);
    o.forEach((a, i) => {
      const b = o[(i + 1) % o.length], look = looks[i], joined = look > 0;
      const from = Math.max(t.y0, joined ? look : t.y0);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.05) return;
      // A little inside of the middle of the wall: if something higher stands there, this wall just goes on.
      const [x, z] = [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / l) * 0.35, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / l) * 0.35];
      const edge = !over.some((q) => holds(q, x, z));
      if (t.y1 - from < (joined ? LEAST : 0.05)) return;
      out.push({ ring, i, a, b, toward: look === 0 ? 0 : 1, from, y0: t.y0, y1: t.y1, edge, joined });
    });
  });
  return out;
}

/** How high one floor is: what the city counted, where that can be. */
export function floorOf(h: IslandHouse, style: Style): number {
  const own = h.floors > 0 ? h.top / h.floors : 0;
  return own > style.floor * 0.82 && own < style.floor * 1.35 ? own : style.floor;
}

function build(b: Builder, h: IslandHouse): void {
  const famous = LANDMARKS.get(h.id);
  if (famous) return famous.build(b, h);
  const seed = lotOf(h), way = wayOf(h), about = aboutOf(h), manner = way.style.manner ? NEW_YORK[way.style.manner.name] : null, style: Style = { ...way.style, floor: floorOf(h, way.style) };
  const bare = BARE[seed % BARE.length], stores = storesOf(h);
  let u = 0;
  for (const t of h.tiers) {
    const sides = sidesOf(h, t), rings = t.rings.map((r) => pairs(r.at));
    for (const { ring, i, a, b: c, toward, from, y1, edge, joined } of sides) {
      const o = rings[ring], street = toward === 0;
      if (joined) b.blank(a, c, from, y1, bare, 'oldbrick');
      else {
        // Shops, or a tall ground floor, where the house meets the street.
        const low = t.y0 < 1 && street, shop = stores.get(keyOf(h.tiers.indexOf(t), ring, i)), plain = shop ? undefined : manner?.foot, high = shop ? shop.high : plain ? plain.high(about) : SHOPS;
        const foot = shop ? t.y0 + high : low && y1 > high + 1.5 ? t.y0 + high : t.y0;
        const front = (y: number, to: number): Front => ({ a, b: c, y0: y, y1: to, floors: 1, bays: Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / style.bay)), seed: seed * 7 + i, paint: way.style.metal, skin: style.wall, street });
        if (shop) {
          storefronts(b, h, shop, t.y0, high, isStone(style.wall) ? 'concrete' : 'brick', style.wall);
          if (manner?.over) manner.over(b, front(t.y0, foot), about);
        } else if (foot > t.y0 && plain) plain.draw(b, front(t.y0, foot), { ...about, shops: false });
        else if (foot > t.y0) {
          u += b.face(o, o, i, t.y0, foot, { ...style, floor: foot, bay: style.bay * 1.15, street: true }, seed * 7 + 3, 1, u);
          if (b.far && way.style.kind !== 0) b.ledge(a, c, foot - 0.12, 0.34, 0.3);
        }
        // What is too low for windows over the shops is bare.
        if (y1 - foot > 1.5 || foot === t.y0) u += b.face(o, o, i, foot, y1, { ...style, street }, seed * 7, 1, u);
        else if (y1 - foot > 0.05) b.blank(a, c, foot, y1, style.wall, way.bare);
      }
      if (!edge || !b.near) continue;
      if (manner?.crown && (street || about.kind === 'Q')) manner.crown(b, { a, b: c, y0: y1, y1, floors: 1, bays: Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / style.bay)), seed: seed * 7 + i, paint: way.style.metal, skin: style.wall, street }, about);
      else if (way.cornice && street && Math.hypot(c[0] - a[0], c[1] - a[1]) > 2) b.crown(a, c, y1, way.style.metal);
      else parapet(b, a, c, y1);
    }
    if (t.lean === undefined || t.up <= 0) roof(b, t, t.up > 0 && h.kind === 'Q' ? SLATE : way.lid);
    else if (b.far) leaning(b, t, style.wall, way.bare, way.lid, Math.max(3.4, style.floor));
  }
  if (b.far) for (const t of h.tiers) if (t.y0 > 2.5 && hangs(h, t)) under(b, t, way.lid);
  b.things(roofed(h, seed));
}
/** Whether a part stands out over nothing. */
function hangs(h: IslandHouse, t: Tier): boolean {
  const on = h.tiers.filter((o) => o !== t && o.y0 < t.y0 - 0.1 && o.y1 + o.up > t.y0 - 0.6), at = t.rings[0].at, n = at.length / 2;
  return pairs(at).some(([x, z], i) => {
    const [x1, z1] = [at[((i + 1) % n) * 2], at[((i + 1) % n) * 2 + 1]], l = Math.hypot(x1 - x, z1 - z);
    return l > 1 && !on.some((o) => holds(o, (x + x1) / 2 + ((z1 - z) / l) * 0.5, (z + z1) / 2 - ((x1 - x) / l) * 0.5));
  });
}
/** Its underside. */
function under(b: Builder, t: Tier, tint: number): void {
  b.kit.use('concrete', tint);
  for (const q of t.parts) {
    const ids = pairs(q).map(([x, z]) => b.kit.vertex(x, t.y0, z, 0, -1, 0));
    for (let k = 2; k < ids.length; k++) b.kit.face(ids[0], ids[k - 1], ids[k]);
  }
}
function parapet(b: Builder, a: P2, c: P2, y: number): void {
  const many = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2));
  const wall = b.wall(a, c, y, y + 1, 1, many, { bay: 1, floor: 1, kind: 2, seed: 1, awake: 0, far: 1, wall: 0 }, 0);
  for (let k = 0; k < many; k++) b.cells.hang('parapet', wall, k, 0, [1, 1], 0x6a6862);
}
function roof(b: Builder, t: Tier, tint: number): void {
  if (!b.far) return;
  const { kit } = b;
  kit.use('concrete', tint);
  if (t.up > 0) {
    // A slope from every wall to the middle.
    const o = pairs(t.rings[0].at), n = o.length, mx = o.reduce((s, [x]) => s + x, 0) / n, mz = o.reduce((s, [, z]) => s + z, 0) / n;
    o.forEach(([x, z], i) => {
      const [x1, z1] = o[(i + 1) % n], l = Math.hypot(x1 - x, z1 - z) || 1, [nx, nz] = [-(z1 - z) / l, (x1 - x) / l];
      const out = Math.max(0.5, (x - mx) * nx + (z - mz) * nz), k = Math.hypot(out, t.up), [sx, sy, sz] = [(nx * t.up) / k, out / k, (nz * t.up) / k];
      kit.face(kit.vertex(x, t.y1, z, sx, sy, sz), kit.vertex(x1, t.y1, z1, sx, sy, sz), kit.vertex(mx, t.y1 + t.up, mz, sx, sy, sz));
    });
    return;
  }
  for (const q of t.parts) {
    const ids = pairs(q).map(([x, z]) => kit.vertex(x, t.y1, z, 0, 1, 0));
    // The parts run the other way round than walls do.
    for (let k = 2; k < ids.length; k++) kit.face(ids[0], ids[k], ids[k - 1]);
  }
}
/** Stair heads, tanks and machines as the scan has them, standing square to the house. */
function roofed(h: IslandHouse, seed: number): Thing[] {
  return h.roofs.map(({ kind, x, z, w, d, y, h: high }, i): Thing => ({ kind, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y, h: high, turn: 0, seed: seed * 13 + i }));
}

/** A house for the city's builder. */
export function otherOf(h: IslandHouse): Other {
  let r = 0;
  for (const t of h.tiers) for (const q of t.rings) for (let k = 0; k < q.at.length; k += 2) r = Math.max(r, Math.hypot(q.at[k], q.at[k + 1]));
  return { x: h.x, y: h.top / 2, z: h.z, r: Math.hypot(r, h.top / 2), make: (b) => b.at(h.x, h.z, 0, () => build(b, h)) };
}

/** Midtown's office blocks, where the granite of the 1980s went up. */
const midtown = (h: IslandHouse): boolean => h.z < -100 && h.z > -2300 && h.x > -900 && h.x < 900;

/** What a house from 1950 on wears: its use, height and year, and in what part of town it stands. */
function modern({ kind: c, year, top, make, x, z, id }: IslandHouse): string {
  const pick = id % 10, high = top >= 45, y = year || 1965;
  if (c === 'H') return y < 1990 ? 'hotel' : top > 60 ? (pick < 6 ? 'glasstower' : 'condo') : pick < 5 ? 'condo' : 'hotel';
  // Flats: white brick up to the towers, and after 1985 glass and grids.
  if (c === 'R' || c === 'D' || c === 'C' || c === 'S' || c === 'A' || c === 'B') {
    if (y >= 1995) return top > 150 && pick < 5 ? 'glasstower' : 'condo';
    if (y >= 1985) return high ? 'condo' : 'whitebrick';
    return top < 110 ? 'whitebrick' : pick < 5 ? 'condo' : 'seagram';
  }
  // Offices.
  if (c === 'O' || c === 'L' || c === 'F' || (high && c !== 'G' && c !== 'M' && c !== 'W')) {
    if (y >= 1993) return 'glasstower';
    if (y >= 1980) return midtown({ x, z } as IslandHouse) && pick < 5 ? 'postmodern' : pick < 8 ? 'glasstower' : 'strip';
    // Park Avenue from Grand Central up had the pale green slabs first.
    const park = x > 100 && x < 560 && z < -600 && z > -2100;
    if (y < 1968 && (park ? pick < 5 : pick < 1)) return 'lever';
    if (!high) return 'strip';
    return pick < 7 || make === 'black' ? 'seagram' : 'strip';
  }
  // Shops, schools, churches, garages and the rest.
  if (y >= 1995 && top > 18) return pick < 6 ? 'glasstower' : 'condo';
  if (make === 'shed' && y < 1975) return 'loft';
  return 'strip';
}

/** Around the bow tie of Times Square nothing may stand out from the walls, where the screens hang. */
const onSquare = (h: IslandHouse): boolean => h.x > -640 && h.x < -420 && h.z > -1200 && h.z < -680;

/** What kind of front a house wears. Nothing on the island borrows the other city's fronts. */
export function chosen(h: IslandHouse): string {
  const name = wanted(h);
  return name === 'condo' && onSquare(h) ? 'glasstower' : name;
}
function wanted(h: IslandHouse): string {
  const { kind: c, year, top, make } = h, old = year > 0 && year < 1940;
  // What stands in a park.
  if (c === 'Q' && top < 13) return 'pavilion';
  if (make === 'brown' || ((c === 'A' || c === 'B') && old && top < 24)) return 'brownstone';
  if ((c === 'C' || c === 'S') && old && top < 28) return 'tenement';
  if (make === 'estate') return 'project';
  // Hotels from between the wars.
  if (c === 'H' && year >= 1915 && year < 1950) return 'hotel';
  if (make === 'apartment' && year < 1950) return 'prewar';
  if ((c === 'D' || c === 'R') && old) return 'prewar';
  if (year >= 1950 || (year === 0 && (make === 'flats' || make === 'fine' || make === 'bands' || make === 'black' || make === 'heavy' || make === 'slabs'))) return modern(h);
  if (year >= 1940 && (c === 'D' || c === 'R' || c === 'H' || c === 'C')) return 'whitebrick';
  if (make === 'deco' || (c === 'O' && old && top > 45)) return 'limestone';
  // Iron where the data says so, and on the stone-pale store houses from before 1890, which were mostly painted iron.
  if (make === 'iron' || (make === 'stone' && year > 0 && year < 1890 && (c === 'L' || c === 'K' || c === 'O') && top > 12)) return 'castiron';
  if (make === 'mill' || make === 'shed' || ((c === 'L' || c === 'F' || c === 'O' || c === 'K') && top > 12)) return 'loft';
  // What is left: churches, schools, clubs and little houses of one and two floors.
  if (make === 'stone') return top > 22 ? 'limestone' : 'prewar';
  return top > 22 ? 'prewar' : 'tenement';
}
