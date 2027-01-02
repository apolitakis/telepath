import { LANDMARKS } from '../../src/landmarks/landmarks.ts';
import { HALF, mile, type Mile, type Rect } from '../../src/content/mile/index.ts';
import type { Landmark } from '../../src/landmarks/catalog.ts';
import { outer, TIDE } from '../../src/landmarks/outer.ts';
import { rect, type Mason } from './mason.ts';

/** The ground of the city between its houses: wet roads, walks with curbs, lines of paint, parks, and a lamp at every one of its places. */
export function streets(m: Mason, of: Landmark | null = null): void {
  hasLamp(m);
  if (!of) { square(m, mile(), LANDMARKS, [-HALF, -HALF, HALF, HALF], 30); return; }
  const { tiles, sea } = outer(of);
  for (const t of tiles) square(m, t.plan, [of], t.at, 0);
  m.grain = 20;
  for (const r of sea) m.use('asphalt', 0x10181c, { kind: 'water', dirt: 0 }).plate(rect(...r), TIDE);
}

function square(m: Mason, city: Mile, marks: readonly Landmark[], [X0, Z0, X1, Z1]: Rect, more: number): void {
  const road = -0.12;
  m.grain = 40;
  const lots = marks.filter((l) => l.at[0] > X0 && l.at[0] < X1 && l.at[1] > Z0 && l.at[1] < Z1).map((l) => [Math.max(X0, l.at[0] - l.half[0]), Math.max(Z0, l.at[1] - l.half[1]), Math.min(X1, l.at[0] + l.half[0]), Math.min(Z1, l.at[1] + l.half[1])] as const);
  const inLot = (x: number, z: number): boolean => lots.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
  m.use('asphalt', 0x34353a, { kind: 'wet', dirt: 0.4 }).plate(rect(X0 - more, Z0 - more, X1 + more, Z1 + more), road, more ? [] : lots.map((r) => rect(r[0] + 0.1, r[1] + 0.1, r[2] - 0.1, r[3] - 0.1)));
  m.grain = 1e9;
  for (const g of city.ground) {
    if (g.skin === 'road') continue;
    if (g.skin === 'trim') { m.use('granite', 0x6c6a66, { dirt: 0.6 }).box(g.x0, g.y0, g.z0, g.x1, g.y1, g.z1, 0.03, 'y'); continue; }
    if (g.skin === 'plaster') { m.use('rawConcrete', 0x6c6a66, { dirt: 0.8 }).box(g.x0, g.y0, g.z0, g.x1, g.y1, g.z1, 0, 'y'); continue; }
    if (g.skin === 'leaf' && inLot((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2)) continue;
    if (g.skin === 'leaf') { m.use('grass', 0x3c4a2a, { dirt: 0.2 }).box(g.x0, 0, g.z0, g.x1, 0.1, g.z1, 0.02, 'y'); continue; }
    // A landmark brings its own ground, so its block keeps only the walk around it.
    const l = marks.find(({ at, half }) => g.x0 < at[0] - half[0] + 1 && g.x1 > at[0] + half[0] - 1 && g.z0 < at[1] - half[1] + 1 && g.z1 > at[1] + half[1] - 1);
    m.use('paving', 0x77756f, { kind: 'wet', dirt: 0.5 });
    m.plate(rect(g.x0 + 0.3, g.z0 + 0.3, g.x1 - 0.3, g.z1 - 0.3), 0, l ? [rect(l.at[0] - l.half[0], l.at[1] - l.half[1], l.at[0] + l.half[0], l.at[1] + l.half[1])] : []);
    m.use('granite', 0x8a8882, { dirt: 0.6, rough: 2 });
    for (const [x0, z0, x1, z1] of [[g.x0, g.z0, g.x1, g.z0 + 0.3], [g.x0, g.z1 - 0.3, g.x1, g.z1], [g.x0, g.z0 + 0.3, g.x0 + 0.3, g.z1 - 0.3], [g.x1 - 0.3, g.z0 + 0.3, g.x1, g.z1 - 0.3]]) m.box(x0, road, z0, x1, 0.01, z1, 0.02, 'y');
  }
  // Lines down the middle of every street, and bars to cross them on.
  m.use('paint', 0xb9b6aa, { dirt: 0.8, rough: 1.4 });
  for (const [list, other, along] of [[city.ns, city.ew, 1], [city.ew, city.ns, 0]] as const) for (const s of list) {
    const cuts = other.map((o) => [o.at - o.line, o.at + o.line]).toSorted((a, b) => a[0] - b[0]);
    let from = along ? Z0 : X0;
    const end = along ? Z1 : X1;
    for (const [a, b] of [...cuts, [end, end]]) {
      if (a - from > 12) {
        for (let k = from + 5; k < a - 5; k += 5) {
          const q = s.road > 6 ? 0.08 : 0.06;
          if (along) m.quad([s.at - q, road + 0.006, k + 2.4], [s.at + q, road + 0.006, k + 2.4], [s.at + q, road + 0.006, k], [s.at - q, road + 0.006, k]);
          else m.quad([k, road + 0.006, s.at + q], [k + 2.4, road + 0.006, s.at + q], [k + 2.4, road + 0.006, s.at - q], [k, road + 0.006, s.at - q]);
        }
        if (s.road > 4) for (const end of [from + 0.6, a - 3.8]) for (let k = -s.road + 0.7; k < s.road - 0.5; k += 1) {
          if (along) m.quad([s.at + k, road + 0.006, end + 3.2], [s.at + k + 0.5, road + 0.006, end + 3.2], [s.at + k + 0.5, road + 0.006, end], [s.at + k, road + 0.006, end]);
          else m.quad([end, road + 0.006, s.at + k + 0.5], [end + 3.2, road + 0.006, s.at + k + 0.5], [end + 3.2, road + 0.006, s.at + k], [end, road + 0.006, s.at + k]);
        }
      }
      from = b;
    }
  }
  for (const { x, z, turn, color } of city.lamps) if (!inLot(x, z)) m.copy('lamp', x, 0, z, turn, color);
}

function hasLamp(m: Mason): void {
  m.part('lamp', 130, () => {
    m.use('painted', 0x1d1f22, { metal: 0.6, rough: 0.7, dirt: 0.5 });
    m.box(-0.16, 0, -0.16, 0.16, 0.7, 0.16, 0.03).tube([[0, 0.7, 0], [0, 6.6, 0], [0, 7.05, 0.5], [0, 7.05, 2.1]], 0.06, 10, 0.5);
    m.box(-0.4, 6.94, 1.72, 0.4, 7.1, 2.28, 0.04, 'y').tube([[0, 4.4, 0], [0, 4.55, -0.5]], 0.03, 6).box(-0.14, 4.4, -0.8, 0.14, 4.62, -0.45, 0.03, 'y');
    m.light(0xffffff, 14).quad([-0.36, 6.93, 1.8], [0.36, 6.93, 1.8], [0.36, 6.93, 2.18], [-0.36, 6.93, 2.18]);
    m.light(0xffdcae, 8).quad([-0.12, 4.39, -0.78], [0.12, 4.39, -0.78], [0.12, 4.39, -0.5], [-0.12, 4.39, -0.5]);
  }, () => {
    m.use('painted', 0x1d1f22, { dirt: 0.5 }).tube([[0, 0, 0], [0, 7, 0]], 0.07, 4, 0, false).box(-0.4, 6.94, 0, 0.4, 7.1, 2.28, 0);
    m.light(0xffffff, 14).quad([-0.36, 6.93, 1.8], [0.36, 6.93, 1.8], [0.36, 6.93, 2.18], [-0.36, 6.93, 2.18]);
  });
}
