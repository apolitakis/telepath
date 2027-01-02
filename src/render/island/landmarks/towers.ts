import type { IslandHouse } from '../../../content/island/index.ts';
import type { Builder } from '../../../lab/art/grow/city.ts';
import { plain, type Kit } from '../../../lab/art/grow/kit.ts';
import { pane } from '../../../lab/art/grow/newyork/tall.ts';
import { flat, glass, lids, onWall, rib, runs, type Landmark, type Run } from './common.ts';

// Towers whose crown or grid says which they are: 40 Wall, Woolworth, Citigroup Center, 432 Park and 30 Rockefeller Plaza.
type P = [number, number, number];
const square = (x: number, z: number, h: number): [number, number][] => [[x - h, z + h], [x + h, z + h], [x + h, z - h], [x - h, z - h]];

/** Stone piers with a dark strip of windows between each two: how the towers of the 1920s and 30s rise. */
function piered(b: Builder, h: IslandHouse, cut: number, stone: number, spandrel: number, bay: number): void {
  for (const r of runs(h, cut)) {
    const many = Math.max(1, Math.round(r.long / bay)), m = r.long / many, pier = m * 0.4, floors = Math.max(1, Math.round((r.y1 - r.y0) / 3.7)), f = (r.y1 - r.y0) / floors;
    onWall(b.kit, r.a, r.b, () => {
      b.kit.use('polymer', spandrel);
      for (let j = 0; j < floors; j++) pane(b.kit, 0, r.y0 + j * f, r.long, r.y0 + j * f + f * 0.34, 0.06);
      b.kit.use('polymer', stone);
      for (let i = 0; i <= many; i++) rib(b.kit, Math.max(0, i * m - pier / 2), r.y0, Math.min(r.long, i * m + pier / 2), r.y1 + 0.8, 0.34);
      rib(b.kit, 0, r.y1 - 1.2, r.long, r.y1 + 0.2, 0.28);
      if (r.y0 < 0.5) rib(b.kit, 0, 5, r.long, 6, 0.5);
    });
    glass(b, r, 0, r.long, r.y0, r.y1, m / 2, f, stone, r.seed, 0.32);
  }
  b.kit.use('concrete', 0x77726a);
  lids(b.kit, h, cut);
}

/** A steep roof of patina with rows of little windows, from a square of `h0` to one of `h1`. */
function pyramid(kit: Kit, x: number, z: number, y0: number, y1: number, h0: number, h1: number, tint: number, lit: number): void {
  const lo = square(x, z, h0), hi = square(x, z, h1);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, q: P[] = [[lo[i][0], y0, lo[i][1]], [lo[j][0], y0, lo[j][1]], [hi[j][0], y1, hi[j][1]], [hi[i][0], y1, hi[i][1]]];
    kit.use('zinc', tint, { metal: 0.1, rough: 0.8, glow: lit });
    flat(kit, q, [x, y0, z]);
    kit.use('enamel', 0xffe2a8, { glow: 2.5 });
    for (const t of [0.15, 0.4, 0.62]) {
      const half = h0 + (h1 - h0) * t, n = Math.max(1, Math.round((half * 2) / 5));
      for (let k = 0; k < n; k++) kit.put(x, 0, z, [0, 90, 180, 270][i], () => kit.box(-half + ((k + 0.5) * half * 2) / n - 0.4, y0 + (y1 - y0) * t, half - 0.3, -half + ((k + 0.5) * half * 2) / n + 0.4, y0 + (y1 - y0) * t + 2, half + 0.25, 0));
    }
  }
}

function wallCrown(kit: Kit): void {
  pyramid(kit, 6, 4, 230, 262, 14, 3, 0x3f7a66, 0.15);
  kit.use('zinc', 0x3f7a66, { rough: 0.6, glow: 0.3 });
  kit.box(3, 262, 1, 9, 268, 7, 0);
  pyramid(kit, 6, 4, 268, 276, 3.2, 0.5, 0x3f7a66, 0.3);
  kit.use('zinc', 0xc8ccd0, { metal: 0.9 });
  kit.box(5.8, 276, 3.8, 6.2, 283, 4.2, 0);
}

function gothic(kit: Kit): void {
  const GREEN = 0x4f9078, STONE = 0xc9bd9c;
  pyramid(kit, 13, 1, 200, 232, 9.5, 1.4, GREEN, 0.3);
  kit.use('polymer', STONE, { glow: 0.8 });
  for (const [x, z] of square(13, 1, 12)) kit.box(x - 2.4, 194, z - 2.4, x + 2.4, 207, z + 2.4, 0);
  for (const [x, z] of square(13, 1, 9.5)) kit.box(x - 0.5, 200, z - 0.5, x + 0.5, 211, z + 0.5, 0);
  kit.box(3.5, 194, -8.5, 22.5, 200, 10.5, 0);
  for (const [x, z] of square(13, 1, 12)) pyramid(kit, x, z, 207, 217, 2.4, 0.15, GREEN, 0.3);
  kit.use('zinc', GREEN, { glow: 0.6 });
  kit.box(12, 232, 0, 14, 237, 2, 0);
  kit.use('zinc', 0xd9b75a, { metal: 1, glow: 1 });
  kit.box(12.8, 237, 0.8, 13.2, 243, 1.2, 0);
}

/** The slope of Citigroup Center, which faces downtown, over a square shaft. */
function slant(kit: Kit): void {
  const [x0, x1, z0, z1, y0, y1] = [-48.3, 1, -12.5, 30.4, 242, 279];
  kit.use('zinc', 0xd5dade, { metal: 0.7, rough: 0.35 });
  flat(kit, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z0], [x0, y1, z0]], [(x0 + x1) / 2, y0 - 20, z0]);
  flat(kit, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [(x0 + x1) / 2, y0, z1]);
  for (const x of [x0, x1]) flat(kit, [[x, y0, z0], [x, y0, z1], [x, y1, z0]], [(x0 + x1) / 2, y0, z0]);
  kit.use('enamel', 0x3a4650, { metal: 0.6 });
  for (let t = 0.08; t < 0.95; t += 0.09) flat(kit, [[x0 + 1, y0 + (y1 - y0) * t, z1 + (z0 - z1) * t + 0.15], [x1 - 1, y0 + (y1 - y0) * t, z1 + (z0 - z1) * t + 0.15], [x1 - 1, y0 + (y1 - y0) * (t + 0.02), z1 + (z0 - z1) * (t + 0.02) + 0.15], [x0 + 1, y0 + (y1 - y0) * (t + 0.02), z1 + (z0 - z1) * (t + 0.02) + 0.15]], [(x0 + x1) / 2, y0 - 20, z0]);
}

/** 432 Park: a white square tube with six square windows a side on every floor, and every thirteenth left open. */
function grid(kit: Kit, fine: boolean): void {
  const HALF = 14.25, FLOOR = 4.72, TOP = 425.5, WHITE = 0xd6d3cc;
  const o = square(0, 0, HALF);
  o.forEach((a, i) => {
    onWall(kit, a, o[(i + 1) % 4], () => {
      kit.use('concrete', WHITE);
      for (let y = 0; y < TOP; y += FLOOR) pane(kit, 0, y, HALF * 2, Math.min(TOP, y + 1.35), 0.4);
      for (let k = 0; k <= 6; k++) rib(kit, Math.max(0, k * 4.75 - 0.65), 0, Math.min(HALF * 2, k * 4.75 + 0.65), TOP, 0.45);
      kit.use('enamel', 0x0e1012);
      for (let j = 12; j * FLOOR < TOP - 12; j += 13) pane(kit, 0.6, j * FLOOR + 1.35, HALF * 2 - 0.6, (j + 2) * FLOOR, 0.3);
      if (!fine) { kit.use('enamel', 0x46525e, { metal: 0.6 }); pane(kit, 0, 0, HALF * 2, TOP, 0.05); }
    });
  });
  kit.use('concrete', 0x8a8780);
  kit.box(-HALF, TOP - 1, -HALF, HALF, TOP, HALF, 0);
}

export const wallStreet: Landmark = {
  build(b, h) { if (!b.far) return; piered(b, h, 230, 0xb5a88c, 0x6a6258, 3.2); wallCrown(b.kit); },
  far: { wall: 0xb5a88c, cut: 230 }, crown: wallCrown,
};
export const woolworth: Landmark = {
  build(b, h) { if (!b.far) return; piered(b, h, 194, 0xb4a886, 0x5c7a70, 2.8); gothic(b.kit); },
  far: { wall: 0xb4a886, cut: 194 }, crown: gothic,
};
export const citigroup: Landmark = {
  build(b, h) {
    if (!b.far) return;
    // Bands of aluminum and glass all around, and nothing else.
    for (const r of runs(h, 242) as Run[]) {
      onWall(b.kit, r.a, r.b, () => {
        b.kit.use('zinc', 0xc9ced2, { metal: 0.6, rough: 0.4 });
        for (let y = r.y0; y < r.y1 - 1; y += 3.9) pane(b.kit, 0, y, r.long, y + 1.8, 0.1);
        plain(b.kit, false)(0, r.y1 - 0.5, 0, r.long, r.y1 + 0.1, 0.2, 0);
      });
      glass(b, r, 0, r.long, r.y0, r.y1, 1.8, 3.9, 0x9aa2a8, r.seed, 0.35);
    }
    b.kit.use('concrete', 0x9a9c9c);
    lids(b.kit, h, 242);
    slant(b.kit);
  },
  far: { wall: 0xb9bec2, bay: 2, cut: 242 }, crown: slant,
};
export const parkGrid: Landmark = {
  build(b) {
    if (!b.far) return;
    grid(b.kit, true);
    const o = square(0, 0, 14.25);
    o.forEach((a, i) => b.windows.pane(a, o[(i + 1) % 4], 0, 424, { bay: 4.75, floor: 4.72, kind: 0, seed: i * 5, awake: 0.24, far: 1, wall: 0xd6d3cc }));
  },
  far: { none: true }, crown: (kit) => grid(kit, false),
};
export const rockefeller: Landmark = {
  build(b, h) { if (b.far) piered(b, h, 1e9, 0xaea492, 0x5a5750, 2.9); },
  far: { wall: 0xaea492, bay: 2.9 },
};
