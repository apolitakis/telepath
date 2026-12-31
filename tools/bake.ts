/**
 * Works out the sunlight that has bounced off walls, awnings and paving, for every look, and keeps it in src/assets/light.
 * It needs only the boxes of the block and the colors of the look, so it runs in Node, about a minute a look.
 *
 *   npm run bake               every look
 *   npm run bake -- gray       one of them
 *   npm run bake -- --rays 32  quick and grainy
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';
import { BLOCK } from '../src/content/block.ts';
import { facesOf, LIGHT_WIDTH, SPREAD, type Face } from '../src/content/faces.ts';
import { linear, LOOKS, skyLight, sunWay } from '../src/content/looks.ts';
import { INDOORS, SHINES, worn as wornOf } from '../src/content/night.ts';
import { PROBES } from '../src/content/probes.ts';
import { FOLLOWS, roomAt, roomPaint } from '../src/content/rooms.ts';
import { dressOf, leavesOf } from '../src/render/dress/index.ts';
import { Space } from '../src/sim/solid.ts';
import { Mesh } from './mesh.ts';

/** Rounds of bouncing. The first ones only feed the next, so they make do with a quarter of the rays. */
const PASSES = 3;
/** Share of the sun that comes out under an awning or a leaf. */
const THROUGH = 0.42;

interface Job { look: string; rays: number; light: SharedArrayBuffer; next: SharedArrayBuffer; probes: SharedArrayBuffer; dress: SharedArrayBuffer; dressNext: SharedArrayBuffer; turn: SharedArrayBuffer }

function setup(lookId: string) {
  const look = LOOKS.find((l) => l.id === lookId)!;
  const { faces, height } = facesOf(BLOCK);
  // Leaves count here, so that trees give shade.
  const boxes = [...BLOCK, ...leavesOf(lookId)].filter((b) => !b.hidden && !b.clear && !(b.own && lookId === 'night')).map((b) => ({ ...b, soft: false }));
  const space = new Space(boxes, []);
  const at = new Map<string, Face>();
  for (const f of faces) at.set(`${BLOCK[f.box].x0},${BLOCK[f.box].y0},${BLOCK[f.box].z0},${BLOCK[f.box].x1},${BLOCK[f.box].y1},${BLOCK[f.box].z1},${f.axis},${f.sign}`, f);
  return { look, faces, height, space, at, mesh: new Mesh(dressOf(lookId)) };
}

if (isMainThread) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { rays: { type: 'string', default: '160' } } });
  mkdirSync('src/assets/light', { recursive: true });
  for (const look of LOOKS.filter((l) => positionals.length === 0 || positionals.includes(l.id))) {
    const started = Date.now();
    const { height, mesh } = setup(look.id);
    const size = LIGHT_WIDTH * height * 3 * 4;
    const light = new SharedArrayBuffer(size);
    const next = new SharedArrayBuffer(size);
    const corners = mesh.shape.mat.length;
    const [dress, dressNext] = [new SharedArrayBuffer(corners * 12), new SharedArrayBuffer(corners * 12)];
    const probes = new SharedArrayBuffer(PROBES.nx * PROBES.ny * PROBES.nz * 12 * 4);
    for (let pass = 0; pass <= PASSES; pass++) {
      const turn = new SharedArrayBuffer(8);
      const job: Job & { pass: number } = { look: look.id, rays: Math.ceil(Number(values.rays) / (pass < PASSES - 1 ? 4 : 1)), light, next, probes, dress, dressNext, turn, pass };
      await Promise.all(Array.from({ length: cpus().length }, () => new Promise<void>((resolve, reject) => {
        new Worker(new URL(import.meta.url), { workerData: job }).on('error', reject).on('exit', () => resolve());
      })));
      new Float32Array(light).set(new Float32Array(next));
      if (pass < PASSES) new Float32Array(dress).set(mesh.calm(new Float32Array(dressNext)));
    }
    const map = new Float32Array(light);
    const packed = new Uint32Array(LIGHT_WIDTH * height);
    for (let i = 0; i < packed.length; i++) packed[i] = rgb9e5(map[i * 3], map[i * 3 + 1], map[i * 3 + 2]);
    writeFileSync(`src/assets/light/${look.id}.bin`, gzipSync(Buffer.from(packed.buffer), { level: 9 }));
    const worn = new Float32Array(dress);
    const corner = Uint32Array.from({ length: corners }, (_, i) => rgb9e5(worn[i * 3], worn[i * 3 + 1], worn[i * 3 + 2]));
    writeFileSync(`src/assets/light/${look.id}-dress.bin`, gzipSync(Buffer.from(corner.buffer), { level: 9 }));
    const half = Uint16Array.from(new Float32Array(probes), toHalf);
    writeFileSync(`src/assets/light/${look.id}-air.bin`, gzipSync(Buffer.from(half.buffer), { level: 9 }));
    console.log(`${look.id}: ${LIGHT_WIDTH} x ${height}, ${corners} corners, ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
} else {
  work(workerData as Job & { pass: number });
  parentPort!.close();
}

function work(job: Job & { pass: number }): void {
  const { look, faces, space, at: faceAt, mesh } = setup(job.look);
  const { dress, dressNext } = { dress: new Float32Array(job.dress), dressNext: new Float32Array(job.dressNext) };
  const light = new Float32Array(job.light);
  const next = new Float32Array(job.next);
  const probes = new Float32Array(job.probes);
  const turn = new Int32Array(job.turn);
  const sun = sunWay(look);
  const sunColor = linear(look.sun.color).map((c) => c * look.sun.power) as [number, number, number];
  const paint = Object.fromEntries(Object.entries(look.skins).map(([k, v]) => [k, linear(v)])) as Record<string, [number, number, number]>;
  let s = 1;
  const random = (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return ((s ^ (s >>> 15)) >>> 0) / 4294967296;
  };
  const sunny = (x: number, y: number, z: number): number => {
    let part = 1;
    for (let k = 0; k < 3; k++) {
      if (mesh.blocked(x, y, z, sun[0], sun[1], sun[2], 80)) return 0;
      const hit = space.ray(x, y, z, sun[0], sun[1], sun[2], 80);
      if (!hit) return part;
      if (hit.box.skin !== 'leaf') return 0;
      part *= 0.35;
      [x, y, z] = [x + sun[0] * (hit.t + 0.4), y + sun[1] * (hit.t + 0.4), z + sun[2] * (hit.t + 0.4)];
    }
    return part;
  };
  const out: [number, number, number] = [0, 0, 0];
  const lamps = BLOCK.filter((b) => b.skin === 'lamp');
  const night = look.style === 4;
  const lampColors = lamps.map((l) => {
    const own = night ? INDOORS[roomAt((l.x0 + l.x1) / 2, l.y0 - 0.2, (l.z0 + l.z1) / 2)?.id ?? 'lobby'] : undefined;
    return own ? linear(own.lamp).map((c) => c * look.lamps * own.power) : paint.lamp.map((c) => c * look.lamps);
  });
  const shines = (night ? SHINES : []).map((h) => {
    const a = h.way === 'down' ? 0 : (h.way * Math.PI) / 180;
    const area = h.size[0] * h.size[1];
    return { h, area, n: h.way === 'down' ? [0, -1, 0] : [Math.sin(a), 0, Math.cos(a)], u: h.way === 'down' ? [1, 0, 0] : [Math.cos(a), 0, -Math.sin(a)], v: h.way === 'down' ? [0, 0, 1] : [0, 1, 0], color: linear(h.color).map((c) => c * h.power), most: Math.max(...linear(h.color)) * h.power * area };
  });
  /** What lamplight() found: how much of each color, and the way each came. */
  const fell = [0, 0, 0];
  const way = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const falls = (e: number, color: readonly number[], dx: number, dy: number, dz: number): void => {
    for (const k of [0, 1, 2]) {
      const c = e * color[k];
      fell[k] += c;
      way[k * 3] += c * dx;
      way[k * 3 + 1] += c * dy;
      way[k * 3 + 2] += c * dz;
    }
  };
  /** Light straight from ceiling panels and signs onto a surface facing n, or onto any side of a point in the air when there is none. */
  const lamplight = (x: number, y: number, z: number, n: readonly number[] | null, tries: number): void => {
    fell.fill(0);
    way.fill(0);
    lamps.forEach((l, li) => {
      const [cx, cz] = [(l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2];
      if (l.y0 < y || Math.hypot(cx - x, cz - z) > 14 || l.y0 - y > 6) return;
      const area = (l.x1 - l.x0) * (l.z1 - l.z0);
      for (let i = 0; i < tries; i++) {
        const [dx, dy, dz] = [l.x0 + (l.x1 - l.x0) * random() - x, l.y0 - 0.02 - y, l.z0 + (l.z1 - l.z0) * random() - z];
        const d2 = dx * dx + dy * dy + dz * dz;
        const d = Math.sqrt(d2);
        const facing = n ? Math.max(0, (n[0] * dx + n[1] * dy + n[2] * dz) / d) : 1;
        if (facing === 0 || space.ray(x, y, z, dx / d, dy / d, dz / d, d - 0.01) || mesh.blocked(x, y, z, dx / d, dy / d, dz / d, d - 0.01)) continue;
        falls((facing * (dy / d) * area) / (Math.PI * Math.max(0.05, d2)) / tries, lampColors[li], dx / d, dy / d, dz / d);
      }
    });
    for (const { h, area, n: out, u, v, color, most } of shines) {
      const [ax, ay, az] = [h.at[0] - x, h.at[1] - y, h.at[2] - z];
      const a2 = ax * ax + ay * ay + az * az;
      if (most / (Math.PI * Math.max(0.3, a2)) < 0.004) continue;
      const times = a2 < 9 * area ? tries : Math.max(1, tries >> 1);
      for (let i = 0; i < times; i++) {
        const [p, q] = [(random() - 0.5) * h.size[0], (random() - 0.5) * h.size[1]];
        const [dx, dy, dz] = [ax + u[0] * p + v[0] * q, ay + u[1] * p + v[1] * q, az + u[2] * p + v[2] * q];
        const d2 = dx * dx + dy * dy + dz * dz;
        const d = Math.sqrt(d2);
        const facing = n ? (n[0] * dx + n[1] * dy + n[2] * dz) / d : 1;
        if (facing <= 0) continue;
        let toward = -(out[0] * dx + out[1] * dy + out[2] * dz) / d;
        if (h.both) toward = Math.abs(toward);
        if (toward <= 0) continue;
        // The sign's own frame is no shade.
        const free = Math.max(0.01, d - 0.3);
        if (space.ray(x, y, z, dx / d, dy / d, dz / d, free) || mesh.blocked(x, y, z, dx / d, dy / d, dz / d, free)) continue;
        falls((facing * toward * area) / (Math.PI * Math.max(0.12, d2)) / times, color, dx / d, dy / d, dz / d);
      }
    }
  };
  /** The same for sun that a mirror throws. */
  const mirrored = (x: number, y: number, z: number, n: readonly number[] | null): number => {
    let sum = 0;
    for (const { from, to, wide, power } of look.mirrors ?? []) {
      const [dx, dy, dz] = [from[0] - x, from[1] - y, from[2] - z];
      const d = Math.hypot(dx, dy, dz);
      const long = Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]);
      const along = (dx * (from[0] - to[0]) + dy * (from[1] - to[1]) + dz * (from[2] - to[2])) / long;
      if (along <= 0 || d > long * 2.5) continue;
      const off = Math.sqrt(Math.max(0, d * d - along * along)) / (0.35 + ((wide - 0.35) * along) / long);
      const facing = n ? (n[0] * dx + n[1] * dy + n[2] * dz) / d : 0.5;
      if (off > 1.1 || facing <= 0 || space.ray(x, y, z, dx / d, dy / d, dz / d, d) || mesh.blocked(x, y, z, dx / d, dy / d, dz / d, d)) continue;
      sum += power * facing * Math.min(1, (1.1 - off) / 0.2);
    }
    return sum;
  };
  const glows = (look.glows ?? []).map((g) => ({ at: g.at, color: linear(g.color).map((c) => c * g.power) }));
  const glow = [0, 0, 0];
  /** Lanterns. What hangs near one never shades it, and it can't get blinding up close. */
  const glowing = (x: number, y: number, z: number, n: readonly number[] | null): readonly number[] => {
    glow.fill(0);
    for (const { at, color } of glows) {
      const [dx, dy, dz] = [at[0] - x, at[1] - y, at[2] - z];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 64) continue;
      const d = Math.sqrt(d2) + 1e-4;
      const facing = n ? (n[0] * dx + n[1] * dy + n[2] * dz) / d : 0.5;
      if (facing <= 0 || space.ray(x, y, z, dx / d, dy / d, dz / d, d)) continue;
      for (const k of [0, 1, 2]) glow[k] += color[k] * facing * Math.min(0.8, 1 / (d2 + 0.3)) * (1 - d2 / 64);
    }
    return glow;
  };
  const rooms = Object.fromEntries(Object.entries(INDOORS).map(([id, r]) => [id, [wornOf(r.wall), wornOf(r.floor), wornOf(r.ceiling)]]));
  /** What the night city's rooms are covered with. */
  const inside = (skin: string, x: number, y: number, z: number, ny: number): [number, number, number] | undefined => {
    const room = night && FOLLOWS.has(skin) ? roomAt(x, y, z) : undefined;
    return room && rooms[room.id][ny > 0.5 ? 1 : ny < -0.5 ? 2 : 0];
  };
  /** Light arriving along one ray. */
  const see = (x: number, y: number, z: number, dx: number, dy: number, dz: number): void => {
    for (let hop = 0; hop < 3; hop++) {
      const hit = space.ray(x, y, z, dx, dy, dz, 90);
      const worn = mesh.ray(x, y, z, dx, dy, dz, hit?.t ?? 200);
      if (worn) {
        // Curved things: their own color, the sun on this side or through the cloth, and what bounced here last time.
        const { n, color: c, thin, corners: k3, a, b: b2 } = worn;
        const side = n[0] * dx + n[1] * dy + n[2] * dz > 0 ? -1 : 1;
        if (worn.glows || (side < 0 && !thin)) {
          out[0] = out[1] = out[2] = 0;
          return;
        }
        const facing = (n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]) * side;
        const to = facing > 0 ? side : -side;
        const lit = facing > 0 || thin ? sunny(x + dx * worn.t + n[0] * to * 0.02, y + dy * worn.t + n[1] * to * 0.02, z + dz * worn.t + n[2] * to * 0.02) : 0;
        const direct = Math.abs(facing) * lit * (facing > 0 ? 1 : THROUGH);
        for (const k of [0, 1, 2]) out[k] = c[k] * (sunColor[k] * direct + dress[k3[0] * 3 + k] * (1 - a - b2) + dress[k3[1] * 3 + k] * a + dress[k3[2] * 3 + k] * b2);
        return;
      }
      if (!hit) {
        const c = skyLight(look, dx, dy, dz, sun);
        [out[0], out[1], out[2]] = c;
        return;
      }
      const [px, py, pz] = [x + dx * hit.t, y + dy * hit.t, z + dz * hit.t];
      if (hit.box.skin === 'leaf' && random() < 0.4) {
        [x, y, z] = [px + dx * 0.3, py + dy * 0.3, pz + dz * 0.3];
        continue;
      }
      // Panels are counted on their own, without the grain of finding them by luck.
      if (hit.box.skin === 'lamp') {
        out[0] = out[1] = out[2] = 0;
        return;
      }
      const room = look.style === 3 && FOLLOWS.has(hit.box.skin) ? roomAt(px + hit.nx * 0.1, py + hit.ny * 0.1, pz + hit.nz * 0.1) : undefined;
      const c = room ? roomPaint(room, hit.ny) : inside(hit.box.skin, px + hit.nx * 0.1, py + hit.ny * 0.1, pz + hit.nz * 0.1, hit.ny) ?? paint[hit.box.skin];
      const facing = hit.nx * sun[0] + hit.ny * sun[1] + hit.nz * sun[2];
      const b = hit.box;
      const cloth = b.skin === 'cloth' || b.skin === 'cloth2' || b.skin === 'leaf';
      let direct = 0;
      if (facing > 0) direct = facing * sunny(px + hit.nx * 0.01, py + hit.ny * 0.01, pz + hit.nz * 0.01);
      else if (cloth && hit.ny < 0) direct = -facing * THROUGH * sunny(px, b.y1 + 0.01, pz);
      const axis = hit.nx !== 0 ? 0 : hit.ny !== 0 ? 1 : 2;
      const sign = hit.nx + hit.ny + hit.nz;
      const face = faceAt.get(`${b.x0},${b.y0},${b.z0},${b.x1},${b.y1},${b.z1},${axis},${sign}`);
      const i = face ? texel(face, px, py, pz) : -1;
      for (const k of [0, 1, 2]) out[k] = c[k] * (sunColor[k] * direct + (i >= 0 ? light[i + k] : 0.25));
      return;
    }
    out[0] = out[1] = out[2] = 0;
  };
  const few = job.pass < PASSES - 1;
  const [grid, last] = [Math.ceil(Math.sqrt(job.rays)), job.pass === PASSES];

  if (last) {
    // The final round fills the air with probes, for everything that moves.
    for (;;) {
      const iz = Atomics.add(turn, 0, 1);
      if (iz >= PROBES.nz) return;
      s = 7919 * (iz + 1);
      for (let iy = 0; iy < PROBES.ny; iy++) for (let ix = 0; ix < PROBES.nx; ix++) {
        let [x, y, z] = [PROBES.x0 + (ix + 0.5) * PROBES.cell, PROBES.y0 + (iy + 0.5) * PROBES.cell, PROBES.z0 + (iz + 0.5) * PROBES.cell];
        // A probe inside a wall looks for the nearest free air.
        if (!space.fits(x, y, z, 0.05, 0.1)) {
          for (let k = 0; k < 40; k++) {
            const r = 0.2 + k * 0.03;
            const a = k * 2.4;
            const [qx, qy, qz] = [x + Math.cos(a) * r, y + ((k % 5) - 2) * 0.25, z + Math.sin(a) * r];
            if (space.fits(qx, qy, qz, 0.05, 0.1)) {
              [x, y, z] = [qx, qy, qz];
              break;
            }
          }
        }
        const sh = new Float64Array(12);
        const n = Math.max(64, job.rays);
        for (let i = 0; i < n; i++) {
          const dy = 1 - (2 * (i + random())) / n;
          const r = Math.sqrt(Math.max(0, 1 - dy * dy));
          const a = i * 2.399963 + random();
          const [dx, dz] = [Math.cos(a) * r, Math.sin(a) * r];
          see(x, y, z, dx, dy, dz);
          for (const k of [0, 1, 2]) {
            sh[k * 4] += out[k];
            sh[k * 4 + 1] += out[k] * dx;
            sh[k * 4 + 2] += out[k] * dy;
            sh[k * 4 + 3] += out[k] * dz;
          }
        }
        const o = ((iz * PROBES.ny + iy) * PROBES.nx + ix) * 12;
        lamplight(x, y, z, null, 6);
        const m = mirrored(x, y, z, null);
        const w = glowing(x, y, z, null);
        // One sided light comes out as a quarter all around and the rest from where it shines.
        for (const k of [0, 1, 2]) {
          sh[k * 4] += (fell[k] + m * sunColor[k] + w[k]) * n * 0.25;
          for (const j of [1, 2, 3]) sh[k * 4 + j] += way[k * 3 + j - 1] * n * 0.25;
        }
        // Light falling on a surface that faces n is a + b . n, for each color.
        for (const k of [0, 1, 2]) {
          probes[o + k * 4] = sh[k * 4] / n;
          for (const j of [1, 2, 3]) probes[o + k * 4 + j] = (2 * sh[k * 4 + j]) / n;
        }
      }
    }
  }

  // Corners of the dress. Thin things gather from both sides.
  const { shape } = mesh;
  for (;;) {
    const from = Atomics.add(turn, 1, 256);
    if (from >= shape.mat.length) break;
    s = 6271 * (from + 1) + job.pass * 97;
    for (let v = from; v < Math.min(from + 256, shape.mat.length); v++) {
      const thin = mesh.thin(v);
      const sum = [0, 0, 0];
      const n0 = [shape.normal[v * 3], shape.normal[v * 3 + 1], shape.normal[v * 3 + 2]];
      const t0 = Math.abs(n0[1]) < 0.9 ? [n0[2], 0, -n0[0]] : [0, -n0[2], n0[1]];
      const l = Math.hypot(...t0) || 1;
      const t = t0.map((c) => c / l);
      const b = [n0[1] * t[2] - n0[2] * t[1], n0[2] * t[0] - n0[0] * t[2], n0[0] * t[1] - n0[1] * t[0]];
      // Neighbors are evened out later, and far corners matter less.
      const grid = Math.max(3, Math.ceil(Math.sqrt(job.rays * (Math.hypot(shape.position[v * 3], shape.position[v * 3 + 2] - 6) > 26 ? 0.25 : 0.5))));
      for (let a = 0; a < grid; a++) for (let c = 0; c < grid; c++) {
        const e = (a + random()) / grid;
        const turnBy = ((c + random()) / grid) * Math.PI * 2;
        const side = thin && (a + c) % 2 ? -1 : 1;
        const [i, j, k] = [Math.cos(turnBy) * Math.sqrt(e), Math.sin(turnBy) * Math.sqrt(e), side * Math.sqrt(1 - e)];
        const d = [0, 1, 2].map((q) => t[q] * i + b[q] * j + n0[q] * k);
        see(...([0, 1, 2].map((q) => shape.position[v * 3 + q] + n0[q] * side * 0.03) as [number, number, number]), d[0], d[1], d[2]);
        for (const q of [0, 1, 2]) sum[q] += out[q];
      }
      for (const q of [0, 1, 2]) dressNext[v * 3 + q] = sum[q] / (grid * grid);
      // Panels are counted on their own here too, for what hangs under a ceiling.
      const at = [0, 1, 2].map((q) => shape.position[v * 3 + q]);
      if (night || roomAt(at[0], at[1], at[2])) for (const side of thin ? [-1, 1] : [1]) {
        lamplight(at[0] + n0[0] * side * 0.03, at[1] + n0[1] * side * 0.03, at[2] + n0[2] * side * 0.03, n0.map((q) => q * side), few ? 1 : 3);
        const m = mirrored(at[0] + n0[0] * side * 0.03, at[1] + n0[1] * side * 0.03, at[2] + n0[2] * side * 0.03, n0.map((q) => q * side));
        const g = glowing(at[0] + n0[0] * side * 0.03, at[1] + n0[1] * side * 0.03, at[2] + n0[2] * side * 0.03, n0.map((q) => q * side));
        for (const q of [0, 1, 2]) dressNext[v * 3 + q] += fell[q] / (thin ? 2 : 1) + m * sunColor[q] + g[q];
      }
    }
  }

  for (;;) {
    const fi = Atomics.add(turn, 0, 1);
    if (fi >= faces.length) return;
    const f = faces[fi];
    s = 104729 * (fi + 1) + job.pass * 31;
    const [ku, kv] = SPREAD[f.axis];
    const rough = new Float32Array(f.lw * f.lh * 3);
    const cloth = f.skin.startsWith('cloth') && f.axis === 1 && f.sign < 0;
    for (let j = 0; j < f.lh; j++) for (let i = 0; i < f.lw; i++) {
      const p = [0, 0, 0];
      p[f.axis] = f.at + f.sign * 0.008;
      const inset = 0.03;
      p[ku] = Math.max(f.u0 + inset, Math.min(f.u1 - inset, f.u0 + ((f.u1 - f.u0) * i) / (f.lw - 1)));
      p[kv] = Math.max(f.v0 + inset, Math.min(f.v1 - inset, f.v0 + ((f.v1 - f.v0) * j) / (f.lh - 1)));
      let [r, g, b] = [0, 0, 0];
      for (let a = 0; a < grid; a++) for (let c = 0; c < grid; c++) {
        const e = (a + random()) / grid;
        const turnBy = ((c + random()) / grid) * Math.PI * 2;
        const flat = Math.sqrt(e);
        const d = [0, 0, 0];
        d[ku] = Math.cos(turnBy) * flat;
        d[kv] = Math.sin(turnBy) * flat;
        d[f.axis] = f.sign * Math.sqrt(1 - e);
        see(p[0], p[1], p[2], d[0], d[1], d[2]);
        r += out[0];
        g += out[1];
        b += out[2];
      }
      const n = grid * grid;
      const o = (j * f.lw + i) * 3;
      const normal = [0, 0, 0];
      normal[f.axis] = f.sign;
      if (f.skin === 'lamp') fell.fill(0);
      else lamplight(p[0], p[1], p[2], normal, few ? 1 : 5);
      const m = mirrored(p[0], p[1], p[2], normal);
      const w = glowing(p[0], p[1], p[2], normal);
      r += (fell[0] + m * sunColor[0] + w[0]) * n;
      g += (fell[1] + m * sunColor[1] + w[1]) * n;
      b += (fell[2] + m * sunColor[2] + w[2]) * n;
      rough[o] = r / n;
      rough[o + 1] = g / n;
      rough[o + 2] = b / n;
      if (cloth) {
        const c = paint[f.skin];
        const lit = sun[1] * THROUGH * sunny(p[0], BLOCK[f.box].y1 + 0.01, p[2]);
        for (const k of [0, 1, 2]) rough[o + k] += lit * sunColor[k] * (0.4 + 0.6 * c[k]);
      }
    }
    // Grain goes, corners stay: neighbors count by how alike they are.
    for (let j = 0; j < f.lh; j++) for (let i = 0; i < f.lw; i++) {
      const o = (j * f.lw + i) * 3;
      const here = rough[o] + rough[o + 1] + rough[o + 2];
      let [sum, r, g, b] = [0, 0, 0, 0];
      for (let y = Math.max(0, j - 2); y <= Math.min(f.lh - 1, j + 2); y++) for (let x = Math.max(0, i - 2); x <= Math.min(f.lw - 1, i + 2); x++) {
        const q = (y * f.lw + x) * 3;
        const there = rough[q] + rough[q + 1] + rough[q + 2];
        const like = Math.abs(there - here) / (0.18 * here + 0.02);
        const w = Math.exp(-((x - i) ** 2 + (y - j) ** 2) / 3 - like * like);
        sum += w;
        r += rough[q] * w;
        g += rough[q + 1] * w;
        b += rough[q + 2] * w;
      }
      const t = ((f.ly + j) * LIGHT_WIDTH + f.lx + i) * 3;
      next[t] = r / sum;
      next[t + 1] = g / sum;
      next[t + 2] = b / sum;
    }
  }
}

function texel(f: Face, x: number, y: number, z: number): number {
  const [ku, kv] = SPREAD[f.axis];
  const p = [x, y, z];
  const i = Math.round(((p[ku] - f.u0) / (f.u1 - f.u0)) * (f.lw - 1));
  const j = Math.round(((p[kv] - f.v0) / (f.v1 - f.v0)) * (f.lh - 1));
  return ((f.ly + Math.max(0, Math.min(f.lh - 1, j))) * LIGHT_WIDTH + f.lx + Math.max(0, Math.min(f.lw - 1, i))) * 3;
}

/** Three colors that share an exponent, which WebGL2 reads and blends by itself. */
function rgb9e5(r: number, g: number, b: number): number {
  const top = Math.max(r, g, b, 1e-6);
  const e = Math.max(0, Math.min(31, Math.floor(Math.log2(top)) + 16));
  const k = 2 ** (e - 24);
  const c = (v: number): number => Math.max(0, Math.min(511, Math.round(v / k)));
  return ((e << 27) | (c(b) << 18) | (c(g) << 9) | c(r)) >>> 0;
}

function toHalf(v: number): number {
  const a = Math.min(65504, Math.abs(v));
  const sign = v < 0 ? 0x8000 : 0;
  if (a < 6e-5) return sign | Math.round(a / 5.960464477539063e-8);
  const e = Math.floor(Math.log2(a));
  return sign | (((e + 15) << 10) + Math.round((a / 2 ** e - 1) * 1024));
}
