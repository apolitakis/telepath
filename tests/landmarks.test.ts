import { existsSync, readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { mile } from '../src/content/mile/index.ts';
import type { About } from '../src/landmarks/file.ts';
import { LANDMARKS } from '../src/landmarks/landmarks.ts';
import { opened } from '../src/landmarks/pack.ts';
import { Ground, Walker } from '../src/landmarks/walk.ts';

it.each(LANDMARKS)('$name has a floor under every place', async (l) => {
  const file = readFileSync(`art/landmarks/${l.id}.ktx2`);
  const { about, lists } = await opened<About>(new Uint8Array(file).buffer);
  const ground = new Ground(about, lists, l);
  for (const { who } of about.people) expect(existsSync(`public/people/${who}.glb`), `${who} exists`).toBe(true);
  for (const v of l.views) {
    if (v.around || v.name === 'The Arches') continue;
    const walker = new Walker(), eye = new Vector3(...(v.feet ?? v.at)).add(new Vector3(l.at[0], 0, l.at[1]));
    expect(walker.place(eye, ground), v.name).toBe(true);
    const from = walker.feet.y;
    const start = walker.feet.clone(), ends = [[0, 0], [3, 0], [0, 3], [-3, 0], [0, -3]].map(([x, z]) => {
      walker.feet.copy(start);
      for (let i = 0; i < 180; i++) walker.step(1 / 60, x, z, false, ground, eye);
      return walker.feet.clone();
    });
    expect(Math.abs(ends[0].y - from), v.name).toBeLessThan(0.3);
    expect(Math.max(...ends.map((e) => Math.hypot(e.x - start.x, e.z - start.z))), `${v.name}: room to walk`).toBeGreaterThan(0.5);
    if (process.env.WALKS) process.stdout.write(`${[l.id, v.name, from.toFixed(1), ends.slice(1).map((e) => `${Math.hypot(e.x - start.x, e.z - start.z).toFixed(1)}@${e.y.toFixed(1)}`).join('  ')].join(' ')}\n`);
  }
});

it('no house of the city stands half on the lot of a landmark', () => {
  for (const { name, at, half } of LANDMARKS) for (const h of mile().houses) {
    const wide = Math.min(h.x1, at[0] + half[0]) - Math.max(h.x0, at[0] - half[0]), deep = Math.min(h.z1, at[1] + half[1]) - Math.max(h.z0, at[1] - half[1]);
    if (wide <= 0.5 || deep <= 0.5) continue;
    const mid = [(h.x0 + h.x1) / 2 - at[0], (h.z0 + h.z1) / 2 - at[1]];
    expect(Math.abs(mid[0]) < half[0] + 1 && Math.abs(mid[1]) < half[1] + 1, `${name}: a house at ${mid}`).toBe(true);
  }
});
