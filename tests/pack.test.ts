import { expect, test } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { unpacked } from '../src/render/files.ts';
import { bare, wrap } from '../tools/pack.ts';

const bytes = (b: Buffer): ArrayBuffer => new Uint8Array(b).buffer;

test('a squeezed model comes back the same, and a plain one is left alone', async () => {
  const model = readFileSync('public/props/bowl.glb');
  const small = wrap(model);
  expect(small.length).toBeLessThan(model.length);
  expect(small.length).toBe(small.readUInt32LE(8));
  expect(await unpacked(bytes(small))).toHaveProperty('byteLength', model.length);
  expect(Buffer.from(await unpacked(bytes(model))).equals(model)).toBe(true);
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

test('a light thing wears the pictures of the whole one, and the build leaves its own out', () => {
  const read = (b: Buffer): { materials: { name: string }[]; images?: unknown } => JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  // Everything but the number of each picture.
  const like = (m: { name: string }): string => JSON.stringify(m, (k, v: unknown) => (k === 'index' ? undefined : v));
  for (const far of readdirSync('public/props').filter((f) => f.endsWith('-far.glb'))) {
    const [light, whole] = [far, far.replace('-far', '')].map((f) => readFileSync(`public/props/${f}`));
    const all = read(whole).materials;
    for (const m of read(light).materials) expect(all.filter((a) => a.name === m.name).map(like), far).toContain(like(m));
  }
  const far = readFileSync('public/props/vending-far.glb');
  const plain = bare(far, readFileSync('public/props/vending.glb'));
  expect(read(plain).images).toBeUndefined();
  expect(triangles(bytes(plain)).out).toEqual(triangles(bytes(far)).out);
  expect(bare(far, readFileSync('public/props/bowl.glb'))).toBe(far);
});
