/** The viewer as one folder to publish: node tools/landmarks/ship.ts. It lands in out/landmarks/site. */
import { cpSync, mkdirSync, readdirSync, renameSync, statSync } from 'node:fs';
import { build } from 'vite';
import { LANDMARKS } from '../../src/landmarks/landmarks.ts';

const out = 'out/landmarks/site';
await build({ configFile: false, logLevel: 'warn', base: './', publicDir: false, build: { target: 'es2023', outDir: out, emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 4000, rollupOptions: { input: 'landmarks.html' } } });
renameSync(`${out}/landmarks.html`, `${out}/index.html`);
mkdirSync(`${out}/people`);
for (const who of ['clerk', 'cook', 'courier', 'guard', 'passer']) for (const far of ['', '-far']) cpSync(`public/people/${who}${far}.glb`, `${out}/people/${who}${far}.glb`);
for (const f of ['streets.ktx2', 'signs.webp', 'surfaces', ...LANDMARKS.map((l) => `${l.id}.ktx2`)]) cpSync(`art/landmarks/${f}`, `${out}/data/${f}`, { recursive: true });
// The signs of the city set their words from the game's own letters.
mkdirSync(`${out}/screen`);
cpSync('public/screen/letters.webp', `${out}/screen/letters.webp`);
const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => statSync(`${f.parentPath}/${f.name}`).size);
console.log(`${out}, ${files.length} files, ${(files.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB, the largest ${(Math.max(...files) / 1e6).toFixed(1)} MB`);
