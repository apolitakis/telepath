/**
 * Pictures of the grown corner, faster and from anywhere.
 *
 *   node tools/grow/shot.ts street up            views from corner.ts, at 1280 wide with small surfaces
 *   node tools/grow/shot.ts 0,1.6,2,-14,44       x,y,z,yaw,pitch and, if wanted, the angle of view
 *   ASK='&nobody'                  more for the address, here to leave out the people
 *   SIDE=2048 WIDE=1920 RAYS=64 node ...         as the page makes them
 */
import { mkdirSync } from 'node:fs';
import { EYES } from '../../src/lab/corner.ts';
import { launch, serve, watchForProblems } from '../browser.ts';

const out = 'out/grow';
mkdirSync(out, { recursive: true });
const { SIDE = '1024', WIDE = '1280', RAYS = '32', AT = '1', ASK = '' } = process.env;
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: Number(WIDE), height: Math.round((Number(WIDE) * 9) / 16) } });
page.setDefaultTimeout(900_000);
const problems = watchForProblems(page);
page.on('console', (m) => m.type() === 'info' && console.log(m.text()));
const began = Date.now();
await page.goto(`${server.url}lab.html?still&art=grow&side=${SIDE}&rays=${RAYS}&times${ASK}`);
await Promise.race([page.waitForFunction(() => 'lab' in window), new Promise((_, no) => setInterval(() => problems.length && no(new Error(problems.slice(0, 3).join('\n').slice(0, 6000))), 2000).unref())]);
console.log(`Ready after ${((Date.now() - began) / 1000).toFixed(0)} s`);
for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(EYES)) {
  const [x, y, z, yaw, pitch, fov = 70] = name.split(',').map(Number);
  const eye = EYES[name] ?? { at: [x, y, z], yaw, pitch, fov };
  const start = Date.now();
  const info = await page.evaluate(async ([e, t, corner]) => {
    const { lab } = window as unknown as { lab: { look(n: string): void; draw(s: number): void; info(): { calls: number; triangles: number } } };
    ((await import(corner as string)) as { EYES: Record<string, unknown> }).EYES.here = e;
    lab.look('here');
    lab.draw(t as number);
    return lab.info();
  }, [eye, Number(AT), '/src/lab/corner.ts'] as const);
  const path = `${out}/${name.replaceAll(',', '_')}.png`;
  await page.screenshot({ path });
  console.log(path, `${info.calls} draws, ${Math.round(info.triangles / 1000)}k triangles, ${((Date.now() - start) / 1000).toFixed(1)} s`);
}
await Promise.all([browser.close(), server.close()]);
if (problems.length) {
  console.error([...new Set(problems)].join('\n').slice(0, 6000));
  process.exitCode = 1;
}
