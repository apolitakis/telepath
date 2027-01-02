import type { IslandHouse } from '../../../content/island/index.ts';
import type { Builder } from '../../../lab/art/grow/city.ts';
import { plain } from '../../../lab/art/grow/kit.ts';
import { pane } from '../../../lab/art/grow/newyork/tall.ts';
import { glass, lettering, lids, onWall, rib, runs, type Landmark, type Run } from './common.ts';

// Flatiron: a rusticated limestone base, a shaft of cream terracotta with swelling oriels around a curved prow, an arcaded capital and a deep cornice.
const STONE = 0xa39880, CLAY = 0xac946c, DEEP = 0x8a7250, FRAME = 0x2e3a34;
const BASE = 17.5, CAP = 68;

function part(b: Builder, r: Run, y0: number, y1: number, floor: number, tint: number, pier: number, sill: number, seed: number): void {
  const { long } = r, many = Math.max(1, Math.round(long / 2.25)), m = long / many, floors = Math.max(1, Math.round((y1 - y0) / floor)), f = (y1 - y0) / floors;
  const p = Math.min(pier, m * 0.45);
  onWall(b.kit, r.a, r.b, () => {
    b.kit.use('polymer', tint);
    for (let j = 0; j < floors; j++) pane(b.kit, 0, y0 + j * f, long, y0 + j * f + f * sill, 0.22);
    for (let i = 0; i <= many; i++) rib(b.kit, Math.max(0, i * m - p / 2), y0, Math.min(long, i * m + p / 2), y1, 0.28);
    // Frames of dark green, one upright and one bar in each window.
    b.kit.use('enamel', FRAME);
    if (m > 1.5) for (let i = 0; i < many; i++) pane(b.kit, (i + 0.5) * m - 0.05, y0, (i + 0.5) * m + 0.05, y1, 0.06);
  });
  glass(b, r, 0, long, y0, y1, m, f, FRAME, seed, 0.28);
}

function wall(b: Builder, r: Run): void {
  const { long, seed } = r;
  part(b, r, 4.8, BASE, 4.2, STONE, 0.9, 0.3, seed);
  part(b, r, BASE, CAP, 3.6, CLAY, 0.8, 0.28, seed + 100);
  part(b, r, CAP, r.y1 - 2.4, 4.6, DEEP, 0.95, 0.2, seed + 200);
  onWall(b.kit, r.a, r.b, () => {
    const kit = b.kit, box = plain(kit, false);
    // Joints cut into the base.
    kit.use('polymer', STONE);
    for (let y = 5.4; y < BASE; y += 0.95) pane(kit, 0, y, long, y + 0.5, 0.31);
    // The shop floor under its sill.
    kit.use('enamel', 0x171a18, { rough: 0.2 });
    pane(kit, 0, 0, long, 4.8, 0.06);
    kit.use('enamel', 0xffd9a0, { glow: 1.4 });
    pane(kit, 0.2, 0.7, long - 0.2, 3.4, 0.09);
    kit.use('polymer', STONE);
    const many = Math.max(1, Math.round(long / 4.5));
    for (let i = 0; i <= many; i++) rib(kit, Math.max(0, (i * long) / many - 0.35), 0, Math.min(long, (i * long) / many + 0.35), 4.8, 0.4);
    box(0, 4.2, 0, long, 5, 0.6, 0);
    // The belts between the three parts.
    for (const [y, h, out] of [[BASE - 0.4, 0.9, 0.75], [BASE + 3.4, 0.4, 0.5], [CAP - 3.9, 0.4, 0.5], [CAP - 0.5, 0.9, 0.7]]) { kit.use('polymer', CLAY); box(0, y, 0, long, y + h, out, 0); }
    // Oriels on the long sides: three bays that swell out over eight floors.
    if (long > 20) for (let s = 8; s + 6.75 < long - 5; s += 13.5) {
      kit.use('polymer', CLAY);
      for (let y = BASE + 7; y < CAP - 8; y += 3.6) for (const [x, w, out] of [[0, 1.6, 0.55], [1.6, 3.5, 0.95], [5.1, 1.6, 0.55]]) rib(kit, s + x, y, s + x + w, y + 1.1, out);
      for (const x of [0, 1.6, 3.35, 5.1, 6.7]) rib(kit, s + x - 0.12, BASE + 7, s + x + 0.12, CAP - 5, x === 0 || x > 6 ? 0.55 : 0.98);
    }
    // Round heads over the top floor.
    kit.use('polymer', CLAY);
    const bays = Math.max(1, Math.round(long / 2.25)), m = long / bays;
    for (let i = 0; i < bays; i++) for (let k = 0; k <= 5; k++) {
      const [t, u] = [(k / 6) * Math.PI, ((k + 1) / 6) * Math.PI], x = (i + 0.5) * m, rad = m * 0.3, y = r.y1 - 3.9;
      kit.face(...([[x - Math.cos(t) * rad, y + Math.sin(t) * rad], [x - Math.cos(u) * rad, y + Math.sin(u) * rad], [x - Math.cos(u) * rad, y + 1.6], [x - Math.cos(t) * rad, y + 1.6]] as const).map(([px, py]) => kit.vertex(px, py, 0.33, 0, 0, 1)));
    }
    // The cornice.
    for (const [y, h, out] of [[r.y1 - 2.4, 0.9, 0.5], [r.y1 - 0.9, 0.45, 1.3], [r.y1 - 0.45, 0.45, 1.75], [r.y1, 1.1, 0.35]]) { kit.use('polymer', y < r.y1 ? CLAY : STONE); box(-out * 0.6, y, -0.3, long + out * 0.6, y + h, out, 0); }
    kit.use('polymer', DEEP);
    for (let x = 0.3; x < long - 0.2; x += 0.75) box(x, r.y1 - 1.55, 0, x + 0.28, r.y1 - 0.9, 1.15, 0);
  });
  if (b.near) onWall(b.fine, r.a, r.b, () => {
    const kit = b.fine, bays = Math.max(1, Math.round(long / 2.25));
    kit.use('polymer', CLAY);
    // Carved bosses under every window of the shaft's lowest and highest floors.
    for (let i = 0; i < bays; i++) for (const y of [BASE + 0.6, BASE + 4.2, CAP - 3]) kit.box(((i + 0.5) * long) / bays - 0.4, y, 0.25, ((i + 0.5) * long) / bays + 0.4, y + 0.5, 0.4, 0.06);
  });
}

function build(b: Builder, h: IslandHouse): void {
  // The first tier alone is the whole of it: the two over it are only its roof.
  const all = runs({ ...h, tiers: [h.tiers[0]] });
  if (b.far) {
    for (const r of all) wall(b, r);
    b.kit.use('concrete', 0x8d8676);
    lids(b.kit, { ...h, tiers: [h.tiers[0]] });
    const door = all.filter((r) => r.long > 2.5).toSorted((p, q) => (p.a[1] + p.b[1]) - (q.a[1] + q.b[1])).at(-1);
    if (door) onWall(b.kit, door.a, door.b, () => {
      b.kit.use('zinc', 0x6a5230, { metal: 1, rough: 0.4, glow: 0.3 });
      lettering(b.kit, 'FLATIRON', door.long / 2, 4.3, 0.62, Math.min(0.55, door.long / 7));
    });
  }
}

export const flatiron: Landmark = { build, far: { wall: CLAY, bay: 2.25 } };
