import type { PerspectiveCamera } from 'three';
import { Vector3 } from 'three';
import type { Person } from '../sim/people.ts';
import type { World } from '../sim/world.ts';
import { h } from './dom.ts';

/**
 * What the police have of you, as a drawing. Every report draws some more of it, and when nobody has news it fades line
 * by line. Each of its five layers is a step up. Beside it, whoever is calling them now, and how much time is left.
 */
const LAYERS: readonly (readonly string[])[] = [
  // Somebody was there.
  ['M31 45 C29 27 39 15 51 15 C64 15 73 27 71 46 C70 62 62 77 51 78 C40 77 32 62 31 45', 'M5 119 C7 101 21 95 38 89', 'M96 119 C94 101 80 95 64 89'],
  // With a coat and that hair.
  ['M41 74 L39 91', 'M62 74 L63 91', 'M39 86 L27 97 L46 118', 'M63 86 L75 97 L56 118', 'M30 46 C29 33 35 27 43 27 C40 33 50 35 57 30 C64 28 71 34 72 46', 'M33 31 C37 17 60 9 70 28', 'M38 24 C45 17 55 16 63 21'],
  // And these eyes.
  ['M36 47 C39 43 45 43 48 47 C45 50 39 50 36 47', 'M55 47 C58 43 64 43 67 47 C64 50 58 50 55 47', 'M34 41 C38 38 44 38 48 41', 'M55 41 C59 38 65 38 69 41', 'M51 46 L48 59 L54 60', 'M43 67 C47 65 50 67 52 66 C54 65 57 65 60 67', 'M46 71 L56 71'],
  // In this light.
  ['M33 52 L40 65', 'M34 60 L42 71', 'M37 51 L44 62', 'M39 69 L46 76', 'M42 80 L55 90', 'M44 86 L54 95', 'M12 109 L24 119', 'M19 103 L35 119', 'M27 101 L43 117', 'M70 103 L60 118', 'M79 101 L69 118', 'M87 105 L79 119', 'M34 36 L44 29', 'M41 37 L54 31'],
  // Shoot first.
  ['M14 26 L14 8 L32 8', 'M70 8 L88 8 L88 26', 'M88 70 L88 84', 'M14 70 L14 84', 'M42 47 m-2.4 0 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0', 'M61 47 m-2.4 0 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0', 'M51 3 L51 11', 'M6 47 L20 47', 'M82 47 L96 47'],
];
const PHONE = '<svg viewBox="-20 -20 40 40"><circle r="16" pathLength="100"/><circle r="16" pathLength="100"/><path d="M-6.5 -7.5 L-3.5 -8 L-2 -4 L-4 -2.5 C-3 0.5 -0.5 3 2.5 4 L4 2 L8 3.5 L7.5 6.5 C7 8 5.5 8.5 4 8 C-3 6.5 -7 0.5 -7.5 -5 C-7.6 -6.5 -7.2 -7.3 -6.5 -7.5"/></svg>';
const at = new Vector3();
const ahead = new Vector3();

export class Wanted {
  readonly root = h('div.wanted');
  readonly calls = h('div.calls');
  private readonly layers: SVGPathElement[][];
  private readonly name = h('b');
  private readonly marks: HTMLElement[] = [];
  private drawn = 0;
  private named = '';
  private level = 0;

  constructor() {
    const layer = (list: readonly string[], i: number): string => `<g class="l${i + 1}">${list.map((d) => `<path d="${d}" pathLength="1"/>`).join('')}</g>`;
    const face = h('div.face');
    face.innerHTML = `<svg viewBox="0 0 100 122"><filter id="hand"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.4"/></filter><g filter="url(#hand)">${LAYERS.map(layer).join('')}</g></svg>`;
    this.layers = [...face.querySelectorAll('g[class]')].map((g) => [...g.querySelectorAll('path')]);
    this.root.append(face, this.name);
  }

  /** `dt` in seconds. */
  update(w: World, headOf: (p: Person) => Vector3, camera: PerspectiveCamera, dt: number, on: boolean): void {
    const { alarm } = w;
    const { response } = alarm;
    const shown = on && response !== null;
    this.calls.hidden = !shown;
    if (!response || !shown) return void (this.root.classList.remove('on'));
    const from = (n: number): number => (n === 0 ? 0 : response.threats[n - 1]?.from ?? 0);
    let want = 0;
    for (let n = 1; n <= response.threats.length; n++) want += Math.max(0, Math.min(1, (alarm.points - from(n - 1)) / (from(n) - from(n - 1))));
    // A pencil needs its time.
    this.drawn += Math.max(-dt * 1.2, Math.min(dt * 1.5, want - this.drawn));
    this.layers.forEach((paths, i) => {
      const k = Math.max(0, Math.min(1, this.drawn - i)) * paths.length;
      paths.forEach((p, j) => {
        const done = Math.max(0, Math.min(1, k - j));
        p.style.strokeDashoffset = String(1 - done);
        // A round pen leaves a dot before it moves.
        p.style.visibility = done > 0 ? 'visible' : 'hidden';
      });
    });
    this.root.classList.toggle('on', this.drawn > 0.02);
    const quiet = w.tick - alarm.news > 1200;
    this.root.classList.toggle('quiet', quiet && alarm.level > 0);
    this.root.dataset.level = String(alarm.level);
    const name = alarm.level > 0 ? response.threats[alarm.level - 1].name : '';
    if (name !== this.named) this.name.textContent = this.named = name;
    if (alarm.level > this.level) {
      this.root.classList.remove('up');
      void this.root.offsetWidth;
      this.root.classList.add('up');
    }
    this.level = alarm.level;
    this.point(w, headOf, camera);
  }

  /** A telephone over whoever calls. At the edge of the screen when they are elsewhere. */
  private point(w: World, headOf: (p: Person) => Vector3, camera: PerspectiveCamera): void {
    const callers = w.people.filter((p) => p.report > 0);
    camera.getWorldDirection(ahead);
    while (this.marks.length < callers.length) {
      const mark = h('div.caller');
      mark.innerHTML = PHONE;
      this.marks.push(mark);
      this.calls.append(mark);
    }
    this.marks.forEach((mark, i) => {
      const p = callers[i];
      mark.hidden = !p;
      if (!p) return;
      const head = headOf(p);
      at.copy(head).sub(camera.position);
      const front = at.dot(ahead) > 0.1;
      const far = at.length();
      at.set(head.x, head.y + 0.42, head.z).project(camera);
      let [x, y] = front ? [at.x, at.y] : [-at.x, -at.y];
      const out = !front || Math.abs(x) > 0.93 || Math.abs(y) > 0.86;
      if (out) {
        const k = Math.max(Math.abs(x) / 0.93, Math.abs(y) / 0.86, 1e-3);
        [x, y] = [x / k, y / k];
      }
      mark.classList.toggle('out', out);
      const size = Math.max(0.72, Math.min(1.2, 9 / far));
      mark.style.transform = `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((0.5 - y * 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -50%) scale(${out ? 1 : size.toFixed(2)})`;
      mark.querySelectorAll('circle')[1].style.strokeDasharray = `${((1 - p.report / p.reports) * 100).toFixed(1)} 100`;
    });
  }
}
