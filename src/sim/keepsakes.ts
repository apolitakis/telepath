/**
 * Keepsakes: what somebody couldn't sell, hidden in the city inside an object. Each makes the powers stronger for good,
 * see growth.ts. There are four kinds. Most of them you touch. The rare ones count for more and have to be caught, each in
 * its own way, and every one of those has a second way:
 *
 *   focus   a music box. It only plays, in a place that is hard to find
 *   force   a boxing glove sealed in glass. Anything hard enough breaks it: a strike, a burst, a landing, a flight right into it
 *   reach   a kite. It flies away around the block. Chase it, lunge at it, or catch it with a burst or the stream
 *   tempo   a pocket watch. It hops off before you get there, unless time crawls
 *
 * The fifth, a lantern, hangs in a landmark and teaches an extra. Where they all are is in src/content/keepsakes.ts.
 */
import { meaning, STATS, tally, type Move, type Stat } from './growth.ts';
import type { InputFrame } from './input.ts';
import { cos, length3, sin } from './math.ts';
import { PLAYER } from './mind.ts';
import { wellOf } from './orb.ts';
import { DT } from './player.ts';
import { onWay, racing, type Point } from './race.ts';
import { eyesOf, tell, type Ride, type World } from './world.ts';

export interface Keepsake {
  /** Says what it is, see `meaning`, and never changes, since that is what gets saved. */
  id: string;
  /** Its middle. */
  x: number; y: number; z: number;
  /** A kite's round, beginning where it waits. */
  way?: readonly Point[];
  /** Where else a watch hops, one after the other, and then back to the first. */
  spots?: readonly Point[];
  /** On the roof of a train, which takes it along. */
  on?: Ride;
}
export type KeepsakeKind = Stat | 'extra';
export function kindOf(id: string): KeepsakeKind {
  const what = meaning(id);
  return what && 'stat' in what ? what.stat : 'extra';
}
export function isRare(id: string): boolean {
  const what = meaning(id);
  return what !== null && 'stat' in what && what.rare;
}

/** One that has noticed you. */
export interface Near {
  keepsake: Keepsake;
  /** Waiting, flying off or hopping, and on its way into your hands. */
  phase: 'rest' | 'away' | 'drawn';
  t: number;
  x: number; y: number; z: number;
  /** How far along its way a kite is, and for how many ticks the stream has had it. */
  along: number;
  held: number;
  /** Which of its places a watch is at, and where it came from. */
  spot: number;
  from: Point;
  /** How often its glass was hit. */
  cracks: number;
}
export interface Meeting {
  near: Near[];
  /** The one you got last, when, and what you can do since then. */
  last: { id: string; tick: number; moves: Move[] } | null;
}
export const newMeeting = (): Meeting => ({ near: [], last: null });

/** From how far off one of them is looked after at all, and how near a hand has to be. */
const NOTICE = 70;
const TOUCH = 1.9;
/** Once that is learned, a plain one comes by itself from this far. */
const PULL = 13;
/** A kite takes off when you come this close, flies this share of your own best speed, and gives up after so long, in ticks. */
const SCARE = 20;
const FLEES = 0.6;
const TIRES = 60 * 14;
/** A watch hops when you come this close, in so many ticks. */
const SHY = 3.4;
export const HOP = 13;
/** From the catch to your hands, in ticks. */
export const DRAW = 26;
/** How often somebody has to shoot at glass. */
const SHOTS = 3;
/** Fast enough to go through glass, in meters a second. */
const CRASH = 13;

/** Where one is right now, when nobody has come near it. */
export function restsAt(w: World, k: Keepsake): Point {
  if (!k.on || !w.place.rides) return k;
  const { x, z } = w.place.rides(k.on, w.sky + w.tick * DT);
  return { x, y: k.y, z };
}
/** The city changes while it's being built. Where something stands now, a keepsake lies beside it or on top of it. */
function settled(w: World, k: Keepsake, { x, y, z }: Point): Point {
  const free = (px: number, py: number, pz: number): boolean => w.space.fits(px, py - 0.88, pz, 0.35, 1.5);
  if (k.on || free(x, y, z)) return { x, y, z };
  for (const far of [0, 1.5, 3, 5, 8]) for (let i = 0; i < (far ? 8 : 1); i++) {
    const [px, pz] = [x + cos(i * 0.785) * far, z + sin(i * 0.785) * far];
    for (const up of [0, 3, 8, 20]) {
      const floor = w.space.floor(px, y + up, pz, 0.35) + 1;
      if (floor > y - 6 && free(px, floor, pz)) return { x: px, y: floor, z: pz };
    }
  }
  return { x, y, z };
}
/** All that are still out there. None where powers don't grow. */
export const hidden = (w: World): readonly Keepsake[] => (w.growth.strength === 'found' ? w.place.keepsakes ?? [] : []);

const ahead = (input: InputFrame): [number, number, number] => {
  const flat = cos(input.pitch);
  return [-sin(input.yaw) * flat, sin(input.pitch), -cos(input.yaw) * flat];
};
/** Whether a hand that points there, so far and so wide, finds it. */
function reaches(w: World, input: InputFrame, n: Point, far: number, wide: number): boolean {
  const [ex, ey, ez] = eyesOf(w), [dx, dy, dz] = ahead(input);
  const [x, y, z] = [n.x - ex, n.y - ey, n.z - ez], l = Math.max(0.1, length3(x, y, z));
  return l < far && (l < 1.5 || (x * dx + y * dy + z * dz) / l > wide) && w.space.clear(ex, ey, ez, n.x, n.y, n.z);
}

/** What a strike can lunge at besides people: glass, and a kite. */
export function glassAhead(w: World, input: InputFrame, far: number): Point | null {
  return w.meeting.near.find((n) => n.phase !== 'drawn' && isRare(n.keepsake.id) && ['force', 'reach'].includes(kindOf(n.keepsake.id)) && reaches(w, input, n, far, 0.97)) ?? null;
}

export function meetKeepsakes(w: World, input: InputFrame): void {
  const { meeting: m, growth: g, player: me } = w;
  if (racing(w) || w.powers.ride || me.gone) return;
  for (const k of hidden(w)) {
    if (Math.abs(k.x - me.x) > NOTICE && !k.on) continue;
    if (g.found.has(k.id) || m.near.some((n) => n.keepsake === k)) continue;
    const spot = restsAt(w, k);
    if (length3(spot.x - me.x, spot.y - me.y, spot.z - me.z) > NOTICE) continue;
    const at = settled(w, k, spot);
    m.near.push({ keepsake: k, phase: 'rest', t: 0, x: at.x, y: at.y, z: at.z, along: 0, held: 0, spot: 0, from: at, cracks: 0 });
  }
  for (const n of m.near.slice()) {
    n.t++;
    const away = length3(n.x - me.x, n.y - me.y - 0.95, n.z - me.z);
    if (n.phase === 'drawn') {
      // Faster and faster, until it's in your hands.
      const k = Math.min(1, n.t / DRAW), soft = k * k;
      Object.assign(n, { x: n.from.x + (me.x - n.from.x) * soft, y: n.from.y + (me.y + 1.1 - n.from.y) * soft + sin(k * Math.PI) * 0.5, z: n.from.z + (me.z - n.from.z) * soft });
      if (k === 1) have(w, n);
      continue;
    }
    if (away > NOTICE * 1.8 || g.found.has(n.keepsake.id)) {
      m.near.splice(m.near.indexOf(n), 1);
      continue;
    }
    const kind = kindOf(n.keepsake.id);
    if (n.phase === 'rest' && n.keepsake.on) Object.assign(n, restsAt(w, n.keepsake));
    const bloom = w.happened.some((e) => e.what === 'bloom');
    const caught = !isRare(n.keepsake.id) ? away < TOUCH || (away < PULL && g.moves.has('pull') && w.space.clear(me.x, me.y + 1.5, me.z, n.x, n.y, n.z)) : kind === 'force' ? smashed(w, input, n, away, bloom) : kind === 'reach' ? flies(w, input, n, away, bloom) : kind === 'tempo' ? hops(w, n, away) : away < TOUCH;
    if (!caught) continue;
    Object.assign(n, { phase: 'drawn', t: 0, from: { x: n.x, y: n.y, z: n.z } });
    tell(w, 'drawn', 1, n.x, n.y, n.z, PLAYER);
    w.happened[w.happened.length - 1].of = kindOf(n.keepsake.id);
  }
}

function smashed(w: World, input: InputFrame, n: Near, away: number, bloom: boolean): boolean {
  const { player: me } = w;
  const fast = length3(me.vx, me.vy, me.vz);
  const hits = (away < 2.1 && (me.dash > 2 || fast > CRASH)) || (bloom && reaches(w, input, n, w.growth.now.burst, 0.9))
    || w.happened.some((e) => ['slam', 'crater', 'nova', 'meteorite'].includes(e.what) && length3(e.x - n.x, e.y - n.y, e.z - n.z) < 4.5);
  if (!hits && w.happened.some((e) => e.what === 'fire') && reaches(w, input, n, 60, 0.9985)) {
    n.cracks++;
    if (n.cracks < SHOTS) tell(w, 'ping', 1, n.x, n.y, n.z, -1);
  }
  if (!hits && n.cracks < SHOTS) return false;
  tell(w, 'shard', 1, n.x, n.y, n.z, PLAYER, 12);
  // You stop where the glass was.
  if (away < 2.1 && me.dash > 2) Object.assign(me, { dash: 0, dashY: 0, vx: me.vx * 0.2, vz: me.vz * 0.2, vy: 2.5, grounded: false, airDash: true });
  return true;
}

const at = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };
function flies(w: World, input: InputFrame, n: Near, away: number, bloom: boolean): boolean {
  const { way } = n.keepsake, { now } = w.growth;
  n.held = (w.powers.flow?.t ?? 0) > 0 && reaches(w, input, n, now.pour, 0.94) ? n.held + 1 : Math.max(0, n.held - 1);
  // A black hole that passes close has it.
  if (w.powers.orb.out.some((h) => length3(h.x - n.x, h.y - n.y, h.z - n.z) < wellOf(w, h) * 0.7)) return true;
  if (away < 2.4 || n.held > 24 || (bloom && reaches(w, input, n, now.burst, 0.9))) return true;
  if (!way) return false;
  if (n.phase === 'rest') {
    if (away > SCARE) return false;
    Object.assign(n, { phase: 'away', t: 0, along: 0 });
    tell(w, 'kite', 1, n.x, n.y, n.z, PLAYER);
  }
  // Lost from sight for long enough it goes back to where it was.
  if (away > NOTICE * 1.5) {
    Object.assign(n, { phase: 'rest', t: 0, along: 0, x: n.keepsake.x, y: n.keepsake.y, z: n.keepsake.z });
    return false;
  }
  // It is quick at first and gets tired. In the stream it hardly gets on.
  const speed = now.fast * FLEES * Math.min(1, 0.3 + n.t / 40) * Math.max(0.4, 1 - Math.max(0, n.t - TIRES / 2) / TIRES) * (n.held > 0 ? 0.5 : 1);
  n.along += speed * DT;
  onWay(way, n.along, at);
  const soft = Math.min(1, n.t / 30);
  n.x += (at.x - n.x) * (0.1 + 0.9 * soft);
  n.y += (at.y + sin(n.t * 0.045) * 1.1 - n.y) * (0.1 + 0.9 * soft);
  n.z += (at.z - n.z) * (0.1 + 0.9 * soft);
  return false;
}

function hops(w: World, n: Near, away: number): boolean {
  const all = [n.keepsake, ...(n.keepsake.spots ?? [])];
  if (n.phase === 'away') {
    const k = Math.min(1, n.t / HOP), to = all[n.spot];
    Object.assign(n, { x: n.from.x + (to.x - n.from.x) * k, y: n.from.y + (to.y - n.from.y) * k + sin(k * Math.PI) * 1.2, z: n.from.z + (to.z - n.from.z) * k });
    if (k === 1) n.phase = 'rest';
    return w.powers.slow > 0.5 && away < TOUCH;
  }
  if (w.powers.slow > 0.5 || all.length === 1) return away < TOUCH;
  if (away > SHY) return false;
  // The next place that isn't right beside you, in the order they come.
  const { player: me } = w;
  let to = n.spot;
  for (let i = 1; i < all.length; i++) {
    to = (n.spot + i) % all.length;
    if (length3(all[to].x - me.x, all[to].y - me.y - 0.95, all[to].z - me.z) > SHY + 0.6) break;
  }
  Object.assign(n, { phase: 'away', t: 0, spot: to, from: { x: n.x, y: n.y, z: n.z } });
  tell(w, 'hop', 1, n.x, n.y, n.z, PLAYER);
  return false;
}

/** It's yours. */
function have(w: World, n: Near): void {
  const { meeting: m, growth: g, player: me } = w;
  const before = { ...g.level }, knew = g.moves;
  g.found.add(n.keepsake.id);
  tally(g);
  m.near.splice(m.near.indexOf(n), 1);
  const moves = [...g.moves].filter((o) => !knew.has(o));
  m.last = { id: n.keepsake.id, tick: w.tick, moves };
  // And it gives you some breath back.
  me.lift = Math.min(1, me.lift + (isRare(n.keepsake.id) || moves.length > 0 ? 1 : 0.2));
  tell(w, 'keepsake', kindOf(n.keepsake.id) === 'extra' ? 2 : moves.length > 0 ? 3 : STATS.some((s) => g.level[s] > before[s]) ? 1 : 0, n.keepsake.on ? me.x : n.keepsake.x, n.keepsake.on ? me.y + 1 : n.keepsake.y, n.keepsake.on ? me.z : n.keepsake.z, PLAYER);
  w.happened[w.happened.length - 1].of = kindOf(n.keepsake.id);
}

/** What the small map shows: whatever is hidden within so many meters, and where it is right now. */
export function keepsakesNear(w: World, far: number): { kind: KeepsakeKind; id: string; rare: boolean; x: number; y: number; z: number }[] {
  const { player: me, growth: g, meeting: m } = w;
  return hidden(w).flatMap((k) => {
    if (g.found.has(k.id) || (!k.on && Math.abs(k.x - me.x) > far + 60)) return [];
    const n = m.near.find((o) => o.keepsake === k) ?? restsAt(w, k);
    return length3(n.x - me.x, 0, n.z - me.z) < far ? [{ kind: kindOf(k.id), id: k.id, rare: isRare(k.id), x: n.x, y: n.y, z: n.z }] : [];
  });
}
