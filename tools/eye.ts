/**
 * Opens a map once and looks at it from many places, for maps that take long to open. Pictures go to out/eye.
 *
 *   node tools/eye.ts "map=crossing" roof=300,180,200,45,-20 street=150,1.7,0,90,0,14
 *
 * A place is x, y and z of the eye, then yaw and pitch in degrees, then the hour of the day if it's another than in the address.
 * WIDE=1600 makes the pictures larger.
 */
import { mkdirSync } from 'node:fs';
import { launch, openGame, serve, watchForProblems } from './browser.ts';

const [query = '', ...places] = process.argv.slice(2);
const wide = Number(process.env.WIDE ?? 960);
mkdirSync('out/eye', { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: wide, height: Math.round(wide * 9 / 16) } });
page.setDefaultTimeout(240_000);
const problems = watchForProblems(page);
const began = Date.now();
await openGame(page, server.url, query);
console.log(`open after ${Math.round((Date.now() - began) / 1000)} s`);
for (const place of places) {
  const [name, at] = place.split('=');
  const then = Date.now();
  await page.evaluate(([x, y, z, yaw, pitch, hour]) => {
    const { view, world, clock } = window.telepath!;
    view.hours.hour = hour ?? clock.hour;
    document.querySelectorAll<HTMLElement>('body > :not(canvas)').forEach((e) => (e.style.visibility = 'hidden'));
    const eyes = { x, y, z, yaw: (yaw * Math.PI) / 180, pitch: (pitch * Math.PI) / 180, roll: 0, body: { shown: false } } as unknown as Parameters<typeof view.draw>[1];
    // Twice: the first one fetches what is near this place. Another hour needs twelve more for what is mirrored.
    for (let i = 0; i < (hour === undefined ? 2 : 14); i++) view.draw(world, eyes, 100 + i * 3);
  }, at.split(',').map(Number));
  await page.screenshot({ path: `out/eye/${name}.png` });
  const s = await page.evaluate(() => { const r = window.telepath!.view.renderer.info.render; return { calls: r.calls, k: Math.round(r.triangles / 1000) }; });
  if (process.env.SUMS) console.log(await page.evaluate(() => {
    const out = new Map<string, number>();
    window.telepath!.view.scene.traverseVisible((o) => {
      const m = o as unknown as { isMesh?: boolean; isInstancedMesh?: boolean; count: number; geometry: { index: { count: number } | null; drawRange: { count: number }; instanceCount?: number; attributes: { position: { count: number } } }; parent: { constructor: { name: string } } };
      if (!m.isMesh) return;
      const g = m.geometry, n = Math.min(g.index?.count ?? g.attributes.position.count, g.drawRange.count) / 3;
      const many = n * (m.isInstancedMesh ? m.count : g.instanceCount && g.instanceCount < 1e9 ? g.instanceCount : 1);
      let top = o; const path: number[] = [];
      while (top.parent && top.parent !== window.telepath!.view.scene) { path.unshift(top.parent.children.indexOf(top)); top = top.parent; }
      const key = `${window.telepath!.view.scene.children.indexOf(top)}/${path.slice(0, 2).join('/')}`;
      out.set(key, (out.get(key) ?? 0) + many);
    });
    return [...out].toSorted((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k}: ${Math.round(v / 1000)}k`).join('  ');
  }));
  console.log(`out/eye/${name}.png  ${s.calls} draws, ${s.k}k triangles, ${Date.now() - then} ms`);
}
for (const p of new Set(problems)) console.error(p.slice(0, 1500));
await Promise.all([browser.close(), server.close()]);
