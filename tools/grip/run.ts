/**
 * How hands close around the guns.
 *
 *     node tools/grip/run.ts          pictures of every grip from six sides, into out/grips. Names after it take only those
 *     node tools/grip/run.ts solve    works them out again first, a minute. Needed after a change to the hand or a gun. Needs numpy and scipy
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, serve } from '../browser.ts';

const OUT = 'out/grips';
mkdirSync(OUT, { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 1300, height: 720 } });
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto(`${server.url}tools/grip/index.html`);
  await page.waitForFunction(() => window.grip !== undefined, null, { timeout: 60_000 });
  return page;
};
if (process.argv[2] === 'solve') {
  const page = await open();
  writeFileSync(`${OUT}/shapes.json`, JSON.stringify(await page.evaluate(() => window.grip!.shapesOut())));
  await page.close();
  execFileSync('python3', ['tools/grip/solve.py'], { stdio: 'inherit' });
}
const page = await open();
const PISTOL = ['pistol', 'pistol-slide', 'pistol-mag'];
const only = process.argv.slice(2).filter((a) => a !== 'solve');
const two = (name: 'pistol' | 'taken' | 'revolver' | 'dart' | 'shotgun' | 'carbine' | 'rifle') => [{ hold: name, left: false }, { hold: `${name}Help`, left: true }] as const;
for (const [name, files, holds, big, z] of [
  ['pistol', PISTOL, two('pistol'), 1, 0],
  ['taken', ['gun'], two('taken'), 1.3, -0.05],
  ['revolver', ['revolver', 'revolver-drum', 'revolver-hammer'], two('revolver'), 1, 0],
  ['dart', ['dart', 'dart-barrel'], two('dart'), 1, 0],
  ['twins', ['twin', 'twin-bolt'], [{ hold: 'twins', left: false }], 1, 0],
  ['shotgun', ['shotgun', 'shotgun-pump'], two('shotgun'), 1.5, -0.17],
  ['carbine', ['carbine', 'carbine-mag', 'carbine-bolt'], two('carbine'), 1.4, -0.11],
  ['rifle', ['rifle', 'rifle-bolt', 'rifle-mag'], two('rifle'), 1.4, -0.11],
  ['magazine', ['pistol-mag'], [{ hold: 'magazine', left: true }], 1, 0],
  ['carbineMag', ['carbine-mag'], [{ hold: 'carbineMag', left: true }], 1, -0.11],
  ['rifleMag', ['rifle-mag'], [{ hold: 'rifleMag', left: true }], 1, -0.11],
  ['bolt', ['rifle', 'rifle-bolt'], [{ hold: 'bolt', left: false }], 1, 0],
  ['loader', ['revolver-loader', 'revolver-rounds'], [{ hold: 'loader', left: true }], 1, 0],
] as const) {
  if (only.length > 0 && !(only as string[]).includes(name)) continue;
  await page.evaluate(([f, h, b, at]) => window.grip!.show([...f], [...h], b, at), [files, holds, big, z] as const);
  await page.locator('canvas').screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${OUT}/${name}.png`);
}
await Promise.all([browser.close(), server.close()]);
