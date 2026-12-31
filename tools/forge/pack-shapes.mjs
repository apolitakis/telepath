/** Squeezes shapes: better order for the graphics card, then meshopt. Reads out/forge/corner, writes the lab's assets. */
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer';

const [from = 'out/forge/corner', to = 'src/lab/art/forge/assets'] = process.argv.slice(2);
await MeshoptEncoder.ready;
const raw = readFileSync(`${from}/shapes.bin`);
const info = JSON.parse(readFileSync(`${from}/shapes.json`, 'utf8'));
const out = [];
let at = 0;
const put = (bytes) => {
  const start = at;
  const pad = (4 - (bytes.length % 4)) % 4;
  out.push(bytes, new Uint8Array(pad));
  at += bytes.length + pad;
  return [start, bytes.length];
};
const SIZES = { position: 8, normal: 4, uv: 8, tint: 4, light: 4, joints: 4, weights: 4 };
for (const s of info.shapes) {
  const index = new Uint32Array(raw.buffer.slice(raw.byteOffset + s.index, raw.byteOffset + s.index + s.faces * 12));
  const [remap, unique] = MeshoptEncoder.reorderMesh(index, true, true);
  s.index = put(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(index.buffer), index.length, 4, 'TRIANGLES'));
  for (const [name, size] of Object.entries(SIZES)) {
    if (s[name] === undefined) continue;
    const old = raw.subarray(s[name], s[name] + s.count * size);
    const next = new Uint8Array(unique * size);
    for (let i = 0; i < s.count; i++) if (remap[i] !== 0xffffffff) next.set(old.subarray(i * size, i * size + size), remap[i] * size);
    s[name] = put(MeshoptEncoder.encodeGltfBuffer(next, unique, size, 'ATTRIBUTES'));
  }
  s.count = unique;
}
writeFileSync(`${to}/shapes.bin`, Buffer.concat(out));
writeFileSync(`${to}/shapes.json`, JSON.stringify(info));
console.log(`${info.shapes.length} shapes, ${(at / 1e6).toFixed(1)} MB`);
