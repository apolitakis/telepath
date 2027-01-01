import { launch, openGame, serve } from './browser.ts';

/**
 * What one frame costs the processor: `node tools/cost.ts "map=crossing&at=10,0,9.6,42,10"`. Once all is loaded, draw calls do nothing, so a machine
 * without a graphics card can tell. Compare with the same run on another commit, not with another machine.
 */
interface Profile { startTime: number; endTime: number; samples: number[]; nodes: { id: number; children?: number[]; callFrame: { functionName: string } }[] }
const q = process.argv[2] ?? 'map=crossing&at=10,0,9.6,42,10';
const browser = await launch(), site = await serve();
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await openGame(page, site.url, q + '&mute&seed=5');
await page.evaluate(() => { const t = window.telepath!; t.draw();
  const p = WebGL2RenderingContext.prototype as unknown as Record<string, () => void>;
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'blitFramebuffer', 'generateMipmap', 'clear']) p[k] = () => {};
  for (let i = 0; i < 40; i++) t.draw(); });
const cdp = await page.context().newCDPSession(page);
const round = () => page.evaluate(() => { const t = window.telepath!; const all: number[] = []; for (let i = 0; i < 150; i++) { const a = performance.now(); t.draw(); all.push(performance.now() - a); } return [all.toSorted((x, y) => x - y)[75], all.reduce((x, y) => x + y) / 150]; });
console.log('ms a frame, middle and mean, twice:', JSON.stringify([await round(), await round()].map((r) => r.map((v) => +v.toFixed(2)))));
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 300 }); await cdp.send('Profiler.start');
await round();
const { profile } = await cdp.send('Profiler.stop') as unknown as { profile: Profile };
const dt = (profile.endTime - profile.startTime) / profile.samples.length / 1000 / 150;
const nodes = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map<number, number>();
for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
const self = new Map<string, number>(), all = new Map<string, number>();
for (const s of profile.samples) {
  const name = (i: number) => nodes.get(i)!.callFrame.functionName || '(anon)';
  self.set(name(s), (self.get(name(s)) ?? 0) + dt);
  const seen = new Set<string>(); for (let i: number | undefined = s; i !== undefined; i = up.get(i)) seen.add(name(i));
  for (const f of seen) all.set(f, (all.get(f) ?? 0) + dt);
}
const show = (m: Map<string, number>, n: number) => [...m].toSorted((a, b) => b[1] - a[1]).slice(0, n).map(([f, t]) => `${f} ${t.toFixed(2)}`).join(', ');
console.log('itself:', show(self, 22)); console.log('with what it calls:', show(all, 45));
await browser.close(); await site.close();
