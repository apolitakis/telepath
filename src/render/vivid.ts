import { Color, Vector3, type PerspectiveCamera } from 'three';
import { CHIME, chime, dreams } from '../sim/chime.ts';
import { headOf } from '../sim/people.ts';
import { PLAYER, type Feeling } from '../sim/mind.ts';
import { PLAINLY } from '../sim/growth.ts';
import { SPILL } from '../sim/vivid.ts';
import type { Happening, World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { POSES, type Hands } from './hands.ts';
import type { Crowd } from './people.ts';
import type { Move, Works } from './powers.ts';
import { clouds } from './smoke.ts';
import type { Manner } from './sparks.ts';
import { bodies, dim, relight } from './relit.ts';
import { feelingColor } from './thoughts.ts';

/** Your own color, before you have taken on anybody's. It is what flying tears off you, too. */
export const OWN = new Color(0x5f9dff);
const GOLD = new Color(0xffb45a);
/** What runs through each color, so that none of them is ever flat. */
const WITH: Record<Feeling | 'own', readonly [Color, Color]> = {
  own: [feelingColor('longing'), GOLD], fear: [feelingColor('calm'), GOLD], anger: [feelingColor('longing'), GOLD],
  calm: [OWN, feelingColor('fear')], grief: [feelingColor('longing'), OWN], longing: [feelingColor('grief'), GOLD],
};
export interface Hue { main: Color; near: Color; far: Color }
const dye = (what: Feeling | null): Hue => ({ main: what ? feelingColor(what) : OWN, near: WITH[what ?? 'own'][0], far: WITH[what ?? 'own'][1] });
const HUES = new Map<Feeling | null, Hue>();
/** A color, and the two that go with it. */
export function hueOf(what: Feeling | null): Hue {
  let h = HUES.get(what);
  if (!h) HUES.set(what, (h = dye(what)));
  return h;
}
/** The color your hands have now: what you carry, or whoever fell last. */
export const mine = (w: World): Hue => hueOf(w.powers.carry?.what ?? w.powers.hue);

/** Out of the hand like shot, and then it hangs and turns as if it had all the time in the world. */
const SHOT: Manner = { life: [0.4, 1.9], size: 0.0085, speed: 1, drag: 3.2, fall: 0.5, stray: 0.2, flicker: 0.12, hot: 0, glow: 0.95, neon: true };
const FLOW: Manner = { life: [0.5, 1.3], size: 0.0095, speed: 1, drag: 1.9, fall: -0.5, stray: 0.3, flicker: 0.12, hot: 0, glow: 0.85, neon: true };
/** What is let go of, and rises. */
const LOOSE: Manner = { life: [0.9, 2.6], size: 0.0065, speed: 1, drag: 1.6, fall: -0.25, stray: 0.3, flicker: 0.3, hot: 0, glow: 1.05, neon: true };

/** What leaves people while the evening tune plays. */
const RISES: Manner = { life: [2.4, 5], size: 0.008, speed: 1, drag: 1.1, fall: -0.1, stray: 0.16, flicker: 0.15, hot: 0, glow: 1, neon: true };

/** How many sparks each power throws out where it happens. Burst, Stream and whoever runs over have their own. */
const SPARKS: Partial<Record<Happening['what'], number>> = {
  leap: 650, soar: 900, dash: 320, wall: 130, kickoff: 320, plunge: 260, slam: 1900, lunge: 300, kick: 1100, crawl: 800, resume: 420,
  grip: 420, push: 1100, recoil: 1000, burst: 1000, palm: 180, stopped: 160, return: 900, snatch: 420,
  jab: 380, crack: 1300, take: 600, throw: 650, soak: 500, tie: 480, knot: 480, lie: 560, trade: 800, forget: 800, echo: 800, faded: 420, enter: 800, leave: 480, twitch: 420, given: 480, share: 420,
  whom: 260, wish: 480, dream: 850, send: 480, shatter: 1000, unmade: 480, join: 560, order: 260, shout: 1500,
};
/** These happen to you, and the rest to somebody or some place. */
const YOURS = new Set<Happening['what']>(['leap', 'soar', 'dash', 'wall', 'kickoff', 'plunge', 'lunge', 'crawl', 'resume', 'echo', 'faded', 'leave']);

const [a, b, c, side, over] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
const UP = new Vector3(0, 1, 0);

interface Curl { from: Vector3; way: Vector3; far: number; turn: number; wide: number; age: number; life: number; color: Color }

/** A bolt from one to the next. Its strands and its forks are corners with straight pieces between them. */
interface Bolt { from: Vector3; to: Vector3; age: number; turn: number; color: Hue; forks: Vector3[][] }
const BENDS = 11;
const BOLT = 0.42;
const WHITE = new Color(0xf4f0ff);

/** What Vivid looks like. Everything here is color that somebody once let go of. */
export class Vivid {
  private readonly works: Works;
  private readonly curls: Curl[] = [];
  private readonly bolts: Bolt[] = [];
  /** Where the stream goes, a little behind the eyes, so that it bends when you turn. */
  private readonly ways: Vector3[] = [];
  private flowing = 0;
  private poured = 0;

  constructor(works: Works) {
    this.works = works;
  }

  reset(): void {
    this.curls.length = this.bolts.length = this.ways.length = 0;
    this.flowing = 0;
    dim();
  }

  pose(w: World, hand: 'left' | 'right'): Move | null {
    const { flow } = w.powers;
    return flow?.hand === hand && flow.t > 0 ? { pose: POSES.pour, stiff: 300, damp: 0.6, left: 0 } : null;
  }

  /** One of the three, mostly the first. */
  private pick(h: Hue): Color {
    const r = Math.random();
    return r < 0.6 ? h.main : r < 0.87 ? h.near : h.far;
  }

  /** An explosion of color, to all sides or around a `way`. */
  private explode(at: Vector3, many: number, h: Hue, floor: number, way?: Vector3): void {
    const { sparks } = this.works;
    const fast = 3.5 + Math.sqrt(many) * 0.24;
    for (let i = 0; i < many * sparks.much; i++) {
      b.set(chance(-1, 1), chance(-0.8, 1), chance(-1, 1)).normalize();
      a.copy(at).addScaledVector(b, chance(0, 0.25));
      b.multiplyScalar(fast * chance(0.1, 1) ** 1.4);
      if (way) b.multiplyScalar(0.6).addScaledVector(way, fast * chance(0.1, 1.1));
      const late = i % 5 === 0;
      sparks.add(a, b, chance(...(late ? LOOSE : SHOT).life), this.pick(h), late ? LOOSE : SHOT, floor, undefined, 0, 0.5 + 0.9 * Math.random() ** 2);
    }
    for (let i = 0; i < Math.min(9, many / 120); i++) {
      const t = i * 2.4 + Math.random();
      this.curls.push({ from: at.clone(), way: new Vector3(Math.cos(t), chance(-0.2, 0.8), Math.sin(t)).addScaledVector(way ?? UP, way ? 1 : 0).normalize(), far: fast * chance(0.12, 0.3), turn: t, wide: chance(0.1, 0.4), age: 0, life: chance(0.3, 0.6), color: this.pick(h) });
    }
  }

  /** One bolt: how it runs from one to the other, and it looks for a new way there a few times before it is gone. */
  private zigzag(o: Bolt): void {
    o.forks.length = 0;
    const way = b.copy(o.to).sub(o.from), l = way.length();
    this.across(way.normalize());
    for (let strand = 0; strand < 3; strand++) {
      const out: Vector3[] = [];
      let [u, v] = [0, 0];
      for (let i = 0; i <= BENDS; i++) {
        const t = i / BENDS, loose = Math.sin(t * Math.PI) ** 0.6 * Math.min(1, l * 0.14) * (strand === 0 ? 0.55 : 1);
        u = u * 0.55 + chance(-0.5, 0.5);
        v = v * 0.55 + chance(-0.5, 0.5);
        out.push(new Vector3().copy(o.from).addScaledVector(way, t * l).addScaledVector(side, u * loose).addScaledVector(over, v * loose + Math.sin(t * Math.PI) * l * 0.05));
      }
      o.forks.push(out);
    }
    // And some that end in the air.
    for (let k = 0; k < 4; k++) {
      const at = o.forks[0][2 + Math.floor(Math.random() * (BENDS - 4))].clone(), go = new Vector3(chance(-1, 1), chance(-0.8, 1), chance(-1, 1)).normalize().multiplyScalar(chance(0.5, 1.4) / 5).addScaledVector(way, 0.12);
      o.forks.push(Array.from({ length: BENDS + 1 }, (_, i) => at.clone().addScaledVector(go, Math.min(5, i * 0.5)).add(c.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).multiplyScalar(0.06 * Math.min(1, i)))));
    }
  }

  /** Runs out to all sides of a way, and back into `side` and `over`. */
  private across(way: Vector3): void {
    side.crossVectors(way, Math.abs(way.y) > 0.95 ? a.set(1, 0, 0) : UP).normalize();
    over.crossVectors(side, way);
  }

  happen(w: World, e: Happening, hands: Hands, crowd: Crowd, casts: Casts): void {
    const { works, works: { sparks } } = this;
    const me = w.player;
    // A burst has the color that the hand had before it hit anybody.
    const h = e.what === 'bloom' ? hueOf(e.feeling ?? null) : mine(w);
    const at = new Vector3(e.x, e.y, e.z);
    const many = SPARKS[e.what];
    const self = YOURS.has(e.what);
    if (many && !(self && e.who !== PLAYER)) {
      const own = e.feeling ? hueOf(e.feeling) : h;
      const fast = Math.hypot(me.vx, me.vy, me.vz);
      if (self) at.set(me.x, me.y + (e.what === 'leap' || e.what === 'kickoff' || e.what === 'wall' ? 0.1 : 1.1), me.z);
      // What you do to yourself flies off in front of you, where you can see it.
      const way = self && fast > 3 ? c.set(me.vx, me.vy, me.vz).divideScalar(fast).clone() : self ? c.set(-Math.sin(me.yaw), 0.1, -Math.cos(me.yaw)).clone() : undefined;
      this.explode(at, many, own, w.space.floor(at.x, at.y + 0.1, at.z, 0.3), way);
      if (many >= 400 && !self) casts.light(at.clone(), own.main, 0.7 + many / 1500, 5 + many / 400, 0.35);
      relight(at, 0.16 * Math.sqrt(many));
    }
    if (e.what === 'bloom') {
      const hand = hands[e.hand ?? 'right'];
      works.move(e.hand ?? 'right', [POSES.shove, 0.2, 3000, 0.55], [POSES.ready, 0.22, 170, 0.62]);
      hand.push(-0.4, 0.9, -11, 3);
      hand.flick(8);
      const from = hand.palm(new Vector3());
      const [ex, ey, ez] = [me.x, me.y + 1.55, me.z];
      const way = at.clone().sub(from).normalize();
      this.across(way);
      const floor = me.y;
      // A weak one is a handful, and a strong one fills the street.
      const { burst, bang } = w.growth.now;
      const big = Math.sqrt(burst / PLAINLY.burst) * bang, quick = burst / PLAINLY.burst;
      for (let i = 0; i < 2400 * big * sparks.much; i++) {
        // Thick in the middle, and some of it far out.
        const r = 0.36 * Math.random() ** 0.8;
        const t = Math.random() * 6.283;
        b.copy(way).addScaledVector(side, Math.cos(t) * r).addScaledVector(over, Math.sin(t) * r).normalize();
        const fast = chance(8, 44) * (1 - r) * quick;
        sparks.add(a.copy(from).addScaledVector(b, chance(0, 0.5)), b.multiplyScalar(fast), chance(...SHOT.life), this.pick(h), SHOT, floor, undefined, 0, 0.5 + 1.1 * Math.random() ** 2);
      }
      for (let i = 0; i < 60 * big; i++) {
        const t = Math.random() * 6.283;
        const r = 0.34 * Math.random();
        b.copy(way).addScaledVector(side, Math.cos(t) * r).addScaledVector(over, Math.sin(t) * r).multiplyScalar(chance(16, 42));
        casts.bit(from, b, chance(0.08, 0.2), chance(0.006, 0.013), this.pick(h), 1.6, chance(0.12, 0.3), 4);
      }
      for (let i = 0; i < Math.round(9 * big); i++) {
        const t = (i / (9 * big)) * 6.283 + Math.random();
        const r = chance(0.05, 0.3);
        this.curls.push({ from: from.clone(), way: b.copy(way).addScaledVector(side, Math.cos(t) * r).addScaledVector(over, Math.sin(t) * r).normalize().clone(), far: chance(5, burst), turn: t, wide: chance(0.15, 0.5), age: 0, life: chance(0.35, 0.7), color: this.pick(h) });
      }
      works.lucid.shock(from, 9, 0.2, 0.22, way.clone());
      casts.light(a.copy(from).addScaledVector(way, 1.5).clone(), h.main, 0.9, 9, 0.4);
      casts.flash = 0.03;
      casts.shake = 0.8;
      // What it hits answers with sparks of its own, and has its colors back.
      for (let i = 0; i < 20; i++) {
        const r = 0.34 * Math.sqrt(i / 20);
        const t = i * 2.4 + Math.random();
        b.copy(way).addScaledVector(side, Math.cos(t) * r).addScaledVector(over, Math.sin(t) * r).normalize();
        const hit = w.space.ray(ex, ey, ez, b.x, b.y, b.z, 16);
        if (!hit) continue;
        const wait = hit.t / 30;
        a.set(ex, ey, ez).addScaledVector(b, hit.t - 0.02);
        if (i % 5 === 0) relight(a, 2.8 + hit.t * 0.2, wait);
        const back = b.clone().multiplyScalar(-1.6);
        for (let n = 0; n < 22 * sparks.much; n++) sparks.add(a, c.set(chance(-1, 1), chance(-0.6, 1.4), chance(-1, 1)).multiplyScalar(2.6).add(back), chance(0.5, 1.4), this.pick(h), LOOSE, floor, undefined, wait, 0.9);
      }
    } else if (e.what === 'arc') {
      // Lightning has the color of what it carries, and white in its middle.
      const p = w.people[e.who - 1], own = hueOf(e.feeling ?? null);
      const from = p?.limp ? new Vector3(p.limp.doll.p[0], p.limp.doll.p[1], p.limp.doll.p[2]) : new Vector3(p?.x ?? me.x, (p?.y ?? me.y) + (p?.kind.flies ? 0 : 1.2), p?.z ?? me.z);
      const bolt: Bolt = { from, to: at, age: 0, turn: 0, color: own, forks: [] };
      this.zigzag(bolt);
      this.bolts.push(bolt);
      this.explode(at, 620, own, w.space.floor(at.x, at.y + 0.1, at.z, 0.3));
      const l = from.distanceTo(at);
      for (let i = 0; i < l * 45 * sparks.much; i++) sparks.add(a.lerpVectors(from, at, Math.random()), b.set(chance(-1, 1), chance(-0.5, 1.2), chance(-1, 1)).multiplyScalar(1.6), chance(0.4, 1.3), this.pick(own), LOOSE, me.y, undefined, 0, 0.9);
      casts.light(at.clone(), own.main, 2.2 * e.how, 9, 0.35);
      casts.light(from.clone().lerp(at, 0.5), own.near, 1.2, 8, 0.25);
      relight(at, 4);
      works.lucid.shock(at, 2.4, 0.5, 0.25);
    } else if (e.what === 'pour') {
      if (e.how > 0) for (let n = 0; n < 60 * sparks.much; n++) sparks.add(at, b.set(chance(-1, 1), chance(-0.4, 1.3), chance(-1, 1)).multiplyScalar(3), chance(0.4, 1.2), this.pick(h), LOOSE, me.y, undefined, chance(0.05, 0.2), 0.9);
      // Every third time is enough, since it stays.
      if (e.how > 0 && ++this.poured % 3 === 0) relight(at, 2.8, 0.1);
    } else if (e.what === 'brim') {
      const own = hueOf(e.feeling ?? null);
      sparks.ring(at, 900, own.main, SHOT, at.y - 1.1, 11, 0.25);
      for (const [color, n] of [[own.main, 1100], [own.near, 500], [own.far, 250]] as const) sparks.burst(at, n, color, { ...SHOT, speed: 11 }, at.y - 1.1, { round: 0.3 });
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * 6.283;
        this.curls.push({ from: at.clone(), way: new Vector3(Math.cos(t), chance(-0.1, 0.5), Math.sin(t)).normalize(), far: chance(1.5, SPILL + 0.6), turn: t, wide: chance(0.1, 0.35), age: 0, life: chance(0.4, 0.8), color: this.pick(own) });
      }
      relight(at, SPILL + 1);
      works.lucid.shock(at, 5, 1.1, 0.45);
      casts.light(at, own.main, 3, 9, 0.6);
      casts.flash = 0.08;
      casts.shake = 0.7;
    } else if (e.what === 'release') {
      // What they held back goes to your hands.
      const own = hueOf(e.feeling ?? null);
      const p = w.people[e.who - 1];
      for (const [color, n] of [[own.main, 620], [own.near, 260]] as const) sparks.stream((out) => void crowd.skinOf(p, out), n, color, LOOSE, 'right', [0.5, 1.1], 0.5);
      for (let i = 0; i < 500 * sparks.much; i++) {
        crowd.skinOf(p, a);
        sparks.add(a, b.set(chance(-0.5, 0.5), chance(0.2, 1.6), chance(-0.5, 0.5)), chance(...LOOSE.life), this.pick(own), LOOSE, p.y, undefined, chance(0, 0.5));
      }
      relight(a.set(p.x, p.y + 0.3, p.z), 2);
    }
  }

  update(w: World, hands: Hands, _crowd: Crowd, casts: Casts, camera: PerspectiveCamera, dt: number, seconds: number): void {
    const { lines, sparks } = this.works;
    const s = w.powers;
    const h = mine(w);

    // --- Who was hit ---
    bodies.length = 0;
    const near = w.people.filter((p) => p.soak > 0.02 && !p.gone && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 70);
    for (const p of near) {
      const own = p.down ? hueOf(p.mind.feels.what) : h;
      const at = p.limp ? new Vector3(p.limp.doll.p[0], p.limp.doll.p[1], p.limp.doll.p[2]) : new Vector3(p.x, p.y + (p.kind.flies ? 0 : p.down ? 0.15 : 1.05), p.z);
      const lies = p.limp !== null || p.down;
      bodies.push({ at, tall: p.kind.flies ? 0.5 : lies ? 0.9 : 1.35, wide: p.kind.flies ? 0.6 : lies ? 1.3 : 0.8, much: Math.min(1, p.soak * 1.3) });
      // And it comes off whoever still stands.
      if (!p.down) for (let n = sparks.rate(130 * p.soak, dt); n > 0; n--) {
        const t = Math.random() * 6.283;
        sparks.add(a.set(p.x + Math.cos(t) * 0.25, p.y + chance(0.5, 1.6), p.z + Math.sin(t) * 0.25), b.set(Math.cos(t) * 0.4, chance(0, 0.7), Math.sin(t) * 0.4), chance(0.6, 1.5), this.pick(own), LOOSE, p.y);
      }
    }

    // --- What the evening tune takes: it rises from whoever thinks of home, and the speakers drink it ---
    const plays = chime(w);
    if (plays >= 0) {
      const { x: ex, z: ez } = camera.position, away = (p: { x: number; z: number }): number => Math.hypot(p.x - ex, p.z - ez);
      const all = w.people.filter((p) => !p.gone && away(p) < 60 && dreams(w, p, plays)).toSorted((p, q) => away(p) - away(q));
      const swell = Math.min(1, Math.max(0, plays - 1.5) / 2, Math.max(0, CHIME.long - plays) / 2);
      for (const [i, p] of all.entries()) {
        const to = w.place.speaker!(p.x, p.z), y = headOf(p), own = hueOf(p.mind.feels.what);
        // Under a roof it only rises and is lost.
        const free = to && w.space.clear(p.x, y + 0.3, p.z, to.x, to.y + 0.6, to.z), home = free ? new Vector3(to.x, to.y, to.z) : undefined, far = to ? Math.hypot(to.x - p.x, to.z - p.z) : 0;
        for (let n = sparks.rate(away(p) < 30 ? 46 : 20, dt); n > 0; n--) {
          const t = Math.random() * 6.283, r = chance(0.05, 0.2);
          sparks.add(a.set(p.x + Math.cos(t) * r, y + chance(-0.35, 0.18), p.z + Math.sin(t) * r), b.set(Math.cos(t) * 0.25, chance(0.5, 1.1), Math.sin(t) * 0.25), free ? chance(0.8, 1.15) * (2.6 + Math.min(3, far * 0.06)) : chance(0.9, 2), this.pick(own), RISES, p.y, home, 0, chance(0.7, 1.3));
        }
        // And a thread of it, two strands around each other, for those close by.
        if (!free || i >= 24 || swell <= 0) continue;
        for (const [color, turn] of [[own.main, 0], [own.near, Math.PI]] as const) lines.add((t, out) => {
          const u = 1 - t, lift = 2 * u * t * Math.min(3, 1 + far * 0.12), k = t * (5 + far * 0.5) + turn - seconds * 1.3 + p.id, r = 0.09 * Math.sin(t * Math.PI);
          out.set(p.x + (to.x - p.x) * t * t * (3 - 2 * t) + Math.cos(k) * r, y + 0.16 + (to.y - y - 0.16) * t + lift, p.z + (to.z - p.z) * t * t * (3 - 2 * t) + Math.sin(k) * r);
        }, color, (t) => 0.004 + 0.006 * Math.sin(t * Math.PI), (t) => swell * 0.7 * Math.min(1, t * 8, (1 - t) * 8), 0.2, 0.5, -seconds * 2.2);
      }
    }

    // --- Lightning ---
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const o = this.bolts[i];
      o.age += dt;
      const k = o.age / BOLT;
      if (k >= 1) {
        this.bolts.splice(i, 1);
        continue;
      }
      if (o.age > (o.turn + 1) * 0.06) {
        o.turn++;
        this.zigzag(o);
      }
      const left = (1 - k) ** 1.5;
      for (const [n, points] of o.forks.entries()) {
        const thick = n === 0 ? 0.045 : n < 3 ? 0.02 : 0.012;
        const on = (t: number, out: Vector3): void => {
          const q = t * BENDS, j = Math.min(BENDS - 1, Math.floor(q));
          out.lerpVectors(points[j], points[j + 1], q - j);
        };
        const thin = n < 3 ? (): number => thick * (0.5 + 0.5 * left) : (t: number): number => thick * (1 - t);
        lines.add(on, n === 0 ? o.color.main : n === 1 ? o.color.near : o.color.main, thin, (t) => (n === 0 ? 4.5 : n < 3 ? 2.4 : 2 * (1 - t)) * left, 0.1);
        if (n === 0) lines.add(on, WHITE, () => thick * 0.35, () => 5 * left, 0);
      }
    }

    // --- What curls through a burst ---
    for (let i = this.curls.length - 1; i >= 0; i--) {
      const o = this.curls[i];
      o.age += dt;
      const k = o.age / o.life;
      if (k >= 1) {
        this.curls.splice(i, 1);
        continue;
      }
      this.across(o.way);
      const [u, v] = [side.clone(), over.clone()];
      const head = 1 - (1 - k) ** 2.6;
      const tail = Math.max(0, head - 0.45 * (1 - k * 0.6));
      lines.add((t, out) => {
        const q = tail + (head - tail) * t;
        const r = o.wide * q * (1 + k);
        const turn = o.turn + q * 7 + k * 2;
        out.copy(o.from).addScaledVector(o.way, q * o.far).addScaledVector(u, Math.cos(turn) * r).addScaledVector(v, Math.sin(turn) * r);
      }, o.color, (t) => 0.005 + 0.016 * Math.sin(t * Math.PI), (t) => 1.5 * (1 - k) ** 1.4 * Math.sin(t * Math.PI), 0.2);
    }

    // --- The stream ---
    const { flow } = s;
    const on = flow !== null && flow.t > 0;
    this.flowing += ((on ? 1 : 0) - this.flowing) * (1 - Math.exp(-dt * (on ? 16 : 7)));
    if (!on) {
      if (this.flowing < 0.02) this.ways.length = 0;
      return;
    }
    const from = hands[flow.hand].palm(new Vector3());
    const own = hands.eyes ?? camera;
    const [ex, ey, ez] = [own.position.x, own.position.y, own.position.z];
    own.getWorldDirection(b);
    const reach = w.space.ray(ex, ey, ez, b.x, b.y, b.z, w.growth.now.pour)?.t ?? w.growth.now.pour;
    const strong = w.growth.now.fill, far = w.growth.now.pour / PLAINLY.pour;
    const way = c.set(ex, ey, ez).addScaledVector(b, reach).sub(from).normalize().clone();
    this.ways.unshift(way.clone());
    // About a third of a second of it.
    while (this.ways.length > Math.max(4, Math.min(40, 0.32 / Math.max(dt, 1 / 240)))) this.ways.pop();
    const last = this.ways.at(-1)!;
    this.across(way);
    const [u, v] = [side.clone(), over.clone()];
    hands[flow.hand].push(chance(-0.12, 0.12), chance(-0.12, 0.12), chance(-0.5, 0.1));
    for (let n = sparks.rate(5600 * this.flowing * (0.4 + 0.6 * strong), dt); n > 0; n--) {
      const t = Math.random() * 6.283;
      const r = 0.34 * Math.random() ** 0.7;
      b.copy(way).addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r).normalize().multiplyScalar(chance(9, 20) * far);
      const late = Math.random() * dt;
      sparks.add(a.copy(from).addScaledVector(b, late).addScaledVector(u, Math.cos(t) * 0.03).addScaledVector(v, Math.sin(t) * 0.03), b, chance(...FLOW.life), this.pick(h), FLOW, w.player.y, undefined, 0, 0.35 + 1.1 * Math.random() ** 2);
    }
    for (let i = 0; i < 7; i++) {
      const wide = 0.1 + 0.1 * (i % 3);
      lines.add((t, out) => {
        // The far end is where you looked a moment ago.
        const q = t ** 1.25;
        out.copy(way).lerp(last, t).normalize().multiplyScalar(q * reach * (0.75 + 0.25 * ((i * 0.37) % 1))).add(from);
        const r = wide * (0.15 + q * 2.6);
        const turn = i * 0.9 + q * (4 + i * 0.6) - seconds * (9 + i);
        out.addScaledVector(u, Math.cos(turn) * r).addScaledVector(v, Math.sin(turn) * r);
      }, [h.main, h.near, h.main, h.far][i % 4], (t) => 0.004 + 0.022 * Math.sin(Math.min(1, t * 1.15) * Math.PI), (t) => 1.1 * this.flowing * (1 - t) ** 0.7 * Math.min(1, t * 8), 0.15);
    }
    // A body of mist that the light is in.
    for (let i = 0; i < 4; i++) {
      const q = ((seconds * 2.2 + i / 4) % 1);
      const r = 0.25 + q * 0.75;
      a.copy(way).lerp(last, q).normalize().multiplyScalar(1.3 + q * Math.max(0, reach - 1.6)).add(from);
      const k = 0.5 * this.flowing;
      clouds.push({ at: [a.x, a.y - r * 0.8, a.z], shape: 'column', wide: r * 0.7, high: r * 1.9, much: 0.2 * this.flowing * Math.sin(q * Math.PI), glow: [h.main.r * k, h.main.g * k, h.main.b * k], seed: i * 3.1 });
    }
    casts.steady = { at: a.copy(from).addScaledVector(way, Math.min(3, reach * 0.6)).clone(), color: h.main, power: (0.45 + 0.1 * Math.sin(seconds * 31)) * this.flowing, reach: 8 };
  }
}

