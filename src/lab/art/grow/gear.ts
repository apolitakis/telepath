import { Mesh, type Material } from 'three';
import { Kit } from './kit.ts';
import { JOINTS } from './people.ts';
import type { Person } from './rig.ts';
import { printed, strokesOf } from './script.ts';

type P3 = [number, number, number];

/** What a guard wears that was made in a factory, not by a tailor: sharp edges, screws and print. Drawn in the body's own meters. */
const GEAR: Record<string, (kit: Kit) => void> = {
  chest: (kit) => {
    kit.pen.dirt = 0.25;
    const screw = (x: number, y: number, z: number, r = 0.0048): void => {
      kit.use('steel', 0xffffff, { rough: 0.8 }).put(x, y, z, 0, () => kit.spin([[r, 0], [r, 0.0012], [r * 0.8, 0.0024], [r * 0.45, 0.0024], [r * 0.4, 0.0008], [0, 0.0008]], 0, 0, 0, 12), 90);
    };
    // The plate leans back a little, and so does everything on it.
    kit.put(0, 1.33, 0.142, 0, () => {
      const f = 0.0235;
      kit.use('polymer', 0x5a6166).box(-0.088, -0.118, f - 0.004, 0.088, 0.02, f + 0.0075, 0.0035);
      kit.use('polymer', 0x33383c).box(-0.078, -0.036, f + 0.004, 0.078, 0.011, f + 0.0095, 0.0018);
      // Webbing, sewn down every four centimeters.
      kit.use('cloth', 0x24272a);
      for (const y of [-0.052, -0.074, -0.096]) {
        kit.box(-0.082, y - 0.0085, f + 0.006, 0.082, y + 0.0085, f + 0.0098, 0.0012);
        for (let k = -2; k <= 2; k++) kit.box(k * 0.038 - 0.0022, y - 0.0085, f + 0.008, k * 0.038 + 0.0022, y + 0.0085, f + 0.0112, 0.0008);
      }
      // A number in the city's script, printed on the dark strip, and a lamp that says the suit is awake.
      kit.use('film', 0xe8e4d4, { rough: 1.5, dirt: 0.5 });
      for (let i = 0; i < 3; i++) for (const s of strokesOf(printed(812 + i))) for (let k = 1; k < s.length; k++) {
        const [a, b] = [s[k - 1], s[k]].map(([x, y]): P3 => [-0.066 + i * 0.034 + x * 0.025, -0.0255 + y * 0.026, f + 0.0099]);
        const w = 0.0017;
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const l = Math.hypot(dx, dy) || 1;
        const [ox, oy] = [(-dy / l) * w, (dx / l) * w];
        kit.face(...([[a, -1], [b, -1], [b, 1], [a, 1]] as const).map(([q, e]) => kit.vertex(q[0] + ox * e, q[1] + oy * e, q[2], 0, 0, 1)));
      }
      kit.use('polymer', 0xffb14a, { glow: 9 }).box(0.046, -0.02, f + 0.008, 0.071, -0.0165, f + 0.0108, 0.0008);
      kit.use('polymer', 0xffb14a, { glow: 1.2 }).box(0.046, -0.0115, f + 0.008, 0.062, -0.0085, f + 0.0104, 0.0006);
      for (const x of [-0.112, 0.112]) for (const y of [-0.105, 0.085]) screw(x, y, f);
    }, -5.7);
    // The radio in its clip on one side, with a stub of an antenna and a curled cord to the helmet.
    kit.put(0.107, 1.335, 0.176, -8, () => {
      kit.use('polymer', 0x1d2022, { dirt: 0.1 }).box(-0.021, -0.05, -0.012, 0.021, 0.042, 0.016, 0.004).box(-0.017, 0.042, -0.008, 0.017, 0.049, 0.012, 0.002);
      kit.use('leather', 0x0e0e10).tube([[-0.011, 0.045, 0.002], [-0.011, 0.1, -0.002]], (t) => 0.0058 - t * 0.0015, 10);
      kit.use('steel', 0xffffff).put(0.008, 0.05, 0.002, 0, () => kit.spin([[0.006, 0], [0.006, 0.008], [0.005, 0.009], [0, 0.009]], 0, 0, 0, 14));
      kit.use('polymer', 0x3a4044);
      for (let k = 0; k < 6; k++) kit.box(-0.014, -0.038 + k * 0.0055, 0.0145, 0.014, -0.0355 + k * 0.0055, 0.0172, 0.0008);
      kit.use('polymer', 0x7dffb0, { glow: 5 }).box(0.009, 0.026, 0.0155, 0.0125, 0.0295, 0.0168, 0.0005);
      kit.use('polymer', 0x9fc4b8, { glow: 0.35, rough: 0.4 }).box(-0.015, 0.012, 0.0155, 0.005, 0.03, 0.0165, 0.0005);
    });
    // Buckles where the straps meet the plate.
    for (const s of [-1, 1]) kit.put(s * 0.095, 1.462, 0.128, 0, () => {
      kit.use('polymer', 0x15171a, { dirt: 0.1 }).box(-0.021, -0.016, -0.004, 0.021, 0.016, 0.006, 0.003);
      kit.use('steel').box(-0.012, -0.01, 0.005, 0.012, -0.004, 0.0085, 0.001).box(-0.012, 0.004, 0.005, 0.012, 0.01, 0.0085, 0.001);
    }, -24);
  },
  head: (kit) => {
    kit.pen.dirt = 0.15;
    // A crest over the crown, screwed down, and the visor's hinges.
    const crest = (s: number, t: number, lift: number): P3 => {
      const a = (-14 + t * 128) * (Math.PI / 180);
      return [(s - 0.5) * 0.034, 1.735 + Math.cos(a) * (0.1435 + lift), -0.005 - Math.sin(a) * (0.1425 + lift)];
    };
    kit.use('polymer', 0x2a2e31).sheet(4, 40, (s, t) => crest(1 - s, t, Math.abs(s - 0.5) < 0.4 ? 0.0055 : 0.0005));
    for (const s of [-1, 1]) kit.put(s * 0.118, 1.735, 0.028, s * 90, () => {
      kit.use('steel', 0xffffff, { rough: 0.9 }).put(0, 0, 0, 0, () => kit.spin([[0.0135, -0.01], [0.0135, 0.004], [0.0115, 0.006], [0.006, 0.006], [0.005, 0.0035], [0, 0.0035]], 0, 0, 0, 24), 90);
    });
    // Two filter cans, ribbed, with a grille in front.
    for (const s of [-1, 1]) kit.put(s * 0.05, 1.632, 0.098, s * 53.3, () => {
      kit.use('polymer', 0x34383a, { dirt: 0.1 });
      const ribs: [number, number][] = [];
      for (let k = 0; k < 5; k++) ribs.push([0.0315, 0.012 + k * 0.0075], [0.0332, 0.0135 + k * 0.0075], [0.0332, 0.0165 + k * 0.0075], [0.0315, 0.018 + k * 0.0075]);
      kit.spin([[0.021, -0.02], [0.021, 0.008], [0.0305, 0.01], ...ribs, [0.0315, 0.052], [0.0295, 0.055], [0.0268, 0.055], [0.0262, 0.0515], [0, 0.0515]], 0, 0, 0, 40);
      kit.use('polymer', 0x1c1f21, { dirt: 0 });
      for (const r of [0.0215, 0.015, 0.0085]) kit.spin([[r + 0.0021, 0.051], [r + 0.0021, 0.0538], [r - 0.0021, 0.0538], [r - 0.0021, 0.051]], 0, 0, 0, 36);
      for (let k = 0; k < 3; k++) kit.put(0, 0.0532, 0, k * 60, () => kit.box(-0.0262, -0.001, -0.0014, 0.0262, 0.0012, 0.0014, 0.0004));
      kit.use('enamel', 0xc9a22a, { dirt: 0.1 }).spin([[0.0065, 0.0535], [0.0065, 0.0552], [0.005, 0.0558], [0, 0.0558]], 0, 0, 0, 18);
    }, 104.6);
    // The hose from the left filter to the pack on the back.
    kit.use('leather', 0x141416, { dirt: 0.1 });
    const line: P3[] = [[-0.088, 1.618, 0.105], [-0.124, 1.6, 0.082], [-0.142, 1.575, 0.02], [-0.128, 1.56, -0.06], [-0.09, 1.55, -0.12]];
    kit.tube(line, 0.0115, 12, 0.04);
    for (let i = 1; i < line.length; i++) for (let k = 0; k < 9; k++) {
      const at = (t: number): P3 => [0, 1, 2].map((a) => line[i - 1][a] + (line[i][a] - line[i - 1][a]) * t) as P3;
      kit.tube([at((k + 0.2) / 9), at((k + 0.65) / 9)], 0.0138, 12);
    }
  },
};
for (const [side, s] of [['left', 1], ['right', -1]] as const) GEAR[`${side}Arm`] = (kit) => {
  // Rank on the shoulder: three bars that throw light back.
  kit.pen.dirt = 0.3;
  for (let i = 0; i < 3; i++) {
    const y = 1.43 + i * 0.013;
    kit.use('film', s > 0 ? 0xe9e4cf : 0xd8482e, { rough: 0.9 }).sheet(10, 1, (a, b): P3 => {
      const t = ((s > 0 ? 28 : -62) + a * 34) * (Math.PI / 180);
      const k = Math.sqrt(1 - ((y + b * 0.007 - 1.44) / 0.105) ** 2);
      return [s * 0.215 + Math.sin(t) * 0.1006 * k, y + b * 0.007, -0.02 + Math.cos(t) * 0.1108 * k];
    });
  }
};

// The passer-by's shield shows two short lines and a mark that means "not now".
GEAR.shield = (kit) => {
  kit.use('polymer', 0x8fd8ff, { glow: 7, dirt: 0 });
  const on = (x: number, y: number): P3 => [x, y, -0.002 + 0.1092 * Math.sqrt(Math.max(0, 1 - (x / 0.084) ** 2 - ((y - 1.7) / 0.125) ** 2))];
  const line = (x0: number, y0: number, x1: number, y1: number): void => void kit.tube(Array.from({ length: 9 }, (_, i) => on(x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8)), 0.0011, 6);
  for (const s of [-1, 1]) line(s * 0.017, 1.722, s * 0.043, 1.722);
  for (const s of strokesOf(printed(77))) for (let k = 1; k < s.length; k++) line(-0.009 + s[k - 1][0] * 0.018, 1.655 + s[k - 1][1] * 0.018, -0.009 + s[k][0] * 0.018, 1.655 + s[k][1] * 0.018);
};

/** Hangs the gear on the bones it belongs to. */
export function equip(person: Person, look: Material, pieces: readonly [bone: string, gear?: string][]): void {
  for (const [name, gear = name] of pieces) {
    const kit = new Kit();
    GEAR[gear](kit);
    const { at } = JOINTS[name];
    const mesh = new Mesh(kit.geometry().translate(-at[0], -at[1], -at[2]), look);
    mesh.frustumCulled = false;
    person.bones[name].add(mesh);
  }
}
