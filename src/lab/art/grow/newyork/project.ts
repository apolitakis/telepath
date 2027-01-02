import { dice, plain } from '../kit.ts';
import type { Manner } from './manner.ts';
import { line, onFront, pane, wallOf } from './tall.ts';
import { framed, holeOf, OWN } from './tools.ts';

const SIZE: Manner['size'] = [2.2, 2.75], [B] = SIZE;
const GLASS: Manner['glass'] = [0.2, 0.33, 0.8, 0.8], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE;
const SILL = 0x9d998f, STEEL = 0x3d4245;
const LOBBY = 3.2;

/** Public housing: brick, a small pair of steel windows, a sill. Nothing else, and cheap to draw. */
export const project: Manner = {
  size: SIZE, glass: GLASS, like: 1, awake: 0.5, bare: 'brick', corner: ['corner', 0.24],
  paints: [SILL],
  parts: {
    projectWindow: {
      draw(kit, near) {
        const box = plain(kit, near), mid = (X0 + X1) / 2;
        wallOf(kit, near, SIZE, HOLE, 0.13, 'brick');
        kit.use('concrete', SILL);
        if (near) box(X0 - 0.07, Y0 - 0.09, 0, X1 + 0.07, Y0, 0.22, 0.008);
        else pane(kit, X0 - 0.07, Y0 - 0.09, X1 + 0.07, Y0, 0.24);
        kit.use('enamel', STEEL);
        if (!near) return pane(kit, mid - 0.05, Y0, mid + 0.05, Y1, 0.04);
        kit.box(mid - 0.05, Y0, 0, mid + 0.05, Y1, 0.05, 0.004);
        for (const [a, b] of [[X0, mid - 0.05], [mid + 0.05, X1]]) {
          framed(kit, [a, Y0, b, Y1], 0.035, 0.045);
          kit.box(a, Y0 + 0.42, 0, b, Y0 + 0.445, 0.04, 0).box(a, Y0 + 0.84, 0, b, Y0 + 0.865, 0.04, 0);
        }
      },
    },
    /** Bars that keep a child from falling out. */
    projectGuard: {
      small: true,
      draw(kit) {
        kit.use('enamel', 0x8e9092);
        for (let k = 0; k < 4; k++) kit.box(X0, Y0 + 0.07 + k * 0.11, 0.14, X1, Y0 + 0.085 + k * 0.11, 0.155, 0);
        for (const x of [X0, (X0 + X1) / 2, X1 - 0.018]) kit.box(x, Y0, 0.135, x + 0.018, Y0 + 0.43, 0.158, 0);
      },
    },
    projectCoping: {
      both: true,
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('brick', OWN);
        box(0, -0.1, -0.2, B, 0.85, 0.08, 0.008);
        kit.use('concrete', SILL);
        box(0, 0.85, -0.23, B, 0.95, 0.13, 0.01);
      },
    },
  },
  dress(cells, wall, front, about) {
    const rnd = dice(front.seed + about.seed);
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < front.bays; i++) {
      cells.hang('projectWindow', wall, i, j, SIZE, front.skin);
      if (rnd() < 0.55) cells.hang('projectGuard', wall, i, j, SIZE, OWN);
    }
  },
  crown(b, front) {
    line(b, front, 'projectCoping', B, front.skin);
  },
  foot: {
    high: () => LOBBY,
    draw(b, front) {
      const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), wide = long / front.bays;
      const door = front.bays >= 3 ? Math.floor(front.bays / 2) : -1, at = (door + 0.5) * wide;
      if (b.far) onFront(b.kit, front, () => {
        const kit = b.kit, box = plain(kit, true);
        kit.use('brick', front.skin);
        pane(kit, 0, 0, long, LOBBY, 0.08);
        for (let i = 0; i < front.bays; i++) if (i !== door) {
          const x = (i + 0.5) * wide;
          kit.use('enamel', 0x10151a, { rough: 0.1 });
          pane(kit, x - 0.6, 1.25, x + 0.6, 2.3, 0.14);
          kit.use('concrete', SILL);
          box(x - 0.66, 1.16, 0.05, x + 0.66, 1.25, 0.2, 0);
        }
        if (door < 0) return;
        kit.use('enamel', 0x353d3f);
        box(at - 0.9, 0, 0.05, at + 0.9, 2.4, 0.15, 0);
        kit.use('enamel', 0x0c1012, { rough: 0.1 });
        for (const x of [at - 0.65, at + 0.2]) pane(kit, x, 1.1, x + 0.45, 2.1, 0.19);
        kit.use('concrete', SILL);
        box(at - 1.4, 2.55, 0, at + 1.4, 2.72, 1.3, 0.015);
        kit.use('polymer', 0xffdfae, { glow: 5 });
        box(at - 0.15, 2.5, 0.25, at + 0.15, 2.55, 0.5, 0);
      });
      if (b.near && door >= 0) onFront(b.fine, front, () => {
        const kit = b.fine;
        kit.use('enamel', 0x23282a);
        framed(kit, [at - 0.9, 0, at + 0.9, 2.4], 0.07, 0.22);
        kit.box(at - 0.03, 0, 0.15, at + 0.03, 2.4, 0.22, 0.005);
        for (const x of [-0.14, 0.09]) kit.box(at + x, 0.9, 0.2, at + x + 0.05, 1.2, 0.26, 0.008);
      });
    },
  },
};
