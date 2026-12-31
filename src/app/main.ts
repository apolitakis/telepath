import '../ui/theme.css';
import { BLOCK, DOORS, KINDS, SITUATIONS, START } from '../content/index.ts';
import type { InputFrame } from '../sim/input.ts';
import { STILL } from '../sim/input.ts';
import type { Cast } from '../sim/people.ts';
import { DT, eyeHeight } from '../sim/player.ts';
import { createWorld, doorAhead, step, type World } from '../sim/world.ts';
import { POSES, type Pose } from '../render/hands.ts';
import { View, type Eyes } from '../render/view.ts';
import { h } from '../ui/dom.ts';
import { Pages } from '../ui/pages.ts';
import { prompt } from '../ui/prompts.ts';
import { Controls, type Tool } from './controls.ts';
import { addNote, asText, clearNotes, readNotes, type Note } from './notes.ts';
import { readOptions } from './options.ts';
import { keepSettings, loadSettings } from './settings.ts';

declare const __BUILD__: string;

const options = readOptions(location.search);
const settings = loadSettings(options.set);
const radians = Math.PI / 180;

function fresh(old?: World): World {
  const start = options.at ? { x: options.at[0], y: options.at[1], z: options.at[2], yaw: (options.at[3] ?? 0) * radians } : START;
  const situation = SITUATIONS.find((s) => s.id === options.situation) ?? SITUATIONS[0];
  return createWorld({ boxes: BLOCK, doors: DOORS, start, sea: { x: 1.5, y: 0, z: 21.8, yaw: Math.PI } }, options.seed, options.at ? { ...situation, start } : situation, KINDS, old);
}

let world = fresh();
const view = new View(world, settings);
const controls = new Controls(window, settings);
const pages = new Pages(settings);
controls.yaw = world.player.yaw;
controls.pitch = (options.at?.[4] ?? 0) * radians;

const dot = h('div.dot');
const offer = h('div.offer', { hidden: true });
const word = h('div.word', { hidden: true });
const perf = h('div.perf', { hidden: !options.perf });
document.body.append(view.canvas, dot, offer, word, pages.root, perf);

/** The eyes at the last tick and the one before, to draw between. */
const eyes = { from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, dip: 0, dipSpeed: 0, bob: 0 };
function placeEyes(): void {
  const p = world.player;
  eyes.from = eyes.to;
  eyes.to = { x: p.x, y: p.y + eyeHeight(p), z: p.z };
}
placeEyes();
eyes.from = eyes.to;

let frozen = false;
let late = 0;
let seconds = 0;
let notes: Note[] = readNotes();

function say(text: string, forSeconds = 1.6): void {
  word.textContent = text;
  word.hidden = false;
  word.style.opacity = '1';
  clearTimeout(quiet);
  quiet = window.setTimeout(() => (word.style.opacity = '0'), forSeconds * 1000);
}
let quiet = 0;

function tick(input: InputFrame): void {
  step(world, input);
  placeEyes();
  // Steps up a stair are smoothed over a few frames, and a landing bends the knees.
  const rise = eyes.to.y - eyes.from.y;
  if (world.player.grounded && !world.player.climb && Math.abs(rise) > 0.08 && Math.abs(rise) < 0.4) eyes.dip -= rise;
  for (const e of world.happened) if (e.what === 'land') eyes.dipSpeed -= Math.min(2.4, e.how * 0.16);
  eyes.dipSpeed += (-eyes.dip * 190 - eyes.dipSpeed * 20) * DT;
  eyes.dip += eyes.dipSpeed * DT;
}

function look(part: number): Eyes {
  const p = world.player;
  const { from, to } = eyes;
  const bob = [0, 0.4, 1][settings.bob];
  const pace = Math.min(1, Math.hypot(p.vx, p.vz) / 7) * (p.grounded ? 1 : 0);
  eyes.bob += (pace - eyes.bob) * 0.15;
  const stride = (p.strode / 1.9) * Math.PI;
  return {
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part + eyes.dip + Math.abs(Math.sin(stride)) * 0.05 * bob * eyes.bob,
    z: from.z + (to.z - from.z) * part,
    yaw: controls.yaw, pitch: controls.pitch, roll: Math.cos(stride) * 0.004 * bob * eyes.bob,
  };
}

// --- Pages, the mouse and the notes ---

let writing: HTMLTextAreaElement | null = null;

function play(): void {
  pages.show(null);
  controls.active = true;
  controls.release();
}

/** Browsers catch the mouse only after a click, and refuse for a second after Esc. */
async function catchMouse(): Promise<boolean> {
  if (document.pointerLockElement) return true;
  for (const how of [{ unadjustedMovement: true }, undefined]) {
    try {
      await view.canvas.requestPointerLock(how);
      return true;
    } catch {
      // The first way asks for raw movement, which not every system has.
    }
  }
  return false;
}

let refused = 0;
pages.onGo = () => {
  if (controls.device !== 'keys') return play();
  void catchMouse().then((ok) => {
    // Refused twice, it isn't coming, and playing without it beats not playing.
    if (ok || ++refused > 1) play();
    else pages.show(pages.open ?? 'pause', 'The browser kept the mouse. Click once more.');
  });
};
pages.onSet = () => keepSettings(settings);
pages.extra = () => {
  if (notes.length === 0) return null;
  const copy = h('button', { type: 'button' }, h('u', null, `Copy ${notes.length === 1 ? 'your note' : `${notes.length} notes`}`));
  copy.addEventListener('click', () => {
    navigator.clipboard.writeText(asText(notes)).then(() => (copy.textContent = 'Copied. Paste them to Claude'), () => copy.replaceWith(h('textarea', { value: asText(notes), rows: 6, style: 'width:100%' })));
  });
  const wipe = h('button', { type: 'button', onclick: () => { clearNotes(); notes = []; pages.draw(); } }, h('u', null, 'Throw away'));
  return h('p.small', { style: 'display:flex;gap:18px' }, copy, wipe);
};

function pause(): void {
  if (pages.open) return;
  controls.active = false;
  controls.release();
  if (document.pointerLockElement) document.exitPointerLock();
  pages.show('pause');
}

document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && controls.device === 'keys' && !writing) pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !options.manual) pause();
});

function write(): void {
  controls.active = false;
  controls.release();
  const box = h('textarea', { maxLength: 600, 'aria-label': 'Your note' }) as HTMLTextAreaElement;
  const panel = h('div.note', null, box, h('p', null, h('kbd', null, 'Enter'), 'keeps it with this spot', h('kbd', null, 'Esc'), 'drops it'));
  writing = box;
  const done = (keep: boolean): void => {
    if (!writing) return;
    writing = null;
    panel.remove();
    if (keep && box.value.trim()) {
      notes = addNote(world, box.value.trim(), `look ${options.look}`, __BUILD__);
      say('Kept. Copy your notes from the pause page');
    }
    if (controls.device === 'keys') void catchMouse().then((ok) => (ok ? play() : pause()));
    else play();
  };
  box.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      done(true);
    } else if (e.key === 'Escape') done(false);
  });
  document.body.append(panel);
  // The key that opened it would otherwise be typed.
  setTimeout(() => box.focus());
}

function tool(what: Tool): void {
  if (what === 'pause') pause();
  else if (what === 'note') write();
  else if (what === 'freeze') {
    frozen = !frozen;
    say(frozen ? 'Time stands still' : 'Time runs');
  } else if (what === 'reset') {
    world = fresh(world);
    controls.yaw = world.player.yaw;
    controls.pitch = 0;
    placeEyes();
    eyes.from = eyes.to;
    eyes.dip = eyes.dipSpeed = 0;
    say('Start over');
  }
}
controls.onTool = tool;
controls.onDevice = () => {
  pages.device = controls.device;
  if (pages.open) pages.draw();
};
window.addEventListener('keydown', (e) => {
  if (!pages.open || writing) return;
  const way: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  const go = way[e.code];
  if (go) pages.move(...go);
  else if (e.code === 'Enter' || e.code === 'Space') pages.press();
  else return;
  e.preventDefault();
});

// --- The loop ---

const times: number[] = [];
let before = performance.now();

function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - before) / 1000);
  before = now;
  // The press that opens a page must not also close it.
  const wasOpen = pages.open !== null;
  controls.look(now, dt);
  if (wasOpen && pages.open) {
    const { step: way, pressed } = controls.pads;
    if (way) pages.move(way[0], way[1]);
    if (pressed.includes('south')) pages.press();
    else if (pages.open === 'pause' && (pressed.includes('menu') || pressed.includes('east'))) play();
    controls.release();
  }
  const running = controls.active;
  if (running) {
    late += dt;
    seconds += dt;
    for (let i = 0; late >= DT && i < 6; i++, late -= DT) tick(controls.read());
    if (late > DT) late = 0;
  } else if (pages.open === 'title') seconds += dt;
  show(running ? late / DT : 1);
  if (options.perf) {
    times.push(now);
    while (times[0] < now - 1000) times.shift();
    const { render, memory } = view.renderer.info;
    perf.textContent = `${times.length} fps\n${(performance.now() - now).toFixed(1)} ms script\n${render.calls} draws, ${Math.round(render.triangles / 1000)}k triangles\n${memory.geometries} meshes, ${memory.textures} textures\n${view.canvas.width} x ${view.canvas.height}`;
  }
}

function show(part: number): void {
  let at = look(part);
  // Behind the title the view drifts over the plaza.
  if (pages.open === 'title') at = { x: 8 + Math.sin(seconds * 0.05) * 5, y: 3.4, z: 20.5, yaw: 0.28 + Math.sin(seconds * 0.07) * 0.18, pitch: -0.02, roll: 0 };
  view.draw(world, at, seconds, part);
  dot.hidden = pages.open !== null;
  const door = pages.open ? null : doorAhead(world);
  offer.hidden = !door;
  if (door) offer.replaceChildren(prompt('use', controls.device), door.locked && !door.wide ? 'Locked' : door.wide ? 'Close' : 'Open');
}

// --- For tools and curious people ---

export interface Handle {
  world: World;
  step(n: number, input?: Partial<InputFrame>): void;
  draw(): void;
  view: View;
  controls: Controls;
  pages: Pages;
  poses: Record<string, Pose>;
  /** A world with only these people in it, for looking at. */
  stage(people: Cast[]): World;
  stats(): { tick: number; calls: number; triangles: number };
}
declare global {
  interface Window {
    telepath?: Handle;
  }
}

await view.wear(options.look);
await document.fonts.ready;
if (options.play || options.manual) play();
else pages.show('title');
if (options.manual) controls.active = false;

window.telepath = {
  get world() {
    return world;
  },
  view,
  controls,
  pages,
  poses: POSES,
  stage: (people) => createWorld(world.place, 'stage', { id: 'stage', name: '', people }, KINDS, world),
  step(n, input = {}) {
    if (input.yaw !== undefined) controls.yaw = input.yaw;
    if (input.pitch !== undefined) controls.pitch = input.pitch;
    for (let i = 0; i < n; i++) {
      tick({ ...STILL, yaw: controls.yaw, pitch: controls.pitch, ...input });
      seconds += DT;
    }
  },
  draw: () => show(1),
  stats: () => ({ tick: world.tick, calls: view.renderer.info.render.calls, triangles: view.renderer.info.render.triangles }),
};
if (options.manual) show(1);
else requestAnimationFrame(frame);
