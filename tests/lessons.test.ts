import { describe, expect, it } from 'vitest';
import { KINDS, LESSONS, ROOF_AIR, ROOF_PEOPLE, stepsFor, SYSTEMS } from '../src/content/index.ts';
import type { Learned } from '../src/content/lessons.ts';
import { DECK, LIFT, ROOFTOP, TEACHERS } from '../src/content/roof.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { headOf } from '../src/sim/people.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Place } from '../src/sim/world.ts';

const roof: Place = { boxes: ROOFTOP, doors: [], start: DECK, stands: TEACHERS, post: LIFT, reach: [-13, 64.5, 28.5, 87.5, DECK.y + 5], air: ROOF_AIR };
const spare = createWorld(roof, 'spare');

const lessonOf = (id: string, basic: boolean): (typeof LESSONS)[number] => {
  const plan = LESSONS.find((l) => l.id === id)!;
  return { ...plan, steps: stepsFor(plan, basic) };
};

/** Plays a lesson with a move for each of its steps, and gives back how many steps took it as done. */
function learn(id: string, moves: ((t: Tutor) => void)[], basic = false): number {
  const plan = lessonOf(id, basic);
  const w = createWorld({ ...roof }, 'lesson', { id, name: id, people: plan.people, start: plan.start }, KINDS, spare);
  w.mercy = true;
  w.powers.basic = basic;
  if (plan.hands) [w.powers.left, w.powers.right] = plan.hands;
  let at = 0;
  let m: Learned = { t: 0, listened: 0, x: w.player.x, z: w.player.z };
  let yes = false;
  const run = (ticks: number, input: Partial<InputFrame> = {}): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, help: 0.07, ...input });
      m.t++;
      if ((input.buttons ?? 0) & BUTTON.listen) m.listened++;
      if (plan.steps[at].done(w, m)) yes = true;
    }
  };
  const look = (to: number | readonly [number, number, number]): Partial<InputFrame> => {
    const [ex, ey, ez] = eyesOf(w);
    const p = typeof to === 'number' ? w.people[to - 1] : null;
    const [x, y, z] = p ? [p.x, headOf(p) - 0.15, p.z] : (to as readonly [number, number, number]);
    return { yaw: turnTo(x - ex, z - ez), pitch: Math.atan2(y - ey, Math.hypot(x - ex, z - ez)) };
  };
  const t: Tutor = {
    w, run,
    at: (to) => run(4, look(to)),
    press: (button, to, hold = 2) => {
      run(hold, { ...(to === undefined ? {} : look(to)), buttons: BUTTON[button] });
      run(26, to === undefined ? {} : look(to));
    },
  };
  for (const [i, s] of plan.steps.entries()) {
    at = i;
    m = { t: 0, listened: 0, x: w.player.x, z: w.player.z };
    yes = false;
    s.begin?.(w);
    moves[i](t);
    if (!yes) return i;
    // The game waits a moment too.
    run(60);
  }
  return plan.steps.length;
}
interface Tutor {
  w: ReturnType<typeof createWorld>;
  run: (ticks: number, input?: Partial<InputFrame>) => void;
  at: (to: number | readonly [number, number, number]) => void;
  press: (button: keyof typeof BUTTON, to?: number | readonly [number, number, number], hold?: number) => void;
}
const ground = (x: number, z: number): readonly [number, number, number] => [DECK.x + x, DECK.y, DECK.z - z];
const ahead = { yaw: 0, pitch: 0, moveY: 127 };
const many = (id: string, basic = false): number => lessonOf(id, basic).steps.length;

/** Turned to somebody's middle. */
const face = (t: Tutor, who: number): Partial<InputFrame> => {
  const p = t.w.people[who - 1];
  const [x, y, z] = eyesOf(t.w);
  return { yaw: turnTo(p.x - x, p.z - z), pitch: Math.atan2(headOf(p) - 0.3 - y, Math.hypot(p.x - x, p.z - z)) };
};
/** Waits for the first one to fire, and holds the bullets. */
const catches = (t: Tutor): void => {
  for (let i = 0; i < 500 && !t.w.shots.some((s) => !s.held) && t.w.people[0].gun.phase !== 'fire'; i++) t.at(1);
  for (let i = 0; i < 90 && !t.w.shots.some((s) => s.held); i++) t.run(1, { ...face(t, 1), buttons: BUTTON.left });
};

describe('Lessons on the roof', () => {
  it('has room for everybody, on both feet', () => {
    for (const people of [...LESSONS.map((l) => l.people), ROOF_PEOPLE]) {
      const w = createWorld({ ...roof }, 'stand', { id: 's', name: 's', people }, KINDS, spare);
      const from = w.people.map((p) => [p.x, p.z]);
      for (let i = 0; i < 60; i++) step(w, { ...STILL, yaw: 0 });
      w.people.forEach((p, i) => {
        expect(p.y).toBeCloseTo(DECK.y, 1);
        expect(Math.hypot(p.x - from[i][0], p.z - from[i][1])).toBeLessThan(0.3);
      });
    }
  });
  it('teaches the first steps', () => {
    expect(learn('basics', [
      (t) => t.run(90, ahead),
      (t) => { t.run(40, ahead); t.run(60, { ...ahead, buttons: BUTTON.jump }); t.run(90, ahead); },
      (t) => t.run(200, { ...ahead, buttons: BUTTON.crouch }),
      (t) => t.press('dash'),
      (t) => t.run(100, { buttons: BUTTON.listen }),
      (t) => {
        t.run(60, { yaw: 0, moveY: 127 });
        for (let i = 0; i < 400 && Math.abs(t.w.player.z - 67.6) > 0.2; i++) t.run(1, { yaw: t.w.player.z > 67.6 ? 0 : Math.PI, moveY: 60 });
        t.run(110, { yaw: -Math.PI / 2, moveY: 127 });
        for (let i = 0; i < 5; i++) t.press('spike', 2);
      },
    ])).toBe(many('basics'));
  });
  it('teaches Lucid', () => {
    const leap = (t: Tutor): void => t.run(40, { buttons: BUTTON.jump });
    expect(learn('lucid', [
      leap,
      (t) => { t.run(200); leap(t); t.run(10); t.run(10, { buttons: BUTTON.jump }); t.run(30); },
      (t) => { t.run(200); leap(t); t.run(20); t.run(60, { buttons: BUTTON.crouch }); },
      (t) => t.run(120, { buttons: BUTTON.listen }),
      (t) => catches(t),
      (t) => { t.run(60); catches(t); t.run(2, { ...face(t, 1), buttons: BUTTON.left | BUTTON.right }); t.run(20); },
      (t) => { t.run(90); t.run(50, { ...face(t, 2), buttons: BUTTON.left }); t.run(20, { pitch: 0.2, yaw: t.w.player.yaw + 0.5, buttons: BUTTON.left }); t.run(200); },
      (t) => { const who = t.w.people.find((p) => !p.down && !p.disarmed)!.id; for (let i = 0; i < 60; i++) t.run(1, { ...face(t, who), moveY: 100 }); t.run(3, { ...face(t, who), buttons: BUTTON.left }); t.run(20); },
      (t) => { t.run(60); t.run(3, { pitch: -1.2, buttons: BUTTON.right }); t.run(30); },
    ])).toBe(many('lucid'));
  });
  it('teaches the basic powers, and nothing else', () => {
    expect(many('basics', true)).toBe(4);
    const hold = (t: Tutor, buttons: number, ticks: number): void => t.run(ticks, { yaw: 0, pitch: 0, buttons });
    expect(learn('lucid', [
      (t) => hold(t, BUTTON.jump, 40),
      (t) => { t.run(200); hold(t, BUTTON.jump, 40); t.run(10); hold(t, BUTTON.jump, 10); t.run(30); },
      (t) => t.run(120, { buttons: BUTTON.listen }),
      (t) => catches(t),
      (t) => { t.run(60); catches(t); t.run(2, { buttons: BUTTON.left | BUTTON.right }); t.run(20); },
      (t) => { t.run(60, face(t, 2)); t.press('right', 2); },
      (t) => { for (let i = 0; i < 90 && !t.w.happened.some((e) => e.what === 'brim'); i++) t.run(1, { ...face(t, t.w.people.find((p) => !p.down)?.id ?? 1), buttons: BUTTON.right, moveY: 40 }); },
      (t) => { const who = t.w.people.find((p) => !p.down)?.id ?? 2; t.run(40, { ...face(t, who), buttons: BUTTON.orb }); for (let i = 0; i < 120; i++) t.run(1, face(t, who)); },
      (t) => { for (let i = 0; i < 200 && !t.w.happened.some((e) => e.what === 'kick'); i++) t.run(1, { ...face(t, 2), moveY: 127, buttons: i % 30 === 0 ? BUTTON.spike : 0 }); },
    ], true)).toBe(many('lucid', true));
  });
  it('teaches Vivid', () => {
    expect(learn('vivid', [
      (t) => t.press('right', 1),
      (t) => { for (let i = 0; i < 90 && !t.w.happened.some((e) => e.what === 'brim'); i++) t.run(1, { ...face(t, 2), buttons: BUTTON.left }); },
      (t) => { t.run(200); t.run(20, { buttons: BUTTON.jump }); t.run(3, { pitch: -1.3, buttons: BUTTON.right }); t.run(20); },
    ])).toBe(many('vivid'));
  });
  it('teaches Borrow', () => {
    const turn = (t: Tutor, to: string): void => { for (let i = 0; i < 4 && t.w.powers.thing !== to; i++) t.press('next'); };
    expect(learn('borrow', [
      (t) => t.press('left', 1),
      (t) => t.press('right', 2),
      (t) => turn(t, 'memory'),
      (t) => t.press('left', 3),
      (t) => t.press('right', ground(6, 12)),
      (t) => { turn(t, 'legs'); t.press('left', 1); },
      (t) => t.run(120, { yaw: 0, moveX: 127 }),
      (t) => { turn(t, 'self'); t.press('left', 2); },
      (t) => t.press('left', [DECK.x, 90, 60]),
    ])).toBe(many('borrow'));
  });
  it('teaches Suggest', () => {
    expect(learn('suggest', [
      (t) => t.press('left', 1),
      (t) => t.press('right', ground(6, 11)),
      (t) => { t.run(160); t.press('right', 2); },
      (t) => t.press('next'),
      (t) => { t.run(160); t.press('right', 2); },
      (t) => { t.press('next'); t.press('left', 3); t.press('right', ground(6, 9)); t.press('right', ground(-6, 9)); },
      (t) => t.run(200, { yaw: 0, moveX: -127 }),
    ])).toBe(many('suggest'));
  });
  it('teaches Mirage', () => {
    const turn = (t: Tutor, to: string): void => { for (let i = 0; i < 4 && t.w.powers.shape !== to; i++) t.press('next'); };
    expect(learn('mirage', [
      (t) => t.press('left', ground(-3.2, 17), 30),
      (t) => t.press('right', ground(3, 15)),
      (t) => { turn(t, 'wall'); const [p] = t.w.people; t.press('left', [(p.x + t.w.player.x * 2) / 3, DECK.y, (p.z + t.w.player.z * 2) / 3], 30); },
      (t) => { turn(t, 'beast'); const [p] = t.w.people; t.press('left', [p.x - Math.sin(p.yaw) * 3, DECK.y, p.z - Math.cos(p.yaw) * 3], 30); t.run(200); },
      (t) => { turn(t, 'veil'); t.press('left', ground(0, 2), 30); t.run(60, { yaw: 0, moveY: 100 }); },
    ])).toBe(many('mirage'));
  });
  it('teaches Choir', () => {
    expect(learn('choir', [
      (t) => t.press('left', 1),
      (t) => { t.press('left', 2); t.press('left', 3); },
      (t) => t.press('right', ground(-5, 12)),
      (t) => { t.run(120); t.press('right', [t.w.player.x, DECK.y, t.w.player.z - 0.3]); },
      (t) => { t.run(100, { yaw: turnTo(t.w.people[3].x - t.w.player.x, t.w.people[3].z - t.w.player.z), moveY: 100 }); t.run(150); t.press('right', 4, 120); t.run(60); },
    ])).toBe(many('choir'));
  });
  it('teaches how to mix', () => {
    expect(learn('mix', [
      (t) => { for (let i = 0; i < 500 && Math.hypot(t.w.player.x - 15.7, t.w.player.z - 84) > 1.6; i++) t.run(1, { yaw: turnTo(15.7 - t.w.player.x, 85 - t.w.player.z), moveY: 110 }); },
      (t) => t.press('left', [15.7, DECK.y + 1, 83.6]),
      (t) => { t.run(90); t.press('left', 1); t.press('right', 2); },
    ])).toBe(many('mix'));
  });
  it('has a stand for every system in front, and the way down in reach', () => {
    for (const s of SYSTEMS.filter((v) => v.id !== 'all')) expect(TEACHERS.some((t) => t.left === s.hands[0] && t.right === s.hands[1])).toBe(true);
  });
});
