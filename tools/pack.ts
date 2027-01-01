/** Squeezes the models of a finished build. They keep their names and stay whole files, and `src/render/files.ts` unpacks them. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const pad = (b: Buffer, to: number, by: string): Buffer => Buffer.concat([b, Buffer.alloc(-b.length & (to - 1), by)]);

/** A model file that holds nothing but another one, squeezed. */
export function wrap(model: Buffer): Buffer {
  const small = gzipSync(model, { level: 9 });
  const json = pad(Buffer.from(JSON.stringify({ asset: { version: '2.0' }, buffers: [{ byteLength: small.length }], extras: { packed: small.length } })), 4, ' ');
  const bin = pad(small, 4, '\0');
  const head = Buffer.alloc(20);
  [0x46546c67, 2, 28 + json.length + bin.length, json.length, 0x4e4f534a].forEach((n, i) => head.writeUInt32LE(n, i * 4));
  const middle = Buffer.alloc(8);
  [bin.length, 0x004e4942].forEach((n, i) => middle.writeUInt32LE(n, i * 4));
  return Buffer.concat([head, json, middle, bin]);
}

export function packModels(dir: string): void {
  for (const f of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!f.isFile() || !f.name.endsWith('.glb')) continue;
    const path = `${f.parentPath}/${f.name}`;
    const model = readFileSync(path);
    const small = wrap(model);
    if (small.length < model.length * 0.97) writeFileSync(path, small);
  }
}
