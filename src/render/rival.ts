import { Color, Vector3, type PerspectiveCamera } from 'three';
import { LAST, openTo, RIVAL_BURST, RIVAL_POUR, RIVAL_SLAM, SLIPS, SPENT, type Rival as Rules } from '../sim/rival.ts';
import type { Happening, World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { drop, INKS } from './ink.ts';
import { Ribbons, Shards } from './light-lines.ts';
import { ACTS, STAND, type Crowd, type Stance } from './people.ts';
import { relight } from './relit.ts';
import type { Manner, Sparks } from './sparks.ts';

/** Everything that Mako does is this blue, and nothing of yours is. */
const OWN = INKS.mako;
const BLUE = new Color(0x1f5bff);
const EDGE = new Color(0x7fd0ff);
const WHITE = new Color(0xeaf4ff);
const DUST = new Color(0x8b93a8);

// Blue is the darkest of the neons to the eye, so it gets more light than yours do.
const SHOT: Manner = { life: [0.3, 1.2], size: 0.0085, speed: 1, drag: 3, fall: 0.6, stray: 0.16, flicker: 0.12, hot: 0, glow: 1.7, neon: true };
const LOOSE: Manner = { life: [0.6, 1.8], size: 0.0065, speed: 1, drag: 1.6, fall: -0.25, stray: 0.25, flicker: 0.3, hot: 0, glow: 1.6, neon: true };
/** Into the hands, while they fill. */
const DRAWN: Manner = { life: [0.25, 0.45], size: 0.0075, speed: 1, drag: 0.4, fall: 0, stray: 0.06, flicker: 0.1, hot: 0.2, glow: 1.7, neon: true };
const FALLS: Manner = { life: [0.8, 1.9], size: 0.0065, speed: 1, drag: 0.9, fall: 3.4, stray: 0.04, flicker: 0.5, hot: 0, glow: 1.2, neon: true };

// --- How Mako stands while doing it ---
const S = (o: Partial<Stance>): Stance => ({ ...STAND, haste: 13, ...o });
const AIR: Stance['feet'] = [[0.02, 0.26, 0.12], [0, 0.02, 0.24]];
const POSES = {
  /** Hands at the sides and open, the weight on one leg. It looks like waiting for a train. */
  waits: S({ handR: [0.26, 0.86, -0.06], handL: [-0.26, 0.86, -0.06], lean: -0.02, nod: 0.04, loose: 1, haste: 5 }),
  ready: S({ handR: [0.3, 1.08, -0.3], handL: [-0.24, 1.2, -0.38], lean: 0.12, nod: 0.02, hunch: 0.15, sink: 0.07, loose: 0.1, haste: 9 }),
  hover: S({ handR: [0.42, 0.92, -0.12], handL: [-0.42, 0.98, -0.14], lean: 0.1, nod: 0.1, feet: AIR, haste: 7 }),
  /** One fist behind the hip, the other arm out to measure. */
  strike: S({ handR: [0.3, 1.02, 0.26], handL: [-0.06, 1.42, -0.52], lean: 0.3, nod: -0.12, hunch: 0.5, sink: 0.15, back: 1 }),
  strikes: S({ handR: [0.04, 1.66, -0.6], handL: [-0.3, 1.0, 0.24], lean: -0.2, nod: -0.5, sink: 0.05, feet: [[0, 0.42, 0.62], [0, 0.3, 0.3]], haste: 34 }),
  /** Both hands drawn in to the chest around something, and out. */
  burst: S({ handR: [0.09, 1.24, -0.2], handL: [-0.09, 1.16, -0.2], lean: -0.12, nod: 0.18, hunch: 0.8, sink: 0.13, back: 0.8 }),
  bursts: S({ handR: [0.12, 1.42, -0.62], handL: [-0.12, 1.4, -0.62], lean: 0.34, nod: -0.16, sink: 0.07, haste: 40 }),
  /** One arm up and back, like somebody about to open a tap overhead. */
  pour: S({ handR: [0.3, 1.86, 0.02], handL: [-0.12, 1.2, -0.42], lean: -0.1, nod: 0, sink: 0.04 }),
  pours: S({ handR: [0.1, 1.44, -0.64], handL: [0.02, 1.36, -0.44], lean: 0.24, nod: -0.02, hunch: 0.3, sink: 0.1, haste: 22 }),
  slam: S({ handR: [0.18, 2.02, -0.06], handL: [-0.18, 2.02, -0.06], lean: -0.18, nod: 0.3, feet: [[0.02, 0.4, 0.2], [0, 0.34, 0.3]] }),
  slams: S({ handR: [0.14, 1.0, -0.5], handL: [-0.14, 1.0, -0.5], lean: 0.8, nod: -0.2, feet: [[0.03, 0.34, 0.1], [-0.03, 0.3, 0.16]], haste: 34 }),
  /** Down on one knee, a hand on the ground. */
  lands: S({ handR: [0.1, 0.62, -0.5], handL: [-0.34, 1.08, 0.1], lean: 0.62, nod: -0.25, sink: 0.4, haste: 20 }),
  rests: S({ handR: [0.3, 0.98, -0.16], handL: [-0.3, 0.98, -0.16], lean: 0.22, nod: 0.05, sink: 0.08 }),
  palm: S({ handR: [0.1, 1.5, -0.6], handL: [-0.3, 0.96, 0.02], lean: 0.04, nod: 0.02, sink: 0.05, haste: 24 }),
  /** Nothing left: hands on the knees, and the head hangs. */
  spent: S({ handR: [0.15, 0.76, -0.34], handL: [-0.15, 0.76, -0.34], lean: 0.72, nod: 0.34, hunch: 0.6, sink: 0.17, haste: 8 }),
  beaten: S({ handR: [0.2, 0.82, -0.1], handL: [-0.02, 1.02, -0.18], lean: 0.24, nod: 0.3, hunch: 0.3, sink: 0.04, haste: 4 }),
  falls: S({ handR: [0.6, 1.5, -0.1], handL: [-0.6, 1.5, -0.1], lean: -0.5, nod: -0.2, feet: [[0.05, 0.1, -0.2], [-0.05, 0.02, -0.14]], haste: 5 }),
} as const;

const [a, b, c, side, over, way] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const UP = new Vector3(0, 1, 0);
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
/** Every sixth in the paler blue, or the deep one gets lost against the night. */
const pick = (): Color => (Math.random() < 0.17 ? OWN.far : drop(OWN));

interface Wave { at: Vector3; age: number; life: number; far: number; flat: boolean; way: Vector3; much: number }
interface Trail { points: Vector3[]; age: number }

/** What Mako looks like from where you stand: the moves, the light that warns you of them, and what is left without focus. */
export class Rival {
  readonly lines = new Ribbons();
  readonly shards = new Shards();
  private readonly waves: Wave[] = [];
  private trail: Trail | null = null;
  private readonly sparks: Sparks;
  private readonly shock: (at: Vector3, far: number, much: number, life: number, way?: Vector3 | null) => void;
  /** Where Mako waits for you: a light over the roof that can be seen from half the city. */
  beacon: { x: number; y: number; z: number } | null = null;
  private who = 0;
  private glow = 0;

  constructor(sparks: Sparks, shock: Rival['shock']) {
    this.sparks = sparks;
    this.shock = shock;
  }

  reset(): void {
    this.waves.length = 0;
    this.trail = null;
    ACTS.clear();
    this.who = 0;
  }

  private stance(w: World, r: Rules): Stance {
    const p = w.people[r.who - 1];
    if (r.state === 'waits') return POSES.waits;
    if (r.state === 'beaten') return POSES.beaten;
    if (r.state === 'leaves') return POSES.falls;
    if (r.does === 'spent') return POSES.spent;
    if (r.does === 'acts') return POSES[({ strike: 'strikes', burst: 'bursts', pour: 'pours', slam: 'slams' } as const)[r.move]];
    if (r.does === 'winds') return POSES[r.move];
    if (r.does === 'rests' && r.move === 'slam' && r.at < 20) return POSES.lands;
    if (r.does === 'rests' && r.move === 'burst' && r.at < 9) return POSES.bursts;
    if (r.palm > 0) return POSES.palm;
    if (r.flying && !p.grounded) return POSES.hover;
    return r.does === 'rests' ? POSES.rests : POSES.ready;
  }

  private across(to: Vector3): void {
    side.crossVectors(to, Math.abs(to.y) > 0.95 ? c.set(1, 0, 0) : UP).normalize();
    over.crossVectors(side, to);
  }

  private explode(at: Vector3, many: number, floor: number, fast: number, along?: Vector3): void {
    for (let i = 0; i < many * this.sparks.much; i++) {
      b.set(chance(-1, 1), chance(-0.7, 1), chance(-1, 1)).normalize().multiplyScalar(fast * chance(0.15, 1) ** 1.4);
      if (along) b.multiplyScalar(0.5).addScaledVector(along, fast * chance(0.1, 1.1));
      const late = i % 4 === 0;
      this.sparks.add(at, b, chance(...(late ? LOOSE : SHOT).life), pick(), late ? LOOSE : SHOT, floor, undefined, 0, 0.6 + 0.9 * Math.random() ** 2);
    }
    // A little ink among the sparks, where enough of them come.
    if (many >= 300) this.sparks.ink.splash(at, 4 + many / 60, fast * 0.8, OWN, { way: along, size: 0.6 + many / 2600, life: 0.7 });
  }

  happen(w: World, crowd: Crowd, casts: Casts): void {
    const r = w.rival;
    if (!r) return;
    const p = w.people[r.who - 1], body = crowd.bodies.get(r.who), palms = body?.palms;
    for (const e of w.happened) {
      const at = new Vector3(e.x, e.y, e.z);
      if (e.what === 'strikes') this.acts(w, r, e, palms, casts);
      else if (e.what === 'rises') {
        this.explode(at, 500, p.y, 5);
        this.wave(at.clone().setY(at.y + 0.06), 2.4, 0.35, true, UP, 1);
      } else if (e.what === 'quakes') {
        for (const [far, life] of [[RIVAL_SLAM, 0.42], [RIVAL_SLAM * 0.8, 0.52], [RIVAL_SLAM * 0.5, 0.62]] as const) this.wave(at.clone().setY(at.y + 0.08), far, life, true, UP, 2);
        this.sparks.ring(at.clone().setY(at.y + 0.1), 1500, OWN, SHOT, at.y, 19, 0.16);
        this.sparks.ink.splash(at.clone().setY(at.y + 0.3), 40, 12, OWN, { size: 1.1 });
        this.sparks.ring(at.clone().setY(at.y + 0.1), 600, EDGE, SHOT, at.y, 15, 0.5);
        this.sparks.ring(at.clone().setY(at.y + 0.1), 260, DUST, { ...LOOSE, neon: false, glow: 0.5 }, at.y, 8, 0.2);
        this.shock(at.clone().setY(at.y + 0.3), RIVAL_SLAM, 1.3, 0.45);
        casts.light(at.clone().setY(at.y + 0.8), BLUE, 3.4, 11, 0.5);
        casts.shake = Math.max(casts.shake, 1);
        relight(at, 5);
      } else if (e.what === 'broken' || e.what === 'clash') {
        this.explode(at, 1500, p.y, 9);
        for (let i = 0; i < 40; i++) casts.bit(at, b.set(chance(-1, 1), chance(-0.4, 1), chance(-1, 1)).multiplyScalar(chance(4, 12)), chance(0.06, 0.16), chance(0.004, 0.01), i % 3 ? EDGE : WHITE, 2, chance(0.2, 0.5), 3, 6);
        this.shock(at, e.what === 'clash' ? 7 : 4, 1.2, 0.35);
        this.wave(at, e.what === 'clash' ? 4 : 2, 0.3, false, a.set(w.player.x - p.x, 0, w.player.z - p.z).normalize(), 2);
        casts.light(at, EDGE, 3, 9, 0.35);
        casts.flash = Math.max(casts.flash, e.what === 'clash' ? 0.16 : 0.06);
      } else if (e.what === 'parry') {
        this.explode(at, 260, p.y, 5);
        this.wave(at, 0.9, 0.25, false, a.set(w.player.x - p.x, 0, w.player.z - p.z).normalize(), 1.6);
      } else if (e.what === 'halted') {
        this.wave(at, 0.5, 0.3, false, a.set(w.player.x - p.x, 0, w.player.z - p.z).normalize(), 1.5);
        this.explode(at, 40, p.y, 2);
      } else if (e.what === 'returns') {
        this.explode(at, 300, p.y, 9, a.set(w.player.x - p.x, 0, w.player.z - p.z).normalize().clone());
        this.shock(at, 2, 0.7, 0.25);
      } else if (e.what === 'spentout') {
        // All of it runs out of them at once, and down.
        for (let i = 0; i < 1400 * this.sparks.much; i++) {
          crowd.skinOf(p, a);
          this.sparks.add(a, b.set(chance(-1, 1), chance(0, 2.2), chance(-1, 1)), chance(...FALLS.life), pick(), FALLS, p.y);
        }
        casts.light(at, BLUE, 1.6, 6, 0.7);
      } else if (e.what === 'slip' || (e.what === 'caught' && e.who === r.who) || (e.what === 'rival' && e.how >= 0)) {
        this.explode(at, e.what === 'caught' ? 500 : 1600, at.y - 1.2, 8);
        this.wave(at, 3, 0.5, false, a.set(w.player.x - at.x, 0, w.player.z - at.z).normalize(), 1.6);
        casts.light(at, BLUE, 2.4, 9, 0.6);
      }
    }
  }

  private wave(at: Vector3, far: number, life: number, flat: boolean, to: Vector3, much: number): void {
    this.waves.push({ at, far, life, flat, way: to.clone(), much, age: 0 });
  }

  /** The moment a move lets go. */
  private acts(w: World, r: Rules, e: Happening, palms: readonly [Vector3, Vector3] | undefined, casts: Casts): void {
    const p = w.people[r.who - 1];
    way.set(r.dx, r.dy, r.dz).normalize();
    const from = palms ? palms[0].clone() : new Vector3(e.x, e.y, e.z);
    if (e.of === 'burst') {
      from.copy(new Vector3(e.x, e.y + 0.1, e.z)).addScaledVector(way, 0.55);
      this.across(way);
      for (let i = 0; i < 2000 * this.sparks.much; i++) {
        const q = 0.5 * Math.random() ** 0.7, t = Math.random() * 6.283;
        b.copy(way).addScaledVector(side, Math.cos(t) * q).addScaledVector(over, Math.sin(t) * q).normalize().multiplyScalar(chance(9, 36) * (1 - q * 0.7));
        this.sparks.add(a.copy(from).addScaledVector(b, chance(0, 0.02)), b, chance(...SHOT.life), pick(), SHOT, p.y, undefined, 0, 0.6 + 1.2 * Math.random() ** 2);
      }
      for (let i = 0; i < 60; i++) {
        const q = 0.46 * Math.random(), t = Math.random() * 6.283;
        casts.bit(from, b.copy(way).addScaledVector(side, Math.cos(t) * q).addScaledVector(over, Math.sin(t) * q).multiplyScalar(chance(14, 34)), chance(0.1, 0.24), chance(0.008, 0.016), pick(), 1.8, chance(0.12, 0.34), 4);
      }
      this.sparks.ink.splash(from, 46, 30, OWN, { way, wide: 0.33, size: 0.9, life: 0.55 });
      for (const k of [0.45, 0.75, 1]) this.wave(from.clone(), RIVAL_BURST * k, 0.2 + 0.16 * k, false, way, 2.2);
      this.shock(from, RIVAL_BURST, 1, 0.28, way.clone());
      casts.light(a.copy(from).addScaledVector(way, 1.5).clone(), BLUE, 2.6, 11, 0.35);
      relight(a.copy(from).addScaledVector(way, 4), 4);
    } else if (e.of === 'strike') {
      this.trail = { points: [], age: 0 };
      this.explode(from, 500, p.y, 9, way.clone().negate());
      this.shock(from, 4, 0.9, 0.25, way.clone());
    } else if (e.of === 'slam') this.trail = { points: [], age: 0 };
  }

  update(w: World, crowd: Crowd, casts: Casts, camera: PerspectiveCamera, dt: number, seconds: number): void {
    const r = w.rival;
    const { lines, shards, sparks } = this;
    lines.begin(camera);
    shards.begin();
    casts.other = null;
    if (this.who !== (r?.who ?? 0)) {
      ACTS.delete(this.who);
      this.who = r?.who ?? 0;
    }
    const p = r && r.state !== 'gone' ? w.people[r.who - 1] : null;
    const palms = p && crowd.bodies.get(p.id)?.palms;
    if (r && p && !p.gone && palms) {
      ACTS.set(r.who, this.stance(w, r));
      const [right, left] = palms;
      const k = Math.min(1, r.at / Math.max(1, r.lasts));
      const winds = r.state === 'fights' && r.does === 'winds', acts = r.state === 'fights' && r.does === 'acts';
      const full = r.state === 'fights' && !p.limp ? r.focus : 0;
      way.set(r.dx, r.dy, r.dz);
      if (way.lengthSq() > 0) way.normalize();
      // The hands burn as bright as there is focus left in them, and the warning is brighter than all of it.
      const want = winds ? 0.6 + 1.9 * k * k : acts ? 2.2 : openTo(r) ? 0 : 0.2 + 0.3 * full;
      this.glow += (want - this.glow) * Math.min(1, dt * 18);
      const g = this.glow;
      if (r.state === 'fights' && !p.limp && g > 0.02) for (const [i, palm] of [right, left].entries()) {
        const much = winds && (r.move === 'strike' || r.move === 'pour') && i === 1 ? 0.25 : 1;
        shards.add(palm, UP, 0.035 + 0.05 * g * much, 0.03 + 0.04 * g * much, EDGE, 0.9 * g * much);
        for (let n = 0; n < 2; n++) this.ring(palm, camera.position.clone().sub(palm).normalize(), (0.07 + 0.05 * n) * (0.6 + g * 0.5 * much), BLUE, 0.006 + 0.004 * g, 1.4 * g * much);
        for (let n = sparks.rate(40 + 130 * g * much, dt); n > 0; n--) sparks.add(palm, b.set(chance(-1, 1), chance(-0.3, 1.2), chance(-1, 1)).multiplyScalar(0.5), chance(0.3, 0.9), pick(), LOOSE, p.y);
      }
      // A little of it always lies on their shoulders, or nobody would see them at night.
      casts.other = { at: a.set(p.x, p.y + 2.1, p.z).addScaledVector(b.set(camera.position.x - p.x, 0, camera.position.z - p.z).normalize(), 0.9).clone(), color: EDGE, power: 0.28, reach: 3.2 };
      if (winds) this.warns(r, p, right, left, k, dt, casts, seconds);
      if (acts && r.move === 'pour') this.pours(w, r, p, right, dt, casts, seconds);
      if (r.palm > 0) {
        // The same still air in front of the hand that bullets hang in for you.
        b.set(w.player.x - right.x, 0, w.player.z - right.z).normalize();
        const on = Math.min(1, r.palm / 12), beat = (seconds * 1.4) % 1;
        a.copy(right).addScaledVector(b, 0.3);
        for (const q of [beat, (beat + 0.33) % 1, (beat + 0.66) % 1]) this.ring(a, b, 0.12 + q * 0.5, EDGE, 0.006, 1.3 * (1 - q) * on);
        for (let i = 0; i < r.caught; i++) {
          this.across(b);
          const t = i * 2.4, l = 0.1 + 0.05 * i;
          shards.add(c.copy(a).addScaledVector(b, 0.3).addScaledVector(side, Math.cos(t) * l).addScaledVector(over, Math.sin(t) * l).clone(), b, 0.07, 0.02, WHITE, 2);
        }
      }
      if (r.state === 'fights' && openTo(r)) {
        // Drips, and comes back in the last third.
        const back = Math.max(0, (r.at / SPENT - 0.7) / 0.3);
        for (let n = sparks.rate(320 * (1 - back), dt); n > 0; n--) sparks.add(crowd.skinOf(p, a), b.set(0, 0, 0), chance(...FALLS.life), pick(), FALLS, p.y);
        // How long it lasts is the ring around their feet, which closes.
        const at = new Vector3(p.x, p.y + 0.07, p.z), left = 1 - r.at / SPENT;
        this.ring(at, UP, 0.25 + 1.9 * left, EDGE, 0.03, 1.8, 2);
        this.ring(at, UP, 2.15, BLUE, 0.014, 0.8, 2);
        if (back > 0) this.draws(crowd.bodies.get(p.id)!.head, 260 * back, dt, p.y);
      }
      if (r.state === 'slips') {
        // Everything they are goes up and out of here.
        const k = r.t / SLIPS, on = crowd.skinOf(p, a).clone();
        for (let n = sparks.rate(60 + 1500 * k * k, dt); n > 0; n--) sparks.add(crowd.skinOf(p, a), b.set(chance(-0.6, 0.6), chance(0.8, 3.5) * (0.4 + k), chance(-0.6, 0.6)), chance(...LOOSE.life), pick(), LOOSE, p.y - 1);
        casts.other = { at: on.setY(on.y + 0.5), color: BLUE, power: 0.4 + 2 * k, reach: 4 + 4 * k };
      }
      // What flies leaves a trail.
      if (r.flying && !p.grounded && r.state === 'fights') for (let n = sparks.rate(220, dt); n > 0; n--) sparks.add(a.set(p.x + chance(-0.2, 0.2), p.y + chance(0, 0.4), p.z + chance(-0.2, 0.2)), b.set(chance(-0.5, 0.5), chance(-2, -0.4), chance(-0.5, 0.5)), chance(...LOOSE.life), pick(), LOOSE, p.y - 6);
      if (acts && (r.move === 'strike' || r.move === 'slam') && this.trail) {
        this.trail.age = 0;
        this.trail.points.unshift(a.set(p.x, p.y + 1.15, p.z).clone());
        if (this.trail.points.length > 26) this.trail.points.pop();
        for (let n = sparks.rate(1500, dt); n > 0; n--) sparks.add(crowd.skinOf(p, a), b.set(chance(-1, 1), chance(-0.5, 1), chance(-1, 1)).addScaledVector(way, -3), chance(...SHOT.life), pick(), SHOT, p.y);
        casts.other = { at: a.set(p.x, p.y + 1.2, p.z).clone(), color: BLUE, power: 0.8, reach: 6 };
      }
    } else if (this.who) ACTS.delete(this.who);

    if (this.beacon) {
      const { x, y, z } = this.beacon;
      for (const turn of [0, 2.1, 4.2]) lines.add((t, out) => {
        const q = t * 9 + turn + seconds * 0.7, wide = 2.4 * (1 - t);
        out.set(x + Math.cos(q) * wide, y + 1 + t * 130, z + Math.sin(q) * wide);
      }, turn === 0 ? EDGE : BLUE, (t) => 0.5 * (1 - t) + 0.1, (t) => 1.5 * (1 - t) ** 1.5, 0.2, 0.02, -seconds);
    }
    if (this.trail) {
      const { points } = this.trail;
      this.trail.age += dt;
      const left = 1 - this.trail.age / 0.35;
      if (left <= 0) this.trail = null;
      else if (points.length > 2) for (const [x, y, color, wide] of [[0, 0, BLUE, 0.3], [0.2, 0.3, EDGE, 0.09], [-0.2, 0.25, EDGE, 0.09], [0.14, -0.5, BLUE, 0.14], [-0.14, -0.45, BLUE, 0.14], [0, 0.55, EDGE, 0.06]] as const) lines.add((t, out) => {
        const q = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(q));
        out.lerpVectors(points[i], points[i + 1], q - i).add(c.set(x, y, 0));
      }, color, (t) => wide * (1 - t) * left, (t) => 2.8 * (1 - t) * left, 0.5, 0.4, -seconds * 6);
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const o = this.waves[i];
      o.age += dt;
      const k = o.age / o.life;
      if (k >= 1) {
        this.waves.splice(i, 1);
        continue;
      }
      const q = 1 - (1 - k) ** 2.2;
      if (o.flat || o.much < 2.2) this.ring(o.at, o.way, 0.2 + o.far * q, i % 2 ? EDGE : BLUE, 0.05 * (1 - k) + 0.008, o.much * (1 - k) ** 1.3, 3);
      // A burst widens as it goes.
      else this.ring(a.copy(o.at).addScaledVector(o.way, o.far * q * 0.8).clone(), o.way, 0.15 + o.far * q * 0.42, i % 2 ? EDGE : BLUE, 0.05 * (1 - k) + 0.01, o.much * (1 - k) ** 1.3, 3);
    }
    lines.end();
    shards.end();
  }

  /** In arcs, since one line has too few corners for a large circle. */
  private ring(at: Vector3, to: Vector3, wide: number, color: Color, thick: number, much: number, arcs = 1): void {
    const u = new Vector3().crossVectors(to, Math.abs(to.y) > 0.95 ? c.set(1, 0, 0) : UP).normalize(), v = new Vector3().crossVectors(u, to);
    for (let i = 0; i < arcs; i++) this.lines.add((t, out) => {
      const q = ((i + t) / arcs) * Math.PI * 2;
      out.copy(at).addScaledVector(u, Math.cos(q) * wide).addScaledVector(v, Math.sin(q) * wide);
    }, color, () => thick, () => much, 0.4);
  }

  /** Sparks out of the air around a place, into it. */
  private draws(to: Vector3, many: number, dt: number, floor: number): void {
    for (let n = this.sparks.rate(many, dt); n > 0; n--) {
      b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize();
      const life = chance(...DRAWN.life), far = chance(0.5, 1.3);
      this.sparks.add(a.copy(to).addScaledVector(b, far), b.multiplyScalar((-far / life) * 1.1), life, pick(), DRAWN, floor - 1);
    }
  }

  /** Each move has a warning with a shape of its own, which says where not to be. */
  private warns(r: Rules, p: { x: number; y: number; z: number }, right: Vector3, left: Vector3, k: number, dt: number, casts: Casts, seconds: number): void {
    const { lines, shards } = this;
    const set = r.at >= r.lasts - 9;
    const color = set ? WHITE : EDGE, loud = set ? 2.6 : 0.5 + 1.1 * k;
    casts.other = { at: right.clone(), color: BLUE, power: 0.25 + 0.55 * k, reach: 3 + 3 * k };
    if (r.move === 'strike') {
      // A straight line to where the fist will go.
      this.draws(right, 500 * k, dt, p.y);
      a.set(p.x, p.y + 1.2, p.z);
      const from = a.clone(), to = way.clone(), far = 17 * Math.min(1, k * 1.6);
      for (const off of [-0.34, 0.34]) {
        this.across(to);
        const s = side.clone().multiplyScalar(off * (1.6 - k));
        lines.add((t, out) => out.copy(from).addScaledVector(to, 0.8 + t * far).add(s), set ? WHITE : BLUE, () => 0.012 + 0.014 * k, (t) => loud * (1 - t * 0.7), 0.4, 0.8, -seconds * 9);
      }
    } else if (r.move === 'burst') {
      // A ball between the hands that swells, and the ring that it will fill.
      a.lerpVectors(right, left, 0.5);
      const mid = a.clone();
      this.draws(mid, 900 * k, dt, p.y);
      shards.add(mid, UP, 0.06 + 0.16 * k, 0.06 + 0.16 * k, color, loud);
      for (let n = 0; n < 3; n++) this.ring(mid, b.set(Math.cos(seconds * 7 + n * 2), Math.sin(seconds * 5 + n), Math.sin(seconds * 6 + n * 2)).normalize().clone(), 0.12 + 0.26 * k, n % 2 ? BLUE : EDGE, 0.01, loud);
      this.ring(new Vector3(p.x, p.y + 0.08, p.z), UP, RIVAL_BURST * (1.2 - 0.2 * k), set ? WHITE : BLUE, 0.03, loud * 0.8, 4);
    } else if (r.move === 'pour') {
      // Two strands climb the arm and go round and round above it.
      this.draws(right, 600 * k, dt, p.y);
      for (const turn of [0, Math.PI]) lines.add((t, out) => {
        const q = t * 13 + turn - seconds * 9, wide = 0.1 + 0.42 * t * k;
        out.set(right.x + Math.cos(q) * wide, right.y - 0.1 + t * 0.9 * k, right.z + Math.sin(q) * wide);
      }, turn ? EDGE : BLUE, (t) => 0.02 * (0.4 + t), (t) => loud * (1 - t * 0.4), 0.3, 0.5, seconds * 3);
    } else {
      // A circle on the ground that closes in, under Mako high up.
      const y = r.arena.y + 0.1;
      this.draws(a.lerpVectors(right, left, 0.5).clone(), 900 * k, dt, p.y - 20);
      const on = new Vector3(p.x, y, p.z);
      this.ring(on, UP, RIVAL_SLAM, set ? WHITE : BLUE, 0.05, loud, 4);
      this.ring(on, UP, RIVAL_SLAM * (1 - k) + 0.1, EDGE, 0.035, loud, 3);
      for (let n = 0; n < 6; n++) {
        const t = (n / 6) * 6.283 + seconds;
        const from = new Vector3(p.x + Math.cos(t) * RIVAL_SLAM, y, p.z + Math.sin(t) * RIVAL_SLAM);
        lines.add((q, out) => out.copy(from).setY(y + q * (0.5 + k * 1.5)), BLUE, (q) => 0.03 * (1 - q), (q) => loud * (1 - q), 0.3);
      }
    }
  }

  /** The stream: strands around each other, as long as it reaches, and it stops at whatever stands in its way. */
  private pours(w: World, r: Rules, p: { y: number }, from: Vector3, dt: number, casts: Casts, seconds: number): void {
    const { lines, sparks } = this, me = w.player;
    const k = Math.min(1, r.at / 8) * Math.min(1, (r.lasts - r.at) / 10);
    const wall = w.space.ray(from.x, from.y, from.z, way.x, way.y, way.z, RIVAL_POUR);
    const reach = Math.min(RIVAL_POUR, wall?.t ?? RIVAL_POUR) * Math.min(1, r.at / 10);
    this.across(way);
    const [u, v, to, at] = [side.clone(), over.clone(), way.clone(), from.clone()];
    for (let n = 0; n < 7; n++) {
      const turn = n * 2.1;
      lines.add((t, out) => {
        const q = t * 11 + turn - seconds * 15, wide = (0.03 + 0.42 * t) * (n === 0 ? 0.1 : 0.55 + 0.45 * Math.sin(n * 1.7));
        out.copy(at).addScaledVector(to, t * reach).addScaledVector(u, Math.cos(q) * wide).addScaledVector(v, Math.sin(q) * wide);
      }, n === 0 ? WHITE : n % 3 === 0 ? OWN.near : n % 2 ? BLUE : EDGE, (t) => (n === 0 ? 0.05 : 0.04) * (0.5 + t) * k, (t) => (n === 0 ? 2.2 : 1.9) * k * (1 - t * 0.45), 0.4, 0.35, -seconds * 12);
    }
    for (let n = sparks.rate(2600 * k, dt); n > 0; n--) {
      const t = Math.random() * 6.283, q = 0.09 * Math.sqrt(Math.random());
      b.copy(to).addScaledVector(u, Math.cos(t) * q).addScaledVector(v, Math.sin(t) * q).multiplyScalar(chance(16, 24));
      sparks.add(a.copy(at).addScaledVector(to, Math.random() * 0.5), b, Math.min(0.9, reach / 13) * chance(0.7, 1), pick(), { ...SHOT, drag: 1, fall: 0.2 }, p.y, undefined, 0, chance(0.7, 1.7));
    }
    const end = at.clone().addScaledVector(to, reach);
    if (wall) for (let n = sparks.rate(500 * k, dt); n > 0; n--) sparks.add(end, b.set(chance(-1, 1), chance(-0.3, 1), chance(-1, 1)).multiplyScalar(4).addScaledVector(to, -2), chance(...LOOSE.life), pick(), LOOSE, p.y);
    casts.other = { at: at.clone().addScaledVector(to, Math.min(reach, Math.hypot(me.x - at.x, me.z - at.z)) * 0.6), color: BLUE, power: 2.2 * k, reach: 9 };
  }
}

/** How much of the third world Mako is in, for whoever colors the picture. */
export const deep = (r: Rules | null): number => (r ? r.world / LAST : 0);
