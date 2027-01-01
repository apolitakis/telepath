/**
 * Packs the built game as a program that needs no browser and no internet. Run `npm run build` first.
 *
 *   npm run desktop                 for Windows, into out/desktop/Telepath, and a zip beside it
 *   npm run desktop -- linux-x64 --try    also measures one place here, to see that it works
 *
 * The browser inside is Electron, free and under the MIT license. It is fetched once from its own releases and compared with their list of sums.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { NAME } from '../src/content/name.ts';

const VERSION = '45.8.3';
const SUMS: Record<string, string> = {
  'win32-x64': 'ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600',
  'linux-x64': '274b637d90afc70e027efac2423161769b4ccc953c3af248d0287af6e6fe5d4c',
};
const { values, positionals } = parseArgs({ allowPositionals: true, options: { try: { type: 'boolean', default: false } } });
const system = positionals[0] ?? 'win32-x64';
if (!SUMS[system]) throw new Error(`No sum for ${system}. There are: ${Object.keys(SUMS).join(', ')}. Others are in SHASUMS256.txt of the release`);
if (!existsSync('dist/index.html')) throw new Error('There is no build. Run npm run build first');

const keep = `out/desktop/electron-v${VERSION}-${system}.zip`;
mkdirSync('out/desktop', { recursive: true });
if (!existsSync(keep)) execFileSync('curl', ['-fsSL', '-o', keep, `https://github.com/electron/electron/releases/download/v${VERSION}/electron-v${VERSION}-${system}.zip`], { stdio: 'inherit' });
const sum = createHash('sha256').update(readFileSync(keep)).digest('hex');
if (sum !== SUMS[system]) {
  rmSync(keep);
  throw new Error(`${keep} isn't the file its makers published`);
}

const windows = system.startsWith('win32');
const to = `out/desktop/${windows ? 'Telepath' : `Telepath-${system}`}`;
rmSync(to, { recursive: true, force: true });
execFileSync('unzip', ['-q', keep, '-d', to]);
renameSync(`${to}/electron${windows ? '.exe' : ''}`, `${to}/Telepath${windows ? '.exe' : ''}`);
rmSync(`${to}/resources/default_app.asar`, { force: true });
for (const file of readdirSync(`${to}/locales`)) if (!file.startsWith('en-US')) rmSync(`${to}/locales/${file}`);
const inside = `${to}/resources/app`;
cpSync('tools/desktop', inside, { recursive: true });
cpSync('dist', `${inside}/game`, { recursive: true });
writeFileSync(`${inside}/game/build.txt`, execFileSync('git', ['rev-parse', '--short', 'HEAD']));
writeFileSync(`${inside}/package.json`, JSON.stringify({ name: 'telepath', productName: 'Telepath', version: '0.0.0', main: 'main.mjs', title: NAME, type: 'module' }));
if (windows) {
  writeFileSync(`${to}/Measure.cmd`, '@start "" "%~dp0Telepath.exe" --bench\r\n');
  rmSync(`${to}.zip`, { force: true });
  execFileSync('zip', ['-qr', '-1', 'Telepath.zip', 'Telepath'], { cwd: 'out/desktop' });
}
console.log(execFileSync('du', ['-sh', to, ...(windows ? [`${to}.zip`] : [])]).toString().trimEnd());

if (values.try) {
  const program = [`${to}/Telepath`, '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--bench', '--short'];
  execFileSync(process.env.DISPLAY ? program[0] : 'xvfb-run', process.env.DISPLAY ? program.slice(1) : ['-a', ...program], { stdio: 'inherit' });
}
