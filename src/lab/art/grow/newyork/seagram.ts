import type { Part } from '../cells.ts';
import { dice, plain, type Kit } from '../kit.ts';
import { fin, lobbyOf } from './curtain.ts';
import type { About, Manner } from './manner.ts';
import { levelOf, line, pane } from './tall.ts';
import { OWN } from './tools.ts';

// Steel and glass of the 1950s to the 1970s: I-beams of bronze or black that run up the whole face, dark glass and dark spandrels between them.
const SIZE: Manner['size'] = [1.5, 3.8], [B, F] = SIZE;
const HIGH = 7.6, SPANDREL = 1.05;
const bronze = (about: About): boolean => about.seed % 5 < 3;

/** An I-beam: a thin web off the wall with a flange on it. From afar it is its flange and two sides. */
function beam(kit: Kit, near: boolean, x: number, y0: number, y1: number): void {
  if (!near) return fin(kit, near, x, 0.14, y0, y1, 0.24);
  kit.box(x - 0.018, y0, -0.02, x + 0.018, y1, 0.22, 0.002).box(x - 0.07, y0, 0.22, x + 0.07, y1, 0.25, 0.003).box(x - 0.055, y0, 0, x + 0.055, y1, 0.025, 0.002);
}
const bay = (metal: boolean): Part => ({
  draw(kit, near) {
    const box = plain(kit, near);
    kit.use(metal ? 'zinc' : 'enamel', OWN, { metal: metal ? 0.6 : 0.2, rough: metal ? 0.7 : 0.06 });
    if (near) box(0, -0.05, -0.02, B, SPANDREL, 0.05, 0.004);
    else pane(kit, 0, 0, B, SPANDREL, 0.07);
    beam(kit, near, 0, 0, F);
    if (!near) return;
    kit.use('zinc', OWN, { metal: 0.8, rough: 0.5 });
    box(0, SPANDREL, -0.02, B, SPANDREL + 0.06, 0.09, 0.004);
    box(0, -0.04, -0.02, B, 0.03, 0.09, 0.004);
    box(0, F - 0.75, -0.01, B, F - 0.71, 0.05, 0.002);
    if (metal) for (let x = 0.15; x < B; x += 0.15) kit.box(x - 0.006, 0.06, 0.05, x + 0.006, SPANDREL - 0.06, 0.062, 0);
  },
});

export const seagram: Manner = {
  size: SIZE, glass: [0, 0, 1, 1], like: 0, awake: 0.45, bare: 'concrete', corner: ['seagramCorner', 0.5], glazed: true,
  walls: (about) => (bronze(about) ? [0x6e5540, 0x7a5c3e, 0x604c3a][about.seed % 3] : [0x33373a, 0x2c3236, 0x42474a][about.seed % 3]),
  paints: [0x2a2a2c],
  parts: {
    seagramGlass: bay(false),
    seagramMetal: bay(true),
    seagramEnd: { draw: (kit, near) => { kit.use('zinc', OWN, { metal: 0.7, rough: 0.6 }); beam(kit, near, 0, 0, F); } },
    seagramCorner: { draw(kit, near) { kit.use('zinc', 0x3a332c, { metal: 0.7, rough: 0.7 }); plain(kit, near)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0.02); } },
    /** A floor of machines: louvers over the whole bay. */
    seagramPlant: {
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('enamel', OWN, { rough: 1.2 });
        pane(kit, 0, 0, B, F, 0.05);
        beam(kit, near, 0, 0, F);
        for (let y = 0.15; y < F - 0.1; y += near ? 0.16 : 0.7) box(0.07, y, 0.04, B - 0.07, y + (near ? 0.07 : 0.3), 0.13, 0);
      },
    },
    /** The top edge: a flat band of metal. */
    seagramCap: {
      both: true,
      draw(kit, near) {
        kit.use('zinc', OWN, { metal: 0.7, rough: 0.6 });
        plain(kit, near)(0, -0.5, -0.2, B, 1, 0.24, 0.02);
      },
    },
  },
  dress(cells, wall, front, about) {
    const metal = bronze(about) ? 0x77593a : 0x222326, spandrel = dice(about.seed * 13)() < 0.5 ? 'seagramGlass' : 'seagramMetal';
    for (let j = 0; j < front.floors; j++) {
      const plant = front.floors - j <= 1 || (about.top > 90 && Math.floor(levelOf(front, j) / F) % 22 === 21);
      for (let i = 0; i < front.bays; i++) {
        cells.hang(plant ? 'seagramPlant' : spandrel, wall, i, j, SIZE, metal);
        if (i === front.bays - 1) cells.hang('seagramEnd', wall, i, j, SIZE, metal, 1);
      }
    }
  },
  crown(b, front, about) {
    line(b, front, 'seagramCap', B, bronze(about) ? 0x5a432c : 0x1e1f21);
  },
  foot: {
    high: () => HIGH,
    draw: (b, front, about) => lobbyOf(b, front, about.seed, { high: HIGH, every: 6, column: 0.55, metal: bronze(about) ? 0x77593a : 0x2a2b2e, stone: bronze(about) ? 0xa8988a : 0x8a8a8c }),
  },
};
