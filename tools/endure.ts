/**
 * Plays the game's loudest music and all its sounds for half a minute in a real browser, and fails if the audio thread can't
 * keep up or if finished sounds pile up. `node tools/endure.ts 120` plays longer.
 */
import { launch, serve } from './browser.ts';

const seconds = Number(process.argv[2] ?? 30);
const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage();
await page.goto(`${server.url}CLAUDE.md`);
const cdp = await page.context().newCDPSession(page);
let id = '';
cdp.on('WebAudio.contextCreated', ({ context }) => {
  if (context.contextType === 'realtime') id = context.contextId;
});
await cdp.send('WebAudio.enable');
await page.evaluate(async () => {
  const load = (path: string): Promise<unknown> => import(path);
  const { Sound } = (await load('/src/audio/index.ts')) as typeof import('../src/audio/index.ts');
  const { SOUNDS } = (await load('/src/audio/sfx.ts')) as typeof import('../src/audio/sfx.ts');
  const sound = new Sound({ volume: 8, music: 7 });
  sound.wake();
  Object.assign(window, { sound });
  // The hand over everything would only hide the rest.
  const names = Object.keys(SOUNDS).filter((n) => n !== 'hush');
  let frames = 0;
  let last = performance.now();
  const frame = (now: number): void => {
    sound.update({
      dt: (now - last) / 1000, tension: 4, ears: { x: 0, y: 0, z: 0, yaw: frames / 100 }, listening: false, wind: 0.5,
      minds: [1, 2, 3].map((k) => ({ id: k, x: k * 2, y: 0, z: 3, feeling: 'fear', strength: 1 })), wings: [{ id: 1, x: 3, y: 2, z: 0, dive: 0 }],
    });
    last = now;
    if (++frames % 8 === 0) sound.happen([{ what: names[(frames / 8) % names.length], x: 3, y: 0, z: 4, how: 1, who: frames % 5 }]);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
});
let most = 0;
let busiest = 0;
let lost = 0;
for (let at = 5; at <= seconds; at += 5) {
  await new Promise((done) => setTimeout(done, 5000));
  const { realtimeData } = await cdp.send('WebAudio.getRealtimeData', { contextId: id });
  const health = await page.evaluate(() => (window as unknown as { sound: import('../src/audio/index.ts').Sound }).sound.health());
  most = Math.max(most, health.nodes);
  busiest = Math.max(busiest, realtimeData.renderCapacity);
  lost = health.lost;
  console.log(`${String(at).padStart(3)} s  ${health.nodes} nodes  ${Math.round(realtimeData.renderCapacity * 100)}% busy  ${lost.toFixed(2)} s lost`);
}
await Promise.all([browser.close(), server.close()]);
const failed = most > 3000 || busiest > 0.95 || lost > 0.5;
console.log(failed ? 'The sound can’t keep up' : 'The sound keeps up');
process.exit(failed ? 1 : 0);
