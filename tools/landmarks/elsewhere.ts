/**
 * The picture that the glass in the blown-up flat shows: the same rooms on a morning when nothing happened. All six sides of it, seen from the middle.
 *
 *   node tools/landmarks/build.ts elsewhere && node tools/landmarks/elsewhere.ts
 *
 * Goes to public/opening/elsewhere.webp, three sides wide and two high, in the order +x -x +y, -y +z -z. What is stored is the root of a sixth of the light.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ELSEWHERE } from '../../src/landmarks/landmarks.ts';
import { launch, serve, watchForProblems } from '../browser.ts';

const SIDE = Number(process.env.SIDE ?? 640);
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
page.setDefaultTimeout(300_000);
const problems = watchForProblems(page);
await page.goto(`${server.url}landmarks.html?still&quality=low`);
await page.waitForFunction(() => 'stage' in window, null, { timeout: 200_000 });
const { eye } = ELSEWHERE.rooms[0];
const sides = await page.evaluate(async ([eye, side, at]) => {
  const { stage: page } = window as unknown as { stage: any };
  await page.look('elsewhere', 0);
  page.draw(2);
  const stage = page.all, from = stage.now.group.position.clone().set(eye[0] + at[0], eye[1], eye[2] + at[1]);
  const cube = stage.around(from, side), out: string[] = [];
  const list = new Uint16Array(side * side * 4), bytes = new Uint8Array(side * side * 3);
  const real = (h: number): number => { const e = (h >> 10) & 31, m = h & 1023; return h & 0x8000 ? 0 : e ? 2 ** (e - 15) * (1 + m / 1024) : (m / 1024) * 2 ** -14; };
  for (let f = 0; f < 6; f++) {
    stage.renderer.readRenderTargetPixels(cube, 0, 0, side, side, list, f);
    for (let i = 0; i < side * side; i++) for (let c = 0; c < 3; c++) bytes[i * 3 + c] = Math.round(255 * Math.sqrt(Math.min(1, real(list[i * 4 + c]) / 6)));
    let s = '';
    for (let i = 0; i < bytes.length; i += 30000) s += String.fromCharCode(...bytes.subarray(i, i + 30000));
    out.push(btoa(s));
  }
  return out;
}, [eye, SIDE, ELSEWHERE.at] as const);
await Promise.all([browser.close(), server.close()]);
if (problems.length) { console.error(problems.join('\n').slice(0, 3000)); process.exit(1); }
mkdirSync('public/opening', { recursive: true });
mkdirSync('out/landmarks', { recursive: true });
writeFileSync('out/landmarks/elsewhere.raw', Buffer.concat(sides.map((s) => Buffer.from(s, 'base64'))));
execFileSync('python3', ['-c', `
import sys
from PIL import Image
n = int(sys.argv[1]); raw = open('out/landmarks/elsewhere.raw', 'rb').read(); all = Image.new('RGB', (n * 3, n * 2))
for i in range(6): all.paste(Image.frombytes('RGB', (n, n), raw[i * n * n * 3:(i + 1) * n * n * 3]), ((i % 3) * n, (i // 3) * n))
all.save('public/opening/elsewhere.webp', quality=82, method=6)
all.save('out/landmarks/elsewhere.png')
`, String(SIDE)], { stdio: 'inherit' });
console.log('public/opening/elsewhere.webp');
