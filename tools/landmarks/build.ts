/**
 * Builds the landmarks: their shape, the light on it, and one file for each that the viewer opens.
 *
 *   node tools/landmarks/build.ts halo crown ...      some of them, or all without a name
 *   node tools/landmarks/build.ts halo --quick        a fifth of the rays, to look at shapes
 *   node tools/landmarks/build.ts streets             the ground and lamps of the city around them
 *
 * Needs g++. Files go to art/landmarks.
 */
import { execFileSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync, writeSync, existsSync, statSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Color, Matrix4, Vector3 } from 'three';
import { CROSSING } from '../../src/content/district-city.ts';
import { EMBERS } from '../../src/content/flat.ts';
import { mile, mileSigns } from '../../src/content/mile/index.ts';
import { neighbors, taken } from '../../src/landmarks/around.ts';
import { DRAFTS } from '../../src/landmarks/drafts.ts';
import { outer, outside } from '../../src/landmarks/outer.ts';
import type { Landmark } from '../../src/landmarks/catalog.ts';
import { BUILT } from '../../src/landmarks/landmarks.ts';
import { packed, sealed, type List } from '../../src/landmarks/pack.ts';
import { shared } from '../../src/landmarks/thin.ts';
import type { About, Volume } from '../../src/landmarks/file.ts';
import { KIND, Mason, type Shape } from './mason.ts';
import { streets } from './streets.ts';

/** Towers with a room so small that a blotch on its wall shows get more rays. */
const RAYS: Record<string, number> = { rooms: 130, flat: 150, elsewhere: 150 };
const quick = process.argv.includes('--quick');
const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
mkdirSync('out/landmarks', { recursive: true });
const BAKE = 'out/landmarks/bake';
if (!existsSync(BAKE) || statSync(BAKE).mtimeMs < statSync('tools/landmarks/bake.cpp').mtimeMs) execFileSync('g++', ['-O3', '-march=native', '-ffast-math', '-pthread', '-o', BAKE, 'tools/landmarks/bake.cpp'], { stdio: 'inherit' });

/** Triangles for the bake: nine corners, three of paint, three of light. */
class Scene {
  private list = new Float32Array(15 << 20);
  many = 0;
  add(a: ArrayLike<number>, paint: readonly number[], glow: readonly number[]): void {
    if ((this.many + 1) * 15 > this.list.length) {
      const more = new Float32Array(this.list.length * 2);
      more.set(this.list);
      this.list = more;
    }
    this.list.set(a, this.many * 15);
    this.list.set(paint, this.many * 15 + 9);
    this.list.set(glow, this.many * 15 + 12);
    this.many++;
  }
  quad(q: readonly number[], paint: readonly number[], glow: readonly number[] = [0, 0, 0]): void {
    const p = (i: number): number[] => q.slice(i * 3, i * 3 + 3);
    this.add([...p(0), ...p(1), ...p(2)], paint, glow);
    this.add([...p(0), ...p(2), ...p(3)], paint, glow);
  }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, paint: readonly number[], glow: readonly number[] = [0, 0, 0]): void {
    this.quad([x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1], paint, glow);
    this.quad([x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0], paint, glow);
    this.quad([x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1], paint, glow);
    this.quad([x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0], paint, glow);
    this.quad([x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0], paint);
    this.quad([x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1], paint);
  }
  shape(s: Shape, at?: Matrix4, tint?: number): void {
    const own = tint === undefined ? null : new Color(tint);
    const v = new Vector3();
    const nine = new Float32Array(9);
    const flips = at ? at.determinant() < 0 : false;
    for (let t = 0; t < s.index.length; t += 3) {
      const ids = flips ? [s.index[t], s.index[t + 2], s.index[t + 1]] : [s.index[t], s.index[t + 1], s.index[t + 2]];
      ids.forEach((i, k) => {
        v.set(s.position[i * 3], s.position[i * 3 + 1], s.position[i * 3 + 2]);
        if (at) v.applyMatrix4(at);
        nine.set([v.x, v.y, v.z], k * 3);
      });
      const i = ids[0];
      const rgb = [0, 1, 2].map((k) => (s.tint[i * 4 + k] / 255) ** 2.2);
      if (own && rgb.every((c) => c > 0.999)) [rgb[0], rgb[1], rgb[2]] = [own.r, own.g, own.b];
      const glow = (s.pen[i * 4 + 2] / 255) ** 2 * 40 * s.power[i] * (s.kind[i] === KIND.stutter ? 0.7 : s.kind[i] === KIND.blink ? 0 : 1);
      const metal = s.tint[i * 4 + 3] / 255;
      this.add(nine, glow > 0 ? [0.1, 0.1, 0.1] : rgb.map((c) => Math.min(0.85, c * (1 - 0.35 * metal) * (1 - 0.3 * s.pen[i * 4 + 3] / 255))), rgb.map((c) => c * glow));
    }
  }
  write(fd: number): void {
    writeSync(fd, new Uint8Array(this.list.buffer, 0, this.many * 60));
  }
}

/** What shines on the crossing and falls into the flat on its corner: signs, screens and lamps, and the walls that they light. */
function crossing(scene: Scene, l: Landmark): void {
  const [cx, cz] = l.at;
  for (const { at: [x, y, z], size: [w, h], way, color, power, both } of CROSSING.shines) {
    if (Math.hypot(x - cx, y - 20, z - cz) > 75) continue;
    const c = new Color(color).multiplyScalar(power * 1.8), a = way === 'down' ? 0 : (way * Math.PI) / 180;
    if (way === 'down') { scene.quad([x - cx - w / 2, y, z - cz - h / 2, x - cx + w / 2, y, z - cz - h / 2, x - cx + w / 2, y, z - cz + h / 2, x - cx - w / 2, y, z - cz + h / 2], [0.05, 0.05, 0.05], [c.r, c.g, c.b]); continue; }
    for (const side of both ? [1, -1] : [1]) {
      const [ux, uz, o] = [(Math.cos(a) * w * side) / 2, (-Math.sin(a) * w * side) / 2, 0.1 * side], [px, pz] = [x - cx + Math.sin(a) * o, z - cz + Math.cos(a) * o];
      scene.quad([px - ux, y - h / 2, pz - uz, px + ux, y - h / 2, pz + uz, px + ux, y + h / 2, pz + uz, px - ux, y + h / 2, pz - uz], [0.05, 0.05, 0.05], [c.r, c.g, c.b]);
    }
  }
  // What hangs in the air where it went off. The game draws it.
  for (const { at: [x, y, z], r, color, glow } of EMBERS) {
    const c = new Color(color).multiplyScalar(glow);
    scene.box(x - cx - r, y - r, z - cz - r, x - cx + r, y + r, z - cz + r, [0.05, 0.05, 0.05], [c.r, c.g, c.b]);
  }
  // Its own house around it, the arcade before it, and the blocks across the avenue and the street, with some windows lit.
  const house = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, glow = [0.045, 0.036, 0.028]): void => scene.box(x0 - cx, y0, z0 - cz, x1 - cx, y1, z1 - cz, [0.2, 0.19, 0.18], glow);
  house(12.7, 0, -49.8, 28.8, 18.5, -29.2); house(12.7, 22.85, -49.8, 28.8, 100, -29.2); house(12.5, 0, -26, 29, 9, -10.5, [0.12, 0.08, 0.06]);
  house(-46, 0, -34, -12.5, 10.8, -10.5, [0.12, 0.1, 0.09]); house(-46, 0, -50, -12.5, 14, -34); house(-46, 10.8, -34, -30, 60, -10.5); house(-46, 0, 10.5, -12.5, 40, 50); house(12.5, 0, 10.5, 62, 30, 50); house(32, 0, -50, 46, 8.1, -29);
  scene.quad([-400, -0.14, 400, 400, -0.14, 400, 400, -0.14, -400, -400, -0.14, -400], [0.05, 0.05, 0.052], [0.05, 0.045, 0.05]);
}

/** The city around a block, as boxes with lit windows, shops, signs and street lamps. */
function around(scene: Scene, l: Landmark): void {
  const far = outside(l) ? outer(l) : null, plans = far?.plans ?? [mile()], mine = far?.own ?? taken;
  const [cx, cz] = l.at;
  const near = (x0: number, z0: number, x1: number, z1: number, d: number): boolean => x1 - cx > -l.half[0] - d && x0 - cx < l.half[0] + d && z1 - cz > -l.half[1] - d && z0 - cz < l.half[1] + d;
  for (const h of far?.houses ?? neighbors()) {
    if (!near(h.x0, h.z0, h.x1, h.z1, 130)) continue;
    const grey = 0.1 + 0.1 * ((h.seed * 0.618) % 1);
    const b = [h.x0 - cx, h.z0 - cz, h.x1 - cx, h.z1 - cz];
    const warm = [0.045, 0.034, 0.022];
    scene.box(b[0], 4, b[1], b[2], h.top, b[3], [grey, grey, grey * 0.95], warm);
    // Shops shine on the street.
    const shop = 0.3 + 0.5 * ((h.seed * 0.37) % 1);
    scene.box(b[0], 0, b[1], b[2], 4, b[3], [0.15, 0.14, 0.13], [shop, shop * 0.78, shop * 0.55]);
    if (h.tower) { const t = h.tower; scene.box(t.x - t.w / 2 - cx, h.top, t.z - t.d / 2 - cz, t.x + t.w / 2 - cx, (t.y ?? 0) + t.h, t.z + t.d / 2 - cz, [0.08, 0.085, 0.09], [0.032, 0.033, 0.032]); }
  }
  const low = far?.sea.length ? -1.6 : -0.14;
  scene.quad([-400, low, 400, 400, low, 400, 400, low, -400, -400, low, -400], [0.045, 0.045, 0.047]);
  for (const m of plans) for (const g of m.ground) if (g.skin === 'paving' && near(g.x0, g.z0, g.x1, g.z1, 60) && !(Math.abs((g.x0 + g.x1) / 2 - cx) < 3 && Math.abs((g.z0 + g.z1) / 2 - cz) < 3)) scene.quad([g.x0 - cx, -0.02, g.z1 - cz, g.x1 - cx, -0.02, g.z1 - cz, g.x1 - cx, -0.02, g.z0 - cz, g.x0 - cx, -0.02, g.z0 - cz], [0.12, 0.118, 0.112]);
  for (const m of plans) for (const k of m.lamps) if (near(k.x, k.z, k.x, k.z, 60) && !(far && mine(k.x, k.z))) {
    const a = (k.turn * Math.PI) / 180;
    const [x, z] = [k.x - cx + Math.sin(a) * 1.99, k.z - cz + Math.cos(a) * 1.99];
    const c = new Color(k.color).multiplyScalar(320);
    scene.quad([x - 0.36, 6.87, z - 0.18, x + 0.36, 6.87, z - 0.18, x + 0.36, 6.87, z + 0.18, x - 0.36, 6.87, z + 0.18], [0.1, 0.1, 0.1], [c.r, c.g, c.b]);
  }
  for (const m of plans) for (const s of mileSigns(m)) {
    const [x, y, z] = s.at;
    if (!near(x, z, x, z, 80) || mine(x, z)) continue;
    const a = (s.yaw * Math.PI) / 180;
    const c = new Color(s.kind === 'tubes' || s.kind === 'lamps' ? s.ink : s.back).multiplyScalar(s.kind === 'paint' ? 0.2 : 1.5);
    for (const side of s.both ? [1, -1] : [1]) {
      const [ux, uz, o] = [(Math.cos(a) * s.wide * side) / 2, (-Math.sin(a) * s.wide * side) / 2, 0.14 * side];
      const [px, pz] = [x - cx + Math.sin(a) * o, z - cz + Math.cos(a) * o];
      scene.quad([px - ux, y - s.high / 2, pz - uz, px + ux, y - s.high / 2, pz + uz, px + ux, y + s.high / 2, pz + uz, px - ux, y + s.high / 2, pz - uz], [0.05, 0.05, 0.05], [c.r, c.g, c.b]);
    }
  }
}

const half = (() => {
  const f = new Float32Array(1), u = new Uint32Array(f.buffer);
  return (x: number): number => {
    f[0] = x;
    const s = (u[0] >> 16) & 0x8000, e = ((u[0] >> 23) & 255) - 112, m = (u[0] >> 13) & 1023;
    return e <= 0 ? s : e >= 31 ? s | 0x7bff : s | (e << 10) | m;
  };
})();

function corners(s: Shape, out: Record<string, readonly [List, number]>, name: string, light?: Float32Array): void {
  const n = s.count;
  const q = (list: number[], k: number): Int32Array => Int32Array.from(list, (x) => Math.round(x * k));
  out[`${name} p`] = [q(s.position, 2048), 3];
  out[`${name} uv`] = [q(s.uv, 1024), 2];
  const nk = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) nk[i * 4 + k] = Math.round(s.normal[i * 3 + k] * 127); nk[i * 4 + 3] = s.kind[i]; }
  out[`${name} n`] = [nk, 4];
  out[`${name} pen`] = [Uint8Array.from(s.pen), 4];
  out[`${name} tint`] = [Uint8Array.from(s.tint), 4];
  out[`${name} i`] = [Int32Array.from(s.index), 3];
  if (!light) return;
  const [e, w] = [new Uint32Array(n), new Int8Array(n * 4)];
  for (let i = 0; i < n; i++) {
    e[i] = shared(light[i * 8], light[i * 8 + 1], light[i * 8 + 2]);
    for (let k = 0; k < 3; k++) w[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, light[i * 8 + 3 + k])) * 127);
  }
  out[`${name} e`] = [e, 1];
  out[`${name} w`] = [w, 4];
}

/** Corners that stand inside something take the light of their neighbors, and then all of them even out a little with those that face the same way. */
function mend(s: Shape, light: Float32Array): void {
  const n = s.count;
  const bad = new Uint8Array(n);
  let left = 0;
  for (let i = 0; i < n; i++) if (light[i * 8 + 6] > 0.35) { bad[i] = 1; left++; }
  const alike = (a: number, b: number): number => s.normal[a * 3] * s.normal[b * 3] + s.normal[a * 3 + 1] * s.normal[b * 3 + 1] + s.normal[a * 3 + 2] * s.normal[b * 3 + 2];
  // Corners of separate pieces that lie in one place and face one way count as one, or a wall made of many panes shows each of them.
  const one = new Uint32Array(n), here = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const key = `${Math.round(s.position[i * 3] * 100)},${Math.round(s.position[i * 3 + 1] * 100)},${Math.round(s.position[i * 3 + 2] * 100)}`, was = here.get(key);
    const same = was?.find((k) => alike(k, i) > 0.9);
    one[i] = same ?? i;
    if (same === undefined) { if (was) was.push(i); else here.set(key, [i]); }
  }
  const many = new Uint16Array(n), mean = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) if (!bad[i]) { many[one[i]]++; for (let c = 0; c < 6; c++) mean[one[i] * 6 + c] += light[i * 8 + c]; }
  for (let i = 0; i < n; i++) if (one[i] === i && many[i]) { if (bad[i]) { bad[i] = 0; left--; } for (let c = 0; c < 6; c++) light[i * 8 + c] = mean[i * 6 + c] / many[i]; }
  for (let i = 0; i < n; i++) if (one[i] !== i && bad[i]) { bad[i] = 0; left--; }
  const sum = new Float32Array(n * 7);
  for (let pass = 0; pass < 10; pass++) {
    const filling = pass < 8 && left > 0;
    if (pass < 8 && !filling) continue;
    sum.fill(0);
    for (let t = 0; t < s.index.length; t += 3) for (let k = 0; k < 3; k++) {
      const [a, b] = [one[s.index[t + k]], one[s.index[t + ((k + 1) % 3)]]];
      for (const [to, from] of [[a, b], [b, a]]) {
        if (bad[from] || (filling && !bad[to])) continue;
        const w = filling ? 1 : alike(a, b) > 0.95 ? 1 : 0;
        if (!w) continue;
        for (let c = 0; c < 6; c++) sum[to * 7 + c] += light[from * 8 + c];
        sum[to * 7 + 6]++;
      }
    }
    for (let i = 0; i < n; i++) {
      const w = sum[i * 7 + 6];
      if (!w || (filling && !bad[i])) continue;
      for (let c = 0; c < 6; c++) light[i * 8 + c] = filling ? sum[i * 7 + c] / w : light[i * 8 + c] * 0.6 + (sum[i * 7 + c] / w) * 0.4;
      if (filling) { bad[i] = 0; left--; }
    }
  }
  for (let i = 0; i < n; i++) if (one[i] !== i) for (let c = 0; c < 6; c++) light[i * 8 + c] = light[one[i] * 8 + c];
}

async function landmark(l: Landmark): Promise<void> {
  const t0 = performance.now();
  const { build } = (await import(`./towers/${l.id}.ts`)) as { build: (m: Mason) => void };
  const m = new Mason();
  build(m);
  const scene = new Scene();
  for (const s of m.sections) scene.shape(s.shape);
  for (const c of m.copies) { const p = m.parts.get(c.part)!; scene.shape(p.near.index.length > 9000 && p.far ? p.far : p.near, c.at, c.tint); }
  for (const { at, awake } of m.rooms) scene.quad(at, [0.05, 0.055, 0.06], [0.16 * awake, 0.14 * awake, 0.11 * awake]);
  const own = scene.many;
  // Elsewhere brings its own sky.
  if (l.id !== 'elsewhere') (l.air ? crossing : around)(scene, l);
  // Where the light is asked for: every corner, then the readings in the air.
  const shapes = m.sections.map((s) => s.shape);
  const points: number[] = [];
  for (const s of shapes) for (let i = 0; i < s.count; i++) points.push(s.position[i * 3], s.position[i * 3 + 1], s.position[i * 3 + 2], s.normal[i * 3], s.normal[i * 3 + 1], s.normal[i * 3 + 2]);
  const on = points.length / 6;
  const volumes = ([
    { lo: l.air?.lo ?? [-l.half[0] - 8, 0.4, -l.half[1] - 8], cell: [l.cell, l.cell, l.cell], n: [0, 0, 0] },
    ...l.rooms.map((r): Volume => ({ lo: r.lo, cell: [r.cell, r.cell, r.cell], n: [0, 0, 0] })),
  ] as Volume[]).map(({ lo, cell }, i): Volume => {
    const hi = i ? l.rooms[i - 1].hi : l.air?.hi ?? [l.half[0] + 8, l.high + 8, l.half[1] + 8];
    const n = [0, 1, 2].map((k) => Math.max(2, Math.ceil((hi[k] - lo[k]) / cell[k]) + 1));
    return { lo, n: n as [number, number, number], cell: [0, 1, 2].map((k) => (hi[k] - lo[k]) / (n[k] - 1)) as [number, number, number] };
  });
  for (const { lo, cell, n } of volumes) for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) points.push(lo[0] + x * cell[0], lo[1] + y * cell[1], lo[2] + z * cell[2], 0, 0, 0);
  const all = points.length / 6;
  const fd = openSync(`out/landmarks/${l.id}-in.bin`, 'w');
  writeSync(fd, new Uint8Array(new Uint32Array([scene.many, all]).buffer));
  scene.write(fd);
  writeSync(fd, new Uint8Array(Float32Array.from(points).buffer));
  closeSync(fd);
  const t1 = performance.now();
  execFileSync(BAKE, [`out/landmarks/${l.id}-in.bin`, `out/landmarks/${l.id}-out.bin`, ...(quick ? ['8', '12'] : [`${RAYS[l.id] ?? 40}`, `${(RAYS[l.id] ?? 40) * 1.6}`])], { stdio: 'inherit' });
  const t2 = performance.now();
  const raw = readFileSync(`out/landmarks/${l.id}-out.bin`);
  for (const end of ['in', 'out']) rmSync(`out/landmarks/${l.id}-${end}.bin`);
  const light = new Float32Array(raw.buffer, raw.byteOffset, all * 8);
  const lists: Record<string, readonly [List, number]> = {};
  let at = 0;
  shapes.forEach((s, i) => {
    const mine = light.subarray(at * 8, (at + s.count) * 8);
    mend(s, mine);
    corners(s, lists, `section${i}`, mine);
    at += s.count;
  });
  volumes.forEach(({ n }, i) => {
    const many = n[0] * n[1] * n[2];
    const mine = light.subarray(at * 8, (at + many) * 8);
    at += many;
    const bad = Uint8Array.from({ length: many }, (_, k) => Number(mine[k * 8 + 6] > 0.3));
    for (let pass = 0; pass < 6; pass++) {
      const was = bad.slice();
      for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) {
        const k = x + n[0] * (y + n[1] * z);
        if (!was[k]) continue;
        const sum = new Float64Array(7);
        for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
          const [a, b, c] = [x + dx, y + dy, z + dz];
          if (a < 0 || b < 0 || c < 0 || a >= n[0] || b >= n[1] || c >= n[2]) continue;
          const q = a + n[0] * (b + n[1] * c);
          if (was[q]) continue;
          for (let j = 0; j < 6; j++) sum[j] += mine[q * 8 + j];
          sum[6]++;
        }
        if (!sum[6]) continue;
        for (let j = 0; j < 6; j++) mine[k * 8 + j] = sum[j] / sum[6];
        bad[k] = 0;
      }
    }
    const [a, b] = [new Uint16Array(many * 4), new Uint16Array(many * 4)];
    for (let k = 0; k < many; k++) for (let c = 0; c < 3; c++) { a[k * 4 + c] = half(bad[k] ? 0.01 : mine[k * 8 + c]); b[k * 4 + c] = half(bad[k] ? 0 : mine[k * 8 + 3 + c]); }
    lists[`volume${i} a`] = [a, 4];
    lists[`volume${i} b`] = [b, 4];
  });
  const parts = [...m.parts.values()].filter((p) => m.copies.some((c) => c.part === p.name) || m.movers.some((q) => q.part === p.name));
  const count = m.copies.length;
  const [where, tint] = [new Float32Array(count * 12), new Uint8Array(count * 4)];
  const sorted = m.copies.toSorted((a, b) => parts.findIndex((p) => p.name === a.part) - parts.findIndex((p) => p.name === b.part));
  sorted.forEach((c, i) => { const e = c.at.elements; where.set([e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]], i * 12); tint.set([(c.tint >> 16) & 255, (c.tint >> 8) & 255, c.tint & 255, (c.seed * 101) & 255], i * 4); });
  lists.where = [where, 12];
  lists.tint = [tint, 4];
  parts.forEach((p, i) => { corners(p.near, lists, `part${i}`); if (p.far && p.far !== p.near) corners(p.far, lists, `part${i} far`); });
  if (m.panes.count) corners(m.panes, lists, 'panes');
  const w = m.windows.geometry();
  for (const k of ['position', 'normal', 'cell', 'room', 'deep', 'wall']) { const a = w.getAttribute(k); if (a.count) lists[`windows ${k}`] = [a.array as List, a.itemSize]; }
  if (w.index!.count) lists['windows index'] = [Int32Array.from(w.index!.array), 3];
  const ball = (s: Shape): [number, number, number, number] => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < s.position.length; i++) { lo[i % 3] = Math.min(lo[i % 3], s.position[i]); hi[i % 3] = Math.max(hi[i % 3], s.position[i]); }
    return [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2];
  };
  const about: About = {
    sections: m.sections.map((s) => ({ name: s.name, reach: s.reach, ball: ball(s.shape) })),
    parts: parts.map((p) => ({ name: p.name, reach: p.reach, many: m.copies.filter((c) => c.part === p.name).length, far: p.far === p.near ? 'same' : p.far ? 'own' : 'none', size: ball(p.near)[3], mid: ball(p.near).slice(0, 3) as [number, number, number] })),
    volumes, movers: m.movers, people: m.people,
  };
  const file = sealed(packed(about, lists), (b) => deflateSync(b, { level: 9 }));
  writeFileSync(`art/landmarks/${l.id}.ktx2`, file);
  const tris = m.sections.reduce((n, s) => n + s.shape.index.length / 3, 0);
  console.log(`${l.id}: ${Math.round(on / 1000)}k corners, ${Math.round(tris / 1000)}k triangles and ${count} copies (${Math.round(own / 1000)}k in all), ${volumes.map((v) => v.n.join('x')).join(' ')}, ${(file.length / 1e6).toFixed(1)} MB, built in ${((t1 - t0) / 1000).toFixed(0)} s, lit in ${((t2 - t1) / 1000).toFixed(0)} s`);
}

/** The streets around have no baked light, only what the city's own picture of light says. */
function ground(of: Landmark | null = null): void {
  const m = new Mason();
  streets(m, of);
  const lists: Record<string, readonly [List, number]> = {};
  corners(m.shape, lists, 'section0');
  const parts = [...m.parts.values()];
  const sorted = m.copies.toSorted((a, b) => parts.findIndex((p) => p.name === a.part) - parts.findIndex((p) => p.name === b.part));
  const [where, tint] = [new Float32Array(sorted.length * 12), new Uint8Array(sorted.length * 4)];
  sorted.forEach((c, i) => { const e = c.at.elements; where.set([e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]], i * 12); tint.set([(c.tint >> 16) & 255, (c.tint >> 8) & 255, c.tint & 255, (c.seed * 101) & 255], i * 4); });
  lists.where = [where, 12];
  lists.tint = [tint, 4];
  parts.forEach((p, i) => { corners(p.near, lists, `part${i}`); if (p.far && p.far !== p.near) corners(p.far, lists, `part${i} far`); });
  const about: About = { sections: [{ name: 'ground', reach: 1e9, ball: [0, 0, 0, 2000] }], parts: parts.map((p) => ({ name: p.name, reach: p.reach, many: sorted.filter((c) => c.part === p.name).length, far: p.far === p.near ? 'same' : p.far ? 'own' : 'none', size: 8, mid: [0, 4, 0] })), volumes: [], movers: [], people: [] };
  const file = sealed(packed(about, lists), (b) => deflateSync(b, { level: 9 }));
  writeFileSync(`art/landmarks/streets${of ? `-${of.id}` : ''}.ktx2`, file);
  console.log(`streets: ${m.shape.index.length / 3} triangles, ${sorted.length} copies, ${(file.length / 1e6).toFixed(1)} MB`);
}

if (!names.length || names.includes('streets')) ground();
for (const l of BUILT) if (!names.length || names.includes(l.id)) await landmark(l);
for (const l of DRAFTS) if (names.includes(l.id)) { if (!process.argv.includes('--keep') || !existsSync(`art/landmarks/streets-${l.id}.ktx2`)) ground(l); await landmark(l); }
