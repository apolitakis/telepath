/**
 * The corner made in different ways, see docs/NIGHT.md.
 *
 *   node tools/lab.ts shot clay [street face ...]     pictures into out/lab-shots, and one sheet of them all
 *   node tools/lab.ts build                           the page into out/lab, one folder to publish
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, renameSync, statSync } from 'node:fs';
import { build } from 'vite';
import { EYES } from '../src/lab/corner.ts';
import { launch, serve, watchForProblems } from './browser.ts';

const [what = 'shot', art = 'clay', ...names] = process.argv.slice(2);
if (what === 'build') {
  await build({ configFile: false, logLevel: 'warn', base: './', build: { target: 'es2023', outDir: 'out/lab', emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 4000, rollupOptions: { input: 'lab.html' } } });
  renameSync('out/lab/lab.html', 'out/lab/index.html');
  const files = readdirSync('out/lab', { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
  console.log(`out/lab, ${files.length} files, ${(files.reduce((sum, f) => sum + statSync(`${f.parentPath}/${f.name}`).size, 0) / 1e6).toFixed(1)} MB`);
} else {
  const out = 'out/lab-shots';
  mkdirSync(out, { recursive: true });
  const width = Number(process.env.WIDE ?? 1280);
  const [server, browser] = await Promise.all([serve(), launch()]);
  const page = await browser.newPage({ viewport: { width, height: Math.round((width * 9) / 16) } });
  page.setDefaultTimeout(600_000);
  const problems = watchForProblems(page);
  await page.goto(`${server.url}lab.html?still&art=${art}`);
  await page.waitForFunction(() => 'lab' in window);
  const shots: string[] = [];
  for (const eye of names.length ? names : Object.keys(EYES)) {
    const info = await page.evaluate((e) => {
      const { lab } = window as unknown as { lab: { look(n: string): void; draw(s: number): void; info(): { calls: number; triangles: number } } };
      lab.look(e);
      lab.draw(1);
      lab.draw(1.02);
      return lab.info();
    }, eye);
    shots.push(`${out}/${art}-${eye}.png`);
    await page.screenshot({ path: shots.at(-1) });
    console.log(shots.at(-1), `${info.calls} draws, ${Math.round(info.triangles / 1000)}k triangles`);
  }
  if (shots.length > 1) execFileSync('montage', [...shots, '-tile', '2x', '-geometry', '960x+4+4', `${out}/${art}.jpg`]);
  await Promise.all([browser.close(), server.close()]);
  if (problems.length) {
    console.error([...new Set(problems)].join('\n'));
    process.exitCode = 1;
  }
}
