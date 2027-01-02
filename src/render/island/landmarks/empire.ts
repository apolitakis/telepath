import type { IslandHouse } from '../../../content/island/index.ts';
import type { Builder } from '../../../lab/art/grow/city.ts';
import { plain, type Kit } from '../../../lab/art/grow/kit.ts';
import { pane } from '../../../lab/art/grow/newyork/tall.ts';
import { glass, lettering, lids, onRun, onWall, rib, runs, type Landmark, type Run } from './common.ts';

// Empire State Building: limestone piers between bands of windows with steel mullions and dark spandrels, setbacks, the mooring mast with its glass wings and the antenna.
const STONE = 0xc2b9a6, STEEL = 0xd4d8da, DARK = 0x45474a, FLOOR = 3.72, DECK = 320;
/** The middle of the shaft. */
const CX = 3.9, CZ = 1.65;

function wall(b: Builder, r: Run): void {
  const { long, y0, y1, seed } = r, many = Math.max(1, Math.round(long / 4.9)), m = long / many, pier = Math.min(1.5, m * 0.34);
  const base = y0 < 0.5, foot = base ? 5 : y0, floors = Math.max(1, Math.round((y1 - foot) / FLOOR)), f = (y1 - foot) / floors;
  const lit = y0 >= 250 || y1 > 300;
  if (b.far) onWall(b.kit, r.a, r.b, () => {
    const kit = b.kit;
    // Spandrels of dark metal between the windows of one floor and the next, each floor in one piece behind the piers.
    kit.use('enamel', DARK, { metal: 0.5, rough: 0.7 });
    for (let j = 0; j < floors; j++) pane(kit, 0, foot + j * f, long, foot + j * f + f * 0.34, 0.05);
    for (let i = 0; i < many; i++) {
      const x0 = i * m + pier / 2, x1 = (i + 1) * m - pier / 2;
      kit.use('zinc', STEEL, { metal: 0.9, rough: 0.3, glow: lit ? 0.25 : 0 });
      for (const k of m > 4 ? [1, 2] : [1]) { const x = x0 + ((x1 - x0) * k) / (m > 4 ? 3 : 2); pane(kit, x - 0.07, foot, x + 0.07, y1 - 0.5, 0.16); }
    }
    kit.use('polymer', STONE, { glow: lit ? (y0 >= 288 ? 1.1 : 0.55) : 0 });
    for (let i = 0; i <= many; i++) rib(kit, Math.max(0, i * m - pier / 2), base ? 0 : y0, Math.min(long, i * m + pier / 2), y1 + (i > 0 && i < many ? 0.9 : 0.4), 0.32);
    // The flat band under the roof of a setback.
    rib(kit, 0, y1 - 1.1, long, y1 + 0.15, 0.24);
    if (base) { rib(kit, 0, 0, long, 0.9, 0.4); rib(kit, 0, 4.2, long, 5.1, 0.45); }
  });
  if (b.far) for (let i = 0; i < many; i++) glass(b, r, i * m + pier / 2, (i + 1) * m - pier / 2, foot, y1 - 0.5, (m - pier) / (m > 4 ? 3 : 2), f, 0x2b2f33, seed + i * 7, 0.34);
  if (b.far && base) glass(b, r, 0.4, long - 0.4, 0.9, 4.2, 2.4, 3.3, 0x2a2620, seed, 0.8);
  // Carved panels and sills for who stands near.
  if (b.near && base) onWall(b.fine, r.a, r.b, () => {
    b.fine.use('zinc', STEEL, { metal: 1, rough: 0.35 });
    for (let x = 0.4; x < long - 0.4; x += 2.4) b.fine.box(x - 0.05, 0.9, 0, x + 0.05, 4.2, 0.2, 0.01);
  });
}

/** The three tall windows and doors on Fifth Avenue. */
function entrance(b: Builder, r: Run): void {
  const mid = r.long / 2;
  if (b.far) onWall(b.kit, r.a, r.b, () => {
    const kit = b.kit, box = plain(kit, true);
    kit.use('polymer', 0xd2c9b4);
    box(mid - 10, 0, 0.3, mid + 10, 1.2, 1.1, 0.04);
    for (const x of [-9, -3, 3, 9]) box(mid + x - 0.8, 0, 0.3, mid + x + 0.8, 17.2, 1.1, 0.05);
    box(mid - 9.8, 16, 0.3, mid + 9.8, 19, 1.2, 0.05);
    for (const x of [-9, 9]) { box(mid + x - 1.1, 19, 0.3, mid + x + 1.1, 21.4, 1.3, 0.2); box(mid + x - 0.5, 21.4, 0.5, mid + x + 0.5, 22.8, 1.5, 0.3); }
    for (const x of [-6, 0, 6]) {
      kit.use('enamel', 0x101418, { rough: 0.08 });
      box(mid + x - 2.2, 4.4, 0.3, mid + x + 2.2, 16, 0.5, 0);
      kit.use('polymer', 0xffd59a, { glow: 2.2 });
      box(mid + x - 2.2, 0.3, 0.3, mid + x + 2.2, 4, 0.52, 0);
      kit.use('zinc', STEEL, { metal: 1, rough: 0.3 });
      for (const k of [-2.2, -0.75, 0.75, 2.2]) box(mid + x + k - 0.08, 0, 0.5, mid + x + k + 0.08, 16, 0.75, 0.02);
      for (const y of [4, 6.8, 9.6, 12.4, 15.9]) box(mid + x - 2.2, y, 0.5, mid + x + 2.2, y + 0.16, 0.68, 0);
    }
    kit.use('zinc', 0xc7a461, { metal: 1, rough: 0.35, glow: 0.4 });
    lettering(kit, 'EMPIRE STATE', mid, 17, 1.2, 1.4);
  });
}

/** The mooring mast over the 86th floor, its glass wings, the drum of the 102nd floor and the antenna. Used near and far. */
function mast(kit: Kit): void {
  const box = (half: number, y0: number, y1: number, dx = 0, dz = 0, thin = half): void => { kit.box(CX + dx - half, y0, CZ + dz - thin, CX + dx + half, y1, CZ + dz + thin, 0); };
  kit.use('polymer', STONE, { glow: 1.2 });
  box(7.5, DECK, DECK + 5);
  kit.use('zinc', STEEL, { metal: 0.85, rough: 0.35, glow: 0.9 });
  box(4.6, DECK + 5, 362);
  // Four wings of glass and steel that step in as they rise.
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [out, top] of [[7.4, 338], [6.4, 350], [5.5, 358]]) {
    const deep = Math.abs(dx) ? 1.1 : (out - 4.4) / 2, wide = Math.abs(dx) ? (out - 4.4) / 2 : 1.1, at = (out + 4.4) / 2;
    box(wide, DECK + 5, top, dx * at, dz * at, deep);
  }
  kit.use('enamel', 0x1a2630, { metal: 0.3, rough: 0.1, glow: 0 });
  for (const s of [-1, 1]) { kit.box(CX - 1.6, 327, CZ + s * 4.55, CX + 1.6, 360, CZ + s * 4.68, 0); kit.box(CX + s * 4.55, 327, CZ - 1.6, CX + s * 4.68, 360, CZ + 1.6, 0); }
  kit.use('zinc', STEEL, { metal: 0.85, rough: 0.3, glow: 1.1 });
  kit.spin([[6, 0], [6, 1], [4.6, 1.4], [4.6, 4], [5.4, 4.2], [5.4, 5.4], [4.2, 5.8], [4.2, 9], [3, 11], [2.4, 14], [1.2, 16], [1.1, 19]], CX, 362, CZ, 14);
  kit.use('enamel', 0xffe6b0, { glow: 3 });
  kit.spin([[4.68, 0], [4.68, 1.6]], CX, 364, CZ, 14);
  kit.use('zinc', 0x9aa0a4, { metal: 0.9, rough: 0.5 });
  for (const [r, y0, y1] of [[1.1, 381, 400], [0.75, 400, 422], [0.4, 422, 438], [0.16, 438, 443]]) {
    box(r, y0, y1);
    box(r + 0.9, y1 - 1.4, y1 - 0.9);
  }
  kit.use('enamel', 0xff2a20, { glow: 25 });
  for (const y of [400, 422, 443]) box(0.25, y, y + 0.5);
}

function build(b: Builder, h: IslandHouse): void {
  const all = runs(h, DECK);
  // Fifth Avenue is to the east: the longest wall of the base that looks that way.
  const front = all.filter((r) => r.y0 < 0.5 && r.y1 <= 20 && (r.b[1] - r.a[1]) / r.long < -0.9).toSorted((p, q) => q.a[0] - p.a[0] || q.long - p.long)[0];
  for (const r of all) wall(b, r);
  if (front) entrance(b, front);
  if (b.far) {
    b.kit.use('concrete', 0x8a857a);
    lids(b.kit, h, DECK);
    mast(b.kit);
  }
  // The deck of the 86th floor: a stone parapet and a high fence with bent tops.
  const t = h.tiers.filter((q) => q.y1 >= DECK - 0.5 && q.y1 <= DECK + 0.5)[0];
  if (!t) return;
  for (const q of t.rings) for (let k = 0; k < q.at.length; k += 2) {
    const a: [number, number] = [q.at[k], q.at[k + 1]], c: [number, number] = [q.at[(k + 2) % q.at.length], q.at[(k + 3) % q.at.length]];
    const r: Run = { a, b: c, long: Math.hypot(c[0] - a[0], c[1] - a[1]), y0: DECK, y1: DECK, seed: 0 };
    if (b.far) onWall(b.kit, a, c, () => {
      b.kit.use('polymer', STONE, { glow: 0.8 });
      plain(b.kit, true)(0, DECK, -0.4, r.long, DECK + 1.1, 0.15, 0);
      b.kit.use('zinc', 0xb8bcc0, { metal: 0.9, rough: 0.4 });
      plain(b.kit, true)(0, DECK + 2.6, -0.28, r.long, DECK + 2.72, -0.16, 0);
    });
    if (b.near) for (let s = 0.2; s < r.long; s += 0.3) {
      const [x, z] = onRun(r, s), [nx, nz] = [-(c[1] - a[1]) / r.long, (c[0] - a[0]) / r.long];
      b.fine.use('zinc', 0xb8bcc0, { metal: 0.9, rough: 0.4 }).tube([[x - nx * 0.2, DECK + 1.1, z - nz * 0.2], [x - nx * 0.2, DECK + 2.7, z - nz * 0.2], [x - nx * 0.75, DECK + 3.1, z - nz * 0.75]], 0.035, 4, 0.2, false);
    }
  }
}

export const empire: Landmark = {
  build,
  far: { wall: STONE, bay: 4.9, cut: DECK },
  crown(kit) {
    // The floodlit setbacks under the deck, and the mast.
    kit.use('polymer', STONE, { glow: 0.7 });
    for (const [x0, x1, z0, z1, y0, y1] of [[-22.3, 30.1, -17.2, 20.5, 255, 290], [-18.7, 27, -12.9, 16.4, 290, 320]]) {
      const o: [number, number][] = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
      o.forEach((a, i) => {
        const b = o[(i + 1) % 4], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        onWall(kit, a, b, () => {
          for (let x = 0; x < long - 1; x += 4.9) pane(kit, x, y0, x + 1.5, y1, 0.3);
          pane(kit, 0, y1 - 1.5, long, y1, 0.32);
        });
      });
    }
    mast(kit);
  },
};
