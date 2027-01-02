/** Eight moments of one walk on a sheet, and how far the feet slide: node tools/steps.ts [kind] [speed …]. Goes to out/steps. */
import { mkdirSync } from 'node:fs';
import { launch, openGame, serve, watchForProblems } from './browser.ts';

mkdirSync('out/steps', { recursive: true });
const [kind = 'bystander', ...speeds] = process.argv.slice(2);
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: 1500, height: 420 } });
const problems = watchForProblems(page);
await openGame(page, server.url, 'at=-2.9,0,17.4,180,0&set=fov:75');
for (const v of (speeds.length > 0 ? speeds : ['0.6', '1.3', '4.2']).map(Number)) {
  // 10 and 13 are the feet in B of src/render/figures.ts.
  const slid = await page.evaluate(([kind, v]) => {
    const t = window.telepath!;
    t.view.hands.root.visible = false;
    const ticks = 90;
    const w = t.stage(Array.from({ length: 8 }, (_, i) => ({ kind, at: [-6.6 + i * 1.05 - (v * ticks) / 60, 0, 20.6], yaw: -90 })));
    const crowd = t.view.crowd as unknown as { update(w: unknown, part: number, seconds: number): void; bodies: Map<number, { bones: { matrixWorld: { elements: number[] } }[]; feet: { side: number; tip: number; gait: { swung: number } }[] }> };
    w.people.forEach((p, i) => Object.assign(p, { vx: v, vz: 0, steps: i / 4 }));
    const last = new Map<string, [number, number]>();
    let [sum, most, n] = [0, 0, 0];
    for (let k = 0; k < ticks; k++) {
      w.tick++;
      for (const p of w.people) { p.x += v / 60; p.steps += v / 60 / Math.max(0.25, 0.62 * Math.sqrt(v)); }
      crowd.update(w, 1, 1000 + k / 60);
      if (k < 45) continue;
      [...crowd.bodies.values()].forEach((b, i) => b.feet.forEach((f, side) => {
        const key = `${i} ${side}`;
        // Bones are in the figure's own space, which faces along x here.
        const own = b.bones[side === 0 ? 10 : 13].matrixWorld.elements;
        const at = [w.people[i].x - own[14], own[12]];
        const before = last.get(key);
        if (f.gait.swung < 0 && Math.abs(f.tip) < 0.02) {
          if (before) { const d = Math.hypot(at[0] - before[0], at[1] - before[1]) * 60; sum += d; n++; most = Math.max(most, d); }
          last.set(key, [at[0], at[1]]);
        } else last.delete(key);
      }));
    }
    t.view.draw(w, { x: -2.9, y: 0.9, z: 17.4, yaw: Math.PI, pitch: -0.05, roll: 0 }, 1001.6);
    return { mean: sum / n, most, n };
  }, [kind, v] as const);
  console.log(`${v} m/s: a flat foot slides at ${slid.mean.toFixed(3)} m/s, ${slid.most.toFixed(3)} at most, ${slid.n} looks`);
  await page.screenshot({ path: `out/steps/${kind}-${v}.png` });
}
for (const p of new Set(problems)) console.error(p);
await Promise.all([browser.close(), server.close()]);
