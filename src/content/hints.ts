import { headOf } from '../sim/people.ts';
import type { InputFrame } from '../sim/input.ts';
import { PLAYER, type Feeling } from '../sim/mind.ts';
import { BREATH, sings, TAP } from '../sim/choir.ts';
import { graspable, incoming } from '../sim/lucid.ts';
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
  const body = s.left === 'hold' || s.right === 'push' ? graspable(w, input) : null;
  const { ride } = s;

  switch (s.left) {
    case 'borrow':
      if (s.thing === 'feeling') out.left = p ? `Take their ${name(p.mind.feels.what)}` : '';
      else if (s.thing === 'memory') out.left = p ? 'Take their memory of you' : '';
      else if (s.thing === 'legs') out.left = p ? (s.wires.some((o) => o.a === PLAYER && o.b === p.id) ? 'Let their legs go' : 'Take their legs') : '';
      else out.left = p ? `Become ${them}` : ride ? 'Go home' : '';
      break;
    case 'take': out.left = p ? `Take their ${name(p.mind.feels.what)}` : ''; break;
    case 'tie': out.left = p ? (s.loose > 0 ? `Tie them to ${them}` : `Tie ${them}…`) : s.loose > 0 ? 'Drop the wire' : ''; break;
    case 'place': out.left = p ? 'Hold and drag where you are' : ''; break;
    case 'forget': out.left = p ? 'Make them forget you' : ''; break;
    case 'enter': out.left = p ? `Look out of ${them}` : ride ? 'Go home' : ''; break;
    case 'whom': out.left = p ? (s.whom === p.id ? '' : `Pick ${them}`) : s.whom > 0 ? 'Pick nobody' : ''; break;
    case 'dream': out.left = s.dream ? 'Let go to set it down' : `Set down ${s.shape === 'you' ? 'yourself' : `a ${SHAPE[s.shape].name.toLowerCase()}`}`; break;
    case 'hold': out.left = s.grip ? '' : w.shots.some((o) => incoming(w, o)) ? 'Stop the bullets' : body ? `Lift the ${body.kind.name.toLowerCase()}` : ''; break;
    case 'join': out.left = p ? (sings(w, p) ? `Let ${them} go` : `Gather ${them}`) : ''; break;
  }

  switch (s.right) {
    case 'give':
      if (s.thing === 'feeling') out.right = p ? (s.carry ? `Give them ${name(s.carry.what)}` : 'Tear out your own') : s.carry ? 'Look at somebody to give it' : '';
      else if (s.thing === 'memory') out.right = s.memory ? (p ? `Give it to ${them}` : 'Lay it down there') : '';
      else if (s.thing === 'legs') out.right = s.wires.some((o) => o.a === PLAYER && o.b !== p?.id) ? (p ? `Tie them to ${them}` : 'Set them free') : '';
      else out.right = ride ? (p ? `Wake up as ${them}` : 'Go home') : '';
      break;
    case 'throw': out.right = p ? (s.carry ? `Give them ${name(s.carry.what)}` : 'Tear out your own') : ''; break;
    case 'knot': out.right = p ? (s.wires.some((o) => o.a === PLAYER && o.b === p.id) ? 'Untie' : 'Tie them to you') : ''; break;
    case 'trade': out.right = p ? 'Trade minds with the nearest' : ''; break;
    case 'echo': out.right = 'Play your last five seconds'; break;
    case 'twitch': out.right = ride || p ? (ride || p!.kind.gun ? 'Fire' : 'Make them shove') : ''; break;
    case 'wish': {
      const now = sentenceNow(w, input);
      if (now) out.right = wont(now.p, now.ask.act) ? `Too ${{ fear: 'scared', anger: 'angry', grief: 'sad' }[wont(now.p, now.ask.act)!]} for that` : ACT[now.ask.act];
      break;
    }
    case 'push':
      if (s.grip && s.grip.who > 0) out.right = `Throw the ${w.people[s.grip.who - 1].kind.name.toLowerCase()}`;
      else if (w.shots.some((o) => o.held)) out.right = 'Send them back';
      else out.right = body ? `Push the ${body.kind.name.toLowerCase()} away` : '';
      break;
    case 'send': out.right = s.mirages.length > 0 ? (s.mirages.at(-1)!.shape === 'you' ? 'Send yourself there' : `Send the ${SHAPE[s.mirages.at(-1)!.shape].name.toLowerCase()} there`) : ''; break;
    case 'conduct':
      if (s.swell && s.swell.t >= TAP) out.right = s.swell.t < BREATH ? 'Let go to shout' : 'Now!';
      else if (s.choir.length === 0) out.right = 'Hold to shout';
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
