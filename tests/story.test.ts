import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import TAPE from '../src/assets/calls.json' with { type: 'json' };
import { Story, type Speech } from '../src/app/story.ts';
import { CALLERS, CALLS, script, type Facts } from '../src/content/story.ts';
import type { Happening } from '../src/sim/world.ts';

const calm: Facts = { time: 0, safe: 0, quiet: 0, now: () => undefined, level: 0, fled: 0, found: 0, grows: true, near: Infinity, flies: false, learned: 0, clean: 0, health: 100, high: 0, tune: -1, course: Infinity, drawer: Infinity, hall: false, returned: false };
const happens = (...what: Happening['what'][]): Pick<Facts, 'now'> => ({ now: (w) => (what.includes(w) ? ({ what: w } as Happening) : undefined) });

/** A story whose clock is moved by hand, and what was said in it. */
function listen(ids: string[] = []): { story: Story; ids: string[]; said: Speech[]; quiet: () => number; tell(f: Partial<Facts>): void; pass(seconds: number, may?: boolean): void } {
  const story = new Story({ ids, add: (id) => void ids.push(id) }), said: Speech[] = [];
  let quiet = 0;
  story.onLine = (l) => void said.push(l);
  story.onQuiet = () => void quiet++;
  const clock = story as unknown as { clock: number };
  return {
    story, ids, said, quiet: () => quiet, tell: (f) => story.consider({ ...calm, ...f }),
    pass: (seconds, may = true) => { for (let t = 0; t < seconds; t += 0.05) { if (may) clock.clock += 0.05; story.update(0.05, may); } },
  };
}

describe('the script', () => {
  it('names every line once, and only people with a face', () => {
    const lines = script();
    expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
    for (const l of lines) expect(Object.keys(CALLERS)).toContain(l.who);
    for (const who of Object.keys(CALLERS)) expect(existsSync(`public/calls/${who}.webp`)).toBe(true);
  });

  it('has no recording of a line that is gone', () => {
    const ids = new Set(script().map((l) => l.id));
    for (const id of Object.keys(TAPE)) expect(ids).toContain(id);
  });

  it('waits only for calls that can come', () => {
    const ids = CALLS.map((c) => c.id);
    for (const c of CALLS) for (const a of c.after ?? []) expect(ids).toContain(a);
    // Everybody can be reached from a fresh start.
    const open = new Set<string>();
    for (let i = 0; i < CALLS.length; i++) for (const c of CALLS) if ((c.after ?? []).every((a) => open.has(a))) open.add(c.id);
    expect(open.size).toBe(CALLS.length);
  });
});

describe('a call', () => {
  it('says its lines in order and counts once the last one is over', () => {
    const t = listen();
    t.tell({ time: 4 });
    t.pass(5);
    expect(t.said.map((l) => l.id)).toEqual(['hello.1.1']);
    expect(t.ids).toEqual([]);
    t.pass(25);
    expect(t.said.map((l) => l.id)).toEqual(['hello.1.1', 'hello.1.2', 'hello.1.3', 'hello.1.4']);
    expect(t.ids).toEqual(['hello']);
    t.tell({ time: 40 });
    t.pass(20);
    expect(t.said).toHaveLength(4);
  });

  it('begins a line again after the pause menu, and not before', () => {
    const t = listen();
    t.tell({ time: 4 });
    t.pass(5);
    t.pass(30, false);
    expect(t.said).toHaveLength(1);
    expect(t.quiet()).toBe(1);
    t.pass(1);
    expect(t.said.map((l) => l.id)).toEqual(['hello.1.1', 'hello.1.1']);
  });

  it('gives way to an urgent one who then begins the line again', () => {
    const t = listen(['hello']);
    t.tell({ ...happens('leap') });
    t.pass(4);
    t.tell({ ...happens('report') });
    t.pass(40);
    expect(t.said.map((l) => l.id)).toEqual(['hue.1.1', 'report.1.1', 'report.1.2', 'hue.1.1', 'hue.1.2']);
  });

  it('comes from nobody before Mako has called, also when a witness is faster', () => {
    const t = listen();
    t.tell({ time: 4, ...happens('report') });
    t.pass(4);
    t.tell({ time: 8, ...happens('wanted') });
    t.pass(40);
    expect(t.said.map((l) => l.id)).toEqual(['hello.1.1', 'hello.1.2', 'hello.1.3', 'hello.1.4']);
    t.tell({ time: 60, ...happens('report') });
    t.pass(4);
    expect(t.said.at(-1)!.id).toBe('report.1.1');
  });

  it('lets the police coming stand over the call that brought them, and a wound wait for both', () => {
    const t = listen(['hello']);
    t.tell(happens('report'));
    t.pass(3.5);
    t.tell({ ...happens('wanted', 'hurt'), level: 1, health: 20 });
    t.pass(20);
    expect(t.said.map((l) => l.call)).toEqual(['report', 'wanted-1', 'wanted-1']);
    // It had its say, and the moment for the rest is over.
    expect(t.ids.filter((id) => id === 'wanted-1')).toHaveLength(1);
  });

  it('is dropped when its moment is long gone', () => {
    const t = listen(['hello', 'report', 'hue']);
    t.tell(happens('cutoff'));
    t.pass(30, false);
    (t.story as unknown as { clock: number }).clock += 10;
    t.pass(5);
    expect(t.said).toHaveLength(0);
  });

  it('speaks of it after you were knocked out, also if the last call never ended', () => {
    const t = listen(['hello']);
    t.tell(happens('out'));
    t.pass(2);
    t.pass(3, false);
    t.story.reset(true);
    expect(t.ids).toContain('lost');
    t.tell({ returned: true, safe: 3 });
    t.pass(5);
    expect(t.said.map((l) => l.call)).toEqual(['lost', 'back']);
  });

  it('comes when the game asks for it, and only once', () => {
    const t = listen();
    t.tell({ time: 1 });
    t.story.cue('hale-door');
    t.story.cue('hale-door');
    t.pass(30);
    t.story.cue('hale-door');
    t.pass(10);
    expect(t.said.map((l) => l.id)).toEqual(['hale-door.1.1', 'hale-door.1.2', 'hale-door.1.3']);
  });

  it('gives back one sentence at your drawer, whatever Mako told you, and Mako asks about it outside', () => {
    const t = listen(['hello']);
    t.tell({ drawer: 1 });
    t.pass(20);
    expect(t.said.map((l) => l.who)).toEqual(['unknown', 'hale']);
    t.tell({ drawer: 20, safe: 30 });
    t.pass(5);
    expect(t.said).toHaveLength(2);
    t.tell({ drawer: 90, safe: 30 });
    t.pass(20);
    expect(t.said.slice(2).map((l) => l.call)).toEqual(['dead-line', 'dead-line']);
  });

  it('leaves nothing behind in the apartment when you jump early', () => {
    const t = listen();
    t.story.cue('hale-door');
    t.pass(2);
    t.story.cue('hale-breach');
    t.story.cue('hale-gone');
    t.pass(30);
    expect(t.said.map((l) => l.id)).toEqual(['hale-door.1.1', 'hale-gone.1.1']);
  });

  it('never uses the same words twice in a row', () => {
    const t = listen(['hello', 'report']);
    for (let i = 0; i < 12; i++) {
      t.tell(happens('report'));
      t.pass(60);
    }
    expect(t.said.length).toBe(12);
    for (let i = 1; i < t.said.length; i++) expect(t.said[i].id).not.toBe(t.said[i - 1].id);
  });
});
