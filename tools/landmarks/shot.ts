/**
 * Pictures of the landmarks: node tools/landmarks/shot.ts halo [0 3 ...] [x,y,z,tx,ty,tz,fov ...]
 * A number is one of its views. Goes to out/landmarks/shots. WIDE and HIGH set the size, QUALITY the level.
 */
import { mkdirSync } from 'node:fs';
import { DRAFTS } from '../../src/landmarks/drafts.ts';
import { LANDMARKS } from '../../src/landmarks/landmarks.ts';
import { launch, serve, watchForProblems } from '../browser.ts';

const [id = 'halo', ...wanted] = process.argv.slice(2);
const l = [...LANDMARKS, ...DRAFTS].find((q) => q.id === id)!;
const out = 'out/landmarks/shots';
mkdirSync(out, { recursive: true });
const width = Number(process.env.WIDE ?? 1280), height = Number(process.env.HIGH ?? Math.round((width * 9) / 16));
const t0 = performance.now();
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width, height } });
page.setDefaultTimeout(500_000);
const problems = watchForProblems(page);
await page.goto(`${server.url}landmarks.html?still&draft=${DRAFTS.includes(l) ? id : ''}&quality=${process.env.QUALITY ?? 'low'}`);
await page.waitForFunction(() => 'stage' in window || document.querySelector('vite-error-overlay'), null, { timeout: 200_000 }).catch(() => problems.push('The page never got ready'));
console.log(`ready after ${Math.round((performance.now() - t0) / 1000)} s`);
if (!problems.length || process.env.ANYWAY) for (const w of wanted.length ? wanted : l.views.map((_, i) => String(i))) {
  const t = performance.now();
  const n = w.split(',').map(Number);
  const view = n.length > 1 ? { at: n.slice(0, 3), to: n.slice(3, 6), fov: n[6] } : n[0];
  const info = await page.evaluate(async ([id, view]) => {
    const { stage } = window as unknown as { stage: { look(id: string, v: unknown): Promise<void>; draw(s: number): void; info(): { calls: number; triangles: number } } };
    await stage.look(id as string, view);
    stage.draw(3);
    return stage.info();
  }, [id, view] as const);
  const path = `${out}/${id}-${w.replaceAll(',', '_')}.png`;
  await page.screenshot({ path });
  console.log(path, `${info.calls} draws, ${Math.round(info.triangles / 1000)}k triangles, ${((performance.now() - t) / 1000).toFixed(0)} s`);
}
await Promise.all([browser.close(), server.close()]);
if (problems.length) { console.error([...new Set(problems)].join('\n').slice(0, 4000)); process.exitCode = 1; }
