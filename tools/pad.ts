/**
 * Goes through the game with a pretend controller and nothing else, in real time, and says what it couldn't do.
 * After adding a page, a choice or a button. Pictures in out/pad.
 *
 *   node tools/pad.ts
 */
import { mkdirSync, rmSync } from 'node:fs';
import { launch, pretendPad, serve, watchForProblems } from './browser.ts';
import { PAD, type PadButton } from '../src/ui/prompts.ts';

const out = 'out/pad';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const problems = watchForProblems(page);
const since = Date.now();

/** A thumb: down for a few frames, since this machine draws few of them. */
const hold = (name: PadButton, down: boolean): Promise<void> => page.evaluate(([b, d]) => window.pretend!.hold(b as number, d as boolean), [PAD.indexOf(name), down]);
const frames = (n: number): Promise<void> => page.evaluate((n) => new Promise<void>((done) => {
  const next = (): void => void (n-- > 0 ? requestAnimationFrame(next) : done());
  next();
}), n);
async function tap(...names: PadButton[]): Promise<void> {
  for (const name of names) {
    await hold(name, true);
    await frames(2);
    await hold(name, false);
    await frames(2);
  }
}
const move = (x: number, y: number): Promise<void> => page.evaluate(([x, y]) => window.pretend!.move(x, y), [x, y]);
const aim = (x: number, y: number): Promise<void> => page.evaluate(([x, y]) => window.pretend!.aim(x, y), [x, y]);
let n = 0;
/** Drawing in software takes a second a frame, so the city is only drawn for pictures. */
const draws = (on: boolean): Promise<void> => page.evaluate((on) => {
  const { view } = window.telepath!;
  if (on) delete (view as { draw?: unknown }).draw;
  else view.draw = () => {};
}, on);
async function shot(name: string): Promise<void> {
  await draws(true);
  await frames(2);
  await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${name}.png`, timeout: 120_000 });
  await draws(false);
}
async function until(what: string, done: string, ms = 40_000): Promise<void> {
  const ok = await page.waitForFunction(new Function(`return ${done}`) as () => boolean, null, { timeout: ms }).then(() => true, () => false);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}, ${((Date.now() - since) / 1000).toFixed(0)} s`);
  if (!ok) {
    problems.push(what);
    await shot('failed');
  }
}
/** Down the page to a row, by its name. */
async function to(label: string): Promise<void> {
  for (let i = 0; i < 24; i++) {
    if (await page.evaluate((l) => document.querySelector('.on.row, .on.main, .on.back')?.textContent?.startsWith(l), label)) return;
    await tap('down');
  }
  problems.push(`no way to ${label}`);
}

await pretendPad(page);
await page.goto(`${server.url}?set=detail:0,smoke:0,towers:0,crowd:0&situation=three`);
await until('the title is there', 'window.telepath && document.querySelector(".title")', 240_000);
await draws(false);
await tap('down');
await until('the prompts turn to the controller', 'window.telepath.controls.device === "xbox"');
await shot('title');
await to('Settings');
await tap('south', 'rb');
await until('the controller is named', '[...document.querySelectorAll(".row")].some((r) => r.textContent === "ControllerXbox")');
await shot('settings');
await tap('east');
await until('the right button leads back', 'window.telepath.pages.open === "title"');
await tap('menu');
await until('Menu starts the game', 'window.telepath.controls.active', 90_000);

await tap('r3');
await until('a tap crouches', 'window.telepath.world.player.low > 0.9');
await tap('r3');
await until('another stands up', 'window.telepath.world.player.low < 0.1');
await hold('lb', true);
await until('the left shoulder slows time', 'window.telepath.world.powers.slow > 0.9');
await hold('lb', false);
await frames(2);

const focus = await page.evaluate(() => window.telepath!.world.player.lift);
await tap('rb');
await until('a tap of the right shoulder bursts', `window.telepath.world.player.lift < ${focus} - 0.05`);
await frames(12);
await hold('rb', true);
await until('holding it streams', 'window.telepath.world.powers.flow?.t > 0');
await shot('stream');
await hold('rb', false);
await until('letting go ends it', 'window.telepath.world.powers.flow === null');

await hold('right', true);
await until('holding the cross brings the guns', 'window.telepath.world.arm.shelves');
await aim(-0.75, -0.66);
await until('the stick points at one', 'window.telepath.world.arm.shelves?.pick === "pistol"');
await frames(6);
await shot('shelves');
await aim(0, 0);
await hold('right', false);
await until('letting go takes it', 'window.telepath.world.arm.out && window.telepath.world.arm.kind === "pistol"');
await until('and the eyes go back', 'Math.abs(window.telepath.world.player.yaw - window.telepath.controls.yaw) < 0.01');
await frames(8);
const rounds = await page.evaluate(() => window.telepath!.world.arm.rounds);
await hold('rt', true);
await until('the trigger fires', `window.telepath.world.arm.rounds < ${rounds}`);
await hold('rt', false);
await frames(10);
await tap('west');
await until('the left button loads', `window.telepath.world.arm.rounds >= ${rounds}`);
await tap('right');
await until('a tap on the cross puts it away', '!window.telepath.world.arm.out');

await hold('south', true);
await until('the lowest button leaps', 'window.telepath.world.player.vy > 3');
await hold('south', false);
await frames(3);
await tap('south');
await until('and flies in mid-air', 'window.telepath.world.player.flying');
await move(0, 1);
await aim(0, 0.5);
await frames(4);
await aim(0, 0);
await tap('l3');
await until('pressing the left stick boosts', 'window.telepath.world.player.running');
await shot('flying');
await move(0, 0);
await hold('r3', true);
await until('the right stick comes down', '!window.telepath.world.player.flying', 90_000);
await hold('r3', false);

await tap('view');
await until('View opens the map', 'document.querySelector(".citymap:not([hidden])")');
await move(0.6, 0.6);
await hold('rt', true);
await frames(6);
await move(0, 0);
await hold('rt', false);
await frames(4);
await tap('south');
// The plaza's map has nothing to pick, and must not mind the press.
await frames(4);
await tap('west');
await shot('map');
await tap('east');
await until('the right button closes the map', 'window.telepath.controls.active && !document.querySelector(".citymap:not([hidden])")');

await tap('down');
await until('the cross makes a clip', 'document.querySelector("img.film")', 90_000);
await to('Add Note');
await tap('south');
await until('a note can be typed', 'document.querySelector(".typing")');
await tap('south', 'right', 'south', 'north', 'down', 'south', 'up', 'up', 'south');
await shot('typing');
await tap('menu');
await until('and it lies in the clip', 'document.querySelector(".clip textarea")?.value.length > 3');
await shot('clip');
await to('Resume');
await tap('south');
await until('the game goes on', 'window.telepath.controls.active');

await tap('menu');
await to('Debug Menu');
await tap('south');
await until('the pause menu opens the debug menu', 'window.telepath.pages.open === "lab"');
await to('Add Feedback Note');
await tap('south', 'south', 'menu');
await until('a feedback note is kept', 'window.telepath.controls.active && JSON.parse(localStorage["telepath.notes"] ?? "[]").length === 1');
await tap('menu');
await to('Delete Feedback Notes');
await shot('pause');
await tap('south');
await until('and can be deleted', '!localStorage["telepath.notes"]');
await to('Powers');
await tap('south', 'rb');
await until('the powers have their pages', 'window.telepath.pages.open === "powers" && [...document.querySelectorAll(".row")].some((r) => r.textContent.startsWith("Wall Run"))');
await shot('powers');
await tap('east');
await tap('east');
await until('the right button resumes', 'window.telepath.controls.active');
await page.evaluate(() => (navigator.getGamepads = () => []));
await until('a lost controller pauses', 'window.telepath.pages.open === "pause"');
await shot('lost');

await Promise.all([browser.close(), server.close()]);
for (const p of new Set(problems)) console.error(`Controller: ${p}`);
if (problems.length > 0) process.exit(1);
console.log('Everything can be done with a controller');
