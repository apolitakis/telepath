import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { openLight } from '../src/render/light-file.ts';
import { packLight } from '../tools/pack.ts';

it.each(['gray', 'gray-dress', 'gray-air'])('a build stores the light %s smaller and gives back every bit', async (name) => {
  const file = readFileSync(`public/light/${name}.ktx2`);
  const small = packLight(file);
  expect(small.length).toBeLessThan(file.length);
  const [was, is] = await Promise.all([file, small].map((f) => openLight(new Uint8Array(f).buffer)));
  expect(Buffer.compare(Buffer.from(is), Buffer.from(was))).toBe(0);
});
