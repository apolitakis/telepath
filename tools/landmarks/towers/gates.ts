import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { strip } from '../more.ts';
import { hasBush, hasTree, hasTuft } from '../things.ts';
import { hasDot, hasLantern, letters, mix, roof, smooth } from '../sketch.ts';

/** After Fushimi Inari in Kyoto and the gate in the sea at Itsukushima: gate after gate after gate, up a hill and out into a lake. */
const RED = 0xd8361c, WARM = 0xffb060, TEAL = 0x60e0d0;
const HX = -6, HZ = -24, PEAK = 34;
const raw = (x: number, z: number): number => { const d = Math.hypot((x - HX) / 1.12, z - HZ), a = Math.atan2(z - HZ, x - HX); return PEAK * (1 - smooth((d - 7) / (55 + 5 * Math.sin(a * 3)))) + 0.1; };
/** The lake in front of the hill, and how far a place is from its shore. */
const shore = (x: number, z: number): number => Math.hypot((x - 8) / 1.9, (z - 54) / 1) - 27 - 2.4 * Math.sin(x * 0.09) - 1.4 * Math.sin(x * 0.21 + 1);
/** The way up: twice around the hill. */
const way = (t: number): P2 => { const a = 1.9 + t * Math.PI * 2 * 2.4, r = mix(61, 6, t ** 0.92); return [HX + Math.cos(a) * r * 1.1, HZ + Math.sin(a) * r * 0.9]; };
/** The path in pieces of a third of a meter, each with its height: a few steps smoothed out, and never down again. */
export const PATH = ((): readonly P3[] => {
  const many = 1600, list = Array.from({ length: many + 1 }, (_, k): P2 => way(k / many)), high = list.map((p) => raw(...p));
  let top = 0;
  const rising = high.map((h) => (top = Math.max(top, h)));
  return list.map(([x, z], k): P3 => { let sum = 0, n = 0; for (let j = Math.max(0, k - 24); j <= Math.min(many, k + 24); j++) { sum += rising[j]; n++; } return [x, sum / n, z]; });
})();
/** The hill, cut level where the path runs. */
const hill = (x: number, z: number): number => {
  const h = raw(x, z);
  let near = 1e9, at = 0;
  for (let k = 0; k < PATH.length; k += 4) { const d = (PATH[k][0] - x) ** 2 + (PATH[k][2] - z) ** 2; if (d < near) [near, at] = [d, k]; }
  for (let k = Math.max(0, at - 3); k <= Math.min(PATH.length - 1, at + 3); k++) { const d = (PATH[k][0] - x) ** 2 + (PATH[k][2] - z) ** 2; if (d < near) [near, at] = [d, k]; }
  return mix(PATH[at][1], h, smooth((Math.sqrt(near) - 2.1) / 2.6));
};

export function build(m: Mason): void {
  m.pen.dirt = 0.3;
  hasTree(m, 'pine', 8.5, 71, 0.19, 1300, 160); hasTree(m, 'maple', 6, 72, 0.16, 1500, 160); hasBush(m, 'bush', 0.7, 130, 4, 0.1); hasTuft(m, 'reed', 1.1, 0.6, 50, 5, 70); hasLantern(m, 'lantern', WARM, 0.7); hasDot(m, 'dot', WARM, 0.12, 9, 6, 500);
  m.part('gate', 900, () => m.fine(4, () => {
    m.use('painted', RED, { dirt: 0.25, rough: 0.7 }); for (const s of [-1, 1]) m.tube([[s * 1.55, -0.6, 0], [s * 1.45, 3.1, 0]], 0.17, 10);
    m.box(-1.75, 2.42, -0.09, 1.75, 2.66, 0.09, 0.02); m.sheet(8, 1, (s, t) => [(s - 0.5) * 4.5, 3.12 + Math.abs(s * 2 - 1) ** 3 * 0.18 + t * 0.26, 0.15], false); m.sheet(8, 1, (s, t) => [(0.5 - s) * 4.5, 3.12 + Math.abs(s * 2 - 1) ** 3 * 0.18 + t * 0.26, -0.15], false);
    m.use('painted', 0x181614, { dirt: 0.2 }).sheet(8, 1, (s, t) => [(s - 0.5) * 4.7, 3.4 + Math.abs(s * 2 - 1) ** 3 * 0.2, (0.5 - t) * 0.42], true, 0.1); for (const s of [-1, 1]) m.lathe([[0.2, -0.6], [0.2, 0.34], [0.16, 0.34]], s * 1.54, 0, 0, 10);
  }), 'same');
  m.part('stone lamp', 300, () => m.fine(4, () => { m.use('granite', 0x9a978e, { dirt: 0.6 }).box(-0.34, 0, -0.34, 0.34, 0.24, 0.34, 0.03).lathe([[0.16, 0.24], [0.13, 1.15], [0.3, 1.3]], 0, 0, 0, 8).lathe([[0.58, 1.75], [0.1, 2.1], [0, 2.3]], 0, 0, 0, 6); m.light(WARM, 3, 9).box(-0.2, 1.3, -0.2, 0.2, 1.75, 0.2, 0, 'yY'); }), 'same');
  ground(m); path(m); great(m); shrine(m);
  const rnd = dice(77), near = Array.from({ length: 220 }, (_, k) => way(k / 219));
  for (let k = 0; k < 900; k++) {
    const [x, z] = [-86 + rnd() * 172, -86 + rnd() * 172], lake = shore(x, z);
    if (lake < 2 || near.some((p) => Math.hypot(p[0] - x, p[1] - z) < 3.4) || Math.hypot(x - HX, z - HZ) < 12) continue;
    const on = Math.hypot(x - HX, z - HZ) < 70, y = hill(x, z);
    if (k < 420 && (on || rnd() < 0.3)) m.copy(rnd() < 0.6 ? 'pine' : 'maple', x, y - 0.2, z, rnd() * 360, [0x3e5e3a, 0xc8502c, 0x4a6a34, 0xd8782c, 0x35523a][Math.floor(rnd() * 5)], [0.8 + rnd() * 0.5, 0.8 + rnd() * 0.6, 0.8 + rnd() * 0.5]);
    else if (k < 700) m.copy('bush', x, y, z, rnd() * 360, [0x4a6a34, 0x5c7438, 0x8c4a34][k % 3]);
    else m.copy('reed', x, y, z, rnd() * 360, [0x7c8a4c, 0x5c7438][k % 2]);
  }
}

function ground(m: Mason): void {
  m.section('ground', 1e9, 3, () => {
    const N = 120, S = 1.5;
    m.use('grass', 0x4a5c36, { dirt: 0.25 });
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]): P3 => { const [x, z] = [(a - N / 2) * S, (b - N / 2) * S]; return [x, hill(x, z) - 1.6 * smooth(-shore(x, z) / 5), z]; }); m.quad(p[3], p[2], p[1], p[0]); }
  });
  m.section('lake', 1e9, 3, () => { const o: P2[] = []; for (let k = 0; k < 90; k++) { const a = (k / 90) * 6.283; let r = 1; while (r < 75 && shore(8 + Math.sin(a) * r, 54 + Math.cos(a) * r) < 1) r += 0.5; o.push([Math.max(-89, Math.min(89, 8 + Math.sin(a) * r)), Math.min(89, 54 + Math.cos(a) * r)]); } m.use('pebbles', 0x1c3c3c, { kind: 'water', dirt: 0 }).plate(o, -0.12); });
  const rnd = dice(12); for (let k = 0; k < 70; k++) { const a = rnd() * 6.283; let r = 1; while (r < 75 && shore(8 + Math.sin(a) * r, 54 + Math.cos(a) * r) < 0) r += 0.5; const [x, z] = [8 + Math.sin(a) * r, 54 + Math.cos(a) * r]; if (Math.abs(x) > 86 || z > 87) continue; if (k % 3) m.copy('reed', x, -0.2, z, rnd() * 360, 0x7c8a4c, [1.2, 1.4, 1.2]); else m.section('rocks', 400, 2, () => m.use('granite', 0x6c6a62, { dirt: 0.7 }).lathe([[0, 0.9], [0.7, 0.6], [1, 0], [0.9, -0.5]], x, -0.2, z, 8)); }
}

function path(m: Mason): void {
  const at = (t: number): P3 => { const k = Math.min(1, t) * (PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(k)), [a, b] = [PATH[i], PATH[i + 1]]; return [mix(a[0], b[0], k - i), mix(a[1], b[1], k - i) + 0.12, mix(a[2], b[2], k - i)]; };
  m.section('path', 1e9, 2, () => {
    const l: P3[] = [], r: P3[] = []; for (let k = 0; k <= 260; k++) { const t = Math.min(0.998, k / 260), a = at(t), b = at(t + 0.001), d = Math.hypot(b[0] - a[0], b[2] - a[2]), [nx, nz] = [-(b[2] - a[2]) / d, (b[0] - a[0]) / d]; l.push([a[0] + nx * 1.5, a[1], a[2] + nz * 1.5]); r.push([a[0] - nx * 1.5, a[1], a[2] - nz * 1.5]); }
    m.use('granite', 0x8c8a82, { dirt: 0.5, kind: 'wet' }); strip(m, l, r);
  });
  let long = 0, last = at(0), since = 9; let n = 0;
  for (let k = 1; k <= 6000; k++) { const p = at(k / 6000); const d = Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); long += d; since += d; const b = at(Math.min(1, k / 6000 + 0.002)); const turn = (Math.atan2(b[0] - p[0], b[2] - p[2]) * 180) / Math.PI; last = p; const gap = (Math.floor(long / 38) % 4 === 3) ? 4.2 : 0.95; if (since > gap && Math.hypot(p[0] - HX, p[2] - HZ) > 9.4) { since = 0; n++; m.copy('gate', p[0], p[1] - 0.1, p[2], turn, 0xffffff); if (n % 5 === 0) { const s = (turn * Math.PI) / 180, side = n % 10 ? 0.95 : -0.95; m.copy('lantern', p[0] + Math.cos(s) * side, p[1] + 2.36, p[2] - Math.sin(s) * side, 0, 0xffffff, [0.7, 0.7, 0.7]); } if (n % 12 === 0) { const s = (turn * Math.PI) / 180; m.copy('stone lamp', p[0] + Math.cos(s) * 2.7, hill(p[0] + Math.cos(s) * 2.7, p[2] - Math.sin(s) * 2.7), p[2] - Math.sin(s) * 2.7); } } }
  m.section('glow', 1e9, 2, () => { for (let k = 0; k < 80; k++) { const p = at((k + 0.5) / 80); m.light(WARM, 2.6, 60).box(p[0] - 0.14, p[1] + 2.25, p[2] - 0.14, p[0] + 0.14, p[1] + 2.35, p[2] + 0.14, 0); } });
  m.section('glow', 1e9, 3, () => { for (let k = 0; k < 12; k++) { const a = k * 0.5236, [x, z] = [HX + Math.cos(a) * 66, HZ + Math.sin(a) * 60]; if (shore(x, z) > 2) m.flood(x, hill(x, z) + 0.5, z, [-Math.cos(a) * 0.9, 0.7, -Math.sin(a) * 0.9], k % 3 ? 0xffb080 : 0xa0ffe0, 700, 0.6); } });
  console.log(`gates: ${n} gates on ${Math.round(long)} m`);
}

/** The great gate stands in the water, and boats pass through it. */
function great(m: Mason): void {
  const [x, z] = [8, 56];
  m.section('great', 1e9, 2, () => m.put(x, 0, z, 0, () => {
    m.use('painted', RED, { dirt: 0.35, rough: 0.7 });
    for (const s of [-1, 1]) { m.tube([[s * 6.4, -1.4, 0], [s * 5.7, 14.4, 0]], (t) => 1.05 - 0.25 * t, 20); for (const d of [-1, 1]) { m.tube([[s * 6.3, -1.4, d * 4.4], [s * 6, 7.6, d * 3.7]], 0.52, 14); for (const y of [2.4, 6.2]) m.box(s * 6.15 - 0.2, y, Math.min(0, d * 4.9), s * 6.15 + 0.2, y + 0.6, Math.max(0, d * 4.9), 0.03); m.use('corrugated', 0x2a2e30, { metal: 0 }).box(s * 6 - 1, 7.6, d * 3.7 - 1, s * 6 + 1, 7.9, d * 3.7 + 1, 0.05); m.use('painted', RED, { dirt: 0.35, rough: 0.7 }); } }
    m.box(-9, 10.6, -0.45, 9, 11.8, 0.45, 0.04).box(-0.8, 11.8, -0.3, 0.8, 14.2, 0.3, 0.03);
    const up = (s: number): number => 14.2 + Math.abs(s * 2 - 1) ** 2.6 * 1.5;
    for (const q of [-1, 1]) m.sheet(28, 1, (s, t) => [(s - 0.5) * 24 * q, up(s) + t * 1.15, 0.62 * q]); m.sheet(28, 1, (s, t) => [(s - 0.5) * 24, up(s), (t - 0.5) * 1.24]);
    m.use('corrugated', 0x2a2e30, { metal: 0, dirt: 0.3 }).sheet(28, 2, (s, t) => [(s - 0.5) * 25.4, up(s) + 1.15 + (1 - Math.abs(t * 2 - 1)) * 0.7, (0.5 - t) * 3.4], true, 0.24);
    m.use('painted', 0x181614).box(-1.5, 11.5, 0.3, 1.5, 14.6, 0.5, 0.04);
    for (const s of [-1, 1]) { m.use('granite', 0x6c6a62, { dirt: 0.7 }).lathe([[2.2, -1.6], [2, 0.1], [1.2, 0.3]], s * 6.4, 0, 0, 14); m.flood(s * 9.4, 0.2, 7, [-s * 0.28, 1, -0.62], 0xffc8a0, 900, 0.6); m.flood(s * 9.4, 0.2, -7, [-s * 0.28, 1, 0.62], 0xffc8a0, 700, 0.6); }
  }));
  letters(m, '千', 1.15, x, 13.75, z + 0.52, 0, { font: 'zena', color: 0xffd870, glow: 1.6, deep: 0.04 }); letters(m, '鳥居', 0.9, x, 12.3, z + 0.52, 0, { font: 'zena', color: 0xffd870, glow: 1.6, deep: 0.04 });
  for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 12 + (k * 7) % 22; m.section('floating', 600, 2, () => { m.use('planks', 0x9c7c5c).box(x + Math.sin(a) * r * 1.6 - 0.3, -0.12, z + Math.cos(a) * r * 0.8 - 0.3, x + Math.sin(a) * r * 1.6 + 0.3, 0, z + Math.cos(a) * r * 0.8 + 0.3, 0); m.light([WARM, 0xff7048, TEAL][k % 3], 2.6, 14).box(x + Math.sin(a) * r * 1.6 - 0.2, 0, z + Math.cos(a) * r * 0.8 - 0.2, x + Math.sin(a) * r * 1.6 + 0.2, 0.5, z + Math.cos(a) * r * 0.8 + 0.2, 0); }); }
}

/** A small house on the peak, with two foxes. */
function shrine(m: Mason): void {
  const y = PEAK + 0.1;
  m.section('shrine', 1e9, 1.8, () => {
    m.use('granite', 0x8c8a82, { dirt: 0.5 }).slab(circle(8.4, 30, HX, HZ), y - 2, y + 0.3, [], true); m.slab(rect(HX - 4.4, HZ - 3.8, HX + 4.4, HZ + 3.4), y + 0.3, y + 0.9).box(HX - 2, y + 0.3, HZ + 3.4, HX + 2, y + 0.6, HZ + 4, 0.02, 'y');
    m.use('painted', RED, { dirt: 0.2 }); for (const sx of [-3.6, -1.2, 1.2, 3.6]) for (const sz of [-3, 2.6]) m.tube([[HX + sx, y + 0.9, HZ + sz], [HX + sx, y + 4.3, HZ + sz]], 0.2, 10); m.use('planks', 0x8c5a3c).box(HX - 3.5, y + 0.9, HZ - 2.9, HX + 3.5, y + 4.2, HZ + 0.6, 0.02, 'y'); m.light(WARM, 2.2, 8).box(HX - 3, y + 1.5, HZ + 0.6, HX + 3, y + 3.6, HZ + 0.66, 0); m.use('planks', 0x4a2e20); for (let k = -6; k <= 6; k++) m.box(HX + k * 0.5 - 0.04, y + 1.4, HZ + 0.66, HX + k * 0.5 + 0.04, y + 3.7, HZ + 0.72, 0);
    roof(m, HX, HZ - 0.2, 6, 5.2, 3.2, 0.15, y + 4.2, 3.2, 0x3c4a44, 0.7, WARM);
    for (const s of [-1, 1]) { const x = HX + s * 4.6, z = HZ + 5.4; m.use('granite', 0xb8b4a8, { dirt: 0.3 }).box(x - 0.5, y + 0.3, z - 0.6, x + 0.5, y + 1.3, z + 0.6, 0.04).lathe([[0.42, 1.3], [0.36, 1.9], [0.2, 2.3]], x, y, z, 12).lathe([[0, 2.2], [0.24, 2.35], [0.26, 2.55], [0, 2.85]], x, y, z + 0.16, 10).tube([[x - 0.14, y + 2.7, z + 0.1], [x - 0.18, y + 3.05, z + 0.06]], 0.07, 5).tube([[x + 0.14, y + 2.7, z + 0.1], [x + 0.18, y + 3.05, z + 0.06]], 0.07, 5); m.use('cloth', 0xd02820).lathe([[0.4, 1.95], [0.42, 2.15], [0.24, 2.2]], x, y, z + 0.03, 12); m.flood(x + s * 2, y + 0.5, z + 2, [-s * 0.6, 0.9, -0.7], 0xffd8a0, 120, 0.3); }
  });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; m.copy('lantern', HX + Math.sin(a) * 7.8, y + 2.6, HZ + Math.cos(a) * 7.8); }
}
/** Places along the way up, for views: where a person's eye is and where it looks. */
export const along = (t: number): readonly [P3, P3] => { const [a, b] = [way(t), way(t + 0.03)]; return [[a[0], hill(...a) + 1.9, a[1]], [b[0], hill(...b) + 1.9, b[1]]]; };
