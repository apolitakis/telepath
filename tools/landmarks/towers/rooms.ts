import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasBench, hasPot, hasTree, hasTube, porthole, rail } from '../things.ts';

/** After the Nakagin Capsule Tower in Tokyo: rooms of ten square meters, bolted to shafts, and every one could be swapped. Nobody ever did. */
interface Shaft { x: number; z: number; high: number; seed: number }
const SHAFTS: Shaft[] = [{ x: -16.5, z: -17, high: 148, seed: 1 }, { x: 15.5, z: -15.5, high: 117, seed: 2 }, { x: -14.5, z: 15, high: 104, seed: 3 }, { x: 17, z: 17.5, high: 135, seed: 4 }];
const CORE = 5.3, UP = 2.62, BASE = 8.4, FOOT = 12;
/** The room that stands open: which shaft, and its floor. */
const OPEN = { shaft: 3, floor: 31 };
export const ROOM_Y = BASE + 1.4 + OPEN.floor * UP;

export function build(m: Mason): void {
  m.pen.dirt = 0.35;
  hasTree(m, 'tree', 6.5, 52, 0.16, 2600, 70);
  hasBench(m, 'bench', 1.8, 0xffc890);
  hasPot(m, 'pot', 8, 1.2, 0x8a5a40);
  hasTube(m, 'tube', 1.2, 0xe8f4ff, 9, 4, 0.06);
  capsules(m);
  SHAFTS.forEach((s, i) => shaft(m, s, i));
  bridges(m);
  m.put(SHAFTS[OPEN.shaft].x - 1.3, ROOM_Y, SHAFTS[OPEN.shaft].z + CORE + 0.35, 0, () => room(m));
  alleys(m);
  lobby(m);
}

/** What can be seen behind a round window: lamplight through a paper fan, a screen, neon, or nobody home. */
const INSIDE: [string, number, number, number][] = [['warm', 0xffc27a, 2.6, 5], ['white', 0xf4f0e4, 2, 4], ['screen', 0x7fb4ff, 1.8, 4], ['neon', 0xff4a7a, 2.2, 4], ['dark', 0x1a2026, 0.05, 0]];
function capsules(m: Mason): void {
  for (const [name, tint, glow, power] of INSIDE) for (const side of [false, true]) {
    const [w, d] = side ? [3.94, 2.5] : [2.5, 3.94];
    const look = (near: boolean) => (): void => {
      m.use('paint', 0xffffff, { dirt: 0.75 }).box(-w / 2, 0.08, 0, w / 2, 2.42, d, near ? 0.11 : 0, near ? '' : 'z');
      const wx = side ? 0.7 : 0;
      m.put(wx, 1.25, d, 0, () => {
        const flat = (r: number, z: number): void => { const pts = circle(r, near ? 40 : 12); for (let i = 0; i < pts.length; i++) { const [a, b] = [pts[i], pts[(i + 1) % pts.length]]; m.quad([0, 0, z], [0, 0, z], [a[0], a[1], z], [b[0], b[1], z], true); } };
        if (!near) { m.light(tint, glow * 0.75, power).put(0, 0, 0.02, 0, () => flat(0.66, 0)); return; }
        m.use('steel', 0x8a8c8a, { dirt: 0.25 });
        m.put(0, 0, 0, 0, () => m.spin([[0.64, 0.005], [0.64, 0.1], [0.68, 0.13], [0.76, 0.11], [0.79, 0.005]].toReversed() as [number, number][], 0, 0, 0, 40), 90);
        // The fan: folds of paper that open like a hand, with the room's light behind.
        const open = name === 'dark' ? 0.2 : name === 'screen' ? 0.55 : 0.34;
        m.light(tint, glow * 1.5, power * 1.3); flat(0.63, 0.012);
        for (let i = 0; i < 32; i++) {
          const a = (i / 32) * 6.283; if (i / 32 < open) continue;
          const b = a + 6.283 / 32, z = i % 2 ? 0.03 : 0.05, q = i % 2 ? 0.05 : 0.03;
          m.light(tint, glow * (i % 2 ? 0.5 : 0.72), power * 0.4).quad([0, 0, 0.04], [0, 0, 0.04], [Math.sin(a) * 0.62, Math.cos(a) * 0.62, z], [Math.sin(b) * 0.62, Math.cos(b) * 0.62, q], true);
        }
        m.use('steel', 0x6a6c6a, { dirt: 0.1 }).box(-0.01, -0.63, 0.055, 0.01, 0.63, 0.07, 0.003);
      });
      if (!near) return;
      // Seams, bolts and the box that cools it.
      m.use('painted', 0x5c5a54, { dirt: 0.4 });
      for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) for (const y of [0.3, 2.2]) m.box(x - 0.05, y - 0.05, d - 0.01, x + 0.05, y + 0.05, d + 0.025, 0.01);
      if (side) { m.use('corrugated', 0xb4b0a4, { dirt: 0.5 }).box(-1.55, 0.3, d - 0.02, -0.75, 0.86, d + 0.32, 0.02); m.use('painted', 0x2a2c2e).put(-1.15, 0.58, d + 0.325, 0, () => { for (let i = 0; i < 4; i++) m.spin([[0.07 + i * 0.05, 0], [0.07 + i * 0.05, 0.012], [0.082 + i * 0.05, 0.012], [0.082 + i * 0.05, 0]].toReversed() as [number, number][], 0, 0, 0, 18); }, 90); }
      m.use('painted', 0xa09c90, { dirt: 0.5 }).tube([[w / 2 - 0.12, 0.1, d + 0.04], [w / 2 - 0.12, 2.6, d + 0.04]], 0.035, 7, 0, false);
    };
    m.part(`${name}${side ? '-side' : ''}`, 85, look(true), look(false));
  }
  m.part('wash', 90, () => {
    const rnd = dice(77);
    m.use('steel', 0x8a8c8e).tube([[-1.2, 0, 0], [-1.2, 0, 1]], 0.015, 5).tube([[1.2, 0, 0], [1.2, 0, 1]], 0.015, 5).tube([[-1.3, 0, 0.9], [1.3, 0, 0.9]], 0.01, 5);
    for (let i = 0, x = -1.1; x < 0.9; i++) { const w = 0.25 + rnd() * 0.4, h = 0.4 + rnd() * 0.55, q = x; m.use('cloth', [0xb8b4a8, 0x8a2f2c, 0x3c5068, 0xc8c4bc, 0x4a4a4c][i % 5], { dirt: 0.05 }); m.sheet(6, 5, (s, t) => [q + s * w, -t * h, 0.9 + Math.sin(s * 9 + i) * 0.03 * t], true); x += w + 0.06; }
  });
}

/** A shaft of raw concrete, and what was hung on it. */
function shaft(m: Mason, s: Shaft, index: number): void {
  const rnd = dice(40 + s.seed);
  const floors = Math.floor((s.high - BASE - 4) / UP);
  m.put(s.x, 0, s.z, 0, () => {
    m.section('shafts', 1e9, 2.2, () => {
      m.use('rawConcrete', 0x77756f, { dirt: 0.6 }).box(-CORE, 0, -CORE, CORE, s.high, CORE, 0.05);
      m.use('rawConcrete', 0x8a8780, { dirt: 0.55 }).box(-CORE + 1, s.high, -CORE + 1, CORE - 1, s.high + 5, CORE - 1, 0.05, 'y');
      // A tank on four legs, a mast, and its red lamp.
      m.use('painted', 0x9c968a, { dirt: 0.6 }).spin([[1.9, 0], [1.9, 2.6], [1.5, 3.1], [0.01, 3.3]].toReversed() as [number, number][], 1.2, s.high + 6, 0.6, 28);
      m.use('steel', 0x50545a, { dirt: 0.5 });
      for (const [x, z] of [[0, -0.7], [2.4, -0.7], [0, 1.9], [2.4, 1.9]]) m.box(x - 0.08, s.high + 5, z - 0.08, x + 0.08, s.high + 6.1, z + 0.08, 0.01);
      m.tube([[-2.6, s.high + 5, -2.6], [-2.6, s.high + 17, -2.6]], (t) => 0.14 - 0.1 * t, 8);
      for (let i = 0; i < 5; i++) m.tube([[-3.4, s.high + 9 + i * 1.3, -2.6], [-1.8, s.high + 9 + i * 1.3, -2.6]], 0.02, 5);
      m.light(0xff2418, 6, 3, 'blink').spin([[0.01, 0.16], [0.16, 0], [0.01, -0.16]].toReversed() as [number, number][], -2.6, s.high + 17.1, -2.6, 10);
      m.light(0xff3a30, 2.6, 2).box(-CORE + 0.95, s.high + 4.4, -CORE + 0.95, CORE - 0.95, s.high + 4.55, CORE - 0.95, 0, 'yY');
    });
    for (let side = 0; side < 4; side++) m.put(0, 0, 0, side * 90, () => {
      // Columns of rooms: three to a side, each column turned its own way for a few floors.
      for (let col = 0; col < 3; col++) {
        let left = 0, turned = false, out = 0, gap = false;
        for (let f = 0; f < floors; f++) {
          if (left-- <= 0) { left = 2 + Math.floor(rnd() * 6); turned = rnd() < 0.42; out = rnd() * 0.35; gap = rnd() < 0.05; }
          const x = -4.05 + col * 4.05 + (turned ? 0 : (rnd() < 0.5 ? -0.55 : 0.55)) * (col === 1 ? 1 : 0);
          const y = BASE + 1.4 + f * UP;
          const mine = index === OPEN.shaft && side === 0 && Math.abs(f - OPEN.floor) < 1 && col < 2;
          if (mine && col === 0) continue;
          if (mine) { if (f === OPEN.floor) continue; }
          if (gap || rnd() < 0.045) {
            if (near(rnd)) m.section('bolts', 120, 1, () => { m.use('steel', 0x6a4030, { dirt: 0.8 }); for (const bx of [-0.9, 0.9]) for (const by of [0.3, 2.1]) m.box(x + bx - 0.12, y + by - 0.12, CORE, x + bx + 0.12, y + by + 0.12, CORE + 0.34, 0.02); m.use('painted', 0x2a2624, { dirt: 0.4 }).box(x - 0.45, y + 0.2, CORE, x + 0.45, y + 2.1, CORE + 0.03, 0); });
            continue;
          }
          const k = rnd();
          const inside = k < 0.27 ? 'warm' : k < 0.36 ? 'white' : k < 0.44 ? 'screen' : k < 0.465 ? 'neon' : 'dark';
          m.copy(inside + (turned ? '-side' : ''), x, y, CORE + 0.3 + out, 0, [0xc9c2b0, 0xbab4a4, 0xd2ccbc, 0xa8a496, 0xc4b8a0][Math.floor(rnd() * 5)]);
          if (!turned && rnd() < 0.05) m.copy('wash', x, y + 2.2, CORE + 4.2 + out, 0);
        }
      }
    });
  });
}
const near = (rnd: () => number): boolean => rnd() < 0.8;

/** Walkways between the shafts, where the lifts don't go. */
function bridges(m: Mason): void {
  const span = (x0: number, z0: number, x1: number, z1: number, y: number): void => {
    const long = Math.hypot(x1 - x0, z1 - z0), turn = (Math.atan2(-(z1 - z0), x1 - x0) * 180) / Math.PI;
    m.put(x0, y, z0, turn, () => {
      m.section('bridges', 420, 0.8, () => {
        m.use('tread', 0x7c8084, { dirt: 0.4 }).box(0, -0.06, -0.9, long, 0, 0.9, 0.004);
        m.use('steel', 0x5c6064, { dirt: 0.45 });
        for (const z of [-0.95, 0.95]) {
          m.box(0, -0.4, z - 0.06, long, 0.02, z + 0.06, 0.01).tube([[0, 1.1, z], [long, 1.1, z]], 0.03, 8, 0, false).tube([[0, 0.6, z], [long, 0.6, z]], 0.014, 6, 0, false).tube([[0, 2.5, z], [long, 2.5, z]], 0.04, 8, 0, false);
          for (let i = 0; i <= Math.round(long / 1.5); i++) { const x = (i * long) / Math.round(long / 1.5); m.box(x - 0.025, 0, z - 0.025, x + 0.025, 2.5, z + 0.025, 0.004); if (i) m.tube([[x - long / Math.round(long / 1.5), 0, z], [x, 2.5, z]], 0.018, 6, 0, false); }
        }
        m.use('corrugated', 0x6a6e70, { dirt: 0.5 }).box(0, 2.5, -1.15, long, 2.56, 1.15, 0.01);
        m.use('painted', 0x33363a, { dirt: 0.3 }).tube([[0, 2.35, -0.8], [long, 2.35, -0.8]], 0.05, 7, 0, false).tube([[0, 2.3, -0.7], [long, 2.3, -0.7]], 0.03, 7, 0, false);
      });
      for (let x = 1.5; x < long - 0.8; x += 2.6) m.copy('tube', x, 2.5, 0);
    });
  };
  const [a, b, c, d] = SHAFTS;
  for (const y of [BASE + 1.4 + UP * 12, BASE + 1.4 + UP * 31, BASE + 1.4 + UP * 35]) {
    if (y < c.high - 6) span(a.x + 2, a.z + CORE, c.x - 0.1, c.z - CORE, y);
    if (y < b.high - 6) span(a.x + CORE, a.z + 1, b.x - CORE, b.z + 1, y + UP * 2);
    if (y < d.high - 6) { span(c.x + CORE, c.z + 2, d.x - CORE, d.z, y); span(b.x + 1, b.z + CORE, d.x - 1, d.z - CORE, y - UP * 3); }
  }
}

/** The open room: all that one person needed, in white plastic. The window is at +z. It hangs at x 0 from z 0. */
function room(m: Mason): void {
  const [w, h, d] = [2.34, 2.12, 3.72];
  m.section('room', 120, 0.14, () => {
    m.use('painted', 0xc9c2b0, { dirt: 0.5 }).box(-1.27, 0.08, 0, 1.27, 2.42, 0.08, 0.02).box(-1.27, 0.08, 0, -1.19, 2.42, 3.96, 0.04).box(1.19, 0.08, 0, 1.27, 2.42, 3.96, 0.04).box(-1.27, 2.34, 0, 1.27, 2.42, 3.96, 0.04).box(-1.27, 0.08, 0, 1.27, 0.14, 3.96, 0.04);
    m.put(0, 0.08, 3.95, 0, () => porthole(m, 2.5, 2.34, 1.17, 0.66));
    const y = 0.16;
    // Shell, with its corners rounded as if it came out of a mold.
    m.use('paint', 0xe9e3d4, { dirt: 0.03, rough: 0.7 });
    m.box(-w / 2 - 0.01, y, 0.1, -w / 2, y + h, d + 0.12, 0, 'xyYzZ').box(w / 2, y, 0.1, w / 2 + 0.01, y + h, d + 0.12, 0, 'XyYzZ').box(-w / 2, y + h, 0.1, w / 2, y + h + 0.01, d + 0.12, 0, 'YxXzZ').box(-w / 2, y, 0.1, w / 2, y + h, 0.11, 0, 'zxXyY');
    m.put(0, y, 3.84, 180, () => porthole(m, w, h, 1.09, 0.66));
    for (const sx of [-1, 1]) m.sheet(8, 12, (s, t) => { const a = (s * Math.PI) / 2; return [sx * (w / 2 - 0.22 + Math.cos(a) * 0.22), y + h - 0.22 + Math.sin(a) * 0.22, 0.1 + t * 3.74]; }, true);
    // The deep frame of the window.
    m.put(0, y + 1.09, 3.95, 0, () => {
      m.use('paint', 0xe9e3d4, { dirt: 0.03 }).sheet(48, 1, (s, t) => { const a = s * 6.28318; return [Math.sin(a) * 0.66, Math.cos(a) * 0.66, -0.12 + t * 0.13]; }, true);
      m.use('steel', 0xa8a8a4, { dirt: 0.1 }); m.put(0, 0, 0, 0, () => m.spin([[0.6, -0.01], [0.6, 0.06], [0.68, 0.09], [0.78, 0.06], [0.79, 0]].toReversed() as [number, number][], 0, 0, 0, 48), 90);
      m.put(0, 0, 0.02, 0, () => { const pts = circle(0.6, 24); for (let i = 0; i < 24; i += 2) { const [p, q, r] = [pts[i], pts[i + 1], pts[(i + 2) % 24]]; m.pane([0, 0, 0], [r[0], r[1], 0], [q[0], q[1], 0], [p[0], p[1], 0]); } });
      // Its fan, a third closed.
      for (let i = 0; i < 9; i++) { const a = 3.5 + i * 0.13, b = a + 0.13; m.use('cloth', 0xe8dcc0, { dirt: 0 }).quad([0, 0, -0.07], [0, 0, -0.07], [Math.sin(a) * 0.6, Math.cos(a) * 0.6, i % 2 ? -0.05 : -0.08], [Math.sin(b) * 0.6, Math.cos(b) * 0.6, i % 2 ? -0.08 : -0.05], true); }
    });
    m.use('carpet', 0x8a5a38, { dirt: 0 }).plate(rect(-w / 2, 0.1, w / 2, 3.84), y + 0.004);
    // The bed under the window, unmade.
    m.use('paint', 0xe2dac8, { dirt: 0.03 }).box(-w / 2, y, 2.6, w / 2, y + 0.3, 3.83, 0.02, 'y');
    m.use('cloth', 0xdcd6c8, { dirt: 0 }).box(-w / 2 + 0.03, y + 0.3, 2.63, w / 2 - 0.03, y + 0.46, 3.8, 0.05);
    m.use('cloth', 0xa8402c, { dirt: 0 }).sheet(34, 22, (s, t) => { const x = -0.55 + s * 1.7, z = 2.58 + t * 1.15; return [x, y + 0.535 + 0.035 * Math.sin(x * 9 + z * 5) * Math.cos(z * 7 - x * 3) + 0.02 * Math.sin(z * 17 + x * 11) - Math.max(0, 2.66 - z) * 2.2, z]; }, true);
    for (const [px, c, t] of [[-0.86, 0xe8e4da, 8], [-0.78, 0xc8b898, -14]] as const) m.put(px, y + (t > 0 ? 0.5 : 0.62), 3.25, 90 + t, () => { m.use('cloth', c, { dirt: 0 }).sheet(20, 12, (s, u) => { const a = s * 6.283, p = Math.sin(u * Math.PI) ** 0.45; return [(u - 0.5) * 0.62, Math.sin(a) * 0.085 * p * (1 - 0.25 * Math.cos(u * 6.28)), Math.cos(a) * 0.2 * (0.8 + 0.2 * p)]; }, true); });
  });
  // The wall of machines on the left as you look at the window.
  m.section('room', 120, 0.1, () => {
    const y = 0.16, x = w / 2;
    m.use('paint', 0xe4dccb, { dirt: 0.03, rough: 0.65 }).box(x - 0.42, y, 0.95, x, y + 0.68, 2.58, 0.03).box(x - 0.36, y + 1.42, 0.95, x, y + h, 2.58, 0.03).box(x - 0.42, y + 0.7, 0.95, x, y + 1.42, 1.04, 0.02).box(x - 0.42, y + 0.7, 2.5, x, y + 1.42, 2.58, 0.02);
    m.use('veneer', 0x8a5a38, { dirt: 0 }).box(x - 0.75, y + 0.68, 0.95, x, y + 0.71, 2.58, 0.006).box(x - 0.03, y + 0.7, 1.04, x, y + 1.42, 2.5, 0.002);
    m.use('paint', 0xd8cfbb, { dirt: 0.03 });
    for (let i = 0; i < 3; i++) { m.box(x - 0.435, y + 0.06, 1 + i * 0.53, x - 0.41, y + 0.62, 1.49 + i * 0.53, 0.012).box(x - 0.375, y + 1.46, 1 + i * 0.53, x - 0.35, y + h - 0.06, 1.49 + i * 0.53, 0.012); }
    m.use('steel', 0xa8a8a8, { dirt: 0 });
    for (let i = 0; i < 3; i++) m.box(x - 0.45, y + 0.53, 1.18 + i * 0.53, x - 0.434, y + 0.55, 1.31 + i * 0.53, 0.004).box(x - 0.39, y + 1.52, 1.18 + i * 0.53, x - 0.374, y + 1.54, 1.31 + i * 0.53, 0.004);
    // A television with a bulging tube.
    m.put(x - 0.36, y + 0.71, 2.2, -90, () => {
      m.use('paint', 0xc8452c, { dirt: 0.02, rough: 0.45 }).box(-0.24, 0.02, -0.34, 0.24, 0.42, 0.02, 0.05);
      m.use('painted', 0x141416, { dirt: 0 }).box(-0.2, 0.08, 0.015, 0.11, 0.37, 0.03, 0.012);
      m.light(0x5c9cf0, 1.1, 3.4, 'stutter').sheet(10, 8, (s, t) => [-0.185 + s * 0.28, 0.095 + t * 0.26, 0.032 + 0.018 * Math.sin(s * Math.PI) * Math.sin(t * Math.PI)]);
      m.use('steel', 0xb8b8b4, { dirt: 0 });
      for (const ky of [0.3, 0.21]) m.put(0.17, ky, 0.02, 0, () => m.spin([[0.028, 0], [0.026, 0.02], [0.01, 0.022]].toReversed() as [number, number][], 0, 0, 0, 18), 90);
      for (let i = 0; i < 5; i++) m.box(0.145, 0.1 + i * 0.014, 0.02, 0.2, 0.105 + i * 0.014, 0.024, 0);
      m.tube([[0, 0.42, -0.2], [-0.2, 0.68, -0.22]], 0.004, 5).tube([[0, 0.42, -0.2], [0.16, 0.7, -0.22]], 0.004, 5);
    });
    // A tape machine, standing, with both reels.
    m.put(x - 0.14, y + 0.71, 1.52, -90, () => {
      m.use('veneer', 0x6e4426, { dirt: 0 }).box(-0.26, 0, -0.1, 0.26, 0.5, 0.06, 0.008);
      m.use('steel', 0xb4b4b0, { dirt: 0 }).box(-0.24, 0.02, 0.055, 0.24, 0.48, 0.07, 0.004);
      for (const rx of [-0.115, 0.115]) m.put(rx, 0.34, 0.07, 0, () => {
        m.use('painted', 0x3a2418, { dirt: 0 }).spin([[rx < 0 ? 0.088 : 0.06, 0.004], [rx < 0 ? 0.088 : 0.06, 0.016], [0.02, 0.016]].toReversed() as [number, number][], 0, 0, 0, 30);
        m.use('steel', 0xd8d8d4, { dirt: 0 }).spin([[0.105, 0.018], [0.105, 0.022], [0.092, 0.022], [0.092, 0.018]].toReversed() as [number, number][], 0, 0, 0, 30).spin([[0.03, 0.016], [0.03, 0.024], [0.01, 0.024]].toReversed() as [number, number][], 0, 0, 0, 20);
        for (let i = 0; i < 3; i++) m.put(0, 0.02, 0, i * 120 + 20, () => m.box(-0.012, 0, 0.02, 0.012, 0.003, 0.1, 0.001));
      }, 90);
      m.light(0xffc060, 2, 1.5).box(-0.2, 0.08, 0.07, -0.06, 0.15, 0.073, 0).box(0.06, 0.08, 0.07, 0.2, 0.15, 0.073, 0);
      m.use('painted', 0x1a1a1a, { dirt: 0 }).box(-0.14, 0.085, 0.073, -0.135, 0.14, 0.075, 0).box(0.1, 0.085, 0.073, 0.105, 0.14, 0.075, 0);
      for (let i = 0; i < 5; i++) m.box(-0.1 + i * 0.045, 0.035, 0.07, -0.07 + i * 0.045, 0.055, 0.082, 0.003);
    });
    // A lamp that bends, a telephone, a cup and books.
    m.use('steel', 0xc8b898, { dirt: 0 }).spin([[0.07, 0], [0.07, 0.015], [0.012, 0.025]].toReversed() as [number, number][], x - 0.55, y + 0.71, 1.12, 24).tube([[x - 0.55, y + 0.72, 1.12], [x - 0.55, y + 1.02, 1.1], [x - 0.62, y + 1.12, 1.24], [x - 0.66, y + 1.08, 1.32]], 0.008, 8, 0.09);
    m.use('paint', 0xe08a2c, { dirt: 0, rough: 0.5 }).spin([[0.085, -0.02], [0.065, 0.045], [0.02, 0.065]].toReversed() as [number, number][], x - 0.66, y + 1.06, 1.32, 24);
    m.light(0xffbe78, 9, 34).spin([[0.01, -0.012], [0.045, 0.0], [0.03, 0.03]], x - 0.66, y + 1.035, 1.32, 14);
    m.use('paint', 0xb82c20, { dirt: 0, rough: 0.4 }).box(x - 0.62, y + 0.71, 1.8, x - 0.44, y + 0.75, 1.96, 0.015).put(x - 0.53, y + 0.78, 1.88, 90, () => m.tube([[-0.1, 0, 0], [0.1, 0, 0]], 0.018, 10).box(-0.12, -0.03, -0.025, -0.07, 0, 0.025, 0.01).box(0.07, -0.03, -0.025, 0.12, 0, 0.025, 0.01));
    m.use('paint', 0xe8e4dc, { dirt: 0, rough: 0.4 }).spin([[0.034, 0], [0.038, 0.085], [0.034, 0.085], [0.03, 0.01], [0.01, 0.01]], x - 0.66, y + 0.71, 2.3, 20);
    for (let i = 0; i < 7; i++) { m.use('cloth', [0x8c2c24, 0xc8b070, 0x28485a, 0xd8d0c0, 0x54683c, 0x1c1c20, 0xb06030][i], { dirt: 0 }).box(x - 0.24, y + 0.71, 1.07 + i * 0.031, x - 0.08, y + 0.9 + (i % 3) * 0.025, 1.098 + i * 0.031, 0.002); }
    // The clock in the wall, green numbers.
    m.use('painted', 0x141416, { dirt: 0 }).box(x - 0.37, y + 1.3, 1.9, x - 0.3, y + 1.4, 2.3, 0.01);
    m.light(0xff5a30, 2.4, 2);
    for (const [i, on] of [[0, 'bc'], [1, 'abcdef'], [3, 'abcdg'], [4, 'acdfg']] as [number, string][]) for (const [k, [u, v, a, b]] of Object.entries({ a: [0, 2, 1, 0], b: [1, 1, 0, 1], c: [1, 0, 0, 1], d: [0, 0, 1, 0], e: [0, 0, 0, 1], f: [0, 1, 0, 1], g: [0, 1, 1, 0] })) if (on.includes(k)) { const z0 = 2.24 - i * 0.06 - u * 0.035, y0 = y + 1.318 + v * 0.031; m.box(x - 0.373, y0 - 0.003, z0 - a * 0.035 - 0.003, x - 0.37, y0 + b * 0.031 + 0.003, z0 + 0.003, 0); }
  });
  m.section('room', 120, 0.15, () => {
    const y = 0.16;
    // The bath in its own shell, door ajar, and the way out.
    m.use('paint', 0xe4e0d4, { dirt: 0.03, rough: 0.5 }).box(-w / 2, y, 0.11, -0.05, y + h, 1.5, 0.05);
    m.use('steel', 0xa4a4a0, { dirt: 0.02 }).put(-0.045, y + 0.1, 0.8, 90, () => {
      m.use('paint', 0xd0c8b4, { dirt: 0.02, rough: 0.5 }).box(-0.34, 0, 0, 0.34, 1.75, 0.02, 0.01);
      m.use('steel', 0xa8a8a4, { dirt: 0 }).spin([[0.01, 0]], 0, 0, 0, 6).box(0.24, 0.85, 0.02, 0.28, 0.99, 0.045, 0.006);
      m.light(0xfff0d8, 1.8, 3); const pts = circle(0.13, 24); for (let i = 0; i < 24; i++) { const [a, b] = [pts[i], pts[(i + 1) % 24]]; m.quad([0, 1.4, 0.022], [0, 1.4, 0.022], [a[0], 1.4 + a[1], 0.022], [b[0], 1.4 + b[1], 0.022], true); }
    });
    m.use('painted', 0x8c5a34, { dirt: 0.1 }).box(0.16, y, 0.1, 0.94, y + 1.86, 0.14, 0.012);
    m.use('steel', 0xa8a8a4, { dirt: 0 }).box(0.24, y + 0.9, 0.14, 0.34, y + 0.93, 0.18, 0.006);
    m.sign('B1207', 0.55, y + 1.96, 0.13, 0, 0.3);
    // A strip of light in the ceiling, low, and a jacket on its hook.
    m.light(0xffd8a8, 3, 5.5).box(-0.25, y + h - 0.02, 1.7, 0.1, y + h - 0.005, 2.3, 0, 'Y');
    m.use('steel', 0xa0a09c, { dirt: 0 }).tube([[-w / 2, y + 1.74, 2], [-w / 2 + 0.07, y + 1.74, 2], [-w / 2 + 0.09, y + 1.78, 2]], 0.006, 6, 0.02);
    m.use('cloth', 0x2c3440, { dirt: 0 }).sheet(36, 24, (s, t) => { const a = s * 6.283, wide = 0.05 + 0.2 * Math.min(1, t * 2.4) ** 0.7, fold = 1 + 0.16 * Math.sin(a * 6 + 1) * t; return [-w / 2 + 0.085 + Math.cos(a) * (0.025 + 0.05 * Math.sin(Math.min(1, t * 2.2) * 1.57)) * fold, y + 1.74 - t * 0.86 - 0.02 * Math.sin(a * 3) * t, 2 + Math.sin(a) * wide * fold]; }, true);
    m.use('leather', 0x2a1c14, { dirt: 0.1 }); for (const [px, t] of [[-0.02, 8], [0.13, -6]]) m.put(px, y, 1.95, t, () => m.sheet(14, 10, (s, k) => { const a = s * 6.283, q = Math.sin(Math.PI * Math.min(0.97, k * 0.9 + 0.08)) ** 0.5; return [Math.cos(a) * 0.045 * q, 0.035 + Math.sin(a) * 0.035 * q * (k < 0.45 ? 1.5 : 0.9) + (k < 0.45 ? 0.02 : 0), (k - 0.5) * 0.27]; }, true));
  });
}

/** Four feet with shops in them, and the alleys they leave. */
function alleys(m: Mason): void {
  const rnd = dice(12);
  m.part('vend', 110, () => {
    m.use('paint', 0xffffff, { dirt: 0.15, rough: 0.6 }).box(-0.5, 0.06, -0.4, 0.5, 1.9, 0.4, 0.03);
    m.light(0xf4f8ff, 1.3, 5).box(-0.44, 0.98, 0.395, 0.44, 1.78, 0.403, 0);
    const r = dice(5);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { m.use('paint', [0xc02c24, 0x2c5cb0, 0xe0b030, 0x2c8048, 0xe8e4dc, 0x301c14][Math.floor(r() * 6)], { dirt: 0, rough: 0.4 }).spin([[0.034, 0], [0.034, 0.15], [0.02, 0.18]].toReversed() as [number, number][], -0.38 + i * 0.095, 1.02 + j * 0.25, 0.43, 8); }
    m.pane([-0.45, 0.96, 0.48], [0.45, 0.96, 0.48], [0.45, 1.8, 0.48], [-0.45, 1.8, 0.48]);
    m.use('painted', 0x101114, { dirt: 0.1 }).box(-0.36, 0.2, 0.395, 0.36, 0.48, 0.41, 0.005).box(0.26, 0.6, 0.395, 0.44, 0.9, 0.41, 0.005);
  }, 'same');
  m.part('lantern', 130, () => {
    m.use('painted', 0x141414, { dirt: 0 }).spin([[0.1, 0.24], [0.1, 0.29], [0.01, 0.29]].toReversed() as [number, number][], 0, 0, 0, 14).spin([[0.01, -0.29], [0.1, -0.29], [0.1, -0.24]].toReversed() as [number, number][], 0, 0, 0, 14).tube([[0, 0.28, 0], [0, 0.5, 0]], 0.008, 4);
    m.light(0xff5a34, 2.6, 9).spin(Array.from({ length: 13 }, (_, i): [number, number] => { const t = i / 12; return [0.1 + 0.1 * Math.sin(t * Math.PI) ** 0.7 - (i % 2) * 0.008, -0.24 + t * 0.48]; }).toReversed(), 0, 0, 0, 16);
  }, 'same');
  m.section('ground', 900, 1.1, () => {
    m.use('paving', 0x7c7c7a, { kind: 'wet', dirt: 0.45 }).plate(rect(-47.5, -53.5, 47.5, 53.5), 0);
    m.use('asphalt', 0x3a3c3e, { kind: 'wet', dirt: 0.3 }).plate(rect(-31, -32, 31, 33), 0.012);
  });
  const names = ['noodles', 'coffee', 'open24', 'noodles', 'coffee', 'open24'] as const;
  SHAFTS.forEach((s, i) => m.put(s.x, 0, s.z, 0, () => {
    const F = FOOT, home = i === 2;
    m.section('feet', 700, 0.9, () => {
      m.use('rawConcrete', 0x6e6c68, { dirt: 0.55 }).box(-F, 4.3, -F, F, BASE - 0.5, F, 0.05);
      m.use('concrete', 0x8a8882, { dirt: 0.5 }).box(-F - 0.5, BASE - 0.5, -F - 0.5, F + 0.5, BASE, F + 0.5, 0.05);
      for (const x of [-F + 0.3, F - 0.3]) for (const z of [-F + 0.3, F - 0.3]) m.use('rawConcrete', 0x6e6c68, { dirt: 0.55 }).box(x - 0.3, 0, z - 0.3, x + 0.3, 4.3, z + 0.3, 0.03, 'yY');
    });
    rail(m, rect(-F - 0.2, -F - 0.2, F + 0.2, F + 0.2), BASE, true);
    for (let k = 0; k < 4; k++) {
      const a: P3 = [F * 0.35, BASE, F - 1.5]; m.put(0, 0, 0, k * 90, () => m.copy('pot', a[0] + rnd() * 4, a[1], a[2], rnd() * 360, 0x50703c).copy('pot', -a[0] - rnd() * 4, a[1], a[2], rnd() * 360, 0x48683c));
    }
    for (let side = 0; side < 4; side++) {
      const lobby = home && side === 0;
      m.put(0, 0, 0, side * 90, () => {
        for (let b = 0; b < 4; b++) {
          const x0 = -F + 0.6 + b * ((2 * F - 1.2) / 4), x1 = x0 + (2 * F - 1.2) / 4, mid = (x0 + x1) / 2;
          if (lobby) continue;
          m.section('shops', 260, 0.6, () => {
            m.use('painted', [0x2a2c30, 0x50281e, 0x22343a, 0x3a3226][(b + side + i) % 4], { dirt: 0.35 });
            m.box(x0, 0, F - 0.3, x0 + 0.14, 4.3, F, 0.01).box(x1 - 0.14, 0, F - 0.3, x1, 4.3, F, 0.01).box(x0, 3, F - 0.3, x1, 4.3, F - 0.02, 0.01).box(x0, 0, F - 0.3, x1, 0.35, F - 0.05, 0.01);
            for (let c = 1; c < 4; c++) m.box(x0 + ((x1 - x0) * c) / 4 - 0.03, 0.3, F - 0.24, x0 + ((x1 - x0) * c) / 4 + 0.03, 3, F - 0.08, 0.005);
          });
          const shut = rnd() < 0.22;
          if (shut) m.section('shops', 260, 0.6, () => m.use('corrugated', 0x6a6e70, { dirt: 0.6 }).box(x0 + 0.14, 0, F - 0.2, x1 - 0.14, 3, F - 0.12, 0, 'xXyYz'));
          else m.glass([x0 + 0.1, 0.05, F - 0.2], [x1 - 0.1, 0.05, F - 0.2], [x1 - 0.1, 3.05, F - 0.2], [x0 + 0.1, 3.05, F - 0.2], { bay: 2.8, floor: 3, kind: 0, seed: 700 + i * 20 + side * 5 + b, awake: 1, far: 1, wall: 0x6a5038, post: 0.02, slab: 0.02, deep: 5 }, 0, 0);
          m.section('shopsigns', 400, 0.8, () => { if (!shut) m.sign(names[(b * 3 + side + i * 2) % 6], mid, 3.62, F + 0.04, 0, 2.3); });
          if (rnd() < 0.5) m.copy('vend', x0 + 0.9, 0, F + 0.45, 0, [0xb02c26, 0xd8d8d4, 0x2c5480, 0xe0e0dc][Math.floor(rnd() * 4)]);
          for (const lx of [x0 + 0.6, x1 - 0.6]) if (!shut && rnd() < 0.7) m.copy('lantern', lx, 2.75, F + 0.3);
        }
      });
    }
  }));
  // Wires over the alleys, with lanterns on them.
  for (let i = 0; i < 9; i++) {
    const z = -28 + i * 7, x0 = -4.2, x1 = 3.2, y = 5.6 + rnd() * 1.2;
    const line = Array.from({ length: 9 }, (_, k): P3 => [x0 + ((x1 - x0) * k) / 8, y - Math.sin((k / 8) * Math.PI) * 0.5, z]);
    m.section('wires', 90, 1, () => m.use('painted', 0x101010, { dirt: 0 }).tube(line, 0.012, 4, 0, false));
    for (const k of [2, 4, 6]) m.copy('lantern', line[k][0], line[k][1] - 0.5, z);
  }
  for (const [x, z] of [[-40, 44], [-24, 46], [24, 46], [40, 44], [-40, -44], [40, -44], [-42, 12], [42, -8]]) m.section('ground', 900, 1, () => { m.use('concrete', 0x6a6c6c, { dirt: 0.4 }).box(x - 1.1, 0, z - 1.1, x + 1.1, 0.45, z + 1.1, 0.04, 'yY'); m.use('soil', 0x4a3c30).plate(rect(x - 1.07, z - 1.07, x + 1.07, z + 1.07), 0.4); });
  for (const [x, z] of [[-40, 44], [-24, 46], [24, 46], [40, 44], [-40, -44], [40, -44], [-42, 12], [42, -8]]) m.copy('tree', x, 0.4, z, rnd() * 360, [0x4a6a34, 0x3e5e3a][Math.floor(rnd() * 2)]);
  for (const [x, z, t] of [[-32, 44, 180], [32, 44, 180], [-3, 31, 90]]) m.copy('bench', x, 0, z, t);
  m.section('signs', 1e9, 3, () => {
    // Its name, as high as five floors, on arms from two shafts.
    const d = SHAFTS[3], a = SHAFTS[0];
    for (const [s, x, z, y, t] of [[d, d.x + 11.9, d.z + 3, 78, 90], [a, a.x - 11.9, a.z, 92, -90]] as [Shaft, number, number, number, number][]) m.put(x, y, z, t, () => {
      m.use('painted', 0x17181b, { dirt: 0.4 }).box(-2.4, -9.6, -0.5, 2.4, 9.6, 0, 0.05);
      m.use('steel', 0x3a3d40, { dirt: 0.4 }); for (const y1 of [-7, 0, 7]) for (const x1 of [-1.6, 1.6]) m.box(x1 - 0.1, y1 - 0.1, -6.4, x1 + 0.1, y1 + 0.1, -0.4, 0.01);
      m.sign('rooms-name', 0, 0, 0.05, 0, 4.6, 3); void s;
    });
  });
  for (const [who, x, z, t] of [['passer', -1, 14, 10], ['courier', 0.8, -4, 190], ['clerk', 2.4, 6, 100], ['cook', -2.4, 24, 90], ['passer', -18, 36, 150]] as const) m.place(who, x, 0, z, t);
}

/** The front desk, in the foot nearest the street: keys on the wall, a price list, and a light that says there's room. */
function lobby(m: Mason): void {
  const s = SHAFTS[2], F = FOOT;
  m.put(s.x, 0, s.z, 0, () => m.section('lobby', 150, 0.4, () => {
    const [x0, x1, z0, z1] = [-F + 0.6, F - 0.6, CORE + 0.1, F - 0.2];
    m.use('terrazzo', 0xa89a84, { kind: 'polished', dirt: 0.02 }).plate(rect(x0, z0, x1, z1), 0.02);
    m.use('paint', 0xb0a898, { dirt: 0.05 }).plate(rect(x0, z0, x1, z1), 4.1, [], false);
    m.use('tiles', 0xb4502c, { dirt: 0.06 }).box(x0, 0, z0 - 0.1, x1, 4.1, z0, 0, 'zxXyY').box(x0 - 0.1, 0, z0, x0, 4.1, z1, 0, 'xzZyY').box(x1, 0, z0, x1 + 0.1, 4.1, z1, 0, 'XzZyY');
    for (let x = x0; x < x1 - 0.1; x += (x1 - x0) / 8) { const q = x + (x1 - x0) / 8; if (Math.abs((x + q) / 2 - 1.4) > 1.5) m.pane([x, 0.05, z1], [q, 0.05, z1], [q, 3.1, z1], [x, 3.1, z1]); m.use('painted', 0xc8c0ac, { dirt: 0.2 }).box(x - 0.04, 0, z1 - 0.06, x + 0.04, 3.1, z1 + 0.06, 0.01); }
    m.use('painted', 0xc8c0ac, { dirt: 0.25 }).box(x0, 3.1, z1 - 0.1, x1, 4.3, z1 + 0.12, 0.02);
    m.sign('rooms-door', 0, 3.7, z1 + 0.16, 0, 5.4).sign('rooms-vacant', 4.6, 2.5, z1 - 0.15, 0, 1.5).sign('rooms-price', -3, 1.7, z1 + 0.03, 0, 0.8);
    // Desk.
    m.use('veneer', 0x8a5a38, { dirt: 0 }).box(-7.5, 0, z0 + 1.7, -2.3, 1.05, z0 + 2.3, 0.03);
    m.use('paint', 0xe8e0d0, { dirt: 0, rough: 0.4 }).box(-7.6, 1.05, z0 + 1.6, -2.2, 1.1, z0 + 2.45, 0.02);
    m.light(0xffb870, 3, 14).box(-7.4, 0.1, z0 + 2.3, -2.4, 0.13, z0 + 2.32, 0);
    // Pigeonholes: 24 by 9, a lit one where somebody is in.
    const r = dice(64);
    m.use('veneer', 0x6e4426, { dirt: 0 });
    for (let i = 0; i <= 24; i++) m.box(-7.6 + i * 0.23, 1, z0, -7.58 + i * 0.23, 3, z0 + 0.24, 0.001);
    for (let j = 0; j <= 9; j++) m.box(-7.6, 1 + j * 0.222, z0, -2.06, 1.02 + j * 0.222, z0 + 0.24, 0.001);
    for (let i = 0; i < 24; i++) for (let j = 0; j < 9; j++) { const q = r(); if (q < 0.18) m.light([0xffc070, 0xff7050, 0x80d0ff][Math.floor(r() * 3)], 2, 1.4).box(-7.5 + i * 0.23, 1.04 + j * 0.222, z0 + 0.01, -7.45 + i * 0.23, 1.06 + j * 0.222, z0 + 0.02, 0); else if (q < 0.7) { m.use('steel', 0xc8a050, { dirt: 0 }).box(-7.52 + i * 0.23, 1.06 + j * 0.222, z0 + 0.1, -7.49 + i * 0.23, 1.16 + j * 0.222, z0 + 0.11, 0.002); } }
    // Two lifts, seats, lamps like eggs.
    for (const x of [2.5, 5]) { m.use('paint', 0xa8a49c, { dirt: 0.06, metal: 0.9, rough: 0.5 }).box(x - 0.8, 0, z0, x + 0.8, 2.3, z0 + 0.06, 0.01); m.use('paint', 0xc8c4bc, { dirt: 0.03, metal: 0.95, rough: 0.35 }).box(x - 0.68, 0.02, z0 + 0.06, x - 0.01, 2.16, z0 + 0.08, 0.003).box(x + 0.01, 0.02, z0 + 0.06, x + 0.68, 2.16, z0 + 0.08, 0.003); m.light(0xffb060, 2.4, 3).box(x - 0.12, 2.42, z0 + 0.01, x + 0.12, 2.5, z0 + 0.04, 0); }
    m.sign('lifts', 3.75, 2.85, z0 + 0.03, 0, 1.3);
    for (const [x, c] of [[8.2, 0xc04a28], [9.9, 0xd08a30]]) m.put(x, 0, z0 + 2, 200, () => { m.use('leather', c, { dirt: 0.05 }).spin([[0.01, 0.34], [0.3, 0.35], [0.42, 0.42], [0.46, 0.4], [0.4, 0.2], [0.14, 0.12]].toReversed() as [number, number][], 0, 0, 0, 28).sheet(20, 8, (u, v) => { const a = -1.9 + u * 3.8; return [Math.sin(a) * (0.44 + v * 0.05), 0.38 + v * 0.5 * (1 - Math.abs(u - 0.5) * 0.8), -Math.cos(a) * (0.44 + v * 0.08)]; }, true, 0.05); m.use('steel', 0xb8b8b4, { dirt: 0 }).spin([[0.26, 0], [0.26, 0.015], [0.03, 0.04], [0.03, 0.16]].toReversed() as [number, number][], 0, 0, 0, 24); });
    for (const x of [-9, -5, -1, 3, 7]) { m.use('steel', 0x404244, { dirt: 0 }).tube([[x, 3.3, z0 + 3], [x, 4.1, z0 + 3]], 0.01, 5); m.light(0xffd8a4, 3, 75).spin(Array.from({ length: 9 }, (_, i): P2 => [Math.sin((i / 8) * Math.PI) * 0.26 + 0.004, -Math.cos((i / 8) * Math.PI) * 0.34]).toReversed(), x, 3.1, z0 + 3, 20); }
  }));
  m.put(s.x, 0, s.z, 0, () => { m.copy('pot', -10.6, 0, CORE + 1, 0, 0x4c7040, [1.3, 1.3, 1.3]).copy('pot', 7.2, 0, CORE + 0.8, 50, 0x3c6444, [1.2, 1.4, 1.2]); m.place('clerk', -5, 0, CORE + 0.95, 0); });
}
