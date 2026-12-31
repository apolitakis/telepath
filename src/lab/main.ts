import '../ui/theme.css';
import './lab.css';
import { h } from '../ui/dom.ts';
import { APPROACHES } from './art.ts';
import { EYES } from './corner.ts';
import { Theater } from './stage.ts';

/** The page where ways to make the city are compared: the same corner, made in different ways. Not in the game. */
const query = new URLSearchParams(location.search);
const theater = new Theater();
const { camera } = theater;
const radians = Math.PI / 180;
const eye = { yaw: 0, pitch: 0 };

const names = h('nav');
const line = h('p');
const speed = h('span.speed');
document.body.append(theater.renderer.domElement, h('div.lab', null, names, line, h('p.keys', null, 'Drag to look, WASD to walk, Shift to run, V for the next view. ', speed)));

let now = '';
async function show(id: string): Promise<void> {
  const approach = APPROACHES.find((a) => a.id === id) ?? APPROACHES[0];
  now = approach.id;
  for (const b of names.children) b.classList.toggle('on', (b as HTMLElement).dataset.id === now);
  const progress = (much: number): void => void (line.textContent = `Loading ${approach.name}, ${Math.round(much * 100)} percent`);
  progress(0);
  try {
    if (await theater.show(approach, progress)) line.textContent = approach.how;
  } catch (e) {
    line.textContent = `${approach.name} didn't load: ${(e as Error).message}`;
    throw e;
  }
}

function look(name: string): void {
  const { at, yaw, pitch, fov } = EYES[name];
  camera.position.set(...at);
  [eye.yaw, eye.pitch] = [yaw * radians, pitch * radians];
  camera.fov = fov ?? 70;
  camera.updateProjectionMatrix();
}
function aim(): void {
  camera.rotation.set(eye.pitch, eye.yaw, 0, 'YXZ');
}

for (const [i, { id, name }] of APPROACHES.entries()) {
  const b = h('button', null, `${i + 1} ${name}`);
  b.dataset.id = id;
  b.addEventListener('click', () => void show(id));
  names.append(b);
}

const down = new Set<string>();
let view = 0;
addEventListener('keydown', (e) => {
  down.add(e.code);
  const n = Number(e.key);
  if (n >= 1 && n <= APPROACHES.length) void show(APPROACHES[n - 1].id);
  if (e.code === 'KeyV') look(Object.keys(EYES)[++view % Object.keys(EYES).length]);
});
addEventListener('keyup', (e) => down.delete(e.code));
addEventListener('blur', () => down.clear());
theater.renderer.domElement.addEventListener('pointermove', (e) => {
  if (!(e.buttons & 1)) return;
  eye.yaw += e.movementX * 0.0032;
  eye.pitch = Math.max(-1.5, Math.min(1.5, eye.pitch + e.movementY * 0.0032));
});
addEventListener('resize', () => theater.resize(innerWidth, innerHeight, Math.min(devicePixelRatio, 2)));

const times: number[] = [];
let last = performance.now();
function frame(t: number): void {
  const dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  const [right, ahead] = [Number(down.has('KeyD')) - Number(down.has('KeyA')), Number(down.has('KeyW')) - Number(down.has('KeyS'))];
  const v = (down.has('ShiftLeft') ? 9 : 3) * dt;
  camera.position.x += (right * Math.cos(eye.yaw) - ahead * Math.sin(eye.yaw)) * v;
  camera.position.z += (-right * Math.sin(eye.yaw) - ahead * Math.cos(eye.yaw)) * v;
  aim();
  theater.draw(t / 1000);
  times.push(t);
  while (times[0] < t - 1000) times.shift();
  const { render } = theater.renderer.info;
  speed.textContent = `${times.length} frames a second, ${render.calls} draws, ${Math.round(render.triangles / 1000)}k triangles`;
  requestAnimationFrame(frame);
}

look(query.get('eye') ?? 'street');
await show(query.get('art') ?? APPROACHES[APPROACHES.length > 1 ? 1 : 0].id);
if (query.has('still')) {
  // For tools: time stands where they put it.
  document.querySelector<HTMLElement>('.lab')!.hidden = true;
  Object.assign(window, { lab: { look, show, info: () => ({ calls: theater.renderer.info.render.calls, triangles: theater.renderer.info.render.triangles }), draw: (s: number) => (aim(), theater.draw(s)) } });
} else requestAnimationFrame(frame);
