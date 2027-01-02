import { LANDMARKS } from '../../src/landmarks/landmarks.ts';
import { HALF, mile } from '../../src/content/mile/index.ts';
import { rect, type Mason } from './mason.ts';

/** The ground of the city between its houses: wet roads, walks with curbs, lines of paint, parks, and a lamp at every one of its places. */
export function streets(m: Mason): void {
  const city = mile();
  const road = -0.12;
  m.grain = 40;
  const out = HALF + 30;
  m.use('asphalt', 0x34353a, { kind: 'wet', dirt: 0.4 }).plate(rect(-out, -out, out, out), road);
  m.grain = 1e9;
  for (const g of city.ground) {
    if (g.skin === 'road') continue;
    if (g.skin === 'leaf') { m.use('grass', 0x3c4a2a, { dirt: 0.2 }).box(g.x0, 0, g.z0, g.x1, 0.1, g.z1, 0.02, 'y'); continue; }
    // A landmark brings its own ground, so its block keeps only the walk around it.
    const l = LANDMARKS.find(({ at, half }) => g.x0 < at[0] - half[0] + 1 && g.x1 > at[0] + half[0] - 1 && g.z0 < at[1] - half[1] + 1 && g.z1 > at[1] + half[1] - 1);
    m.use('paving', 0x77756f, { kind: 'wet', dirt: 0.5 });
    m.plate(rect(g.x0 + 0.3, g.z0 + 0.3, g.x1 - 0.3, g.z1 - 0.3), 0, l ? [rect(l.at[0] - l.half[0], l.at[1] - l.half[1], l.at[0] + l.half[0], l.at[1] + l.half[1])] : []);
    m.use('granite', 0x8a8882, { dirt: 0.6, rough: 2 });
    for (const [x0, z0, x1, z1] of [[g.x0, g.z0, g.x1, g.z0 + 0.3], [g.x0, g.z1 - 0.3, g.x1, g.z1], [g.x0, g.z0 + 0.3, g.x0 + 0.3, g.z1 - 0.3], [g.x1 - 0.3, g.z0 + 0.3, g.x1, g.z1 - 0.3]]) m.box(x0, road, z0, x1, 0.01, z1, 0.02, 'y');
  }
  // Lines down the middle of every street, and bars to cross them on.
  m.use('paint', 0xb9b6aa, { dirt: 0.8, rough: 1.4 });
  for (const [list, other, along] of [[city.ns, city.ew, 1], [city.ew, city.ns, 0]] as const) for (const s of list) {
    const cuts = other.map((o) => [o.at - o.line, o.at + o.line]).toSorted((a, b) => a[0] - b[0]);
    let from = -HALF;
    for (const [a, b] of [...cuts, [HALF, HALF]]) {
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
  for (const { x, z, turn, color } of city.lamps) m.copy('lamp', x, 0, z, turn, color);
}
