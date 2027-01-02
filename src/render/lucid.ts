import { Color, Group, Mesh, Vector3, type PerspectiveCamera } from 'three';
import { TAP } from '../sim/lucid.ts';
import { PLAYER } from '../sim/mind.ts';
import type { World, Happening } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { POSES, type Hands } from './hands.ts';
import { drop, INKS } from './ink.ts';
import type { Crowd } from './people.ts';
import type { Move, Works } from './powers.ts';
import { clouds } from './smoke.ts';
import { type Manner, mannerOf, teach } from './sparks.ts';
import { thing } from './things.ts';

/** The green of an old screen. What you break comes off in grains that fall straight down, as if each had a place to be. */
export const WOKE = new Color(0x35ff8a);
/** Hot metal. */
const LEAD = new Color(0xffb066);
/** What a street gives off when somebody lands on it. */
export const GRIT = new Color(0xb9a890);
teach(WOKE, { life: [0.5, 1.4], size: 0.006, speed: 2, drag: 4.5, fall: 2.4, stray: 0, flicker: 0.9, hot: 0.2, glow: 2.2 });
const [LEAPT, GOLD, GREEN, CYAN, PINK] = [INKS.leap.main, INKS.strike.main, INKS.slow.main, INKS.stop.main, INKS.lift.main];
for (const ink of [LEAPT, GOLD, CYAN, PINK]) teach(ink, { life: [0.5, 1.4], size: 0.008, speed: 2, drag: 4.5, fall: 2.4, stray: 0.1, flicker: 0.3, hot: 0, glow: 1, neon: true });
/** What goes up with you when you leap, and what turns around you as time slows down. */
const GEYSER: Manner = { life: [0.5, 1.5], size: 0.011, speed: 1, drag: 2, fall: 5, stray: 0.1, flicker: 0.12, hot: 0, glow: 1, neon: true };
const SWIRL: Manner = { ...GEYSER, drag: 2.2, fall: 0 };
teach(LEAD, { life: [0.2, 0.7], size: 0.007, speed: 4, drag: 2, fall: 9, stray: 0.01, flicker: 0.3, hot: 0.9, glow: 2.8 });
teach(GRIT, { life: [0.4, 1.1], size: 0.01, speed: 4, drag: 2.4, fall: 8, stray: 0.02, flicker: 0, hot: 0, glow: 0.35 });

/** A place where the air bends the picture: a lens that ripples, or a ring that runs outward. */
export interface Warp {
  at: Vector3;
  /** Meters. */
  wide: number;
  much: number;
  ring: boolean;
}
/** Filled anew for every moment, like the smoke. */
export const warps: Warp[] = [];

const [a, b] = [new Vector3(), new Vector3()];
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

interface Shock { at: Vector3; way: Vector3 | null; far: number; age: number; life: number; much: number }
interface Puff { at: Vector3; wide: number; high: number; much: number; age: number; life: number; seed: number; ring: boolean }

/** What Lucid looks like: nothing but what it does to air, dust, metal and bodies. */
export class Lucid {
  private readonly works: Works;
  private readonly shocks: Shock[] = [];
  private readonly puffs: Puff[] = [];
  /** Rings that bullets leave standing in slow air. */
  private readonly wakes: { at: Vector3; way: Vector3; age: number }[] = [];
  private readonly last = new Map<object, Vector3>();
  /** A gun on its way out of somebody's hands, into yours or past you. */
  readonly loot = new Group();
  private snatched: { from: Vector3; side: 'left' | 'right'; age: number; kept: boolean } | null = null;

  constructor(works: Works) {
    this.works = works;
  }

  reset(): void {
    this.shocks.length = this.puffs.length = this.wakes.length = 0;
    this.last.clear();
    this.snatched = null;
    this.loot.visible = false;
  }

  /** What a hand does as long as it holds something. */
  pose(w: World, side: 'left' | 'right'): Move | null {
    const { grip } = w.powers;
    if (grip?.hand === side) return { pose: grip.who > 0 ? POSES.hold : POSES.halt, stiff: 320, damp: 0.72, left: 0 };
    const { wall, yaw, drop } = w.player;
    if (drop) return { pose: POSES.chop, stiff: 260, damp: 0.7, left: 0 };
    // The hand on the wall's side keeps the distance.
    if (wall && (wall.nx * Math.cos(yaw) - wall.nz * Math.sin(yaw) > 0 ? 'left' : 'right') === side) return { pose: POSES.along, stiff: 200, damp: 0.75, left: 0 };
    return null;
  }

  private dust(at: Vector3, wide: number, high: number, much: number, life: number, ring = false): void {
    this.puffs.push({ at: at.clone(), wide, high, much, age: 0, life, seed: Math.random() * 20, ring });
  }

  shock(at: Vector3, far: number, much: number, life: number, way: Vector3 | null = null): void {
    this.shocks.push({ at: at.clone(), way, far, age: 0, life, much });
  }

  happen(w: World, e: Happening, hands: Hands, crowd: Crowd, casts: Casts): void {
    const { works, works: { sparks } } = this;
    const at = new Vector3(e.x, e.y, e.z);
    const me = w.player;
    const side = e.hand ?? 'right';
    const both = [hands.left, hands.right];
    const ring = (from: Vector3, color: Color, n: number, speed: number, life: number, floor: number): void => {
      sparks.ring(from, n * 7, color, mannerOf(color), floor, speed * 1.2);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        casts.bit(from, b.set(Math.cos(t) * speed, 0.2, Math.sin(t) * speed), 0.1, 0.01, color, 1.6, life, 3);
      }
    };
    switch (e.what) {
      case 'leap':
        for (const h of both) h.push(0, -1.5, 1.2, -2);
        a.copy(at).setY(at.y - 0.6);
        this.shock(a, 2.4, 0.5, 0.4);
        this.dust(a, 1.7, 1.5, 0.16, 1.4);
        sparks.ring(a.clone(), 260, GRIT, mannerOf(GRIT), a.y - 0.05, 4);
        sparks.ring(a.clone(), 160, INKS.leap, mannerOf(LEAPT), a.y - 0.05, 2.6);
        // It goes up around you as water does around a stone.
        for (let n = 100 * sparks.ink.much; n > 0; n--) {
          const t = Math.random() * 6.283, r = chance(1.8, 5);
          sparks.ink.strand(new Vector3(at.x + Math.cos(t) * r, me.y + 0.05, at.z + Math.sin(t) * r), new Vector3(Math.cos(t) * 1.5 + me.vx, chance(9, 24), Math.sin(t) * 1.5 + me.vz), INKS.leap, { life: 0.8, drag: 1.8, fall: 3, tail: 0.35, size: 1.1 });
        }
        for (let n = 900 * sparks.much; n > 0; n--) {
          const t = Math.random() * 6.283, r = chance(0.9, 5);
          sparks.add(a.set(at.x + Math.cos(t) * r, me.y + chance(0, 0.4), at.z + Math.sin(t) * r), b.set(Math.cos(t) * 1.5 + me.vx, chance(4, 30), Math.sin(t) * 1.5 + me.vz), chance(0.5, 1.5), drop(INKS.leap), GEYSER, me.y, undefined, 0, 0.6 + Math.random() ** 2);
        }
        break;
      case 'kickoff':
        for (const h of both) h.push(0, -1, 1, -1.5);
        this.shock(at.clone().setY(at.y + 0.4), 1.6, 0.4, 0.3);
        sparks.burst(a.set(at.x - me.vx * 0.05, at.y + 0.3, at.z - me.vz * 0.05), 200, GRIT, mannerOf(GRIT), at.y - 4, { round: 0.2 });
        break;
      case 'plunge':
        for (const h of both) h.push(0, 1.6, 0.4, 2);
        this.shock(at.clone().setY(at.y + 1), 1.8, 0.4, 0.3);
        break;
      case 'slam': {
        const hard = Math.min(1.6, e.how / 16);
        for (const h of both) h.push(0, -2.6, -1, -3);
        casts.flash = 0.08 * hard;
        casts.shake = 1.4 * hard;
        a.copy(at).setY(at.y + 0.08);
        this.shock(a, 5 + hard * 3, 1.2, 0.55);
        // It runs outward, so that you still see whom it threw.
        for (const k of [0, 1, 2]) this.dust(a, 3 + k * 1.5 + hard, 1.5 - k * 0.25, 0.2 * hard, 1.1 + k * 0.35, true);
        ring(a.clone(), GRIT, 40, 11 * hard, 0.5, at.y);
        ring(a.clone(), LEAPT, 34, 8 * hard, 0.45, at.y);
        sparks.burst(a.clone(), 700, GRIT, mannerOf(GRIT), at.y, { speed: 1.5, round: 0.4, way: b.set(0, 0.9, 0).clone() });
        casts.light(a.clone().setY(at.y + 0.8), LEAPT, 1, 7, 0.3);
        break;
      }
      case 'crawl':
        // Time stops in a ring that turns around you, slower and slower.
        for (let n = 70 * sparks.ink.much; n > 0; n--) {
          const t = Math.random() * 6.283, r = chance(1.5, 4.5), fast = chance(4, 14);
          a.set(me.x + Math.cos(t) * r, me.y + chance(0.6, 3.2), me.z + Math.sin(t) * r);
          sparks.ink.strand(a, b.set(-Math.sin(t) * fast + Math.cos(t) * 2.4, 0, Math.cos(t) * fast + Math.sin(t) * 2.4), INKS.slow, { life: 1.2, drag: 2.4, tail: 0.25 });
        }
        for (let n = 1500 * sparks.much; n > 0; n--) {
          const t = Math.random() * 6.283, r = chance(1, 4.5), fast = chance(3, 16);
          sparks.add(a.set(me.x + Math.cos(t) * r, me.y + chance(0.5, 3.2), me.z + Math.sin(t) * r), b.set(-Math.sin(t) * fast, 0, Math.cos(t) * fast), chance(0.6, 1.9), drop(INKS.slow), SWIRL, me.y, undefined, 0, 0.6 + Math.random() ** 2);
        }
        this.shock(at, 9, 0.55, 0.14);
        casts.flash = 0.05;
        for (const h of both) h.flick(3);
        break;
      case 'resume':
        this.shock(at, 7, 0.4, 0.3);
        break;
      case 'palm':
        hands[side].push(0, 0.6, -6, 0);
        this.shock(at, 3, 0.25, 0.3);
        break;
      case 'grip': {
        works.move(side, [POSES.grab, 0.1, 1500, 0.8]);
        hands[side].push(0, 0.5, -5);
        const p = w.people[e.who - 1];
        this.shock(at.clone().setY(p.y + 1), 1.6, 0.7, 0.35);
        // What lay around their feet comes up with them.
        a.set(p.x, p.y + 0.05, p.z);
        this.dust(a, 1.2, 1.2, 0.14, 1.6);
        for (let i = 0; i < 260 * sparks.much; i++) {
          const t = Math.random() * 6.283;
          const r = chance(0.2, 0.9);
          sparks.add(a.set(p.x + Math.cos(t) * r, p.y + 0.03, p.z + Math.sin(t) * r), b.set(0, chance(1, 3.4), 0), chance(0.5, 1.5), i % 3 ? GRIT : PINK, { ...mannerOf(i % 3 ? GRIT : PINK), fall: 1.4 }, p.y);
        }
        break;
      }
      case 'push': {
        works.move(side, [POSES.shove, 0.24, 2400, 0.62], [POSES.ready, 0.2, 180, 0.65]);
        hands[side].push(-0.5, 0.5, -9, 0);
        hands[side].flick(6);
        const from = hands[side].palm(new Vector3());
        const way = at.clone().sub(from);
        const far = way.length();
        way.normalize();
        // The air itself goes, and whatever lies in it.
        this.shock(from.clone(), Math.min(14, far + 3), 1.1 * e.how, 0.3, way.clone());
        this.shock(at, 2.4, 0.9, 0.35);
        for (let i = 0; i < 420 * sparks.much; i++) {
          const k = Math.random();
          a.copy(from).addScaledVector(way, k * far).add(b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).multiplyScalar(0.12 + k * 0.5));
          sparks.add(a, b.copy(way).multiplyScalar(chance(5, 14)), chance(0.2, 0.7), i % 4 ? GRIT : PINK, { ...mannerOf(i % 4 ? GRIT : PINK), drag: 3, fall: 2 }, me.y);
        }
        this.dust(b.copy(from).addScaledVector(way, Math.min(3, far * 0.5)).setY(me.y + 0.05), 1.3, 0.8, 0.07, 0.9);
        casts.flash = 0.06;
        casts.shake = 0.5;
        casts.light(at, PINK, 1.2, 5, 0.25);
        break;
      }
      case 'recoil': {
        works.move(side, [POSES.shove, 0.24, 2400, 0.62], [POSES.ready, 0.2, 180, 0.65]);
        hands[side].push(-0.3, 0.4, -7, 0);
        const from = hands[side].palm(new Vector3());
        this.shock(from, 5, 0.8, 0.28, at.clone().sub(from).normalize());
        this.shock(at, 2.8, 0.9, 0.35);
        this.dust(a.copy(at), 1.8, 1.4, 0.24, 1.3);
        sparks.burst(at, 420, GRIT, mannerOf(GRIT), Math.min(at.y, me.y), { speed: 1.2, round: 0.25, way: from.sub(at).normalize().multiplyScalar(0.6) });
        casts.shake = 0.5;
        break;
      }
      case 'burst':
        works.move(side, [POSES.shove, 0.24, 2400, 0.62], [POSES.ready, 0.2, 180, 0.65]);
        hands[side].push(-0.5, 0.5, -9, 0);
        this.shock(at, 4, 1.2, 0.35);
        this.dust(a.copy(at).setY(at.y - 1), 1.9, 2.2, 0.26, 1.4);
        sparks.burst(at, 700, LEAD, mannerOf(LEAD), at.y - 1.1, { speed: 1.2, round: 0.5 });
        casts.light(at, LEAD, 2, 6, 0.3);
        casts.shake = 0.9;
        break;
      case 'lunge':
        works.move('right', [POSES.cock, Math.max(0.05, e.how / 60 - 0.05), 2200, 0.8], [POSES.punch, 0.16, 2600, 0.62], [POSES.ready, 0.2, 170, 0.66]);
        works.move('left', [POSES.low, 0.3, 500, 0.7]);
        break;
      case 'kick':
        works.move('right', [POSES.punch, 0.2, 3200, 0.6], [POSES.ready, 0.22, 170, 0.66]);
        hands.right.push(0, 0.1, -7, 0);
        hands.left.push(0, 0.5, 2.4, 1.6);
        this.shock(at, 2.2, 1, 0.3);
        casts.flash = 0.08;
        casts.shake = 1;
        sparks.burst(at, 340, GRIT, mannerOf(GRIT), at.y - 1.1, { speed: 1.4, round: 0.15 });
        sparks.burst(at, 200, INKS.strike, mannerOf(GOLD), at.y - 1.1, { speed: 1.4, round: 0.15 });
        break;
      case 'thud': {
        const hard = Math.min(1.5, e.how);
        this.shock(at, 1 + hard, 0.6 * hard, 0.3);
        this.dust(a.copy(at).setY(at.y - 0.3), 0.8 + hard * 0.6, 0.9 + hard * 0.5, 0.2 * hard, 1.5);
        sparks.burst(at, 90 + 330 * hard, GRIT, mannerOf(GRIT), at.y - 1.2, { speed: 0.5 + hard, round: 0.25 });
        break;
      }
      case 'stopped':
        this.shock(at, 0.9, 1, 0.5);
        casts.light(at, LEAD, 0.9, 2.6, 0.18);
        sparks.burst(at, 46, LEAD, mannerOf(LEAD), me.y, { speed: 0.35, round: 0.02 });
        hands[w.powers.grip?.hand ?? 'left'].push(0, 0.2, 1.1, 0.6);
        break;
      case 'spill':
        sparks.burst(at, 20, LEAD, { ...mannerOf(LEAD), life: [0.7, 1.1] }, me.y, { speed: 0.12, round: 0.02 });
        break;
      case 'return': {
        works.move(side, [POSES.shove, 0.26, 2400, 0.62], [POSES.ready, 0.2, 180, 0.65]);
        hands[side].push(-0.5, 0.5, -9, 0);
        this.shock(at.clone().addScaledVector(camera0, 1), 6, 1.1, 0.35);
        casts.flash = 0.08;
        casts.shake = 0.5;
        break;
      }
      case 'snatch': {
        works.move(w.powers.left === 'hold' ? 'left' : 'right', [POSES.grab, 0.07, 1500, 0.8], [POSES.pull, 0.3, 420, 0.55]);
        if (this.loot.children.length === 0) for (const { shape, material } of thing('gun')) this.loot.add(new Mesh(shape, material));
        this.snatched = { from: at.clone(), side: w.powers.left === 'hold' ? 'left' : 'right', age: 0, kept: w.arm.kinds !== null };
        sparks.burst(at, 120, LEAD, mannerOf(LEAD), me.y, { speed: 0.7 });
        sparks.stream((out) => void out.copy(at).add(b.set(chance(-0.1, 0.1), chance(-0.1, 0.1), chance(-0.1, 0.1))), 240, PINK, mannerOf(PINK), 'left', [0.16, 0.34], 0.1);
        break;
      }
      case 'spent':
        works.move(side, [POSES.grab, 0.1, 1400, 0.8], [POSES.numb, 0.25, 120, 0.8]);
        hands[side].push(0, 0.2, -2.5);
        sparks.burst(hands[side].palm(new Vector3()), 40, WOKE, { ...mannerOf(WOKE), life: [0.2, 0.5] }, me.y, { speed: 0.3, round: 0.03 });
        break;
      case 'awe': {
        // A thought that has no word for it.
        const head = crowd.headOf(w.people[e.who - 1]).clone();
        sparks.ring(head.setY(head.y + 0.16), 70, WOKE, { ...mannerOf(WOKE), fall: 1.2 }, w.people[e.who - 1].y, 1.1);
        break;
      }
      case 'close':
        this.shock(at, 1.2, 0.9, 0.3);
        sparks.stream((out) => void out.copy(at), 90, LEAD, mannerOf(LEAD), e.x - me.x > 0 ? 'right' : 'left', [0.2, 0.5], 0.15);
        break;
      case 'impact':
      case 'shot':
        if (e.what === 'shot' && w.powers.slow > 0.2) this.shock(at, 1.2, 0.8, 0.5);
    }
  }

  update(w: World, hands: Hands, crowd: Crowd, camera: PerspectiveCamera, dt: number, seconds: number, part: number): void {
    const { lines, shards, sparks } = this.works;
    camera.getWorldDirection(camera0);
    const loop = (at: Vector3, u: Vector3, v: Vector3, r: number, color: Color, wide: number, much: number): void => {
      const [x, y, z, ux, uy, uz, vx, vy, vz] = [at.x, at.y, at.z, u.x, u.y, u.z, v.x, v.y, v.z];
      lines.add((t, out) => {
        const [c, s] = [Math.cos(t * Math.PI * 2) * r, Math.sin(t * Math.PI * 2) * r];
        out.set(x + ux * c + vx * s, y + uy * c + vy * s, z + uz * c + vz * s);
      }, color, () => wide, () => much, 1, 0);
    };
    const across = (way: Vector3): [Vector3, Vector3] => {
      const u = new Vector3(-way.z, 0, way.x);
      if (u.lengthSq() < 0.01) u.set(1, 0, 0);
      u.normalize();
      return [u, new Vector3().crossVectors(u, way)];
    };
    const slow = w.powers.slow;

    // --- The gun you took: end over end into your hand, or past your ear ---
    const { snatched: took } = this;
    if (took) {
      took.age += dt;
      const t = took.age / 0.26;
      const palm = hands[took.side].palm(new Vector3());
      this.loot.visible = t < (took.kept ? 1 : 2.4);
      if (!this.loot.visible) this.snatched = null;
      // Past the hand it goes on the way it came.
      this.loot.position.lerpVectors(took.from, palm, t < 1 ? t * t * (2 - t) : 1);
      if (t < 1) this.loot.position.y += Math.sin(t * Math.PI) * 0.35;
      else this.loot.position.addScaledVector(a.subVectors(palm, took.from).normalize(), (t - 1) * 1.6).y -= (t - 1) ** 2 * 0.5;
      this.loot.rotation.set(t * 5, w.player.yaw + t * 2, t * 3);
    }

    // --- Bullets: each drags a hole through slow air ---
    const now = new Set<object>(w.shots);
    for (const s of w.shots) {
      const back = s.held ? 0 : (part - 1) * 0.7;
      const at = new Vector3(s.x + s.dx * back, s.y + s.dy * back, s.z + s.dz * back);
      const way = new Vector3(s.dx, s.dy, s.dz);
      const mine = s.by === PLAYER;
      if (s.held || slow > 0.05 || mine) {
        const spin = seconds * 40;
        shards.add(at.clone(), way, 0.07, 0.019, LEAD, 2.4);
        shards.add(at.clone().addScaledVector(way, 0.03), b.set(Math.cos(spin), Math.sin(spin), 0), 0.02, 0.004, LEAD, 1.5);
      }
      if (s.held) {
        // It presses on, and the air holds.
        const [u, v] = across(way);
        const beat = (seconds * 1.1 + s.x * 7.3) % 1;
        for (const k of [beat, (beat + 0.5) % 1]) loop(at.clone().addScaledVector(way, 0.05), u, v, 0.03 + k * 0.17, CYAN, 0.0045, 0.9 * (1 - k));
        warps.push({ at, wide: 0.3, much: 0.5, ring: false });
        this.last.delete(s);
        continue;
      }
      if (slow < 0.1 && !mine) continue;
      const was = this.last.get(s) ?? at.clone().addScaledVector(way, -0.5);
      const gone = was.distanceTo(at);
      for (let d = 0.42; d < gone; d += 0.42) this.wakes.push({ at: was.clone().addScaledVector(way, d), way, age: 0 });
      if (gone >= 0.42) this.last.set(s, was.addScaledVector(way, Math.floor(gone / 0.42) * 0.42).clone());
      else if (!this.last.has(s)) this.last.set(s, was);
      warps.push({ at, wide: 0.2, much: 0.7, ring: false });
    }
    for (const key of this.last.keys()) if (!now.has(key)) this.last.delete(key);
    while (this.wakes.length > 70) this.wakes.shift();
    for (let i = this.wakes.length - 1; i >= 0; i--) {
      const o = this.wakes[i];
      o.age += dt;
      const k = o.age / 0.34;
      if (k >= 1) {
        this.wakes.splice(i, 1);
        continue;
      }
      const [u, v] = across(o.way);
      const r = 0.025 + 0.13 * Math.sqrt(k);
      loop(o.at, u, v, r, GREEN, 0.004 + 0.004 * (1 - k), 0.5 * (1 - k) ** 2);
      if (i % 3 === 0) warps.push({ at: o.at, wide: r * 2, much: 0.55 * (1 - k), ring: false });
    }

    // --- Somebody in the air who didn't want to be ---
    const { grip } = w.powers;
    for (const p of w.people) {
      if (p.borne === null) continue;
      const mid = crowd.headOf(p).clone();
      mid.y -= 0.65;
      if (p.limp) mid.set(p.limp.doll.p[0], p.limp.doll.p[1], p.limp.doll.p[2]);
      if (p.borne === 'held') {
        warps.push({ at: mid, wide: 1.25, much: 0.35, ring: false });
        for (const k of [0, 1]) {
          const rise = (seconds * 0.5 + k / 2) % 1;
          const r = 0.62 - 0.25 * Math.abs(rise - 0.5);
          const c = mid.clone().setY(mid.y - 1 + rise * 1.9);
          loop(c, a.set(1, 0.12 * Math.sin(seconds + k), 0).clone(), b.set(0, 0.12 * Math.cos(seconds * 1.3 + k), 1).clone(), r, PINK, 0.0045, 0.5 * Math.sin(rise * Math.PI));
        }
        // Small things that gave up their weight as well.
        for (let n = sparks.rate(80, dt); n > 0; n--) {
          const t = Math.random() * 6.283;
          sparks.add(a.set(mid.x + Math.cos(t) * 0.5, mid.y - chance(0.6, 1.1), mid.z + Math.sin(t) * 0.5), b.set(Math.cos(t + 1.6) * 0.4, chance(0.4, 1.3), Math.sin(t + 1.6) * 0.4), chance(0.6, 1.3), Math.random() < 0.5 ? PINK : GRIT, { ...mannerOf(PINK), fall: -0.4, glow: 0.7 }, -99);
        }
      } else if (Math.hypot(p.vx, p.vy, p.vz) > 5) {
        warps.push({ at: mid, wide: 1.1, much: 0.6, ring: false });
      }
    }
    if (grip) {
      const much = Math.min(1, grip.t / TAP);
      // A dome of air where bullets end.
      if (grip.who < 0) warps.push({ at: camera.position.clone().addScaledVector(camera0, 3.4), wide: 2.6, much: 0.16 * much, ring: false });
    }

    // --- Your own body ---
    const me = w.player;
    const fast = Math.hypot(me.vx, me.vy, me.vz);
    if (me.wall) {
      const foot = a.set(me.x - me.wall.nx * 0.28, me.y + 0.15, me.z - me.wall.nz * 0.28);
      for (let n = sparks.rate(220, dt); n > 0; n--) sparks.add(foot.clone().add(b.set(chance(-0.2, 0.2), chance(-0.1, 0.3), chance(-0.2, 0.2))), b.set(me.wall.nx * chance(0.3, 1.6) + me.vx * 0.15, chance(0.2, 1.6), me.wall.nz * chance(0.3, 1.6) + me.vz * 0.15), chance(0.3, 0.8), Math.random() < 0.7 ? GRIT : LEAPT, mannerOf(GRIT), me.y - 6);
    }
    if (me.drop || (me.rise > 0 && me.vy > 8)) {
      // The air goes by in threads.
      for (let n = sparks.rate(me.drop ? 420 : 160, dt); n > 0; n--) {
        const t = Math.random() * 6.283;
        sparks.add(a.set(camera.position.x + Math.cos(t) * chance(0.5, 1.4), camera.position.y + Math.sign(me.vy) * chance(0.5, 3), camera.position.z + Math.sin(t) * chance(0.5, 1.4)), b.set(0, -me.vy * 0.2, 0), chance(0.1, 0.25), drop(INKS.leap), { ...mannerOf(LEAPT), fall: 0 }, -99);
      }
      // And ink hangs where you were, so that you see yourself leave it.
      for (let n = sparks.rate(85 * sparks.ink.much, dt); n > 0; n--) {
        const t = Math.random() * 6.283, r = chance(1.6, 3.6);
        sparks.ink.strand(a.set(camera.position.x + Math.cos(t) * r, camera.position.y + Math.sign(me.vy) * chance(-0.5, 2.2), camera.position.z + Math.sin(t) * r), b.set(me.vx * 0.9, me.vy * 0.75, me.vz * 0.9), INKS.leap, { life: 0.6, drag: 1.2, tail: 0.45, size: 0.8, fold: 0.6 });
      }
    }
    if (me.drop && fast > 10) warps.push({ at: camera.position.clone().addScaledVector(camera0, 1.5), wide: 1.3, much: 0.3, ring: false });

    // --- Waves ---
    for (let i = this.shocks.length - 1; i >= 0; i--) {
      const s = this.shocks[i];
      s.age += dt;
      const k = s.age / s.life;
      if (k >= 1) {
        this.shocks.splice(i, 1);
        continue;
      }
      const out = 1 - (1 - k) ** 2.4;
      if (s.way) {
        // A cone that runs away from the hand.
        const [u, v] = across(s.way);
        for (const late of [0, 0.16, 0.32]) {
          const run = Math.max(0, out - late);
          if (run === 0) continue;
          const c = s.at.clone().addScaledVector(s.way, run * s.far);
          const r = 0.1 + run * s.far * 0.13;
          loop(c, u, v, r, AIR, 0.008, 0.35 * s.much * (1 - k) ** 1.5);
          warps.push({ at: c, wide: r * 2.2, much: 1.1 * s.much * (1 - k), ring: true });
        }
        continue;
      }
      warps.push({ at: s.at, wide: Math.max(0.05, out * s.far), much: 1.2 * s.much * (1 - k), ring: true });
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) {
        this.puffs.splice(i, 1);
        continue;
      }
      const grow = 1 - (1 - k) ** 3;
      clouds.push({ at: [p.at.x, p.at.y, p.at.z], shape: p.ring ? 'ring' : 'column', wide: p.wide * (0.35 + grow), high: p.high * (0.45 + grow * 0.8), much: p.much * Math.min(1, k * 12) * (1 - k) ** 1.3, seed: p.seed });
    }
  }
}
/** Air you can nearly see. */
const AIR = new Color(0.55, 0.8, 0.72);
/** Where the eyes look. */
const camera0 = new Vector3(0, 0, -1);
