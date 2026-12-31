/**
 * Suggest: a sentence. The left hand picks who, the right hand points at what, and the verb follows from both. They
 * take it for their own idea until it's done. Then they look where it came from.
 */
import type { InputFrame } from './input.ts';
import { PLAYER } from './mind.ts';
import { headOf, type Person } from './people.ts';
import { aimed, minds, nothing, refuses, tire, type Side } from './powers.ts';
import { tell, tellHand, type World } from './world.ts';
import { askFor, giveWish, newWish, wont, type Ask } from './wishes.ts';

export function whom(w: World, input: InputFrame, hand: Side): void {
  const s = w.powers;
  const p = aimed(w, input);
  if (!p) {
    if (s.whom < 0) return nothing(w, input, hand);
    s.whom = -1;
    return;
  }
  if (refuses(w, p, hand)) return;
  tire(w, hand, 8);
  s.last[hand] = p.id;
  s.whom = p.id;
  tell(w, 'whom', 1, p.x, headOf(p), p.z, p.id);
}

/** Who would do it, and what. */
export function sentenceNow(w: World, input: InputFrame): { p: Person; ask: Ask } | null {
  const p = w.people[w.powers.whom - 1];
  if (!p || p.down) return null;
  return { p, ask: askFor(w, input, aimed(w, input), p.id, w.powers.rough) };
}

export function wish(w: World, input: InputFrame, hand: Side): void {
  const s = w.powers;
  const now = sentenceNow(w, input);
  if (!now) {
    tellHand(w, 'empty', 1, w.player.x, w.player.y + 1.2, w.player.z, PLAYER, hand);
    return tire(w, hand, 14);
  }
  const { p, ask } = now;
  if (refuses(w, p, hand)) return;
  tire(w, hand, 20);
  if (p.mind.wary > 0.8) {
    tellHand(w, 'refuse', 1, p.x, headOf(p), p.z, p.id, hand);
    return;
  }
  const no = wont(p, ask.act);
  if (no) {
    w.happened.push({ what: 'wont', how: 1, x: p.x, y: headOf(p), z: p.z, who: p.id, hand, feeling: no });
    return;
  }
  s.last[hand] = p.id;
  const { x, y, z } = w.player;
  for (const o of minds(w, p)) if (o.id !== ask.who || ask.act === 'rest') giveWish(o, newWish(ask, { x, y, z }));
  tellHand(w, 'wish', 1, ask.x, ask.y + (ask.who > 0 ? 1.6 : ask.door >= 0 ? 1.2 : 0.15), ask.z, p.id, hand);
}
