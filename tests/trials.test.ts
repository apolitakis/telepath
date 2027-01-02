import { describe, expect, it } from 'vitest';
import { DISTRICT, DISTRICT_DOORS, farBoxes, MILE_AIR } from '../src/content/index.ts';
import { trialsIn } from '../src/content/trials.ts';
import { signature } from '../src/app/trials.ts';
import { clock } from '../src/ui/race.ts';
import { newAlarm, want } from '../src/sim/alarm.ts';
import { RESPONSE } from '../src/content/index.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { grownAt, levels } from '../src/sim/growth.ts';
import { newPilot, pilot, steer, trackAt } from '../src/sim/pilot.ts';
import { AFTER, AGAIN, beginRace, blips, COUNT, gateNow, markerNear, medal, racing, type Trial } from '../src/sim/race.ts';
import { createWorld, step, type Place, type World } from '../src/sim/world.ts';

const CITY: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: { x: 0, y: -0.15, z: -40, yaw: 0 }, air: MILE_AIR, far: farBoxes(), reach: [-68, -56, 68, 56, 12] };
const world = (): World => {
  const w = createWorld({ ...CITY }, 'trials');
  Object.assign(w.place, { trials: TRIALS });
  return w;
};
const plain = createWorld({ ...CITY }, 'trials');
const TRIALS = trialsIn(plain.space);
const by = (id: string): Trial => TRIALS.find((t) => t.id === id)!;
const run = (w: World, ticks: number, input: Partial<InputFrame> = {}): string[] => {
  const heard: string[] = [];
  for (let i = 0; i < ticks; i++) {
    step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
    heard.push(...w.happened.map((e) => e.what));
  }
  return heard;
};
/** In the marker of a course. */
const standing = (id: string): World => {
  const w = world();
  const { x, y, z, yaw } = by(id).start;
  Object.assign(w.player, { x, y, z, yaw });
  run(w, 30);
  return w;
};
const flyOn = (w: World, until: (w: World) => boolean, most = 60 * 200, more = 0): string[] => {
  const heard: string[] = [];
  for (let i = 0; i < most && !until(w); i++) {
    const input = steer(w.space, { run: w.race.run!, p: w.player });
    heard.push(...run(w, 1, { ...input, buttons: input.buttons | more }));
  }
  return heard;
};

describe('the courses', () => {
  it.each(TRIALS.map((t) => [t.id, t] as const))('%s can be flown for gold', (_, t) => {
    const q = newPilot({ ...t, limit: 400 });
    let least = 1;
    while (!q.over && q.run.t < 60 * 250) {
      pilot(plain.space, MILE_AIR, q, 10);
      least = Math.min(least, q.p.lift);
    }
    expect(q.run.phase).toBe('done');
    expect(q.run.clock).toBeLessThan(t.gold * 0.97);
    // And gold is not for free.
    expect(q.run.clock).toBeGreaterThan(t.gold * 0.75);
    expect(least).toBeGreaterThan(0.3);
    // Platinum is for those who have found enough to fly faster.
    expect(q.run.clock).toBeGreaterThan(t.platinum);
    const fast = newPilot({ ...t, limit: 400 });
    pilot(plain.space, MILE_AIR, fast, 60 * 250, grownAt(levels(15)));
    expect(fast.run.phase).toBe('done');
    expect(fast.run.clock).toBeLessThan(t.platinum);
    expect(t.platinum).toBeLessThan(t.gold);
    expect(t.gold).toBeLessThan(t.silver);
    expect(t.silver).toBeLessThan(t.limit);
  });

  it.each(TRIALS.map((t) => [t.id, t] as const))('%s has room around its marker and in its gates', (_, { start: s, gates }) => {
    expect(plain.space.fits(s.x, s.y + 0.1, s.z, 0.6, 5)).toBe(true);
    for (const g of gates) if (!g.flees) expect(g.land ? plain.space.fits(g.x, g.y + 0.1, g.z, 0.4, 3) : plain.space.fits(g.x, g.y - 1, g.z, 1, 2)).toBe(true);
  });

  it('start far enough from each other and from what else waits for the button', () => {
    for (const [i, { start: a }] of TRIALS.entries()) for (const { start: b } of TRIALS.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThan(8);
  });

  it('know when a course has changed', () => {
    const t = by('loop');
    expect(signature(t)).toBe(signature(by('loop')));
    expect(signature({ ...t, gates: t.gates.slice(1) })).not.toBe(signature(t));
  });
});

describe('a time trial', () => {
  it('starts with Use in a marker, counts while you hang there, and then lets go', () => {
    const w = standing('loop');
    expect(markerNear(w)?.id).toBe('loop');
    const heard = run(w, 2, { buttons: BUTTON.use });
    expect(racing(w)).toBe(true);
    const { x, z } = w.player;
    heard.push(...run(w, COUNT * 2, { moveY: 127, buttons: BUTTON.sprint }));
    expect([w.player.x, w.player.z, w.race.run!.clock]).toEqual([x, z, 0]);
    heard.push(...run(w, COUNT, { moveY: 127 }));
    expect(heard.filter((e) => e === 'count')).toHaveLength(3);
    expect(heard).toContain('off');
    expect(w.player.flying).toBe(true);
    expect(w.race.run!.phase).toBe('go');
  });

  it('can be won from the marker to the medal, gate by gate', () => {
    const w = standing('loop');
    run(w, 2, { buttons: BUTTON.use });
    run(w, COUNT * 3);
    const heard = flyOn(w, (o) => o.race.run!.phase !== 'go');
    const { run: r } = w.race;
    expect(r!.phase).toBe('done');
    expect(heard.filter((e) => e === 'gate')).toHaveLength(by('loop').gates.length - 1);
    expect(heard).toContain('finish');
    expect(medal(r!.trial, r!.clock)).toBe(3);
  });

  it('runs out of time, offers another try, and forgets about it after a while', () => {
    const w = standing('fall');
    run(w, 2, { buttons: BUTTON.use });
    const heard = run(w, COUNT * 3 + 60 * by('fall').limit + 5);
    expect(heard).toContain('late');
    expect(racing(w)).toBe(false);
    Object.assign(w.player, { x: 60, z: 0 });
    run(w, 30);
    run(w, 2, { buttons: BUTTON.use });
    expect(w.race.run!.phase).toBe('ready');
    run(w, COUNT * 3 + 60 * by('fall').limit + 5);
    run(w, AFTER + 2);
    expect(w.race.run).toBe(null);
  });

  it('starts over when Use is held, and not when it is tapped', () => {
    const w = standing('loop');
    run(w, 2, { buttons: BUTTON.use });
    run(w, COUNT * 3 + 60);
    run(w, AGAIN - 5, { buttons: BUTTON.use });
    run(w, 2);
    expect(w.race.run!.phase).toBe('go');
    run(w, AGAIN + 2, { buttons: BUTTON.use });
    expect(w.race.run!.phase).toBe('ready');
    // Still holding it changes nothing.
    run(w, 60, { buttons: BUTTON.use });
    expect(w.race.run!.t).toBeGreaterThan(55);
  });

  it('does not start with the police after you', () => {
    const w = standing('loop');
    Object.assign(w.alarm, newAlarm('x'), { response: RESPONSE });
    want(w, 2);
    run(w, 2, { buttons: BUTTON.use });
    expect(w.race.run).toBe(null);
  });

  it('counts your own seconds, also in slow time', () => {
    const w = standing('loop');
    Object.assign(w.powers, { basic: true, left: 'grip', right: 'push' });
    run(w, 2, { buttons: BUTTON.use });
    run(w, COUNT * 3);
    const { t, clock: from } = w.race.run!;
    run(w, 60, { buttons: BUTTON.listen });
    expect(w.race.run!.t - t).toBe(60);
    expect(w.race.run!.clock - from).toBeGreaterThan(1.6);
  });

  it('works for somebody whose powers cannot fly', () => {
    const w = standing('loop');
    Object.assign(w.powers, { basic: false, left: 'take', right: 'give' });
    run(w, 2, { buttons: BUTTON.use });
    run(w, COUNT * 3 + 30, { moveY: 127 });
    expect(w.player.flying).toBe(true);
  });

  it('wants your feet on a roof where a gate lies on it', () => {
    const w = world();
    beginRace(w, by('land'));
    run(w, COUNT * 3);
    const g = by('land').gates[0];
    Object.assign(w.player, { x: g.x, y: g.y + 4, z: g.z, vx: 0, vz: 0 });
    run(w, 3);
    expect(w.race.run!.at).toBe(0);
    run(w, 90, { buttons: BUTTON.crouch });
    expect(w.race.run!.at).toBe(1);
  });

  it('has gates that run away until you have them', () => {
    const w = world();
    beginRace(w, by('chase'));
    run(w, COUNT * 3);
    const at = gateNow(w.race.run!, 0);
    run(w, 60);
    const then = gateNow(w.race.run!, 0);
    expect(Math.hypot(at.x - then.x, at.y - then.y, at.z - then.z)).toBeGreaterThan(14);
    expect(blips(w).map((b) => b.kind)).toEqual(['gate', 'next']);
  });

  it('shows every marker on the map until you race', () => {
    const w = world();
    expect(blips(w)).toHaveLength(TRIALS.length);
  });
});

describe('what it remembers and says', () => {
  it('gives back where the pilot was at a time', () => {
    const q = newPilot(by('loop'));
    pilot(plain.space, MILE_AIR, q, 60 * 100);
    const at = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    expect(trackAt(q.track, 0, at)).toBe(true);
    expect(Math.hypot(at.x - by('loop').start.x, at.z - by('loop').start.z)).toBeLessThan(0.5);
    expect(trackAt(q.track, q.run.clock - 0.3, at)).toBe(true);
    const g = by('loop').gates.at(-1)!;
    expect(Math.hypot(at.x - g.x, at.z - g.z)).toBeLessThan(25);
    expect(trackAt(q.track, 999, at)).toBe(false);
  });

  it('cuts times off instead of rounding them', () => {
    expect([clock(30.009), clock(83.456), clock(9.96, 1), clock(47, 0), clock(0)]).toEqual(['0:30.00', '1:23.45', '0:09.9', '0:47', '0:00.00']);
  });
});
