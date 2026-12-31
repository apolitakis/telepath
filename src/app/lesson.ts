import type { InputFrame } from '../sim/input.ts';
import { BUTTON } from '../sim/input.ts';
import type { World } from '../sim/world.ts';
import { headAt } from '../content/hints.ts';
import { LESSONS, type Learned, type Lesson as Plan } from '../content/lessons.ts';
import { h } from '../ui/dom.ts';
import { prompt, sentence, type Device } from '../ui/prompts.ts';

const KEY = 'telepath.lessons';
/** Ticks between a step that worked and the next one, to see what it did. */
const PAUSE = 78;

/** One thing at a time, and it waits until it has worked. */
export class Lesson {
  readonly root = h('div.lesson', { hidden: true });
  plan: Plan | null = null;
  /** The next one, for the very first visit. */
  private follows: string | null = null;
  private at = 0;
  private memory: Learned = { t: 0, listened: 0, x: 0, z: 0 };
  private rest = 0;
  onStep: () => void = () => {};
  onEnd: (id: string) => void = () => {};

  /** The people and hands it needs are up to the game. */
  start(id: string, follows: string | null = null): Plan | null {
    this.plan = LESSONS.find((l) => l.id === id) ?? null;
    this.follows = follows;
    this.at = 0;
    this.rest = 0;
    return this.plan;
  }

  begin(w: World, device: Device): void {
    this.memory = { t: 0, listened: 0, x: w.player.x, z: w.player.z };
    this.plan?.steps[this.at]?.begin?.(w);
    this.draw(device);
  }

  stop(): void {
    this.plan = null;
    this.root.hidden = true;
  }

  tick(w: World, input: InputFrame, device: Device): void {
    const { plan, memory } = this;
    if (!plan || w.player.gone) return;
    if (this.rest > 0) {
      // Whoever is quick doesn't have to wait.
      const next = plan.steps[this.at + 1];
      if (next && !next.begin && next.done(w, { t: 999, listened: 0, x: w.player.x, z: w.player.z })) {
        this.at++;
        this.rest = PAUSE;
        this.onStep();
        return;
      }
      if (--this.rest > 0) return;
      this.at++;
      if (this.at < plan.steps.length) return this.begin(w, device);
      keep(plan.id);
      const { follows } = this;
      this.stop();
      this.onEnd(follows ?? '');
      return;
    }
    memory.t++;
    if (input.buttons & BUTTON.listen) memory.listened++;
    if (!plan.steps[this.at].done(w, memory)) return;
    this.rest = PAUSE;
    this.root.classList.add('done');
    this.onStep();
  }

  /** Where the eyes should go. */
  mark(w: World): { x: number; y: number; z: number } | null {
    const mark = this.rest > 0 ? undefined : this.plan?.steps[this.at]?.mark;
    if (mark === undefined) return null;
    if (typeof mark === 'number') return headAt(w, mark);
    const at = mark(w);
    return at && 'id' in at ? headAt(w, at.id as number) : at;
  }

  draw(device: Device): void {
    const { plan } = this;
    this.root.hidden = !plan;
    const step = plan?.steps[this.at];
    if (!plan || !step) return;
    this.root.classList.remove('done');
    const dots = h('span.dots', null, ...plan.steps.map((_, i) => h(i < this.at ? 'i.was' : i === this.at ? 'i.now' : 'i')));
    this.root.replaceChildren(...[
      h('p.top', null, h('b', null, plan.name), dots, h('span.skip', null, prompt('teach', device), 'Skip')),
      h('p.do', null, ...sentence(step.say, device)),
      step.why ? h('p.why', null, ...sentence(step.why, device)) : null,
    ].filter((e) => e !== null));
  }
}

/** Which lessons were finished in this browser. */
export function finished(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
}
export function keep(id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...new Set([...finished(), id])]));
  } catch {
    // No storage in this frame.
  }
}
