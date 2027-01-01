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
  expect(Buffer.from(await unpacked(bytes(small))).equals(model)).toBe(true);
  expect(Buffer.from(await unpacked(bytes(model))).equals(model)).toBe(true);
});
