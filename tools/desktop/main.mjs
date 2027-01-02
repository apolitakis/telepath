/**
 * The game as a program for Windows, macOS or Linux, in a browser of its own. `tools/desktop.ts` packs it.
 *
 *   Telepath.exe            plays, full screen. F11 leaves and enters full screen, F8 measures
 *   Telepath.exe --bench    measures how fast this computer draws the city, and writes results beside the program
 *   Telepath.exe --bench --short    one place and one size, to see that it works
 */
import { app, BrowserWindow, protocol, screen, session } from 'electron';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { cpus, release, totalmem } from 'node:os';
import { basename, dirname, extname, join, normalize, sep } from 'node:path';
import { LOADS, page, SHORT } from './plan.mjs';

const HERE = import.meta.dirname;
const GAME = join(HERE, 'game');
const { title } = JSON.parse(readFileSync(join(HERE, 'package.json'), 'utf8'));
/** Where the program lies. What it writes goes into folders beside it. */
const BESIDE = app.isPackaged ? dirname(process.execPath) : process.cwd();
const TYPES = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.ktx2': 'application/octet-stream', '.flac': 'audio/flac' };
const measuring = process.argv.includes('--bench');
const short = process.argv.includes('--short');

// On a laptop this picks the real graphics card instead of the one in the processor.
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// Windows enlarges everything on a 4K television, often three times, and the game would draw that much smaller. It sizes its menus itself.
app.commandLine.appendSwitch('force-device-scale-factor', '1');
if (measuring) {
  // Frames come as fast as they can be drawn, not as fast as the screen shows them.
  app.commandLine.appendSwitch('disable-frame-rate-limit');
  app.commandLine.appendSwitch('disable-gpu-vsync');
  // Nobody is to end a card that thinks for long while it builds its shaders.
  app.commandLine.appendSwitch('disable-gpu-watchdog');
}
// It asks nobody anything over the internet.
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-background-networking');
// The browser inside still asked Google for a spelling dictionary when it started. Now no name on any network can be found.
app.commandLine.appendSwitch('host-rules', 'MAP * ~NOTFOUND');
protocol.registerSchemesAsPrivileged([{ scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

/** The game's own files, and nothing else on this computer. */
async function serve(request) {
  const path = normalize(join(GAME, decodeURIComponent(new URL(request.url).pathname)));
  const file = path === GAME + sep ? join(GAME, 'index.html') : path;
  if (!file.startsWith(GAME + sep)) return new Response(null, { status: 403 });
  try {
    return new Response(await readFile(file), { headers: { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' } });
  } catch {
    return new Response(null, { status: 404 });
  }
}

/** The screen the game is on, or the one with the mouse before there is a window. */
const screenOf = (window) => (window ? screen.getDisplayMatching(window.getBounds()) : screen.getDisplayNearestPoint(screen.getCursorScreenPoint()));
/** How many pixels a screen has. */
const pixelsOf = ({ size, scaleFactor }) => [Math.round(size.width * scaleFactor), Math.round(size.height * scaleFactor)];

function open() {
  const { x, y, width, height } = screenOf().workArea;
  const [w, h] = [Math.min(1600, width), Math.min(900, height)];
  const window = new BrowserWindow({
    x: x + Math.round((width - w) / 2), y: y + Math.round((height - h) / 2), width: w, height: h, fullscreen: !short, backgroundColor: '#000000', autoHideMenuBar: true, title,
    webPreferences: { backgroundThrottling: false, /* Or it fetches a dictionary. */ spellcheck: false },
  });
  window.removeMenu();
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (e) => e.preventDefault());
  return window;
}

/** A television gets plugged in, or a screen changes its resolution: the game fills whatever it is on now. */
function follow(window) {
  let soon;
  const look = () => {
    clearTimeout(soon);
    // Windows moves things around for a moment, and mostly gets it right.
    soon = setTimeout(() => {
      if (window.isDestroyed() || !window.isFullScreen()) return;
      const { bounds } = screenOf(window);
      const now = window.getBounds();
      if (['x', 'y', 'width', 'height'].every((k) => now[k] === bounds[k])) return;
      window.once('leave-full-screen', () => {
        window.setBounds(bounds);
        window.setFullScreen(true);
      });
      window.setFullScreen(false);
    }, 800);
  };
  for (const what of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(what, look);
}

/** Clips go straight into a folder. A dialog would need a mouse. */
function keepClips() {
  session.defaultSession.on('will-download', (_, item) => {
    const folder = join(BESIDE, 'clips');
    mkdirSync(folder, { recursive: true });
    const name = basename(item.getFilename()) || 'clip';
    const end = extname(name);
    let path = join(folder, name);
    for (let i = 2; existsSync(path); i++) path = join(folder, `${name.slice(0, name.length - end.length)} ${i}${end}`);
    item.setSavePath(path);
  });
}

function play() {
  const window = open();
  follow(window);
  window.webContents.on('before-input-event', (e, key) => {
    if (key.type !== 'keyDown') return;
    if (key.key === 'F11') window.setFullScreen(!window.isFullScreen());
    else if (key.key === 'F8') {
      app.relaunch({ args: [...process.argv.slice(1), '--bench'] });
      app.exit();
    } else return;
    e.preventDefault();
  });
  void window.loadURL('game://telepath/');
}

/** What NVIDIA's own tool says twice a second. It comes with the driver, and other cards have none. */
function watchCard() {
  const seen = [];
  const tool = spawn('nvidia-smi', ['--query-gpu=name,driver_version,utilization.gpu,power.draw,memory.used,clocks.gr', '--format=csv,noheader,nounits', '-lms', '500']);
  tool.on('error', () => {});
  tool.stdout.on('data', (data) => {
    for (const line of data.toString().trim().split('\n')) {
      const [name, driver, busy, watts, memory, clock] = line.split(',').map((s) => s.trim());
      seen.push({ at: Date.now(), name, driver, busy: Number(busy), watts: Number(watts), memory: Number(memory), clock: Number(clock) });
    }
  });
  return { seen, stop: () => tool.kill() };
}

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

async function measure() {
  const window = open();
  const card = watchCard();
  const problems = [];
  window.webContents.on('console-message', (e) => {
    if ((e.level === 'error' || e.level === 'warning') && !problems.includes(e.message) && problems.length < 20) problems.push(e.message);
  });
  window.webContents.on('render-process-gone', (_, why) => problems.push(`The page died: ${why.reason}`));
  const script = readFileSync(join(HERE, 'bench.js'), 'utf8');
  // Players look at their own screen, which can be far wider than the usual three sizes.
  const display = screenOf(window);
  const own = pixelsOf(display);
  const looks = LOADS.map((l) => ({ ...l, sizes: [own, ...l.sizes.filter((size) => size.join() !== own.join())] }));
  const tests = [];
  const loads = [];
  for (const load of short ? [SHORT] : looks) {
    // Some drivers lose the picture when they are asked how long they took. Then the card's own time stays empty.
    const all = async (timer) => {
      const began = Date.now();
      console.log(`Opening ${load.map}`);
      await window.loadURL(`game://telepath/?${load.query}`);
      await window.webContents.executeJavaScript(script);
      await window.webContents.executeJavaScript('window.ready()');
      const seconds = (Date.now() - began) / 1000;
      console.log(`Open after ${Math.round(seconds)} s`);
      const found = await window.webContents.executeJavaScript(`window.bench(${JSON.stringify({ ...load, timer })})`);
      loads.push({ map: load.map, seconds });
      tests.push(...found);
    };
    await all(true).catch((e) => {
      console.log(`Again without the card's clock: ${e.message}`);
      return all(false);
    });
  }
  card.stop();
  for (const t of tests) {
    // The tool looks back a little, so the first moment of every test is left out.
    const during = card.seen.filter((s) => s.at > t.from + 500 && s.at <= t.to);
    t.busy = mean(during.map((s) => s.busy));
    t.watts = mean(during.map((s) => s.watts));
    t.memory = mean(during.map((s) => s.memory));
  }
  const info = await app.getGPUInfo('complete').catch(() => null);
  const result = {
    build: readFileSync(join(GAME, 'build.txt'), 'utf8').trim(), when: new Date().toISOString(),
    computer: {
      card: card.seen[0]?.name ?? info?.auxAttributes?.glRenderer ?? 'unknown', driver: card.seen[0]?.driver ?? null, renderer: info?.auxAttributes?.glRenderer ?? null,
      processor: cpus()[0]?.model.trim(), threads: cpus().length, memory: Math.round(totalmem() / 2 ** 30), system: `${process.platform} ${release()}`,
      screen: `${display.label ? `${display.label}, ` : ''}${own.join(' x ')} at ${Math.round(display.displayFrequency)} Hz`, own, chrome: process.versions.chrome,
    },
    loads, tests, problems,
  };
  const folder = join(BESIDE, 'results');
  mkdirSync(folder, { recursive: true });
  const name = join(folder, `telepath-${result.when.slice(0, 19).replace(/[T:]/g, '-')}`);
  writeFileSync(`${name}.json`, JSON.stringify(result, null, 1));
  writeFileSync(`${name}.html`, page(result, title));
  console.log(`${name}.json`);
  if (short) app.quit();
  else {
    await window.loadFile(`${name}.html`);
    window.webContents.setZoomFactor(Math.max(1, own[1] / 1200));
  }
}

app.on('window-all-closed', () => app.quit());
// Waiting for this at the top would wait for ever: a module has to be through before the program is ready.
void app.whenReady().then(() => {
  protocol.handle('game', serve);
  keepClips();
  session.defaultSession.setPermissionRequestHandler((_, what, answer) => answer(['pointerLock', 'fullscreen', 'clipboard-sanitized-write'].includes(what)));
  if (!measuring) return play();
  return measure().catch((e) => {
    console.error(e);
    app.exit(1);
  });
});
