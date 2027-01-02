import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { basin, bed, fill, grown, GREENS, hasBollard, hasDrum, hasPalm, hasTable, walls } from '../more.ts';
import { hasBench, hasBush, hasLift, hasPot, hasTree, hasTuft } from '../things.ts';

/** After the Petronas Towers in Kuala Lumpur: two towers on the plan of a star, one lit red and one blue, and a bridge between them on two long legs. */
const FLOOR = 4, AT = 25.5;
const RED = 0xff4838, BLUE = 0x48b0ff, GOLD = 0xffd490;
/** Each tier ends at a height and is that much narrower than the foot. */
const TIERS: readonly (readonly [top: number, size: number])[] = [[148, 1], [176, 0.9], [200, 0.79], [216, 0.64], [228, 0.48], [236, 0.32]];
const BRIDGE = 104;
/** Two squares turned against each other, with a round bay in every inner corner. */
const star = (k: number, grow = 0, per = 6): P2[] => {
  const out: P2[] = [], R = 17.4 * k;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832 + 0.3927, b = a + 0.3927;
    out.push([Math.sin(a) * (R + grow), Math.cos(a) * (R + grow)]);
    // The bay: part of a circle around a point between two tips.
    const [cx, cz] = [Math.sin(b) * R * 0.77, Math.cos(b) * R * 0.77], r = R * 0.155 + grow;
    for (let j = 0; j <= per; j++) { const t = b - 1.35 + (j / per) * 2.7; out.push([cx + Math.sin(t) * r, cz + Math.cos(t) * r]); }
  }
  return out;
};
const sizeAt = (y: number): number => TIERS.find(([top]) => y < top - 0.01)?.[1] ?? 0.32;

export function build(m: Mason): void {
  m.pen.dirt = 0.1;
  hasTree(m, 'tree', 6.5, 41, 0.15, 2600, 90); hasPalm(m, 'palm', 6, 13); hasBush(m, 'bush', 0.55, 240, 4, 0.08); hasTuft(m, 'reed', 0.8, 0.5, 70, 5);
  hasBench(m, 'bench', 2.2, GOLD); hasBollard(m); hasDrum(m, 'drum', GOLD, 0xb0a078); hasTable(m, 'table', 2, 0x6a2420); hasPot(m, 'pot', 12, 1.5, 0x8c8478); hasLift(m, 'lift', 0xc0a468);
  for (const s of [-1, 1]) m.put(s * AT, 0, 0, 0, () => tower(m, s < 0 ? RED : BLUE, s));
  bridge(m);
  podium(m);
  ground(m);
}

function tower(m: Mason, color: number, s: number): void {
  const office = { bay: 1.3, floor: FLOOR - 1.1, kind: 0 as const, seed: 300 + s, awake: 0.5, far: 1 as const, wall: 0x707a80, deep: 8 };
  let f = 0;
  for (let y = 12; y < 236; y += FLOOR, f++) { const p = star(sizeAt(y)); walls(m, p, p, y + 1.1, y + FLOOR, office, f); }
  m.section('bands', 1e9, 3, () => {
    for (let y = 12; y < 236.5; y += FLOOR) {
      const k = sizeAt(y - 0.1), p = star(k);
      // A belt of steel, and two tubes before the glass that keep the sun out.
      m.use('steel', 0xb4bcc2, { dirt: 0.1 });
      m.wall(grown(p, 0.06), y - 0.25, y + 1.1, false, true);
      m.slab(star(k, 0.62, 4), y + 1.0, y + 1.1, [], true).slab(star(k, 0.5, 4), y - 0.28, y - 0.2, [], true);
      if (Math.round((y - 12) / FLOOR) % 2 === 0) { const q = star(k, 0.66, 4); m.light(color, 2.6, 1.6).tube([...q, q[0]].map(([x, z]): P3 => [x, y + 1.05, z]), 0.05, 4, 0, false); }
    }
    TIERS.forEach(([top, k], i) => {
      const next = TIERS[i + 1]?.[1] ?? 0.2;
      m.use('paving', 0x5c6064, { kind: 'wet', dirt: 0.3 }).plate(star(k, 0.3), top + 0.02);
      m.use('steel', 0xd0d6da, { dirt: 0.06 }).slab(star(k, 0.9), top - 0.5, top + 0.1, [star(k, -0.1)], true).slab(star(k, 0.5), top + 0.1, top + 1.1, [star(k, 0.2)], true);
      m.light(color, 4, 6); for (let j = 0; j < 16; j++) { const a = j * 0.3927, r = 17.4 * ((k + next) / 2) * 0.94; m.box(Math.sin(a) * r - 0.25, top + 0.02, Math.cos(a) * r - 0.25, Math.sin(a) * r + 0.25, top + 0.2, Math.cos(a) * r + 0.25, 0, 'y'); }
      // Ribs at the eight tips.
      const from = i ? TIERS[i - 1][0] : 12;
      for (let j = 0; j < 8; j++) { const a = j * 0.7854 + 0.3927, r = 17.4 * k + 0.35; m.use('steel', 0xd0d6da, { dirt: 0.06 }).tube([[Math.sin(a) * r, from, Math.cos(a) * r], [Math.sin(a) * r, top + 2.4, Math.cos(a) * r]], 0.2, 8); }
    });
    // The mast: rings that get smaller, a ball, and a needle.
    m.use('steel', 0xdce2e6, { dirt: 0.05 }).lathe([[5.5, 236], [4.6, 241], [3.2, 245], [2.2, 246], [2.2, 248]], 0, 0, 0, 32);
    for (let i = 0; i < 14; i++) m.lathe([[1.5 - i * 0.07, 248 + i * 1.1], [1.85 - i * 0.09, 248.4 + i * 1.1], [1.5 - i * 0.07, 248.8 + i * 1.1], [1.1 - i * 0.05, 249.1 + i * 1.1]], 0, 0, 0, 20);
    m.light(color, 3.4, 5); for (let i = 0; i < 14; i += 2) m.lathe([[1.14 - i * 0.05, 248.85 + i * 1.1], [1.14 - i * 0.05, 249.05 + i * 1.1]], 0, 0, 0, 16);
    m.use('steel', 0xe8ecee, { dirt: 0.02, rough: 0.6 }).lathe(Array.from({ length: 13 }, (_, i): [number, number] => [Math.max(0.01, Math.sin((i / 12) * Math.PI)) * 1.5, 265.4 - Math.cos((i / 12) * Math.PI) * 1.5]), 0, 0, 0, 24);
    m.tube([[0, 266.5, 0], [0, 282, 0]], (t) => 0.34 - 0.3 * t, 10); m.light(0xff2418, 7, 4, 'blink').lathe([[0.01, 0.4], [0.3, 0], [0.01, -0.4]], 0, 282.3, 0, 10);
  });
  // The colored light that washes the top.
  m.section('wash', 1e9, 2, () => { for (let j = 0; j < 8; j++) { const a = (j + 0.5) * 0.7854; m.flood(Math.sin(a) * 12.4, 200.5, Math.cos(a) * 12.4, [-Math.sin(a) * 0.25, 1, -Math.cos(a) * 0.25], color, 520, 0.7); m.flood(Math.sin(a) * 15, 176.5, Math.cos(a) * 15, [-Math.sin(a) * 0.2, 1, -Math.cos(a) * 0.2], color, 420, 0.7); } });
}

/** Two floors of bridge, fifty meters long with its ends inside the towers, and the legs that stand in the towers' sides. */
function bridge(m: Mason): void {
  const y = BRIDGE, X = AT - 16.1, W = 2.6, rnd = dice(3);
  /** In the middle, the lower floor is open on both sides, so one can fly in or straight through. */
  const gate = (i: number): boolean => i === 4 || i === 5;
  m.section('bridge', 1e9, 0.9, () => {
    m.use('steel', 0xc8ced2, { dirt: 0.06 });
    for (const [h, t] of [[0, 0.5], [4.2, 0.4], [8.3, 0.5]]) m.box(-X - 2, y + h - t, -W - 0.3, X + 2, y + h, W + 0.3, 0.06);
    for (const z of [-W - 0.15, W + 0.15]) for (let i = 0; i <= 10; i++) { const x = -X + (i * 2 * X) / 10; m.box(x - 0.1, i === 5 ? y + 3.8 : y, z - 0.1, x + 0.1, y + 8.2, z + 0.1, 0.02); if (i < 10 && !gate(i)) m.beam([x, y + (i % 2 ? 4 : 0.1), z], [x + (2 * X) / 10, y + (i % 2 ? 0.1 : 4), z], 0.1, 0.1, 0, 0); if (i < 10) m.beam([x, y + (i % 2 ? 8 : 4.3), z], [x + (2 * X) / 10, y + (i % 2 ? 4.3 : 8), z], 0.08, 0.08, 0, 0); }
    m.use('terrazzo', 0x9a9088, { kind: 'polished', dirt: 0.02 }).plate(rect(-X - 2, -W, X + 2, W), y + 0.02).plate(rect(-X - 2, -W, X + 2, W), y + 4.22);
    for (const h of [3.78, 7.78]) { m.use('veneer', 0xa87c50, { dirt: 0 }).plate(rect(-X - 2, -W, X + 2, W), y + h, [], false); m.light(GOLD, 4, 7); for (let x = -X; x < X; x += 1.8) m.box(x, y + h - 0.02, -0.9, x + 0.08, y + h, 0.9, 0, 'Y'); }
    // The floor changes from red to blue halfway across.
    for (let i = 0; i < 24; i++) { const x = -X + 0.4 + (i * (2 * X - 0.8)) / 23, t = i / 23; m.light(t < 0.4 ? RED : t < 0.6 ? 0xd070d8 : BLUE, 2.6, 4); for (const z of [-W + 0.1, W - 0.1]) m.box(x - 0.3, y + 0.02, z - 0.03, x + 0.3, y + 0.05, z + 0.03, 0, 'y'); }
    m.light(0xffffff, 3, 5).box(-X, y - 0.56, -W - 0.2, X, y - 0.5, -W, 0, 'Y').box(-X, y - 0.56, W, X, y - 0.5, W + 0.2, 0, 'Y');
  });
  for (const z of [-W - 0.2, W + 0.2]) for (let i = 0; i < 10; i++) for (const h of [0, 4.2]) { if (!h && gate(i)) continue; const [a, b] = [-X + (i * 2 * X) / 10 + 0.1, -X + ((i + 1) * 2 * X) / 10 - 0.1]; m.pane([a, y + h + 0.1, z], [b, y + h + 0.1, z], [b, y + h + 3.7, z], [a, y + h + 3.7, z]); }
  m.section('bridge', 1e9, 2, () => {
    m.use('steel', 0xd4dade, { dirt: 0.08 });
    for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) m.tube([[s * 0.9, y - 0.6, z], [s * (AT - 15.2), y - 52, z * 1.3]], 0.62, 16);
    m.lathe([[1.5, -1.4], [1.9, 0], [1.5, 0.8]], 0, y - 0.9, 0, 24); for (const s of [-1, 1]) m.box(s * (AT - 15) - 1.2, y - 53.6, -3.2, s * (AT - 15) + 1.2, y - 51.4, 3.2, 0.1);
    for (const s of [-1, 1]) { m.light(s < 0 ? RED : BLUE, 3.4, 6); m.tube([[s * 0.95, y - 1.3, 0], [s * (AT - 15.4), y - 52, 0]], 0.1, 6); }
  });
  // Something to sit at, where the two lights mix.
  for (const [x, z] of [[-6.4, 1.85], [-3.4, -1.85], [3.6, 1.85], [7, -1.85]]) m.copy('table', x, y + 0.03, z, rnd() * 360);
  for (const x of [-4.4, 5]) m.copy('bench', x, y + 4.23, 1.9, 180);
  m.section('bridge', 1e9, 1, () => { for (const s of [-1, 1]) m.put(s * (X + 1.6), y, 0, -s * 90, () => { m.use('veneer', 0x8a6240, { dirt: 0 }); m.box(-W, 0, -0.3, -1.1, 3.78, 0, 0.02).box(1.1, 0, -0.3, W, 3.78, 0, 0.02).box(-1.1, 2.6, -0.3, 1.1, 3.78, 0, 0.02); m.sign(s < 0 ? 'pair-east' : 'pair-west', 0, 3.15, 0.02, 0, 2); m.copy('lift', 0, 0.02, -0.18); }); });
  for (const [who, x, z, d] of [['passer', 0.6, 1.2, 180], ['clerk', -5.2, -1.2, 40], ['guard', 8.6, 0.9, -90]] as const) m.place(who, x, y + 0.03, z, d);
}

/** Four floors of shops between the feet, and the lobby: a drum of warm stone, a floor with a star of both colors. */
function podium(m: Mason): void {
  const rnd = dice(61), X = 13, Z = 19;
  for (const s of [-1, 1]) m.put(s * AT, 0, 0, 0, () => {
    const p = star(1), q = star(1, -0.25);
    for (let i = 0; i < p.length; i++) { const [a, b] = [q[i], q[(i + 1) % p.length]], t = Math.atan2(a[0] + b[0], a[1] + b[1]), inner = Math.abs(t + s * 1.571) < 0.5; if (inner) continue; const door = Math.abs(t) < 0.09; m.pane([a[0], door ? 3.3 : 0.1, a[1]], [b[0], door ? 3.3 : 0.1, b[1]], [b[0], 11.7, b[1]], [a[0], 11.7, a[1]]); }
    m.section('lobby', 500, 1.1, () => {
      const c = s < 0 ? RED : BLUE;
      m.use('granite', 0x84786c, { dirt: 0.06 }); for (let i = 0; i < 16; i++) { const a = (i + 0.5) * 0.3927; m.lathe([[1.15, 0], [1.15, 0.6], [0.95, 0.7], [0.95, 11.2], [1.25, 11.75]], Math.sin(a) * 15.2, 0, Math.cos(a) * 15.2, 20); m.light(c, 3, 5).lathe([[0.97, 1], [0.97, 1.08]], Math.sin(a) * 15.2, 0, Math.cos(a) * 15.2, 20); m.use('granite', 0x84786c, { dirt: 0.06 }); }
      m.use('marble', 0xb8aa98, { kind: 'polished', dirt: 0.02 }).plate(p, 0.03); m.use('marble', s < 0 ? 0x7c1c18 : 0x1c3c6c, { kind: 'polished', dirt: 0 }).plate(star(0.62), 0.036, [star(0.5)]).plate(star(0.36), 0.036);
      m.use('paint', 0xe0dad0, { dirt: 0.02 }).plate(p, 11.75, [], false); m.light(GOLD, 3.6, 3); for (const k of [0.8, 0.5]) { const r = star(k); m.tube([...r, r[0]].map(([x, z]): P3 => [x, 11.66, z]), 0.07, 5, 0, false); }
      m.use('veneer', 0x7a4c2c, { dirt: 0 }).wall(circle(4.6, 32), 0, 11.75, false, true, true); for (let i = 0; i < 64; i++) { const a = i * 0.0982; if (Math.abs(Math.sin(a * 2)) > 0.36) m.put(Math.sin(a) * 4.6, 0, Math.cos(a) * 4.6, (a * 180) / Math.PI, () => m.box(-0.07, 0.1, 0, 0.07, 11.6, 0.14, 0, 'zyY')); }
    });
    for (let i = 0; i < 4; i++) { const a = i * 1.571; m.copy('lift', Math.sin(a) * 4.62, 0.03, Math.cos(a) * 4.62, i * 90); }
    for (const a of [0.8, 2.4, 3.9, 5.5]) m.copy('pot', Math.sin(a) * 9, 0.03, Math.cos(a) * 9, rnd() * 360, 0x4c7040, [1.3, 1.5, 1.3]);
    m.copy('drum', 0, 0.03, 15.9);
  });
  m.section('lobby', 500, 1, () => {
    m.use('marble', 0xb8aa98, { kind: 'polished', dirt: 0.02 }).plate(rect(-X, -Z, X, Z), 0.025);
    m.use('steel', 0xc0c8cc, { dirt: 0.06 }).box(-X, 11.4, -Z - 0.6, X, 12.6, Z + 1.2, 0.15); m.use('paving', 0x6a6c70, { kind: 'wet' }).plate(rect(-X + 0.2, -Z - 0.4, X - 0.2, Z + 1), 12.62);
    m.use('veneer', 0xa87c50, { dirt: 0 }).plate(rect(-X, -Z, X, Z), 11.38, [], false);
    for (let i = 0; i < 9; i++) { m.light(i < 4 ? RED : i > 4 ? BLUE : 0xd070d8, 3.2, 2.6).box(-X + 2 + i * 2.75 - 0.06, 11.3, -Z + 2, -X + 2 + i * 2.75 + 0.06, 11.38, Z - 2, 0, 'Y'); }
    // Lanterns in the shape of the plan hang over the way through.
    for (let i = 0; i < 5; i++) { const z = -14 + i * 7, y = 7.4 + (i % 2) * 0.8; m.light(GOLD, 2.4, 3); const c = star(0.1); m.wall(c.map(([x, w]): P2 => [x, z + w]), y, y + 1.5); m.use('steel', 0x9a7c44, { dirt: 0 }).slab(c.map(([x, w]): P2 => [x * 1.08, z + w * 1.08]), y - 0.08, y, [], false).slab(c.map(([x, w]): P2 => [x * 1.08, z + w * 1.08]), y + 1.5, y + 1.58).tube([[0, y + 1.5, z], [0, 11.4, z]], 0.03, 6); }
  });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = -X + (i * 2 * X) / 9, x1 = x + (2 * X) / 9, door = i === 3 || i === 5; m.pane([x, door ? 3.3 : 0.1, s * Z], [x1, door ? 3.3 : 0.1, s * Z], [x1, 11.4, s * Z], [x, 11.4, s * Z]); m.section('lobby', 500, 2, () => { m.use('steel', 0xc0c8cc, { dirt: 0.05 }).box(x - 0.06, 0, s * Z - 0.25, x + 0.06, 11.4, s * Z + 0.05, 0).box(x, 3.28, s * Z - 0.1, x1, 3.38, s * Z + 0.05, 0); }); if (door) m.copy('drum', (x + x1) / 2, 0.03, s * Z); }
  m.section('lobby', 500, 1, () => { m.sign('pair-name', 0, 12.4, Z + 1.3, 0, 10); });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.copy(i % 2 ? 'table' : 'bench', s * 8.5, 0.03, -12 + i * 5.4, s * 90);
  for (const [who, x, z, d] of [['passer', 2, 8, 190], ['passer', -3.4, -4, 20], ['clerk', 9.8, -11, 280], ['guard', -25, 9, 0]] as const) m.place(who, x, 0.03, z, d);
}

function ground(m: Mason): void {
  const rnd = dice(19), holes = [-1, 1].map((s) => star(1).map(([x, z]): P2 => [x + s * AT, z]));
  m.section('ground', 900, 1.2, () => {
    m.use('paving', 0x8c8880, { kind: 'wet', dirt: 0.25 }).plate(rect(-47.5, 19, 47.5, 47.4), 0).plate(rect(-47.5, -47.4, 47.5, -19), 0).plate(rect(-47.5, -19, -13, 19), 0, [holes[0].filter(([x]) => x < -13.01)]).plate(rect(13, -19, 47.5, 19), 0, [holes[1].filter(([x]) => x > 13.01)]);
    basin(m, -16, 27, -1, 40, 0.02, 0.5, 0x3a3634, RED, 0.08); basin(m, 1, 27, 16, 40, 0.02, 0.5, 0x3a3634, BLUE, 0.08);
    for (const x of [-38, 38]) { bed(m, x - 7, 29, x + 7, 38, 0, 0.5, 0x6a645c, GOLD); bed(m, x - 7, -42, x + 7, -32, 0, 0.5, 0x6a645c, GOLD); }
    // Jets of water, held still: thin cones of light.
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = s * (3 + (i % 6) * 2.3), z = i < 6 ? 30.5 : 36.5, h = 1.6 + 1.8 * Math.sin(((i % 6) / 5) * Math.PI); m.light(s < 0 ? 0xffb0a0 : 0xa8dcff, 1.6, 4).lathe([[0.05, 0], [0.035, h * 0.7], [0.12, h], [0.02, h * 1.04]], x, -0.06, z, 7); }
  });
  for (const x of [-38, 38]) { for (const z of [33.5, -37]) { for (const d of [-4.5, 0, 4.5]) m.copy(z > 0 ? 'palm' : 'tree', x + d, 0.44, z + rnd() * 2 - 1, rnd() * 360, GREENS[Math.floor(rnd() * 5)], z > 0 ? [1.2, 1.4, 1.2] : [1, 1, 1]); fill(m, ['bush', 'reed'], x - 7, z > 0 ? 29 : -42, x + 7, z > 0 ? 38 : -32, 0.44, 1.4, x + z + 300); } m.copy('bench', x, 0, 27.6, 180); }
  for (let i = 0; i < 10; i++) m.copy('bollard', -45 + i * 10, 0, 43);
  for (const [who, x, z, d] of [['passer', -18.6, 31, 90], ['courier', 4, 23.5, 200], ['passer', 21, 40, -80], ['passer', -28, 24, 30], ['guard', 27, 19.4, 0]] as const) m.place(who, x, 0, z, d);
}
