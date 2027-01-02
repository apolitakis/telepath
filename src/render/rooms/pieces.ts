import { Kit } from '../../lab/art/grow/kit.ts';

type P3 = [number, number, number];
const PAINT = 0xffffff;
const pillow = (k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, turn = 0, tilt = 0): void => k.put(x, y, z, turn, () => {
  for (const up of [1, -1]) k.sheet(8, 8, (s, t): P3 => {
    const [a, b] = [s * 2 - 1, t * 2 - 1];
    const round = (1 - a ** 4) * (1 - b ** 4);
    return [a * w * 0.5 * (1 - 0.06 * b * b) * up, up * h * 0.5 * round ** 0.5, -b * d * 0.5 * (1 - 0.06 * a * a)];
  });
}, tilt);
const legs = (k: Kit, w: number, d: number, h: number, thick: number): void => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(x * (w / 2 - thick), 0, z * (d / 2 - thick), x * (w / 2 - thick * 2), h, z * (d / 2 - thick * 2), 0.004);
};

/**
 * Furniture that no scanned or modeled thing in public/props stands for, in meters with its front toward +z and its feet at 0. What is painted
 * white takes the color of its room. Those that are stretched are one meter wide here.
 */
export const KIT_PIECES: Readonly<Record<string, (k: Kit) => void>> = {
  bed: (k) => {
    k.use('wood', 0x8a6442).box(-0.52, 0.12, -1.02, 0.52, 0.3, 1.0, 0.012).box(-0.55, 0, -1.07, 0.55, 0.85, -1.01, 0.012);
    legs(k, 1, 1.96, 0.13, 0.03);
    k.use('cloth', 0xd9d5cc).box(-0.5, 0.29, -1, 0.5, 0.46, 0.98, 0.05);
    pillow(k, 0, 0.53, -0.74, 0.66, 0.17, 0.42, 3, 8);
    // A blanket that somebody left as it fell.
    k.use('cloth', PAINT).sheet(26, 34, (s, t): P3 => {
      const [a, z] = [s * 2 - 1, -0.42 + t * 1.44];
      const over = Math.max(0, Math.abs(a) * 0.66 - 0.5);
      const fold = Math.sin(a * 9 + z * 5) * 0.008 + Math.sin(a * 4 - z * 11) * 0.011 + Math.sin(z * 23 + a * 3) * 0.004;
      return [Math.sign(a) * Math.min(Math.abs(a) * 0.66, 0.515 + Math.sin(z * 17) * 0.012), 0.5 + fold - over * 1.5 - (t < 0.06 ? (0.06 - t) * 0.4 : 0), z];
    }, true);
  },
  sofa: (k) => {
    k.use('cloth', PAINT).box(-0.95, 0.1, -0.4, 0.95, 0.3, 0.38, 0.03);
    for (const s of [-1, 1]) k.box(s * 0.95, 0.1, -0.42, s * 0.76, 0.6, 0.42, 0.06);
    k.put(0, 0.1, -0.33, 0, () => k.box(-0.77, 0.1, -0.1, 0.77, 0.72, 0.1, 0.08), -9);
    for (const s of [-0.5, 0.5]) {
      k.box(s - 0.375, 0.29, -0.24, s + 0.375, 0.46, 0.42, 0.05).put(s, 0.66, -0.19, 0, () => k.box(-0.36, -0.2, -0.07, 0.36, 0.2, 0.07, 0.07), -12);
    }
    k.use('cloth', 0xb8502f);
    pillow(k, -0.58, 0.62, 0.0, 0.4, 0.15, 0.4, 18, 66);
    k.use('cloth', 0xc9b98a);
    pillow(k, 0.62, 0.6, 0.02, 0.36, 0.14, 0.36, -22, 70);
    k.use('steel', 0x2a2a2c);
    for (const x of [-0.86, 0.86]) for (const z of [-0.34, 0.34]) k.tube([[x, 0, z], [x, 0.11, z]], 0.018, 8);
  },
  lowtable: (k) => {
    k.use('wood', PAINT).box(-0.5, 0.34, -0.5, 0.5, 0.38, 0.5, 0.008).box(-0.44, 0.28, -0.44, 0.44, 0.345, 0.44, 0.004);
    legs(k, 0.96, 0.96, 0.3, 0.025);
  },
  table: (k) => {
    k.use('wood', PAINT).box(-0.5, 0.71, -0.5, 0.5, 0.745, 0.5, 0.008).box(-0.45, 0.63, -0.44, 0.45, 0.715, 0.44, 0.003);
    legs(k, 0.97, 0.95, 0.68, 0.026);
  },
  longtable: (k) => {
    k.use('wood', PAINT).box(-0.5, 0.715, -0.5, 0.5, 0.745, 0.5, 0.004);
    k.use('steel', 0x3a3c40).box(-0.47, 0.67, -0.34, 0.47, 0.715, 0.34, 0);
    for (const x of [-0.4, 0.4]) k.box(x - 0.012, 0.02, -0.05, x + 0.012, 0.69, 0.05, 0).box(x - 0.018, 0, -0.36, x + 0.018, 0.025, 0.36, 0);
  },
  nightstand: (k) => {
    k.use('wood', PAINT).box(-0.21, 0.06, -0.19, 0.21, 0.5, 0.18, 0.006);
    for (const y of [0.1, 0.29]) k.box(-0.19, y, 0.18, 0.19, y + 0.175, 0.196, 0.004).use('steel', 0x9a8f7a).box(-0.05, y + 0.085, 0.196, 0.05, y + 0.097, 0.214, 0.003).use('wood', PAINT);
  },
  wardrobe: (k) => {
    k.use('wood', PAINT).box(-0.5, 0, -0.3, 0.5, 2, 0.27, 0.006);
    for (const s of [-1, 1]) k.box(s * 0.006, 0.08, 0.27, s * 0.49, 1.98, 0.291, 0.005).box(s * 0.07, 0.2, 0.291, s * 0.43, 0.95, 0.296, 0.004).box(s * 0.07, 1.05, 0.291, s * 0.43, 1.86, 0.296, 0.004);
    k.use('steel', 0x9a8f7a);
    for (const s of [-1, 1]) k.tube([[s * 0.035, 0.94, 0.292], [s * 0.035, 0.95, 0.325], [s * 0.035, 1.14, 0.325], [s * 0.035, 1.15, 0.292]], 0.006, 6);
    // What didn't fit in.
    k.use('cloth', 0x7b6a55).box(-0.42, 2, -0.22, 0.1, 2.2, 0.2, 0.02).use('cloth', 0x4f5b66).box(0.14, 2, -0.2, 0.45, 2.14, 0.16, 0.03);
  },
  lowcase: (k) => {
    k.use('wood', PAINT).box(-0.5, 0.06, -0.21, 0.5, 0.75, 0.19, 0.005);
    k.use('steel', 0x242426).box(-0.47, 0, -0.18, 0.47, 0.06, 0.16, 0);
    k.use('wood', PAINT);
    for (const x of [-0.33, 0, 0.33]) k.box(x - 0.158, 0.085, 0.19, x + 0.158, 0.725, 0.207, 0.004);
  },
  counter: (k) => {
    k.use('enamel', PAINT, { rough: 0.6 }).box(-1.3, 0.1, -0.3, 1.3, 0.87, 0.27, 0.004);
    k.use('steel', 0x202224).box(-1.28, 0, -0.28, 1.28, 0.1, 0.2, 0);
    k.use('enamel', PAINT, { rough: 0.6 });
    for (const x of [-1.04, -0.52, 0, 0.52, 1.04]) k.box(x - 0.25, 0.12, 0.27, x + 0.25, 0.85, 0.288, 0.005).box(x - 0.25, 1.46, 0.02, x + 0.25, 2.14, 0.038, 0.005);
    k.box(-1.3, 1.45, -0.3, 1.3, 2.15, 0.02, 0.004);
    k.use('steel', 0xa8a294);
    for (const x of [-1.04, -0.52, 0, 0.52, 1.04]) k.box(x - 0.07, 0.79, 0.288, x + 0.07, 0.8, 0.308, 0.003).box(x - 0.07, 1.5, 0.038, x + 0.07, 1.51, 0.058, 0.003);
    k.use('steel', 0xc4c6c4, { metal: 0.6, rough: 0.6 }).box(-1.32, 0.87, -0.32, 1.32, 0.905, 0.3, 0.006);
    k.use('tile', 0xcfd3cc, { rough: 0.5 }).box(-1.3, 0.905, -0.315, 1.3, 1.45, -0.3, 0);
    // A sink with its tap, a stove with a pot, and what is always left out.
    k.use('steel', 0x55585a, { metal: 0.7, rough: 0.5 }).box(-0.95, 0.906, -0.18, -0.4, 0.909, 0.2, 0);
    k.use('steel', 0xd0d2d2, { metal: 0.8, rough: 0.3 }).tube([[-0.68, 0.9, -0.22], [-0.68, 1.16, -0.22], [-0.68, 1.16, -0.05], [-0.68, 1.1, -0.04]], 0.012, 8, 0.05);
    k.use('enamel', 0x17181a, { rough: 0.3 }).box(0.3, 0.905, -0.24, 0.86, 0.925, 0.2, 0.004);
    k.use('steel', 0x0f1011);
    for (const x of [0.44, 0.72]) k.spin([[0.085, 0], [0.095, 0.01], [0.06, 0.012], [0.055, 0.004]], x, 0.925, -0.02, 18);
    k.use('enamel', 0xb5432e, { rough: 0.35 }).spin([[0.001, 0.01], [0.1, 0.01], [0.115, 0.03], [0.115, 0.13], [0.12, 0.135], [0.1, 0.15], [0.02, 0.17], [0.018, 0.19], [0.001, 0.195]], 0.44, 0.93, -0.02, 22);
    k.use('wood', 0xb08a5e).box(-0.25, 0.905, -0.28, 0.08, 1.14, -0.26, 0.004);
    k.use('polymer', 0xd9c46a).spin([[0.001, 0], [0.035, 0], [0.035, 0.16], [0.014, 0.19], [0.014, 0.22], [0.001, 0.22]], 1.05, 0.905, -0.1, 12);
    k.use('polymer', 0x3a6a4a).spin([[0.001, 0], [0.03, 0], [0.03, 0.18], [0.012, 0.22], [0.012, 0.25], [0.001, 0.25]], 1.15, 0.905, -0.15, 12);
    k.use('film', 0xfff0d2, { glow: 2.4 }).box(-1.1, 1.435, -0.1, 1.1, 1.449, -0.06, 0);
  },
  cushion: (k) => {
    k.use('cloth', PAINT);
    pillow(k, 0, 0.05, 0, 0.55, 0.13, 0.55);
  },
  rug: (k) => {
    k.use('cloth', PAINT).box(-0.5, 0, -0.5, 0.5, 0.008, 0.5, 0).use('cloth', 0xb9ab8c).box(-0.46, 0.008, -0.46, 0.46, 0.0095, 0.46, 0).use('cloth', PAINT).box(-0.43, 0.0095, -0.43, 0.43, 0.011, 0.43, 0);
  },
  tablelamp: (k) => {
    k.use('enamel', 0x4a5a60, { rough: 0.4 }).spin([[0.001, 0], [0.07, 0], [0.072, 0.012], [0.03, 0.03], [0.05, 0.1], [0.045, 0.16], [0.012, 0.2], [0.01, 0.24]], 0, 0, 0, 18);
    k.use('cloth', 0xffe2b0, { glow: 2.2 }).spin([[0.14, 0.2], [0.1, 0.38]], 0, 0, 0, 24).spin([[0.099, 0.38], [0.139, 0.2]], 0, 0, 0, 24);
  },
  ceilinglamp: (k) => {
    k.use('enamel', 0xcac4b6).spin([[0.001, -0.02], [0.2, -0.02], [0.22, 0], [0.001, 0]], 0, 0, 0, 28);
    k.use('film', 0xfff6e6, { glow: 5 }).spin([[0.001, -0.12], [0.1, -0.115], [0.18, -0.09], [0.215, -0.05], [0.215, -0.02]], 0, 0, 0, 28);
  },
  lampshade: (k) => {
    k.use('steel', 0x1c1c1e).tube([[0, 0.32, 0], [0, 1.2, 0]], 0.004, 5);
    k.use('enamel', 0x2a2c30, { rough: 0.5 }).spin([[0.22, 0], [0.2, 0.08], [0.1, 0.26], [0.02, 0.32]], 0, 0, 0, 28);
    k.use('film', 0xfff0d8, { glow: 6 }).spin([[0.001, 0.015], [0.19, 0.02], [0.19, 0.03]], 0, 0, 0, 24);
  },
  tube: (k) => {
    k.use('enamel', 0xc8cac8).box(-0.68, 0.02, -0.05, 0.68, 0.06, 0.05, 0.004);
    k.use('film', PAINT, { glow: 9 }).tube([[-0.62, 0, -0.022], [0.62, 0, -0.022]], 0.013, 8).tube([[-0.62, 0, 0.022], [0.62, 0, 0.022]], 0.013, 8);
    k.use('steel', 0x55585a);
    for (const x of [-0.5, 0.5]) k.tube([[x, 0.06, 0], [x, 0.36, 0]], 0.003, 4);
  },
  duct: (k) => {
    k.use('zinc', PAINT).tube([[0, 0, -0.5], [0, 0, 0.5]], 0.13, 16);
    k.use('steel', 0x6a6c6e);
    for (const z of [-0.4, -0.2, 0, 0.2, 0.4]) k.tube([[0, 0, z - 0.0015], [0, 0, z + 0.0015]], 0.142, 16);
    k.use('enamel', 0x7a2f26).tube([[0.24, 0.03, -0.5], [0.24, 0.03, 0.5]], 0.028, 8);
  },
  cabletray: (k) => {
    k.use('steel', 0x8a8d90).box(-0.5, 0, -0.2, 0.5, 0.06, -0.19, 0).box(-0.5, 0, 0.19, 0.5, 0.06, 0.2, 0);
    for (let x = -0.49; x < 0.5; x += 0.035) k.box(x, 0, -0.19, x + 0.004, 0.006, 0.19, 0);
    for (const [z, t] of [[-0.12, 0x2f4f8f], [-0.06, 0x22242a], [0, 0xa8452f], [0.05, 0x22242a], [0.1, 0xb59a3a]] as const) k.use('polymer', t).tube([[-0.5, 0.03, z], [-0.2, 0.035, z + 0.02], [0.15, 0.03, z - 0.02], [0.5, 0.03, z]], 0.016, 6);
  },
  screenwall: (k) => {
    k.use('steel', 0x9a9c9c).box(-0.84, 0, -0.012, 0.84, 0.44, 0.012, 0.004).use('cloth', PAINT).box(-0.82, 0.02, -0.02, 0.82, 0.42, 0.02, 0.006);
    // Notes on both sides.
    for (const [x, y, t] of [[-0.5, 0.24, 0xe8d27a], [-0.38, 0.27, 0xe89a9a], [0.3, 0.2, 0xe8e4d8], [0.52, 0.25, 0x9ac4d8]] as const) k.use('film', t).box(x, y, -0.0225, x + 0.09, y + 0.1, 0.0225, 0);
  },
  bigscreen: (k) => {
    k.use('polymer', 0x0c0d0f, { rough: 0.4 }).box(-0.72, -0.42, -0.02, 0.72, 0.42, 0.02, 0.008);
    k.use('film', 0x3f7fb0, { glow: 0.55 }).box(-0.7, -0.4, 0.02, 0.7, 0.4, 0.0215, 0);
    k.use('film', 0xe8f2ff, { glow: 0.8 }).box(-0.6, 0.2, 0.0215, 0.1, 0.28, 0.022, 0);
    [0.3, 0.52, 0.38, 0.66, 0.5, 0.8, 0.72].forEach((h, i) => k.use('film', i === 5 ? 0xffb05a : 0x7fd0ff, { glow: 0.8 }).box(-0.58 + i * 0.1, -0.3, 0.0215, -0.51 + i * 0.1, -0.3 + h * 0.5, 0.022, 0));
    for (let i = 0; i < 6; i++) k.use('film', 0xbcd6ea, { glow: 0.5 }).box(0.22, 0.12 - i * 0.075, 0.0215, 0.62 - (i % 3) * 0.09, 0.145 - i * 0.075, 0.022, 0);
  },
  board: (k) => {
    k.use('steel', 0xb8babb).box(-0.6, -0.45, 0, 0.6, 0.45, 0.02, 0.004).box(-0.5, -0.5, 0, 0.5, -0.47, 0.07, 0.003);
    k.use('enamel', 0xf0f0ea, { rough: 0.3 }).box(-0.58, -0.43, 0.02, 0.58, 0.43, 0.022, 0);
    for (const [pts, t] of [[[[-0.5, 0.3], [-0.2, 0.34], [-0.1, 0.25]], 0x2a4a9a], [[[-0.48, 0.1], [-0.3, 0], [-0.1, 0.12], [0.1, -0.1]], 0xa83a2a], [[[0.2, 0.3], [0.48, 0.3], [0.48, 0.05], [0.2, 0.05], [0.2, 0.3]], 0x1c1c20], [[[-0.45, -0.2], [0, -0.22]], 0x1c1c20], [[[-0.45, -0.28], [-0.1, -0.29]], 0x1c1c20]] as const) k.use('polymer', t).tube(pts.map(([x, y]): P3 => [x, y, 0.0225]), 0.004, 4);
  },
  papers: (k) => {
    for (const [x, z, a, n] of [[0, 0, 4, 9], [0.28, 0.06, -12, 3], [-0.26, 0.1, 22, 1]] as const) k.use('film', 0xe9e5da).put(x, 0, z, a, () => k.box(-0.105, 0, -0.148, 0.105, 0.002 * n, 0.148, 0));
    k.use('enamel', 0x2f5a6a, { rough: 0.3 }).spin([[0.001, 0.002], [0.032, 0.002], [0.038, 0.09], [0.034, 0.09], [0.03, 0.01]], 0.16, 0, -0.16, 16);
  },
  door: (k) => {
    k.use('enamel', 0x6a6a66).box(-0.5, 0, 0, -0.43, 2.14, 0.07, 0.004).box(0.43, 0, 0, 0.5, 2.14, 0.07, 0.004).box(-0.5, 2.07, 0, 0.5, 2.14, 0.07, 0.004);
    k.use('wood', PAINT).box(-0.43, 0.01, 0, 0.43, 2.07, 0.035, 0.002);
    k.use('steel', 0xb8b4a8, { metal: 0.6 }).tube([[0.34, 1.02, 0.035], [0.34, 1.02, 0.08], [0.22, 1.02, 0.08]], 0.009, 8, 0.01);
  },
  blind: (k) => {
    k.use('enamel', 0xcfccc2, { rough: 0.7 });
    for (let i = 0; i < 10; i++) k.put(0, -0.025 - i * 0.05, 0, 0, () => k.box(-0.5, -0.0008, -0.022, 0.5, 0.0008, 0.022, 0), 32);
    k.use('cloth', 0xb0aca0);
    for (const x of [-0.36, 0.36]) k.box(x - 0.003, -0.5, 0.019, x + 0.003, 0, 0.021, 0);
  },
  curtain: (k) => {
    // A meter of cloth gathered into folds, one meter high.
    k.use('film', PAINT).sheet(56, 10, (s, t): P3 => {
      const a = s * Math.PI * 2 * 5.5;
      const loose = 0.45 + 0.55 * (1 - t) + 0.12 * Math.sin(s * 7);
      return [(s - 0.5) + Math.cos(a) * 0.01 * loose, t, Math.sin(a + Math.sin(s * 11 + (1 - t) * 1.2) * 0.7) * 0.045 * loose + Math.sin(a * 0.5) * 0.012];
    }, true);
  },
  rod: (k) => k.use('steel', PAINT, { metal: 0.4 }).tube([[-0.5, 0, 0], [0.5, 0, 0]], 0.011, 8),
};

const made = new Map<string, ReturnType<Kit['geometry']>>();
export function pieceOf(what: string): ReturnType<Kit['geometry']> {
  let g = made.get(what);
  if (!g) {
    const k = new Kit();
    KIT_PIECES[what](k);
    made.set(what, (g = k.geometry()));
  }
  return g;
}
