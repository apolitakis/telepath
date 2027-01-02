import { expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer';
import { unpacked } from '../src/render/files.ts';
import { join, share, wrap } from '../tools/pack.ts';

const bytes = (b: Buffer): ArrayBuffer => new Uint8Array(b).buffer;

test('a squeezed model comes back the same, and a plain one is left alone', async () => {
  const model = readFileSync('public/props/bowl.glb');
  const small = wrap(model);
  expect(small.length).toBeLessThan(model.length);
  expect(small.length).toBe(small.readUInt32LE(8));
  expect(await unpacked(bytes(small))).toHaveProperty('byteLength', model.length);
  expect(Buffer.from(await unpacked(bytes(model))).equals(model)).toBe(true);
});

test('what people share lies in a file of its own once, and comes back into each of them', async () => {
  const names = ['clerk', 'passer', 'cook'], models = names.map((n) => readFileSync(`public/people/${n}.glb`));
  const { file, same } = share(new Map(names.map((n, i) => [n, Buffer.from(models[i])])), 'same.glb');
  const fetched = vi.fn(() => Promise.resolve(new Response(bytes(file))));
  vi.stubGlobal('fetch', fetched);
  const short = new Map(names.map((n, i) => [n, Buffer.from(models[i])]));
  share(short, 'same.glb');
  let small = file.length;
  for (const [i, n] of names.entries()) {
    const packed = wrap(short.get(n)!, undefined, same.get(n));
    small += packed.length;
    const back = Buffer.from(await unpacked(bytes(packed), 'people/')), once = Buffer.from(await unpacked(bytes(wrap(models[i]))));
    expect(back.equals(once)).toBe(true);
  }
  expect(fetched).toHaveBeenCalledExactlyOnceWith('people/same.glb');
  expect(small).toBeLessThan(models.reduce((n, m) => n + wrap(m).length, 0) - 50_000);
  vi.unstubAllGlobals();
});

/** A triangle's corners, each with place, direction and texture in steps of a tenth of a hair, whatever order they are kept in. */
function triangles(raw: ArrayBuffer): { rest: Uint8Array; out: string[] } {
  const long = new Uint32Array(raw, 12, 1)[0];
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 20, long)));
  const bin = raw.slice(28 + long);
  const out: string[] = [];
  const used = new Set<number>();
  const get = (i: number): { data: Float32Array | Int8Array | Uint16Array | Uint32Array; wide: number; step: number } => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    used.add(a.bufferView);
    const Kind = { 5126: Float32Array, 5120: Int8Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType as 5126];
    const data = new Kind(bin, v.byteOffset, v.byteLength / Kind.BYTES_PER_ELEMENT);
    return { data, wide: data.length / a.count, step: a.componentType === 5126 ? 2 ** 14 : 1 };
  };
  json.meshes.forEach((m: { primitives: { attributes: Record<string, number>; indices: number }[] }, n: number) => m.primitives.forEach((p, k) => {
    const parts = ['POSITION', 'NORMAL', 'TEXCOORD_0'].map((a) => get(p.attributes[a]));
    const corner = (i: number): string => parts.flatMap(({ data, wide, step }) => Array.from({ length: wide }, (_, c) => Math.round(data[i * wide + c] * step))).join();
    const list = get(p.indices).data;
    for (let t = 0; t < list.length; t += 3) {
      const c = [corner(list[t]), corner(list[t + 1]), corner(list[t + 2])];
      // It may start at another corner, but never turn over.
      const first = c.indexOf([...c].toSorted()[0]);
      out.push([n, k, ...c.slice(first), ...c.slice(0, first)].join(' '));
    }
  }));
  const pictures = json.bufferViews.filter((_: unknown, i: number) => !used.has(i)).flatMap((v: { byteOffset: number; byteLength: number }) => [...new Uint8Array(bin, v.byteOffset, v.byteLength)]);
  return { rest: Uint8Array.from(pictures), out: out.toSorted() };
}

test('every triangle of a squeezed model is where it was, to a tenth of a hair', async () => {
  for (const name of ['bowl', 'canbin-far', 'vending-far']) {
    const model = readFileSync(`public/props/${name}.glb`);
    const before = triangles(bytes(model)), after = triangles(await unpacked(bytes(wrap(model))));
    expect(Buffer.from(after.rest).equals(Buffer.from(before.rest))).toBe(true);
    expect(after.out.length).toBe(before.out.length);
    expect(after.out.filter((t, i) => t !== before.out[i]).length).toBe(0);
  }
});

test('a light thing inside the whole one\'s file has the same triangles and pictures as in its own', async () => {
  await MeshoptDecoder.ready;
  // One with glass and something lit inside, one that shares nothing because its leaves were drawn anew, and a plain one.
  for (const name of ['vending', 'tree', 'shrine']) {
    const [whole, far] = ['', '-far'].map((end) => readFileSync(`public/props/${name}${end}.glb`));
    const both = await unpacked(bytes(wrap(join(whole, far))));
    const long = new Uint32Array(both, 12, 1)[0];
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(both, 20, long)));
    const light = json.meshes.pop();
    expect(light.name).toBe('far');
    // Its triangles again as a plain list, so that they can be read like any other.
    const lists: Uint8Array[] = [];
    let end = both.byteLength - 28 - long;
    for (const v of json.bufferViews) {
      const how = v.extensions?.EXT_meshopt_compression;
      if (!how) continue;
      const list = new Uint8Array(how.count * 4);
      MeshoptDecoder.decodeGltfBuffer(list, how.count, 4, new Uint8Array(both, 28 + long + how.byteOffset, how.byteLength), how.mode);
      Object.assign(v, { byteOffset: end, byteLength: list.length });
      end += list.length;
      lists.push(list);
    }
    const glb = (meshes: unknown[]): ArrayBuffer => {
      const text = Buffer.from(JSON.stringify({ ...json, meshes }).padEnd(Math.ceil(JSON.stringify({ ...json, meshes }).length / 4) * 4));
      const head = Buffer.alloc(28);
      head.writeUInt32LE(text.length, 12);
      return bytes(Buffer.concat([head.subarray(0, 20), text, head.subarray(20), Buffer.from(both, 28 + long), ...lists]));
    };
    expect(triangles(glb(json.meshes)).out).toEqual(triangles(bytes(whole)).out);
    expect(triangles(glb([light])).out).toEqual(triangles(bytes(far)).out);
    const pictures = (raw: ArrayBuffer): string[] => {
      const n = new Uint32Array(raw, 12, 1)[0], j = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 20, n)));
      return j.materials.flatMap((m: object) => [...JSON.stringify(m).matchAll(/"index":(\d+)/g)].map(([, t]) => {
        const { extensions, source } = j.textures[Number(t)];
        const v = j.bufferViews[j.images[source ?? extensions.EXT_texture_avif?.source ?? extensions.EXT_texture_webp.source].bufferView];
        return Buffer.from(raw, 28 + n + v.byteOffset, v.byteLength).toString('base64').slice(0, 400) + v.byteLength;
      }));
    };
    expect(pictures(both)).toEqual([...pictures(bytes(whole)), ...pictures(bytes(far))]);
  }
});
