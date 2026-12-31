import type { BufferGeometry } from 'three';
import { ball, block, both, carve, cast, clamp, cloud, ease, limb, melt, mix, type Field, type Part } from './sculpt.ts';

type P3 = [number, number, number];

/** Where a grown body bends, standing with its arms down. Meters, looking toward +z, its left on +x. */
export const JOINTS: Record<string, { at: P3; parent?: string; end: P3 }> = {
  hips: { at: [0, 0.98, 0], end: [0, 1.1, 0] },
  spine: { at: [0, 1.1, 0], parent: 'hips', end: [0, 1.28, -0.01] },
  chest: { at: [0, 1.28, -0.01], parent: 'spine', end: [0, 1.48, -0.02] },
  neck: { at: [0, 1.5, -0.02], parent: 'chest', end: [0, 1.6, 0] },
  head: { at: [0, 1.6, 0], parent: 'neck', end: [0, 1.8, 0.01] },
};
for (const [side, s] of [['left', 1], ['right', -1]] as const) {
  Object.assign(JOINTS, {
    [`${side}Arm`]: { at: [s * 0.19, 1.46, -0.02], parent: 'chest', end: [s * 0.265, 1.19, -0.03] },
    [`${side}Fore`]: { at: [s * 0.265, 1.19, -0.03], parent: `${side}Arm`, end: [s * 0.29, 0.94, 0.05] },
    [`${side}Hand`]: { at: [s * 0.29, 0.94, 0.05], parent: `${side}Fore`, end: [s * 0.295, 0.8, 0.08] },
    [`${side}Leg`]: { at: [s * 0.095, 0.95, 0], parent: 'hips', end: [s * 0.115, 0.5, 0.01] },
    [`${side}Shin`]: { at: [s * 0.115, 0.5, 0.01], parent: `${side}Leg`, end: [s * 0.13, 0.09, -0.03] },
    [`${side}Foot`]: { at: [s * 0.13, 0.09, -0.03], parent: `${side}Shin`, end: [s * 0.15, 0.03, 0.14] },
  });
}

const ring = (y: number, z: number, rx: number, rz: number, thick: number, high: number): Field => (x, py, pz) => {
  const a = Math.hypot(x / rx, (pz - z) / rz);
  return Math.hypot(Math.max(Math.abs(a - 1) * Math.min(rx, rz) - thick, 0), Math.max(Math.abs(py - y) - high, 0)) - 0.004;
};

/** A long coat of heavy cloth: shoulders, a belt that gathers it, a skirt open in front that hangs in folds. */
function coat(hem: number, wide: number, seed: number): Field {
  const arm = both(limb([0.185, 1.455, -0.02], [0.268, 1.19, -0.035], 0.078, 0.07));
  const fore = both(limb([0.268, 1.19, -0.035], [0.292, 0.95, 0.045], 0.069, 0.058));
  return (x, y, z) => {
    // Cloth creases across where it's pushed together, and hangs in long folds where it's free.
    const a = Math.atan2(x, z + 0.02);
    const down = clamp((1.12 - y) / 0.6, 0, 1);
    const slack = cloud(x * 9 + seed, y * 13, z * 9) * 0.006 + cloud(x * 23, y * 31 + seed, z * 23) * 0.0022;
    const top = clamp((y - 1.12) / 0.4, 0, 1);
    const rx = mix(mix(0.168, 0.205, ease(0, 0.6, top)), 0.105, ease(0.72, 1, top)) + down * wide;
    const rz = mix(mix(0.125, 0.145, ease(0, 0.6, top)), 0.085, ease(0.7, 1, top)) + down * wide * 0.85;
    const fold = down * (0.013 * Math.sin(a * 9 + 2 * cloud(a * 2, y * 2.5, seed)) + 0.008 * Math.sin(a * 17 + seed + 3 * cloud(a * 3, y * 2, 4)));
    const k0 = Math.hypot(x / (rx + fold), (z + 0.012) / (rz + fold));
    let d = (k0 - 1) * Math.min(rx, rz) * 0.92;
    d = Math.max(d, y - 1.535);
    d = melt(d, limbShoulder(Math.abs(x), y, z), 0.05);
    const gather = 0.007 * Math.exp(-(((y - 1.12) / 0.05) ** 2)) * Math.sin(a * 31 + seed);
    d += gather;
    // Sleeves: rings of folds in the bend of the elbow and above the cuff.
    const wander = cloud(x * 11 + seed, y * 15, z * 13);
    const bend = 0.0085 * (1 - Math.abs(Math.sin((y + 0.35 * z * Math.sign(x) + 0.055 * wander) * 46 + seed)) ** 0.7) * (0.45 + Math.exp(-(((y - 1.19) / 0.08) ** 2)) + 0.6 * Math.exp(-(((y - 0.99) / 0.05) ** 2))) * (0.55 + 0.6 * wander) - 0.003;
    d = melt(d, Math.min(arm(x, y, z), fore(x, y, z)) + bend, 0.022);
    d += slack;
    // Hollow below, open in front.
    const inner = (Math.hypot(x / (rx + fold - 0.012), (z + 0.012) / (rz + fold - 0.012)) - 1) * Math.min(rx, rz);
    if (y < 1.0) d = Math.max(d, -Math.max(inner, y - 0.98));
    d = Math.max(d, hem + 0.012 * Math.sin(a * 3 + seed) - y);
    const slit = Math.abs(x - 0.012 - 0.02 * down) - 0.004 - 0.07 * down * down;
    if (z > 0) d = carve(d, Math.max(slit, 0.055 * (1 - down) + 0.02 - (Math.hypot(x, z) - rz + 0.03), y - 1.08), 0.008);
    return d;
  };
}
const limbShoulder = limb([0.05, 1.5, -0.02], [0.185, 1.455, -0.02], 0.062, 0.075);

function glove(s: 1 | -1): Field {
  const x = s * 0.294;
  const fields: Field[] = [block([x, 0.885, 0.06], [0.021, 0.045, 0.043], 0.018, 0, 0.2)];
  for (let i = 0; i < 4; i++) {
    const z = 0.03 + i * 0.021;
    const [a, b, c]: P3[] = [[x, 0.85 - i * 0.002, z + 0.012], [x - s * 0.004, 0.812 + i * 0.002, z + 0.018], [x - s * 0.028, 0.792 + i * 0.002, z + 0.018]];
    fields.push(limb(a, b, 0.0125, 0.0115), limb(b, c, 0.0115, 0.0105));
  }
  const thumb = [limb([x - s * 0.008, 0.9, 0.095], [x - s * 0.018, 0.862, 0.118], 0.0145, 0.0125), limb([x - s * 0.018, 0.862, 0.118], [x - s * 0.026, 0.832, 0.116], 0.0125, 0.011)];
  const cuff = limb([x - s * 0.002, 0.955, 0.045], [x, 0.915, 0.055], 0.047, 0.037);
  return (px, y, z) => {
    let d = 1e9;
    for (const f of fields) d = melt(d, f(px, y, z), 0.008);
    for (const f of thumb) d = melt(d, f(px, y, z), 0.014);
    return melt(d, cuff(px, y, z), 0.012) + 0.0012 * Math.sin(y * 420);
  };
}

function boots(): Field {
  const shaft = both(limb([0.118, 0.42, 0.005], [0.13, 0.11, -0.03], 0.066, 0.05));
  const foot = both(limb([0.132, 0.062, -0.045], [0.155, 0.052, 0.135], 0.05, 0.043));
  return (x, y, z) => {
    let d = melt(shaft(x, y, z), foot(x, y, z), 0.05);
    d = Math.max(d, 0.022 - y);
    const sole = Math.max(foot(x, 0.05, z) - 0.008, Math.abs(y - 0.016) - 0.016);
    return Math.min(d + 0.003 * Math.sin(y * 170) * ease(0.1, 0.16, y) * ease(0.3, 0.2, y), sole);
  };
}

/** The guard: a coat over armor, and a helmet that shows you yourself. */
export function guardBody(): BufferGeometry {
  const cloak = coat(0.47, 0.085, 3);
  const legs: Field = (x, y, z) => {
    const a = both(limb([0.095, 0.95, 0], [0.118, 0.5, 0.012], 0.09, 0.068))(x, y, z);
    const b = both(limb([0.118, 0.5, 0.012], [0.128, 0.3, -0.01], 0.07, 0.07))(x, y, z);
    return melt(a, b, 0.03) + 0.006 * cloud(x * 14, y * 26, z * 14) + 0.004 * Math.sin(y * 90 + x * 20) * ease(0.6, 0.4, y);
  };
  const plate = block([0, 1.33, 0.142], [0.135, 0.13, 0.024], 0.02, 0, -0.1);
  const lower = block([0, 1.165, 0.15], [0.115, 0.03, 0.016], 0.012);
  const grooves: Field = (x, y, z) => Math.max(Math.min(Math.abs(Math.abs(x) - 0.07 - (y - 1.33) * 0.25) - 0.0035, Math.max(Math.abs(y - 1.375) - 0.0035, Math.abs(x) - 0.075)), 0.16 - z);
  const armor: Field = (x, y, z) => carve(Math.min(carve(plate(x, y, z), ball([0, 1.5, 0.15], [0.085, 0.09, 0.1])(x, y, z), 0.012), lower(x, y, z)), grooves(x, y, z), 0.004);
  const pads: Field = both((x, y, z) => {
    const outer = ball([0.215, 1.44, -0.02], [0.098, 0.105, 0.108])(x, y, z);
    const rim = Math.max(outer, 1.415 - y - (x - 0.2) * 0.2);
    const second = Math.max(ball([0.232, 1.4, -0.022], [0.09, 0.1, 0.1])(x, y, z), 1.355 - y, y - 1.408);
    return Math.min(rim, second);
  });
  const pouches: Field = (x, y, z) => {
    let d = 1e9;
    for (const [px, w] of [[-0.12, 0.034], [-0.045, 0.034], [0.03, 0.034], [0.125, 0.042]]) {
      const front = 0.168 - px * px * 2.4;
      d = Math.min(d, block([px, 1.06, front], [w, 0.052, 0.024], 0.009, px * 3)(x, y, z), block([px, 1.1, front + 0.004], [w + 0.002, 0.017, 0.025], 0.006, px * 3)(x, y, z));
    }
    return d;
  };
  const belt = ring(1.125, -0.012, 0.182, 0.139, 0.008, 0.024);
  const straps: Field = (x, y, z) => {
    const across = Math.abs(Math.abs(x) - 0.095) - 0.018;
    return Math.max(across, Math.abs(cloak(x, y, z) - 0.004) - 0.004, 1.13 - y, y - 1.56);
  };
  const collar: Field = (x, y, z) => {
    const r = Math.hypot(x / 1.05, z + 0.012);
    const flare = 0.092 + (y - 1.5) * 0.22;
    const top = 1.605 - 0.028 * ease(-0.05, 0.1, z);
    return Math.max(Math.abs(r - flare) - 0.0065, y - top, 1.47 - y, z > 0 ? 0.012 - Math.abs(x) - (y - 1.5) * 0.05 : -1) + 0.0015 * cloud(x * 30, y * 30, z * 30);
  };
  const g1 = glove(1);
  const g2 = glove(-1);
  const body: Part[] = [
    { field: cloak, pen: { skin: 'cloth', tint: 0x33363c, dirt: 0.35 } },
    { field: collar, pen: { skin: 'cloth', tint: 0x3a3c42, dirt: 0.2 } },
    { field: legs, pen: { skin: 'cloth', tint: 0x25272b, dirt: 0.4 } },
    { field: boots(), pen: { skin: 'leather', tint: 0x1c1b1c, dirt: 0.6 } },
    { field: armor, pen: { skin: 'polymer', tint: 0x3f4448, dirt: 0.25 } },
    { field: pads, pen: { skin: 'polymer', tint: 0x474c50, dirt: 0.35 } },
    { field: pouches, pen: { skin: 'cloth', tint: 0x2b2d2c, dirt: 0.3 } },
    { field: belt, pen: { skin: 'leather', tint: 0x232122 } },
    { field: straps, pen: { skin: 'cloth', tint: 0x1e2022 } },
    { field: (x, y, z) => Math.min(g1(x, y, z), g2(x, y, z)), pen: { skin: 'leather', tint: 0x222122, dirt: 0.3 } },
  ];
  return cast(body, [-0.42, 0, -0.32], [0.42, 1.66, 0.36], 0.005);
}
export const guardHead = (): BufferGeometry => cast(helmet(), [-0.17, 1.5, -0.19], [0.17, 1.92, 0.21], 0.0022);

/** A closed helmet: shell, black visor, breathing filters, lamp and rail. */
function helmet(): Part[] {
  const c: P3 = [0, 1.735, -0.005];
  const skull = ball(c, [0.112, 0.138, 0.137]);
  const jaw = ball([0, 1.655, 0.03], [0.082, 0.083, 0.1]);
  const head: Field = (x, y, z) => Math.max(melt(skull(x, y, z), jaw(x, y, z), 0.05), 1.585 - y);
  // The visor's opening runs from temple to temple and dips over the nose.
  const hole: Field = (x, y, z) => {
    const mid = 1.732 - 0.014 * Math.cos(clamp(x * 22, -Math.PI, Math.PI)) - 0.05 * Math.abs(x);
    const high = 0.043 - 0.09 * Math.max(0, Math.abs(x) - 0.05);
    return Math.max(Math.abs(y - mid) - high, 0.0 - z);
  };
  const shell: Field = (x, y, z) => {
    const d = head(x, y, z);
    // Panels: a line over the crown, a step along the side, a brow that stands out.
    let s = d - 0.004 - 0.006 * ease(0.012, 0.004, Math.abs(y - 1.79 - 0.25 * Math.max(0, -z - 0.02) + 0.18 * Math.abs(x)) - 0.004) * ease(-0.02, 0.06, z);
    s = carve(s, Math.max(Math.abs(Math.abs(x) - 0.034 - 0.02 * Math.abs(z)) - 0.0012, 1.8 - y, -(s + 0.004)), 0.001);
    s = carve(s, Math.max(Math.abs(z + 0.035 + 0.25 * (y - 1.7)) - 0.0012, Math.abs(x) < 0.05 ? 1 : -1, -(s + 0.004)), 0.001);
    s = carve(s, hole(x, y, z) , 0.006);
    return Math.max(s, -(d + 0.012));
  };
  const visor: Field = (x, y, z) => Math.max(head(x, y, z) - 0.0012, hole(x, y, z) - 0.004, 0.01 - z);
  const seal: Field = (x, y, z) => Math.max(Math.abs(hole(x, y, z) + 0.0005) - 0.0028, Math.abs(head(x, y, z) - 0.004) - 0.0045, 0.0 - z);
  const snout: Field = (x, y, z) => {
    const m = block([0, 1.645, 0.128], [0.036, 0.034, 0.026], 0.014, 0, 0.25)(x, y, z);
    const vents = Math.max(Math.abs(((y - 1.645 + 0.3) % 0.011) - 0.0055) - 0.0018, 0.136 - z, Math.abs(x) - 0.022);
    return carve(m, vents, 0.0015);
  };
  const can = (s: number): Field => {
    const [a, b]: P3[] = [[s * 0.05, 1.632, 0.098], [s * 0.093, 1.618, 0.13]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const d = [0, 1, 2].map((i) => (b[i] - a[i]) / l);
    return (x, y, z) => {
      const p = [x - a[0], y - a[1], z - a[2]];
      const t = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
      const r = Math.sqrt(Math.max(0, p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - t * t));
      const body = Math.max(r - 0.0315 - 0.0012 * Math.cos(t * 900), Math.abs(t - l * 0.62) - l * 0.36);
      const cap = Math.max(r - 0.028, Math.abs(t - l) - 0.004);
      const holes = Math.max(Math.abs((r % 0.0075) - 0.00375) - 0.0012, l + 0.001 - t);
      return Math.min(body, Math.max(cap, -holes), Math.max(r - 0.02, Math.abs(t - 0.01) - 0.03));
    };
  };
  const [canL, canR] = [can(1), can(-1)];
  const ear: Field = both((x, y, z) => {
    const r = Math.hypot(y - 1.7, z + 0.012);
    return Math.min(Math.max(r - 0.037, Math.abs(x - 0.113) - 0.011) - 0.002, Math.max(r - 0.024, Math.abs(x - 0.125) - 0.006) - 0.0015);
  });
  const rail = block([0.098, 1.79, 0.02], [0.012, 0.008, 0.045], 0.003);
  const torch = limb([0.121, 1.795, -0.005], [0.121, 1.795, 0.062], 0.0125, 0.0135);
  const lens: Field = (x, y, z) => Math.max(Math.hypot(x - 0.121, y - 1.795) - 0.0105, Math.abs(z - 0.0755) - 0.0012);
  const neck: Field = (x, y, z) => limb([0, 1.5, -0.02], [0, 1.66, -0.005], 0.07, 0.074)(x, y, z) + 0.003 * Math.sin(y * 260);
  return [
    { field: shell, pen: { skin: 'polymer', tint: 0x4a5054, dirt: 0.3, rough: 0.85 } },
    { field: visor, pen: { skin: 'polymer', tint: 0x59606a, dirt: 0, rough: 0.1, metal: 1 } },
    { field: seal, pen: { skin: 'leather', tint: 0x111113, dirt: 0.1 } },
    { field: snout, pen: { skin: 'polymer', tint: 0x24272a, dirt: 0.2 } },
    { field: (x, y, z) => Math.min(canL(x, y, z), canR(x, y, z)), pen: { skin: 'enamel', tint: 0x2c2f30, dirt: 0.2 } },
    { field: ear, pen: { skin: 'polymer', tint: 0x1f2224, dirt: 0.1 } },
    { field: (x, y, z) => Math.min(rail(x, y, z), torch(x, y, z)), pen: { skin: 'zinc', tint: 0x303234, rough: 0.8 } },
    { field: lens, pen: { skin: 'polymer', tint: 0xffe2b8, glow: 3 } },
    { field: neck, pen: { skin: 'leather', tint: 0x18181a } },
  ];
}

/** Somebody on the way home in a raincoat with the hood up, or the cook in an apron. */
function walker(cook: boolean, part: 'body' | 'head'): BufferGeometry {
  const cloak = cook ? coat(0.86, 0.02, 21) : coat(0.52, 0.06, 11);
  const legs: Field = (x, y, z) => both(limb([0.09, 0.95, 0], [0.12, 0.3, 0.0], 0.082, 0.058))(x, y, z) + 0.005 * cloud(x * 14, y * 22, z * 14);
  const skull = ball([0, 1.728, -0.008], [0.0745, 0.098, 0.094]);
  const cheeks = ball([0, 1.665, 0.028], [0.056, 0.06, 0.06]);
  const chin = ball([0, 1.622, 0.056], [0.022, 0.018, 0.022]);
  const nose = limb([0, 1.722, 0.087], [0, 1.684, 0.105], 0.0065, 0.0105);
  const wing = both(ball([0.009, 1.68, 0.094], [0.0075, 0.007, 0.01]));
  const brow = both(limb([0.012, 1.741, 0.084], [0.046, 1.74, 0.066], 0.0065, 0.006));
  const hollow = both(ball([0.031, 1.718, 0.099], [0.018, 0.012, 0.022]));
  const globe = both(ball([0.0305, 1.7175, 0.0715], [0.0122, 0.0122, 0.0122]));
  const lids = both(ball([0.0305, 1.7175, 0.071], [0.0142, 0.0138, 0.0142]));
  const neck = limb([0, 1.5, -0.02], [0, 1.64, -0.008], 0.052, 0.05);
  const ear = both(ball([0.076, 1.7, -0.008], [0.009, 0.029, 0.018]));
  const face: Field = (x, y, z) => {
    let d = melt(skull(x, y, z), cheeks(x, y, z), 0.045);
    d = melt(d, chin(x, y, z), 0.03);
    d = melt(d, brow(x, y, z), 0.018);
    d = melt(d, nose(x, y, z), 0.016);
    d = melt(d, wing(x, y, z), 0.006);
    d = carve(d, hollow(x, y, z), 0.016);
    // Lids: a shell around the eye with a slit.
    const slit = Math.abs(y - 1.7175 + 1.4 * (Math.abs(x) - 0.0305) ** 2 * 10) - 0.0046 * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) - 0.0305) / 0.0135) ** 2));
    d = melt(d, Math.max(lids(x, y, z), -slit), 0.004);
    d = melt(d, neck(x, y, z), 0.03);
    return Math.min(d, ear(x, y, z));
  };
  const mask: Field = (x, y, z) => {
    const f = Math.min(melt(skull(x, y, z), cheeks(x, y, z), 0.05), melt(nose(x, y, z), chin(x, y, z), 0.05));
    const pleats = 0.0011 * Math.sin((y + 0.12 * Math.abs(x)) * 380) * ease(0.055, 0.03, Math.abs(x));
    return Math.max(Math.abs(f - 0.006 - pleats) - 0.0014, y - 1.7 + 0.16 * Math.abs(x), 1.612 - y, 0.022 - z);
  };
  const loops: Field = both((x, y, z) => Math.max(Math.abs(face(x, y, z) - 0.002) - 0.0016, Math.min(Math.abs(y - 1.69 - 0.1 * (0.03 - z)), Math.abs(y - 1.64 - 0.5 * (0.03 - z))) - 0.0018, z - 0.03, -0.012 - z));
  const eyes: Field = globe;
  const hair: Field = (x, y, z) => {
    const cap = ball([0, 1.735, -0.014], [0.0835, 0.105, 0.1])(x, y, z);
    const long = both(limb([0.07, 1.74, -0.02], [0.078, 1.58, 0.0], 0.026, 0.018))(x, y, z);
    const flow = Math.atan2(x, z + 0.02);
    const strands = 0.0016 * Math.sin(flow * 90 + 6 * cloud(x * 25, y * 7, z * 25)) + 0.003 * cloud(flow * 12, y * 9, 3) + 0.0012 * Math.sin(flow * 230 + 9 * cloud(x * 30, y * 11, z * 30));
    // A fringe above the brows, open over the face.
    const open = Math.max(z - 0.018, Math.min(1.758 + 0.006 * Math.sin(x * 160) + 0.4 * Math.abs(x) - y, 9));
    return Math.max(melt(cap, cook ? 9 : long, 0.02) + strands, z > 0.018 ? Math.max(open, 1.753 + 0.006 * Math.sin(x * 160) - 0.25 * Math.abs(x) - y) : -1);
  };
  const hood: Field = (x, y, z) => {
    const folds = 0.006 * cloud(x * 13, y * 13, z * 13) + 0.0025 * cloud(x * 31, y * 31, z * 31);
    const outer = melt(ball([0, 1.735, -0.03], [0.118, 0.142, 0.14])(x, y, z), ball([0, 1.575, -0.03], [0.128, 0.09, 0.112])(x, y, z), 0.08) + folds;
    const front = ball([0, 1.705, 0.13], [0.09, 0.125, 0.115])(x, y, z);
    return carve(Math.max(outer, -(outer + 0.009)), front, 0.01);
  };
  const g1 = glove(1);
  const hands: Field = (x, y, z) => Math.min(g1(x, y, z), g1(-x, y, z));
  const apron: Field = (x, y, z) => Math.max(Math.abs(cloak(x, y, z) - 0.006) - 0.003, 0.02 - z, Math.abs(x) - 0.15, y - 1.36);
  const skirt: Field = (x, y, z) => Math.max(Math.abs(Math.hypot(x / 0.2, (z + 0.01) / 0.17) - 1) * 0.17 - 0.003 + 0.006 * Math.sin(x * 40), 0.02 - z, y - 1.12, 0.5 - y);
  const band: Field = (x, y, z) => Math.max(Math.abs(ball([0, 1.735, -0.014], [0.0835, 0.105, 0.1])(x, y, z) - 0.004) - 0.003, Math.abs(y - 1.775 - 0.12 * z) - 0.016);
  const cloth: Part[] = cook
    ? [{ field: cloak, pen: { skin: 'cloth', tint: 0xcfcabd, dirt: 0.15 } }, { field: apron, pen: { skin: 'cloth', tint: 0x23304a, dirt: 0.2 } }, { field: skirt, pen: { skin: 'cloth', tint: 0x23304a, dirt: 0.2 } }]
    : [{ field: cloak, pen: { skin: 'film', tint: 0x5d6a62, rough: 1.25, dirt: 0 } }];
  if (part === 'body') return cast([
    ...cloth,
    { field: legs, pen: { skin: 'cloth', tint: 0x1d222c } },
    { field: boots(), pen: { skin: 'film', tint: 0x20292a, rough: 1.2, dirt: 0.2 } },
    { field: hands, pen: { skin: 'skin', tint: 0xd8ae98, dirt: 0 } },
  ], [-0.42, 0, -0.32], [0.42, 1.56, 0.36], 0.0045);
  return cast([
    { field: face, pen: { skin: 'skin', tint: 0xdcb39c, dirt: 0 } },
    ...(cook ? [{ field: band, pen: { skin: 'cloth', tint: 0xe3ded2, dirt: 0 } }] satisfies Part[] : [{ field: hood, pen: { skin: 'film', tint: 0x5d6a62, rough: 1.25, dirt: 0 } }, { field: mask, pen: { skin: 'cloth', tint: 0x1f2326, dirt: 0 } }, { field: loops, pen: { skin: 'cloth', tint: 0x1f2326, dirt: 0 } }] satisfies Part[]),
    { field: eyes, pen: { skin: 'polymer', tint: 0x3a332f, rough: 0.16, dirt: 0 } },
    { field: hair, pen: { skin: 'leather', tint: 0x15110f, rough: 0.62, dirt: 0 } },
  ], [-0.17, 1.48, -0.2], [0.17, 1.9, 0.16], 0.0021);
}
export const walkerBody = (cook = false): BufferGeometry => walker(cook, 'body');
export const walkerHead = (cook = false): BufferGeometry => walker(cook, 'head');
