import { type Mason, type P2, type P3 } from '../mason.ts';
import { rail, ring } from '../things.ts';
import { hasDot, letters, mix, smooth } from '../sketch.ts';

/** After the Statue of Liberty and the Great Kannon of Sendai: white, a hundred meters tall, with rays around her head and a lamp held over the harbor. */
const WHITE = 0xe4e6e0, COPPER = 0x7cb8a4, GOLD = 0xffc860, TIDE = -1.5, BASE = 26;
/** Half her width and depth at a height over her feet, in meters. */
const BODY: readonly (readonly [y: number, w: number, d: number, folds: number])[] = [[0, 13.2, 11, 1], [3, 12, 10, 1], [14, 10.6, 8.8, 1], [30, 9.8, 8, 0.9], [42, 9.2, 7.4, 0.75], [50, 8.9, 7, 0.55], [57, 9.3, 7, 0.45], [63, 10, 6.6, 0.4], [67, 9, 5.8, 0.3], [70, 5.6, 4.6, 0.12], [72, 3.1, 3.1, 0]];
const body = (y: number): readonly [number, number, number] => { let k = 1; while (k < BODY.length - 1 && BODY[k][0] < y) k++; const [a, b] = [BODY[k - 1], BODY[k]], t = smooth((y - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)]; };

export function build(m: Mason): void {
  m.pen.dirt = 0.2;
  hasDot(m, 'dot', GOLD, 0.2, 9, 8); hasDot(m, 'red', 0xff3030, 0.34, 14, 8);
  fort(m); robe(m); head(m); arms(m);
}

/** A fort in the shape of a star, as under the one in New York, and a flower of stone, as under the one in Sendai. */
function fort(m: Mason): void {
  const star = (r0: number, r1: number): P2[] => Array.from({ length: 22 }, (_, i): P2 => { const a = (i / 22) * 6.283, r = i % 2 ? r0 : r1; return [Math.sin(a) * r, Math.cos(a) * r]; });
  m.section('fort', 1e9, 3, () => {
    m.use('granite', 0x6c6a62, { dirt: 0.8 }); for (let k = 0; k < 60; k++) { const a = k * 2.4, r = 41 + (k * 7) % 5; m.lathe([[0, 1.2], [1.6, 0.6], [2.2, -1], [2, -3]], Math.sin(a) * r, TIDE + 0.4, Math.cos(a) * r, 7); }
    m.use('rawConcrete', 0x9a968a, { dirt: 0.6 }).slab(star(34, 42), TIDE - 2, 7.5); m.use('granite', 0x84807a, { dirt: 0.5 }); for (const y of [1, 7.2]) m.slab(star(34.3, 42.4), y, y + 0.5);
    m.use('paving', 0x7c7a74, { kind: 'wet', dirt: 0.4 }).plate(star(33.8, 41.7), 7.72);
    // The base: a tall block with a row of columns, lit from behind.
    m.use('granite', 0xb4ac9c, { dirt: 0.35 }).lathe([[22, 7.7], [20.4, 11], [19, 11.4]], 0, 0, 0, 8).lathe([[17, 11.4], [16, 22.4], [18.4, 22.8], [18.4, 23.8], [16, 24.2]], 0, 0, 0, 8); m.light(GOLD, 1.8, 2); for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * 6.283; m.put(Math.sin(a) * 15.35, 0, Math.cos(a) * 15.35, (a * 180) / Math.PI, () => { for (let i = -2; i <= 2; i++) m.box(i * 2 - 0.5, 13.5, -0.1, i * 2 + 0.5, 20.4, 0.5, 0, 'z'); }); }
    for (let j = 0; j < 2; j++) for (let k = 0; k < 16; k++) { const a = ((k + j * 0.5) / 16) * 6.283; m.use('paint', WHITE, { dirt: 0.2 }).put(0, 0, 0, (a * 180) / Math.PI, () => m.sheet(6, 6, (s, t) => { const w = Math.sin(Math.min(1, 0.25 + t * 1.05) * Math.PI * 0.94) * 3.3, r = 13 + j * -1 + Math.sin(t * 2.2) * (5.6 - j * 1.4) - Math.abs(s - 0.5) * 1.6; return [(s - 0.5) * 2 * w, 23.8 + j * 0.9 + t * t * 3.6, r]; }, true, 0.2)); }
    for (let k = 0; k < 11; k++) { const a = (k / 11) * 6.283 + 0.28, [s, c] = [Math.sin(a), Math.cos(a)]; m.flood(s * 33, 8.3, c * 33, [-s * 0.36, 1, -c * 0.36], k % 3 ? 0xe8f4ff : 0xb8ffe8, 850, 1); }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, [s, c] = [Math.sin(a), Math.cos(a)]; m.flood(s * 21, 24.4, c * 21, [-s * 0.12, 1, -c * 0.12], 0xfff0dc, 330, 0.7); }
    // A landing for boats.
    m.use('planks', 0x8c8074, { kind: 'wet', dirt: 0.4 }).box(-4, -0.3, 38, 4, 0.2, 44, 0.03);
  });
  m.section('rails', 400, 2, () => rail(m, star(33.4, 41.2), 7.75, true, 0));
  for (let k = 0; k < 44; k++) { const a = (k / 44) * 6.283, r = k % 4 ? 36 : 41; m.copy('dot', Math.sin(a) * r, 8.9, Math.cos(a) * r); }
  letters(m, '両岸観音', 2.5, 0, 9.3, 20.6, 0, { font: 'zena', color: GOLD, glow: 2, deep: 0.2 });
}

/** Long folds that fall from her shoulders, and a shawl that crosses them. */
function robe(m: Mason): void {
  const high = 72, at = (s: number, t: number): P3 => {
    const a = s * 6.283, y = t * high, [w, d, f] = body(y), front = Math.max(0, Math.cos(a));
    const deep = f * (0.55 * Math.sin(a * 17 + Math.sin(y * 0.07) * 1.4) + 0.42 * Math.sin(a * 29 + y * 0.05 + 1) + 0.3 * Math.sin(a * 9 - y * 0.09));
    // Loops of cloth across her front, one under the other.
    const loop = front ** 1.5 * 0.7 * Math.max(0, Math.sin((y + 9 * Math.cos(a * 1.0) ** 2 - 2) * 0.72)) * smooth((y - 16) / 8) * smooth((60 - y) / 6);
    const r = 1 + (deep * 0.8 + loop) / 9;
    return [Math.sin(a) * w * r, BASE + y, Math.cos(a) * d * r + 0.6 * smooth((t - 0.3) * 2)];
  };
  m.section('robe', 1e9, 2, () => {
    m.use('paint', WHITE, { dirt: 0.25, rough: 1.1 }).sheet(190, 74, at);
    // The shawl, green as old copper: over both shoulders, crossed below her chest and down to the hem.
    m.use('paint', COPPER, { dirt: 0.35, rough: 1 });
    for (const s of [-1, 1]) m.sheet(10, 46, (u, t) => { const y = mix(69, 8, t), a = s * mix(1.15, t < 0.5 ? -0.25 : 0.5, smooth(t < 0.5 ? t * 2 : 2 - t * 2)) + (u - 0.5) * (0.42 + 0.14 * t) * s, p = at((a / 6.283 + 1) % 1, y / high), k = 1 + (0.7 + 0.16 * Math.sin(u * 19)) / Math.hypot(p[0], p[2]); return [p[0] * k, p[1], p[2] * k]; }, true, 0.25);
    m.use('painted', 0xd8a848, { metal: 0.9, dirt: 0.15 }); for (let k = 0; k < 15; k++) { const a = -0.9 + k * 0.128, y = 60 - Math.cos(a * 1.5) * 6, p = at((a / 6.283 + 1) % 1, y / high); m.lathe([[0, -0.5], [0.5, 0], [0, 0.5]], p[0] * 1.06, p[1], p[2] * 1.07, 10); }
  });
}

function head(m: Mason): void {
  const [y, z] = [BASE + 80.4, 1.4];
  m.section('head', 1e9, 0.9, () => {
    // Her face: an egg with a brow, a nose, closed eyes and a quiet mouth.
    const bump = (a: number, h: number, a0: number, h0: number, wa: number, wh: number): number => Math.exp(-(((a - a0) / wa) ** 2) - ((h - h0) / wh) ** 2);
    const face = (s: number, t: number): P3 => {
      const a = (s - 0.5) * 6.283, h = -Math.cos(t * Math.PI), r = Math.sin(t * Math.PI) ** 0.86, w = 4.3 * (h < 0 ? 1 - 0.26 * h * h : 1), q = Math.abs(a);
      const f = 0.95 * bump(a, h, 0, -0.1, 0.1, 0.17) + 0.45 * bump(a, h, 0, 0.1, 0.07, 0.2) + 0.34 * bump(q, h, 0.34, 0.2, 0.26, 0.06) - 0.42 * bump(q, h, 0.36, 0.07, 0.2, 0.07) + 0.3 * bump(q, h, 0.36, 0.03, 0.17, 0.045) + 0.3 * bump(a, h, 0, -0.38, 0.2, 0.045) + 0.34 * bump(a, h, 0, -0.47, 0.15, 0.05) - 0.24 * bump(a, h, 0, -0.425, 0.24, 0.02) + 0.3 * bump(a, h, 0, -0.68, 0.24, 0.12) + 0.22 * bump(q, h, 0.55, -0.22, 0.24, 0.2);
      return [Math.sin(a) * (w * r + f * 0.5), y + h * 6.3, z + Math.cos(a) * (4.6 * r + f)];
    };
    m.use('paint', 0xeceee8, { dirt: 0.12, rough: 0.9 }).sheet(120, 100, face);
    m.use('painted', 0x6a7470, { dirt: 0 }); for (const s of [-1, 1]) m.tube(Array.from({ length: 9 }, (_, i): P3 => { const a = s * (0.2 + i * 0.045), h = 0.045 - 0.03 * Math.sin((i / 8) * Math.PI), p = face(a / 6.283 + 0.5, Math.acos(-h) / Math.PI); return [p[0] * 1.012, p[1], p[2] + 0.05]; }), 0.07, 5);
    m.use('painted', 0xd8a848, { metal: 0.9 }).lathe([[0, -0.3], [0.3, 0], [0, 0.3]], 0, y + 2.25, z + 4.9, 10);
    m.use('paint', 0xeceee8).lathe([[3, -12], [2.8, -5]], 0, y, z - 0.4, 24);
    // Hair, a veil that falls behind her, and ears.
    m.use('paint', 0x5c8c80, { dirt: 0.3 }).sheet(50, 20, (s, t) => { const a = s * 6.283, h = mix(0.44 - 0.5 * Math.max(0, -Math.cos(a)), 1, t), r = Math.sqrt(Math.max(0, 1 - h * h)) ** 0.86, f = 1 + 0.03 * Math.sin(a * 24 + t * 4); return [Math.sin(a) * 4.9 * r * f, y + h * 6.9, z + Math.cos(a) * 5.15 * r * f]; });
    m.use('paint', WHITE, { dirt: 0.25 }).sheet(44, 24, (s, t) => { const a = mix(1.12, 5.16, s), q = smooth(t), w = mix(5.1, 9.4, q), d = mix(5.3, 7.6, q), f = 1 + 0.035 * Math.sin(s * 44); return [Math.sin(a) * w * f, y + mix(6.9 - 1.2 * Math.abs(Math.cos(a)), -17, t), z - 0.6 + Math.cos(a) * d * f]; }, true, 0.25);
    for (const s of [-1, 1]) m.use('paint', 0xeceee8).tube([[s * 4.35, y + 1, z - 0.3], [s * 4.75, y - 0.6, z - 0.1], [s * 4.4, y - 2.9, z]], 0.42, 8, 0.5);
    // A crown with seven rays. In it sits a small lamp, as in hers a small Buddha.
    m.use('painted', 0xd8a848, { metal: 0.9, dirt: 0.15 }).lathe([[5, 0], [5.3, 0.4], [5.4, 2.4], [5.1, 2.6], [5, 0.4]], 0, y + 3.4, z, 40);
    for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.44, [s, c] = [Math.sin(a), Math.cos(a)]; m.use('painted', 0xd8a848, { metal: 0.9, dirt: 0.15 }).tube([[s * 5.1, y + 5, z + 1 + c * 2.6], [s * 13.4, y + 7 + c * 10.5, z - 0.6]], (t) => 0.62 * (1 - t) + 0.05, 6); m.light(GOLD, 3, 3).tube([[s * 5.5, y + 5.5, z + 1.4 + c * 2.8], [s * 13, y + 6.9 + c * 10.2, z + 0.1]], 0.09, 5); }
    m.light(GOLD, 2.6, 8); for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.29; m.put(Math.sin(a) * 5.3, y + 4.9, z + Math.cos(a) * 5.3, (a * 180) / Math.PI, () => m.box(-0.45, -0.7, 0, 0.45, 0.7, 0.14, 0)); }
    m.flood(0, y - 9.5, z + 12, [0, 0.72, -0.7], 0xfff0e0, 90, 0.4);
    // A halo behind her, thin as wire.
    m.light(GOLD, 2.8, 5).tube(Array.from({ length: 61 }, (_, i): P3 => { const a = (i / 60) * 6.283; return [Math.sin(a) * 11, y + 0.6 + Math.cos(a) * 11, z - 5.8]; }), 0.13, 6, 0, false);
  });
  m.copy('red', 0, y + 18.6, z - 0.6);
}

/** One hand holds the lamp up, the other a jar with a willow branch. */
function arms(m: Mason): void {
  const sh = BASE + 64;
  m.section('arms', 1e9, 1.4, () => {
    m.use('paint', WHITE, { dirt: 0.25 });
    // The right arm, with a sleeve that hangs from it like a flag.
    const r: P3[] = [[-8, sh, 1], [-14, sh + 7, 2.6], [-15.4, sh + 21, 4]], l: P3[] = [[8.4, sh - 1, 1], [12.6, sh - 13, 3.4], [6.6, sh - 15.6, 10.6]];
    m.tube(r, (t) => mix(3.5, 1.7, t), 22, 5); m.tube(l, (t) => mix(3.5, 1.7, t), 22, 4);
    m.sheet(26, 16, (s, t) => { const a = s, p: P3 = [mix(-9, -15.2, a), mix(sh + 1, sh + 15, a) , mix(1, 3.4, a)]; return [p[0] + Math.sin(t * 9 + a * 7) * 0.5, p[1] - t * (9 + 13 * Math.sin(a * Math.PI) ** 0.7 + 9 * a), p[2] - 1 + Math.cos(a * 11 + t * 3) * 0.6 * t - t * 1.4]; }, true, 0.3);
    m.sheet(22, 16, (s, t) => [mix(12.6, 7.4, s) + Math.sin(t * 8 + s * 5) * 0.4, mix(sh - 13, sh - 16, s) - t * (19 - 4 * s), mix(3.4, 9.6, s) - t * 1.4 + Math.sin(s * 15) * 0.35 * t], true, 0.3);
    // Hands: a palm and four fingers, closed around what they hold.
    m.use('paint', 0xeceee8, { dirt: 0.12 }); m.lathe([[0, -1.9], [1.5, -1.1], [1.7, 0.3], [1.3, 1.6], [0, 1.9]], -15.5, sh + 22.4, 4.1, 16); for (let k = 0; k < 4; k++) m.tube([[-16.9, sh + 21.4 + k * 0.85, 4], [-16.6, sh + 21.5 + k * 0.85, 5.8], [-15, sh + 21.5 + k * 0.85, 6]], 0.44, 8, 0.8);
    m.lathe([[0, -1.5], [1.5, -0.9], [1.7, 0.2], [0, 1.3]], 6, sh - 15.8, 11.6, 14); for (let k = 0; k < 4; k++) m.tube([[4.8 + k * 0.8, sh - 15.6, 12.4], [4.7 + k * 0.8, sh - 14.4, 13.6], [4.9 + k * 0.8, sh - 13.3, 12.8]], 0.4, 8, 0.7);
  });
  m.section('lamp', 1e9, 1.6, () => {
    const [x, y, z] = [-15.5, sh + 19, 4.2];
    m.use('painted', 0xd8a848, { metal: 0.9, dirt: 0.15 }).lathe([[0, -1], [0.9, -0.6], [0.7, 3], [1.1, 7], [3.6, 8.6], [4.2, 8.8], [4.2, 9.2], [0, 9.2]], x, y, z, 24); ring(m, 3.5, 4.3, y + 9.24, x, z, 24);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; m.tube([[x + Math.sin(a) * 2.5, y + 9.2, z + Math.cos(a) * 2.5], [x + Math.sin(a) * 2.5, y + 14, z + Math.cos(a) * 2.5]], 0.14, 6, 0, false); }
    m.light(0xffd890, 3.4, 30).lathe([[1.9, 9.4], [2.2, 11.6], [1.9, 13.8]], x, y, z, 20); m.use('painted', COPPER, { dirt: 0.3 }).lathe([[3.6, 14], [3.4, 14.3], [1.2, 16.6], [0.3, 17.6], [0.1, 20], [0, 20]], x, y, z, 8);
    // The jar, and the branch in it.
    m.use('paint', 0xbce0d8, { dirt: 0.1, rough: 0.4 }).lathe([[0.9, 0], [1.9, 1.6], [1.8, 2.8], [0.7, 4], [0.9, 4.7], [0.6, 4.7]], 6, sh - 15, 12.2, 24); m.use('painted', 0x5c7c48); for (let k = 0; k < 7; k++) { const a = k * 0.9; m.tube([[6, sh - 10.6, 12.2], [6 + Math.sin(a) * 1.4, sh - 7.6, 12.2 + Math.cos(a) * 1.2], [6 + Math.sin(a) * 3.6, sh - 9 - (k % 3), 12.4 + Math.cos(a) * 2.6]], (t) => 0.14 * (1 - t) + 0.03, 5, 1.2); }
  });
  m.copy('red', -15.5, sh + 39.4, 4.2);
}
