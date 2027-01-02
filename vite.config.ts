import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { named } from './tools/named.ts';
import { packModels } from './tools/pack.ts';

let build = 'source';
try {
  build = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
} catch {
  // Not a checkout, so the build has no name.
}

export default defineConfig({
  // Notes say which build they are about.
  define: { __BUILD__: JSON.stringify(build), PAGE_MAP: JSON.stringify(process.env.PAGE ?? '') },
  optimizeDeps: { entries: ['index.html'] },
  build: {
    target: 'es2023',
    // Everything goes into one HTML file, so every asset is inlined.
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 20_000,
  },
  plugins: [named, viteSingleFile({ removeViteModuleLoader: true }), { name: 'pack', apply: 'build', closeBundle: () => packModels('dist') }],
  // The longest break-in takes 25 seconds alone, and more with the build beside it.
  test: { include: ['tests/**/*.test.ts'], testTimeout: 90_000 },
});
