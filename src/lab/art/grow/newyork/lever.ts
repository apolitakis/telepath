import { dice, plain } from '../kit.ts';
import { fin, lobbyOf } from './curtain.ts';
import type { Manner } from './manner.ts';
import { line, pane } from './tall.ts';
import { OWN } from './tools.ts';

// The first glass slabs of Park Avenue: pale blue-green glass, slim rails of aluminum, and a green band of glass at every floor.
const SIZE: Manner['size'] = [1.4, 3.6], [B, F] = SIZE;
const ALU = 0xc8cdd0, HIGH = 6.4, BAND = 1.3;

export const lever: Manner = {
  size: SIZE, glass: [0, 0, 1, 1], like: 0, awake: 0.45, bare: 'concrete', corner: ['leverCorner', 0.18], glazed: true,
  walls: ({ seed }) => [0x6c9a92, 0x628c96, 0x74a294][seed % 3],
  paints: [ALU],
  parts: {
    leverBay: {
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('enamel', OWN, { rough: 0.05 });
        pane(kit, 0, 0, B, BAND, 0.04);
        kit.use('zinc', ALU, { metal: 0.9, rough: 0.5 });
        fin(kit, near, 0, 0.05, 0, F, 0.11);
        if (!near) return pane(kit, 0, BAND, B, BAND + 0.07, 0.08);
        box(0, -0.03, -0.01, B, 0.04, 0.09, 0.004);
        box(0, BAND - 0.02, -0.01, B, BAND + 0.07, 0.09, 0.004);
        box(0, F - 0.9, -0.01, B, F - 0.86, 0.05, 0.002);
        box(B / 2 - 0.014, BAND, -0.01, B / 2 + 0.014, F - 0.9, 0.035, 0.002);
      },
    },
    leverCorner: { draw(kit, near) { kit.use('zinc', ALU, { metal: 0.9, rough: 0.5 }); plain(kit, near)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0.02); } },
    leverCap: {
      both: true,
      draw(kit, near) {
        kit.use('zinc', ALU, { metal: 0.9, rough: 0.5 });
        plain(kit, near)(0, -0.2, -0.15, B, 0.9, 0.14, 0.02);
        if (near) kit.box(0, 0.9, -0.1, 0.06, 1.8, 0.1, 0.002).box(0, 1.76, -0.04, B, 1.82, 0.04, 0.002);
      },
    },
  },
  dress(cells, wall, front, about) {
    const green = [0x2f6a58, 0x347a70, 0x44707a][dice(about.seed * 7)() * 3 | 0];
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < front.bays; i++) cells.hang('leverBay', wall, i, j, SIZE, green);
  },
  crown(b, front) {
    line(b, front, 'leverCap', B, ALU);
  },
  foot: {
    high: () => HIGH,
    draw: (b, front, about) => lobbyOf(b, front, about.seed, { high: HIGH, every: 5.6, column: 0.4, metal: 0xc0c4c6, stone: 0x9a9a94 }),
  },
};
