import { Color, Vector3, type PerspectiveCamera } from 'three';
import type { Feeling } from '../sim/mind.ts';
import { BURST_FAR, POUR_FAR, SPILL } from '../sim/vivid.ts';
import type { Happening, World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { POSES, type Hands } from './hands.ts';
import type { Crowd } from './people.ts';
import type { Move, Works } from './powers.ts';
import { clouds } from './smoke.ts';
import type { Manner } from './sparks.ts';
import { coats, stain, wash } from './stains.ts';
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
const SHOT: Manner = { life: [0.5, 2.2], size: 0.019, speed: 1, drag: 3.4, fall: 0.5, stray: 0.2, flicker: 0, hot: 0, glow: 0.62, petal: true };
const FLOW: Manner = { life: [0.5, 1.3], size: 0.026, speed: 1, drag: 1.9, fall: -0.5, stray: 0.3, flicker: 0, hot: 0, glow: 0.6, petal: true };
/** What is let go of, and rises. */
const LOOSE: Manner = { life: [1.2, 3.4], size: 0.014, speed: 1, drag: 1.6, fall: -0.25, stray: 0.3, flicker: 0, hot: 0, glow: 0.75, petal: true };

/** What other powers leave behind, in meters, when they happen. */
const LEFT: Partial<Record<Happening['what'], number>> = {
  leap: 1.5, soar: 1.9, kickoff: 0.8, slam: 2.6, kick: 1.3, grip: 1.1, push: 1.4, recoil: 1.4, crack: 1, take: 0.9, throw: 1.1, soak: 1, tie: 0.7, knot: 0.7, trade: 0.9, forget: 1, echo: 0.9, enter: 0.9,
  wish: 0.7, dream: 1, send: 0.8, join: 0.9, shout: 2, return: 1, lie: 0.9,
};

const [a, b, c, side, over] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
const UP = new Vector3(0, 1, 0);

interface Curl { from: Vector3; way: Vector3; far: number; turn: number; wide: number; age: number; life: number; color: Color }

/** What Vivid looks like. Everything here is color that somebody once let go of. */
export class Vivid {
  private readonly works: Works;
  private readonly curls: Curl[] = [];
  /** Where the stream goes, a little behind the eyes, so that it bends when you turn. */
  private readonly ways: Vector3[] = [];
  private flowing = 0;

  constructor(works: Works) {
    this.works = works;
  }

  reset(): void {
    this.curls.length = this.ways.length = 0;
    this.flowing = 0;
    wash();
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

  private land(at: Vector3, wide: number, h: Hue, wait = 0): void {
    stain({ at, wide, color: h.main, vein: Math.random() < 0.7 ? h.near : h.far, wait });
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
    const left = LEFT[e.what];
    if (left && (e.what !== 'soar' || me.y - w.space.floor(me.x, me.y + 0.1, me.z, 0.3) < 4)) {
      const floor = w.space.floor(e.x, e.y + 0.1, e.z, 0.3);
      if (e.y - floor < 4) {
        const own = e.feeling ? hueOf(e.feeling) : h;
        this.land(c.set(e.x, floor, e.z), left, own, 0.05);
        if (e.what === 'slam') for (let i = 0; i < 9; i++) {
          const t = (i + Math.random() * 0.6) * 0.7;
          this.land(c.set(e.x + Math.cos(t) * chance(2, 4.5), floor, e.z + Math.sin(t) * chance(2, 4.5)), chance(0.6, 1.5), own, chance(0.05, 0.2));
        }
      }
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
      for (let i = 0; i < 2400 * sparks.much; i++) {
        // Thick in the middle, and some of it far out.
        const r = 0.36 * Math.random() ** 0.8;
        const t = Math.random() * 6.283;
        b.copy(way).addScaledVector(side, Math.cos(t) * r).addScaledVector(over, Math.sin(t) * r).normalize();
        const fast = chance(8, 44) * (1 - r);
        sparks.add(a.copy(from).addScaledVector(b, chance(0, 0.5)), b.multiplyScalar(fast), chance(...SHOT.life), this.pick(h), SHOT, floor, undefined, 0, 0.5 + 1.1 * Math.random() ** 2);
      }
      for (let i = 0; i < 60; i++) {
        const t = Math.random() * 6.283;
        const r = 0.34 * Math.random();
        b.copy(way).addScaledVector(side, Math.cos(t) * r).addScaledVector(over, Math.sin(t) * r).multiplyScalar(chance(16, 42));
        casts.bit(from, b, chance(0.08, 0.2), chance(0.006, 0.013), this.pick(h), 1.6, chance(0.12, 0.3), 4);
      }
      for (let i = 0; i < 9; i++) {
        const t = (i / 9) * 6.283 + Math.random();
        const r = chance(0.05, 0.3);
        this.curls.push({ from: from.clone(), way: b.copy(way).addScaledVector(side, Math.cos(t) * r).addScaledVector(over, Math.sin(t) * r).normalize().clone(), far: chance(5, BURST_FAR), turn: t, wide: chance(0.15, 0.5), age: 0, life: chance(0.35, 0.7), color: this.pick(h) });
      }
      works.lucid.shock(from, 9, 0.2, 0.22, way.clone());
      casts.light(a.copy(from).addScaledVector(way, 1.5).clone(), h.main, 0.9, 9, 0.4);
      casts.flash = 0.03;
      casts.shake = 0.8;
      // Where it goes past everybody, the city keeps it.
      for (let i = 0; i < 20; i++) {
        const r = 0.34 * Math.sqrt(i / 20);
        const t = i * 2.4 + Math.random();
        b.copy(way).addScaledVector(side, Math.cos(t) * r).addScaledVector(over, Math.sin(t) * r).normalize();
        const hit = w.space.ray(ex, ey, ez, b.x, b.y, b.z, 16);
        if (!hit) continue;
        const wait = hit.t / 30;
        a.set(ex, ey, ez).addScaledVector(b, hit.t - 0.02);
        this.land(a, chance(0.45, 1.25) * (1.15 - hit.t / 32), i % 4 ? h : { ...h, main: h.near, near: h.main }, wait);
        // It splashes.
        const back = b.clone().multiplyScalar(-1.6);
        for (let n = 0; n < 16 * sparks.much; n++) sparks.add(a, c.set(chance(-1, 1), chance(-0.6, 1.4), chance(-1, 1)).multiplyScalar(2.2).add(back), chance(0.5, 1.4), this.pick(h), LOOSE, floor, undefined, wait, 0.8);
      }
    } else if (e.what === 'pour') {
      if (e.how > 0) {
        this.land(at, chance(0.35, 0.95), h, 0.12);
        for (let n = 0; n < 40 * sparks.much; n++) sparks.add(at, b.set(chance(-1, 1), chance(-0.4, 1.3), chance(-1, 1)).multiplyScalar(2.6), chance(0.4, 1.2), this.pick(h), LOOSE, me.y, undefined, chance(0.05, 0.2), 0.8);
      } else {
        // Nothing stopped it, so it comes down.
        const floor = w.space.floor(e.x, e.y + 0.1, e.z, 0.3);
        if (e.y - floor < 6) this.land(c.set(e.x + chance(-1, 1), floor, e.z + chance(-1, 1)), chance(0.3, 0.7), h, 0.5);
      }
    } else if (e.what === 'brim') {
      const own = hueOf(e.feeling ?? null);
      sparks.ring(at, 900, own.main, SHOT, at.y - 1.1, 11, 0.25);
      for (const [color, n] of [[own.main, 1100], [own.near, 500], [own.far, 250]] as const) sparks.burst(at, n, color, { ...SHOT, speed: 11 }, at.y - 1.1, { round: 0.3 });
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * 6.283;
        this.curls.push({ from: at.clone(), way: new Vector3(Math.cos(t), chance(-0.1, 0.5), Math.sin(t)).normalize(), far: chance(1.5, SPILL + 0.6), turn: t, wide: chance(0.1, 0.35), age: 0, life: chance(0.4, 0.8), color: this.pick(own) });
        const hit = w.space.ray(at.x, at.y, at.z, Math.cos(t), -0.45, Math.sin(t), SPILL + 1);
        if (hit) this.land(a.set(at.x + Math.cos(t) * hit.t, at.y - 0.45 * hit.t, at.z + Math.sin(t) * hit.t), chance(0.5, 1.2), own, hit.t / 14);
      }
      works.lucid.shock(at, 5, 1.1, 0.45);
      casts.light(at, own.main, 3, 9, 0.6);
      casts.flash = 0.08;
      casts.shake = 0.7;
    } else if (e.what === 'release') {
      // What they held back goes to your hands, and the rest lies under them.
      const own = hueOf(e.feeling ?? null);
      const p = w.people[e.who - 1];
      for (const [color, n] of [[own.main, 620], [own.near, 260]] as const) sparks.stream((out) => void crowd.skinOf(p, out), n, color, LOOSE, 'right', [0.5, 1.1], 0.5);
      for (let i = 0; i < 500 * sparks.much; i++) {
        crowd.skinOf(p, a);
        sparks.add(a, b.set(chance(-0.5, 0.5), chance(0.2, 1.6), chance(-0.5, 0.5)), chance(...LOOSE.life), this.pick(own), LOOSE, p.y, undefined, chance(0, 0.5));
      }
      this.land(a.set(p.x, w.space.floor(p.x, p.y + 0.2, p.z, 0.3), p.z), 1.7, own, 0.2);
    }
  }

  update(w: World, hands: Hands, _crowd: Crowd, casts: Casts, camera: PerspectiveCamera, dt: number, seconds: number): void {
    const { lines, sparks } = this.works;
    const s = w.powers;
    const h = mine(w);

    // --- Who wears it ---
    coats.length = 0;
    const near = w.people.filter((p) => p.soak > 0.02 && !p.gone && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 70);
    for (const p of near) {
      const own = p.down ? hueOf(p.mind.feels.what) : h;
      const at = p.limp ? new Vector3(p.limp.doll.p[0], p.limp.doll.p[1], p.limp.doll.p[2]) : new Vector3(p.x, p.y + (p.kind.flies ? 0 : p.down ? 0.15 : 1.05), p.z);
      const lies = p.limp !== null || p.down;
      coats.push({ at, tall: p.kind.flies ? 0.4 : lies ? 0.75 : 1.15, wide: p.kind.flies ? 0.5 : lies ? 1.15 : 0.62, color: own.main, vein: own.near, much: p.soak, seed: p.id * 0.37 });
      // And it drips off whoever still stands.
      if (!p.down) for (let n = sparks.rate(130 * p.soak, dt); n > 0; n--) {
        const t = Math.random() * 6.283;
        sparks.add(a.set(p.x + Math.cos(t) * 0.25, p.y + chance(0.5, 1.6), p.z + Math.sin(t) * 0.25), b.set(Math.cos(t) * 0.4, chance(0, 0.7), Math.sin(t) * 0.4), chance(0.6, 1.5), this.pick(own), LOOSE, p.y);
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
    const [ex, ey, ez] = [camera.position.x, camera.position.y, camera.position.z];
    camera.getWorldDirection(b);
    const reach = w.space.ray(ex, ey, ez, b.x, b.y, b.z, POUR_FAR)?.t ?? POUR_FAR;
    const way = c.set(ex, ey, ez).addScaledVector(b, reach).sub(from).normalize().clone();
    this.ways.unshift(way.clone());
    // About a third of a second of it.
    while (this.ways.length > Math.max(4, Math.min(40, 0.32 / Math.max(dt, 1 / 240)))) this.ways.pop();
    const last = this.ways.at(-1)!;
    this.across(way);
    const [u, v] = [side.clone(), over.clone()];
    hands[flow.hand].push(chance(-0.12, 0.12), chance(-0.12, 0.12), chance(-0.5, 0.1));
    for (let n = sparks.rate(5600 * this.flowing, dt); n > 0; n--) {
      const t = Math.random() * 6.283;
      const r = 0.34 * Math.random() ** 0.7;
      b.copy(way).addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r).normalize().multiplyScalar(chance(9, 20));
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
    casts.steady = { at: a.copy(from).addScaledVector(way, Math.min(3, reach * 0.6)).clone(), color: h.main, power: (1.5 + 0.25 * Math.sin(seconds * 31)) * this.flowing, reach: 8 };
  }
}

