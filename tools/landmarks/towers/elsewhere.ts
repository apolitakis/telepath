import { CEILING, DOOR_HIGH, FLOOR, FRONT_DOOR, HALL, ROOM, SOUTH_WINDOW, WEST_WINDOW } from '../../../src/content/flat.ts';
import { dice, type Mason, type P2 } from '../mason.ts';
import { book, desk, frame, hall, kitchen, mug, nook, notes, plate, stack } from './flat.ts';

/**
 * The flat of the opening somewhere else, where nothing ever went off: the same rooms on a clear morning, with breakfast for two. The game has only
 * a picture of it, which the glass shows that hangs in the blown-up one. tools/landmarks/elsewhere.ts takes that.
 */
const Y = FLOOR, WALL = 0xd6c7a8, WOOD = 0x9a6a42;
/** The corner that is missing in the other one was mostly glass. */
const SOUTH_LARGE = [-3.7, 0.9, 0.35, 2.55] as const, WEST_LARGE = [-1, 3.3, 0.35, 2.55] as const;
const SUN = 0xffcf86;

export function build(m: Mason): void {
  m.pen.dirt = 0.06;
  const rnd = dice(1207);
  const [x0, z0, x1, z1] = ROOM, top = CEILING;
  const wall = (a: P2, b: P2, lo = Y, hi = top): void => void m.quad([a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]]);
  m.section('inside', 1e9, 0.15, () => {
    m.use('plaster', WALL, { dirt: 0.04 });
    // South, from the east end, and west: bits of wall between the windows.
    const pierced = (from: number, to: number, holes: readonly (readonly number[])[], at: (v: number) => P2): void => {
      let last = from;
      const step = Math.sign(to - from);
      for (const [a, b, lo, hi] of step < 0 ? holes.toReversed() : holes) {
        const [near, far] = step < 0 ? [b, a] : [a, b];
        wall(at(last), at(near)); wall(at(near), at(far), Y, Y + lo); wall(at(near), at(far), Y + hi, top);
        last = far;
      }
      wall(at(last), at(to));
    };
    pierced(x1, x0, [SOUTH_LARGE, SOUTH_WINDOW], (v) => [v, z1]);
    pierced(z1, -4.3, [WEST_WINDOW, WEST_LARGE], (v) => [x0, v]);
    const door = Y + DOOR_HIGH;
    wall([x1, z0], [x1, z1]); wall([HALL[2], z0], [x1, z0]); wall([HALL[0], z0], [HALL[2], z0], Y + 2.35);
    m.use('plaster', 0x8fa698, { dirt: 0.04 }); wall([-1.25, z0], [HALL[0], z0]);
    m.use('plaster', WALL, { dirt: 0.04 });
    wall([x0, -4.3], [-1.25, -4.3]); wall([-1.25, -4.3], [-1.25, z0]);
    wall([HALL[0], HALL[3]], [HALL[0], HALL[1]]); wall([HALL[2], HALL[1]], [HALL[2], HALL[3]]);
    wall([HALL[0], HALL[1]], [FRONT_DOOR[0], HALL[1]]); wall([FRONT_DOOR[0], HALL[1]], [FRONT_DOOR[1], HALL[1]], door); wall([FRONT_DOOR[1], HALL[1]], [HALL[2], HALL[1]]);
    m.use('veneer', 0x31444a, { dirt: 0.05 }).box(FRONT_DOOR[0], Y, -4.42, FRONT_DOOR[1], door, -4.37, 0.005);
    m.use('parquet', 0xb98d60, { dirt: 0.05 }).plate([[x0, -4.3], [-1.25, -4.3], [-1.25, z0], [HALL[0], z0], [HALL[0], -4.3], [HALL[2], -4.3], [HALL[2], z0], [x1, z0], [x1, z1], [x0, z1]], Y);
    m.use('plaster', 0xdcd6c8, { dirt: 0.03 }).plate([[x0, -4.3], [HALL[2], -4.3], [HALL[2], z0], [x1, z0], [x1, z1], [x0, z1]], top, [], false);
    for (const q of [SOUTH_LARGE, SOUTH_WINDOW]) frame(m, 0, q, 3.88);
    for (const q of [WEST_LARGE, WEST_WINDOW]) frame(m, 1, q, -4.38);
    // A clear sky with a low sun, and green up to the sill, where the other one has an avenue.
    const around = (lo: number, hi: number): void => void m.quad([14, Y + lo, 9], [-10, Y + lo, 9], [-10, Y + hi, 9], [14, Y + hi, 9]).quad([-9.5, Y + lo, 10], [-9.5, Y + lo, -12], [-9.5, Y + hi, -12], [-9.5, Y + hi, 10]);
    m.light(0x6fb4ff, 0.75, 4); around(3.2, 9);
    m.light(0xa9d4ff, 0.9, 4); around(1.7, 3.2);
    m.light(0xffe9c0, 1.1, 4); around(1.15, 1.7);
    m.light(0x5f9a58, 0.4, 2); around(-4, 1.15);
    // Trees, near and round.
    for (let i = 0; i < 34; i++) { const south = i % 2 === 0, a = -9 + (i / 34) * 20, r = 0.5 + rnd() * 0.9; m.light([0x3f8a3c, 0x6fae45, 0x2f7a4a][i % 3], 0.35 + rnd() * 0.25, 1.5).put(south ? a : -8.6 - rnd() * 0.5, Y + 0.4 + rnd() * 0.7, south ? 8.2 + rnd() * 0.5 : a, 0, () => m.lathe([[0.01, -r], [r * 0.8, -r * 0.5], [r, 0.1], [r * 0.7, r * 0.7], [0.01, r]], 0, 0, 0, 9)); }
    m.light(SUN, 30, 60).quad([-7.9, Y + 3.3, 7.9], [-8.4, Y + 3.3, 7.1], [-8.4, Y + 4.2, 7.1], [-7.9, Y + 4.2, 7.9]);
  });
  m.section('things', 1e9, 0.1, () => {
    kitchen(m, rnd, true);
    notes(m, rnd);
    desk(m, rnd, true);
    nook(m, rnd);
    hall(m, rnd);
    // The sofa on its feet, the rug flat, and the table where it all went off in the other one.
    m.put(0.1, Y, -1.2, 0, () => {
      m.use('cloth', 0xc07c2e, { dirt: 0.06 }).box(-0.92, 0.1, -0.8, 0.92, 0.42, 0, 0.06).box(-0.92, 0.3, -0.84, 0.92, 0.82, -0.6, 0.07);
      for (const x of [-1.04, 0.86]) m.box(x, 0.1, -0.82, x + 0.18, 0.6, 0.02, 0.06);
      for (const x of [-0.44, 0.44]) m.box(x - 0.42, 0.4, -0.6, x + 0.42, 0.54, 0.02, 0.06);
      m.use('cloth', 0x2f5f78).put(-0.6, 0.54, -0.42, 20, () => m.box(-0.2, 0, -0.07, 0.2, 0.38, 0.07, 0.06), -14);
    });
    m.use('carpet', 0x9c2f33, { dirt: 0.04 }).box(-1.3, Y, -0.7, 1.5, Y + 0.012, 1.1, 0.004);
    m.put(-2.1, Y, 2, 12, () => {
      m.use('veneer', WOOD, { dirt: 0.05 }).lathe([[0.005, 0.7], [0.62, 0.7], [0.64, 0.715], [0.62, 0.74], [0.005, 0.74]], 0, 0, 0, 40).lathe([[0.005, 0], [0.26, 0], [0.24, 0.03], [0.05, 0.07], [0.045, 0.7], [0.005, 0.7]], 0, 0, 0, 24);
      for (const [x, z, t] of [[-0.3, 0.12, 0], [0.32, -0.1, 180]] as const) {
        plate(m, x, 0.742, z, 0.13);
        m.use('paint', 0xe8b04a, { dirt: 0, rough: 0.5 }).lathe([[0.005, 0.02], [0.05, 0.016], [0.045, 0.024], [0.005, 0.034]], x, 0.742, z, 18);
        mug(m, x + 0.06, 0.742, z + 0.2, t ? 0xc9452e : 0x3f6f8f, 40 + t);
      }
      stack(m, -0.05, 0.742, -0.36, 3, rnd);
      m.use('paint', 0xe9e2d0, { dirt: 0 }).lathe([[0.005, 0], [0.05, 0], [0.065, 0.1], [0.035, 0.2], [0.04, 0.22], [0.005, 0.2]], 0.02, 0.742, 0.02, 20);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + 0.012 * i; m.use('painted', 0x3f7a3a).tube([[0.02, 0.94, 0.02], [0.02 + Math.sin(a) * r * 0.5, 1.06, 0.02 + Math.cos(a) * r * 0.5], [0.02 + Math.sin(a) * r, 1.16 + (i % 3) * 0.03, 0.02 + Math.cos(a) * r]], 0.003, 5); m.use('paint', [0xffc42e, 0xff8a3a, 0xfff0c0][i % 3], { dirt: 0 }).lathe([[0.004, 0], [0.032, 0.014], [0.03, 0.024], [0.004, 0.014]], 0.02 + Math.sin(a) * r, 1.16 + (i % 3) * 0.03, 0.02 + Math.cos(a) * r, 12); }
    });
    for (const [x, z, t] of [[-3.05, 2.25, 80], [-1.15, 1.75, -100]] as const) m.put(x, Y, z, t, () => {
      m.use('veneer', 0x7a4f30, { dirt: 0.05 }).box(-0.2, 0.42, -0.2, 0.2, 0.45, 0.2, 0.01);
      for (const [u, v] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) m.box(u - 0.016, 0, v - 0.016, u + 0.016, v < 0 ? 0.88 : 0.42, v + 0.016, 0.005);
      for (const y of [0.58, 0.7, 0.82]) m.box(-0.17, y, -0.18, 0.17, y + 0.04, -0.165, 0.004);
    });
    for (let i = 0; i < 14; i++) m.put(1.35 + i * 0.045, Y + 0.12, 3.62, 90, () => book(m, rnd), 0, 90);
    m.use('painted', 0xf0e6d0).lathe([[0.2, 0], [0.24, -0.16], [0.235, -0.16], [0.19, -0.005]], -2.1, Y + 2.2, 2, 30).use('painted', 0x181818).tube([[-2.1, Y + 2.2, 2], [-2.1, top, 2]], 0.006, 5);
  });
}
