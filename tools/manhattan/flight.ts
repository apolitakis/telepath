/** Flies down the island as fast as a player can and says how long the rules' side of it holds up a frame: walls, cars, sidewalks, crowds. */
import { readFileSync } from 'node:fs';
import { warmCars } from '../../src/content/island/cars.ts';
import { drivingNear, ISLAND_CARS, warmDriving } from '../../src/content/island/drive.ts';
import { islandFrom, tileOf, type IslandAbout, type IslandLists } from '../../src/content/island/index.ts';
import { islandThrong, islandWalks, warmWalks } from '../../src/content/island/walks.ts';
import { opened } from '../../src/landmarks/pack.ts';

const [speed, cold] = [Number(process.argv[2] ?? 100), process.argv.includes('cold')];
const raw = readFileSync('public/manhattan/island.ktx2');
const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
islandFrom(about, lists as IslandLists);

const took: Record<string, number[]> = {};
function time<T>(name: string, run: () => T): T {
  const from = performance.now(), out = run();
  (took[name] ??= []).push(performance.now() - from);
  return out;
}
/** What the picture's side warms up ahead of you, in the steps it does it in. */
const warmed = new Set<string>();
function* warm(x: number, z: number): Generator<void, void> {
  const [a, b] = tileOf(x - 300, z - 300), [c, d] = tileOf(x + 300, z + 300);
  for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) {
    if (warmed.has(`${i} ${j}`)) continue;
    warmed.add(`${i} ${j}`);
    yield* warmCars(i, j);
    yield* warmWalks(i, j);
    yield* warmDriving(i, j);
  }
}
if (!cold) time('behind the loading bar', () => { for (const _ of warm(-503, -7000)); });
for (let t = 0; t < 60; t += 1 / 60) {
  const x = -503 + 300 * Math.sin(t / 9), z = -7000 + speed * t, k = Math.round(t * 60);
  if (!cold) for (const steps = warm(x, z), until = performance.now() + 5; performance.now() < until;) if (time('warm step', () => steps.next()).done) break;
  time('tiles', () => ISLAND_CARS.tiles(x, z));
  time('driving, 250 m', () => drivingNear(t, x, z, 250));
  if (k % 30 === 0) time('walks', () => islandWalks(x, z));
  if (k % 3 === 0) time('throng', () => islandThrong(x, z));
}
for (const [name, list] of Object.entries(took)) {
  const s = list.toSorted((a, b) => a - b), at = (p: number): string => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1);
  console.log(name.padEnd(24), `${list.length} times, half under ${at(0.5)}, 99% under ${at(0.99)}, worst ${at(1)} ms`);
}
