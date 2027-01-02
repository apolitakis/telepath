import { ROAD } from '../district.ts';
import { box, type Box } from '../shape.ts';
import { newCars } from '../mile/cars.ts';
import { finish, type Flood, type Lamp, type Mile, type Open, type Rect } from '../mile/plan.ts';
import { landAt } from './districts.ts';
import { ASPHALT, CARPARKS, CRANE_X, CRANES, FIELD_MASTS, GRASS, ISLAND, LANES, RUNWAY, YARD_MASTS } from './shore/index.ts';
import { avenues, rectOf, seedOf } from './streets.ts';

/**
 * The plan of a tile of the airport or the docks. They have no streets of their own, so their ground is laid as it is drawn in shore/airport.ts
 * and shore/docks.ts, and what stands on it is built there as well.
 */
export function yard(i: number, j: number, id: 'airport' | 'docks', quay: (ground: Box[]) => void): Mile {
  const at = rectOf(i, j), [x0, z0, x1, z1] = at, [ns, ew] = avenues(), ground: Box[] = [], lamps: Lamp[] = [], open: Open[] = [], floods: Flood[] = [];
  const meet = (r: Rect): Rect | null => { const m: Rect = [Math.max(r[0], x0), Math.max(r[1], z0), Math.min(r[2], x1), Math.min(r[3], z1)]; return m[2] - m[0] > 0.05 && m[3] - m[1] > 0.05 ? m : null; };
  // Where the city goes on behind an avenue, this side of it has its half.
  const city = ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).map(([a, b]) => { const land = landAt(i + a, j + b); return land !== 'sea' && land !== id; });
  const line = { ns: [city[0] ? ns[i] : null, city[1] ? ns[i + 1] : null].filter((s) => s !== null), ew: [city[2] ? ew[j] : null, city[3] ? ew[j + 1] : null].filter((s) => s !== null) };
  const inner: Rect = [x0 + (city[0] ? ns[i].road : 0), z0 + (city[2] ? ew[j].road : 0), x1 - (city[1] ? ns[i + 1].road : 0), z1 - (city[3] ? ew[j + 1].road : 0)];
  if (city.some(Boolean)) ground.push(box(x0, -0.5, z0, x1, ROAD, z1, 'road'));
  // Asphalt and grass are cut out of the concrete, so nothing lies on top of anything else.
  let rest: Rect[] = [inner];
  const lay = (list: readonly Rect[], skin: Box['skin'], y: number): void => list.forEach((r) => {
    const own: Rect[] = [];
    rest = rest.flatMap((o) => {
      const m: Rect = [Math.max(r[0], o[0]), Math.max(r[1], o[1]), Math.min(r[2], o[2]), Math.min(r[3], o[3])];
      if (m[2] - m[0] < 0.02 || m[3] - m[1] < 0.02) return [o];
      own.push(m);
      return ([[o[0], o[1], o[2], m[1]], [o[0], m[3], o[2], o[3]], [o[0], m[1], m[0], m[3]], [m[2], m[1], o[2], m[3]]] as Rect[]).filter((q) => q[2] - q[0] > 0.02 && q[3] - q[1] > 0.02);
    });
    for (const m of own) ground.push(box(m[0], -0.5, m[1], m[2], y, m[3], skin));
  });
  lay(id === 'airport' ? ASPHALT : LANES, 'road', 0);
  if (id === 'airport') lay(GRASS, 'leaf', 0.04);
  for (const r of rest) ground.push(box(r[0], -0.5, r[1], r[2], 0, r[3], 'paving'));
  let seed = seedOf(i, j);
  const flood = (x: number, z: number, high: number, reach: number, power: number): void => { if (x >= x0 && x < x1 && z >= z0 && z < z1) floods.push({ x, z, high, reach, power, color: 0xffe2b8 }); };
  if (id === 'airport') {
    for (const r of CARPARKS) { const m = meet(r); if (m && m[2] - m[0] > 12 && m[3] - m[1] > 12) open.push({ at: m, kind: 'parking', seed: seed++, theme: 'court' }); }
    for (const [x, z] of FIELD_MASTS) flood(x, z, 27, 130, 1100);
    // The lamps along the runway.
    for (let x = RUNWAY.x0; x <= RUNWAY.x1; x += 60) for (const s of [-1, 1]) flood(x, RUNWAY.z + s * (RUNWAY.half + 1.5), 0.9, 12, 0.7);
    // The hall lights what lies in front of it.
    for (let x = ISLAND[0] + 460; x < -3200; x += 46) { flood(x, 3190, 9, 42, 75); flood(x, 3102, 9, 34, 60); }
    for (let x = ISLAND[0] + 420; x < -3160; x += 34) if (x >= x0 && x < x1 && z0 < 3084 && z1 > 3084) lamps.push({ x, z: 3084.5, turn: 0, color: 0xffd2a0 });
  } else {
    for (const { z } of CRANES) for (const x of [CRANE_X - 4, CRANE_X + 16]) flood(x, z, 26, 70, 1100);
    for (const [x, z] of YARD_MASTS) flood(x, z, 32, 140, 1500);
  }
  quay(ground);
  const blocks = id === 'docks' ? [inner] : [];
  return finish({ ns: line.ns, ew: line.ew, blocks, houses: [], open, lamps, props: [], cars: newCars(true), ground, floods });
}
