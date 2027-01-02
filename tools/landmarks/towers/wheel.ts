import { dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasDot, letters } from '../sketch.ts';

/** After the Ebisu Tower in Osaka: a discount store with a long oval wheel up its front. It never closes. */
const YELLOW = 0xffc818, RED = 0xff3038, PINK = 0xff50b0, BLUE = 0x48b8ff, GREEN = 0x58f090, WHITE = 0xfff0d8;
const HX = 33, Z0 = -42, Z1 = 24, TOP = 46, MID = 43, STRAIGHT = 22, R = 11.5, WZ = 31;
/** A place on the track, from 0 to 1, going up on the left. */
const track = (t: number, r = R): P2 => {
  const arc = Math.PI * r, side = STRAIGHT * 2, all = 2 * (arc + side);
  let s = (((t % 1) + 1) % 1) * all;
  if (s < side) return [-r, MID - STRAIGHT + s];
  s -= side; if (s < arc) { const a = s / r; return [-Math.cos(a) * r, MID + STRAIGHT + Math.sin(a) * r]; }
  s -= arc; if (s < side) return [r, MID + STRAIGHT - s];
  const a = (s - side) / r; return [Math.cos(a) * r, MID - STRAIGHT - Math.sin(a) * r];
};

export function build(m: Mason): void {
  m.pen.dirt = 0.2;
  hasDot(m, 'dot', 0xffffff, 0.17, 7, 2.5); hasDot(m, 'red', 0xff3030, 0.28, 12, 6);
  m.part('car', 900, () => m.fine(4, () => {
    m.use('painted', YELLOW, { dirt: 0.15 }).lathe([[0.4, -2.3], [1.15, -2.1], [1.3, -1.3]], 0, 0, 0, 16).lathe([[1.3, 0], [1.1, 0.4], [0.3, 0.7]], 0, 0, 0, 16);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; m.use('steel', 0xd8dce0).tube([[Math.sin(a) * 1.28, -1.3, Math.cos(a) * 1.28], [Math.sin(a) * 1.28, 0, Math.cos(a) * 1.28]], 0.05, 5, 0, false); }
    m.light(WHITE, 2.8, 4).lathe([[0, -0.05], [0.9, -0.05], [0.9, 0.02]], 0, 0, 0, 12); m.light(PINK, 3, 2).lathe([[1.32, -0.06], [1.36, 0], [1.32, 0.06]], 0, 0, 0, 16);
    m.use('steel', 0x9aa0a6).tube([[0, 0.7, 0], [0, 1.4, 0], [0, 1.4, -1.2]], 0.1, 6);
  }), 'same');
  store(m); wheel(m); signs(m); roofs(m); foot(m);
}

function store(m: Mason): void {
  const line = rect(-HX, Z0, HX, Z1);
  // Goods up to the ceiling behind every pane.
  for (let f = 1; f < 11; f++) for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]], y = f * 4.2; m.glass([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 4.2, b[1]], [a[0], y + 4.2, a[1]], { bay: 2.2, floor: 4.2, kind: i ? 1 : 0, seed: 77, awake: i ? 0.6 : 1, far: 1, wall: 0x4a4440, post: 0.06, slab: 0.1, deep: 5 }, i * 40, f); }
  m.section('store', 1e9, 3, () => {
    m.use('painted', 0xd8a010, { dirt: 0.3 }); for (let f = 1; f <= 11; f++) m.box(-HX - 0.5, f * 4.2 - 0.5, Z0 - 0.5, HX + 0.5, f * 4.2 + 0.2, Z1 + 0.5, 0.04, f === 11 ? '' : '');
    m.use('painted', 0x3c3a38, { dirt: 0.5 }).slab(line, TOP, TOP + 0.6);
    for (const x of [-HX, -15.5, 15.5, HX]) m.use('painted', 0xd8a010, { dirt: 0.3 }).box(x - 0.7, 0, Z1 - 0.4, x + 0.7, TOP, Z1 + 0.9, 0.05, 'y');
    // Stripes of colored light run around the house.
    [RED, YELLOW, PINK, BLUE, GREEN].forEach((c, k) => m.light(c, 2.8, 2).box(-HX - 0.6, 8.3 + k * 8.4, Z0 - 0.6, HX + 0.6, 8.45 + k * 8.4, Z1 + 0.6, 0, 'yY'));
  });
}

function wheel(m: Mason): void {
  const many = 120;
  m.section('wheel', 1e9, 3, () => {
    for (const z of [WZ - 2.1, WZ + 0.2]) for (const [r, w] of [[R + 1.5, 0.34], [R - 1.3, 0.28]]) m.use('painted', YELLOW, { dirt: 0.2 }).tube(Array.from({ length: many + 1 }, (_, i): P3 => { const [x, y] = track(i / many, r); return [x, y, z]; }), w, 8, 0, false);
    m.use('painted', 0xd8a010, { dirt: 0.25 }); for (let i = 0; i < many; i++) { const [a, b, c] = [track(i / many, R + 1.5), track((i + 0.5) / many, R - 1.3), track((i + 1) / many, R + 1.5)]; for (const z of [WZ - 2.1, WZ + 0.2]) { m.tube([[a[0], a[1], z], [b[0], b[1], z]], 0.1, 5, 0, false); m.tube([[b[0], b[1], z], [c[0], c[1], z]], 0.1, 5, 0, false); } if (i % 3 === 0) m.tube([[a[0], a[1], WZ - 2.1], [a[0], a[1], WZ + 0.2]], 0.1, 5, 0, false); }
    // Neon follows the track, and bars hold it to the house.
    m.light(RED, 3, 3).tube(Array.from({ length: many + 1 }, (_, i): P3 => { const [x, y] = track(i / many, R + 2.1); return [x, y, WZ + 0.5]; }), 0.13, 6, 0, false); m.light(WHITE, 2.4, 2).tube(Array.from({ length: many + 1 }, (_, i): P3 => { const [x, y] = track(i / many, R + 2.6); return [x, y, WZ + 0.4]; }), 0.08, 6, 0, false);
    for (let y = 16; y < 46; y += 7) for (const s of [-1, 1]) m.use('steel', 0x9aa0a6, { dirt: 0.3 }).beam([s * (R + 1.5), y, WZ - 2.1], [s * (R + 1.5), y, Z1], 0.4, 0.4, 0.08);
    // Legs behind, above the roof of the store.
    for (const s of [-1, 1]) { for (const z of [WZ - 3, WZ - 9]) m.use('painted', 0xd8a010, { dirt: 0.3 }).tube([[s * 9, 46, z], [s * 9, 76, z - (z < WZ - 5 ? -3 : 0)]], 0.4, 8); for (let y = 48; y < 76; y += 4) m.beam([s * 9, y, WZ - 3], [s * 9, y + 4, WZ - 8 + (y - 46) * 0.09], 0.2, 0.2); }
  });
  for (let i = 0; i < 28; i++) { const [x, y] = track((i + 0.5) / 28); m.copy('car', x, y + 0.3, WZ + 1.7, 0); }
  for (let i = 0; i < 150; i++) { const [x, y] = track(i / 150, R + 3.1); m.copy('dot', x, y, WZ + 0.3, 0, [RED, YELLOW, WHITE][i % 3]); }
  // The round face of luck in the middle of it: a cat with a raised paw.
  m.section('cat', 1e9, 2, () => {
    const [cy, z] = [MID + 15, WZ - 1.5];
    m.use('paint', 0xf4ece0, { dirt: 0.1 }); m.lathe(Array.from({ length: 13 }, (_, i): [number, number] => { const a = (i / 12) * Math.PI; return [Math.sin(a) * 6, -Math.cos(a) * 5.2]; }), 0, cy, z - 2, 32);
    for (const s of [-1, 1]) { m.use('paint', 0xf4ece0).lathe([[2, 0], [1.2, 2], [0, 3.6]], s * 3.6, cy + 3.3, z - 1.6, 12); m.light(PINK, 2, 1).lathe([[1.1, 0], [0.6, 1.2], [0, 2]], s * 3.6, cy + 3.9, z - 0.3, 10); m.light(0xffd850, 2.4, 1).lathe([[0, -1.2], [1, -0.5], [1.1, 0], [1, 0.5], [0, 1.2]], s * 2.4, cy + 0.6, z + 2.6, 16); m.use('paint', 0x101010).lathe([[0, -0.9], [0.24, 0], [0, 0.9]], s * 2.45, cy + 0.6, z + 3.8, 8); for (const q of [-0.5, 0, 0.5]) m.light(WHITE, 2, 0.5).tube([[s * 3, cy - 1.2 + q * 0.6, z + 3.2], [s * 6.4, cy - 1.2 + q * 2.6, z + 2.4]], 0.06, 5); }
    m.light(PINK, 2.6, 1).lathe([[0, -0.4], [0.5, 0], [0, 0.4]], 0, cy - 0.7, z + 4.2, 10); m.light(RED, 2.4, 1).tube([[-1.4, cy - 2.2, z + 3.6], [-0.7, cy - 2.7, z + 3.7], [0, cy - 2, z + 3.9], [0.7, cy - 2.7, z + 3.7], [1.4, cy - 2.2, z + 3.6]], 0.1, 6);
    // Its body below, a bib, a coin as large as a car, and the paw that waves.
    m.use('paint', 0xf4ece0).lathe([[5.4, 0], [6.6, 3], [6, 8], [4, 12]], 0, cy - 16, z - 2, 28); m.light(RED, 2, 1.5).lathe([[4.3, 0], [5, 0.5], [4.3, 1]], 0, cy - 4.9, z - 1.8, 28); m.light(0xffd040, 2.2, 3).put(0, cy - 10.6, z + 4.4, 0, () => m.lathe([[0, 0.3], [2.1, 0.3], [2.3, 0], [0, -0.1]], 0, 0, 0, 24), 90);
    m.use('paint', 0xf4ece0).tube([[5.4, cy - 7, z - 0.4], [7.4, cy - 3, z + 0.4], [7.2, cy + 2.4, z + 1]], 1.5, 12, 1).lathe([[0, -1.9], [1.6, -1.2], [1.9, 0], [1.6, 1.2], [0, 1.9]], 7.2, cy + 3, z + 1.2, 16);
    m.flood(0, MID - 14, WZ + 1, [0, 1, -0.16], 0xffe8c8, 420, 0.6);
  });
  letters(m, '8', 2.4, 0, MID + 4.4, WZ + 3.3, 0, { color: 0x8a5a10, glow: 0.7, deep: 0.1, power: 0.1 });
}

function signs(m: Mason): void {
  const put = (text: string, size: number, x: number, y: number, color: number, back: number, wide: number, high: number, down = false, glow = 1.7): void => { m.section('signs', 1e9, 3, () => { m.use('painted', back, { dirt: 0.15 }).box(x - wide / 2, y - high / 2, Z1 + 0.6, x + wide / 2, y + high / 2, Z1 + 1.5, 0.05); const [a, b, c, d] = [x - wide / 2, x + wide / 2, y - high / 2, y + high / 2]; m.light(color, 2.6, 1.5).tube([[a, c, Z1 + 1.6], [b, c, Z1 + 1.6], [b, d, Z1 + 1.6], [a, d, Z1 + 1.6], [a, c, Z1 + 1.6]], 0.08, 5); }); letters(m, text, size, x, y, Z1 + 1.52, 0, { color, down, glow, deep: 0.15 }); };
  put('終夜', 8, -24, 32, YELLOW, 0xb01018, 10.4, 18, true); put('ALL', 4.2, 24, 38, WHITE, 0xb01018, 13, 5.4); put('NIGHT', 3.2, 24, 32.6, YELLOW, 0xb01018, 13, 4.4);
  put('年中無休', 2.7, 24, 27.6, WHITE, 0x1c3c9c, 13, 4);
  put('酒', 3.6, 19.5, 22.4, GREEN, 0x10301c, 4.6, 4.6); put('薬', 3.6, 24.4, 22.4, BLUE, 0x101c3c, 4.6, 4.6); put('本', 3.6, 29.3, 22.4, PINK, 0x3c1030, 4.6, 4.6);
  put('OPEN 24', 2, -24, 20.4, GREEN, 0x10301c, 10.4, 3.2); put('質', 2.8, -27.4, 16.4, YELLOW, 0x302008, 3.6, 3.6); put('買', 2.8, -23.6, 16.4, YELLOW, 0x302008, 3.6, 3.6); put('食', 2.8, -19.8, 16.4, RED, 0x301008, 3.6, 3.6); put('電', 3, 21, 16.6, BLUE, 0x101c3c, 4, 4); put('安', 3, 27, 16.6, RED, 0xf4d020, 6.6, 4);
  // The name on both flanks as well.
  letters(m, '終夜', 11, HX + 0.9, 28, -8, 90, { color: YELLOW, down: true, glow: 1.8 }); letters(m, '終夜', 11, -HX - 0.9, 28, -8, -90, { color: YELLOW, down: true, glow: 1.8 });
}

function roofs(m: Mason): void {
  const rnd = dice(3);
  m.section('roofs', 1e9, 3, () => {
    for (let k = 0; k < 9; k++) { const [x, z] = [-26 + (k % 5) * 12, -36 + Math.floor(k / 5) * 14]; m.use('painted', 0x6c7074, { dirt: 0.5 }).box(x - 2.4, TOP + 0.6, z - 1.8, x + 2.4, TOP + 2.6 + rnd() * 2, z + 1.8, 0.05, 'y'); }
    // Somebody sells noodles between the machines.
    m.use('painted', 0xa82c20).box(16, TOP + 0.6, 2, 28, TOP + 4, 10, 0.05, 'y'); m.light(0xffc070, 2.2, 5).box(16.4, TOP + 2, 10, 27.6, TOP + 3.4, 10.1, 0);
  });
  for (let k = 0; k < 60; k++) m.copy('dot', -32 + (k % 30) * 2.2, TOP + 4.6 - Math.sin(((k % 10) / 9) * Math.PI), k < 30 ? 12 : -2, 0, [0xffc070, PINK, GREEN][k % 3]);
  for (const s of [-1, 1]) m.copy('red', s * 9, 77, WZ - 3);
}

function foot(m: Mason): void {
  m.section('foot', 1e9, 2.4, () => {
    m.use('paving', 0x74706c, { kind: 'wet', dirt: 0.5 }).plate(rect(-38, -48, 38, 48), 0.02);
    m.use('terrazzo', 0xd8d0c4, { kind: 'polished', dirt: 0.2 }).plate(rect(-HX, Z0, HX, Z1), 0.06).use('paint', 0xe8e0d0).plate(rect(-HX, Z0, HX, Z1), 4, [], false); m.use('painted', 0x8c8478).box(-HX, 0, Z0, HX, 4, Z0 + 0.4, 0).box(-HX, 0, Z0, -HX + 0.4, 4, Z1 - 12, 0).box(HX - 0.4, 0, Z0, HX, 4, Z1 - 12, 0);
    m.light(WHITE, 2, 2); for (let k = 0; k < 11; k++) m.box(-30 + k * 6 - 0.1, 3.92, Z0 + 2, -30 + k * 6 + 0.1, 3.97, Z1 - 1, 0, 'Y');
    const rnd = dice(8); for (let k = 0; k < 10; k++) for (let j = 0; j < 5; j++) { const [x, z] = [-27 + k * 6, -36 + j * 11.6]; for (let q = 0; q < 4; q++) m.use('painted', [0xd84030, 0xe8c020, 0x3080d0, 0x40a860, 0xe070a0, 0xf0f0e8][Math.floor(rnd() * 6)], { dirt: 0 }).box(x - 0.7, 0.2 + q * 0.62, z - 4, x + 0.7, 0.72 + q * 0.62, z + 4, 0.03); }
    // A tank of fish by the door.
    m.use('steel', 0x50565c).box(-30, 0, Z1 - 1, -19, 0.7, Z1 + 2, 0.04); m.light(BLUE, 1.3, 3).box(-29.8, 0.7, Z1 - 0.6, -19.2, 3.3, Z1 + 1.7, 0);
  });
}
