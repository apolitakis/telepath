import { Matrix4 } from 'three';
import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasBench, hasBush, hasCar, hasLift, hasSpot, hasTree, hasTuft, rail, ring } from '../things.ts';

/** After the Umeda Sky Building in Osaka: two towers, a garden between their heads, and a hole in the garden that glass escalators cross. */
const LOW = 150, TOP = 168, HOLE = 13;
const [X0, X1, Z] = [18, 40, 20];
const CYAN = 0x38d0ff;

export function build(m: Mason): void {
  m.pen.dirt = 0.3;
  hasTree(m, 'maple', 4.6, 5, 0.11, 4200, 70);
  hasTree(m, 'pine', 3.4, 23, 0.09, 3600, 70);
  hasTree(m, 'street tree', 7.5, 77, 0.17, 3600, 80);
  hasTuft(m, 'grass', 0.42, 0.5, 90, 3);
  hasTuft(m, 'reed', 1.05, 0.34, 60, 8);
  hasBush(m, 'bush', 0.55, 1500, 12);
  hasBench(m, 'bench', 2.2);
  hasBench(m, 'street bench', 3);
  hasSpot(m, 'up', 0xffd8b0, 18, 70, 0.09);
  hasMast(m);
  ground(m);
  for (const side of [-1, 1]) m.put(0, 0, 0, side > 0 ? 0 : 180, () => tower(m));
  platform(m);
  lifts(m);
  for (const side of [1, -1]) m.put(0, 0, 0, side > 0 ? 0 : 180, () => escalator(m));
  garden(m);
}

/** The east tower. The west one is the same, turned around. */
function tower(m: Mason): void {
  const front = { bay: 1.5, floor: 4, kind: 0 as const, seed: 11, awake: 0.42, far: 1 as const, wall: 0x2b3238, post: 0.06, slab: 0.09, deep: 8 };
  if (!m.parts.has('frame')) m.part('frame', 150, () => {
    // Six meters of curtain wall, one floor high: fins, a sill of steel, and thin bars between.
    m.use('metal', 0x59636b, { dirt: 0.25 });
    for (const x of [0, 3]) m.box(x - 0.05, 0, 0, x + 0.05, 4, 0.34, 0.01, 'zyY');
    for (const x of [1.5, 4.5]) m.box(x - 0.03, 0, 0, x + 0.03, 4, 0.1, 0.006, 'zyY');
    m.use('steel', 0x7d8890, { dirt: 0.3 }).box(0, -0.16, 0, 6, 0.2, 0.2, 0.012, 'zxX');
    m.use('metal', 0x3c444a, { dirt: 0.2 }).box(0, 0.78, 0, 6, 0.84, 0.07, 0.006, 'zxX');
  });
  const faces: [P2, P2][] = [[[X0, Z], [X1, Z]], [[X1, Z], [X1, -Z]], [[X1, -Z], [X0, -Z]], [[X0, -Z], [X0, Z]]];
  faces.forEach(([a, b], f) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / long, uz = (b[1] - a[1]) / long;
    const at = (s: number, out: number): P2 => [a[0] + ux * s - uz * out, a[1] + uz * s + ux * out];
    // Corners are solid, with a slot of light in them that runs all the way up.
    const edge = 2;
    for (const [y0, y1] of [[8, 72], [76, 112], [116, LOW]]) {
      const [p, q] = [at(edge, 0), at(long - edge, 0)];
      m.glass([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], { ...front, seed: 11 + f * 7 }, 0, y0 / 4);
      const many = Math.floor((long - edge * 2) / 6);
      for (let y = y0; y < y1; y += 4) for (let k = 0; k < many; k++) { const [x, z] = at(edge + k * 6, 0); m.hang('frame', [x, y, z], [ux, 0, uz], [0, 1, 0], [-uz, 0, ux]); }
    }
    m.fine(3, () => {
      m.use('panel', 0x777c80, { dirt: 0.45 });
      for (const s of [0, long - edge]) {
        const [p, q] = [at(s, 0.28), at(s + edge, 0.28)];
        m.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], LOW, q[1]], [p[0], LOW, p[1]]);
        const e = s ? at(s, 0) : at(s + edge, 0), o = s ? p : q;
        if (s) m.quad([e[0], 0, e[1]], [o[0], 0, o[1]], [o[0], LOW, o[1]], [e[0], LOW, e[1]]);
        else m.quad([o[0], 0, o[1]], [e[0], 0, e[1]], [e[0], LOW, e[1]], [o[0], LOW, o[1]]);
      }
      // Two floors of machines, behind louvers.
      for (const [y0, y1] of [[72, 76], [112, 116]]) {
        const [p, q] = [at(edge, 0), at(long - edge, 0)];
        m.use('corrugated', 0x33383c, { dirt: 0.5 }).quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]);
        m.use('steel', 0x6a737a, { dirt: 0.3 });
        for (const y of [y0, y1]) m.beam([p[0], y, p[1]], [q[0], y, q[1]], 0.7, 0.35);
      }
    });
  });
  // Floodlights climb the corners from the street, and come down again from under the garden.
  for (const [x, z, dx, dz] of [[X0 + 4, Z + 7, 0.1, -1], [X1 - 4, Z + 7, -0.1, -1], [X0 + 4, -Z - 7, 0.1, 1], [X1 - 4, -Z - 7, -0.1, 1], [X1 + 7, 12, -1, 0], [X1 + 7, -12, -1, 0]]) m.section('ground', 900, 1.1, () => m.flood(x, 0.35, z, [dx * 0.35, 1, dz * 0.35], 0xcfe4ff, 600, 0.9));
  for (const z of [-15, -5, 5, 15]) m.section('truss', 500, 3, () => { m.flood(X0 - 5, LOW - 0.6, z, [0.42, -1, 0], 0xbfdcff, 420, 0.9); });
  m.fine(4, () => {
    m.light(CYAN, 2.2, 1.2);
    for (const [x, z, dx, dz] of [[X0, Z, -1, 1], [X1, Z, 1, 1], [X1, -Z, 1, -1], [X0, -Z, -1, -1]]) m.box(x + dx * 0.3 - 0.05, 9, z + dz * 0.3 - 0.05, x + dx * 0.3 + 0.05, LOW - 1, z + dz * 0.3 + 0.05, 0);
  });
  lobby(m);
}

/** The ground floor of the east tower, eight meters high, glass all around. */
function lobby(m: Mason): void {
  m.section('lobby', 130, 0.7, () => {
    m.use('terrazzo', 0x8a857c, { kind: 'polished', dirt: 0, rough: 0.5 }).plate(rect(X0, -Z, X1, Z), 0.02);
    m.use('plaster', 0xa8a49c, { dirt: 0 });
    const slots: P2[][] = [];
    for (let z = -17; z <= 17; z += 3.4) for (const [a, b] of [[X0 + 1, X0 + 5.4], [X1 - 5.4, X1 - 1]]) slots.push([[a, z + 0.16], [b, z + 0.16], [b, z - 0.16], [a, z - 0.16]]);
    m.plate(rect(X0, -Z, X1, Z), 7.2, slots, false);
    for (const s of slots) { m.use('paint', 0xe8e4dc, { dirt: 0 }).wall(s, 7.2, 7.5, true); m.light(0xffdcb0, 7, 2.8).quad([s[0][0], 7.5, s[2][1]], [s[1][0], 7.5, s[2][1]], [s[1][0], 7.5, s[0][1]], [s[0][0], 7.5, s[0][1]]); }
    m.use('steel', 0x5c646a, { dirt: 0.2 }).box(X0, 7.25, -Z, X1, 8.1, Z, 0.03, 'y');
    // The core: walnut, split into boards, with four lifts on each long side.
    const [a, b] = [X0 + 6.5, X1 - 6.5];
    m.use('veneer', 0x8c5c38, { dirt: 0 });
    for (let z = -11; z < 11; z += 2.2) { m.box(a, 0.12, z + 0.01, a + 0.06, 7.2, z + 2.19, 0.008, 'xXyY'); for (const [x, s] of [[a, -1], [b, 1]]) m.box(x, 0.12, z + 0.012, x + s * 0.05, 7.2, z + 2.188, 0.006, 'yY'); }
    for (let x = a; x < b - 1; x += (b - a) / 4) for (const s of [-1, 1]) m.box(x + 0.012, 0.12, s * 11, x + (b - a) / 4 - 0.012, 7.2, s * 11.05, 0.006, 'yY');
    m.use('steel', 0x1c1e20, { dirt: 0 }).box(a - 0.02, 0, -11.02, b + 0.02, 0.12, 11.02, 0.01);
    if (!m.parts.has('lift')) hasLift(m, 'lift', 0xa88a5c);
    for (const z of [-7.5, -3.6, 3.6, 7.5]) { m.copy('lift', b + 0.05, 0.02, z, 90); m.copy('lift', a - 0.05, 0.02, z, -90); }
    m.sign('halo-lift', b + 0.1, 3.1, 0, 90).sign('halo-lift', a - 0.1, 3.1, 0, -90);
    // The name, over a wall of stone with a desk before it.
    m.use('marble', 0x8d8a86, { dirt: 0 }).box(a + 0.4, 0.02, 11.06, b - 0.4, 5.2, 11.2, 0.02, 'z');
    m.sign('halo-name', (a + b) / 2, 3.5, 11.28, 0, 5.2, 3);
    m.light(0xffd8a8, 5, 8).box(a + 0.4, 5.2, 11.08, b - 0.4, 5.24, 11.16, 0);
    m.use('granite', 0x1b1c1f, { dirt: 0 }).box(a + 1, 0.02, 13, b - 1, 1.02, 13.5, 0.02);
    m.use('veneer', 0xa8703e, { dirt: 0 }).box(a + 0.9, 1.02, 12.9, b - 0.9, 1.08, 13.7, 0.01);
    m.light(0xffc078, 4, 2).box(a + 1, 0.06, 13.5, b - 1, 0.09, 13.52, 0);
    for (const s of [0, 1]) { m.use('painted', 0x15161a).box(a + 2.2 + s * 3.2, 1.08, 13.1, a + 2.8 + s * 3.2, 1.46, 13.13, 0.01); m.light(0x86c4ff, 1.6).quad([a + 2.78 + s * 3.2, 1.11, 13.095], [a + 2.22 + s * 3.2, 1.11, 13.095], [a + 2.22 + s * 3.2, 1.44, 13.095], [a + 2.78 + s * 3.2, 1.44, 13.095]); }
    m.place('clerk', a + 4.4, 0.02, 12.4, 0);
    // Sofas to wait on, two by two on a rug.
    for (const z of [-15.5, 16.6]) m.put((a + b) / 2 + (z > 0 ? 7.6 : 0), 0.02, z + (z > 0 ? -7 : 0), z > 0 ? 90 : 0, () => {
      m.use('carpet', 0x24343c, { dirt: 0.1 }).box(-3, 0, -1.9, 3, 0.025, 1.9, 0.01, 'y');
      for (const s of [-1, 1]) m.put(0, 0.025, 0, s > 0 ? 0 : 180, () => sofa(m, 2.3, 0x7a3a22));
      m.use('granite', 0x202124, { dirt: 0 }).box(-0.6, 0.28, -0.35, 0.6, 0.34, 0.35, 0.01);
      m.use('steel', 0x9a7c50).box(-0.5, 0.025, -0.25, -0.46, 0.28, 0.25, 0.004).box(0.46, 0.025, -0.25, 0.5, 0.28, 0.25, 0.004);
    });
    // Columns clad in steel, and the glass between them.
    const line: P2[] = [[X0 + 0.9, Z - 0.9], [X1 - 0.9, Z - 0.9], [X1 - 0.9, -Z + 0.9], [X0 + 0.9, -Z + 0.9]];
    m.use('steel', 0x8c8f92, { dirt: 0.1 });
    for (const x of [X0 + 3, (X0 + X1) / 2, X1 - 3]) for (const z of [-Z + 2.2, Z - 2.2]) m.spin([[0.45, 0], [0.45, 7.2]], x, 0.02, z, 24);
    line.forEach((p, i) => {
      const q = line[(i + 1) % 4], long = Math.hypot(q[0] - p[0], q[1] - p[1]), many = Math.round(long / 2.8);
      const at = (t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      for (let k = 0; k < many; k++) {
        const [u, w] = [at(k / many), at((k + 1) / many)];
        // Three panes wide, since a column stands behind the middle one.
        const door = i % 2 === 0 && Math.abs(k + 0.5 - many / 2) < 1.2;
        if (!door) m.pane([u[0], 0.1, u[1]], [w[0], 0.1, w[1]], [w[0], 7.2, w[1]], [u[0], 7.2, u[1]]);
        else m.pane([u[0], 2.8, u[1]], [w[0], 2.8, w[1]], [w[0], 7.2, w[1]], [u[0], 7.2, u[1]]);
        m.use('steel', 0x2a2d30, { dirt: 0.1 }).beam([u[0], 0, u[1]], [u[0], 7.2, u[1]], 0.07, 0.18);
        if (!door) m.beam([u[0], 0.05, u[1]], [w[0], 0.05, w[1]], 0.1, 0.1);
        m.beam([u[0], 2.8, u[1]], [w[0], 2.8, w[1]], 0.08, 0.1);
      }
    });
  });
}
export function sofa(m: Mason, wide: number, tint: number): void {
  m.use('leather', tint, { dirt: 0 });
  m.box(-wide / 2, 0.12, 1, wide / 2, 0.34, 1.85, 0.05);
  for (let i = 0; i < 2; i++) m.box(-wide / 2 + 0.16 + (i * (wide - 0.32)) / 2 + 0.01, 0.33, 0.98, -wide / 2 + 0.16 + ((i + 1) * (wide - 0.32)) / 2 - 0.01, 0.46, 1.64, 0.055);
  m.box(-wide / 2 + 0.1, 0.34, 1.64, wide / 2 - 0.1, 0.84, 1.86, 0.07).box(-wide / 2, 0.14, 1, -wide / 2 + 0.16, 0.6, 1.86, 0.05).box(wide / 2 - 0.16, 0.14, 1, wide / 2, 0.6, 1.86, 0.05);
  m.use('steel', 0x8c8e90).box(-wide / 2 + 0.1, 0, 1.1, -wide / 2 + 0.14, 0.12, 1.75, 0.004).box(wide / 2 - 0.14, 0, 1.1, wide / 2 - 0.1, 0.12, 1.75, 0.004);
}

/** Three floors that join the towers, with the hole through them. */
function platform(m: Mason): void {
  const [x, z] = [42, 24];
  const hole = circle(HOLE, 72);
  const box = rect(-x, -z, x, z);
  m.fine(1.6, () => {
    // From below: steel plates in a grid, and a ring of light around the hole.
    m.use('metal', 0x6d757b, { dirt: 0.25 }).plate(box, LOW, [hole], false);
    m.use('steel', 0x8f989e, { dirt: 0.2 });
    for (let k = -42; k <= 42; k += 6) { const reach = Math.abs(k) < HOLE + 1 ? Math.sqrt((HOLE + 1) ** 2 - k * k) : 0; for (const s of reach ? [-1, 1] : [0]) { const [a, b] = reach ? [s * reach, s * z] : [-z, z]; m.box(k - 0.12, LOW - 0.35, Math.min(a, b), k + 0.12, LOW, Math.max(a, b), 0.02, 'Y'); } }
    for (let k = -24; k <= 24; k += 6) { const reach = Math.abs(k) < HOLE + 1 ? Math.sqrt((HOLE + 1) ** 2 - k * k) : 0; for (const s of reach ? [-1, 1] : [0]) { const [a, b] = reach ? [s * reach, s * x] : [-x, x]; m.box(Math.min(a, b), LOW - 0.35, k - 0.12, Math.max(a, b), LOW, k + 0.12, 0.02, 'Y'); } }
    for (let i = -36; i <= 36; i += 6) for (let j = -18; j <= 18; j += 6) if (Math.hypot(i, j) > HOLE + 2.5 && (i / 6 + j / 6) % 2 === 0) { m.light(0xdff0ff, 6, 14); m.quad([i - 0.9, LOW - 0.02, j - 0.12], [i + 0.9, LOW - 0.02, j - 0.12], [i + 0.9, LOW - 0.02, j + 0.12], [i - 0.9, LOW - 0.02, j + 0.12]); }
  });
  m.fine(1, () => {
    m.light(CYAN, 3, 2.2).spin([[HOLE + 0.7, LOW - 0.2], [HOLE + 0.7, LOW - 0.38], [HOLE + 0.3, LOW - 0.38]], 0, 0, 0, 96);
    // Inside the hole: curved plates with a seam of light between the floors.
    m.use('metal', 0x848c92, { dirt: 0.2 });
    for (let f = 0; f < 3; f++) {
      const y = LOW + f * 6;
      m.use('metal', 0x848c92, { dirt: 0.2 }).wall(hole, y + 0.5, y + 2.1, true, true, true).wall(hole, y + 5.2, y + 6, true, true, true);
      for (let i = 0; i < 72; i++) {
        const [a, b] = [hole[(i + 1) % 72], hole[i]];
        m.glass([a[0], y + 2.1, a[1]], [b[0], y + 2.1, b[1]], [b[0], y + 5.2, b[1]], [a[0], y + 5.2, a[1]], { bay: 1.13, floor: 3.1, kind: 0, seed: 90 + f, awake: 0.95, far: 1, wall: 0x2b3238, deep: 7 }, 71 - i, 0);
        if (i % 2 === 0) m.use('steel', 0xa0a8ae, { dirt: 0.1 }).box(a[0] * 0.992 - 0.05, y + 2.1, a[1] * 0.992 - 0.05, a[0] * 0.992 + 0.05, y + 5.2, a[1] * 0.992 + 0.05, 0);
      }
      m.light(f === 2 ? 0xff5fc0 : CYAN, 2.6, 2).wall(circle(HOLE - 0.03, 72), y + 0.2, y + 0.42, true, true, true);
      m.use('steel', 0x9aa2a8).spin([[HOLE, y + 0.5], [HOLE - 0.25, y + 0.5], [HOLE - 0.25, y + 0.42], [HOLE, y + 0.42]].toReversed() as [number, number][], 0, 0, 0, 72);
    }
  });
  // Its sides.
  m.fine(2.5, () => {
    for (let f = 0; f < 3; f++) {
      const y = LOW + f * 6;
      box.forEach((a, i) => {
        const b = box[(i + 1) % 4];
        m.glass([a[0], y + 1.6, a[1]], [b[0], y + 1.6, b[1]], [b[0], y + 5, b[1]], [a[0], y + 5, a[1]], { bay: 2, floor: 3.4, kind: 0, seed: 70 + f * 5 + i, awake: 0.8, far: 1, wall: 0x2b3238, deep: 9, post: 0.05 }, 0, 0);
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]), many = long / 2;
        m.use('steel', 0x879098, { dirt: 0.25 });
        for (let k = 0; k <= many; k++) { const [px, pz] = [a[0] + ((b[0] - a[0]) * k) / many, a[1] + ((b[1] - a[1]) * k) / many]; m.box(px - 0.05, y + 1.5, pz - 0.05, px + 0.05, y + 5.1, pz + 0.05, 0, 'yY'); }
      });
      m.use('metal', 0x737c83, { dirt: 0.35 });
      m.wall(box, y, y + 1.6).wall(box, y + 5, y + 6);
      const out = (k: number): P2[] => rect(-x - k, -z - k, x + k, z + k);
      m.use('steel', 0x98a1a8, { dirt: 0.2 }).slab(out(0.5), y + 1.35, y + 1.6, [box]).slab(out(0.35), y + 5, y + 5.2, [box]);
    }
    m.light(CYAN, 2.4, 1.6).wall(rect(-x - 0.02, -z - 0.02, x + 0.02, z + 0.02), LOW + 0.1, LOW + 0.28);
    m.sign('halo-name', 0, LOW + 10.6, z + 0.62, 0, 17, 3.4).sign('halo-name', 0, LOW + 10.6, -z - 0.62, 180, 17, 3.4);
  });
  // A space frame hangs under it between the towers.
  m.section('truss', 500, 3, () => {
    m.use('steel', 0xa4acb2, { dirt: 0.25 });
    const [y0, y1] = [LOW - 5, LOW - 0.35];
    for (const pz of [-18, -12, 12, 18]) {
      for (let i = -18; i < 18; i += 6) {
        m.tube([[i, y0, pz], [i + 6, y0, pz]], 0.16, 10, 0, false).tube([[i, y0, pz], [i + 3, y1, pz]], 0.1, 8, 0, false).tube([[i + 3, y1, pz], [i + 6, y0, pz]], 0.1, 8, 0, false);
        m.spin([[0.01, -0.26], [0.2, -0.16], [0.26, 0], [0.2, 0.16], [0.01, 0.26]], i, y0, pz, 12);
      }
      if (pz === -18 || pz === 12) for (let i = -18; i <= 18; i += 6) { m.tube([[i, y0, pz], [i, y0, pz + 6]], 0.12, 8, 0, false); if (i < 18) m.tube([[i, y0, pz], [i + 6, y0, pz + 6]], 0.06, 6, 0, false); }
    }
  });
  // A bridge lower down, for those who forgot something in the other tower.
  m.section('bridge', 600, 1.5, () => {
    for (const [y, bz] of [[96, 0], [56, -10]]) {
      m.use('steel', 0x8a9298, { dirt: 0.3 }).box(-X0, y - 0.7, bz - 2, X0, y, bz + 2, 0.05).box(-X0, y + 3.2, bz - 2, X0, y + 3.5, bz + 2, 0.05);
      m.light(0xffe2b8, 4, 10);
      for (let i = -15; i <= 15; i += 3) m.box(i - 0.6, y + 3.16, bz - 0.1, i + 0.6, y + 3.2, bz + 0.1, 0, 'Y');
      m.use('steel', 0x8a9298, { dirt: 0.3 });
      for (const s of [-2, 2]) for (let i = -X0; i < X0; i += 3) { m.pane([i, y, bz + s], [i + 3, y, bz + s], [i + 3, y + 3.2, bz + s], [i, y + 3.2, bz + s]); m.beam([i, y, bz + s], [i + 3, y + 3.2, bz + s], 0.09, 0.09).beam([i, y, bz + s], [i, y + 3.2, bz + s], 0.07, 0.07); }
    }
  });
}

/** Two shafts that stand free in the gap, each with a glass car. */
function lifts(m: Mason): void {
  hasCar(m, 'car');
  m.section('shafts', 700, 4, () => {
    for (const x of [-5, 5]) {
      const [z, r] = [-15.5, 1.5];
      m.use('steel', 0xb0b8be, { dirt: 0.25 });
      for (const dx of [-r, r]) for (const dz of [-r, r]) m.box(x + dx - 0.12, 0, z + dz - 0.12, x + dx + 0.12, LOW, z + dz + 0.12, 0.02, 'yY');
      for (let y = 0; y < LOW; y += 5) {
        const c: P3[] = [[x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r]];
        c.forEach((p, i) => { const q = c[(i + 1) % 4]; m.beam(p, q, 0.12, 0.16); if (i % 2 === 1 || i === 0) m.beam(p, [q[0], y + 5, q[2]], 0.06, 0.06); });
        if (y % 20 === 0 && y) m.light(CYAN, 2.4, 2).box(x - r - 0.14, y - 0.05, z + r + 0.13, x + r + 0.14, y + 0.05, z + r + 0.16, 0);
      }
    }
  });
  m.movers.push({ part: 'car', path: [[-5, 1, -15.5], [-5, LOW - 4, -15.5]], seconds: 44, phase: 0.1, turn: 0 }, { part: 'car', path: [[5, 1, -15.5], [5, LOW - 4, -15.5]], seconds: 44, phase: 0.62, turn: 0 });
}

/** A glass tube with an escalator in it, from the west tower up into the east half of the platform. */
function escalator(m: Mason): void {
  const a: P3 = [-X0 - 1, 133, 7], b: P3 = [X0 + 1, 152, 7];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / long, uy = (b[1] - a[1]) / long;
  const R = 1.95, SIDES = 16;
  // Around the middle of the tube: `s` along it, `u` across, `h` up from its own axis.
  const p = (s: number, u: number, h: number): P3 => [a[0] + ux * s - uy * h, a[1] + uy * s + ux * h, a[2] + u];
  m.section('tube', 260, 0.9, () => {
    for (let s = 0; s <= long; s += 1.9) {
      const r: P3[] = Array.from({ length: SIDES + 1 }, (_, i) => { const t = (i / SIDES) * Math.PI * 2; return p(s, Math.sin(t) * R, Math.cos(t) * R); });
      m.use('steel', 0xc2c8cc, { dirt: 0.12 }).tube(r, 0.055, 7, 0, false);
      if (s + 1.9 <= long) for (let i = 0; i < SIDES; i++) if (i < 6 || i >= 10) {
        const [t0, t1] = [(i / SIDES) * Math.PI * 2, ((i + 1) / SIDES) * Math.PI * 2];
        m.pane(p(s, Math.sin(t0) * R, Math.cos(t0) * R), p(s + 1.9, Math.sin(t0) * R, Math.cos(t0) * R), p(s + 1.9, Math.sin(t1) * R, Math.cos(t1) * R), p(s, Math.sin(t1) * R, Math.cos(t1) * R));
      }
    }
    for (const t of [0.9, -0.9, 2.15, -2.15]) m.tube([p(0, Math.sin(t) * R, Math.cos(t) * R), p(long, Math.sin(t) * R, Math.cos(t) * R)], 0.05, 7, 0, false);
    // The belly is steel.
    m.use('metal', 0x8b949a, { dirt: 0.25 });
    for (let i = 6; i < 10; i++) { const [t0, t1] = [(i / SIDES) * Math.PI * 2, ((i + 1) / SIDES) * Math.PI * 2]; m.quad(p(0, Math.sin(t0) * (R + 0.02), Math.cos(t0) * (R + 0.02)), p(long, Math.sin(t0) * (R + 0.02), Math.cos(t0) * (R + 0.02)), p(long, Math.sin(t1) * (R + 0.02), Math.cos(t1) * (R + 0.02)), p(0, Math.sin(t1) * (R + 0.02), Math.cos(t1) * (R + 0.02)), true); }
    for (const u of [-0.72, 0.72]) {
      m.use('steel', 0xaab0b4, { dirt: 0.05 });
      const q = (s: number, du: number, h: number): P3 => p(s, u + du, h);
      // Skirts, glass sides, and the black band for hands with light under it.
      m.quad(q(0, 0.05, -1.45), q(long, 0.05, -1.45), q(long, 0.05, -0.85), q(0, 0.05, -0.85), true).quad(q(0, -0.05, -1.45), q(long, -0.05, -1.45), q(long, -0.05, -0.85), q(0, -0.05, -0.85), true);
      m.quad(q(0, 0.05, -0.85), q(long, 0.05, -0.85), q(long, -0.05, -0.85), q(0, -0.05, -0.85), true);
      m.pane(q(0, 0, -0.85), q(long, 0, -0.85), q(long, 0, 0.02), q(0, 0, 0.02));
      m.use('leather', 0x141416, { dirt: 0, rough: 0.7 }).tube([q(0, 0, 0.07), q(long, 0, 0.07)], 0.04, 8);
      m.light(CYAN, 3, 3).tube([q(0, 0, 0.02), q(long, 0, 0.02)], 0.014, 5);
    }
    m.light(0xfff0dc, 4.5, 14);
    for (let s = 0.95; s < long; s += 3.8) m.tube([p(s - 0.6, 0, R - 0.12), p(s + 0.6, 0, R - 0.12)], 0.035, 6);
  });
  m.part('step', 60, () => {
    m.use('tread', 0x8c9094, { dirt: 0.1 }).box(-0.005, -0.2, -0.66, 0.4, 0, 0.66, 0.004, 'xy');
    m.use('steel', 0x6c7074);
    for (let i = -15; i <= 15; i++) m.box(0, 0, i * 0.042 - 0.008, 0.4, 0.009, i * 0.042 + 0.008, 0, 'y');
    m.light(0xf0d030, 0.5).box(0.37, 0.009, -0.66, 0.4, 0.011, 0.66, 0, 'y');
  }, () => m.use('tread', 0x8c9094).box(0, -0.2, -0.66, 0.4, 0, 0.66, 0, 'xy'));
  const run = (0.4 * long) / (b[0] - a[0]);
  for (let s = 0; s < long - 1; s += run) { const [x, y, z] = p(s, 0, -1.22); m.copy('step', x, y, z); }
  m.place('passer', ...p(long * 0.62, 0.1, -1.1), 90);
}

/** What is up there: water around the hole, a path with stones that glow, trees, and a house for tea. */
function garden(m: Mason): void {
  const rnd = dice(41);
  const y = TOP;
  m.section('garden', 420, 0.45, () => {
    const [x, z] = [42, 24];
    // The deck, the rim of the hole, and the pool around it.
    m.use('paving', 0xa9a8a6, { kind: 'wet', dirt: 0.2 }).plate(rect(-x + 0.4, -z + 0.4, x - 0.4, z - 0.4), y, [circle(18.6, 72)]);
    m.use('steel', 0xb8bec2, { dirt: 0.1 });
    m.spin([[HOLE - 0.05, -0.3], [HOLE - 0.05, 0.32], [HOLE + 0.02, 0.36], [HOLE + 0.5, 0.36], [HOLE + 0.55, 0.32], [HOLE + 0.55, 0]].toReversed() as [number, number][], 0, y, 0, 96);
    m.use('pebbles', 0x2a3034, { dirt: 0 });
    ring(m, HOLE + 0.5, 18.3, y - 0.22, 0, 0, 96);
    m.use('granite', 0x3a3c40, { dirt: 0.1 }).spin([[18.2, -0.25], [18.2, 0.06], [18.24, 0.1], [18.6, 0.1], [18.64, 0.06], [18.64, 0]].toReversed() as [number, number][], 0, y, 0, 96);
    m.light(CYAN, 2.6, 2.5).spin([[18.19, -0.02], [18.19, 0.03]], 0, y, 0, 96).spin([[HOLE + 0.57, 0.03], [HOLE + 0.57, -0.02]], 0, y, 0, 96);
    // The path: dark stone, with pebbles in it that drank light all day.
    m.use('terrazzo', 0x757c82, { dirt: 0.1 });
    ring(m, 18.9, 22.6, y + 0.012, 0, 0, 96);
  });
  m.section('sparks', 120, 1, () => {
    for (let i = 0; i < 2600; i++) {
      const a = rnd() * 6.283, r = 19 + Math.sqrt(rnd()) * 3.5, s = 0.012 + rnd() * 0.022, t = rnd() * 3;
      const c = rnd();
      m.light(c < 0.6 ? 0x58e0ff : c < 0.9 ? 0x60ffb0 : 0xff78c8, 1.2 + rnd() * 2, 1.2);
      const [px, pz] = [Math.sin(a) * r, Math.cos(a) * r];
      if (Math.abs(pz) < 23.2) m.plate(circle(s, 5, px, pz, t), y + 0.018);
    }
  });
  rail(m, circle(HOLE + 0.28, 48), y + 0.36, true, 0xffffff, 0.95);
  rail(m, rect(-41.5, -23.5, 41.5, 23.5), y, true, CYAN);
  m.section('pool', 300, 1.1, () => { m.use('paint', 0x0a1418, { kind: 'water', dirt: 0 }); ring(m, HOLE + 0.5, 18.25, y + 0.06, 0, 0, 96); });
  // Beds on both sides, in steel edges, with lights in them that look up into the trees.
  const TREES = [0xa8203c, 0xc8402a, 0x8a1a4a, 0xd86a30];
  for (const s of [-1, 1]) m.put(0, y, 0, s > 0 ? 0 : 180, () => {
    const bed = [[24.5, 22], [31.5, 22], [31.5, 4], [27.5, 2.2], [24.8, 6], [23, 13.5]].map(([a, b]): P2 => [a, b]);
    const bed2 = bed.map(([a, b]): P2 => [a, -b]);
    for (const b of [bed, bed2]) {
      m.section('garden', 420, 0.45, () => {
        m.use('steel', 0x6a4a38, { dirt: 0.3 }).wall(b === bed ? b : b.toReversed(), 0, 0.42);
        m.wall((b === bed ? b : b.toReversed()).map(([p, q]): P2 => [p * 0.997, q * 0.995]), 0.3, 0.42, true);
        m.use('soil', 0x4a3c30, { dirt: 0 }).plate(b, 0.34);
      });
      const inside = (px: number, pz: number): boolean => { let c = false; for (let i = 0, j = 5; i < 6; j = i++) { const [xi, zi, xj, zj] = [...b[i], ...b[j]]; if (zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) c = !c; } return c; };
      const flip = b === bed ? 1 : -1;
      for (const [px, pz, size] of [[28.5, 18.5, 1.15], [27, 11, 0.95], [29.4, 6.3, 0.85]]) {
        m.copy(pz === 11 ? 'pine' : 'maple', px, 0.34, pz * flip, rnd() * 360, pz === 11 ? 0x3c5a34 : TREES[Math.floor(rnd() * 4)], [size, size, size]);
        for (const [ux, uz] of [[-0.9, 0.7], [0.9, -0.5]]) { m.use('painted', 0x1a1b1d).spin([[0.11, 0.2], [0.11, 0]], px + ux, 0.34, pz * flip + uz, 12); m.within(upside(px + ux, 0.56, pz * flip + uz), () => m.copy('up', 0, 0, 0)); }
      }
      for (let i = 0; i < 420; i++) {
        const [px, pz] = [22.5 + rnd() * 9.5, (1.5 + rnd() * 21) * flip];
        if (!inside(px, pz)) continue;
        const k = rnd();
        if (k < 0.8) m.copy('grass', px, 0.34, pz, rnd() * 360, [0x5d7a3a, 0x748a3c, 0x46683a][Math.floor(rnd() * 3)], [1, 0.8 + rnd() * 0.7, 1]);
        else if (k < 0.93) m.copy('bush', px, 0.3, pz, rnd() * 360, [0x35552f, 0x4d6a30, 0x8a2f48][Math.floor(rnd() * 3)], [1, 1, 1]);
        else m.copy('reed', px, 0.34, pz, rnd() * 360, 0x8a9a4c);
      }
    }
    for (let i = 0; i < 26; i++) { const a = 0.35 + (i / 26) * 2.4 + rnd() * 0.05; m.copy('reed', Math.sin(a) * (17.3 + rnd() * 0.6), -0.1, Math.cos(a) * (17.3 + rnd() * 0.6), rnd() * 360, [0x7a8a48, 0x96a04e][i % 2]); }
    m.copy('bench', 22.2, 0, 8.6, -112).copy('bench', 22.2, 0, -8.6, -68);
    m.section('garden', 420, 0.6, () => machines(m));
  });
  tea(m);
  for (const [px, pz, t] of [[-23, 20, 45], [23, 20, -45], [-23, -20, 135], [23, -20, -135], [-32.4, 6, 90], [32.4, 6, -90], [-32.4, -6, 90], [32.4, -6, -90], [9, 22.9, 180], [-9, 22.9, 180], [-15, -22.9, 0], [9, -22.9, 0], [-23.3, 0, 90], [23.3, 0, -90]]) m.copy('mast', px, y, pz, t);
  m.put(0, y, 23.2, 0, () => {
    m.sign('step', -3, 0.7, 0, 180, 0.9);
    m.use('steel', 0x9aa0a4).box(-3.5, 0.45, 0.01, -2.5, 0.95, 0.04, 0.005);
  });
  for (const [px, pz, t] of [[-7.5, 20.5, 200], [13.5, -17.5, 300], [-20.4, 3, 80]]) m.place(px > 0 ? 'passer' : 'passer', px, y + 0.02, pz, t);
}
const upside = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeRotationX(Math.PI).setPosition(x, y, z);

/** The head of a tower, over the roof: lift machines behind louvers, tanks, pipes, and a red light for what flies. */
function machines(m: Mason): void {
  m.use('corrugated', 0x4c5257, { dirt: 0.4 }).box(33.5, 0, -13, 40.5, 5.4, 13, 0.04, 'y');
  m.use('steel', 0x7c858b, { dirt: 0.3 }).box(33.2, 5.4, -13.3, 40.8, 5.8, 13.3, 0.03).box(33.35, 0, -13.15, 40.65, 0.4, 13.15, 0.03, 'y');
  for (let z = -12; z <= 12; z += 3) m.box(33.38, 0.4, z - 0.09, 33.5, 5.4, z + 0.09, 0.01);
  m.sign('halo-blade', 33.3, 2.9, 9.5, -90, 0.75);
  m.use('steel', 0x8c9297, { dirt: 0.1 }).box(33.36, 0, -1.3, 33.5, 2.6, 1.3, 0.01);
  m.use('steel', 0xc0c4c8).box(33.3, 0.05, -1.1, 33.4, 2.4, -0.02, 0.008).box(33.3, 0.05, 0.02, 33.4, 2.4, 1.1, 0.008);
  m.sign('lifts', 33.28, 2.95, 0, -90, 1.5);
  m.light(0xffd8a8, 5, 14).box(33.1, 3.25, -1.3, 33.3, 3.29, 1.3, 0);
  m.use('steel', 0x8e9499, { dirt: 0.35 });
  for (const z of [-9, -5]) { m.spin([[1.2, 0], [1.2, 2], [0.9, 2.3], [0.01, 2.4]], 37, 5.8, z, 20); m.tube([[37, 6.3, z + 1.1], [37, 6.3, z + 2.2], [37, 5.8, z + 2.2]], 0.12, 8, 0.2); }
  m.tube([[35, 5.8, 9], [35, 13.4, 9]], (t) => 0.13 - t * 0.09, 8).tube([[38.5, 5.8, 4], [38.5, 10.5, 4]], (t) => 0.1 - t * 0.07, 8);
  m.light(0xff2418, 6, 3, 'blink').spin([[0.01, 0.14], [0.14, 0], [0.01, -0.14]].toReversed() as [number, number][], 35, 13.5, 9, 10);
}

/** A slim lamp for the garden: a black post that leans over the path, its light turned down. */
function hasMast(m: Mason): void {
  m.part('mast', 220, () => {
    m.use('painted', 0x1b1d20, { metal: 0.6, dirt: 0.1 }).tube([[0, 0, 0], [0, 3.5, 0], [0, 3.7, 0.9]], (t) => 0.05 - t * 0.02, 10, 0.5).spin([[0.09, 0.06], [0.09, 0]].toReversed() as [number, number][], 0, 0, 0, 14);
    m.box(-0.07, 3.68, 0.35, 0.07, 3.73, 1.45, 0.01, 'y');
    m.light(0xffdcb0, 10, 110).quad([-0.055, 3.675, 0.4], [0.055, 3.675, 0.4], [0.055, 3.675, 1.4], [-0.055, 3.675, 1.4]);
  }, 'same');
}

/** A tea house by the water: a wooden floor, four posts, paper on two sides and a lantern. */
function tea(m: Mason): void {
  m.put(-6, TOP, -20.3, 0, () => m.section('tea', 160, 0.25, () => {
    const [w, d] = [3.1, 1.7];
    m.use('planks', 0x5a4030, { dirt: 0.15 });
    for (let i = 0; i < 22; i++) m.box(-w - 0.4, 0.3, -d - 0.3 + i * 0.195, w + 0.4, 0.36, -d - 0.3 + i * 0.195 + 0.185, 0.006);
    m.box(-w - 0.3, 0, -d - 0.2, w + 0.3, 0.3, d + 0.2, 0.01, 'yY');
    m.light(0xffb870, 3, 2).box(-w - 0.36, 0.26, d + 0.36, w + 0.36, 0.29, d + 0.38, 0);
    m.use('veneer', 0x7a4c2c, { dirt: 0.05 });
    for (const x of [-w, -1, 1, w]) for (const z of [-d, d]) if (z < 0 || Math.abs(x) > 2) m.box(x - 0.06, 0.36, z - 0.06, x + 0.06, 2.9, z + 0.06, 0.008);
    for (const z of [-d, d]) m.box(-w - 0.5, 2.74, z - 0.07, w + 0.5, 2.94, z + 0.07, 0.01);
    for (let x = -w; x <= w + 0.01; x += w / 6) m.box(x - 0.04, 2.94, -d - 0.7, x + 0.04, 3.06, d + 0.7, 0.006);
    m.use('planks', 0x3a2c24, { dirt: 0.2 }).box(-w - 0.7, 3.06, -d - 0.8, w + 0.7, 3.12, d + 0.8, 0.01);
    m.use('steel', 0x3a3f44, { dirt: 0.3 }).box(-w - 0.75, 3.12, -d - 0.85, w + 0.75, 3.17, d + 0.85, 0.01);
    // Paper in frames, lit from the room.
    for (const [x0, x1] of [[-w, -1], [-1, 1], [1, w]]) {
      m.light(0xffdcae, 0.75, 1).quad([x0 + 0.06, 0.42, -d], [x1 - 0.06, 0.42, -d], [x1 - 0.06, 2.72, -d], [x0 + 0.06, 2.72, -d], true);
      m.use('veneer', 0x5a3820);
      for (let k = 1; k < 4; k++) { const x = x0 + ((x1 - x0) * k) / 4; m.box(x - 0.012, 0.4, -d - 0.02, x + 0.012, 2.74, -d + 0.02, 0); }
      for (let k = 0; k <= 5; k++) m.box(x0, 0.4 + k * 0.46, -d - 0.02, x1, 0.425 + k * 0.46, -d + 0.02, 0);
    }
    m.use('cloth', 0x9aa070, { dirt: 0 }).box(-w + 0.3, 0.36, -d + 0.15, w - 0.3, 0.4, 0.9, 0.01);
    m.use('veneer', 0x3c2418, { dirt: 0 }).box(-0.7, 0.62, -0.75, 0.7, 0.67, 0.05, 0.01);
    for (const x of [-0.6, 0.6]) for (const z of [-0.68, -0.02]) m.box(x - 0.03, 0.4, z - 0.03, x + 0.03, 0.62, z + 0.03, 0.004);
    m.use('cloth', 0xa02838, { dirt: 0 });
    for (const [x, z] of [[-1.2, -0.35], [1.2, -0.35]]) m.box(x - 0.28, 0.4, z - 0.28, x + 0.28, 0.48, z + 0.28, 0.035);
    m.use('paint', 0x28302c, { rough: 0.6, dirt: 0 }).spin([[0.01, 0], [0.09, 0], [0.13, 0.06], [0.11, 0.14], [0.04, 0.17], [0.01, 0.19]], 0, 0.67, -0.35, 20).tube([[0.11, 0.75, -0.35], [0.19, 0.8, -0.35], [0.22, 0.85, -0.35]], 0.014, 6);
    m.use('paint', 0xd8d0c0, { rough: 0.4, dirt: 0 });
    for (const [x, z] of [[-0.4, -0.25], [0.42, -0.4]]) m.spin([[0.025, 0], [0.045, 0.03], [0.045, 0.07], [0.041, 0.07], [0.038, 0.02], [0.001, 0.012]], x, 0.67, z, 16);
    m.use('veneer', 0x2a1a12).tube([[0, 3, -0.35], [0, 2.55, -0.35]], 0.008, 5);
    m.light(0xffb060, 2.6, 9).spin([[0.1, 0], [0.24, 0.12], [0.27, 0.25], [0.24, 0.38], [0.1, 0.5]], 0, 2.05, -0.35, 24);
    m.use('paint', 0x1a1210);
    for (let k = 1; k < 7; k++) { const t = (k / 7) * 2 - 1; m.spin([[0.275 * Math.sqrt(1 - t * t * 0.84) + 0.004, 0], [0.275 * Math.sqrt(1 - t * t * 0.84) + 0.004, 0.008]], 0, 2.3 + t * 0.24, -0.35, 24); }
    m.sign('tea', w - 0.35, 1.9, d + 0.1, 0, 0.42);
  }));
}

/** The square between the towers: stone in rings, a pool under the hole, lamps, trees and the name. */
function ground(m: Mason): void {
  const rnd = dice(7);
  const [x, z] = [52, 39];
  m.section('ground', 900, 1.1, () => {
    const rooms = [rect(X0, -Z, X1, Z), rect(-X1, -Z, -X0, Z)];
    m.use('paving', 0x56575a, { kind: 'wet', dirt: 0.35 }).plate(rect(-x, -z, x, z), 0, [...rooms, circle(13.6, 72)]);
    m.use('granite', 0x2c2e32, { kind: 'wet', dirt: 0.2 });
    ring(m, 9, 13.6, 0, 0, 0, 96);
    m.use('steel', 0xa8adb0, { dirt: 0.15 });
    ring(m, 13.5, 13.7, 0.008, 0, 0, 96);
    m.use('granite', 0x3c3e42, { dirt: 0.1 }).spin([[8.4, -0.4], [8.4, 0.3], [8.46, 0.36], [8.94, 0.36], [9, 0.3], [9, 0]].toReversed() as [number, number][], 0, 0, 0, 96);
    m.use('pebbles', 0x2c3236, { dirt: 0 });
    ring(m, 0.01, 8.4, -0.3, 0, 0, 96);
    m.light(CYAN, 2.6, 3).spin([[9.02, 0.02], [9.02, 0.06]].toReversed() as [number, number][], 0, 0, 0, 96).spin([[8.38, 0.12], [8.38, 0.16]], 0, 0, 0, 96);
  });
  m.section('basin', 400, 1.1, () => { m.use('paint', 0x0a1418, { kind: 'water', dirt: 0 }); ring(m, 0.01, 8.4, 0.2, 0, 0, 96); });
  // Nine steel reeds stand in the pool, for the nine storeys of sky above it.
  m.section('ground', 900, 1.1, () => {
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 1.3 + i * 0.72, h = 3 + ((i * 5) % 9) * 0.62; m.use('steel', 0xc8ccd0, { dirt: 0.05 }).tube([[Math.sin(a) * r, -0.3, Math.cos(a) * r], [Math.sin(a) * r, h, Math.cos(a) * r]], 0.07, 12); m.light(i % 3 ? CYAN : 0xff5fc0, 3, 4).spin([[0.075, 0], [0.075, 0.5]].toReversed() as [number, number][], Math.sin(a) * r, h - 0.6, Math.cos(a) * r, 12); }
    for (const s of [-1, 1]) {
      // A wall with the name, where people come in.
      m.put(0, 0, s * 35.5, s > 0 ? 0 : 180, () => {
        m.use('rawConcrete', 0x77797b, { dirt: 0.4 }).box(-11, 0, -0.35, -3.6, 2.5, 0.35, 0.03, 'y');
        m.sign('halo-name', -7.3, 1.35, 0.42, 0, 6, 3.2).light(0xffe0b8, 3, 3).box(-11, 0.02, 0.38, -3.6, 0.05, 0.42, 0);
      });
    }
  });
  for (const s of [-1, 1]) for (const px of [-45.5, -12.5, 12.5, 45.5]) for (const pz of [26, 33]) {
    if (Math.abs(px) < 20 && pz > 30 && s > 0 && px < 0) continue;
    m.section('ground', 900, 1, () => {
      m.use('steel', 0x4c5054, { dirt: 0.3 }).box(px - 1.1, 0, s * pz - 1.1, px + 1.1, 0.5, s * pz + 1.1, 0.02, 'yY');
      m.use('soil', 0x4a3c30, { dirt: 0 }).plate(rect(px - 1.08, s * pz - 1.08, px + 1.08, s * pz + 1.08), 0.44);
      m.light(0xffd0a0, 3, 2).box(px - 1.13, 0.03, s * pz - 1.13, px + 1.13, 0.06, s * pz + 1.13, 0, 'yY');
    });
    m.copy('street tree', px, 0.44, s * pz, rnd() * 360, [0x4a6a34, 0x5c7438, 0x3e5e3a][Math.floor(rnd() * 3)], [0.9 + rnd() * 0.25, 0.9 + rnd() * 0.25, 0.9 + rnd() * 0.25]);
    for (let i = 0; i < 14; i++) m.copy('grass', px + (rnd() - 0.5) * 1.8, 0.44, s * pz + (rnd() - 0.5) * 1.8, rnd() * 360, 0x5d7a3a);
  }
  for (const [px, pz, t] of [[-12, 7.5, 62], [12, 7.5, -62], [-12, -7.5, 118], [12, -7.5, -118]]) m.copy('street bench', px, 0, pz, t);
  for (const [who, px, pz, t] of [['passer', 7, 29, 190], ['passer', -3.5, 24, 20], ['courier', 15.5, 14, 260], ['passer', -15, -3, 100], ['passer', 30, 27, 175]] as const) m.place(who, px, 0, pz, t);
}
