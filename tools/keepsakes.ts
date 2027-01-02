/**
 * Finds the places where keepsakes are hidden, and writes src/content/keepsakes.json. What is already there stays as it
 * is for as long as nobody has built over it, since people have saved which ones they found. Run it again after the
 * city has changed a lot. It takes half a minute.
 *   node tools/keepsakes.ts          fills up what is missing and moves what is blocked
 *   node tools/keepsakes.ts fresh    looks for all of them again
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cityTiles, districtAt, districtsOn, landAt, rectOf, tileAt, TILES, wetAt, type DistrictId } from '../src/content/city/index.ts';
import { DISTRICT, DISTRICT_DOORS, DISTRICT_START } from '../src/content/district.ts';
import { avenues } from '../src/content/city/index.ts';
import { dice, farBoxes, lotAt, mile, type Street } from '../src/content/mile/index.ts';
import { STATS, type Stat } from '../src/sim/growth.ts';
import { Space } from '../src/sim/solid.ts';

type P3 = [x: number, y: number, z: number];
/** A rare one: where it waits, and for a kite its round, for a watch its other places. */
interface Rare { at: P3; on?: P3[] }
type File = Record<string, Partial<Record<Stat, { plain: number[]; rare: Rare[] }>>>;

const FILE = 'src/content/keepsakes.json';
const old: File = process.argv[2] !== 'fresh' && existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) as File : {};
const space = new Space(DISTRICT, DISTRICT_DOORS, farBoxes(), cityTiles);
const rnd = dice(20270102);
const between = (a: number, b: number): number => a + (b - a) * rnd();
const far2 = (a: P3, b: P3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** How many of each kind a part of the city has. Every part has one or two kinds it is known for. */
const WANTED: Record<string, { plain: Record<Stat, number>; rare: Record<Stat, number> }> = {};
const want = (part: string, all: number, known: Stat[], rare: number): void => {
  const share = (many: number, own: number): Record<Stat, number> => Object.fromEntries(STATS.map((s) => [s, Math.round(known.length === 0 ? many / 4 : known.includes(s) ? (many * own) / known.length : (many * (1 - own)) / (4 - known.length))])) as Record<Stat, number>;
  WANTED[part] = { plain: share(all, 0.58), rare: share(rare, 0.5) };
};
want('mile', 480, [], 24);
want('mid', 110, [], 8);
want('finance', 90, ['reach'], 6);
want('heights', 80, ['reach'], 6);
want('works', 90, ['force'], 6);
want('lofts', 90, ['force'], 6);
want('garden', 90, ['focus'], 6);
want('park', 36, ['focus'], 4);
want('neon', 80, ['tempo'], 6);
want('shita', 90, ['tempo'], 6);

/** How high each kind likes to be: near the ground, on what one can leap onto, and up where only flying gets you. */
const HIGH: Record<Stat, [low: number, middle: number]> = { focus: [0.6, 0.3], force: [0.4, 0.42], reach: [0.3, 0.32], tempo: [0.62, 0.28] };
const level = (y: number): number => (y < 5 ? 0 : y < 32 ? 1 : 2);

interface Spot { at: P3; floor: number; shut: number; roofed: boolean; edge: number; level: number }
/** What a place is like, or null where nothing can float. */
function look(x: number, top: number, z: number): Spot | null {
  const at: P3 = [x, top + 1, z];
  if (top < -0.5 || lotAt(x, z, 1) || !space.fits(x, top + 0.02, z, 0.75, 2.1)) return null;
  let [shut, edge, wide] = [0, 9, 0];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, [dx, dz] = [Math.cos(a), Math.sin(a)];
    const t = space.ray(x, top + 1.2, z, dx, 0, dz, 40)?.t ?? 40;
    if (t < 6.5) shut++;
    wide = Math.max(wide, t);
    for (const r of [1.2, 2.4, 4]) if (t > r && r < edge && space.floor(x + dx * r, top + 0.5, z + dz * r, 0.1) < top - 2.5) edge = r;
  }
  const over = space.ceiling(x, top + 1, z, 0.3);
  // There has to be a way in: up to the sky from here, or from somewhere one can see from here.
  let open = over === Infinity;
  for (let i = 0; i < 40 && !open; i++) {
    const a = rnd() * 6.283, up = between(-0.1, 0.5), l = Math.hypot(1, up), d = [Math.cos(a) / l, up / l, Math.sin(a) / l] as const;
    const t = (space.ray(x, top + 1.2, z, ...d, 40)?.t ?? 40) - 0.7;
    for (const k of [0.95, 0.6]) if (t > 2 && space.ceiling(x + d[0] * t * k, top + 1.2 + d[1] * t * k, z + d[2] * t * k, 0.6) === Infinity && space.fits(x + d[0] * t * k, top + 1.2 + d[1] * t * k - 0.9, z + d[2] * t * k, 0.45, 1.8)) open = true;
  }
  return open && wide > 3 ? { at, floor: top, shut, roofed: over < top + 9, edge, level: level(top) } : null;
}
/** Whether a place that was found before is still one. */
function holds([x, y, z]: P3): boolean {
  space.move(x, z);
  return !lotAt(x, z) && space.fits(x, y - 0.9, z, 0.5, 1.7) && space.floor(x, y, z, 0.4) > y - 1.6;
}
/** All floors over one point of the map. */
function floorsAt(x: number, z: number): { y: number; road: boolean }[] {
  return [...space.around(x - 0.05, z - 0.05, x + 0.05, z + 0.05, false)].map((b) => ({ y: b.y1, road: b.skin === 'road' }));
}

/** How much a kind likes a place. */
function likes(s: Stat, p: Spot): number {
  if (s === 'focus') return p.shut * 0.5 + (p.roofed ? 2.5 : 0);
  if (s === 'force') return (p.level > 0 ? 2 : 0) + (p.edge < 4 ? 1.5 : 0) + p.shut * 0.12;
  if (s === 'reach') return (p.edge <= 2.4 ? 4 : 0) + Math.min(3, p.floor / 45);
  return (p.shut >= 4 && p.shut <= 11 ? 3 : 0) + (p.roofed ? 1 : 0);
}

/** Where a part of the city has its land. */
const lands: Record<string, [number, number, number, number][]> = {};
for (let j = 0; j < TILES; j++) for (let i = 0; i < TILES; i++) {
  const land = landAt(i, j);
  // A river parts some tiles between two or three of them.
  if (land !== 'sea') for (const id of land === 'mile' ? [land] : districtsOn(i, j)) (lands[id] ??= []).push([...rectOf(i, j)] as [number, number, number, number]);
}
const parts = Object.keys(WANTED);

const all: { at: P3; stat: Stat }[] = [];
const out: File = {};
const pack = (at: P3): P3 => at.map((v) => Math.round(v * 10) / 10) as P3;
/** How far from others, and from others of its kind. */
const room = (at: P3, stat: Stat, near: number, same: number): boolean => all.every((o) => { const l = far2(o.at, at); return l > near && (o.stat !== stat || l > same); });

function spotsIn(part: string, many: number): Spot[] {
  const rects = lands[part as DistrictId], found: Spot[] = [];
  for (const [x0, z0, x1, z1] of rects) {
    const tries = Math.ceil(many / rects.length);
    for (let n = 0; n < tries; n++) {
      const [x, z] = [between(x0, x1), between(z0, z1)];
      if (part !== 'mile' && (districtAt(x, z) !== part || wetAt(x, z))) continue;
      space.move(x, z);
      const floors = floorsAt(x, z).filter((f) => !f.road);
      // Any of them, so that high places aren't rare.
      for (const { y } of floors.toSorted(() => rnd() - 0.5).slice(0, 2)) {
        const p = look(x, y, z);
        if (p) found.push(p);
      }
    }
  }
  return found;
}

/** A kite's round: around a block or four, over the street, where nothing stands in the way. */
function kite([x, y, z]: P3): P3[] | null {
  const city = tileAt(x, z), land = landAt(...city);
  const near = (list: readonly Street[], v: number): number => list.reduce((b, s, i) => (Math.abs(s.at - v) < Math.abs(list[b].at - v) ? i : b), 0);
  const [ns, ew] = land === 'mile' ? [mile().ns, mile().ew] : avenues();
  const [i, j] = [near(ns, x), near(ew, z)];
  for (const up of [0, 6, 14, 26, 45, 70]) for (const [di, dj] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const [a, b] = [ns[i + di], ew[j + dj]];
    if (!a || !b) continue;
    const h = Math.max(7, y * 0.4) + up, [x0, x1, z0, z1] = [ns[i].at, a.at, ew[j].at, b.at];
    const [cx, cz] = [Math.sign(x1 - x0) * 9, Math.sign(z1 - z0) * 9];
    const way: P3[] = [[x, y, z], [x0, h + 2, z0 + cz * 1.6], [x0, h, z1 - cz], [x0 + cx, h + 2, z1], [x1 - cx, h + 4, z1], [x1, h + 1, z1 - cz], [x1, h + 5, z0 + cz], [x1 - cx, h + 1, z0], [x0 + cx, h + 3, z0]];
    const free = way.every((p, k) => {
      const q = way[(k + 1) % way.length], l = far2(p, q);
      for (let t = k === 0 ? 3 : 0; t < l; t += 2) {
        const [px, py, pz] = [0, 1, 2].map((n) => p[n] + ((q[n] - p[n]) * t) / l);
        space.move(px, pz);
        if (!space.fits(px, py - 0.9, pz, k === 0 || k === way.length - 1 ? 0.5 : 1, 1.8)) return false;
      }
      return true;
    });
    if (free) return way.map(pack);
  }
  return null;
}
/** Where else a watch goes: a handful of places close by, each in sight of the last. */
function watch(from: P3): P3[] | null {
  space.move(from[0], from[2]);
  const on: P3[] = [from];
  for (let n = 0; n < 900 && on.length < 6; n++) {
    const last = on.at(-1)!, a = rnd() * 6.283, r = between(5, 13), [x, z] = [last[0] + Math.cos(a) * r, last[2] + Math.sin(a) * r];
    const floors = floorsAt(x, z).filter((f) => f.y > last[1] - 9 && f.y < last[1] + 5);
    if (!floors.length) continue;
    const p = look(x, floors[Math.floor(rnd() * floors.length)].y, z);
    if (!p || on.some((o) => far2(o, p.at) < 4.5) || far2(from, p.at) > 24 || !space.clear(last[0], last[1] + 0.8, last[2], p.at[0], p.at[1] + 0.8, p.at[2])) continue;
    on.push(p.at);
  }
  return on.length >= 4 ? on.slice(1).map(pack) : null;
}

/** The first glove, put there by hand: across the corner, where you look when the game begins. */
const FIRST: P3 = [12.5, 1, 8.2];
all.push({ at: FIRST, stat: 'force' });

let [kept, moved] = [0, 0];
const since = performance.now();
// First everything that stays, so that nothing new comes too close to it.
for (const part of parts) {
  out[part] = {};
  for (const s of STATS) {
    const was = old[part]?.[s], list = { plain: [] as number[], rare: [] as Rare[] };
    out[part][s] = list;
    for (let i = 0; i < (was?.plain.length ?? 0); i += 3) {
      const at = was!.plain.slice(i, i + 3) as P3, ok = holds(at);
      list.plain.push(...(ok ? at : [NaN, NaN, NaN]));
      if (ok) all.push({ at, stat: s });
      if (ok) kept++;
      else moved++;
    }
    for (const r of was?.rare ?? []) {
      const ok = holds(r.at);
      list.rare.push(ok ? r : { at: [NaN, NaN, NaN] });
      if (ok) all.push({ at: r.at, stat: s });
      if (ok) kept++;
      else moved++;
    }
  }
}
for (const part of parts) {
  const { plain, rare } = WANTED[part];
  const mine = part === 'mile';
  const missing = STATS.reduce((n, s) => n + Math.max(0, plain[s] - out[part][s]!.plain.length / 3) + out[part][s]!.plain.filter(Number.isNaN).length + Math.max(0, rare[s] - out[part][s]!.rare.length) + out[part][s]!.rare.filter((r) => Number.isNaN(r.at[0])).length, 0);
  if (missing === 0) continue;
  let pool = spotsIn(part, mine ? 16_000 : 11_000);
  // More of them where the game begins.
  if (mine) pool = [...pool, ...pool.filter((p) => Math.hypot(p.at[0], p.at[2]) < 330)];
  const [near, same] = mine ? [17, 40] : [34, 70];
  const start: P3 = [DISTRICT_START.x, 1, DISTRICT_START.z];
  const pick = (s: Stat, lv: number, more: (p: Spot) => boolean = () => true): Spot | null => {
    // The best of a few, so that no two look the same.
    for (let loose = 1; loose > 0.3; loose *= 0.8) {
      const list: Spot[] = [];
      for (let n = 0; n < 500 && list.length < 7; n++) {
        const p = pool[Math.floor(rnd() * pool.length)];
        if ((loose < 0.7 || p.level === lv) && room(p.at, s, near * loose, same * loose) && more(p)) list.push(p);
      }
      if (list.length) return list.toSorted((a, b) => likes(s, b) - likes(s, a))[0];
    }
    return null;
  };
  for (const s of STATS) {
    const list = out[part][s]!;
    while (list.rare.length < rare[s]) list.rare.push({ at: [NaN, NaN, NaN] });
    for (const r of list.rare) {
      if (!Number.isNaN(r.at[0])) continue;
      for (let n = 0; n < 60; n++) {
        const p = pick(s, s === 'focus' ? 0 : s === 'tempo' ? (n % 3 === 0 ? 1 : 0) : 1, (o) => (s === 'focus' ? o.shut >= (n > 20 ? 5 : 9) : s === 'force' ? o.shut < 9 : true));
        if (!p) continue;
        const on = s === 'reach' ? kite(p.at) : s === 'tempo' ? watch(p.at) : undefined;
        if (on === null) continue;
        Object.assign(r, { at: pack(p.at) }, on ? { on } : {});
        all.push({ at: p.at, stat: s });
        break;
      }
      if (Number.isNaN(r.at[0])) console.log(`No place for a rare ${s} in ${part}`);
    }
    list.rare = list.rare.filter((r) => !Number.isNaN(r.at[0]));
    while (list.plain.length < plain[s] * 3) list.plain.push(NaN);
    for (let i = 0; i < list.plain.length; i += 3) {
      if (!Number.isNaN(list.plain[i])) continue;
      const q = rnd(), [low, middle] = HIGH[s];
      // Eight of each are a short walk from where the game begins, and the first glove is right in front of you.
      const first = mine && i < 24;
      if (mine && i === 0 && s === 'force') {
        list.plain.splice(0, 3, ...FIRST);
        continue;
      }
      const p = (first ? pool.filter((o) => far2(o.at, start) < 75 + i * 5 && far2(o.at, start) > 9 && o.level === 0 && room(o.at, s, 11, 24)).toSorted((a, b) => likes(s, b) - likes(s, a))[0] : null) ?? pick(s, q < low ? 0 : q < low + middle ? 1 : 2);
      if (!p) throw new Error(`No room in ${part} for ${s}`);
      list.plain.splice(i, 3, ...pack(p.at));
      all.push({ at: p.at, stat: s });
    }
  }
  const spots = STATS.map((s) => `${s} ${out[part][s]!.plain.length / 3}+${out[part][s]!.rare.length}`);
  console.log(`${part.padEnd(8)} ${spots.join('  ')}   from ${pool.length} places, ${((performance.now() - since) / 1000).toFixed(0)} s`);
}
// The first thing anybody sees.
console.log('Nearest to the start', all.map((o) => ({ ...o, l: far2(o.at, [DISTRICT_START.x, 1, DISTRICT_START.z]) })).toSorted((a, b) => a.l - b.l).slice(0, 12).map((o) => `${o.stat} ${o.l.toFixed(0)} m at ${o.at.map((v) => v.toFixed(0)).join(' ')}`));
console.log('Under 5 m, up to 32 m, higher', STATS.map((s) => `${s} ${[0, 1, 2].map((k) => all.filter((o) => o.stat === s && level(o.at[1] - 1) === k).length).join(' ')}`).join(' | '));
writeFileSync(FILE, `{\n${parts.map((p) => `"${p}": {\n${STATS.map((s) => `"${s}": ${JSON.stringify(out[p][s])}`).join(',\n')}\n}`).join(',\n')}\n}\n`);
console.log(`${all.length} in all, ${kept} stayed, ${moved} moved`);
