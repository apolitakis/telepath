import { atan2, length, length3 } from '../sim/math.ts';
import { HANG, type Gate, type Trial } from '../sim/race.ts';
import type { Space } from '../sim/solid.ts';
import { mile, type Street } from './mile/index.ts';

/**
 * The time trials of the Crossing and the streets around it. A course names streets and roofs, not coordinates: "the
 * corner nearest to here, 20 m up". Each is looked up in the plan of the city, so a course moves along when the city
 * changes. tests/trials.test.ts flies all of them and says which one no longer works.
 */

/** A place in the air, or on something, from a rough idea of it. */
interface Spot { x: number; y: number; z: number; r?: number; land?: boolean }
type Ask = (at: City) => Spot;
interface City { ns: (x: number) => Street; ew: (z: number) => Street; roof: (x: number, z: number) => number; flat: (x: number, z: number, from: number) => Spot; side: (x: number, z: number) => Spot }

/** Over the corner nearest to a place. */
const corner = (x: number, z: number, y: number, r = 6): Ask => (c) => ({ x: c.ns(x).at, y, z: c.ew(z).at, r });
/** In the street that runs north and south nearest to `x`, and the one that runs east and west nearest to `z`. */
const ns = (x: number, z: number, y: number, r = 6): Ask => (c) => ({ x: c.ns(x).at, y, z, r });
const ew = (x: number, z: number, y: number, r = 6): Ask => (c) => ({ x, y, z: c.ew(z).at, r });
/** So far over whatever is highest there. */
const over = (x: number, z: number, up: number, r = 6): Ask => (c) => ({ x, y: c.roof(x, z) + up, z, r });
const sky = (x: number, y: number, z: number, r = 6): Ask => () => ({ x, y, z, r });
/** On an open piece of the roof nearest to there that is at least so high, to land on. */
const pad = (x: number, z: number, from: number, r = 3.4): Ask => (c) => ({ ...c.flat(x, z, from), r, land: true });
/** A marker: on the sidewalk near there, or on a roof. */
const walk = (x: number, z: number): Ask => (c) => c.side(x, z);
const top = (x: number, z: number, from: number): Ask => (c) => c.flat(x, z, from);

/** One that runs away from you along the way. */
interface Runaway { speed: number; ahead: number; r: number }
export interface Course { id: string; name: string; line: string; color: number; start: Ask; gates: readonly (Ask | Runaway)[]; /** A round along which they run. */ way?: readonly Ask[]; /** In seconds. Platinum wants upgraded flight. */ platinum: number; gold: number; silver: number; limit: number }

export const COURSES: readonly Course[] = [
  {
    id: 'loop', name: 'Crossing Loop', line: 'Once around the block', color: 0x35c8ff, platinum: 19, gold: 28, silver: 34, limit: 45,
    start: walk(10, 15),
    // First over the footbridge.
    gates: [ns(0, 46, 18, 6), corner(0, 130, 18, 7), ew(62, 130, 20, 7), corner(130, 130, 22, 7), ns(130, 50, 20, 7), ns(130, -60, 22, 7), corner(130, -130, 26, 7), ew(65, -130, 26, 7), corner(0, -130, 24, 7), ns(0, -78, 20, 7), ns(0, -28, 16, 7), ns(0, 18, 14, 7)],
  },
  {
    id: 'street', name: 'Street Level', line: 'Low and narrow, through the back streets', color: 0xff8a1f, platinum: 29, gold: 34, silver: 41, limit: 54,
    start: walk(-118, 20),
    // Under the railway, whose legs leave six meters.
    gates: [ns(-130, -30, 3.3, 3), ns(-130, -90, 3.3, 3), corner(-130, -130, 4, 4), ew(-182, -130, 5, 4.5), corner(-234, -130, 6, 4.5), ns(-234, -180, 5, 4), corner(-234, -229, 6, 4.5), ew(-290, -229, 5, 4), corner(-344, -229, 6, 4.5), ns(-344, -175, 5, 4), corner(-344, -130, 6, 4.5), ns(-344, -60, 5, 4), corner(-344, 0, 6, 4.5), ew(-290, 0, 5, 4), corner(-234, 0, 6, 4.5), ew(-180, 0, 5, 4.5), corner(-130, 0, 3.3, 3)],
  },
  {
    id: 'skyline', name: 'Skyline', line: 'From roof to roof over the Crossing', color: 0xff4fc4, platinum: 25, gold: 35, silver: 43, limit: 57,
    start: top(20.75, -35.6, 100),
    gates: [over(55.5, -39.5, 8), over(98, -19.5, 9), over(96, 19.5, 9), over(21.6, 90, 9), over(-21.6, 92, 9), over(-98, 19.5, 9), over(-98, -19.5, 9), over(-95, -87, 9), over(-58, -96, 9), over(-21.6, -90, 9), over(21.6, -92, 13), over(20.75, -39.5, 8)],
  },
  {
    id: 'fall', name: 'Free Fall', line: 'Down the tallest tower and out over the avenue', color: 0xff3b30, platinum: 11, gold: 16, silver: 20, limit: 26,
    start: top(-29, -22, 260),
    gates: [sky(0, 255, -14, 7), sky(0, 205, -4, 7), sky(0, 150, 4, 7), sky(0, 95, 14, 7), sky(0, 48, 30, 7), ns(0, 62, 16, 6), ns(0, 110, 17, 6), corner(0, 130, 19, 6), ns(0, 190, 14, 6), corner(0, 244, 20, 6)],
  },
  {
    id: 'climb', name: 'Corkscrew', line: 'Around and around to the top of the city', color: 0x4dff9a, platinum: 22, gold: 32, silver: 38, limit: 51,
    start: walk(-11, 40),
    // Around the tower at the Crossing: along the avenue, behind it, between it and its neighbor, over the street.
    gates: [...Array.from({ length: 16 }, (_, i) => sky([1, -27, -59, -29][i % 4], 30 + i * 15.5, [-22, -50, -22, 3][i % 4], 7)), over(-29, -22, 9, 7)],
  },
  {
    id: 'land', name: 'Touch and Go', line: 'Land on every roof', color: 0xffe14a, platinum: 35, gold: 42, silver: 51, limit: 68,
    start: walk(12, -118),
    gates: [pad(22, -114, 12), ns(0, -92, 27), pad(22, -68, 12), pad(-22, -66, 12), pad(-29, -43, 12), ns(0, -8, 24), pad(-27, 32, 7), pad(-22, 67, 12), pad(22, 66, 12), pad(20.75, -35.6, 100)],
  },
  {
    id: 'chase', name: 'Runaway', line: 'These gates do not wait for you', color: 0xa57bff, platinum: 12, gold: 29, silver: 35, limit: 46,
    start: walk(12, 120),
    // Up the avenue, around the blocks east of the Crossing and back, for as long as it takes.
    way: [ns(0, 70, 17), ns(0, 30, 22), ns(0, -60, 22), corner(0, -130, 24), ew(70, -130, 26), corner(130, -130, 26), ew(190, -130, 24), corner(242, -130, 24), ns(242, -60, 22), corner(242, 0, 20), ew(190, 0, 19), corner(130, 0, 19), ns(130, 70, 18), corner(130, 130, 18), ew(60, 130, 17), corner(0, 130, 16)],
    gates: [19, 21, 22, 24, 25, 26].map((speed, i) => ({ speed, ahead: i === 0 ? 12 : 42, r: 5 })),
  },
  {
    id: 'tour', name: 'Grand Tour', line: 'Every corner of the city in one flight', color: 0xb4afa2, platinum: 72, gold: 111, silver: 135, limit: 178,
    start: walk(-11, -152),
    gates: [ns(0, -190, 20, 7), corner(0, -229, 24, 7), ew(-120, -229, 26, 7), corner(-234, -229, 30, 7), ns(-234, -330, 40, 7), corner(-234, -417, 60, 7), ew(-340, -417, 100, 7), corner(-440, -417, 130, 7), corner(-440, -319, 110, 7), ns(-440, -220, 70, 7), corner(-440, -130, 36, 7), ns(-440, 0, 20, 7), corner(-440, 130, 18, 7), ns(-440, 250, 14, 7), corner(-440, 346, 14, 7), ew(-340, 346, 14, 7), corner(-234, 346, 20, 7), corner(-130, 346, 24, 7), ew(-60, 346, 22, 7), corner(0, 346, 22, 7), corner(130, 346, 24, 7), corner(242, 346, 28, 7), corner(354, 346, 44, 7), corner(449, 346, 70, 7), corner(449, 244, 110, 7), ns(449, 130, 80, 7), corner(449, 0, 44, 7), ew(354, 0, 34, 7), ew(242, 0, 24, 7), corner(130, 0, 20, 7), ew(60, 0, 15, 7), corner(0, 0, 15, 7)],
  },
];

/** Looks up every course in the city as it stands. `space` is that city, as the rules know it. */
export function trialsIn(space: Space): Trial[] {
  const near = (list: readonly Street[], at: number): Street => list.reduce((best, s) => (Math.abs(s.at - at) < Math.abs(best.at - at) ? s : best));
  const roof = (x: number, z: number): number => space.floor(x, 1e4, z, 0.3);
  /** Level, with nothing on it for some steps around, and only sky above. */
  const open = (x: number, z: number, r: number): number | null => {
    const y = roof(x, z);
    for (let i = 0; i < 8; i++) {
      const [u, v] = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]][i];
      if (Math.abs(roof(x + u * r, z + v * r) - y) > 0.05 || Math.abs(roof(x + u * r * 0.5, z + v * r * 0.5) - y) > 0.05) return null;
    }
    return space.fits(x, y + 0.1, z, r, HANG + 2.5) ? y : null;
  };
  /** The nearest open place around one, of those that `like` takes. */
  const search = (x: number, z: number, r: number, like: (y: number) => boolean): Spot => {
    for (const room of [r, r * 0.8, r * 0.6]) for (let out = 0; out < 24; out += 1) for (let i = 0; i < Math.max(1, out * 4); i++) {
      // In squares around it, from the inside out.
      const side = i % 4, k = Math.floor(i / 4) * 2 - out + 1;
      const [u, v] = out === 0 ? [0, 0] : side === 0 ? [k, -out] : side === 1 ? [out, k] : side === 2 ? [-k, out] : [-out, -k];
      const y = open(x + u, z + v, room);
      if (y !== null && like(y)) return { x: x + u, y, z: z + v };
    }
    throw new Error(`No open place around ${x}, ${z}`);
  };
  const city: City = {
    ns: (x) => near(mile().ns, x), ew: (z) => near(mile().ew, z), roof,
    flat: (x, z, from) => search(x, z, 3.2, (y) => y >= from),
    side: (x, z) => search(x, z, 2.2, (y) => y > -0.05 && y < 1),
  };
  /** Up a little or to the side until the middle of a gate is free. */
  const clear = (s: Spot): Spot => {
    if (s.land || !s.r) return s;
    const r = s.r * 0.75;
    for (const up of [0, 1, 2, 3, 5, 7]) for (const [u, v] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) if (space.fits(s.x + u, s.y + up - r, s.z + v, r, r * 2)) return { ...s, x: s.x + u, y: s.y + up, z: s.z + v };
    return s;
  };
  return COURSES.map(({ start: from, gates: asks, way: ways, ...course }): Trial => {
    const start = from(city);
    const spots = asks.map((ask): Spot => (typeof ask === 'function' ? clear(ask(city)) : { ...start, r: ask.r }));
    const round = ways && smooth(ways.map((ask) => ask(city)));
    const way = (a: Spot, b: Spot): [number, number, number] => {
      const l = Math.max(0.01, length3(b.x - a.x, b.y - a.y, b.z - a.z));
      return [(b.x - a.x) / l, (b.y - a.y) / l, (b.z - a.z) / l];
    };
    const gates = spots.map((s, i): Gate => {
      const [ax, ay, az] = way(i > 0 ? spots[i - 1] : start, s);
      const [bx, by, bz] = i + 1 === spots.length ? [ax, ay, az] : way(s, spots[i + 1]);
      let [dx, dy, dz] = [ax + bx, ay + by, az + bz];
      // Around a sharp corner it looks back the way you come.
      if (length3(dx, dy, dz) < 0.5) [dx, dy, dz] = [ax, ay, az];
      const l = Math.max(0.01, length3(dx, dy, dz));
      const gate: Gate = { x: s.x, y: s.y, z: s.z, r: s.r ?? 6, dx: dx / l, dy: dy / l, dz: dz / l };
      if (s.land) Object.assign(gate, { land: true, dx: 0, dy: 1, dz: 0 });
      const ask = asks[i];
      if (typeof ask !== 'function') gate.flees = { speed: ask.speed, ahead: ask.ahead };
      return gate;
    });
    const first = round?.[2] ?? spots[0];
    return { ...course, start: { x: start.x, y: start.y, z: start.z, yaw: length(first.x - start.x, first.z - start.z) > 1 ? atan2(-(first.x - start.x), -(first.z - start.z)) : 0 }, gates, ...(round ? { way: round } : {}) };
  });
}

/** Cuts the corners of a round, twice, so that whoever follows it can. */
function smooth(way: readonly Spot[]): Spot[] {
  let out = [...way];
  for (let n = 0; n < 2; n++) out = out.flatMap((a, i) => {
    const b = out[(i + 1) % out.length];
    const at = (k: number): Spot => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
    return [at(0.2), at(0.8)];
  });
  return out;
}
