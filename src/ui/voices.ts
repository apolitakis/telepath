import type { PerspectiveCamera } from 'three';
import { Vector3 } from 'three';
import { racksNear } from '../content/city/index.ts';
import { CRANES } from '../content/cranes.ts';
import { ROPE } from '../content/ropeway.ts';
import { FEELING } from '../content/feelings.ts';
import { BARKS, HOME, INDOORS, thoughtOf } from '../content/words.ts';
import { dreams } from '../sim/chime.ts';
import { PLAYER } from '../sim/mind.ts';
import type { Bark, Person } from '../sim/people.ts';
import type { World } from '../sim/world.ts';
import { h } from './dom.ts';
import { ui } from './fit.ts';

const at = new Vector3();
const ahead = new Vector3();

/** Somebody behind a window, as src/render/rooms/index.ts finds them. */
interface Neighbor { id: string; head: Vector3; pane: Vector3; clip: string; own: number; noticed: boolean }
/** How many of them are heard at once: with a power held, and just by being there. */
const HEARD = [1, 7];

interface Tag {
  root: HTMLElement;
  said: HTMLElement;
  thought: HTMLElement;
  parts: HTMLElement;
}

/** Words that hang over heads: what people say, what they think while you Listen, and all five parts on request. */
export class Voices {
  readonly root = h('div.voices');
  private readonly tags = new Map<number, Tag>();

  private readonly homes = new Map<string, { root: HTMLElement; thought: HTMLElement; shown: number }>();

  reset(): void {
    this.root.replaceChildren();
    this.tags.clear();
    this.homes.clear();
  }

  update(w: World, headOf: (p: Person) => Vector3, camera: PerspectiveCamera, listening: boolean, minds: boolean): void {
    camera.getWorldDirection(ahead);
    const taken: { x: number; y: number }[] = [];
    for (const p of w.people) {
      if (p.ridden) {
        const own = this.tags.get(p.id);
        if (own) own.root.hidden = true;
        continue;
      }
      const head = headOf(p);
      const age = p.says ? w.tick - p.says.tick : 999;
      const says = p.says && age < 110 && !p.down ? p.says : null;
      const [dx, dy, dz] = [head.x - camera.position.x, head.y - camera.position.y, head.z - camera.position.z];
      const far = Math.hypot(dx, dy, dz);
      const inFront = dx * ahead.x + dy * ahead.y + dz * ahead.z > 0.2;
      const thinks = listening && !p.down && far < 24;
      let tag = this.tags.get(p.id);
      if (!inFront || (!says && !thinks && !minds)) {
        if (tag) tag.root.hidden = true;
        continue;
      }
      if (!tag) {
        const [said, thought, parts] = [h('div.said'), h('div.thought'), h('div.parts')];
        tag = { root: h('div.voice', null, parts, thought, said), said, thought, parts };
        this.tags.set(p.id, tag);
        this.root.append(tag.root);
      }
      tag.root.hidden = false;
      at.set(head.x, head.y + 0.5, head.z).project(camera);
      const scale = Math.max(0.62, Math.min(1.15, 7 / far)) * ui;
      const said = says ? sayingOf(p, says.text, says.tick) : '';
      // Words stay on the screen as long as the head does.
      const room = Math.min(innerWidth / 2, said.length * 5 * scale + 22 * ui);
      const raw = (at.x * 0.5 + 0.5) * innerWidth;
      const x = said && raw > 0 && raw < innerWidth ? Math.max(room, Math.min(innerWidth - room, raw)) : raw;
      let y = (0.5 - at.y * 0.5) * innerHeight;
      // Two people close together: the later word moves up.
      for (const t of taken) if (Math.abs(t.x - x) < 150 * ui && Math.abs(t.y - y) < 30 * ui) y = t.y - 32 * ui;
      taken.push({ x, y });
      const { x: cx, y: cy, z: cz } = camera.position;
      tag.root.classList.toggle('unseen', !w.space.clear(cx, cy, cz, head.x, head.y + 0.1, head.z));
      tag.root.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${scale.toFixed(3)})`;
      set(tag.said, said);
      tag.said.style.opacity = String(Math.min(1, (110 - age) / 25));
      set(tag.thought, thinks && !says ? dreams(w, p) ? HOME[(p.id * 5) % HOME.length] : thoughtOf(p.mind, p.id + Math.floor((w.tick + p.id * 50) / 260)) : '');
      tag.thought.style.setProperty('--feels', `#${FEELING[p.mind.feels.what].color.toString(16).padStart(6, '0')}`);
      set(tag.parts, minds ? five(w, p) : '');
    }
  }

  /** Thoughts of people behind the windows, up on cranes and in the cabins of the ropeway, the ones nearest to where you look. */
  indoors(w: World, homes: readonly Neighbor[], camera: PerspectiveCamera, held: boolean, headOf: (p: Person) => Vector3, passing: boolean): void {
    const { x: cx, y: cy, z: cz } = camera.position, who = [...homes];
    for (const p of w.people) {
      if (passing || p.gone || !p.rides || p.rides.car < CRANES || p.mind.wants.do !== 'post') continue;
      const head = headOf(p);
      if (head.distanceTo(camera.position) < (held ? 40 : 14)) who.push({ id: `crew ${p.id}`, head, pane: head, clip: p.rides.car >= ROPE ? 'cabin' : p.rides.how, own: p.id, noticed: false });
    }
    // Wishes that hang at shrines still have something of their writers in them.
    if (!passing) for (const { x, z, own } of racksNear(cx, cz, held ? 24 : 6)) {
      for (let i = held ? -1 : 0; i <= (held ? 1 : 0); i++) { const head = new Vector3(x + i * 0.7, 1.5 + i * 0.22, z); who.push({ id: `wish ${x} ${z} ${i}`, head, pane: new Vector3(x + i * 0.7, 2.2, z + 0.5), clip: 'wish', own: own + i * 5 + 5, noticed: false }); }
    }
    camera.getWorldDirection(ahead);
    const heard = who.map((n) => ({ n, far: n.head.distanceTo(camera.position), off: at.copy(n.head).sub(camera.position).normalize().dot(ahead) }))
      .filter(({ n, off }) => off > 0.75 && w.space.clear(cx, cy, cz, n.pane.x, n.pane.y, n.pane.z)).toSorted((a, b) => b.off - b.far * 0.01 - a.off + a.far * 0.01).slice(0, HEARD[held ? 1 : 0]);
    const taken: { x: number; y: number }[] = [];
    const used = new Set<string>();
    for (const { n, far } of heard) {
      let tag = this.homes.get(n.id);
      if (!tag) {
        const thought = h('div.thought');
        this.homes.set(n.id, (tag = { root: h('div.voice', null, thought), thought, shown: 0 }));
        this.root.append(tag.root);
      }
      tag.shown = w.tick;
      const [feels, words] = INDOORS[n.noticed ? 'waves' : n.clip];
      // Two people next to each other never think the same words.
      let turn = n.own + Math.floor((w.tick + n.own * 53) / 330);
      for (let i = 1; i < words.length && used.has(words[turn % words.length]); i++) turn++;
      used.add(words[turn % words.length]);
      set(tag.thought, words[turn % words.length]);
      tag.thought.style.setProperty('--feels', `#${FEELING[feels].color.toString(16).padStart(6, '0')}`);
      at.set(n.head.x, n.head.y + 0.35, n.head.z).project(camera);
      const x = (at.x * 0.5 + 0.5) * innerWidth;
      let y = (0.5 - at.y * 0.5) * innerHeight;
      for (const t of taken) if (Math.abs(t.x - x) < 170 * ui && Math.abs(t.y - y) < 30 * ui) y = t.y - 32 * ui;
      taken.push({ x, y });
      tag.root.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${(Math.max(0.62, Math.min(1.1, 7 / far)) * ui).toFixed(3)})`;
    }
    for (const [id, tag] of this.homes) if (tag.shown !== w.tick) {
      tag.root.remove();
      this.homes.delete(id);
    }
  }
}

/** Everybody has their own words. Those who share a mind say the same ones at once. */
function sayingOf(p: Person, text: Bark, tick: number): string {
  const from = BARKS[text];
  return from[((p.kind.choir ? 0 : p.id) + Math.floor(tick / 60)) % from.length];
}

function set(e: HTMLElement, text: string): void {
  if (e.textContent !== text) e.textContent = text;
}

/** The five parts of a mind, for whoever wants to look behind the curtain. */
function five(w: World, p: Person): string {
  const m = p.mind;
  const who = (id: number): string => (id === PLAYER ? 'you' : id < 0 ? 'nobody' : `${w.people[id - 1].kind.name} ${id}`);
  const list = <T>(from: Iterable<T>, f: (t: T) => string): string => [...from].map(f).join(', ') || 'nothing';
  return [
    `${p.kind.name} ${p.id}, health ${Math.ceil(p.health)}`,
    `Sees ${list(m.sees, ([id, much]) => `${who(id)} ${Math.round(much * 100)}%`)}`,
    `Believes ${list([...m.where.values()].filter((b) => b.who === PLAYER || m.sides.get(b.who) !== 'friend'), (b) => `${who(b.who)} is at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}${b.lie ? ' (a lie)' : ''} ${Math.round(b.sure * 100)}%`)}`,
    `Feels ${m.feels.what} ${Math.round(m.feels.much * 100)}%${m.feels.about >= 0 ? ` about ${who(m.feels.about)}` : ''}`,
    `Wants to ${m.wants.do}${'who' in m.wants ? ` ${who(m.wants.who)}` : ''}`,
    `Remembers ${list(m.remembers.slice(-3), (e) => `${e.what} ${Math.round((w.tick - e.tick) / 60)} s ago`)}`,
    m.wary > 0.05 ? `Wary ${Math.round(m.wary * 100)}%` : '',
  ].filter(Boolean).join('\n');
}
