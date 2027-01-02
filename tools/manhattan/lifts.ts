/**
 * Finds a place at the street and one on the roof for an elevator in each famous house and in the tallest house of every stretch of 260 meters,
 * and writes them to src/content/island/lifts.ts. Run it again after `pack.ts`. Half a minute: node tools/manhattan/lifts.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { islandFrom, islandTile, islandTiles, islandTilesAll, type IslandAbout, type IslandHouse, type IslandLists } from '../../src/content/island/index.ts';
import { islandTilesWithCars } from '../../src/content/island/cars.ts';
import type { Front, Lift } from '../../src/content/entrances.ts';
import { ISLAND_LIFTS } from '../../src/content/island/lifts.ts';
import { opened } from '../../src/landmarks/pack.ts';
import { Space } from '../../src/sim/solid.ts';

const raw = readFileSync('public/manhattan/island.ktx2');
const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
islandFrom(about, lists as IslandLists);
// Those of the last run are in nobody's way.
(ISLAND_LIFTS as Lift[]).length = 0;

/** The famous ones, with what the button says, about how high one comes out, and how far from the middle. */
const FAMOUS = new Map<number, [name: string, y?: number, within?: number]>([
  [1015862, ['86th Floor', 320]], [1036156, ['Terrace', 200]], [1088469, ['Roof', 417, 10]], [1016278, ['Roof']], [1085630, ['Roof']], [1001018, ['Terrace', 225]], [1087167, ['Terrace', 190]], [1088817, ['Roof', 425.5]], [1076262, ['Top of the Rock']],
]);
/** All slope at the top. */
const STEEP = new Set([1036474]);
const APART = 260, LOW = 55, [R, H] = [0.35, 1.75], [WIDE, HIGH, DEEP] = [1.2, 2.3, 1.7], OUT = 1.15, STANDS = 0.95;
/** Two whose walls stand elsewhere than the city's outline says: middle and half a side. */
const SQUARE = new Map([[1088469, [-0.3, 1.6, 32.6]], [1088817, [0, 0, 14.3]]]);
const DEG = 180 / Math.PI;
const space = new Space([], [], [], islandTilesWithCars), bare = new Space([], [], [], islandTiles);
const at = (x: number, z: number): void => { space.move(x, z); bare.move(x, z); };
const free = (x: number, y: number, z: number): boolean => { const f = space.floor(x, y + 0.4, z, R); return Math.abs(f - y) < 0.08 && space.fits(x, f + 0.01, z, R, H); };
type Place = Pick<Front, 'x' | 'y' | 'z' | 'turn'>;

/** On a wall at the street: near the middle of a long one, where the sidewalk before it is clear. */
function street(h: IslandHouse): Place | null {
  let best: Place | null = null, least = Infinity;
  const own = SQUARE.get(h.id);
  const square = own && [{ looks: [0, 0, 0, 0], at: [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [own[0] + a * own[2], own[1] + b * own[2]]) }];
  for (const t of h.tiers) {
    if (t.y0 > 1) continue;
    for (const ring of square ?? t.rings) for (let i = 0, n = ring.looks.length; i < n; i++) {
      if (ring.looks[i] !== 0) continue;
      const k = (i + 1) % n, [ax, az, bx, bz] = [ring.at[i * 2], ring.at[i * 2 + 1], ring.at[k * 2], ring.at[k * 2 + 1]], long = Math.hypot(bx - ax, bz - az);
      if (long < 3) continue;
      const [ux, uz] = [(bx - ax) / long, (bz - az) / long];
      for (let a = 1.5; a <= long - 1.5; a += 0.5) for (const side of [1, -1]) {
        const [x, z] = [h.x + ax + ux * a, h.z + az + uz * a], [nx, nz] = [uz * side, -ux * side];
        // A few steps beside the middle, where the main door is.
        const worth = Math.abs(Math.abs(a - long / 2) - Math.min(5, long / 4)) - Math.min(long, 60) * 0.5;
        if (worth >= least) continue;
        const wall = bare.ray(x + nx * 1.2, 1.2, z + nz * 1.2, -nx, 0, -nz, 3), low = bare.ray(x + nx * 1.2, 0.5, z + nz * 1.2, -nx, 0, -nz, 3);
        if (!wall || !low || Math.abs(wall.t - 1.2) > 0.08 || Math.abs(low.t - wall.t) > 0.03) continue;
        const ends = [-0.8, 0.8].map((o) => bare.ray(x + nx * 1.2 + ux * o, 2.5, z + nz * 1.2 + uz * o, -nx, 0, -nz, 3));
        if (ends.some((e) => !e || Math.abs(e.t - wall.t) > 0.03)) continue;
        // It stands before the wall, since pillars and shop windows are drawn in front of what is solid.
        const room = (o: number, b = 0): boolean => free(x + nx * o + ux * b, y, z + nz * o + uz * b), y = space.floor(x + nx * (STANDS + OUT), 0.45, z + nz * (STANDS + OUT), R);
        if (![STANDS + 0.5, STANDS + OUT, STANDS + 1.7].every((o) => room(o)) || ![-0.85, 0.85].every((b) => room(0.5, b) && room(STANDS + 0.2, b))) continue;
        [best, least] = [{ x: x + nx * STANDS, y, z: z + nz * STANDS, turn: Math.atan2(nx, nz) * DEG }, worth];
      }
    }
  }
  return best;
}

/** In the open on the highest roof with room, looking at the nearest edge. */
function roof(h: IslandHouse, want?: number, within = Infinity): Place | null {
  const r = Math.min(within, Math.max(...h.tiers.flatMap((t) => t.rings.flatMap((g) => g.at.map(Math.abs)))));
  let best: Place | null = null, most = -Infinity;
  const step = r > 40 ? 2 : 1.25, spots: [x: number, y: number, z: number][] = [];
  for (let x = h.x - r; x <= h.x + r; x += step) for (let z = h.z - r; z <= h.z + r; z += step) {
    const y = bare.floor(x, want === undefined ? 600 : want + 1.5, z, 0.3);
    if (!(y > 20) || h.roofs.some((o) => Math.hypot(x - h.x - o.x, z - h.z - o.z) < Math.hypot(o.w, o.d) / 2 + DEEP + 0.5)) continue;
    // Not where a slope is drawn over what is solid.
    if (!h.tiers.some((t) => t.up > 0.1 && Math.abs(t.y1 - y) < 0.3)) spots.push([x, y, z]);
  }
  for (const [x, y, z] of spots.toSorted((a, b) => b[1] - a[1])) {
    if (y < most - 1) break;
    for (let turn = 0; turn < 360; turn += 30) {
      const q = turn + 29, [nx, nz] = [Math.sin(q / DEG), Math.cos(q / DEG)], flat = (out: number, side: number): boolean => {
        const [a, b] = [x + nx * out + nz * side, z + nz * out - nx * side];
        return Math.abs(bare.floor(a, y + 0.6, b, 0.05) - y) < 0.12 && bare.fits(a, y + 0.15, b, 0.05, 3);
      };
      if (![[-DEEP, -1], [-DEEP, 1], [-DEEP / 2, -1], [-DEEP / 2, 0], [-DEEP / 2, 1], [0, 0], [0, -1], [0, 1], [OUT, 0], [OUT, 0.6], [OUT, -0.6], [2.2, 0], [3, 0]].every(([o, s]) => flat(o, s))) continue;
      // How far it is from the doors to the edge, and whether the view beyond it is free.
      let edge = 3;
      while (edge < 30 && flat(edge, 0)) edge += 0.5;
      const view = bare.ray(x + nx * OUT, y + 1.6, z + nz * OUT, nx, 0, nz, 150);
      if (view && view.t < 10) continue;
      const worth = y - edge * 0.12 + (view ? Math.min(view.t, 150) / 150 - 1 : 0.3);
      if (worth > most) [best, most] = [{ x, y, z, turn: q }, worth];
    }
  }
  return best;
}

const houses = islandTilesAll().flatMap(([i, j]) => islandTile(i, j)!.houses.map((h) => ({ id: h.id, x: h.x, z: h.z, top: h.top, i, j })));
houses.sort((a, b) => Number(FAMOUS.has(b.id)) - Number(FAMOUS.has(a.id)) || b.top - a.top);
const lines: string[] = [], picked: typeof houses = [];
for (const h of houses) if (FAMOUS.has(h.id) || (h.top >= LOW && !STEEP.has(h.id) && picked.every((o) => Math.hypot(o.x - h.x, o.z - h.z) >= APART))) picked.push(h);
// Neighbors after each other, so that the tiles around stay unpacked.
for (const { id, x, z, i, j } of picked.toSorted((a, b) => a.j - b.j || a.i - b.i)) {
  const known = FAMOUS.get(id), h = islandTile(i, j)!.houses.find((o) => o.id === id)!;
  at(x, z);
  const low = street(h), high = low && roof(h, known?.[1], known?.[2]);
  if (!low || !high || high.y < 30) { if (known) console.log(`no room in ${id}: ${low ? 'roof' : 'street'}`); continue; }
  const said = (p: Place): string => `${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}, ${p.turn.toFixed(1)}`;
  lines.push(`  [${id}, '${known?.[0] ?? 'Roof'}', ${said(low)}, ${said(high)}],`);
}
writeFileSync('src/content/island/lifts.ts', `/** Elevators from the street to a roof, as tools/manhattan/lifts.ts found room for them: the city's number of the house, the floor it goes to, and for both ends x, y, z and the way it looks. */
import { shaftsOf, type Front, type Lift } from '../entrances.ts';
import { TILE, X0, Z0 } from './form.ts';

type Row = readonly [house: number, floor: string, x0: number, y0: number, z0: number, turn0: number, x1: number, y1: number, z1: number, turn1: number];
const ROWS: readonly Row[] = [
${lines.join('\n')}
];
const front = (x: number, y: number, z: number, turn: number, more: Partial<Front>): Front => ({ x, y, z, turn, wide: ${WIDE}, high: ${HIGH}, metal: 0xb8bcc0, light: 0xffd9a0, paint: 0x35604e, ...more });
export const ISLAND_LIFTS: readonly Lift[] = ROWS.map(([house, floor, a, b, c, d, e, f, g, h]) => ({
  id: \`island-\${house}\`, stops: [{ name: 'Street', fronts: [front(a, b, c, d, { house: ${STANDS + 0.05} })] }, { name: floor, fronts: [front(e, f, g, h, { house: ${DEEP} })] }],
}));
/** The shafts on one tile. */
export const shaftsOn = (i: number, j: number): ReturnType<typeof shaftsOf> => shaftsOf(ISLAND_LIFTS.map((l) => ({ ...l, stops: l.stops.filter(({ fronts: [{ x, z }] }) => Math.floor((x - X0) / TILE) === i && Math.floor((z - Z0) / TILE) === j) })));
`);
console.log(`${lines.length} elevators`);
