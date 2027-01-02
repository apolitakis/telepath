/**
 * Opens the built page the way a player would, and plays for a moment with real keys and with a
 * pretend controller. Fails on any error or warning, if the picture is blank, if time doesn't move, or if it draws too much.
 */
import { preview } from 'vite';
import { launch, pretendPad, watchForProblems } from './browser.ts';

/**
 * The street is drawn twice: once for the eye, once for what lies in the puddles. With its garden, terrace and furnished bank the plaza
 * stands at 512 draws and 9.02 million triangles where a quick machine stops walking, and a slow one walks on to where it shows less.
 */
const MAX_DRAWS = 560;
const MAX_TRIANGLES = 9_500_000;
/** Most of it is the crossing itself. The streets around it stand at 9 to 14 million. */
const MAX_ON_THE_CROSSING = 21_000_000;
/** Nothing here is looked at, so keep the pictures cheap. */
const viewport = { width: 320, height: 200 };
/** As strict as the private page, whose browser blocks anything that isn't a file of its own. */
const policy = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:";
/** Without a graphics card the first picture of the city takes up to a minute, and each one after it two seconds. */
const PATIENCE = 150_000;
const server = await preview({ preview: { port: 0, open: false, headers: { 'Content-Security-Policy': policy } }, logLevel: 'error' });
const url = server.resolvedUrls!.local[0];
const browser = await launch();
/** Said at once too, since each failed wait takes minutes and a run that is stopped early would say nothing. */
const problems: string[] = new Proxy([] as string[], {
  set(list, key, value) {
    if (key !== 'length') console.error(`Smoke, so far: ${String(value)}`);
    return Reflect.set(list, key, value);
  },
});

async function withKeys(): Promise<void> {
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(PATIENCE);
  // This one plays in the city. The controller plays as somebody new, who starts on the roof.
  const seen = watchForProblems(page);
  const until = (what: string, done: () => unknown): Promise<void> =>
    page.waitForFunction(done, null, { timeout: PATIENCE }).then(() => {}, () => void problems.push(what));
  await page.goto(`${url}?map=plaza&set=detail:0,towers:0&lesson=none`);
  await until('the title does not show', () => document.querySelector('.title') !== null);
  await page.click('.main');
  await until('a click does not start the game', () => window.telepath?.controls.active === true);
  if (!(await page.evaluate(() => document.pointerLockElement !== null))) problems.push('the mouse is not caught');
  const from = await page.evaluate(() => window.telepath!.world.player.z);
  await page.keyboard.down('KeyW');
  await until('time does not move', () => window.telepath!.world.tick > 40);
  await until('W does not walk', new Function(`return window.telepath.world.player.z < ${from - 1}`) as () => boolean);
  const yaw = await page.evaluate(() => window.telepath!.controls.yaw);
  await page.mouse.move(200, 100);
  await page.mouse.move(260, 100);
  await until('the mouse does not turn the view', new Function(`return window.telepath.controls.yaw !== ${yaw}`) as () => boolean);
  await page.keyboard.press('BracketRight');
  await until('] does not move the sun', () => window.telepath!.clock.time === 0 && window.telepath!.clock.hour > 22.3);
  await page.keyboard.press('BracketLeft');
  await until('[ does not move it back', () => window.telepath!.clock.time === 6);
  if ((await page.screenshot({ path: 'out/smoke.png' })).length < 20_000) problems.push('the picture looks blank');
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyP');
  await until('P makes no clip', () => (document.querySelector('img.film') as HTMLImageElement | null)?.naturalWidth === 480);
  // A note is only words: none of its letters is a key of the game.
  await page.keyboard.type('wrong p, m and g');
  if (!(await page.evaluate(() => document.querySelector('textarea')?.value === 'wrong p, m and g' && window.telepath!.pages.open === 'clip'))) problems.push('typing under a clip does something else');
  // Browsers refuse the mouse for a second after letting go of it.
  await until('the clip does not let go', () => window.telepath!.controls.active || void window.telepath!.pages.onGo());
  // It lends the mouse only for a few seconds after a key, and on a slow machine those are over by now.
  await page.keyboard.press('KeyW');
  await until('the mouse is not caught again after the clip', () => document.pointerLockElement !== null);
  // Caught and let go within one frame, the browser tells the page of neither, and this would wait for nothing.
  await page.evaluate(() => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))));
  await page.evaluate(() => document.exitPointerLock());
  await until('letting go of the mouse does not pause', () => document.querySelector('.rows') !== null);
  // Settings lie one level down: Enter opens them, E goes to the next tab, and Esc leads back up, not into the game.
  for (let i = 0; i < 9 && !(await page.evaluate(() => document.querySelector('.row.on')?.textContent?.startsWith('Settings'))); i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await until('Enter does not open the settings', () => document.querySelector('.tabs') !== null);
  await page.keyboard.press('KeyE');
  await until('E does not change the tab', () => window.telepath!.pages.tab === 'Controls');
  // A menu ignores Esc for a fifth of a second after it opens, and a quick machine gets here sooner than that.
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  await until('Esc does not lead back to the pause menu', () => window.telepath!.pages.open === 'pause' && !window.telepath!.controls.active);
  // Esc closes the menu too, also in a browser that keeps the mouse for a while after it.
  await page.evaluate(() => {
    const real = HTMLElement.prototype.requestPointerLock;
    let kept = 2;
    HTMLElement.prototype.requestPointerLock = function (how) {
      return kept-- > 0 ? Promise.reject(new DOMException('Too soon', 'SecurityError')) : real.call(this, how);
    };
  });
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await until('Esc does not close the menu', () => window.telepath!.controls.active && document.querySelector('.rows') === null);
  const turned = await page.evaluate(() => window.telepath!.controls.yaw);
  await page.mouse.move(150, 100);
  await page.mouse.move(210, 100);
  await until('after Esc the mouse does not turn the view', new Function(`return window.telepath.controls.yaw !== ${turned}`) as () => boolean);
  await page.keyboard.press('KeyW');
  await until('after Esc the mouse is not caught again', () => document.pointerLockElement !== null);
  await page.keyboard.press('Tab');
  await until('Tab does not open the powers', () => document.querySelector('.lab') !== null);
  const s = await page.evaluate(() => window.telepath!.stats());
  if (s.calls > MAX_DRAWS) problems.push(`${s.calls} draw calls, over ${MAX_DRAWS}`);
  if (s.triangles > MAX_TRIANGLES) problems.push(`${s.triangles} triangles, over ${MAX_TRIANGLES}`);
  problems.push(...new Set(seen));
}

async function withAController(): Promise<void> {
  const page = await browser.newPage({ viewport });
  const seen = watchForProblems(page);
  const until = (what: string, done: () => boolean): Promise<void> =>
    page.waitForFunction(done, null, { timeout: PATIENCE }).then(() => {}, () => void problems.push(`controller: ${what}`));
  const tap = (button: number): Promise<void> => page.evaluate((b) => window.pretend!.tap(b), button);
  await pretendPad(page);
  await page.goto(`${url}?map=plaza&lesson=basics&set=detail:0,smoke:0,towers:0`);
  await until('the title does not show', () => document.querySelector('.title') !== null);
  await tap(0);
  await tap(0);
  await until('the lowest button does not start the game', () => window.telepath?.controls.active === true);
  await page.evaluate(() => window.pretend!.move(0, 1));
  await until('the tutorial does not start on the roof', () => window.telepath!.world.player.y > 10);
  await until('the left stick does not walk', () => window.telepath!.world.player.strode > 2);
  await page.evaluate(() => window.pretend!.aim(1, 0));
  await until('the right stick does not look', () => window.telepath!.controls.yaw < -0.5);
  // Thumbs off the sticks: a held one would go on stepping through the menu.
  await page.evaluate(() => {
    window.pretend!.move(0, 0);
    window.pretend!.aim(0, 0);
  });
  await tap(9);
  await until('the menu button does not pause', () => document.querySelector('.rows') !== null);
  await tap(13);
  await until('the cross does not choose', () => document.querySelector('.row.on') !== null);
  // One step at a time: on a slow machine a tap sent before the last one has moved the choice goes past the row.
  for (let i = 0; i < 9; i++) {
    const row = await page.evaluate(() => document.querySelector('.row.on')?.textContent ?? '');
    if (row.startsWith('Settings')) break;
    await tap(13);
    await page.waitForFunction((was) => (document.querySelector('.row.on')?.textContent ?? '') !== was, row, { timeout: PATIENCE }).catch(() => {});
  }
  await tap(0);
  await until('the lowest button does not open the settings', () => window.telepath!.pages.open === 'settings');
  await tap(5);
  await until('the right shoulder does not change the tab', () => window.telepath!.pages.tab === 'Controls');
  await tap(1);
  await until('the right button does not lead back', () => window.telepath!.pages.open === 'pause');
  await tap(9);
  await until('the menu button does not go on', () => window.telepath!.controls.active);
  problems.push(...new Set(seen));
}

/** The large map: its files arrive, its light fits, and nothing in it makes the browser complain. */
async function onTheOtherMap(): Promise<void> {
  const page = await browser.newPage({ viewport });
  const seen = watchForProblems(page);
  // As a player opens it: with `manual` the game skips what it does behind the loading screen, and an error there once kept everybody out for hours.
  // Without a graphics card it opens in 110 to 180 seconds, and 80 of them go to building shaders for two pictures.
  await page.goto(`${url}?map=crossing&set=detail:0,smoke:0&lesson=none`);
  await page.waitForFunction(() => window.telepath !== undefined, null, { timeout: PATIENCE * 1.7 }).catch(() => void problems.push('the crossing does not open'));
  await page.evaluate(() => {
    window.telepath!.step(4);
    window.telepath!.draw();
  });
  const s = await page.evaluate(() => window.telepath!.stats());
  console.log(`The crossing: ${s.calls} draws, ${(s.triangles / 1e6).toFixed(1)} million triangles`);
  // A list moved by one once took all of them out, and types, tests and this check were content.
  if (!(await page.evaluate(() => (window.telepath!.view as unknown as { stage: { lots: object | null } }).stage.lots !== null))) problems.push('crossing: the landmark towers are missing');
  if (s.triangles > MAX_ON_THE_CROSSING) problems.push(`crossing: ${s.triangles} triangles, over ${MAX_ON_THE_CROSSING}`);
  // Towers that one can't see and still runs into, as on 2 January 2027 for an hour.
  if (!(await page.evaluate(() => Boolean((window.telepath!.view as unknown as { stage: { lots: unknown } }).stage.lots)))) problems.push('the crossing has no landmarks');
  // From the start nothing of a landmark is in view. Up in Floating Garden everything that landmarks are made of is drawn, and its textures are counted.
  await page.evaluate(() => {
    const { view, world } = window.telepath!;
    // And with the picture breaking up, which nothing else here brings about.
    view.broken = 0.5;
    view.draw(world, { x: 68.5, y: 170, z: -159, yaw: 0.35, pitch: -0.09, roll: 0, body: { shown: false } } as unknown as Parameters<typeof view.draw>[1], 100);
  });
  // The build doesn't ask whether a shader works, and one that doesn't draws nothing and says nothing. Broken ground was gone for half a day that way.
  const dead = await page.evaluate(() => {
    const { renderer } = window.telepath!.view as unknown as { renderer: import('three').WebGLRenderer }, gl = renderer.getContext();
    return (renderer.info.programs ?? []).map((p) => (p as unknown as { program: WebGLProgram }).program).filter((p) => !gl.getProgramParameter(p, gl.LINK_STATUS)).map((p) => (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s) ?? '').join(' ').slice(0, 200));
  });
  problems.push(...dead.map((p) => `crossing: a shader doesn't work: ${p}`));
  problems.push(...[...new Set(seen)].map((p) => `crossing: ${p}`));
}

// One at a time, since pages that draw in software at once slow each other to a crawl.
/** A word after the command plays only the parts that have it in their name, such as `controller`. */
const only = process.argv[2]?.toLowerCase() ?? '';
for (const part of [withKeys, withAController, onTheOtherMap].filter((p) => p.name.toLowerCase().includes(only))) {
  const since = Date.now();
  await part();
  console.log(`${part.name}: ${((Date.now() - since) / 1000).toFixed(0)} s`);
  await Promise.all(browser.contexts().map((c) => c.close()));
}
await Promise.all([browser.close(), server.close()]);
for (const p of problems) console.error(`Smoke: ${p}`);
if (problems.length > 0) process.exit(1);
console.log('The build plays');
