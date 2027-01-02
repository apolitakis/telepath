import type { DistrictId } from '../city/districts.ts';
import type { Prop } from '../night.ts';
import type { Landed } from '../traffic.ts';
import type { House, Quarter, Rect } from './plan.ts';
import { dice } from './tower.ts';

/** What people keep on flat roofs, besides the machines that `furnish` puts there: half as wide and half as deep as the thing is, with room to walk around it. */
const SIZE = { pigeonloft: [1.15, 0.8], roofgarden: [1.35, 0.6], quiettent: [1.15, 1.1], laundry: [1.7, 0.5], coolingtower: [1.6, 1.3], mast: [0.8, 0.8], shrine: [0.6, 0.55], beertable: [0.95, 0.95], bench: [0.95, 0.35] } as const;
type OnRoof = keyof typeof SIZE;
export const ON_ROOFS = Object.keys(SIZE) as OnRoof[];
/** How often each stands there, and how many of ten roofs have any. */
const ROOFS: Record<DistrictId, { some: number; of: Partial<Record<OnRoof, number>> }> = {
  mid: { some: 4, of: { roofgarden: 2, laundry: 2, pigeonloft: 2, coolingtower: 2, mast: 1, beertable: 1 } },
  finance: { some: 5, of: { coolingtower: 5, mast: 3, shrine: 1, bench: 1 } },
  lofts: { some: 5, of: { roofgarden: 3, pigeonloft: 2, coolingtower: 2, beertable: 2, mast: 1 } },
  garden: { some: 5, of: { roofgarden: 4, pigeonloft: 3, laundry: 2, beertable: 2, bench: 1 } },
  shita: { some: 5, of: { laundry: 5, roofgarden: 3, pigeonloft: 1, shrine: 1 } },
  neon: { some: 5, of: { coolingtower: 4, mast: 3, laundry: 3, beertable: 1, shrine: 1, quiettent: 1 } },
  works: { some: 3, of: { coolingtower: 3, mast: 3, pigeonloft: 1 } },
  heights: { some: 5, of: { laundry: 4, mast: 2, roofgarden: 2, coolingtower: 1, quiettent: 1 } },
  park: { some: 2, of: { roofgarden: 1, bench: 1 } },
  airport: { some: 4, of: { coolingtower: 4, mast: 3 } },
  docks: { some: 3, of: { coolingtower: 2, mast: 2 } },
};
const LIKE: Record<Quarter, DistrictId> = { money: 'finance', homes: 'mid', old: 'neon', works: 'works' };

/** Things on the roofs of houses without a tower. They keep clear of what is there and of cars that have landed. */
export function onRoofs(houses: readonly House[], landed: readonly Landed[]): Prop[] {
  const out: Prop[] = [];
  const parked = new Map<string, Rect[]>();
  for (const { at: [x, , z] } of landed) {
    const key = `${Math.floor(x / 40)} ${Math.floor(z / 40)}`;
    parked.set(key, [...(parked.get(key) ?? []), [x - 3.6, z - 3.6, x + 3.6, z + 3.6]]);
  }
  for (const h of houses) {
    if (h.tower || h.ridge || h.things.length === 0) continue;
    const r = dice(h.seed * 53 + 31), { some, of } = ROOFS[h.district ?? LIKE[h.quarter]];
    if (r() * 10 > some) continue;
    const taken: Rect[] = h.things.map(({ x0, z0, x1, z1 }) => [x0 - 0.9, z0 - 0.9, x1 + 0.9, z1 + 0.9] as const);
    for (let i = Math.floor(h.x0 / 40); i <= Math.floor(h.x1 / 40); i++) for (let j = Math.floor(h.z0 / 40); j <= Math.floor(h.z1 / 40); j++) taken.push(...(parked.get(`${i} ${j}`) ?? []));
    const kinds = Object.entries(of) as [OnRoof, number][], whole = kinds.reduce((a, [, n]) => a + n, 0);
    const many = 1 + Math.floor(r() * Math.min(3, ((h.x1 - h.x0) * (h.z1 - h.z0)) / 110));
    for (let n = 0; n < many; n++) {
      let k = r() * whole;
      const [file] = kinds.find(([, often]) => (k -= often) < 0)!;
      for (let tries = 0; tries < 9; tries++) {
        const turn = Math.floor(r() * 4) * 90, [w, d] = SIZE[file], [a, b] = turn % 180 ? [d, w] : [w, d];
        const x = h.x0 + 0.9 + a + r() * (h.x1 - h.x0 - 1.8 - 2 * a), z = h.z0 + 0.9 + b + r() * (h.z1 - h.z0 - 1.8 - 2 * b);
        if (h.x1 - h.x0 < 1.8 + 2 * a || h.z1 - h.z0 < 1.8 + 2 * b || taken.some((t) => x - a < t[2] && x + a > t[0] && z - b < t[3] && z + b > t[1])) continue;
        taken.push([x - a - 0.9, z - b - 0.9, x + a + 0.9, z + b + 0.9]);
        out.push({ file, at: [x, h.top, z], turn });
        break;
      }
    }
  }
  return out;
}
