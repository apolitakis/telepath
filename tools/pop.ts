/**
 * How much of the picture changes at once when you walk on, without the eye moving: what pops in. Pictures go to out/pop.
 *
 *   node tools/pop.ts "map=crossing" roof=-160,221.3,105,135,-25
 *
 * It draws a place twice from the same eye, the second time with everything picked as for somebody 8 meters farther on.
 */
import { mkdirSync } from 'node:fs';
import { launch, openGame, serve, watchForProblems } from './browser.ts';

const [query = '', ...places] = process.argv.slice(2);
mkdirSync('out/pop', { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
page.setDefaultTimeout(240_000);
const problems = watchForProblems(page);
await openGame(page, server.url, query);
for (const place of places) {
  const [name, at] = place.split('=');
  const shots = [];
  for (const ahead of [0, 8]) {
    await page.evaluate(([ahead, x, y, z, yaw, pitch]) => {
      const { view, world } = window.telepath!;
      document.querySelectorAll<HTMLElement>('body > :not(canvas)').forEach((e) => (e.style.visibility = 'hidden'));
      type Eye = typeof view.camera.position;
      const { city, streets, props } = (view as unknown as { stage: { city: { look(eye: Eye, ...rest: unknown[]): void }; streets?: { update(eye: Eye, ...rest: unknown[]): void }; props: { update(eye: Eye, ...rest: unknown[]): void } } }).stage;
      const a = (yaw * Math.PI) / 180;
      const on = (eye: Eye): Eye => eye.clone().set(eye.x - Math.sin(a) * ahead, eye.y, eye.z - Math.cos(a) * ahead);
      const [look, walk, lay] = [city.look.bind(city), streets?.update.bind(streets), props.update.bind(props)];
      city.look = (eye, ...rest) => look(on(eye), ...rest);
      if (streets) streets.update = (eye, ...rest) => walk!(on(eye), ...rest);
      props.update = (eye, ...rest) => lay(on(eye), ...rest);
      const eyes = { x, y, z, yaw: a, pitch: (pitch * Math.PI) / 180, roll: 0, body: { shown: false } } as unknown as Parameters<typeof view.draw>[1];
      for (let i = 0; i < 2; i++) view.draw(world, eyes, 100);
      [city.look, props.update] = [look, lay];
      if (streets) streets.update = walk!;
    }, [ahead, ...at.split(',').map(Number)]);
    shots.push(await page.screenshot({ path: `out/pop/${name}-${ahead}.png` }));
  }
  const pop = await page.evaluate(async (shots) => {
    const [a, b] = await Promise.all(shots.map(async (s) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
      const c = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
      c.drawImage(image, 0, 0);
      return c.getImageData(0, 0, image.width, image.height).data;
    }));
    let [some, much] = [0, 0];
    for (let i = 0; i < a.length; i += 4) {
      const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
      if (d > 8) some++;
      if (d > 32) much++;
    }
    return [some, much].map((n) => ((n / a.length) * 400).toFixed(2));
  }, shots.map((s) => s.toString('base64')));
  console.log(`${name}: ${pop[0]}% of the picture changes, ${pop[1]}% of it clearly`);
}
for (const p of new Set(problems)) console.error(p.slice(0, 1500));
await Promise.all([browser.close(), server.close()]);
