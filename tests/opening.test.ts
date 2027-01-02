import { expect, test } from 'vitest';
import { Opening } from '../src/app/opening.ts';
import { FLOOR } from '../src/content/flat.ts';
import { DISTRICT, DISTRICT_DOORS, KINDS } from '../src/content/index.ts';
import { PROMPTS, SQUAD, UPSTAIRS, WAKE } from '../src/content/opening.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { FIRST } from '../src/sim/known.ts';
import { createWorld, step, type Place, type World } from '../src/sim/world.ts';

const PLACE: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: WAKE, reach: [-20, -45, 30, -5, 12], upstairs: UPSTAIRS, walks: { spots: [], links: [] } };
let first: World | undefined;
/** Plays the opening: `does` says what is pressed at a moment. Gives back what was said and asked for, in order. */
function run(seconds: number, does: (o: Opening, w: World) => Partial<InputFrame>, ends = 'over'): { o: Opening; w: World; cues: string[]; asked: string[]; beats: string[]; events: string[] } {
  const w = (first = createWorld(PLACE, 'opening', { id: 'opening', name: '', people: SQUAD }, KINDS, first));
  w.powers.basic = true;
  Object.assign(w.powers, { left: 'hold', right: 'push' });
  const o = new Opening(), cues: string[] = [], asked: string[] = [], beats: string[] = [o.beat], events: string[] = [];
  o.onCue = (id) => void (cues.at(-1) !== id && cues.push(id));
  o.onEvent = (e) => void events.push(e);
  o.begin(w, 0);
  for (let i = 0; i < seconds * 60 && o.beat !== ends; i++) {
    const input = { ...STILL, yaw: w.player.yaw, ...does(o, w) };
    o.before(input);
    step(w, o.steer(input));
    o.tick(w);
    if (o.prompt && asked.at(-1) !== o.prompt) asked.push(o.prompt);
    if (beats.at(-1) !== o.beat) beats.push(o.beat);
  }
  return { o, w, cues, asked, beats, events };
}
const toward = (w: World, x: number, z: number): number => Math.atan2(-(x - w.player.x), -(z - w.player.z));
const nearest = (o: Opening, w: World) => o.squad(w).filter((p) => !p.down && !p.gone).toSorted((a, b) => Math.hypot(a.x - w.player.x, a.z - w.player.z) - Math.hypot(b.x - w.player.x, b.z - w.player.z))[0];

/** Somebody who does as they are told. */
const pupil = (o: Opening, w: World): Partial<InputFrame> => {
  const on = (i: number): boolean => w.tick % 40 < i;
  const foe = nearest(o, w), yaw = foe ? toward(w, foe.x, foe.z) : w.player.yaw;
  if (o.prompt === 'up') return { buttons: on(4) ? BUTTON.jump : 0 };
  if (o.prompt === 'burst') return { yaw, buttons: on(4) && foe && Math.hypot(foe.x - w.player.x, foe.z - w.player.z) < 5 ? BUTTON.right : 0 };
  if (o.prompt === 'slow') return { yaw, buttons: BUTTON.listen };
  if (o.prompt === 'strike') return { yaw, buttons: on(4) ? BUTTON.spike : 0 };
  if (o.beat === 'edge' || o.beat === 'out') {
    // Around the walls, as anybody would, and from there straight on.
    const far = Math.hypot(w.player.x - 15.4, w.player.z + 31.8) < 1.5 || w.player.z > -31.6;
    const next = far ? { x: 10, z: -28 } : w.paths.find(w.player, { x: 15.4, y: FLOOR, z: -31.8 }, true, true)![0];
    const out = toward(w, next.x, next.z);
    return { yaw: o.beat === 'edge' ? out : toward(w, -18, -25), moveY: 127, buttons: o.beat === 'out' || w.player.x < 14.4 ? BUTTON.jump | BUTTON.sprint : 0 };
  }
  return {};
};

test('the opening leads from the floor to the street, one power after the other', () => {
  const { o, w, cues, asked, beats, events } = run(110, pupil);
  expect(beats, JSON.stringify({ cues, asked, events, at: [w.player.x, w.player.y, w.player.z] })).toEqual(['dark', 'look', 'breach', 'fight', 'edge', 'out', 'landed', 'over']);
  expect(asked).toEqual(['up', 'burst', 'slow', 'strike', 'leave', 'leap']);
  expect(cues.slice(0, 3)).toEqual(['hale-door', 'hale-breach', 'hale-sparks']);
  expect(cues.at(-1)).toBe('hale-gone');
  expect(events).toEqual(['up', 'breach', 'loose', 'title', 'over']);
  expect(o.squad(w).slice(0, 2).some((p) => p.down)).toBe(true);
  expect(w.mercy).toBe(false);
});

test('no power works before the room asks for it, and all of them do at the end', () => {
  const had: string[] = [];
  const { w } = run(110, (o, w) => {
    const now = FIRST.filter((p) => !w.dark.has(p)).join(' ');
    if (had.at(-1) !== now) had.push(now);
    return pupil(o, w);
  });
  expect(had).toEqual(['', 'burst', 'burst slow', 'burst slow strike', 'burst slow strike leap']);
  expect(w.dark.size).toBe(0);
  const early = run(12, (o) => (o.risen < 1 ? { buttons: BUTTON.jump } : { buttons: BUTTON.right | BUTTON.listen }), 'breach');
  expect([early.w.powers.slow, early.events]).toEqual([0, ['up']]);
});

test('whoever does nothing at all is still there at the end, and told to leave', () => {
  const { o, w, asked } = run(80, (o) => (o.prompt === 'up' ? { buttons: BUTTON.jump } : {}));
  expect(w.player.gone).toBe(false);
  expect(asked).toContain('burst');
  expect(o.beat).toBe('edge');
});

test('nobody gets up before the eyes are open, and a jump out at once is an escape too', () => {
  const early = run(3, () => ({ buttons: BUTTON.jump, moveY: 127 }));
  expect(early.o.risen).toBe(0);
  const { cues, beats, w } = run(60, (o, w) => {
    if (o.risen < 1) return { buttons: BUTTON.jump };
    return { yaw: toward(w, 12, -28), moveY: 127, buttons: BUTTON.sprint };
  });
  expect(beats).toEqual(['dark', 'look', 'out', 'landed', 'over']);
  expect(cues).toEqual(['hale-gone']);
  expect(w.dark.size).toBe(0);
  expect(w.player.y).toBeLessThan(FLOOR - 2);
});

test('whoever lands hurt and listens to the first call is left in peace', () => {
  // Waits until they shoot, and then goes out with the two still on their feet.
  const { o, w } = run(110, (o, w) => {
    if (o.prompt === 'up') return { buttons: BUTTON.jump };
    if (w.player.health > 40 && o.beat !== 'out' && o.beat !== 'landed') return {};
    return { yaw: toward(w, 4, -22), moveY: w.player.x > 4.3 ? 127 : 0, buttons: w.player.x < 15 && w.player.x > 12 ? BUTTON.jump : 0 };
  });
  expect(o.beat).toBe('over');
  let hurt = 0;
  for (let i = 0; i < 20 * 60; i++) {
    step(w, { ...STILL, yaw: w.player.yaw });
    if (w.happened.some((e) => e.what === 'hurt')) hurt++;
  }
  expect(hurt, JSON.stringify([w.player.x, w.player.y, w.player.z])).toBe(0);
  expect(w.player.health).toBe(100);
});

test('the two at the door find their way in', () => {
  const { o, w } = run(40, (o) => (o.prompt === 'up' ? { buttons: BUTTON.jump } : {}), 'fight');
  for (const p of o.squad(w).slice(0, 2)) expect(p.z, `${p.x} ${p.z}`).toBeGreaterThan(-36);
});

test('what it asks for is short enough to read in a fight', () => {
  for (const { say } of Object.values(PROMPTS)) expect(say.split(' ').length).toBeLessThanOrEqual(10);
});
