import { can } from '../sim/growth.ts';
import { headOf } from '../sim/people.ts';
import type { InputFrame } from '../sim/input.ts';
import { PLAYER, type Feeling } from '../sim/mind.ts';
import { BREATH, sings, TAP } from '../sim/choir.ts';
import { danger, graspable } from '../sim/lucid.ts';
import { aimed, idle } from '../sim/powers.ts';
import { sentenceNow } from '../sim/suggest.ts';
import { askFor, wont } from '../sim/wishes.ts';
import type { World } from '../sim/world.ts';
import { FEELING } from './feelings.ts';
import { ACT, SHAPE, THING, TONE } from './kits.ts';

/** What each hand would do if its button went down now, and what the wheel is set to. */
export interface Hints {
  left: string;
  right: string;
  wheel: string;
}

const name = (f: Feeling): string => FEELING[f].name.toLowerCase();

export function hintsOf(w: World, input: InputFrame): Hints {
  const s = w.powers;
  const none = { left: '', right: '', wheel: '' };
  if (!idle(w) || w.player.gone) return none;
  const p = aimed(w, input);
  const them = p ? `the ${p.kind.name.toLowerCase()}` : '';
  const out: Hints = none;
  const body = can(w.growth, s.basic, 'hold') && (s.left === 'hold' || s.right === 'push') ? graspable(w, input) : null;
  const { ride } = s;

  switch (s.left) {
    case 'borrow':
      if (s.thing === 'feeling') out.left = p ? `Take their ${name(p.mind.feels.what)}` : '';
      else if (s.thing === 'memory') out.left = p ? 'Take their memory of you' : '';
      else if (s.thing === 'legs') out.left = p ? (s.wires.some((o) => o.a === PLAYER && o.b === p.id) ? 'Release their legs' : 'Take their legs') : '';
      else out.left = p ? `Possess ${them}` : ride ? 'Return to your body' : '';
      break;
    case 'take': out.left = p ? `Take their ${name(p.mind.feels.what)}` : ''; break;
    case 'tie': out.left = p ? (s.loose > 0 ? `Link them to ${them}` : `Link ${them}…`) : s.loose > 0 ? 'Cancel link' : ''; break;
    case 'place': out.left = p ? 'Hold and drag to fake your position' : ''; break;
    case 'forget': out.left = p ? 'Make them forget you' : ''; break;
    case 'enter': out.left = p ? `Possess ${them}` : ride ? 'Return to your body' : ''; break;
    case 'whom': out.left = p ? (s.whom === p.id ? '' : `Select ${them}`) : s.whom > 0 ? 'Deselect' : ''; break;
    case 'dream': out.left = s.dream ? 'Release to place' : `Place a ${SHAPE[s.shape].name.toLowerCase()}`; break;
    case 'hold': out.left = s.grip ? '' : danger(w) && can(w.growth, s.basic, 'stop') ? 'Stop Bullets' : body ? `Lift the ${body.kind.name.toLowerCase()}` : ''; break;
    case 'pour': out.left = p ? 'Hold to Stream' : ''; break;
    case 'join': out.left = p ? (sings(w, p) ? `Release ${them}` : `Gather ${them}`) : ''; break;
  }

  switch (s.right) {
    case 'give':
      if (s.thing === 'feeling') out.right = p ? (s.carry ? `Give them ${name(s.carry.what)}` : 'Give your own emotion') : s.carry ? 'Aim at a target to give it' : '';
      else if (s.thing === 'memory') out.right = s.memory ? (p ? `Give it to ${them}` : 'Place it there') : '';
      else if (s.thing === 'legs') out.right = s.wires.some((o) => o.a === PLAYER && o.b !== p?.id) ? (p ? `Link them to ${them}` : 'Release them') : '';
      else out.right = ride ? (p ? `Swap bodies with ${them}` : 'Return to your body') : '';
      break;
    case 'throw': out.right = p ? (s.carry ? `Give them ${name(s.carry.what)}` : 'Give your own emotion') : ''; break;
    case 'knot': out.right = p ? (s.wires.some((o) => o.a === PLAYER && o.b === p.id) ? 'Unlink' : 'Link them to you') : ''; break;
    case 'trade': out.right = p ? 'Swap minds with the nearest person' : ''; break;
    case 'echo': out.right = 'Replay your last 5 seconds'; break;
    case 'twitch': out.right = ride || p ? (ride || p!.kind.gun ? 'Fire' : 'Make them shove') : ''; break;
    case 'wish': {
      const now = sentenceNow(w, input);
      if (now) out.right = wont(now.p, now.ask.act) ? `Too ${{ fear: 'scared', anger: 'angry', grief: 'sad' }[wont(now.p, now.ask.act)!]} to obey` : ACT[now.ask.act];
      break;
    }
    case 'push':
      if (s.grip && s.grip.who > 0) out.right = `Throw the ${w.people[s.grip.who - 1].kind.name.toLowerCase()}`;
      else if (w.shots.some((o) => o.held)) out.right = 'Return bullets';
      else if (s.basic) out.right = p ? 'Burst' : '';
      else out.right = body ? `Push the ${body.kind.name.toLowerCase()}` : '';
      break;
    case 'burst': out.right = p ? 'Burst' : ''; break;
    case 'send': out.right = s.mirages.length > 0 ? `Move the ${SHAPE[s.mirages.at(-1)!.shape].name.toLowerCase()} there` : ''; break;
    case 'conduct':
      if (s.swell && s.swell.t >= TAP) out.right = s.swell.t < BREATH ? 'Release to Shout' : 'Release now';
      else if (s.choir.length === 0) out.right = 'Hold to Shout';
      else out.right = `All: ${(p && !sings(w, p) ? ACT.hit : p ? ACT.follow : ACT[askFor(w, input, null, -1, false).act]).toLowerCase()}`;
      break;
  }

  if (s.left === 'borrow' || s.right === 'give') out.wheel = THING[s.thing].name;
  else if (s.left === 'dream') out.wheel = SHAPE[s.shape].name;
  else if (s.right === 'wish') out.wheel = TONE[s.rough ? 1 : 0].name;
  return out;
}

/** Whether somebody's head is close to the middle of the view, for marks in lessons. */
export const headAt = (w: World, who: number): { x: number; y: number; z: number } => {
  const p = w.people[who - 1];
  return { x: p.x, y: headOf(p), z: p.z };
};
