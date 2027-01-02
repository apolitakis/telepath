import { IcosahedronGeometry, Vector3 } from 'three';
import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { GREENS, hasBollard, hasPalm } from '../more.ts';
import { hasDot, letters, mix, smooth } from '../sketch.ts';
import { hasBench, hasBush, hasTree, hasTuft, rail } from '../things.ts';

/** After the Biosphere in Montreal, the Cloud Forest in Singapore and the table mountains of Venezuela: a globe of 150 meters with a jungle, a mountain and weather of its own. Its skin is water, so one can fly in anywhere. */
const SUN = 0xffe6b8, MOON = 0xa8d0ff, TEAL = 0x58e8d8, PINK = 0xff70b0;
/** The globe: its middle over the ground, and how wide it is. At the ground it's 130 meters across. */
const CY = 38, R = 75, FOOT = Math.sqrt(R * R - CY * CY);
/** The mountain: where it stands, how wide its flat top is and how high. */
const MX = -12, MZ = -16, TOP = 52;
/** Where the water falls, as an angle around the mountain: toward the lake. */
const FALL = 0.72;
/** Two walks between the trees, as rings around the mountain. */
const WALKS = [[16, 47], [30, 50]] as const;
const lump = (x: number, z: number): number => Math.sin(x * 0.31 + 1.3) * Math.cos(z * 0.27) + 0.5 * Math.sin(x * 0.83 + z * 0.59) + 0.25 * Math.sin(x * 1.9 - z * 1.7);
/** How high the ground in the globe lies: a bank around the lake, and the mountain's foot. */
function soil(x: number, z: number): number {
  const r = Math.hypot(x, z), lake = Math.hypot(x - 20, z - 20), way = Math.min(Math.abs(Math.hypot(x, z) - 54), ...[[0, 0, 0, 40], [0, 0, 1.571, 40], [0, 0, 3.1416, 40], [0, 0, 4.712, 40], [MX, MZ, 3.1416, 15], [MX, MZ, FALL, 15]].map(([a, b, turn, from]) => { const [s, c] = [Math.sin(turn), Math.cos(turn)], along = (x - a) * s + (z - b) * c; return Math.hypot((x - a) * c - (z - b) * s, Math.max(0, from - along)); }));
  const wild = 1.1 + 0.9 * lump(x * 0.6, z * 0.6) + 3.4 * smooth((30 - Math.hypot(x - MX, z - MZ)) / 16);
  return Math.max(-0.5, wild * smooth((way - 2.6) / 5) * smooth((lake - 17) / 9) * smooth((FOOT - 2 - r) / 4) - 0.55 * smooth((19 - lake) / 4));
}
/** Broken rock: blocks that stand out and stand back, with cracks between them, from a few folds of a saw. */
const saw = (v: number): number => Math.abs(((v % 2) + 2) % 2 - 1);
/** The mountain's outline at a height: steep, in ledges, with buttresses, and a cleft where the water comes out. */
function cliff(a: number, y: number): number {
  const t = y / TOP, step = y + 2.2 * Math.sin(a * 3 + 0.8) + 1.1 * Math.sin(a * 7), ledge = (step / 6.5) % 1, body = mix(24.5, 17, t ** 0.55) + 2.4 * smooth((0.1 - t) * 11) + 1.6 * smooth((t - 0.88) * 10);
  return body + 1.5 * (1 - ledge) ** 3 + 2.3 * saw(a * 2.07 + 0.3) ** 2 + 1.5 * saw(a * 5.1 + Math.floor(step / 6.5) * 0.37) + 0.8 * saw(a * 11.46 + y * 0.06) + 0.45 * saw(y * 0.71 + a * 4) - 1.6 - 2.9 * Math.exp(-(((a - 0.72) / 0.16) ** 2)) * smooth(t * 3 - 0.2);
}
const rock = (a: number, y: number, more = 0): P3 => { const r = cliff(a, y) + more; return [MX + Math.sin(a) * r, y, MZ + Math.cos(a) * r]; };

export function build(m: Mason): void {
  m.pen.dirt = 0.25;
  hasDot(m, 'dot', SUN, 0.11, 10, 10); hasDot(m, 'teal', TEAL, 0.1, 9, 9); hasDot(m, 'red', 0xff3030, 0.3, 14, 7); hasDot(m, 'fly', 0xd8ff80, 0.05, 12, 3, 130); hasBollard(m, 'post', SUN); hasBench(m, 'bench', 2.2, SUN);
  hasTree(m, 'giant', 21, 3, 0.5, 3600, 120); hasTree(m, 'tree', 12, 9, 0.34, 2400, 100); hasTree(m, 'small', 6.5, 14, 0.22, 1500, 80); hasPalm(m, 'palm', 9, 4, 110); hasBush(m, 'bush', 1.1, 260, 5, 0.17, 70); hasBush(m, 'flower', 0.7, 260, 8, 0.075, 90); hasTuft(m, 'fern', 1.1, 1.3, 46, 6, 55); hasTuft(m, 'reed', 1.9, 0.7, 30, 7, 60);
  park(m); globe(m); ground(m); mountain(m); cave(m); walks(m); glow(m); jungle(m); sky(m); people(m); firm(m);
}

/** What a body can't pass: the lattice, the mountain with its cave, the two walks, and the banks of soil. The film of water between the bars lets everybody in. */
function firm(m: Mason): void {
  for (const [a, b] of bars(R)) { const n = Math.ceil(a.distanceTo(b) / 1.1); for (let k = 0; k <= n; k++) { const p = a.clone().lerp(b, k / n); if (p.y + CY > 0.2) m.stop(p.x - 0.3, p.y + CY - 0.35, p.z - 0.3, p.x + 0.3, p.y + CY + 0.35, p.z + 0.3); } }
  const turn = (x: number, z: number): number => (Math.atan2(x - MX, z - MZ) + 6.2832) % 6.2832, off = (x: number, z: number): number => Math.hypot(x - MX, z - MZ);
  /** The ways into the cave, seen from the mountain's middle. */
  const way = (x: number, z: number): boolean => [Math.PI, FALL].some((a) => { const [u, w] = [(x - MX) * Math.cos(a) - (z - MZ) * Math.sin(a), (x - MX) * Math.sin(a) + (z - MZ) * Math.cos(a)]; return w > 9 && Math.abs(u) < 2; });
  m.field([MX - 32, MZ - 32, MX + 32, MZ + 32], 1, 0, 3.5, 1, (x, _y, z) => off(x, z) < cliff(turn(x, z), 2) && off(x, z) > 11 && !way(x, z));
  m.field([MX - 32, MZ - 32, MX + 32, MZ + 32], 1, 3.5, 2.4, 20, (x, y, z) => off(x, z) < cliff(turn(x, z), y) - 0.2 && (y > 15 || off(x, z) > 11.5 * Math.sqrt(Math.max(0, 1 - (y / 15) ** 2.4))));
  m.field([MX - 20, MZ - 20, MX + 20, MZ + 20], 1, 51.5, 1.1, 1, (x, _y, z) => off(x, z) < cliff(turn(x, z), TOP) - 0.5); m.stop(MX - 9, 52, MZ - 9, MX + 9, 52.9, MZ + 9); m.stop(MX - 1.7, 52, MZ - 10.6, MX + 1.7, 56.1, MZ - 8); m.stop(MX - 2.2, 52.3, MZ - 8, MX + 2.2, 52.96, MZ - 5.4);
  for (const [y, r] of WALKS) { m.field([-r - 2, -r - 2, r + 2, r + 2], 0.75, y - 0.4, 0.4, 1, (x, _y, z) => Math.abs(Math.hypot(x, z) - r) < 1.6); m.stop(MX - 1.3, y - 0.4, -Math.sqrt((r - 1.4) ** 2 - MX * MX) - 0.5, MX + 1.3, y, MZ - DEEP + 0.2); m.stop(MX - 2.1, y - 0.3, MZ - DEEP, MX + 2.1, y + 3.5, MZ - DEEP + 6); }
  m.stop(MX + 10.4, 0, MZ - 2.1, MX + 13.4, 3.6, MZ + 2.1); m.field([-58, -58, 58, 58], 1, 0, 0.12, 1, (x, _y, z) => Math.abs(Math.hypot(x, z) - 54) < 1.9);
  // The soil in pieces that lean the way it does.
  for (let x = -60; x < 60; x += 3) for (let z = -60; z < 60; z += 3) { const [a, b] = [x + 1.5, z + 1.5], r = Math.hypot(a, b); if (r > FOOT - 2 || off(a, b) < 20) continue; const y = soil(a, b), u = (soil(a + 1.5, b) - soil(a - 1.5, b)) / 3, w = (soil(a, b + 1.5) - soil(a, b - 1.5)) / 3, top = y + (Math.abs(u) + Math.abs(w)) * 1.5; if (top > 0.06) m.stop(x, -0.4, z, x + 3, top, z + 3, Math.hypot(u, w) > 0.01 ? [u, w] : [0, 0]); }
  for (let k = 0; k < 120; k++) { const a = (k / 120) * 6.2832; if (Math.min(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) < 0.1) continue; m.stop(Math.sin(a) * (FOOT + 0.3) - 1.9, 0, Math.cos(a) * (FOOT + 0.3) - 1.9, Math.sin(a) * (FOOT + 0.3) + 1.9, 1.05, Math.cos(a) * (FOOT + 0.3) + 1.9); }
}
/** The bars of the lattice from knot to knot, without those that would close a door. */
function bars(r: number): [Vector3, Vector3][] {
  const p = new IcosahedronGeometry(r, 7).getAttribute('position'), at = (i: number): Vector3 => new Vector3().fromBufferAttribute(p, i), name = (v: Vector3): string => `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.z.toFixed(1)}`, low = -CY + 0.4, out = new Map<string, [Vector3, Vector3]>();
  for (let i = 0; i < p.count; i += 3) { const t = [at(i), at(i + 1), at(i + 2)]; if (t.every((v) => v.y < low)) continue; for (let k = 0; k < 3; k++) { const [a, b] = [t[k], t[(k + 1) % 3]]; if (Math.min(a.y, b.y) < low - 3 || (door(a.clone().add(b).multiplyScalar(0.5)) && Math.min(a.y, b.y) < low + 6)) continue; out.set([name(a), name(b)].toSorted().join(), [a, b]); } }
  return [...out.values()];
}

/** A lattice of steel in the shape of a ball, and the film of water it holds. */
function globe(m: Mason): void {
  const g = new IcosahedronGeometry(R, 7), p = g.getAttribute('position'), at = (i: number): Vector3 => new Vector3().fromBufferAttribute(p, i), name = (v: Vector3): string => `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.z.toFixed(1)}`;
  const edges = new Map<string, [Vector3, Vector3]>(), knots = new Map<string, Vector3>();
  const low = -CY + 0.4;
  m.part('bar', 1e9, () => m.fine(9, () => { m.use('steel', 0xe0e4e6, { dirt: 0.1, rough: 0.8 }).box(-0.16, -0.3, 0, 0.16, 0.3, 1, 0, 'zZ'); m.light(TEAL, 1.5, 0.6).box(-0.05, 0.3, 0.1, 0.05, 0.34, 0.9, 0, 'y'); }), 'same');
  m.part('knot', 1e9, () => m.fine(9, () => { m.use('steel', 0xe8ecee, { dirt: 0.1, rough: 0.7 }).lathe([[0, -0.42], [0.62, -0.42], [0.74, 0], [0.62, 0.42], [0, 0.42]], 0, 0, 0, 10); m.light(SUN, 5, 3).lathe([[0, 0.42], [0.24, 0.42], [0.2, 0.52], [0, 0.56]], 0, 0, 0, 8); }), 'same');
  for (let i = 0; i < p.count; i += 3) {
    const t = [at(i), at(i + 1), at(i + 2)]; if (t.every((v) => v.y < low)) continue;
    // Around the four doors the lattice is left out.
    const c = t[0].clone().add(t[1]).add(t[2]).divideScalar(3);
    for (let k = 0; k < 3; k++) { const [a, b] = [t[k], t[(k + 1) % 3]], key = [name(a), name(b)].toSorted().join(); edges.set(key, [a, b]); knots.set(name(a), a); }
    if (c.y > low + 7 || !door(c)) { const [a, b, d] = t.map((v): P3 => [v.x, Math.max(0, v.y + CY), v.z]); m.pane(a, b, d, d); }
  }
  const up = new Vector3();
  for (const [a, b] of edges.values()) {
    if (Math.min(a.y, b.y) < low - 3 || (door(a.clone().add(b).multiplyScalar(0.5)) && Math.min(a.y, b.y) < low + 6)) continue;
    const z = b.clone().sub(a), l = z.length(); z.normalize(); up.copy(a).add(b).normalize(); const x = up.clone().cross(z).normalize(), y = z.clone().cross(x);
    m.hang('bar', [a.x, a.y + CY, a.z], x.toArray() as P3, y.toArray() as unknown as P3, z.multiplyScalar(l).toArray() as P3);
  }
  for (const v of knots.values()) { if (v.y < low || (door(v) && v.y < low + 6)) continue; const y = v.clone().normalize(), x = Math.abs(y.y) > 0.9 ? new Vector3(1, 0, 0).cross(y).normalize() : new Vector3(0, 1, 0).cross(y).normalize(), z = x.clone().cross(y); m.hang('knot', [v.x, v.y + CY, v.z], x.toArray() as P3, y.toArray() as P3, z.toArray() as P3); }
  // Its foot: a ring of stone with water running into it, open at four doors.
  m.section('foot', 1e9, 2.4, () => {
    for (let k = 0; k < 4; k++) { const [a, b] = [k * 90 + 5.2, k * 90 + 84.8]; m.use('granite', 0x3c4244, { dirt: 0.2 }).spin([[FOOT + 3.4, 0], [FOOT + 3, 1.1], [FOOT + 1.2, 1.1], [FOOT + 1.2, 0.7]], 0, 0, 0, 30, a, b).spin([[FOOT - 1.4, 0.7], [FOOT - 1.4, 1], [FOOT - 2, 1], [FOOT - 2.2, 0]], 0, 0, 0, 30, a, b); m.use('concrete', 0x2c4848, { kind: 'water', dirt: 0 }).spin([[FOOT + 1.2, 0.8], [FOOT - 1.4, 0.8]], 0, 0, 0, 30, a, b); m.light(TEAL, 2.6, 4).spin([[FOOT + 3.45, 0.1], [FOOT + 3.42, 0.2]], 0, 0, 0, 30, a, b); }
  });
  // The doors: arches of white stone that stand in the lattice.
  for (let k = 0; k < 4; k++) m.section('doors', 1e9, 1.6, () => m.put(0, 0, 0, k * 90, () => {
    for (let i = 0; i < 4; i++) { const z = FOOT - 3 + i * 2.8, w = 5.4 - i * 0.1, h = 7.6 - i * 0.3; m.use('concrete', 0xd8dcd8, { dirt: 0.15 }).tube([[-w, 0, z], [-w, h * 0.5, z], [-w * 0.6, h * 0.92, z], [0, h, z], [w * 0.6, h * 0.92, z], [w, h * 0.5, z], [w, 0, z]], 0.34, 10, 2.2); m.light(i === 3 ? SUN : TEAL, 3.4, 5).tube([[-w + 0.4, 0, z], [-w + 0.4, h * 0.48, z], [-w * 0.56, h * 0.87, z], [0, h * 0.94, z], [w * 0.56, h * 0.87, z], [w - 0.4, h * 0.48, z], [w - 0.4, 0, z]], 0.07, 6, 2.1); }
    m.use('paving', 0xa8a8a0, { kind: 'polished', dirt: 0.2 }).plate(rect(-5, FOOT - 9, 5, FOOT + 8), 0.05);
  }));
  letters(m, '雨玉', 2.3, 0, 9.7, FOOT + 5.6, 0, { color: 0xe8fffa, glow: 2.6, deep: 0.2, font: 'zena' }); letters(m, 'RAINDROP', 0.95, 0, 8.05, FOOT + 5.6, 0, { color: TEAL, glow: 2.4, deep: 0.12 });
}
/** Whether a place on the globe is where one of the doors stands. */
const door = (v: Vector3): boolean => Math.min(Math.abs(v.x), Math.abs(v.z)) < 7.5 && v.y < -CY + 9;

/** The park around it: lawns, rings of water that carry the lights, and trees in rows. */
function park(m: Mason): void {
  m.section('park', 1e9, 8, () => {
    m.use('paving', 0x6c6e6c, { kind: 'wet', dirt: 0.4 }).plate(rect(-188, -188, 188, 188), 0.01);
    for (let k = 0; k < 4; k++) m.put(0, 0, 0, k * 90, () => { const q = (r: number, a0: number, a1: number, n = 14): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const a = a0 + ((a1 - a0) * i) / n; return [Math.sin(a) * r, Math.cos(a) * r]; }); m.use('grass', 0x40562e, { dirt: 0.2 }); m.slab([...q(84, 0.1, 1.47), ...q(104, 0.08, 1.49).toReversed()], 0, 0.12); m.slab([...q(110, 0.07, 1.5), [182, 8], [182, 182], [8, 182]], 0, 0.12); });
  });
  m.section('ponds', 1e9, 3, () => { for (let k = 0; k < 4; k++) m.put(0, 0, 0, k * 90, () => { m.use('concrete', 0x2c4848, { kind: 'water', dirt: 0 }).spin([[81.5, 0.14], [72, 0.14]], 0, 0, 0, 26, 7.5, 82.5); m.use('granite', 0x50565a).spin([[82, 0], [82, 0.3], [81.5, 0.3], [81.5, 0.1]], 0, 0, 0, 26, 7.5, 82.5).spin([[72, 0.1], [72, 0.3], [71.5, 0.3], [71.5, 0]], 0, 0, 0, 26, 7.5, 82.5); m.light(TEAL, 2.2, 3).spin([[71.96, 0.18], [71.96, 0.24]].map(([r, h]) => [r + 0.1, h] as const), 0, 0, 0, 26, 7.5, 82.5); }); });
  const rnd = dice(31), on = (x: number, z: number): boolean => Math.min(Math.abs(x), Math.abs(z)) > 9 && Math.hypot(x, z) > 112;
  for (let i = 0; i < 260; i++) { const [x, z] = [(rnd() * 2 - 1) * 178, (rnd() * 2 - 1) * 178]; if (!on(x, z)) continue; const s = 0.8 + rnd() * 0.5; m.copy(rnd() < 0.5 ? 'tree' : 'small', x, 0.1, z, rnd() * 360, GREENS[i % 5], [s, s, s]); }
  for (let k = 0; k < 4; k++) m.put(0, 0, 0, k * 90, () => { for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { m.copy('post', s * 6.4, 0.02, 84 + i * 11.5); if (i % 2) m.copy('palm', s * 8.6, 0.1, 86 + i * 11.5, i * 70, 0x5c7c40); } for (const s of [-1, 1]) m.copy('bench', s * 5.6, 0.02, 118, s * -90); for (let i = 1; i < 7; i++) m.copy('dot', Math.sin(i * 0.22) * 107, 0.3, Math.cos(i * 0.22) * 107); });
}

/** Earth under the globe: paths of planks, a lake, and banks of black soil. */
function ground(m: Mason): void {
  m.section('soil', 1e9, 2, () => {
    const n = 62, step = (FOOT * 2) / n; m.use('soil', 0x6c5a44, { dirt: 0.4 });
    const ids: (number | null)[][] = []; for (let j = 0; j <= n; j++) ids.push(Array.from({ length: n + 1 }, (_, i) => { let [x, z] = [-FOOT + i * step, -FOOT + j * step]; const r = Math.hypot(x, z); if (r > FOOT - 2 + step * 1.2) return null; if (r > FOOT - 2) { x *= (FOOT - 2) / r; z *= (FOOT - 2) / r; } const e = 0.4, y = soil(x, z), [u, w] = [(soil(x + e, z) - soil(x - e, z)) / (2 * e), (soil(x, z + e) - soil(x, z - e)) / (2 * e)], l = Math.hypot(u, 1, w); return m.vertex(x, y + 0.04, z, -u / l, 1 / l, -w / l, x, z); }));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = [ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]].filter((v): v is number => v !== null); if (q.length > 2) m.face(...q); }
  });
  m.section('lake', 1e9, 2, () => m.use('concrete', 0x1c5450, { kind: 'water', dirt: 0 }).plate(circle(21, 48, 20, 20), -0.12));
  m.section('path', 1e9, 2, () => { m.use('planks', 0x9c8468, { dirt: 0.3 }).spin([[55.9, 0.03], [55.9, 0.12], [52.1, 0.12], [52.1, 0.03]], 0, 0, 0, 96); for (let k = 0; k < 4; k++) m.put(0, 0, 0, k * 90, () => m.box(-3, 0.02, 53, 3, 0.11, FOOT - 1, 0, 'y')); });
  for (let k = 0; k < 40; k++) { const a = (k / 40) * 6.283 + 0.08; if (Math.min(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) < 0.1) continue; m.copy('post', Math.sin(a) * 56.4, 0.05, Math.cos(a) * 56.4); }
  // Lights under the water.
  m.section('lake', 1e9, 2, () => { for (let k = 0; k < 7; k++) { const a = k * 0.898; m.light(TEAL, 3, 20).lathe([[0, -0.06], [0.3, -0.06], [0.3, -0.03], [0, -0.02]], 20 + Math.sin(a) * 13, 0, 20 + Math.cos(a) * 13, 10); } });
}

/** A table mountain with four falls. Inside it's hollow: see `cave`. */
function mountain(m: Mason): void {
  m.section('mountain', 1e9, 2, () => {
    const [na, ny] = [168, 62], ids: number[][] = [], open = (i: number, j: number): boolean => { const a = ((i + 0.5) / na) * 6.2832, y = ((j + 0.5) / ny) * TOP; return y < 4.2 && (Math.abs(a - Math.PI) < 0.085 || Math.abs(a - FALL) < 0.085); };
    for (let j = 0; j <= ny; j++) ids.push(Array.from({ length: na + 1 }, (_, i) => { const a = (i / na) * 6.2832, y = (j / ny) * TOP, e = 0.018, [p, u, w] = [rock(a, y), rock(a + e, y), rock(a, y + 0.4)], [x0, y0, z0, x1, y1, z1] = [u[0] - p[0], 0, u[2] - p[2], w[0] - p[0], 0.4, w[2] - p[2]], n = [y0 * z1 - z0 * y1, z0 * x1 - x0 * z1, x0 * y1 - y0 * x1], l = Math.hypot(...n); m.use('rawConcrete', n[1] / l > 0.34 ? 0x46582e : (Math.floor(y / 6.5) + Math.floor(a * 3)) % 3 ? 0x6a6e68 : 0x746e62, { dirt: 0.9, rough: 1.2 }); return m.vertex(...p, n[0] / l, n[1] / l, n[2] / l, a * 20, y); }));
    for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) if (!open(i, j)) m.face(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
    // Its top is a meadow with a pool, and the rim is broken.
    m.use('grass', 0x4c6a30, { dirt: 0.2 }); const mid = m.vertex(MX, TOP + 1, MZ, 0, 1, 0, 0, 0); let was: number[] | null = null; for (let j = 1; j <= 7; j++) { const row = Array.from({ length: na + 1 }, (_, i) => { const a = (i / na) * 6.2832, r = (cliff(a, TOP) * j) / 7, [x, z] = [Math.sin(a) * r, Math.cos(a) * r]; return m.vertex(MX + x, TOP + (1 - (j / 7) ** 2) * (1 + 0.3 * lump(x, z)), MZ + z, 0, 1, 0, x, z); }); for (let i = 0; i < na; i++) { if (was) m.face(was[i], row[i], row[i + 1], was[i + 1]); else m.face(mid, row[i], row[i + 1]); } was = row; }
    m.use('granite', 0x545850, { dirt: 0.6, rough: 2 }); const rnd = dice(12); for (let k = 0; k < 34; k++) { const a = 0.98 + rnd() * 5.1, r = cliff(a, 2) + 1 + rnd() * 7, s = 0.8 + rnd() * 2.2, [x, z] = [MX + Math.sin(a) * r, MZ + Math.cos(a) * r]; if (Math.abs(a - Math.PI) < 0.3) continue; if (Math.hypot(x, z) < 50 || Math.hypot(x, z) > 58) m.lathe([[0, s], [s * 0.7, s * 0.8], [s * 1.1, s * 0.2], [s * 0.9, -0.6]], x, Math.max(0, soil(x, z)), z, 7); }
  });
  // Water: a wide fall into the lake and three thin ones.
  m.section('falls', 1e9, 2, () => {
    const rnd = dice(61); for (const [a, w, from, to, n] of [[FALL, 0.2, TOP, 0, 80], [2.6, 0.07, 44, 0, 9], [4.1, 0.08, TOP - 1, 12, 9], [5.4, 0.06, 40, 0, 7]] as const) for (let k = 0; k < n; k++) {
      // Ribbons, each torn off somewhere on its way, so that between them the rock shows.
      const u = (rnd() - 0.5) * w, wide = (0.006 + rnd() ** 2 * 0.026) * (w > 0.1 ? 1 : 0.8), t0 = k % 3 ? rnd() * 0.55 : 0, t1 = k % 3 === 1 ? 0.55 + rnd() * 0.4 : 1, off = 0.5 + rnd() * 0.9, wave = rnd() * 6;
      m.light([0xd4fff8, 0xa8f0ec, 0xe8fffc][k % 3], [0.24, 0.13, 0.4][k % 3], 3.4).sheet(1, 16, (s, t) => { const q = t1 + (t0 - t1) * t, y = mix(from, to, q), b = a + (u + (s - 0.5) * wide * (0.25 + Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1)) ** 0.5)) * (1 + q * 0.5) + 0.004 * Math.sin(y * 0.5 + wave); return rock(b, y, off + (w > 0.1 ? 1.5 : 0.1) * smooth(q * 3) + 2.3 * Math.sqrt(q) * smooth(q * 4)); }, true);
    }
    const [x, , z] = rock(FALL, 0, 5); m.light(0xe0fffa, 0.5, 9); for (let k = 0; k < 26; k++) { const a = k * 2.4, r = 0.6 + (k % 5) * 0.8; m.lathe([[0.5 + (k % 3) * 0.25, 0], [0.4, 0.35], [0, 0.5 + (k % 4) * 0.2]], x + Math.sin(a) * r, -0.1, z + Math.cos(a) * r, 8); }
  });
  for (const [a, c, f] of [[FALL - 0.5, TEAL, 1500], [FALL + 0.5, 0xb8fff0, 1500], [2.6, PINK, 900], [4.1, TEAL, 1000], [5.4, SUN, 900], [1.7, SUN, 900]] as const) { const [x, , z] = rock(a, 0, 11); m.section('mountain', 1e9, 2, () => m.flood(x, Math.max(0.6, soil(x, z) + 0.6), z, [(MX - x) * 0.03, 1, (MZ - z) * 0.03], c, f, 0.7)); }
}

/** Ring walks between the crowns, hung from the lattice, with stairs of light between them and bridges into the mountain. */
function walks(m: Mason): void {
  for (const [y, r] of WALKS) {
    const n = 72; m.section('walks', 1e9, 2, () => { m.use('planks', 0xa08868, { dirt: 0.2 }).spin([[r + 1.5, -0.02], [r + 1.5, 0], [r - 1.5, 0], [r - 1.5, -0.02]], 0, y, 0, n); m.use('steel', 0xd8dcdc, { dirt: 0.1 }).spin([[r - 1.5, 0], [r - 1.4, -0.4], [r + 1.4, -0.4], [r + 1.5, 0]], 0, y - 0.02, 0, n); m.light(SUN, 2.6, 3).spin([[r + 1.52, -0.14], [r + 1.52, -0.06]], 0, y, 0, n).spin([[r - 1.52, -0.06], [r - 1.52, -0.14]], 0, y, 0, n); m.use('steel', 0xc0c8c8); for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283 + 0.1, h = y + 26, o = Math.sqrt(Math.max(0, R * R - (h - CY) ** 2)) - 0.4; m.tube([[Math.sin(a) * (r + 1.5), y, Math.cos(a) * (r + 1.5)], [Math.sin(a) * o, h, Math.cos(a) * o]], 0.07, 5, 0, false); } });
    m.section('rails', 340, 2, () => { for (const o of [-1.45, 1.45]) { const line = circle(r + o, n); rail(m, line, y, true, 0); } });
    // A bridge from the ring to a door in the rock.
    const out = Math.sqrt((r - 1.4) ** 2 - MX * MX), wall = MZ - DEEP; m.section('walks', 1e9, 2, () => { m.use('planks', 0xa08868, { dirt: 0.2 }).box(MX - 1.3, y - 0.3, -out, MX + 1.3, y + 0.005, wall, 0.02); m.light(SUN, 2.6, 3); for (const s of [-1, 1]) m.box(MX + s * 1.31, y - 0.14, -out, MX + s * 1.34, y - 0.06, wall, 0); }); m.section('rails', 340, 2, () => { for (const s of [-1.25, 1.25]) rail(m, [[MX + s, -out], [MX + s, wall - 0.4]], y, false, 0); }); portal(m, MX, y, wall, 180);
  }
}
/** How far from the mountain's middle its doors stand, on the side away from the lake. */
export const DEEP = 23.5;
/** A frame of pale concrete in the rock, for elevator doors. */
function portal(m: Mason, x: number, y: number, z: number, turn: number, deep = 6): void {
  m.section('portals', 600, 1.4, () => m.put(x, y, z, turn, () => { m.use('concrete', 0xb8bab4, { dirt: 0.25 }).box(-2.1, -0.3, -deep, 2.1, 3.5, 0, 0.05); m.light(TEAL, 3, 5).box(-1.9, 3.16, 0, 1.9, 3.24, 0.05, 0, 'z'); }));
}

/** What the mountain hides: a round cave with a pool that glows, behind the large fall. The way in from the path is on the other side. */
function cave(m: Mason): void {
  const r = (a: number, y: number): number => 11.5 * Math.sqrt(Math.max(0.0004, 1 - (y / 15) ** 2.4)) + 0.5 * saw(a * 4.1 + y * 0.5) + 0.4 * saw(a * 9.5), gap = (a: number): boolean => Math.abs(a - Math.PI) < 0.16 || Math.abs(a - FALL) < 0.16;
  m.section('cave', 260, 1.4, () => {
    const [na, ny] = [72, 18], ids: number[][] = []; m.use('granite', 0x5c6060, { dirt: 0.5, rough: 2 });
    for (let j = 0; j <= ny; j++) ids.push(Array.from({ length: na + 1 }, (_, i) => { const a = (i / na) * 6.2832, y = Math.sin(((j / ny) * Math.PI) / 2) * 14.98, q = r(a, y), l = Math.hypot(1, 0.6 * (y / 15)); return m.vertex(MX + Math.sin(a) * q, y, MZ + Math.cos(a) * q, -Math.sin(a) / l, (-0.6 * (y / 15)) / l, -Math.cos(a) / l, a * 11, y); }));
    for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const a = ((i + 0.5) / na) * 6.2832; if (gap(a) && j < 4) continue; m.face(ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]); }
    m.use('pebbles', 0x6c706c, { dirt: 0.4 }).plate(circle(12.4, 48, MX, MZ), 0.06, [circle(4.4, 32, MX, MZ)]); m.light(TEAL, 1.1, 14).plate(circle(4.45, 32, MX, MZ), 0.02); m.use('granite', 0x3c4244).lathe([[4.4, 0], [4.4, 0.3], [4.9, 0.3], [5.1, 0.05]], MX, 0, MZ, 32);
    // The two ways in, rough and as high as a door and a half.
    for (const a of [Math.PI, FALL]) m.put(MX, 0, MZ, (a * 180) / Math.PI, () => { m.use('granite', 0x545850, { dirt: 0.5, rough: 2 }); for (const s of [-1, 1]) m.sheet(1, 14, (u, t) => { const z = mix(10.6, 26, t), b = [s * (1.9 + 0.3 * saw(z * 0.7)), u ? 3.4 + 0.3 * saw(z) : 0, z] as P3; return b; }, true); m.sheet(1, 14, (u, t) => { const z = mix(10.6, 26, t); return [(u - 0.5) * 4.6, 3.5 + 0.3 * saw(z), z]; }, true); m.use('pebbles', 0x6c706c, { dirt: 0.5 }).box(-2.2, -0.2, 11, 2.2, 0.055, 26.5, 0, 'y'); });
    // Crystals, each with a light of its own.
    const rnd = dice(44); for (let k = 0; k < 34; k++) { const a = 0.95 + rnd() * 5.1; if (gap(a) || Math.abs(a - 1.571) < 0.3) continue; const q = 10.9 - rnd() * 1.2, h = (0.5 + rnd() * 2.2) * (Math.abs(a - Math.PI) < 0.4 ? 0.4 : 1); m.light([TEAL, PINK, 0xa880ff][k % 3], 1, 16).put(MX + Math.sin(a) * q, -0.1, MZ + Math.cos(a) * q, rnd() * 360, () => m.lathe([[0.16 * h, 0], [0.2 * h, 0.7 * h], [0, h]], 0, 0, 0, 6), rnd() * 40 - 20, rnd() * 40 - 20); }
  });
  portal(m, MX + 10.4, 0.06, MZ, -90, 3);
}

/** Trees by the hundred: giants near the mountain, palms at the lake, ferns under everything. */
function jungle(m: Mason): void {
  const rnd = dice(77), hill = (x: number, z: number): number => Math.hypot(x - MX, z - MZ), lake = (x: number, z: number): number => Math.hypot(x - 20, z - 20), free = (x: number, z: number, more = 0): boolean => { const r = Math.hypot(x, z); return r < FOOT - 4 && Math.abs(r - 54) > 2.6 + more && !(Math.abs(x - MX) < 3 + more && z < MZ) && hill(x, z) > 25 + more && lake(x, z) > 22 + more && !(Math.min(Math.abs(x), Math.abs(z)) < 4 && r > 48); };
  const fill = (part: string, many: number, tints: readonly number[], lo: number, hi: number, more = 0, near = (_x: number, _z: number): boolean => true): void => { for (let i = 0, k = 0; k < many && i < many * 9; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (FOOT - 3), [x, z] = [Math.sin(a) * r, Math.cos(a) * r]; if (!free(x, z, more) || !near(x, z)) continue; const s = lo + rnd() * (hi - lo); m.copy(part, x, soil(x, z) - 0.05, z, rnd() * 360, tints[Math.floor(rnd() * tints.length)], [s, s * (0.9 + rnd() * 0.25), s]); k++; } };
  fill('giant', 24, [0x2c4c28, 0x385828, 0x244422, 0x485f28], 0.85, 1.35, 1.2); fill('tree', 62, [0x385c2a, 0x44662c, 0x2c5028, 0x526a2a], 0.7, 1.2, 0.4); fill('palm', 46, [0x5c8c3c, 0x6c9c40, 0x4c7c38], 0.8, 1.5, 0.2, (x, z) => lake(x, z) < 34 || Math.hypot(x, z) > 50); fill('small', 60, [0x6c9438, 0x4c7c34, 0x8c9c3c], 0.7, 1.2);
  fill('fern', 900, [0x3c6a30, 0x345c2c, 0x4a7434, 0x2c5428], 0.8, 1.9); fill('bush', 420, [0x4c7c34, 0x3c6c30, 0x5c8c3c], 0.8, 1.8); fill('flower', 260, [0xff5090, 0xffa030, 0xc060ff, 0xff7050, 0xffe060], 0.6, 1.3);
  for (let k = 0; k < 90; k++) { const a = rnd() * 6.283, r = 20.5 + rnd() * 2.4, [x, z] = [20 + Math.sin(a) * r, 20 + Math.cos(a) * r]; if (hill(x, z) > 24) m.copy('reed', x, Math.max(-0.1, soil(x, z)), z, rnd() * 360, 0x6c9440); }
  // What hangs on the cliffs, and the meadow on top.
  for (let k = 0; k < 420; k++) { const a = rnd() * 6.283, y = 4 + rnd() * (TOP - 5); if (Math.abs(a - FALL) < 0.16) continue; const [x, , z] = rock(a, y, 0.1), s = 0.7 + rnd() * 1.3; m.copy(k % 4 ? 'fern' : k % 8 ? 'bush' : 'flower', x, y - 0.3, z, rnd() * 360, k % 8 ? [0x5c9440, 0x4c8438, 0x3c7434][k % 3] : [0xff5090, 0xffa030][k % 2], [s, s, s]); }
  for (let k = 0; k < 130; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 14, [x, z] = [MX + Math.sin(a) * r, MZ + Math.cos(a) * r], s = 0.7 + rnd() * 0.9; if (k < 7 && r > 7) m.copy('small', x, TOP + 0.3, z, rnd() * 360, 0x6c9438, [s, s, s]); else m.copy(k % 3 ? 'fern' : 'flower', x, TOP + 0.5, z, rnd() * 360, k % 3 ? 0x6c9c40 : [0xffe060, 0xff90c0, 0xf0f0ff][k % 3], [s, s, s]); }
  for (let k = 0; k < 150; k++) { const a = rnd() * 6.283, r = 24 + rnd() * 34; m.copy('fly', Math.sin(a) * r, 1 + rnd() * 9, Math.cos(a) * r); }
}

/** Mushrooms and lilies that shine by themselves, as on some nights in real forests, only more. */
function glow(m: Mason): void {
  for (const [k, c] of [TEAL, PINK, 0xa880ff].entries()) m.part(`shroom ${k}`, 260, () => m.fine(9, () => { for (const [x, z, s] of [[0, 0, 1], [0.34, 0.16, 0.62], [-0.2, 0.32, 0.46]] as const) { m.use('paint', 0xd8e8e0, { dirt: 0 }).tube([[x, -0.1, z], [x * 1.1, s * 0.5, z * 1.1]], 0.05 * s, 6, 0, false); m.light(c, 2.2, 6).lathe([[0.05 * s, 0.46 * s], [0.34 * s, 0.4 * s], [0.3 * s, 0.54 * s], [0.14 * s, 0.68 * s], [0, 0.72 * s]], x * 1.1, 0, z * 1.1, 10); } }), 'same');
  m.part('lily', 200, () => m.fine(9, () => { m.use('paint', 0x3c6a34, { kind: 'leaf', dirt: 0 }).spin([[0.9, 0.02], [0, 0]], 0, 0, 0, 16, 20, 345); m.light(PINK, 2, 4); for (let k = 0; k < 7; k++) { const a = k * 0.898; m.quad([0, 0.05, 0], [Math.sin(a - 0.3) * 0.2, 0.2, Math.cos(a - 0.3) * 0.2], [Math.sin(a) * 0.34, 0.36, Math.cos(a) * 0.34], [Math.sin(a + 0.3) * 0.2, 0.2, Math.cos(a + 0.3) * 0.2], true); } }), 'same');
  const rnd = dice(91); for (let k = 0; k < 170; k++) { const a = rnd() * 6.283, r = 24 + rnd() * 37, [x, z] = [Math.sin(a) * r, Math.cos(a) * r]; if (Math.abs(r - 54) < 2.6 || Math.hypot(x - 20, z - 20) < 22 || Math.hypot(x - MX, z - MZ) < 26) continue; const s = 0.7 + rnd() * 1.5; m.copy(`shroom ${k % 3}`, x, soil(x, z), z, rnd() * 360, 0xffffff, [s, s, s]); }
  for (let k = 0; k < 46; k++) { const a = rnd() * 6.283, r = 6 + rnd() * 12; const [x, z] = [20 + Math.sin(a) * r, 20 + Math.cos(a) * r]; if (Math.hypot(x - MX, z - MZ) < 33) continue; const s = 0.7 + rnd() * 0.9; m.copy('lily', x, -0.1, z, rnd() * 360, 0xffffff, [s, s, s]); }
}

/** The weather: a small sun that hangs under the crown, a ring of cloud around the mountain's head, and rain that falls out of it on one side. */
function sky(m: Mason): void {
  m.section('sun', 1e9, 2, () => { m.light(SUN, 5, 44).lathe(Array.from({ length: 9 }, (_, i): [number, number] => { const a = -1.571 + (i / 8) * 3.1416; return [Math.max(0, Math.cos(a) * 3.4), Math.sin(a) * 3.4]; }), 14, 94, 14, 22); m.use('steel', 0xd0d4d6, { rough: 0.6 }); for (let k = 0; k < 3; k++) m.put(14, 94, 14, k * 60, () => m.tube(circle(4.6, 40).map(([u, w]): P3 => [u, w, 0]).concat([[0, 4.6, 0]]), 0.14, 6, 0, false)); for (const [a, b] of [[10, 0], [-6, 9], [-4, -10]]) m.tube([[14, 98.4, 14], [14 + a, 108, 14 + b]], 0.08, 5); });
  for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.4, h = 84, o = Math.sqrt(R * R - (h - CY) ** 2) - 1.6; m.section('sun', 1e9, 2, () => m.flood(Math.sin(a) * o, h, Math.cos(a) * o, [-Math.sin(a), -2.2, -Math.cos(a)], k % 3 ? MOON : SUN, 2600, 1.4)); }
  m.copy('red', 0, CY + R + 1, 0); m.section('portals', 600, 1.4, () => m.put(MX, TOP + 0.9, MZ - 8, 0, () => { m.use('concrete', 0xb8bab4, { dirt: 0.25 }).box(-1.7, -0.6, -2.6, 1.7, 3.2, 0, 0.05); m.light(TEAL, 3, 5).box(-1.6, 2.92, 0, 1.6, 3, 0.05, 0, 'z'); m.use('paving', 0xa8a8a0).box(-2.2, -0.6, 0, 2.2, 0.06, 2.6, 0.03); }));
}

function people(m: Mason): void { for (const [who, x, z, t] of [['passer', 2.2, 50, 200], ['clerk', -1.6, 58, 180], ['cook', 33, 42, 220], ['courier', 54, 3, 80]] as const) m.place(who, x, 0.14, z, t); m.place('passer', Math.sin(0.4) * 47, 16.02, Math.cos(0.4) * 47, 200); }
