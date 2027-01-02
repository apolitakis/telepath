import { dice, plain } from '../kit.ts';
import { fin, lobbyOf } from './curtain.ts';
import type { Manner } from './manner.ts';
import { gridOf, levelOf, pane } from './tall.ts';
import { OWN } from './tools.ts';

// Curtain walls of the 1990s to the 2020s: floor to floor glass in units, with fine fins, machine floors behind louvers and a crown of glass.
const SIZE: Manner['size'] = [1.5, 4], [B, F] = SIZE;
const ALU = 0xbac2c8, HIGH = 9.5, CROWN = 4.2;
const GLASS_COLORS = [0x5f6c7a, 0x7a858b, 0x4c5864, 0x878e93, 0x5f7374, 0x5e6873];

export const glasstower: Manner = {
  size: SIZE, glass: [0, 0, 1, 1], like: 0, awake: 0.4, bare: 'concrete', corner: ['glasstowerCorner', 0.14], glazed: true,
  walls: ({ seed }) => GLASS_COLORS[seed % GLASS_COLORS.length],
  paints: [ALU],
  parts: {
    /** One unit: its fin and the joint at the floor. Every other one has a deeper fin. */
    glasstowerUnit: {
      draw(kit, near) {
        kit.use('zinc', OWN, { metal: 0.9, rough: 0.4 });
        fin(kit, near, 0, 0.035, 0, F, 0.1);
        if (!near) return pane(kit, 0, -0.02, B, 0.05, 0.04);
        kit.box(0, -0.035, -0.01, B, 0.035, 0.03, 0.002);
        kit.use('enamel', 0x35404a, { rough: 0.05 }).box(0, 0.035, -0.02, B, 0.62, 0.008, 0);
        kit.use('zinc', OWN, { metal: 0.9, rough: 0.4 }).box(0, 0.62, -0.01, B, 0.65, 0.022, 0);
      },
    },
    glasstowerDeep: {
      draw(kit, near) {
        kit.use('zinc', OWN, { metal: 0.9, rough: 0.35 });
        fin(kit, near, 0, 0.05, 0, F, 0.34);
        if (!near) return pane(kit, 0, -0.02, B, 0.05, 0.04);
        kit.box(0, -0.035, -0.01, B, 0.035, 0.03, 0.002);
        kit.use('enamel', 0x35404a, { rough: 0.05 }).box(0, 0.035, -0.02, B, 0.62, 0.008, 0);
      },
    },
    glasstowerPlant: {
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('enamel', 0x2c3034, { rough: 1.1 });
        pane(kit, 0, 0, B, F, 0.03);
        kit.use('zinc', OWN, { metal: 0.9, rough: 0.5 });
        for (let y = 0.2; y < F - 0.1; y += near ? 0.2 : 0.8) box(0.04, y, 0.02, B - 0.04, y + (near ? 0.08 : 0.28), 0.1, 0);
        fin(kit, near, 0, 0.06, 0, F, 0.16);
      },
    },
    glasstowerCorner: { draw(kit, near) { kit.use('zinc', ALU, { metal: 0.9, rough: 0.4 }); plain(kit, near)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0.02); } },
    /** The crown: a screen of glass fins that stands over the roof. */
    glasstowerCrown: {
      both: true,
      draw(kit, near) {
        kit.use('zinc', OWN, { metal: 0.9, rough: 0.35 });
        fin(kit, near, 0, 0.08, -0.1, CROWN, 0.3);
        pane(kit, 0, CROWN - 0.35, B, CROWN - 0.15, 0.1);
        pane(kit, 0, 0, B, 0.35, 0.1);
        if (!near) return;
        kit.use('enamel', 0x7a94aa, { rough: 0.03 }).box(0.06, 0.4, -0.03, B - 0.06, CROWN - 0.5, 0.01, 0);
        kit.use('zinc', OWN, { metal: 0.9, rough: 0.35 }).box(0, CROWN * 0.5, -0.02, B, CROWN * 0.5 + 0.05, 0.08, 0.004);
      },
    },
  },
  dress(cells, wall, front, about) {
    const rnd = dice(about.seed * 31 + 7), every = rnd() < 0.5 ? 0 : 3 + Math.floor(rnd() * 3), plant = 14 + Math.floor(rnd() * 8);
    for (let j = 0; j < front.floors; j++) {
      const floor = Math.round(levelOf(front, j) / F), machines = about.top > 60 && floor % plant === plant - 1;
      for (let i = 0; i < front.bays; i++) cells.hang(machines ? 'glasstowerPlant' : every && i % every === 0 ? 'glasstowerDeep' : 'glasstowerUnit', wall, i, j, SIZE, ALU);
    }
  },
  crown(b, front) {
    const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), bays = Math.max(1, Math.round(long / B));
    const wall = gridOf(b, front, front.y1, front.y1 + 1, 1, bays, 2);
    for (let i = 0; i < bays; i++) b.cells.hang('glasstowerCrown', wall, i, 0, [B, 1], ALU);
  },
  foot: {
    high: () => HIGH,
    draw: (b, front, about) => lobbyOf(b, front, about.seed, { high: HIGH, every: 7.5, column: 0.45, metal: 0x9aa4ac, stone: 0x8e8c88, canopy: about.seed % 2 ? 2.6 : undefined }),
  },
};
