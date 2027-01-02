import type { HouseMake } from '../../../content/city/facade.ts';
import type { Cells, Part, Wall } from './cells.ts';
import { dice, plain, type Kit } from './kit.ts';
import type { Skin } from './surfaces.ts';

/**
 * Fronts of the houses that give a district its face: cast iron and brick warehouses, row houses, limestone, wooden houses, houses as narrow as a
 * pencil, halls of sheet metal. Each part is one bay of one floor, as in fronts.ts.
 */

/** The size each was drawn for. */
export const HOUSE_SIZE: Record<HouseMake, [bay: number, floor: number]> = { iron: [2.7, 4.3], mill: [2.7, 4.3], brick: [1.9, 3.3], stone: [2.3, 3.9], timber: [1.9, 2.9], pencil: [2.2, 3.3], shed: [3.6, 4.6], estate: [2.6, 3] };

type P3 = [number, number, number];
type Hole = [x0: number, y0: number, x1: number, y1: number];
const OWN = 0xffffff;
/** Where the glass is, as `opening` in glass.ts has it. */
const hole = (make: HouseMake, [a, b, c, d]: Hole): Hole => [a * HOUSE_SIZE[make][0], b * HOUSE_SIZE[make][1], c * HOUSE_SIZE[make][0], d * HOUSE_SIZE[make][1]];
const TALL = hole('iron', [0.13, 0.17, 0.87, 0.88]), SASH = hole('brick', [0.24, 0.2, 0.76, 0.8]), STONE = hole('stone', [0.24, 0.2, 0.76, 0.8]);
const LOW = hole('timber', [0.14, 0.3, 0.86, 0.78]), FLAT = hole('pencil', [0.18, 0.3, 0.82, 0.86]), STRIP = hole('shed', [0.06, 0.6, 0.94, 0.86]);

/** A wall with a hole in it. */
function around(kit: Kit, near: boolean, [B, F]: readonly [number, number], [x0, y0, x1, y1]: Hole, thick: number, skin: Skin, tint = OWN): void {
  const box = plain(kit, near);
  kit.use(skin, tint);
  box(0, 0, -0.02, B, y0, thick, 0);
  box(0, y1, -0.02, B, F, thick, 0);
  box(0, y0, -0.02, x0, y1, thick, 0);
  box(x1, y0, -0.02, B, y1, thick, 0);
}
/** The wooden or iron frame in the hole. */
function framed(kit: Kit, [x0, y0, x1, y1]: Hole, wide: number, out: number): void {
  for (const [a, b, c, d] of [[x0, y0, x0 + wide, y1], [x1 - wide, y0, x1, y1], [x0, y0, x1, y0 + wide], [x0, y1 - wide, x1, y1]]) kit.box(a, b, 0, c, d, out, 0.006);
}
/** Two sashes, the upper one in front. */
function sashes(kit: Kit, h: Hole, tint: number): void {
  const mid = (h[1] + h[3]) / 2;
  kit.use('enamel', tint);
  framed(kit, [h[0], mid - 0.03, h[2], h[3]], 0.05, 0.07);
  framed(kit, [h[0], h[1], h[2], mid + 0.02], 0.05, 0.035);
  kit.box((h[0] + h[2]) / 2 - 0.012, mid, 0, (h[0] + h[2]) / 2 + 0.012, h[3], 0.05, 0);
}

/** The stairs on the front, one floor of them. The next floor's run the other way. */
const escape = (flip: boolean): Part => ({
  draw(kit, near) {
    const box = plain(kit, near);
    const [B, F] = HOUSE_SIZE.iron;
    const [low, out, in_] = [0.5, 1.15, 0.2];
    const at = (x: number): number => (flip ? B - x : x);
    const across = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void => void box(Math.min(at(x0), at(x1)), y0, z0, Math.max(at(x0), at(x1)), y1, z1, 0.004);
    kit.use('worn', 0x1c1d1e, { dirt: 0.9 });
    // A grating of bars, with a hole where the stairs arrive.
    if (near) {
      for (let k = 0; k <= 9; k++) across(0, low, in_ + k * 0.103, k > 4 ? 1.85 : B, low + 0.03, in_ + 0.02 + k * 0.103);
      for (const x of [0.02, 0.62, 1.25, 1.83, B - 0.04]) across(x, low - 0.03, in_, x + 0.03, low, x > 1.9 ? 0.62 : out);
    } else across(0, low, in_, B, low + 0.04, out);
    for (const x of [0.05, B - 0.1]) {
      across(x, low - 0.06, 0.1, x + 0.05, low, out);
      // What holds it up.
      if (near) kit.tube([[at(x + 0.025), low - 0.55, 0.1], [at(x + 0.025), low - 0.05, out - 0.15]], 0.018, 4, 0, false);
    }
    for (const y of [low + 0.5, low + 1]) {
      across(0, y, out - 0.03, B, y + 0.03, out);
      for (const x of [0, B - 0.03]) across(x, y, in_, x + 0.03, y + 0.03, out);
    }
    for (let k = 0; k <= (near ? 14 : 3); k++) across((k * (B - 0.03)) / (near ? 14 : 3), low, out - 0.028, (k * (B - 0.03)) / (near ? 14 : 3) + (near ? 0.014 : 0.03), low + 1, out - 0.01);
    // From this landing up to the next one.
    const [from, to] = [0.35, 2.05];
    const rise = F;
    for (const z of [0.72, 1.06]) kit.tube([[at(from), low, z], [at(to), low + rise, z]], near ? 0.03 : 0.04, near ? 5 : 4, 0, false);
    const steps = near ? 17 : 6;
    for (let k = 1; k < steps; k++) across(from + ((to - from) * k) / steps - 0.07, low + (rise * k) / steps, 0.72, from + ((to - from) * k) / steps + 0.07, low + (rise * k) / steps + 0.02, 1.06);
    if (near) kit.tube([[at(from), low + 0.85, 1.08], [at(to), low + rise + 0.85, 1.08]], 0.014, 4, 0, false);
  },
});

const cornerOf = (skin: Skin): Part => ({
  draw(kit, near) {
    kit.use(skin, OWN);
    plain(kit, near)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0);
  },
});

export const HOUSE_PARTS: Record<string, Part> = {
  /** Cast iron, bought from a catalog: a column on every bay, a shelf on every floor. */
  iron: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = HOUSE_SIZE.iron;
      const [x0, y0, x1, y1] = TALL;
      kit.use('enamel', OWN, { rough: 1.3, dirt: 0.8 });
      box(0.16, 0.05, -0.02, B - 0.16, y0, 0.1, 0.006);
      box(0.16, y1, -0.02, B - 0.16, F - 0.34, 0.12, 0.006);
      for (const [a, b] of [[0.16, x0], [x1, B - 0.16]]) box(a, y0, -0.02, b, y1, 0.12, 0.006);
      // The shelf between floors, with its teeth.
      box(0, F - 0.34, -0.02, B, F - 0.16, 0.24, 0.01);
      box(0, F - 0.16, -0.02, B, F - 0.06, 0.4, 0.015);
      box(0, F - 0.06, -0.02, B, F + 0.03, 0.5, 0.015);
      box(x0 - 0.06, y0 - 0.06, 0, x1 + 0.06, y0 + 0.02, 0.2, 0.01);
      if (!near) {
        box(-0.16, 0.03, -0.02, 0.16, F - 0.34, 0.3);
        return;
      }
      for (let k = 0; k < 13; k++) kit.box(0.04 + k * 0.21, F - 0.24, 0.24, 0.14 + k * 0.21, F - 0.16, 0.33, 0);
      // Panels under the sill and over the window.
      for (const [a, b] of [[0.28, B / 2 - 0.06], [B / 2 + 0.06, B - 0.28]]) for (const [c, d] of [[0.16, y0 - 0.14], [y1 + 0.03, F - 0.37]]) if (d > c) kit.box(a, c, 0.1, b, d, 0.135, 0.01);
      // The column: a box at its foot, a fluted shaft, leaves on top.
      kit.box(-0.22, 0.02, -0.02, 0.22, 0.42, 0.34, 0.015).box(-0.18, 0.42, -0.02, 0.18, 0.52, 0.31, 0.01);
      kit.spin([[0.15, 0.52], [0.165, 0.56], [0.14, 0.62], [0.135, 1.5], [0.118, F - 0.95], [0.15, F - 0.92], [0.12, F - 0.87], [0.13, F - 0.78], [0.2, F - 0.58], [0.16, F - 0.52]], 0, 0, 0.16, 14);
      for (let k = 0; k < 7; k++) {
        const a = ((k - 3) * Math.PI) / 7;
        kit.box(Math.sin(a) * 0.137 - 0.008, 0.7, 0.16 + Math.cos(a) * 0.137 - 0.008, Math.sin(a) * 0.137 + 0.008, F - 1.02, 0.16 + Math.cos(a) * 0.137 + 0.008, 0);
      }
      kit.box(-0.24, F - 0.54, -0.02, 0.24, F - 0.34, 0.4, 0.015);
      // Round corners under the head of the window.
      for (const s of [0, 1]) kit.sheet(6, 1, (u, t): P3 => {
        const [cx, a, r] = [s ? x1 : x0, (u * Math.PI) / 2, 0.42];
        const [dx, dy] = [r - r * Math.sin(a), r * Math.cos(a)];
        return t ? [cx + (s ? -dx : dx), y1 - r + dy, 0.08] : [cx, y1 - r + dy, 0.08];
      }, true);
      kit.use('enamel', 0x17191a);
      framed(kit, TALL, 0.06, 0.05);
      kit.box(x0, (y0 + y1) / 2 - 0.03, 0, x1, (y0 + y1) / 2 + 0.03, 0.06, 0.005).box((x0 + x1) / 2 - 0.03, y0, 0, (x0 + x1) / 2 + 0.03, y1, 0.055, 0.005);
    },
  },
  /** A warehouse of brick with windows of small panes, under a flat arch. */
  mill: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = HOUSE_SIZE.mill;
      const [x0, y0, x1, y1] = TALL;
      around(kit, near, [B, F], TALL, 0.16, 'brick');
      box(-0.24, 0, -0.02, 0.24, F, 0.34, 0);
      kit.use('concrete', 0x8b857a);
      box(x0 - 0.12, y0 - 0.14, 0, x1 + 0.12, y0, 0.28, 0.012);
      if (!near) {
        box(x0 - 0.1, y1, 0.1, x1 + 0.1, y1 + 0.3, 0.2);
        return;
      }
      // Bricks on end make the arch, and the ends of an iron rod hold the floor behind it.
      kit.use('brick', 0x9a7260);
      const many = 17;
      for (let k = 0; k < many; k++) {
        const t = (k + 0.5) / many - 0.5;
        kit.put((x0 + x1) / 2 + t * (x1 - x0 + 0.2), y1 - 0.16 * (4 * t * t) + 0.02, 0.15, 0, () => kit.box(-0.052, 0, 0, 0.052, 0.34, 0.05, 0.004), 0, -t * 26);
      }
      kit.use('rust', 0x54463c).spin([[0, 0], [0.12, 0.01], [0.12, 0.03], [0.03, 0.05], [0, 0.05]], 0, 0, 0, 10);
      kit.put(0, F - 0.25, 0.34, 0, () => kit.spin([[0.03, 0.06], [0.12, 0.03], [0.12, 0], [0, 0]], 0, 0, 0, 8), 90);
      kit.use('worn', 0x23292a);
      framed(kit, TALL, 0.05, 0.06);
      for (let k = 1; k < 4; k++) kit.box(x0 + ((x1 - x0) * k) / 4 - 0.014, y0, 0, x0 + ((x1 - x0) * k) / 4 + 0.014, y1, 0.04, 0);
      for (let k = 1; k < 5; k++) kit.box(x0, y0 + ((y1 - y0) * k) / 5 - 0.014, 0, x1, y0 + ((y1 - y0) * k) / 5 + 0.014, 0.04, 0);
    },
  },
  escapeA: escape(false), escapeB: escape(true),
  /** A row house. */
  brick: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = HOUSE_SIZE.brick;
      const [x0, y0, x1, y1] = SASH;
      around(kit, near, [B, F], SASH, 0.14, 'brick');
      kit.use('concrete', 0x8f8474);
      box(x0 - 0.16, y1, 0.1, x1 + 0.16, y1 + 0.24, 0.2, 0.01);
      box(x0 - 0.1, y0 - 0.12, 0, x1 + 0.1, y0, 0.26, 0.01);
      if (!near) return;
      kit.box(x0 - 0.2, y1 + 0.24, 0.1, x1 + 0.2, y1 + 0.31, 0.27, 0.01);
      for (const x of [x0 - 0.04, x1 - 0.08]) kit.box(x, y0 - 0.24, 0.12, x + 0.12, y0 - 0.12, 0.21, 0.012);
      sashes(kit, SASH, 0x2a2d2c);
    },
  },
  /** The same with a round head, and a stone at the top of it. */
  brickArch: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = HOUSE_SIZE.brick;
      const [x0, y0, x1, y1] = SASH;
      around(kit, near, [B, F], SASH, 0.14, 'brick');
      kit.use('concrete', 0x8f8474);
      box(x0 - 0.1, y0 - 0.12, 0, x1 + 0.1, y0, 0.26, 0.01);
      if (!near) {
        box(x0 - 0.12, y1, 0.1, x1 + 0.12, y1 + 0.3, 0.19);
        return;
      }
      const mid = (x0 + x1) / 2;
      for (let k = 0; k < 9; k++) {
        const a = ((k + 0.5) / 9 - 0.5) * 2.1;
        kit.put(mid + Math.sin(a) * 0.5, y1 - 0.3 + Math.cos(a) * 0.5, 0.13, 0, () => kit.box(-0.058, 0, 0, 0.058, k === 4 ? 0.3 : 0.22, k === 4 ? 0.13 : 0.08, 0.008), 0, (-a * 180) / Math.PI);
      }
      // Brick fills what the arch leaves of the square hole.
      kit.use('brick', OWN).sheet(12, 1, (u, t): P3 => [x0 + u * (x1 - x0), t ? y1 : y1 - 0.3 + Math.cos((u - 0.5) * 2.1) * 0.42 - 0.07, 0.1], true);
      sashes(kit, SASH, 0x2a2d2c);
    },
  },
  /** An old cooler in the lower sash. */
  sashCooler: {
    small: true,
    draw(kit) {
      const mid = (SASH[0] + SASH[2]) / 2;
      kit.use('enamel', 0xa29e90, { dirt: 1 }).box(mid - 0.3, SASH[1] + 0.02, -0.02, mid + 0.3, SASH[1] + 0.42, 0.42, 0.015);
      for (let k = 0; k < 8; k++) kit.box(mid - 0.26, SASH[1] + 0.07 + k * 0.038, 0.42, mid + 0.26, SASH[1] + 0.087 + k * 0.038, 0.432, 0);
      kit.use('wood', 0x6b665c).box(SASH[0] + 0.04, SASH[1] + 0.02, 0, mid - 0.3, SASH[1] + 0.42, 0.03, 0).box(mid + 0.3, SASH[1] + 0.02, 0, SASH[2] - 0.04, SASH[1] + 0.42, 0.03, 0);
    },
  },
  flowers: {
    small: true,
    draw(kit) {
      const rnd = dice(19);
      const [x0, y0, x1] = SASH;
      kit.use('worn', 0x2b3a33).box(x0 - 0.02, y0, 0.14, x1 + 0.02, y0 + 0.2, 0.4, 0.012);
      for (let k = 0; k < 60; k++) {
        const [x, h, a] = [x0 + rnd() * (x1 - x0), 0.1 + rnd() * 0.28, rnd() * 7];
        kit.use('cloth', k % 6 ? [0x2f4a25, 0x3b5a2b, 0x27401f][k % 3] : [0xb04a5a, 0xd8c060, 0xc9c3d8][(k / 6) % 3 | 0]);
        kit.sheet(1, 2, (s, t): P3 => [x + Math.sin(a) * t * 0.13 + (s - 0.5) * 0.06 * Math.cos(a), y0 + 0.18 + h * t - t * t * 0.1 + (k % 6 ? 0 : 0.04 * s), 0.27 + Math.cos(a) * t * 0.17 - (s - 0.5) * 0.06 * Math.sin(a)], true);
      }
    },
  },
  /** Limestone in courses, with a window that is taken seriously. */
  stone: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = HOUSE_SIZE.stone;
      const [x0, y0, x1, y1] = STONE;
      around(kit, near, [B, F], STONE, 0.12, 'concrete');
      // Each course stands out a little from the joint between it and the next.
      const rows = 8;
      if (near) for (let j = 0; j < rows; j++) {
        const [a, b] = [(j * F) / rows + 0.012, ((j + 1) * F) / rows - 0.012];
        const cut = b > y0 - 0.1 && a < y1 + 0.36;
        for (const [l, r] of cut ? [[0, x0 - 0.17], [x1 + 0.17, B]] : [[0, B]]) {
          const half = l + (r - l) * (j % 2 ? 0.34 : 0.62);
          kit.box(l + (l ? 0.01 : 0), a, 0.12, half - 0.01, b, 0.165, 0.008).box(half + 0.01, a, 0.12, r, b, 0.165, 0.008);
        }
      }
      box(x0 - 0.16, y0 - 0.02, 0.1, x0, y1 + 0.02, 0.22, 0.01);
      box(x1, y0 - 0.02, 0.1, x1 + 0.16, y1 + 0.02, 0.22, 0.01);
      box(x0 - 0.16, y1, 0.1, x1 + 0.16, y1 + 0.18, 0.23, 0.01);
      box(x0 - 0.24, y1 + 0.18, 0.1, x1 + 0.24, y1 + 0.28, 0.38, 0.012);
      box(x0 - 0.22, y0 - 0.14, 0, x1 + 0.22, y0, 0.34, 0.012);
      if (!near) return;
      for (const x of [x0 - 0.15, x1 + 0.03]) kit.box(x, y0 - 0.34, 0.12, x + 0.12, y0 - 0.14, 0.28, 0.02);
      kit.box((x0 + x1) / 2 - 0.08, y1 - 0.04, 0.12, (x0 + x1) / 2 + 0.08, y1 + 0.19, 0.3, 0.012);
      kit.use('rust', 0x3a443d);
      framed(kit, STONE, 0.055, 0.06);
      kit.box((x0 + x1) / 2 - 0.02, y0, 0, (x0 + x1) / 2 + 0.02, y1, 0.05, 0).box(x0, y1 - 0.62, 0, x1, y1 - 0.58, 0.055, 0);
    },
  },
  /** A belt of stone over every few floors. */
  belt: {
    draw(kit, near) {
      const box = plain(kit, near);
      const B = HOUSE_SIZE.stone[0];
      kit.use('concrete', OWN);
      box(0, -0.16, -0.02, B, 0.02, 0.3, 0.015);
      box(0, 0.02, -0.02, B, 0.12, 0.42, 0.015);
      if (near) for (let k = 0; k < 11; k++) kit.box(0.05 + k * 0.209, -0.08, 0.3, 0.15 + k * 0.209, 0.02, 0.37, 0);
    },
  },
  /** Posts, beams, and plaster or boards between them. */
  timber: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = HOUSE_SIZE.timber;
      const [x0, y0, x1, y1] = LOW;
      around(kit, near, [B, F], LOW, 0.06, 'plaster');
      kit.use('wood', 0x54453a);
      box(-0.06, 0, -0.02, 0.06, F, 0.12, 0.006);
      box(0, -0.1, -0.02, B, 0.1, 0.13, 0.006);
      box(x0 - 0.06, y0 - 0.07, 0, x1 + 0.06, y0, 0.16, 0.006);
      box(x0 - 0.06, y1, 0, x1 + 0.06, y1 + 0.07, 0.16, 0.006);
      if (!near) return;
      for (const x of [x0 - 0.05, x1]) kit.box(x, y0, 0, x + 0.05, y1, 0.13, 0.004);
      // Two doors of glass and wood that slide past each other.
      kit.use('wood', 0x3d3128);
      framed(kit, [x0, y0, (x0 + x1) / 2 + 0.03, y1], 0.045, 0.06);
      framed(kit, [(x0 + x1) / 2 - 0.03, y0, x1, y1], 0.045, 0.03);
      kit.box(x0, y0 + 0.42, 0, x1, y0 + 0.445, 0.045, 0);
    },
  },
  /** Boards outside, black from age or from fire. */
  boards: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = HOUSE_SIZE.timber;
      const [x0, y0, x1, y1] = LOW;
      around(kit, near, [B, F], LOW, 0.06, 'planks');
      kit.use('wood', 0x4a3d33);
      box(0, -0.1, -0.02, B, 0.08, 0.12, 0.006);
      box(x0 - 0.06, y0 - 0.07, 0, x1 + 0.06, y0, 0.16, 0.006);
      box(x0 - 0.06, y1, 0, x1 + 0.06, y1 + 0.07, 0.18, 0.006);
      if (!near) return;
      for (let k = 0; k < 5; k++) kit.box((k * B) / 5 - 0.02, 0.08, 0.05, (k * B) / 5 + 0.02, k > 0 ? y0 - 0.08 : F - 0.1, 0.085, 0);
      kit.use('zinc', 0x86898a);
      framed(kit, [x0, y0, (x0 + x1) / 2 + 0.03, y1], 0.04, 0.06);
      framed(kit, [(x0 + x1) / 2 - 0.03, y0, x1, y1], 0.04, 0.03);
    },
  },
  /** Thin slats in front of the window: whoever is inside sees out, and nobody sees in. */
  lattice: {
    small: true,
    draw(kit) {
      const [x0, y0, x1, y1] = LOW;
      kit.use('wood', 0x3a2d24);
      for (let k = 0; k <= 22; k++) kit.box(x0 - 0.03 + (k * (x1 - x0 + 0.03)) / 22, y0 - 0.04, 0.2, x0 + (k * (x1 - x0 + 0.03)) / 22, y1 + 0.04, 0.235, 0);
      for (const y of [y0 - 0.05, (y0 + y1) / 2, y1 + 0.02]) kit.box(x0 - 0.05, y, 0.16, x1 + 0.05, y + 0.035, 0.2, 0);
    },
  },
  /** The box the shutters slide into for the day. */
  shutters: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [x0, y0, , y1] = LOW;
      kit.use('planks', 0x6e5a48);
      box(x0 - 0.3, y0 - 0.12, 0.05, x0 + 0.5, y1 + 0.1, 0.26, 0.008);
      if (near) for (const y of [y0 - 0.12, (y0 + y1) / 2, y1 + 0.05]) kit.box(x0 - 0.31, y, 0.26, x0 + 0.51, y + 0.05, 0.28, 0);
    },
  },
  /** A small roof over the floor below. */
  hood: {
    draw(kit, near) {
      const B = HOUSE_SIZE.timber[0];
      const [back, front, out] = [0.42, 0.04, 0.85];
      kit.use('rooftile', OWN);
      if (near) kit.sheet(28, 3, (s, t): P3 => [s * B, back + (front - back) * t + Math.abs(Math.sin(s * B * 11)) * 0.035, out * t + 0.02]);
      else kit.sheet(1, 1, (s, t): P3 => [s * B, back + (front - back) * t + 0.02, out * t + 0.02]);
      kit.use('wood', 0x463a30);
      plain(kit, near)(0, front - 0.09, out - 0.1, B, front - 0.01, out - 0.03, 0.004);
      kit.sheet(1, 1, (s, t): P3 => [s * B, front - 0.05 + (back - front) * t, out * (1 - t)]);
      if (near) for (let k = 0; k < 5; k++) kit.tube([[0.2 + k * 0.38, front - 0.04, out - 0.02], [0.2 + k * 0.38, back - 0.06, 0]], 0.022, 4, 0, false);
    },
  },
  /** One meter of the edge of a tiled roof: the round ends of the tiles, and a gutter. */
  eave: {
    draw(kit, near) {
      kit.use('rooftile', OWN);
      plain(kit, near)(0, -0.05, -0.12, 1, 0.03, 0.01, 0);
      if (near) for (let k = 0; k < 4; k++) kit.put(0.125 + k * 0.25, 0.015, 0.005, 0, () => kit.spin([[0, 0.03], [0.055, 0.03], [0.06, 0], [0, 0]], 0, 0, 0, 9), 90);
      kit.use('zinc', 0x6b6e6c);
      if (near) kit.sheet(1, 6, (s, t): P3 => [s, -0.09 - Math.sin(t * Math.PI) * 0.06, 0.02 + (1 - Math.cos(t * Math.PI)) * 0.055], true);
      else plain(kit, near)(0, -0.15, 0.01, 1, -0.08, 0.12, 0);
    },
  },
  /** Tiles the size of a hand, a fin of metal, and as much glass as the law asks for. */
  pencil: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = HOUSE_SIZE.pencil;
      const [x0, y0, x1, y1] = FLAT;
      around(kit, near, [B, F], FLAT, 0.1, 'tile');
      kit.use('zinc', 0x4f5456);
      box(x0 - 0.05, y0 - 0.06, 0, x1 + 0.05, y0, 0.17, 0.006);
      box(x0 - 0.05, y1, 0, x1 + 0.05, y1 + 0.05, 0.2, 0.006);
      if (!near) return;
      for (const x of [x0 - 0.05, x1 + 0.01]) kit.box(x, y0, 0, x + 0.04, y1, 0.17, 0.005);
      kit.use('zinc', 0x8c9092);
      framed(kit, FLAT, 0.05, 0.05);
      kit.box((x0 + x1) / 2 - 0.02, y0, 0, (x0 + x1) / 2 + 0.02, y1, 0.05, 0);
      kit.use('polymer', 0x151617).box(0, -0.008, 0.095, B, 0.012, 0.102, 0);
    },
  },
  /** The landing that has to be there in case of a fire, with a hatch and a rail. */
  landing: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B] = HOUSE_SIZE.pencil;
      kit.use('concrete', 0x77766f);
      box(0, -0.12, 0, B, 0.04, 0.95, 0.01);
      kit.use('worn', 0x6d7476);
      for (const y of [0.55, 1.08]) box(0, y, 0.88, B, y + 0.04, 0.92, 0.005);
      for (let k = 0; k <= (near ? 16 : 3); k++) box((k * (B - 0.03)) / (near ? 16 : 3), 0.04, 0.89, (k * (B - 0.03)) / (near ? 16 : 3) + 0.022, 1.1, 0.91, 0);
      for (const x of [0, B - 0.03]) box(x, 1.05, 0.05, x + 0.03, 1.1, 0.9, 0);
    },
  },
  /** Letters would cost more: a sheet of film glued into the window. */
  filmed: {
    small: true,
    draw(kit) {
      const [x0, y0, x1, y1] = FLAT;
      kit.use('film', OWN, { rough: 0.7 }).box(x0 + 0.06, y0 + 0.06, 0, x1 - 0.06, (y0 + y1) / 2, 0.02, 0);
    },
  },
  /** Sheet metal on a steel frame, and daylight under the eaves. */
  shed: {
    draw(kit, near) {
      const box = plain(kit, near);
      const [B, F] = HOUSE_SIZE.shed;
      const [x0, y0, x1, y1] = STRIP;
      if (near) {
        kit.use('corrugated', OWN);
        const wave = (from: number, to: number, a: number, b: number): void => void kit.sheet(Math.round((b - a) / 0.045), 1, (s, t): P3 => [a + s * (b - a), from + (to - from) * t, 0.07 + Math.sin(((a + s * (b - a)) * Math.PI * 2) / 0.19) * 0.022]);
        wave(0, y0, 0, B);
        wave(y1, F, 0, B);
        wave(y0, y1, 0, x0);
        wave(y0, y1, x1, B);
      } else around(kit, near, [B, F], STRIP, 0.08, 'corrugated');
      kit.use('worn', 0x4a4f50);
      box(0, y0 - 0.1, 0, B, y0, 0.17, 0.006);
      box(0, y1, 0, B, y1 + 0.08, 0.17, 0.006);
      if (!near) return;
      for (let k = 0; k <= 6; k++) kit.box(x0 + ((x1 - x0) * k) / 6 - 0.02, y0, 0, x0 + ((x1 - x0) * k) / 6 + 0.02, y1, 0.07, 0);
      kit.box(x0, (y0 + y1) / 2 - 0.015, 0, x1, (y0 + y1) / 2 + 0.015, 0.06, 0);
      // Screws where the sheets lap.
      kit.use('zinc', 0x8d8f8e);
      for (let k = 0; k < 9; k++) for (const y of [0.1, y0 * 0.5]) kit.box(0.2 + k * 0.4, y, 0.09, 0.23 + k * 0.4, y + 0.03, 0.105, 0);
    },
  },
  /** A fan as tall as a person, in a box of sheet metal. */
  fan: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('worn', 0x5d6466);
      for (const [a, b, c, d] of [[1, 0.7, 1.08, 2.3], [2.52, 0.7, 2.6, 2.3], [1, 0.7, 2.6, 0.78], [1, 2.22, 2.6, 2.3]]) box(a, b, 0.05, c, d, 0.5, 0.008);
      kit.use('polymer', 0x0b0c0c);
      box(1.08, 0.78, 0.05, 2.52, 2.22, 0.12, 0);
      if (!near) return;
      kit.use('steel', 0x6f7476);
      for (let k = 0; k < 5; k++) kit.put(1.8, 1.5, 0.3, 0, () => kit.sheet(2, 1, (s, t): P3 => [(t ? 0.64 : 0.1), (s - 0.5) * (t ? 0.42 : 0.14), (s - 0.5) * 0.14], true), 0, k * 72 + 11);
      for (let k = 1; k < 9; k++) kit.box(1.08, 0.78 + k * 0.16, 0.44, 2.52, 0.79 + k * 0.16, 0.455, 0);
      kit.spin([[0, -0.1], [0.1, -0.1], [0.1, 0.1], [0, 0.1]], 1.8, 1.5, 0.3, 8);
    },
  },
  /** A gutter and the pipe that empties it. */
  drain: {
    draw(kit, near) {
      const F = HOUSE_SIZE.shed[1];
      kit.use('zinc', 0x6f7370, { dirt: 1 }).tube([[0.1, 0, 0.19], [0.1, F, 0.19]], 0.07, near ? 8 : 4, 0, false);
      if (near) for (const y of [0.9, 2.9]) kit.box(0, y, 0.05, 0.2, y + 0.05, 0.27, 0.004);
    },
  },
  /** One meter of the crown over a street: brackets, and a shelf that keeps the rain off the front. */
  cornice: {
    both: true,
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('enamel', OWN, { rough: 1.4, dirt: 0.8 });
      box(0, -0.55, -0.02, 1, 0.1, 0.2, 0.01);
      box(0, 0.1, -0.1, 1, 0.24, 0.55, 0.012);
      box(0, 0.24, -0.1, 1, 0.34, 0.68, 0.015);
      box(0, 0.34, -0.3, 1, 0.62, 0.14, 0.01);
      for (const x of [0.06, 0.56]) {
        box(x, -0.42, 0.2, x + 0.13, 0.1, 0.34, 0.015);
        if (near) kit.box(x + 0.01, -0.16, 0.34, x + 0.12, 0.1, 0.49, 0.02);
      }
      if (near) for (const x of [0.22, 0.72]) kit.box(x, -0.44, 0.2, x + 0.3, 0.02, 0.225, 0.008);
    },
  },
  cornerBrick: cornerOf('brick'), cornerWood: cornerOf('wood'), cornerSheet: cornerOf('corrugated'), cornerTile: cornerOf('tile'), cornerIron: cornerOf('enamel'),
};

/** What a front of each kind has at its corners, and how thick. */
export const CORNERS: Record<HouseMake, [part: string, wide: number]> = { iron: ['cornerIron', 0.66], mill: ['cornerBrick', 0.7], brick: ['cornerBrick', 0.3], stone: ['corner', 0.38], timber: ['cornerWood', 0.28], pencil: ['cornerTile', 0.22], shed: ['cornerSheet', 0.24], estate: ['corner', 0.3] };

/** Covers a front of a house. `street` is for the side that people look at. */
export function dressHouse(cells: Cells, wall: Wall, bays: number, floors: number, make: HouseMake, paint: number, skin: number, seed: number, street: boolean): void {
  const rnd = dice(seed * 131 + 5);
  const size = HOUSE_SIZE[make];
  const put = (part: string, i: number, j: number, tint: number, dx = 0, dy = 0): void => cells.hang(part, wall, i, j, size, tint, dx, dy);
  const way = rnd(), arched = rnd() < 0.4, boards = rnd() < 0.5;
  // Stairs climb one bay of the front, and a second one on a wide house.
  const climbs = new Set(street && way < 0.75 && (make === 'iron' || make === 'mill') ? [Math.floor(bays * (0.15 + rnd() * 0.6)), ...(bays > 9 ? [bays - 2] : [])] : street && way < 0.3 && make === 'brick' && bays > 3 ? [Math.floor(bays / 2)] : []);
  for (let j = 0; j < floors; j++) for (let i = 0; i < bays; i++) {
    const r = rnd();
    if (make === 'iron' || make === 'mill') {
      put(make, i, j, make === 'mill' ? skin : paint);
      if (climbs.has(i)) put(j % 2 ? 'escapeA' : 'escapeB', i, j, OWN);
    } else if (make === 'brick') {
      put(arched && j === floors - 1 ? 'brickArch' : 'brick', i, j, skin);
      if (climbs.has(i)) put(j % 2 ? 'escapeA' : 'escapeB', i, j, OWN);
      else if (r < 0.2) put('sashCooler', i, j, skin);
      else if (r < 0.32 && street) put('flowers', i, j, skin);
    } else if (make === 'stone') {
      put('stone', i, j, skin);
      if (j === 1 || j === floors - 1) put('belt', i, j, skin);
    } else if (make === 'timber') {
      put(boards ? 'boards' : 'timber', i, j, skin);
      if (j === 0 && street) put('hood', i, j, paint);
      else if (r < 0.35) put('lattice', i, j, skin);
      if (r > 0.7 && i) put('shutters', i, j, skin);
      if (rnd() < 0.12) cells.hang('unitOld', wall, i, j, size, OWN, 0.5, 0.02);
    } else if (make === 'pencil') {
      put('pencil', i, j, skin);
      if (i === 0 && way < 0.55) put('landing', i, j, skin);
      else if (rnd() < 0.3) cells.hang('unit', wall, i, j, size, OWN, 0.5, 0.06);
      if (r < 0.4) put('filmed', i, j, [0xb03a3a, 0xc9a13c, 0x2f6f8f, 0xd9d6cc, 0x3c7a55, 0x9a4a86][Math.floor(rnd() * 6)]);
    } else if (make === 'shed') {
      put('shed', i, j, skin);
      if (i % 3 === 0) put('drain', i, j, skin);
      if (j === 0 && r < 0.07) put('fan', i, j, skin);
    } else {
      // Everyone got the same balcony, and nobody asked what they'd put on it.
      put('wall', i, j, skin);
      if (i % 2 === 0) put('between', i, j, skin);
      if (r < 0.42) put('washing', i, j, skin);
      else if (r < 0.52) put('glazed', i, j, skin);
      if (rnd() < 0.5) put('clutter', i, j, skin);
      if (rnd() < 0.6) cells.hang('unit', wall, i, j, size, skin, 0.2, 0.02);
      if (rnd() < 0.07) cells.hang('dish', wall, i, j, size, skin, 0.5, 0.35);
    }
  }
}
