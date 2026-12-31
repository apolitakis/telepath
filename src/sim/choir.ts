/**
 * Choir: minds that sing along. The left hand takes them in one by one, and the right hand leads them all at once.
 * The question is how many. Each one slows you down, and what hurts one of them hurts you.
 */
import type { InputFrame } from './input.ts';
import { BUTTON } from './input.ts';
import { length } from './math.ts';
import { believe, NOBODY, PLAYER } from './mind.ts';
import { headOf, hit, say, unhelm, type Person } from './people.ts';
import { aimed, nothing, refuses, tire, type Side } from './powers.ts';
import { tell, tellHand, type World } from './world.ts';
import { askFor, giveWish, newWish } from './wishes.ts';

export const MOST = 8;
/** Ticks for a full breath. Shorter than TAP is an order, not a shout. */
export const BREATH = 84;
export const TAP = 13;

/** How far a shout reaches from each mouth, in meters, and how hard it is: one voice is a cough, six are a wall. */
export const reachOf = (voices: number, breath: number): number => 2.2 + Math.sqrt(voices) * 1.5 * breath;
export const forceOf = (voices: number, breath: number): number => voices * breath;

export const sings = (w: World, p: Person): boolean => w.powers.choir.includes(p.id);

export function join(w: World, input: InputFrame, hand: Side): void {
  const s = w.powers;
  const p = aimed(w, input);
  if (!p) return nothing(w, input, hand);
  if (refuses(w, p, hand)) return;
  tire(w, hand, 18);
  s.last[hand] = p.id;
  if (sings(w, p)) return letGo(w, p);
  const { mind } = p;
  // Whoever is set on you doesn't sing along. A Spike, or a surprise, opens them up.
  if (p.daze === 0 && (mind.wants.do === 'fight' && mind.wants.who === PLAYER)) {
    tellHand(w, 'refuse', 0.5, p.x, headOf(p), p.z, p.id, hand);
    return;
  }
  if (s.choir.length >= MOST) letGo(w, w.people[s.choir[0] - 1]);
  s.choir.push(p.id);
  mind.sides.set(PLAYER, 'friend');
  mind.where.delete(PLAYER);
  for (const id of s.choir) {
    mind.sides.set(id, 'friend');
    w.people[id - 1].mind.sides.set(p.id, 'friend');
  }
  mind.feels = { ...mind.feels, much: Math.min(mind.feels.much, 0.5) };
  mind.plans = [];
  p.daze = 0;
  mind.wants = { do: 'post' };
  giveWish(p, newWish({ act: 'follow', who: PLAYER, x: p.x, y: p.y, z: p.z, door: -1 }, null));
  tell(w, 'join', s.choir.length, p.x, headOf(p), p.z, p.id);
}

/** Out of the choir. They blink, and don't know how they got here. */
export function letGo(w: World, p: Person): void {
  const s = w.powers;
  s.choir = s.choir.filter((id) => id !== p.id);
  if (p.down) return;
  p.mind.sides.set(PLAYER, p.kind.player);
  p.mind.wants = { do: 'post' };
  p.way = null;
  p.blind = 60;
  hit(w, p, { hurt: 0, daze: 34, dx: 0, dz: 0, by: NOBODY });
  say(w, p, 'blank');
  tell(w, 'unjoin', 1, p.x, headOf(p), p.z, p.id);
}

export function conduct(w: World, _input: InputFrame, hand: Side): void {
  w.powers.swell = { hand, t: 0 };
}

export function stepChoir(w: World, input: InputFrame): void {
  const s = w.powers;
  if (s.choir.some((id) => w.people[id - 1].down)) s.choir = s.choir.filter((id) => !w.people[id - 1].down);
  if (!s.swell) return;
  const { hand } = s.swell;
  if (w.player.held & BUTTON[hand]) {
    if (s.swell.t < BREATH) s.swell.t++;
    if (s.swell.t === TAP) tell(w, 'breath', s.choir.length, w.player.x, w.player.y + 1.4, w.player.z, PLAYER);
    return;
  }
  const { t } = s.swell;
  s.swell = null;
  if (t < TAP) order(w, input, hand);
  else shout(w, t / BREATH, hand);
}

/** One of the things the eyes rest on, for everybody at once. */
function order(w: World, input: InputFrame, hand: Side): void {
  const s = w.powers;
  if (s.choir.length === 0) {
    tellHand(w, 'empty', 1, w.player.x, w.player.y + 1.2, w.player.z, PLAYER, hand);
    return tire(w, hand, 14);
  }
  const person = aimed(w, input);
  const ask = person && s.choir.includes(person.id) ? { act: 'follow' as const, who: PLAYER, x: person.x, y: person.y, z: person.z, door: -1 } : askFor(w, input, person, NOBODY, person !== null);
  tire(w, hand, 14);
  s.choir.forEach((id, i) => {
    const p = w.people[id - 1];
    // They don't all stand on one spot.
    const [ox, oz] = ask.act === 'go' ? [((i % 3) - 1) * 0.95, Math.floor(i / 3) * 0.95] : [0, 0];
    if (ask.act === 'hit') believe(p.mind, ask.who, ask.x, ask.y, ask.z, 1, w.tick);
    giveWish(p, { ...newWish({ ...ask, x: ask.x + ox, z: ask.z + oz }, null), long: ask.act === 'go' ? 3600 : ask.act === 'hit' ? 700 : 1200 });
  });
  tellHand(w, 'order', s.choir.length, ask.x, ask.y + (person ? 1.6 : 0.1), ask.z, ask.who, hand);
}

/** Everybody opens their mouth at once. */
function shout(w: World, breath: number, hand: Side): void {
  const s = w.powers;
  const voices = s.choir.length + 1;
  const [far, force] = [reachOf(voices, breath), forceOf(voices, breath)];
  tire(w, hand, 70);
  const mouths = [{ x: w.player.x, y: w.player.y + 1.5, z: w.player.z, id: PLAYER }, ...s.choir.map((id) => ({ x: w.people[id - 1].x, y: headOf(w.people[id - 1]), z: w.people[id - 1].z, id }))];
  for (const m of mouths) tell(w, 'shout', force, m.x, m.y, m.z, m.id, m.id === PLAYER ? 12 + far * 2 : 0);
  for (const p of w.people) {
    if (p.down || sings(w, p)) continue;
    // How many mouths reach this one.
    const near = mouths.filter((m) => length(m.x - p.x, m.z - p.z) < far && Math.abs(m.y - headOf(p)) < 2.5 && w.space.clear(m.x, m.y, m.z, p.x, headOf(p), p.z));
    if (near.length === 0) continue;
    const [first] = near;
    const l = Math.max(0.3, length(p.x - first.x, p.z - first.z));
    if (force >= 2) unhelm(w, p);
    if (!p.kind.trained && !p.kind.gun && force < 1) continue;
    hit(w, p, { hurt: force >= 2.5 ? force * 9 : 0, daze: Math.round(18 + Math.min(80, force * 16)), dx: (p.x - first.x) / l * 2, dz: (p.z - first.z) / l * 2, by: PLAYER });
  }
  if (force >= 3) for (const door of w.space.doors) {
    const [x, z] = [(door.def.x0 + door.def.x1) / 2, (door.def.z0 + door.def.z1) / 2];
    if (door.wide || !mouths.some((m) => length(m.x - x, m.z - z) < 4 && Math.abs(m.y - 1.5 - door.def.y0) < 2)) continue;
    Object.assign(door, { wide: true, locked: false, shutAt: 0 });
    tell(w, 'door', 1, x, door.def.y0 + 1, z, PLAYER);
  }
  // It takes something out of whoever sang.
  for (const id of s.choir) {
    const p = w.people[id - 1];
    p.daze = Math.max(p.daze, 14);
    p.dazed = p.daze;
  }
}
