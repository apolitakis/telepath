/**
 * Finds floors, carpets and ceilings of a landmark that lie in the same plane and would flicker: node tools/landmarks/flicker.ts sail twist
 * It prints what they are made of, how much of both there is, and one place. Without names it looks at all of them.
 */
import { readFileSync } from 'node:fs';
import { LOTS } from '../../src/content/mile/lots.ts';
import type { About } from '../../src/landmarks/file.ts';
import { opened } from '../../src/landmarks/pack.ts';
import { SURFACE_NAMES } from '../../src/landmarks/surfaces.ts';

/** Squares of the net it looks through, in meters, and how close together two planes may lie. */
const [CELL, APART] = [0.1, 0.005];
const asked = process.argv.slice(2);
await Promise.all((asked.length ? asked : LOTS.map((l) => l.id)).map(async (id) => {
  const { about, lists } = await opened<About>(new Uint8Array(readFileSync(`art/landmarks/${id}.ktx2`)).buffer);
  const seen = new Map<string, { y: number; of: string }[]>(), found = new Map<string, { many: number; at: string }>();
  const flat = (name: string, to: (v: number[]) => number[]): void => {
    const [p, ix, n, pen, tint] = ['p', 'i', 'n', 'pen', 'tint'].map((k) => lists[`${name} ${k}`]);
    if (!ix) return;
    for (let k = 0; k < ix.length; k += 3) {
      if (Math.abs(n[ix[k] * 4 + 1]) < 125) continue;
      const [a, b, c] = [0, 1, 2].map((j) => to([0, 1, 2].map((q) => p[ix[k + j] * 3 + q] / 2048)));
      const turn = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      if (Math.abs(turn) < 1e-5) continue;
      const v = ix[k], of = `${about.sections[Number(/^section(\d+)/.exec(name)?.[1] ?? -1)]?.name ?? 'part'} ${SURFACE_NAMES[pen[v * 4] & 255]} ${[0, 1, 2].map((q) => (tint[v * 4 + q] & 255).toString(16).padStart(2, '0')).join('')}${n[v * 4 + 1] > 0 ? '' : ' below'}`;
      for (let i = Math.ceil(Math.min(a[0], b[0], c[0]) / CELL); i * CELL <= Math.max(a[0], b[0], c[0]); i++) for (let j = Math.ceil(Math.min(a[2], b[2], c[2]) / CELL); j * CELL <= Math.max(a[2], b[2], c[2]); j++) {
        const [x, z] = [i * CELL - a[0], j * CELL - a[2]], s = (x * (c[2] - a[2]) - (c[0] - a[0]) * z) / turn, t = ((b[0] - a[0]) * z - x * (b[2] - a[2])) / turn;
        if (s < 1e-4 || t < 1e-4 || s + t > 0.9999) continue;
        const y = a[1] + s * (b[1] - a[1]) + t * (c[1] - a[1]), key = `${i} ${j}`, list = seen.get(key);
        for (const o of list ?? []) if (o.of !== of && Math.abs(o.y - y) < APART && o.of.endsWith('below') === of.endsWith('below')) {
          const both = [o.of, of].toSorted().join('  +  '), f = found.get(both);
          if (f) f.many++; else found.set(both, { many: 1, at: `${(i * CELL).toFixed(1)}, ${y.toFixed(2)}, ${(j * CELL).toFixed(1)}` });
        }
        if (list) list.push({ y, of }); else seen.set(key, [{ y, of }]);
      }
    }
  };
  about.sections.forEach((_, i) => flat(`section${i}`, (v) => v));
  for (const [both, { many, at }] of [...found].toSorted((a, b) => b[1].many - a[1].many)) if (many * CELL * CELL > 0.3) console.log(`${id}: ${(many * CELL * CELL).toFixed(1)} m² of ${both} at ${at}`);
}));
