import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chromium, type Browser, type Page } from 'playwright';
import type { Handle } from '../src/app/main.ts';
import { createServer } from 'vite';

/** Draws WebGL in software when there is no graphics card. A Mac always has one, and its Chrome plays far too slowly without it. */
const ARGS = process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
/** Cloud containers may hold a browser for another Playwright version here. */
const PREINSTALLED = '/opt/pw-browsers/chromium';

export async function launch(): Promise<Browser> {
  if (existsSync(chromium.executablePath())) return chromium.launch({ args: ARGS });
  if (existsSync(PREINSTALLED)) return chromium.launch({ args: ARGS, executablePath: PREINSTALLED });
  // A computer with Chrome on it needs no second browser.
  const own = await chromium.launch({ args: ARGS, channel: 'chrome' }).catch(() => null);
  if (own) return own;
  console.log('Installing the browser used for screenshots');
  execFileSync('npx', ['playwright', 'install', 'chromium'], { stdio: 'inherit' });
  return chromium.launch({ args: ARGS });
}

/** Serves the game from source. */
export async function serve(): Promise<{ url: string; close: () => Promise<void> }> {
  const server = await createServer({ server: { port: 0, hmr: false, watch: null }, logLevel: 'error' });
  await server.listen();
  return { url: server.resolvedUrls!.local[0], close: () => server.close() };
}

/** Collects everything that went wrong on a page: thrown errors, console errors and warnings. */
export function watchForProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    // Reading pixels back for a screenshot is slow in software rendering, and says so, as it does when a large map loads. That is expected.
    if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message (OpenGL, Performance')) problems.push(m.text());
  });
  return problems;
}

/** Opens the game with time under manual control and waits until it has drawn. */
export async function openGame(page: Page, url: string, query: string): Promise<void> {
  await page.goto(`${url}?${query}${query ? '&' : ''}manual`);
  await page.waitForFunction(() => window.telepath !== undefined, null, { timeout: 240_000 });
}

declare global {
  interface Window {
    telepath?: Handle;
    /** A controller that isn't there. */
    pretend?: { move(right: number, up: number): void; aim(right: number, up: number): void; tap(button: number): void; hold(button: number, down: boolean): void; frame(now: number): void };
  }
}

/**
 * Plugs a pretend Xbox controller into a page before it loads. A tap goes down on one look at the controller and up
 * on the next. With `clock`, time only passes when frame() is called, as fast as the machine can go.
 */
export async function pretendPad(page: Page, clock = false): Promise<void> {
  await page.addInitScript((clock) => {
    const axes = [0, 0, 0, 0];
    const waiting: number[] = [];
    const held = new Set<number>();
    let down = -1;
    let next: FrameRequestCallback | null = null;
    let time = 0;
    navigator.getGamepads = () => {
      // Up again before the next goes down, as a thumb would.
      down = down >= 0 ? -1 : waiting.shift() ?? -1;
      const buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: i === down || held.has(i), touched: i === down, value: Number(i === down || held.has(i)) }));
      return [{ index: 0, id: 'Pretend (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', mapping: 'standard', connected: true, axes: [...axes], buttons } as unknown as Gamepad];
    };
    window.pretend = {
      move: (right, up) => void ([axes[0], axes[1]] = [right, -up]),
      aim: (right, up) => void ([axes[2], axes[3]] = [right, -up]),
      hold: (button, on) => void (on ? held.add(button) : held.delete(button)),
      tap: (button) => void waiting.push(button),
      frame: (now) => {
        time = now;
        const call = next;
        next = null;
        call?.(now);
      },
    };
    if (clock) {
      window.requestAnimationFrame = (call) => ((next = call), 1);
      performance.now = () => time;
    }
  }, clock);
}
