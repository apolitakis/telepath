import type { Box, DoorDef } from './types.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { cos, sin } from './math.ts';
import { Paths } from './paths.ts';
import { DT, eyeHeight, movePlayer, newPlayer, PLAIN, type Player } from './player.ts';
import { Rng } from './rng.ts';
import { Space, type Door } from './solid.ts';

/** Something that just happened, for eyes, ears and hands. */
export interface Happening {
  what: 'jump' | 'land' | 'dash' | 'climb' | 'step' | 'door' | 'locked' | 'back';
  x: number; y: number; z: number;
  /** How strongly. */
  how: number;
}

export interface Place {
  boxes: readonly Box[];
  doors: readonly DoorDef[];
  start: { x: number; y: number; z: number; yaw: number };
}

export interface World {
  readonly place: Place;
  readonly space: Space;
  readonly paths: Paths;
  readonly rng: Rng;
  readonly player: Player;
  tick: number;
  /** What happened in the last tick. */
  happened: Happening[];
}

export function createWorld(place: Place, seed: string): World {
  const space = new Space(place.boxes, place.doors);
  const { x, y, z, yaw } = place.start;
  return { place, space, paths: new Paths(space, -30, -30, 30, 23), rng: new Rng(seed, 'world'), player: newPlayer(x, y, z, yaw), tick: 0, happened: [] };
}

/** The door the player looks at within arm's reach, or null. */
export function doorAhead(w: World): Door | null {
  const p = w.player;
  const [ex, ey, ez] = [p.x, p.y + eyeHeight(p), p.z];
  const flat = cos(p.pitch);
  const [dx, dy, dz] = [-sin(p.yaw) * flat, sin(p.pitch), -cos(p.yaw) * flat];
  let best: Door | null = null;
  let least = 0.86;
  for (const door of w.space.doors) {
    const { def } = door;
    const [ox, oy, oz] = [(def.x0 + def.x1) / 2 - ex, Math.max(def.y0 + 0.9, Math.min(ey, def.y1 - 0.4)) - ey, (def.z0 + def.z1) / 2 - ez];
    const l = Math.sqrt(ox * ox + oy * oy + oz * oz);
    if (l > 2.4) continue;
    const straight = l < 0.7 ? 1 : (ox * dx + oy * dy + oz * dz) / l;
    if (straight > least) {
      least = straight;
      best = door;
    }
  }
  return best;
}

export function step(w: World, input: InputFrame): void {
  w.happened = [];
  const p = w.player;
  const tell = (what: Happening['what'], how: number, x = p.x, y = p.y, z = p.z): void => void w.happened.push({ what, how, x, y, z });

  movePlayer(w.space, p, input, PLAIN, (what, how) => tell(what, how));

  if (p.pressed & BUTTON.use) {
    const door = doorAhead(w);
    if (door) {
      const { def } = door;
      if (!door.locked || door.wide) door.wide = !door.wide;
      tell(door.locked && !door.wide ? 'locked' : 'door', door.wide ? 1 : 0, (def.x0 + def.x1) / 2, def.y0 + 1, (def.z0 + def.z1) / 2);
    }
  }
  for (const door of w.space.doors) moveDoor(w, door);

  // Out of the world somehow, so back to the start.
  if (p.y < -6) {
    const { x, y, z } = w.place.start;
    Object.assign(p, newPlayer(x, y, z, p.yaw), { held: p.held });
    tell('back', 1);
  }
  w.tick++;
}

function moveDoor(w: World, door: Door): void {
  const to = door.wide ? 1 : 0;
  if (door.swing === to) return;
  const next = Math.max(0, Math.min(1, door.swing + Math.sign(to - door.swing) * DT * 3.4));
  // It doesn't shut on anybody.
  if (!door.wide && door.swing >= 0.6 && next < 0.6) {
    const p = w.player;
    const b = door.box;
    if (p.x > b.x0 - 0.35 && p.x < b.x1 + 0.35 && p.z > b.z0 - 0.35 && p.z < b.z1 + 0.35 && p.y < b.y1 && p.y + p.h > b.y0) return;
  }
  door.swing = next;
}
