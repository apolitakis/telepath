/**
 * What the game fills on the graphics card: walks through the crossing once for each level of Texture Quality and adds up every picture that
 * lies there, in gigabytes, at each place on the way. `node tools/card.ts 0 2 3` for some of the levels, MOST=1 to see
 * what the largest pictures are. Four minutes and more.
 */
import { launch, openGame, serve } from './browser.ts';

/** Places on the way: the street, the market, the arcade, the mall's hall and its food court, the skywalk. */
const WALK = [[19, 0, 25], [0, 0, 8], [16, 0, -18], [38, 0, -18], [48, 0, -14], [-22, 0, -16], [24, 0, 34], [34, 0, 40], [46, 5.4, 38], [0, 5.4, 8]];

/** Runs in the page before the game: notes how large every picture is. */
function count(): void {
  const P = WebGL2RenderingContext.prototype;
  const size = new Map<WebGLTexture, number>(), kind = new Map<WebGLTexture, string>();
  const bound = new WeakMap<WebGL2RenderingContext, Map<string, WebGLTexture | null>>();
  let unit = 0;
  const wide: Record<number, number> = { 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x8c3a: 4, 0x8c3d: 4, 0x8229: 1, 0x822b: 2, 0x822d: 2, 0x822f: 4, 0x822e: 4, 0x8230: 8, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x8051: 3, 0x8c41: 3 };
  const note = (gl: WebGL2RenderingContext, target: number, bytes: number, name: string, more = false): void => {
    const t = bound.get(gl)?.get(`${unit} ${target >= 0x8515 && target <= 0x851a ? 0x8513 : target}`);
    if (!t) return;
    size.set(t, (more ? size.get(t) ?? 0 : 0) + bytes);
    if (!more) kind.set(t, name);
  };
  const wrap = <K extends 'activeTexture' | 'bindTexture' | 'texStorage2D' | 'texStorage3D' | 'deleteTexture' | 'texImage2D' | 'texImage3D'>(k: K, before: (gl: WebGL2RenderingContext, ...a: number[]) => void): void => {
    const real = P[k] as (...a: unknown[]) => unknown;
    (P as unknown as Record<string, unknown>)[k] = function (this: WebGL2RenderingContext, ...a: unknown[]) {
      before(this, ...(a as number[]));
      return real.apply(this, a);
    };
  };
  wrap('activeTexture', (_, u) => void (unit = u));
  wrap('bindTexture', (gl, target, t) => {
    if (!bound.has(gl)) bound.set(gl, new Map());
    bound.get(gl)!.set(`${unit} ${target}`, t as unknown as WebGLTexture | null);
  });
  const levels = (n: number): number => (n > 1 ? 4 / 3 : 1);
  wrap('texStorage2D', (gl, target, n, as, w, h) => note(gl, target, w * h * (wide[as] ?? 4) * levels(n) * (target === 0x8513 ? 6 : 1), `${w} x ${h}${target === 0x8513 ? ' x 6' : ''} of ${wide[as] ?? as}`));
  wrap('texStorage3D', (gl, target, n, as, w, h, d) => note(gl, target, w * h * d * (wide[as] ?? 4) * levels(n), `${w} x ${h} x ${d} of ${wide[as] ?? as}`));
  wrap('texImage2D', (gl, target, level, as, w, h) => { if (typeof h === 'number') note(gl, target, w * h * (wide[as] ?? 4), `${w} x ${h} of ${wide[as] ?? as}`, level > 0 || target >= 0x8516); });
  wrap('texImage3D', (gl, target, level, as, w, h, d) => note(gl, target, w * h * d * (wide[as] ?? 4), `${w} x ${h} x ${d} of ${wide[as] ?? as}`, level > 0));
  wrap('deleteTexture', (_, t) => void size.delete(t as unknown as WebGLTexture));
  const most = (): string => {
    const sums = new Map<string, [number, number]>();
    for (const [t, n] of size) { const [a, b] = sums.get(kind.get(t)!) ?? [0, 0]; sums.set(kind.get(t)!, [a + n, b + 1]); }
    return [...sums].toSorted((a, b) => b[1][0] - a[1][0]).slice(0, 14).map(([k, [n, many]]) => `${(n / 1e6).toFixed(0)} MB: ${many} of ${k} bytes`).join('\n');
  };
  Object.assign(window, { onCard: () => [...size.values()].reduce((a, b) => a + b, 0), most });
}

const asked = process.argv.slice(2).map(Number);
const [server, browser] = await Promise.all([serve(), launch()]);
// The surfaces of walls are kept as large as the level says that the game starts with.
// What the screen itself takes is left out by keeping it small.
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
page.setDefaultTimeout(240_000);
await page.addInitScript(count);
await openGame(page, server.url, `map=crossing&lesson=none&set=pictures:${asked[0] ?? 2}`);
for (const level of asked.length ? asked : [0, 1, 2, 3]) {
  const seen: string[] = [];
  for (const at of WALK) {
    seen.push((await page.evaluate(({ at: [x, y, z], level }) => {
      const { view, world } = window.telepath!;
      (view as unknown as { settings: { pictures: number } }).settings.pictures = level;
      for (const yaw of [0, 2.1, 4.2]) view.draw(world, { x, y: y + 1.65, z, yaw, pitch: 0, roll: 0, body: { shown: false } } as unknown as Parameters<typeof view.draw>[1], 100);
      return (window as unknown as { onCard: () => number }).onCard() / 1e9;
    }, { at, level })).toFixed(2));
  }
  console.log(`Texture Quality ${level}: ${seen.join('  ')} GB`);
  if (process.env.MOST) console.log(await page.evaluate(() => (window as unknown as { most: () => string }).most()));
}
await Promise.all([browser.close(), server.close()]);
