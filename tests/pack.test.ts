import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { unpacked } from '../src/render/files.ts';
import { wrap } from '../tools/pack.ts';

const bytes = (b: Buffer): ArrayBuffer => new Uint8Array(b).buffer;

test('a squeezed model comes back the same, and a plain one is left alone', async () => {
  const model = readFileSync('public/props/bowl.glb');
  const small = wrap(model);
  expect(small.length).toBeLessThan(model.length);
  expect(small.length).toBe(small.readUInt32LE(8));
  expect(await unpacked(bytes(small))).toHaveProperty('byteLength', model.length);
  expect(Buffer.from(await unpacked(bytes(model))).equals(model)).toBe(true);
});

/** Every corner of every triangle: place, direction and texture, whatever order the corners are kept in. */
function corners(raw: ArrayBuffer): { rest: Uint8Array; out: Float32Array } {
  const long = new Uint32Array(raw, 12, 1)[0];
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 20, long)));
  const bin = raw.slice(28 + long);
  const out: number[] = [];
  const used = new Set<number>();
  const get = (i: number): { a: { count: number; componentType: number }; data: Float32Array | Int8Array | Uint16Array | Uint32Array; wide: number } => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    used.add(a.bufferView);
    const Kind = { 5126: Float32Array, 5120: Int8Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType as 5126];
    const data = new Kind(bin, v.byteOffset, v.byteLength / Kind.BYTES_PER_ELEMENT);
    return { a, data, wide: data.length / a.count };
  };
  for (const m of json.meshes) for (const p of m.primitives) {
    const parts = [p.attributes.POSITION, p.attributes.NORMAL, p.attributes.TEXCOORD_0].map(get);
    for (const i of get(p.indices).data) for (const { data, wide } of parts) for (let k = 0; k < wide; k++) out.push(data[i * wide + k]);
  }
  const pictures = json.bufferViews.filter((_: unknown, i: number) => !used.has(i)).flatMap((v: { byteOffset: number; byteLength: number }) => [...new Uint8Array(bin, v.byteOffset, v.byteLength)]);
  return { rest: Uint8Array.from(pictures), out: Float32Array.from(out) };
}

test('every corner of a squeezed model is where it was, to a tenth of a hair', async () => {
  for (const name of ['bowl', 'canbin-far']) {
    const model = readFileSync(`public/props/${name}.glb`);
    const before = corners(bytes(model)), after = corners(await unpacked(bytes(wrap(model))));
    expect(Buffer.from(after.rest).equals(Buffer.from(before.rest))).toBe(true);
    expect(after.out.length).toBe(before.out.length);
    let worst = 0;
    after.out.forEach((x, i) => { worst = Math.max(worst, Math.abs(x - before.out[i])); });
    expect(worst).toBeLessThan(0.00004);
  }
});
