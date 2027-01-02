import { Color, Group, Vector3, type PerspectiveCamera } from 'three';
import type { World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { Ribbons } from './light-lines.ts';
import { clouds, type Cloud } from './smoke.ts';
import { MANNERS, type Manner, type Sparks } from './sparks.ts';
import { drop, INKS } from './ink.ts';
import { ripple, WATER } from './water.ts';
import { Wind } from './wind.ts';

/** What your flight leaves in the air: a ring where you left the ground, light behind your hands, dust where you come down. */
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
/** Seconds that the light behind a hand lasts. */
const TAIL = 0.36;
/** How long it gets, in meters: as you fly, and with a boost. Longer ones would run past your own eyes like wires. */
const LONG = [1.7, 2.7] as const;
/** What a boost tears out of the air around you. */
const TORN: Manner = { life: [0.2, 0.55], size: 0.0085, speed: 1, drag: 0.5, fall: 0, stray: 0.07, flicker: 0.5, hot: 0, glow: 1.1, neon: true };

const DROPS = new Color(0.62, 0.72, 0.76);

interface Puff { at: readonly [number, number, number]; age: number; life: number; much: number; from: number; to: number; high: number; seed: number }

export class Wake {
  readonly group = new Group();
  private readonly lines = new Ribbons();
  private readonly wind = new Wind();
  private readonly sparks: Sparks;
  private puffs: Puff[] = [];
  private readonly tails: [Vector3, number][][] = [[], []];
  private glow = 0;
  private boost = 0;
  private was = false;
  private arm = 1;

  constructor(sparks: Sparks) {
    this.sparks = sparks;
    this.group.add(this.lines.mesh, this.wind.mesh);
  }

  reset(): void {
    this.puffs = [];
    for (const t of this.tails) t.length = 0;
  }

  happen(w: World, casts: Casts): void {
    const p = w.player;
    const AIR = (p.flying ? INKS.flight : INKS.leap).main;
    for (const e of w.happened) {
      if (e.who !== 0) continue;
      const at = a.set(p.x, p.y, p.z);
      const floor = w.space.floor(p.x, p.y + 0.1, p.z, 0.3);
      if (e.what === 'soar') {
        // The air under you is pushed away, and the street with it.
        const low = p.y - floor < 4;
        const y = low ? floor : p.y - 0.3;
        for (let i = 0; i < 56; i++) {
          const t = (i / 56) * Math.PI * 2;
          casts.bit(b.set(at.x + Math.cos(t) * 0.3, y + 0.08, at.z + Math.sin(t) * 0.3), c.set(Math.cos(t), low ? 0.05 : 0, Math.sin(t)).multiplyScalar(9), 0.16, 0.007, AIR, 1.1, 0.42, 4.5);
        }
        this.sparks.ring(b.set(at.x, y + 0.1, at.z), 170, AIR, MANNERS.plain, floor, 5.5);
        casts.light(b.set(at.x, y + 0.6, at.z), AIR, 1.1, 6, 0.4);
        this.puffs.push({ at: [at.x, y, at.z], age: 0, life: 1.5, much: low ? 0.3 : 0.16, from: 0.5, to: 4.2, high: 0.9, seed: Math.random() * 99 });
      } else if (e.what === 'dash' && p.flying) {
        // A ring that you go through.
        const way = b.set(p.vx, p.vy, p.vz).normalize();
        const side = new Vector3().crossVectors(way, Math.abs(way.y) > 0.9 ? X : Y).normalize();
        const up = new Vector3().crossVectors(side, way);
        for (let i = 0; i < 48; i++) {
          const t = (i / 48) * Math.PI * 2;
          const out = new Vector3().addScaledVector(side, Math.cos(t)).addScaledVector(up, Math.sin(t));
          casts.bit(c.copy(at).addScaledVector(Y, 1).addScaledVector(out, 0.35), out.multiplyScalar(5).addScaledVector(way, Math.hypot(p.vx, p.vy, p.vz) * 0.9), 0.022, 0.007, AIR, 0.8, 0.3, 2.5);
        }
        casts.light(c.copy(at).addScaledVector(Y, 1), AIR, 0.9, 5, 0.25);
        this.puffs.push({ at: [at.x, at.y + 0.4, at.z], age: 0, life: 0.8, much: 0.16, from: 0.4, to: 2.6, high: 1.3, seed: Math.random() * 99 });
      } else if (e.what === 'splash' || e.what === 'stroke') {
        const hard = e.what === 'splash' ? Math.min(1, 0.25 + e.how / 22) : 0;
        // A stroke goes ahead, now left and now right.
        const fast = Math.hypot(p.vx, p.vz) || 1, [dx, dz] = [p.vx / fast, p.vz / fast];
        this.arm = -this.arm;
        const [x, z] = hard ? [at.x, at.z] : [at.x + dx * 0.75 - dz * 0.34 * this.arm, at.z + dz * 0.75 + dx * 0.34 * this.arm];
        ripple(x, z, hard ? 0.5 + hard : 0.22 + 0.3 * e.how);
        for (let i = 0; i < (hard ? 40 + 150 * hard : 9 + 14 * e.how); i++) {
          const t = Math.random() * Math.PI * 2, up = hard ? chance(1.5, 3 + 6 * hard) : chance(0.5, 1.9);
          casts.bit(b.set(x + Math.cos(t) * 0.2, WATER + 0.03, z + Math.sin(t) * 0.2), c.set(Math.cos(t) * up * 0.45, up, Math.sin(t) * up * 0.45), chance(0.006, 0.022), chance(0.0025, 0.006), DROPS, 0.3, chance(0.3, 0.5 + 0.7 * hard), 1, 12);
        }
        if (hard) this.puffs.push({ at: [x, WATER, z], age: 0, life: 0.9 + hard, much: 0.16 + 0.3 * hard, from: 0.4, to: 1.4 + 2.4 * hard, high: 0.7 + 1.4 * hard, seed: Math.random() * 99 });
      } else if (e.what === 'land' && (this.was || e.how > 9)) {
        const hard = Math.min(1, e.how / 18);
        for (let i = 0; i < 20 + 40 * hard; i++) {
          const t = Math.random() * Math.PI * 2;
          casts.bit(b.set(at.x + Math.cos(t) * 0.2, at.y + 0.04, at.z + Math.sin(t) * 0.2), c.set(Math.cos(t), chance(0.05, 0.5), Math.sin(t)).multiplyScalar(chance(2, 4 + 5 * hard)), chance(0.02, 0.07), 0.006, AIR, 0.7, chance(0.2, 0.5), 4, 7);
        }
        this.puffs.push({ at: [at.x, at.y, at.z], age: 0, life: 1.2 + hard, much: 0.14 + 0.22 * hard, from: 0.4, to: 1.8 + 3 * hard, high: 0.6 + 0.4 * hard, seed: Math.random() * 99 });
      }
    }
    this.was = p.flying || (this.was && !p.grounded);
  }

  /** `hands` are your palms while you see yourself from outside. Smoke goes to whoever draws it, so this comes before that. */
  update(w: World, hands: readonly Vector3[] | null, camera: PerspectiveCamera, dt: number, seconds: number, level: number): void {
    const p = w.player;
    this.puffs = this.puffs.filter((q) => (q.age += dt) < q.life);
    for (const q of this.puffs) {
      const k = q.age / q.life;
      const wide = q.from + (q.to - q.from) * (1 - (1 - k) ** 3);
      const cloud: Cloud = { at: q.at, shape: 'ring', wide, high: q.high * (0.6 + k * 0.8), much: q.much * Math.min(1, k * 12) * (1 - k) ** 1.5, seed: q.seed };
      clouds.push(cloud);
    }
    this.wind.update(camera.position, a.set(p.vx, p.vy, p.vz).multiplyScalar(p.flying || hands ? 1 : 0), level);

    const speed = Math.hypot(p.vx, p.vy, p.vz);
    const want = p.flying ? Math.max(0, Math.min(1, (speed - 6) / 12)) * (p.running ? 1 : 0.4) : 0;
    this.boost += ((p.flying && p.running ? 1 : 0) - this.boost) * (1 - Math.exp(-dt * 7));
    this.glow += (want - this.glow) * (1 - Math.exp(-dt * 5));
    this.lines.begin(camera);
    const hue = INKS.flight;
    const color = hue.main;
    this.tails.forEach((tail, i) => {
      const hand = hands?.[i];
      if (hand && this.glow > 0.02) tail.push([hand.clone(), seconds]);
      const long = LONG[0] + (LONG[1] - LONG[0]) * this.boost;
      const gone = ([place, when]: [Vector3, number]): boolean => seconds - when > TAIL || seconds < when || (hand !== undefined && place.distanceTo(hand) > long);
      while (tail.length > 0 && gone(tail[0])) tail.shift();
      if (tail.length < 3) return;
      const last = tail.length - 1;
      this.lines.add((t, out) => {
        const at = (1 - t) * last;
        const k = Math.min(last - 1, Math.floor(at));
        return out.copy(tail[k][0]).lerp(tail[k + 1][0], at - k).addScaledVector(Y, Math.sin(seconds * 9 - t * 7 + i * 2) * 0.05 * t);
      }, color, (t) => (0.011 + 0.012 * this.boost) * (1 - t) + 0.001, (t) => (0.24 + 0.3 * this.boost) * this.glow * (1 - t) ** 2, 0);
    });
    this.lines.end();
    if (!hands || this.boost < 0.05 || speed < 8) return;
    // The boost itself: sparks torn off both hands, and a loose sleeve of them around you that you fly out of.
    const way = a.set(p.vx, p.vy, p.vz).divideScalar(speed);
    const side = b.crossVectors(way, Math.abs(way.y) > 0.9 ? X : Y).normalize();
    const over = c.crossVectors(side, way);
    for (const hand of hands) for (let i = this.sparks.rate(420 * this.boost, dt); i > 0; i--) {
      at.copy(hand).addScaledVector(way, -Math.random() * speed * dt);
      go.copy(way).multiplyScalar(speed * chance(0.78, 0.97)).add(out.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).multiplyScalar(0.55));
      this.sparks.add(at, go, chance(...TORN.life), drop(hue), TORN, -99);
    }
    // And ink that is drawn out behind you.
    for (const hand of hands) for (let i = this.sparks.rate(26 * this.sparks.ink.much * this.boost, dt); i > 0; i--) {
      at.copy(hand).addScaledVector(way, -Math.random() * speed * dt);
      go.copy(way).multiplyScalar(speed * 0.9).add(out.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).multiplyScalar(0.7));
      this.sparks.ink.strand(at, go, hue, { life: 0.5, drag: 0.5, tail: 0.72, size: 0.55, fold: 0.5 });
    }
    const waist = (hands[0].y + hands[1].y) / 2;
    for (let i = this.sparks.rate(520 * this.boost, dt); i > 0; i--) {
      const t = Math.random() * Math.PI * 2;
      out.copy(side).multiplyScalar(Math.cos(t)).addScaledVector(over, Math.sin(t));
      at.set((hands[0].x + hands[1].x) / 2, waist, (hands[0].z + hands[1].z) / 2).addScaledVector(way, chance(0.4, 1.3)).addScaledVector(out, chance(0.35, 0.6));
      this.sparks.add(at, go.copy(way).multiplyScalar(speed * chance(0.7, 0.92)).addScaledVector(out, chance(0.2, 1.1)), chance(0.15, 0.42), drop(hue), TORN, -99, undefined, 0, 0.7);
    }
  }
}
const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
const [at, go, out] = [new Vector3(), new Vector3(), new Vector3()];
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
