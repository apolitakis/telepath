/** Builds the listening page into `out/listen`: `index.html` and the recordings in `sounds`, ready to publish. See docs/SOUND.md. */
import { execFileSync } from 'node:child_process';
import { cpSync, renameSync, statSync } from 'node:fs';
import { build } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { named } from './named.ts';

const version = execFileSync('git', ['rev-parse', '--short', 'HEAD']).toString().trim();
await build({
  configFile: false,
  logLevel: 'warn',
  // Of what the game fetches, this page needs only the recordings.
  publicDir: false,
  define: { __BUILD__: JSON.stringify(version) },
  build: { target: 'es2023', outDir: 'out/listen', emptyOutDir: true, assetsInlineLimit: 100_000_000, rollupOptions: { input: 'listen.html' } },
  plugins: [named, viteSingleFile({ removeViteModuleLoader: true })],
});
cpSync('public/sounds', 'out/listen/sounds', { recursive: true });
cpSync('src/listen/tries.flac', 'out/listen/sounds/tries.flac');
renameSync('out/listen/listen.html', 'out/listen/index.html');
console.log(`out/listen/index.html, ${(statSync('out/listen/index.html').size / 1000).toFixed(0)} KB, sound at ${version}`);
