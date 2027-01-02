/** Squeezes the models and the light of a finished build. They keep their names, and `src/render/files.ts` and `src/render/light-file.ts` unpack them. */
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateSync, gzipSync, inflateSync } from 'node:zlib';
import { guessed, sealLight } from '../src/render/light-file.ts';

const pad = (b: Buffer, to: number, by: string): Buffer => Buffer.concat([b, Buffer.alloc(-b.length & (to - 1), by)]);

/** Numbers that were sorted for gzip: where they belong, how many, how many to a corner, how many bytes each, and the step of a fraction that was stored as a whole number. */
export interface Sorted { at: number; count: number; wide: number; bytes: 1 | 2 | 4; step?: number }

interface Access { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }
interface Json {
  bufferViews?: { byteOffset?: number; byteLength: number; byteStride?: number; extensions?: object }[];
  accessors?: Access[];
  meshes?: { primitives: { attributes: Record<string, number>; indices?: number; targets?: unknown }[] }[];
}

/** A tenth of the width of a hair, and a sixteenth of a texel. */
const STEP = 2 ** -14;
const BYTES: Record<number, 1 | 2 | 4> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const WIDE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

/** Corners in the order in which triangles ask for them, so that neighbors lie next to each other. */
function reorder(bin: Buffer, json: Json): void {
  const users = new Map<number, number>();
  const all = (json.meshes ?? []).flatMap((m) => m.primitives);
  for (const p of all) for (const a of [...Object.values(p.attributes), p.indices ?? -1]) users.set(a, (users.get(a) ?? 0) + 1);
  const view = (a: Access): { from: number; each: number } => {
    const v = json.bufferViews![a.bufferView];
    return { from: (v.byteOffset ?? 0) + (a.byteOffset ?? 0), each: v.byteStride ?? WIDE[a.type] * BYTES[a.componentType] };
  };
  for (const p of all) {
    if (p.indices === undefined || p.targets || [...Object.values(p.attributes), p.indices].some((a) => users.get(a)! > 1)) continue;
    const index = json.accessors![p.indices];
    const { from, each } = view(index);
    const many = json.accessors![p.attributes.POSITION].count;
    const place = new Int32Array(many).fill(-1);
    let next = 0;
    for (let i = 0; i < index.count; i++) {
      const old = each === 4 ? bin.readUInt32LE(from + i * 4) : bin.readUInt16LE(from + i * 2);
      if (place[old] < 0) place[old] = next++;
      if (each === 4) bin.writeUInt32LE(place[old], from + i * 4);
      else bin.writeUInt16LE(place[old], from + i * 2);
    }
    for (let i = 0; i < many; i++) if (place[i] < 0) place[i] = next++;
    for (const k of Object.values(p.attributes)) {
      const a = view(json.accessors![k]);
      const was = Buffer.from(bin.subarray(a.from, a.from + many * a.each));
      for (let i = 0; i < many; i++) was.copy(bin, a.from + place[i] * a.each, i * a.each, (i + 1) * a.each);
    }
  }
}

/** Replaces numbers by how far each is from the one before, first all low bytes, then all high ones. Undone by `restore`. */
function sort(bin: Buffer, s: Sorted): void {
  const n = s.count * s.wide;
  const data = new DataView(bin.buffer, bin.byteOffset + s.at, n * s.bytes);
  const out = Buffer.alloc(n * s.bytes);
  const read = (i: number): number => (s.step ? Math.round(data.getFloat32(i * 4, true) / s.step) : s.bytes === 4 ? data.getInt32(i * 4, true) : s.bytes === 2 ? data.getInt16(i * 2, true) : data.getInt8(i));
  const spare = 32 - s.bytes * 8;
  for (let w = 0; w < s.wide; w++) {
    let last = 0;
    for (let i = 0; i < s.count; i++) {
      const now = read(i * s.wide + w);
      const d = ((now - last) << spare) >> spare;
      const z = (d << 1) ^ (d >> 31);
      for (let b = 0; b < s.bytes; b++) out[(b * s.wide + w) * s.count + i] = (z >>> (b * 8)) & 255;
      last = now;
    }
  }
  out.copy(bin, s.at);
}

/** Gets a model ready for gzip: everything in its place, but the numbers in an order that squeezes to a third. */
function lean(model: Buffer): { model: Buffer; sorted: Sorted[] } {
  const long = model.readUInt32LE(12);
  const json = JSON.parse(model.subarray(20, 20 + long).toString()) as Json;
  const sorted: Sorted[] = [];
  if (!json.accessors || json.bufferViews?.some((v) => v.extensions)) return { model, sorted };
  const copy = Buffer.from(model);
  const start = 28 + long;
  const bin = copy.subarray(start);
  reorder(bin, json);
  const fractions = new Set((json.meshes ?? []).flatMap((m) => m.primitives).flatMap((p) => [p.attributes.POSITION, p.attributes.TEXCOORD_0]));
  const full = new Map<number, number>();
  for (const a of json.accessors) full.set(a.bufferView, (full.get(a.bufferView) ?? 0) + 1);
  json.accessors.forEach((a, i) => {
    const bytes = BYTES[a.componentType];
    const v = json.bufferViews![a.bufferView];
    const wide = (v.byteStride ?? (WIDE[a.type] ?? 0) * bytes) / bytes;
    if (!wide || full.get(a.bufferView)! > 1 || a.byteOffset || (a.componentType === 5126 && !fractions.has(i))) return;
    const s: Sorted = { at: start + (v.byteOffset ?? 0), count: a.count, wide, bytes, ...(a.componentType === 5126 ? { step: STEP } : {}) };
    sort(copy, s);
    sorted.push(s);
  });
  return { model: copy, sorted };
}

/** A model file that holds nothing but another one, squeezed. */
export function wrap(model: Buffer): Buffer {
  const { model: ready, sorted } = lean(model);
  const small = gzipSync(ready, { level: 9 });
  const json = pad(Buffer.from(JSON.stringify({ asset: { version: '2.0' }, buffers: [{ byteLength: small.length }], extras: { packed: small.length, sorted } })), 4, ' ');
  const bin = pad(small, 4, '\0');
  const head = Buffer.alloc(20);
  [0x46546c67, 2, 28 + json.length + bin.length, json.length, 0x4e4f534a].forEach((n, i) => head.writeUInt32LE(n, i * 4));
  const middle = Buffer.alloc(8);
  [bin.length, 0x004e4942].forEach((n, i) => middle.writeUInt32LE(n, i * 4));
  return Buffer.concat([head, json, middle, bin]);
}

/** Models that no map shows. Take one off this list when a map gets it. */
const IDLE = /^(?:turnstile|umbrella)(?:-far)?\.glb$/;

/** The same light, to the last bit, in whichever way of guessing packs best. */
export function packLight(file: Buffer): Uint8Array {
  const [format, , width, height, depth, , , , how] = Array.from({ length: 9 }, (_, i) => file.readUInt32LE(12 + i * 4));
  if (how !== 3) return file;
  const [at, long] = [Number(file.readBigUInt64LE(80)), Number(file.readBigUInt64LE(88))];
  const raw = new Uint8Array(inflateSync(file.subarray(at, at + long))).buffer;
  const kind = format === 97 ? 'half' : 'shared';
  const ways = (kind === 'shared' ? [0, 1] : [0]).map((way) => ({ way, off: guessed(raw, kind, width, height, way) }));
  // A quick look tells which one is better.
  const { way, off } = ways.map((w) => ({ ...w, size: deflateSync(w.off, { level: 1 }).length })).reduce((a, b) => (b.size < a.size ? b : a));
  const small = sealLight(deflateSync(off, { level: 9 }), raw.byteLength, kind, width, height, depth, way);
  return small.length < file.length ? small : file;
}

export function packModels(dir: string): void {
  for (const f of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    const path = `${f.parentPath}/${f.name}`;
    // Landmarks come packed in their own way, in a file that only looks like light.
    if (f.isFile() && f.name.endsWith('.ktx2') && !f.parentPath.endsWith('landmarks')) writeFileSync(path, packLight(readFileSync(path)));
    if (!f.isFile() || !f.name.endsWith('.glb')) continue;
    if (IDLE.test(f.name)) { rmSync(path); continue; }
    const model = readFileSync(path);
    const small = wrap(model);
    if (small.length < model.length * 0.97) writeFileSync(path, small);
  }
}
