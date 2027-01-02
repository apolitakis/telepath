import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('shaders count places from the eye, so that nothing shakes far from the middle of the map', () => {
  const files = ['src/render', 'src/landmarks', 'src/lab/art/grow'].flatMap((d) => readdirSync(d, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => `${d}/${f}`));
  // Write projectionMatrix * vec4(mat3(viewMatrix) * (place - cameraPosition), 1.0) instead. See docs/WORLD.md.
  expect(files.filter((f) => f !== 'src/render/traffic.ts' && readFileSync(f, 'utf8').includes('projectionMatrix * viewMatrix *'))).toEqual([]);
});
