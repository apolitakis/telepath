import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasDot, letters, steps } from '../sketch.ts';
import { hasBench, rail } from '../things.ts';

/** After the Kashima and Kimitsu works by night and the melt shops of Linz: a steelworks that never goes out, four hundred meters long. */
const RUST = 0x6c4434, IRON = 0x4c5258, PALE = 0x8a8478, WARM = 0xffb860, HOT = 0xff6a1c, MELT = 0xffa040, WHITE = 0xe8f4ff, GREEN = 0x80ffc8, RED = 0xff3030;
const steel = { dirt: 0.6, metal: 0.25, rough: 1.3 } as const;
/** The melt shop, where iron becomes steel, and the mill, where steel becomes long. */
const SHOP = { x0: -172, x1: 148, z0: -46, z1: 26, high: 42, top: 54 }, MILL = { x0: -172, x1: 172, z0: 66, z1: 108, high: 20, top: 26 };
const BAYS = 16, LONG = (SHOP.x1 - SHOP.x0) / BAYS;
/** The floor that the men work on, and the three vessels that stand in it. */
const FLOOR = { x0: -92, x1: 52, z0: -45, z1: -12, y: 14 }, VESSELS = [-64, -20, 24] as const;
const FURNACES = [[-118, -122], [-28, -122]] as const;
/** Where cranes run. */
const RAIL = 33;

export function build(m: Mason): void {
  m.pen.dirt = 0.6;
  hasDot(m, 'lamp', WARM, 0.19, 14, 18); hasDot(m, 'cold', GREEN, 0.17, 12, 13); hasDot(m, 'white', WHITE, 0.17, 13, 14); hasDot(m, 'red', RED, 0.34, 14, 8);
  ground(m); shop(m); floor(m); vessels(m); cranes(m); casting(m); mill(m); for (const [x, z] of FURNACES) furnace(m, x, z); belts(m); stacks(m); gas(m); yard(m); dawn(m);
}

function ground(m: Mason): void {
  m.section('ground', 1e9, 7, () => {
    m.use('asphalt', 0x3a3836, { kind: 'wet', dirt: 0.8 }).plate(rect(-188, -188, 188, 188), 0.01);
    m.use('concrete', 0x45413d, { dirt: 0.9, rough: 0.8 }).plate(rect(SHOP.x0, SHOP.z0, SHOP.x1, SHOP.z1), 0.04).plate(rect(MILL.x0, MILL.z0, MILL.x1, MILL.z1), 0.04);
  });
  m.section('track', 500, 8, () => { m.use('steel', 0x9c9894, { dirt: 0.4 }); for (const z of [-70, 46]) for (const o of [-0.75, 0.75]) m.box(-188, 0, z + o - 0.05, 188, 0.14, z + o + 0.05, 0, 'yzZ'); m.use('planks', 0x3c3028, { dirt: 0.9 }); for (const z of [-70, 46]) for (let k = 0; k < 90; k++) m.box(-187 + k * 4.2, 0, z - 1.3, -186.6 + k * 4.2, 0.05, z + 1.3, 0, 'y'); });
  // A wall of old plates around it, open where the roads and the rails go in.
  m.section('fence', 1e9, 6, () => m.solid(() => { m.use('corrugated', 0x54463c, { dirt: 0.8 });
    for (const [a, b] of [[-186, -150], [-130, 30], [60, 186]]) m.box(a, 0, 185.6, b, 3.4, 186, 0, 'y'); for (const [a, b] of [[-186, -60], [-36, 90], [120, 186]]) m.box(a, 0, -186, b, 3.4, -185.6, 0, 'y');
    for (const x of [-186, 185.6]) for (const [a, b] of [[-186, -80], [-60, -48], [28, 36], [56, 64], [110, 186]]) m.box(x, 0, a, x + 0.4, 3.4, b, 0, 'y'); }));
}

/** A hall as long as a street, open at both ends and down both sides, and along its ridge so that the heat can get out. */
function shop(m: Mason): void {
  const { x0, x1, z0, z1, high, top } = SHOP, mid = (z0 + z1) / 2;
  m.part('frame', 1e9, () => {
    m.use('metal', IRON, steel);
    for (const s of [-1, 1]) { for (const o of [0, 2.4]) m.beam([0, 0, s * (36 - o)], [0, o ? RAIL : high, s * (36 - o)], 0.9, 0.9, 0.14); for (let k = 0; k < 8; k++) m.beam([0, k * 4.1, s * (k % 2 ? 36 : 33.6)], [0, (k + 1) * 4.1, s * (k % 2 ? 33.6 : 36)], 0.24, 0.24); }
    for (const s of [-1, 1]) { m.beam([0, high, s * 36], [0, top - 4, s * 10], 0.5, 0.7).beam([0, high - 4, s * 36], [0, high - 1.4, s * 10], 0.4, 0.5); for (let k = 0; k < 6; k++) { const t = k / 6, u = (k + 1) / 6, p = (q: number, up: boolean): P3 => [0, up ? high + (top - 4 - high) * q : high - 4 + 2.6 * q, s * (36 - 26 * q)]; m.beam(p(k % 2 ? t : t, k % 2 === 0), p(u, k % 2 === 1), 0.22, 0.22); } m.beam([0, high - 1.4, s * 10], [0, top, s * 10], 0.4, 0.4); }
    m.beam([0, high - 1.4, -10], [0, high - 1.4, 10], 0.4, 0.5).beam([0, top, -11], [0, top + 2, 0], 0.4, 0.5).beam([0, top + 2, 0], [0, top, 11], 0.4, 0.5);
  }, 'same');
  for (let k = 0; k <= BAYS; k++) { const x = x0 + k * LONG; m.copy('frame', x, 0, mid); for (const s of [-1, 1]) m.stop(x - 0.5, 0, mid + s * 36 - (s > 0 ? 3 : 0.5), x + 0.5, high, mid + s * 36 + (s > 0 ? 0.5 : 3)); for (const s of [-1, 1]) m.copy('white', x, high - 4.6, mid + s * 20); }
  m.section('shop', 1e9, 5, () => {
    m.use('metal', IRON, steel); for (const s of [-1, 1]) { const z = mid + s * 34.8; m.beam([x0, RAIL - 0.9, z], [x1, RAIL - 0.9, z], 0.8, 1.8, 0.16); m.stop(x0, RAIL - 1.8, z - 0.4, x1, RAIL, z + 0.4); m.beam([x0, high, mid + s * 36], [x1, high, mid + s * 36], 0.6, 0.8); }
    // Sheets on the walls, in two bands. Under them and between them the night shows.
    const rnd = dice(41); for (let k = 0; k < BAYS; k++) for (const s of [-1, 1]) for (const [y0, y1] of [[11, 21], [25, 38]]) { if (rnd() < 0.13) continue; const [a, b, z] = [x0 + k * LONG + 0.3, x0 + (k + 1) * LONG - 0.3, mid + s * 36.7]; m.use('corrugated', [0x6a5c50, 0x5c5450, 0x74584a, 0x5c6460][Math.floor(rnd() * 4)], { dirt: 0.8 }).box(a, y0, z - 0.08, b, y1, z + 0.08, 0); m.stop(a, y0, z - 0.12, b, y1, z + 0.13); }
    for (const s of [-1, 1]) for (let k = 0; k < BAYS; k++) { const [a, b] = [x0 + k * LONG, x0 + (k + 1) * LONG], [p, q]: [P2, P2] = [[mid + s * 37.6, high + 0.2], [mid + s * 10.6, top - 3.5]]; if (k === 4 || k === 11) continue; m.use('corrugated', k % 3 ? 0x5c524a : 0x6c5a4c, { dirt: 0.8 }); if (s > 0) m.quad([a, p[1], p[0]], [b, p[1], p[0]], [b, q[1], q[0]], [a, q[1], q[0]], true); else m.quad([b, p[1], p[0]], [a, p[1], p[0]], [a, q[1], q[0]], [b, q[1], q[0]], true); m.slant('z', p[0], q[0], a, b, p[1] + 0.1, q[1] + 0.1, 0.3); }
    m.use('corrugated', 0x54483f, { dirt: 0.8 }); for (const s of [-1, 1]) { if (s > 0) m.quad([x0, top + 0.2, mid + 12.4], [x1, top + 0.2, mid + 12.4], [x1, top + 2.3, mid], [x0, top + 2.3, mid], true); else m.quad([x1, top + 0.2, mid - 12.4], [x0, top + 0.2, mid - 12.4], [x0, top + 2.3, mid], [x1, top + 2.3, mid], true); m.slant('z', mid + s * 12.4, mid, x0, x1, top + 0.2, top + 2.3, 0.3); }
  });
  // The ends: only the gable is shut, and the name of the works stands on it.
  for (const [x, way] of [[x0, -1], [x1, 1]] as const) { m.section('gables', 1e9, 5, () => m.put(x + way * 0.3, 0, mid, way * 90, () => { const o: P2[] = [[-37, -30], [37, -30], [37, -high], [10.4, 3.6 - top], [10.4, -top], [0, -top - 2], [-10.4, -top], [-10.4, 3.6 - top], [-37, -high]]; m.put(0, 0, 0, 0, () => m.use('corrugated', 0x5c524a, { dirt: 0.8 }).plate(o, 0.15).plate(o, -0.15, [], false), 90); })); m.stop(x - 0.4, 30, z0, x + 0.4, high, z1).stop(x - 0.4, high, mid - 22, x + 0.4, top + 1, mid + 22); letters(m, '暁製鋼', 8, x + way * 0.7, 38, mid, way * 90, { color: HOT, glow: 2.4, deep: 0.4, power: 1.4 }); letters(m, 'DAYBREAK STEEL', 2.3, x + way * 0.7, 32.2, mid, way * 90, { color: WHITE, glow: 2, deep: 0.16 }); }
}

/** What stands on the floor of the hall: spare ladles being dried over flames, pots of slag, baskets of scrap, and lines to walk between. */
function floor(m: Mason): void {
  m.section('bays', 1e9, 4, () => {
    for (let k = 0; k < BAYS; k++) for (const z of [-28, 10]) { if (z < 0 && k > 3 && k < 15) continue; m.light(0xffe2b8, 6, 17).box(SHOP.x0 + (k + 0.3) * LONG, high(z) - 0.1, z - 0.4, SHOP.x0 + (k + 0.7) * LONG, high(z), z + 0.4, 0, 'Y'); }
    m.use('paint', 0xe0b030, { dirt: 0.7, rough: 1.2 }); for (const z of [-8.6, 18]) m.box(-168, 0, z - 0.14, 144, 0.06, z + 0.14, 0, 'yzZ');
    for (let k = 0; k < 5; k++) { const x = -160 + k * 11; ladle(m, x, 0.5, -34); m.pillar(2.5, x, -34, 0, 5.4); m.light(k % 2 ? MELT : HOT, 3.4, 22).lathe([[0, 5.1], [1.9, 5.1], [1.9, 5.14], [0, 5.3]], x, 0, -34, 16); m.use('rawConcrete', 0x5c5650).box(x - 3, 0, -37, x + 3, 0.5, -31, 0.05, 'y'); }
  });
  m.part('pot', 300, () => { m.use('metal', 0x54443a, { dirt: 0.9, metal: 0.25, rough: 1.3 }).lathe([[0.7, 0.3], [1.5, 1.2], [1.9, 2.8], [1.75, 2.8], [1.6, 2.2]], 0, 0, 0, 18); m.light(HOT, 2, 7).lathe([[0, 2.44], [1.66, 2.4], [1.66, 2.42], [0, 2.5]], 0, 0, 0, 14); m.use('metal', IRON, steel).box(-1.4, 0, -1.4, 1.4, 0.4, 1.4, 0.05); }, 'same');
  m.part('scrap', 260, () => { m.use('metal', 0x6c5a4c, { dirt: 0.9, metal: 0.25, rough: 1.3 }).box(-3, 0.3, -1.5, 3, 2.2, 1.5, 0.05); const r = dice(5); for (let k = 0; k < 34; k++) m.use('metal', [0x8a8480, 0x7c5040, 0x5c6468][k % 3], { dirt: 0.6, metal: 0.5 }).put(-2.6 + r() * 5.2, 2.1 + r() * 0.5, -1.2 + r() * 2.4, r() * 180, () => m.box(-0.5 - r() * 0.5, -0.05, -0.16, 0.5, 0.05, 0.16, 0), r() * 70 - 35, r() * 70 - 35); }, () => m.use('metal', 0x6c5a4c).box(-3, 0, -1.5, 3, 2.4, 1.5, 0));
  for (let k = 0; k < 15; k++) { const x = -158 + k * 20 + (k % 3) * 3; if (k % 3 === 2) { m.copy('scrap', x, 0.04, 22.4); m.stop(x - 3, 0, 20.9, x + 3, 2.4, 23.9); } else { m.copy('pot', x, 0.04, 22.6); m.pillar(1.8, x, 22.6, 0, 2.8); } }
}
/** How high lamps hang over the floor at z, right under the steel. */
const high = (z: number): number => (z < 0 ? 31 : 30);

/** Three vessels like eggs with their tops cut off. One blows, one pours, one is being filled. */
function vessels(m: Mason): void {
  const { x0, x1, z0, z1, y } = FLOOR;
  m.section('floor', 1e9, 3, () => {
    const holes = VESSELS.map((x) => rect(x - 7, -36, x + 7, -20));
    m.use('checker', 0x5c5854, { dirt: 0.8 }).slab(rect(x0, z0, x1, z1), y - 0.4, y, holes);
    // Around the holes it is solid.
    m.stop(x0, y - 0.4, z0, x1, y, -36).stop(x0, y - 0.4, -20, x1, y, z1); const xs = [x0, ...VESSELS.flatMap((x) => [x - 7, x + 7]), x1]; for (let i = 0; i < xs.length; i += 2) m.stop(xs[i], y - 0.4, -36, xs[i + 1], y, -20);
    m.use('metal', IRON, steel); for (let x = x0 + 4; x < x1; x += 17) for (const z of [z0 + 2, z1 - 1]) { m.beam([x, 0, z], [x, y - 0.4, z], 0.8, 0.8, 0.12); m.pillar(0.4, x, z, 0, y); } m.beam([x0, y - 0.9, z1 - 0.3], [x1, y - 0.9, z1 - 0.3], 0.5, 1, 0.12);
    for (const [k, x] of VESSELS.entries()) { m.use('rawConcrete', 0x5c5650, { dirt: 0.9 }); m.solid(() => { for (const s of [-1, 1]) m.box(x + s * 6, 0, -31, x + s * 8.4, 19.4, -25, 0.05, 'y'); }); m.use('metal', 0x746c60, steel).tube([[x - 8, 18.4, -28], [x + 8, 18.4, -28]], 0.9, 14);
      // Its hood, which drinks the flame.
      if (k !== 1) m.use('metal', PALE, steel).turned([[5, 26.5], [5, 29], [2.4, 34], [2.4, 50]], x, 0, -30, 24); }
  });
  VESSELS.forEach((x, k) => {
    const tilt = [0, 66, -24][k];
    m.section(`vessel ${k}`, 1e9, 1.4, () => m.put(x, 18.4, -28, 0, () => {
      m.use('metal', RUST, { dirt: 0.7, metal: 0.25, rough: 1.2 }).lathe([[0, -6.4], [2.6, -6.3], [4.6, -4.4], [5.1, -2], [5.1, 2], [4.3, 4.6], [2.6, 7.2]], 0, 0, 0, 34); m.use('metal', IRON, steel).lathe([[5.1, -1.1], [5.7, -1.1], [5.7, 1.1], [5.1, 1.1]], 0, 0, 0, 34);
      m.use('brick', 0x3c2a24, { dirt: 0.9 }).lathe([[2.6, 7.2], [2.9, 7.2], [2.9, 7.5], [2.1, 7.5], [2.1, 7.1]], 0, 0, 0, 30); m.light(MELT, 5, 30).lathe([[0, 7.06], [2.1, 7.06], [2.1, 7.1], [0, 7.12]], 0, 0, 0, 26);
      for (let i = 0; i < 12; i++) { const a = i * 0.5236; m.light(HOT, 2.2, 4).box(Math.sin(a) * 4.72 - 0.06, -3.6, Math.cos(a) * 4.72 - 0.06, Math.sin(a) * 4.72 + 0.06, -2.9, Math.cos(a) * 4.72 + 0.06, 0); }
    }, tilt));
    m.pillar(5, x, -28, 12.4, 24);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.copy(i % 2 ? 'lamp' : 'cold', x + s * 8.6, 16 + i * 3, -24);
  });
  // The first one blows: a flame stands in its mouth. The second pours into a ladle on a car.
  m.section('fire', 1e9, 1.2, () => {
    for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.3 + (k % 3) * 0.4; m.light(k % 2 ? MELT : HOT, 5, 34).lathe([[0.9, 0], [1.15, 0.9], [0.6, 2], [0, 3.2 + (k % 3) * 0.6]], VESSELS[0] + Math.sin(a) * r, 25.6, -28 + Math.cos(a) * r, 9); }
    const x = VESSELS[1]; m.light(MELT, 5, 40).tube([[x, 21, -21.2], [x, 20.6, -20.2], [x, 18, -19.3], [x, 12, -18.9], [x, 5.4, -18.8]], (t) => 0.7 - t * 0.3, 12, 1.4); m.light(HOT, 4, 10).lathe([[0, 5.3], [1.9, 5.3], [1.9, 5.36], [0, 5.4]], x, 0, -18.8, 20);
    ladle(m, x, 0.9, -18.8); m.use('painted', 0x2c2824, { dirt: 0.8 }).box(x - 2.8, 0.2, -21.6, x + 2.8, 0.9, -16, 0.05); m.pillar(2.4, x, -18.8, 0, 6);
  });
  // The pulpit: a cabin of glass from where they watch it, warm, with plants.
  m.section('pulpit', 500, 1.6, () => { const [a, b, c, d, f] = [34, 50, -18, -12.4, 17.4]; m.solid(() => { m.use('metal', 0x50605c, steel).box(a, f - 0.3, c, b, f, d, 0.04).box(a, f + 3, c, b, f + 3.3, d, 0.04).box(a, f, c, b, f + 3, c + 0.15, 0); }); for (const x of [a + 1, b - 1]) m.beam([x, y, c + 1], [x, f - 0.3, c + 1], 0.3, 0.3); m.light(0xffe0b0, 4, 9).box(a + 1, f + 2.9, c + 2, b - 1, f + 2.97, c + 2.3, 0, 'Y'); m.use('painted', 0x28302e).box(a + 1, f, d - 1.3, b - 1, f + 0.95, d - 0.6, 0.04); m.light(GREEN, 2, 4).box(a + 1.4, f + 0.95, d - 1.2, b - 1.4, f + 0.99, d - 0.8, 0, 'y'); for (let k = 0; k < 8; k++) m.pane([a + k * 2, f, d], [a + k * 2 + 1.94, f, d], [a + k * 2 + 1.94, f + 3, d], [a + k * 2, f + 3, d]); m.stop(a, f, d - 0.1, b, f + 1.2, d + 0.1);
    m.use('checker', 0x5c5854); steps(m, 'x', 53, 50 + 0.02, c, c + 1.6, f - 0.6, f); });
  m.section('rails', 320, 2, () => { rail(m, [[x0, z1 - 0.2], [x1 - 0.2, z1 - 0.2], [x1 - 0.2, -36]], y, false, 0); for (const x of VESSELS) rail(m, [[x - 7.2, -19.8], [x + 7.2, -19.8]], y, false, 0); rail(m, [[x0 + 0.2, z0], [x0 + 0.2, -19]], y, false, 0); });
  // Up to the floor: stairs at its west end, wide enough for six.
  m.section('stairs', 700, 2, () => { m.use('checker', 0x6c6862, { dirt: 0.7 }); steps(m, 'x', -114, x0, -18, -13, 0.04, y); for (const z of [-18, -13]) m.use('metal', IRON, steel).beam([-114, 0, z], [x0, y, z], 0.14, 0.5); }); m.slant('x', -114, x0, -18, -13, 0, y, 0);
  for (let k = 0; k < 18; k++) m.copy(k % 3 ? 'lamp' : 'white', x0 + 4 + k * 8.2, y - 1.6, z1 - 0.2);
  for (const [x, z, t] of [[-40, -14, 150], [-38.6, -14.4, 200], [4, -15, 190]] as const) m.place('courier', x, y + 0.02, z, t); m.place('clerk', 42, 17.42, -14.8, 0);
}

/** A bucket for three hundred tons. Its foot is at y. */
function ladle(m: Mason, x: number, y: number, z: number, s = 1): void {
  m.use('metal', 0x4c403a, { dirt: 0.8, metal: 0.25, rough: 1.2 }).lathe([[0, 0], [1.9, 0], [2.1, 0.5], [2.5, 4.6], [2.5, 4.9], [2.1, 4.9], [2, 4.3]].map(([r, h]) => [r * s, h * s]), x, y, z, 26); m.use('metal', IRON, steel); for (const h of [1.4, 3.2]) m.lathe([[2.2 * s, h * s], [2.6 * s, h * s], [2.6 * s, (h + 0.3) * s], [2.2 * s, (h + 0.3) * s]], x, y, z, 26);
  for (const k of [-1, 1]) m.box(x + k * 2.3 * s, y + 2.6 * s, z - 0.35 * s, x + k * 3.1 * s, y + 3.3 * s, z + 0.35 * s, 0.05);
}
/** Cranes as wide as the hall. Two carry full ladles over your head, there and back, all night. */
function cranes(m: Mason): void {
  const mid = (SHOP.z0 + SHOP.z1) / 2;
  m.part('crane', 1e9, () => m.fine(4, () => {
    for (const x of [-3.4, 3.4]) { m.use('metal', 0xc89020, { dirt: 0.6, metal: 0.2, rough: 1.2 }).box(x - 0.7, 0.3, -34.6, x + 0.7, 2.9, 34.6, 0.05); m.use('painted', 0x242220).box(x - 1, 0, -35.4, x + 1, 0.9, -34, 0.05).box(x - 1, 0, 34, x + 1, 0.9, 35.4, 0.05); }
    for (const z of [-34.6, 34.6]) m.use('metal', 0xc89020, { dirt: 0.6, metal: 0.2 }).box(-5, 0.6, z - 0.5, 5, 1.8, z + 0.5, 0.05); m.use('metal', 0x50504c, steel).box(-4.2, 2.9, 10, 4.2, 5, 17, 0.1); m.light(WHITE, 8, 12).box(-3, 0.2, 12, 3, 0.28, 12.4, 0, 'Y').box(-3, 0.2, -12.4, 3, 0.28, -12, 0, 'Y');
    m.use('metal', 0x50605c, steel).box(-5, -3, -30, -2, 0.4, -26, 0.06); m.light(0xffe0b0, 2.4, 3).box(-4.6, -2, -25.99, -2.4, -0.6, -25.95, 0, 'z');
  }), 'same');
  m.part('load', 1e9, () => m.fine(1.6, () => {
    m.use('steel', 0x8c8884, { dirt: 0.6 }); for (const x of [-2.7, 2.7]) for (const o of [-0.3, 0.3]) m.tube([[x + o, 0, 0], [x + o, -13.6, 0]], 0.05, 5, 0, false); m.use('metal', 0xc89020, { dirt: 0.6, metal: 0.2 }).box(-3.4, -14.8, -0.5, 3.4, -13.6, 0.5, 0.1); m.use('metal', IRON, steel); for (const x of [-2.7, 2.7]) m.beam([x, -14.6, 0], [x, -18.4, 0], 0.3, 0.9);
    ladle(m, 0, -21.4, 0); m.light(MELT, 5, 26).lathe([[0, -17.1], [2, -17.1], [2, -17.06], [0, -17.02]], 0, 0, 0, 24);
  }), 'same');
  for (const [a, b, seconds, phase, z] of [[-150, -76, 64, 0, 6], [66, 132, 52, 0.4, 3]] as const) for (const part of ['crane', 'load'] as const) m.movers.push({ part, path: [[a, RAIL, mid + (part === 'load' ? z + 3 : 0)], [b, RAIL, mid + (part === 'load' ? z + 3 : 0)]], seconds, phase, turn: 0 });
  m.copy('crane', -6, RAIL, mid); for (const x of [-9.4, -2.6]) m.stop(x - 0.75, RAIL, mid - 35, x + 0.75, RAIL + 3, mid + 35);
}

/** Where it becomes solid: six strands of light come down a bend and lie flat. */
function casting(m: Mason): void {
  const x0 = 78, z = -28;
  m.section('casting', 1e9, 2, () => {
    m.solid(() => { m.use('metal', IRON, steel); for (const s of [-1, 1]) for (const x of [x0 - 6, x0 + 5]) m.box(x - 0.5, 0, z + s * 11 - 0.5, x + 0.5, 20, z + s * 11 + 0.5, 0.04, 'y'); m.use('checker', 0x5c5854, { dirt: 0.8 }).box(x0 - 8, 20, z - 13, x0 + 6, 20.4, z + 13, 0.03); });
    for (let k = 0; k < 6; k++) { const s = z - 8.5 + k * 3.4, R = 15; const arc = Array.from({ length: 13 }, (_, i): P3 => { const a = (i / 12) * 1.571; return [x0 + 2 + R - Math.cos(a) * R, 18 - Math.sin(a) * R, s]; });
      m.light(k % 2 ? MELT : HOT, 3.4, 9).tube([[x0 + 2, 20, s], ...arc, [140, 3, s]], 0.42, 8, 0, true);
      m.use('metal', 0x50504c, steel); arc.forEach((p, i) => { if (i % 2) m.box(p[0] - 0.9, p[1] - 0.9, s - 0.95, p[0] + 0.9, p[1] + 0.9, s - 0.6, 0.04); }); }
    m.use('metal', 0x50504c, steel); for (let x = 97; x < 142; x += 3) m.box(x - 0.25, 1.9, z - 11, x + 0.25, 2.5, z + 11, 0.05); for (const s of [-11, 11]) m.box(95, 0, z + s - 0.4, 143, 2.4, z + s + 0.4, 0.05, 'y'); m.stop(95, 0, z - 11, 143, 3.3, z + 11);
  });
  m.section('rails', 320, 2, () => rail(m, [[x0 - 7.8, z - 12.8], [x0 - 7.8, z + 12.8], [x0 + 5.8, z + 12.8], [x0 + 5.8, z - 12.8]], 20.4, true, 0));
  for (let k = 0; k < 8; k++) m.copy('lamp', x0 - 8 + (k % 2) * 14, 19, z - 12 + Math.floor(k / 2) * 8);
}

/** The mill: one bar of light runs through eight stands and back, and is longer every time. */
function mill(m: Mason): void {
  const { x0, x1, z0, z1, high, top } = MILL, mid = (z0 + z1) / 2, n = 14, d = (x1 - x0) / n;
  m.section('mill', 1e9, 5, () => {
    for (let k = 0; k <= n; k++) { const x = x0 + k * d; m.use('metal', IRON, steel); for (const z of [z0, z1]) { m.beam([x, 0, z], [x, high, z], 0.7, 0.7, 0.12); m.pillar(0.4, x, z, 0, high); } m.beam([x, high, z0], [x, top, mid], 0.4, 0.6).beam([x, top, mid], [x, high, z1], 0.4, 0.6).beam([x, high, z0], [x, high, z1], 0.3, 0.3); }
    for (let k = 0; k < n; k++) { const [a, b] = [x0 + k * d, x0 + (k + 1) * d]; m.use('corrugated', k % 3 ? 0x5c5450 : 0x6c5648, { dirt: 0.8 }); if (k % 5 !== 2) { m.quad([a, high + 0.3, z1 + 1.4], [b, high + 0.3, z1 + 1.4], [b, top + 0.3, mid], [a, top + 0.3, mid], true); m.slant('z', z1 + 1.4, mid, a, b, high + 0.3, top + 0.3, 0.3); } if (k % 5 !== 0) { m.quad([b, high + 0.3, z0 - 1.4], [a, high + 0.3, z0 - 1.4], [a, top + 0.3, mid], [b, top + 0.3, mid], true); m.slant('z', z0 - 1.4, mid, a, b, high + 0.3, top + 0.3, 0.3); } for (const z of [z0, z1]) { m.box(a, 7, z - 0.1, b, high, z + 0.1, 0); m.stop(a, 7, z - 0.12, b, high, z + 0.13); } }
  });
  m.section('line', 1e9, 2.6, () => {
    m.use('metal', 0x484c50, steel); for (const s of [-2.2, 2.2]) m.box(x0 + 4, 0, mid + s - 0.4, x1 - 4, 1, mid + s + 0.4, 0.05, 'y'); m.stop(x0 + 4, 0, mid - 2.6, x1 - 4, 1.05, mid + 2.6);
    for (let k = 0; k < 8; k++) { const x = -126 + k * 36; m.use('metal', k % 2 ? 0x3c6c68 : 0x50605c, { dirt: 0.6, metal: 0.2, rough: 1.2 }); m.solid(() => { for (const s of [-1, 1]) m.box(x - 2.2, 0, mid + s * 3.6 - 0.8, x + 2.2, 8.4, mid + s * 3.6 + 0.8, 0.12, 'y'); m.box(x - 2.4, 7, mid - 4.6, x + 2.4, 9.2, mid + 4.6, 0.12); }); m.use('steel', 0xa8a49c, { dirt: 0.3 }).tube([[x, 2.7, mid - 3], [x, 2.7, mid + 3]], 0.9, 16).tube([[x, 4.9, mid - 3], [x, 4.9, mid + 3]], 1.2, 16); m.stop(x - 1.2, 1.8, mid - 3, x + 1.2, 7, mid + 3); m.light(HOT, 2.4, 6).box(x - 2.3, 1.1, mid - 1.5, x + 2.3, 1.2, mid + 1.5, 0); }
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) m.light(0xffd8a0, 5, 26).box(x0 + 22 + k * 50, high - 0.6, mid + s * 12 - 0.3, x0 + 27 + k * 50, high - 0.5, mid + s * 12 + 0.3, 0, 'Y');
  });
  m.section('rollers', 420, 3, () => { m.use('steel', 0x8c8880, { dirt: 0.5 }); for (let x = x0 + 5; x < x1 - 4; x += 2) m.box(x - 0.2, 0.7, mid - 1.8, x + 0.2, 1.1, mid + 1.8, 0.06, 'yzZ'); });
  m.part('slab', 1e9, () => m.fine(6, () => m.light(MELT, 3.6, 24).box(-13, 1.12, -0.9, 13, 1.42, 0.9, 0.04)), 'same'); m.part('coil', 1e9, () => m.fine(3, () => { m.light(HOT, 2.4, 6).lathe([[0.5, -0.9], [1.15, -0.9], [1.15, 0.9], [0.5, 0.9], [0.5, -0.9]], 0, 0, 0, 22); }), 'same');
  for (const [a, b, seconds, phase] of [[-158, -34, 30, 0.1], [14, 150, 34, 0.6]] as const) m.movers.push({ part: 'slab', path: [[a, 0, mid], [b, 0, mid]], seconds, phase, turn: 0 });
  // Light for the bake where the bars run, since what moves isn't asked.
  m.section('glow', 1e9, 8, () => m.light(HOT, 0.7, 9).box(x0 + 8, 0.72, mid - 1.1, x1 - 8, 0.74, mid + 1.1, 0, 'y'));
  // Coils cool outside, each still red in the middle.
  const rnd = dice(8); m.part('roll', 260, () => m.put(0, 1.2, 0, 0, () => { m.use('metal', 0x6c665e, { dirt: 0.5, metal: 0.5, rough: 0.9 }).lathe([[0.45, -0.95], [1.2, -0.95], [1.2, 0.95], [0.45, 0.95]], 0, 0, 0, 24); m.light(HOT, 2.6, 5).spin([[0.46, 0.95], [0.46, -0.95]], 0, 0, 0, 20); }, 90), () => m.put(0, 1.2, 0, 0, () => { m.use('metal', 0x6c665e).lathe([[0, -0.95], [1.2, -0.95], [1.2, 0.95], [0, 0.95]], 0, 0, 0, 10); }, 90));
  for (let i = 0; i < 34; i++) { const [x, z] = [-150 + (i % 17) * 5.2, 122 + Math.floor(i / 17) * 7]; if (rnd() < 0.12) continue; m.copy('roll', x, 0.02, z, 0, 0xffffff); m.stop(x - 1.2, 0, z - 1, x + 1.2, 2.3, z + 1); if (rnd() < 0.3 && i % 17 < 16) { m.copy('roll', x + 2.6, 2.1, z); m.stop(x + 1.5, 2, z - 1, x + 3.7, 4.3, z + 1); } }
  letters(m, '圧延', 4.4, 172.9, 14.6, mid, 90, { color: WARM, glow: 2, deep: 0.3 });
}

/** A furnace of today: taller than Furnace Nine, boxed in its steel, with three stoves at its side. */
function furnace(m: Mason, x: number, z: number): void {
  const levels = [14, 26, 38, 50, 62, 74] as const, w = 13;
  m.section(`furnace ${x}`, 1e9, 3, () => {
    m.use('metal', RUST, { dirt: 0.7, metal: 0.25, rough: 1.3 }).lathe([[7.6, 0], [7.6, 9], [6.8, 12], [8.2, 24], [8, 28], [5.4, 52], [4.2, 56], [4.2, 62], [2.4, 66], [2.4, 74], [0, 75]], x, 0, z, 34); m.pillar(7.8, x, z, 0, 44); m.pillar(5, x, z, 44, 75);
    m.light(HOT, 4, 12).lathe([[7.62, 7.4], [7.7, 7.6], [7.62, 7.8]], x, 0, z, 32); m.use('metal', PALE, steel).tube(Array.from({ length: 41 }, (_, i): P3 => { const a = (i / 40) * 6.283; return [x + Math.sin(a) * 11, 18, z + Math.cos(a) * 11]; }), 1, 12, 0, false); for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, [s, c] = [Math.sin(a), Math.cos(a)]; m.use('metal', PALE, steel).tube([[x + s * 11, 17.3, z + c * 11], [x + s * 7, 12.6, z + c * 7]], 0.28, 6); m.light(HOT, 4, 7).lathe([[0, -0.3], [0.3, 0], [0, 0.3]], x + s * 7.4, 12.9, z + c * 7.4, 6); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { m.use('metal', IRON, steel).beam([x + a * w, 0, z + b * w], [x + a * w, 84, z + b * w], 1.1, 1.1, 0.16); m.pillar(0.55, x + a * w, z + b * w, 0, 84); }
    levels.forEach((y, k) => { m.use('metal', IRON, steel); const y0 = k ? levels[k - 1] : 0; for (const s of [-1, 1]) { m.beam([x - w, y - 0.5, z + s * w], [x + w, y - 0.5, z + s * w], 0.5, 0.9, 0.1).beam([x + s * w, y - 0.5, z - w], [x + s * w, y - 0.5, z + w], 0.5, 0.9, 0.1).beam([x - w, y0, z + s * w], [x + w, y - 1, z + s * w], 0.34, 0.34).beam([x + s * w, y0, z - w], [x + s * w, y - 1, z + w], 0.34, 0.34); }
      const r = k < 3 ? 9.4 : 7.4; m.use('checker', 0x5c5854, { dirt: 0.7 }).slab(rect(x - w - 1.5, z - w - 1.5, x + w + 1.5, z + w + 1.5), y - 0.2, y, [circle(r, 24, x, z)]); for (const [a, b, c, d] of [[-w - 1.5, -w - 1.5, w + 1.5, -r], [-w - 1.5, r, w + 1.5, w + 1.5], [-w - 1.5, -r, -r, r], [r, -r, w + 1.5, r]]) m.stop(x + a, y - 0.2, z + b, x + c, y, z + d); });
    // The crown, with its four arms, and the pipe that brings the gas down.
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.use('metal', RUST, { dirt: 0.7, metal: 0.25, rough: 1.3 }).tube([[x + a * 3, 58, z + b * 3], [x + a * 6.4, 70, z + b * 5], [x + a * 6.4, 88, z + b * 2], [x, 97, z]], 1.3, 14, 3); m.tube([[x, 96, z], [x - 5, 98, z], [x - 30, 52, z], [x - 30, 40, z]], 2.1, 18, 6); m.lathe([[1.8, 44], [6, 39], [6, 20], [1.6, 11], [1.6, 9]], x - 30, 0, z, 28); m.pillar(6, x - 30, z, 18, 40); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; m.use('metal', IRON, steel).beam([x - 30 + Math.sin(a) * 6, 0, z + Math.cos(a) * 6], [x - 30 + Math.sin(a) * 6, 24, z + Math.cos(a) * 6], 0.7, 0.7, 0.1); }
    m.use('metal', IRON, steel).box(x - 8, 84, z - 8, x + 8, 84.4, z + 8, 0.04); m.stop(x - 8, 84, z - 8, x + 8, 84.4, z + 8);
    for (let k = 0; k < 3; k++) { const [sx, sz] = [x + 27 + k * 12, z - 8]; m.use('metal', k === 1 ? 0x84604c : 0x74685c, steel).lathe([[4.8, 0], [4.8, 38], [5.2, 40], [5.2, 42], [3.6, 46], [0, 48]], sx, 0, sz, 30); m.pillar(4.9, sx, sz, 0, 46); m.use('metal', PALE, steel).tube([[sx, 14, sz + 4], [sx, 14, sz + 9]], 1, 12).tube([[sx, 46, sz], [sx, 53, sz], [sx, 53, sz + 7]], 0.6, 9, 1.4); for (let y = 6; y < 38; y += 6) m.lathe([[4.7, y - 0.12], [4.95, y - 0.12], [4.95, y + 0.12], [4.7, y + 0.12]], sx, 0, sz, 30); }
    m.use('metal', PALE, steel).tube([[x + 54, 14, z + 1], [x + 11, 14, z + 1], [x + 11, 18, z + 1]], 1.4, 16, 2).tube([[x + 54, 53, z - 1], [x + 22, 53, z - 1], [x + 10, 64, z - 1]], 0.8, 12, 2);
    for (const [a, b, c] of [[18, 20, 0xffc890], [-18, 20, HOT], [18, -20, 0xffc890], [-18, -20, 0xb0ffe0]]) m.flood(x + a, 0.8, z + b, [-a / 26, 1.3, -b / 26], c, 2400, 1); for (const [y, c] of [[27, 0xffb070], [51, 0xffc890]] as const) for (const [a, b] of [[12, 12], [-12, 12], [12, -12], [-12, -12]]) m.flood(x + a, y, z + b, [-a / 30, 1, -b / 30], c, 800, 0.7); m.flood(x + 39, 0.8, z + 6, [0, 1, -0.5], 0xffc890, 1100, 0.8);
  });
  for (const y of levels) { m.section('rails', 320, 2.4, () => rail(m, rect(x - w - 1.3, z - w - 1.3, x + w + 1.3, z + w + 1.3), y, true, 0)); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { m.copy(i % 3 ? 'lamp' : 'white', x - w + i * 5.2, y + 2.8, z + s * (w + 1.3)); m.copy(i % 2 ? 'cold' : 'lamp', x + s * (w + 1.3), y + 2.8, z - w + i * 5.2); } }
  for (let k = 0; k < 3; k++) { for (let i = 0; i < 6; i++) m.copy('lamp', x + 27 + k * 12 + Math.sin(i * 1.047) * 5.4, 42.5, z - 8 + Math.cos(i * 1.047) * 5.4); m.copy('red', x + 27 + k * 12, 49, z - 8); } for (const s of [-1, 1]) m.copy('red', x + s * 13, 85, z); m.copy('red', x, 99, z);
}

/** Covered belts that carry ore to the crowns, over the whole yard. One can run up on their roofs. */
function belts(m: Mason): void {
  const way = (a: P3, b: P3, name: string): void => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 9), at = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; m.section(name, 1e9, 4, () => { m.use('corrugated', 0x746050, { dirt: 0.8 }).beam(a, b, 3.4, 3.2, 0, 0.02); m.light(WARM, 2.2, 3); for (let k = 0; k < n; k++) { const [p, q] = [at((k + 0.3) / n), at((k + 0.7) / n)]; m.beam([p[0], p[1] + 0.3, p[2]], [q[0], q[1] + 0.3, q[2]], 3.46, 0.5); } for (const t of [0.22, 0.5, 0.78]) { const p = at(t); if (p[1] < 9) continue; m.use('metal', IRON, steel); for (const s of [-1, 1]) m.beam([p[0] + s * 3.4, 0, p[2]], [p[0] + s * 1.4, p[1] - 1.6, p[2]], 0.5, 0.5, 0.08); m.beam([p[0] - 2.4, p[1] / 2, p[2]], [p[0] + 2.4, p[1] / 2, p[2]], 0.3, 0.3); } }); };
  for (const [x, z] of FURNACES) { way([x, 4, -182], [x, 80, z - 9], 'belts'); m.slant('z', -182, z - 9, x - 1.75, x + 1.75, 5.6, 81.6, 0); }
  way([80, 30, -150], [80, 46, -60], 'belts'); m.slant('z', -150, -60, 78.25, 81.75, 31.6, 47.6, 0);
  m.section('bunkers', 1e9, 4, () => { m.solid(() => { m.use('rawConcrete', 0x746c62, { dirt: 0.9 }).box(66, 0, -170, 96, 30, -148, 0.06, 'y'); m.use('corrugated', 0x5c5450, { dirt: 0.8 }).box(64, 30, -172, 98, 34, -146, 0.04); }); for (let k = 0; k < 4; k++) m.light(WARM, 3, 6).box(69 + k * 7, 22, -147.96, 73 + k * 7, 25, -147.92, 0, 'z'); m.flood(81, 0.8, -140, [0, 1, -0.5], 0xffc890, 1500, 0.9); });
}

/** Five chimneys in a row, and a flame that burns what's left over. */
function stacks(m: Mason): void {
  for (let k = 0; k < 5; k++) { const [x, z, r, h] = [112 + (k % 2) * 4, -128 + k * 17, 3.6, 124 - k * 5]; m.section('stacks', 1e9, 5, () => { for (let i = 0; i < 10; i++) { const [y0, y1] = [(i / 10) * h, ((i + 1) / 10) * h], q = (y: number): number => r * (1 - 0.34 * (y / h)); m.use('metal', i > 4 && i % 2 ? 0xb83828 : i > 4 ? 0xd8d4c8 : 0x8c8478, { dirt: 0.5, metal: 0.2, rough: 1.3 }).lathe([[q(y0), y0], [q(y1), y1]], x, 0, z, 26); } m.use('painted', 0x282624).lathe([[r * 0.66, h], [r * 0.52, h], [r * 0.52, h - 2]], x, 0, z, 26); m.flood(x - 9, 0.8, z, [0.16, 1, 0], k % 2 ? 0xffc890 : 0xb0ffe0, 1300, 0.9); }); m.pillar(r * 0.95, x, z, 0, h * 0.4); m.pillar(r * 0.78, x, z, h * 0.4, h); for (const y of [h - 1, h * 0.66, h * 0.33]) for (let i = 0; i < 4; i++) m.copy('red', x + Math.sin(i * 1.571) * r * 0.9, y, z + Math.cos(i * 1.571) * r * 0.9); }
  const [x, z] = [162, -60]; m.section('flare', 1e9, 3, () => { m.use('metal', IRON, steel).tube([[x, 0, z], [x, 92, z]], 0.7, 12); for (let k = 0; k < 9; k++) for (const [s, c] of [[0, 1], [0.866, -0.5], [-0.866, -0.5]]) m.beam([x + s * (4 - k * 0.36), k * 10, z + c * (4 - k * 0.36)], [x + s * (3.64 - k * 0.36), (k + 1) * 10, z + c * (3.64 - k * 0.36)], 0.24, 0.24); for (let k = 0; k < 9; k++) { const a = k * 2.4; m.light(k % 2 ? MELT : HOT, 5, 60).lathe([[0.7, 0], [1.5, 2], [0.9, 5], [0, 8 + (k % 3) * 2]], x + Math.sin(a) * 0.9 + k * 0.12, 92, z + Math.cos(a) * 0.9, 9); } }); m.pillar(1.2, x, z, 0, 92);
}

/** A tank for gas that rises and sinks in its cage, and the pipes across the yard. */
function gas(m: Mason): void {
  const [x, z, r] = [146, -6, 19]; m.section('gas', 1e9, 3, () => { m.use('metal', 0x8c8c80, steel).lathe([[r, 0], [r, 16], [r - 0.6, 16.2], [r - 0.6, 28], [r - 4, 30.4], [0, 31.6]], x + 14, 0, z + 20, 44); });
  m.pillar(r, x + 14, z + 20, 0, 29); m.section('gas', 1e9, 3, () => { m.use('metal', IRON, steel); for (let k = 0; k < 14; k++) { const a = k * 0.4488, [px, pz] = [x + 14 + Math.sin(a) * (r + 1.4), z + 20 + Math.cos(a) * (r + 1.4)]; m.beam([px, 0, pz], [px, 40, pz], 0.5, 0.5, 0.08); } for (const y of [16, 28, 40]) m.tube(Array.from({ length: 43 }, (_, i): P3 => { const a = (i / 42) * 6.283; return [x + 14 + Math.sin(a) * (r + 1.4), y, z + 20 + Math.cos(a) * (r + 1.4)]; }), 0.24, 6, 0, false); }); for (let k = 0; k < 14; k++) m.copy(k % 2 ? 'cold' : 'lamp', x + 14 + Math.sin(k * 0.4488) * (r + 1.8), 41, z + 20 + Math.cos(k * 0.4488) * (r + 1.8));
  const rnd = dice(19); m.section('racks', 1e9, 4, () => { for (let k = 0; k <= 17; k++) { const px = -176 + k * 17; m.use('metal', IRON, steel); for (const pz of [-64, -55]) { m.beam([px, 0, pz], [px, 15, pz], 0.5, 0.5, 0.1); } m.beam([px, 9, -65], [px, 9, -54], 0.4, 0.5).beam([px, 15, -65], [px, 15, -54], 0.4, 0.5); } for (let i = 0; i < 11; i++) { const y = i % 2 ? 9.8 : 15.8, r2 = 0.24 + rnd() * 0.4; m.use('metal', [PALE, 0x9c5a3c, 0x6c7c74, 0xa89048][Math.floor(rnd() * 4)], steel).tube([[-180, y, -64.4 + i], [124, y, -64.4 + i]], r2, 9); } }); m.stop(-180, 9, -65, 124, 10.2, -54).stop(-180, 15, -65, 124, 16.3, -54);
  for (let k = 0; k < 40; k++) m.copy(k % 5 ? 'lamp' : 'cold', -178 + k * 7.6, 17.2, k % 2 ? -65.6 : -53.4);
}

/** Cars for hot iron go from the furnaces to the hall, and stand in the yard with their lids glowing. */
function yard(m: Mason): void {
  m.part('torpedo', 500, () => m.fine(3, () => { m.put(0, 2.9, 0, 0, () => m.use('metal', 0x5c4438, { dirt: 0.8, metal: 0.25, rough: 1.2 }).lathe([[0, -8], [0.7, -7.8], [1.75, -3.4], [1.75, 3.4], [0.7, 7.8], [0, 8]], 0, 0, 0, 24), 0, 90); m.light(MELT, 5, 20).lathe([[0, 4.68], [0.7, 4.68], [0.7, 4.72], [0, 4.74]], 0, 0, 0, 14); m.use('painted', 0x242220, { dirt: 0.9 }); for (const s of [-1, 1]) { m.box(s * 5, 0.5, -1.4, s * 9, 1.3, 1.4, 0.06).box(s * 6.6, 1.3, -0.9, s * 7.6, 2.4, 0.9, 0.05); for (const o of [5.8, 8.2]) for (const z of [-0.75, 0.75]) m.put(s * o, 0.55, z, 0, () => m.lathe([[0, -0.1], [0.5, -0.1], [0.5, 0.1], [0, 0.1]], 0, 0, 0, 14), 90); } }), 'same');
  for (const x of [-150, -128, -60, -38]) { m.copy('torpedo', x, 0, -70); m.stop(x - 9, 0, -71.5, x + 9, 4.7, -68.5); }
  m.movers.push({ part: 'torpedo', path: [[20, 0, 46], [170, 0, 46]], seconds: 70, phase: 0.2, turn: 0 }, { part: 'torpedo', path: [[-2, 0, 46], [148, 0, 46]], seconds: 70, phase: 0.2, turn: 0 });
  const rnd = dice(77); m.section('heaps', 1e9, 4, () => { for (let k = 0; k < 9; k++) { const [x, z, r, h] = [-164 + (k % 3) * 20, -168 + Math.floor(k / 3) * 5, 8 + rnd() * 4, 4 + rnd() * 5]; if (k > 2) continue; m.use('soil', [0x5c3a2c, 0x38302c, 0x6c4a38][k], { dirt: 1 }).lathe([[r, 0], [r * 0.5, h * 0.7], [0, h]], x, 0, z, 18); for (let i = 0; i < 4; i++) m.pillar(r * (1 - i / 4.4), x, z, (h * i) / 4, (h * (i + 1)) / 4 * 0.94); } });
  m.section('masts', 1e9, 3, () => { for (const [x, z] of [[-160, -90], [-70, -92], [30, -90], [-160, 36], [-60, 36], [40, 36], [120, 40], [-60, 150], [40, 150], [130, 150], [-150, 160]]) { m.use('metal', IRON, steel).tube([[x, 0, z], [x, 18, z]], 0.2, 8); m.flood(x, 18, z, [0.6, -1, 0.4], 0xffc890, 2600, 1); m.flood(x, 18, z, [-0.6, -1, -0.4], 0xffb870, 2600, 1); m.pillar(0.25, x, z, 0, 18); } });
  hasBench(m, 'bench', 2, WARM); m.copy('bench', -124, 0.03, 32, 180); m.place('passer', -120, 0.03, 33, 160);
}

/** The sign that the works is named for: half a sun on the ridge, with rays, that can be seen from the harbor. */
function dawn(m: Mason): void {
  const [x, z, y, R] = [-12, (SHOP.z0 + SHOP.z1) / 2 + 12.2, SHOP.top + 2.5, 17];
  m.section('dawn', 1e9, 2, () => m.put(x, y, z, 0, () => {
    m.use('metal', IRON, steel); for (let k = 0; k < 9; k++) { const px = -R + (k * R) / 4; m.beam([px, -2, -0.5], [px, Math.sqrt(Math.max(0, R * R - px * px)) + 1, -0.5], 0.3, 0.3).beam([px, Math.max(1, Math.sqrt(Math.max(0, R * R - px * px)) * 0.7), -0.6], [px, -2, -7], 0.26, 0.26); }
    for (let k = 0; k < 9; k++) { const r = R - k * 1.9; if (r < 1) break; m.light(k % 2 ? MELT : HOT, 3, 7).tube(Array.from({ length: 25 }, (_, i): P3 => { const a = (i / 24) * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r + 0.4, 0]; }), 0.3, 7, 0); }
    for (let k = 0; k < 11; k++) { const a = ((k + 0.5) / 11) * Math.PI, l = k % 2 ? 7 : 11; m.light(MELT, 3, 6).tube([[Math.cos(a) * (R + 2.4), Math.sin(a) * (R + 2.4) + 0.4, 0], [Math.cos(a) * (R + 2.4 + l), Math.sin(a) * (R + 2.4 + l) + 0.4, 0]], 0.3, 7); m.use('metal', IRON, steel).beam([Math.cos(a) * R, Math.sin(a) * R, -0.5], [Math.cos(a) * (R + 2 + l), Math.sin(a) * (R + 2 + l), -0.5], 0.2, 0.2); }
    m.light(HOT, 3, 7).tube([[-R - 14, 0, 0], [R + 14, 0, 0]], 0.3, 7);
  }));
  m.stop(x - R, y - 2, z - 1, x + R, y + R * 0.7, z + 0.5).stop(x - R * 0.7, y + R * 0.7, z - 1, x + R * 0.7, y + R, z + 0.5);
  letters(m, '暁', 15, x - 58, SHOP.top + 9, z, 0, { color: HOT, glow: 2.6, deep: 0.8, power: 2 }); m.section('dawn', 1e9, 4, () => { m.use('metal', IRON, steel); for (const o of [-5, 0, 5]) m.beam([x - 58 + o, SHOP.top, z - 0.6], [x - 58 + o, SHOP.top + 15, z - 0.6], 0.34, 0.34); });
}
