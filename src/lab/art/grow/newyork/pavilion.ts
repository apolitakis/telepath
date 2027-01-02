import { plain } from '../kit.ts';
import type { Manner } from './manner.ts';
import { line, pane, wallOf } from './tall.ts';
import { framed, holeOf, OWN } from './tools.ts';

const SIZE: Manner['size'] = [3, 3.4], [B] = SIZE;
const GLASS: Manner['glass'] = [0.24, 0.26, 0.76, 0.8], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE;
const TRIM = 0xb0a894, GREEN = 0x2f4a3a;

/** The low houses of the parks: a storey of brick or of the island's own gray stone, green windows with small panes, and deep eaves. */
export const pavilion: Manner = {
  size: SIZE, glass: GLASS, like: 5, awake: 0.25, bare: 'brick', corner: ['corner', 0.3],
  paints: [GREEN],
  walls: ({ seed }) => [0x7d4f41, 0x86604c, 0x7a766c, 0x8a5a48][seed % 4],
  parts: {
    pavilionWindow: {
      draw(kit, near) {
        const mid = (X0 + X1) / 2;
        wallOf(kit, near, SIZE, HOLE, 0.16, 'brick');
        kit.use('concrete', TRIM);
        if (near) kit.box(X0 - 0.12, Y0 - 0.12, 0, X1 + 0.12, Y0, 0.24, 0.01).box(X0 - 0.16, Y1, 0, X1 + 0.16, Y1 + 0.2, 0.2, 0.01).box(0, 0, 0, B, 0.4, 0.21, 0.012);
        else { pane(kit, X0 - 0.12, Y0 - 0.12, X1 + 0.12, Y0, 0.25); pane(kit, X0 - 0.16, Y1, X1 + 0.16, Y1 + 0.2, 0.25); pane(kit, 0, 0, B, 0.4, 0.25); }
        kit.use('enamel', GREEN);
        if (!near) return pane(kit, mid - 0.05, Y0, mid + 0.05, Y1, 0.05);
        framed(kit, [X0, Y0, X1, Y1], 0.06, 0.08);
        for (let k = 1; k < 4; k++) { const x = X0 + ((X1 - X0) * k) / 4; kit.box(x - 0.016, Y0, 0, x + 0.016, Y1, k === 2 ? 0.07 : 0.05, 0); }
        for (let k = 1; k < 4; k++) { const y = Y0 + ((Y1 - Y0) * k) / 4; kit.box(X0, y - 0.016, 0, X1, y + 0.016, k === 2 ? 0.07 : 0.05, 0); }
      },
    },
    pavilionEave: {
      both: true,
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('enamel', GREEN);
        box(0, -0.08, -0.1, B, 0.1, 0.62, 0.01);
        kit.use('concrete', TRIM);
        box(0, -0.34, -0.1, B, -0.08, 0.26, 0.01);
        if (!near) return;
        kit.use('wood', 0x54463a);
        for (let x = 0.25; x < B; x += 0.5) kit.box(x - 0.05, -0.2, 0.2, x + 0.05, -0.08, 0.56, 0.006);
      },
    },
  },
  dress(cells, wall, front) {
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < front.bays; i++) cells.hang('pavilionWindow', wall, i, j, SIZE, front.skin);
  },
  crown(b, front) {
    line(b, front, 'pavilionEave', B, OWN);
  },
};
