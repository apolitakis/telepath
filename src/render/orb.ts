import { AddEquation, CustomBlending, DoubleSide, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Quaternion, ShaderMaterial, Vector2, Vector3, type PerspectiveCamera } from 'three';
import { PLAINLY } from '../sim/growth.ts';
import { SHUTS, wellOf, type Hole as Thrown, type Meteor } from '../sim/orb.ts';
import type { Person } from '../sim/people.ts';
import type { Happening, World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { POSES, type Hands } from './hands.ts';
import { holes } from './hole.ts';
import { drop, INKS, level } from './ink.ts';
import type { Move, Works } from './powers.ts';
import { relight } from './relit.ts';
import { clouds } from './smoke.ts';
import type { Manner } from './sparks.ts';

/** Out of it like shot, and it hangs. */
const OUT: Manner = { life: [0.5, 1.9], size: 0.0095, speed: 1, drag: 3, fall: 0.6, stray: 0.2, flicker: 0.12, hot: 0, glow: 1, neon: true };
/** Out of a blast. */
const STREAK: Manner = { life: [0.13, 0.42], size: 0.013, speed: 1, drag: 1.7, fall: 5, stray: 0, flicker: 0, hot: 0, glow: 1, neon: true };
/** On its way in. */
const IN: Manner = { life: [0.25, 0.7], size: 0.007, speed: 1, drag: 2.4, fall: 0, stray: 0.14, flicker: 0.2, hot: 0, glow: 1.1, neon: true };
/** Embers that a rock leaves behind. */
const EMBER: Manner = { life: [0.4, 1.5], size: 0.011, speed: 1, drag: 1.6, fall: 1.6, stray: 0.25, flicker: 0.4, hot: 0, glow: 1.05, neon: true };

const H = INKS.orb;
const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
const UP = new Vector3(0, 1, 0);
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
const round = (out: Vector3): Vector3 => out.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize();
const soft = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const middle = (p: Person, out: Vector3): Vector3 => (p.limp ? out.set(p.limp.doll.p[0], p.limp.doll.p[1], p.limp.doll.p[2]) : out.set(p.x, p.y + (p.kind.flies ? 0 : 1.05), p.z));

/** The black part in your hand, and out there, in meters. What one sees of it is nearly three times as large. */
const HELD = 0.0135;
const THROWN = 0.26;
const OPEN = 1.7;
const ROCKS = 24;
const ROCK = 0.42;

interface Seen { turn: number; seed: number; from: Vector3; at: Vector3 }

/** What Black Hole looks like, and the rocks it lets through. The hole itself is in hole.ts. */
export class Orb {
  readonly group = new Group();
  private readonly works: Works;
  private turn = 0;
  /** How large it is in the hand right now, from 0 to 1, and which way that is going. */
  private grown = 0;
  private grows = 0;
  private readonly seen = new Map<Thrown, Seen>();
  private sky: { at: Vector3; open: number; size: number; on: boolean } | null = null;
  private readonly was = new Map<Meteor, Vector3>();
  private readonly rocks: InstancedMesh<IcosahedronGeometry, ShaderMaterial>;
  private readonly fire: InstancedMesh<LatheGeometry, ShaderMaterial>;
  private readonly mark: Mesh<PlaneGeometry, ShaderMaterial>;
  private marked = 0;

  constructor(works: Works) {
    this.works = works;
    this.rocks = new InstancedMesh(new IcosahedronGeometry(1, 4), rockPaint(), ROCKS);
    // Around the rock and up behind it, along y.
    this.fire = new InstancedMesh(new LatheGeometry([[0.55, -0.95], [0.98, -0.5], [1.16, 0.2], [1.08, 1.2], [0.86, 2.6], [0.6, 4.2], [0.34, 6], [0.05, 8]].map(([x, y]) => new Vector2(x, y)), 20), firePaint(), ROCKS);
    for (const m of [this.rocks, this.fire]) {
      m.instanceMatrix.setUsage(DynamicDrawUsage);
      m.frustumCulled = false;
    }
    this.mark = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), markPaint());
    this.mark.renderOrder = 39;
    this.rocks.visible = this.fire.visible = this.mark.visible = false;
    this.group.add(this.rocks, this.fire, this.mark);
  }

  reset(): void {
    this.seen.clear();
    this.was.clear();
    this.sky = null;
    this.grown = this.grows = this.marked = 0;
    this.rocks.visible = this.fire.visible = this.mark.visible = false;
  }

  pose(w: World, hand: 'left' | 'right'): Move | null {
    if (hand === 'left') return null;
    const { held, sky } = w.powers.orb;
    if (held) return { pose: POSES.conjure, stiff: 260, damp: 0.62, left: 0 };
    return sky ? { pose: POSES.command, stiff: 210, damp: 0.6, left: 0 } : null;
  }

  /** The same place in the world. */
  private floats(hands: Hands, out: Vector3): Vector3 {
    const { right } = hands;
    return right.afar ? out.copy(right.afar).addScaledVector(UP, 0.17) : right.seen(this.lies(hands, out));
  }

  /** Everything out of one point. */
  private explode(at: Vector3, many: number, fast: number, floor: number, way?: Vector3): void {
    const { sparks } = this.works;
    for (let i = 0; i < many * sparks.much; i++) {
      round(b);
      a.copy(at).addScaledVector(b, chance(0, 0.3));
      b.multiplyScalar(fast * chance(0.12, 1) ** 1.3);
      if (way) b.multiplyScalar(0.7).addScaledVector(way, fast * chance(0.1, 0.9));
      sparks.add(a, b, chance(...OUT.life), drop(H), OUT, floor, undefined, 0, 0.5 + 1.1 * Math.random() ** 2);
    }
  }

  /** The same as streaks that are gone before they slow down. Once they hang in the air as dots, it is confetti. */
  private blast(at: Vector3, many: number, fast: number, floor: number, up = 0): void {
    const { sparks } = this.works;
    for (let i = 0; i < many * sparks.much; i++) {
      round(b);
      b.y = b.y * (1 - up * 0.5) + up;
      a.copy(at).addScaledVector(b, chance(0, 0.3));
      sparks.add(a, b.multiplyScalar(fast * chance(0.3, 1.1)), chance(...STREAK.life) * (i % 6 === 0 ? 1.6 : 1), drop(H), STREAK, floor, undefined, 0, chance(1.4, 3.6));
    }
  }

  happen(w: World, e: Happening, hands: Hands, casts: Casts): void {
    const { works, works: { sparks } } = this;
    const me = w.player, at = new Vector3(e.x, e.y, e.z), hand = hands.right;
    const palm = (): Vector3 => this.floats(hands, new Vector3());
    if (e.what === 'conjure') {
      this.grown = this.grows = 0;
      hand.push(0, 0.8, -1.6, 1.5);
      hand.flick(5);
      // The air around you gives up what hangs in it.
      for (let i = 0; i < 420 * sparks.much; i++) {
        a.copy(palm()).addScaledVector(round(b), chance(0.35, 1.6));
        sparks.add(a, b.multiplyScalar(-0.4), chance(0.25, 0.8), drop(H), IN, me.y, 'right', chance(0, 0.35));
      }
      casts.flash = 0.02;
    } else if (e.what === 'orb') {
      works.move('right', [POSES.fling, 0.17, 2000, 0.68], [POSES.ready, 0.24, 170, 0.62]);
      hand.push(-0.9, 1.3, -9.5, -3);
      hand.flick(7);
      const from = palm(), way = new Vector3(0, 0, -1).applyQuaternion(hand.eye!.quaternion);
      this.explode(from, 260, 7, me.y, way);
      // Threads that it drags out of the hand with it.
      for (let i = 0; i < 24 * sparks.ink.much * sparks.much; i++) sparks.ink.strand(from, round(b).multiplyScalar(2.2).addScaledVector(way, chance(9, 24)), H, { life: 0.5, drag: 3, size: 0.2, tail: 0.1, fold: 0.5 });
      works.lucid.shock(from, 5, 0.5, 0.25, way.clone());
      casts.light(from, H.main, 0.8, 6, 0.25);
      casts.shake = 0.35;
      this.grown = 0;
    } else if (e.what === 'gulp') {
      const to = w.powers.orb.out.toSorted((p, q) => at.distanceToSquared(a.copy(p as unknown as Vector3)) - at.distanceToSquared(b.copy(q as unknown as Vector3)))[0];
      const home = to ? new Vector3(to.x + to.vx * 0.15, to.y + to.vy * 0.15, to.z + to.vz * 0.15) : at;
      for (let i = 0; i < 70 * sparks.much; i++) sparks.add(at, round(b).multiplyScalar(2), chance(0.12, 0.35), drop(H), IN, me.y, home);
      works.lucid.shock(at, 0.8, 0.4, 0.2);
    } else if (e.what === 'fold') {
      works.lucid.shock(at, 4.5, -0.7, 0.4);
      casts.light(at.clone(), H.main, 1.4, 9, 0.4);
    } else if (e.what === 'nova') {
      const big = 0.55 + 0.45 * Math.min(1.6, e.how), well = w.growth.now.well / PLAINLY.well, floor = w.space.floor(at.x, at.y + 0.1, at.z, 0.3);
      this.blast(at, 2600 * big, 36 * Math.sqrt(well), floor);
      this.explode(at, 320 * big, 14 * Math.sqrt(well), floor);
      sparks.ink.splash(at, 30 * big, 17 * Math.sqrt(well), H, { size: 1.4 });
      sparks.ring(at, 600, H, OUT, floor, 19 * Math.sqrt(well), 0.06);
      for (let i = 0; i < 70; i++) casts.bit(at, round(b).multiplyScalar(chance(14, 40)), chance(0.12, 0.35), chance(0.01, 0.024), drop(H), 1.7, chance(0.14, 0.34), 5);
      works.lucid.shock(at, 9 * Math.sqrt(well), 1.5, 0.5);
      works.lucid.shock(at, 5 * Math.sqrt(well), 1.1, 0.3);
      casts.light(at.clone(), H.main, 5 * big, 16, 0.55);
      relight(at, 4.5 + 2 * well);
      const near = Math.max(0, 1 - at.distanceTo(a.set(me.x, me.y + 1, me.z)) / 22);
      casts.flash = 0.05 + 0.1 * near;
      casts.shake = 0.3 + near;
      for (let i = 0; i < 4; i++) this.smoke.push({ at: at.clone().add(round(b).multiplyScalar(0.8)).setY(Math.max(floor, at.y - 1)), wide: chance(1.2, 2.2) * big, age: 0, life: chance(1.2, 2.2), much: 0.16 });
    } else if (e.what === 'summon') {
      const from = palm();
      this.sky = { at: at.clone(), open: 0, size: 1, on: true };
      works.move('right', [POSES.command, 0.2, 900, 0.5]);
      hand.push(0, 3.4, -1, 3);
      // It leaves the hand and goes up there.
      for (let i = 0; i < 700 * sparks.much; i++) sparks.add(from, round(b).multiplyScalar(chance(0.5, 4)).addScaledVector(UP, 4), chance(0.3, 0.7), drop(H), IN, me.y, at, chance(0, 0.2));
      for (let i = 0; i < 16 * sparks.ink.much; i++) sparks.ink.strand(from, round(b).multiplyScalar(3).addScaledVector(c.copy(at).sub(from).normalize(), chance(18, 42)), H, { life: 0.8, drag: 1.4, tail: 0.5 });
      casts.light(from, H.main, 0.8, 6, 0.3);
    } else if (e.what === 'seal') {
      if (this.sky) {
        this.sky.on = false;
        works.lucid.shock(this.sky.at, 7, 0.9, 0.35);
      } else {
        this.explode(palm(), 160, 2, me.y);
        this.grown = 0;
      }
      works.move('right', [POSES.chop, 0.14, 900, 0.7], [POSES.ready, 0.2, 170, 0.66]);
    } else if (e.what === 'meteor') {
      hand.push(chance(-0.3, 0.3), -2, -1.4, -1.6);
      sparks.ink.splash(at, 5, 9, H, { size: 1.6, life: 0.5 });
      works.lucid.shock(at, 4, 0.7, 0.25);
    } else if (e.what === 'meteorite') {
      const big = Math.sqrt(0.4 + 0.6 * e.how), floor = w.space.floor(at.x, at.y + 0.1, at.z, 0.2);
      this.blast(at, 520 * big, 26, floor, 0.5);
      this.explode(at, 90 * big, 10, floor, a.set(0, 0.45, 0).clone());
      sparks.ink.splash(at, 13 * big, 13, H, { way: UP, wide: 0.9, size: 1.3 });
      sparks.ring(at, 160, H, OUT, floor, 12, 0.05);
      for (let i = 0; i < 26; i++) casts.bit(at, round(b).setY(Math.abs(b.y) * 1.2).multiplyScalar(chance(8, 26)), chance(0.1, 0.3), chance(0.012, 0.026), drop(H), 1.6, chance(0.14, 0.34), 4.5, 6);
      works.lucid.shock(at, 5.5, 1.1, 0.35);
      casts.light(at.clone().setY(at.y + 0.6), H.main, 3.4 * big, 12, 0.4);
      relight(at, 4.4 * big);
      const near = Math.max(0, 1 - at.distanceTo(a.set(me.x, me.y + 1, me.z)) / 30);
      casts.shake = Math.max(casts.shake, 0.2 + near);
      casts.flash = Math.max(casts.flash, 0.06 * near);
      for (let i = 0; i < 2; i++) this.smoke.push({ at: at.clone().setY(floor), wide: chance(1.3, 2.3) * big, age: 0, life: chance(1.4, 2.6), much: 0.22 });
    }
  }
  /** Smoke with the glow still in it. */
  private readonly smoke: { at: Vector3; wide: number; age: number; life: number; much: number }[] = [];

  /** Where it floats over the palm, in the space of your hands. */
  private lies(hands: Hands, out: Vector3): Vector3 {
    const { right } = hands;
    right.bare(out);
    return out.add(c.set(-0.012, 0.062 + 0.02 * this.grown, -0.012).applyQuaternion(right.eye!.quaternion));
  }

  update(w: World, hands: Hands, casts: Casts, camera: PerspectiveCamera, dt: number, seconds: number, part: number): void {
    const { works: { sparks, lines } } = this;
    const { orb } = w.powers, me = w.player;
    const ink = sparks.ink.much * sparks.much;
    holes.length = 0;
    this.turn += dt * (1 + (orb.held?.full ?? 0) * 0.5);

    // --- In the hand ---
    const { held } = orb;
    // Seen from behind it lies in the world, over the hand of the body one sees.
    const { afar } = hands.right;
    if (held && (hands.right.root.visible || afar)) {
      // It swells past its size and settles, like something that struggles.
      const want = 0.25 + 0.75 * soft(held.full);
      this.grows += ((want - this.grown) * 190 - this.grows * 15) * Math.min(dt, 1 / 30);
      this.grown = Math.max(0.02, this.grown + this.grows * Math.min(dt, 1 / 30));
      const out = this.floats(hands, new Vector3()), at = afar ? out.clone() : this.lies(hands, new Vector3());
      const size = (afar ? 0.021 : HELD) * this.grown * Math.sqrt(w.growth.now.well / PLAINLY.well) * (0.96 + 0.05 * Math.sin(seconds * 23) * held.full);
      const lean = a.set(0.42 + 0.14 * Math.sin(seconds * 1.1), 1, 0.3 + 0.12 * Math.sin(seconds * 0.8)).normalize().applyQuaternion(camera.quaternion).clone();
      holes.push({ at, size, hand: !afar, bright: held.much * (0.55 + 0.5 * held.full), disk: soft(held.full * 1.3 - 0.15), sparks: 0.35 + 0.65 * held.full, axis: lean, turn: this.turn, seed: 0.3 });
      const k = held.full;
      hands.right.push(chance(-0.1, 0.1) * k, chance(-0.1, 0.12) * k, chance(-0.1, 0.1) * k);
      // Sparks come out of the dark from all sides, and some get away again.
      for (let n = sparks.rate(held.full < 1 ? 720 : 340, dt); n > 0; n--) {
        a.copy(out).addScaledVector(round(b), chance(0.25, 1.1));
        c.crossVectors(b, lean).multiplyScalar(chance(0.8, 2.2));
        sparks.add(a, c, chance(0.3, 0.8), drop(H), IN, me.y, 'right', 0, chance(0.5, 1.2));
      }
      for (let n = sparks.rate(170 * (0.3 + k), dt); n > 0; n--) {
        round(b);
        c.crossVectors(lean, b).normalize();
        sparks.add(a.copy(out).addScaledVector(b, 0.05), c.multiplyScalar(chance(0.5, 1.7)).addScaledVector(b, 0.5), chance(0.2, 0.7), drop(H), OUT, me.y, undefined, 0, chance(0.4, 0.9));
      }
      for (let n = sparks.rate(16 * ink * (1.4 - k), dt); n > 0; n--) {
        a.copy(out).addScaledVector(round(b), chance(0.2, 0.55));
        c.crossVectors(lean, b).multiplyScalar(1.6).addScaledVector(b, -1.5);
        sparks.ink.strand(a, c, H, { life: 0.4, drag: 2.6, size: 0.3, fold: 0.3 });
      }
      casts.steady = { at: out, color: H.main, power: (0.3 + 0.5 * k) * (0.9 + 0.1 * Math.sin(seconds * 37)), reach: 5 + 2 * k };
    } else this.grown = this.grows = 0;

    // --- On its way, and closing ---
    for (const h of this.seen.keys()) if (!orb.out.includes(h)) this.seen.delete(h);
    for (const h of orb.out) {
      let s = this.seen.get(h);
      if (!s) this.seen.set(h, (s = { turn: 0, seed: Math.random(), from: new Vector3(h.x, h.y, h.z), at: new Vector3() }));
      const shut = h.shut > 0 ? 1 - (h.shut - part) / SHUTS : 0, back = h.shut > 0 ? 0 : (1 - part) / 60;
      s.at.set(h.x - h.vx * back, h.y - h.vy * back, h.z - h.vz * back);
      s.turn += dt * (1.6 + 5 * shut);
      const well = wellOf(w, h), young = soft((h.t + part) / 13);
      // It takes one last breath, and then it is gone in itself.
      const swell = shut > 0 ? (shut < 0.3 ? 1 + 1.1 * soft(shut / 0.3) : 2.1 * (1 - soft((shut - 0.3) / 0.7)) + 0.06) : 1;
      const size = (0.018 + (THROWN * (0.55 + 0.45 * h.size) * Math.sqrt(well / PLAINLY.well) - 0.018) * young) * swell;
      const axis = a.set(Math.sin(s.seed * 9 + s.turn * 0.25) * 0.5, 1, Math.cos(s.seed * 7 + s.turn * 0.2) * 0.5).addScaledVector(b.copy(camera.position).sub(s.at).normalize(), 0.45).normalize().clone();
      holes.push({ at: s.at.clone(), size, hand: false, bright: h.much * (1 + 0.8 * shut) * (1 + 0.05 * Math.min(8, h.ate)), disk: 0.45 + 0.55 * young * (1 - shut), sparks: 1, axis, turn: s.turn, seed: s.seed });
      // What it takes along: dust and light out of the street, and out of whoever it pulls.
      for (let n = sparks.rate(shut > 0 ? 3600 * (1 - shut) : 1500, dt); n > 0; n--) {
        a.copy(s.at).addScaledVector(round(b), well * chance(0.25, 1));
        c.crossVectors(b, axis).multiplyScalar(4);
        const to = shut > 0 ? s.at.clone() : s.at.clone().addScaledVector(b.set(h.vx, h.vy, h.vz), 0.28);
        sparks.add(a, c, shut > 0 ? Math.max(0.12, (h.shut / 60) * chance(0.5, 1)) : 0.3, drop(H), IN, -99, to, 0, chance(0.6, 1.4));
      }
      if (shut === 0) for (let n = sparks.rate(50 * ink, dt); n > 0; n--) {
        round(b);
        a.copy(s.at).addScaledVector(b, 0.45);
        sparks.ink.strand(a, c.crossVectors(b, axis).multiplyScalar(4.5).addScaledVector(b.set(h.vx, h.vy, h.vz), 0.25), H, { life: 0.55, drag: 3.4, size: 0.5 });
      } else for (let n = sparks.rate(60 * ink * (1 - shut), dt); n > 0; n--) {
        round(b);
        a.copy(s.at).addScaledVector(b, well * chance(0.35, 0.8));
        sparks.ink.strand(a, c.crossVectors(b, axis).multiplyScalar(5).addScaledVector(b, -9), H, { life: 0.3, drag: 2.4, size: 0.9 });
      }
      for (const p of w.people) {
        if (p.gone || p.aboard || (p.down && !p.limp) || middle(p, b).distanceTo(s.at) > well) continue;
        for (let n = sparks.rate(420, dt); n > 0; n--) sparks.add(a.copy(b).add(c.set(chance(-0.25, 0.25), chance(-0.6, 0.6), chance(-0.25, 0.25))), round(c), chance(0.2, 0.45), drop(H), IN, -99, s.at.clone());
      }
      casts.steady = { at: s.at.clone(), color: H.main, power: 1.3 + 1.6 * shut, reach: 9 };
    }

    // --- In the sky ---
    const { sky } = orb;
    if (sky && this.sky) {
      this.sky.on = true;
      b.set(sky.from.x, sky.from.y, sky.from.z);
      // It glides over to where it's needed, and jumps when that is far.
      if (b.distanceTo(this.sky.at) > 25) this.sky.at.copy(b);
      else this.sky.at.lerp(b, 1 - Math.exp(-dt * 9));
      // Far off it is larger, so that it always fills as much of the view. Under a low roof it is small.
      this.sky.size = Math.min(7, Math.max(OPEN, b.distanceTo(camera.position) * 0.052)) * Math.min(1, Math.max(0.1, (sky.from.y - sky.y) / 12));
    } else if (this.sky) this.sky.on = false;
    if (this.sky) {
      const o = this.sky;
      o.open = Math.max(0, Math.min(1, o.open + dt * (o.on ? 3.4 : -4)));
      if (!o.on && o.open === 0) this.sky = null;
      else {
        const k = soft(o.open) * (1 + 0.12 * Math.sin(o.open * Math.PI));
        const axis = new Vector3(0.15 * Math.sin(seconds * 0.6), 1, 0.15 * Math.cos(seconds * 0.5)).addScaledVector(b.copy(camera.position).sub(o.at).setY(0).normalize(), 0.3).normalize();
        holes.push({ at: o.at.clone(), size: o.size * k, hand: false, bright: 1.15, disk: k, sparks: 1, axis, turn: this.turn * 0.55, seed: 0.7 });
        for (let n = sparks.rate(900 * k, dt); n > 0; n--) {
          a.copy(o.at).addScaledVector(round(b), o.size * chance(5, 11));
          sparks.add(a, c.crossVectors(b, axis).multiplyScalar(3.5 * o.size), chance(0.3, 0.8), drop(H), IN, -99, o.at.clone(), 0, 1.4 * o.size);
        }
        casts.steady = { at: o.at.clone().addScaledVector(UP, -2), color: H.main, power: 2.2 * k, reach: 26 };
      }
    }

    // --- Where they come down ---
    this.marked += ((sky?.found ? 1 : 0) - this.marked) * (1 - Math.exp(-dt * 10));
    this.mark.visible = this.marked > 0.02;
    if (this.mark.visible) {
      if (sky) this.mark.position.lerp(a.set(sky.x, sky.y + 0.06, sky.z), this.marked < 0.2 ? 1 : 1 - Math.exp(-dt * 14));
      const u = this.mark.material.uniforms;
      this.mark.scale.setScalar(3.4 * (1.5 - 0.5 * this.marked));
      u.much.value = this.marked;
      u.time.value = seconds;
    }

    // --- Rocks ---
    for (const m of this.was.keys()) if (!orb.rocks.includes(m)) this.was.delete(m);
    const shown = orb.rocks.slice(0, ROCKS);
    this.rocks.count = this.fire.count = shown.length;
    this.rocks.visible = this.fire.visible = shown.length > 0;
    if (this.rocks.visible) {
      const spin = new Quaternion(), put = new Matrix4();
      shown.forEach((m, i) => {
        const at = new Vector3(m.x, m.y, m.z).addScaledVector(c.set(m.dx, m.dy, m.dz), (part - 1) * (38 / 60)), way = c.clone();
        const luck = (m.id * 0.618) % 1, far = at.distanceTo(camera.position), size = Math.min(2.1, Math.max(ROCK, far * 0.024)) * (0.6 + 0.7 * luck) * soft((m.t + part) / 5), large = Math.sqrt(size / ROCK);
        spin.setFromAxisAngle(a.set(luck - 0.5, 0.6, 0.5 - luck).normalize(), seconds * (4 + 5 * luck) + m.id);
        this.rocks.setMatrixAt(i, put.compose(at, spin, b.set(size * (0.8 + 0.4 * luck), size, size * (1.2 - 0.3 * luck))));
        const last = this.was.get(m) ?? at.clone();
        // Far off it is drawn larger than it is, like the hole it came from, or one would see a dot.
        const tail = Math.min(1, (m.t + part) * 0.63 / (8 * Math.max(0.1, size)));
        this.fire.setMatrixAt(i, put.compose(at, spin.setFromUnitVectors(UP, c.copy(way).negate()), b.set(size, size * (0.25 + 0.75 * tail), size)));
        // Fire that lags behind it, in ropes.
        for (const [n, thick, long] of [[0, 0.34, 3], [1, 0.2, 5.2], [2, 0.11, 7.5]] as const) lines.add((t, out) => {
          const k = 1 - t, l = k * Math.min(long * large, (m.t + part) * 0.62);
          out.copy(at).addScaledVector(way, -l);
          out.x += Math.sin(l * 1.9 + seconds * 31 + n * 2 + luck * 9) * 0.11 * k;
          out.y += Math.cos(l * 2.3 + seconds * 27 + n * 3) * 0.09 * k;
          out.z += Math.sin(l * 2.1 + seconds * 29 + n * 4) * 0.11 * k;
        }, n === 1 ? H.far : n === 2 ? H.near : H.main, (t) => thick * (0.1 + 0.9 * t) * large, (t) => level.value * (n === 0 ? 1.7 : 1.3) * t, 0.55);
        for (let n = sparks.rate(far < 45 ? 900 : 450, dt); n > 0; n--) {
          a.lerpVectors(last, at, Math.random()).addScaledVector(round(b), size * 0.8);
          sparks.add(a, b.multiplyScalar(1.4).addScaledVector(way, chance(2, 12)), chance(...EMBER.life), drop(H), EMBER, -99, undefined, 0, chance(0.7, 1.8) * large);
        }
        for (let n = sparks.rate(24 * ink, dt); n > 0; n--) sparks.ink.strand(a.lerpVectors(last, at, Math.random()), round(b).multiplyScalar(1.5).addScaledVector(way, chance(9, 20)), H, { life: 0.7, drag: 2.4, size: 2.2 });
        this.was.set(m, at);
      });
      for (const o of [this.rocks, this.fire]) {
        o.instanceMatrix.needsUpdate = true;
        o.material.uniforms.time.value = seconds;
      }
    }
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const o = this.smoke[i], k = (o.age += dt) / o.life;
      if (k >= 1) this.smoke.splice(i, 1);
      else {
        const wide = o.wide * (0.6 + 0.8 * Math.sqrt(k)), hot = 0.9 * (1 - k) ** 3 * level.value;
        clouds.push({ at: [o.at.x, o.at.y - 0.1, o.at.z], shape: 'column', wide: wide * 0.8, high: wide * 1.5, much: o.much * (1 - k) * soft(k * 8), glow: [H.main.r * hot, H.main.g * hot, H.main.b * hot], seed: o.life * 7 });
      }
    }
  }
}

/** Black stone with fire in its cracks, and white hot where the air meets it. */
function rockPaint(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { time: { value: 0 }, level, lead: { value: H.main }, deep: { value: H.near } },
    vertexShader: /* glsl */ `
      varying vec3 vLocal, vN;
      float bump(vec3 p) { return sin(p.x * 3.1 + sin(p.y * 2.7)) * sin(p.y * 3.7 + 1.3) * sin(p.z * 2.9 + sin(p.x * 3.3)) + 0.5 * sin(p.x * 7.3 + p.z * 5.1) * sin(p.y * 6.7); }
      void main() {
        vec3 p = position * (1.0 + 0.22 * bump(position * 1.6));
        vLocal = position;
        vN = normalize(mat3(instanceMatrix) * normal);
        vec4 at = modelMatrix * instanceMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (at.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time, level;
      uniform vec3 lead, deep;
      varying vec3 vLocal, vN;
      void main() {
        vec3 p = vLocal * 2.6;
        p += 0.7 * sin(p.yzx * 1.9 + vec3(1.0, 4.0, 2.0));
        float n = abs(sin(p.x * 1.7) * sin(p.y * 2.1) + sin(p.z * 1.9) * sin(p.x * 2.6 + 1.0)), fine = abs(sin(p.y * 5.3 + p.x * 3.0) * sin(p.z * 4.9));
        float crack = smoothstep(0.34, 0.02, n) + 0.55 * smoothstep(0.16, 0.0, fine);
        vec3 c = vec3(0.012, 0.01, 0.011) + deep * 0.12 * (1.0 - n);
        c += lead * crack * (1.9 + 0.5 * sin(time * 19.0 + p.x * 3.0)) * level;
        // The side that goes first burns.
        c += (lead * 1.5 + vec3(0.5, 0.18, 0.02)) * pow(max(0.0, -vN.y), 3.0) * level;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

/** The fire around it: tongues that run up behind, thinner the farther they are. It has depth, so that the hole it came out of stays behind it. */
function firePaint(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { time: { value: 0 }, level, lead: { value: H.main }, deep: { value: H.near } }, side: DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      varying float vLuck;
      void main() {
        vLocal = position;
        vLuck = float(gl_InstanceID) * 1.7;
        vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (at.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time, level;
      uniform vec3 lead, deep;
      varying vec3 vLocal;
      varying float vLuck;
      void main() {
        float k = clamp((vLocal.y + 0.9) / 8.9, 0.0, 1.0), a = atan(vLocal.z, vLocal.x), y = vLocal.y;
        float n = 0.5 + 0.22 * sin(a * 3.0 + y * 1.3 - time * 19.0 + vLuck) + 0.18 * sin(a * 5.0 - y * 2.1 - time * 27.0 + vLuck * 2.0) + 0.14 * sin(a * 9.0 + y * 3.9 - time * 41.0);
        // Open in front, where one sees the rock, and then more and more gaps.
        float least = 0.22 + 0.66 * k + 0.6 * smoothstep(0.2, 0.0, k);
        if (n < least) discard;
        float body = smoothstep(least, least + 0.3, n);
        vec3 c = mix(lead * 1.9 + vec3(0.35, 0.1, 0.0), lead * 1.6, smoothstep(0.1, 0.35, k));
        c = mix(c, deep * 1.1, smoothstep(0.35, 0.95, k));
        gl_FragColor = vec4(c * (0.4 + 0.9 * body) * level, 1.0);
      }`,
  });
}

/** The ring on the ground that says where to stand, and where not to. */
function markPaint(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { time: { value: 0 }, much: { value: 0 }, level, lead: { value: H.main }, deep: { value: H.near } },
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = position.xz;
        vec4 at = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (at.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time, much, level;
      uniform vec3 lead, deep;
      varying vec2 vAt;
      void main() {
        float r = length(vAt), a = atan(vAt.y, vAt.x);
        if (r > 1.0) discard;
        // Two thin rings, the outer one in arcs that turn, and arms that run inward.
        float outer = smoothstep(0.022, 0.006, abs(r - 0.95)) * smoothstep(-0.1, 0.05, sin(a * 4.0 + time * 1.7));
        float inner = smoothstep(0.016, 0.004, abs(r - 0.86 + 0.02 * sin(time * 5.0)));
        float arms = smoothstep(0.55, 1.0, sin(a * 5.0 - log(r + 0.04) * 7.0 + time * 6.0)) * smoothstep(0.84, 0.35, r) * smoothstep(0.02, 0.3, r);
        float dark = smoothstep(0.95, 0.1, r) * 0.4;
        vec3 c = lead * (outer * 1.5 + inner * 0.9 + arms * 0.2) + deep * arms * 0.1;
        float cover = max(dark, max(outer, inner) * 0.9);
        gl_FragColor = vec4(c * level, cover) * much;
      }`,
  });
}
