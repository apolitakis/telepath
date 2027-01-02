import type { Part } from '../cells.ts';
import { dice, plain, type Kit } from '../kit.ts';
import type { About, Manner } from './manner.ts';
import { flat, line, near as fine, railing, type P3 } from './pieces.ts';
import { along, around, holeOf, OWN, sashes } from './tools.ts';

const SIZE: Manner['size'] = [2, 3.6], [B, F] = SIZE;
const GLASS: Manner['glass'] = [0.24, 0.14, 0.76, 0.78], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE, MID = B / 2;
const DOORS = [0x2a1a12, 0x1c2420, 0x3b1614, 0x16202e, 0x4a3322];
/** Houses that were painted over: cream, gray, and white. */
const PAINTED = [0xbcae90, 0x85837b, 0xcdc8ba];
/** How far the parlor lies over the sidewalk, how far the stoop comes out, and how far the areaway reaches. */
const UP = 1.75, STEPS = 9, OUT = 2.5, AREA = 1.5;
/** A house that lost its stoop and got a door at the street. */
const LOW = 0.45;
const stoopless = (about: About): boolean => about.seed % 7 === 3 || about.seed % 11 === 5;
/** The bay with the door: at one end of the house. */
const doorOf = (about: About, bays: number): number => (about.seed % 3 ? 0 : bays - 1);
const paintOf = (about: About): number | null => (about.seed % 9 < 2 ? PAINTED[(about.seed >> 4) % PAINTED.length] : null);

/** Sill on two brackets, side pieces, and a hood that throws a shadow. */
const surround = (kit: Kit, near: boolean): void => {
  const box = plain(kit, near);
  around(kit, near, SIZE, HOLE, 0.1, 'concrete');
  if (near) box(X0 - 0.16, Y0 - 0.14, 0, X1 + 0.16, Y0, 0.26, 0.015);
  box(X0 - 0.2, Y1 + 0.16, 0, X1 + 0.2, Y1 + 0.3, 0.34, 0.02);
  if (!near) return;
  box(X0 - 0.13, Y1, 0, X1 + 0.13, Y1 + 0.16, 0.2, 0.015);
  for (const x of [X0 - 0.13, X1]) {
    box(x, Y0, 0, x + 0.13, Y1, 0.16, 0.012);
    kit.box(x + 0.01, Y0 - 0.34, 0.08, x + 0.13, Y0 - 0.14, 0.2, 0.02);
    kit.box(x + 0.01, Y1 - 0.06, 0.14, x + 0.13, Y1 + 0.17, 0.28, 0.02);
  }
};

const parts: Record<string, Part> = {
  brownstoneWindow: {
    draw(kit, near) {
      surround(kit, near);
      if (near) sashes(kit, HOLE, 0x241d18);
    },
  },
  /** A parlor window with a round head under a molded arch. */
  brownstoneArch: {
    draw(kit, near) {
      const box = plain(kit, near), rise = 0.42, spring = Y1 - rise, n = near ? 14 : 3;
      const head = (u: number): number => spring + rise * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
      around(kit, near, SIZE, HOLE, 0.1, 'concrete');
      for (let k = 0; k < n; k++) {
        const [u, v] = [k / n, (k + 1) / n], [p, q] = [X0 + u * (X1 - X0), X0 + v * (X1 - X0)];
        flat(kit, [p, head(u), 0.1], [q, head(v), 0.1], [q, Y1, 0.1], [p, Y1, 0.1]);
      }
      if (near) box(X0 - 0.16, Y0 - 0.14, 0, X1 + 0.16, Y0, 0.26, 0.015);
      if (!near) {
        box(X0 - 0.18, Y1 + 0.06, 0, X1 + 0.18, Y1 + 0.22, 0.24, 0);
        return;
      }
      const arch = (out: number, grow: number, z: number): P3[] => Array.from({ length: 17 }, (_, k): P3 => [X0 - out + (k / 16) * (X1 - X0 + 2 * out), head(k / 16) + grow, z]);
      kit.tube(arch(0.06, 0.1, 0.16), 0.08, 6, 0, false).tube(arch(0.1, 0.2, 0.2), 0.045, 5, 0, false);
      kit.box(MID - 0.09, Y1 - 0.05, 0.1, MID + 0.09, Y1 + 0.28, 0.28, 0.03);
      for (const x of [X0 - 0.16, X1 + 0.02]) kit.box(x, Y0, 0.08, x + 0.14, spring, 0.17, 0.012).box(x - 0.02, spring, 0.08, x + 0.16, spring + 0.1, 0.24, 0.015);
      sashes(kit, [X0, Y0, X1, Y1], 0x241d18);
    },
  },
  /** A parlor window down to the floor, with a little iron balcony in front. */
  brownstoneTall: {
    draw(kit, near) {
      const box = plain(kit, near), low = 0.1;
      kit.use('concrete', OWN);
      box(0, 0, -0.02, B, low, 0.1, 0); box(0, Y1, -0.02, B, F, 0.1, 0); box(0, low, -0.02, X0, Y1, 0.1, 0); box(X1, low, -0.02, B, Y1, 0.1, 0);
      box(X0 - 0.2, Y1 + 0.16, 0, X1 + 0.2, Y1 + 0.32, 0.36, 0.02);
      // Below what the shader draws as glass, more of it.
      kit.use('enamel', 0x14191c, { rough: 0.1 });
      if (near) kit.box(X0, low, -0.02, X1, Y0, 0.012, 0);
      else flat(kit, [X0, low, 0.012], [X1, low, 0.012], [X1, Y0, 0.012], [X0, Y0, 0.012]);
      kit.use('enamel', 0x141414);
      if (!near) return;
      kit.box(X0 - 0.12, 0.98, 0.3, X1 + 0.12, 1.03, 0.34, 0);
      kit.use('concrete', OWN);
      kit.box(X0 - 0.13, Y1, 0, X1 + 0.13, Y1 + 0.16, 0.22, 0.015);
      for (const x of [X0 - 0.13, X1]) kit.box(x, low, 0, x + 0.13, Y1, 0.16, 0.012).box(x + 0.01, Y1 - 0.12, 0.14, x + 0.13, Y1 + 0.17, 0.3, 0.025);
      kit.box(X0 - 0.14, 0, 0.08, X1 + 0.14, low, 0.34, 0.012);
      sashes(kit, [X0, low, X1, Y1], 0x241d18);
      kit.box(MID - 0.015, low, 0, MID + 0.015, Y1, 0.066, 0);
      kit.use('enamel', 0x141414);
      railing(kit, X0 - 0.1, X1 + 0.1, 0.32, low, 0.88, 0.11);
    },
  },
  brownstoneDoor: {
    draw(kit, near) {
      const box = plain(kit, near), top = 3.05, [a, b] = [0.38, B - 0.38];
      kit.use('concrete', OWN);
      box(0, 0, -0.02, a, F, 0.1, 0); box(b, 0, -0.02, B, F, 0.1, 0); box(a, top, -0.02, b, F, 0.1, 0);
      box(a - 0.38, top + 0.2, 0, b + 0.38, top + 0.34, 0.5, 0.02);
      kit.use('wood', DOORS[0], { rough: 0.7 });
      box(a, 0, -0.02, b, 2.35, 0.03, 0);
      if (!near) return;
      kit.use('concrete', OWN);
      for (const x of [a - 0.2, b]) {
        box(x, 0, 0, x + 0.2, top, 0.24, 0.015);
        kit.box(x + 0.03, top - 0.34, 0.2, x + 0.17, top + 0.2, 0.4, 0.035);
      }
      box(a - 0.3, top, 0, b + 0.3, top + 0.2, 0.34, 0.02);
      // Two leaves with panels, and a light over them.
      kit.use('wood', DOORS[0], { rough: 0.7 });
      for (const x of [a + 0.03, B / 2 + 0.015]) for (const [y, h] of [[0.12, 0.62], [0.84, 1.36]]) kit.box(x + 0.07, y, 0.02, x + (b - a) / 2 - 0.11, y + h, 0.055, 0.015);
      kit.use('enamel', 0x0d0c0b, { rough: 0.1 }).box(a + 0.05, 2.42, 0, b - 0.05, top - 0.05, 0.015, 0);
      kit.use('zinc', 0xb08a3c, { metal: 1, rough: 0.4 });
      for (const x of [-0.06, 0.06]) kit.box(B / 2 + x - 0.012, 1.02, 0.05, B / 2 + x + 0.012, 1.2, 0.09, 0.006);
    },
  },
  /** Covers the corner's brown where a house was painted. Centered on the end of a front. */
  brownstoneEdge: {
    draw(kit, near) {
      kit.use('concrete', OWN);
      plain(kit, near)(-0.18, 0, -0.02, 0.18, F, 0.18, 0.01);
    },
  },
  /** One meter of a deep crown on long brackets, two to the meter. */
  brownstoneCornice: {
    both: true,
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('enamel', OWN, { rough: 1.6, dirt: 0.8 });
      box(0, -0.46, 0.05, 1, 0.06, 0.16, 0);
      box(0, 0.06, 0.05, 1, 0.22, 0.6, 0);
      box(0, 0.22, 0.05, 1, 0.36, 0.72, 0);
      box(0, 0.36, -0.15, 1, 0.52, 0.12, 0);
      if (!near) return;
      kit.box(0, -0.52, 0.05, 1, -0.45, 0.22, 0);
      for (const x of [0.04, 0.54]) {
        kit.box(x, -0.44, 0.14, x + 0.12, 0.06, 0.26, 0.02).box(x, -0.24, 0.14, x + 0.12, 0.06, 0.4, 0.035).box(x, -0.08, 0.14, x + 0.12, 0.06, 0.55, 0.035);
        kit.put(x + 0.06, -0.38, 0.26, 0, () => kit.spin([[0, -0.065], [0.075, -0.065], [0.075, 0.065], [0, 0.065]], 0, 0, 0, 9), 0, 90);
        kit.box(x + 0.16, -0.36, 0.16, x + 0.44, -0.06, 0.19, 0.015);
      }
      for (let k = 0; k < 10; k++) kit.box(k * 0.1 + 0.02, -0.01, 0.15, k * 0.1 + 0.07, 0.06, 0.24, 0);
    },
  },
};

/** A newel at the foot of a stoop: a fat turned post of iron or stone under a ball. */
function newel(kit: Kit, x: number, z: number): void {
  kit.box(x - 0.12, 0, z - 0.12, x + 0.12, 0.22, z + 0.12, 0.015);
  kit.spin([[0.09, 0.22], [0.1, 0.28], [0.065, 0.34], [0.07, 0.9], [0.055, 1.1], [0.1, 1.16], [0.06, 1.2], [0.035, 1.24], [0.085, 1.3], [0.095, 1.36], [0.07, 1.43], [0, 1.46]], x, 0, z, 12);
}

/** Row houses of brown sandstone from 1840 to 1900: a stoop up to the parlor, heavy lintels, and a big cornice. */
export const brownstone: Manner = {
  walls: (about, wall) => paintOf(about) ?? wall,
  size: SIZE, glass: GLASS, like: 5, awake: 0.45, bare: 'oldbrick', corner: ['corner', 0.3],
  paints: [0x3a2c24, 0x2b2421, 0x4a382c, 0x1f2422, 0x5b4636],
  parts,
  dress(cells, wall, front, about) {
    const rnd = dice(about.seed * 43 + 7);
    const paint = paintOf(about), tint = paint ?? front.skin, parlor = ['brownstoneWindow', 'brownstoneArch', 'brownstoneTall'][Math.floor(rnd() * 3)];
    // The floor that stands on the foot: on its stoop, or down at the street where that is gone.
    const ground = front.street && !about.shops && front.y0 > 0.2 && front.y0 < 3, door = doorOf(about, front.bays);
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < front.bays; i++) {
      const first = ground && j === 0;
      cells.hang(first && i === door ? 'brownstoneDoor' : first && !stoopless(about) ? parlor : 'brownstoneWindow', wall, i, j, SIZE, tint);
      if (paint === null) continue;
      if (i === 0) cells.hang('brownstoneEdge', wall, i, j, SIZE, tint, 0.06);
      if (i === front.bays - 1) cells.hang('brownstoneEdge', wall, i, j, SIZE, tint, 0.94);
    }
  },
  crown(b, front, about) {
    const paint = paintOf(about) !== null && about.seed % 2 ? 0x24211e : front.paint;
    line(b, front, front.y1, (k, many) => [['brownstoneCornice', paint], ...(k === 0 || k === many - 1 ? [['tenementEnd', paint] as [string, number]] : [])]);
  },
  foot: {
    high: (about) => (stoopless(about) ? LOW : UP),
    draw(b, front, about) {
      const bays = front.bays, long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), bay = long / bays;
      const door = doorOf(about, bays), at = (door + 0.5) * bay, [a, c] = [at - 0.85, at + 0.85], low = stoopless(about);
      const stone = paintOf(about) ?? front.skin, iron = dice(front.seed)() < 0.5 ? 0x141414 : 0x1d1712;
      // The runs of the areaway's railing, on both sides of the way in.
      const runs = [[0.1, a - 0.06], [c + 0.06, long - 0.1]].filter(([p, q]) => q - p > 0.4), z = low ? 0.8 : AREA;
      if (b.far) along(b, front, (kit) => {
        const box = plain(kit, false);
        kit.use('concrete', stone);
        if (low) {
          box(0, 0, -0.1, long, LOW, 0.16, 0);
          box(at - 0.7, 0, 0.1, at + 0.7, 0.22, 0.6, 0);
        } else {
          box(0, 0, -0.1, long, UP - 0.14, 0.14, 0); box(0, UP - 0.14, -0.1, long, UP, 0.24, 0);
          // Half windows of the garden floor.
          kit.use('enamel', 0x0c0d0e, { rough: 0.15 });
          for (let i = 0; i < bays; i++) if (i !== door) box((i + 0.5) * bay - 0.5, 0.35, 0.1, (i + 0.5) * bay + 0.5, 1.4, 0.15, 0);
          // The stoop: steps between two cheeks and a landing.
          kit.use('concrete', stone);
          for (let k = 0; k < STEPS; k++) box(a + 0.2, 0, 0.1, c - 0.2, (UP * (k + 1)) / STEPS, OUT - (k * (OUT - 0.9)) / (STEPS - 1), 0);
          for (const x of [a, c - 0.2]) {
            box(x, 0, 0.1, x + 0.2, UP, 0.95, 0);
            const [p, q] = [OUT + 0.05, 0.95];
            flat(kit, [x, 0, q], [x, 0, p], [x, 0.2, p], [x, UP, q]);
            flat(kit, [x + 0.2, 0, p], [x + 0.2, 0, q], [x + 0.2, UP, q], [x + 0.2, 0.2, p]);
            flat(kit, [x, 0.2, p], [x + 0.2, 0.2, p], [x + 0.2, UP, q], [x, UP, q]);
          }
        }
        kit.use('enamel', iron);
        for (const [p, q] of runs) { box(p, 0.95, z - 0.02, q, 1.0, z + 0.02, 0); for (const x of [p, q - 0.05]) box(x, 0, z - 0.025, x + 0.05, 1.05, z + 0.025, 0); }
        if (!low) for (const x of [a + 0.1, c - 0.1]) {
          kit.tube([[x, 1.15, OUT], [x, UP + 0.95, 0.95], [x, UP + 0.95, 0.15]], 0.03, 4, 0, false);
          box(x - 0.08, 0, OUT - 0.02, x + 0.08, 1.35, OUT + 0.14, 0);
        }
      });
      if (b.near) fine(b, front, (kit) => {
        kit.use('enamel', iron);
        for (const [p, q] of runs) {
          railing(kit, p, q, z, 0, 0.98);
          for (const x of [p, q]) { kit.box(x - 0.025, 0, z - 0.025, x + 0.025, 1.08, z + 0.025, 0.006).spin([[0, 1.08], [0.045, 1.12], [0.03, 1.16], [0, 1.19]], x, 0, z, 8); }
          // The sides of the areaway go back to the house.
          for (const x of [p, q]) { kit.box(x - 0.015, 0.98, 0.15, x + 0.015, 1.015, z, 0); for (let w = 0.25; w < z; w += 0.13) kit.box(x - 0.009, 0, w - 0.009, x + 0.009, 0.98, w + 0.009, 0); }
        }
        if (low) return;
        for (let i = 0; i < bays; i++) if (i !== door) {
          const x = (i + 0.5) * bay;
          kit.use('enamel', 0x151515);
          for (let k = 0; k <= 6; k++) kit.box(x - 0.5 + k / 6 - 0.008, 0.35, 0.19, x - 0.5 + k / 6 + 0.008, 1.4, 0.206, 0);
          kit.box(x - 0.56, 0.6, 0.18, x + 0.56, 0.63, 0.205, 0).box(x - 0.56, 1.15, 0.18, x + 0.56, 1.18, 0.205, 0);
          kit.use('concrete', stone).box(x - 0.6, 1.4, 0.1, x + 0.6, 1.52, 0.23, 0.015);
        }
        // The edge of every step, and iron under the rails.
        kit.use('concrete', stone);
        for (let k = 0; k < STEPS; k++) { const w = OUT - (k * (OUT - 0.9)) / (STEPS - 1); kit.box(a + 0.18, (UP * (k + 1)) / STEPS - 0.05, w - 0.04, c - 0.18, (UP * (k + 1)) / STEPS + 0.005, w + 0.04, 0.012); }
        kit.use('enamel', iron);
        for (const x of [a + 0.1, c - 0.1]) {
          kit.tube([[x, 1.17, OUT], [x, UP + 0.97, 0.95], [x, UP + 0.97, 0.15]], 0.032, 6, 0.1);
          for (let k = 1; k <= 11; k++) { const t = k / 12, w = OUT - (OUT - 0.95) * t; kit.box(x - 0.012, 0.2 + (UP - 0.2) * t, w - 0.012, x + 0.012, 1.17 + (UP - 0.2) * t, w + 0.012, 0); }
          for (const w of [0.4, 0.68]) kit.box(x - 0.012, UP, w, x + 0.012, UP + 0.95, w + 0.024, 0);
          newel(kit, x, OUT + 0.06);
        }
      });
    },
  },
};
