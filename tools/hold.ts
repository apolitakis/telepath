/**
 * Keeps one game open and does what it is sent, for maps that take a minute to open. A picture then takes seconds.
 *
 *   node tools/hold.ts "map=crossing&lesson=none&manual" 7002 &
 *   node tools/hold.ts 7002 first "const t = telepath, p = t.world.player; p.x = 26; p.z = 45; t.step(4, { yaw: 1 }); t.draw(); return p.y"
 *   node tools/hold.ts 7002 quit
 *
 * The first form opens it, and says when. The second runs code in the page, prints what it returns and saves a picture as
 * out/hold/first.png. With - for a name there is none. One open crossing takes about 8 GB, so hold one at a time.
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { launch, openGame, serve, watchForProblems } from './browser.ts';

const [a = '', b = '7002', js = ''] = process.argv.slice(2);
if (/^\d+$/.test(a)) {
  const r = await fetch(`http://127.0.0.1:${a}`, { method: 'POST', body: JSON.stringify({ name: b, js }) });
  console.log(await r.text());
} else {
  mkdirSync('out/hold', { recursive: true });
  const [server, browser] = await Promise.all([serve(), launch()]);
  const page = await browser.newPage({ viewport: { width: Number(process.env.WIDE ?? 960), height: Number(process.env.HIGH ?? 540) } });
  page.setDefaultTimeout(240_000);
  const problems = watchForProblems(page), began = Date.now();
  // An error while it loads would otherwise look like a slow machine for four minutes.
  const early = setInterval(() => problems.splice(0).forEach((p) => console.log(p)), 2000);
  await openGame(page, server.url, a);
  clearInterval(early);
  console.log(`open after ${Math.round((Date.now() - began) / 1000)} s`);
  const act = async (text: string): Promise<string> => {
    const { name, js: code } = JSON.parse(text) as { name: string; js: string };
    const out: unknown = await page.evaluate(`(async () => { ${code} })()`);
    if (name !== '-') await page.screenshot({ path: `out/hold/${name}.png` });
    return [JSON.stringify(out) ?? 'done', ...problems.splice(0)].join('\n');
  };
  // Only this computer can reach it.
  createServer((q, r) => {
    let text = '';
    q.on('data', (d: Buffer) => (text += d.toString()));
    q.on('end', () => {
      if (text.includes('"name":"quit"')) {
        r.end('bye');
        void Promise.all([browser.close(), server.close()]).then(() => process.exit(0));
      } else void act(text).then((o) => r.end(o), (e: unknown) => r.end(String(e).slice(0, 900)));
    });
  }).listen(Number(b), '127.0.0.1');
}
