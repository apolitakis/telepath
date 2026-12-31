import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/** Exactly specified by the language, so identical in every browser. */
const SAFE_MATH = new Set(['PI', 'abs', 'ceil', 'floor', 'fround', 'imul', 'max', 'min', 'round', 'sign', 'sqrt', 'trunc']);

const files = readdirSync('src/sim', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));

it.each(files)('src/sim/%s stays deterministic and self-contained', (file) => {
  const code = readFileSync(`src/sim/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  for (const [, name] of code.matchAll(/\bMath\.(\w+)/g)) {
    expect(SAFE_MATH, `Math.${name} can differ between browsers. Use src/sim/math.ts or an Rng`).toContain(name);
  }
  expect(code, 'the simulation has no clock of its own').not.toMatch(/\bDate\b|\bperformance\b/);
  expect(code, '** can differ between browsers').not.toMatch(/\*\*/);
  const depth = file.split('/').length;
  for (const [, path] of code.matchAll(/from '([^']+)'/g)) {
    const climbs = path.split('/').filter((p) => p === '..').length;
    expect(path.startsWith('.') && climbs < depth, `imports ${path}, which is outside src/sim`).toBe(true);
  }
});
