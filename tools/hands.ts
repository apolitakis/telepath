/**
 * Every pose of the hands on one sheet, to see that no wrist turns the wrong way.
 *
 *   node tools/hands.ts                 all of them, into out/hands.jpg
 *   node tools/hands.ts ready carry 8   the way from one to the other in 8 pictures
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { launch, openGame, serve } from './browser.ts';

const [from, to, n] = process.argv.slice(2);
const dir = 'out/hands';
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
await openGame(page, server.url, 'lesson=none&at=6,0,19.5,15,-6&set=hints:0');
await page.evaluate(() => window.telepath!.step(20));
const names = from ? Array.from({ length: Number(n ?? 8) }, (_, i) => String(i).padStart(2, '0')) : await page.evaluate(() => Object.keys(window.telepath!.poses));
for (const [i, name] of names.entries()) {
  await page.evaluate(([name, from, to, i]) => {
    const { view, poses } = window.telepath!;
    const { hands } = view;
    const all = poses as Record<string, (typeof poses)['rest']>;
    for (const hand of [hands.right, hands.left]) {
      if (!from) hand.snap(all[name]);
      else if (i === 0) hand.snap(all[from]);
      else hand.go(all[to!], 300, 0.7);
      hand.update(from ? 1 / 30 : 0, [0, 0, 0], [0, 0, 0]);
      hand.hold = 9;
    }
    window.telepath!.draw();
    hands.right.hold = hands.left.hold = 0;
  }, [name, from, to, i] as const);
  await page.screenshot({ path: `${dir}/${name}.png` });
}
execFileSync('montage', [...names.flatMap((x) => ['-label', x, `${dir}/${x}.png`]), '-tile', '5x', '-geometry', '384x216+2+2', '-quality', '88', 'out/hands.jpg']);
await Promise.all([browser.close(), server.close()]);
process.exit(0);
