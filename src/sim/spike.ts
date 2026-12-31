import { BUTTON, type InputFrame } from './input.ts';
import { cos, length, sin } from './math.ts';
import { believe, PLAYER, sideOf } from './mind.ts';
import { blame, focused, headOf, hit, known, type Person } from './people.ts';
import { carried, ring } from './powers.ts';
import { eyesOf, tell, type World } from './world.ts';

/** The free attack: a jab at a mind that hurts a little and shatters what it was concentrating on. */
export interface Spike {
  /** Ticks since the last cast. */
  t: number;
  /** Who it is on its way to, or -1. */
  to: number;
  /** Where it goes. */
  x: number; y: number; z: number;
  /** How many in a row found the same mind. The third one goes deeper. */
  row: number;
  last: number;
  want: number;
  /** Ticks the hand stays in the wound. */
  hold: number;
}

/** The hand moves on the first tick. The jab arrives on this one. */
export const LANDS = 3;
const AGAIN = 17;
/** The third jab takes longer to pull out. */
const AFTER_THIRD = 30;
const FAR = 30;
const HURT = 17;
const DEEP = 34;

export function newSpike(): Spike {
  return { t: 999, to: -1, x: 0, y: 0, z: 0, row: 0, last: -1, want: 0, hold: 0 };
}

/** The mind nearest to where the eyes point, if it is close enough to that line. */
export function mindAhead(w: World, input: InputFrame, far = FAR, test: (p: Person) => boolean = () => true): Person | null {
  const [ex, ey, ez] = eyesOf(w);
  const flat = cos(input.pitch);
  const [dx, dy, dz] = [-sin(input.yaw) * flat, sin(input.pitch), -cos(input.yaw) * flat];
  let best: Person | null = null;
  let least = Infinity;
  for (const p of w.people) {
    if (p.down || p.ridden || !test(p)) continue;
    const head = headOf(p);
    // Anywhere from the head to the hips counts, and the head is what it finds.
    for (const y of [head, head - 0.35, head - 0.7]) {
      const [ox, oy, oz] = [p.x - ex, y - ey, p.z - ez];
      const l = Math.sqrt(ox * ox + oy * oy + oz * oz);
      if (l > far) continue;
      const along = ox * dx + oy * dy + oz * dz;
      if (along <= 0) continue;
      const off = Math.sqrt(Math.max(0, l * l - along * along));
      // A body's width, and then what the help adds.
      const angle = Math.max(0, off - 0.3) / l;
      if (angle > (input.help ?? 0.05) || angle + l * 0.0005 >= least) continue;
      if (!w.space.clear(ex, ey, ez, p.x, head, p.z) && !w.space.clear(ex, ey, ez, p.x, y, p.z)) continue;
      least = angle + l * 0.0005;
      best = p;
    }
  }
  return best;
}

export function stepSpike(w: World, input: InputFrame): void {
  const s = w.spike;
  s.t++;
  if (s.want > 0) s.want--;
  if (w.player.pressed & BUTTON.spike) s.want = 9;
  const held = (w.player.held & BUTTON.spike) !== 0;
  if ((s.want > 0 || held) && s.t >= (s.row >= 3 ? AFTER_THIRD : AGAIN)) cast(w, input);
  if (s.t === LANDS) land(w);
}

function cast(w: World, input: InputFrame): void {
  const s = w.spike;
  const [ex, ey, ez] = eyesOf(w);
  const target = mindAhead(w, { ...input, help: (input.help ?? 0.05) * (carried(w)?.help ?? 1) });
  if (s.t > 55 || s.row >= 3 || (target?.id ?? -1) !== s.last) s.row = 0;
  s.t = s.want = 0;
  s.to = target?.id ?? -1;
  if (target) {
    s.x = target.x;
    s.y = headOf(target);
    s.z = target.z;
  } else {
    const flat = cos(input.pitch);
    const d = [-sin(input.yaw) * flat, sin(input.pitch), -cos(input.yaw) * flat] as const;
    const far = w.space.ray(ex, ey, ez, ...d, FAR)?.t ?? FAR;
    [s.x, s.y, s.z] = [ex + d[0] * far, ey + d[1] * far, ez + d[2] * far];
  }
  s.last = s.to;
  tell(w, 'cast', 1, ex, ey, ez, PLAYER);
  ring(w, 17);
}

function land(w: World): void {
  const s = w.spike;
  const p = w.people[s.to - 1];
  if (!p || p.down) {
    s.row = 0;
    tell(w, 'miss', 1, s.x, s.y, s.z, PLAYER);
    return;
  }
  if (p.shut) {
    s.row = 0;
    tell(w, 'refuse', 1, p.x, headOf(p), p.z, p.id);
    return;
  }
  s.row++;
  const focus = focused(p);
  const deep = focus || s.row === 3;
  if (deep) s.row = 3;
  [s.x, s.y, s.z] = [p.x, headOf(p), p.z];
  // Behind somebody else's eyes, it comes from them.
  const host = w.powers.ride ? w.people[w.powers.ride.who - 1] : null;
  const from = host ?? w.player;
  const [dx, dz] = [p.x - from.x, p.z - from.z];
  const l = Math.max(0.1, length(dx, dz));
  hit(w, p, { hurt: (deep ? DEEP : HURT) * (carried(w)?.spike ?? 1), daze: deep ? 62 : 21, dx: dx / l, dz: dz / l, by: host?.id ?? PLAYER });
  tell(w, deep ? 'crack' : 'jab', focus ? 1.3 : 1, s.x, s.y, s.z, p.id);
  const step = w.powers.trail.at(-1);
  if (step && !host) step.spike = p.id;
  if (p.down) return;
  if (host) return blame(w, p, host.id);
  if ((p.mind.sees.get(PLAYER) ?? 0) >= 1 && sideOf(p.mind, PLAYER) === 'foe') return;
  // It feels which way the needle came from, not who held it.
  p.mind.sides.set(PLAYER, 'foe');
  const vague = 1.5 + l * 0.15;
  if (!known(p.mind, PLAYER, 0.6)) believe(p.mind, PLAYER, w.player.x + w.dice.range(-vague, vague), w.player.y, w.player.z + w.dice.range(-vague, vague), 0.55, w.tick);
}
