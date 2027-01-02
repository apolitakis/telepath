import type { Box } from '../../shape.ts';
import type { Name } from '../../mile/names.ts';
import type { Flood, Rect } from '../../mile/plan.ts';
import { dice } from '../../mile/tower.ts';
import { CITY_HALF, TILE } from '../districts.ts';
import { ASPHALT, BUSY, CARPARKS, CAUSEWAY, causeway, field, GATE, gateX, GRASS, hall, ISLAND, markings } from './airport.ts';
import { docks, LANES, WALLS, YARD } from './docks.ts';
import { Kit } from './kit.ts';
import { barge, houseboat, HUB, lighthouse, LIGHTS, SEA, seaGate, wheelFeet, windmill, type Light, airliner } from './models.ts';
import { bridgeFloods, spansOver } from './spans.ts';
import { RIVERS, course, walkOf } from '../rivers.ts';
import { avenues } from '../streets.ts';

/** What stands along the sea and in the rivers, piece by piece. docs/WORLD.md, Water, says what it is for. */
export interface Region {
  id: string;
  /** Where all of it is, and where the sun and the lamps of it still show. */
  at: Rect;
  build: (m: Kit) => void;
  /** Lines painted on the ground. They are drawn over it. */
  flat?: boolean;
}
export interface Place extends Name { x: number; z: number; what: string }

/** The five lighthouses, each of another kind: where the sea opens, and where ships have to turn. */
export const BEACONS: readonly (Name & { x: number; z: number; kind: Light; /** Seconds for one turn of its lamp. */ turn: number })[] = [
  { en: 'South Point Light', ja: '南岬灯台', x: 150, z: 5150, kind: 'banded', turn: 11 },
  { en: 'Heron Rock Light', ja: '鷺岩灯台', x: -4560, z: -4620, kind: 'stone', turn: 15 },
  { en: 'North Gate Light', ja: '北門灯台', x: 4330, z: -4560, kind: 'frame', turn: 9 },
  { en: 'Swallow Light', ja: '燕灯台', x: -1960, z: 4680, kind: 'old', turn: 13 },
  { en: 'East Breaker Light', ja: '東波灯台', x: 4650, z: 3050, kind: 'banded', turn: 10 },
];
/** The red and green lamps on the ends of the wall before the docks. */
const ENDS = [[5060, 1690], [5060, 1930]] as const;
export const WHEEL_AT = { x: 2050, y: 62, z: 4230 } as const;
export const GATE_AT = { x: -4330, z: 1005 } as const;
export const MILLS: readonly (readonly [x: number, z: number])[] = Array.from({ length: 10 }, (_, k) => [k % 2 ? 5480 : 5260, -3300 + Math.floor(k / 2) * 470 + (k % 2) * 200] as const);

/** Boats tied to the quays: people live on them along the Sumi River and the Cotton Canal, and barges lie in the Iron River. */
function moored(m: Kit, id: string, seed: number): void {
  const river = RIVERS.find((r) => r.id === id)!, line = course(river), rnd = dice(seed);
  let gone = 40;
  line.forEach((s, k) => {
    gone -= 15;
    const edge = Math.max(Math.abs(s.x), Math.abs(s.z)) > CITY_HALF - 40, iron = id === 'iron';
    // Not under a bridge, and not where a street ends at the water.
    const along = Math.abs(s.dz) > Math.abs(s.dx), street = Math.min(...avenues()[along ? 1 : 0].map((a) => Math.abs(a.at - (along ? s.z : s.x))));
    if (gone > 0 || edge || street < 42 || (id === 'sumi' && s.z > 2750)) return;
    const side = rnd() < 0.5 ? -1 : 1, off = s.half - (iron ? 6.2 : 3.1), turn = (Math.atan2(-s.dx, -s.dz) * 180) / Math.PI;
    m.at(s.x - s.dz * side * off, SEA, s.z + s.dx * side * off, turn, () => (iron ? barge(m, k) : houseboat(m, k + seed)));
    gone = iron ? 90 + rnd() * 160 : rnd() < 0.62 ? 15 : 60 + rnd() * 130;
  });
}

const all: Region[] = [
  ...BEACONS.map((b, k): Region => ({ id: `light ${k}`, at: [b.x - 45, b.z - 45, b.x + 45, b.z + 45], build: (m) => void m.at(b.x, 0, b.z, 0, () => lighthouse(m, b.kind, k * 31 + 5)) })),
  { id: 'hall', at: [ISLAND[0], 3000, ISLAND[2], 3260], build: hall },
  { id: 'field', at: ISLAND, build: field },
  // Seen from afar the ground isn't built yet, and this lies there instead. It is a little lower than the real one.
  { id: 'sheet', at: ISLAND, build: (m) => {
    const lay = ([x0, z0, x1, z1]: Rect, y: number): unknown => m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
    for (const r of [ISLAND, YARD]) for (let x = r[0]; x < r[2]; x += TILE) for (let z = r[1]; z < r[3]; z += TILE) { m.use('concrete', 0x5c5c57); lay([x, z, x + TILE, z + TILE], -0.4); }
    m.use('paint', 0x232425);
    for (const r of [...ASPHALT, ...LANES, ...CARPARKS]) lay(r, -0.3);
    m.use('rock', 0x2a3018);
    for (const r of GRASS) lay(r, -0.3);
  } },
  { id: 'markings', at: ISLAND, build: markings, flat: true },
  { id: 'causeway', at: CAUSEWAY, build: causeway },
  // Planes that stay at their gates for the night.
  { id: 'parked', at: [ISLAND[0], 3200, ISLAND[2], 3260], build: (m) => { for (let n = 0; n < GATE.many; n++) if (!BUSY.includes(n as never) && n % 5 !== 1) { m.at(gateX(n), 0, GATE.z, 0, () => airliner(m)); m.solid(gateX(n) - 2, 1.4, GATE.z - 19, gateX(n) + 2, 6, GATE.z + 19).solid(gateX(n) - 17, 2.4, GATE.z - 3, gateX(n) + 17, 4, GATE.z + 6); } } },
  { id: 'docks', at: [YARD[0], YARD[1], 5090, YARD[3]], build: docks },
  { id: 'wheel', at: [1980, 4190, 2120, 4290], build: (m) => void m.at(WHEEL_AT.x, 0, WHEEL_AT.z, 0, () => wheelFeet(m, WHEEL_AT.y)) },
  { id: 'gate', at: [-4350, 985, -4310, 1025], build: (m) => void m.at(GATE_AT.x, 0, GATE_AT.z, 0, () => seaGate(m)) },
  { id: 'mills', at: [5240, -3320, 5500, -1200], build: (m) => { for (const [x, z] of MILLS) m.at(x, 0, z, 0, () => windmill(m)); } },
  { id: 'ends', at: [5040, 1670, 5080, 1950], build: (m) => { for (const [x, z] of ENDS) m.at(x, 0, z, 0, () => lighthouse(m, 'harbor', z)); } },
  ...RIVERS.filter((r) => r.id !== 'brook').map((r): Region => ({ id: `boats ${r.id}`, at: reachOf(r.id), build: (m) => moored(m, r.id, r.points.length * 7 + walkOf(r)) })),
  ...RIVERS.filter((r) => r.id === 'sumi' || r.id === 'iron').map((r): Region => ({ id: `spans ${r.id}`, at: reachOf(r.id), build: (m) => spansOver(m, r) })),
];
function reachOf(id: string): Rect {
  const line = course(RIVERS.find((r) => r.id === id)!), [xs, zs] = [line.map((s) => s.x), line.map((s) => s.z)];
  return [Math.min(...xs) - 60, Math.max(-CITY_HALF, Math.min(...zs)), Math.max(...xs) + 60, Math.min(CITY_HALF, Math.max(...zs))];
}
export const REGIONS: readonly Region[] = all;
const built = new Map<string, Kit>();
/** What a region is made of. Most take some milliseconds the first time. */
export function regionOf(r: Region): Kit {
  let m = built.get(r.id);
  if (!m) {
    m = new Kit();
    r.build(m);
    built.set(r.id, m);
  }
  return m;
}

const bucket = new Map<string, readonly Box[]>();
const sorted = new Map<string, Map<string, Box[]>>();
const cell = (v: number): number => Math.floor((v + CITY_HALF) / TILE);
/** What is solid along the shore on one tile of the map, or one beyond it. */
export function shoreSolids(i: number, j: number): readonly Box[] {
  const key = `${i} ${j}`, had = bucket.get(key);
  if (had) return had;
  const [x0, z0] = [i * TILE - CITY_HALF, j * TILE - CITY_HALF], out: Box[] = [];
  for (const r of all) {
    if (r.flat && r.id !== 'markings') continue;
    const [a, b, c, d] = r.at;
    // The row of lamps west of the runway reaches out of the island.
    if (a - (r.id === 'markings' ? 620 : 60) > x0 + TILE || c + 60 < x0 || b - 60 > z0 + TILE || d + 60 < z0) continue;
    let own = sorted.get(r.id);
    if (!own) {
      sorted.set(r.id, (own = new Map()));
      for (const s of regionOf(r).solids) for (let u = cell(s.x0); u <= cell(s.x1); u++) for (let v = cell(s.z0); v <= cell(s.z1); v++) { const k = `${u} ${v}`; (own.get(k) ?? own.set(k, []).get(k)!).push(s); }
    }
    out.push(...(own.get(key) ?? []));
  }
  bucket.set(key, out);
  return out;
}

/** Light that what stands in the water throws on itself: lamps at the feet of the gate, the wheel and the lighthouses, and along the large bridges. */
export const SHINES: readonly Flood[] = [
  ...[-7, 7].map((d): Flood => ({ x: GATE_AT.x, z: GATE_AT.z + d, color: 0xff8a48, power: 55, high: 5, reach: 34 })),
  ...BEACONS.map(({ x, z }): Flood => ({ x, z, color: 0xffd6a0, power: 90, high: 9, reach: 46 })),
  ...[-24, 24].map((d): Flood => ({ x: WHEEL_AT.x + d, z: WHEEL_AT.z, color: d < 0 ? 0xff5aa0 : 0x58b8ff, power: 110, high: 9, reach: 60 })),
  ...bridgeFloods(),
];
/** What the map names along the shore. */
export const SIGHTS: readonly Place[] = [
  ...BEACONS.map(({ en, ja, x, z, kind }) => ({ en, ja, x, z, what: `Lighthouse, ${LIGHTS[kind] + 4} m` })),
  { en: 'Battery Wheel', ja: '砲台大観覧車', x: WHEEL_AT.x, z: WHEEL_AT.z, what: 'Big Wheel, 117 m' },
  { en: 'Sea Gate', ja: '海門', x: GATE_AT.x, z: GATE_AT.z, what: 'Landmark, 24 m' },
  { en: 'Gale Rows', ja: '風車列', x: 5370, z: -2300, what: `Windmills, ${HUB + 50} m` },
  { en: 'Harbor Wall', ja: '防波堤', x: WALLS[1][0][0], z: 2250, what: 'Breakwater' },
];
export { Kit, STUFF, type Glow, type V3 } from './kit.ts';
export { ASPHALT, CARPARKS, GRASS, ISLAND, RADAR, RUNWAY, TAXI, MASTS as FIELD_MASTS } from './airport.ts';
export { CRANE_X, CRANES, LANES, MASTS as YARD_MASTS, YARD } from './docks.ts';
export { airliner, blades, buoy, containerShip, ferry, HUB, LIGHTS, SEA, trolley, tug, WHEEL, wheelCabin, wheelRim } from './models.ts';
export { BUOYS, planeAt, PLANES, shipAt, SHIPS, type Pose } from './traffic.ts';
