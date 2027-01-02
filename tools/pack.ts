/** Squeezes the models and the light of a finished build. They keep their names, and `src/render/files.ts` and `src/render/light-file.ts` unpack them. */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateSync, gzipSync, inflateSync } from 'node:zlib';
import { MeshoptEncoder } from 'meshoptimizer';
import { guessed, sealLight } from '../src/render/light-file.ts';
import { beside, sort, type Same, type Sorted } from '../src/render/packing.ts';

await MeshoptEncoder.ready;

const pad = (b: Buffer, to: number, by: string): Buffer => Buffer.concat([b, Buffer.alloc(-b.length & (to - 1), by)]);

interface Access { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }
interface Json {
  bufferViews?: { buffer?: number; byteOffset?: number; byteLength: number; byteStride?: number; extensions?: object }[];
  accessors?: Access[];
  meshes?: { name?: string; primitives: Primitive[] }[];
  materials?: { name?: string; alphaMode?: string }[];
}

interface Primitive { attributes: Record<string, number>; indices?: number; targets?: unknown; material?: number }
interface Looks { nodes?: object[]; scenes?: { nodes: number[] }[]; images?: { bufferView: number }[]; textures?: object[]; samplers?: object[]; buffers?: object[]; extensionsUsed?: string[]; extensionsRequired?: string[] }

/** A tenth of the width of a hair, and a sixteenth of a texel. */
const STEP = 2 ** -14;
/** An eighth of a millimeter and of a texel, for things that nobody holds up to their eyes. */
const COARSE = 2 ** -13;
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
  const packed = (p: Primitive): boolean => p.indices !== undefined && !!json.bufferViews![json.accessors![p.indices].bufferView].extensions;
  for (const p of all) {
    // A light one goes by these corners already, so they are in order and have to stay.
    if (!packed(p) && all.some((q) => q !== p && packed(q) && q.attributes.POSITION === p.attributes.POSITION)) { done.add(p.indices!); continue; }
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
function lean(model: Buffer, step = STEP): { model: Buffer; sorted: Sorted[] } {
  const long = model.readUInt32LE(12);
  const json = JSON.parse(model.subarray(20, 20 + long).toString()) as Json;
  const sorted: Sorted[] = [];
  if (!json.accessors || (json.bufferViews?.some((v) => v.extensions) && !json.meshes?.some((m) => m.name === 'far'))) return { model, sorted };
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
    if (v.extensions) continue;
    const wide = (v.byteStride ?? (WIDE[a.type] ?? 0) * bytes) / bytes;
    if (!wide || full.get(a.bufferView)! > 1 || a.byteOffset || (a.componentType === 5126 && !fractions.has(i))) continue;
    const from = near.get(by.get(i) ?? -1);
    const s: Sorted = { at: start + (v.byteOffset ?? 0), count: a.count, wide, bytes, ...(a.componentType === 5126 ? { step } : {}), ...(rising.has(i) ? { rise: true as const } : {}), ...(from ? { by: from.at } : {}) };
    if (from) from.of ??= beside(from.index, a.count);
    const numbers = sort(copy, s, from?.of);
    if (s.rise) near.set(i, { at: s.at, index: numbers });
    sorted.push(s);
  }
  return { model: copy, sorted };
}

/** A model file that holds nothing but another one, squeezed. */
export function wrap(model: Buffer, step = STEP, same?: Same): Buffer {
  const { model: ready, sorted } = lean(model, step);
  const small = gzipSync(ready, { level: 9 });
  return glb({ asset: { version: '2.0' }, buffers: [{ byteLength: small.length }], extras: { packed: small.length, sorted, same } }, small);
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

/** Both models in one file, the light one under the name `far`: it has its own pictures, but only says which of the whole one's corners it joins, which is a tenth of its size. See src/render/things.ts. */
export function join(whole: Buffer, far: Buffer): Buffer {
  const open = (b: Buffer): { json: Json & Looks; bin: Buffer } => { const long = b.readUInt32LE(12); return { json: JSON.parse(b.subarray(20, 20 + long).toString()), bin: Buffer.from(b.subarray(28 + long)) }; };
  const [near, light] = [open(whole), open(far)];
  const { json } = near;
  // From here on the corners keep their places, since the light one's triangles go by them.
  reorder(near.bin, json);
  const out = [pad(near.bin, 4, '\0')];
  let long = out[0].length;
  const add = (b: Buffer, more: object = {}): number => {
    out.push(pad(b, 4, '\0'));
    long += out.at(-1)!.length;
    return json.bufferViews!.push({ buffer: 0, byteOffset: long - out.at(-1)!.length, byteLength: b.length, ...more }) - 1;
  };
  const view = (i: number): Buffer => { const v = light.json.bufferViews![i]; return light.bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength); };
  const shift = <T>(what: T, by: Record<string, number>): T => JSON.parse(JSON.stringify(what), (k, v: unknown) => (k in by && typeof v === 'number' ? v + by[k] : v)) as T;
  const [textures, pictures, samplers, materials] = (['textures', 'images', 'samplers', 'materials'] as const).map((k) => json[k]?.length ?? 0);
  const images = (light.json.images ?? []).map((i) => ({ ...i, bufferView: add(view(i.bufferView)) }));
  json.images = [...json.images ?? [], ...images];
  json.textures = [...json.textures ?? [], ...shift(light.json.textures ?? [], { source: pictures, sampler: samplers })];
  json.samplers = [...json.samplers ?? [], ...light.json.samplers ?? []];
  json.materials = [...json.materials ?? [], ...shift(light.json.materials ?? [], { index: textures })];
  const own = (i: number): number => {
    const a = light.json.accessors![i], stride = light.json.bufferViews![a.bufferView].byteStride;
    return json.accessors!.push({ ...a, bufferView: add(view(a.bufferView), stride ? { byteStride: stride } : {}) }) - 1;
  };
  const all = json.meshes!.flatMap((m) => m.primitives);
  const primitives = light.json.meshes!.flatMap((m) => m.primitives).map((p): Primitive => {
    const material = materials + p.material!, { name } = json.materials![material];
    const same = name === 'pane' ? undefined : all.find((q) => json.materials![q.material!].name === name && Object.keys(q.attributes).toSorted().join() === Object.keys(p.attributes).toSorted().join());
    if (same) {
      const keys = Object.keys(p.attributes);
      const where = new Map(cornersOf(near.bin, json, same, keys).map((c, i) => [c, i]));
      const names = cornersOf(light.bin, light.json, p, keys);
      const list = Uint32Array.from(cornerList(light.bin, light.json, p), (c) => where.get(names[c]) ?? NONE);
      if (!list.includes(NONE)) return { attributes: same.attributes, material, indices: json.accessors!.push({ bufferView: triangles(list), componentType: 5125, count: list.length, type: 'SCALAR' }) - 1 };
    }
    return { material, attributes: Object.fromEntries(Object.entries(p.attributes).map(([k, i]) => [k, own(i)])), indices: own(p.indices!) };
  });
  /** Triangles in the order of a strip, packed the way meshoptimizer does it. */
  function triangles(list: Uint32Array): number {
    const turned = list.slice();
    const [place] = MeshoptEncoder.reorderMesh(turned, true, true);
    const back = new Uint32Array(turned.length);
    place.forEach((to, from) => { if (to !== NONE) back[to] = from; });
    const packed = Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(Uint32Array.from(turned, (c) => back[c]).buffer), list.length, 4, 'TRIANGLES'));
    const at = add(packed), v = json.bufferViews![at];
    json.bufferViews![at] = { buffer: 1, byteLength: list.length * 4, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: v.byteOffset, byteLength: packed.length, byteStride: 4, count: list.length, mode: 'TRIANGLES' } } };
    return at;
  }
  json.nodes!.push({ name: 'far', mesh: json.meshes!.push({ name: 'far', primitives }) - 1 });
  json.scenes![0].nodes.push(json.nodes!.length - 1);
  json.buffers = [{ byteLength: long }, { byteLength: list4(json), extensions: { EXT_meshopt_compression: { fallback: true } } }];
  for (const k of ['extensionsUsed', 'extensionsRequired'] as const) json[k] = [...new Set([...json[k] ?? [], ...light.json[k] ?? [], 'EXT_meshopt_compression'])];
  return glb(json, Buffer.concat(out));
}
/** How long all packed triangles would be if they weren't. */
const list4 = (json: Json): number => json.bufferViews!.reduce((n, v) => n + (v.extensions ? v.byteLength : 0), 0);

function cornerList(bin: Buffer, json: Json, p: Primitive): Uint32Array {
  const a = json.accessors![p.indices!], from = (json.bufferViews![a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0);
  return Uint32Array.from({ length: a.count }, (_, i) => (a.componentType === 5125 ? bin.readUInt32LE(from + i * 4) : bin.readUInt16LE(from + i * 2)));
}

/** Every corner as one string of bytes, to find the same one in another file. */
function cornersOf(bin: Buffer, json: Json, p: Primitive, keys: readonly string[]): string[] {
  const lists = keys.map((k) => {
    const a = json.accessors![p.attributes[k]], v = json.bufferViews![a.bufferView], long = WIDE[a.type] * BYTES[a.componentType];
    return { from: (v.byteOffset ?? 0) + (a.byteOffset ?? 0), each: v.byteStride ?? long, long };
  });
  return Array.from({ length: json.accessors![p.attributes.POSITION].count }, (_, i) => lists.map(({ from, each, long }) => bin.toString('latin1', from + i * each, from + i * each + long)).join(''));
}

/** Models that no map shows. Take one off this list when a map gets it. */
const IDLE = /^(?:turnstile|umbrella)(?:-far)?\.glb$/;

/** What hands hold. */
const HELD = /^(?:carbine|dart|pistol|revolver|rifle|shotgun|twin)\b/;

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

/** Takes the pictures that several models have, such as the skin of everybody's hands, out of them and into one file beside them. Gives what each one misses. */
export function share(models: ReadonlyMap<string, Buffer>, file: string): { file: Buffer; same: Map<string, Same> } {
  const found = new Map<string, { bytes: Buffer; where: { name: string; at: number }[] }>();
  for (const [name, model] of models) {
    const long = model.readUInt32LE(12), { images, bufferViews } = JSON.parse(model.subarray(20, 20 + long).toString()) as Json & Looks;
    for (const view of new Set((images ?? []).map((i) => i.bufferView))) {
      const { byteOffset = 0, byteLength } = bufferViews![view], at = 28 + long + byteOffset, bytes = model.subarray(at, at + byteLength), key = createHash('sha1').update(bytes).digest('hex');
      if (!found.has(key)) found.set(key, { bytes: Buffer.from(bytes), where: [] });
      found.get(key)!.where.push({ name, at });
    }
  }
  const out: Buffer[] = [], same = new Map<string, Same>();
  let from = 0;
  for (const { bytes, where } of found.values()) {
    if (where.length < 2) continue;
    for (const { name, at } of where) {
      if (!same.has(name)) same.set(name, { file, pieces: [] });
      same.get(name)!.pieces.push([at, from, bytes.length]);
      models.get(name)!.fill(0, at, at + bytes.length);
    }
    out.push(bytes);
    from += bytes.length;
  }
  return { file: glb({ asset: { version: '2.0' }, buffers: [{ byteLength: from }] }, Buffer.concat(out)), same };
}

export function packModels(dir: string): void {
  // Manhattan's page leaves out what only the other city has. Its lessons still take place on the rooftop and the plaza.
  if (process.env.PAGE === 'manhattan') {
    rmSync(`${dir}/landmarks`, { recursive: true, force: true });
    for (const f of readdirSync(`${dir}/light`)) if (f.startsWith('crossing')) rmSync(`${dir}/light/${f}`);
  }
  // The game's own page is the quick version, so Manhattan stays off it. `tools/page.ts` builds that one, and the plain build is the whole game.
  if (process.env.PAGE === 'game') {
    rmSync(`${dir}/manhattan`, { recursive: true, force: true });
    for (const f of readdirSync(`${dir}/props`)) if (/^(ny[a-z]+|oak|elm|cherry)(-far)?\.glb$/.test(f)) rmSync(`${dir}/props/${f}`);
  }
  const all = readdirSync(dir, { recursive: true, withFileTypes: true });
  for (const f of all) {
    const path = `${f.parentPath}/${f.name}`, whole = path.replace(/-far\.glb$/, '.glb');
    if (f.parentPath.endsWith('/props') && whole !== path && existsSync(whole) && !IDLE.test(f.name)) { writeFileSync(whole, join(readFileSync(whole), readFileSync(path))); rmSync(path); }
  }
  // All people come at once, so what they share can lie in one place.
  const people = new Map(all.filter((f) => f.parentPath.endsWith('/people') && f.name.endsWith('.glb')).map((f) => [`${f.parentPath}/${f.name}`, readFileSync(`${f.parentPath}/${f.name}`)]));
  const shared = share(people, 'same.glb');
  if (shared.same.size) writeFileSync(`${dir}/people/same.glb`, shared.file);
  for (const f of all) {
    const path = `${f.parentPath}/${f.name}`;
    // Landmarks come packed in their own way, in a file that only looks like light.
    if (f.isFile() && f.name.endsWith('.ktx2') && !/landmarks$|manhattan$/.test(f.parentPath)) writeFileSync(path, packLight(readFileSync(path)));
    if (!f.isFile() || !f.name.endsWith('.glb')) continue;
    if (IDLE.test(f.name)) { rmSync(path); continue; }
    if (!existsSync(path)) continue;
    const model = people.get(path) ?? readFileSync(path), same = shared.same.get(path);
    const small = wrap(model, f.parentPath.endsWith('/props') && !HELD.test(f.name) ? COARSE : STEP, same);
    if (same || small.length < model.length * 0.97) writeFileSync(path, small);
  }
}
