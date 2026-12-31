/**
 * Screenshots, always the same for the same code. Files go to out/shots.
 *
 *   npm run shot                         every scene in tools/scenes.ts
 *   npm run shot -- plaza roofs          only these
 *   npm run shot -- plaza --strip 8      8 frames in a row of its last step, to judge motion. --every 3 ticks
 *   npm run shot -- "at=3,0,4,90,0" --ticks 60
 *   npm run shot -- plaza --with look=coral --width 960
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { launch, openGame, serve, watchForProblems } from './browser.ts';
import { SCENES, type Scene } from './scenes.ts';

const OUT = 'out/shots';
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    ticks: { type: 'string', default: '30' },
    strip: { type: 'string' },
    every: { type: 'string', default: '3' },
    width: { type: 'string', default: '1280' },
    with: { type: 'string', default: '' },
  },
});
const wanted: [string, Scene][] = (positionals.length ? positionals : Object.keys(SCENES)).map((name) => {
  if (SCENES[name]) return [name, SCENES[name]];
  if (name.includes('=')) return [name.replace(/[^\w-]+/g, '_').slice(0, 60), { query: name, steps: [[Number(values.ticks)]] }];
  throw new Error(`No scene "${name}". There are: ${Object.keys(SCENES).join(', ')}`);
});

mkdirSync(OUT, { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const width = Number(values.width);
const viewport = { width, height: Math.round((width * 9) / 16) };
let failed = false;

async function shoot(name: string, scene: Scene): Promise<void> {
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(120_000);
  const problems = watchForProblems(page);
  await openGame(page, server.url, values.with ? `${scene.query}&${values.with}` : scene.query);
  const steps = scene.steps ?? [[10]];
  const suffix = values.with && `-${values.with.replace(/[^\w-]+/g, '_')}`;
  if (scene.before) await page.evaluate(`(${scene.before.toString()})(window.telepath.world)`);
  if (scene.page) await page.evaluate((which) => window.telepath!.pages.show(which), scene.page);
  const go = (ticks: number, input = {}): Promise<void> => page.evaluate(([n, i]) => window.telepath!.step(n, i), [ticks, input] as const);
  for (const [ticks, input] of values.strip ? steps.slice(0, -1) : steps) await go(ticks, input);
  if (values.strip) {
    const [, input] = steps.at(-1)!;
    for (let i = 0; i < Number(values.strip); i++) {
      await go(Number(values.every), input);
      await page.evaluate(() => window.telepath!.draw());
      await page.screenshot({ path: `${OUT}/${name}${suffix}-strip-${String(i).padStart(2, '0')}.png` });
    }
    console.log(`${OUT}/${name}${suffix}-strip.jpg`);
  } else {
    await page.evaluate(() => window.telepath!.draw());
    const path = `${OUT}/${name}${suffix}.png`;
    await page.screenshot({ path });
    const s = await page.evaluate(() => window.telepath!.stats());
    console.log(`${path}  tick ${s.tick}, ${s.calls} draws, ${Math.round(s.triangles / 1000)}k triangles`);
  }
  for (const p of new Set(problems)) console.error(`  ${name}: ${p}`);
  failed ||= problems.length > 0;
  if (values.strip) execFileSync('montage', [...Array.from({ length: Number(values.strip) }, (_, i) => `${OUT}/${name}${suffix}-strip-${String(i).padStart(2, '0')}.png`), '-tile', '3x', '-geometry', '640x+2+2', '-quality', '88', `${OUT}/${name}${suffix}-strip.jpg`]);
  await page.close();
}

const AT_ONCE = 3;
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let job = wanted.shift(); job; job = wanted.shift()) await shoot(...job);
}));
await Promise.all([browser.close(), server.close()]);
process.exit(failed ? 1 : 0);
