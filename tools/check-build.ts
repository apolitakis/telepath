/** The build has to be one HTML file that needs nothing else, under 15 MB. */
import { readdirSync, readFileSync, statSync } from 'node:fs';

const LIMIT_MB = 15;
const problems: string[] = [];

const files = readdirSync('dist');
if (files.length !== 1 || files[0] !== 'index.html') problems.push(`dist holds ${files.join(', ')}`);

const mb = statSync('dist/index.html').size / 1e6;
if (mb > LIMIT_MB) problems.push(`it is ${mb.toFixed(1)} MB, over the ${LIMIT_MB} MB limit`);

const html = readFileSync('dist/index.html', 'utf8');
for (const [tag] of html.matchAll(/<(?:script|link|img)\b[^>]*\b(?:src|href)="(?!data:)[^"]*"[^>]*>/g)) {
  problems.push(`it loads something from outside: ${tag.slice(0, 120)}`);
}

for (const p of problems) console.error(`Build: ${p}`);
if (problems.length > 0) process.exit(1);
console.log(`dist/index.html, ${mb.toFixed(2)} MB`);
