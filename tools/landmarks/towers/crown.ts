import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasPot, hasTree, loft, rail, ring } from '../things.ts';

/** After the Chrysler Building in New York: brick in steps, eagles at the corners, and a crown of steel arches. */
const FLOOR = 3.8;
interface Stage { y0: number; floors: number; x: number; z: number }
const STAGES: Stage[] = [{ y0: 11, floors: 13, x: 45, z: 45 }, { y0: 60.4, floors: 10, x: 33, z: 39 }, { y0: 98.4, floors: 8, x: 24, z: 27 }, { y0: 128.8, floors: 24, x: 18, z: 18 }];
const CLUB = 222, TOP = 230.6, IN = 16.5;
const GOLD = 0xc89a48, WARM = 0xffd6a0;

export function build(m: Mason): void {
  m.pen.dirt = 0.25;
  hasTree(m, 'tree', 7.5, 71, 0.17, 3000, 75);
  hasPot(m, 'palm', 21, 2.4, 0x1c1a18);
  parts(m);
  steps(m);
  foot(m);
  lobby(m);
  crown(m);
  for (let i = 0; i < 4; i++) m.copy('eagle', ...corner(i), 45 + i * 90, 0xffffff, [1.3, 1.3, 1.3]);
  club(m);
}
const corner = (i: number): [number, number, number] => { const a = ((45 + i * 90) * Math.PI) / 180; return [Math.sin(a) * 33, CLUB - 1.5, Math.cos(a) * 33]; };

function parts(m: Mason): void {
  // Two bays and two floors of wall: piers of pale brick, dark panels with a zigzag, windows with cross bars.
  const wall = (near: boolean) => (): void => {
    const H = FLOOR * 2;
    m.use('brick', 0xffffff, { dirt: 0.3 });
    for (const x of [0, 3]) m.box(x - 0.42, 0, -0.5, x + 0.42, H, 0, near ? 0.02 : 0, 'zyY');
    if (near) for (const x of [0, 3]) m.box(x - 0.14, 0, 0, x + 0.14, H, 0.14, 0.02, 'zyY');
    for (const y of [0, FLOOR]) {
      m.use('painted', 0x23262a, { dirt: 0.3, rough: 0.8 }).box(0.42, y, -0.4, 2.58, y + 1.25, -0.3, 0, 'zxXyY').box(3.42, y, -0.4, 5.58, y + 1.25, -0.3, 0, 'zxXyY');
      if (!near) continue;
      m.use('steel', 0x9a9c9e, { dirt: 0.2 });
      for (const x of [0.42, 3.42]) {
        for (let i = 0; i < 6; i++) m.beam([x + i * 0.36, y + (i % 2 ? 0.92 : 0.38), -0.28], [x + (i + 1) * 0.36, y + (i % 2 ? 0.38 : 0.92), -0.28], 0.05, 0.05, 0, 0);
        m.box(x, y + 0.1, -0.31, x + 2.16, y + 0.15, -0.26, 0, 'z').box(x, y + 1.12, -0.31, x + 2.16, y + 1.17, -0.26, 0, 'z');
      }
      m.use('granite', 0x8a867e, { dirt: 0.3 }).box(0.42, y + 1.25, -0.42, 2.58, y + 1.33, -0.16, 0.01, 'zxX').box(3.42, y + 1.25, -0.42, 5.58, y + 1.33, -0.16, 0.01, 'zxX');
      m.use('painted', 0x181a1c, { dirt: 0.1 });
      for (const x of [0.42, 3.42]) { for (const k of [0, 1.05, 2.1]) m.box(x + k, y + 1.3, -0.4, x + k + 0.06, y + FLOOR, -0.33, 0, 'zyY'); m.box(x, y + 2.5, -0.4, x + 2.16, y + 2.56, -0.33, 0, 'zxX'); }
    }
  };
  m.part('wall', 105, wall(true), wall(false));
  m.part('flood', 200, () => { m.use('painted', 0x202224).box(-0.3, 0, -0.2, 0.3, 0.3, 0.2, 0.03); m.light(WARM, 14, 1).box(-0.26, 0.3, -0.16, 0.26, 0.31, 0.16, 0, 'y'); });
  // A wheel cap with wings, from the days of cars with petrol.
  m.part('cap', 240, () => {
    m.use('steel', 0xd0d4d6, { dirt: 0.12, rough: 0.5 });
    m.put(0, 0, 0, 0, () => m.spin([[0.01, 0.34], [0.22, 0.32], [0.3, 0.2], [0.62, 0.22], [0.7, 0.1], [0.98, 0.12], [1.05, 0]].toReversed() as [number, number][], 0, 0, 0, 30), 90);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.beam([s * 1, 0.5 - i * 0.28, 0.06], [s * (2.7 - i * 0.35), 0.72 - i * 0.3, 0.06], 0.14, 0.2);
  }, () => m.use('steel', 0xd0d4d6).box(-0.9, -0.9, 0, 0.9, 0.9, 0.2, 0));
  m.part('eagle', 420, () => eagle(m), 'same');
  m.part('seat', 60, () => {
    m.use('leather', 0xffffff, { dirt: 0.05, rough: 0.8 }).box(-0.36, 0.16, -0.34, 0.36, 0.44, 0.34, 0.07);
    m.sheet(26, 8, (s, t) => { const a = -2.1 + s * 4.2, r = 0.47 + Math.sin(t * Math.PI) * 0.05; return [Math.sin(a) * r, 0.1 + t * (0.78 - 0.24 * Math.abs(s - 0.5) * 2), -Math.cos(a) * r * 0.95]; }, true, 0.09);
    m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.5 }).sheet(26, 1, (s, t) => { const a = -2.1 + s * 4.2; return [Math.sin(a) * 0.56, 0.05 + t * 0.05, -Math.cos(a) * 0.54]; }, true);
  }, () => m.use('leather', 0xffffff).box(-0.5, 0.05, -0.5, 0.5, 0.8, 0.4, 0));
  m.part('table', 60, () => {
    m.use('marble', 0x24221f, { dirt: 0 }).spin([[0.01, 0.7], [0.44, 0.7], [0.45, 0.715], [0.44, 0.73], [0.01, 0.73]], 0, 0, 0, 32);
    m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.45 }).spin([[0.28, 0], [0.28, 0.02], [0.05, 0.05], [0.04, 0.64], [0.16, 0.7]].toReversed() as [number, number][], 0, 0, 0, 24);
    m.spin([[0.05, 0.73], [0.05, 0.745], [0.012, 0.755], [0.012, 0.94]].toReversed() as [number, number][], 0.12, 0, 0, 14);
    m.light(0xffbe74, 3, 22).spin([[0.095, 0.9], [0.05, 1.03]].toReversed() as [number, number][], 0.12, 0, 0, 18).spin([[0.05, 1.03], [0.095, 0.9]].toReversed() as [number, number][], 0.12, 0, 0, 18);
    for (const [x, z] of [[-0.16, 0.14], [-0.1, -0.2]]) { m.pane([x - 0.03, 0.8, z], [x + 0.03, 0.8, z], [x + 0.04, 0.9, z], [x - 0.04, 0.9, z]); m.use('paint', 0xd8d4c8, { dirt: 0, rough: 0.2 }).spin([[0.03, 0.73], [0.03, 0.735], [0.004, 0.74], [0.004, 0.8]].toReversed() as [number, number][], x, 0, z, 12).spin([[0.01, 0.8], [0.032, 0.83]], x, 0, z, 12); }
  }, 'same');
  m.part('stool', 60, () => { m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.45 }).spin([[0.2, 0], [0.2, 0.02], [0.03, 0.04], [0.03, 0.66], [0.17, 0.68]].toReversed() as [number, number][], 0, 0, 0, 20); m.spin([[0.17, 0.25], [0.18, 0.265], [0.17, 0.28]].toReversed() as [number, number][], 0, 0, 0, 20); m.use('leather', 0x7c1c1c, { dirt: 0 }).spin([[0.19, 0.67], [0.2, 0.72], [0.18, 0.77], [0.01, 0.78]].toReversed() as [number, number][], 0, 0, 0, 22); });
}

/** A head, a folded pair of wings, all in plates of steel, leaning out over the drop along +z. */
function eagle(m: Mason): void {
  const S = { dirt: 0.14, rough: 0.55 } as const;
  m.use('steel', 0xc4cacd, S);
  // The neck comes out of the corner like a beam and turns into a head.
  loft(m, [{ at: [0, 0.2, -3.4], w: 1.5, h: 1.35, sq: 5 }, { at: [0, 0.5, -1.4], w: 1.35, h: 1.25, sq: 4 }, { at: [0, 0.95, 0.4], w: 1.05, h: 1.08, sq: 3 }, { at: [0, 1.25, 1.7], w: 0.86, h: 0.84, sq: 2.6 }, { at: [0, 1.28, 2.5], w: 0.62, h: 0.56, sq: 2.4 }, { at: [0, 1.2, 2.9], w: 0.4, h: 0.38, sq: 2.3 }], 36, 7);
  // Brow, eyes, beak.
  for (const s of [-1, 1]) {
    loft(m, [{ at: [s * 0.62, 1.95, 0.9], w: 0.14, h: 0.05 }, { at: [s * 0.62, 1.86, 1.7], w: 0.24, h: 0.12, sq: 3 }, { at: [s * 0.4, 1.66, 2.55], w: 0.2, h: 0.1, sq: 3 }, { at: [s * 0.22, 1.5, 2.95], w: 0.08, h: 0.05 }], 14, 5);
    m.use('painted', 0x08090a, { dirt: 0, rough: 0.25 }).put(s * 0.66, 1.58, 2, s * 74, () => m.spin([[0.01, 0.07], [0.1, 0.05], [0.15, 0]].toReversed() as [number, number][], 0, 0, 0, 20), 90);
    m.use('steel', 0xe0e4e6, { dirt: 0.05, rough: 0.4 }).put(s * 0.655, 1.58, 1.99, s * 74, () => m.spin([[0.15, 0], [0.15, 0.05], [0.2, 0.05], [0.22, 0]].toReversed() as [number, number][], 0, 0, 0, 20), 90);
    m.use('steel', 0xc4cacd, S);
  }
  m.use('steel', 0xd8dde0, { dirt: 0.08, rough: 0.45 });
  loft(m, [{ at: [0, 1.28, 2.6], w: 0.46, h: 0.34, sq: 2.6 }, { at: [0, 1.3, 3.15], w: 0.34, h: 0.3, sq: 2.4 }, { at: [0, 1.12, 3.65], w: 0.2, h: 0.2 }, { at: [0, 0.72, 3.86], w: 0.07, h: 0.1 }, { at: [0, 0.5, 3.84], w: 0.015, h: 0.02 }], 20, 6);
  loft(m, [{ at: [0, 0.9, 2.5], w: 0.36, h: 0.16, sq: 2.6 }, { at: [0, 0.84, 3.1], w: 0.24, h: 0.12 }, { at: [0, 0.82, 3.5], w: 0.06, h: 0.04 }], 16, 5);
  // Feathers: plates that overlap, row upon row, down the neck and along the wings.
  m.use('steel', 0xb4babd, S);
  const plate = (x: number, y: number, z: number, turn: number, tilt: number, roll: number, w: number, l: number): void => m.put(x, y, z, turn, () => {
    m.sheet(4, 5, (s, t) => { const q = w * (t < 0.6 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.42) ** 2))); return [(s - 0.5) * 2 * q, 0.03 - 0.06 * (2 * s - 1) ** 2, -t * l]; }, true, 0.03);
  }, tilt, roll);
  for (let row = 0; row < 8; row++) {
    const z = 1.5 - row * 0.5, t = Math.max(0, Math.min(1, (1.7 - z) / 5)), w = 0.9 + t * 0.62, h = 0.88 + t * 0.48, cy = 1.22 - t * 1.05;
    for (let i = -4; i <= 4; i++) { const a = (i / 4) * 1.85 + (row % 2) * 0.22, [sx, sy] = [Math.sin(a), Math.cos(a)], k = 1 / (Math.abs(sx) ** 3.4 + Math.abs(sy) ** 3.4) ** (1 / 3.4); plate(sx * k * w, cy + sy * k * h, z, 0, 6, (-a * 180) / Math.PI, 0.27, 0.78); }
  }
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) m.beam([s * (1.5 + row * 0.16), 0.9 - row * 0.6 - i * 0.05, -0.4 - i * 0.16 - row * 0.3], [s * (1.9 + i * 0.28 + row * 0.1), 1.5 - row * 0.75 - i * 0.2, -3.2 - i * 0.22], 0.08, 0.34, 0, 0.02);
}

/** Four boxes of brick, one on another, each with a walk around it and lamps that wash the next. */
function steps(m: Mason): void {
  STAGES.forEach((s, k) => {
    const y1 = s.y0 + s.floors * FLOOR;
    const tint = [0x8e8a84, 0x9a968e, 0xa8a49a, 0xb4b0a6][k];
    for (let side = 0; side < 4; side++) {
      const [w, d] = side % 2 ? [s.z, s.x] : [s.x, s.z];
      m.put(0, 0, 0, side * 90, () => {
        m.glass([-w, s.y0, d - 0.38], [w, s.y0, d - 0.38], [w, y1, d - 0.38], [-w, y1, d - 0.38], { bay: 3, floor: FLOOR, kind: 0, seed: 400 + k * 10 + side, awake: 0.36, far: 1, wall: 0x4a4038, post: 0.05, slab: 0.1, deep: 8 }, 0, 0);
        for (let f = 0; f < s.floors; f += 2) for (let x = -w; x < w - 1; x += 6) m.copy('wall', x, s.y0 + f * FLOOR, d, 0, tint, [1, f + 1 === s.floors ? 0.5 : 1, 1]);
      });
    }
    m.section('steps', 1e9, 2.4, () => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.use('brick', tint, { dirt: 0.3 }).box(sx * s.x - 1.1, s.y0, sz * s.z - 1.1, sx * s.x + 1.1, k < 3 ? y1 + 2.4 : y1 - 1.5, sz * s.z + 1.1, 0.06, 'y');
      if (k === 3) return;
      const P = 0.25;
      m.use('brick', tint, { dirt: 0.35 });
      const [a, b] = [s.x + P, s.z + P];
      m.box(-a, y1, b - 0.5, a, y1 + 1.3, b, 0.04).box(-a, y1, -b, a, y1 + 1.3, -b + 0.5, 0.04).box(a - 0.5, y1, -b, a, y1 + 1.3, b, 0.04).box(-a, y1, -b, -a + 0.5, y1 + 1.3, b, 0.04);
      m.use('granite', 0x35332f, { dirt: 0.3 }).box(-a - 0.1, y1 + 1.3, b - 0.6, a + 0.1, y1 + 1.48, b + 0.1, 0.03).box(-a - 0.1, y1 + 1.3, -b - 0.1, a + 0.1, y1 + 1.48, -b + 0.6, 0.03).box(a - 0.6, y1 + 1.3, -b - 0.1, a + 0.1, y1 + 1.48, b + 0.1, 0.03).box(-a - 0.1, y1 + 1.3, -b - 0.1, -a + 0.6, y1 + 1.48, b + 0.1, 0.03);
      m.use('paving', 0x6c6a66, { kind: 'wet', dirt: 0.4 }).plate(rect(-s.x, -s.z, s.x, s.z), y1 + 0.04);
    });
    // Lamps on the walk that light the wall above it.
    if (k < 3) for (let side = 0; side < 4; side++) {
      const next = STAGES[k + 1], [w, d] = side % 2 ? [next.z, next.x] : [next.x, next.z];
      m.put(0, 0, 0, side * 90, () => { for (let x = -w + 3; x < w; x += 6) { m.copy('flood', x, y1 + 0.04, d + 1.9); m.flood(x, y1 + 0.4, d + 1.9, [0, 1, -0.32], WARM, k === 2 ? 240 : 150, 0.5); } });
    }
  });
  // Caps of steel in the brick, where the last step begins.
  for (let side = 0; side < 4; side++) m.put(0, 0, 0, side * 90, () => { for (const x of [-15, -9, -3, 3, 9, 15]) m.copy('cap', x, 128.8 + 10 * FLOOR + 0.6, 18.1); m.section('steps', 1e9, 2.4, () => { m.use('painted', 0x2c2e32, { dirt: 0.3 }).box(-17, 128.8 + 9.8 * FLOOR, 17.6, 17, 128.8 + 10.5 * FLOOR, 18.08, 0.01); }); });
}

/** Black stone at the street, tall shop windows, and one door three floors high. */
function foot(m: Mason): void {
  const rnd = dice(6), [X, Z] = [46, 46], H = 11;
  m.section('ground', 900, 1.1, () => m.use('paving', 0x86827c, { kind: 'wet', dirt: 0.35 }).plate(rect(-50, -51, 50, 51), 0));
  m.section('foot', 900, 0.9, () => {
    for (let side = 0; side < 4; side++) m.put(0, 0, 0, side * 90, () => {
      const d = side % 2 ? X : Z;
      m.use('granite', 0x1d1c1e, { dirt: 0.15, rough: 0.9 });
      for (let x = -42; x <= 42; x += 12) if (side || Math.abs(x) > 7) m.box(x - 4.1 + 6 - 1.9, 0, d - 1, x + 6 + 1.9 - 2.1, H - 1.4, d + 0.25, 0.05, 'yz');
      m.box(-46.2, H - 1.5, d - 1, 46.2, H + 0.4, d + 0.35, 0.05, 'z');
      for (const sx of [-1, 1]) m.box(sx * 46.2 - (sx > 0 ? 3.8 : 0), 0, d - 1, sx * 46.2 + (sx > 0 ? 0 : 3.8), H - 1.4, d + 0.25, 0.05, 'yz');
      m.use('steel', 0xc8ccce, { dirt: 0.15 }).box(-46.2, H - 1.2, d + 0.34, 46.2, H - 1.1, d + 0.4, 0.01);
      for (let x = -45; x < 46; x += 1.5) m.beam([x - 0.75, H - 0.9, d + 0.37], [x, H - 0.1, d + 0.37], 0.06, 0.06, 0, 0).beam([x, H - 0.1, d + 0.37], [x + 0.75, H - 0.9, d + 0.37], 0.06, 0.06, 0, 0);
      for (let x = -42; x < 42; x += 12) { const mid = x + 4.05; if (!side && Math.abs(mid) < 12) continue; if (rnd() < 2) m.glass([mid - 4, 0.5, d - 0.4], [mid + 4, 0.5, d - 0.4], [mid + 4, H - 1.5, d - 0.4], [mid - 4, H - 1.5, d - 0.4], { bay: 4, floor: 4.5, kind: 0, seed: 480 + side, awake: 0.85, far: 1, wall: 0x5a4430, post: 0.03, slab: 0.05, deep: 7 }, x, 0); }
      for (let x = -42; x < 42; x += 12) { if (!side && Math.abs(x) < 8) continue; m.light(WARM, 4, 22).box(x + 1.9, 4.4, d + 0.26, x + 2.1, 6.8, d + 0.42, 0, 'z'); m.use('steel', 0xc8ccce, { dirt: 0.1 }).box(x + 1.8, 4.2, d + 0.25, x + 2.2, 4.4, d + 0.46, 0.02).box(x + 1.8, 6.8, d + 0.25, x + 2.2, 7, d + 0.46, 0.02); }
    });
    // The portal: a frame that steps inward, with a zigzag of light above the doors.
    for (let i = 0; i < 4; i++) { const w = 8.6 - i * 0.75, top = 17 - i * 1.5, z = Z + 1.2 - i * 0.5; m.use('granite', i % 2 ? 0x2c2a2c : 0x171618, { dirt: 0.12, rough: 0.8 }).box(-w - 0.8, 0, z - 1.6, -w, top, z, 0.03, 'yz').box(w, 0, z - 1.6, w + 0.8, top, z, 0.03, 'yz').box(-w - 0.8, top, z - 1.6, w + 0.8, top + 1.5, z, 0.03, 'z'); m.light(GOLD, 2.6, 3).box(-w, 0.1, z - 0.06, -w + 0.04, top, z - 0.02, 0).box(w - 0.04, 0.1, z - 0.06, w, top, z - 0.02, 0).box(-w, top - 0.04, z - 0.06, w, top, z - 0.02, 0); }
    const z = Z - 1.2, w = 6.35;
    m.use('paint', GOLD, { dirt: 0.06, metal: 0.9, rough: 0.5 });
    for (const x of [-w, -4.2, -2.1, 0, 2.1, 4.2, w]) m.box(x - 0.07, 0, z - 0.1, x + 0.07, 12.4, z + 0.1, 0.012);
    for (const y of [2.6, 5]) m.box(-w, y - 0.07, z - 0.12, w, y + 0.07, z + 0.12, 0.012);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = -w + i * (w / 3), y = 5.6 + r * 1.75; m.beam([x, y, z], [x + w / 6, y + 1.3, z], 0.1, 0.1, 0, 0).beam([x + w / 6, y + 1.3, z], [x + w / 3, y, z], 0.1, 0.1, 0, 0); m.light(0xffc078, 2, 8).quad([x + 0.24, y + 0.06, z - 0.05], [x + w / 3 - 0.24, y + 0.06, z - 0.05], [x + w / 6 + 0.02, y + 1.08, z - 0.05], [x + w / 6 - 0.02, y + 1.08, z - 0.05], true); m.use('paint', GOLD, { dirt: 0.06, metal: 0.9, rough: 0.5 }); }
    for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) m.pane([[-w, -4.2, -2.1, 0, 2.1, 4.2][i], 0.05, z], [[-4.2, -2.1, 0, 2.1, 4.2, w][i], 0.05, z], [[-4.2, -2.1, 0, 2.1, 4.2, w][i], 5, z], [[-w, -4.2, -2.1, 0, 2.1, 4.2][i], 5, z]);
    m.sign('crown-name', 0, 20.6, Z + 0.5, 0, 9.5, 3);
  });
  for (let x = -42; x <= 42; x += 14) for (const s of [-1, 1]) if (s < 0 || Math.abs(x) > 12) m.copy('tree', x, 0, s * 49.3, rnd() * 360, [0x4a6a34, 0x3e5e3a][Math.floor(rnd() * 2)]);
  for (const s of [-1, 1]) m.copy('palm', s * 10.6, 0, Z + 2.1, s * 40, 0x466a38, [1.3, 1.3, 1.3]);
  for (const [who, x, z, t] of [['guard', -7.4, 47.6, 10], ['passer', 4, 49, 60], ['clerk', 6.4, 48.8, -120], ['passer', -20, 48.4, 90]] as const) m.place(who, x, 0, z, t);
}

/** Red marble, lamps in steps of amber glass, and lift doors with a fan of inlaid wood. */
function lobby(m: Mason): void {
  const [W, z0, z1, H] = [11.5, 21, 44.4, 10];
  m.section('lobby', 160, 0.5, () => {
    m.use('marble', 0xa8866a, { kind: 'polished', dirt: 0.02 }).plate(rect(-W, z0, W, z1), 0.03);
    m.use('granite', 0x1c1a1a, { kind: 'polished', dirt: 0 });
    for (let i = 0; i < 9; i++) { const z = z0 + 2.4 + i * 2.5; for (const s of [-1, 1]) { const a: P3 = [0, 0.036, z + 1.1], b: P3 = [s * 6, 0.036, z]; const q = (p: P3, k: number): P3 => [p[0], p[1], p[2] + k]; if (s > 0) m.quad(q(a, 0.35), q(b, 0.35), b, a); else m.quad(q(b, 0.35), q(a, 0.35), a, b); } }
    m.use('marble', 0x86301f, { dirt: 0.02, rough: 0.8 }).box(-W - 0.2, 0, z0, -W, H, z1, 0, 'xzZyY').box(W, 0, z0, W + 0.2, H, z1, 0, 'XzZyY').box(-W, 0, z0 - 0.2, W, H, z0, 0, 'zxXyY').box(-W, 5.1, z1 - 0.1, -6.4, H, z1, 0, 'ZxXyY').box(6.4, 0, z1 - 0.1, W, H, z1, 0, 'ZxXyY').box(-W, 0, z1 - 0.1, -6.4, 5.1, z1, 0, 'ZxXyY');
    m.use('granite', 0x181616, { dirt: 0, rough: 0.9 });
    for (const s of [-1, 1]) m.box(s * W - 0.06, 0, z0, s * W + 0.06, 0.5, z1, 0.01);
    // A ceiling in three steps, with light in each.
    for (let i = 0; i < 4; i++) { const k = i * 1.9; m.use('paint', i === 3 ? 0xc09048 : 0xb8a888, { dirt: 0.02, metal: i === 3 ? 0.7 : 0, rough: 0.8 }); const o = rect(-W + k, z0 + k, W - k, z1 - k), n = rect(-W + k + 1.9, z0 + k + 1.9, W - k - 1.9, z1 - k - 1.9); m.plate(o, H + i * 0.45, i < 3 ? [n] : [], false); if (i < 3) { m.wall(n, H + i * 0.45, H + i * 0.45 + 0.45, true); m.light(0xffc888, 3, 3).wall(rect(-W + k + 1.94, z0 + k + 1.94, W - k - 1.94, z1 - k - 1.94), H + i * 0.45 + 0.1, H + i * 0.45 + 0.3, true); } }
    // Pillars, three-sided toward the middle, each with a ladder of amber glass.
    for (const s of [-1, 1]) for (const z of [26, 32, 38]) {
      m.use('marble', 0x6e2618, { dirt: 0.02, rough: 0.7 }).wall([[s * 9.4 - 0.9, z + 0.5], [s * 9.4 - 0.4, z + 1], [s * 9.4 + 0.4, z + 1], [s * 9.4 + 0.9, z + 0.5], [s * 9.4 + 0.9, z - 0.5], [s * 9.4 + 0.4, z - 1], [s * 9.4 - 0.4, z - 1], [s * 9.4 - 0.9, z - 0.5]], 0, H);
      for (let i = 0; i < 9; i++) { const w = 0.32 - Math.abs(i - 4) * 0.05, y = 3 + i * 0.52; m.light(0xffb054, 3, 7).box(s * 9.4 - s * 0.92 - 0.05, y, z - w, s * 9.4 - s * 0.92 + 0.05, y + 0.36, z + w, 0); m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.4 }).box(s * 9.4 - s * 0.94 - 0.1, y - 0.1, z - w - 0.05, s * 9.4 - s * 0.94 + 0.1, y - 0.04, z + w + 0.05, 0.01); }
    }
    // Four lifts at the back.
    for (const x of [-7.6, -2.6, 2.6, 7.6]) m.put(x, 0, z0, 0, () => {
      m.use('granite', 0x161414, { dirt: 0, rough: 0.7 }).box(-1.5, 0, 0, -1.05, 3.5, 0.16, 0.02).box(1.05, 0, 0, 1.5, 3.5, 0.16, 0.02).box(-1.5, 3, 0, 1.5, 3.9, 0.16, 0.02);
      for (const s of [-1, 1]) { m.use('veneer', 0xa8703c, { dirt: 0, rough: 0.5 }).box(s > 0 ? 0.01 : -1.05, 0.02, 0, s > 0 ? 1.05 : -0.01, 3, 0.07, 0.004);
        for (let i = 0; i < 7; i++) { const a = (i / 6) * 1.35 + 0.08; m.use(i % 2 ? 'veneer' : 'paint', i % 2 ? 0x54301a : GOLD, { dirt: 0, metal: i % 2 ? 0 : 0.9, rough: 0.5 }).beam([s * 0.05, 0.5, 0.072], [s * (0.05 + Math.sin(a) * 0.95), 0.5 + Math.cos(a) * (2.2 - a * 0.5), 0.072], 0.01, 0.055, 0, 0); } }
      m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.4 }).box(-0.012, 0.02, 0.05, 0.012, 3, 0.08, 0);
      for (let i = 0; i < 5; i++) m.beam([0, 3.15, 0.17], [Math.sin(-1 + i * 0.5) * 0.9, 3.15 + Math.cos(-1 + i * 0.5) * 0.6, 0.17], 0.03, 0.05, 0, 0);
      m.light(0xffb860, 3, 5).box(-0.14, 3.08, 0.16, 0.14, 3.16, 0.2, 0);
    });
    m.sign('crown-floor', 0, 4.9, z0 + 0.06, 0, 2.4);
    // The desk, curved, with ribs.
    m.use('marble', 0x1f1c1b, { dirt: 0, rough: 0.6 }); ring(m, 1.7, 2.6, 1.14, 0, 26.5, 64);
    m.use('veneer', 0x8c5a30, { dirt: 0 }).wall(circle(2.5, 64, 0, 26.5), 0, 1.1, false, true, true);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.4 }).box(Math.sin(a) * 2.51 - 0.015, 0.1, 26.5 + Math.cos(a) * 2.51 - 0.015, Math.sin(a) * 2.51 + 0.015, 1.08, 26.5 + Math.cos(a) * 2.51 + 0.015, 0); }
    m.light(0xffc078, 3, 8).wall(circle(2.56, 48, 0, 26.5), 1.02, 1.08, false, true, true);
  });
  m.place('clerk', 0, 0, 26.2, 0);
  for (const s of [-1, 1]) m.copy('palm', s * 10.4, 0, 43, s * 70, 0x466a38).copy('palm', s * 10.4, 0, 22.2, s * 20, 0x3c6444);
}

/** Seven vaults that cross, each smaller and taller than the last, and a needle. */
function crown(m: Mason): void {
  const N = 7;
  const wide = (k: number): number => 16.5 - k * 2.05 - k * k * 0.03;
  const apex = (k: number): number => TOP + 17 + k * 7.2;
  const foot = (k: number): number => TOP + k * 6.2;
  const arch = (k: number, x: number): number => { const t = Math.min(1, Math.abs(x) / wide(k)); return foot(k) + (apex(k) - foot(k)) * (1 - t ** 2.3) ** 0.62; };
  m.section('crown', 1e9, 1.2, () => {
    for (let k = 0; k < N; k++) for (let side = 0; side < 4; side++) m.put(0, 0, 0, side * 90, () => {
      const w = wide(k), n = 40;
      // The roof of this vault, from the front edge in to where it meets its neighbor.
      m.use('steel', 0xc6ccd0, { dirt: 0.12, rough: 0.5 });
      m.sheet(n, 4, (s, t) => { const a = (s - 0.5) * Math.PI, x = Math.sin(a) * w, z = Math.abs(x) + (w - Math.abs(x)) * (1 - t); return [x, arch(k, x), z]; });
      // The front: what shows between this arch and the one before it.
      m.sheet(n, 5, (s, t) => { const a = (s - 0.5) * Math.PI, x = Math.sin(a) * w, lo = Math.min(arch(k, x), k ? arch(k - 1, x) - 0.6 : TOP); return [x, lo + (arch(k, x) - lo) * t, w]; });
      // A lip along the edge, and a second inside it.
      const edge = (d: number, z: number): P3[] => Array.from({ length: n + 1 }, (_, i): P3 => { const a = (i / n - 0.5) * Math.PI * 0.995, x = Math.sin(a) * (w - d); return [x, foot(k) + (arch(k, (x * w) / (w - d)) - foot(k)) - d * 0.8, z]; });
      m.use('steel', 0xe2e7ea, { dirt: 0.06, rough: 0.4 }).tube(edge(0, w), 0.24, 10, 0, false).tube(edge(0.9, w + 0.05), 0.09, 8, 0, false);
      // Triangles of light, and ribs that fan out between them.
      const many = [11, 11, 9, 9, 7, 5, 3][k];
      for (let i = 0; i < many; i++) {
        const u = (i + 0.5) / many * 2 - 1, x = Math.sin(u * 1.32) * w * 0.93;
        const top = arch(k, x), low = k ? arch(k - 1, Math.min(wide(k - 1), x * 1.02)) : TOP + 1;
        const high = Math.min(top - low, 7.5); if (high < 1.5) continue;
        const lean = Math.atan2(x, (top - foot(k)) * 0.9 + 2), up: [number, number] = [Math.sin(lean), Math.cos(lean)];
        const L = high * (k ? 0.62 : 0.5), half = Math.min(1.15, L * 0.34) * (k > 4 ? 0.75 : 1), c: [number, number] = [x - up[0] * 0.4, (k ? low : top - high * 0.95) + high * 0.5];
        const at = (a: number, b: number, z: number): P3 => [c[0] + up[1] * a + up[0] * b, c[1] - up[0] * a + up[1] * b, w + z];
        const [A, B, C] = [[-half, -L / 2], [half, -L / 2], [0, L / 2]] as const;
        m.light(0xffe9c4, 3.2, 7).quad(at(A[0], A[1], 0.06), at(B[0], B[1], 0.06), at(C[0] + 0.01, C[1], 0.06), at(C[0] - 0.01, C[1], 0.06));
        m.use('steel', 0xdfe4e7, { dirt: 0.06, rough: 0.4 });
        for (const [p, q] of [[A, B], [B, C], [C, A]]) m.beam(at(p[0] * 1.08, p[1] * 1.05, 0.1), at(q[0] * 1.08, q[1] * 1.05, 0.1), 0.16, 0.18, 0, 0);
        for (const r of [-0.33, 0.33]) m.beam(at(half * 2 * r, -L / 2, 0.09), at(half * r * 0.9, L * 0.05, 0.09), 0.05, 0.05, 0, 0);
      }
      const ribs = many * 4;
      for (let i = 1; i < ribs; i++) { const u = (i / ribs) * 2 - 1, x = Math.sin(u * 1.45) * w, top = arch(k, x), low = k ? arch(k - 1, x) : TOP; if (top - low < 0.8) continue; const lean = Math.atan2(x, top - foot(k) + 3); m.use('steel', 0xaab1b5, { dirt: 0.12 }).beam([x - Math.sin(lean) * (top - low) * 0.9, low + (top - low) * 0.08, w + 0.01], [x, top - 0.25, w + 0.01], 0.05, 0.09, 0, 0); }
    });
    // Skirt under the arches, and the needle with its rings.
    m.use('steel', 0xb8bfc3, { dirt: 0.14 }).wall(rect(-IN - 0.15, -IN - 0.15, IN + 0.15, IN + 0.15), TOP - 0.9, TOP + 0.15);
    const y = apex(N - 1) - 2;
    m.use('steel', 0xd4dadd, { dirt: 0.1, rough: 0.45 });
    for (let i = 0; i < 4; i++) m.put(0, 0, 0, i * 90 + 45, () => m.sheet(2, 22, (s, t) => { const r = 3 * (1 - t) ** 2.1 + 0.16; return [(s - 0.5) * 2 * r * 0.72, y + t * 36, r * 0.72]; }));
    m.tube([[0, y + 30, 0], [0, 329, 0]], (t) => 0.22 - 0.17 * t, 10);
    for (const [dy, r] of [[9, 1.5], [16, 0.95], [23, 0.6]]) { m.use('steel', 0xe2e7ea, { dirt: 0.05 }).spin([[r - 0.1, 0], [r, 0.06], [r, 0.26], [r - 0.1, 0.32]].toReversed() as [number, number][], 0, y + dy, 0, 24); m.light(0xfff0d0, 3, 6).spin([[r - 0.12, 0.34], [r - 0.12, 0.44]].toReversed() as [number, number][], 0, y + dy, 0, 24); }
    m.light(0xff2418, 7, 3, 'blink').spin([[0.01, 0.3], [0.24, 0], [0.01, -0.3]].toReversed() as [number, number][], 0, 329.4, 0, 12);
  });
  for (let side = 0; side < 4; side++) m.put(0, 0, 0, side * 90, () => { for (const x of [-12, 0, 12]) { m.copy('flood', x, CLUB + 0.06, 20); m.flood(x, CLUB + 0.4, 20, [0, 1, -0.1], 0xfff0da, 60, 0.4); } });
}

/** The club: a room with windows on all sides, and doors to a ledge where the eagles sit. */
function club(m: Mason): void {
  const I = IN - 0.5, H = 8;
  // Ledge.
  m.section('ledge', 300, 0.7, () => {
    m.use('granite', 0x6a6762, { kind: 'wet', dirt: 0.25 }).plate(rect(-22, -22, 22, 22), CLUB + 0.03, [rect(-IN, -IN, IN, IN)]);
    m.use('steel', 0xa4aaad, { dirt: 0.2 }).wall(rect(-22.2, -22.2, 22.2, 22.2), CLUB - 1.4, CLUB + 0.32).wall(rect(-21.8, -21.8, 21.8, 21.8), CLUB, CLUB + 0.32, true).plate(rect(-22.2, -22.2, 22.2, 22.2), CLUB + 0.32, [rect(-21.8, -21.8, 21.8, 21.8)]);
    m.use('steel', 0x8c9295, { dirt: 0.2 }); m.plate(rect(-22.2, -22.2, 22.2, 22.2), CLUB - 1.4, [rect(-17, -17, 17, 17)], false);
    for (let side = 0; side < 4; side++) m.put(0, 0, 0, side * 90, () => { for (let x = -15; x <= 15; x += 5) for (let i = 0; i < 4; i++) m.box(x - 0.4, CLUB - 2.4 - i * 1.1, 17.9, x + 0.4, CLUB - 1.4 - i * 1.1, 21.6 - i * 1, 0.04); m.light(0xffe0b0, 3, 7).box(-20, CLUB - 1.46, 21.9, 20, CLUB - 1.4, 22, 0); });
  });
  rail(m, rect(-21.9, -21.9, 21.9, 21.9), CLUB + 0.32, true, 0, 0.95);
  for (let i = 0; i < 4; i++) { const a = ((45 + i * 90) * Math.PI) / 180; for (const s of [-1, 1]) m.flood(Math.sin(a) * 30 + Math.cos(a) * s * 5, CLUB - 1, Math.cos(a) * 30 - Math.sin(a) * s * 5, [Math.sin(a) * 0.8 - Math.cos(a) * s, 0.35, Math.cos(a) * 0.8 + Math.sin(a) * s], WARM, 60, 0.3); }
  m.section('club', 200, 0.45, () => {
    const y = CLUB + 0.03;
    m.use('marble', 0x8c8478, { kind: 'polished', dirt: 0 }).plate(rect(-I, -I, I, I), y);
    m.use('granite', 0x141212, { kind: 'polished', dirt: 0 });
    // A sun in the floor.
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, b = a + 0.13; m.quad([Math.sin(a) * 2, y + 0.004, Math.cos(a) * 2], [Math.sin(b) * 2, y + 0.004, Math.cos(b) * 2], [Math.sin(b) * 7, y + 0.004, Math.cos(b) * 7], [Math.sin(a) * 7, y + 0.004, Math.cos(a) * 7], true); }
    m.plate(circle(1.9, 48), y + 0.005); ring(m, 7.1, 7.4, y + 0.004, 0, 0, 96);
    m.use('carpet', 0x6c1c1c, { dirt: 0 }); m.plate(rect(-I, -I, I, I), y + 0.002, [rect(-9, -9, 9, 9)]);
    // Ceiling: dark blue with a stepped ring of light and gold.
    m.use('paint', 0x1c2a44, { dirt: 0, rough: 0.9 }).plate(rect(-I, -I, I, I), y + H, [circle(8.5, 72)], false);
    for (let i = 0; i < 3; i++) { const r = 8.5 - i * 2.2, h = y + H + i * 0.3; m.use('paint', GOLD, { dirt: 0, metal: 0.85, rough: 0.6 }).wall(circle(r, 72), h, h + 0.3, true, true, true); ring(m, i < 2 ? r - 2.2 : 0.02, r, h + 0.3, 0, 0, 72, false); m.light(0xffc27c, 3, 16).wall(circle(r - 0.04, 72), h + 0.06, h + 0.16, true, true, true); }
    for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.283; m.use('paint', GOLD, { dirt: 0, metal: 0.85, rough: 0.5 }).beam([Math.sin(a) * 8.6, y + H - 0.02, Math.cos(a) * 8.6], [Math.sin(a) * (i % 3 ? 10.4 : 13), y + H - 0.02, Math.cos(a) * (i % 3 ? 10.4 : 13)], 0.08, 0.03, 0, 0); }
  });
  m.section('shell', 1e9, 0.5, () => {
    const y = CLUB + 0.03;
    for (let side = 0; side < 4; side++) m.put(0, 0, 0, side * 90, () => {
      // Tall windows with a pointed head, between panels of wood.
      for (let i = 0; i < 6; i++) {
        const x0 = -IN + 1.5 + i * 5, door = i === 2 && side < 2;
        const a = x0 + 0.9, b = x0 + 3.6, mid = (a + b) / 2;
        if (i < 6 && b < IN) {
          if (!door) m.pane([a, y + 0.5, IN - 0.2], [b, y + 0.5, IN - 0.2], [b, y + 5.4, IN - 0.2], [a, y + 5.4, IN - 0.2]);
          m.pane([a, y + 5.4, IN - 0.2], [b, y + 5.4, IN - 0.2], [mid + 0.01, y + 6.9, IN - 0.2], [mid - 0.01, y + 6.9, IN - 0.2]);
          m.use('steel', 0xb4babd, { dirt: 0.08 });
          for (const x of [a, a + 0.9, a + 1.8, b]) m.box(x - 0.035, y + (door ? 2.5 : 0.5), IN - 0.26, x + 0.035, y + 5.4, IN - 0.14, 0.006);
          for (const q of [2.5, 4, 5.4]) m.box(a, y + q - 0.03, IN - 0.25, b, y + q + 0.03, IN - 0.15, 0.006);
          m.beam([a, y + 5.4, IN - 0.2], [mid, y + 6.9, IN - 0.2], 0.1, 0.1, 0, 0).beam([mid, y + 6.9, IN - 0.2], [b, y + 5.4, IN - 0.2], 0.1, 0.1, 0, 0);
          if (!door) { m.use('veneer', 0x5e3820, { dirt: 0 }).box(a, y, IN - 0.5, b, y + 0.5, IN - 0.1, 0.01, 'y'); }
          // Around the pointed head.
          for (const [face, z] of [['steel', IN], ['veneer', IN - 0.5]] as const) { const q = z === IN; m.use(face, q ? 0xa4aaad : 0x6e4426, { dirt: q ? 0.15 : 0 }); for (const s of [-1, 1]) { const e = mid + s * 1.35; const c: P3[] = [[e, y + 5.4, z], [e, y + H, z], [mid, y + H, z], [mid, y + 6.9, z]]; if ((s > 0) === q) m.quad(c[3], c[0], c[1], c[2]); else m.quad(c[0], c[3], c[2], c[1]); } }
        }
        const p0 = i ? x0 - 1.4 : -IN, p1 = x0 + 0.9;
        m.use('steel', 0xa4aaad, { dirt: 0.15 }).box(p0, y - 0.05, IN - 0.1, p1, y + H, IN, 0.01, 'zyY');
        m.use('veneer', 0x6e4426, { dirt: 0, rough: 0.55 }).box(p0, y, IN - 0.5, p1, y + H, IN - 0.1, 0.01, 'ZyY');
        m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.45 }); for (const q of [0.3, 0.5, 0.7]) m.box(p0 + (p1 - p0) * q - 0.015, y + 0.2, IN - 0.52, p0 + (p1 - p0) * q + 0.015, y + 7, IN - 0.5, 0);
        if (i) { const c = (p0 + p1) / 2; for (let j = 0; j < 3; j++) { m.light(0xffbe70, 3, 24).box(c - 0.3 + j * 0.07, y + 2.9 + j * 0.3, IN - 0.64 - j * 0.04, c + 0.3 - j * 0.07, y + 3.16 + j * 0.3, IN - 0.52, 0); } }
      }
      m.use('steel', 0xa4aaad, { dirt: 0.15 }).box(15.1, y - 0.05, IN - 0.1, IN, y + H, IN, 0.01, 'zyY'); m.use('veneer', 0x6e4426, { dirt: 0 }).box(15.1, y, IN - 0.5, IN, y + H, IN - 0.1, 0.01, 'ZyY');
    });
  });
  m.section('club', 200, 0.45, () => {
    const y = CLUB + 0.03;
    // Four pillars with capitals like fountains.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      m.use('marble', 0x1a1817, { dirt: 0, rough: 0.5 }).spin([[0.62, 0], [0.62, 0.3], [0.5, 0.36], [0.48, 5.6]].toReversed() as [number, number][], sx * 9.6, y, sz * 9.6, 40);
      for (let j = 0; j < 4; j++) { m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.5 }).spin([[0.5 + j * 0.26, 0], [0.62 + j * 0.3, 0.42], [0.74 + j * 0.34, 0.52], [0.7 + j * 0.34, 0.54], [0.5, 0.5]].toReversed() as [number, number][], sx * 9.6, y + 5.5 + j * 0.6, sz * 9.6, 40); m.light(0xffc27c, 3, 12).spin([[0.6 + j * 0.3, 0.55], [0.6 + j * 0.3, 0.6]].toReversed() as [number, number][], sx * 9.6, y + 5.5 + j * 0.6, sz * 9.6, 32); }
    }
    // The bar, on the far side: a wall of bottles in steps, lit from behind.
    m.put(-4, y, -IN + 2.2, 0, () => {
      m.use('veneer', 0x7c4a28, { dirt: 0, rough: 0.5 }).box(-6.4, 0, 1.5, 6.4, 1.06, 2, 0.05); m.use('marble', 0x1a1817, { dirt: 0, rough: 0.5 }).box(-6.6, 1.06, 1.35, 6.6, 1.12, 2.25, 0.02);
      for (let i = 0; i <= 32; i++) m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.4 }).box(-6.3 + i * 0.394 - 0.012, 0.16, 2, -6.3 + i * 0.394 + 0.012, 1, 2.02, 0);
      m.light(0xffb868, 3, 9).box(-6.4, 1, 2.01, 6.4, 1.03, 2.03, 0); m.tube([[-6.3, 0.2, 2.25], [6.3, 0.2, 2.25]], 0.001, 3); m.use('paint', GOLD, { dirt: 0, metal: 0.9, rough: 0.35 }).tube([[-6.3, 0.2, 2.25], [6.3, 0.2, 2.25]], 0.025, 10);
      const r = dice(90);
      m.use('veneer', 0x4a2a18, { dirt: 0 }).box(-6.6, 0, -1.3, 6.6, 5.4, -0.5, 0.02);
      for (let j = 0; j < 5; j++) { const w = 6.1 - j * 0.9, h = 1.1 + j * 0.72; m.light(0xffa850, 1.5, 7).box(-w, h, -0.5, w, h + 0.58, -0.49, 0); m.use('paint', 0xd8c090, { dirt: 0, metal: 0.8, rough: 0.3 }).box(-w, h - 0.04, -0.5, w, h, -0.14, 0.005);
        for (let x = -w + 0.1; x < w - 0.05; x += 0.13 + r() * 0.05) { const t = 0.3 + r() * 0.16, q = 0.032 + r() * 0.014; m.use('paint', [0x3a1808, 0x102818, 0x6a2c0c, 0x181410, 0x8a5418, 0x203040, 0xb0a890][Math.floor(r() * 7)], { dirt: 0, rough: 0.15 }).spin([[q, 0], [q, t * 0.6], [0.012, t * 0.74], [0.012, t]].toReversed() as [number, number][], x, h, -0.3 + (r() - 0.5) * 0.12, 8); } }
      m.sign('crown-club', 0, 5.9, -0.45, 0, 3.6);
    });
    // A grand piano.
    m.put(8.2, y, -9.8, 215, () => {
      const side: P2[] = [[-0.74, 0.9], [0.74, 0.9], [0.74, 0.2], [0.7, -0.3], [0.44, -0.72], [0.2, -1.2], [-0.16, -1.45], [-0.56, -1.4], [-0.74, -1.1]];
      m.use('paint', 0x0c0b0b, { dirt: 0, rough: 0.12 }).slab(side, 0.62, 0.94, [], true);
      m.put(-0.74, 0.96, 0, 0, () => m.slab(side.map(([x, z]): P2 => [x + 0.74, z]).filter(([, z]) => z < 0.5).concat([]), 0, 0.025, [], true), 0, 38);
      for (const [x, z] of [[-0.6, 0.66], [0.6, 0.66], [-0.3, -1.1]]) m.spin([[0.05, 0], [0.035, 0.12], [0.06, 0.62]].toReversed() as [number, number][], x, 0, z, 14);
      m.use('paint', 0xece6d8, { dirt: 0, rough: 0.3 }).box(-0.66, 0.72, 0.86, 0.66, 0.74, 1.04, 0.002).use('paint', 0x0c0b0b, { dirt: 0, rough: 0.2 }).box(-0.74, 0.6, 0.85, 0.74, 0.7, 1.08, 0.01);
      for (let i = 0; i < 36; i++) if (![2, 6].includes(i % 7)) m.box(-0.645 + i * 0.0362 + 0.02, 0.74, 0.87, -0.645 + i * 0.0362 + 0.038, 0.752, 0.96, 0);
      m.use('leather', 0x141212, { dirt: 0 }).box(-0.4, 0.42, 1.35, 0.4, 0.5, 1.7, 0.03); m.use('paint', 0x0c0b0b, { rough: 0.2 }); for (const x of [-0.34, 0.34]) for (const z of [1.4, 1.65]) m.box(x - 0.02, 0, z - 0.02, x + 0.02, 0.42, z + 0.02, 0);
    });
  });
  const y = CLUB + 0.03;
  for (let i = 0; i < 9; i++) m.copy('stool', -9.4 + i * 1.35, y, -IN + 5, i * 40);
  const rnd = dice(33);
  for (const [x, z] of [[-12.6, 12.6], [-12.8, 7.4], [-12.8, 2.2], [-12.8, -3], [12.8, 7], [12.8, 1.8], [12.8, -3.6], [-7, 13], [6.4, 13.2], [-5.4, 4.4], [5.2, 5], [3.6, -4.6]]) {
    m.copy('table', x, y, z, rnd() * 360);
    const t = rnd() * 360; for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) { const a = t + i * 120; const r = (a * Math.PI) / 180; m.copy('seat', x + Math.sin(r) * 1.02, y, z + Math.cos(r) * 1.02, a + 180 + (rnd() - 0.5) * 30, [0x7c1c1c, 0x24443c, 0x7c1c1c][i]); }
  }
  for (const [x, z] of [[-15, 15], [15, 15], [15, -15], [14.8, 10], [-15, -9]]) m.copy('palm', x, y, z, rnd() * 360, 0x466a38, [1.1, 1.25, 1.1]);
  for (const [who, x, z, t] of [['cook', -3, -15.1, 0], ['clerk', -5.9, -10.6, 190], ['clerk', -1.7, -10.7, 160], ['passer', 8, 9.6, 50], ['guard', 1.6, 15, 180]] as const) m.place(who, x, y, z, t);
}
