import type { Demo } from '../app/demo.ts';
import { SYSTEMS } from '../content/systems.ts';
import { h } from './dom.ts';
import { prompt, sentence, type Device } from './prompts.ts';

/** What the demonstration says: whose power it is, what the hands do, and the keys that move it on. */
export function demoPanel(demo: Demo): { root: HTMLElement; draw: (device: Device) => void } {
  const root = h('div.lesson.demo', { hidden: true });
  const draw = (device: Device): void => {
    root.hidden = !demo.on;
    if (!demo.on) return;
    const { system, name } = demo.scene;
    const mine = demo.scenes.filter((s) => s.system === system);
    const now = mine.indexOf(demo.scene);
    const key = (action: 'jump' | 'system' | 'use', words: string): HTMLElement => h('span.skip', null, prompt(action, device), words);
    root.classList.toggle('pressed', demo.pressing);
    root.replaceChildren(
      h('p.top', null, h('b', null, SYSTEMS.find((s) => s.id === system)?.name ?? 'All Power Sets'), h('span', null, name), h('span.dots', null, ...mine.map((_, i) => h(i < now ? 'i.was' : i === now ? 'i.now' : 'i')))),
      h('p.do', null, ...sentence(demo.say, device)),
      h('p.why', null, ...sentence(demo.why, device)),
      h('p.top.ways', null, key('jump', 'Next'), ...(demo.scenes.some((s) => s.system !== system) ? [key('system', 'Next Power Set')] : []), key('use', 'Try It Yourself')),
    );
  };
  return { root, draw };
}
