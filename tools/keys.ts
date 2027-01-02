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

await page.evaluate(() => window.telepath!.step(30));
await shoot('standard');
await page.evaluate(() => {
  const { growth } = window.telepath!.world;
  growth.level = { focus: 1, force: 1, reach: 0, tempo: 0 };
  growth.strength = 'found';
  growth.moves = new Set();
});
await shoot('first-keepsakes');
await page.evaluate(() => window.telepath!.pages.show('controls'));
await shoot('controls');
await page.close();

// From here on in real time, with real keys: a slow machine draws two frames a second, and that is enough.
const live = await browser.newPage({ viewport: { width: 640, height: 360 } });
live.setDefaultTimeout(150_000);
problems.push(...watchForProblems(live));
await live.goto(`${server.url}?play&mute&map=plaza&situation=three&set=detail:0,smoke:0,towers:0,growth:2,quality:0`);
await live.waitForFunction(() => window.telepath?.controls.active === true && window.telepath.world.tick > 20);
const until = (what: string, done: () => boolean): Promise<void> => live.waitForFunction(done, null, { timeout: 30_000 }).then(() => {}, () => void problems.push(what));
await live.mouse.click(320, 180);
await live.keyboard.down('Tab');
await until('Tab does not open the wheel', () => !document.querySelector<HTMLElement>('.ring')!.hidden);
await live.mouse.move(330, 180);
await live.mouse.move(360, 185);
await live.mouse.move(480, 200);
await until('the mouse does not point on the wheel', () => document.querySelector('.hub b')?.textContent === 'Stream');
await live.screenshot({ path: `${out}/wheel.png` });
await live.keyboard.up('Tab');
await until('letting go of Tab does not choose', () => document.querySelector<HTMLElement>('.ring')!.hidden && window.telepath!.controls.quick === 'pour');
await live.mouse.down({ button: 'middle' });
await until('the middle mouse button does not cast what was chosen', () => (window.telepath!.world.powers.flow?.t ?? 0) > 0);
await live.screenshot({ path: `${out}/quick-cast.png` });
await live.mouse.up({ button: 'middle' });
await until('the Stream does not end', () => window.telepath!.world.powers.flow === null);
await live.keyboard.down('ControlLeft');
await live.keyboard.down('KeyS');
await until('Control does not crouch', () => window.telepath!.world.player.low > 0.9 && window.telepath!.world.player.strode > 0.5);
await live.keyboard.up('KeyS');
await live.keyboard.up('ControlLeft');
await live.keyboard.down('ArrowUp');
await until('the arrow does not bring the guns', () => window.telepath!.world.arm.shelves !== null);
await live.keyboard.up('ArrowUp');
await live.keyboard.press('Backquote');
await until('the key under Esc does not open the debug menu', () => window.telepath!.pages.open === 'lab');
await Promise.all([browser.close(), server.close()]);
for (const p of new Set(problems)) console.error(p);
console.log(out);
