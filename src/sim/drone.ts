import { cos, length, length3, sin } from './math.ts';
import { believe, PLAYER, ruling, sideOf } from './mind.ts';
import { headOf, known, say, type Person } from './people.ts';
import { DT } from './player.ts';
import { moveBody } from './solid.ts';
import { turnTo } from './walker.ts';
import { tell, type World } from './world.ts';

/** How high it flies over what it looks at, and how wide it sees down there. */
const HIGH = 3.6;
export const CONE = 5.5;

/**
 * A drone has no mind to reach. A thread runs from it to whoever flies it, and it does what they feel: fear takes it up
 * and away, anger makes it dive, grief sets it down, calm sends it on its round with its eye shut.
 */
export function stepDrone(w: World, p: Person): void {
  const pilot = w.people[p.pilot - 1];
  if (!pilot || pilot.down) {
    // Nobody holds it up.
    p.vx *= 0.98;
    p.vz *= 0.98;
    p.vy -= 14 * DT;
    moveBody(w.space, p, DT);
    if (!p.grounded) return;
    p.down = true;
    p.health = 0;
    tell(w, 'fall', 1, p.x, p.y, p.z, p.id, 9);
    return;
  }
  const { mind } = pilot;
  const rules = ruling(mind);
  const lost = pilot.daze > 0 || pilot.ridden;
  // It never follows under a roof.
  const open = (o: { x: number; y: number; z: number }): boolean => !w.space.ray(o.x, o.y + 1, o.z, 0, 1, 0, HIGH + 1);
  const knows = sideOf(mind, PLAYER) === 'foe' ? known(mind, PLAYER, 0.3) : null;
  const b = knows && open(knows) ? knows : null;
  let [x, y, z, speed] = [p.x, p.y, p.z, 3];
  if (lost) y += sin(w.tick * 0.11) * 0.8;
  else if (rules === 'fear') [x, y, z, speed] = [p.post.x, p.post.y + 7, p.post.z, 6];
  else if (rules === 'grief') y = p.y - 2;
  else if (rules === 'anger' && !w.player.gone && open(w.player) && (b || (p.mind.sees.get(PLAYER) ?? 0) > 0)) {
    // Up, and then down on your head.
    const dives = p.wait > 60;
    p.wait = (p.wait + 1) % 110;
    [x, y, z, speed] = [w.player.x, w.player.y + (dives ? 1.3 : 4), w.player.z, dives ? 9 : 5];
    if (dives && length3(p.x - w.player.x, p.y - w.player.y - 1.3, p.z - w.player.z) < 0.9) {
      const l = Math.max(0.1, length(p.vx, p.vz));
      w.hurtPlayer(10, p.id, p.vx / l, p.vz / l, 'drone');
      tell(w, 'ram', 1, p.x, p.y, p.z, p.id, 8);
      p.wait = 0;
    }
  } else if (b && rules !== 'calm') {
    // It hangs a little off to the side, to see your face.
    const turn = p.id + w.tick * 0.004;
    [x, y, z, speed] = [b.x + cos(turn) * 2.6, b.y + HIGH, b.z + sin(turn) * 2.6, 5];
  } else {
    const stops = p.route.length > 0 ? p.route : [p.post];
    const to = stops[p.leg % stops.length];
    [x, y, z] = [to.x, to.y, to.z];
    speed = 2.2;
    if (length(x - p.x, z - p.z) < 0.7 && ++p.wait > 90) {
      p.wait = 0;
      p.leg++;
    }
  }
  const [dx, dy, dz] = [x - p.x, y - p.y, z - p.z];
  const l = Math.max(0.001, length3(dx, dy, dz));
  const v = Math.min(speed, l * 2.2);
  p.vx += ((dx / l) * v - p.vx) * 0.07;
  p.vy += ((dy / l) * v - p.vy) * 0.07;
  p.vz += ((dz / l) * v - p.vz) * 0.07;
  p.grounded = false;
  moveBody(w.space, p, DT);
  const look = b && rules !== 'calm' ? b : length(p.vx, p.vz) > 0.4 ? { x: p.x + p.vx, z: p.z + p.vz } : null;
  if (look) {
    p.yaw += (turnTo(look.x - p.x, look.z - p.z, p.yaw) - p.yaw) * 0.08;
  }
  if ((w.tick + p.id) % 3 === 0) watch(w, p, pilot, lost || rules === 'calm' || rules === 'grief' || rules === 'fear');
}

/** Sees a round piece of street below it, and tells whoever flies it. */
function watch(w: World, p: Person, pilot: Person, shut: boolean): void {
  const { player } = w;
  const far = length(player.x - p.x, player.z - p.z);
  const below = p.y - player.y;
  const sees = !shut && !player.gone && pilot.blind === 0 && below > 0.5 && below < 8 && far < CONE && w.space.clear(p.x, p.y, p.z, player.x, player.y + 1, player.z);
  const before = p.mind.sees.get(PLAYER) ?? 0;
  const now = Math.max(0, Math.min(1, before + (sees ? 1.7 * (1.3 - far / CONE) : -0.8) * 3 * DT));
  p.mind.sees.set(PLAYER, now);
  if (now < 1 || !sees || sideOf(pilot.mind, PLAYER) !== 'foe') return;
  if (!known(pilot.mind, PLAYER, 0.6)) {
    say(w, pilot, 'there');
    if (pilot.mind.trained && w.tick - pilot.called > 600) pilot.call = 42;
    tell(w, 'aim', 0.6, p.x, headOf(p), p.z, p.id);
  }
  believe(pilot.mind, PLAYER, player.x, player.y, player.z, 1, w.tick, false, Math.min(1, player.low));
}
