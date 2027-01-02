/**
 * Makes the build for the private page out of the full one, in `dist-page`. `full` and Manhattan stay away, which only the Windows program has,
 * the large models come from the page's own store, which holds 1 GB, since one version of the page holds 256 MiB, and the browser keeps the files between versions.
 *
 *   npm run page                    builds the game, then the page's copy of it
 *   node tools/page.ts next         which large models to upload next, as many as `upload_asset` takes in one call
 *   node tools/page.ts ids id...    what that call answered, in its order
 *
 * tools/store.json has what is uploaded, by content. A model that changes needs another upload only if the page would be too full without it.
 */
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';

const LIST = 'tools/store.json', NEXT = 'out/store-next.json', PAGE = 'dist-page';
/** One call takes 25 files and 64 MiB. */
const MANY = 25, LONG = 60e6;
/** What one version of the page takes, and its largest file. */
const ROOM = 2 ** 28, SINGLE = 32 * 2 ** 20;
const KINDS = /\.(?:html|webp|jpg|glb|ktx2|flac)$/;

const known = JSON.parse(readFileSync(LIST, 'utf8')) as Record<string, string>;
const files = (dir: string): string[] => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`.slice(dir.length + 1));
const hash = (path: string): string => createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 24);
const sum = (list: readonly { size: number }[]): number => list.reduce((n, f) => n + f.size, 0);
const models = (dir: string): { file: string; sha: string; size: number }[] => files(dir).filter((f) => f.endsWith('.glb') && !f.startsWith('full/'))
  .map((file) => ({ file, sha: hash(`${dir}/${file}`), size: statSync(`${dir}/${file}`).size })).toSorted((a, b) => b.size - a.size);

function next(): void {
  const left = models('dist').filter((m) => !known[m.sha]), take: typeof left = [];
  for (const m of left) if (take.length < MANY && sum(take) + m.size < LONG) take.push(m);
  writeFileSync(NEXT, JSON.stringify(take));
  console.log(`${take.length} models, ${(sum(take) / 1e6).toFixed(1)} MB:`);
  console.log(JSON.stringify(take.map(({ file }) => ({ name: file.split('/').at(-1), path: `${process.cwd()}/dist/${file}` }))));
}

function learn(ids: readonly string[]): void {
  const asked = JSON.parse(readFileSync(NEXT, 'utf8')) as { sha: string }[];
  if (asked.length !== ids.length || new Set(ids).size !== ids.length || ids.some((id) => !/^[0-9a-f]{32}$/.test(id))) throw new Error(`${asked.length} different ids of 32 characters, please`);
  asked.forEach((m, i) => (known[m.sha] = ids[i]));
  writeFileSync(LIST, `${JSON.stringify(known, null, 1)}\n`);
}

/**
 * Runs in the page before the game does. The game asks for its files by name, and hears nothing of this: where a file is, and that it is kept on
 * this machine by its content, since a new version of the page would otherwise fetch everything again. `window.came` counts both, and lists what didn't come.
 */
function elsewhere(where: Record<string, [sha: string, id?: string]>): void {
  const real = window.fetch, came = ((window as { came?: object }).came = { kept: 0, fetched: 0, missed: [] as string[] });
  const here = new URL('.', document.baseURI).href, key = (sha: string): string => `https://kept.invalid/${sha}`;
  // Not every frame may keep things.
  const shelf = (async () => await caches.open('files'))().catch(() => null);
  window.fetch = async (what, how) => {
    const name = new URL(what instanceof Request ? what.url : what, document.baseURI).href.slice(here.length), [sha, id] = where[name] ?? [];
    if (!sha) return real(what, how);
    const kept = await shelf, had = await kept?.match(key(sha)).catch(() => undefined);
    if (had) { came.kept++; return had; }
    const answer = await real(id ? `/_blob/${id}` : what, how);
    if (!answer.ok) { came.missed.push(name); return answer; }
    came.fetched++;
    if (kept) void kept.put(key(sha), answer.clone()).catch(() => {});
    return answer;
  };
  // What no version needs anymore goes, long after the game has loaded.
  setTimeout(() => void shelf.then(async (kept) => {
    const now = new Set(Object.values(where).map(([sha]) => key(sha)));
    for (const { url } of (await kept?.keys()) ?? []) if (!now.has(url)) await kept!.delete(url);
  }).catch(() => {}), 300_000);
}

function make(): void {
  execSync('npm run --silent build', { stdio: 'inherit', env: { ...process.env, PAGE: 'game' } });
  rmSync(PAGE, { recursive: true, force: true });
  cpSync('dist', PAGE, { recursive: true });
  rmSync(`${PAGE}/full`, { recursive: true, force: true });
  const stored = models(PAGE).filter((m) => known[m.sha]);
  const html = readFileSync(`${PAGE}/index.html`, 'utf8'), head = html.indexOf('<script');
  // Pictures go through image elements, which ask the page themselves.
  const where = files(PAGE).filter((f) => /\.(?:glb|ktx2|flac)$/.test(f)).map((file): [string, [string, string?]] => {
    const sha = hash(`${PAGE}/${file}`);
    return [file, known[sha] && file.endsWith('.glb') ? [sha, known[sha]] : [sha]];
  });
  const script = `<script>(${elsewhere.toString()})(${JSON.stringify(Object.fromEntries(where))})</script>`;
  writeFileSync(`${PAGE}/index.html`, html.slice(0, head) + script + html.slice(head));
  for (const m of stored) rmSync(`${PAGE}/${m.file}`);

  const all = files(PAGE).map((file) => ({ file, size: statSync(`${PAGE}/${file}`).size }));
  const wrong = [
    ...all.filter((f) => !KINDS.test(f.file)).map((f) => `it may refuse to serve ${f.file}`),
    ...all.filter((f) => f.size > SINGLE).map((f) => `${f.file} is over 32 MiB`),
    ...(statSync(`${PAGE}/index.html`).size > 15 * 2 ** 20 ? ['index.html is over 15 MiB, and it takes 16. Put what is large in public'] : []),
    ...(sum(all) > ROOM ? ['it is too full. Upload more with `node tools/page.ts next`'] : []),
  ];
  for (const w of wrong) console.error(`Page: ${w}`);
  console.log(`${PAGE}, ${all.length} files, ${(sum(all) / 1e6).toFixed(1)} MB, with ${stored.length} models of ${(sum(stored) / 1e6).toFixed(1)} MB from the store. Room for ${((ROOM - sum(all)) / 1e6).toFixed(1)} MB more`);
  if (wrong.length) process.exit(1);
}

const [what, ...ids] = process.argv.slice(2);
if (what === 'ids') learn(ids);
else if (what === 'next') next();
else if (existsSync('public')) make();
