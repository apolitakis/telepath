/** Builds the city's map as a page of its own into `out/map/index.html`, ready to publish. It is the map of the game, from the same plan. */
import { renameSync, statSync } from 'node:fs';
import { build } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { named } from './named.ts';

await build({
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  define: { __BUILD__: JSON.stringify('map') },
  build: { target: 'es2023', outDir: 'out/map', emptyOutDir: true, assetsInlineLimit: 100_000_000, rollupOptions: { input: 'map.html' } },
  plugins: [named, viteSingleFile({ removeViteModuleLoader: true })],
});
renameSync('out/map/map.html', 'out/map/index.html');
console.log(`out/map/index.html, ${(statSync('out/map/index.html').size / 1000).toFixed(0)} KB`);
