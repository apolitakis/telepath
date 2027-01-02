import { BOOM, CAB, CARGO, CARGO_AT, sites } from '../../content/cranes.ts';
import { CORE, fenceOf, FLOOR, formsOf, holds, LOAD, stairsOf, type Site } from '../../content/mile/sites.ts';
import { dice } from '../../content/mile/tower.ts';
import { blend, curve, hang, lerp, Shape, TAU, type Paint, type V2, type V3 } from './shape.ts';

/**
 * Building sites: the frame of a tower with its lamps, cloth around the lower floors, a crane, and a yard. What is solid is in src/content/mile/sites.ts,
 * where the crane is in src/content/cranes.ts. What moves is drawn by src/render/sites.ts from the shapes at the end of this file.
 */
const RAW: Paint = { mat: 'concrete', color: 0x8b8a84 };
const SMOOTH: Paint = { mat: 'concrete', color: 0x9c9a93 };
const PLY: Paint = { mat: 'wood', color: 0x8a6a3e };
const TIMBER: Paint = { mat: 'wood', color: 0x9a7f50 };
const RUST: Paint = { mat: 'rust', color: 0x6a3a22 };
const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x2b2d30 };
const BRIGHT: Paint = { mat: 'metal', color: 0xa8a6a0 };
const YELLOW: Paint = { mat: 'paint', color: 0xc8a020 };
const WHITE: Paint = { mat: 'paint', color: 0xc9c8c0 };
const RUBBER: Paint = { mat: 'rubber', color: 0x141516 };
const glow = (color: number): Paint => ({ mat: 'neon', color });
const SAME: V3 = [0, 0, 0];

/** What color a crane is, its light strip, and the cloth around the frame. */
const COATS = [[0xb8321e, 0x20d4ff], [0xc8a020, 0xff4fc4], [0xc9c8c0, 0xff5a1c], [0x2c6a8a, 0xffe14a], [0xb8321e, 0x35ff8e], [0xc8a020, 0x4f7dff], [0xc9c8c0, 0xff1f3a]] as const;
export const coatOf = (s: Site): { paint: Paint; strip: number } => { const [color, strip] = COATS[sites().indexOf(s) % COATS.length]; return { paint: { mat: 'paint', color }, strip }; };
const CLOTHS = [0x8fa4ae, 0x5d7f93, 0x9a9f98, 0x7f9a86] as const;

/** A lamp under a slab, in the site's own space. */
export interface SiteLamp { x: number; y: number; z: number; warm: boolean; power: number }
/** Poles with floodlights on the top: where, from which height, and how high they shine. */
export const floods = (s: Site): readonly (readonly [x: number, y: number, z: number, high: number])[] => {
  const [x0, z0, x1, z1] = s.frame, [fa, fb] = formsOf(s), open = s.side > 0 ? x0 + 0.7 : x1 - 0.7, up = s.side > 0 ? fb - 0.7 : fa + 0.7;
  return [[open, s.top, z0 + 0.7, s.top + 3.4], [open, s.top, z1 - 2.6, s.top + 3.4], [up, s.top + FLOOR, z1 - 0.7, s.top + 2 * FLOOR - 0.2], [up, s.top + FLOOR, z0 + 9, s.top + 2 * FLOOR - 0.2]];
};
const lampsKnown = new Map<number, SiteLamp[]>();
/** Every floor has its lamps, apart from the few where nobody works tonight. The cloth is lit from inside. */
export function siteLamps(s: Site): readonly SiteLamp[] {
  const old = lampsKnown.get(s.seed);
  if (old) return old;
  const rnd = dice(s.seed * 97 + 3), [x0, z0, x1, z1] = s.frame, out: SiteLamp[] = [];
  const across = (a: number, b: number): number[] => { const n = Math.max(2, Math.round((b - a) / 7.5)); return Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n); };
  for (let k = 0; k <= s.floors; k++) {
    const dark = rnd() < 0.2 && k > 1 && k < s.floors - 2, warm = k * FLOOR < s.wrap || rnd() < 0.25, power = (0.75 + rnd() * 0.5) * (dark ? 0 : 1);
    for (const x of across(x0, x1)) for (const z of across(z0, z1)) {
      const on = power > 0 && rnd() > 0.12;
      if (k === s.floors && !holds(s, x)) continue;
      if (on) out.push({ x, y: (k + 1) * FLOOR - 0.52, z, warm, power });
    }
  }
  // Over the top floor, and over the forms of the next, floodlights look down from poles.
  for (const [x, , z, high] of floods(s)) out.push({ x, y: high, z, warm: false, power: 2.4 });
  lampsKnown.set(s.seed, out);
  return out;
}

/** How much of the site's own light falls on each corner of a shape that is still, for what src/render/dressing.ts adds to the light in the air. */
export function siteLight(s: Site, { position, normal, mat }: Shape): Float32Array {
  const a = (s.turn * Math.PI) / 180, [cos, sin] = [Math.cos(a), Math.sin(a)], out = new Float32Array(mat.length * 3), floors: SiteLamp[][] = [];
  for (const l of siteLamps(s)) (floors[Math.floor(l.y / FLOOR)] ??= []).push(l);
  for (let i = 0; i < mat.length; i++) {
    const [wx, y, wz] = [position[i * 3] - s.x, position[i * 3 + 1], position[i * 3 + 2] - s.z], [mx, ny, mz] = [normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]];
    const [x, z, nx, nz] = [wx * cos - wz * sin, wx * sin + wz * cos, mx * cos - mz * sin, mx * sin + mz * cos];
    // A slab's lower side belongs to the floor below it, its upper side to the one above.
    const list = floors[Math.floor((y + ny * 0.3) / FLOOR)];
    if (!list) continue;
    let [r, g, b] = [0, 0, 0];
    for (const l of list) {
      const [dx, dy, dz] = [l.x - x, l.y - y, l.z - z], d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 260) continue;
      const d = Math.sqrt(d2) + 1e-3, face = (dx * nx + dy * ny + dz * nz) / d;
      // What comes straight, and what the slabs give back. Through cloth it comes from behind as well.
      const through = MAT_CLOTH === mat[i], k = l.power * (through ? 2.6 : 1) * ((Math.max(0, through ? Math.abs(face) : face) * 3.4) / (1.2 + d2) + 0.5 / (8 + d2));
      r += k * (l.warm ? 1.0 : 0.78); g += k * (l.warm ? 0.70 : 0.90); b += k * (l.warm ? 0.38 : 1.0);
    }
    out.set([r, g, b], i * 3);
  }
  return out;
}
const MAT_CLOTH = 3;

/** A flat piece that faces up or down, in squares small enough to carry light. */
function sheet(s: Shape, x0: number, z0: number, x1: number, z1: number, y: number, up: boolean, paint: Paint): void {
  if (x1 - x0 < 0.02 || z1 - z0 < 0.02) return;
  s.grid(Math.ceil((x1 - x0) / 2.6), Math.ceil((z1 - z0) / 2.6), (u, v) => [lerp(x0, x1, u), y, lerp(z0, z1, v)], paint, () => [(x0 + x1) / 2, y + (up ? -9 : 9), (z0 + z1) / 2]);
}
/** A lattice mast or arm along y: four legs, and braces from side to side. */
function lattice(s: Shape, y0: number, y1: number, half: number, step: number, leg: number, brace: number, paint: Paint, deep = half): void {
  const n = Math.max(1, Math.round((y1 - y0) / step));
  for (const x of [-half, half]) for (const z of [-deep, deep]) s.box(x - leg, y0, z - leg, x + leg, y1, z + leg, paint, 0);
  for (let i = 0; i < n; i++) {
    const [a, b] = [lerp(y0, y1, i / n), lerp(y0, y1, (i + 1) / n)], k = i % 2 ? 1 : -1;
    for (const q of [-1, 1]) {
      s.tube([[-half * k, a, q * deep], [half * k, b, q * deep]], brace, paint, 4);
      s.tube([[q * half, a, deep * k], [q * half, b, -deep * k]], brace, paint, 4);
      s.tube([[-half, a, q * deep], [half, a, q * deep]], brace, paint, 4);
      s.tube([[q * half, a, -deep], [q * half, a, deep]], brace, paint, 4);
    }
  }
}

/** What one sees from streets away: slabs, columns, the core, the cloth and the mast, some floors at a time, so that no frame has to wait for a whole tower. */
export function siteFrame(s: Site, from: number, to: number): Shape {
  const first = from === 0, last = to >= s.floors, foot = from * FLOOR, head = last ? 1e3 : to * FLOOR;
  const out = new Shape(`site ${s.seed} frame ${from}`), [x0, z0, x1, z1] = s.frame, [cx, cz] = s.core, { w: cw, d: cd } = CORE, [ha, hb, hc, hd] = [cx - cw, cz - cd, cx + cw, cz + cd - 1.4];
  const rnd = dice(s.seed * 5 + 1 + from), cloth = CLOTHS[s.seed % 4], { paint } = coatOf(s);
  out.put([s.x, 0, s.z], [0, s.turn, 0], 1, () => {
    for (let k = from + 1; k <= to; k++) {
      const y = k * FLOOR, tone: Paint = { mat: 'concrete', color: blend(0x85847e, 0x9a9890, rnd()) };
      for (const r of [[x0, hd, x1, z1], [x0, z0, x1, hb], [x0, hb, ha, hd], [hc, hb, x1, hd]] as const) { sheet(out, ...r, y, true, tone); sheet(out, ...r, y - 0.28, false, RAW); }
      for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.02], [x0, z1 - 0.02, x1, z1], [x0, z0, x0 + 0.02, z1], [x1 - 0.02, z0, x1, z1]] as const) out.box(a, y - 0.28, b, c, y, d, tone, 0);
    }
    if (first) sheet(out, x0 - 0.6, z0 - 0.6, x1 + 0.6, z1 + 0.6, 0.06, true, { mat: 'concrete', color: 0x6c6a64 });
    for (const [x, z] of s.columns) {
      const top = last ? s.floors + (holds(s, x) ? 1 : 0) : to;
      for (let k = from; k < top; k++) out.box(x - 0.31, k * FLOOR, z - 0.31, x + 0.31, (k + 1) * FLOOR - 0.28, z + 0.31, SMOOTH, 0);
    }
    // The core, poured floor by floor: one sees where each pour ended.
    for (let y = foot; y < Math.min(head, s.top + FLOOR + 1.9) - 0.01; y += FLOOR / 2) {
      const b = Math.min(y + FLOOR / 2 - 0.02, s.top + FLOOR + 1.9);
      out.box(ha - 0.26, y, hb - 0.26, ha, b, cz + cd, RAW, 0); out.box(hc, y, hb - 0.26, hc + 0.26, b, cz + cd, RAW, 0); out.box(ha, y, hb - 0.26, hc, b, hb, RAW, 0);
    }
    // Plywood for the next floor.
    const [fa, fb] = formsOf(s), y = s.top + FLOOR;
    if (last) for (const r of [[fa, hd, fb, z1], [fa, z0, fb, hb], ...(s.side > 0 ? [[fa, hb, ha - 0.26, hd]] : [[hc + 0.26, hb, fb, hd]])] as const) if (r[2] - r[0] > 0.3) { sheet(out, r[0], r[1], r[2], r[3], y, true, PLY); sheet(out, r[0], r[1], r[2], r[3], y - 0.3, false, PLY); out.box(r[0], y - 0.3, r[1], r[2], y - 0.01, r[3], TIMBER, 0); }
    // Cloth, a sheet for each bay of the scaffold, and each hangs a little in the wind.
    const o = 0.95, low = FLOOR - 0.2;
    for (const [ax, az, bx, bz] of [[x0 - o, z1 + o, x1 + o, z1 + o], [x1 + o, z1 + o, x1 + o, z0 - o], [x1 + o, z0 - o, x0 - o, z0 - o], [x0 - o, z0 - o, x0 - o, z1 + o]]) {
      const long = Math.hypot(bx - ax, bz - az), n = Math.round(long / 3.6), [ux, uz] = [(bx - ax) / long, (bz - az) / long], [nx, nz] = [-uz, ux], high = Math.round((s.wrap - low) / 5.4);
      for (let i = 0; i < n; i++) for (let j = 0; j < high; j++) {
        const mid = lerp(low, s.wrap, (j + 0.5) / high);
        if (mid < foot || mid >= head) continue;
        const [a, b, c, d] = [(i * long) / n + 0.03, ((i + 1) * long) / n - 0.03, lerp(low, s.wrap, j / high) + 0.03, lerp(low, s.wrap, (j + 1) / high) - 0.02], puff = 0.1 + rnd() * 0.16, shade = blend(cloth, 0x2c3236, rnd() * 0.22);
        out.grid(4, 4, (u, v) => {
          const t = lerp(a, b, u), k = puff * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) + 0.03 * Math.sin(u * 19 + j);
          return [ax + ux * t - nx * k, lerp(c, d, v), az + uz * t - nz * k];
        }, { mat: 'cloth', color: shade, sway: (u, v) => 0.05 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) }, () => [0, (c + d) / 2, 0]);
      }
    }
    const [mx, mz] = [-s.side * (s.w - 4.2), z1 + 2.3];
    out.put([mx, 0, mz], SAME, 1, () => {
      if (first) out.box(-1.9, 0, -1.9, 1.9, 0.5, 1.9, RAW, 0.03);
      lattice(out, Math.max(0.5, foot), Math.min(head, s.crane.y - 1.9), 0.88, 1.9, 0.07, 0.032, paint);
      if (!last) return;
      // The ring it turns on.
      out.lathe([[0, 0], [1.05, 0], [1.25, 0.35], [1.25, 0.95], [1.05, 1.1], [1.05, 1.9]].map(([r, h]): V2 => [r, s.crane.y - 1.9 + h]), DARK, { round: 20 });
    });
    // Arms that hold the mast to the frame every few floors.
    for (let k = 5; k < s.floors; k += 6) if (k > from && k <= to) for (const q of [-1, 1]) out.tube([[mx + q * 0.9, k * FLOOR - 0.14, mz - 0.9], [mx + q * 2.4, k * FLOOR - 0.14, z1]], 0.07, paint, 6);
  });
  return out;
}

/** The small things on some floors: lamps, mesh, props, rebar, cables, and what was left lying. `from` and `to` are floors. */
export function siteFloors(s: Site, from: number, to: number): Shape {
  const out = new Shape(`site ${s.seed} ${from}`), [x0, z0, x1, z1] = s.frame, rnd = dice(s.seed * 7 + from);
  const edge: (readonly [number, number, number, number])[] = [[x0, z1, x1, z1], [x1, z1, x1, z0], [x1, z0, x0, z0], [x0, z0, x0, z1]];
  const between = (x: number): number => x0 + 1.4 + x * (x1 - x0 - 2.8), deep = (z: number): number => z0 + 1.4 + z * (z1 - z0 - 2.8);
  const free = (x: number, z: number, r = 1): boolean => (Math.abs(x - s.core[0]) > CORE.w + 0.6 + r || Math.abs(z - s.core[1]) > CORE.d + 0.6 + r) && s.columns.every(([a, b]) => Math.abs(a - x) > 0.4 + r || Math.abs(b - z) > 0.4 + r);
  out.put([s.x, 0, s.z], [0, s.turn, 0], 1, () => {
    for (let k = from; k < to; k++) {
      const y = k * FLOOR;
      // Tubes in their cages, on a cable from one to the next.
      const own = siteLamps(s).filter((l) => Math.floor(l.y / FLOOR) === k);
      own.forEach((l, i) => {
        const long = 0.62;
        out.box(l.x - long, l.y + 0.03, l.z - 0.05, l.x + long, l.y + 0.08, l.z + 0.05, WHITE, 0.01);
        out.tube([[l.x - long + 0.04, l.y, l.z], [l.x + long - 0.04, l.y, l.z]], 0.02, glow(l.warm ? 0xffc98a : 0xe6f2ff), 6);
        for (const q of [-0.5, 0.5]) out.tube([[l.x + q, l.y + 0.08, l.z], [l.x + q, l.y + 0.24, l.z]], 0.006, DARK, 4);
        if (i) out.tube(hang([own[i - 1].x + long, own[i - 1].y + 0.06, own[i - 1].z], [l.x - long, l.y + 0.06, l.z], 0.28, 8), 0.011, RUBBER, 4);
      });
      if (k < s.floors) for (const [a, b, c, d, e, f] of stairsOf(s, k)) out.box(a, b, c, d, e, f, SMOOTH, 0.01);
      if (k > 0 && y > s.wrap - 1) for (const [ax, az, bx, bz] of edge) {
        // Mesh between posts, a board along its foot, and orange net on some of it.
        const long = Math.hypot(bx - ax, bz - az), n = Math.round(long / 2.4), at = (i: number): V2 => [lerp(ax, bx, i / n), lerp(az, bz, i / n)], [ix, iz] = [(-(bz - az) / long) * -0.05, ((bx - ax) / long) * -0.05];
        for (let i = 0; i <= n; i++) { const [x, z] = at(i); out.box(x + ix - 0.02, y, z + iz - 0.02, x + ix + 0.02, y + 1.14, z + iz + 0.02, YELLOW, 0); }
        for (const h of [0.38, 0.74, 1.1]) out.tube([[ax + ix, y + h, az + iz], [bx + ix, y + h, bz + iz]], h > 1 ? 0.02 : 0.011, YELLOW, 4);
        out.box(Math.min(ax, bx) + Math.min(ix, 0) - 0.012, y, Math.min(az, bz) + Math.min(iz, 0) - 0.012, Math.max(ax, bx) + Math.max(ix, 0) + 0.012, y + 0.16, Math.max(az, bz) + Math.max(iz, 0) + 0.012, TIMBER, 0);
        for (let i = 0; i < n; i++) if (rnd() < 0.24) { const [[a, b], [c, d]] = [at(i), at(i + 1)]; out.grid(3, 2, (u, v) => [lerp(a, c, u), y + 0.16 + v * 0.92, lerp(b, d, u)], { mat: 'cloth', color: 0x8f3a1c, sway: (u, v) => 0.03 * Math.sin(u * 3.1) * v }); }
      }
      // Under the youngest floors everything stands on props.
      if (k >= s.floors - 3 && k < s.floors + 1) {
        const all = k === s.floors, [fa, fb] = all ? formsOf(s) : [x0, x1], step = all ? 1.5 : 2.3, high = FLOOR - 0.3;
        for (let x = fa + 0.7; x < fb - 0.3; x += step) {
          for (let z = z0 + 0.7; z < z1 - 0.3; z += step) if (free(x, z, 0.1)) { out.tube([[x, y, z], [x, y + 1.7, z]], 0.034, BRIGHT, 5); out.tube([[x, y + 1.7, z], [x, y + high - 0.12, z]], 0.025, BRIGHT, 5); out.box(x - 0.08, y, z - 0.08, x + 0.08, y + 0.01, z + 0.08, DARK, 0); out.box(x - 0.05, y + 1.62, z - 0.05, x + 0.05, y + 1.72, z + 0.05, { mat: 'paint', color: 0xa8321e }, 0); }
          if (all) out.box(x - 0.05, y + high - 0.14, z0, x + 0.05, y + high, z1, TIMBER, 0);
        }
      }
      if (k === 0 || k > s.floors) continue;
      // Bars stacked, boards, buckets, a cable on its reel.
      for (let i = 0; i < 4; i++) {
        const [x, z, what, turn] = [between(rnd()), deep(rnd()), rnd(), Math.floor(rnd() * 4) * 90 + rnd() * 14];
        if (!free(x, z, 1.1) || (k === s.floors && !holds(s, x))) continue;
        out.put([x, y, z], [0, turn, 0], 1, () => {
          if (what < 0.3) { for (let j = 0; j < 9; j++) out.tube([[-1.6 + rnd() * 0.2, 0.09 + Math.floor(j / 5) * 0.035, (j % 5) * 0.045], [1.6 + rnd() * 0.3, 0.09 + Math.floor(j / 5) * 0.035, (j % 5) * 0.045]], 0.014, RUST, 5); for (const q of [-1, 1]) out.box(q - 0.05, 0, -0.1, q + 0.05, 0.075, 0.3, TIMBER, 0.005); }
          else if (what < 0.55) for (let j = 0; j < 6; j++) out.box(-0.9 + rnd() * 0.06, j * 0.022, -0.45 + rnd() * 0.05, 0.9 + rnd() * 0.06, j * 0.022 + 0.02, 0.45 + rnd() * 0.05, PLY, 0);
          else if (what < 0.75) for (const q of [0, 0.42]) { out.lathe([[0, 0], [0.13, 0], [0.16, 0.3], [0.15, 0.3], [0.125, 0.03], [0, 0.03]], { mat: 'rubber', color: q ? 0x8a8f92 : 0x1c1d1f }, { round: 14 }); out.put([0.42, 0, 0.1], SAME, 1, () => undefined); }
          else { out.put([0, 0.34, 0], [0, 0, 90], 1, () => { out.lathe([[0, -0.3], [0.34, -0.3], [0.34, -0.26], [0.16, -0.26], [0.16, 0.26], [0.34, 0.26], [0.34, 0.3], [0, 0.3]], PLY, { round: 22 }); out.lathe([[0.17, -0.25], [0.25, -0.24], [0.25, 0.24], [0.17, 0.25]], RUBBER, { round: 18 }); }); }
        });
      }
    }
    if (to > s.floors) for (const [x, y, z, high] of floods(s)) {
      const turn = (Math.atan2(-x, -z) * 180) / Math.PI;
      out.put([x, y, z], [0, turn, 0], 1, () => {
        out.box(-0.3, 0, -0.3, 0.3, 0.04, 0.3, DARK, 0.01); out.tube([[0, 0, 0], [0, high - y, 0]], 0.03, YELLOW, 6);
        for (const k of [-0.26, 0.26]) out.put([k, high - y, 0.05], [28, 0, 0], 1, () => { out.box(-0.2, -0.14, -0.06, 0.2, 0.14, 0.05, DARK, 0.02); out.box(-0.17, -0.11, 0.05, 0.17, 0.11, 0.056, glow(0xf2f8ff), 0); });
      });
    }
    // Bars that wait for the next pour.
    if (to > s.floors) for (const [x, z] of s.columns) {
      const y = holds(s, x) ? s.top + FLOOR : s.top;
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (a || b) out.tube([[x + a * 0.24, y - 0.05, z + b * 0.24], [x + a * 0.24 + (rnd() - 0.5) * 0.05, y + 0.95 + rnd() * 0.25, z + b * 0.24 + (rnd() - 0.5) * 0.05]], 0.013, RUST, 4);
      for (const h of [0.2, 0.5]) out.tube([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]): V3 => [x + a * 0.255, y + h, z + b * 0.255]), 0.007, RUST, 4);
    }
    if (to > s.floors) { out.box(s.core[0] - CORE.w - 0.3, s.top + FLOOR + 1.85, s.core[1] - CORE.d - 0.3, s.core[0] + CORE.w + 0.3, s.top + FLOOR + 1.95, s.core[1] - CORE.d, YELLOW, 0.01); for (let i = 0; i < 14; i++) out.tube([[lerp(s.core[0] - CORE.w, s.core[0] + CORE.w, i / 13), s.top + FLOOR + 1.8, s.core[1] - CORE.d - 0.13], [lerp(s.core[0] - CORE.w, s.core[0] + CORE.w, i / 13), s.top + FLOOR + 2.8, s.core[1] - CORE.d - 0.13]], 0.011, RUST, 4); }
  });
  return out;
}

/** Scaffold poles behind the cloth and a walk over its top. */
export function siteScaffold(s: Site): Shape {
  const out = new Shape(`scaffold ${s.seed}`), [x0, z0, x1, z1] = s.frame, o = 0.86;
  out.put([s.x, 0, s.z], [0, s.turn, 0], 1, () => {
    for (const [ax, az, bx, bz] of [[x0 - o, z1 + o, x1 + o, z1 + o], [x1 + o, z1 + o, x1 + o, z0 - o], [x1 + o, z0 - o, x0 - o, z0 - o], [x0 - o, z0 - o, x0 - o, z1 + o]]) {
      const long = Math.hypot(bx - ax, bz - az), n = Math.round(long / 1.8), [nx, nz] = [(bz - az) / long, -(bx - ax) / long];
      for (let i = 0; i <= n; i++) for (const k of [0, 0.66]) { const [x, z] = [lerp(ax, bx, i / n) + nx * k, lerp(az, bz, i / n) + nz * k]; out.tube([[x, k ? s.wrap - 4 : 0, z], [x, s.wrap + 1.1, z]], 0.024, BRIGHT, 5); }
      for (const h of [0.0, 0.5, 1.0]) out.tube([[ax, s.wrap + h, az], [bx, s.wrap + h, bz]], 0.022, BRIGHT, 5);
      for (const h of [0.4, 2.1]) out.tube([[ax, h, az], [bx, h, bz]], 0.022, BRIGHT, 5);
      const [lx, lz, hx, hz] = [Math.min(ax, bx) + Math.min(0, nx * 0.62), Math.min(az, bz) + Math.min(0, nz * 0.62), Math.max(ax, bx) + Math.max(0, nx * 0.62), Math.max(az, bz) + Math.max(0, nz * 0.62)];
      out.box(lx, s.wrap - 0.05, lz, hx, s.wrap, hz, STEEL, 0.005);
    }
  });
  return out;
}

const face = (s: Shape, outline: readonly V2[], deep: number, paint: Paint): void => s.plate(outline, deep, paint);
const round = (r: number, x = 0, y = 0, n = 18, tall = 1): V2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r * tall]);
/** A barrier whose feet are animals, as Japanese road works have them: frogs, rabbits, monkeys. */
function beast(s: Shape, kind: number): void {
  const [coat, pale] = [[0x3f9a4a, 0xbfd89a], [0xd8a0a8, 0xe8e2dc], [0x8a5a34, 0xd8b088]][kind];
  const fur: Paint = { mat: 'paint', color: coat }, light: Paint = { mat: 'paint', color: pale }, ink: Paint = { mat: 'paint', color: 0x141416 };
  s.box(-0.22, 0, -0.16, 0.22, 0.05, 0.16, RUBBER, 0.01);
  face(s, round(0.2, 0, 0.27, 20, 1.15), 0.07, fur);
  s.put([0, 0, 0.04], SAME, 1, () => face(s, round(0.125, 0, 0.25, 16, 1.2), 0.012, light));
  face(s, round(0.19, 0, 0.62, 20, 0.86), 0.08, fur);
  if (kind === 0) for (const k of [-1, 1]) { face(s, round(0.065, k * 0.11, 0.78, 14), 0.08, fur); s.put([0, 0, 0.045], SAME, 1, () => face(s, round(0.04, k * 0.11, 0.785, 12), 0.01, light)); }
  if (kind === 1) for (const k of [-1, 1]) { face(s, round(0.045, k * 0.085, 0.92, 14, 3.6), 0.07, fur); s.put([0, 0, 0.04], SAME, 1, () => face(s, round(0.02, k * 0.085, 0.92, 12, 5), 0.01, light)); }
  if (kind === 2) { for (const k of [-1, 1]) face(s, round(0.06, k * 0.2, 0.64, 14), 0.06, light); s.put([0, 0, 0.045], SAME, 1, () => face(s, round(0.13, 0, 0.59, 16, 0.85), 0.012, light)); }
  s.put([0, 0, 0.055], SAME, 1, () => {
    for (const k of [-1, 1]) face(s, round(0.02, k * (kind === 0 ? 0.11 : 0.06), kind === 0 ? 0.79 : 0.65, 10, 1.3), 0.012, ink);
    face(s, [...Array.from({ length: 9 }, (_, i): V2 => { const q = Math.PI + (i / 8) * Math.PI; return [Math.cos(q) * 0.085, 0.58 + Math.sin(q) * 0.045]; }), ...Array.from({ length: 9 }, (_, i): V2 => { const q = TAU - (i / 8) * Math.PI; return [Math.cos(q) * 0.07, 0.583 + Math.sin(q) * 0.028]; })], 0.012, ink);
  });
}

/** The fence around a site, its gate, and animals along the sidewalk. */
export function siteFence(s: Site): Shape {
  const out = new Shape(`fence ${s.seed}`), { w, d, side } = s, rnd = dice(s.seed * 3 + 11);
  out.put([s.x, 0, s.z], [0, s.turn, 0], 1, () => {
    for (const [a, b] of fenceOf(s)) {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 1), turn = a[0] === b[0] ? 90 : 0;
      for (let i = 0; i < n; i++) out.put([lerp(a[0], b[0], (i + 0.5) / n), 0, lerp(a[1], b[1], (i + 0.5) / n)], [0, turn, 0], 1, () => {
        // White sheets of folded steel, each a little different from years of use.
        const wide = long / n, tone: Paint = { mat: 'sheet', color: blend(0xb9bab4, 0x8f918c, rnd() * 0.6) };
        out.box(-wide / 2 + 0.004, 0.06, -0.02, wide / 2 - 0.004, 2.88, 0.02, tone, 0);
        out.box(-wide / 2 + 0.004, 2.5, -0.024, wide / 2 - 0.004, 2.62, 0.024, { mat: 'paint', color: 0x2c6a8a }, 0);
        if (i % 2) out.tube([[0, 0.05, -0.05], [0, 2.9, -0.05]], 0.024, BRIGHT, 6);
      });
    }
    // The gate, folded back.
    const gate = side * (w - 7.6);
    for (let i = 0; i < 9; i++) out.put([gate - side * (0.1 + i * 0.05), 0, d - 0.35 - (i % 2) * 0.06], [0, (i % 2 ? 1 : -1) * 72, 0], 1, () => { for (const x of [-0.3, 0.3]) out.tube([[x, 0.06, 0], [x, 2.2, 0]], 0.016, { mat: 'paint', color: 0xa8321e }, 5); out.tube([[-0.3, 0.2, 0], [0.3, 2.1, 0]], 0.011, { mat: 'paint', color: 0xa8321e }, 4); out.tube([[-0.3, 2.1, 0], [0.3, 0.2, 0]], 0.011, { mat: 'paint', color: 0xa8321e }, 4); });
    // Animals along the sidewalk, two to a pipe.
    const kind = Math.floor(rnd() * 3);
    for (let i = 0; i < 4; i++) {
      const x = -side * (w - 1.4) + side * i * 2.5;
      if ((x - gate) * side > -1.2) break;
      out.put([x, 0, d + 0.45], SAME, 1, () => beast(out, (kind + (i % 2 ? 1 : 0)) % 3));
      if (((x + side * 2.5) - gate) * side < -1.2 && i < 3) for (const h of [0.34, 0.6]) out.tube([[x, h, d + 0.4], [x + side * 2.5, h, d + 0.4]], 0.024, i % 2 ? { mat: 'paint', color: 0xc8a020 } : WHITE, 8);
    }
  });
  return out;
}
/** The yard: two offices on top of each other, steel that waits, and a lamp like a small moon. */
export function siteYard(s: Site): Shape {
  const out = new Shape(`yard ${s.seed}`), { w, d, side } = s, z1 = s.frame[3], { strip } = coatOf(s);
  out.put([s.x, 0, s.z], [0, s.turn, 0], 1, () => {
    // Steel plates where trucks drive in.
    for (let i = 0; i < 2; i++) out.box(side * (w - 4.6) - 2.9, 0.02, d - 2.6 - i * 2.3, side * (w - 4.6) + 2.9, 0.05, d - 0.4 - i * 2.3, { mat: 'rust', color: 0x54483e }, 0.01);
    // Two offices, one on the other, with a stair outside.
    const [ox, oz] = officeOf(s);
    out.put([ox, 0, oz], [0, 180, 0], 1, () => {
      for (const h of [0, 2.62]) {
        out.box(-3, h + 0.08, -1.2, 3, h + 2.56, 1.2, { mat: 'sheet', color: h ? 0xb4b8b6 : 0xa6aaa8 }, 0.02);
        for (const x of [-3, 2.88]) for (const z of [-1.22, 1.1]) out.box(x, h, z, x + 0.12, h + 2.62, z + 0.12, { mat: 'paint', color: 0x33566a }, 0.01);
        for (const y of [h, h + 2.5]) for (const z of [-1.22, 1.14]) out.box(-3, y, z, 3, y + 0.12, z + 0.08, { mat: 'paint', color: 0x33566a }, 0.01);
        // A lit window with blinds, and a door.
        out.box(-2.4, h + 0.95, 1.2, -0.3, h + 2.0, 1.215, glow(h ? 0x6a4a22 : 0x5a5448), 0.002);
        for (let i = 0; i < 12; i++) out.box(-2.4, h + 0.98 + i * 0.086, 1.216, -0.3, h + 1.0 + i * 0.086, 1.226, WHITE, 0);
        for (const r of [[-2.48, 0.9, -0.22, 0.96], [-2.48, 1.99, -0.22, 2.06], [-2.48, 0.9, -2.4, 2.06], [-0.3, 0.9, -0.22, 2.06], [-1.38, 0.9, -1.32, 2.06]]) out.box(r[0], h + r[1], 1.2, r[2], h + r[3], 1.25, BRIGHT, 0.005);
        out.box(1.0, h + 0.1, 1.2, 1.9, h + 2.12, 1.24, { mat: 'paint', color: 0x4a5a60 }, 0.01); out.box(1.72, h + 1.05, 1.24, 1.82, h + 1.09, 1.29, BRIGHT, 0.005);
        out.box(1.2, h + 2.2, 1.2, 1.7, h + 2.28, 1.34, glow(0xffe2b0), 0.01);
      }
      out.box(0.6, 2.6, 1.2, 3.0, 2.66, 2.1, STEEL, 0.01);
      for (let i = 0; i < 11; i++) out.box(0.6 - (i + 1) * 0.28, 2.4 - i * 0.235, 1.3, 0.6 - i * 0.28, 2.43 - i * 0.235, 2.05, STEEL, 0.005);
      for (const z of [1.3, 2.05]) out.tube([[0.6, 3.5, z], [-2.5, 0.9, z]], 0.018, YELLOW, 6);
      for (const [a, b] of [[[0.6, 3.6, 2.1], [3, 3.6, 2.1]], [[3, 3.6, 1.2], [3, 3.6, 2.1]]] as [V3, V3][]) out.tube([a, b], 0.018, YELLOW, 6);
      for (const x of [0.6, 1.8, 3]) out.tube([[x, 0, 2.1], [x, 3.6, 2.1]], 0.024, YELLOW, 6);
    });
    // Beams on timbers, behind the offices, and bundles of bars along the frame.
    out.put([ox, 0, z1 + 2.1], SAME, 1, () => {
      for (const x of [-2, 0, 2]) out.box(x - 0.08, 0, -0.7, x + 0.08, 0.14, 0.7, TIMBER, 0.01);
      for (let i = 0; i < 5; i++) { const [y, z] = [0.14 + Math.floor(i / 3) * 0.32, -0.55 + (i % 3) * 0.42 + Math.floor(i / 3) * 0.2]; for (const [a, b, c, e] of [[0, 0, 0.3, 0.02], [0, 0.28, 0.3, 0.3], [0.14, 0.02, 0.16, 0.28]]) out.box(-2.7 + (i % 2) * 0.2, y + b, z + a - 0.15, 2.7, y + e, z + c - 0.15, RUST, 0); }
    });
    // Light that floats over the yard like a small moon, on a mast with three legs.
    const [bx, bz] = [side * (w - 8.3), z1 + 1.6];
    out.put([bx, 0, bz], SAME, 1, () => {
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; out.tube([[Math.cos(a) * 0.8, 0.03, Math.sin(a) * 0.8], [0, 0.9, 0]], 0.02, DARK, 6); }
      out.tube([[0, 0.3, 0], [0, 4.3, 0]], (t) => 0.035 - t * 0.012, BRIGHT, 8);
      out.lathe(Array.from({ length: 11 }, (_, i): V2 => { const a = (i / 10) * Math.PI; return [Math.sin(a) * 0.62, 4.75 - Math.cos(a) * 0.46]; }), glow(0xfff2dc), { round: 24 });
      out.box(-0.35, 0.09, 0.25, 0.35, 0.52, 0.72, { mat: 'paint', color: 0x8a5a1a }, 0.03);
      for (const z of [0.3, 0.67]) out.box(-0.38, 0.02, z - 0.04, 0.38, 0.09, z + 0.04, DARK, 0.01);
      for (let i = 0; i < 6; i++) out.box(-0.26, 0.17 + i * 0.045, 0.715, 0.05, 0.19 + i * 0.045, 0.728, DARK, 0);
      out.box(0.1, 0.2, 0.715, 0.29, 0.42, 0.73, DARK, 0.005); out.box(0.13, 0.35, 0.728, 0.17, 0.39, 0.735, glow(0x38ff7a), 0);
      out.tube(curve([[-0.25, 0.52, 0.5], [-0.25, 0.64, 0.5], [0.25, 0.64, 0.5], [0.25, 0.52, 0.5]], 5), 0.014, DARK, 6);
      out.tube(curve([[0.1, 0.3, 0.3], [0.2, 0.05, 0.1], [0.03, 0.4, 0]], 6), 0.012, RUBBER, 5);
    });
    // Where the load comes down.
    const pad = [side * (w - 4.4), z1 + 4.9] as const;
    for (const [a, b, c, e] of [[-2.7, -1.6, 2.7, -1.5], [-2.7, 1.5, 2.7, 1.6], [-2.7, -1.6, -2.6, 1.6], [2.6, -1.6, 2.7, 1.6]]) out.box(pad[0] + a, 0.05, pad[1] + b, pad[0] + c, 0.056, pad[1] + e, glow(strip), 0);
  });
  return out;
}
/** Where the offices stand, as the yard has room. */
export const officeOf = ({ w, d, side }: Site): V2 => [-side * (w - 9.4), d - 1.75];
export const moonOf = ({ w, side, frame }: Site): V3 => [side * (w - 8.3), 4.75, frame[3] + 1.6];

// --- What moves, in its own space ---

/** All that turns, x along the arm and y = 0 at its underside: the arm, its counterweight, the peak with its stays, and the cabin. */
export function craneArm(s: Site): Shape {
  const out = new Shape(`arm ${s.seed}`), { long } = s.crane, { paint, strip } = coatOf(s), { high, half, back } = BOOM;
  // The lattice of a mast, laid down.
  out.put([0, high / 2, 0], [0, 0, -90], 1, () => lattice(out, 1.3, long, high / 2, 1.5, 0.05, 0.024, paint, half));
  out.put([0, high / 2, 0], [0, 0, 90], 1, () => lattice(out, 1.3, back, high / 2, 1.6, 0.05, 0.024, paint, half));
  out.box(-1.35, 0, -0.75, 1.35, high, 0.75, paint, 0.03);
  // One walks along its top.
  for (const [a, b] of [[1.35, long], [-back, -1.35]]) { out.box(a, high + 0.03, -0.3, b, high + 0.055, 0.3, STEEL, 0); }
  for (const k of [-1, 1]) out.box(1.9, -0.07, k * half - 0.02, long - 0.1, -0.045, k * half + 0.02, glow(blend(strip, 0, 0.4)), 0);
  out.box(long - 0.06, -0.1, -half - 0.05, long + 0.06, high + 0.1, half + 0.05, YELLOW, 0.01);
  // Weights of concrete at the back, and the winch.
  for (let i = 0; i < 4; i++) out.box(-back + 0.1 + i * 0.62, -1.7, -0.95, -back + 0.66 + i * 0.62, high - 0.25, 0.95, { mat: 'concrete', color: i % 2 ? 0x8a8880 : 0x7c7a72 }, 0.03);
  out.put([-4.4, high + 0.5, 0], [90, 0, 0], 1, () => { out.lathe([[0, -0.6], [0.52, -0.6], [0.52, -0.54], [0.36, -0.54], [0.36, 0.54], [0.52, 0.54], [0.52, 0.6], [0, 0.6]], DARK, { round: 22 }); out.lathe([[0.37, -0.53], [0.43, -0.5], [0.43, 0.5], [0.37, 0.53]], BRIGHT, { round: 22 }); });
  out.box(-5.6, high + 0.05, -0.5, -5.0, high + 0.9, 0.5, { mat: 'machine', color: 0x3c4a50 }, 0.03);
  // The peak and its stays.
  const top = high + 6.2;
  for (const z of [-0.5, 0.5]) for (const x of [-0.9, 0.9]) out.tube([[x, high, z], [0, top, z * 0.3]], 0.07, paint, 6);
  for (let i = 1; i < 5; i++) { const t = i / 5, y = lerp(high, top, t), r = lerp(0.9, 0, t); for (const z of [-0.5, 0.5]) out.tube([[-r, y, z * lerp(1, 0.3, t)], [r, y, z * lerp(1, 0.3, t)]], 0.03, paint, 4); }
  out.ball([0, top, 0], 0.16, DARK, 10);
  for (const z of [-0.14, 0.14]) { for (const k of [0.42, 0.86]) out.tube([[0, top, z], [long * k, high + 0.04, z * 2.6]], 0.022, DARK, 5); out.tube([[0, top, z], [-back + 1.2, high + 0.04, z * 2.6]], 0.026, DARK, 5); }
  // The cabin: a floor, a back, posts and a roof. It has no glass left, since somebody likes to smoke.
  const { u, v, down, long: cl, half: ch, high: cy } = CAB, white: Paint = { mat: 'paint', color: 0xbdbdb5 };
  out.put([u, -down, v], SAME, 1, () => {
    out.box(-cl, -0.1, -ch, cl, 0, ch, DARK, 0.02); out.box(-cl, cy - 0.08, -ch, cl, cy + 0.04, ch, white, 0.03);
    out.box(-cl, 0, -ch, -cl + 0.07, cy, ch, white, 0.02); out.box(-cl, 0, ch - 0.06, cl - 0.3, 0.78, ch, white, 0.02); out.box(-cl, 0, -ch, cl - 0.3, 0.78, -ch + 0.06, white, 0.02); out.box(cl - 0.06, 0, -ch, cl, 0.3, ch, white, 0.02);
    for (const z of [-ch + 0.03, ch - 0.03]) out.tube([[cl - 0.03, 0.28, z], [cl - 0.03, cy - 0.06, z]], 0.028, DARK, 6);
    out.tube([[cl - 0.03, 1.02, -ch], [cl - 0.03, 1.02, ch]], 0.018, DARK, 6);
    // A seat, two levers, a screen, a lamp, a little flag and a thermos.
    out.box(-0.5, 0.02, -0.28, 0.1, 0.46, 0.28, { mat: 'rubber', color: 0x1c1d20 }, 0.06); out.box(-0.58, 0.4, -0.27, -0.44, 1.25, 0.27, { mat: 'cloth', color: 0x2a3a48 }, 0.05);
    for (const z of [-0.4, 0.4]) { out.box(-0.3, 0.3, z - 0.09, 0.28, 0.62, z + 0.09, DARK, 0.02); out.tube([[0.18, 0.62, z], [0.2, 0.8, z]], 0.012, BRIGHT, 6); out.ball([0.2, 0.83, z], 0.03, RUBBER, 8); }
    out.put([0.72, 1.12, 0.36], [0, -70, 0], 1, () => { out.box(-0.17, -0.11, -0.015, 0.17, 0.11, 0.01, DARK, 0.01); out.box(-0.155, -0.095, 0.01, 0.155, 0.095, 0.012, glow(0x2a6a5a), 0); });
    out.box(-0.3, cy - 0.12, -0.1, 0.3, cy - 0.085, 0.1, glow(0xffdfb0), 0.01);
    out.lathe([[0, 0.78], [0.045, 0.78], [0.045, 1.0], [0.03, 1.02], [0.03, 1.07], [0, 1.07]].map(([r, h]): V2 => [r, h - 0.02]), { mat: 'metal', color: 0x3a7a6a }, { round: 12 });
  });
  for (const x of [u - 0.6, u + 0.6]) out.tube([[x, 0.1, half], [x, -0.14, v]], 0.05, paint, 6);
  return out;
}

/** The cat that runs under the arm, and the hook under it with its block. Both hang at their own places. */
export function craneCat(): Shape {
  const out = new Shape('cat');
  out.box(-0.7, -0.34, -0.5, 0.7, -0.1, 0.5, DARK, 0.03);
  for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) out.put([x, -0.06, z], [90, 0, 0], 1, () => out.lathe([[0, -0.05], [0.13, -0.05], [0.13, 0.05], [0, 0.05]], BRIGHT, { round: 14 }));
  return out;
}
/** y = 0 is the floor of the load. Slings go from its corners to the hook. */
export function craneLoad(s: Site): Shape {
  const out = new Shape(`load ${s.seed}`), { w, d, rail, sling } = LOAD, flip = s.turn === 90 || s.turn === 180 ? -1 : 1, { strip } = coatOf(s), g = CARGO[s.seed];
  // As the boxes lie in the rules: a quarter turn puts x along z.
  out.put(SAME, [0, s.turn % 180 ? -90 * flip : flip < 0 ? 180 : 0, 0], 1, () => {
    for (let i = 0; i < 12; i++) { const x = lerp(-w, w, i / 12); out.box(x + 0.012, -0.05, -d + 0.05, x + (2 * w) / 12 - 0.012, 0, d - 0.05, { mat: 'wood', color: blend(0x6a5236, 0x8a7048, out.rng.next()) }, 0.006); }
    for (const z of [-d, d - 0.1]) out.box(-w, -0.2, z, w, 0, z + 0.1, YELLOW, 0.01);
    for (const x of [-w, w - 0.1]) out.box(x, -0.2, -d, x + 0.1, -0.02, d, YELLOW, 0.01);
    for (const x of [-1.2, 0, 1.2]) out.box(x - 0.05, -0.18, -d, x + 0.05, -0.05, d, DARK, 0);
    for (const z of [-d + 0.03, d - 0.03]) {
      for (let i = 0; i <= 4; i++) out.tube([[lerp(-w + 0.05, w - 0.05, i / 4), 0, z], [lerp(-w + 0.05, w - 0.05, i / 4), rail, z]], 0.024, YELLOW, 6);
      for (const h of [0.52, rail]) out.tube([[-w + 0.05, h, z], [w - 0.05, h, z]], 0.02, YELLOW, 6);
      out.box(-w, 0, z - 0.012, w, 0.13, z + 0.012, YELLOW, 0);
      out.box(-w + 0.1, -0.14, z > 0 ? d : -d - 0.012, w - 0.1, -0.1, z > 0 ? d + 0.012 : -d, glow(strip), 0);
    }
    // Two posts at each end carry a beam, so that nobody gets a sling in the face.
    for (const x of [-w + 0.05, w - 0.05]) for (const z of [-d + 0.05, d - 0.05]) { out.tube([[x, 0, z], [x, 2.5, z]], 0.03, YELLOW, 6); out.tube([[x, 2.5, z], [0, sling - 0.35, 0]], 0.012, DARK, 4); }
    for (const z of [-d + 0.05, d - 0.05]) out.tube([[-w + 0.05, 2.5, z], [w - 0.05, 2.5, z]], 0.026, YELLOW, 6);
    for (const x of [-w + 0.05, w - 0.05]) out.tube([[x, 2.5, -d + 0.05], [x, 2.5, d - 0.05]], 0.026, YELLOW, 6);
    for (const x of [-0.4, 1.3]) out.box(x - 0.3, 2.42, -0.05, x + 0.3, 2.47, 0.05, glow(0xffdcae), 0.01);
    // What it brings, tied down.
    const over = g.board ? g.h + 0.03 : 0.7;
    for (const u of g.board ? [-0.55, -0.05] : [-0.35, 0.35]) out.tube([[CARGO_AT + u * g.w, 0, -d + 0.1], [CARGO_AT + u * g.w, over, -g.d - 0.03], [CARGO_AT + u * g.w, over, g.d + 0.03], [CARGO_AT + u * g.w, 0, d - 0.1]], 0.014, { mat: 'paint', color: 0xb8481c }, 4);
    if (g.board) {
      const u = CARGO_AT - g.w - 0.03, h = g.h + 0.06, arrow: Paint = { mat: 'paint', color: 0x1c1c1e };
      out.box(u - 0.02, 0, -g.d - 0.04, u, h, g.d + 0.04, PLY, 0);
      for (const z of [-g.d, 0, g.d]) out.box(u - 0.07, 0, z - 0.04, u - 0.02, h, z + 0.04, TIMBER, 0.004);
      for (const y of [0.08, h * 0.5, h - 0.08]) out.box(u - 0.09, y - 0.05, -g.d - 0.04, u - 0.07, y + 0.05, g.d + 0.04, TIMBER, 0.004);
      // This side up.
      for (const z of [-g.d * 0.5 - 0.07, -g.d * 0.5 + 0.07]) out.put([u - 0.023, h * 0.72, z], [0, -90, 0], 1, () => out.plate([[-0.016, -0.09], [0.016, -0.09], [0.016, 0.02], [0.05, 0.02], [0, 0.09], [-0.05, 0.02], [-0.016, 0.02]], 0.004, arrow));
    }
    out.put([CARGO_AT + (g.off ?? 0), 0, 0], [0, 90, 0], g.size ?? 1, () => out.thing(g.file));
  });
  // The hook and its block, with the stripes that one sees from the ground.
  out.put([0, sling, 0], SAME, 1, () => {
    out.tube(curve([[0, 0.05, 0], [0, -0.12, 0], [0.12, -0.22, 0], [0.13, -0.36, 0], [0, -0.43, 0], [-0.12, -0.34, 0]], 5), 0.035, DARK, 8);
    for (const z of [-0.13, 0.13]) { out.box(-0.34, 0.05, z - 0.03, 0.34, 0.75, z + 0.03, YELLOW, 0.05); for (const x of [-0.18, 0.1]) out.box(x, 0.06, z > 0 ? z + 0.03 : z - 0.034, x + 0.12, 0.74, z > 0 ? z + 0.034 : z - 0.03, DARK, 0); }
    out.put([0, 0.48, 0], [90, 0, 0], 1, () => out.lathe([[0, -0.09], [0.27, -0.09], [0.23, 0], [0.27, 0.09], [0, 0.09]], BRIGHT, { round: 20 }));
  });
  return out;
}
/** How high over the floor of the load its ropes begin. */
export const ROPES = LOAD.sling + 0.5;
