import type { Part } from '../cells.ts';
import { dice, plain } from '../kit.ts';
import { lobbyOf } from './curtain.ts';
import type { About, Manner } from './manner.ts';
import { levelOf, line, pane } from './tall.ts';
import { OWN } from './tools.ts';

// Apartment towers of the 2000s and 2020s: glass with the edges of the floors showing and balconies here and there, or a grid of brick or metal laid over it.
const SIZE: Manner['size'] = [3, 3.15], [B, F] = SIZE;
const SLAB = 0xcac7bf, HIGH = 6;
/** 0 bare glass with slab edges, 1 a grid of brick, 2 a grid of dark metal. */
const styleOf = (about: About): 0 | 1 | 2 => (about.seed % 10 < 5 ? 0 : about.seed % 10 < 8 ? 1 : 2);

const grid = (skin: 'brick' | 'enamel', wide: number, out: number): Part => ({
  draw(kit, near) {
    const box = plain(kit, near);
    kit.use(skin, OWN, skin === 'enamel' ? { metal: 0.4, rough: 0.7 } : {});
    box(-wide / 2, 0, -0.02, wide / 2, F, out, 0.012);
    if (near) {
      box(wide / 2, -0.25, -0.02, B - wide / 2, 0.3, out - 0.05, 0.01);
      kit.use('concrete', SLAB).box(wide / 2, 0.3, -0.02, B - wide / 2, 0.36, out, 0.006);
      kit.use('zinc', 0x2c3034, { metal: 0.7 }).box(B * 0.62, 0.36, -0.01, B * 0.62 + 0.04, F - 0.25, 0.04, 0.002);
    } else pane(kit, wide / 2, -0.25, B - wide / 2, 0.36, out);
  },
});

export const condo: Manner = {
  size: SIZE, glass: [0.015, 0.06, 0.985, 0.98], like: 1, awake: 0.42, bare: 'concrete', corner: ['condoCorner', 0.25], glazed: true,
  walls: ({ seed }) => [0x668092, 0x728480, 0x566c86, 0x808a90][seed % 4],
  paints: [SLAB],
  parts: {
    condoBrick: grid('brick', 0.7, 0.3),
    condoMetal: grid('enamel', 0.22, 0.26),
    /** The edge of the floor, white, and thin frames of metal in the glass. */
    condoSlab: {
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('concrete', OWN);
        box(0, -0.12, -0.02, B, 0.12, 0.16, 0.012);
        if (!near) return;
        kit.use('zinc', 0x8a9298, { metal: 0.8, rough: 0.5 });
        for (const x of [0, B * 0.35, B * 0.68]) kit.box(x - 0.02, 0.12, -0.01, x + 0.02, F - 0.12, 0.05, 0.002);
        kit.box(0, 0.75, -0.01, B, 0.79, 0.04, 0.002);
      },
    },
    condoBalcony: {
      draw(kit, near) {
        const box = plain(kit, near), out = 1.15;
        kit.use('concrete', SLAB);
        box(0.06, -0.12, 0, B - 0.06, 0.1, out, 0.015);
        // The rail of glass: a pale sheet and a steel cap.
        kit.use('enamel', 0x7f98a6, { rough: 0.04, metal: 0.3 });
        box(0.1, 0.18, out - 0.06, B - 0.1, 1.05, out - 0.04, 0);
        kit.use('zinc', 0xc8ccce, { metal: 1, rough: 0.3 });
        box(0.06, 1.05, out - 0.08, B - 0.06, 1.1, out - 0.02, 0.005);
        if (!near) return;
        for (const x of [0.1, B / 2, B - 0.14]) kit.box(x, 0.1, out - 0.09, x + 0.04, 1.06, out - 0.05, 0.003);
        for (const x of [0.07, B - 0.11]) kit.box(x, 1.05, 0, x + 0.04, 1.1, out - 0.05, 0.004);
      },
    },
    condoCorner: { draw(kit, near) { kit.use('concrete', SLAB); plain(kit, near)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0.01); } },
    condoCap: {
      both: true,
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('polymer', OWN);
        box(0, -0.15, -0.18, B, 0.55, 0.22, 0.02);
        kit.use('zinc', 0xc8ccce, { metal: 1, rough: 0.35 });
        box(0, 1.5, 0.02, B, 1.56, 0.08, 0.004);
        if (near) for (const x of [0.02, B / 2]) kit.box(x, 0.55, 0.03, x + 0.05, 1.5, 0.07, 0.003);
      },
    },
  },
  dress(cells, wall, front, about) {
    const style = styleOf(about), taste = dice(about.seed * 47 + 9);
    const brick = [0x8a4432, 0x6a3a30, 0x4a3430, 0x9a6a4a, 0x2a2a2c][Math.floor(taste() * 5)], metal = taste() < 0.5 ? 0x26292c : 0x5a5248;
    const every = 2 + Math.floor(taste() * 3), phase = Math.floor(taste() * every), balconies = style === 0 ? taste() < 0.7 : taste() < 0.2;
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < front.bays; i++) {
      const put = (part: string, tint: number): void => cells.hang(part, wall, i, j, SIZE, tint);
      if (style === 1) put('condoBrick', brick);
      else if (style === 2) put('condoMetal', metal);
      else put('condoSlab', SLAB);
      // Balconies in stripes up the face, and none right over the street.
      if (balconies && front.street && (i + (Math.floor(j / 4) % 2 && style === 0 ? 1 : 0)) % every === phase && levelOf(front, j) > 10) put('condoBalcony', SLAB);
    }
  },
  crown(b, front, about) {
    line(b, front, 'condoCap', B, styleOf(about) === 1 ? 0x6a3a30 : SLAB);
  },
  foot: {
    high: () => HIGH,
    draw: (b, front, about) => lobbyOf(b, front, about.seed, { high: HIGH, every: 6, column: 0.5, metal: 0x3a3e42, stone: 0x77706a, canopy: 2.4 }),
  },
};
