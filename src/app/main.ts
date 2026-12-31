import '../ui/theme.css';
import { THING, BLOCK, DOORS, HALVES, KINDS, KITS, OFFERED, POST, PRIZE, SITUATIONS, STANDS, START } from '../content/index.ts';
import { FEELING } from '../content/feelings.ts';
import type { InputFrame } from '../sim/input.ts';
import { BUTTON, STILL } from '../sim/input.ts';
import { PLAYER, sideOf } from '../sim/mind.ts';
import type { Cast } from '../sim/people.ts';
import { DT } from '../sim/player.ts';
import type { HalfId } from '../sim/powers.ts';
import { createWorld, doorAhead, eyesOf, postAhead, prizeAhead, shutTo, standAhead, step, type World } from '../sim/world.ts';
import { POSES, type Pose } from '../render/hands.ts';
import { View, type Eyes } from '../render/view.ts';
import { h } from '../ui/dom.ts';
import { Sound } from '../audio/index.ts';
import { mindAhead } from '../sim/spike.ts';
import { Pages } from '../ui/pages.ts';
import { prompt } from '../ui/prompts.ts';
import { Voices } from '../ui/voices.ts';
import { Controls, type Tool } from './controls.ts';
import { addNote, asText, clearNotes, readNotes, type Note } from './notes.ts';
import { readOptions } from './options.ts';
import { Pace } from './pace.ts';
import { CITIES, keepSettings, loadSettings } from './settings.ts';

declare const __BUILD__: string;

const options = readOptions(location.search);
const settings = loadSettings(options.set);
const radians = Math.PI / 180;

/** Some things get a word the first time, and never again. */
const told = new Set<string>();
function first(what: string, text: string, forSeconds = 2.4): void {
  if (told.has(what)) return;
  told.add(what);
  say(text, forSeconds);
}
/** What Borrow reaches for: in a line the first time, and then only by name. */
function sayThing(): void {
  const { name, line } = THING[world.powers.thing];
  const key = `thing ${world.powers.thing}`;
  if (told.has(key)) say(name, 0.8);
  else first(key, line, 3.2);
}
/** Which situation is on. */
let waits = Math.max(0, SITUATIONS.findIndex((s) => s.id === options.situation));
const afterThis = (): number => (waits + 1) % OFFERED;

function fresh(old?: World): World {
  const start = options.at ? { x: options.at[0], y: options.at[1], z: options.at[2], yaw: (options.at[3] ?? 0) * radians } : START;
  const situation = SITUATIONS[waits];
  const place = { boxes: BLOCK, doors: DOORS, start: START, sea: { x: 1.5, y: 0, z: 21.8, yaw: Math.PI }, stands: STANDS, post: POST, prize: PRIZE };
  const w = createWorld(place, options.seed, options.at ? { ...situation, start } : situation, KINDS, old);
  const [left, right] = options.hands as (HalfId | '')[];
  if (!old && left && left in HALVES) w.powers.left = left;
  if (!old && right && right in HALVES) w.powers.right = right;
  return w;
}

let world = fresh();
const view = new View(world, settings);
const controls = new Controls(window, settings);
const pages = new Pages(settings);
const voices = new Voices();
const sound = new Sound(settings);
controls.yaw = world.player.yaw;
controls.pitch = (options.at?.[4] ?? 0) * radians;

const dot = h('div.dot');
const offer = h('div.offer', { hidden: true });
const word = h('div.word', { hidden: true });
const perf = h('div.perf', { hidden: !options.perf });
document.body.append(view.canvas, voices.root, dot, offer, word, pages.root, perf);

/** The eyes at the last tick and the one before, to draw between. */
const eyes = { from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, dip: 0, dipSpeed: 0, bob: 0, fly: { x: 0, y: 0, z: 0, left: 0 } };
/** How long the way behind other eyes takes, in seconds. */
const FLY = 0.24;
function placeEyes(): void {
  const [x, y, z] = eyesOf(world);
  eyes.from = eyes.to;
  eyes.to = { x, y, z };
}
placeEyes();
eyes.from = eyes.to;

let showMinds = options.minds;
/** Somebody with a gun has seen you for what you are. */
let known = false;
/** Q is held. */
let listening = false;
/** Ticks since the player was knocked out. */
let out = 0;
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
  const held = world.powers.memory?.who;
  listening = (input.buttons & BUTTON.listen) !== 0 && !world.player.gone;
  step(world, input);
  view.happen(world);
  sound.happen(world.happened);
  rumble();
  if (world.player.gone) {
    if (out === 0) say('They got you. From the top', 2.4);
    if (++out > 80) return restart();
  }
  if (world.happened.some((e) => e.what === 'post')) {
    waits = afterThis();
    restart();
    return say(SITUATIONS[waits].name, 2.2);
  }
  const { goal } = SITUATIONS[waits];
  if (goal && world.tick === 70 && world.prize?.by === -1) say(goal, 5);
  if (!known && world.people.some((p) => p.kind.gun && !p.down && !p.ridden && p.mind.sees.has(PLAYER) && sideOf(p.mind, PLAYER) === 'foe')) known = true;
  const was = { ...eyes.to };
  placeEyes();
  for (const e of world.happened) {
    if (e.what === 'enter' || e.what === 'leave') {
      eyes.fly = { ...was, left: FLY };
      eyes.from = eyes.to;
      if (e.what === 'enter') first('enter', 'Again, at nobody, takes you home');
      else if (e.how === 1 && !world.player.gone) first('torn', 'A hit pulls you back into your own body');
    } else if (e.what === 'prize') say(world.happened.some((o) => o.what === 'cry') ? 'It cries out! Get it home, to the gold ring' : 'It sleeps on. Get it home, to the gold ring', 4);
    else if (e.what === 'win') say(`Home in ${Math.floor(world.tick / 3600)}:${String(Math.floor(world.tick / 60) % 60).padStart(2, '0')}. ${known ? 'They know your face now' : 'Nobody saw a thing'}`, 7);
    else if (e.what === 'drop') say(world.prize?.by === -1 ? 'They let it fall. A thread of light marks it' : 'It fell', 3);
    else if (e.what === 'pick') say(named(), 1.4);
    else if (e.what === 'take') say(FEELING[e.feeling!].carry, 2);
    else if (e.what === 'fizzle' && e.how > 0) say('Too far', 0.7);
    else if (e.what === 'fizzle' && world.powers.right === 'give' && world.powers.carry && e.hand === 'right') say('Nobody there to give it to', 1.4);
    else if (e.what === 'empty') say('Nothing to give yet. Borrow first', 1.6);
    else if (e.what === 'given' && e.feeling) say(`You keep theirs, they get your ${FEELING[e.feeling].name.toLowerCase()}`, 2.4);
    else if (e.what === 'given') first('given legs', 'Now they walk to each other, and feel the same');
    else if (e.what === 'throw') first('throw', 'Theirs now, and it spills onto whoever stands close');
    else if (e.what === 'lie' && world.powers.thing === 'memory' && world.powers.right === 'give') first(e.who === held ? 'laid' : 'handed', e.who === held ? 'They remember you there, and go there' : 'Now they remember it, and go there');
    else if (e.what === 'trade') first('trade', 'Each wakes up in the other’s body');
    else if (e.what === 'refuse') say(world.people[e.who - 1].kind.flies ? 'Nobody in there. Follow the thread' : world.people[e.who - 1].shut ? 'The helmet shuts you out' : 'Not twice', 1.4);
    else if (e.what === 'hush' && e.who === PLAYER) say('Hushed. Nothing leaves your head for a while', 2.6);
    else if (e.what === 'thing') sayThing();
    else if (e.what === 'keys') first('keys', 'Their keys are yours');
    else if (e.what === 'cover') first('cover', 'The crowd covers it');
    else if (e.what === 'ring') first('ring', 'They heard that', 2);
    else if (e.what === 'knot') first('knot', 'They walk when you walk');
    else if (e.what === 'forget') first(world.powers.memory ? 'borrowed' : 'forget', world.powers.memory ? 'You can’t read minds while you hold it' : 'You forget along with them');
    else if (e.what === 'echo') first('echo', 'Your hands come back when it ends');
    else if (e.what === 'twitch') first('twitch', 'Your hand is on their arm');
    else if (e.what === 'draft') first(world.powers.draft?.half ?? '', world.powers.draft?.half === 'trade' ? 'Look at whom they trade with' : 'Hold, and drag yourself away');
    else if (e.what === 'aim' && Math.hypot(world.people[e.who - 1].gun.x - world.player.x, world.people[e.who - 1].gun.z - world.player.z) < 2) first('aim', 'Black means a gun is on you', 3);
    else if (['jab', 'soak', 'lie'].includes(e.what) && e.who !== PLAYER && world.people[e.who - 1]?.kind.choir) first('choir', 'Three bodies, one mind', 3);
    else if (e.what === 'tie' && e.how < 1) say('Now somebody else', 1.4);
    else if (e.what === 'tie') first('tie', 'What one feels, the other feels');
  }
  if (listening && world.prize && world.prize.by < 0 && !world.prize.won) first('where', 'Up there. Every mind here knows a way in', 3.5);
  if (word.style.opacity === '0' && world.people.some((p) => {
    const b = p.mind.where.get(PLAYER);
    return b && !p.down && !p.ridden && b.sure > 0.6 && sideOf(p.mind, PLAYER) === 'foe' && Math.hypot(b.x - world.player.x, b.z - world.player.z) > 3 && Math.hypot(b.x - world.player.x, b.z - world.player.z) < 14 && b.tick < world.tick - 20;
  })) first('ghost', 'That shape is where they think you are', 3);
  const { left, right } = world.powers;
  if (((world.player.pressed & BUTTON.left && !left) || (world.player.pressed & BUTTON.right && !right)) && !world.powers.ride && !standAhead(world)) say(left || right ? 'Empty hand' : 'Empty hands. The stands have powers', 1.4);
  if (eyes.fly.left > 0) eyes.fly.left -= DT;
  // Steps up a stair are smoothed over a few frames, and a landing bends the knees.
  const rise = eyes.to.y - eyes.from.y;
  if (world.player.grounded && !world.player.climb && !world.powers.ride && eyes.fly.left <= 0 && Math.abs(rise) > 0.08 && Math.abs(rise) < 0.4) eyes.dip -= rise;
  for (const e of world.happened) if (e.what === 'land') eyes.dipSpeed -= Math.min(2.4, e.how * 0.16);
  eyes.dipSpeed += (-eyes.dip * 190 - eyes.dipSpeed * 20) * DT;
  eyes.dip += eyes.dipSpeed * DT;
}

/** What a hand on a controller feels. */
function rumble(): void {
  const { pads, device } = controls;
  if (device === 'keys') return;
  const now = performance.now();
  for (const { what, how } of world.happened) {
    if (what === 'cast') pads.rumble(0, 0.35, 40, now);
    else if (what === 'jab') pads.rumble(0.45, 0.5, 80, now);
    else if (what === 'crack') pads.rumble(1, 0.8, 190, now);
    else if (what === 'take' || what === 'throw' || what === 'knot' || what === 'enter') pads.rumble(0.35, 0.7, 110, now);
    else if (what === 'tie' || what === 'lie' || what === 'trade' || what === 'forget' || what === 'twitch') pads.rumble(0.1, 0.6, 70, now);
    else if (what === 'hurt') pads.rumble(0.9, 0.3, 160, now);
    else if (what === 'land' && how > 6) pads.rumble(0.3, 0, 70, now);
  }
}

/** What the hands hold, by name. A whole kit goes by the kit's. */
function named(): string {
  const { left, right } = world.powers;
  const kit = KITS.find((k) => k.left === left && k.right === right);
  return kit?.name ?? [left, right].filter((x) => x !== null).map((x) => HALVES[x].name).join(' and ');
}

function restart(): void {
  world = fresh(world);
  known = false;
  view.reset();
  voices.reset();
  controls.yaw = world.player.yaw;
  controls.pitch = 0;
  out = 0;
  placeEyes();
  eyes.from = eyes.to;
  eyes.dip = eyes.dipSpeed = 0;
}

/** How tight things are, for the music: 0 nobody knows, 1 somebody wonders, 2 a search, 3 a fight, 4 it goes badly. */
function tension(): number {
  let most = 0;
  for (const p of world.people) {
    if (p.down || sideOf(p.mind, PLAYER) !== 'foe') continue;
    const does = p.mind.wants.do;
    most = Math.max(most, does === 'fight' ? 3 : does === 'search' ? 2 : does === 'look' || (p.mind.sees.get(PLAYER) ?? 0) > 0.25 ? 1 : 0);
  }
  return most === 3 && world.player.health < 40 ? 4 : most;
}

function look(part: number): Eyes {
  const p = world.player;
  const { from, to } = eyes;
  const bob = [0, 0.4, 1][settings.bob];
  const pace = Math.min(1, Math.hypot(p.vx, p.vz) / 7) * (p.grounded ? 1 : 0);
  eyes.bob += (pace - eyes.bob) * 0.15;
  const stride = (p.strode / 1.9) * Math.PI;
  // On the way behind other eyes: slowly off, and fast at the end.
  const k = Math.max(0, eyes.fly.left - part * DT) / FLY;
  const back = k * k * (3 - 2 * k);
  const way = (a: number, b: number, far: number): number => (a + (b - a) * part) * (1 - back) + far * back;
  return {
    x: way(from.x, to.x, eyes.fly.x),
    y: way(from.y, to.y, eyes.fly.y) + eyes.dip + Math.abs(Math.sin(stride)) * 0.05 * bob * eyes.bob,
    z: way(from.z, to.z, eyes.fly.z), rush: Math.sin(k * Math.PI),
    yaw: controls.yaw, pitch: controls.pitch, roll: Math.cos(stride) * 0.004 * bob * eyes.bob,
  };
}

/** Puts on the look from the settings. It takes a moment, and the last one asked for wins. */
let worn = '';
let dressing = false;
async function dress(): Promise<void> {
  const want = (): string => (worn === '' && options.look) || CITIES[settings.city];
  if (dressing) return;
  dressing = true;
  while (worn !== want()) {
    const id = want();
    await view.wear(id);
    view.warm();
    worn = id;
    if (id === options.look) break;
  }
  dressing = false;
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
  if (!options.mute) sound.wake();
  if (controls.device !== 'keys') return play();
  void catchMouse().then((ok) => {
    // Refused twice, it isn't coming, and playing without it beats not playing.
    if (ok || ++refused > 1) play();
    else pages.show(pages.open ?? 'pause', 'The browser kept the mouse. Click once more.');
  });
};
pages.onSet = () => {
  keepSettings(settings);
  void dress();
};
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
      notes = addNote(world, box.value.trim(), `look ${worn}`, __BUILD__);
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
    world.still = !world.still;
    say(world.still ? 'Time stands still' : 'Time runs');
  } else if (what === 'minds') {
    showMinds = !showMinds;
  } else if (what === 'reset') {
    restart();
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
const pace = new Pace();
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
  if (running && !dressing && pace.frame(dt)) view.scale = pace.scale;
  show(running ? late / DT : 1);
  // A stick gets heavier over a mind, which is most of what aim help should be.
  controls.drag = controls.device !== 'keys' && running && mindAhead(world, { ...STILL, yaw: controls.yaw, pitch: controls.pitch, help: 0.035 }) ? settings.help / 2 : 0;
  const [ex, ey, ez] = eyesOf(world);
  sound.update({
    dt, tension: tension(), ears: { x: ex, y: ey, z: ez, yaw: controls.yaw }, listening: listening && running, inside: world.powers.ride !== null,
    minds: world.people.filter((o) => !o.down && !o.ridden && !o.kind.flies).map((o) => ({ id: o.id, x: o.x, y: o.y + 1.6, z: o.z, feeling: o.mind.feels.what, strength: o.mind.feels.much })),
    wings: running ? world.people.filter((o) => o.kind.flies && !o.down).map((o) => ({ id: o.id, x: o.x, y: o.y, z: o.z, dive: Math.max(0, Math.min(1, (Math.hypot(o.vx, o.vy, o.vz) - 5) / 3)) })) : [],
  });
  if (options.perf) {
    times.push(now);
    while (times[0] < now - 1000) times.shift();
    const { render, memory } = view.renderer.info;
    perf.textContent = `${times.length} fps\n${(performance.now() - now).toFixed(1)} ms script\n${render.calls} draws, ${Math.round(render.triangles / 1000)}k triangles\n${memory.geometries} meshes, ${memory.textures} textures\n${view.canvas.width} x ${view.canvas.height}`;
  }
}

/** What is within reach, in words. Drawn again only when it changes. */
let offered = '';
function offers(): void {
  const { powers } = world;
  const near = pages.open ? null : standAhead(world);
  // A stand whose both halves you hold has nothing to say.
  const stand = near && (powers.left !== near.left || powers.right !== near.right) ? near : null;
  const door = pages.open || stand ? null : doorAhead(world);
  const post = !pages.open && !stand && postAhead(world);
  const prize = !pages.open && prizeAhead(world);
  const now = [stand?.kit, stand && world.powers.left, stand && world.powers.right, door && (door.wide ? 'close' : shutTo(world, door) ? 'locked' : 'open'), post && waits, prize, controls.device].join();
  if (now === offered) return;
  offered = now;
  offer.hidden = !stand && !door && !post && !prize;
  offer.classList.toggle('stand', stand !== null);
  const key = (action: 'use' | 'left' | 'right'): HTMLElement => prompt(action, controls.device);
  if (stand) {
    const half = (hand: 'left' | 'right'): HTMLElement => h('p', null, key(hand), h('b', null, HALVES[stand[hand]].name), h('span', null, HALVES[stand[hand]].line));
    offer.replaceChildren(...[h('h2', null, KITS.find((k) => k.id === stand.kit)!.name), powers.left === stand.left ? null : half('left'), powers.right === stand.right ? null : half('right'), stand.left === 'borrow' ? h('p', null, prompt('next', controls.device), h('b', null, 'Change'), h('span', null, 'Feeling, memory, legs or self')) : null, h('p.both', null, key('use'), h('b', null, 'Take both'))].filter((e) => e !== null));
  } else if (post) offer.replaceChildren(key('use'), SITUATIONS[afterThis()].name);
  else if (prize) offer.replaceChildren(key('use'), 'Take it');
  else if (door) offer.replaceChildren(key('use'), shutTo(world, door) ? 'Locked' : door.wide ? 'Close' : 'Open');
}

function show(part: number, paint = true): void {
  let at = look(part);
  // Behind the title the view drifts over the plaza.
  if (pages.open === 'title') at = { x: 8 + Math.sin(seconds * 0.05) * 5, y: 3.4, z: 20.5, yaw: 0.28 + Math.sin(seconds * 0.07) * 0.18, pitch: -0.02, roll: 0, rush: 0 };
  view.draw(world, at, seconds, part, listening, paint);
  if (pages.open === null) voices.update(world, (p) => view.crowd.headOf(p), view.camera, listening, showMinds);
  voices.root.hidden = pages.open !== null;
  dot.hidden = pages.open !== null;
  dot.classList.toggle('mind', mindAhead(world, { ...STILL, yaw: controls.yaw, pitch: controls.pitch, help: controls.help }) !== null);
  offers();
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

await dress();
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
      if (i % 2 === 1) show(1, false);
    }
  },
  draw: () => show(1),
  stats: () => ({ tick: world.tick, calls: view.renderer.info.render.calls, triangles: view.renderer.info.render.triangles }),
};
if (options.manual) show(1);
else requestAnimationFrame(frame);
