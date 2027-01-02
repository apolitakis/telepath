/** Opens the built page of Manhattan as a player would, without options, and says what is missing. Pictures go into out/island. */
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { launch, watchForProblems } from '../browser.ts';

const KINDS: Record<string, string> = { html: 'text/html', jpg: 'image/jpeg', webp: 'image/webp' };
const asked = new Set<string>(), missing = new Set<string>();
const server = createServer((q, r) => {
  const path = decodeURIComponent(q.url!.split('?')[0]), file = `dist${path === '/' ? '/index.html' : path}`;
  asked.add(file);
  if (!existsSync(file) || !statSync(file).isFile()) { missing.add(file); r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': KINDS[file.split('.').at(-1)!] ?? 'application/octet-stream' });
  createReadStream(file).pipe(r);
});
await new Promise<void>((go) => server.listen(0, go));
mkdirSync('out/island', { recursive: true });
const browser = await launch(), page = await browser.newPage({ viewport: { width: 960, height: 540 } }), problems = watchForProblems(page);
const began = Date.now(), at = (): string => `${Math.round((Date.now() - began) / 1000)} s`;
await page.goto(`http://localhost:${(server.address() as { port: number }).port}/`);
await page.waitForFunction(() => window.telepath !== undefined, null, { timeout: 300_000 });
console.log('open after', at());
await page.screenshot({ path: 'out/island/title.png', timeout: 120_000 });
await page.keyboard.press('Enter');
await page.waitForTimeout(8000);
await page.screenshot({ path: 'out/island/play.png', timeout: 120_000 });
console.log('playing after', at());
const mb = [...asked].filter((f) => existsSync(f)).reduce((s, f) => s + statSync(f).size, 0) / 1e6;
console.log(`asked for ${asked.size} files, ${mb.toFixed(0)} MB. Missing: ${[...missing].join(', ') || 'none'}`);
for (const p of new Set(problems)) console.log('problem:', p.slice(0, 400));
await browser.close();
server.close();
