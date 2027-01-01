import type { Part, Wall } from './cells.ts';
import type { Cells } from './cells.ts';
import { cage, cooler, laundry } from './housing.ts';
import { dice, type Kit } from './kit.ts';

/** How a tower's front is made. Each has a shape of its own for one bay of one floor, drawn in `PARTS`. */
export type Make = 'fine' | 'heavy' | 'black' | 'bands' | 'flats' | 'slabs';
/** The size each was drawn for. Towers stretch them a little so that they come out even. */
export const SIZE: Record<Make, [bay: number, floor: number]> = { fine: [1.5, 4], heavy: [3, 3.9], black: [1.5, 4.1], bands: [2, 4.2], flats: [3.1, 2.95], slabs: [2.6, 3] };

type P3 = [number, number, number];
/** Paint that takes the tower's own color. */
const OWN = 0xffffff;

/** Seen from far off, a box has no soft edges and its back is never seen. */
const plain = (kit: Kit, near: boolean) => (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, soft = 0.012): void => {
  if (near) kit.box(x0, y0, z0, x1, y1, z1, soft);
  else {
    const quad = (p: P3[], n: P3): void => kit.face(...p.map((q) => kit.vertex(...q, ...n)));
    quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
    quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
    quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]);
    quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]);
    quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
  }
};
/** Turns what was drawn along z with x pointing out so that it hangs on a front. */
const hung = (kit: Kit, x: number, y: number, z: number, what: () => void): void => kit.put(x, y, z, -90, what);

/** A wall of cast concrete with a hole for a window, and the window's frame. */
function panel(kit: Kit, near: boolean, hole: [x0: number, y0: number, x1: number, y1: number], thick: number): void {
  const box = plain(kit, near);
  const [B, F] = SIZE.flats;
  const [x0, y0, x1, y1] = hole;
  kit.use('concrete', OWN);
  box(0, 0, -0.02, B, y0, thick, 0.02);
  box(0, y1, -0.02, B, F, thick, 0.02);
  box(0, y0, -0.02, x0, y1, thick, 0);
  box(x1, y0, -0.02, B, y1, thick, 0);
  kit.use('concrete', 0x8c8a84);
  box(x0 - 0.08, y0 - 0.07, 0, x1 + 0.08, y0, thick + 0.07, 0.01);
  if (!near) return;
  // A groove runs under the sill and a lip hangs over the window, so that the rain lets go.
  box(x0 - 0.1, y1 + 0.02, thick, x1 + 0.1, y1 + 0.07, thick + 0.05, 0.01);
  kit.use('polymer', 0xb9b8b0);
  for (const [a, b, c, d] of [[x0, y0, x0 + 0.07, y1], [x1 - 0.07, y0, x1, y1], [x0, y0, x1, y0 + 0.07], [x0, y1 - 0.07, x1, y1]]) kit.box(a, b, 0, c, d, 0.055, 0.008);
}

const FLAT_HOLE: [number, number, number, number] = [0.18 * 3.1, 0.3 * 2.95, 0.82 * 3.1, 0.86 * 2.95];
const DOOR: [number, number, number, number] = [0.07 * 2.6, 0.03 * 3, 0.93 * 2.6, 0.84 * 3];

/** A balcony in front of a room with glass doors. `rail` picks what keeps people from falling. */
const balcony = (rail: 'bars' | 'sheet' | 'glass' | 'wall'): Part => ({
  draw(kit, near) {
    const box = plain(kit, near);
    const [B, F] = SIZE.slabs;
    const [x0, y0, x1, y1] = DOOR;
    const out = 1.15;
    kit.use('plaster', OWN);
    box(0, y1, -0.02, B, F, 0.12);
    box(0, y0, -0.02, x0, y1, 0.12, 0);
    box(x1, y0, -0.02, B, y1, 0.12, 0);
    kit.use('concrete', 0x86847d);
    box(0, -0.14, -0.02, B, 0.05, out, 0.015);
    if (near) {
      box(0, -0.19, out - 0.05, B, -0.13, out - 0.015, 0.006);
      kit.use('zinc', 0x8c8f92);
      for (const [a, b, c, d] of [[x0, y0, x0 + 0.06, y1], [x1 - 0.06, y0, x1, y1], [x0, y0, x1, y0 + 0.05], [x0, y1 - 0.06, x1, y1]]) kit.box(a, b, 0, c, d, 0.06, 0.008);
      // A lamp over the door, a drain at the edge.
      kit.use('polymer', 0xffdca8, { glow: 2.2 }).box(B / 2 - 0.1, y1 + 0.12, 0.12, B / 2 + 0.1, y1 + 0.2, 0.19, 0.01);
      kit.use('zinc', 0x77797a).tube([[0.12, -0.02, out - 0.02], [0.12, -0.03, out + 0.16]], 0.025, 6);
    }
    if (rail === 'wall') {
      kit.use('plaster', OWN);
      box(0, 0.05, out - 0.1, B, 0.98, out, 0.012);
      kit.use('zinc', 0x6c6e70);
      box(0, 0.98, out - 0.12, B, 1.03, out + 0.02, 0.008);
      return;
    }
    kit.use('worn', 0x50575a);
    box(0, 1.02, out - 0.07, B, 1.08, out - 0.02, 0.01);
    for (const x of near ? [0.03, B / 2, B - 0.03] : [0.03]) box(x - 0.022, 0.05, out - 0.065, x + 0.022, 1.02, out - 0.025, 0.006);
    if (rail === 'bars') {
      if (near) {
        box(0, 0.12, out - 0.058, B, 0.16, out - 0.032, 0.006);
        for (let k = 1; k < 22; k++) kit.tube([[(k * B) / 22, 0.14, out - 0.045], [(k * B) / 22, 1.03, out - 0.045]], 0.008, 4, 0, false);
      } else for (let k = 1; k < 7; k++) box((k * B) / 7 - 0.02, 0.1, out - 0.05, (k * B) / 7 + 0.02, 1.03, out - 0.04);
    } else {
      kit.use(rail === 'glass' ? 'enamel' : 'worn', rail === 'glass' ? 0x30443f : OWN, rail === 'glass' ? { rough: 0.15 } : {});
      if (near && rail === 'sheet') kit.sheet(40, 1, (s, t): P3 => [0.04 + s * (B - 0.08), 0.14 + t * 0.84, out - 0.045 + Math.sin(s * 110) * 0.014], true);
      else for (const [a, b] of near ? [[0.06, B / 2 - 0.04], [B / 2 + 0.04, B - 0.06]] : [[0.04, B - 0.04]]) box(a, 0.14, out - 0.055, b, 0.98, out - 0.04, 0.004);
    }
  },
});

/** Everything that is copied onto fronts. */
export const PARTS: Record<string, Part> = {
  /** Curtain wall: a slim fin with a cap, a panel under the glass, rails above and below. */
  fine: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = SIZE.fine;
      kit.use('zinc', OWN, { rough: 0.8 });
      box(-0.025, 0.012, -0.02, 0.025, F - 0.012, 0.15, 0.004);
      box(-0.045, 0.012, 0.15, 0.045, F - 0.012, 0.23, 0.01);
      box(0.045, 0.2 * F - 0.03, 0, B - 0.045, 0.2 * F + 0.035, 0.1, 0.008);
      box(0.045, -0.05, 0, B - 0.045, 0.05, 0.13, 0.008);
      kit.use('enamel', OWN, { rough: 0.5 });
      box(0.06, 0.08, -0.02, B - 0.06, 0.2 * F - 0.05, 0.055, 0.015);
      if (!near) return;
      kit.use('steel', 0x9a9c9e);
      for (const y of [0.5, F - 0.5]) kit.box(-0.05, y, 0.225, 0.05, y + 0.03, 0.238, 0.004);
      // A line where one fin is joined to the next, and a strip of rubber around the glass.
      kit.use('polymer', 0x101112).box(-0.03, -0.014, 0, 0.03, 0.014, 0.21, 0);
      for (const x of [0.03, B - 0.045]) kit.box(x, 0.2 * F, 0, x + 0.015, F - 0.05, 0.03, 0);
    },
  },
  /** A vent that stands open. */
  fineOpen: {
    small: true,
    draw(kit) {
      const [B, F] = SIZE.fine;
      kit.put(0, 0.2 * F + 1.35, 0.06, 0, () => {
        kit.use('zinc', 0x7d8184);
        for (const [a, b, c, d] of [[0.06, -1.3, 0.11, 0], [B - 0.11, -1.3, B - 0.06, 0], [0.06, -1.3, B - 0.06, -1.25], [0.06, -0.05, B - 0.06, 0]]) kit.box(a, b, 0, c, d, 0.05, 0.006);
        kit.use('enamel', 0x1c2a2c, { rough: 0.12 }).box(0.11, -1.25, 0.02, B - 0.11, -0.05, 0.03, 0);
      }, -14);
    },
  },
  /** Every sixth fin is a column, in casings bolted together floor by floor. */
  blackColumn: {
    draw(kit, near) {
      const box = plain(kit, near);
      const F = SIZE.black[1];
      kit.use('worn', OWN);
      box(-0.18, 0.02, -0.02, 0.18, F - 0.02, 1.02, 0.03);
      if (!near) return;
      box(-0.22, 0, 1, 0.22, F, 1.1, 0.02);
      for (const s of [-1, 1]) {
        kit.box(s * 0.18, 0.3, 0.2, s * 0.2, F - 0.3, 0.85, 0.01);
        kit.use('steel', 0x8a8c8e);
        for (const y of [0.16, F - 0.2]) for (const z of [0.3, 0.55, 0.8]) kit.box(s * 0.18, y, z, s * 0.205, y + 0.05, z + 0.05, 0.008);
        kit.use('worn', OWN);
      }
    },
  },
  /** Dark steel: beams stand on the glass from floor to floor. */
  black: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = SIZE.black;
      kit.use('worn', OWN, { rough: 0.7 });
      box(-0.012, 0, -0.02, 0.012, F, 0.19, 0);
      box(-0.075, 0, 0.19, 0.075, F, 0.215, 0.005);
      if (near) box(-0.075, 0, 0.01, 0.075, F, 0.03, 0.004);
      box(0.08, -0.1, -0.02, B - 0.08, 0.2 * F - 0.03, 0.05, 0.01);
      box(0.08, 0.2 * F - 0.04, 0, B - 0.08, 0.2 * F + 0.04, 0.09, 0.008);
      if (!near) return;
      for (const y of [0.04, 0.2 * F - 0.1]) kit.box(-0.07, y, 0.03, 0.07, y + 0.016, 0.19, 0);
      for (const x of [B / 3, (B * 2) / 3]) kit.box(x - 0.01, 0, 0.05, x + 0.01, 0.2 * F - 0.06, 0.085, 0.003);
      kit.use('polymer', 0x0c0d0e).box(0.08, F - 0.16, 0, B - 0.08, F - 0.1, 0.05, 0);
    },
  },
  blackBelt: {
    draw(kit, near) {
      const box = plain(kit, near);
      const B = SIZE.black[0];
      kit.use('worn', OWN);
      box(0, -0.14, 0.05, B, -0.1, 0.34, 0.006);
      box(0, 0.2, 0.05, B, 0.24, 0.34, 0.006);
      box(0, -0.1, 0.24, B, 0.2, 0.27, 0);
      if (near) for (const x of [0.25, 0.75, 1.25]) kit.box(x - 0.01, -0.1, 0.27, x + 0.01, 0.2, 0.33, 0);
    },
  },
  /** Cast piers with a second, narrower one on top, and a sill deep enough for pigeons. */
  heavy: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = SIZE.heavy;
      kit.use('concrete', OWN);
      box(-0.3, 0.02, -0.02, 0.3, F - 0.02, 0.5, 0.045);
      box(-0.17, 0.02, 0.5, 0.17, F - 0.02, 0.74, 0.04);
      box(0.3, -0.28, -0.02, B - 0.3, 0.2 * F - 0.12, 0.26, 0.03);
      box(0.3, 0.2 * F - 0.13, -0.02, B - 0.3, 0.2 * F, 0.4, 0.02);
      kit.use('zinc', 0x4d5154);
      box(B / 2 - 0.035, 0.2 * F, 0, B / 2 + 0.035, F - 0.28, 0.11, 0.008);
      if (!near) return;
      for (const [a, b] of [[0.3, B / 2 - 0.035], [B / 2 + 0.035, B - 0.3]]) {
        for (const y of [0.2 * F, 0.76 * F]) kit.box(a, y, 0, b, y + 0.055, 0.08, 0.008);
        kit.box(a, 0.2 * F, 0, a + 0.05, F - 0.28, 0.07, 0.006).box(b - 0.05, 0.2 * F, 0, b, F - 0.28, 0.07, 0.006);
      }
      // Two holes where the crane once held the piece, and the drip under its edge.
      kit.use('concrete', 0x3b3a38);
      for (const x of [0.9, B - 0.9]) kit.box(x - 0.04, 0.12, 0.255, x + 0.04, 0.2, 0.264, 0);
      kit.use('concrete', OWN).box(0.3, 0.2 * F - 0.17, 0.34, B - 0.3, 0.2 * F - 0.12, 0.37, 0.004);
    },
  },
  /** Ledges run around the house on every floor. Blades above them keep the sun out. */
  bands: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = SIZE.bands;
      kit.use('concrete', OWN);
      box(0, -0.22, -0.02, B, 0.3, 0.55, 0.03);
      box(0, 0.3, -0.02, B, 0.2 * F, 0.16, 0.015);
      kit.use('zinc', 0x6a6f73);
      box(-0.03, 0.2 * F, 0, 0.03, F - 0.22, 0.11, 0.008);
      for (let k = 0; k < (near ? 4 : 2); k++) {
        const z = 0.62 + k * (near ? 0.13 : 0.3);
        kit.put(0, -0.16, z, 0, () => box(0, -0.012, -0.05, B, 0.012, 0.05, 0.005), near ? 28 : 0);
      }
      if (!near) return;
      kit.box(-0.02, -0.2, 0.5, 0.02, -0.12, 1.08, 0.006);
      box(0.03, 0.2 * F, 0, B - 0.03, 0.2 * F + 0.05, 0.08, 0.008);
      box(0.03, 0.74 * F, 0, B - 0.03, 0.74 * F + 0.045, 0.07, 0.008);
      // A wire for whoever cleans the windows.
      kit.use('steel', 0x8b8d8f).tube([[0, 0.3, 0.45], [0, 0.72, 0.45]], 0.014, 5).tube([[0, 0.7, 0.45], [B, 0.7, 0.45]], 0.006, 4, 0, false);
    },
  },
  bandsPost: {
    draw(kit, near) {
      const box = plain(kit, near);
      const F = SIZE.bands[1];
      kit.use('concrete', OWN);
      box(-0.11, 0.3, -0.02, 0.11, F - 0.22, 0.38, 0.025);
    },
  },
  flats: { draw: (kit, near) => panel(kit, near, FLAT_HOLE, 0.28) },
  /** Flats stand between ribs, three windows apart. */
  flatsRib: {
    draw(kit, near) {
      const F = SIZE.flats[1];
      kit.use('concrete', OWN);
      plain(kit, near)(-0.2, 0.015, 0.26, 0.2, F - 0.015, 0.55, 0.035);
    },
  },
  flatsEdge: {
    draw(kit, near) {
      kit.use('concrete', 0x7b7972);
      plain(kit, near)(0, -0.1, 0.26, SIZE.flats[0], 0.06, 0.36, 0.012);
    },
  },
  /** A bay window built on later, of whatever was there. */
  bayWindow: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [x0, y0, x1, y1] = [FLAT_HOLE[0] - 0.12, FLAT_HOLE[1] - 0.25, FLAT_HOLE[2] + 0.12, FLAT_HOLE[3] + 0.1];
      kit.use('worn', 0x6d7a78);
      box(x0, y0 - 0.08, 0.26, x1, y0, 0.95, 0.01);
      box(x0, y1, 0.26, x1, y1 + 0.07, 1.02, 0.01);
      for (const x of near ? [x0, (x0 * 2 + x1) / 3, (x0 + x1 * 2) / 3, x1 - 0.05] : [x0, x1 - 0.05]) box(x, y0, 0.88, x + 0.05, y1, 0.93, 0.006);
      for (const x of [x0, x1 - 0.05]) box(x, y0, 0.28, x + 0.05, y0 + 0.5, 0.9, 0.006);
      box(x0, y0, 0.89, x1, y0 + 0.5, 0.92, 0.006);
      if (near) for (const y of [y0 + 0.5, y1 - 0.4]) kit.box(x0, y, 0.885, x1, y + 0.04, 0.925, 0.006);
      kit.use('film', 0x59695f);
      if (near) kit.sheet(24, 2, (s, t): P3 => [x0 - 0.05 + s * (x1 - x0 + 0.1), y1 + 0.22 - t * 0.14 + Math.sin(s * 70) * 0.014, 0.28 + t * 0.85], true);
    },
  },
  bars: balcony('bars'), sheet: balcony('sheet'), glass: balcony('glass'), wall: balcony('wall'),
  /** The wall between two neighbors' balconies. */
  between: {
    draw(kit, near) {
      const F = SIZE.slabs[1];
      kit.use('plaster', OWN);
      plain(kit, near)(-0.07, 0.05, 0, 0.07, F - 0.14, 1.12, 0.012);
    },
  },
  /** A glazed balcony: one room more. */
  glazed: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = SIZE.slabs;
      kit.use('zinc', 0x9b9d9a);
      for (let k = 0; k <= 4; k++) box(0.02 + (k * (B - 0.08)) / 4, 1.05, 1.06, 0.06 + (k * (B - 0.08)) / 4, F - 0.14, 1.11, 0.006);
      for (const y of [1.75, F - 0.2]) box(0.02, y, 1.06, B - 0.02, y + 0.05, 1.11, 0.006);
    },
  },
  unit: {
    draw(kit, near) {
      if (near) hung(kit, 0, 0, 0, () => {
        kit.coarse = () => true;
        cooler(kit, dice(4));
        kit.coarse = null;
      });
      else {
        kit.use('enamel', 0xc6c3b6, { dirt: 0.8 });
        plain(kit, false)(-0.41, 0, 0.08, 0.41, 0.56, 0.4);
      }
    },
  },
  unitOld: {
    draw(kit, near) {
      kit.use('enamel', 0xa9a79b, { dirt: 1 });
      const box = plain(kit, near);
      box(-0.33, 0, 0, 0.33, 0.42, 0.5, 0.015);
      if (!near) return;
      for (let k = 0; k < 9; k++) kit.box(-0.29, 0.05 + k * 0.038, 0.5, 0.29, 0.068 + k * 0.038, 0.512, 0);
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) kit.box(s * 0.33, 0.08 + k * 0.045, 0.12, s * 0.338, 0.1 + k * 0.045, 0.42, 0);
      kit.use('rust').tube([[-0.28, 0, 0.45], [-0.28, -0.35, 0.02]], 0.012, 4, 0, false).tube([[0.28, 0, 0.45], [0.28, -0.35, 0.02]], 0.012, 4, 0, false);
    },
  },
  cage: { small: true, draw: (kit) => hung(kit, 0, 0, 0.26, () => cage(kit, -FLAT_HOLE[2] - 0.1, -FLAT_HOLE[0] + 0.1, FLAT_HOLE[1] - 0.1, FLAT_HOLE[3] + 0.05, 0.42, dice(3))) },
  washing: { small: true, draw: (kit) => hung(kit, 0, 0, 0, () => laundry(kit, -2.3, -0.3, 2.3, 0.95, dice(12))) },
  washingLow: { small: true, draw: (kit) => hung(kit, 0, 0, 0.26, () => laundry(kit, -2.6, -0.5, 0.62, 0.6, dice(21))) },
  awning: {
    draw(kit) {
      kit.use('film', 0x4f6a5c).sheet(18, 2, (s, t): P3 => [FLAT_HOLE[0] - 0.15 + s * (FLAT_HOLE[2] - FLAT_HOLE[0] + 0.3), FLAT_HOLE[3] + 0.3 - t * 0.32 + Math.sin(s * 75) * 0.014, 0.28 + t * 0.75], true);
    },
  },
  /** What people keep outside: crates, a plant that made it, a folded chair, a bicycle wheel. */
  clutter: {
    small: true,
    draw(kit) {
      const rnd = dice(8);
      for (let k = 0; k < 4; k++) {
        const x = 0.3 + k * 0.5 + rnd() * 0.15;
        if (k % 2) {
          kit.use('polymer', [0x7a3b2e, 0x3c5a6a, 0x8a7d3c][Math.floor(rnd() * 3)]).spin([[0.11, 0], [0.16, 0.3], [0.14, 0.3], [0.12, 0.2]], x, 0.05, 0.85, 10);
          kit.use('cloth', 0x2f4a25);
          for (let l = 0; l < 16; l++) {
            const [a, h, r] = [rnd() * 7, 0.35 + rnd() * 0.75, 0.15 + rnd() * 0.3];
            kit.sheet(1, 3, (s, t): P3 => [x + Math.sin(a) * r * t + (s - 0.5) * 0.09 * Math.sin(t * 3) * Math.cos(a), 0.3 + h * t - r * t * t * 0.6, 0.85 + Math.cos(a) * r * t - (s - 0.5) * 0.09 * Math.sin(t * 3) * Math.sin(a)], true);
          }
        } else for (let l = 0; l < 1 + rnd() * 3; l++) kit.use('polymer', [0x4a5c6a, 0x6a4a3a, 0x77786f][l % 3]).box(x - 0.2, 0.06 + l * 0.27, 0.6, x + 0.2, 0.31 + l * 0.27, 0.95, 0.012);
      }
    },
  },
  dish: {
    small: true,
    draw(kit) {
      kit.use('zinc', 0x8d8f90).tube([[0, 0, 0], [0, 0.02, 0.28], [0, 0.2, 0.34]], 0.018, 5, 0.05);
      kit.put(0, 0.28, 0.42, 25, () => {
        kit.use('enamel', 0xbab8b0).spin([[0, 0], [0.16, 0.025], [0.3, 0.09], [0.31, 0.09], [0.16, 0.01], [0, -0.015]], 0, 0, 0, 16);
        kit.use('zinc', 0x6a6c6d).tube([[0, 0, 0.27], [0, 0.3, 0.06]], 0.009, 4).box(-0.03, 0.27, 0, 0.03, 0.34, 0.1, 0.01);
      }, 62);
    },
  },
  /** Pipes that run down the whole front, clamped on every floor. */
  pipes: {
    draw(kit, near) {
      const F = 1;
      const sides = near ? 8 : 4;
      for (const [x, r, s, tint] of [[0, 0.085, 'rust', OWN], [0.24, 0.06, 'worn', 0x6d7270], [0.4, 0.035, 'zinc', 0x8b8f92]] as const) {
        kit.use(s, tint, { dirt: 0.9 }).tube([[x, 0, 0.14], [x, F, 0.14]], r, sides, 0, false);
        if (near) kit.tube([[x, 0, 0.14], [x, 0.05, 0.14]], r * 1.25, 8).box(x - r - 0.03, 0.5, 0, x + r + 0.03, 0.515, 0.16, 0);
      }
      if (!near) return;
      kit.use('leather', 0x141416);
      for (let k = 0; k < 4; k++) kit.tube([[0.52 + k * 0.035, 0, 0.05], [0.53 + k * 0.03, F / 2, 0.06 + (k % 2) * 0.02], [0.52 + k * 0.035, F, 0.05]], 0.011, 4, 0, false);
    },
  },
  /** A parapet with its cap, and the rail behind it. */
  parapet: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('concrete', OWN);
      box(0, -0.05, -0.28, 1, 0.9, 0.12, 0.015);
      kit.use('zinc', 0x6f7375);
      box(0, 0.9, -0.33, 1, 0.96, 0.19, 0.008);
      if (!near) return;
      box(0, 0.8, 0.18, 1, 0.9, 0.19, 0);
      kit.use('steel', 0x7b7d7e).tube([[0, 1.5, -0.3], [1, 1.5, -0.3]], 0.022, 5, 0, false).tube([[0.5, 0.95, -0.3], [0.5, 1.5, -0.3]], 0.018, 5, 0, false);
    },
  },
  /** Where two fronts meet. */
  corner: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('concrete', OWN);
      box(-0.5, 0.004, -0.5, 0.5, 0.996, 0.5, 0.03);
    },
  },
  /** A strip of lamps along a ledge, one in a while out of order. */
  strip: {
    draw(kit, near) {
      kit.use('polymer', OWN, { glow: 5 });
      plain(kit, near)(0.02, -0.03, 0, 0.98, 0.03, 0.05, 0);
    },
  },
};

const pick = <T>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

/** Covers a wall of `bays` by `floors`. `paint` is the color of its posts and ledges, `skin` of its solid parts. */
export function dressFront(cells: Cells, wall: Wall, bays: number, floors: number, make: Make, paint: number, skin: number, seed: number): void {
  const rnd = dice(seed * 131 + 5);
  const size = SIZE[make];
  const put = (part: string, i: number, j: number, tint: number, dx = 0, dy = 0): void => cells.hang(part, wall, i, j, size, tint, dx, dy);
  // The same house repeats itself in columns: whoever drew it had a ruler.
  const columns = Array.from({ length: bays }, () => rnd());
  const wet = new Set(make === 'flats' || make === 'heavy' || make === 'slabs' ? Array.from({ length: bays }, (_, i) => i).filter((i) => i && rnd() < 0.16) : []);
  for (let j = 0; j < floors; j++) for (let i = 0; i < bays; i++) {
    if (make === 'fine') {
      put('fine', i, j, paint);
      if (rnd() < 0.035) put('fineOpen', i, j, paint);
    } else if (make === 'heavy') {
      put('heavy', i, j, paint);
      if (rnd() < 0.07) put('unitOld', i, j, paint, 0.32, 0.205);
    } else if (make === 'black') {
      put(i % 6 ? 'black' : 'black', i, j, paint);
      if (i % 6 === 0) put('blackColumn', i, j, paint);
      if (j % 3 === 0) put('blackBelt', i, j, paint);
    } else if (make === 'bands') {
      put('bands', i, j, paint);
      if (i % 2 === 0) put('bandsPost', i, j, paint);
    } else if (make === 'flats') {
      put('flats', i, j, skin);
      put('flatsEdge', i, j, paint);
      if (i % 3 === 0) put('flatsRib', i, j, paint);
      const r = rnd();
      if (r < 0.1) put('bayWindow', i, j, skin);
      else if (r < 0.28) put('cage', i, j, skin);
      else if (r < 0.4) put('awning', i, j, skin);
      if (r > 0.1 && rnd() < 0.18) put('washingLow', i, j, skin);
      // Units hang in the same place on most floors, because that's where the holes are.
      if (rnd() < (columns[i] > 0.45 ? 0.62 : 0.12)) hangUnit(cells, wall, i + 0.5, j + 0.05, size, rnd);
      if (rnd() < 0.05) cells.hang('dish', wall, i, j, size, skin, 0.9, 0.6);
    } else {
      put(pick(['bars', 'sheet', 'glass', 'wall'], columns[i - (i % 2)]), i, j, skin);
      if (i % 2 === 0) put('between', i, j, skin);
      if (rnd() < 0.13) put('glazed', i, j, skin);
      else if (rnd() < 0.32) put('washing', i, j, skin);
      if (rnd() < 0.55) put('clutter', i, j, skin);
      if (rnd() < 0.4) cells.hang('unit', wall, i, j, size, skin, 0.2, 0.86 * (rnd() > 0.5 ? 1 : 0.02));
      if (rnd() < 0.05) cells.hang('dish', wall, i, j, size, skin, 0.5, 0.35);
    }
  }
  for (const i of wet) for (let j = 0; j < floors; j++) cells.hang('pipes', { ...wall, o: wall.o.clone() }, i, j, [size[0], 1], skin, make === 'flats' ? 0.9 : 0.02, 0);
}

function hangUnit(cells: Cells, wall: Wall, i: number, j: number, size: [number, number], rnd: () => number): void {
  cells.hang(rnd() > 0.35 ? 'unit' : 'unitOld', { ...wall, o: wall.o.clone().addScaledVector(wall.x.clone().cross(wall.y).normalize(), 0.26) }, Math.floor(i), Math.floor(j), size, 0xffffff, i % 1, j % 1);
}
