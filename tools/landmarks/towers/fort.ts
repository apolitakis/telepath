import type { Front } from '../../../src/lab/art/grow/glass.ts';
import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasDot, letters } from '../sketch.ts';

/** After the sound mirrors of Denge in Kent, the radars of Fylingdales and the sheds of Tempelhof: a base that listens to the city for people like you. */
const WHITE = 0xe4f0ff, AMBER = 0xffb050, RED = 0xff3428, GREEN = 0x70ffb0, DRAB = 0x59604a, CONC = 0x8b8d88, DARK = 0x2a2d2e;
const W = 184, HIGH = 7;
/** The ways through the wall: the main gate in the south, and one to the harbor. */
const GATE = 9, PIER = 11;
const HALLS = [-118, -62, -6] as const, HALL = { w: 23, z0: -168, z1: -104, high: 21 };
const TOWERS: readonly (readonly [number, number])[] = [[-172, -172], [-172, 172], [172, -172], [172, 172], [-172, 0], [30, 172]];
const PADS: readonly (readonly [number, number, number])[] = [[-92, -52, 17], [-40, -52, 17], [12, -52, 17]];
export const DISH = [126, -112] as const;

export function build(m: Mason): void {
  m.pen.dirt = 0.5;
  hasDot(m, 'dot', WHITE, 0.16, 14, 14); hasDot(m, 'amber', AMBER, 0.16, 12, 12); hasDot(m, 'red', RED, 0.3, 14, 7); hasDot(m, 'green', GREEN, 0.14, 11, 9);
  hasMast(m); hasTruck(m); hasCrate(m); hasShip(m);
  ground(m); wall(m); for (const [x, z] of TOWERS) tower(m, x, z);
  HALLS.forEach((x, k) => hall(m, x, k)); pads(m); ears(m); dish(m); domes(m); barracks(m); command(m); yard(m); silos(m);
}

function ground(m: Mason): void {
  m.section('ground', 1e9, 7, () => {
    m.use('asphalt', 0x3a3c3c, { kind: 'wet', dirt: 0.5 }).plate(rect(-188, -188, 188, 188), 0.01);
    m.use('grass', 0x3c4a2c, { dirt: 0.3 }); for (const [a, b, c, d] of [[-176, 40, -124, 168], [-176, -98, -128, -20], [60, -178, 176, -70]]) m.plate(rect(a, b, c, d), 0.05);
    m.use('concrete', 0x8e908c, { dirt: 0.5 }).plate(rect(-128, -100, 44, -20), 0.04);
    m.use('paint', 0xe8c040, { dirt: 0.5, rough: 1.2 }); for (const z of [-22, -98]) m.box(-126, 0, z - 0.15, 42, 0.05, z + 0.15, 0, 'yzZ');
    m.use('paint', 0xd8dcd8, { dirt: 0.6, rough: 1.2 }); for (let k = 0; k < 26; k++) m.box(-0.1, 0, 168 - k * 6, 0.1, 0.02, 171 - k * 6, 0, 'yxXzZ');
  });
}

/** Concrete between buttresses, wire on top, and lamps that look both ways. */
function wall(m: Mason): void {
  m.part('bay', 1e9, () => {
    m.use('panel', CONC, { dirt: 0.7 }).box(-6, 0, -0.35, 6, HIGH, 0.35, 0.03, 'y'); m.use('rawConcrete', 0x74766f, { dirt: 0.8 }).box(-0.4, 0, -0.9, 0.4, HIGH + 0.4, 0.9, 0.04, 'y').box(-6, HIGH, -0.5, 6, HIGH + 0.25, 0.5, 0.03);
    m.use('steel', 0x8c9090, { dirt: 0.5 }); for (const s of [-1, 1]) { for (const x of [-5.9, -2, 2]) m.tube([[x, HIGH + 0.2, 0], [x, HIGH + 1, 0], [x, HIGH + 1.7, s * 0.7]], 0.03, 5); for (const [y, z] of [[0.6, 0], [1, 0], [1.35, 0.35], [1.7, 0.7]]) m.tube([[-6, HIGH + y, z * s], [6, HIGH + y, z * s]], 0.012, 4, 0, false); }
  }, () => { m.use('panel', CONC).box(-6, 0, -0.4, 6, HIGH + 0.3, 0.4, 0, 'y'); });
  const run = (a: number, b: number, at: number, turn: number): void => { const n = Math.max(1, Math.round((b - a) / 12)), l = (b - a) / n; for (let k = 0; k < n; k++) { const t = a + (k + 0.5) * l, [x, z] = turn ? [at, t] : [t, at]; m.copy('bay', x, 0, z, turn, 0xffffff, [l / 12, 1, 1]); for (const s of [-0.95, 0.95]) m.copy(k % 3 ? 'dot' : 'amber', x + (turn ? s : 0), HIGH - 0.6, z + (turn ? 0 : s)); } if (turn) m.stop(at - 0.5, 0, a, at + 0.5, HIGH + 1.5, b); else m.stop(a, 0, at - 0.5, b, HIGH + 1.5, at + 0.5); };
  run(-W, W, -W, 0); run(-W, W, -W, 90); run(-W, -GATE, W, 0); run(GATE, W, W, 0); run(-W, -PIER, W, 90); run(PIER, W, W, 90);
  // The gate: two blocks with a bridge over the road, barriers, and teeth in the ground.
  m.section('gate', 1e9, 2.4, () => {
    m.use('panel', 0x7c7e78, { dirt: 0.6 }); m.solid(() => { for (const s of [-1, 1]) m.box(s * GATE, 0, 176, s * (GATE + 9), 10, 187, 0.05, 'y'); m.box(-GATE - 9, 10, 177, GATE + 9, 13.4, 186, 0.05); });
    m.use('painted', DARK); for (const s of [-1, 1]) m.box(s * GATE * 0.995, 1, 178, s * (GATE - 0.06), 3.4, 183, 0.02);
    m.light(WHITE, 5, 8).box(-GATE + 1, 9.9, 178, GATE - 1, 9.98, 178.3, 0, 'Y').box(-GATE + 1, 9.9, 185, GATE - 1, 9.98, 185.3, 0, 'Y');
    for (const s of [-1, 1]) { m.light(AMBER, 3, 4).box(s * (GATE + 2), 1.4, 187.01, s * (GATE + 7), 2.6, 187.04, 0, 'z'); m.use('painted', 0xe8e8e0).put(s * (GATE - 0.6), 1, 189 - 2, 0, () => m.box(0, 0, -0.06, -s * 7.6, 0.16, 0.06, 0.02), 0, -s * 38); m.use('painted', 0xd03020).box(s * (GATE - 0.9), 0, 186.7, s * (GATE - 0.3), 1.1, 187.3, 0.03, 'y'); }
  });
  letters(m, '潮見基地', 2.3, 0, 12.1, 186.05, 0, { color: WHITE, glow: 2.4, deep: 0.14, power: 1.2 }); letters(m, 'SHIOMI BASE', 0.9, 0, 10.55, 186.05, 0, { color: WHITE, glow: 2, deep: 0.1 });
  for (const s of [-1, 1]) letters(m, '立入禁止', 1.25, s * 30, 4.2, W + 0.42, 0, { color: RED, glow: 2.2, deep: 0.08 });
  for (const [z, turn] of [[-90, -90], [90, -90]] as const) letters(m, '立入禁止', 1.5, -W - 0.42, 4.2, z, turn, { color: RED, glow: 2.2, deep: 0.08 });
}

/** A cabin on four legs, a lamp that looks for you, and a deck around it to land on. */
function tower(m: Mason, x: number, z: number): void {
  m.section('towers', 1e9, 2.4, () => m.put(x, 0, z, 0, () => {
    m.use('metal', 0x50564c, { dirt: 0.5, metal: 0.3, rough: 1.3 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { m.beam([a * 3.2, 0, b * 3.2], [a * 2.2, 17, b * 2.2], 0.35, 0.35, 0.08); m.pillar(0.4, a * 2.8, b * 2.8, 0, 17); }
    for (let k = 0; k < 4; k++) { const [p, q, y] = [3.2 - k * 0.25, 2.95 - k * 0.25, k * 4.25]; for (const s of [-1, 1]) m.beam([-p, y, s * p], [q, y + 4.25, s * q], 0.14, 0.14).beam([s * p, y, p], [s * q, y + 4.25, -q], 0.14, 0.14); }
    m.solid(() => { m.use('checker', 0x555a52, { dirt: 0.5 }).box(-4, 16.8, -4, 4, 17, 4, 0.02); m.use('corrugated', DRAB, { dirt: 0.4 }); for (const s of [-1, 1]) m.box(-2.6, 17, s * 2.6 - 0.08, 2.6, 18.1, s * 2.6 + 0.08, 0.02); m.box(-2.68, 17, -2.6, -2.52, 18.1, 2.6, 0.02); m.use('metal', 0x3c4238, { metal: 0.3, rough: 1.3 }).box(-3.6, 20, -3.6, 3.6, 20.3, 3.6, 0.05); });
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.beam([a * 2.6, 17, b * 2.6], [a * 2.6, 20, b * 2.6], 0.18, 0.18);
    m.use('steel', 0x9a9e98); for (const s of [-1, 1]) m.tube([[-3.9, 18, s * 3.9], [3.9, 18, s * 3.9]], 0.035, 6).tube([[s * 3.9, 18, -3.9], [s * 3.9, 18, 3.9]], 0.035, 6);
    m.light(WHITE, 4, 7).box(-1.4, 19.9, -0.1, 1.4, 19.98, 0.1, 0, 'Y');
    // The big lamp on its roof.
    const out = Math.atan2(-x, -z) + 0.6; m.flood(0, 21.6, 0, [Math.sin(out), -0.24, Math.cos(out)], WHITE, 2600, 1.5); m.use('metal', DARK).pillar(0.3, 0, 0, 20.3, 21.2).lathe([[0.5, 20.3], [0.2, 20.6], [0.2, 21.2], [0, 21.2]], 0, 0, 0, 10);
  }));
  m.copy('red', x, 22.9, z); for (const a of [-1, 1]) for (const b of [-1, 1]) m.copy('amber', x + a * 3.9, 16.6, z + b * 3.9);
  if (x < 0) m.place('guard', x + 3.3, 17.02, z + 1, 90);
}

/** A hangar under a barrel of corrugated steel, its doors open. */
function hall(m: Mason, x: number, k: number): void {
  const { w, z0, z1, high } = HALL, n = 18, up = (i: number, r = 1): P3 => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * w * r, Math.sin(a) * (high - 5) * r + 5, 0]; };
  m.section(`hall ${k}`, 1e9, 3, () => m.put(x, 0, 0, 0, () => {
    for (let i = 0; i < n; i++) { const [a, b] = [up(i), up(i + 1)]; m.use('corrugated', 0x6a7064, { dirt: 0.5 }).quad([a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0]); m.use('corrugated', 0x8c9288, { dirt: 0.3 }).quad([b[0] * 0.985, b[1] - 0.2, z1], [a[0] * 0.985, a[1] - 0.2, z1], [a[0] * 0.985, a[1] - 0.2, z0], [b[0] * 0.985, b[1] - 0.2, z0]); const y = Math.max(a[1], b[1]); m.stop(Math.min(a[0], b[0]) - 0.1, Math.min(a[1], b[1]) - 0.5, z0, Math.max(a[0], b[0]) + 0.1, y, z1); }
    for (const s of [-1, 1]) m.solid(() => m.use('panel', 0x7c7e78, { dirt: 0.6 }).box(s * w, 0, z0, s * (w - 0.5), 5, z1, 0.03, 'y'));
    for (let j = 0; j <= 6; j++) { const z = z0 + 1 + (j * (z1 - z0 - 2)) / 6; m.use('metal', 0x4c5248, { metal: 0.3, rough: 1.3 }).tube(Array.from({ length: n + 1 }, (_, i): P3 => { const p = up(i, 0.955); return [p[0], p[1], z]; }), 0.26, 6, 0, false); }
    // The back is shut but for a strip of glass, and the front has its doors pushed to the sides.
    const back: P2[] = Array.from({ length: n + 1 }, (_, i): P2 => { const p = up(i); return [p[0], -p[1]]; }); m.use('corrugated', 0x6a7064, { dirt: 0.5 }).put(0, 0, z0, 0, () => m.plate([...back, [w, 0], [-w, 0]], 0.2).plate([...back, [w, 0], [-w, 0]], 0, [], false), 90); m.stop(-w, 0, z0 - 0.2, w, high, z0 + 0.3);
    m.solid(() => { for (const s of [-1, 1]) { m.use('corrugated', 0x59604a, { dirt: 0.5 }).box(s * 15, 0, z1 - 0.9, s * (w - 0.3), 11, z1 - 0.6, 0.02, 'y'); m.box(s * 16, 0, z1 - 1.5, s * (w - 0.3), 11.4, z1 - 1.2, 0.02, 'y'); } });
    m.use('concrete', 0x9a9c98, { kind: 'polished', dirt: 0.3 }).plate(rect(-w + 0.5, z0 + 0.2, w - 0.5, z1), 0.06);
    m.use('paint', 0xe8c040, { dirt: 0.5 }).box(-14.6, 0, z0 + 4, -14.3, 0.075, z1, 0, 'yzZ').box(14.3, 0, z0 + 4, 14.6, 0.075, z1, 0, 'yzZ');
    for (let j = 0; j < 5; j++) for (const s of [-8, 8]) m.light(WHITE, 7, 10).box(s - 2.4, high - 5.1, z0 + 8 + j * 12, s + 2.4, high - 5, z0 + 8.5 + j * 12, 0, 'Y');
  }));
  letters(m, '格納庫' + '一二三'[k], 2.6, x, high - 3.6, z1 + 0.1, 0, { color: WHITE, glow: 1.8, deep: 0.12 });
  m.section(`lintel ${k}`, 1e9, 3, () => m.put(x, 0, 0, 0, () => { const top: P2[] = Array.from({ length: n + 1 }, (_, i): P2 => { const p = up(i); return [p[0], -p[1]]; }).filter((p) => -p[1] > 12.4); m.use('corrugated', 0x59604a, { dirt: 0.5 }).put(0, 0, z1, 0, () => m.plate([...top, [top.at(-1)![0], -12.2], [top[0][0], -12.2]], 0).plate([...top, [top.at(-1)![0], -12.2], [top[0][0], -12.2]], -0.3, [], false), 90); m.stop(-17, 12.2, z1 - 0.3, 17, 17, z1); }));
  for (let j = 0; j < 9; j++) { const a = Math.PI * (j / 8); m.copy('amber', x + Math.cos(a) * (w + 0.3), Math.sin(a) * (high - 5) + 5.2, z1); }
  // What is kept there.
  if (k === 0) { m.copy('ship', x, 0.06, -138, 0, 0x4a5248); m.copy('truck', x + 17, 0.06, -116, 180); } else if (k === 1) { for (let i = 0; i < 6; i++) m.copy('truck', x - 11 + (i % 3) * 11, 0.06, i < 3 ? -152 : -126, 0); } else rocket(m, x);
  const rnd = dice(k + 5); for (let i = 0; i < 16; i++) { const [cx, cz, t] = [x + (i % 2 ? 19.5 : -19.5), HALL.z0 + 4 + Math.floor(i / 2) * 7, rnd() * 8 - 4]; m.copy('crate', cx, 0.06, cz, t, [0x59604a, 0x6c6248, 0x4c565c][i % 3]); m.stop(cx - 1, 0, cz - 1, cx + 1, 1.5, cz + 1); if (i % 3 === 0) m.copy('crate', cx + 0.2, 1.46, cz, t + 9, 0x59604a); }
}
/** On a cart in the third hall: a rocket with a glass head, and a chair in it. */
function rocket(m: Mason, x: number): void {
  m.section('rocket', 600, 1.6, () => m.put(x, 3.6, -136, 0, () => {
    m.put(0, 0, 0, 0, () => { m.use('metal', 0xd8dcd8, { metal: 0.3, rough: 0.8, dirt: 0.15 }).lathe([[0, -14], [1.1, -14], [1.5, -12.6], [1.5, 7], [1.3, 9.4]], 0, 0, 0, 26); m.use('metal', RED, { metal: 0.2 }).lathe([[1.52, 2], [1.54, 2], [1.54, 3.4], [1.52, 3.4]], 0, 0, 0, 26); m.light(0xb8e8ff, 1.6, 4).lathe([[1.3, 9.4], [1, 11.2], [0.5, 12.6], [0, 13]], 0, 0, 0, 20); }, 90);
    for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; m.use('metal', 0x2c3032).beam([Math.cos(a) * 1.4, Math.sin(a) * 1.4, -12], [Math.cos(a) * 3, Math.sin(a) * 3, -13.6], 0.1, 2.6); }
    for (const z of [-9, 0, 6]) m.use('painted', 0xe0b020, { dirt: 0.4 }).box(-1.7, -2.9, z - 0.3, 1.7, -1.2, z + 0.3, 0.05).box(-2.2, -3.3, z - 1, 2.2, -2.9, z + 1, 0.05);
  })); m.stop(x - 1.5, 0, -150, x + 1.5, 5.1, -124);
}

function pads(m: Mason): void {
  for (const [x, z, r] of PADS) m.section('pads', 1e9, 3, () => {
    m.use('asphalt', 0x2c2e2e, { kind: 'wet', dirt: 0.3 }).plate(circle(r, 36, x, z), 0.07); m.use('paint', 0xe8ecec, { dirt: 0.3 }).plate(circle(r - 1, 48, x, z), 0.085, [circle(r - 1.5, 48, x, z)]);
    m.box(x - 3.4, 0, z - 4, x - 2.4, 0.09, z + 4, 0, 'yxXzZ').box(x + 2.4, 0, z - 4, x + 3.4, 0.09, z + 4, 0, 'yxXzZ').box(x - 2.4, 0, z - 0.5, x + 2.4, 0.09, z + 0.5, 0, 'yxXzZ');
  });
  for (const [x, z, r] of PADS) for (let i = 0; i < 20; i++) m.copy(i % 5 ? 'green' : 'dot', x + Math.sin(i * 0.314) * (r - 0.3), 0.2, z + Math.cos(i * 0.314) * (r - 0.3));
  m.copy('ship', PADS[0][0], 0.1, PADS[0][1], 24, 0x525a50); m.copy('ship', PADS[2][0], 0.1, PADS[2][1], -38, 0x525a50);
  for (const k of [0, 2]) { const [x, z] = PADS[k]; m.stop(x - 2, 0, z - 6, x + 2, 4.2, z + 6).stop(x - 8, 2.6, z - 2, x + 8, 3.6, z + 2); }
  // One is always up, and goes around over the wall.
  m.movers.push({ part: 'ship', path: Array.from({ length: 24 }, (_, i): P3 => { const a = (i / 24) * 6.283; return [Math.sin(a) * 150, 58 + Math.sin(a * 2) * 5, Math.cos(a) * 130]; }), seconds: 74, phase: 0, turn: 0, round: true, tint: 0x3c443c });
}

/** An aircraft with four fans, somewhat larger than a bus. Looks along +z. */
function hasShip(m: Mason): void {
  const body = (fine: boolean) => (): void => {
    const n = fine ? 18 : 8, r: readonly (readonly [number, number, number, number])[] = [[-7.4, 0.3, 0.3, 2.9], [-6, 0.9, 0.9, 2.5], [-2.5, 1.5, 1.35, 2.1], [2, 1.6, 1.4, 1.95], [5, 1.2, 1.1, 1.8], [6.9, 0.5, 0.5, 1.5]];
    m.use('metal', 0xffffff, { metal: 0.25, rough: 1.1, dirt: 0.4 }).sheet(n, r.length * (fine ? 3 : 1) - 1, (s, t) => { const q = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(q)), k = q - i, [z, w, h, y] = r[i].map((v, c) => v + (r[i + 1][c] - v) * k), a = -s * 6.283, c = Math.cos(a), d = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.7 * w, y + Math.sign(d) * Math.abs(d) ** 0.7 * h, z]; });
    m.use('painted', 0x0c1014, { rough: 0.2 }).put(0, 2.5, 4.4, 0, () => m.box(-0.95, -0.1, -1.4, 0.95, 0.62, 1.1, 0.25), 18);
    for (const s of [-1, 1]) for (const z of [-3.4, 2.8]) {
      m.use('metal', 0xffffff, { metal: 0.25, rough: 1.1, dirt: 0.4 }).box(s * 1.2, 2.5, z - 0.5, s * 4.6, 2.8, z + 0.5, 0.06); m.use('metal', 0x2c3030, { metal: 0.3 }).lathe([[1.9, 2.1], [2.2, 2.1], [2.25, 2.9], [1.9, 3.1]], s * 6, 0, z, fine ? 26 : 10).lathe([[0, 2.3], [0.4, 2.3], [0.4, 2.9], [0, 3.1]], s * 6, 0, z, 10);
      if (fine) { m.use('steel', 0x6c7070); for (let k = 0; k < 7; k++) { const a = k * 0.898; m.beam([s * 6, 2.6, z], [s * 6 + Math.sin(a) * 1.9, 2.66, z + Math.cos(a) * 1.9], 0.24, 0.03); } } m.light(0xff8a40, 2, 1).lathe([[1.7, 2.14], [1.88, 2.14], [1.88, 2.2], [1.7, 2.2]], s * 6, 0, z, 20);
      m.light(s > 0 ? GREEN : RED, 9, 2).box(s * 8.16, 2.5, z - 0.1, s * 8.28, 2.64, z + 0.1, 0);
    }
    m.use('painted', 0x202422); for (const s of [-1, 1]) m.box(s * 1.3, 0, -3.4, s * 1.5, 0.2, 3.4, 0.05).beam([s * 0.9, 1.1, -2], [s * 1.4, 0.1, -2], 0.14, 0.14).beam([s * 0.9, 1.1, 2], [s * 1.4, 0.1, 2], 0.14, 0.14);
    m.light(WHITE, 16, 6).box(-0.34, 0.95, 5.9, 0.34, 1.15, 6.3, 0.02); m.use('painted', 0x181a1a).tube([[0, 0.8, 4.6], [0, 0.7, 7]], 0.11, 8);
  };
  m.part('ship', 260, body(true), body(false));
}
/** An armored truck with six wheels. Looks along +z. */
function hasTruck(m: Mason): void {
  m.part('truck', 160, () => {
    m.use('metal', DRAB, { metal: 0.15, rough: 1.2, dirt: 0.6 }); m.box(-1.3, 0.9, -3.6, 1.3, 2.7, 1.3, 0.12).box(-1.25, 0.8, 1.2, 1.25, 2, 3.5, 0.16); m.put(0, 2, 1.3, 0, () => m.box(-1.2, 0, -0.06, 1.2, 1, 0.06, 0.04), 38);
    m.use('painted', 0x0c1014, { rough: 0.2 }).put(0, 2.08, 1.42, 0, () => m.box(-1, 0.1, -0.05, 1, 0.66, 0.05, 0.02), 38); m.use('metal', 0x3c4238, { metal: 0.2, rough: 1.2 }).lathe([[0.8, 2.7], [0.7, 3.2], [0, 3.3]], 0, 0, -0.8, 14).box(-0.08, 2.95, -0.4, 0.08, 3.1, 1.9, 0.03);
    for (const x of [-1.2, 1.2]) for (const z of [-2.7, -1.1, 2.4]) m.put(x, 0.58, z, 0, () => m.use('painted', 0x141516, { dirt: 0.8 }).lathe([[0, -0.2], [0.5, -0.2], [0.58, -0.1], [0.58, 0.1], [0.5, 0.2], [0, 0.2]], 0, 0, 0, 16), 0, 90);
    m.light(WHITE, 8, 3).box(-1, 1.2, 3.5, -0.6, 1.4, 3.53, 0, 'z').box(0.6, 1.2, 3.5, 1, 1.4, 3.53, 0, 'z'); m.light(RED, 5, 1).box(-1.1, 1.6, -3.63, -0.8, 1.8, -3.6, 0, 'Z').box(0.8, 1.6, -3.63, 1.1, 1.8, -3.6, 0, 'Z');
  }, () => m.use('metal', DRAB, { metal: 0.15, rough: 1.2 }).box(-1.3, 0.3, -3.6, 1.3, 2.7, 1.5, 0).box(-1.25, 0.3, 1.2, 1.25, 2, 3.5, 0));
}
function hasCrate(m: Mason): void {
  m.part('crate', 130, () => { m.use('painted', 0xffffff, { dirt: 0.5 }).box(-0.9, 0.06, -0.9, 0.9, 1.4, 0.9, 0.04); for (const x of [-0.6, 0.6]) m.box(x - 0.08, 0, -0.95, x + 0.08, 1.45, 0.95, 0.02); m.use('paint', 0xe8e8d8).box(-0.3, 0.6, 0.9, 0.3, 0.9, 0.912, 0, 'z'); }, () => m.use('painted', 0xffffff).box(-0.9, 0, -0.9, 0.9, 1.4, 0.9, 0));
}
function hasMast(m: Mason): void {
  m.part('mast', 1e9, () => { m.use('metal', 0xd8d4cc, { metal: 0.2, dirt: 0.4 }); for (let k = 0; k < 8; k++) { m.use('metal', k % 2 ? 0xc83828 : 0xd8d4cc, { metal: 0.2, dirt: 0.4 }); const [y0, y1] = [k * 7, (k + 1) * 7], [a, b] = [1.2 - k * 0.12, 1.08 - k * 0.12]; for (const [s, c] of [[0, 1], [0.866, -0.5], [-0.866, -0.5]]) m.tube([[s * a, y0, c * a], [s * b, y1, c * b]], 0.09, 5, 0, false); for (const [s, c, u, v] of [[0, 1, 0.866, -0.5], [0.866, -0.5, -0.866, -0.5], [-0.866, -0.5, 0, 1]]) m.tube([[s * a, y0, c * a], [u * b, y1, v * b]], 0.05, 4, 0, false); } m.use('steel', 0x9a9e98).tube([[0, 56, 0], [0, 63, 0]], 0.06, 5); }, 'same');
}

/** Three ears of concrete that listen to the city. A man sits in front of each with a horn on a stalk, as they did for the sound of engines. Now it's for the sound of thoughts. */
function ears(m: Mason): void {
  [[-152, 146, 11, 0], [-150, 108, 14, 1], [-152, 66, 11, 2]].forEach(([x, z, r]) => m.section('ears', 1e9, 2, () => m.put(x, 0, z, -90, () => {
    const c = r * 0.92, deep = (p: number): number => -r * 0.42 * (1 - p * p);
    // The dish, sunk into a block that leans back.
    m.use('rawConcrete', 0x9a9a92, { dirt: 0.8 }).sheet(40, 9, (s, t) => { const a = -s * 6.283; return [Math.cos(a) * r * 0.86 * t, c + Math.sin(a) * r * 0.86 * t, deep(t) - 0.6]; });
    const ringed = circle(r * 0.86, 40).map(([u, w]): P2 => [u, w - c]); m.put(0, 0, -0.6, 0, () => m.plate([[-r, 0], [r, 0], [r, -c - r * 0.45], [r * 0.45, -c - r], [-r * 0.45, -c - r], [-r, -c - r * 0.45]], 0, [ringed]), 90);
    m.use('rawConcrete', 0x84847c, { dirt: 0.9 }); for (const [a, b, h] of [[r, r, c + r * 0.45]] as const) { m.quad([a, 0, -0.6], [a, 0, -r * 0.9], [b, h, -r * 0.5], [b, h, -0.6]); m.quad([-a, 0, -r * 0.9], [-a, 0, -0.6], [-b, h, -0.6], [-b, h, -r * 0.5]); m.quad([a, h, -0.6], [a, h, -r * 0.5], [r * 0.45, c + r, -r * 0.4], [r * 0.45, c + r, -0.6]).quad([-a, h, -r * 0.5], [-a, h, -0.6], [-r * 0.45, c + r, -0.6], [-r * 0.45, c + r, -r * 0.4]).quad([-r * 0.45, c + r, -0.6], [r * 0.45, c + r, -0.6], [r * 0.45, c + r, -r * 0.4], [-r * 0.45, c + r, -r * 0.4]); m.quad([r, 0, -r * 0.9], [-r, 0, -r * 0.9], [-r, h, -r * 0.5], [r, h, -r * 0.5]).quad([r, h, -r * 0.5], [-r, h, -r * 0.5], [-r * 0.45, c + r, -r * 0.4], [r * 0.45, c + r, -r * 0.4]); }
    m.stop(-r, 0, -r * 0.9, r, c - r * 0.5, -r * 0.3).stop(-r, 0, -r * 0.6, r, c + r * 0.45, -r * 0.42).stop(-r, 0, -r * 0.5, -r * 0.84, c + r * 0.45, -0.6).stop(r * 0.84, 0, -r * 0.5, r, c + r * 0.45, -0.6).stop(-r * 0.45, c + r * 0.84, -r * 0.5, r * 0.45, c + r, -0.6);
    // The horn and its chair.
    m.use('metal', 0x3c4238, { metal: 0.3 }).tube([[0, 0, r * 0.55], [0, c - 1, r * 0.55], [0, c, r * 0.3]], 0.16, 8, 1).put(0, c, r * 0.3, 0, () => m.lathe([[0.2, 0], [0.3, 0.5], [0.9, 1.4], [0.86, 1.4], [0.2, 0.5]], 0, 0, 0, 18), -90);
    m.light(GREEN, 4, 5).lathe([[0, 0], [0.16, 0.16], [0, 0.32]], 0, c - 0.2, r * 0.3, 8); m.solid(() => m.use('rawConcrete', 0x74766f).box(-2, 0, r * 0.5, 2, 0.5, r * 0.5 + 3, 0.04, 'y'));
    m.flood(-r * 0.8, 0.6, r * 0.9, [0.5, 0.7, -1], WHITE, 800, 0.7); m.flood(r * 0.8, 0.6, r * 0.9, [-0.5, 0.7, -1], 0xb0ffe0, 900, 0.7);
  })));
  for (const z of [146, 108, 66]) m.place('guard', -160 - 2, 0.5, z, -90);
}

/** The large radar. It turns, and its shadow goes over the base once in forty seconds. */
function dish(m: Mason): void {
  const [x, z] = DISH;
  m.section('dish', 1e9, 2.6, () => {
    m.use('panel', 0x84867f, { dirt: 0.6 }).lathe([[11, 0], [9, 3], [7, 18], [7.6, 20], [0, 20]], x, 0, z, 24); m.pillar(8.5, x, z, 0, 20); m.use('checker', 0x555a52).slab(circle(10, 24, x, z), 19.7, 20, [], true); m.pillar(10, x, z, 19.7, 20);
    m.light(WHITE, 3, 4).lathe([[9.96, 19.2], [10.04, 19.2], [10.04, 19.4], [9.96, 19.4]], x, 0, z, 24);
    for (let k = 0; k < 4; k++) m.flood(x + Math.sin(k * 1.571 + 0.6) * 17, 0.6, z + Math.cos(k * 1.571 + 0.6) * 17, [-Math.sin(k * 1.571 + 0.6) * 0.7, 1, -Math.cos(k * 1.571 + 0.6) * 0.7], WHITE, 3600, 1);
  });
  m.part('dish', 1e9, () => m.fine(3, () => {
    m.use('metal', 0x50564c, { metal: 0.3, rough: 1.3, dirt: 0.4 }); for (const s of [-1, 1]) m.box(s * 3.4, 0, -2.4, s * 4.6, 11, 2.4, 0.1); m.box(-4.6, 0, -2.6, 4.6, 1.6, 2.6, 0.1);
    m.put(0, 11, 0, 0, () => {
      const R = 16, q = (t: number): number => t * t * 4.6 + 1.6;
      m.use('metal', 0xd4d8d6, { metal: 0.1, rough: 1.1, dirt: 0.35 }).sheet(48, 10, (s, t) => { const a = -s * 6.283; return [Math.cos(a) * R * t, Math.sin(a) * R * t, q(t)]; }); m.use('metal', 0x8c918c, { metal: 0.2, rough: 1.2, dirt: 0.5 }).sheet(48, 10, (s, t) => { const a = s * 6.283; return [Math.cos(a) * R * t, Math.sin(a) * R * t, q(t) - 0.2]; });
      m.use('metal', 0x6a7064, { metal: 0.3, rough: 1.2 }); for (let k = 0; k < 16; k++) { const a = k * 0.3927; m.tube([0, 0.33, 0.66, 1].map((t): P3 => [Math.cos(a) * R * t, Math.sin(a) * R * t, q(t) - 0.5 - (1 - t) * 1.6]), 0.14, 5, 0, false); } for (const t of [0.4, 0.7, 1]) m.tube(circle(R * t, 48).map(([u, w]): P3 => [u, w, q(t) - 0.35]), 0.12, 5, 0, false);
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 1.571; m.tube([[Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8, q(0.8)], [0, 0, 15]], 0.18, 6); } m.box(-0.9, -0.9, 14, 0.9, 0.9, 16, 0.2); m.light(RED, 12, 5).lathe([[0, -0.3], [0.3, 0], [0, 0.3]], 0, 1.3, 15, 8);
    }, -22);
  }), 'same');
  m.movers.push({ part: 'dish', path: Array.from({ length: 16 }, (_, i): P3 => [x + Math.sin(i * 0.3927) * 0.06, 20, z + Math.cos(i * 0.3927) * 0.06]), seconds: 42, phase: 0, turn: 90, round: true });
}

/** Two white balls with smaller dishes inside. */
function domes(m: Mason): void {
  for (const [x, z, r] of [[92, -156, 9], [152, -152, 11]] as const) m.section('domes', 1e9, 2, () => {
    m.use('panel', 0x84867f, { dirt: 0.5 }).lathe([[r * 0.8, 0], [r * 0.8, 4], [0, 4]], x, 0, z, 24); m.pillar(r * 0.8, x, z, 0, 4);
    m.use('paint', 0xe4eaea, { dirt: 0.25, rough: 1.1 }).lathe(Array.from({ length: 15 }, (_, i): [number, number] => { const a = -0.95 + (i / 14) * 2.52; return [Math.max(0, Math.cos(a) * r), 4 + r * 0.8 + Math.sin(a) * r]; }), x, 0, z, 30);
    m.use('painted', 0x9aa4a4); for (let k = 0; k < 10; k++) { const a = k * 0.628; m.tube(Array.from({ length: 12 }, (_, i): P3 => { const b = -0.9 + (i / 11) * 2.4, c = Math.cos(b) * r * 1.004; return [x + Math.sin(a + i * 0.06) * c, 4 + r * 0.8 + Math.sin(b) * r * 1.004, z + Math.cos(a + i * 0.06) * c]; }), 0.05, 4, 0, false); }
    for (const [k, h] of [[0.75, 0], [1, 0.3], [0.85, 1], [0.5, 1.4]] as const) m.pillar(r * k, x, z, 4 + r * h, 4 + r * (h + 0.45));
    for (let k = 0; k < 3; k++) m.flood(x + Math.sin(k * 2.1) * (r + 5), 0.5, z + Math.cos(k * 2.1) * (r + 5), [-Math.sin(k * 2.1) * 0.5, 1, -Math.cos(k * 2.1) * 0.5], 0xc8e4ff, 360, 0.6);
  });
}

const ROOMS: Front = { bay: 3, floor: 3.2, kind: 1, seed: 71, awake: 0.45, far: 0, wall: 0x666a60, post: 0.4, slab: 0.5 } as Front;
function barracks(m: Mason): void {
  for (let k = 0; k < 4; k++) { const [x0, x1, z0, z1, h] = [70, 158, 58 + k * 28, 72 + k * 28, 9.6];
    m.section('barracks', 1e9, 3, () => { m.solid(() => { m.use('panel', 0x7c8074, { dirt: 0.6 }).box(x0, 0, z0, x1, 1, z1, 0.03, 'y'); m.use('rawConcrete', 0x6c6e66).box(x0 - 0.4, h + 1, z0 - 0.4, x1 + 0.4, h + 1.6, z1 + 0.4, 0.05); }); m.stop(x0, 0, z0, x1, h + 1.6, z1); });
    for (const [a, b] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]] as const) m.glass([a[0], 1, a[1]], [b[0], 1, b[1]], [b[0], h + 1, b[1]], [a[0], h + 1, a[1]], ROOMS, k * 40, 0);
    for (let i = 0; i < 9; i++) m.copy('dot', x0 + 5 + i * 10, 3.6, z1 + 0.3); letters(m, '一二三四'[k], 3.4, x0 - 0.06, 6, (z0 + z1) / 2, -90, { color: AMBER, glow: 2, deep: 0.1 });
  }
}

/** A hill of concrete with a slit for eyes. The war room is under it: the whole city on a table, in light. */
const ROOM = { x0: -38, z0: 62, x1: 38, z1: 118, high: 11 };
function command(m: Mason): void {
  const { x0, z0, x1, z1, high } = ROOM, s = 9;
  m.section('command', 1e9, 2.6, () => {
    m.use('rawConcrete', 0x84867f, { dirt: 0.8 });
    const [low, top] = [[[x0 - s, z1 + s], [x1 + s, z1 + s], [x1 + s, z0 - s], [x0 - s, z0 - s]], [[x0 - 1, z1 + 1], [x1 + 1, z1 + 1], [x1 + 1, z0 - 1], [x0 - 1, z0 - 1]]] as P2[][];
    for (let i = 0; i < 4; i++) { const [a, b, c, d] = [low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i]], at = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], H = high + 2.4;
      // Each side has a way in as wide as a truck, but for the one in the north.
      const cuts = i === 2 ? [[0, 1]] : [[0, 0.46], [0.54, 1]]; for (const [t, u] of cuts) { const [p, q, r, v] = [at(a, b, t), at(a, b, u), at(d, c, u), at(d, c, t)]; m.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [r[0], H, r[1]], [v[0], H, v[1]]); } }
    for (let k = 0; k < 8; k++) { const o = s - 1 - k * 1.05, [y0, y1] = [k * 1.68, (k + 1) * 1.68]; m.stop(x0 - o - 1, y0, z0 - o - 1, x1 + o + 1, y1, z0 - o); for (const [p, q] of [[x0 - o - 1, -3.6], [3.6, x1 + o + 1]]) m.stop(p, y0, z1 + o, q, y1, z1 + o + 1); for (const [p, q] of [[z0 - o - 1, 86.4], [93.6, z1 + o + 1]]) m.stop(x0 - o - 1, y0, p, x0 - o, y1, q).stop(x1 + o, y0, p, x1 + o + 1, y1, q); }
    m.solid(() => { m.box(x0 - 1, high, z0 - 1, x1 + 1, high + 2.4, z1 + 1, 0.1);
      // Walls of the ways in, and of the room.
      m.box(x0 - 1, 0, z0 - 1, x1 + 1, high, z0, 0.02, 'y'); for (const [p, q] of [[x0 - 1, -3.6], [3.6, x1 + 1]]) m.box(p, 0, z1, q, high, z1 + 1, 0.02, 'y'); for (const x of [x0 - 1, x1]) for (const [p, q] of [[z0, 86.4], [93.6, z1]]) m.box(x, 0, p, x + 1, high, q, 0.02, 'y');
      for (const [p, q] of [[-4.4, -3.6], [3.6, 4.4]]) m.box(p, 0, z1 + 1, q, 5.6, z1 + s, 0.03, 'y'); m.box(-4.4, 5, z1 + 1, 4.4, 5.8, z1 + s - 2, 0.03); m.box(-3.6, 5, z1, 3.6, high, z1 + 1, 0.02); for (const d of [-1, 1]) { const x = d > 0 ? x1 + 1 : x0 - 1; for (const z of [85.6, 93.6]) m.box(x, 0, z, x + d * (s - 1), 5.6, z + 0.8, 0.03, 'y'); m.box(x, 5, 85.6, x + d * (s - 3), 5.8, 94.4, 0.03); m.box(d > 0 ? x1 : x0 - 1, 5, 86.4, d > 0 ? x1 + 1 : x0, high, 93.6, 0.02); } });
    for (let i = 0; i < 4; i++) m.light(WHITE, 5, 6).box(-3.4, 4.9, z1 + 1.5 + i * 2, 3.4, 4.98, z1 + 1.7 + i * 2, 0, 'Y');
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) m.light(AMBER, 5, 6).box(d * (x1 + 2 + i * 2), 4.9, 86.8, d * (x1 + 2.2 + i * 2), 4.98, 93.2, 0, 'Y');
  });
  letters(m, '司令', 3, 0, 8.4, z1 + 4.6, 0, { color: WHITE, glow: 2, deep: 0.1 });
  m.copy('mast', -24, high + 2.4, 72); m.copy('mast', 26, high + 2.4, 78, 40, 0xffffff, [0.8, 0.8, 0.8]); for (const [x, z, k] of [[-24, 72, 1], [26, 78, 0.8]] as const) { m.stop(x - 1, high + 2.4, z - 1, x + 1, high + 60 * k, z + 1); for (const y of [21, 42, 63]) m.copy('red', x, high + 2.4 + y * k, z); }
  m.section('war', 420, 1.4, () => {
    m.use('tiles', 0x2c3236, { kind: 'polished', dirt: 0.1 }).plate(rect(x0, z0, x1, z1), 0.07); m.use('panel', 0x3c4448, { dirt: 0.3 }); m.plate(rect(x0, z0, x1, z1), high - 0.01, [], false);
    for (const [a, b] of [[[x0 + 0.02, z0], [x0 + 0.02, 86.4]], [[x0 + 0.02, 93.6], [x0 + 0.02, z1]]] as const) m.quad([a[0], 0, b[1]], [a[0], 0, a[1]], [a[0], high, a[1]], [a[0], high, b[1]]); for (const [a, b] of [[z0, 86.4], [93.6, z1]]) m.quad([x1 - 0.02, 0, a], [x1 - 0.02, 0, b], [x1 - 0.02, high, b], [x1 - 0.02, high, a]);
    for (let i = 0; i < 7; i++) m.use('metal', DARK, { metal: 0.4 }).box(x0, high - 0.9, z0 + 4 + i * 8, x1, high - 0.3, z0 + 4.5 + i * 8, 0.03);
    // The wall of screens: the city from above, and faces.
    const rnd = dice(11); m.use('painted', 0x0a0e10, { dirt: 0 }).box(-30, 1.6, z0 + 0.02, 30, 9.6, z0 + 0.5, 0.05); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const [x, y, big] = [-26.4 + i * 6.6, 3.5 + j * 4, i > 2 && i < 6]; if (big) continue; m.light([0x1c6c98, 0x1c7c60, 0x1c6c98, 0x7c3020][Math.floor(rnd() * 4)], 0.8, 2).box(x - 3, y - 1.7, z0 + 0.5, x + 3, y + 1.7, z0 + 0.54, 0, 'z'); for (let k = 0; k < 6; k++) m.light(0xe0ffff, 1.6, 1).box(x - 2.7, y - 1.3 + k * 0.5, z0 + 0.54, x - 2.7 + 1 + rnd() * 4, y - 1.18 + k * 0.5, z0 + 0.56, 0, 'z'); }
    m.light(0x2890c0, 0.6, 2).box(-9.6, 1.9, z0 + 0.5, 9.6, 9.3, z0 + 0.54, 0, 'z'); m.light(0xb8f4ff, 2.4, 2); for (let k = 0; k < 12; k++) m.box(-9 + k * 1.64, 2.1, z0 + 0.54, -8.95 + k * 1.64, 9.1, z0 + 0.56, 0, 'z'); for (let k = 0; k < 6; k++) m.box(-9.4, 2.4 + k * 1.2, z0 + 0.54, 9.4, 2.44 + k * 1.2, z0 + 0.56, 0, 'z'); m.light(RED, 5, 3); for (let k = 0; k < 7; k++) m.put(-7.5 + rnd() * 15, 3 + rnd() * 5, z0 + 0.58, 0, () => m.lathe([[0.18, 0], [0.26, 0], [0.26, 0.03], [0.18, 0.03]], 0, 0, 0, 14), 90);
    // The table: the city as towers of light, and a red one where you were seen last.
    m.solid(() => m.use('metal', 0x20262a, { metal: 0.5, rough: 0.8 }).box(-11, 0, 80, 11, 0.9, 102, 0.06, 'y')); m.light(0x2070a0, 1.1, 2).box(-10.6, 0.9, 80.4, 10.6, 0.93, 101.6, 0, 'y'); for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { if ((i * 7 + j) % 9 === 0 || (i === 6 && j !== 11) || i === 14) continue; const [x, z] = [-10 + i * 1.04, 81 + j * 1.04], near = Math.exp(-((i - 10) ** 2 + (j - 9) ** 2) / 20), h = 0.1 + rnd() * 0.3 + near * (0.6 + rnd() * 1.1); m.light(0x50c8f0, 1.4, 1).box(x, 0.93, z, x + 0.68, 0.93 + h, z + 0.68, 0, 'y'); } m.light(RED, 6, 10).lathe([[0, 0.93], [0.1, 0.93], [0.1, 3.4], [0, 3.4]], 2.4, 0, 90.6, 10);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { if (i === 3 || i === 4) { if (r) continue; } const [x, z] = [-24.5 + i * 7, 70 + r * 40]; m.solid(() => m.use('metal', 0x343c40, { metal: 0.4 }).box(x - 2.6, 0, z - 0.5, x + 2.6, 0.95, z + 0.5, 0.04, 'y')); for (const o of [-1.6, 0, 1.6]) { m.use('painted', 0x101416).box(x + o - 0.7, 1, z - 0.3, x + o + 0.7, 1.8, z - 0.2, 0.02); m.light([0x58d8ff, 0x70ffb0, 0xffb050][(i + r) % 3], 1.3, 3).box(x + o - 0.64, 1.06, z - 0.2, x + o + 0.64, 1.74, z - 0.19, 0, 'z'); } }
    for (let i = 0; i < 3; i++) for (const x of [-26, 0, 26]) m.light(0xd0e8ff, 6, 16).box(x - 3, high - 0.34, z0 + 10 + i * 17, x + 3, high - 0.3, z0 + 10.3 + i * 17, 0, 'Y');
  });
  for (const [x, z, t] of [[-6, 104, 180], [13, 92, -90], [-24, 71.6, 180], [17, 111.6, 180]] as const) m.place(x === 13 ? 'officer' : 'clerk', x, 0.08, z, t);
}

/** Trucks in rows, tanks of fuel, and the road from the gate. */
function yard(m: Mason): void {
  for (let i = 0; i < 10; i++) { const x = -112 + (i % 5) * 9, z = i < 5 ? 132 : 150; m.copy('truck', x, 0.02, z, 180); m.stop(x - 1.25, 0, z - 3.5, x + 1.25, 2.75, z + 3.5); }
  m.section('fuel', 1e9, 2.6, () => { for (let k = 0; k < 3; k++) { const [x, z] = [150, -40 + k * 17]; m.use('metal', 0xb8bcb4, { metal: 0.15, rough: 1.2, dirt: 0.5 }).lathe([[6.5, 0], [6.5, 9], [4, 10.4], [0, 11]], x, 0, z, 28); m.pillar(6.5, x, z, 0, 10); m.use('painted', RED).lathe([[6.52, 6], [6.56, 6], [6.56, 7.2], [6.52, 7.2]], x, 0, z, 28); m.use('metal', 0x8c9088, { metal: 0.3 }).tube([[x - 6, 1, z], [x - 14, 1, z], [x - 14, 1, z + 17]], 0.24, 8, 1); m.flood(x - 9, 0.5, z + 7, [0.5, 1, -0.5], AMBER, 320, 0.5); } });
  // Blast walls around the pads, where one can hide.
  for (const [x, z, w, d] of [[-66, -30, 7, 0.8], [-14, -30, 7, 0.8], [-66, -76, 0.8, 6], [-14, -76, 0.8, 6], [40, -8, 9, 0.8], [-60, 20, 9, 0.8], [-100, 22, 0.8, 8], [52, 30, 0.8, 9], [30, 140, 0.8, 7], [-30, 140, 0.8, 7]] as const) m.section('blast', 900, 2.4, () => m.solid(() => m.use('rawConcrete', 0x8b8d88, { dirt: 0.8 }).box(x - w, 0, z - d, x + w, 2.6, z + d, 0.08, 'y')));
  const rnd = dice(3); for (const [cx, cz] of [[-100, 60], [-82, 84], [56, 6], [62, 44], [-66, 130]]) for (let i = 0; i < 7; i++) { const [x, z] = [cx + (i % 3) * 2.2, cz + Math.floor(i / 3) * 2.2]; m.copy('crate', x, 0.02, z, rnd() * 6, [0x59604a, 0x6c6248, 0x4c565c][i % 3]); m.stop(x - 0.9, 0, z - 0.9, x + 0.9, 1.45, z + 0.9); if (i % 3 === 1) { m.copy('crate', x, 1.44, z, 12, 0x59604a); m.stop(x - 0.9, 1.4, z - 0.9, x + 0.9, 2.9, z + 0.9); } }
  m.section('lamps', 1e9, 3, () => { for (const x of HALLS) for (const s of [-1, 1]) m.flood(x + s * 20, 17, HALL.z1 + 1, [s * 0.1, -0.7, 1], WHITE, 3200, 1); });
  for (const [x, z] of [[-20, 168], [20, 150], [-20, 132], [20, 20], [-20, 0], [60, -20], [-120, 20], [-120, 120], [60, 120], [172, 60]]) { m.section('lamps', 1e9, 3, () => { m.use('metal', 0x3c4040, { metal: 0.4 }).tube([[x, 0, z], [x, 14, z]], 0.16, 8); m.flood(x, 14, z, [0.8, -1, 0.5], WHITE, 4200, 1.1); m.flood(x, 14, z, [-0.8, -1, -0.5], 0xffe0b0, 3600, 1.1); }); m.pillar(0.2, x, z, 0, 14); }
}

/** Four lids in the ground. One is open, and something in it is breathing out. */
function silos(m: Mason): void {
  [[76, -44], [100, -44], [76, -20], [100, -20]].forEach(([x, z], k) => {
    m.section('silos', 1e9, 2, () => {
      m.use('rawConcrete', 0x8b8d88, { dirt: 0.7 }).lathe([[8, 0], [7.4, 0.9], [4.6, 0.9], [4.6, 0]], x, 0, z, 28);
      for (let a = 0; a < 12; a++) { const t = a * 0.5236; m.use('paint', a % 2 ? 0x202020 : 0xe8c040, { dirt: 0.5 }).box(x + Math.sin(t) * 6 - 0.5, 0.85, z + Math.cos(t) * 6 - 0.5, x + Math.sin(t) * 6 + 0.5, 0.92, z + Math.cos(t) * 6 + 0.5, 0.01); }
      const lid = (): void => { m.use('metal', 0x70766c, { metal: 0.35, rough: 1.1, dirt: 0.5 }).lathe([[0, 0], [4.9, 0], [5, 0.3], [4.6, 0.9], [0, 1.1]], 0, 0, 0, 28); for (let a = 0; a < 6; a++) m.beam([0, 0.95, 0], [Math.sin(a * 1.047) * 4.6, 0.85, Math.cos(a * 1.047) * 4.6], 0.4, 0.24); };
      if (k !== 1) m.put(x, 0.9, z, 0, lid);
      else { m.put(x + 4.9, 0.9, z, 0, () => m.put(-4.9, 0, 0, 0, lid), 0, -72); m.stop(x + 3.2, 0.9, z - 4, x + 5.4, 9, z + 4); m.light(RED, 1.6, 8).plate(circle(4.6, 24, x, z), 0.3); m.flood(x, 0.4, z, [0.05, 1, 0], 0xff8060, 900, 1); }
    });
    if (k === 1) for (const [a, b, c, d] of [[-7, -7, 7, -4.5], [-7, 4.5, 7, 7], [-7, -4.5, -4.5, 4.5], [4.5, -4.5, 7, 4.5]]) m.stop(x + a, 0, z + b, x + c, 0.9, z + d); else { m.pillar(7.5, x, z, 0, 0.9); m.pillar(4.9, x, z, 0.9, 1.9); }
    for (let i = 0; i < 6; i++) m.copy(k === 1 ? 'red' : 'amber', x + Math.sin(i * 1.047) * 7.2, 1, z + Math.cos(i * 1.047) * 7.2);
  });
}
