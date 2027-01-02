/**
 * How fast this computer draws the city, with its own graphics card, in the Chrome that is installed on it. Build first.
 *
 *   node tools/measure.ts                 every level of Graphics Quality at this screen's size, on the crossing and the plaza
 *   node tools/measure.ts 2560x1440       as on a screen of that many pixels
 *   node tools/measure.ts --level 2       one level only, counted from Lowest as 0
 *   node tools/measure.ts --dist out/old  another build, to compare two of them
 *
 * A window opens for about four minutes: a hidden Chrome was 40% slower on the same chip. Frames come as fast as they can be drawn, not
 * as fast as the screen shows them. Results go to `out/measure`. What they were on which machine is in `docs/SPEED.md`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { PRESETS, SETTINGS, type SettingName } from '../src/app/settings.ts';
import { LOADS } from './desktop/plan.mjs';

interface Test { map: string; place: string; level: string; drawn: [number, number]; fps: number; low: number; script: number; calls: number; triangles: number }
declare global {
  interface Window { bench(load: unknown): Promise<Test[]> }
}

const args = process.argv.slice(2);
const flag = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const asked = args.find((a) => /^\d+x\d+$/.test(a))?.split('x').map(Number);
const only = flag('--level');
const names = SETTINGS.quality.levels;
// A level is what it names, and the rest as the game starts.
const levels = PRESETS.map((preset, i) => {
  const all = Object.fromEntries(Object.keys(Object.assign({}, ...PRESETS) as object).map((k) => [k, preset[k as SettingName] ?? SETTINGS[k as SettingName].start]));
  return { name: names[i], set: all };
}).filter((_, i) => only === undefined || i === Number(only)).toReversed();

const server = await preview({ build: { outDir: flag('--dist') ?? 'dist' }, preview: { port: 0, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync', '--disable-gpu-watchdog', '--autoplay-policy=no-user-gesture-required', '--window-size=900,600'] });
const bench = readFileSync('tools/desktop/bench.js', 'utf8');
const tests: (Test & { seconds: number })[] = [];
let computer = { card: '', screen: [0, 0], dense: 1 };
try {
  for (const load of LOADS) {
    const page = await browser.newPage({ viewport: null });
    page.on('pageerror', (e) => console.error(e.message));
    const began = Date.now();
    await page.goto(`${server.resolvedUrls!.local[0]}?${load.query}`);
    await page.evaluate(bench);
    await page.waitForFunction(() => window.telepath !== undefined, null, { timeout: 240_000 });
    const seconds = (Date.now() - began) / 1000;
    computer = await page.evaluate(() => {
      const gl = window.telepath!.view.renderer.getContext();
      const names = gl.getExtension('WEBGL_debug_renderer_info');
      return { card: names ? String(gl.getParameter(names.UNMASKED_RENDERER_WEBGL)) : 'unknown', screen: [screen.width * devicePixelRatio, screen.height * devicePixelRatio], dense: devicePixelRatio };
    });
    const size = asked ?? computer.screen;
    // The card's own clock is wrong in Chrome on a Mac, so only whole frames are counted.
    const found = await page.evaluate((l) => window.bench(l), { ...load, places: load.places.filter(({ swaps }) => !swaps), levels, sizes: [size], dense: asked ? 1 : computer.dense, flights: [], timer: false });
    for (const t of found) {
      tests.push({ ...t, seconds });
      console.log([t.map, t.place, t.level, t.drawn.join(' x '), `${t.fps.toFixed(0)} fps`, `slowest 1% ${t.low.toFixed(0)}`, `${t.calls} draws`, `${(t.triangles / 1e6).toFixed(1)} million triangles`].join(' | '));
    }
    await page.close();
  }
} finally {
  await Promise.all([browser.close(), server.close()]);
}
mkdirSync('out/measure', { recursive: true });
const name = `out/measure/${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.json`;
writeFileSync(name, JSON.stringify({ when: new Date().toISOString(), computer, tests }, null, 1));
console.log(`${computer.card}\n${name}`);
