/**
 * The keys of the powers and the wheel of powers, as they look and as they work: real key presses and a real mouse, pictures into out/keys.
 *
 *   node tools/keys.ts            WIDE=3440 HIGH=1440 node tools/keys.ts    on Alex's screen
 */
import { mkdirSync, rmSync } from 'node:fs';
import { launch, openGame, serve, watchForProblems } from './browser.ts';

const out = process.env.OUT ?? 'out/keys';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: Number(process.env.WIDE ?? 1280), height: Number(process.env.HIGH ?? 720) } });
page.setDefaultTimeout(150_000);
const problems = watchForProblems(page);
await openGame(page, server.url, process.argv[2] ?? 'map=plaza&situation=three&set=detail:0,towers:0,smoke:0,keys:2');

const shoot = async (name: string): Promise<void> => {
  await page.evaluate(() => window.telepath!.draw());
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${name}.png` });
};
const expect = async (what: string, is: () => boolean): Promise<void> => void ((await page.evaluate(is)) || problems.push(what));
/** As many frames as it takes for the keys to have been read. */
const beat = (): Promise<unknown> => page.evaluate(() => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))));

await page.evaluate(() => window.telepath!.step(30));
await shoot('standard');
await page.evaluate(() => {
  const { growth } = window.telepath!.world;
  growth.level = { focus: 1, force: 1, reach: 0, tempo: 0 };
  growth.strength = 'found';
  growth.moves = new Set();
});
await shoot('first-keepsakes');
for (const [name, page_] of [['controls', 'controls']] as const) {
  await page.evaluate((p) => window.telepath!.pages.show(p), page_);
  await shoot(name);
  await page.evaluate(() => window.telepath!.pages.show(null));
}
// Time is ours here, so the frames that the wheel needs are, too.
await page.evaluate(() => void (window.telepath!.controls.active = true));
await page.keyboard.down('Tab');
await beat();
await expect('Tab does not open the wheel', () => !document.querySelector<HTMLElement>('.ring')!.hidden);
await shoot('wheel');
await page.mouse.move(500, 300);
await page.mouse.move(560, 300);
await page.mouse.move(600, 320);
await page.mouse.move(630, 330);
await beat();
await shoot('wheel-pointed');
await page.keyboard.up('Tab');
await beat();
await expect('letting go of Tab does not close the wheel', () => document.querySelector<HTMLElement>('.ring')!.hidden);
await shoot('chosen');
await Promise.all([browser.close(), server.close()]);
for (const p of new Set(problems)) console.error(p);
console.log(out);
