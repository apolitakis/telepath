/**
 * Pictures of the forge's corner while working on it: gives up at the first shader error, and crops.
 *
 *   node tools/forge/look.ts street face@2        into out/forge/look. @2 draws at twice the size
 *   node tools/forge/look.ts "at=x,y,z,yaw,pitch,fov"
 */
import { mkdirSync } from 'node:fs';
import { launch, serve } from '../browser.ts';

const out = 'out/forge/look';
mkdirSync(out, { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const wide = Number(process.env.WIDE ?? 1280);
const page = await browser.newPage({ viewport: { width: wide, height: Math.round((wide * 9) / 16) } });
page.setDefaultTimeout(500_000);
const stop = async (why: string): Promise<never> => {
  console.error(why.slice(0, 3000));
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2000))]);
  process.exit(1);
};
page.on('pageerror', (e) => void stop(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') void stop(m.text());
  else if (!m.text().includes('GPU stall') && ++said < 12) console.log(m.type(), m.text().slice(0, 1500));
});
let said = 0;
const began = Date.now();
await page.goto(`${server.url}lab.html?still&art=forge`);
await page.waitForFunction(() => 'lab' in window);
console.log(`loaded in ${((Date.now() - began) / 1000).toFixed(0)} s`);
for (const what of process.argv.slice(2)) {
  const [eye, zoom] = what.split('@');
  const t = Date.now();
  const info = await page.evaluate(([e]) => {
    const { lab, forgeCamera } = window as unknown as { forgeCamera?: number[]; lab: { look(n: string): void; draw(s: number): void; info(): { calls: number; triangles: number } } };
    void forgeCamera;
    lab.look(e);
    lab.draw(1);
    return lab.info();
  }, [eye]);
  const path = `${out}/${eye}.png`;
  await page.screenshot({ path });
  console.log(path, `${info.calls} draws, ${Math.round(info.triangles / 1000)}k triangles, ${((Date.now() - t) / 1000).toFixed(0)} s`, zoom ?? '');
}
await Promise.all([browser.close(), server.close()]);
