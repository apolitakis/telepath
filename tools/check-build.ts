/** The build is one page and the pictures it fetches from beside it, and has room for what the city needs. The page itself loads nothing else. */
import { readdirSync, readFileSync, statSync } from 'node:fs';

/** Alex: don't worry about file size. This only catches a mistake. What the private page takes is another matter, see `tools/page.ts`. */
const LIMIT_MB = 20_000;
const KINDS = /\.(?:html|webp|jpg|glb|ktx2|flac)$/;
const problems: string[] = [];

const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`);
for (const f of files) if (!KINDS.test(f) && !f.startsWith('dist/full/')) problems.push(`it holds ${f}, which the private page may refuse to serve. What only the Windows program needs goes into public/full`);
const mb = files.reduce((sum, f) => sum + statSync(f).size, 0) / 1e6;
if (mb > LIMIT_MB) problems.push(`it is ${mb.toFixed(1)} MB, over the ${LIMIT_MB} MB limit`);

const html = readFileSync('dist/index.html', 'utf8');
const page = statSync('dist/index.html').size / 2 ** 20;
if (page > 15) problems.push(`index.html is ${page.toFixed(1)} MiB, and the private page takes 16. Put what is large in public`);
for (const [tag] of html.matchAll(/<(?:script|link|img)\b[^>]*\b(?:src|href)="(?!data:)[^"]*"[^>]*>/g)) {
  problems.push(`it loads something from outside: ${tag.slice(0, 120)}`);
}

for (const p of problems) console.error(`Build: ${p}`);
if (problems.length > 0) process.exit(1);
console.log(`dist, ${files.length} files, ${mb.toFixed(1)} MB`);
