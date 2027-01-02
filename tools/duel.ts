/**
 * Plays the fight with Mako without a picture, in three ways, and says how it went. It looks for what is broken, such as somebody stuck or a fight
 * that never ends, and not for what is fun.
 *
 *   node tools/duel.ts [fights]
 */
import { DUEL, MAKO } from '../src/content/duel.ts';
import { lotBoxes, LOTS } from '../src/content/mile/lots.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { challenge, meetRival, openTo, RIVAL_BURST } from '../src/sim/rival.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Happening, type World } from '../src/sim/world.ts';

const ROOF = lotBoxes(LOTS.find((l) => l.id === 'halo')!).filter((b) => b.y1 > 150);
/** Does nothing, hits without looking, and watches Mako's hands. */
export type Player = 'stands' | 'bashes' | 'reads' | 'shoots';

export interface Fight { won: boolean; seconds: number; worlds: number[]; health: number; log: Map<string, number>; landed: Record<string, number>; off: number; w: World }
export function fight(as: Player, seed: string, strength: 'found' | 'plain', most = 420): Fight {
  const w = createWorld({ boxes: ROOF, doors: [], start: DUEL.comes, strength }, seed);
  w.powers.basic = true;
  [w.powers.left, w.powers.right] = ['hold', 'push'];
  const r = meetRival(w, DUEL, MAKO), log = new Map<string, number>(), worlds: number[] = [];
  challenge(w);
  let off = 0, lost = 100, side = 1;
  const hears = (e: Happening): void => void log.set(e.what, (log.get(e.what) ?? 0) + 1);
  for (; w.tick < most * 60; ) {
    const p = w.people[r.who - 1], me = w.player, [ex, ey, ez] = eyesOf(w);
    const at = p.limp ? { x: p.x, y: p.y + 0.3, z: p.z } : { x: p.x, y: p.y + 1.2, z: p.z };
    const l = Math.hypot(at.x - ex, at.y - ey, at.z - ez);
    const input: InputFrame = { ...STILL, yaw: turnTo(at.x - ex, at.z - ez, me.yaw), pitch: Math.atan2(at.y - ey, Math.hypot(at.x - ex, at.z - ez)), help: 0.06 };
    const press = (b: number, every: number): void => void (input.buttons |= w.tick % every < 2 ? b : 0);
    if (as === 'bashes' || as === 'shoots' || (as === 'reads' && (openTo(r) || p.limp))) {
      input.moveY = l > 2 ? 127 : 0;
      input.buttons |= BUTTON.sprint;
      if (l < 5) press(BUTTON.right, 34);
      else press(BUTTON.spike, 20);
    } else if (as === 'reads') {
      const danger = r.does === 'winds' ? r.lasts - r.at < 22 : r.does === 'acts';
      if (r.does === 'winds' && r.at === 1) side = w.tick % 2 ? 1 : -1;
      input.moveX = danger ? 127 * side : 40 * side;
      if (danger) input.buttons |= BUTTON.sprint;
      if (danger && r.move === 'slam' && r.does === 'acts') input.buttons |= BUTTON.jump;
      // Breaks it off where there is time.
      if (r.does === 'winds' && r.at > 12 && r.at < 24 && l < 8 && r.move !== 'slam') press(BUTTON.spike, 4);
      if (danger && r.move === 'burst' && l < RIVAL_BURST) input.moveY = -127;
    }
    step(w, input);
    w.happened.forEach(hears);
    lost = Math.min(lost, me.health);
    if (w.happened.some((e) => e.what === 'slip')) worlds.push(Math.round(w.tick / 60));
    if (!p.limp && Math.hypot(p.x - DUEL.x, p.z - DUEL.z) > 48) off++;
    if (me.gone || r.state === 'beaten' || r.state === 'gone') break;
  }
  return { won: r.state === 'beaten', seconds: w.tick / 60, worlds, health: lost, log, landed: r.landed, off, w };
}

if (process.argv[1]?.endsWith('duel.ts')) {
  const many = Number(process.argv[2] ?? 6);
  for (const strength of ['found', 'plain'] as const) for (const as of ['stands', 'bashes', 'reads'] as const) {
    const all = Array.from({ length: many }, (_, i) => fight(as, `duel ${i}`, strength));
    const won = all.filter((f) => f.won), mean = (of: (f: Fight) => number, list = all): string => (list.reduce((s, f) => s + of(f), 0) / Math.max(1, list.length)).toFixed(1);
    console.log(`${strength.padEnd(6)} ${as.padEnd(7)} won ${won.length}/${many}  ${mean((f) => f.seconds)} s  worlds ${mean((f) => f.worlds.length)}  hits ${JSON.stringify(Object.fromEntries(Object.keys(all[0].landed).map((k) => [k, mean((f) => f.landed[k])])))}`);
    console.log('       ', ['winds', 'strikes', 'broken', 'parry', 'clash', 'spentout', 'caught', 'kick', 'bloom'].map((k) => `${k} ${mean((f) => f.log.get(k) ?? 0)}`).join('  '), ' off', mean((f) => f.off), all.filter((f) => f.seconds > 419).length ? 'TOO LONG' : '');
  }
}
