/**
 * The boxes of a landmark that says itself what is solid (`stop`, `pillar` and `solid` in mason.ts): those too large for boxes.ts, and what lies under the ground.
 * node tools/landmarks/hard.ts foundry fort
 */
import { writeFileSync } from 'node:fs';
import { Mason } from './mason.ts';
import { lotFile } from './lot-file.ts';

for (const id of process.argv.slice(2)) {
  const m = new Mason();
  ((await import(`./towers/${id}.ts`)) as { build: (m: Mason) => void }).build(m);
  const net = (v: number): number => Math.round(v * 4) * 25, flat = new Set<string>(), lean: number[][] = [];
  for (const [x0, y0, z0, x1, y1, z1, u = 0, w = 0] of m.hard) {
    const b = [net(x0), Math.round(y0 * 100), net(z0), net(x1), Math.round(y1 * 100), net(z1)];
    // What is thinner than the net still stops a body.
    for (const k of [0, 2]) if (b[k] === b[k + 3]) b[k + 3] += 25;
    if (b[4] <= b[1]) continue;
    if (u || w) lean.push([...b, Math.round(u * 1e4), Math.round(w * 1e4)]); else flat.add(b.join(' '));
  }
  writeFileSync(`src/content/mile/lots/${id}.json`, lotFile([...flat].map((s) => s.split(' ').map(Number)), lean));
  console.log(`${id}: ${flat.size} boxes and ${lean.length} with a leaning top`);
}
