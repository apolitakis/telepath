import type { Part } from '../cells.ts';
import { dice, plain } from '../kit.ts';
import { lobbyOf } from './curtain.ts';
import type { About, Manner } from './manner.ts';
import { line, pane, PUSH } from './tall.ts';
import { holeOf, OWN } from './tools.ts';

// Ribbon windows of the 1960s to the 1980s: bands of precast stone or white brick right around, glass between them, and a base of granite slabs.
const SIZE: Manner['size'] = [3, 3.5], [B, F] = SIZE;
const GLASS: Manner['glass'] = [0, 0.38, 1, 0.84], HOLE = holeOf(SIZE, GLASS), [, Y0, , Y1] = HOLE;
const HIGH = 5.4;
const WALLS = [0xd6d2c6, 0xbfb8a9, 0xc6ab80, 0x9d968a, 0x8a6a56, 0xd8d6d0];
const granite = (about: About): number => [0x3a3436, 0x6e5a52, 0x52544e][about.seed % 3];

const band = (brick: boolean): Part => ({
  draw(kit, near) {
    const box = plain(kit, near);
    kit.use(brick ? 'brick' : 'polymer', OWN);
    if (near) {
      box(0, -(F - Y1), -0.02, B, Y0 - 0.1, 0.12, 0.012);
      kit.use('polymer', OWN);
      box(0, Y0 - 0.1, -0.02, B, Y0, 0.2, 0.012);
      box(0, Y1, -0.02, B, Y1 + 0.08, 0.17, 0.008);
    } else {
      pane(kit, 0, 0, B, Y0, 0.12 + PUSH);
      pane(kit, 0, Y1, B, F, 0.12 + PUSH);
    }
    kit.use('zinc', 0x55585a, { metal: 0.6, rough: 0.6 });
    if (!near) return;
    for (const x of [0, 1, 2]) box(x - 0.025, Y0, -0.01, x + 0.025, Y1, 0.05, 0.002);
    box(0, Y0, -0.01, B, Y0 + 0.05, 0.05, 0.002);
    box(0, Y1 - 0.05, -0.01, B, Y1, 0.05, 0.002);
    box(0, Y1 - 0.5, -0.01, B, Y1 - 0.47, 0.035, 0.002);
    // A joint between the slabs.
    kit.use('polymer', 0x55524a).box(-0.012, 0, 0.12, 0.012, Y0 - 0.1, 0.124, 0);
  },
});

export const strip: Manner = {
  size: SIZE, glass: GLASS, like: 0, awake: 0.4, bare: 'concrete', corner: ['stripCorner', 0.35],
  walls: ({ seed }) => WALLS[seed % WALLS.length],
  paints: [0x55585a],
  parts: {
    stripBand: band(false),
    stripBrick: band(true),
    stripCorner: { draw(kit, near) { kit.use('polymer', OWN); plain(kit, near)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0.01); } },
    /** A pier that runs up the face, on the houses that stress their height. */
    stripPier: {
      draw(kit, near) {
        kit.use('polymer', OWN);
        if (near) kit.box(-0.22, 0, 0, 0.22, F, 0.34, 0.02);
        else plain(kit, false)(-0.22, 0, 0, 0.22, F, 0.34, 0);
      },
    },
    stripCap: {
      both: true,
      draw(kit, near) {
        kit.use('polymer', OWN);
        plain(kit, near)(0, -0.35, -0.18, B, 1.05, 0.2, 0.02);
      },
    },
  },
  dress(cells, wall, front, about) {
    const rnd = dice(about.seed * 17 + 1), brick = (about.seed % 6 === 0 || about.seed % 6 === 5) && rnd() < 0.8, piers = rnd() < 0.35 ? 2 : 0;
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < front.bays; i++) {
      cells.hang(brick ? 'stripBrick' : 'stripBand', wall, i, j, SIZE, front.skin);
      if (piers && i % piers === 0) cells.hang('stripPier', wall, i, j, SIZE, front.skin);
    }
  },
  crown(b, front) {
    line(b, front, 'stripCap', B, front.skin);
  },
  foot: {
    high: () => HIGH,
    draw: (b, front, about) => lobbyOf(b, front, about.seed, { high: HIGH, every: 6, column: 0.9, metal: 0x8a8e92, stone: granite(about), canopy: 2.2 }),
  },
};
