/** Builds the listening page into one file, `out/listen/index.html`, ready to publish. See docs/SOUND.md. */
import { execFileSync } from 'node:child_process';
import { renameSync, statSync } from 'node:fs';
import { build } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const version = execFileSync('git', ['rev-parse', '--short', 'HEAD']).toString().trim();
await build({
  configFile: false,
  logLevel: 'warn',
  define: { __BUILD__: JSON.stringify(version) },
  build: { target: 'es2023', outDir: 'out/listen', emptyOutDir: true, assetsInlineLimit: 100_000_000, rollupOptions: { input: 'listen.html' } },
  plugins: [viteSingleFile({ removeViteModuleLoader: true })],
});
renameSync('out/listen/listen.html', 'out/listen/index.html');
console.log(`out/listen/index.html, ${(statSync('out/listen/index.html').size / 1000).toFixed(0)} KB, sound at ${version}`);
