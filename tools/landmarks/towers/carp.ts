import type { Front } from '../../../src/lab/art/grow/glass.ts';
import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { arch, door, face, hasDot, letters, mix, room, smooth, wall } from '../sketch.ts';
import { chair, hasLift, hasPot, rail, ring } from '../things.ts';
import { grown, walls } from '../more.ts';

/**
 * After the gold towers of Macau, 40 Wall Street, and the vault under the Federal Reserve in New York. A carp that climbs a waterfall becomes a
 * dragon, they say in both countries, and this one is nearly there. Water falls from the hall through a round shaft to the vault, and so can you.
 */
const GOLD = 0xe2a63c, PALE = 0xffdf9c, WARM = 0xffc070, BLACK = 0x24262a, INK = 0x141518, JADE = 0x38e0b0, FALL = 0x9cecff, RED = 0xff3424;
const FLOOR = 4;
/** Steps of the tower: half its sides, and where it begins and ends. */
const TIERS = [[27, 25, 24, 160], [21, 19.5, 160, 216], [15, 14, 216, 248]] as const;
/** The foot, the shaft in its middle, and the vault below. */
const FOOT = { x: 36, z: 34, high: 24 }, SHAFT = 8, CEIL = 19.6;
export const VAULT = { x: 22, z: 18, y: -24, high: -11, gold: [-15, -39, 15, -20] } as const;
export const SALON = 216.3;
/** Where the robbers came through the wall of the gold room, and where the way to the trains begins. */
export const HOLE = [-33.5, -30] as const, WEST = [-3, 3] as const;

export function build(m: Mason): void {
  m.pen.dirt = 0.15;
  hasDot(m, 'dot', WARM, 0.14, 14, 12); hasDot(m, 'red', RED, 0.3, 14, 7); hasDot(m, 'jade', JADE, 0.16, 8, 6); hasLift(m, 'lift', GOLD); hasPot(m, 'pot', 9, 2.2, INK); hasCoin(m); hasScale(m); hasBars(m); hasBoxes(m); hasGame(m);
  foot(m); tower(m); falls(m); carp(m); hall(m); shaft(m); vault(m); gold(m); salon(m);
}

const gild = (m: Mason, tint = GOLD): Mason => m.use('metal', tint, { metal: 0.9, rough: 0.6, dirt: 0.08 });
const stone = (m: Mason, tint = BLACK): Mason => m.use('granite', tint, { dirt: 0.12 });
function hasCoin(m: Mason): void { m.part('coin', 150, () => m.fine(9, () => { gild(m, 0xffc858).put(0, 0, 0, 0, () => m.lathe([[0, -0.02], [0.2, -0.02], [0.2, 0.02], [0, 0.02]], 0, 0, 0, 18), 90); m.light(PALE, 1.4, 2).box(-0.05, -0.05, -0.024, 0.05, 0.05, 0.024, 0); m.use('steel', 0xc0a060).tube([[0, 0.2, 0], [0, 3, 0]], 0.004, 3, 0, false); }), 'same'); }
/** A scale of a meter: bent, with a bright rim. Its root is at 0, it points along -y and stands off along +z. */
function hasScale(m: Mason): void {
  m.part('scale', 1e9, () => m.fine(4, () => { gild(m, 0xffffff); m.sheet(8, 5, (s, t) => { const a = (s - 0.5) * Math.PI, r = t; return [Math.sin(a) * 0.62 * Math.sin(Math.min(1, r * 1.25) * 1.57), -r * (0.35 + 0.65 * Math.cos(a * 0.9)) , 0.02 + 0.2 * Math.sin(r * 1.5) - 0.1 * Math.sin(a) ** 2]; }, true); m.light(0xffc050, 1.1, 1.2).tube(Array.from({ length: 9 }, (_, i): P3 => { const a = (i / 8 - 0.5) * Math.PI; return [Math.sin(a) * 0.62, -(0.35 + 0.65 * Math.cos(a * 0.9)), 0.23 - 0.1 * Math.sin(a) ** 2]; }), 0.022, 4, 0, false); }), 'same');
}
/** A pile of bars, a meter and a quarter wide. */
function hasBars(m: Mason): void {
  m.part('bars', 90, () => m.fine(4, () => { m.use('veneer', 0x5a4030).box(-0.66, 0, -0.46, 0.66, 0.12, 0.46, 0.01); for (let y = 0; y < 6; y++) { const n = 6 - y, turn = y % 2; for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * (turn ? 0.15 : 0.2), h = 0.12 + y * 0.09; gild(m, 0xffbe4a); if (turn) m.box(-0.5 + y * 0.05, h, u - 0.066, 0.5 - y * 0.05, h + 0.085, u + 0.066, 0.016); else m.box(u - 0.09, h, -0.4 + y * 0.03, u + 0.09, h + 0.085, 0.4 - y * 0.03, 0.016); } } }), () => gild(m, 0xffbe4a).box(-0.5, 0.1, -0.38, 0.5, 0.5, 0.38, 0));
}
/** Two by two meters of small doors. */
function hasBoxes(m: Mason): void {
  m.part('boxes', 1e9, () => m.fine(3, () => { m.use('metal', 0x4a3c24, { metal: 0.6, rough: 0.9 }).box(-1, 0, 0, 1, 2, 0.03, 0); for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const [x, y] = [-0.98 + i * 0.392, 0.02 + j * 0.246]; gild(m, (i * 7 + j * 3) % 5 ? 0xb8893c : 0xd0a050).box(x, y, 0.03, x + 0.372, y + 0.226, 0.06, 0.008, 'z'); m.use('steel', 0x2a2420).box(x + 0.16, y + 0.1, 0.06, x + 0.21, y + 0.14, 0.066, 0, 'z'); } }), () => gild(m, 0x9c7634).box(-1, 0, 0, 1, 2, 0.05, 0, 'z'));
}
/** A table for cards, under a lamp of its own. */
function hasGame(m: Mason): void {
  m.part('game', 120, () => m.fine(8, () => {
    const oval = (r: number): P2[] => circle(1, 32).map(([x, z]): P2 => [x * (1.5 * 1 + r), z * (0.8 + r)]);
    m.use('veneer', 0x3c1c14).slab(oval(0.12), 0.72, 0.84, [oval(-0.02)], true).lathe([[0.7, 0], [0.5, 0.06], [0.2, 0.3], [0.3, 0.72]], 0, 0, 0, 20); m.use('cloth', 0x0e5a40, { dirt: 0 }).plate(oval(0), 0.8); m.use('paint', 0xe8d8a0).plate(circle(0.3, 24), 0.804, [circle(0.28, 24)]);
    const rnd = dice(5); for (let k = 0; k < 9; k++) { const a = rnd() * 6.28, [x, z] = [Math.sin(a) * 1.1, Math.cos(a) * 0.5]; m.use('paint', [0xd03428, 0xf0ece0, 0x2040a0, 0xe0a030][k % 4], { dirt: 0 }).lathe([[0, 0.8], [0.035, 0.8], [0.035, 0.84 + rnd() * 0.07], [0, 0.84 + rnd() * 0.02]], x, 0, z, 10); }
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + 0.5; chair(m, Math.sin(a) * 2.1, Math.cos(a) * 1.45, (a * 180) / Math.PI + 180); }
    gild(m).lathe([[0.02, 4], [0.02, 2.3], [0.5, 2.1], [0.52, 2.06], [0, 2.1]], 0, 0, 0, 20); m.light(WARM, 8, 8).plate(circle(0.46, 20), 2.05, [], false);
  }), 'same');
}

/** Gold blades that open like a fan. They stand over doors and on every step of the tower. */
function fan(m: Mason, x: number, y: number, z: number, turn: number, r: number, n: number, glow = true): void {
  m.put(x, y, z, turn, () => { for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n - 0.5) * Math.PI, l = r * (1 - 0.22 * Math.abs(a)), w = (r * 1.25) / n; gild(m, k % 2 ? GOLD : 0xb8822c); m.put(0, 0, 0, 0, () => m.box(-w * 0.5, r * 0.12, -0.12 - (k % 2) * 0.12, w * 0.5, l, 0.12 + (k % 2) * 0.12, 0.03).lathe([[w * 0.5, l], [0, l + w * 0.9]], 0, 0, 0, 4), 0, (-a * 180) / Math.PI); if (glow) m.put(0, 0, 0, 0, () => m.light(PALE, 2.4, 3).box(-0.05, r * 0.16, 0.25, 0.05, l * 0.94, 0.28, 0, 'z'), 0, (-a * 180) / Math.PI); } });
}

function foot(m: Mason): void {
  const { x: X, z: Z, high } = FOOT, way = arch(0, 0, 12, 9, 20);
  m.section('foot', 1e9, 4, () => {
    m.use('granite', 0x3a3c40, { kind: 'polished', dirt: 0.2 }).plate(rect(-45, -43, 45, 43), 0.02, [rect(-X + 0.2, -Z + 0.2, X - 0.2, Z - 0.2)]);
    stone(m, INK); face(m, 0, Z, 0, -X, 0, X, high, [way], 2.4); for (const s of [-1, 1] as const) wall(m, 'x', s * X, s, -Z, Z, 0, high); wall(m, 'z', -Z, -1, -X, X, 0, high);
    m.plate(rect(-X, -Z, X, Z), high, [rect(-TIERS[0][0], -TIERS[0][1], TIERS[0][0], TIERS[0][1])]);
    // Fluted piers with gold in the joints.
    for (const [turn, w, d] of [[0, X, Z], [90, Z, X], [180, X, Z], [270, Z, X]] as const) m.put(0, 0, 0, turn, () => { const n = Math.round(w / 2.2); for (let k = 0; k <= n; k++) { const u = -w + (k * 2 * w) / n; if (!turn && Math.abs(u) < 8.6) continue; stone(m, 0x2c2e33).box(u - 0.9, 0, d, u + 0.9, high + 1.2, d + 0.7, 0.06, 'yz').box(u - 0.5, 0, d + 0.7, u + 0.5, high + 0.5, d + 1, 0.05, 'yz'); if (k < n) { const c = u + w / n; gild(m).box(c - 0.09, 1, d, c + 0.09, high - 2, d + 0.3, 0.02, 'z'); if (k % 2) m.light(WARM, 4, 6).box(c - 0.14, 0.6, d + 0.5, c + 0.14, 0.7, d + 0.7, 0, 'Y'); } } gild(m).box(-w - 0.8, high - 1.6, d, w + 0.8, high - 1.3, d + 1.1, 0.03, 'z').box(-w - 0.8, high + 0.4, d - 0.5, w + 0.8, high + 0.65, d + 1.1, 0.03); m.light(PALE, 2.6, 4).box(-w - 0.6, high - 1.75, d + 0.72, w + 0.6, high - 1.62, d + 0.86, 0, 'zY'); });
    // The way in, under a sun of gold blades.
    for (let k = 0; k < 3; k++) { const r = 6.4 + k * 0.7; gild(m, k % 2 ? 0xa87828 : GOLD).tube([[-r, 0, Z + 0.3 + k * 0.1], [-r, 9 - k * 0, Z + 0.3 + k * 0.1], ...Array.from({ length: 21 }, (_, i): P3 => { const a = Math.PI * (1 - i / 20); return [Math.cos(a) * r, 9 - 6 + Math.sin(a) * r + 3 - 0, Z + 0.3 + k * 0.1]; }), [r, 0, Z + 0.3 + k * 0.1]], 0.26, 8, 0, false); }
    m.light(PALE, 4, 6).tube([[-6.75, 0, Z + 0.75], [-6.75, 9, Z + 0.75], ...Array.from({ length: 21 }, (_, i): P3 => { const a = Math.PI * (1 - i / 20); return [Math.cos(a) * 6.75, 9 + Math.sin(a) * 6.75 - 3 * 0, Z + 0.75]; }), [6.75, 0, Z + 0.75]], 0.06, 5, 0, false);
    m.use('carpet', 0x7c1418, { dirt: 0.2 }).box(-2.6, 0, Z - 3, 2.6, 0.045, 43, 0, 'y');
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { gild(m).lathe([[0.2, 0], [0.2, 0.03], [0.03, 0.06], [0.03, 0.95], [0.07, 1], [0, 1.06]], s * 3.1, 0.03, Z + 1.6 + k * 2, 12); if (k) m.use('cloth', 0x8c1820).tube(Array.from({ length: 7 }, (_, i): P3 => [s * 3.1, 0.92 - 0.2 * Math.sin((i / 6) * Math.PI), Z - 0.4 + k * 2 + (i / 6) * 2]), 0.035, 6); }
    // Two lions' worth of carp: bowls of fire at the door.
    for (const s of [-1, 1]) { stone(m, INK).lathe([[1.5, 0], [1.5, 0.5], [0.9, 0.7], [0.7, 2.2], [1.1, 2.5]], s * 11, 0, Z + 4.6, 28); gild(m).lathe([[1.1, 2.5], [2, 3.2], [2.05, 3.3], [1.8, 3.3], [1, 2.8], [0, 2.7]], s * 11, 0, Z + 4.6, 32); m.light(0xff9838, 9, 30, 'stutter').lathe([[1.3, 3], [1, 3.5], [0.4, 4.3], [0, 4.9]], s * 11, 0, Z + 4.6, 12); m.pillar(1.5, s * 11, Z + 4.6, 0, 3.3); }
  });
  fan(m, 0, 15.5, Z + 0.3, 0, 7.4, 15);
  letters(m, '金鯉銀行', 2.5, -21.5, 15.4, Z + 1.15, 0, { color: PALE, glow: 2.6, deep: 0.2, power: 1.4 }); letters(m, 'GOLDEN CARP BANK', 1.15, 21.5, 15.4, Z + 1.15, 0, { color: PALE, glow: 2.4, deep: 0.14 }); letters(m, '会員制 MEMBERS ONLY', 0.55, 0, 13.6 - 0.1, Z + 2.5 - 0.9, 0, { color: RED, glow: 2.2, deep: 0.06 });
  letters(m, '金鯉銀行', 3.6, X + 1.15, 13, 0, 90, { color: PALE, glow: 2.4, deep: 0.2, down: true, power: 1.2 });
  for (const s of [-1, 1]) { m.stop(s * 6, 0, Z - 2.4, s * X, high, Z + 1); m.stop(s * X, 0, -Z - 1, s * (X - 0.6), high, Z); } m.stop(-X, 0, -Z - 1, X, high, -Z + 0.6); m.stop(-6, 12.6, Z - 2.4, 6, high, Z + 1); m.stop(-X, CEIL + 0.2, -Z, X, high, Z);
  for (const s of [-1, 1]) { m.place('guard', s * 4.4, 0.03, Z + 2.4, 0); m.copy('pot', s * 8.4, 0.03, Z + 2.6); }
}

function tower(m: Mason): void {
  TIERS.forEach(([hx, hz, y0, y1], n) => {
    const office: Front = { bay: 2.2, floor: FLOOR, kind: 0, seed: 310 + n, awake: 0.42, far: 1, wall: 0x1c1d20, post: 0.1, slab: 0.3, deep: 7 }, line = rect(-hx, -hz, hx, hz).toReversed(), top = n < 2 ? y1 : 234;
    const out = ((): P2[] => { const q = rect(-hx, -hz, hx, hz); return q; })(); void line;
    for (let y = n === 2 ? 228 : y0; y < top - 0.1; y += FLOOR) walls(m, out, out, y, Math.min(top, y + FLOOR), office, Math.round(y / FLOOR));
    m.section(`ribs ${n}`, 1e9, 5, () => {
      for (const [turn, w, d] of [[0, hx, hz], [90, hz, hx], [180, hx, hz], [270, hz, hx]] as const) m.put(0, 0, 0, turn, () => {
        const many = Math.round(w / 2.2); for (let k = 0; k <= many; k++) { const u = -w + (k * 2 * w) / many, wide = k % 3 ? 0.28 : 0.5, from = n === 2 ? 228 : y0; if (!turn && Math.abs(u) < 5 && n < 2) continue; stone(m, 0x2a2c31).box(u - wide, from, d, u + wide, y1 + (k % 3 ? 1.4 : 3.2), d + (k % 3 ? 0.5 : 0.95), 0.05, 'z'); if (k % 3 === 0) { gild(m).box(u - 0.1, from + 1, d + 0.95, u + 0.1, y1 + 4.4, d + 1.1, 0.02, 'z'); m.light(WARM, 2, 2).box(u - 0.03, from + 1, d + 1.1, u + 0.03, y1 + 4.2, d + 1.13, 0, 'z'); } }
        for (let y = (n === 2 ? 228 : y0) + FLOOR * 4; y < y1 - 3; y += FLOOR * 5) { gild(m, 0xb08030); for (let k = 0; k < many; k++) { const u = -w + ((k + 0.5) * 2 * w) / many; if (!turn && Math.abs(u) < 5.4 && n < 2) continue; m.beam([u - 0.75, y - 0.4, d + 0.12], [u, y + 0.5, d + 0.12], 0.12, 0.2).beam([u, y + 0.5, d + 0.12], [u + 0.75, y - 0.4, d + 0.12], 0.12, 0.2); } }
      });
      stone(m, INK).plate(grown(out, 0.5), y1 + 0.02, n < 2 ? [rect(-TIERS[n + 1][0], -TIERS[n + 1][1], TIERS[n + 1][0], TIERS[n + 1][1])] : []); gild(m).slab(grown(out, 0.62), y1 - 0.5, y1, [grown(out, 0.1)]);
    });
    if (n < 2) { const [ax, az] = TIERS[n + 1]; for (const s of [-1, 1]) for (const t of [-1, 1]) { if (!n) m.flood(s * (hx - 1.5), y1 + 0.5, t * (az - 4), [-s * 0.34, 1, 0], WARM, 900, 0.8).flood(t * (ax - 4), y1 + 0.5, s * (hz - 1.5), [0, 1, -s * 0.34], WARM, 900, 0.8); } fan(m, hx + 0.4, y1 - 3, 0, 90, 8, 11); fan(m, -hx - 0.4, y1 - 3, 0, -90, 8, 11); m.section('rails', 500, 2, () => rail(m, grown(out, -0.4), y1 + 0.02, true, WARM)); }
    if (n < 2) m.stop(-hx - 0.5, y0, -hz - 0.5, hx + 0.5, y1, hz + 0.5);
  });
  for (const s of [-1, 1]) for (const t of [-1, 1]) { m.flood(s * 33, 24.6, t * 20, [-s * 0.2, 1, 0], WARM, 3600, 1).flood(s * 18, 24.6, t * 32, [0, 1, -t * 0.2], WARM, 3600, 1); m.copy('red', s * 20, 217.5, t * 18.5); }
  // The crown: four steps of gold, and a hall of light under them.
  m.section('crown', 1e9, 3, () => {
    for (let k = 0; k < 5; k++) { const [a, b, y] = [14 - k * 2.3, 13 - k * 2.1, 248 + k * 3.4]; stone(m, k % 2 ? INK : 0x2c2e33).box(-a, y, -b, a, y + 3.4, b, 0.08, 'y'); gild(m).box(-a - 0.3, y + 3.1, -b - 0.3, a + 0.3, y + 3.45, b + 0.3, 0.05); m.light(PALE, 3, 6).box(-a - 0.04, y + 2.8, -b - 0.04, a + 0.04, y + 2.95, b + 0.04, 0, 'yY'); m.stop(-a, y, -b, a, y + 3.45, b); }
    gild(m).lathe([[1.6, 265], [0.9, 267], [0.5, 278], [0.12, 292], [0, 292]], 0, 0, -5, 12);
  });
  for (const t of [0, 90, 180, 270]) { const [d, w] = t % 180 ? [15, 14] : [14, 15]; void w; if (t) m.put(0, 0, 0, t, () => fan(m, 0, 240, d + 0.5, 0, 9, 13)); } m.copy('red', 0, 292.4, -5); m.stop(-15.5, 228, -14.5, 15.5, 248, 14.5);
}

/** Water made of light, down the whole front, and koi that swim up in it. */
function falls(m: Mason): void {
  const rnd = dice(17), at = (y: number): number => (y > 216 ? 14 : y > 160 ? 19.5 : 25) + 0.7;
  m.section('falls', 1e9, 8, () => {
    stone(m, 0x0c1418).box(-5, 24, 25, 5, 160, 25.45, 0, 'zY').box(-5, 160, 19.5, 5, 216, 19.95, 0, 'z');
    for (let k = 0; k < 250; k++) { const x = (rnd() + rnd() - 1) * 4.9, y1 = 26 + rnd() * 190, y0 = Math.max(24.2, y1 - 10 - rnd() * 34), w = 0.035 + rnd() * 0.1; for (const [a, b] of [[24, 160], [160, 216]]) { const [p, q] = [Math.max(a, y0), Math.min(b, y1)]; if (q - p < 1) continue; const z = at((p + q) / 2) + rnd() * 0.25; m.light([FALL, 0xd8faff, 0x58c8f0][k % 3], [0.9, 1.8, 0.7][k % 3], 3).box(x - w, p, z, x + w, q, z + 0.03, 0, 'z'); } }
    // Where it turns over a step it goes as a sheet.
    for (const [y, z0, z1] of [[160, 20, 25.8], [216, 14.5, 20.3]] as const) m.light(FALL, 0.8, 3).sheet(6, 3, (s, t) => [(s - 0.5) * 9.4, y + 0.3 - 0.3 * t * t, mix(z0, z1, t)], true);
    m.light(0xe4fcff, 1.6, 30).sheet(14, 5, (s, t) => { const a = s * 6.283; return [Math.sin(a) * (1 + t * 5.4), 24.3 + 1.6 * (1 - t) ** 2 + 0.3 * Math.sin(a * 5 + t * 6), 29.5 + Math.cos(a) * (0.6 + t * 2.9)]; }, true);
  });
  m.part('koi', 1400, () => { m.light(0xff8a2c, 4, 4).sheet(8, 9, (s, t) => { const a = -s * 6.283, r = Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)) ** 0.7 * 0.55 * (t < 0.3 ? 0.4 + t * 2 : 1); return [Math.sin(a) * r + 0.25 * Math.sin(t * 5), t * 3.2, Math.cos(a) * r * 0.5]; }); m.quad([0, 0.35, 0], [-0.8, -0.7, 0.05], [0, -0.3, 0], [0.8, -0.7, 0.05], true); m.quad([0.3, 2.3, 0], [1.1, 1.7, 0.1], [0.9, 1.4, 0.1], [0.3, 1.8, 0], true).quad([-0.1, 2.3, 0], [-0.3, 1.8, 0], [-0.9, 1.4, 0.1], [-0.9, 1.7, 0.1], true); }, 'same');
  for (let k = 0; k < 14; k++) { const x = (rnd() - 0.5) * 7; for (const [a, b, z] of [[25, 159, 26.3], [161, 214, 20.8]] as const) if (k % 2 === (a > 100 ? 1 : 0)) m.movers.push({ part: 'koi', path: [[x, a, z], [x + 1.6, mix(a, b, 0.3), z], [x - 1.2, mix(a, b, 0.7), z], [x, b, z], [x, b, z - 4.5], [x, a, z - 4.5]], seconds: 34 + k * 3, phase: k * 0.37, turn: 0, round: true, still: true, tint: 0xffffff }); }
}

/** The line of its back, the way it swims, and how thick it is. It climbs, so its back is what one sees from the street. */
const SPINE = (t: number): P3 => [6.2 * Math.sin(t * 5.4 - 0.5) * (1 - 0.35 * t), 219 + t * 74, 20.5 + 3.5 * Math.sin(t * Math.PI) + 2 * t];
const GIRTH = [0.9, 1.5, 2.6, 4, 5.3, 6.2, 6.6, 6.7, 6.6, 6.2, 5.3, 3.5];
const thick = (t: number): number => { const q = Math.min(0.9999, Math.max(0, t)) * (GIRTH.length - 1), i = Math.floor(q); return mix(GIRTH[i], GIRTH[i + 1], smooth(q - i)); };
function frame(t: number): { o: P3; side: P3; up: P3; out: P3 } {
  const [a, b] = [SPINE(t - 0.01), SPINE(t + 0.01)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), up: P3 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], s = Math.hypot(up[1], up[0]), side: P3 = [up[1] / s, -up[0] / s, 0];
  return { o: SPINE(t), side, up, out: [side[1] * up[2] - side[2] * up[1], side[2] * up[0] - side[0] * up[2], side[0] * up[1] - side[1] * up[0]] };
}
/** A point on its skin: along the body, around it from the middle of its back, and off it. */
function skin(t: number, a: number, off = 0): P3 { const { o, side, out } = frame(t), r = thick(t), [u, w] = [Math.sin(a) * (r + off), Math.cos(a) * (r * 1.12 + off)]; return [o[0] + side[0] * u + out[0] * w, o[1] + side[1] * u + out[1] * w, o[2] + side[2] * u + out[2] * w]; }
function carp(m: Mason): void {
  const rnd = dice(23);
  m.section('carp', 1e9, 3, () => {
    gild(m, 0xc88a2c).sheet(36, 64, (s, t) => skin(t * 0.8, s * 6.2832)); m.use('paint', 0xf0a024, { metal: 0.15, rough: 0.7, dirt: 0 }).sheet(36, 16, (s, t) => skin(0.8 + t * 0.2, s * 6.2832)); m.sheet(24, 6, (s, t) => { const p = skin(0.9999, s * 6.2832), c = SPINE(1.02), k = Math.cos(t * 1.57); return [mix(c[0], p[0], k), mix(c[1], p[1], k) + 1.1 * Math.sin(t * 1.57), mix(c[2], p[2], k)]; });
    // The head: plates of the cheeks, eyes, a mouth, and the long whiskers of something that will be a dragon.
    for (const s of [-1, 1]) {
      m.use('paint', 0xffc050, { metal: 0.15, rough: 0.6, dirt: 0 }).sheet(10, 10, (u, v) => skin(0.79 + v * 0.115 * Math.sin(Math.PI * (0.15 + u * 0.7)) ** 0.5, s * (0.75 + u * 1.3), 0.5 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.5 + 0.5)) + 0.16), true);
      const e = skin(0.915, s * 0.98, 0.1); gild(m, 0xffe0a0).lathe([[0, 1.15], [0.8, 0.8], [1.15, 0], [0.8, -0.8], [0, -1.15]], ...e, 20); m.light(0xfff0d0, 2.6, 3).lathe([[0, 0.8], [0.55, 0.55], [0.8, 0], [0.55, -0.55], [0, -0.8]], e[0] + s * 0.42, e[1], e[2] + 0.42, 16); m.use('paint', 0x0a0806, { rough: 0.3, dirt: 0 }).lathe([[0, 0.5], [0.35, 0.35], [0.5, 0], [0.35, -0.35], [0, -0.5]], e[0] + s * 0.72, e[1], e[2] + 0.78, 14);
      const w = skin(0.985, s * 1.3, 0.1); gild(m, 0xffd890).tube(Array.from({ length: 22 }, (_, i): P3 => { const q = i / 21; return [w[0] + s * (9 * q + 1.5 * Math.sin(q * 7)), w[1] + 4 * Math.sin(q * 3.4) - 7 * q * q, w[2] + 3.4 * q + Math.sin(q * 8)]; }), (q) => 0.26 * (1 - q * 0.85), 8);
      // Breast and belly fins, spread like hands.
      for (const [t0, long, wide, a] of [[0.745, 13.5, 1, 1.45], [0.43, 7.5, 0.8, 1.6]] as const) { const o = skin(t0, s * a, -0.3); const ray = (u: number, v: number): P3 => { const g = (-0.25 - u * 1.25) * wide, l = long * v * (1 - 0.32 * u) * (0.94 + 0.06 * Math.cos(u * 40)); return [o[0] + s * Math.cos(g) * l, o[1] + Math.sin(g) * l + 1.6 * v * v, o[2] + 2.4 * v * v + 0.28 * Math.cos(u * 50) * v]; }; gild(m, 0xffb040).sheet(40, 8, ray, true); m.light(0xffa838, 1.6, 2); for (let k = 0; k <= 10; k++) m.tube(Array.from({ length: 7 }, (_, i): P3 => { const p = ray(k / 10, i / 6); return [p[0], p[1], p[2] + 0.1]; }), 0.06, 4, 0, false); }
    }
    const back = (u: number, v: number): P3 => { const t = 0.72 - u * 0.4, p = skin(t - v * 0.055, 0), f = frame(t), h = v * (7 * Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.72)) ** 0.8) * (0.95 + 0.05 * Math.cos(u * 90)); return [p[0] + f.out[0] * h + 0.9 * v * Math.sin(u * 9), p[1] + f.out[1] * h, p[2] + f.out[2] * h]; };
    gild(m, 0xffb040).sheet(60, 6, back, true); m.light(0xffa838, 1.6, 2); for (let k = 0; k <= 18; k++) m.tube(Array.from({ length: 5 }, (_, i): P3 => back(k / 18, i / 4)), 0.07, 4, 0, false);
    // The tail, in two sails.
    for (const s of [-1, 1]) { const o = SPINE(0.02), ray = (u: number, v: number): P3 => { const a = 0.12 + u * 1.05, l = v * (9 + 7 * u) * (0.95 + 0.05 * Math.cos(u * 46)); return [o[0] + s * Math.sin(a) * l + 1.2 * Math.sin(v * 3) * s, o[1] - Math.cos(a) * l, o[2] + 2.6 * Math.sin(v * 2.4 + u) * v]; }; gild(m, 0xffb040).sheet(36, 10, ray, true); m.light(0xffa838, 1.6, 2); for (let k = 0; k <= 9; k++) m.tube(Array.from({ length: 8 }, (_, i): P3 => { const p = ray(k / 9, i / 7); return [p[0], p[1], p[2] + 0.1]; }), 0.07, 4, 0, false); }
    // Lines of light along the gills, the brow and the nose, so that it has a face by night.
    m.light(0xffb848, 2.2, 3); for (const s of [-1, 1]) { m.tube(Array.from({ length: 13 }, (_, i): P3 => { const u = i / 12; return skin(0.79 + 0.006, s * (0.35 + u * 1.9), 0.3 + 0.2 * Math.sin(u * 3.1)); }), 0.12, 5, 0, false); m.tube(Array.from({ length: 13 }, (_, i): P3 => { const u = i / 12; return skin(0.83 + u * 0.15, s * (0.32 + 0.3 * Math.sin(u * 3.1)), 0.14); }), 0.09, 5, 0, false); m.tube(Array.from({ length: 13 }, (_, i): P3 => { const u = i / 12; return skin(0.81 + 0.1 * Math.sin(u * 3.1) ** 0.6, s * (0.9 + u * 1.1), 0.62); }), 0.09, 5, 0, false); }
    // The mouth.
    gild(m, 0xffd890).tube(Array.from({ length: 17 }, (_, i): P3 => { const a = (i / 16) * 6.283, c = SPINE(1.008); return [c[0] + Math.sin(a) * 1.5, c[1] + 0.9, c[2] + Math.cos(a) * 1.2]; }), 0.34, 8, 0, false); m.light(0xffe0a0, 3, 6).put(SPINE(1.01)[0], SPINE(1.01)[1] + 1.2, SPINE(1.01)[2], 0, () => m.lathe([[0, 1.1], [0.8, 0.8], [1.1, 0], [0.8, -0.8], [0, -1.1]], 0, 0, 0, 20));
  });
  // Scales, in rows that lie over each other. A few patches are red and white, as on the carp in gardens.
  const rows = 40; for (let j = 0; j < rows; j++) { const t = 0.045 + (j / rows) * 0.755, n = Math.max(7, Math.round((thick(t) * 6.6) / 1.9)); for (let k = 0; k < n; k++) { const a = ((k + (j % 2) / 2) / n) * 6.2832, size = ((thick(t) * 6.6) / n) * 0.92, p = skin(t, a, 0.02), q = skin(t, a, 1), f = frame(t), no: P3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], side: P3 = [f.up[1] * no[2] - f.up[2] * no[1], f.up[2] * no[0] - f.up[0] * no[2], f.up[0] * no[1] - f.up[1] * no[0]], patch = Math.sin(t * 17 + 1.5 * Math.cos(a)) * Math.cos(a - 0.5) > 0.42; m.hang('scale', p, [side[0] * size, side[1] * size, side[2] * size], [f.up[0] * size * 1.25, f.up[1] * size * 1.25, f.up[2] * size * 1.25], [no[0] * size, no[1] * size, no[2] * size], patch ? 0xff5a20 : [0xffc24c, 0xf2ac38, 0xffd070][Math.floor(rnd() * 3)]); } }
  for (const s of [-1, 1]) m.flood(s * 17, 218, 19, [-s * 0.3, 1, 0.2], PALE, 5200, 1).flood(s * 13, 249, 13.4, [-s * 0.1, 1, 0.5], PALE, 3200, 1).flood(s * 20, 249, 20, [-s * 0.55, 1, 0.1], PALE, 1100, 1);
  for (let k = 0; k < 11; k++) { const c = SPINE(0.05 + k * 0.09), r = thick(0.05 + k * 0.09) * 0.9; m.stop(c[0] - r, c[1] - 3.4, c[2] - r, c[0] + r, c[1] + 3.4, c[2] + r); }
}

const holeAround = (r: number): P2[] => circle(r, 48);
/** Blocks for a floor with a round hole in it. */
function holed(m: Mason, r: number, x: number, z: number, y0: number, y1: number): void { const n = 8; for (let k = 0; k < n; k++) { const [a, b] = [-r + (k * 2 * r) / n, -r + ((k + 1) * 2 * r) / n], w = Math.sqrt(Math.max(0, r * r - Math.min(Math.abs(a), Math.abs(b)) ** 2)); for (const s of [-1, 1]) m.stop(s * w, y0, a, s * x, y1, b); } for (const s of [-1, 1]) m.stop(-x, y0, s * r, x, y1, s * z); }

/** The hall: pillars that open into fans, counters along both sides, and a pond around the way down. */
function hall(m: Mason): void {
  const [X, Z] = [33, 31], way = [[-6, 6, 0, 9]] as const;
  m.section('hall', 1e9, 1.6, () => {
    m.use('marble', 0x2a2628, { kind: 'polished', dirt: 0.05 }).plate(rect(-X, -Z, X, Z + 3), 0.05, [holeAround(12.6)]); gild(m); for (const r of [13.4, 17.6, 18.1]) m.plate(circle(r + 0.09, 72), 0.056, [circle(r, 72)]); for (let k = 0; k < 24; k++) m.put(0, 0.056, 0, k * 15, () => m.quad([-0.05, 0, 17.5], [0.05, 0, 17.5], [0.3, 0, 13.5], [-0.3, 0, 13.5]));
    stone(m, 0x2c2c30); room(m, [-X, -Z, X, Z], 0, CEIL, { s: [[-6, 6, 0, 9 + 6]] }); void way; face(m, 0, Z, 180, -7, 8.8, 7, 15.2, [arch(0, 0, 12, 9, 20).map(([x, y]): P2 => [x, Math.min(y, -8.9)])], 0.1);
    m.use('steel', 0xa87c30, { metal: 0.8, rough: 1.1, dirt: 0.05 }).plate(rect(-X, -Z, X, Z), CEIL, [circle(11, 48)], false); m.light(WARM, 1.5, 5).plate(circle(11, 48), CEIL + 0.4, [], false); gild(m).wall(circle(11, 48), CEIL, CEIL + 0.42, true);
    for (let x = -30; x <= 30; x += 6) for (let z = -28; z <= 28; z += 5.6) if (Math.hypot(x, z) > 15) { m.light(WARM, 3.4, 5).box(x - 1.2, CEIL - 0.03, z - 0.04, x + 1.2, CEIL - 0.01, z + 0.04, 0, 'Y').box(x - 0.04, CEIL - 0.03, z - 1.2, x + 0.04, CEIL - 0.01, z + 1.2, 0, 'Y'); }
    // Pillars.
    for (const x of [-21, 21]) for (const z of [-22, -7.4, 7.4, 22]) { stone(m, INK).lathe([[1.5, 0], [1.5, 0.5], [1.1, 0.7], [1, 13]], x, 0, z, 16); gild(m); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; m.beam([x + Math.sin(a) * 1.08, 0.7, z + Math.cos(a) * 1.08], [x + Math.sin(a) * 1, 13, z + Math.cos(a) * 1], 0.07, 0.07); m.quad([x + Math.sin(a - 0.2) * 1, 12, z + Math.cos(a - 0.2)], [x + Math.sin(a + 0.2) * 1, 12, z + Math.cos(a + 0.2)], [x + Math.sin(a + 0.25) * 4, CEIL, z + Math.cos(a + 0.25) * 4], [x + Math.sin(a - 0.25) * 4, CEIL, z + Math.cos(a - 0.25) * 4], true); } m.light(PALE, 5, 14).put(x, 12.3, z, 0, () => ring(m, 1.1, 1.4, 0, 0, 0, 24)); m.pillar(1.3, x, z, 0, CEIL); }
    // Counters with brass bars and green lamps.
    for (const s of [-1, 1]) { const a = s * 26.5; stone(m, INK).box(a - 0.5, 0, -25, a + 0.5, 1.15, 25, 0.04, 'y'); gild(m).box(a - 0.62, 1.15, -25.1, a + 0.62, 1.24, 25.1, 0.03); m.stop(a - 0.6, 0, -25, a + 0.6, 3, 25); gild(m, 0xb88a38); for (let z = -24.8; z < 25; z += 0.22) m.box(a - 0.012, 1.24, z - 0.012, a + 0.012, 2.9, z + 0.012, 0, 'yY'); m.box(a - 0.1, 2.9, -25, a + 0.1, 3.06, 25, 0.02); m.light(JADE, 2.4, 3).box(a - s * 0.64, 0.12, -25, a - s * 0.6, 0.18, 25, 0, 'xX'); for (let k = 0; k < 8; k++) { const z = -21.9 + k * 6.26; gild(m).lathe([[0.1, 1.24], [0.02, 1.28], [0.02, 1.6], [0, 1.6]], a + s * 0.3, 0, z + 0.8, 10); m.light(JADE, 4, 4).lathe([[0.2, 1.58], [0.14, 1.72], [0, 1.74]], a + s * 0.3, 0, z + 0.8, 12); } }
    // The far wall: a sun over the elevators.
    gild(m).plate(rect(-9, -Z + 0.02, 9, -Z + 1.4), 0.1); m.use('carpet', 0x7c1418, { dirt: 0.1 }).plate(rect(-3, -Z + 1.4, 3, -13.6), 0.07).plate(rect(-3, 13.6, 3, Z + 3), 0.07);
  });
  fan(m, 0, 5.2, -Z + 0.5, 0, 13, 21); for (const x of [-6, -2, 2, 6]) m.copy('lift', x, 0.1, -Z + 0.3, 0);
  for (const s of [-1, 1]) { letters(m, '両替 EXCHANGE', 0.8, s * (X - 0.05), 4.6, 0, -s * 90, { color: PALE, glow: 2.4, deep: 0.08 }); for (let k = 0; k < 8; k += 2) m.place('clerk', s * 28, 0.05, -22 + k * 6.26, -s * 90); m.place('guard', s * 9.6, 0.05, -28, 0); m.place('courier', s * 24.4, 0.05, 9.4 * s, s * 90); for (const z of [-28, 28]) m.copy('pot', s * 23.8, 0.05, z); }
  m.place('passer', 7.5, 0.05, 20, 200); m.place('passer', 8.7, 0.05, 19.2, -40); m.place('guard', 0, 0.05, -15, 0);
  // Coins that hang in the air as if somebody had thrown them, up to the lamp.
  const rnd = dice(77); for (let k = 0; k < 560; k++) { const q = rnd(), a = k * 2.4 + q * 2, r = 2.4 + 7.6 * q ** 0.7 + rnd(); m.copy('coin', Math.sin(a) * r, 8.5 + 9.6 * (1 - Math.abs(q - 0.45)) * rnd() ** 0.5, Math.cos(a) * r, rnd() * 360); }
  holed(m, SHAFT, 34, 32, -0.9, 0.05); for (const s of [-1, 1]) { m.stop(s * 34, -0.5, -32, s * 45, 0.02, 32); m.stop(-45, -0.5, s * 32, 45, 0.02, s * 43); m.stop(-6, 0, s * 12.1 - 0.4, 6, 0.5, s * 12.1 + 0.4); m.stop(s * 12.1 - 0.4, 0, -6, s * 12.1 + 0.4, 0.5, 6); m.stop(-10.6, 0, s * 8.6 - 2, -5.6, 0.5, s * 8.6 + 1); m.stop(5.6, 0, s * 8.6 - 2, 10.6, 0.5, s * 8.6 + 1); }
}

/** The pond, its edge over the shaft, the water that goes down, and the room it lands in. */
function shaft(m: Mason): void {
  const { y, high } = VAULT;
  m.section('pond', 1e9, 1.2, () => {
    stone(m, INK).turned([[12.7, 0.05], [12.7, 0.5], [12.1, 0.5], [12.1, -0.35], [8.5, -0.35], [8.5, 0.04], [SHAFT, 0.04], [SHAFT, -0.9]].toReversed() as [number, number][], 0, 0, 0, 72); m.use('paint', 0x0c5058, { kind: 'polished', rough: 0.15, dirt: 0 }).plate(circle(12.1, 72), 0.28, [circle(8.1, 72)]); m.light(0x38c8d8, 1.2, 8).put(0, -0.3, 0, 0, () => ring(m, 8.6, 12, 0, 0, 0, 72)); gild(m).put(0, 0.505, 0, 0, () => ring(m, 12.15, 12.65, 0, 0, 0, 72));
    m.part('small koi', 60, () => m.fine(6, () => { m.use('paint', 0xffffff, { dirt: 0 }).sheet(8, 10, (s, t) => { const a = s * 6.283, r = 0.1 * Math.sin(Math.PI * (t * 0.9 + 0.06)) ** 0.7; return [Math.sin(a) * r + 0.04 * Math.sin(t * 5), Math.cos(a) * r * 0.7, (t - 0.5) * 0.7]; }, true); m.quad([0, 0, -0.34], [-0.12, 0, -0.55], [0, 0, -0.46], [0.12, 0, -0.55], true); }), 'same');
    const rnd = dice(31); for (let k = 0; k < 30; k++) { const a = rnd() * 6.283, r = 9 + rnd() * 2.6; m.copy('small koi', Math.sin(a) * r, 0.3, Math.cos(a) * r, rnd() * 360, [0xff6a28, 0xf4ece0, 0xffb040, 0xe03820][k % 4]); }
    // Two arched bridges to a ring of stone, where the elevator of the shaft used to be.
    stone(m, 0x2c2e33); m.wall(holeAround(SHAFT), high, -0.9, true, true, true);
    m.light(FALL, 0.5, 3); for (let k = 0; k < 230; k++) { const a = rnd() * 6.283, w = 0.006 + rnd() ** 2 * 0.05, r = SHAFT - 0.35 - rnd() * 0.4, top = k % 3 ? 0.2 : -2 - rnd() * 8, end = k % 4 ? y + 0.3 : mix(top, y, 0.5 + rnd() * 0.4); m.light([FALL, 0xe4fcff, 0x70d8f4][k % 3], [0.26, 0.55, 0.16][k % 3], 1.4).sheet(1, 8, (s, t) => { const b = a + (s - 0.5) * w, q = mix(end, top, t); return [Math.sin(b) * (r + 0.05 * Math.sin(q)), q, Math.cos(b) * (r + 0.05 * Math.sin(q))]; }, true); }
    // The pool it lands in.
    stone(m, INK).turned([[9.2, y], [9.2, y + 0.45], [8.7, y + 0.45], [8.7, y - 0.4]].toReversed() as [number, number][], 0, 0, 0, 64); m.use('paint', 0x0c5058, { kind: 'polished', rough: 0.15, dirt: 0 }).plate(circle(8.7, 64), y + 0.24, [circle(4.1, 48)]); m.light(0x58d8e8, 1.8, 16).put(0, y - 0.3, 0, 0, () => ring(m, 4.2, 8.6, 0, 0, 0, 64));
    stone(m, 0x2c2e33).lathe([[4.1, y], [4.1, y + 0.45], [0, y + 0.45]], 0, 0, 0, 48); gild(m).plate(circle(3.6, 48), y + 0.46, [circle(3.4, 48)]); m.use('granite', 0x34363a).box(-1.5, y, 4, 1.5, y + 0.45, 9.2, 0.03).box(-1.5, y, -9.2, 1.5, y + 0.45, -4, 0.03);
  });
  m.pillar(4.1, 0, 0, y, y + 0.45); m.stop(-1.5, y, -9.2, 1.5, y + 0.45, 9.2); for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283, [x, z] = [Math.sin(a) * (SHAFT + 0.8), Math.cos(a) * (SHAFT + 0.8)]; m.stop(x - 1.6, high, z - 1.6, x + 1.6, -0.9, z + 1.6); }
}

/** The room in front of the vault: small doors up to the ceiling, and one large one. */
function vault(m: Mason): void {
  const { x: X, z: Z, y, high } = VAULT, r = 3.5, mid = y + 2.9, way: P2[] = circle(r, 48).map(([a, b]): P2 => [a, Math.min(-y, b - mid)]);
  m.section('vault', 260, 1.2, () => {
    m.use('marble', 0x2a2628, { kind: 'polished', dirt: 0.05 }).plate(rect(-X, -Z, X, Z), y, [circle(8.9, 64)]); gild(m); for (const q of [10.2, 10.6]) m.plate(circle(q + 0.07, 64), y + 0.005, [circle(q, 64)]);
    stone(m, 0x34343a); room(m, [-X, -Z, X, Z], y, high, { n: [[-4, 4, y, y + 7]], w: [[WEST[0], WEST[1], y, y + 4.5]] }); m.plate(rect(-X, -Z, X, Z), high, [holeAround(SHAFT)], false);
    gild(m, 0xc8943c); face(m, 0, -Z, 0, -4, y, 4, y + 7, [way], 2); gild(m).put(0, mid, -Z, 0, () => { m.turned([[3.5, 0], [3.5, 0.3], [4.3, 0.3], [4.6, 0]].toReversed() as [number, number][], 0, 0, 0, 64); for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; m.lathe([[0.13, 0.3], [0.13, 0.42], [0, 0.45]], Math.sin(a) * 3.95, 0, Math.cos(a) * 3.95, 8); } }, 90); stone(m, 0x3a3a40).box(-3.2, y - 0.2, -Z - 2.1, 3.2, y + 0.012, -Z + 0.1, 0);
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) m.light(WARM, 6, 9).box(s * 15 - 2.6, high - 0.06, -15 + k * 6 - 0.1, s * 15 + 2.6, high - 0.02, -15 + k * 6 + 0.1, 0, 'Y');
    for (const s of [-1, 1]) { m.light(PALE, 2.2, 4).box(s * X - s * 0.1, y + 8.35, -Z, s * X - s * 0.14, y + 8.45, Z, 0, 'xX'); gild(m).box(s * X, y + 8.1, -Z, s * (X - 0.5), y + 8.3, Z, 0.03, s > 0 ? 'X' : 'x'); }
  });
  for (let j = 0; j < 4; j++) { for (let k = 0; k < 18; k++) for (const s of [-1, 1]) { const z = -17 + k * 2; if (s < 0 && Math.abs(z) < 4) { if (j < 3) continue; } m.copy('boxes', s * (X - 0.01), y + 0.05 + j * 2, z, -s * 90); } for (let k = 0; k < 22; k++) { const x = -21 + k * 2; m.copy('boxes', x, y + 0.05 + j * 2, Z - 0.01, 180); if (Math.abs(x) > 4.9) m.copy('boxes', x, y + 0.05 + j * 2, -Z + 0.01, 0); } }
  // The door, a meter and a half of steel, pushed open.
  m.section('door', 260, 1, () => m.put(4.3, mid, -Z + 0.5, -104, () => m.put(-3.9, 0, 0, 0, () => {
    m.use('metal', 0xb0a898, { metal: 0.9, rough: 0.6, dirt: 0.1 }).turned([[0, 1.5], [2.7, 1.5], [2.7, 1.3], [3.1, 1.3], [3.3, 0.7], [3.45, 0.7], [3.45, 0], [0, 0]].toReversed() as [number, number][], 0, 0, 0, 64); gild(m);
    for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; m.beam([Math.sin(a) * 2.9, 0.95, Math.cos(a) * 2.9], [Math.sin(a) * 3.62, 0.95, Math.cos(a) * 3.62], 0.2, 0.2); } for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; m.beam([Math.sin(a) * 0.5, 1.6, Math.cos(a) * 0.5], [Math.sin(a) * 2.5, 1.6, Math.cos(a) * 2.5], 0.16, 0.16); }
    m.turned([[0.7, 1.5], [0.7, 1.75], [0, 1.9]].toReversed() as [number, number][], 0, 0, 0, 32); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; m.beam([0, 2, 0], [Math.sin(a) * 1.1, 2, Math.cos(a) * 1.1], 0.07, 0.07); } m.tube(Array.from({ length: 25 }, (_, i): P3 => [Math.sin((i / 24) * 6.283) * 1.1, 2, Math.cos((i / 24) * 6.283) * 1.1]), 0.06, 8, 0, false);
  }), 90, 0)); m.stop(4.1, y, -Z + 0.3, 6.6, y + 6.4, -Z + 8);
  for (const s of [-1, 1]) { m.stop(s * X, y, s < 0 ? WEST[1] : -Z, s * (X + 1), high, Z); m.stop(s * 3.2, y, -Z - 2, s * X, high, -Z); m.place('guard', s * 6.8, y, -Z + 10 + s, s * 20); } m.stop(-X - 1, y, -Z, -X, high, WEST[0]); m.stop(-X - 1, y + 4.5, WEST[0], -X, high, WEST[1]); m.stop(-X, y, Z, X, high, Z + 1); m.stop(-3.2, y + 6.2, -Z - 2, 3.2, high, -Z); m.stop(-X - 1, y - 1, -40, X + 1, y, Z + 1);
  holed(m, SHAFT, X, Z, high, high + 1);
  m.place('officer', -12, y, -9, 60); m.place('clerk', -10.8, y, -8.4, -120); for (const s of [-1, 1]) m.copy('pot', s * 19.8, y, 15.8);
}

/** What the door is for. Bars of gold, and glasses with the colors that somebody was made to give away. */
function gold(m: Mason): void {
  const [x0, z0, x1, z1] = VAULT.gold, { y } = VAULT, top = y + 6, hole: P2[] = Array.from({ length: 15 }, (_, k): P2 => { const a = (k / 15) * 6.283, r = 1.75 + 0.35 * Math.sin(k * 2.7) + 0.2 * Math.cos(k * 5.1); return [-(HOLE[0] + HOLE[1]) / 2 + Math.sin(a) * r, Math.min(-y, -(y + 1.5) + Math.cos(a) * r)]; });
  m.section('gold', 200, 1.1, () => {
    m.use('checker', 0x8a7040, { metal: 0.8, dirt: 0.1 }).plate(rect(x0, z0, x1, z1), y + 0.01); m.use('metal', 0x8c6a30, { metal: 0.8, rough: 0.8, dirt: 0.15 }); room(m, [x0, z0, x1, z1], y, top, { s: [[-4, 4, y, top]], e: [[HOLE[0] - 0.6, HOLE[1] + 0.6, y, y + 4]] }); m.plate(rect(x0, z0, x1, z1), top, [], false); wall(m, 'z', z1, -1, -4, -3.3, y, top); wall(m, 'z', z1, -1, 3.3, 4, y, top);
    // The hole: broken plate, and behind it the wall it went through.
    m.put(x1, 0, 0, -90, () => m.plate(door(-HOLE[1] * -1 - 0.6, y, -HOLE[0] * -1 + 0.6, y + 4).map(([a, b]): P2 => [a, b]), 0, [hole.map(([a, b]): P2 => [-a, b])]), 90); m.use('rawConcrete', 0x8a8478, { dirt: 0.7 }); const rnd = dice(8); for (let k = 0; k < 26; k++) { const s = 0.12 + rnd() * 0.34; m.put(x1 - 0.2 - rnd() ** 2 * 2.8, y + s * 0.3, mix(HOLE[0], HOLE[1], rnd()), rnd() * 360, () => m.box(-s, -s * 0.5, -s * 0.7, s, s * 0.5, s * 0.7, 0.04), rnd() * 40); }
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) m.light(PALE, 6, 10).box(s * 7 - 3, top - 0.05, z0 + 2.4 + k * 4.6 - 0.08, s * 7 + 3, top - 0.02, z0 + 2.4 + k * 4.6 + 0.08, 0, 'Y');
    // Shelves of glasses along the back wall.
    const C = [0xff2e88, 0x38e0ff, 0xffd030, 0x8a50ff, 0x40ff90, 0xff6a28]; for (let j = 0; j < 4; j++) { const h = y + 0.9 + j * 1.05; gild(m).box(-13, h - 0.06, z0, 13, h, z0 + 0.7, 0.01, 'z'); for (let k = 0; k < 42; k++) { const x = -12.6 + k * 0.615; if ((k * 7 + j * 5) % 11 === 0) continue; m.light(C[(k * 5 + j * 2 + Math.floor(k / 7)) % 6], 1.7, 1.4).lathe([[0.1, h], [0.11, h + 0.34], [0.05, h + 0.42], [0, h + 0.42]], x, 0, z0 + 0.36, 8); gild(m).lathe([[0.06, h + 0.42], [0.06, h + 0.5], [0, h + 0.5]], x, 0, z0 + 0.36, 6); } }
  });
  for (const x of [-12.4, -9.4, -6.4, 6.4, 9.4]) for (let k = 0; k < 7; k++) { const z = -35.4 + k * 2; if (x > 0 && z > HOLE[0] - 1 && z < HOLE[1] + 1) continue; for (let j = 0; j < ((k * 3 + Math.abs(Math.round(x))) % 3) + 1; j++) m.copy('bars', x, y + 0.02 + j * 0.66, z, 90 + ((k * 5 + j) % 3) - 1); m.stop(x - 0.5, y, z - 0.7, x + 0.5, y + 1.3, z + 0.7); }
  for (const s of [-1, 1]) m.stop(s * x1, y, z0, s * (x1 + 0.8), top, s > 0 ? HOLE[0] : z1); m.stop(x1, y, HOLE[1], x1 + 0.8, top, z1); m.stop(x1, y + 3.3, HOLE[0], x1 + 0.8, top, HOLE[1]); m.stop(x0, y, z0 - 0.8, x1, top, z0 + 0.7); m.stop(x0, top, z0, x1, top + 0.8, z1);
}

/** Where the people play whose cards have no limit: a room of glass behind the carp's tail, with a terrace around it. */
function salon(m: Mason): void {
  const [hx, hz] = [TIERS[2][0], TIERS[2][1]], y = SALON, top = 227.4;
  m.section('salon', 700, 1.4, () => {
    m.use('carpet', 0x6c1018, { dirt: 0.05 }).plate(rect(-hx, -hz, hx, hz), y); m.use('steel', 0xa87c30, { metal: 0.8, rough: 1.1, dirt: 0.05 }).plate(rect(-hx, -hz, hx, hz), top, [circle(6, 40)], false); m.light(WARM, 1.5, 4).plate(circle(6, 40), top + 0.3, [], false); gild(m).wall(circle(6, 40), top, top + 0.32, true); stone(m, INK).box(-hx - 0.4, top, -hz - 0.4, hx + 0.4, 228, hz + 0.4, 0.04);
    for (const [turn, w, d] of [[0, hx, hz], [90, hz, hx], [180, hx, hz], [270, hz, hx]] as const) m.put(0, 0, 0, turn, () => { const n = 7; for (let k = 0; k <= n; k++) { const u = -w + (k * 2 * w) / n; gild(m).box(u - 0.14, y, d - 0.14, u + 0.14, top, d + 0.14, 0.02, 'y'); if (k < n && (turn || k !== 3)) m.pane([u + 0.14, y + 0.1, d], [u + (2 * w) / n - 0.14, y + 0.1, d], [u + (2 * w) / n - 0.14, top, d], [u + 0.14, top, d]); } });
    // The bar, in front of a wall of bottles.
    stone(m, INK).box(-7, y, -9.4, 7, y + 1.08, -8.7, 0.04, 'y'); gild(m).box(-7.2, y + 1.08, -9.5, 7.2, y + 1.15, -8.5, 0.03); m.light(RED, 2.4, 4).box(-7, y + 0.1, -8.68, 7, y + 0.16, -8.66, 0, 'z'); stone(m, 0x2c2e33).box(-7.4, y, -12.6, 7.4, y + 5.4, -12, 0.04, 'y'); for (let j = 0; j < 4; j++) { m.light(WARM, 2.4, 2).box(-7, y + 1.3 + j * 0.95, -11.99, 7, y + 1.34 + j * 0.95, -11.96, 0, 'z'); for (let k = 0; k < 40; k++) m.use('paint', [0x6a3a14, 0x1c4a2c, 0xc8b070, 0x7a1c1c, 0x2c4a6c][(k * 3 + j) % 5], { kind: 'polished', dirt: 0 }).lathe([[0.045, 0], [0.045, 0.2], [0.016, 0.27], [0.016, 0.34], [0, 0.34]], -6.8 + k * 0.345, y + 1.35 + j * 0.95, -11.8, 7); gild(m).box(-7, y + 1.31 + j * 0.95, -12, 7, y + 1.35 + j * 0.95, -11.6, 0, 'z'); }
  });
  for (const [x, z] of [[-8.5, 6], [8.5, 6], [-9, -3], [9, -3], [0, 1.4]]) { m.copy('game', x, y, z, x * 4); m.stop(x - 1.4, y, z - 0.8, x + 1.4, y + 0.85, z + 0.8); m.place('clerk', x, y, z - 1.5, 0); m.place('passer', x + 1.9, y, z + 1.1, 230); }
  m.place('guard', -3.2, y, 11.6, 0); m.place('clerk', 2, y, -10.6, 0); m.stop(-7.2, y, -12.6, 7.2, y + 1.15, -8.5); m.copy('lift', -11, y, -hz + 0.5, 0); const rnd = dice(6); for (let k = 0; k < 120; k++) { const a = rnd() * 6.283, r = rnd() ** 0.5 * 5.6; m.copy('coin', Math.sin(a) * r, y + 5 + rnd() * 4.6, Math.cos(a) * r, rnd() * 360); }
  m.stop(-hx - 0.4, top, -hz - 0.4, hx + 0.4, 228, hz + 0.4); for (const s of [-1, 1]) m.stop(s * hx - 0.14, y, -hz, s * hx + 0.14, top, hz); m.stop(-hx, y, -hz - 0.14, hx, top, -hz + 0.14); for (const s of [-1, 1]) m.stop(s * 2.2, y, hz - 0.14, s * hx, top, hz + 0.14); m.stop(-TIERS[1][0], y - 0.5, -TIERS[1][1], TIERS[1][0], y, TIERS[1][1]);
}
