/**
 * Moves models of a finished build into the private page's own store, which holds 1 GB, since one version of the page holds 256 MiB.
 *
 *   node tools/store.ts           what still has to be uploaded, in calls that `upload_asset` takes
 *   node tools/store.ts id...     the ids that the last call gave, in its order
 *   node tools/store.ts move      takes what is uploaded out of dist, and tells the page where it is
 *
 * What is uploaded stands in tools/store.json, by content. A model that changes gets a new id, and older builds keep the old one.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';

const LIST = 'tools/store.json', NEXT = 'out/store-next.json';
/** One call takes 25 files and 64 MiB. */
const MANY = 25, LONG = 60e6;
/** Small ones stay with the page: there are many, and they hardly fill it. */
const LARGE = 600_000;

const known = (existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : {}) as Record<string, string>;
const sha = (file: string): string => createHash('sha256').update(readFileSync(`dist/${file}`)).digest('hex').slice(0, 24);
const models = ['props', 'people', 'night'].flatMap((d) => readdirSync(`dist/${d}`).filter((f) => f.endsWith('.glb')).map((f) => `${d}/${f}`))
  .filter((f) => statSync(`dist/${f}`).size > LARGE).map((file) => ({ file, sha: sha(file), size: statSync(`dist/${file}`).size }));
const said = process.argv.slice(2);

if (said[0] === 'move') {
  const moved = models.filter((m) => known[m.sha]);
  const where = Object.fromEntries(moved.map((m) => [m.file, known[m.sha]]));
  // The game asks for its files by name, wherever they are.
  const script = `<script>{const w=${JSON.stringify(where)},f=fetch,at=(u)=>w[new URL(u,document.baseURI).href.slice(new URL('.',document.baseURI).href.length)];window.fetch=(u,o)=>{const id=at(u.url??u);return id?f('/_blob/'+id,o):f(u,o)}}</script>`;
  const html = readFileSync('dist/index.html', 'utf8'), head = html.indexOf('<script');
  writeFileSync('dist/index.html', html.slice(0, head) + script + html.slice(head));
  for (const m of moved) rmSync(`dist/${m.file}`);
  console.log(`${moved.length} models, ${(moved.reduce((n, m) => n + m.size, 0) / 1e6).toFixed(1)} MB, now come from the store`);
} else {
  if (said.length > 0) {
    const asked = JSON.parse(readFileSync(NEXT, 'utf8')) as { sha: string }[];
    if (asked.length !== said.length || said.some((id) => !/^[0-9a-f]{32}$/.test(id))) throw new Error(`${asked.length} ids of 32 characters, please`);
    asked.forEach((m, i) => (known[m.sha] = said[i]));
    writeFileSync(LIST, `${JSON.stringify(known, null, 1)}\n`);
  }
  const left = models.filter((m) => !known[m.sha]), next: typeof left = [];
  for (const m of left) if (next.length < MANY && next.reduce((n, x) => n + x.size, m.size) < LONG) next.push(m);
  writeFileSync(NEXT, JSON.stringify(next));
  console.log(`${left.length} of ${models.length} models, ${(left.reduce((n, m) => n + m.size, 0) / 1e6).toFixed(1)} MB, are not in the store. Next:`);
  console.log(next.map((m) => m.file).join(' '));
}
