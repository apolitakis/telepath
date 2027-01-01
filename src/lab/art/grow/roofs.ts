import type { Thing } from '../../../content/mile/tower.ts';
import { dice, type Kit } from './kit.ts';

/**
 * What stands on roofs: the house over the stairs, coolers, tanks, ducts, aerials, landing rings and beds. Each fills the box that
 * src/content/mile/tower.ts gave it, since somebody may be standing on it. Without `fine` only the outline is left, for a roof across the street.
 */
export function roofThing(kit: Kit, t: Thing, fine: boolean): void {
  const side = t.turn % 180 !== 0;
  const [w, d] = side ? [(t.z1 - t.z0) / 2, (t.x1 - t.x0) / 2] : [(t.x1 - t.x0) / 2, (t.z1 - t.z0) / 2];
  const rnd = dice(t.seed);
  kit.put((t.x0 + t.x1) / 2, t.y, (t.z0 + t.z1) / 2, t.turn, () => DRAW[t.kind](kit, w, d, t.h, rnd, fine));
}

/** A box nobody sees the underside of. */
function plain(kit: Kit, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
  const quad = (p: [number, number, number][], n: [number, number, number]): void => kit.face(...p.map((q) => kit.vertex(...q, ...n)));
  quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
  quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1]);
  quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
  quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]);
  quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]);
}

type Draw = (kit: Kit, w: number, d: number, h: number, rnd: () => number, fine: boolean) => void;
const DRAW: Record<Thing['kind'], Draw> = {
  house(kit, w, d, h, rnd, fine) {
    const tint = [0x6a6862, 0x5b5f60, 0x746a5c][Math.floor(rnd() * 3)];
    const warm = rnd() < 0.6 ? 0xffd9a0 : 0xdbe8ff;
    kit.use('concrete', tint);
    if (!fine) {
      plain(kit, -w, 0, -d, w, h, d);
      kit.use('polymer', warm, { glow: 5 });
      plain(kit, -0.25, 2.35, d, 0.25, 2.45, d + 0.14);
      return;
    }
    kit.box(-w, 0, -d, w, h - 0.14, d, 0.02);
    kit.use('concrete', 0x55554f).box(-w - 0.18, h - 0.14, -d - 0.18, w + 0.18, h, d + 0.18, 0.02);
    // The door, its step and its lamp, and louvers for the lift's machine.
    const x = (rnd() - 0.5) * (w - 1);
    kit.use('worn', [0x3f5f5c, 0x6d3b2c, 0x46505c][Math.floor(rnd() * 3)]).box(x - 0.5, 0.06, d, x + 0.5, 2.12, d + 0.05, 0.01);
    kit.use('steel', 0x8a8c8e).box(x - 0.56, 0, d, x - 0.5, 2.18, d + 0.07, 0.006).box(x + 0.5, 0, d, x + 0.56, 2.18, d + 0.07, 0.006).box(x - 0.56, 2.12, d, x + 0.56, 2.18, d + 0.07, 0.006).box(x + 0.34, 0.98, d + 0.05, x + 0.42, 1.06, d + 0.12, 0.01);
    kit.use('concrete', 0x77756d).box(x - 0.8, 0, d, x + 0.8, 0.06, d + 0.9, 0.01);
    kit.use('zinc', 0x6b6e70).box(x - 0.32, 2.42, d, x + 0.32, 2.5, d + 0.2, 0.01);
    kit.use('polymer', warm, { glow: 12 }).box(x - 0.25, 2.37, d + 0.03, x + 0.25, 2.42, d + 0.17, 0.006);
    kit.use('zinc', 0x7d8183);
    const from = x > 0 ? -w + 0.35 : x + 1;
    if (w > 1.9) for (let y = 1.1; y < h - 0.7; y += 0.13) kit.box(from, y, d, Math.min(w - 0.3, from + 1.3), y + 0.05, d + 0.07, 0);
    for (const s of [-1, 1]) kit.use('rust', 0x8a5a44).tube([[s * (w - 0.12), h - 0.14, -d - 0.08], [s * (w - 0.12), 0.1, -d - 0.08], [s * (w - 0.12), 0.06, -d - 0.5]], 0.05, 6, 0.1);
    // A ladder up, for whoever mends the aerial.
    for (const s of [-0.2, 0.2]) kit.use('steel', 0x77797a).tube([[w + 0.09, 0, s], [w + 0.09, h + 0.7, s]], 0.02, 5);
    for (let y = 0.3; y < h; y += 0.3) kit.tube([[w + 0.09, y, -0.2], [w + 0.09, y, 0.2]], 0.014, 4);
  },
  unit(kit, w, d, h, rnd, fine) {
    const [skin, tint] = ([['zinc', 0x8f9294], ['enamel', 0x6d7a78], ['zinc', 0xa39f92]] as const)[Math.floor(rnd() * 3)];
    kit.use(skin, tint);
    if (!fine) return plain(kit, -w, 0, -d, w, h, d);
    const top = h - 0.34;
    kit.box(-w, 0.24, -d, w, top, d, 0.03);
    kit.use('steel', 0x4c4f51);
    for (let y = 0.46; y < top - 0.12; y += 0.16) kit.box(-w * 0.86, y, d, w * 0.86, y + 0.06, d + 0.04, 0).box(-w * 0.86, y, -d - 0.04, w * 0.86, y + 0.06, -d, 0);
    for (const s of [-1, 1]) for (const k of [-1, 1]) kit.box(s * w * 0.9 - 0.1, 0, k * d * 0.8 - 0.1, s * w * 0.9 + 0.1, 0.24, k * d * 0.8 + 0.1, 0);
    const many = w > 1.2 ? 2 : 1;
    const r = Math.min(d * 0.82, (w / many) * 0.85);
    for (let i = 0; i < many; i++) {
      const x = many === 1 ? 0 : (i - 0.5) * w;
      kit.use('worn', 0x55595a).spin([[r, 0], [r * 1.06, 0.3], [r, 0.34], [r * 0.94, 0.05], [0, 0.05]], x, top, 0, 18);
      for (let k = 0; k < 4; k++) kit.put(x, top + 0.2, 0, k * 90 + rnd() * 60, () => kit.box(0.05, 0, -0.09, r * 0.9, 0.03, 0.09, 0));
      kit.use('steel', 0x6d7072);
      for (let q = -0.8; q <= 0.81; q += 0.2) kit.box(x - r * Math.sqrt(1 - q * q), top + 0.31, q * r - 0.01, x + r * Math.sqrt(1 - q * q), top + 0.33, q * r + 0.01, 0);
    }
    kit.use('polymer', 0x1c1d1f).tube([[-w, 0.5, d * 0.5], [-w - 0.25, 0.45, d * 0.5], [-w - 0.25, 0.05, d * 0.5], [-w - 0.9, 0.05, d * 0.5]], 0.04, 6, 0.08);
  },
  tank(kit, w, _, h, rnd, fine) {
    const r = w - 0.12;
    const tint = rnd() < 0.5 ? 0x7d7465 : 0x6c7678;
    const sides = fine ? 24 : 9;
    kit.use('worn', tint).spin([[0, h], [r * 0.5, h - 0.25], [r, h - 0.6], [r * 1.02, h - 0.66], [r, h - 0.72], [r, 1.9], [r * 0.9, 1.8], [0, 1.8]], 0, 0, 0, sides);
    const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    if (!fine) {
      for (const [a, b] of legs) plain(kit, a * r * 0.62 - 0.09, 0, b * r * 0.62 - 0.09, a * r * 0.62 + 0.09, 1.9, b * r * 0.62 + 0.09);
      return;
    }
    kit.use('rust');
    for (const y of [2.3, 2.9, 3.5]) kit.spin([[r, y], [r + 0.05, y + 0.03], [r + 0.05, y + 0.09], [r, y + 0.12]], 0, 0, 0, sides);
    for (const [a, b] of legs) kit.tube([[a * r * 0.66, 0, b * r * 0.66], [a * r * 0.6, 1.9, b * r * 0.6]], 0.08, 6, 0, false).tube([[a * r * 0.65, 0.1, b * r * 0.65], [-b * r * 0.6, 1.8, a * r * 0.6]], 0.025, 4, 0, false).box(a * r * 0.66 - 0.18, 0, b * r * 0.66 - 0.18, a * r * 0.66 + 0.18, 0.08, b * r * 0.66 + 0.18, 0);
    kit.use('zinc', 0x86898b).tube([[0, 1.8, 0], [0, 0.4, 0], [0, 0.25, r + 0.4]], 0.07, 8, 0.2);
    for (const s of [-0.18, 0.18]) kit.use('steel', 0x77797a).tube([[s, 0, r + 0.1], [s, h - 0.5, r + 0.1]], 0.018, 5);
    for (let y = 0.3; y < h - 0.6; y += 0.32) kit.tube([[-0.18, y, r + 0.1], [0.18, y, r + 0.1]], 0.013, 4);
  },
  duct(kit, w, d, h, _, fine) {
    kit.use('zinc', 0x9a9d9f);
    if (!fine) return plain(kit, -w, 0.45, -d, w, h, d);
    kit.box(-w, 0.45, -d, w, h, d, 0.03).box(w - 1, 0, -d + 0.02, w - 0.02, 0.5, d - 0.02, 0.02);
    for (let x = -w + 0.5; x < w; x += 0.9) kit.box(x - 0.03, 0.41, -d - 0.04, x + 0.03, h + 0.04, d + 0.04, 0);
    kit.use('steel', 0x55585a);
    for (let x = -w + 0.3; x < w - 1.2; x += 2.1) for (const s of [-1, 1]) kit.box(x - 0.04, 0, s * d * 0.9 - 0.04, x + 0.04, 0.46, s * d * 0.9 + 0.04, 0);
    for (const k of [0.12, 0.24, 0.34]) kit.use(k > 0.2 ? 'worn' : 'rust', 0x777a7a).tube([[-w, k, d + k], [w, k, d + k]], 0.045, 6);
  },
  pole(kit, _, __, h, rnd, fine) {
    kit.use('zinc', 0x8b8e90);
    if (!fine) return plain(kit, -0.05, 0, -0.05, 0.05, h, 0.05);
    kit.tube([[0, 0, 0], [0, h, 0]], 0.05, 7).box(-0.2, 0, -0.2, 0.2, 0.05, 0.2, 0.01);
    const what = rnd();
    if (what < 0.45) for (let q = 0; q < 3; q++) kit.put(0, h - 1.7, 0, q * 120 + rnd() * 60, () => kit.use('enamel', 0xb9b9b2).box(-0.14, 0, 0.16, 0.14, 1.5, 0.28, 0.02).use('steel', 0x6b6d6f).box(-0.03, 0.7, 0, 0.03, 0.8, 0.17, 0));
    else if (what < 0.75) kit.put(0, h * 0.5, 0, rnd() * 360, () => kit.use('enamel', 0xc4c2b8).put(0, 0, 0.3, 0, () => kit.spin([[0, 0], [0.45, 0.07], [0.8, 0.25], [0.82, 0.25], [0.45, 0.03], [0, -0.03]], 0, 0, 0, 20), 70));
    else {
      kit.use('steel', 0x8c8f91).tube([[0, h - 0.2, -0.9], [0, h - 0.2, 0.9]], 0.014, 4);
      for (let k = -4; k <= 4; k++) kit.tube([[-0.45 + Math.abs(k) * 0.05, h - 0.2, k * 0.2], [0.45 - Math.abs(k) * 0.05, h - 0.2, k * 0.2]], 0.008, 4);
    }
  },
  mast(kit, _, __, h, ___, fine) {
    kit.use('worn', 0x7a3a30);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.tube([[a * 1.1, 0, b * 1.1], [0, h, 0]], fine ? 0.1 : 0.14, fine ? 6 : 3, 0, false);
    for (let y = 1.8, k = 0; y < h - 2.5; y += 2.2, k++) {
      const r = 1.1 * (1 - y / h);
      const q = 1.1 * (1 - (y + 2.2) / h);
      if (k % 2) kit.use('worn', 0xb0aba0); else kit.use('worn', 0x7a3a30);
      if (fine) for (const [a, b, c, e] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) kit.tube([[a * r, y, b * r], [c * r, y, e * r]], 0.045, 4, 0, false).tube([[a * r, y, b * r], [c * q, y + 2.2, e * q]], 0.03, 4, 0, false);
      else plain(kit, -r, y, -r, r, y + 0.12, r);
    }
    if (fine) for (const y of [0.45, 0.62]) kit.put(0, h * y, 0, y * 700, () => kit.use('enamel', 0xc4c2b8).put(0, 0, 0.75, 0, () => kit.spin([[0, 0], [0.5, 0.09], [0.9, 0.3], [0.92, 0.3], [0.5, 0.04], [0, -0.03]], 0, 0, 0, 20), 84));
    // A pen with negative dirt blinks.
    kit.use('polymer', 0xff2b1c, { glow: 30, dirt: -1 }).box(-0.2, h, -0.2, 0.2, h + 0.4, 0.2, 0);
    kit.pen.dirt = 0.6;
  },
  pad(kit, w, d, h, rnd, fine) {
    const hue = [0x35d0ff, 0xffb21a, 0x3dff9a, 0xff5a3c][Math.floor(rnd() * 4)];
    kit.use('concrete', 0x4a4b4b);
    if (fine) kit.box(-w, 0, -d, w, 0.3, d, 0.02).use('concrete', 0x3c3e40).box(-w + 0.5, 0.3, -d + 0.5, w - 0.5, h, d - 0.5, 0.02);
    else plain(kit, -w, 0, -d, w, h, d);
    const r = w * 0.78;
    const ring = (q: number, y: number, n: number): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * q, y, Math.sin((i / n) * Math.PI * 2) * q]);
    kit.use('polymer', hue, { glow: 6 }).tube(ring(r, h + 0.01, fine ? 48 : 20), 0.05, 4, 0, false);
    kit.use('polymer', 0xd8d4c4, { glow: 0.6 });
    for (const x of [-1, 1]) kit.box(x * r * 0.32 - 0.16, h, -r * 0.5, x * r * 0.32 + 0.16, h + 0.012, r * 0.5, 0);
    kit.box(-r * 0.32, h, -0.16, r * 0.32, h + 0.012, 0.16, 0);
    if (!fine) return;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const m = Math.min(1 / Math.max(Math.abs(Math.cos(a)), 1e-3), 1 / Math.max(Math.abs(Math.sin(a)), 1e-3));
      const [x, z] = [Math.cos(a) * m * (w - 0.25), Math.sin(a) * m * (d - 0.25)];
      kit.use('steel', 0x6d7072).spin([[0.1, 0], [0.1, 0.07], [0.06, 0.09], [0, 0.09]], x, 0.3, z, 10);
      kit.use('polymer', i % 3 ? 0xfff0d0 : hue, { glow: 14 }).spin([[0.055, 0], [0.045, 0.05], [0, 0.06]], x, 0.39, z, 8);
    }
  },
  bed(kit, w, d, h, rnd, fine) {
    kit.use(rnd() < 0.5 ? 'concrete' : 'wood', 0x6f6a5f);
    if (!fine) {
      plain(kit, -w, 0, -d, w, h, d);
      kit.use('cloth', 0x24301c);
      return plain(kit, -w + 0.15, h, -d + 0.15, w - 0.15, h + 0.55, d - 0.15);
    }
    for (const s of [-1, 1]) kit.box(-w, 0, s * d - 0.07 * s - 0.07, w, h, s * d - 0.07 * s + 0.07, 0.012).box(s * w - 0.07 * s - 0.07, 0, -d + 0.14, s * w - 0.07 * s + 0.07, h, d - 0.14, 0.012);
    kit.use('cloth', 0x1a1410).box(-w + 0.1, 0.05, -d + 0.1, w - 0.1, h - 0.06, d - 0.1, 0);
  },
  bench(kit, w, d, h, _, fine) {
    kit.use('wood', 0x7a5c3e);
    if (!fine) return plain(kit, -w, h - 0.06, -d, w, h, d);
    for (let z = -d + 0.03; z < d - 0.06; z += 0.11) kit.box(-w, h - 0.045, z, w, h, z + 0.08, 0.008);
    kit.use('worn', 0x3c4042);
    for (const s of [-0.75, 0.75]) kit.box(s * w - 0.03, 0, -d + 0.05, s * w + 0.03, h - 0.045, -d + 0.1, 0.005).box(s * w - 0.03, 0, d - 0.1, s * w + 0.03, h - 0.045, d - 0.05, 0.005).box(s * w - 0.03, h - 0.09, -d + 0.05, s * w + 0.03, h - 0.045, d - 0.05, 0.005);
  },
  panel(kit, w, d, h, _, fine) {
    kit.put(0, h * 0.55, 0, 0, () => {
      kit.use('steel', 0x8d9092).box(-w, -0.03, -d, w, 0.02, d, fine ? 0.006 : 0);
      kit.use('enamel', 0x0c1424, { rough: 0.15 });
      for (let i = 0; i < 3; i++) kit.box(-w + 0.04 + (i * w * 2) / 3, 0.02, -d + 0.04, -w - 0.04 + ((i + 1) * w * 2) / 3, 0.03, d - 0.04, 0);
      if (fine) { kit.use('steel', 0x55606a); for (let x = -w + 0.2; x < w; x += 0.36) kit.box(x - 0.004, 0.03, -d + 0.05, x + 0.004, 0.034, d - 0.05, 0); }
    }, 24);
    if (!fine) return;
    kit.use('steel', 0x77797a);
    for (const s of [-0.8, 0.8]) kit.tube([[s * w, 0, d * 0.7], [s * w, h * 0.3, d * 0.7]], 0.03, 5).tube([[s * w, 0, -d * 0.7], [s * w, h * 0.82, -d * 0.7]], 0.03, 5);
  },
  crane(kit, w, d, h) { kit.use('worn', 0x9a8f7a).box(-w, 0, -d, w, h, d, 0); },
};
