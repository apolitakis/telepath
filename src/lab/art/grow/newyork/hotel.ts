import type { Part } from '../cells.ts';
import type { Builder } from '../city.ts';
import { dice, plain, type Kit } from '../kit.ts';
import type { Front, Manner } from './manner.ts';
import { levelOf, line, onFront, pane, wallOf } from './tall.ts';
import { framed, holeOf, OWN, sashes } from './tools.ts';

// Hotels of the 1920s to the 1980s: brick or stone with small sashes, belt courses, a cornice, and over the street the sign that says HOTEL and a canopy with bulbs.
const SIZE: Manner['size'] = [2.6, 3.2], [B] = SIZE;
const GLASS: Manner['glass'] = [0.24, 0.22, 0.76, 0.8], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE;
const HIGH = 5.2;
const LIMESTONE = 0xd3c9b2;

/** Letters of five by seven squares. */
const FONT: Record<string, string> = {
  H: '10001 10001 10001 11111 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', T: '11111 00100 00100 00100 00100 00100 00100',
  E: '11111 10000 10000 11110 10000 10000 11111', L: '10000 10000 10000 10000 10000 10000 11111',
};
/** A letter in bars on the plane facing z, `high` meters, with its middle at x and its foot at y. */
function letter(kit: Kit, ch: string, x: number, y: number, z: number, high: number): void {
  const s = high / 7;
  FONT[ch].split(' ').forEach((row, j) => {
    for (let i = 0; i < 5; ) {
      if (row[i] !== '1') { i++; continue; }
      let n = i;
      while (n < 5 && row[n] === '1') n++;
      kit.box(x + (i - 2.5) * s, y + (6 - j) * s, z, x + (n - 2.5) * s, y + (7 - j) * s, z + 0.025, 0);
      i = n;
    }
  });
}

/** The blade sign that stands out from the wall, and the canopy over the door. */
function signsOn(b: Builder, front: Front, seed: number, top: number): void {
  const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]);
  if (!b.far || long < 7 || !front.street) return;
  const rnd = dice(seed * 13 + 1), color = [0xff4a2a, 0x2ad4ff, 0xffb420, 0x3cff8a, 0xff3aa0][Math.floor(rnd() * 5)];
  const y0 = 6.2, high = Math.min(Math.max(6, top - 8), 11), y1 = y0 + high, x = Math.max(1.1, Math.min(long - 1.1, long * (rnd() < 0.5 ? 0.18 : 0.82)));
  const signed = top > 14;
  onFront(b.kit, front, () => {
    const kit = b.kit;
    if (signed) {
      kit.use('enamel', 0x15181c, { rough: 0.5 });
      kit.box(x - 0.16, y0, 0.35, x + 0.16, y1, 1.75, 0.03);
      kit.use('zinc', 0x8a8c8e, { metal: 0.8 });
      for (const y of [y0 + 0.5, y1 - 0.5]) kit.box(x - 0.04, y, 0, x + 0.04, y + 0.08, 0.4, 0);
      // A line of light around it, and the letters on both faces.
      kit.use('polymer', color, { glow: 7 });
      for (const s of [-1, 1]) {
        const zs = [0.38, 1.72];
        for (const z of zs) kit.box(x + s * 0.17 - 0.012, y0 + 0.06, z - 0.015, x + s * 0.17 + 0.012, y1 - 0.06, z + 0.015, 0);
        for (const y of [y0 + 0.06, y1 - 0.09]) kit.box(x + s * 0.17 - 0.012, y, 0.38, x + s * 0.17 + 0.012, y + 0.03, 1.72, 0);
        const step = (high - 0.5) / 5;
        'HOTEL'.split('').forEach((ch, k) => kit.put(x + s * 0.17, y1 - 0.3 - step * (k + 0.5) - step * 0.35, 1.05, s > 0 ? 90 : -90, () => letter(kit, ch, 0, 0, 0, step * 0.7)));
      }
    }
    // The canopy, with its bulbs around the edge.
    const at = Math.max(2.4, Math.min(long - 2.4, long / 2)), out = 2.7;
    kit.use('zinc', 0x2a2c30, { metal: 0.6 }).box(at - 2.2, 3.35, 0, at + 2.2, 4.05, out, 0.03);
    kit.use('polymer', color, { glow: 7 });
    for (const y of [3.4, 3.98]) {
      kit.box(at - 2.23, y, out - 0.01, at + 2.23, y + 0.04, out + 0.02, 0);
      for (const s of [-1, 1]) kit.box(at + s * 2.2 - 0.02, y, 0, at + s * 2.2 + 0.02, y + 0.04, out, 0);
    }
    'HOTEL'.split('').forEach((ch, k) => letter(kit, ch, at + (k - 2) * 0.55, 3.47, out + 0.01, 0.46));
    kit.use('polymer', 0xffe4b0, { glow: 6 });
    for (let u = -2; u <= 2.01; u += 0.28) for (let v = 0.35; v < out - 0.2; v += 0.5) kit.box(at + u - 0.045, 3.33, v - 0.045, at + u + 0.045, 3.35, v + 0.045, 0);
    kit.use('zinc', 0xb89a58, { metal: 1, rough: 0.35 });
    for (const s of [-1, 1]) kit.box(at + s * 2 - 0.04, 0, out - 0.2, at + s * 2 + 0.04, 3.35, out - 0.12, 0.01);
  });
}

const window = (unit: boolean): Part => ({
  draw(kit, near) {
    const box = plain(kit, near);
    wallOf(kit, near, SIZE, HOLE, 0.12, 'brick');
    kit.use('polymer', LIMESTONE);
    box(X0 - 0.06, Y0 - 0.12, 0.08, X1 + 0.06, Y0, 0.22, 0.012);
    box(X0 - 0.04, Y1, 0.08, X1 + 0.04, Y1 + 0.2, 0.17, 0.012);
    if (near) sashes(kit, HOLE, 0x2a2e30);
    if (!unit) return;
    kit.use('enamel', 0xb8b4a8, { dirt: 0.4 });
    box(X0 + 0.2, Y0, 0, X1 - 0.2, Y0 + 0.36, 0.38, 0.015);
  },
});

export const hotel: Manner = {
  size: SIZE, glass: GLASS, like: 5, awake: 0.55, bare: 'oldbrick', corner: ['hotelCorner', 0.4],
  walls: ({ seed, year }, wall) => (year >= 1960 ? [0xbfb4a0, 0xd8d4c8, 0x9c8874][seed % 3] : seed % 6 === 0 ? wall : [0x8a4c3a, 0xb99a74, 0x9a6c50, 0xcabfa6, 0x7c4636][seed % 5]),
  paints: [LIMESTONE],
  parts: {
    hotelWindow: window(false),
    hotelUnit: window(true),
    hotelCorner: { draw(kit, near) { kit.use('brick', OWN); plain(kit, near)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0); } },
    hotelBelt: {
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('polymer', OWN);
        box(0, -0.18, 0, B, 0.05, 0.28, 0.012);
        box(0, 0.05, 0, B, 0.16, 0.4, 0.015);
        if (near) for (let k = 0; k < 10; k++) kit.box(0.04 + k * 0.26, -0.28, 0.12, 0.14 + k * 0.26, -0.18, 0.26, 0.008);
      },
    },
    hotelCornice: {
      both: true,
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('polymer', OWN);
        box(0, -0.6, 0, B, -0.2, 0.22, 0.012);
        box(0, -0.2, 0, B, 0.06, 0.6, 0.02);
        box(0, 0.06, -0.15, B, 0.18, 0.72, 0.02);
        kit.use('brick', 0x8a5444);
        box(0, 0.18, -0.2, B, 1, 0.14, 0.012);
        if (near) for (let k = 0; k < 5; k++) kit.use('polymer', OWN).box(0.14 + k * 0.52, -0.46, 0.2, 0.3 + k * 0.52, -0.2, 0.48, 0.02);
      },
    },
  },
  dress(cells, wall, front, about) {
    const rnd = dice(front.seed * 7 + 1), stone = about.seed % 2;
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < front.bays; i++) {
      cells.hang(rnd() < 0.3 ? 'hotelUnit' : 'hotelWindow', wall, i, j, SIZE, front.skin);
      const y = levelOf(front, j);
      if (front.street && stone && (j === 0 ? y > 4 : (j === 2 || j === front.floors - 2))) cells.hang('hotelBelt', wall, i, j, SIZE, LIMESTONE);
    }
  },
  crown(b, front) {
    line(b, front, 'hotelCornice', B, LIMESTONE);
  },
  over(b, front, about) {
    signsOn(b, front, about.seed, about.top);
  },
  foot: {
    high: () => HIGH,
    draw(b, front, about) {
      const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]);
      if (b.far) onFront(b.kit, front, () => {
        const kit = b.kit, box = plain(kit, true);
        kit.use('polymer', LIMESTONE);
        pane(kit, 0, 0, long, HIGH, 0.12);
        box(0, HIGH - 0.3, 0, long, HIGH + 0.1, 0.4, 0.03);
        kit.use('granite', 0x4a3c38, { rough: 0.35 });
        box(0, 0, 0, long, 0.7, 0.2, 0.02);
        const many = Math.max(1, Math.round(long / 3));
        for (let i = 0; i < many; i++) {
          const x = (i + 0.5) * (long / many), half = long / many / 2 - 0.35;
          if (half < 0.3) continue;
          kit.use('polymer', 0xffd8a0, { glow: 0.5 });
          pane(kit, x - half, 0.7, x + half, 3.4, 0.14);
          kit.use('enamel', 0x12181c, { rough: 0.08 });
          pane(kit, x - half, 2.4, x + half, 3.4, 0.15);
          kit.use('zinc', 0xb89a58, { metal: 1, rough: 0.4 });
          framed(kit, [x - half, 0.7, x + half, 3.4], 0.07, 0.2);
          box(x - 0.03, 0.7, 0.14, x + 0.03, 3.4, 0.19, 0);
        }
      });
      signsOn(b, front, about.seed, about.top);
    },
  },
};
