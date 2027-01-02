import { rect, type Mason, type P2 } from '../mason.ts';
import { deck, door, face, hasDot, letters } from '../sketch.ts';

/** After the flood tunnel under Kasukabe, whose hall of pillars people call a temple, and the red floodgate at Iwabuchi in Tokyo. */
const TEAL = 0x50e8d8, WARM = 0xffc070, RED = 0xd02c20, TIDE = -1.5;
const HALL = { x: 54, z0: -55, z1: -6, top: 19 };
const GATE = 26;

export function build(m: Mason): void {
  m.pen.dirt = 0.35;
  hasDot(m, 'dot', WARM, 0.15, 9, 5); hasDot(m, 'red', 0xff3030, 0.28, 12, 6); hasDot(m, 'teal', TEAL, 0.2, 8, 8);
  m.part('pillar', 400, () => m.fine(3, () => {
    const o = (w: number, l: number): P2[] => Array.from({ length: 20 }, (_, i): P2 => { const a = (i / 20) * 6.283, [s, c] = [Math.sin(a), Math.cos(a)]; return [Math.sign(s) * Math.abs(s) ** 0.6 * w, Math.sign(c) * Math.abs(c) ** 0.5 * l]; });
    m.use('rawConcrete', 0xa8a69c, { dirt: 0.5 }).wall(o(1.1, 3.4), -1.5, 18.2, false, true, true);
    m.use('rawConcrete', 0x56584e, { dirt: 0.9 }).wall(o(1.13, 3.43), -1.5, 3.2, false, true, true);
    for (let y = 4.4; y < 18; y += 3) m.use('rawConcrete', 0x7c7a70, { dirt: 0.7 }).wall(o(1.12, 3.42), y, y + 0.08, false, true, true);
  }), 'same');
  hall(m);
  gate(m);
}

function hall(m: Mason): void {
  const { x, z0, z1, top } = HALL;
  m.section('hall', 1e9, 3, () => {
    m.use('rawConcrete', 0x9c9a90, { dirt: 0.5 });
    // Open toward the harbor between flat piers, closed on the other sides.
    const holes = Array.from({ length: 8 }, (_, i) => door(-x + 2 + i * 13.1, 0.6, -x + 12.4 + i * 13.1, 15.6));
    face(m, 0, z1, 0, -x, TIDE - 1, x, top + 1.6, holes, 1.6);
    m.box(-x, TIDE - 1, z0, x, top + 1.6, z0 + 1.4, 0, 'y').box(-x, TIDE - 1, z0 + 1.4, -x + 1.4, top + 1.6, z1 - 1.6, 0, 'y').box(x - 1.4, TIDE - 1, z0 + 1.4, x, top + 1.6, z1 - 1.6, 0, 'y');
    m.slab(rect(-x + 1.4, z0 + 1.4, x - 1.4, z1 - 1.6), top - 0.8, top);
    for (let i = 0; i < 8; i++) m.box(-x + 1.4, top - 2, z0 + 6 + i * 5.8, x - 1.4, top - 0.8, z0 + 6.8 + i * 5.8, 0, 'Y');
    // A plaza on its roof, with skylights into the hall.
    m.use('paving', 0x74726c, { kind: 'wet', dirt: 0.4 }).plate(rect(-x, z0, x, z1), top + 1.62);
    for (let i = 0; i < 6; i++) { m.use('rawConcrete', 0x84827a).box(-45 + i * 18 - 2, top + 1.6, -34, -45 + i * 18 + 2, top + 2.8, -24, 0.05, 'y'); m.light(TEAL, 2.4, 3).box(-45 + i * 18 - 1.7, top + 2.8, -33.7, -45 + i * 18 + 1.7, top + 2.86, -24.3, 0, 'y'); }
    // A walk along the walls, above the water.
    m.use('checker', 0x6c7074, { dirt: 0.5 }); deck(m, -x + 1.4, z0 + 1.4, x - 1.4, z0 + 4.2, 1.4); deck(m, -x + 1.4, z0 + 4.2, -x + 4.2, z1 - 1.6, 1.4);
    m.light(WARM, 3.4, 5).box(-x + 1.42, 2.2, z0 + 1.42, x - 1.42, 2.3, z0 + 1.5, 0).box(-x + 1.42, 2.2, z0 + 4, -x + 1.5, 2.3, z1 - 2, 0);
  });
  m.section('water', 1e9, 4, () => m.use('asphalt', 0x0c2420, { kind: 'water', dirt: 0 }).plate(rect(-x + 1.4, z0 + 1.4, x - 1.4, z1), TIDE + 0.06));
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const [px, pz] = [-46.5 + i * 11.6, -46 + j * 11]; m.copy('pillar', px, 0, pz); }
  m.section('lights', 1e9, 3, () => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) m.flood(-40.7 + i * 11.6, 1.2, -46 + j * 11, [0.25, 1, 0.1], i % 3 === 1 ? 0xffb060 : TEAL, 520, 0.7); });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) m.copy('dot', -52 + i * 13, HALL.top + 3, s > 0 ? HALL.z1 - 0.8 : HALL.z0 + 0.8);
}

function gate(m: Mason): void {
  const X = 37, top = 62;
  m.section('gate', 1e9, 3, () => {
    for (const s of [-1, 1]) {
      // A tower on a pier with a bow, as boats need it.
      m.use('rawConcrete', 0x94928a, { dirt: 0.6 }).slab([[s * X - 8, GATE + 12], [s * X, GATE + 20], [s * X + 8, GATE + 12], [s * X + 8, GATE - 12], [s * X, GATE - 20], [s * X - 8, GATE - 12]], TIDE - 2, 5, [], false, 'y');
      m.use('tiles', 0xd8d4c8, { dirt: 0.35 }).box(s * X - 6.4, 5, GATE - 6.5, s * X + 6.4, top, GATE + 6.5, 0.1, 'y');
      m.use('rawConcrete', 0x7c7a72, { dirt: 0.5 }); for (let y = 12; y < top; y += 7) m.box(s * X - 6.6, y, GATE - 6.7, s * X + 6.6, y + 0.4, GATE + 6.7, 0.03);
      for (let k = 0; k < 6; k++) for (const q of [-1, 1]) m.light(k === 3 ? TEAL : WARM, 2.6, 3).box(s * X - 1, 15 + k * 7, GATE + q * 6.5 - 0.06, s * X + 1, 18 + k * 7, GATE + q * 6.5 + 0.06, 0);
      m.use('tiles', 0xd8d4c8, { dirt: 0.3 }).box(s * X - 7.4, top, GATE - 7.5, s * X + 7.4, top + 7, GATE + 7.5, 0.1);
      m.use('painted', RED, { dirt: 0.3 }).sheet(4, 5, (a, t) => [s * X + (a - 0.5) * 17, top + 7 + Math.sin(t * Math.PI) * 3.4, GATE + (t - 0.5) * -17], true, 0.3);
    }
    // The bridge with the winches, a long room of glass.
    m.use('painted', RED, { dirt: 0.35 }).box(-X, top - 1, GATE - 3.6, X, top, GATE + 3.6, 0.05).box(-X, top + 5.4, GATE - 4.2, X, top + 6.2, GATE + 4.2, 0.05);
    for (let i = 0; i <= 12; i++) for (const q of [-1, 1]) m.box(-30 + i * 5 - 0.15, top, GATE + q * 3.5 - 0.15, -30 + i * 5 + 0.15, top + 5.4, GATE + q * 3.5 + 0.15, 0);
    for (let i = 0; i < 12; i++) for (const q of [-1, 1]) m.beam([-30 + i * 5, top, GATE + q * 3.5], [-25 + i * 5, top + 5.4, GATE + q * 3.5], 0.16, 0.16);
    m.light(WARM, 2.2, 2).box(-29.6, top + 5.2, GATE - 1, 29.6, top + 5.35, GATE + 1, 0, 'Y');
    // The gate itself, half way up: a wall of steel with ribs, as red as a shrine.
    m.use('painted', RED, { dirt: 0.5 }).box(-30, 17, GATE - 1.2, 30, 41, GATE + 0.6, 0.05);
    m.use('painted', 0xb02218, { dirt: 0.5 }); for (let i = 0; i <= 15; i++) m.box(-30 + i * 4 - 0.14, 17, GATE - 2.6, -30 + i * 4 + 0.14, 41, GATE + 1.5, 0.02);
    for (let k = 0; k <= 6; k++) m.box(-30.4, 17 + k * 4 - 0.16, GATE - 2.8, 30.4, 17 + k * 4 + 0.16, GATE + 1.7, 0.02);
    m.use('painted', 0xe0c020, { dirt: 0.4 }).box(-30.4, 16.6, GATE - 1.6, 30.4, 17, GATE + 1, 0.02);
    for (const s of [-1, 1]) for (const d of [-1, 1]) m.use('steel', 0x9aa0a6).tube([[s * 24 + d, 41, GATE], [s * 24 + d, top, GATE]], 0.14, 6);
    for (const x of [-18, 0, 18]) { m.flood(x, 3, GATE + 20, [0, 0.9, -0.5], 0xffe0c0, 1500, 0.9); m.flood(x, 14, GATE - 14, [0, 0.7, 0.5], 0xffc8a0, 700, 0.9); }
    // Two arms of the quay reach out to the piers.
    for (const s of [-1, 1]) { m.use('rawConcrete', 0x8c8a82, { dirt: 0.6 }).box(s > 0 ? 42 : -62, TIDE - 2, -6, s > 0 ? 62 : -42, 1.2, 42, 0.05, 'y'); m.light(TEAL, 3, 3).box(s * 42 - 0.06, 0.7, -6, s * 42 + 0.06, 0.9, 42, 0); }
  });
  letters(m, '水殿', 15, -12.5, 28.6, GATE + 1.9, 0, { color: 0xfff4e4, glow: 1.5, deep: 0.5, power: 0.8 });
  letters(m, 'WATER', 5.2, 17, 32, GATE + 1.9, 0, { color: 0xfff4e4, glow: 1.5, power: 0.8 }); letters(m, 'PALACE', 4.4, 17, 25.5, GATE + 1.9, 0, { color: 0xfff4e4, glow: 1.5, power: 0.8 });
  for (const s of [-1, 1]) for (const q of [-1, 1]) m.copy('red', s * 43, top + 7.4, GATE + q * 6);
}
