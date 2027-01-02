import { dice, plain } from '../kit.ts';
import type { Front, Manner } from './manner.ts';
import { along, around, holeOf, OWN, sashes } from './tools.ts';

const SIZE: Manner['size'] = [2, 3.6], [B, F] = SIZE;
const GLASS: Manner['glass'] = [0.24, 0.14, 0.76, 0.78], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE;
const DOORS = [0x2a1a12, 0x1c2420, 0x3b1614, 0x16202e, 0x4a3322];
/** How far the parlor lies over the sidewalk, and how far the stoop comes out. */
const UP = 1.75, STEPS = 9, OUT = 2.5;
/** The bay with the door: at one end of the house. */
const doorOf = (front: Front): number => (front.seed % 3 ? 0 : front.bays - 1);

/** Row houses of brown sandstone from 1840 to 1900: a stoop up to the parlor, heavy lintels, and a big cornice. */
export const brownstone: Manner = {
  size: SIZE, glass: GLASS, like: 5, awake: 0.45, bare: 'oldbrick', corner: ['corner', 0.3],
  paints: [0x3a2c24, 0x2b2421, 0x4a382c, 0x1f2422, 0x5b4636],
  parts: {
    brownstoneWindow: {
      draw(kit, near) {
        const box = plain(kit, near);
        around(kit, near, SIZE, HOLE, 0.1, 'concrete');
        // Sill on two brackets, side pieces, and a hood that throws a shadow.
        box(X0 - 0.16, Y0 - 0.14, 0, X1 + 0.16, Y0, 0.26, 0.015);
        box(X0 - 0.2, Y1 + 0.16, 0, X1 + 0.2, Y1 + 0.3, 0.34, 0.02);
        box(X0 - 0.13, Y1, 0, X1 + 0.13, Y1 + 0.16, 0.2, 0.015);
        for (const x of [X0 - 0.13, X1]) box(x, Y0, 0, x + 0.13, Y1, 0.16, 0.012);
        if (!near) return;
        for (const x of [X0 - 0.12, X1]) {
          kit.box(x, Y0 - 0.34, 0.08, x + 0.12, Y0 - 0.14, 0.2, 0.02);
          kit.box(x, Y1 - 0.06, 0.14, x + 0.12, Y1 + 0.17, 0.28, 0.02);
        }
        sashes(kit, HOLE, 0x241d18);
      },
    },
    brownstoneDoor: {
      draw(kit, near) {
        const box = plain(kit, near), top = 3.05, [a, b] = [0.38, B - 0.38];
        kit.use('concrete', OWN);
        box(0, 0, -0.02, a, F, 0.1, 0); box(b, 0, -0.02, B, F, 0.1, 0); box(a, top, -0.02, b, F, 0.1, 0);
        for (const x of [a - 0.2, b]) box(x, 0, 0, x + 0.2, top, 0.24, 0.015);
        box(a - 0.3, top, 0, b + 0.3, top + 0.2, 0.34, 0.02); box(a - 0.38, top + 0.2, 0, b + 0.38, top + 0.34, 0.5, 0.02);
        kit.use('wood', DOORS[0], { rough: 0.7 });
        box(a, 0, -0.02, b, 2.35, 0.03, 0);
        if (!near) return;
        // Two leaves with panels, and a light over them.
        for (const x of [a + 0.03, B / 2 + 0.015]) for (const [y, h] of [[0.12, 0.62], [0.84, 1.36]]) kit.box(x + 0.07, y, 0.02, x + (b - a) / 2 - 0.11, y + h, 0.055, 0.015);
        kit.use('enamel', 0x0d0c0b, { rough: 0.1 }).box(a + 0.05, 2.42, 0, b - 0.05, top - 0.05, 0.015, 0);
        kit.use('zinc', 0xb08a3c, { metal: 1, rough: 0.4 });
        for (const x of [-0.06, 0.06]) kit.box(B / 2 + x - 0.012, 1.02, 0.05, B / 2 + x + 0.012, 1.2, 0.09, 0.006);
      },
    },
  },
  dress(cells, wall, front) {
    const door = doorOf(front);
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < front.bays; i++) cells.hang(front.street && front.y0 > 0 && front.y0 < 3 && j === 0 && i === door ? 'brownstoneDoor' : 'brownstoneWindow', wall, i, j, SIZE, front.skin);
  },
  foot: {
    high: () => UP,
    draw(b, front) {
      if (!b.far) return;
      const bay = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]) / front.bays, rnd = dice(front.seed);
      along(b, front, (kit, long) => {
        const box = plain(kit, true), at = (doorOf(front) + 0.5) * bay, [a, c] = [at - 0.85, at + 0.85];
        kit.use('concrete', front.skin);
        box(0, 0, -0.1, long, UP - 0.14, 0.14, 0); box(0, UP - 0.14, -0.1, long, UP, 0.24, 0.01);
        // Half windows of the garden floor, behind bars.
        for (let i = 0; i < front.bays; i++) if (i !== doorOf(front)) {
          const x = (i + 0.5) * bay;
          kit.use('enamel', 0x0c0d0e, { rough: 0.15 }).box(x - 0.5, 0.35, 0.1, x + 0.5, 1.4, 0.15, 0);
          kit.use('enamel', 0x151515);
          for (let k = 0; k <= 6; k++) kit.box(x - 0.5 + k / 6 - 0.008, 0.35, 0.19, x - 0.5 + k / 6 + 0.008, 1.4, 0.206, 0);
        }
        // The stoop: steps between two cheeks, a landing, and iron rails.
        kit.use('concrete', front.skin);
        for (let k = 0; k < STEPS; k++) box(a + 0.2, 0, 0.1, c - 0.2, (UP * (k + 1)) / STEPS, OUT - (k * (OUT - 0.9)) / (STEPS - 1), 0);
        for (const x of [a, c - 0.2]) {
          box(x, 0, 0.1, x + 0.2, UP, 0.95, 0.01);
          const [p, q] = [OUT + 0.05, 0.95];
          const side = (to: number, n: number): void => { const v = [[to, 0, q], [to, 0, p], [to, 0.2, p], [to, UP, q]].map(([u, y, z]) => kit.vertex(u, y, z, n, 0, 0)); kit.face(...(n > 0 ? v.toReversed() : v)); };
          side(x, -1); side(x + 0.2, 1);
          const l = Math.hypot(UP - 0.2, p - q), [ny, nz] = [(p - q) / l, (UP - 0.2) / l];
          kit.face(kit.vertex(x, 0.2, p, 0, ny, nz), kit.vertex(x + 0.2, 0.2, p, 0, ny, nz), kit.vertex(x + 0.2, UP, q, 0, ny, nz), kit.vertex(x, UP, q, 0, ny, nz));
        }
        kit.use('enamel', rnd() < 0.5 ? 0x141414 : 0x1d1712);
        for (const x of [a + 0.1, c - 0.1]) {
          kit.tube([[x, 0.2 + 0.95, OUT], [x, UP + 0.95, 0.95], [x, UP + 0.95, 0.15]], 0.025, 5);
          for (let k = 0; k <= 11; k++) { const t = k / 11; kit.box(x - 0.009, 0.2 + (UP - 0.2) * t, OUT - (OUT - 0.95) * t - 0.009, x + 0.009, 1.15 + (UP - 0.2) * t, OUT - (OUT - 0.95) * t + 0.009, 0); }
        }
        kit.box(a + 0.04, 0, OUT - 0.02, a + 0.16, 1.3, OUT + 0.1, 0.01).box(c - 0.16, 0, OUT - 0.02, c - 0.04, 1.3, OUT + 0.1, 0.01);
      });
    },
  },
};
