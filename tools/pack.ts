/** Squeezes the models and the light of a finished build. They keep their names, and `src/render/files.ts` and `src/render/light-file.ts` unpack them. */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateSync, gzipSync, inflateSync } from 'node:zlib';
import { MeshoptEncoder } from 'meshoptimizer';
import { guessed, sealLight } from '../src/render/light-file.ts';
import { beside, sort, type Sorted } from '../src/render/packing.ts';

await MeshoptEncoder.ready;

const pad = (b: Buffer, to: number, by: string): Buffer => Buffer.concat([b, Buffer.alloc(-b.length & (to - 1), by)]);

interface Access { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }
interface Json {
  bufferViews?: { byteOffset?: number; byteLength: number; byteStride?: number; extensions?: object }[];
  accessors?: Access[];
  meshes?: { primitives: { attributes: Record<string, number>; indices?: number; targets?: unknown; material?: number }[] }[];
  materials?: { name?: string; alphaMode?: string }[];
}

interface Looks { images?: { bufferView: number }[]; textures?: object[]; samplers?: object[]; buffers?: { byteLength: number }[]; extensionsUsed?: string[]; extensionsRequired?: string[] }

/** A tenth of the width of a hair, and a sixteenth of a texel. */
const STEP = 2 ** -14;
const NONE = 0xffffffff;
const BYTES: Record<number, 1 | 2 | 4> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const WIDE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

/** Triangles in strips, and corners in the order in which triangles ask for them, so that neighbors lie next to each other. Gives the lists of triangles it did. */
function reorder(bin: Buffer, json: Json): Set<number> {
  const done = new Set<number>();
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
    const corners = Uint32Array.from({ length: index.count }, (_, i) => (each === 4 ? bin.readUInt32LE(from + i * 4) : bin.readUInt16LE(from + i * 2)));
    // Glass keeps its order, since what is drawn first shows through what comes later.
    const glass = json.materials?.[p.material ?? -1]?.alphaMode === 'BLEND';
    const [place] = MeshoptEncoder.reorderMesh(corners, !glass && index.count % 3 === 0, true);
    let next = 0;
    corners.forEach((c, i) => { next = Math.max(next, c + 1); if (each === 4) bin.writeUInt32LE(c, from + i * 4); else bin.writeUInt16LE(c, from + i * 2); });
    const to = Uint32Array.from({ length: many }, (_, i) => (place[i] ?? NONE) === NONE ? next++ : place[i]);
    done.add(p.indices);
    for (const k of Object.values(p.attributes)) {
      const a = view(json.accessors![k]);
      const was = Buffer.from(bin.subarray(a.from, a.from + many * a.each));
      for (let i = 0; i < many; i++) was.copy(bin, a.from + to[i] * a.each, i * a.each, (i + 1) * a.each);
    }
  }
  return done;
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
  const rising = reorder(bin, json);
  const fractions = new Set((json.meshes ?? []).flatMap((m) => m.primitives).flatMap((p) => [p.attributes.POSITION, p.attributes.TEXCOORD_0]));
  const full = new Map<number, number>();
  for (const a of json.accessors) full.set(a.bufferView, (full.get(a.bufferView) ?? 0) + 1);
  // Triangles first: the corners are guessed from them.
  const by = new Map((json.meshes ?? []).flatMap((m) => m.primitives).filter((p) => rising.has(p.indices ?? -1)).flatMap((p) => Object.values(p.attributes).map((a) => [a, p.indices!])));
  const near = new Map<number, { at: number; index: Int32Array; of?: Int32Array }>();
  for (const i of [...json.accessors.keys()].toSorted((a, b) => +rising.has(b) - +rising.has(a) || a - b)) {
    const a = json.accessors[i], bytes = BYTES[a.componentType], v = json.bufferViews![a.bufferView];
    const wide = (v.byteStride ?? (WIDE[a.type] ?? 0) * bytes) / bytes;
    if (!wide || full.get(a.bufferView)! > 1 || a.byteOffset || (a.componentType === 5126 && !fractions.has(i))) continue;
    const from = near.get(by.get(i) ?? -1);
    const s: Sorted = { at: start + (v.byteOffset ?? 0), count: a.count, wide, bytes, ...(a.componentType === 5126 ? { step: STEP } : {}), ...(rising.has(i) ? { rise: true as const } : {}), ...(from ? { by: from.at } : {}) };
    if (from) from.of ??= beside(from.index, a.count);
    const numbers = sort(copy, s, from?.of);
    if (s.rise) near.set(i, { at: s.at, index: numbers });
    sorted.push(s);
  }
  return { model: copy, sorted };
}

/** A model file that holds nothing but another one, squeezed. */
export function wrap(model: Buffer): Buffer {
  const { model: ready, sorted } = lean(model);
  const small = gzipSync(ready, { level: 9 });
  return glb({ asset: { version: '2.0' }, buffers: [{ byteLength: small.length }], extras: { packed: small.length, sorted } }, small);
}

function glb(what: object, numbers: Buffer): Buffer {
  const json = pad(Buffer.from(JSON.stringify(what)), 4, ' ');
  const bin = pad(numbers, 4, '\0');
  const head = Buffer.alloc(20);
  [0x46546c67, 2, 28 + json.length + bin.length, json.length, 0x4e4f534a].forEach((n, i) => head.writeUInt32LE(n, i * 4));
  const middle = Buffer.alloc(8);
  [bin.length, 0x004e4942].forEach((n, i) => middle.writeUInt32LE(n, i * 4));
  return Buffer.concat([head, json, middle, bin]);
}

/** A light model without its pictures, for which it wears those of the whole one. Both have the same places on them, and the same names. See `partsOf` in src/render/things.ts. */
export function bare(far: Buffer, whole: Buffer): Buffer {
  const read = (b: Buffer): { json: Json & Looks; at: number } => { const long = b.readUInt32LE(12); return { json: JSON.parse(b.subarray(20, 20 + long).toString()), at: 28 + long }; };
  const { json, at } = read(far);
  const names = new Set(read(whole).json.materials?.map((m) => m.name));
  if (!json.images || !json.bufferViews || !json.materials?.every((m) => names.has(m.name))) return far;
  const pictures = new Set(json.images.map((i) => i.bufferView));
  const place = new Map<number, number>();
  const kept: Buffer[] = [];
  let long = 0;
  json.bufferViews = json.bufferViews.filter((v, i) => {
    if (pictures.has(i)) return false;
    place.set(i, place.size);
    const part = pad(far.subarray(at + (v.byteOffset ?? 0), at + (v.byteOffset ?? 0) + v.byteLength), 4, '\0');
    v.byteOffset = long;
    kept.push(part);
    long += part.length;
    return true;
  });
  for (const a of json.accessors ?? []) a.bufferView = place.get(a.bufferView)!;
  json.materials = json.materials.map(({ name, alphaMode }) => ({ name, ...(alphaMode ? { alphaMode } : {}) }));
  json.buffers = [{ byteLength: long }];
  for (const k of ['images', 'textures', 'samplers'] as const) delete json[k];
  for (const k of ['extensionsUsed', 'extensionsRequired'] as const) json[k] = json[k]?.filter((e) => e === 'KHR_mesh_quantization');
  return glb(json, Buffer.concat(kept));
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
  const all = readdirSync(dir, { recursive: true, withFileTypes: true });
  // Before anything is squeezed: the light things of the city let go of their pictures. People keep theirs.
  for (const f of all) {
    const path = `${f.parentPath}/${f.name}`, whole = path.replace(/-far\.glb$/, '.glb');
    if (f.parentPath.endsWith('/props') && whole !== path && existsSync(whole)) writeFileSync(path, bare(readFileSync(path), readFileSync(whole)));
  }
  for (const f of all) {
    const path = `${f.parentPath}/${f.name}`;
    if (f.isFile() && f.name.endsWith('.ktx2')) writeFileSync(path, packLight(readFileSync(path)));
    if (!f.isFile() || !f.name.endsWith('.glb')) continue;
    if (IDLE.test(f.name)) { rmSync(path); continue; }
    const model = readFileSync(path);
    const small = wrap(model);
    if (small.length < model.length * 0.97) writeFileSync(path, small);
  }
}
