import { Rng } from '../../sim/rng.ts';
import type { Paint, Shape } from './shape.ts';

const RIM: Paint = { mat: 'steel', color: 0x2f3133 };
const EARTH = [0x3a2d23, 0x4a3a2d, 0x2b211a] as const;

/** How far leaves reach from the stem, in meters, for a plant at its own size. */
const REACH = { bush: 0.36, stalk: 0.33 } as const;

/**
 * A bed somebody still waters: a rim, earth that heaps up around every stem, and plants that stand in it with room to
 * the edge. x and z are the planter's own corners, and `top` is its solid top.
 */
export function bed(s: Shape, x0: number, z0: number, x1: number, z1: number, top: number, seed: string, rim = 0.11): void {
  const r = new Rng(seed, 'looks');
  const wall = 0.07;
  const [ax, az, bx, bz] = [x0 + wall, z0 + wall, x1 - wall, z1 - wall];
  const [wide, long] = [bx - ax, bz - az];
  const plants: { x: number; z: number; size: number; kind: keyof typeof REACH; reach: number }[] = [];
  const most = Math.min(wide, long) / 2;
  const place = (kind: keyof typeof REACH, size: number, tries: number, apart: number): void => {
    for (let i = 0; i < tries; i++) {
      const big = Math.min(size * r.range(0.85, 1.15), (most - 0.01) / REACH[kind]);
      const reach = REACH[kind] * big;
      const [x, z] = [r.range(ax + reach, bx - reach), r.range(az + reach, bz - reach)];
      if (plants.every((p) => Math.hypot(p.x - x, p.z - z) > (p.reach + reach) * apart)) plants.push({ x, z, size: big, kind, reach });
    }
  };
  const room = Math.ceil(wide * long * 14);
  place('stalk', 1.05, room, 0.9);
  place('bush', 1.25, room * 4, 0.52);
  place('bush', 0.62, room * 5, 0.5);

  // Earth, a hand under the rim and higher where something grows.
  const earth = (x: number, z: number): number => {
    let y = 0.035 + 0.016 * Math.sin(x * 9.1 + z * 4.3) + 0.012 * Math.sin(x * 23.7 - z * 17.9) + 0.008 * Math.sin(x * 51 + z * 43);
    for (const p of plants) y = Math.max(y, 0.035 + 0.075 * p.size * Math.exp(-((x - p.x) ** 2 + (z - p.z) ** 2) / (0.022 * p.size)));
    return top + Math.max(0.006, y);
  };
  const [nu, nv] = [Math.ceil(wide / 0.07), Math.ceil(long / 0.07)];
  s.grid(nu, nv, (u, v) => {
    const [x, z] = [ax + u * wide, bz - v * long];
    return [x, earth(x, z), z];
  }, { mat: 'concrete', color: (u, v) => EARTH[Math.floor(Math.abs(Math.sin(u * 91 + v * 47)) * 2.99)], uv: (u, v) => [u * wide * 2.5, v * long * 2.5] });
  for (const [a, b, c, d] of [[x0, z0, x1, az], [x0, bz, x1, z1], [x0, az, ax, bz], [bx, az, x1, bz]]) s.box(a, top, b, c, top + rim, d, RIM, 0.012);
  // Stones that came with the earth.
  for (let i = 0; i < wide * long * 16; i++) {
    const [x, z, k] = [r.range(ax + 0.05, bx - 0.05), r.range(az + 0.05, bz - 0.05), r.range(0.008, 0.024)];
    s.ball([x, earth(x, z), z], k, { mat: 'concrete', color: r.next() < 0.3 ? 0x77736a : 0x4a453e }, 5);
  }
  for (const p of plants) s.put([p.x, earth(p.x, p.z) - 0.02, p.z], [0, r.range(0, 360), 0], p.size, () => s.thing(p.kind));
}
