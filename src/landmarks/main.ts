import './landmarks.css';
import { Vector3, WebGLRenderer } from 'three';
import type { View } from './catalog.ts';
import { DRAFTS } from './drafts.ts';
import { Hands } from './hands.ts';
import { BUILT, LANDMARKS } from './landmarks.ts';
import { QUALITY, Stage } from './stage.ts';
import { Walker } from './walk.ts';

type Level = keyof typeof QUALITY;
const LEVELS: readonly Level[] = ['low', 'medium', 'high', 'ultra'];
const NAMES: Record<Level, string> = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' };
/** Outlines for the row at the foot of the page, 60 high and as tall as they are to each other. */
const SHAPES: Record<string, string> = {
  halo: 'M6 60V27h9v4h10v-4h9v33h-9V35H15v25z',
  hung: 'M8 60v-3h2v-9H9V31h3v-6h13v9h4v14h-1v9h2v3h-5v-9H13v9z',
  rooms: 'M8 60V32h3v-2h5v3h1v-5h3v-2h5v6h2v-2h5v30z',
  crown: 'M4 60V49h4v-7h4v-5h2V20c1-6 3-10 5-13l1-7 1 7c2 3 4 7 5 13v17h2v5h4v7h4v11z',
  twist: 'M9 60c2-14 0-24 2-35l8-2 3 8c-1 10-6 18-6 29zM19 60c0-10 5-18 6-29l-4-8 8 1c2 12-1 22 2 36z',
  ship: 'M5 60l2-29h-5l-2-4h40l-3 4h-4l2 29h-6l-1-28h-3l1 28h-7l1-28h-3l-1 28z',
  toll: 'M13 60V46H1v-5h12v-3h14v3h12v5H27v14zM13 37V33h14v4zM13 32V28h14v4z',
  willow: 'M11 60c2-14 6-22 6-29s-3-11-4-18l5 0 1-13h2l1 13 5 0c-1 7-4 11-4 18s4 15 6 29z',
  cocoon: 'M13 60C7 48 8 32 20 24c12 8 13 24 7 36z',
  pair: 'M6 60V27h2v-5h2v-4l1-7 1 7v4h2v5h2v9h8v-9h2v-5h2v-4l1-7 1 7v4h2v5h2v33H24V39h-8v21z',
  eight: 'M10 60l3-15h-3l2-6h-2l2-6h-2l2-6h-2l2-6h4V11l1-6h2l1 6v10h4l2 6h-2l2 6h-2l2 6h-2l2 6h-3l3 15z',
  sail: 'M11 60V13l2-5v6c12 7 18 24 18 46z',
  forest: 'M4 60V36h3v-2h9v3h2v23zM22 60V25h2v-3h9v2h3v36z',
  moon: 'M4 60V30h12v4h3a8 8 0 0 1 9 0h3v-6h6v32h-6V47h-3a8 8 0 0 1-9 0h-3v13z',
  stack: 'M11 60V47h-2v-7h3v-6h-2v-4h4v-4h-3v-5h6v-3h9v5h3v5h-3v4h4v6h-3v8h2v14z',
  loop: 'M7 60l2-34 22 2 2 32h-8l-1-20-9-1-1 21z',
};
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, name = '', text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.className = name; e.textContent = text; return e; };
const remember = (key: string, value?: string): string | null => { try { if (value !== undefined) localStorage.setItem(key, value); return localStorage.getItem(key); } catch { return null; } };

const query = new URLSearchParams(location.search);
const still = query.has('still');
const renderer = new WebGLRenderer({ powerPreference: 'high-performance', antialias: false });
const canvas = renderer.domElement;
const stage = new Stage(renderer);
const { camera } = stage;
document.body.append(canvas);

// The page: who this is, where to stand, the other towers, and a few choices.
const load = el('div', 'load'), bar = el('i'), doing = el('p', '', 'Building the city');
{ const b = el('div', 'bar'); b.append(bar); load.append(el('h1', '', 'Landmarks'), b, doing); }
const page = el('main', 'page gone');
const who = el('section', 'who'), own = el('div', 'own'), title = el('h1'), line = el('p'), facts = el('dl');
own.lang = 'ja';
who.append(own, title, line, facts);
const places = el('nav', 'places'), towers = el('nav', 'towers'), picks = el('div', 'picks');
places.setAttribute('aria-label', 'Places');
towers.setAttribute('aria-label', 'Towers');
const walk = el('button', 'main', 'Walk');
const coming = el('div', 'coming'), come = el('i');
coming.append(come);
const help = el('div', 'help gone'), back = el('button', 'back', '‹ Back'), dip = el('div', 'dip');
back.hidden = true;
page.append(who, places, towers, picks, coming);
if (!still) document.body.append(page, help, back, dip, load);

const walker = new Walker();
const hands = new Hands(canvas);
/** Where the eye is, and how it got there. */
let at = 0, view = -1, mode: 'look' | 'walk' | 'fly' = 'look';
let yaw = 0, pitch = 0, fov = 70, far = 100, since = 0;
const middle = new Vector3(), speed = new Vector3();
const l = (): (typeof BUILT)[number] => BUILT[at];
const seen = (): View | undefined => l().views[view];

function aim(): void {
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  // A view is as wide as its maker saw it, and on a tall screen no narrower than is bearable.
  const flat = camera.aspect < 1.2 ? 1.2 / camera.aspect : 1;
  camera.fov = Math.min(96, (Math.atan(Math.tan((fov * Math.PI) / 360) * Math.min(1.5, flat)) * 360) / Math.PI);
  camera.updateProjectionMatrix();
}
function stand(v: View, [x, z]: readonly [number, number] = l().at): void {
  camera.position.set(v.at[0] + x, v.at[1], v.at[2] + z);
  middle.set(v.to[0] + x, v.to[1], v.to[2] + z);
  const d = middle.clone().sub(camera.position);
  far = d.length();
  yaw = Math.atan2(-d.x, -d.z);
  pitch = Math.asin(d.y / far);
  fov = v.fov ?? 70;
  since = 0;
  aim();
}
/** Keeps the eye on its circle around the middle of a tower. */
function circle(): void {
  pitch = Math.max(-1.35, Math.min(0.12, pitch));
  camera.position.set(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(far).add(middle);
  camera.position.y = Math.max(3, camera.position.y);
  camera.lookAt(middle);
}

let moving = 0;
async function go(tower: number, place = 0, quick = false): Promise<void> {
  const mine = ++moving;
  mode = 'look';
  hands.rest();
  if (document.pointerLockElement) document.exitPointerLock();
  const other = tower !== at || !stage.now;
  at = tower;
  view = place;
  words();
  if (!quick) { dip.classList.add('on'); await new Promise((r) => setTimeout(r, 170)); }
  if (other) await stage.visit(l(), (k) => { if (mine === moving) come.style.width = `${k * 100}%`; });
  come.style.width = '0';
  if (mine !== moving) return;
  stand(seen()!);
  stage.draw(performance.now() / 1000);
  dip.classList.remove('on');
  history.replaceState(null, '', `#${l().id}${place ? `/${place + 1}` : ''}`);
  void stage.now!.fill();
}

function words(): void {
  const t = l();
  own.textContent = t.own;
  title.textContent = t.name;
  line.textContent = t.line;
  facts.replaceChildren(el('dt', '', 'Height'), el('dd', '', `${t.high} m`), el('dt', '', 'Inspired by'), el('dd', '', t.from));
  places.replaceChildren(...t.views.map((v, i) => { const b = el('button', i === view ? 'on' : '', v.name); b.addEventListener('click', () => void go(at, i)); return b; }), walk);
  [...towers.children].forEach((b, i) => b.classList.toggle('on', i === at));
  // On a phone the row is wider than the screen.
  const mine = towers.children[at] as HTMLElement;
  towers.scrollTo({ left: mine.offsetLeft - (towers.clientWidth - mine.clientWidth) / 2, behavior: 'smooth' });
  document.title = `${t.name} · Hue and Cry landmarks`;
}
towers.append(...LANDMARKS.map((t, i) => {
  const b = el('button', '', t.name), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('viewBox', '0 0 40 60');
  path.setAttribute('d', SHAPES[t.id]);
  svg.append(path);
  b.prepend(svg);
  b.setAttribute('aria-label', t.name);
  b.addEventListener('click', () => { if (i !== at) void go(i); });
  return b;
}));

// Quality: a choice stays, and without one the page finds its own.
let level: Level = (query.get('quality') as Level | null) ?? (remember('landmarks quality') as Level | null) ?? 'high';
if (!(level in QUALITY)) level = 'high';
let chosen = remember('landmarks quality') !== null || query.has('quality');
const shown = el('span');
async function set(to: Level, own: boolean): Promise<void> {
  level = to;
  if (own) { chosen = true; remember('landmarks quality', to); }
  shown.textContent = NAMES[to];
  await stage.set(QUALITY[to]);
}
{
  const row = el('div', 'row'), less = el('button', '', '‹'), more = el('button', '', '›');
  const by = (d: number) => (): void => void set(LEVELS[Math.max(0, Math.min(3, LEVELS.indexOf(level) + d))], true);
  less.setAttribute('aria-label', 'Lower quality');
  more.setAttribute('aria-label', 'Higher quality');
  less.addEventListener('click', by(-1));
  more.addEventListener('click', by(1));
  shown.textContent = NAMES[level];
  row.append(el('span', '', 'Quality'), less, shown, more);
  const full = el('button', '', 'Full Screen'), hide = el('button', '', 'Hide Interface');
  full.addEventListener('click', () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}));
  hide.title = 'Press any key to show it again.';
  hide.addEventListener('click', () => { bare = true; paint(); });
  picks.append(row, full, hide);
}

let bare = false;
/** What the page shows in each way to look, and the keys that work there. */
function paint(): void {
  const out = mode !== 'look';
  page.classList.toggle('gone', out || bare);
  back.hidden = !out || !hands.touch;
  help.replaceChildren(...(out ? hands.names(mode === 'fly') : []).map(([keys, does]) => { const s = el('span'); s.append(...keys.map((k) => el('kbd', '', k)), does); return s; }));
  help.classList.toggle('gone', !out);
  clearTimeout(fading);
  if (out) fading = window.setTimeout(() => help.classList.add('gone'), 9000);
}
let fading = 0;
function enter(to: 'walk' | 'fly'): void {
  mode = to;
  speed.set(0, 0, 0);
  if (to === 'walk') walker.place(camera.position, stage.now!.ground);
  view = -1;
  fov = Math.max(74, Math.min(84, fov));
  const e = camera.rotation.reorder('YXZ');
  [yaw, pitch] = [e.y, e.x];
  paint();
}
function leave(): void {
  if (mode === 'look') return;
  mode = 'look';
  hands.rest();
  if (document.pointerLockElement) document.exitPointerLock();
  words();
  paint();
}
/** On foot where there's a floor below, in the air where there is none. */
function start(): void {
  const feet = view < 0 ? undefined : l().views[view].feet;
  if (feet) camera.position.set(l().at[0] + feet[0], feet[1], l().at[1] + feet[2]);
  enter(walker.place(camera.position, stage.now!.ground) ? 'walk' : 'fly');
  hands.hold();
}
walk.addEventListener('click', start);
back.addEventListener('click', leave);
hands.lost = leave;

function step(seconds: number, passed: number): void {
  const h = hands.read(seconds);
  if (bare && h.any) { bare = false; paint(); }
  if (h.changed) paint();
  if (h.tower) void go((at + h.tower + LANDMARKS.length) % LANDMARKS.length);
  else if (h.place && mode === 'look') void go(at, (Math.max(0, view) + h.place + l().views.length) % l().views.length);
  if (h.back) leave();
  if (mode === 'look') {
    if (h.start || h.go) { start(); return; }
    const around = seen()?.around ?? false;
    since = h.turnX || h.turnY || h.zoom ? 0 : since + passed;
    if (around) {
      yaw -= h.turnX * 1.6;
      pitch -= h.turnY * 1.1;
      far = Math.max(l().half[1] + 30, Math.min(430, far * Math.exp(h.zoom * 0.12)));
      // It turns by itself until somebody takes hold of it, and again after a while.
      if ((since > 9 || !touched) && !calm) yaw += passed * 0.022;
      if (h.turnX || h.turnY || h.zoom) touched = true;
      circle();
      aimFov();
    } else {
      // A drag pulls the picture along, a stick turns the head.
      const way = hands.grabs ? 1 : -1;
      yaw += way * h.turnX * (fov / 70);
      pitch = Math.max(-1.55, Math.min(1.55, pitch + way * h.turnY * (fov / 70)));
      fov = Math.max(24, Math.min(98, fov * Math.exp(h.zoom * 0.08)));
      aim();
    }
    return;
  }
  yaw -= h.turnX;
  pitch = Math.max(-1.55, Math.min(1.55, pitch - h.turnY));
  if (h.fly) enter(mode === 'fly' ? 'walk' : 'fly');
  const fast = mode === 'fly' ? (h.run ? 46 : 11) : h.run ? 7.4 : 3.4;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const want = new Vector3(h.x * c - h.z * s, 0, -h.x * s - h.z * c);
  if (mode === 'fly') { want.multiplyScalar(1); want.y = h.up + h.z * Math.sin(pitch); const flat = Math.cos(pitch); want.x = h.x * c - h.z * s * flat; want.z = -h.x * s - h.z * c * flat; }
  speed.lerp(want.multiplyScalar(fast), 1 - Math.exp(-seconds * (mode === 'fly' ? 5 : 11)));
  // A slow machine still walks at the right pace, in small steps.
  if (mode === 'walk') for (let left = passed; left > 1e-4; left -= 0.05) walker.step(Math.min(0.05, left), speed.x, speed.z, h.jump, stage.now!.ground, camera.position);
  else {
    camera.position.addScaledVector(speed, passed);
    const [x, z] = l().at, p = camera.position;
    p.set(Math.max(x - 420, Math.min(x + 420, p.x)), Math.max(1.2, Math.min(460, p.y)), Math.max(z - 420, Math.min(z + 420, p.z)));
  }
  aim();
}
function aimFov(): void { const was = camera.quaternion.clone(); aim(); camera.quaternion.copy(was); }
let touched = false;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function fit(): void {
  const [w, h] = [innerWidth, innerHeight];
  const ui = w <= 860 ? 1 : Math.max(1, Math.min(2.6, h / 860));
  document.documentElement.style.setProperty('--ui', ui.toFixed(3));
  document.documentElement.style.setProperty('--edge', `${Math.max(0, (w - (h * 16) / 9) / 2 / ui).toFixed(0)}px`);
  stage.resize(w, h);
  aim();
}

/** The slow ones get a simpler picture, unless somebody chose. */
let slow = 0, last = 0, busy = false;
function frame(now: number): void {
  const passed = Math.min(0.25, (now - last) / 1000);
  last = now;
  step(Math.min(0.05, passed), passed);
  stage.draw(now / 1000);
  if (chosen || busy || document.hidden || performance.now() < 9000) { slow = 0; return; }
  slow = passed > 0.036 ? slow + passed : Math.max(0, slow - passed * 2);
  if (slow > 2.5 && level !== 'low') { busy = true; slow = 0; void set(LEVELS[LEVELS.indexOf(level) - 1], false).then(() => setTimeout(() => (busy = false), 2500)); }
}

/** For the tools that take pictures. */
const look = async (id: string, v: number | View): Promise<void> => {
  const d = DRAFTS.find((q) => q.id === id) ?? BUILT[(at = BUILT.findIndex((q) => q.id === id))];
  mode = 'look';
  view = -1;
  await stage.visit(d);
  stand(typeof v === 'number' ? d.views[v] : v, d.at);
  await stage.now!.fill();
};

fit();
await stage.open(QUALITY[level], (k) => { bar.style.width = `${Math.round(k * 88)}%`; }, DRAFTS.find((d) => d.id === query.get('draft'))).catch((e: unknown) => { doing.textContent = 'The city could not be loaded. Reload the page to try again'; throw e; });
fit();
if (!still) {
  addEventListener('resize', fit);
  const [id, place] = location.hash.slice(1).split('-');
  const first = Math.max(0, LANDMARKS.findIndex((t) => t.id === id));
  doing.textContent = LANDMARKS[first].name;
  await go(first, Math.max(0, Math.min(LANDMARKS[first].views.length - 1, Number(place ?? 1) - 1 || 0)), true);
  bar.style.width = '100%';
  load.classList.add('gone');
  setTimeout(() => load.remove(), 700);
  paint();
  last = performance.now();
  renderer.setAnimationLoop(frame);
  void stage.rest();
}
Object.assign(window, { stage: { look, all: stage, draw: (s: number) => stage.draw(s), info: () => stage.info(), eye: () => ({ at: camera.position.toArray(), yaw, pitch, mode, view, tower: l().id }), walk: (seconds: number, x: number, z: number) => { if (mode !== 'walk') enter('walk'); for (let t = 0; t < seconds; t += 1 / 60) walker.step(1 / 60, x, z, false, stage.now!.ground, camera.position); return camera.position.toArray(); } } });
