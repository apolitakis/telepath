/**
 * Works out the sunlight that has bounced off walls, awnings and paving, for every look, and keeps it in public/light.
 * It needs only the boxes of the block and the colors of the look, so it runs in Node, about a minute a look.
 * Larger maps are baked by their own name, in the night look, into public/light.
 *
 *   npm run bake                        every look of the plaza
 *   npm run bake -- gray                one of them
 *   npm run bake -- crossing --draft    the large map, coarse, for a first look
 *   npm run bake -- --rays 32           quick and grainy
 *   npm run bake -- crossing --sky      only how much open sky every place sees, for the day. Two minutes
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { deflateSync } from 'node:zlib';
import type { Area } from '../src/content/area.ts';
import { AREAS } from '../src/content/areas.ts';
import { facesOf, SPREAD, type Face } from '../src/content/faces.ts';
import { inRows, ROW, sealLight } from '../src/render/light-file.ts';
import { farBoxes, frontsOf, mile, mileSigns, onSide } from '../src/content/mile/index.ts';
import { linear, LOOKS, skyLight, sunWay } from '../src/content/looks.ts';
import { placed } from '../src/content/district.ts';
import type { Box } from '../src/content/shape.ts';
import { worn as wornOf, type Shine } from '../src/content/night.ts';
import { layersOf, probeAt } from '../src/content/probes.ts';
import { FOLLOWS, roomAt, roomPaint } from '../src/content/rooms.ts';
import { dressOf, leavesOf } from '../src/render/dress/index.ts';
import { Space } from '../src/sim/solid.ts';
import { Mesh } from './mesh.ts';

/** Rounds of bouncing. The first ones only feed the next, so they make do with a quarter of the rays. */
const PASSES = 3;
/** Share of the sun that comes out under an awning or a leaf. */
const THROUGH = 0.42;

/** How far the glow of a tower's windows counts for a wall across the street. */
const WINDOWS = [0.03, 0.027, 0.024] as const;

interface Job { look: string; rays: number; every: number; light: SharedArrayBuffer; next: SharedArrayBuffer; probes: SharedArrayBuffer; dress: SharedArrayBuffer; dressNext: SharedArrayBuffer; turn: SharedArrayBuffer }

/** How far past the middle of a map the mile around it still matters for its light. */
const AROUND = 165;

/** Houses and ground of the mile, as far as they shade a map or close it off. Only their windows count as light. */
const shells = (): Box[] => farBoxes()
  .filter((b) => b.x0 < AROUND && b.x1 > -AROUND && b.z0 < AROUND && b.z1 > -AROUND && (b.y1 <= 0.1 || b.y1 - b.y0 > 4)).map((b) => ({ ...b, hidden: true }));

/** Lamps, shops and signs of the mile that reach into a map. src/render/mile-light.ts has the same ones for the streets outside. */
function shinesAround(): Shine[] {
  const near = (x: number, z: number): boolean => Math.abs(x) < 140 && Math.abs(z) < 140;
  const out: Shine[] = [];
  for (const { x, z, turn, color } of mile().lamps) if (near(x, z)) {
    const [u, v] = placed(x, z, turn, 0, 1.99);
    out.push({ at: [u, 6.87, v], size: [0.5, 0.5], way: 'down', color, power: 380, kind: 'lamp' });
  }
  for (const h of mile().houses) frontsOf(h).forEach((front, i) => {
    if (h.sides[i] !== 'street' || !near(front[0], front[1])) return;
    const n = Math.max(1, Math.round(front[3] / 7));
    for (let k = 0; k < n; k++) {
      const [x, z] = onSide(front, ((k + 0.5) / n) * front[3], 0.25);
      out.push({ at: [x, 1.5, z], size: [(front[3] / n) * 0.9, 2.3], way: front[2], color: k % 2 ? 0xffd9a0 : 0xfff0d8, power: 0.35 + 0.5 * (Math.sin(h.seed * 12.9 + i * 78.2 + k * 37.7) * 0.5 + 0.5), kind: 'box' });
    }
  });
  for (const { at, wide, high, yaw, kind, back, ink, both, power } of mileSigns()) if (near(at[0], at[2]) && at[1] < 24) out.push({ at, size: [wide, high], way: yaw, color: kind === 'box' || kind === 'paint' ? back : ink, power: (kind === 'paint' ? 0.4 : kind === 'box' ? 2.4 : 1.8) * power, both, kind: 'box' });
  return out;
}

/** The map that goes by this name, and its look. */
function mapOf(name: string): { area: Area; lookId: string } {
  const own = AREAS.slice(1).find((a) => a.id === name);
  return own ? { area: own, lookId: 'night' } : { area: AREAS[0], lookId: name };
}

function setup(name: string) {
  const { area, lookId } = mapOf(name);
  const look = LOOKS.find((l) => l.id === lookId)!;
  const { faces, height } = facesOf(area.boxes, area.sheet);
  const large = area !== AREAS[0];
  // Leaves count here, so that trees give shade. So do towers that only the game draws.
  const boxes = [...area.boxes, ...(area.mile ? shells() : []), ...leavesOf(name)].filter((b) => (!b.hidden || (large && b.y1 > 20)) && !b.clear && !(b.own && lookId === 'night')).map((b) => ({ ...b, soft: false }));
  const space = new Space(boxes, []);
  const at = new Map<string, Face>();
  for (const f of faces) {
    const b = area.boxes[f.box];
    at.set(`${b.x0},${b.y0},${b.z0},${b.x1},${b.y1},${b.z1},${f.axis},${f.sign}`, f);
  }
  return { area, large, look, faces, height, space, at, mesh: new Mesh(dressOf(name)) };
}

/** Things by the ground they can reach, so that nobody asks a lamp two streets away. */
class Reach<T> {
  private readonly cells = new Map<number, T[]>();
  constructor(list: readonly T[], of: (t: T) => readonly [x: number, z: number, far: number]) {
    for (const t of list) {
      const [x, z, far] = of(t);
      for (let i = Math.floor((x - far) / 4); i <= Math.floor((x + far) / 4); i++) for (let k = Math.floor((z - far) / 4); k <= Math.floor((z + far) / 4); k++) {
        const key = i * 4096 + k;
        const list = this.cells.get(key);
        if (list) list.push(t);
        else this.cells.set(key, [t]);
      }
    }
  }
  at(x: number, z: number): readonly T[] {
    return this.cells.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)) ?? [];
  }
}

if (isMainThread) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { rays: { type: 'string' }, draft: { type: 'boolean', default: false }, sky: { type: 'boolean', default: false } } });
  mkdirSync('public/light', { recursive: true });
  for (const name of positionals.length > 0 ? positionals : LOOKS.map((l) => l.id)) {
    const started = Date.now();
    const { area, large, height, mesh, look } = setup(name);
    if (look.style === 4) await openSky(name, area);
    if (values.sky) continue;
    const { width } = area.sheet;
    const rays = Number(values.rays ?? (values.draft ? 16 : large ? 48 : 160));
    const size = width * height * 3 * 4;
    const light = new SharedArrayBuffer(size);
    const next = new SharedArrayBuffer(size);
    const corners = mesh.shape.mat.length;
    const [dress, dressNext] = [new SharedArrayBuffer(corners * 12), new SharedArrayBuffer(corners * 12)];
    const probes = new SharedArrayBuffer(area.grids[0].nx * area.grids[0].ny * layersOf(area.grids) * 12 * 4);
    for (let pass = 0; pass <= PASSES; pass++) {
      const turn = new SharedArrayBuffer(8);
      const job: Job & { pass: number } = { look: name, rays: Math.ceil(rays / (pass < PASSES - 1 ? 4 : 1)), every: !large ? 1 : values.draft ? 6 : pass < PASSES - 1 ? 4 : 2, light, next, probes, dress, dressNext, turn, pass };
      await Promise.all(Array.from({ length: cpus().length }, () => new Promise<void>((resolve, reject) => {
        new Worker(new URL(import.meta.url), { workerData: job }).on('error', reject).on('exit', () => resolve());
      })));
      console.log(`${name}: round ${pass + 1} of ${PASSES + 1}, ${((Date.now() - started) / 1000).toFixed(0)} s`);
      new Float32Array(light).set(new Float32Array(next));
      if (pass < PASSES) new Float32Array(dress).set(mesh.calm(new Float32Array(dressNext)));
    }
    const map = new Float32Array(light);
    const packed = new Uint32Array(width * height);
    for (let i = 0; i < packed.length; i++) packed[i] = rgb9e5(map[i * 3], map[i * 3 + 1], map[i * 3 + 2]);
    const worn = new Float32Array(dress);
    const corner = Uint32Array.from({ length: corners }, (_, i) => rgb9e5(worn[i * 3], worn[i * 3 + 1], worn[i * 3 + 2]));
    const half = Uint16Array.from(new Float32Array(probes), toHalf);
    const keep = (end: string, data: Uint32Array | Uint16Array, kind: 'shared' | 'half', w: number, h: number, d = 0): void =>
      writeFileSync(`public/light/${name}${end}.ktx2`, sealLight(deflateSync(Buffer.from(data.buffer), { level: 9 }), data.byteLength, kind, w, h, d));
    keep('', packed, 'shared', width, height);
    const rows = inRows(corner);
    keep('-dress', rows, 'shared', ROW, rows.length / ROW);
    const [g] = area.grids;
    keep('-air', half, 'half', g.nx * 3, g.ny, layersOf(area.grids));
    console.log(`${name}: ${width} x ${height}, ${corners} corners, ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
} else {
  if ('sky' in workerData) skyward(workerData as SkyJob);
  else work(workerData as Job & { pass: number });
  parentPort!.close();
}

/** Only the night city has a day: src/render/day.ts. */
interface SkyJob { sky: string; into: SharedArrayBuffer; turn: SharedArrayBuffer }

async function openSky(name: string, { grids }: Area): Promise<void> {
  const [{ nx, ny }] = grids;
  const into = new SharedArrayBuffer(nx * ny * layersOf(grids) * 4);
  const job: SkyJob = { sky: name, into, turn: new SharedArrayBuffer(4) };
  await Promise.all(Array.from({ length: cpus().length }, () => new Promise<void>((resolve, reject) => {
    new Worker(new URL(import.meta.url), { workerData: job }).on('error', reject).on('exit', () => resolve());
  })));
  // Four small numbers stand where the other files have one color.
  writeFileSync(`public/light/${name}-sky.ktx2`, sealLight(deflateSync(Buffer.from(new Uint8Array(into)), { level: 9 }), into.byteLength, 'shared', nx, ny, layersOf(grids)));
  console.log(`${name}: the sky`);
}

/** How much open sky falls on a surface that faces n, at every probe: the first number plus the other three along n. */
function skyward({ sky, into, turn }: SkyJob): void {
  const { area: { grids }, space, mesh } = setup(sky);
  const [{ nx, ny, nz }] = grids;
  const out = new Uint8Array(into);
  const RAYS = 144;
  for (;;) {
    const iz = Atomics.add(new Int32Array(turn), 0, 1);
    if (iz >= layersOf(grids)) return;
    if (iz === nz) continue;
    for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
      let [x, y, z] = probeAt(grids, ix, iy, iz)!;
      for (let k = 0; k < 40 && !space.fits(x, y, z, 0.05, 0.1); k++) {
        const at = probeAt(grids, ix, iy, iz)!;
        [x, y, z] = [at[0] + Math.cos(k * 2.4) * (0.2 + k * 0.03), at[1] + ((k % 5) - 2) * 0.25, at[2] + Math.sin(k * 2.4) * (0.2 + k * 0.03)];
      }
      const sum = [0, 0, 0, 0];
      for (let i = 0; i < RAYS; i++) {
        const dy = (i + 0.5) / RAYS;
        const flat = Math.sqrt(1 - dy * dy);
        const a = i * 2.399963 + ix * 1.7 + iy * 2.9 + iz * 4.3;
        const [dx, dz] = [Math.cos(a) * flat, Math.sin(a) * flat];
        let open = 1;
        let [px, py, pz] = [x, y, z];
        if (mesh.blocked(x, y, z, dx, dy, dz, 120)) continue;
        for (let k = 0; k < 4; k++) {
          const hit = space.ray(px, py, pz, dx, dy, dz, 400);
          if (!hit) break;
          open = hit.box.skin === 'leaf' && k < 3 ? open * 0.6 : 0;
          if (open === 0) break;
          [px, py, pz] = [px + dx * (hit.t + 0.3), py + dy * (hit.t + 0.3), pz + dz * (hit.t + 0.3)];
        }
        sum[0] += open * 0.5;
        sum[1] += open * dx;
        sum[2] += open * dy;
        sum[3] += open * dz;
      }
      const o = ((iz * ny + iy) * nx + ix) * 4;
      out[o] = (sum[0] / RAYS) * 255;
      for (const k of [1, 2, 3]) out[o + k] = ((sum[k] / RAYS) * 0.5 + 0.5) * 255;
    }
  }
}

function work(job: Job & { pass: number }): void {
  const { area, large, look, faces, space, at: faceAt, mesh } = setup(job.look);
  const { boxes: ALL, sheet: { width }, grids } = area;
  const roomIn = (x: number, y: number, z: number): Area['rooms'][number] | undefined => area.rooms.find(({ lo, hi }) => x > lo[0] && x < hi[0] && y > lo[1] && y < hi[1] && z > lo[2] && z < hi[2]);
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
  const lamps = ALL.filter((b) => b.skin === 'lamp');
  const night = look.style === 4;
  const lampColors = lamps.map((l) => {
    const own = night ? (roomIn((l.x0 + l.x1) / 2, l.y0 - 0.2, (l.z0 + l.z1) / 2) ?? (large ? { lamp: 0xdfe8ff, power: 0.5 } : area.rooms.find((o) => o.id === 'lobby'))) : undefined;
    return own ? linear(own.lamp).map((c) => c * look.lamps * own.power) : paint.lamp.map((c) => c * look.lamps);
  });
  const lampsBy = new Reach(lamps.map((l, i) => ({ l, color: lampColors[i] })), ({ l }) => [(l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, 14]);
  const shines = (night ? [...area.shines, ...(area.mile ? shinesAround() : [])] : []).map((h) => {
    const a = h.way === 'down' ? 0 : (h.way * Math.PI) / 180;
    const area = h.size[0] * h.size[1];
    return { h, area, n: h.way === 'down' ? [0, -1, 0] : [Math.sin(a), 0, Math.cos(a)], u: h.way === 'down' ? [1, 0, 0] : [Math.cos(a), 0, -Math.sin(a)], v: h.way === 'down' ? [0, 0, 1] : [0, 1, 0], color: linear(h.color).map((c) => c * h.power), most: Math.max(...linear(h.color)) * h.power * area };
  });
  const shinesBy = new Reach(shines, ({ h, most }) => [h.at[0], h.at[2], Math.sqrt(most / (Math.PI * 0.004)) + 0.5]);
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
    lampsBy.at(x, z).forEach(({ l, color }) => {
      const [cx, cz] = [(l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2];
      if (l.y0 < y || Math.hypot(cx - x, cz - z) > 14 || l.y0 - y > 6) return;
      const area = (l.x1 - l.x0) * (l.z1 - l.z0);
      for (let i = 0; i < tries; i++) {
        const [dx, dy, dz] = [l.x0 + (l.x1 - l.x0) * random() - x, l.y0 - 0.02 - y, l.z0 + (l.z1 - l.z0) * random() - z];
        const d2 = dx * dx + dy * dy + dz * dz;
        const d = Math.sqrt(d2);
        const facing = n ? Math.max(0, (n[0] * dx + n[1] * dy + n[2] * dz) / d) : 1;
        if (facing === 0 || space.ray(x, y, z, dx / d, dy / d, dz / d, d - 0.01) || mesh.blocked(x, y, z, dx / d, dy / d, dz / d, d - 0.01)) continue;
        falls((facing * (dy / d) * area) / (Math.PI * Math.max(0.05, d2)) / tries, color, dx / d, dy / d, dz / d);
      }
    });
    for (const { h, area, n: out, u, v, color, most } of shinesBy.at(x, z)) {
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
  const rooms = Object.fromEntries(area.rooms.map((r) => [r.id, [wornOf(r.wall), wornOf(r.floor), wornOf(r.ceiling)]]));
  /** What the night city's rooms are covered with. */
  const inside = (skin: string, x: number, y: number, z: number, ny: number): [number, number, number] | undefined => {
    const room = night && FOLLOWS.has(skin) ? roomIn(x, y, z) : undefined;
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
      if (large && hit.box.hidden) {
        [out[0], out[1], out[2]] = WINDOWS;
        return;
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
      const i = face ? texel(face, px, py, pz, width) : -1;
      for (const k of [0, 1, 2]) out[k] = c[k] * (sunColor[k] * direct + (i >= 0 ? light[i + k] : 0.25));
      return;
    }
    out[0] = out[1] = out[2] = 0;
  };
  const few = job.pass < PASSES - 1;
  const [grid, last] = [Math.ceil(Math.sqrt(job.rays)), job.pass === PASSES];

  const probeGrid = grids[0];
  const layers = layersOf(grids);
  if (last) {
    // The final round fills the air with probes, for everything that moves.
    for (;;) {
      const iz = Atomics.add(turn, 0, 1);
      if (iz >= layers) return;
      if (iz === probeGrid.nz) continue;
      s = 7919 * (iz + 1);
      for (let iy = 0; iy < probeGrid.ny; iy++) for (let ix = 0; ix < probeGrid.nx; ix++) {
        let [x, y, z] = probeAt(grids, ix, iy, iz)!;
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
        const o = ((iz * probeGrid.ny + iy) * probeGrid.nx + ix) * 12;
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
      const grid = Math.max(3, Math.ceil(Math.sqrt(job.rays * (large || Math.hypot(shape.position[v * 3], shape.position[v * 3 + 2] - 6) > 26 ? 0.25 : 0.5))));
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
    const cloth = f.skin.startsWith('cloth') && f.axis === 1 && f.sign < 0;
    const place = (s1: number, t1: number): [number, number, number] => {
      const p: [number, number, number] = [0, 0, 0];
      p[f.axis] = f.at + f.sign * 0.008;
      const inset = 0.03;
      p[ku] = Math.max(f.u0 + inset, Math.min(f.u1 - inset, f.u0 + (f.u1 - f.u0) * s1));
      p[kv] = Math.max(f.v0 + inset, Math.min(f.v1 - inset, f.v0 + (f.v1 - f.v0) * t1));
      return p;
    };
    // What bounces changes slowly, so on large maps it's gathered at every second texel or fewer. Lamps are asked for each.
    const [cw, ch] = [Math.ceil((f.lw - 1) / job.every) + 1, Math.ceil((f.lh - 1) / job.every) + 1];
    const soft = new Float32Array(cw * ch * 3);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const p = place(i / (cw - 1), j / (ch - 1));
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
      soft.set([r / n, g / n, b / n], (j * cw + i) * 3);
    }
    /** Light that comes straight from somewhere. */
    const straight = (i: number, j: number, w: number, h: number, into: Float32Array): void => {
      const p = place(i / (w - 1), j / (h - 1));
      const o = (j * w + i) * 3;
      const normal = [0, 0, 0];
      normal[f.axis] = f.sign;
      if (f.skin === 'lamp') fell.fill(0);
      else lamplight(p[0], p[1], p[2], normal, few ? 1 : job.every > 1 ? 3 : 5);
      const m = mirrored(p[0], p[1], p[2], normal);
      const g = glowing(p[0], p[1], p[2], normal);
      for (const k of [0, 1, 2]) into[o + k] += fell[k] + m * sunColor[k] + g[k];
      if (cloth) {
        const c = paint[f.skin];
        const lit = sun[1] * THROUGH * sunny(p[0], ALL[f.box].y1 + 0.01, p[2]);
        for (const k of [0, 1, 2]) into[o + k] += lit * sunColor[k] * (0.4 + 0.6 * c[k]);
      }
    };
    const put = (i: number, j: number, r: number, g: number, b: number): void => {
      const t = ((f.ly + j) * width + f.lx + i) * 3;
      next[t] = r;
      next[t + 1] = g;
      next[t + 2] = b;
    };
    if (job.every === 1) {
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) straight(i, j, cw, ch, soft);
      const even = evened(soft, cw, ch);
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) put(i, j, even[(j * cw + i) * 3], even[(j * cw + i) * 3 + 1], even[(j * cw + i) * 3 + 2]);
      continue;
    }
    if (few || job.every > 2) for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) straight(i, j, cw, ch, soft);
    const even = evened(soft, cw, ch);
    let sharp: Float32Array | null = null;
    if (!few && job.every <= 2) {
      sharp = new Float32Array(f.lw * f.lh * 3);
      for (let j = 0; j < f.lh; j++) for (let i = 0; i < f.lw; i++) straight(i, j, f.lw, f.lh, sharp);
      sharp = evened(sharp, f.lw, f.lh);
    }
    for (let j = 0; j < f.lh; j++) for (let i = 0; i < f.lw; i++) {
      const [x, y] = [(i / (f.lw - 1)) * (cw - 1), (j / (f.lh - 1)) * (ch - 1)];
      const [x0, y0] = [Math.min(cw - 2, Math.floor(x)), Math.min(ch - 2, Math.floor(y))];
      const [u, v] = [x - x0, y - y0];
      const [a, b, c, d] = [(y0 * cw + x0) * 3, (y0 * cw + x0 + 1) * 3, ((y0 + 1) * cw + x0) * 3, ((y0 + 1) * cw + x0 + 1) * 3];
      const mix = (k: number): number => (even[a + k] * (1 - u) + even[b + k] * u) * (1 - v) + (even[c + k] * (1 - u) + even[d + k] * u) * v + (sharp ? sharp[(j * f.lw + i) * 3 + k] : 0);
      put(i, j, mix(0), mix(1), mix(2));
    }
  }
}

/** Grain goes, corners stay: neighbors count by how alike they are. */
function evened(rough: Float32Array, w: number, h: number): Float32Array {
  const out = new Float32Array(rough.length);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = (j * w + i) * 3;
    const here = rough[o] + rough[o + 1] + rough[o + 2];
    let [sum, r, g, b] = [0, 0, 0, 0];
    for (let y = Math.max(0, j - 2); y <= Math.min(h - 1, j + 2); y++) for (let x = Math.max(0, i - 2); x <= Math.min(w - 1, i + 2); x++) {
      const q = (y * w + x) * 3;
      const there = rough[q] + rough[q + 1] + rough[q + 2];
      const like = Math.abs(there - here) / (0.18 * here + 0.02);
      const k = Math.exp(-((x - i) ** 2 + (y - j) ** 2) / 3 - like * like);
      sum += k;
      r += rough[q] * k;
      g += rough[q + 1] * k;
      b += rough[q + 2] * k;
    }
    out[o] = r / sum;
    out[o + 1] = g / sum;
    out[o + 2] = b / sum;
  }
  return out;
}

function texel(f: Face, x: number, y: number, z: number, width: number): number {
  const [ku, kv] = SPREAD[f.axis];
  const p = [x, y, z];
  const i = Math.round(((p[ku] - f.u0) / (f.u1 - f.u0)) * (f.lw - 1));
  const j = Math.round(((p[kv] - f.v0) / (f.v1 - f.v0)) * (f.lh - 1));
  return ((f.ly + Math.max(0, Math.min(f.lh - 1, j))) * width + f.lx + Math.max(0, Math.min(f.lw - 1, i))) * 3;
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
