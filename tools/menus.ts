/**
 * Pictures of every menu and of a lesson, to read the words and judge the layout.
 *
 *   node tools/menus.ts            into out/menus
 *   node tools/menus.ts xbox       with a controller's buttons
 *   WIDE=3440 HIGH=1440 node tools/menus.ts    on Alex's screen
 */
import { mkdirSync, rmSync } from 'node:fs';
import { launch, openGame, serve, watchForProblems } from './browser.ts';

const device = process.argv[2] ?? 'keys';
const out = process.env.OUT ?? 'out/menus';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: Number(process.env.WIDE ?? 1280), height: Number(process.env.HIGH ?? 720) }, deviceScaleFactor: Number(process.env.SCALE ?? 1) });
page.setDefaultTimeout(150_000);
const problems = watchForProblems(page);
await openGame(page, server.url, 'set=detail:0,towers:0,smoke:0');
await page.evaluate((d) => {
  const { controls } = window.telepath!;
  controls.device = d as typeof controls.device;
  controls.onDevice!();
  window.telepath!.draw();
}, device);

let n = 0;
async function shoot(name: string): Promise<void> {
  await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${name}.png` });
}
// Time stands still here, so each page needs a frame drawn behind it, which also hides what only shows in play.
const show = (name: string): Promise<void> => page.evaluate((p) => {
  window.telepath!.pages.show(p as never);
  window.telepath!.draw();
}, name);

await page.evaluate(() => void (window.telepath!.pages.cause = 'You fell 84 m'));
for (const name of ['title', 'pause', 'powers', 'settings', 'controls', 'lab', 'over']) {
  await show(name);
  await shoot(name);
  const tabs = { powers: 3, settings: 5 }[name];
  if (!tabs) continue;
  // Each tab after the first.
  for (let i = 1; i < tabs; i++) {
    await page.evaluate(() => window.telepath!.pages.turn(1));
    await shoot(`${name}-${i + 1}`);
  }
  await page.evaluate(() => window.telepath!.pages.turn(1));
}
// A lesson in play, and what a stand offers.
await page.evaluate(() => window.telepath!.pages.onGo());
await page.evaluate(() => {
  window.telepath!.step(30);
  window.telepath!.draw();
});
await shoot('lesson');

await Promise.all([browser.close(), server.close()]);
for (const p of new Set(problems)) console.error(p);
console.log(out);
