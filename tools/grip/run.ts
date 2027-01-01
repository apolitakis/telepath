/**
 * How hands close around the guns.
 *
 *     node tools/grip/run.ts          pictures of every grip from six sides, into out/grips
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
for (const [name, files, holds] of [
  ['pistol', PISTOL, [{ hold: 'pistol', left: false }]],
  ['pistol-both', PISTOL, [{ hold: 'pistol', left: false }, { hold: 'pistolHelp', left: true }]],
  ['taken-both', ['gun'], [{ hold: 'taken', left: false }, { hold: 'takenHelp', left: true }]],
  ['magazine', ['pistol-mag'], [{ hold: 'magazine', left: true }]],
] as const) {
  await page.evaluate(([f, h]) => window.grip!.show([...f], [...h]), [files, holds] as const);
  await page.locator('canvas').screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${OUT}/${name}.png`);
}
await Promise.all([browser.close(), server.close()]);
