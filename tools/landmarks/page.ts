/**
 * Tries the viewer the way a visitor would: node tools/landmarks/page.ts [folder of a built page]
 * Opens it, goes from tower to tower, walks, falls, uses a controller and a phone. Pictures go to out/landmarks/page.
 */
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { launch, serve, watchForProblems } from '../browser.ts';

const folder = process.argv[2];
const out = 'out/landmarks/page';
mkdirSync(out, { recursive: true });
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2' };
async function host(): Promise<{ url: string; close(): Promise<void> }> {
  if (!folder) { const s = await serve(); return { url: `${s.url}landmarks.html`, close: () => s.close() }; }
  const s = createServer((q, a) => {
    const path = join(folder, decodeURIComponent(new URL(q.url!, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!existsSync(path)) { a.writeHead(404).end(); return; }
    a.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'content-length': statSync(path).size });
    createReadStream(path).pipe(a);
  });
  await new Promise<void>((done) => s.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${(s.address() as { port: number }).port}/`, close: () => new Promise((done) => s.close(() => done())) };
}
const [server, browser] = await Promise.all([host(), launch()]);
const failed: string[] = [];
const check = (ok: boolean, what: string): void => { console.log(ok ? '✓' : '✗', what); if (!ok) failed.push(what); };
type Eye = { at: [number, number, number]; yaw: number; pitch: number; mode: string; view: number; tower: string };
const wide = process.env.WIDE ? Number(process.env.WIDE) : 1280, high = process.env.HIGH ? Number(process.env.HIGH) : 720;
{
  const page = await browser.newPage({ viewport: { width: wide, height: high } });
  page.setDefaultTimeout(60_000);
  const problems = watchForProblems(page);
  const eye = (): Promise<Eye> => page.evaluate(() => (window as unknown as { stage: { eye(): Eye } }).stage.eye());
  await page.goto(`${server.url}?quality=low#crown`);
  await page.waitForFunction(() => 'stage' in window);
  await page.waitForTimeout(1500);
  check((await eye()).tower === 'crown', 'the address opens its tower');
  await page.screenshot({ path: `${out}/open.png` });
  // Nothing may lie over a button, in a low window either.
  const covered = (): Promise<string[]> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.page button')].filter((b) => b.offsetParent).filter((b) => { const r = b.getBoundingClientRect(), on = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !b.contains(on); }).map((b) => b.textContent!.trim()));
  for (const h of [high, 640, 1080]) { await page.setViewportSize({ width: h === 1080 ? 1920 : wide, height: h }); await page.waitForTimeout(300); const under = await covered(); check(!under.length, `every button is free at ${h} high${under.length ? `: ${under.join(', ')}` : ''}`); }
  await page.setViewportSize({ width: wide, height: high });
  await page.getByRole('button', { name: 'Club' }).click();
  await page.waitForFunction(() => (window as unknown as { stage: { eye(): Eye } }).stage.eye().at[1] > 200);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/place.png` });
  await page.getByRole('button', { name: 'Walk' }).click();
  await page.waitForTimeout(1200);
  const a = await eye();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(3500);
  await page.keyboard.up('KeyW');
  const b = await eye();
  check(a.mode === 'walk' && Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2]) > 0.8, 'the W key walks');
  check(Math.abs(b.at[1] - a.at[1]) < 0.4, 'the floor of the club holds');
  await page.screenshot({ path: `${out}/walk.png` });
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(700);
  check((await eye()).mode === 'fly', 'F flies');
  await page.evaluate(() => { const pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; Object.assign(window, { pad }); navigator.getGamepads = () => [pad as unknown as Gamepad]; });
  const push = async (i: number): Promise<void> => { await page.evaluate((k) => { (window as unknown as { pad: { buttons: { pressed: boolean; value: number }[] } }).pad.buttons[k] = { pressed: true, value: 1 }; }, i); await page.waitForTimeout(900); await page.evaluate((k) => { (window as unknown as { pad: { buttons: { pressed: boolean; value: number }[] } }).pad.buttons[k] = { pressed: false, value: 0 }; }, i); await page.waitForTimeout(900); };
  await push(1);
  check((await eye()).mode === 'look', 'B on a controller goes back');
  await push(5);
  await page.waitForFunction(() => (window as unknown as { stage: { eye(): Eye } }).stage.eye().tower === 'twist');
  check(true, 'RB on a controller goes to the next tower');
  if (problems.length) failed.push(...new Set(problems));
  await page.close();
}
if (!process.env.WIDE) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(60_000);
  const problems = watchForProblems(page);
  await page.goto(`${server.url}?quality=low#rooms-5`);
  await page.waitForFunction(() => 'stage' in window);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/phone.png` });
  if (problems.length) failed.push(...new Set(problems));
}
await browser.close();
await server.close();
if (failed.length) { console.error(`\n${failed.length} problems\n${failed.join('\n').slice(0, 3000)}`); process.exitCode = 1; }
