/** The build is one page and the pictures it fetches from beside it, and has room for what the city needs. The page itself loads nothing else. */
import { readdirSync, readFileSync, statSync } from 'node:fs';

/** Alex: don't worry about file size. This only catches a mistake. */
const LIMIT_MB = 900;
/** What one version of the private page takes, all files together. A larger build still runs everywhere else, so it only gets a warning. */
const PAGE_MB = 2 ** 28 / 1e6;
const KINDS = /\.(?:html|webp|jpg|glb|ktx2|flac|mp3)$/;
const problems: string[] = [];

const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`);
for (const f of files) if (!KINDS.test(f)) problems.push(`it holds ${f}, which the private page may refuse to serve`);
const mb = files.reduce((sum, f) => sum + statSync(f).size, 0) / 1e6;
if (mb > LIMIT_MB) problems.push(`it is ${mb.toFixed(1)} MB, over the ${LIMIT_MB} MB limit`);
// One upload takes 256 files and the rest can follow in the next, so this too only catches a mistake.
if (files.length > 900) problems.push(`it is ${files.length} files, over the limit of 900`);

const html = readFileSync('dist/index.html', 'utf8');
const page = statSync('dist/index.html').size / 2 ** 20;
if (page > 15) problems.push(`index.html is ${page.toFixed(1)} MiB, and the private page takes 16. Put what is large in public`);
for (const [tag] of html.matchAll(/<(?:script|link|img)\b[^>]*\b(?:src|href)="(?!data:)[^"]*"[^>]*>/g)) {
  problems.push(`it loads something from outside: ${tag.slice(0, 120)}`);
}

for (const p of problems) console.error(`Build: ${p}`);
if (problems.length > 0) process.exit(1);
console.log(`dist, ${files.length} files, ${mb.toFixed(1)} MB. The private page has room for ${(PAGE_MB - mb).toFixed(1)} MB more`);
if (mb > PAGE_MB) console.warn('Build: too large for the private page. See The private page in docs/PROGRESS.md');
