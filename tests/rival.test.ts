import { describe, expect, it } from 'vitest';
import { DUEL, MAKO } from '../src/content/duel.ts';
import { lotBoxes, LOTS } from '../src/content/mile/lots.ts';
import { PLAYER } from '../src/sim/mind.ts';
import { hit } from '../src/sim/people.ts';
import { STILL } from '../src/sim/input.ts';
import { challenge, letGoOf, meetRival, type Rival } from '../src/sim/rival.ts';
import { createWorld, step, type World } from '../src/sim/world.ts';
import { Duel } from '../src/app/duel.ts';
import { Story } from '../src/app/story.ts';
import { fight } from '../tools/duel.ts';

const ROOF = lotBoxes(LOTS.find((l) => l.id === 'halo')!).filter((b) => b.y1 > 150);
function roof(): { w: World; r: Rival; pass(ticks: number): string[] } {
  const w = createWorld({ boxes: ROOF, doors: [], start: DUEL.comes, strength: 'found' }, 'roof');
  w.powers.basic = true;
  const r = meetRival(w, DUEL, MAKO);
  return { w, r, pass: (ticks) => { const all: string[] = []; for (let i = 0; i < ticks; i++) { step(w, STILL); all.push(...w.happened.map((e) => e.what)); } return all; } };
}
const blow = (w: World, r: Rival, hurt: number): void => hit(w, w.people[r.who - 1], { hurt, daze: 40, dx: 1, dz: 0, by: PLAYER });

describe('the fight on the roof', () => {
  // Bots look for what gets stuck. Whether it is any good is for somebody with hands to say.
  it('ends, and only for those who do something', () => {
    for (const as of ['stands', 'bashes', 'reads'] as const) for (let i = 0; i < 3; i++) {
      const f = fight(as, `test ${i}`, 'found');
      expect(f.won, `${as} ${i}`).toBe(as !== 'stands');
      expect(f.seconds).toBeLessThan(330);
    }
  }, 60_000);

  it('waits until somebody is done talking, or hits first', () => {
    const { w, r, pass } = roof();
    pass(600);
    expect(r.state).toBe('waits');
    blow(w, r, 20);
    expect(r.state).toBe('fights');
  });

  it('breaks off when Mako is hit with both hands full', () => {
    const { w, r, pass } = roof();
    challenge(w);
    for (let i = 0; i < 1500 && r.does !== 'winds'; i++) pass(1);
    expect(r.does).toBe('winds');
    const { focus } = r;
    blow(w, r, 20);
    expect(r.does).toBe('rests');
    expect(r.focus).toBeLessThan(focus - 0.2);
  });

  it('lets a blow in only once the focus is gone', () => {
    const { w, r, pass } = roof(), p = w.people[r.who - 1];
    challenge(w);
    pass(5);
    blow(w, r, 20);
    const guarded = MAKO.health - p.health;
    r.focus = 0;
    for (let i = 0; i < 200 && r.does !== 'spent'; i++) { pass(1); r.focus = 0; }
    const before = p.health;
    blow(w, r, 20);
    expect(before - p.health).toBeGreaterThan(guarded * 5);
  });

  it('goes through three worlds, and then Mako lets go', () => {
    const { w, r, pass } = roof(), p = w.people[r.who - 1];
    challenge(w);
    for (const world of [1, 2]) {
      pass(5);
      p.health = 1;
      blow(w, r, 40);
      expect(r.state).toBe('slips');
      pass(230);
      expect([r.state, r.world]).toEqual(['fights', world]);
    }
    p.health = 1;
    blow(w, r, 40);
    pass(230);
    expect(r.state).toBe('beaten');
    // On the rim of the hole, and then into it.
    expect(Math.hypot(p.x - DUEL.x, p.z - DUEL.z)).toBeCloseTo(DUEL.hole + 0.28, 0);
    letGoOf(w);
    pass(300);
    expect([r.state, p.gone]).toEqual(['gone', true]);
  });

  it('catches whoever goes over the edge', () => {
    const { w, pass } = roof(), me = w.player;
    challenge(w);
    Object.assign(me, { x: DUEL.x + 45, y: DUEL.y - 25, grounded: false });
    expect(pass(2)).toContain('caught');
    expect(me.y).toBeCloseTo(DUEL.y, 0);
    expect(me.gone).toBe(false);
  });
});

describe('the end of act one', () => {
  function act(kept: string[]): { w: World; duel: Duel; kept: string[]; said: string[]; pass(seconds: number): void } {
    const w = createWorld({ boxes: ROOF, doors: [], start: DUEL.comes, strength: 'found' }, 'act');
    w.powers.basic = true;
    const story = new Story({ ids: kept, add: (id) => void kept.push(id) }), duel = new Duel(story), said: string[] = [];
    story.onLine = (l) => void said.push(l.call);
    story.onOver = (call) => duel.over(w, call);
    return { w, duel, kept, said, pass: (seconds) => {
      for (let i = 0; i < seconds * 60; i++) {
        // Nobody is here to play, so nothing hurts.
        w.player.health = 100;
        step(w, STILL);
        duel.tick(w, true);
        story.tick(w, true, duel.on(w));
        story.update(1 / 60, true);
      }
    } };
  }

  it('has nobody on the roof before Mako has called', () => {
    const t = act(['plan']);
    t.pass(2);
    expect([t.duel.place, t.w.rival]).toEqual([null, null]);
  });

  it('goes from Iris to Mako to the fight, and nobody else has a word', () => {
    const t = act(['meet']);
    expect(t.duel.place).toBe(DUEL);
    t.pass(75);
    expect(new Set(t.said.slice(0, 8))).toEqual(new Set(['warning', 'reveal']));
    expect(t.kept.slice(0, 3)).toEqual(['meet', 'warning', 'reveal']);
    expect(t.w.rival!.state).toBe('fights');
    expect(t.said.every((c) => ['warning', 'reveal'].includes(c) || c.startsWith('duel-'))).toBe(true);
  });

  it('skips the talk for whoever strikes, and begins again where you left off', () => {
    const t = act(['meet']);
    t.pass(4);
    blow(t.w, t.w.rival!, 20);
    t.pass(1);
    expect(t.w.rival!.state).toBe('fights');
    t.w.people[t.w.rival!.who - 1].health = 1;
    blow(t.w, t.w.rival!, 40);
    t.pass(4);
    expect(t.w.rival!.world).toBe(1);
    // Knocked out, and a new world with the same story.
    t.duel.resume(t.w);
    t.pass(3);
    expect([t.w.rival!.state, t.w.rival!.world]).toEqual(['fights', 1]);
  });

  it('ends with the fall, and leaves the story alone if it was only tried out', () => {
    for (const tried of [false, true]) {
      const t = act(['meet']);
      if (tried) t.duel.start(t.w, 2);
      t.pass(4);
      const r = t.w.rival!;
      if (!tried) blow(t.w, r, 20);
      r.world = 2;
      t.w.people[r.who - 1].health = 1;
      blow(t.w, r, 40);
      t.pass(60);
      expect(r.state).toBe('gone');
      expect(t.said).toContain('after');
      expect(t.kept.includes('after')).toBe(!tried);
      expect(t.duel.place).toBe(tried ? DUEL : null);
      // Nobody who let go of this world phones you from it.
      if (!tried) expect(t.said.slice(t.said.indexOf('after'))).toEqual(['after', 'after']);
    }
  });
});
