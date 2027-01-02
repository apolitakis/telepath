import { NEON, NOBORI, type Piece, type PieceKind } from '../../content/mile/index.ts';
import { along, AMBER, BLACK, COPPER, cutOf, DARK, glow, lantern, LIGHTWOOD, PALE, PAPER, RED, roof, room, SAME, STONE, WIRE, WOOD } from './park-parts.ts';
import { blend, curve, lerp, Shape, TAU, type Paint, type V3 } from './shape.ts';

/** What stands only in the large shrines of src/content/mile/shrine.ts, each piece as seen from the south of it. */
const STRAW: Paint = { mat: 'cloth', color: 0xb89c62 };
const FELT: Paint = { mat: 'cloth', color: 0xb02018 };
const MOSS = [0x1d3016, 0x2a4420, 0x385a28];
const flat = (): V3 => [0, -9, 0];

/** Characters as a brush writes them on paper: strokes from a place to a place, between -1 and 1, up is up. */
const CHARS: Record<string, readonly (readonly [number, number, number, number])[]> = {
  山: [[0, 0.95, 0, -0.75], [-0.78, 0.25, -0.78, -0.75], [0.78, 0.25, 0.78, -0.75], [-0.84, -0.75, 0.84, -0.75]],
  田: [[-0.75, 0.75, -0.75, -0.8], [-0.8, 0.75, 0.8, 0.75], [0.75, 0.75, 0.75, -0.8], [0, 0.75, 0, -0.75], [-0.75, 0, 0.75, 0], [-0.75, -0.75, 0.75, -0.75]],
  中: [[-0.72, 0.5, -0.72, -0.25], [-0.76, 0.5, 0.76, 0.5], [0.72, 0.5, 0.72, -0.25], [-0.72, -0.2, 0.72, -0.2], [0, 0.95, 0, -0.95]],
  川: [[-0.66, 0.8, -0.85, -0.85], [0, 0.7, 0, -0.65], [0.7, 0.85, 0.7, -0.95]],
  大: [[-0.9, 0.3, 0.9, 0.34], [0.02, 0.95, -0.12, 0.1], [-0.12, 0.1, -0.85, -0.9], [0.04, 0.26, 0.9, -0.88]],
  木: [[-0.88, 0.36, 0.88, 0.36], [0, 0.95, 0, -0.95], [-0.04, 0.3, -0.9, -0.62], [0.04, 0.3, 0.92, -0.6]],
  本: [[-0.88, 0.42, 0.88, 0.42], [0, 0.95, 0, -0.95], [-0.04, 0.36, -0.9, -0.5], [0.04, 0.36, 0.92, -0.48], [-0.38, -0.52, 0.38, -0.52]],
  小: [[0, 0.9, 0, -0.9], [-0.42, 0.28, -0.88, -0.45], [0.42, 0.28, 0.9, -0.42]],
  上: [[-0.06, 0.9, -0.06, -0.72], [-0.06, 0.16, 0.66, 0.16], [-0.9, -0.74, 0.9, -0.74]],
  三: [[-0.72, 0.7, 0.72, 0.72], [-0.56, 0.02, 0.56, 0.04], [-0.9, -0.74, 0.9, -0.72]],
  下: [[-0.9, 0.72, 0.9, 0.74], [-0.06, 0.72, -0.06, -0.92], [0.1, 0.26, 0.6, -0.12]],
  石: [[-0.88, 0.76, 0.88, 0.78], [-0.08, 0.74, -0.9, -0.5], [-0.4, 0.06, -0.4, -0.88], [-0.42, 0.06, 0.7, 0.06], [0.68, 0.06, 0.68, -0.88], [-0.4, -0.76, 0.68, -0.76]],
  井: [[-0.76, 0.38, 0.76, 0.4], [-0.92, -0.28, 0.92, -0.26], [-0.3, 0.9, -0.5, -0.9], [0.36, 0.9, 0.36, -0.92]],
};
/** Names of families who gave a lantern. */
const GAVE = ['山田', '田中', '中山', '小川', '木下', '大山', '三上', '山本', '川上', '石川', '石井', '中井', '大石', '小田', '本田', '三木', '井上', '山下', '中田', '大川'];

/** A lantern of white paper with a family's name brushed on it, plainer than the red ones since they hang by the dozen. */
function named(s: Shape, r: number, h: number, seed: number): void {
  const tone = [0xa86a30, 0xb07438, 0x9c5e2a][seed % 3];
  s.lathe([[r * 0.55, 0], [r * 0.9, h * 0.13], [r, h * 0.3], [r, h * 0.7], [r * 0.9, h * 0.87], [r * 0.55, h]], { mat: 'neon', color: (_, v) => blend(tone, 0x3a1606, 0.7 * Math.abs(v - 0.5)) }, { round: 20 });
  for (const y of [-h * 0.05, h * 0.97]) s.lathe([[r * 0.6, y], [r * 0.6, y + h * 0.08]], BLACK, { round: 14 });
  [...GAVE[seed % GAVE.length]].forEach((c, i) => {
    const [cy, half] = [h * (0.655 - i * 0.31), Math.min(h * 0.135, r * 0.62)];
    for (const [x0, y0, x1, y1] of CHARS[c]) {
      const long = Math.hypot(x1 - x0, y1 - y0), [nx, ny] = [-(y1 - y0) / long, (x1 - x0) / long];
      // A brush presses down where it starts and lifts where it ends. Strokes across are thinner.
      s.grid(2, 1, (u, v) => { const k = (v - 0.5) * (Math.abs(ny) > 0.9 ? 0.19 : 0.27) * [1.15, 0.85, 0.95][Math.round(u * 2)], x = (lerp(x0, x1, u) + nx * k) * half; return [x, cy + (lerp(y0, y1, u) + ny * k) * half, Math.sqrt(r * r - x * x) + 0.004]; }, BLACK, () => [0, cy, 0]);
    }
  });
}

/** Paper folded into a zigzag, as it hangs from a holy rope. */
function shide(s: Shape, at: V3, turn: number, size = 1): void {
  s.put(at, [0, turn, 0], size, () => { for (let i = 0; i < 4; i++) s.grid(1, 1, (u, v) => [(u - 0.5) * 0.16 + (i % 2) * 0.08, -(i + v) * 0.14, 0.015 * i], { mat: 'paper', color: 0xe8e4da, sway: 0.03 * i }); });
}

/** Where the rim of a pond is, all the way around. */
const shore = (w: number, d: number, seed: number) => (a: number, k: number): V3 => {
  const q = 1 + 0.05 * Math.sin(a * 3 + seed) + 0.035 * Math.sin(a * 5 + seed * 2);
  return [Math.cos(a) * (w / 2) * k * q, 0, Math.sin(a) * (d / 2) * k * q];
};

type Own = 'raked' | 'gravel' | 'sando' | 'tamagaki' | 'bamboo' | 'steps' | 'uplight' | 'lanterns' | 'nobori' | 'barrels' | 'stage' | 'sacred' | 'mere' | 'spout' | 'stone' | 'teahouse' | 'nodate' | 'maple' | 'azalea';
export const SHRINE: Pick<Record<PieceKind, (s: Shape, p: Piece) => void>, Own> = {
  /** The wet stone of the ground stays as it is. What makes it a way are the seams with moss in them and the stones along its sides. */
  sando(s, { w, d }) {
    const g = s.rng, rows = Math.max(2, Math.round(d / 0.82)), cols = Math.max(2, Math.round(w / 1.15)), deep = d / rows;
    const seam = (x0: number, z0: number, x1: number, z1: number): void => s.grid(1, 1, (u, v) => [lerp(x0, x1, u), 0.012, lerp(z0, z1, v)], { mat: 'concrete', color: MOSS[g.int(2)] }, flat);
    for (let j = 1; j < rows; j++) { const z = -d / 2 + j * deep; seam(-w / 2, z - 0.016, w / 2, z + 0.016); }
    for (let j = 0; j < rows; j++) for (let i = 1; i < cols; i++) {
      const x = -w / 2 + ((i + (j % 2 ? 0.28 : -0.22) + g.range(-0.12, 0.12)) * w) / cols, z = -d / 2 + j * deep;
      seam(x - 0.016, z, x + 0.016, z + deep);
      if (g.next() < 0.3) { const r = g.range(0.05, 0.13); s.put([x, 0.006, z], [0, g.range(0, 360), 0], [r, r * 0.22, r * g.range(0.4, 1)], () => s.ball(SAME, 1, { mat: 'leaf', color: MOSS[g.int(3)] }, 7)); }
    }
    for (const k of [-1, 1]) for (let j = 0, n = Math.round(d / 1.4); j < n; j++) { const z = -d / 2 + (j * d) / n, x = k * (w / 2 + 0.1); s.box(x - 0.1, -0.02, z + 0.012, x + 0.1, 0.07 + g.range(0, 0.025), z + d / n - 0.012, { mat: 'concrete', color: [0x6e6f6a, 0x7c7d78, 0x62645f][g.int(3)] }, 0.02); }
  },

  gravel(s, { w, d, h }) {
    const g = s.rng, tones = [0x6c6a62, 0x74726a, 0x5f5e57];
    s.grid(Math.ceil(w / 1.6), Math.ceil(d / 1.6), (u, v) => [lerp(-w / 2, w / 2, u), h, lerp(-d / 2, d / 2, v)], { mat: 'gravel', color: tones[0] }, flat);
    // What the wind and the brooms leave: a few larger stones and fallen leaves.
    for (let i = 0; i < w * d * 0.12; i++) {
      const [x, z] = [g.range(-w / 2 + 0.1, w / 2 - 0.1), g.range(-d / 2 + 0.1, d / 2 - 0.1)], r = g.range(0.015, 0.035);
      if (i % 3) s.put([x, h, z], [0, g.range(0, 360), 0], [r * 1.5, r * 0.9, r], () => s.ball(SAME, 1, { mat: 'concrete', color: tones[i % 3] }, 5));
      else { const t = g.range(0, TAU), [c, e] = [Math.cos(t) * 0.07, Math.sin(t) * 0.07], tone = [0xb8481a, 0xc89a30, 0xe8b8c8][g.int(3)]; s.grid(1, 1, (u, v) => { const [m, n] = [u * 2 - 1, v * 2 - 1]; return [x + c * m - e * n, h + 0.012 + 0.01 * m * n, z + e * m + c * n]; }, { mat: 'leaf', color: tone, uv: cutOf(tone === 0xe8b8c8 ? 'blossom' : 'maple') }, flat); }
    }
  },

  tamagaki(s, { w, h, seed }) {
    const n = Math.max(2, Math.round(w / 0.46));
    for (let i = 0; i <= n; i++) {
      const x = lerp(-w / 2, w / 2, i / n), main = i === 0 || i === n || i % 9 === 0, r = main ? 0.13 : 0.075, top = main ? h * 1.16 : h * 0.94;
      const tone: Paint = { mat: 'concrete', color: [0x73746f, 0x7f807a, 0x696b66][(i * 5 + seed) % 3] };
      s.box(x - r, 0, -r, x + r, top, r, tone, 0);
      for (const turn of [0, 90, 180, 270]) s.put([x, top, 0], [0, turn, 0], 1, () => s.grid(1, 1, (u, v) => [(u * 2 - 1) * r * (1 - v), v * r * 0.9, r * (1 - v)], tone, () => [0, -1, 0]));
      // The names of those who paid for it, cut into the stone and painted red.
      if (!main && (i + seed) % 4) s.grid(1, 1, (u, v) => [x + (u - 0.5) * 0.034, lerp(h * 0.3, h * (0.66 + ((i * 7) % 5) * 0.04), v), r + 0.003], { mat: 'paint', color: 0x8a1f16 }, () => [x, 0, 0]);
    }
    for (const y of [0.2, h * 0.76]) s.box(-w / 2, y, -0.045, w / 2, y + 0.1, 0.045, STONE, 0);
    s.box(-w / 2 - 0.12, -0.05, -0.17, w / 2 + 0.12, 0.13, 0.17, PALE, 0.02);
  },

  /** Seven or so canes from one root, which lean out and bow under their own leaves. */
  bamboo(s, { w, h }) {
    const g = s.rng, many = 6 + g.int(3);
    for (let i = 0; i < many; i++) {
      const a = (i / many) * TAU + g.range(-0.4, 0.4), out = g.range(0.25, 0.5) * w, high = h * g.range(0.74, 1), r = g.range(0.034, 0.055), lean = g.range(0.4, 1.5);
      const [x, z, ca, sa] = [Math.cos(a) * out, Math.sin(a) * out, Math.cos(a + g.range(-0.5, 0.5)), Math.sin(a + g.range(-0.5, 0.5))];
      const at = (t: number): V3 => { const q = lean * (0.35 * t + 1.25 * t ** 4); return [x + ca * q, high * (t - 0.1 * t ** 5), z + sa * q]; };
      // A pale ring at every joint. They show only as high as one stands under them.
      const line: V3[] = [[x, 0, z]], pale: number[] = [0];
      for (let k = 1; k < 9; k++) { const t = (k * 0.46 + 0.1) / high; line.push(at(t - 0.035 / high), at(t), at(t + 0.035 / high)); pale.push(0, 1, 0); }
      for (const t of [0.5, 0.64, 0.78, 0.9, 1]) { line.push(at(t)); pale.push(0); }
      const green = [0x3f6a30, 0x4e7c38, 0x35602c, 0x6a8440][g.int(4)], n = line.length - 1;
      s.tube(line, (t) => r * (1.06 - 0.86 * t * t), { mat: 'lacquer', color: (_, v) => blend(green, 0xa9b57c, 0.6 * (pale[Math.round(v * n)] ?? 0)), sway: (_, v) => 0.1 * Math.max(0, v - 0.6) }, 5);
      const sprays = 7;
      for (let k = 0; k < sprays; k++) {
        const t = lerp(0.46, 1, (k + g.next() * 0.6) / sprays), [bx, by, bz] = at(t), b = g.range(0, TAU), long = g.range(0.5, 1.15) * (1.25 - t * 0.55);
        const tip: V3 = [bx + Math.cos(b) * long, by + long * 0.2, bz + Math.sin(b) * long];
        for (let m = 0; m < 12; m++) {
          const f = g.range(0.25, 1.05), size = g.range(0.13, 0.26), c = b + g.range(-1.1, 1.1), [lx, lz] = [Math.cos(c), Math.sin(c)], down = g.range(0.25, 0.9), wide = size * 0.1;
          const [ox, oy, oz] = [lerp(bx, tip[0], f) + g.range(-0.08, 0.08), lerp(by, tip[1], f), lerp(bz, tip[2], f) + g.range(-0.08, 0.08)];
          const tone = [0x3c5f28, 0x527a32, 0x2f4e24, 0x6d8a3c][g.int(4)];
          s.grid(2, 1, (u, v) => { const e = (v * 2 - 1) * wide * (u < 0.1 ? 0.35 : u > 0.9 ? 0.05 : 1); return [ox + lx * size * u - lz * e, oy - down * size * u * u, oz + lz * size * u + lx * e]; }, { mat: 'leaf', color: tone, sway: 0.07, uv: (u, v) => [u * 2 - 1, v] });
        }
      }
    }
    // Husks and dry leaves around the root.
    for (let i = 0; i < 12; i++) { const [a, r, t] = [g.range(0, TAU), g.range(0.2, 0.7) * w, g.range(0, TAU)], [x, z, c, e] = [Math.cos(a) * r, Math.sin(a) * r, Math.cos(t) * 0.12, Math.sin(t) * 0.12]; s.grid(1, 1, (u, v) => [x + c * (u - 0.5) - e * (v - 0.5) * 0.2, 0.125 + 0.02 * v, z + e * (u - 0.5) + c * (v - 0.5) * 0.2], { mat: 'leaf', color: [0x8a7446, 0x6d5a34][i % 2] }, flat); }
  },

  /** A piece of the path through the bamboo, `w` and `d` from its start to its end: stones to step on between two rows of hoops. */
  steps(s, { w, d }) {
    const g = s.rng, long = Math.hypot(w, d), [ux, uz] = [w / long, d / long], n = Math.round(long / 0.72);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5, side = (i % 2 ? 1 : -1) * 0.2;
      s.put([w * t - uz * side, 0.02, d * t + ux * side], [0, g.range(0, 360), 0], [g.range(0.36, 0.46), 1, g.range(0.28, 0.36)], () => s.lathe([[1, 0], [1, 0.1], [0.9, 0.125], [0.01, 0.13]], { mat: 'concrete', color: [0x6a6c68, 0x7a7a74, 0x5c5f5c][g.int(3)] }, { round: 9 }));
    }
    const hoops = Math.round(long / 0.5);
    for (const k of [-1, 1]) for (let i = 0; i < hoops; i++) {
      const t = (i + 0.5) / hoops - 0.5, [x, z] = [w * t - uz * k * 1.12, d * t + ux * k * 1.12];
      s.tube(Array.from({ length: 7 }, (_, j): V3 => { const a = (j / 6) * Math.PI, e = -Math.cos(a) * 0.33; return [x + ux * e, 0.08 + Math.sin(a) * 0.34, z + uz * e]; }), 0.011, { mat: 'wood', color: 0x8a7a44 }, 4);
    }
  },

  uplight(s, { w, h }) {
    s.lathe([[w * 0.5, 0], [w * 0.5, h * 0.9], [w * 0.42, h]], DARK, { round: 12 });
    s.lathe([[w * 0.4, h * 0.94], [0.01, h * 0.94]], glow(0xb8c880), { round: 12, up: true });
  },

  lanterns(s, { w, h, seed }) {
    const rows = 3, n = Math.floor(w / 0.56), step = (h - 1.5) / rows;
    for (let i = 0; i <= Math.round(w / 3); i++) { const x = lerp(-w / 2, w / 2, i / Math.round(w / 3)); s.box(x - 0.08, 0, -0.08, x + 0.08, h - 0.2, 0.08, RED, 0.01); s.tube([[x, 0, -0.9], [x, h * 0.6, -0.06]], 0.05, RED, 6); s.box(x - 0.14, 0, -0.14, x + 0.14, 0.22, 0.14, BLACK, 0.01); }
    for (let r = 0; r <= rows; r++) { const y = 1.02 + r * step; s.box(-w / 2 - 0.15, y - 0.05, -0.05, w / 2 + 0.15, y + 0.05, 0.05, r % rows ? WOOD : RED, 0.01); }
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) s.put([lerp(-w / 2 + 0.28, w / 2 - 0.28, i / (n - 1)), 1.02 + r * step + step * 0.14, 0.06], SAME, 1, () => named(s, 0.215, step * 0.74, seed + r * 31 + i * 7));
    roof(s, w + 0.9, 1.5, h - 0.25, 0.5, COPPER, 0.9, 0.008);
  },

  nobori(s, { w, h, seed }) {
    const [tone, mark] = NOBORI[seed % 5];
    s.tube([[0, 0, 0], [0, h, 0]], 0.022, { mat: 'paint', color: 0xd8d4c8 }, 6); s.tube([[0, h - 0.14, 0], [w, h - 0.14, 0]], 0.014, { mat: 'paint', color: 0xd8d4c8 }, 5); s.lathe([[0.16, 0], [0.16, 0.16], [0.05, 0.2]], DARK, { round: 10 });
    const low = h * 0.24, top = h - 0.18, sway = (u: number, v: number): number => 0.2 * u * Math.max(0, 0.3 - v);
    const at = (u: number, v: number, off = 0): V3 => [0.03 + u * (w - 0.05), lerp(low, top, v), 0.03 * Math.sin(v * 9 + seed) * u * Math.max(0, 0.3 - v) * 3 + off];
    s.grid(3, 12, (u, v) => at(u, v), { mat: 'cloth', color: (_, v) => (v > 0.93 || v < 0.05 ? mark : tone), sway });
    // A crest at the top. The words under it are signs, see src/content/mile/signs.ts.
    for (const off of [0.006, -0.006]) s.grid(16, 1, (u, v) => { const a = u * TAU, r = 0.09 + v * 0.05, [p, q] = [0.5 + (Math.cos(a) * r) / w, 0.9 + (Math.sin(a) * r) / (top - low)]; return at(p, q, off); }, { mat: 'cloth', color: mark, sway: 0.01 });
  },

  /** Rice wine in straw, given by every brewery in town. */
  barrels(s, { w, d, h, seed }) {
    const r = 0.33, n = Math.floor(w / (r * 2.06)), high = 0.62, crests = [0xb02418, 0x24407a, 0x1c1a18, 0xc89a2c, 0x2c6a4a, 0xa83c78];
    for (const x of [-w / 2 - 0.02, w / 2 + 0.02]) s.box(x - 0.07, 0, -d / 2, x + 0.07, h, d / 2, WOOD, 0.01);
    for (let j = 0; j < 3; j++) {
      const y = 0.3 + j * (high + 0.1);
      s.box(-w / 2, y - 0.07, -d / 2, w / 2, y, d / 2, LIGHTWOOD, 0.01);
      for (let i = 0; i < n; i++) s.put([lerp(-w / 2 + r + 0.03, w / 2 - r - 0.03, i / (n - 1)), y, 0.06], [0, ((i * 7 + j * 3 + seed) % 9) - 4, 0], 1, () => {
        const ink = crests[(i * 5 + j * 2 + seed) % 6], kind = (i + j * 2 + seed) % 3;
        s.lathe([[r * 0.9, 0], [r, high * 0.12], [r * 1.02, high * 0.5], [r, high * 0.88], [r * 0.9, high], [0.01, high]], { mat: 'cloth', color: (u, v) => {
          const a = Math.abs(u - 0.25) * 4.4, y = Math.abs(v - 0.42) * 2.6;
          if (v > 0.8 || v < 0.06) return STRAW.color as number;
          if (kind === 0 && Math.hypot(a, y) < 0.42) return ink;
          if (kind === 1 && a < 0.62 && y < 0.5 && (a > 0.3 || y > 0.24)) return ink;
          if (kind === 2 && y < 0.28) return ink;
          return 0xe6dfcc;
        } }, { round: 24, fine: 3 });
        for (const q of [0.14, 0.5, 0.86]) s.tube(Array.from({ length: 13 }, (_, k): V3 => [Math.cos((k / 12) * Math.PI) * r * 1.03, high * q, Math.sin((k / 12) * Math.PI) * r * 1.03]), 0.013, { mat: 'cloth', color: 0x8f7440 }, 4);
      });
    }
    roof(s, w + 1, d + 0.9, h, 0.5, COPPER, 0.8, 0.02);
    s.tube(Array.from({ length: 13 }, (_, k): V3 => [lerp(-w / 2, w / 2, k / 12), h - 0.1 - 0.14 * Math.sin((k / 12) * Math.PI), d / 2 + 0.06]), (t) => 0.03 + 0.05 * Math.sin(t * Math.PI), STRAW, 7);
    for (const t of [0.22, 0.5, 0.78]) shide(s, [lerp(-w / 2, w / 2, t), h - 0.22, d / 2 + 0.12], 0);
  },

  /** Where somebody dances for the gods, and for whoever bought a ticket. */
  stage(s, { w, d, h }) {
    const [a, b] = [w / 2, d / 2], eave = h * 0.64;
    s.box(-a + 0.1, 0, -b + 0.1, a - 0.1, 0.84, b - 0.1, { mat: 'boards', color: 0x3a2a1e }, 0.02);
    for (let i = 0; i < 22; i++) s.box(lerp(-a, a, i / 22) + 0.008, 0.84, -b, lerp(-a, a, (i + 1) / 22) - 0.008, 1, b, { mat: 'wood', color: [0x8a6a44, 0x94734a, 0x7f603c][i % 3] }, 0);
    for (let i = 0; i < 2; i++) s.box(-a * 0.3, 0, b + i * 0.35 - 0.02, a * 0.3, 0.66 - i * 0.33, b + (i + 1) * 0.35, LIGHTWOOD, 0.02);
    for (const k of [-1, 1]) for (const m of [-1, 1]) { s.tube([[k * a * 0.9, 0, m * b * 0.9], [k * a * 0.9, eave + 0.1, m * b * 0.9]], 0.14, RED, 12); s.put([k * a * 0.9, 1, m * b * 0.9], SAME, 1, () => s.lathe([[0.2, 0], [0.2, 0.3], [0.15, 0.32]], { mat: 'metal', color: 0xb08a3a }, { round: 12 })); }
    for (const m of [-1, 1]) s.box(-a, eave - 0.3, m * b * 0.9 - 0.1, a, eave, m * b * 0.9 + 0.1, RED, 0.02);
    for (const k of [-1, 1]) { s.box(k * a * 0.9 - 0.1, eave - 0.3, -b, k * a * 0.9 + 0.1, eave, b, RED, 0.02); for (const y of [1.3, 1.7]) s.box(k * a * 0.98 - 0.04, y, -b * 0.9, k * a * 0.98 + 0.04, y + 0.08, b * 0.9, RED, 0.01); for (let i = 0; i < 6; i++) { const z = lerp(-b * 0.9, b * 0.9, i / 5); s.box(k * a * 0.98 - 0.05, 1, z - 0.05, k * a * 0.98 + 0.05, 1.86, z + 0.05, RED, 0.01); } }
    // The back wall: gold leaf in squares, and a pine that somebody painted two hundred years ago.
    const back = -b * 0.84;
    s.grid(14, 6, (u, v) => [lerp(-a * 0.9, a * 0.9, u), lerp(1, eave - 0.3, v), back], { mat: 'metal', color: (u, v) => blend(0xb8902e, 0x8a6a20, ((Math.round(u * 14) * 7 + Math.round(v * 6) * 5) % 9) / 9) }, () => [0, 2, back - 9]);
    s.box(-a * 0.92, 1, back - 0.14, a * 0.92, eave, back - 0.02, WOOD, 0.01);
    const pine: V3[] = curve([[-0.4, 1, back + 0.03], [0.5, 1.8, back + 0.03], [-0.7, 2.5, back + 0.03], [0.3, 3.5, back + 0.03]], 5);
    s.tube(pine, (t) => 0.2 - t * 0.13, { mat: 'paint', color: 0x3a2416 }, 6);
    for (const [x, y, r] of [[-1.5, 2.2, 0.9], [1.5, 2.5, 0.95], [-0.9, 3.2, 0.8], [0.7, 3.6, 0.7], [2.6, 1.9, 0.6], [-2.6, 2.8, 0.6]] as const) s.grid(18, 2, (u, v) => { const t = u * TAU, q = r * v * (1 + 0.1 * Math.sin(t * 7)); return [x + Math.cos(t) * q, y + Math.sin(t) * q * 0.36, back + 0.05 + 0.02 * (1 - v)]; }, { mat: 'paint', color: (_, v) => blend(0x2f6a48, 0x16402c, v) }, () => [x, y, -9]);
    // The large drum on its stand, and two small ones.
    s.put([0, 2.35, -b * 0.3], [0, 0, 0], 1, () => {
      const skin: Paint = { mat: 'cloth', color: 0xd8c8a4 };
      s.put([0, 0, -0.75], [90, 0, 0], 1, () => { s.lathe([[0.72, 0], [0.86, 0.3], [0.92, 0.75], [0.86, 1.2], [0.72, 1.5]], { mat: 'lacquer', color: 0x6e1e14 }, { round: 28, fine: 2 }); s.lathe([[0.01, 1.515], [0.71, 1.515], [0.74, 1.44]], skin, { round: 28, up: true }); });
      for (let i = 0; i < 22; i++) { const t = (i / 22) * TAU; s.ball([Math.cos(t) * 0.755, Math.sin(t) * 0.755, 0.66], 0.028, { mat: 'metal', color: 0xb08a3a }, 6); }
      // Three commas that chase each other, painted on the skin.
      for (let i = 0; i < 3; i++) s.grid(8, 1, (u, v) => { const t = (i / 3) * TAU + u * 1.9, r = 0.34, q = 0.13 * (1 - u) * (v * 2 - 1); return [Math.cos(t) * (r + q), Math.sin(t) * (r + q), 0.772]; }, BLACK, () => [0, 0, -9]);
      for (const k of [-1, 1]) { s.tube([[k * 0.9, -1.35, -0.5], [k * 0.72, -0.62, 0]], 0.07, RED, 8); s.tube([[k * 0.9, -1.35, 0.5], [k * 0.72, -0.62, 0]], 0.07, RED, 8); s.box(k * 0.9 - 0.08, -1.35, -0.7, k * 0.9 + 0.08, -1.2, 0.7, RED, 0.02); }
    });
    for (const k of [-1, 1]) s.put([k * 2.3, 1, 0.4], [k * 10, 0, 0], 1, () => { s.lathe([[0.2, 0.3], [0.3, 0.32], [0.3, 0.62], [0.2, 0.64]], { mat: 'lacquer', color: 0x1c1a18 }, { round: 20 }); s.lathe([[0.01, 0.65], [0.34, 0.65], [0.34, 0.61]], { mat: 'cloth', color: 0xd8c8a4 }, { round: 20, up: true }); for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU, q = t + 0.26; s.tube([[Math.cos(t) * 0.33, 0.62, Math.sin(t) * 0.33], [Math.cos(q) * 0.33, 0.31, Math.sin(q) * 0.33]], 0.009, FELT, 4); } for (const m of [-1, 1]) s.tube([[m * 0.3, 0, 0.2], [m * 0.24, 0.34, 0]], 0.02, WOOD, 5); });
    // Cloth in five colors under the eaves, and lanterns before it.
    const five = [0x5a2a78, 0xe2dccb, 0xb02418, 0xc89a2c, 0x2c6a4a];
    for (const m of [1, -1]) for (let i = 0; i < 20; i++) { const x = lerp(-a * 0.88, a * 0.88, i / 20), wide = (a * 1.76) / 20; s.grid(2, 3, (u, v) => [x + u * wide, eave - 0.3 - (1 - v) * 0.62, m * b * 0.9 + 0.03 * Math.sin(u * 3 + i) * (1 - v)], { mat: 'cloth', color: five[i % 5], sway: (_, v) => 0.05 * (1 - v) }); }
    along(9, w * 0.96, (x, i) => s.put([x, eave - 0.52, b * 1.08], SAME, 1, () => { s.tube([[0, 0.5, 0], [0, 0.7, 0]], 0.006, WIRE, 4); named(s, 0.16, 0.46, i * 3); }));
    roof(s, w * 1.15, d * 1.15, h * 0.66, h * 0.32, COPPER, 0.55, 0.035);
  },

  /** Gravel that a robot rakes every morning: lines that run straight and go around each stone like water. */
  raked(s, { w, d, seed }) {
    const g = s.rng, stones = ([[-0.28, -0.14, 0.9], [-0.2, 0.06, 0.5], [0.24, 0.16, 1.1], [0.33, -0.05, 0.55], [0.02, -0.28, 0.45]] as const).map(([u, v, r], i) => [u * w * (seed % 2 ? 1 : -1), v * d, r * (0.9 + ((seed + i) % 4) * 0.08)] as const);
    const nx = Math.round(w / 0.5), lines = Math.round(d / 0.16);
    // Each furrow is a ridge with two sides. Near a stone it bends out around it.
    const bent = (x: number, z: number): number => { for (const [sx, sz, r] of stones) { const o = r * 0.75 + 0.25, dx = (x - sx) / (o * 2.2), dz = z - sz; if (Math.abs(dx) < 1 && Math.abs(dz) < o * 2.4) z += Math.sign(dz || 1) * o * (1 - dx * dx) ** 1.5 * Math.exp(-Math.abs(dz) / o) * 0.9; } return z; };
    s.grid(nx, lines * 2, (u, v) => { const x = lerp(-w / 2, w / 2, u), k = Math.round(v * lines * 2), z = lerp(-d / 2, d / 2, v); return [x, 0.05 + (k % 2 ? 0.035 : 0), Math.max(-d / 2, Math.min(d / 2, bent(x, z)))]; }, { mat: 'concrete', color: (_, v) => (Math.round(v * lines * 2) % 2 ? 0xbab6a8 : 0x8c897e) }, flat);
    for (const [x, z, r] of stones) {
      s.put([x, 0.02, z], [0, g.range(0, 360), 0], [r * 0.8, r * g.range(0.7, 1.15), r * 0.6], () => s.grid(12, 8, (u, v) => { const [a, b] = [u * TAU, v * Math.PI], k = 1 + 0.14 * Math.sin(a * 2 + seed) * Math.sin(b * 2) + 0.08 * Math.sin(a * 3 + b * 4); return [Math.cos(a) * Math.sin(b) * k, Math.max(-0.1, Math.cos(b) * k), Math.sin(a) * Math.sin(b) * k]; }, { mat: 'concrete', color: [0x4c4f4e, 0x5e605a, 0x56524a][Math.round(x * 3 + 60) % 3] }, () => SAME));
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, q = r * 0.72 + g.range(0, 0.16); s.put([x + Math.cos(a) * q, 0.05, z + Math.sin(a) * q * 0.86], SAME, [0.17, 0.08, 0.17], () => s.ball(SAME, 1, { mat: 'leaf', color: MOSS[i % 3] }, 7)); }
    }
    for (const k of [-1, 1]) { s.box(-w / 2 - 0.16, 0, k * (d / 2 + 0.08) - 0.08, w / 2 + 0.16, 0.16, k * (d / 2 + 0.08) + 0.08, { mat: 'concrete', color: 0x6e6f6a }, 0.02); s.box(k * (w / 2 + 0.08) - 0.08, 0, -d / 2, k * (w / 2 + 0.08) + 0.08, 0.16, d / 2, { mat: 'concrete', color: 0x6e6f6a }, 0.02); }
  },

  /** A camphor tree with a rope around it. It has a name, a birthday and a fence. */
  sacred(s, { w, h, seed }) {
    const g = s.rng, r = w / 2;
    s.put(SAME, [0, seed % 360, 0], h / 6.2, () => s.thing('oldtree'));
    s.grid(26, 4, (u, v) => { const a = u * TAU, k = r * 0.78 * v; return [Math.cos(a) * k, 0.02 + 0.3 * (1 - v) ** 1.3 * (1 + 0.3 * Math.sin(a * 5)), Math.sin(a) * k]; }, { mat: 'leaf', color: (u, v) => blend(MOSS[0], MOSS[2], Math.abs(Math.sin(u * 40 + v * 9))) }, flat);
    const ring = (q: number, y: number, thick: number, paint: Paint): void => s.tube(Array.from({ length: 25 }, (_, i): V3 => [Math.cos((i / 24) * TAU) * q, y + 0.05 * Math.sin((i / 24) * TAU * 2), Math.sin((i / 24) * TAU) * q]), thick, paint, 9);
    ring(0.98, 2.05, 0.13, STRAW); ring(1.0, 2.05, 0.136, { mat: 'cloth', color: (u, v) => (Math.floor(u * 2 + v * 50) % 2 ? 0xa88c54 : 0xc8b078) });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; shide(s, [Math.cos(a) * 1.12, 1.98, Math.sin(a) * 1.12], 90 - (a * 180) / Math.PI, 1.5); }
    // A ring of posts with a rail of bamboo, and what people leave at its foot.
    const n = 18;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c = ((i + 1) / n) * TAU; if (i === 4) continue; const p: V3 = [Math.cos(a) * r, 0, Math.sin(a) * r], q: V3 = [Math.cos(c) * r, 0, Math.sin(c) * r]; s.tube([p, [p[0], 0.7, p[2]]], 0.055, { mat: 'wood', color: 0x3c2c20 }, 7); for (const y of [0.34, 0.6]) s.tube([[p[0], y, p[2]], [q[0], y, q[2]]], 0.026, { mat: 'lacquer', color: 0x8a8648 }, 6); }
    s.box(-0.5, 0, r * 0.66, 0.5, 0.5, r * 0.78, WOOD, 0.02); for (let i = 0; i < 7; i++) s.box(-0.44 + i * 0.13, 0.5, r * 0.665, -0.38 + i * 0.13, 0.53, r * 0.775, WOOD, 0.004);
    for (let i = 0; i < 5; i++) s.put([-1.5 + i * 0.3 + (i > 2 ? 1.8 : 0), 0.05, r * 0.7 + g.range(-0.1, 0.1)], [0, g.range(-20, 20), 0], 1, () => (i % 2 ? s.lathe([[0.04, 0], [0.05, 0.12], [0.02, 0.17], [0.025, 0.2]], { mat: 'lacquer', color: 0xe2dccb }, { round: 10 }) : (s.lathe([[0.05, 0], [0.05, 0.1]], { mat: 'paint', color: 0xd8c8b0 }, { round: 9 }), s.ball([0, 0.13, 0], 0.028, glow(0xff9a30), 6))));
    for (const k of [-1, 1]) s.put([k * 2.6, 0, 2.6], SAME, 1, () => { s.lathe([[0.16, 0], [0.16, 0.26], [0.13, 0.3]], DARK, { round: 12 }); s.lathe([[0.12, 0.29], [0.01, 0.29]], glow(0xb8c880), { round: 12, up: true }); });
  },

  /** A pond in a lawn. Its bank fills the corners between the round water and the square hole in the grass. */
  mere(s, { w, d, seed }) {
    const g = s.rng, rim = shore(w, d, seed), [hw, hd] = [w / 2 + 1.6, d / 2 + 1.6];
    s.grid(56, 5, (u, v) => { const p = rim(u * TAU, v); return [p[0], 0.05, p[2]]; }, { mat: 'glass', color: (_, v) => blend(0x0a1a1c, 0x16281c, v ** 4) }, flat);
    const outside = (a: number): V3 => { const k = Math.min(hw / Math.max(1e-4, Math.abs(Math.cos(a))), hd / Math.max(1e-4, Math.abs(Math.sin(a)))); return [Math.cos(a) * k, 0, Math.sin(a) * k]; };
    // Corners of the hole are corners of the sheet too.
    const turns = [...Array.from({ length: 72 }, (_, i) => (i / 72) * TAU), ...[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => (Math.atan2(z * hd, x * hw) + TAU) % TAU)].toSorted((a, b) => a - b), n = turns.length;
    s.grid(n, 5, (u, v) => { const a = turns[Math.round(u * n) % n], p = rim(a, 1), q = outside(a); return [lerp(p[0], q[0], v), 0.03 + 0.19 * Math.sin(Math.min(1, v * 1.6) * Math.PI * 0.5) - 0.11 * v ** 2, lerp(p[2], q[2], v)]; }, { mat: 'concrete', color: (u, v) => blend(0x1c2c14, MOSS[(Math.round(u * n) * 7) % 3], 0.5 * (1 - v)) }, flat);
    for (let i = 0; i < 260; i++) {
      const a = g.range(0, TAU), v = g.range(0.25, 0.97), p = rim(a, 1), q = outside(a), [x, z] = [lerp(p[0], q[0], v), lerp(p[2], q[2], v)], y = 0.03 + 0.19 * Math.sin(Math.min(1, v * 1.6) * Math.PI * 0.5) - 0.11 * v ** 2;
      for (let m = 0; m < 4; m++) { const b = g.range(0, TAU), high = g.range(0.07, 0.19), [c, e] = [Math.cos(b), Math.sin(b)]; s.grid(1, 2, (u, t) => { const o = 0.6 * high * t * t, k = (u - 0.5) * 0.02 * (1 - t); return [x + c * (o + 0.02) - e * k, y + high * t, z + e * (o + 0.02) + c * k]; }, { mat: 'leaf', color: [0x3c5a26, 0x4c6a2c, 0x2c4820][m % 3], sway: (_, t) => 0.02 * t }); }
    }
    // Stones of all sizes along the water, and iris between them.
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU + g.range(-0.03, 0.03), p = rim(a, g.range(0.98, 1.06)), k = g.range(0.16, 0.42);
      s.put([p[0], 0.03, p[2]], [g.range(-12, 12), g.range(0, 360), 0], [k * 1.3, k * 0.75, k], () => s.ball(SAME, 1, { mat: 'concrete', color: [0x50534f, 0x646660, 0x74746c, 0x45504a][g.int(4)] }, 9));
      if (i % 4 === 0) for (let m = 0; m < 11; m++) {
        const [x, z, b, high] = [p[0] + g.range(-0.3, 0.3), p[2] + g.range(-0.3, 0.3), g.range(0, TAU), g.range(0.4, 0.85)], [c, e] = [Math.cos(b), Math.sin(b)];
        s.grid(1, 3, (u, v) => { const t = (u - 0.5) * 0.035 * (1 - v * 0.9), o = 0.3 * high * v * v; return [x + c * o - e * t, 0.05 + high * (v - 0.12 * v * v), z + e * o + c * t]; }, { mat: 'leaf', color: [0x3a6030, 0x4c7438][m % 2], sway: (_, v) => 0.05 * v });
        if (m % 5 === 0) for (let f = 0; f < 5; f++) { const t = (f / 5) * TAU; s.grid(1, 1, (u, v) => [x + Math.cos(t + (u - 0.5) * 0.8) * 0.085 * v, 0.1 + high - 0.035 * v, z + Math.sin(t + (u - 0.5) * 0.8) * 0.085 * v], { mat: 'leaf', color: 0x5a48b0, sway: 0.05 }); }
      }
    }
    // Lily pads and flowers, and small lights that somebody set afloat.
    for (let i = 0; i < 44; i++) {
      const a = g.range(0, TAU), p = rim(a, g.range(0.5, 0.9)), r = g.range(0.14, 0.34);
      s.put([p[0], 0.062, p[2]], [0, g.range(0, 360), 0], r, () => s.grid(12, 1, (u, v) => [Math.cos(u * 5.8) * v, 0.03 * v, Math.sin(u * 5.8) * v], { mat: 'leaf', color: [0x2f5a34, 0x3d6a3a, 0x274a30][i % 3] }, flat));
      if (i % 6 === 0) s.put([p[0], 0.07, p[2]], SAME, 1, () => { for (let f = 0; f < 14; f++) { const t = (f / 7) * TAU + (f > 6 ? 0.4 : 0), q = f > 6 ? 0.07 : 0.13; s.grid(1, 2, (u, v) => { const e = (u - 0.5) * 0.06 * Math.sin(v * Math.PI * 0.8 + 0.4); return [Math.cos(t) * q * v - Math.sin(t) * e, 0.02 + (f > 6 ? 0.13 : 0.08) * v, Math.sin(t) * q * v + Math.cos(t) * e]; }, { mat: 'leaf', color: f > 6 ? 0xf4d0dc : 0xe890ac }); } s.ball([0, 0.06, 0], 0.025, { mat: 'paint', color: 0xe0b040 }, 6); });
    }
    for (let i = 0; i < 16; i++) { const p = rim(i * 2.4 + seed, 0.24 + 0.04 * i); s.put([p[0], 0.055, p[2]], [0, i * 37, 0], 1, () => { s.box(-0.15, 0, -0.15, 0.15, 0.03, 0.15, WOOD, 0.01); s.box(-0.11, 0.03, -0.11, 0.11, 0.32, 0.11, glow(i % 5 === 2 ? 0xa83018 : PAPER), 0.01); }); }
  },

  /** What stands still of it: the pipe the water comes from, two posts, the stone it knocks on and a bowl. The cane is `CANE` below. */
  spout(s) {
    s.lathe([[0.42, 0], [0.46, 0.2], [0.4, 0.3], [0.33, 0.3], [0.27, 0.2], [0.01, 0.17]], { mat: 'concrete', color: (_, v) => blend(0x5c605a, 0x2e3c26, v * 0.5) }, { round: 20 });
    s.grid(20, 1, (u, v) => [Math.cos(u * TAU) * 0.3 * v, 0.25, Math.sin(u * TAU) * 0.3 * v], { mat: 'glass', color: 0x0c1e20 }, flat);
    s.put([0, 0, -0.62], SAME, 1, () => {
      for (const k of [-1, 1]) s.tube([[k * 0.1, 0, 0], [k * 0.1, 0.72, 0]], 0.02, { mat: 'wood', color: 0x5a4a2a }, 8);
      s.tube([[-0.13, CANE_HIGH, 0], [0.13, CANE_HIGH, 0]], 0.012, { mat: 'wood', color: 0x40341e }, 6);
      s.put([0, 0, -0.5], [0, 30, 0], [0.24, 0.25, 0.19], () => s.ball([0, 0.3, 0], 1, STONE, 11));
      s.tube([[0.3, 0, 0.3], [0.3, 1.24, 0.3]], 0.036, { mat: 'lacquer', color: 0x77803c }, 9); s.tube([[0.36, 1.13, 0.3], [-0.02, 1.07, 0.3]], 0.026, { mat: 'lacquer', color: 0x838a48 }, 9);
      for (const y of [0.42, 0.86, 1.22]) s.tube([[0.3, y, 0.3], [0.3, y + 0.016, 0.3]], 0.04, { mat: 'lacquer', color: 0xb9b985 }, 9);
      s.tube([[-0.02, 1.06, 0.3], [-0.03, 0.9, 0.3], [-0.02, 0.8, 0.3]], 0.006, { mat: 'glass', color: 0x6f8c94 }, 5);
    });
    for (let i = 0; i < 9; i++) { const a = i * 0.72 + 2.5, r = 0.56 + 0.1 * (i % 3); s.put([Math.cos(a) * r, 0, Math.sin(a) * r], [0, i * 40, 0], [0.16, 0.09, 0.12], () => s.ball(SAME, 1, { mat: i % 3 ? 'concrete' : 'leaf', color: i % 3 ? 0x5c605a : MOSS[1] }, 8)); }
  },

  stone(s, { w, d, h, seed }) {
    s.grid(14, 4, (u, v) => { const a = u * TAU, q = 1 + 0.09 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + seed * 3), k = [1, 1, 0.92, 0.5, 0][Math.round(v * 4)]; return [Math.cos(a) * (w / 2) * q * k, [0, h * 0.8, h, h * 1.04, h * 1.02][Math.round(v * 4)], Math.sin(a) * (d / 2) * q * k]; }, { mat: 'concrete', color: [0x6a6c68, 0x7a7a74, 0x5f625e][seed % 3] }, () => [0, -1, 0]);
  },

  teahouse(s, { w, d, h }) {
    const [a, b] = [w / 2, d / 2], g = s.rng;
    for (let i = 0; i <= 5; i++) for (const z of [-b * 0.9, 0, b * 0.9]) { s.tube([[lerp(-a * 0.94, a * 0.94, i / 5), 0, z], [lerp(-a * 0.94, a * 0.94, i / 5), 0.42, z]], 0.07, WOOD, 7); s.put([lerp(-a * 0.94, a * 0.94, i / 5), 0, z], SAME, [0.2, 0.09, 0.2], () => s.ball(SAME, 1, STONE, 8)); }
    for (let i = 0; i < 18; i++) s.box(-a, 0.42, lerp(-b, b, i / 18) + 0.006, a, 0.5, lerp(-b, b, (i + 1) / 18) - 0.006, { mat: 'wood', color: [0x6e5236, 0x7a5c3c, 0x644a30][i % 3] }, 0);
    room(s, -a * 0.82, -b * 0.84, a * 0.82, b * 0.3, 0.5, h * 0.54, 3, WOOD);
    // A round window in the wall toward the west, with a branch before the paper.
    for (const k of [-1, 1]) s.put([k * (a * 0.82 + 0.07), 1.6, -b * 0.3], [0, k * 90, 0], 1, () => { s.grid(24, 1, (u, v) => [Math.cos(u * TAU) * 0.62 * v, Math.sin(u * TAU) * 0.62 * v, 0], glow(AMBER), () => [0, 0, -9]); s.tube(Array.from({ length: 25 }, (_, i): V3 => [Math.cos((i / 24) * TAU) * 0.64, Math.sin((i / 24) * TAU) * 0.64, 0.01]), 0.04, WOOD, 6); for (let i = -2; i < 3; i++) s.box(i * 0.2 - 0.009, -0.62 * Math.cos(i * 0.36), 0.01, i * 0.2 + 0.009, 0.62 * Math.cos(i * 0.36), 0.03, WOOD, 0); });
    // Inside: mats, a hearth with a kettle, a scroll, and two cushions nobody sits on yet.
    s.box(-a * 0.8, 0.5, -b * 0.82, a * 0.8, 0.53, b * 0.28, { mat: 'cloth', color: 0x8f8a4c }, 0);
    // Under the eaves: a hearth, a kettle that hangs over it, bowls, cushions.
    s.box(-0.45, 0.5, b * 0.44, 0.45, 0.62, b * 0.84, BLACK, 0.02); s.box(-0.36, 0.6, b * 0.5, 0.36, 0.63, b * 0.78, glow(0xa83408), 0.002);
    s.put([0, 0.72, b * 0.64], SAME, 1, () => { s.lathe([[0.04, 0], [0.14, 0.03], [0.17, 0.12], [0.1, 0.2], [0.06, 0.21], [0.02, 0.25]], { mat: 'metal', color: 0x1c1c1e }, { round: 16, fine: 2 }); s.tube([[0.15, 0.1, 0], [0.24, 0.18, 0]], 0.018, { mat: 'metal', color: 0x1c1c1e }, 6); s.tube([[0, 0.2, 0], [0, h * 0.5 - 0.72, 0]], 0.01, DARK, 5); });
    for (const [x, c] of [[-1.5, 0x7a2a3c], [1.4, 0x2c4a6a], [2.5, 0x7a2a3c]] as const) s.put([x, 0.5, b * 0.64], [0, g.range(-12, 12), 0], 1, () => { s.box(-0.3, 0, -0.3, 0.3, 0.1, 0.3, { mat: 'cloth', color: c }, 0.05); s.put([0.52, 0, 0], SAME, 1, () => s.lathe([[0.03, 0], [0.055, 0.04], [0.06, 0.08], [0.05, 0.08], [0.04, 0.05]], { mat: 'lacquer', color: [0x2a4a3a, 0x8a6a4a][Math.abs(Math.round(x)) % 2] }, { round: 12 })); });
    // Cloth over the door, a lantern, and straw a hand thick on the roof.
    for (let i = 0; i < 4; i++) s.grid(3, 4, (u, v) => [-0.88 + (i + u * 0.96) * 0.44, h * 0.54 - 0.5 - (1 - v) * 0.7, b * 0.3 + 0.06 + 0.02 * Math.sin(u * 4 + i)], { mat: 'cloth', color: (u, v) => (Math.hypot((i + u) * 0.44 - 0.88, (v - 0.5) * 0.7) < 0.24 ? 0xe2dccb : 0x24345a), sway: (_, v) => 0.06 * (1 - v) });
    s.put([a * 0.74, h * 0.54 - 0.72, b * 0.8], SAME, 1, () => { s.tube([[0, 0.5, 0], [0, 0.8, 0]], 0.006, WIRE, 4); lantern(s, 0.17, 0.5); });
    const thatch: Paint = { mat: 'boards', color: 0x5c4a2e };
    roof(s, w * 1.12, d * 1.14, h * 0.56, h * 0.42, thatch, 0.5, 0.012);
    roof(s, w * 1.1, d * 1.12, h * 0.56 - 0.16, h * 0.42, { mat: 'boards', color: 0x3c301e }, 0.5, 0.012);
    for (let i = 0; i < 7; i++) s.put([lerp(-a * 0.5, a * 0.5, i / 6), h * 0.98 + 0.1, 0], [0, 0, 0], 1, () => { for (const k of [-1, 1]) s.tube([[0, 0.3, k * -0.12], [0, -0.22, k * 0.42]], 0.05, WOOD, 6); });
    for (const k of [-1, 1]) s.tube([[k * a * 1.08, h * 0.56, b * 1.1], [k * a * 1.08, 0.1, b * 1.1]], 0.02, { mat: 'metal', color: 0x6a4a30 }, 5);
  },

  /** A bench under a red parasol, with felt on it, tea and three balls on a stick. */
  nodate(s, { w, h }) {
    const r = w / 2;
    s.tube([[-0.95, 0, -0.5], [-0.7, h - 0.1, -0.3]], 0.035, WOOD, 8);
    s.put([-0.7, h - 0.62, -0.3], [0, 0, -6], 1, () => {
      s.lathe([[r, 0], [r * 0.66, 0.24], [r * 0.3, 0.42], [0.03, 0.5]], { mat: 'paper', color: (_, v) => (v > 0.34 && v < 0.5 ? 0xe2dccb : 0xb02418) }, { round: 32, fine: 3 });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.tube([[Math.cos(a) * r, -0.01, Math.sin(a) * r], [0, 0.46, 0]], 0.008, LIGHTWOOD, 4); }
      s.ball([0, 0.52, 0], 0.05, BLACK, 8);
    });
    s.box(-0.95, 0.36, -0.42, 0.95, 0.44, 0.42, FELT, 0.03);
    for (const k of [-1, 1]) { s.grid(6, 2, (u, v) => [lerp(-0.95, 0.95, u), 0.4 - v * 0.22, k * (0.425 + 0.015 * Math.sin(u * 22))], FELT, () => [0, 0.3, 0]); for (const x of [-0.8, 0.8]) s.box(x - 0.05, 0, k * 0.34 - 0.05, x + 0.05, 0.37, k * 0.34 + 0.05, WOOD, 0.01); }
    s.box(0.12, 0.44, -0.16, 0.62, 0.465, 0.18, BLACK, 0.01);
    s.put([0.26, 0.465, 0], SAME, 1, () => { s.lathe([[0.03, 0], [0.06, 0.04], [0.065, 0.085], [0.055, 0.085], [0.045, 0.055], [0.01, 0.055]], { mat: 'lacquer', color: 0x4a5a44 }, { round: 14 }); });
    for (let i = 0; i < 3; i++) { s.ball([0.42 + i * 0.05, 0.49, 0.03], 0.027, { mat: 'paint', color: [0xe8a0b4, 0xe8e2d0, 0x8cae68][i] }, 9); } s.tube([[0.37, 0.49, 0.03], [0.6, 0.49, 0.03]], 0.004, LIGHTWOOD, 4);
    // A lamp on the ground behind its paper.
    s.put([1.25, 0, 0.3], [0, 20, 0], 1, () => { s.box(-0.14, 0.06, -0.14, 0.14, 0.62, 0.14, glow(AMBER), 0.01); for (const x of [-0.15, 0.15]) for (const z of [-0.15, 0.15]) s.box(x - 0.014, 0, z - 0.014, x + 0.014, 0.7, z + 0.014, BLACK, 0); s.box(-0.17, 0.66, -0.17, 0.17, 0.7, 0.17, BLACK, 0.01); });
  },

  maple(s, { w, h, seed }) {
    const g = s.rng, bark: Paint = { mat: 'wood', color: 0x3c302a }, red = seed % 3 === 1 ? [0xd8701c, 0xe8942a, 0xb8481a, 0xe0b040] : [0xb8281c, 0xd84424, 0x8c1c1c, 0xe0642c];
    const fork: V3 = [g.range(-0.2, 0.2), h * 0.3, g.range(-0.2, 0.2)];
    s.tube(curve([[0, 0, 0], [g.range(-0.14, 0.14), h * 0.15, 0], fork], 4), (t) => 0.15 - t * 0.05, bark, 9);
    // Boughs in flat layers, one over the other, as maples grow.
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + seed, r = w * g.range(0.42, 0.8), y = h * lerp(0.48, 0.94, i / 6), end: V3 = [Math.cos(a) * r, y, Math.sin(a) * r];
      s.tube(curve([fork, [end[0] * 0.45, lerp(fork[1], y, 0.75), end[2] * 0.45], end], 4), (t) => 0.075 - t * 0.06, bark, 6);
      for (let k = 0; k < 250; k++) {
        const b = g.range(0, TAU), q = w * 0.42 * Math.sqrt(g.next()), size = g.range(0.055, 0.1), turn = g.range(0, TAU), tip = g.range(-0.5, 0.5);
        const [x, yy, z] = [end[0] * 0.9 + Math.cos(b) * q, y + g.range(-0.1, 0.16) - q * 0.1, end[2] * 0.9 + Math.sin(b) * q], [c, e] = [Math.cos(turn) * size, Math.sin(turn) * size];
s.grid(1, 1, (u, v) => { const [m, n] = [u * 2 - 1, v * 2 - 1]; return [x + c * m - e * n, yy + tip * size * m + 0.2 * size * m * n, z + e * m + c * n]; }, { mat: 'leaf', color: red[g.int(4)], sway: 0.05, uv: cutOf('maple') });
      }
    }
    for (let i = 0; i < 46; i++) { const [b, q, t] = [g.range(0, TAU), w * g.range(0.1, 1), g.range(0, TAU)], [x, z, c, e] = [Math.cos(b) * q, Math.sin(b) * q, Math.cos(t) * 0.07, Math.sin(t) * 0.07]; s.grid(1, 1, (u, v) => [x + c * (u - 0.5) * 1.6 - e * (v - 0.5) * 1.6, 0.13 + 0.03 * u * v, z + e * (u - 0.5) * 1.6 + c * (v - 0.5) * 1.6], { mat: 'leaf', color: red[i % 4], uv: cutOf('maple') }, flat); }
  },

  azalea(s, { w, h, seed }) {
    const g = s.rng, tone = [0xe0448c, 0xf0a8c8, 0xe8e0e4, 0xd02848][seed % 4];
    s.put([0, 0.06, 0], SAME, [w / 2, h, w / 2], () => s.grid(18, 6, (u, v) => { const [a, b] = [u * TAU, v * Math.PI * 0.5], k = 1 + 0.05 * Math.sin(a * 5 + v * 9 + seed); return [Math.cos(a) * Math.cos(b) * k, Math.sin(b) * k, Math.sin(a) * Math.cos(b) * k]; }, { mat: 'concrete', color: (u, v) => blend(0x0e1c12, 0x1a3018, Math.abs(Math.sin(u * 50 + v * 31))) }, () => [0, 0, 0]));
    // Leaves all over it, and flowers of five petals between them.
    for (let i = 0; i < 620; i++) {
      const rose = i % 7 === 0, [a, b] = [g.range(0, TAU), Math.acos(g.range(0.02, 1))], q = rose ? 1.07 : g.range(0.97, 1.06);
      const out: V3 = [Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)], size = rose ? 0.05 : g.range(0.045, 0.075);
      s.put([out[0] * q * (w / 2), 0.06 + out[1] * q * h, out[2] * q * (w / 2)], [(b * 180) / Math.PI + g.range(-25, 25), 90 - (a * 180) / Math.PI, g.range(-25, 25)], size, () => s.grid(rose ? 1 : 2, 1, (u, v) => [u * 2 - 1, 0.25 * Math.abs(u * 2 - 1), (v * 2 - 1) * (rose ? 1 : 0.15 + 0.6 * Math.sin(u * Math.PI))], rose ? { mat: 'leaf', color: i % 3 ? tone : blend(tone, 0xffffff, 0.4), uv: cutOf('blossom') } : { mat: 'leaf', color: [0x1e3a1e, 0x294a26, 0x35582c][i % 3], uv: (u, v) => [u * 2 - 1, v] }, flat));
    }
  },
};

/** How high the cane of a spout turns on its pin, and how far behind the bowl. */
const CANE_HIGH = 0.58;
export const CANE = { y: CANE_HIGH, z: -0.62 };
/** The cane itself, around its pin: closed at the back, cut open at a slant in front. */
export function cane(): Shape {
  const s = new Shape('cane'), green: Paint = { mat: 'lacquer', color: 0x77803c };
  s.tube([[0, 0, -0.5], [0, 0, 0.42]], 0.045, green, 12);
  for (const z of [-0.5, -0.14, 0.2]) s.tube([[0, 0, z], [0, 0, z + 0.018]], 0.05, { mat: 'lacquer', color: 0xb9b985 }, 12);
  s.grid(12, 1, (u, v) => { const a = u * TAU, y = Math.sin(a) * 0.045; return [Math.cos(a) * 0.045, y, 0.42 + v * (0.07 - y * 1.5)]; }, green);
  s.grid(12, 1, (u, v) => [Math.cos(u * TAU) * 0.038 * v, Math.sin(u * TAU) * 0.038 * v, 0.425], BLACK, () => [0, 0, -9]);
  return s;
}
/** What it pours out. */
export function gush(): Shape {
  const s = new Shape('gush');
  for (const x of [-0.016, 0, 0.018]) s.tube([[x * 0.5, 0, 0], [x, -0.05, 0.05], [x * 1.6, -0.2, 0.075]], 0.011, { mat: 'glass', color: 0x86a4ac }, 5);
  return s;
}

/** What the light of a fish is made of, one color for each that swims over a pond. */
export const SHOAL = [0xff5a1c, 0xe8e2d2, 0xffb028, 0xff2f4a, NEON[1]] as const;
