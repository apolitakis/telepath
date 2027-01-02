import { circle, dice, type Mason, type P2, type P3 } from '../mason.ts';
import { walls } from '../more.ts';
import { hasBench, hasTree, rail, ring } from '../things.ts';
import { hasDot, hasLantern, letters } from '../sketch.ts';

/** After Ponte City in Johannesburg: a tower of homes around a hole as high as itself. */
const FLOOR = 3.1, FLOORS = 53, FOOT = 13, R = 31, IN = 18, SIDES = 48, TOP = FOOT + FLOORS * FLOOR;
const WARM = 0xffc070, PINK = 0xff4890, CYAN = 0x50d0ff;
/** Three openings through the whole ring, each four floors high: gardens for everybody. */
const GAPS = [[14, 18, 2], [28, 32, 22], [41, 45, 38]] as const;
const open = (f: number, i: number): boolean => GAPS.some(([a, b, at]) => f >= a && f < b && (i - at + SIDES) % SIDES < 7);

/** Each garden: its floor, the angle of its middle, and its corners from the lift's wall on. */
export const GARDENS = GAPS.map(([f0, f1, at]) => ({ y: FOOT + f0 * FLOOR + 0.2, top: FOOT + f1 * FLOOR, from: (at / SIDES) * 6.283185, mid: ((at + 3.5) / SIDES) * 6.283185, to: ((at + 7) / SIDES) * 6.283185 }));
/** Where the elevator starts, between two legs. */
export const CORE = 0.589;

export function build(m: Mason): void {
  m.pen.dirt = 0.4;
  hasDot(m, 'red', 0xff3030, 0.34, 14, 8); hasDot(m, 'dot', WARM, 0.16, 9, 5); hasLantern(m, 'lantern', 0xffffff, 0.9); hasTree(m, 'tree', 6, 33, 0.16, 1700, 200); hasTree(m, 'big', 13, 35, 0.2, 3200, 400); hasBench(m, 'bench', 2.2, WARM);
  m.part('wash', 300, () => { for (let k = 0; k < 7; k++) m.use('cloth', [0xffffff, 0xd86a5a, 0x6a9cd8, 0xe8d070, 0xffffff, 0x8cc890, 0xd8a0d0][k], { dirt: 0.1 }).sheet(2, 3, (s, t) => [-5 + k * 1.5 + s * 1.1, -1.5 * t, 0.12 * Math.sin(s * 3 + k + t * 2)], true, 0.02); m.use('steel', 0x9aa0a6).tube([[-6.5, 0.05, 0], [6, 0.05, 0]], 0.02, 4, 0, false); }, 'same');
  const out = circle(R, SIDES), inn = circle(IN, SIDES).toReversed();
  for (let f = 0; f < FLOORS; f++) {
    const y = FOOT + f * FLOOR;
    walls(m, out, out, y, y + FLOOR, { bay: 2.05, floor: FLOOR, kind: 3, seed: 41, awake: 0.55, far: 1, wall: 0x8a867c, post: 0.08, slab: 0.16, deep: 5 }, f, true, (i) => open(f, i));
    walls(m, inn, inn, y, y + FLOOR, { bay: 2.35, floor: FLOOR, kind: 1, seed: 43, awake: 0.62, far: 1, wall: 0x7c786e, post: 0.1, slab: 0.16, deep: 5 }, f, true, (i) => open(f, SIDES - 2 - i));
  }
  m.section('ring', 1e9, 4, () => {
    for (let f = 0; f <= FLOORS; f++) { const y = FOOT + f * FLOOR; m.use('rawConcrete', 0x9c988c, { dirt: 0.5 }).wall(circle(R + 0.5, SIDES), y - 0.24, y + 0.16, false, true, true).wall(circle(IN - 0.4, SIDES), y - 0.24, y + 0.16, true, true, true); ring(m, R - 0.2, R + 0.5, y + 0.16, 0, 0, SIDES); ring(m, IN - 0.4, IN + 0.1, y + 0.16, 0, 0, SIDES); ring(m, R - 0.2, R + 0.5, y - 0.24, 0, 0, SIDES, false); }
    for (let i = 0; i < SIDES; i += 2) { const a = (i / SIDES) * 6.283; m.use('rawConcrete', 0xa8a498, { dirt: 0.5 }).put(Math.sin(a) * R, 0, Math.cos(a) * R, (a * 180) / Math.PI, () => m.box(-0.34, FOOT, -0.3, 0.34, TOP + 3, 1, 0.03)); if (i % 4 === 0) m.put(Math.sin(a) * IN, 0, Math.cos(a) * IN, (a * 180) / Math.PI, () => m.box(-0.3, FOOT, -0.9, 0.3, TOP + 2, 0.3, 0.03)); }
    // The gardens: floor, ceiling and sides of each opening.
    for (const [f0, f1, at] of GAPS) { const [y0, y1] = [FOOT + f0 * FLOOR, FOOT + f1 * FLOOR], o: P2[] = []; for (let i = 0; i <= 7; i++) { const a = ((at + i) / SIDES) * 6.283; o.push([Math.sin(a) * R, Math.cos(a) * R]); } for (let i = 7; i >= 0; i--) { const a = ((at + i) / SIDES) * 6.283; o.push([Math.sin(a) * IN, Math.cos(a) * IN]); } m.use('planks', 0x8c7a68, { dirt: 0.3 }).plate(o, y0 + 0.2); m.use('rawConcrete', 0xa8a498).plate(o, y1 - 0.25, [], false).wall([o[7], o[8]], y0, y1, true, false).wall([o[15], o[0]], y0, y1, true, false); m.light(WARM, 2.6, 6); for (let i = 1; i < 7; i++) { const a = ((at + i) / SIDES) * 6.283; m.beam([Math.sin(a) * (IN + 1), y1 - 0.34, Math.cos(a) * (IN + 1)], [Math.sin(a) * (R - 1), y1 - 0.34, Math.cos(a) * (R - 1)], 0.14, 0.08); } }
    m.use('rawConcrete', 0x8c887c, { dirt: 0.5 }); ring(m, IN, R, TOP + 0.1, 0, 0, SIDES);
  });
  GAPS.forEach(([f0, , at], g) => { for (let k = 0; k < 7; k++) { if (k === 3) continue; const a = ((at + 0.8 + k * 0.9) / SIDES) * 6.283, r = [20.6, 27.6, 24][k % 3]; m.copy('tree', Math.sin(a) * r, FOOT + f0 * FLOOR + 0.2, Math.cos(a) * r, k * 50, [0xffa8c8, 0xc8d868, 0xff9850][g], [0.9, 1, 0.9]); } });
  crown(m); foot(m); inside(m); gardens(m);
}

/** A band of light around the top that one sees from the whole city, and the name on it. */
function crown(m: Mason): void {
  m.section('crown', 1e9, 3, () => {
    m.use('painted', 0x14161a, { dirt: 0.2 }).wall(circle(R + 1.1, SIDES), TOP + 1, TOP + 11, false, true, true).wall(circle(R + 0.5, SIDES), TOP + 1, TOP + 11, true, true, true); ring(m, R + 0.5, R + 1.1, TOP + 11, 0, 0, SIDES);
    for (const [y, c] of [[1.2, PINK], [2, PINK], [10, CYAN], [10.8, CYAN]] as const) m.light(c, 3.2, 4).wall(circle(R + 1.22, SIDES), TOP + y - 0.16, TOP + y + 0.16, false, true, true);
    m.use('steel', 0x80868c, { dirt: 0.4 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; m.beam([Math.sin(a) * (R + 0.4), TOP + 10, Math.cos(a) * (R + 0.4)], [Math.sin(a) * (R - 5), TOP + 0.2, Math.cos(a) * (R - 5)], 0.24, 0.24); }
  });
  const word = '井戸THE WELL　';
  for (let k = 0; k < 3; k++) [...word].forEach((c, i) => { const a = ((k + (i + (i > 1 ? 0.5 : 0)) / 12.5) / 3) * 6.283; if (c.trim()) letters(m, c, 6.6, Math.sin(a) * (R + 1.25), TOP + 6, Math.cos(a) * (R + 1.25), (a * 180) / Math.PI, { color: i < 2 ? 0xffffff : CYAN, glow: 2, deep: 0.25 }); });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; m.copy('red', Math.sin(a) * (R + 0.8), TOP + 11.5, Math.cos(a) * (R + 0.8)); }
}

function foot(m: Mason): void {
  const rnd = dice(4);
  m.section('foot', 1e9, 2.6, () => {
    // Legs in pairs, and under them one walks straight into the hole.
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, s = Math.sin(a), c = Math.cos(a); m.use('rawConcrete', 0xa8a498, { dirt: 0.55 }).tube([[s * (R + 3), 0, c * (R + 3)], [s * (R - 1), FOOT, c * (R - 1)]], (t) => 1.5 - t * 0.3, 14); m.tube([[s * (IN + 5), 0, c * (IN + 5)], [s * (IN + 2), FOOT, c * (IN + 2)]], 1, 12); }
    m.use('rawConcrete', 0x94907f, { dirt: 0.5 }); ring(m, IN, R + 0.5, FOOT - 0.3, 0, 0, SIDES, false); m.light(WARM, 2.6, 5); for (const r of [21, 27]) m.tube(circle(r, 61).map(([x, z]): P3 => [x, FOOT - 0.4, z]), 0.07, 5, 0, false);
    m.use('paving', 0x74706a, { kind: 'wet', dirt: 0.5 }).plate(circle(62, 64).map(([x, z]): P2 => [Math.max(-62, Math.min(62, x * 1.42)), Math.max(-62, Math.min(62, z * 1.42))]), 0.02);
    for (let k = 0; k < 7; k++) { const a = k * 0.898 + 0.3; m.put(Math.sin(a) * 25, 0, Math.cos(a) * 25, (a * 180) / Math.PI, () => { m.use('painted', [0xa83028, 0x28608c, 0x3c7c54, 0xc89020, 0x8c3c74, 0x4c5058, 0xb05c28][k], { dirt: 0.3 }).box(-3, 0, -2, 3, 3.4, 2, 0.05, 'y'); m.light(0xffe0b0, 1.8, 4).box(-2.7, 1, 2, 2.7, 2.8, 2.06, 0); m.light([PINK, CYAN, WARM][k % 3], 2.8, 2).box(-3, 3.1, 2.02, 3, 3.3, 2.1, 0); }); }
  });
  for (let k = 0; k < 46; k++) { const a = rnd() * 6.283, r = 42 + rnd() * 17; if (Math.abs(Math.sin(a) * 2) > 0.5) m.copy('tree', Math.sin(a) * r, 0, Math.cos(a) * r, rnd() * 360, [0x4a6a34, 0x5c7438, 0x3e5e3a][k % 3], [1, 1 + rnd() * 0.5, 1]); }
  for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; m.copy('dot', Math.sin(a) * (R + 4.4), 3.4, Math.cos(a) * (R + 4.4)); }
}

/** The hole: bare rock at its bottom with a pond and one great tree, washing from side to side, and bridges higher up. */
function inside(m: Mason): void {
  const rnd = dice(14);
  m.section('bottom', 1e9, 1.8, () => {
    m.use('soil', 0x6a6050, { dirt: 0.7 }).sheet(40, 10, (s, t) => { const a = s * 6.283, r = t * (IN - 0.9); return [Math.cos(a) * r, 0.03 - 0.3 * Math.max(0, t - 0.9) + (1 - t) * 1.6 * (0.6 + 0.4 * Math.sin(a * 3)) * Math.sin(t * 3.14 * 0.5 + 0.3), Math.sin(a) * r]; }, true);
    for (let k = 0; k < 26; k++) { const a = rnd() * 6.283, r = 6 + rnd() * 10, q = 0.7 + rnd() * 1.9; m.use('granite', 0x7c766a, { dirt: 0.7 }).lathe([[0, q], [q * 0.8, q * 0.8], [q * 1.1, 0.2], [q, -0.4]], Math.sin(a) * r, 0.1, Math.cos(a) * r, 7); }
    m.use('pebbles', 0x2c6c74, { kind: 'water', dirt: 0 }).plate(circle(4.6, 26, -6, 6), 1.05); m.light(CYAN, 3, 20).box(-6.4, 1.1, 5.6, -5.6, 1.15, 6.4, 0);
    for (const [x, z] of [[9, 9], [-11, -8], [10, -10]]) m.flood(x, 1.8, z, [-x / 40, 1, -z / 40], 0xffc890, 900, 0.7);
  });
  m.copy('big', 3, 1, -2, 0, 0xffb0cc, [1.2, 1.3, 1.2]);
  for (let k = 0; k < 24; k++) { const a = rnd() * 3.14, y = 18 + k * 6; m.copy('wash', Math.cos(a) * 3, y, Math.sin(a) * 3, (a * 180) / Math.PI, 0xffffff, [1.25, 1.2, 1]); }
  for (let k = 0; k < 9; k++) { const a = k * 0.7, y = 22 + k * 15; for (let j = -7; j <= 7; j++) m.copy('lantern', Math.sin(a) * j * 2.3, y - (1 - (j / 7) ** 2) * 2.4, Math.cos(a) * j * 2.3, 0, [0xff5038, WARM, PINK][(k + j + 20) % 3]); }
}

/** What makes the three openings gardens: rails, lamps, a table for whoever lives on that floor, and a bridge over the hole to the other side. */
function gardens(m: Mason): void {
  GARDENS.forEach(({ y, mid, from, to }, g) => {
    const tint = [PINK, WARM, CYAN][g], arc = (r: number, a: number, b: number): P2[] => Array.from({ length: 9 }, (_, i): P2 => { const t = a + ((b - a) * i) / 8; return [Math.sin(t) * r, Math.cos(t) * r]; }), gap = 1.45 / IN;
    m.section(`garden ${g}`, 500, 1.8, () => {
      rail(m, arc(R - 0.35, from + 0.01, to - 0.01), y, false, tint); rail(m, arc(IN + 0.3, from + 0.01, mid - gap), y, false); rail(m, arc(IN + 0.3, mid + gap, to - 0.01), y, false);
      // The bridge ends at a door that only opens from inside.
      m.put(0, 0, 0, (mid * 180) / Math.PI, () => {
        m.use('checker', 0x6c7278, { dirt: 0.4 }).box(-1.3, y - 0.3, -IN + 0.2, 1.3, y, IN + 0.4, 0.02); m.light(tint, 3, 7).box(-1.2, y - 0.38, -IN + 0.4, -1.1, y - 0.3, IN, 0).box(1.1, y - 0.38, -IN + 0.4, 1.2, y - 0.3, IN, 0);
        rail(m, [[-1.22, IN + 0.3], [-1.22, -IN + 0.3]], y, false); rail(m, [[1.22, IN + 0.3], [1.22, -IN + 0.3]], y, false);
        m.use('painted', 0x2c3034, { dirt: 0.3 }).box(-1.4, y, -IN - 0.1, 1.4, y + 2.9, -IN + 0.3, 0.02, 'y'); m.use('painted', [0xa83028, 0xc89020, 0x28608c][g], { dirt: 0.3 }).box(-0.55, y + 0.02, -IN + 0.3, 0.55, y + 2.2, -IN + 0.36, 0.01); m.light(WARM, 3, 4).box(-0.5, y + 2.4, -IN + 0.3, 0.5, y + 2.5, -IN + 0.38, 0);
        // Grass with a path through it, and the table.
        m.use('grass', 0x5c7a3c, { dirt: 0.1 }); for (const s of [-1, 1]) m.box(s > 0 ? 2 : -8.6, y, IN + 1.6, s > 0 ? 8.6 : -2, y + 0.12, R - 2.2, 0.04, 'y');
        m.use('planks', 0x8c5c3c, { dirt: 0.2 }).box(-1, y + 0.7, R - 3.6, 1, y + 0.76, R - 2.8, 0.01).box(-0.85, y, R - 3.3, -0.75, y + 0.7, R - 3.1, 0).box(0.75, y, R - 3.3, 0.85, y + 0.7, R - 3.1, 0);
      });
      m.light(tint, 2.4, 5); for (const a of [from, to]) { const s = a === from ? 1 : -1, q = a + s * 0.004; m.beam([Math.sin(q) * (IN + 2), y + 0.1, Math.cos(q) * (IN + 2)], [Math.sin(q) * (R - 2), y + 0.1, Math.cos(q) * (R - 2)], 0.1, 0.1); }
    });
    const at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];
    for (const [a, r, turn] of [[mid - 0.16, 28.6, 180], [mid + 0.16, 28.6, 180], [mid - 0.2, 20, 0]] as const) m.copy('bench', ...((): [number, number, number] => { const [x, z] = at(a, r); return [x, y + 0.12, z]; })(), (a * 180) / Math.PI + turn);
    for (let k = 0; k < 9; k++) { const [x, z] = at(from + 0.06 + k * 0.1, 24.5 + Math.sin(k * 2) * 2); m.copy('lantern', x, y + 4.4 + (k % 3) * 0.5, z, 0, tint); }
    [['passer', mid - 0.05, 29.4, 180], ['courier', mid + 0.1, 20.2, 0], ['clerk', mid - 0.02, 4, 90]].forEach(([who, a, r, turn], i) => { if (i === 2 && g === 1) return; const [x, z] = at(a as number, r as number); m.place(who as 'passer', x, y + 0.02, z, ((a as number) * 180) / Math.PI + (turn as number)); });
    const [x, z] = at(from + 0.006, 24.5); letters(m, ['一', '二', '三'][g] + '庭', 1.1, x, y + 3.5, z, (from * 180) / Math.PI + 90, { font: 'dela', color: tint, glow: 2.2, deep: 0.05 });
  });
  // The elevator's house between the legs.
  m.section('core', 1e9, 1.8, () => m.put(Math.sin(CORE) * 25.5, 0, Math.cos(CORE) * 25.5, (CORE * 180) / Math.PI, () => {
    m.use('rawConcrete', 0x9c988c, { dirt: 0.5 }).box(-1.9, 0, -1.5, 1.9, FOOT, 1.5, 0.04, 'yY'); m.light(CYAN, 3, 4).box(-1.9, 3.2, 1.5, 1.9, 3.3, 1.56, 0); m.use('paving', 0x8c8880, { dirt: 0.4 }).box(-1.9, 0, 1.5, 1.9, 0.06, 4, 0.01, 'y');
  }));
  const [x, z] = [Math.sin(CORE) * 27.05, Math.cos(CORE) * 27.05]; letters(m, '昇降', 0.9, x, 4, z, (CORE * 180) / Math.PI, { color: CYAN, glow: 2.4, deep: 0.05 });
}
