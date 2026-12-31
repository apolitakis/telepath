/** Every pose of the hands on one sheet, to judge them: node tools/poses.ts [pose ...]. Files go to out/poses. */
import { mkdirSync } from 'node:fs';
import { launch, openGame, serve, watchForProblems } from './browser.ts';

mkdirSync('out/poses', { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const problems = watchForProblems(page);
await openGame(page, server.url, 'at=6,0,14,18,0');
const names = process.argv.length > 2 ? process.argv.slice(2) : await page.evaluate(() => Object.keys(window.telepath!.poses));
for (const name of names) {
  await page.evaluate((n) => {
    const { view, poses } = window.telepath!;
    for (const hand of [view.hands.left, view.hands.right]) hand.snap(poses[n]);
    window.telepath!.step(1);
    window.telepath!.draw();
  }, name);
  await page.screenshot({ path: `out/poses/${name}.png` });
}
for (const p of new Set(problems)) console.error(p);
await Promise.all([browser.close(), server.close()]);
