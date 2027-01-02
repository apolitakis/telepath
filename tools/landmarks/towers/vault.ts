import { rect, type Mason, type P2 } from '../mason.ts';
import { hasDot, letters } from '../sketch.ts';

/** After 33 Thomas Street in New York: a tower of granite without a window. Here the Registry keeps memories in it, and only its vents are open. */
const TOP = 176, HX = 23, HZ = 17, CYAN = 0x58d8ff, RED = 0xff3838, STONE = 0x8c7a6e;
const VENTS: readonly (readonly [number, number])[] = [[50, 60], [142, 152]];
/** Shafts that stand out of the walls: the middle, half its width, and which wall. */
const SHAFTS = [[-14.5, 5], [0, 5], [14.5, 5]] as const, ENDS = [[-9, 4], [9, 4]] as const;

export function build(m: Mason): void {
  m.pen.dirt = 0.3;
  hasDot(m, 'red', RED, 0.3, 12, 6); hasDot(m, 'dot', CYAN, 0.12, 8, 3);
  m.part('drawer', 260, () => { m.use('steel', 0x50565c, { dirt: 0.2 }).box(-0.95, -1.4, 0, 0.95, 1.4, 0.3, 0.04, 'z'); m.light(0xffffff, 2.8, 4).box(-0.8, 0.9, 0.3, 0.8, 1.1, 0.34, 0, 'z'); m.use('painted', 0x202428).box(-0.8, -1.2, 0.3, 0.8, 0.7, 0.36, 0.02, 'z'); }, 'same');
  const inner = rect(-12, -7, 12, 7);
  m.section('stone', 1e9, 4, () => {
    for (const [y0, y1] of [[0, VENTS[0][0]], [VENTS[0][1], VENTS[1][0]], [VENTS[1][1], TOP]]) {
      m.use('granite', STONE, { dirt: 0.35, rough: 1.6 }).slab(rect(-HX, -HZ, HX, HZ), y0, y1, [inner]);
      // Panels one floor and a half high: a dark joint all around.
      m.use('granite', 0x3c342e, { dirt: 0.5, rough: 2 });
      for (let y = y0 + 7; y < y1 - 2; y += 7) m.box(-HX - 0.02, y, -HZ - 0.02, HX + 0.02, y + 0.12, HZ + 0.02, 0, 'yY');
    }
    const shaft = (x: number, z: number, hx: number, hz: number): void => {
      m.use('granite', 0x9a877a, { dirt: 0.3, rough: 1.6 }).box(x - hx, 0, z - hz, x + hx, TOP + 5, z + hz, 0.05, 'y');
      m.use('granite', 0x3c342e, { dirt: 0.5, rough: 2 }); for (let y = 7; y < TOP; y += 7) m.box(x - hx - 0.02, y, z - hz - 0.02, x + hx + 0.02, y + 0.12, z + hz + 0.02, 0, 'yY');
    };
    for (const s of [-1, 1]) { for (const [x, w] of SHAFTS) shaft(x, s * (HZ + 1.4), w, 1.6); for (const [z, w] of ENDS) shaft(s * (HX + 1.4), z, 1.6, w); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [y0, y1] of VENTS) m.use('granite', STONE, { dirt: 0.4 }).box(sx * HX - (sx > 0 ? 3 : 0), y0, sz * HZ - (sz > 0 ? 3 : 0), sx * HX + (sx > 0 ? 0 : 3), y1, sz * HZ + (sz > 0 ? 0 : 3), 0, 'yY');
  });
  // Vents: rows of blades, three times the height of a person, with a cold glow from behind them.
  m.section('vents', 1e9, 3, () => {
    for (const [y0, y1] of VENTS) for (const s of [-1, 1]) for (const [x, w] of [[-7.2, 2.3], [7.2, 2.3], [-20.4, 1], [20.4, 1]]) {
      m.use('metal', 0x2a2e32, { dirt: 0.4 }); for (let y = y0 + 0.5; y < y1; y += 0.9) m.box(x - w, y, s * (HZ - 0.3) - 0.35, x + w, y + 0.12, s * (HZ - 0.3) + 0.35, 0);
      m.light(CYAN, 1.6, 2).box(x - w, y0 + 0.2, s * 15.2 - 0.05, x + w, y1 - 0.2, s * 15.2 + 0.05, 0);
    }
    m.light(RED, 3.5, 3); for (const [y0, y1] of VENTS) m.box(-HX - 0.1, y0 - 0.5, -HZ - 0.1, HX + 0.1, y0 - 0.25, HZ + 0.1, 0, 'yY').box(-HX - 0.1, y1 + 0.25, -HZ - 0.1, HX + 0.1, y1 + 0.5, HZ + 0.1, 0, 'yY');
    // One seam of light from the door to the top.
    m.light(CYAN, 3.2, 4).box(7.1, 12, HZ + 0.02, 7.3, TOP, HZ + 0.14, 0, 'z').box(-7.3, 12, HZ + 0.02, -7.1, TOP, HZ + 0.14, 0, 'z');
  });
  // The shaft: drawers up to the top, and bridges between them.
  m.section('shaft', 500, 3.5, () => {
    m.use('painted', 0x2c3034, { dirt: 0.2 }).wall(inner, 0.5, TOP, true).plate(inner, 0.5);
    m.use('checker', 0x5c6268, { dirt: 0.3 }); for (let k = 0; k < 9; k++) { const y = 20 + k * 17; if (k % 2) m.box(-12, y, -1.1, 12, y + 0.3, 1.1, 0.02); else m.box(-1.1, y, -7, 1.1, y + 0.3, 7, 0.02); }
    m.light(0xd8ecff, 3, 9); for (let k = 0; k < 9; k++) { const y = 20 + k * 17; if (k % 2) m.box(-12, y - 0.1, -1.15, 12, y, -1.05, 0).box(-12, y - 0.1, 1.05, 12, y, 1.15, 0); else m.box(-1.15, y - 0.1, -7, -1.05, y, 7, 0).box(1.05, y - 0.1, -7, 1.15, y, 7, 0); }
  });
  for (let r = 0; r < 54; r++) {
    const y = 3 + r * 3.05, lit = (i: number): number => ((i * 7 + r * 13 + ((i * r) % 5)) % 9 === 0 ? 0xff5a48 : (i * 3 + r * 5) % 7 === 0 ? 0xffc870 : 0x58d8ff);
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) m.copy('drawer', -10 + i * 2, y, s * 7, s > 0 ? 180 : 0, lit(i + (s > 0 ? 20 : 0)));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.copy('drawer', s * 12, y, -5 + i * 2, s > 0 ? -90 : 90, lit(i + (s > 0 ? 40 : 60)));
  }
  top(m);
  foot(m);
}

function top(m: Mason): void {
  m.section('top', 1e9, 3, () => {
    m.use('granite', 0x5c5048, { dirt: 0.4 }).box(-HX - 0.4, TOP, -HZ - 0.4, HX + 0.4, TOP + 1.2, HZ + 0.4, 0.05, 'y');
    m.use('painted', 0x4c5054, { dirt: 0.5 }).box(-15, TOP + 1, -9, -3, TOP + 7, 6, 0.05).box(5, TOP + 1, -10, 17, TOP + 5.4, 2, 0.05);
    for (const [x, z, h] of [[-16, 8, 15], [-9, -4, 22], [14, 9, 12], [10, -6, 9]]) { m.use('steel', 0xb0b4b8, { dirt: 0.2 }).tube([[x, TOP, z], [x, TOP + h, z]], 0.16, 6); for (let k = 1; k < 4; k++) m.beam([x - 1.2, TOP + h * 0.25 * k + 2, z], [x + 1.2, TOP + h * 0.25 * k + 2, z], 0.06, 0.06); m.copy('red', x, TOP + h + 0.3, z); }
    for (const [x, z, a] of [[2, 11, 20], [-4, 12, -30]]) m.put(x, TOP + 3.6, z, a, () => m.use('paint', 0xd8dade, { dirt: 0.2 }).sheet(24, 6, (s, t) => { const q = s * 6.283, r = 2.2 * t; return [Math.sin(q) * r, Math.cos(q) * r, r * r * 0.2]; }, true, 0.05), -35);
    for (const [x, z] of [[-HX, -HZ], [HX, -HZ], [-HX, HZ], [HX, HZ]]) m.copy('red', x, TOP + 1.6, z);
  });
  letters(m, '記憶登記所', 6.4, 0, 116, HZ + 3.05, 0, { color: 0xe8f6ff, down: true, glow: 1.6, power: 1.5 });
}

function foot(m: Mason): void {
  const lot: P2[] = rect(-38, -33, 38, 33);
  m.section('ground', 1e9, 3, () => {
    m.use('granite', 0x6a625c, { dirt: 0.5, kind: 'wet' }).plate(lot, 0);
    for (let k = 0; k < 4; k++) m.use('granite', 0x7c7068, { dirt: 0.4 }).box(-28 + k * 1.1, k * 0.32, -22 + k * 1.1, 28 - k * 1.1, (k + 1) * 0.32, 25 - k * 1.1, 0.03, 'y');
    // The one door, twice as high as it needs to be.
    m.use('granite', 0x4c443e, { dirt: 0.3 }).box(-5.2, 1.2, HZ + 2.9, 5.2, 13.4, HZ + 4.6, 0.06, 'y');
    m.use('steel', 0x70767c, { dirt: 0.25 }).box(-3.4, 1.2, HZ + 4.5, -0.05, 11, HZ + 4.75, 0.04).box(0.05, 1.2, HZ + 4.5, 3.4, 11, HZ + 4.75, 0.04);
    m.light(CYAN, 3.4, 4).box(-3.7, 1.2, HZ + 4.58, -3.5, 11.3, HZ + 4.72, 0).box(3.5, 1.2, HZ + 4.58, 3.7, 11.3, HZ + 4.72, 0).box(-3.7, 11.1, HZ + 4.58, 3.7, 11.3, HZ + 4.72, 0);
    // Blocks that keep cars away, and lamps in the ground that wash the walls.
    for (let i = 0; i < 12; i++) m.use('granite', 0x8c8078, { dirt: 0.5 }).box(-33 + i * 5.8, 0, 29, -30.6 + i * 5.8, 0.9, 30.2, 0.06, 'y');
    for (const s of [-1, 1]) for (const x of [-20, -7.2, 7.2, 20]) m.flood(x, 1.5, s * 23.5, [0, 1, -s * 0.22], 0xffd8b0, 500, 0.7);
    for (const s of [-1, 1]) for (const z of [-9, 9]) m.flood(s * 29, 0.6, z, [-s * 0.2, 1, 0], 0xffd8b0, 420, 0.7);
  });
  letters(m, '登記所', 1.5, -1.5, 12.35, HZ + 4.65, 0, { color: 0xff5048, glow: 3 });
}
