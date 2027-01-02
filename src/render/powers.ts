import { Color, Group, Vector3, type Mesh, type PerspectiveCamera } from 'three';
import { PLAIN_THOUGHT } from '../content/feelings.ts';
import type { InputFrame } from '../sim/input.ts';
import { PLAYER, type Feeling } from '../sim/mind.ts';
import type { Side, Thing } from '../sim/powers.ts';
import type { Happening, World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { POSES, tempo, type Hands, type Pose } from './hands.ts';
import { Ribbons, Shards } from './light-lines.ts';
import { Lucid } from './lucid.ts';
import type { Crowd } from './people.ts';
import { mannerOf, MANNERS, teach, type Sparks } from './sparks.ts';
import { Systems } from './systems.ts';
import { feelingColor, Ghost } from './thoughts.ts';
import { Orb } from './orb.ts';
import { Vivid } from './vivid.ts';

const plain = new Color(PLAIN_THOUGHT);
/** Wires are neither a feeling nor a thought: they're yours. */
export const WIRE = new Color(0xffb400);
teach(WIRE, MANNERS.wire);
const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

/** In your hand they stay small and close, whatever they do out there. */
const HELD = Object.fromEntries(Object.entries(MANNERS).map(([k, m]) => [k, { ...m, fall: m.fall * 0.14, stray: m.stray * 0.14, glow: m.glow * 0.8 }])) as typeof MANNERS;

/** Something of light on its way from one place to another. */
interface Flight {
  from: () => Vector3;
  to: () => Vector3;
  color: Color;
  feeling: Feeling | null;
  age: number;
  life: number;
  much: number;
  land?: () => void;
  /** How high it arcs, as a part of the way. */
  high?: number;
}
/** What a hand does for a moment, before it goes back to what the body does. */
export interface Move {
  pose: Pose;
  stiff: number;
  damp: number;
  left: number;
  after?: Move;
}

/** How a handful of one feeling looks: long needles, splinters, a smooth ring, drops or loose threads. */
export function handful(shards: Shards, lines: Ribbons, at: Vector3, what: Feeling, size: number, seconds: number, much: number): void {
  const color = feelingColor(what);
  const n = 18;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const turn = i * 2.4 + seconds * (what === 'calm' ? 0.6 : what === 'anger' ? 6 : 2);
    b.set(Math.cos(turn) * r, y, Math.sin(turn) * r);
    if (what === 'fear') {
      const jump = Math.abs(Math.sin(Math.floor(seconds * 14 + i) * 7.3 + i));
      c.copy(at).addScaledVector(b, size * (0.55 + jump * 0.5));
      shards.add(c, b, size * (0.35 + jump * 0.5), size * 0.035, color, 1.5 * much);
    } else if (what === 'anger') {
      const beat = (seconds * 3 + i / n) % 1;
      c.copy(at).addScaledVector(b, size * (0.25 + beat * 0.95));
      shards.add(c, b, size * 0.35 * (1 - beat * 0.6), size * 0.1 * (1 - beat), color, 1.9 * much);
    } else if (what === 'grief') {
      const k = (seconds * 0.8 + i * 0.618) % 1;
      c.set(at.x + b.x * size * 0.5, at.y + size * (0.7 - k * 2.2), at.z + b.z * size * 0.5);
      shards.add(c, a.set(0, 1, 0), size * 0.3, size * 0.06, color, 1.8 * much * Math.sin(k * Math.PI));
    }
  }
  if (what === 'calm' || what === 'longing') for (let i = 0; i < 4; i++) {
    const [x, y, z] = [at.x, at.y, at.z];
    const tilt = i * 0.8 + seconds * 0.5;
    lines.add((t, out) => {
      const turn = t * Math.PI * 2;
      const r = size * (what === 'calm' ? 0.75 : 0.5 + 0.4 * Math.sin(t * 9 + seconds * 3 + i));
      const [u, w] = [Math.cos(turn) * r, Math.sin(turn) * r];
      out.set(x + u * Math.cos(tilt), y + w * 0.85 + u * Math.sin(tilt) * 0.35, z + u * Math.sin(tilt) + w * 0.3);
    }, color, () => size * 0.05, () => 1.3 * much, 0.9);
  }
}

/** What Borrow reaches for, drawn with one or two strokes: a drop, somebody small, a pair of legs or an eye. */
export function sign(lines: Ribbons, what: Thing, at: Vector3, across: Vector3, up: Vector3, size: number, seconds: number, much: number): void {
  const [ox, oy, oz] = [at.x, at.y, at.z];
  const stroke = (f: (t: number) => readonly [x: number, y: number]): void => lines.add((t, out) => {
    const [x, y] = f(t);
    out.set(ox + (across.x * x + up.x * y) * size, oy + (across.y * x + up.y * y) * size, oz + (across.z * x + up.z * y) * size);
  }, WIRE, () => size * 0.2, () => much, 4);
  const ring = (cx: number, cy: number, rx: number, ry: number): void => stroke((t) => [cx + Math.cos(t * Math.PI * 2) * rx, cy + Math.sin(t * Math.PI * 2) * ry]);
  if (what === 'feeling') stroke((t) => {
    const turn = t * Math.PI * 2;
    return [Math.sin(turn) * Math.sin(turn / 2) * 0.85 + Math.sin(seconds * 5) * 0.08 * Math.max(0, Math.cos(turn)), Math.cos(turn)];
  });
  else if (what === 'memory') {
    ring(0, 0.62, 0.36, 0.38);
    stroke((t) => [Math.cos(Math.PI * (1 - t)) * 0.75, -0.95 + Math.sin(Math.PI * t) * 1.05]);
  } else if (what === 'legs') {
    const step = Math.sin(seconds * 5) * 0.55;
    for (const s of [1, -1]) stroke((t) => (t < 0.8 ? [s * step * (t / 0.8), 0.95 - (t / 0.8) * 1.85] : [s * step + (t - 0.8) * 2, -0.9]));
  } else {
    for (const s of [1, -1]) stroke((t) => [t * 2.2 - 1.1, Math.sin(t * Math.PI) * 0.72 * s]);
    ring(Math.sin(seconds * 1.6) * 0.3, 0, 0.3, 0.3);
  }
}

/** What the kits look like: in your hands, on the way, and in the minds they reach. */
export class Works {
  readonly group = new Group();
  readonly lines = new Ribbons();
  readonly shards = new Shards();
  readonly flights: Flight[] = [];
  private readonly systems = new Systems(this);
  readonly lucid = new Lucid(this);
  private readonly vivid = new Vivid(this);
  private readonly orb = new Orb(this);
  /** Where a lesson wants the eyes to go. */
  mark: Vector3 | null = null;
  private readonly moves: Record<Side, Move | null> = { left: null, right: null };
  private readonly ghost = new Ghost();
  /** Your last five seconds. */
  private readonly echo = new Ghost();
  /** Light that runs down the wires after something went through them. */
  private surge = 0;
  private grown = 0;
  /** Seconds since Borrow last changed. */
  private changed = 9;

  readonly sparks: Sparks;

  constructor(sparks: Sparks) {
    this.sparks = sparks;
    this.group.add(this.lines.mesh, this.shards.mesh, this.ghost.mesh, this.echo.mesh, this.systems.group, this.lucid.loot, this.orb.group);
    this.ghost.mesh.visible = this.echo.mesh.visible = false;
    // This one isn't what somebody believes. It's you.
    this.echo.mesh.material.uniforms.color.value.copy(WIRE);
  }

  reset(): void {
    this.flights.length = 0;
    this.moves.left = this.moves.right = null;
    this.surge = 0;
    this.systems.reset();
    this.lucid.reset();
    this.vivid.reset();
    this.orb.reset();
    this.mark = null;
  }

  /** Things that take a while to make, made early. */
  warm(): Mesh[] {
    return (['wall', 'beast', 'veil'] as const).map((shape) => this.systems.make(shape).mesh);
  }

  move(side: Side, ...moves: [pose: Pose, seconds: number, stiff: number, damp: number][]): void {
    let next: Move | undefined;
    for (const [pose, left, stiff, damp] of moves.toReversed()) next = { pose, left, stiff, damp, after: next };
    this.moves[side] = next ?? null;
  }

  busy(side: Side): boolean {
    return this.moves[side] !== null;
  }

  /** The pose a power wants from a hand right now, if any. */
  pose(w: World, side: Side): Move | null {
    const s = w.powers;
    const m = this.moves[side];
    if (m) return m;
    if (s.hushed > 0) return { pose: POSES.numb, stiff: 40, damp: 0.9, left: 0 };
    const own = this.orb.pose(w, side) ?? this.vivid.pose(w, side) ?? this.lucid.pose(w, side);
    if (own) return own;
    if (s.draft?.hand === side) return { pose: s.draft.half === 'place' ? POSES.drag : POSES.turn, stiff: 260, damp: 0.7, left: 0 };
    if (side === 'right' && s.ride && w.people[s.ride.who - 1].kind.gun) return { pose: POSES.grip, stiff: 220, damp: 0.8, left: 0 };
    if (side === 'left' && (s.carry || s.memory)) return { pose: POSES.carry, stiff: 150, damp: 0.7, left: 0 };
    if (s.dream?.hand === side) return { pose: POSES.drag, stiff: 260, damp: 0.7, left: 0 };
    if (s.swell?.hand === side) return { pose: s.swell.t > 12 ? POSES.raise : POSES.point, stiff: 200, damp: 0.6, left: 0 };
    if (side === 'left' && s.loose > 0) return { pose: POSES.pinch, stiff: 220, damp: 0.7, left: 0 };
    if (s[side] === 'twitch' && s.rest[side] > 8 && !s.ride) return { pose: POSES.numb, stiff: 40, damp: 0.9, left: 0 };
    return null;
  }

  happen(w: World, events: readonly Happening[], hands: Hands, crowd: Crowd, casts: Casts): void {
    const s = w.powers;
    const head = (who: number) => (): Vector3 => (who > 0 ? crowd.headOf(w.people[who - 1]) : c.set(w.player.x, w.player.y + 1.4, w.player.z));
    const { sparks } = this;
    const floor = (y: number): number => (y > w.player.y - 0.5 && y < w.player.y + 3 ? w.player.y : y - 1.6);
    const skin = (who: number) => (out: Vector3): void => void (who > 0 ? crowd.skinOf(w.people[who - 1], out) : out.copy(head(who)()));
    const spray = (at: Vector3, color: Color, n: number, speed: number, long = 0.05, life = 0.4): void => {
      const from = at.clone();
      const how = mannerOf(color);
      sparks.burst(from, n * 7 * Math.min(1, long * 20), color, how, floor(from.y), { size: Math.min(1, long * 20), speed: Math.max(0.5, (speed * 0.8) / how.speed), round: 0.1 });
      for (let i = 0; i < n; i++) casts.bit(from, b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize().multiplyScalar(chance(0.4, 1) * speed), long, 0.009, i % 4 === 0 ? plain : color, 1.8, chance(0.4, 1) * life, 4.5);
    };
    for (const e of events) {
      this.systems.happen(w, e, hands, crowd, casts);
      this.lucid.happen(w, e, hands, crowd, casts);
      this.vivid.happen(w, e, hands, crowd, casts);
      this.orb.happen(w, e, hands, casts);
      const hand: Side = e.what === 'take' || e.what === 'enter' || e.what === 'lie' || e.what === 'forget' ? 'left' : 'right';
      const color = e.feeling ? feelingColor(e.feeling) : plain;
      if (e.what === 'shot' && s.ride?.who === e.who) hands.kick = 1;
      if (e.what === 'shot' && w.people[e.who - 1].twitch > 0) {
        // Not their idea, and it shows.
        const at = crowd.bodies.get(e.who)!.muzzle.clone();
        if (s.ride?.who !== e.who) spray(at, WIRE, 22, 3.4, 0.09, 0.3);
        casts.light(at, WIRE, 2.6, 6, 0.16);
      }
      if (e.what === 'thing') {
        this.changed = 0;
        this.move('left', [POSES.pinch, 0.07, 900, 0.7], [POSES.ready, 0.1, 260, 0.6]);
        hands.left.flick(4);
      } else if (e.what === 'take') {
        this.move('left', [POSES.grab, 0.09, 1500, 0.8], [POSES.pull, 0.2, 420, 0.55]);
        hands.left.push(0, 0.5, -5);
        // It comes off all of them, and the last of it drips off the coat.
        sparks.stream(skin(e.who), 1600, color, mannerOf(color), 'left', [0.28, 0.62], 0.34);
        for (let i = 0; i < 160 * sparks.much; i++) {
          skin(e.who)(a);
          sparks.add(a, b.set(chance(-0.4, 0.4), chance(-0.2, 0.5), chance(-0.4, 0.4)), chance(0.4, 1.2), color, mannerOf(color), w.people[e.who - 1].y, undefined, chance(0, 0.3));
        }
        const palm = (): Vector3 => hands.left.palm(new Vector3());
        spray(head(e.who)(), color, 26, 2.2);
        casts.light(head(e.who)(), color, 1.6, 4.5, 0.3);
        for (let i = 0; i < 3; i++) this.flights.push({ from: head(e.who), to: palm, color, feeling: e.feeling ?? null, age: -i * 0.03, life: 0.2, much: 1 - i * 0.25, land: i > 0 ? undefined : () => {
          hands.left.push(0, -0.7, 1.6, -1.5);
          hands.left.flick(7);
          casts.light(palm(), color, 0.3, 2.4, 0.3);
          sparks.burst(palm(), 90, color, mannerOf(color), w.player.y, { speed: 0.4, size: 0.4 });
          this.grown = 0;
        } });
      } else if (e.what === 'throw') {
        this.move('right', [POSES.fling, 0.16, 1700, 0.75], [POSES.ready, 0.2, 180, 0.6]);
        hands.right.push(-0.8, 1.2, -6.5, -3);
        const from = hands.right.palm(new Vector3());
        this.flights.push({ from: () => from, to: head(e.who), color, feeling: e.feeling ?? null, age: 0, life: 0.13, much: 1.6 });
        casts.light(from.clone(), color, 0.35, 2.2, 0.15);
        sparks.burst(from, 110, color, mannerOf(color), w.player.y, { way: head(e.who)().clone().sub(from).normalize(), size: 0.5, speed: 1.4 });
      } else if (e.what === 'soak') {
        const at = head(e.who)().clone();
        // It closes around them and goes in.
        for (let i = 0; i < 700 * sparks.much; i++) {
          skin(e.who)(a);
          const to = a.clone();
          a.sub(at).setY(0).normalize().multiplyScalar(chance(0.5, 1.3)).add(to).y += chance(-0.3, 0.5);
          sparks.add(a, b.set(chance(-1, 1), chance(0, 1), chance(-1, 1)), chance(0.25, 0.7), color, mannerOf(color), 0, to, chance(0, 0.25));
        }
        spray(at, color, 34, 3.4, 0.07, 0.6);
        casts.light(at, color, 2, 5, 0.4);
        // It sinks in: a ring that falls into the head.
        for (let i = 0; i < 24; i++) {
          const t = (i / 24) * Math.PI * 2;
          casts.bit(a.copy(at).add(b.set(Math.cos(t) * 0.75, 0.1, Math.sin(t) * 0.75)), b.set(-Math.cos(t) * 3.4, 0, -Math.sin(t) * 3.4), 0.07, 0.012, color, 1.8, 0.24, 2);
        }
      } else if (e.what === 'tie') {
        this.move('left', [POSES.pinch, 0.08, 1300, 0.8], [e.how < 1 ? POSES.pinch : POSES.snap, 0.18, 700, 0.45]);
        hands.left.push(0.3, 0.6, -3.5);
        if (e.how < 1) spray(head(e.who)(), WIRE, 14, 1.8);
        else this.jolt(w, casts, crowd);
      } else if (e.what === 'knot') {
        this.move('right', [POSES.grab, 0.08, 1500, 0.8], [POSES.wrist, 0.35, 300, 0.5]);
        hands.right.push(0, 0.4, -4);
        this.jolt(w, casts, crowd);
      } else if (e.what === 'cut') {
        for (let i = 0; i < 26; i++) casts.bit(a.set(e.x, e.y, e.z).add(b.set(chance(-0.6, 0.6), chance(-0.2, 0.2), chance(-0.6, 0.6))), b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).multiplyScalar(2.4), 0.07, 0.007, WIRE, 1.6 * e.how, chance(0.2, 0.5), 4, 3);
      } else if (e.what === 'draft') {
        const h = hands[s.draft?.hand ?? 'left'];
        h.push(0, 0.5, -3.4);
        spray(head(e.who)(), plain, 14, 1.5);
      } else if (e.what === 'lie') {
        this.move('left', [POSES.plant, 0.22, 900, 0.5], [POSES.ready, 0.15, 160, 0.7]);
        hands[hand].flick(8);
        spray(a.set(e.x, e.y, e.z), plain, 30, 2.6, 0.06, 0.5);
        casts.light(head(e.who)(), plain, 1.4, 4, 0.3);
      } else if (e.what === 'trade') {
        this.move('right', [POSES.flip, 0.26, 900, 0.5], [POSES.ready, 0.15, 160, 0.7]);
        hands.right.flick(8);
        // Two minds pass each other in the air.
        const other = events.find((o) => o.what === 'trade' && o !== e)!;
        const f = w.people[e.who - 1].mind.feels;
        this.flights.push({ from: head(other.who), to: head(e.who), color: feelingColor(f.what), feeling: f.what, age: 0, life: 0.42, much: 2, high: e.who < other.who ? 0.34 : 0.1, land: () => {
          spray(head(e.who)(), feelingColor(f.what), 40, 3.6, 0.08, 0.6);
          casts.light(head(e.who)().clone(), feelingColor(f.what), 2.2, 5, 0.4);
        } });
        spray(head(e.who)(), plain, 16, 2);
      } else if (e.what === 'forget') {
        this.move('left', [POSES.wipe, 0.14, 1100, 0.7], [POSES.grab, 0.16, 420, 0.6]);
        hands.left.push(1.4, 0.2, -3, 0);
        // It crumbles, from the inside.
        const at = head(e.who)().clone();
        for (let i = 0; i < 70; i++) {
          const [t, y] = [chance(0, 6.283), chance(-0.25, 0.4)];
          casts.bit(a.copy(at).add(b.set(Math.cos(t) * 0.3, y, Math.sin(t) * 0.3)), b.set(Math.cos(t) * 0.5, chance(-0.2, 0.5), Math.sin(t) * 0.5), 0.035, 0.013, plain, 1.7, chance(0.5, 1.3), 1.2, 1.9);
        }
        sparks.burst(at, 900, plain, MANNERS.longing, w.people[e.who - 1].y, { round: 0.3, wait: 0.25 });
        casts.light(at, plain, 1.8, 5, 0.5);
        casts.flash = 0.16;
        if (s.left === 'borrow') this.flights.push({ from: () => at, to: () => hands.left.palm(new Vector3()), color: plain, feeling: null, age: 0, life: 0.26, much: 1.8, land: () => {
          this.grown = 0;
          hands.left.push(0, -0.5, 1.4, -1);
        } });
      } else if (e.what === 'echo') {
        for (const side of ['left', 'right'] as const) for (let f = 0; f < 5; f++) spray(hands[side].tip(f).clone(), plain, 9, 0.8, 0.02, 0.6);
        spray(a.set(e.x, e.y, e.z), plain, 40, 2.4, 0.07, 0.7);
      } else if (e.what === 'faded') {
        spray(a.set(e.x, e.y, e.z), plain, 50, 1.8, 0.05, 0.9);
        for (const h of [hands.left, hands.right]) h.push(0, 0.9, -1.4, 2);
      } else if (e.what === 'ring') {
        // Your cast in their horns: rings that run together there.
        const at = head(e.who)().clone();
        const from = head(PLAYER)().clone();
        this.flights.push({ from: () => from, to: head(e.who), color: plain, feeling: null, age: 0, life: 0.26, much: 1.1, land: () => {
          for (const size of [2.4, 3.6]) for (let i = 0; i < 26; i++) {
            const t = (i / 26) * Math.PI * 2;
            casts.bit(at, b.set(Math.cos(t), Math.sin(t) * 0.25, Math.sin(t)).multiplyScalar(size), 0.09, 0.011, plain, 1.8, 0.35, 3);
          }
        } });
      } else if (e.what === 'cover') {
        const at = head(e.who)().clone();
        for (let i = 0; i < 18; i++) {
          const t = (i / 18) * Math.PI * 2;
          casts.bit(at, b.set(Math.cos(t), 0.1, Math.sin(t)).multiplyScalar(1.3), 0.05, 0.01, feelingColor('calm'), 1.4, 0.45, 2.5);
        }
      } else if (e.what === 'hush') {
        if (e.who === PLAYER) {
          casts.flash = 0.3;
          for (const h of [hands.left, hands.right]) h.push(0, -1.2, 3, 3);
        }
      } else if (e.what === 'enter') {
        this.move('left', [POSES.reach, 0.16, 900, 0.8], [POSES.ready, 0.2, 200, 0.7]);
        casts.flash = 0.22;
      } else if (e.what === 'leave') {
        casts.flash = 0.3 * e.how;
        casts.shake = e.how;
        for (const h of [hands.left, hands.right]) h.push(0, -0.4, 2.6, 2);
      } else if (e.what === 'twitch') {
        if (!s.ride) this.move('right', [POSES.claw, 0.13, 1800, 0.55], [POSES.numb, 0.3, 60, 0.9]);
        hands.right.push(0, 0.9, -2, -4);
        hands.right.flick(12);
        const from = hands.right.tip(1).clone();
        if (!s.ride) this.flights.push({ from: () => from, to: head(e.who), color: WIRE, feeling: null, age: 0, life: 0.09, much: 1.2 });
        if (s.ride?.who !== e.who) spray(head(e.who)(), WIRE, 18, 2.5);
      } else if (e.what === 'given' && e.feeling) {
        const from = hands.left.palm(new Vector3());
        this.flights.push({ from: () => from, to: head(e.who), color: feelingColor(e.feeling).clone(), feeling: e.feeling, age: 0, life: 0.2, much: 1 });
      } else if (e.what === 'fizzle' || e.what === 'empty') {
        // The hand goes out all the same, closes on nothing and shakes it off.
        const side = e.hand!;
        this.move(side, [POSES.grab, 0.1, 1400, 0.8], [POSES.pull, 0.16, 500, 0.45]);
        hands[side].push(0, 0.3, -3.5);
        const tip = hands[side].tip(1).clone();
        spray(tip, plain, 12, 0.9, 0.014, 0.35);
        if (e.what === 'fizzle' && e.how > 0) {
          // Somebody is there, and the thought falls short.
          const to = new Vector3(e.x, e.y, e.z).sub(tip);
          const short = tip.clone().addScaledVector(to, Math.min(0.6, 11 / to.length()));
          this.flights.push({ from: () => tip, to: () => short, color: plain, feeling: null, age: 0, life: 0.2, much: 0.9, land: () => spray(short, plain, 22, 1.6, 0.05, 0.5) });
        }
      } else if (e.what === 'share') {
        // What hit one arrives at the other end.
        this.surge = 1;
        spray(head(e.who)(), WIRE, 30, 3.6, 0.08, 0.45);
        casts.light(head(e.who)().clone(), WIRE, 1.8, 4.5, 0.3);
      } else if (e.what === 'refuse') {
        const side = e.hand ?? 'right';
        if (e.hand) this.move(side, [POSES.grab, 0.08, 1500, 0.8], [POSES.hurt, 0.22, 500, 0.45]);
        casts.light(head(e.who)().clone(), WIRE, 1.4, 3, 0.2);
        // It rings off the helmet.
        const at = head(e.who)().clone();
        for (let i = 0; i < 26; i++) {
          const t = (i / 26) * Math.PI * 2;
          casts.bit(at, b.set(Math.cos(t), Math.sin(t) * 0.9, 0).applyAxisAngle(a.set(0, 1, 0), Math.atan2(w.player.x - at.x, w.player.z - at.z)).multiplyScalar(3.2), 0.05, 0.008, i % 2 ? plain : WIRE, 1.5, 0.3, 5);
        }
        hands[side].push(0, 0.3, 2.4, 2.5);
      } else if (e.what === 'helmet') {
        const at = head(e.who)().clone();
        for (let i = 0; i < 16; i++) casts.bit(at, b.set(chance(-1, 1), chance(0.2, 1.4), chance(-1, 1)).multiplyScalar(2.4 * e.how), 0.04, 0.012, WIRE, 1.3, 0.5, 2, 7);
      } else if (e.what === 'pick') {
        if (e.how !== 2) this.move('left', [POSES.grab, 0.16, 700, 0.6], [POSES.carry, 0.4, 200, 0.6]);
        if (e.how !== 1) this.move('right', [POSES.grab, 0.16, 700, 0.6], [POSES.carry, 0.4, 200, 0.6]);
        spray(a.set(e.x, e.y, e.z), WIRE, 40, 2.6, 0.06, 0.7);
        casts.light(new Vector3(e.x, e.y, e.z), WIRE, 1.8, 4, 0.5);
      } else if (e.what === 'keys') {
        this.move('left', [POSES.grab, 0.16, 700, 0.6], [POSES.carry, 0.4, 200, 0.6]);
      } else if (e.what === 'win' || e.what === 'prize') {
        spray(a.set(e.x, e.y, e.z), plain, 60, 5, 0.08, 1);
        casts.light(new Vector3(e.x, e.y, e.z), plain, 2.4, 6, 0.7);
      } else if ((e.what === 'jab' || e.what === 'crack' || e.what === 'hurt') && s.wires.length > 0) this.surge = 1;
    }
  }

  private jolt(w: World, casts: Casts, crowd: Crowd): void {
    this.surge = 1;
    const last = w.powers.wires.at(-1);
    if (!last) return;
    for (const who of [last.a, last.b]) if (who !== PLAYER) {
      const at = crowd.headOf(w.people[who - 1]).clone();
      casts.light(at, WIRE, 1.6, 4, 0.35);
      this.sparks.burst(at, 260, WIRE, MANNERS.wire, w.people[who - 1].y, { speed: 1.3 });
    }
  }

  /** What goes on giving off sparks: a mind full of something, and what you hold. */
  private shed(w: World, hands: Hands, crowd: Crowd, casts: Casts, camera: PerspectiveCamera, dt: number): void {
    const { sparks } = this;
    const { carry } = w.powers;
    casts.steady = null;
    if (carry) {
      const color = feelingColor(carry.what);
      const at = hands.left.palm(new Vector3()).add(b.set(0, 0.05, 0).applyQuaternion(camera.quaternion));
      for (let n = sparks.rate(130 * (0.5 + carry.much * 0.5), dt); n > 0; n--) {
        a.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize();
        const how = mannerOf(color);
        sparks.add(c.copy(at).addScaledVector(a, 0.035), a.multiplyScalar(how.speed * 0.16).add(b.set(w.player.vx, 0, w.player.vz).multiplyScalar(0.7)), chance(...how.life) * 0.5, color, HELD[carry.what], w.player.y, undefined, 0, 0.36);
      }
      casts.steady = { at, color, power: 0.1 + 0.08 * carry.much, reach: 2.6 };
    }
    for (const p of w.people) {
      const { feels, temper } = p.mind;
      const more = feels.what === temper.what ? feels.much - temper.much : feels.much - 0.25;
      if (p.down || p.ridden || more < 0.15 || Math.hypot(p.x - w.player.x, p.z - w.player.z) > 30) continue;
      const how = mannerOf(feelingColor(feels.what));
      for (let n = sparks.rate(170 * Math.min(1, more), dt); n > 0; n--) {
        crowd.skinOf(p, a);
        b.set(a.x - p.x, 0, a.z - p.z).normalize().multiplyScalar(how.speed * 0.22).y = how.speed * chance(0, 0.25);
        sparks.add(a, b, chance(...how.life), feelingColor(feels.what), how, p.y);
      }
    }
  }

  update(w: World, hands: Hands, crowd: Crowd, casts: Casts, camera: PerspectiveCamera, dt: number, seconds: number, input: InputFrame, part = 1): void {
    const { lines, shards, sparks } = this;
    this.shed(w, hands, crowd, casts, camera, dt);
    const s = w.powers;
    lines.begin(camera);
    shards.begin();
    for (const side of ['left', 'right'] as const) {
      const m = this.moves[side];
      if (m && (m.left -= dt * tempo.hand) <= 0) this.moves[side] = m.after ?? null;
    }

    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i];
      f.age += dt;
      if (f.age < 0) continue;
      if (f.age >= f.life) {
        f.land?.();
        this.flights.splice(i, 1);
        continue;
      }
      const [p, q] = [f.from().clone(), f.to().clone()];
      const k = f.age / f.life;
      const lift = p.distanceTo(q) * (f.high ?? 0.09);
      const at = (t: number, out: Vector3): void => {
        out.lerpVectors(p, q, t);
        out.y += Math.sin(t * Math.PI) * lift;
      };
      const tail = 0.42;
      lines.add((t, out) => at(Math.max(0, k - tail * (1 - t)), out), f.color, (t) => 0.003 + 0.016 * t * f.much, (t) => 1.8 * t * f.much, 1);
      // It leaves a trail that hangs in the air for a moment.
      const how = mannerOf(f.color);
      for (let n = sparks.rate((f.feeling ? 5000 : 2200) * Math.min(1, f.much), dt); n > 0; n--) {
        // Most of it in a knot at the front.
        at(Math.max(0, k - Math.random() ** 2 * 0.3), c);
        c.add(a.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).multiplyScalar(0.07 * Math.random()));
        b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).multiplyScalar(0.35).addScaledVector(q.clone().sub(p).normalize(), 1.2);
        sparks.add(c, b, chance(0.12, 0.5), f.color, how, w.player.y, undefined, 0, 0.7);
      }
    }

    // The feeling you carry sits in the left hand and works on you.
    if (s.carry) {
      this.grown = Math.min(1, this.grown + dt * 5);
      const palm = hands.left.palm(new Vector3());
      const up = b.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(0.075).clone();
      handful(shards, lines, palm.add(up), s.carry.what, 0.042 * (0.55 + s.carry.much * 0.5) * this.grown, seconds, 0.6 + 0.5 * Math.min(1, s.carry.much));
    }

    if (s.left === 'borrow' || s.right === 'give') {
      this.changed += dt;
      const [across, up] = [new Vector3(1, 0, 0).applyQuaternion(camera.quaternion), new Vector3(0, 1, 0).applyQuaternion(camera.quaternion)];
      const fresh = Math.max(0, 1 - this.changed * 1.6);
      if (!s.echo && s.hushed === 0) sign(lines, s.thing, hands.left.tip(2).clone().addScaledVector(up, 0.06 + fresh * 0.015).addScaledVector(across, 0.01), across, up, 0.026 + fresh * 0.016, seconds, 0.85 + fresh * 0.6);
      if (s.memory) {
        // Somebody small stands in your palm, and wears thin.
        this.grown = Math.min(1, this.grown + dt * 5);
        const at = hands.left.palm(new Vector3()).addScaledVector(up, 0.07);
        const left = Math.min(1, s.memory.left / 240) * this.grown;
        for (const [y, long, thick] of [[0, 0.034, 0.014], [0.05, 0.014, 0.012]]) shards.add(b.copy(at).addScaledVector(up, y), up, long, thick, plain, 1.7 * left);
        for (const turn of [0, 2.1, 4.2]) lines.add((t, out) => {
          const k = turn + t * 1.6 + seconds * 2;
          out.copy(at).addScaledVector(across, Math.cos(k) * 0.045).addScaledVector(up, Math.sin(k * 0.5) * 0.03 + 0.015);
          out.z += Math.sin(k) * 0.03;
        }, plain, () => 0.003, () => 1.1 * left, 1);
      }
    }

    // Wires sag a little, hum, and carry light when something runs through them.
    this.surge *= Math.exp(-dt * 3.2);
    const ends = (who: number, side: Side): Vector3 => (who === PLAYER ? (s.ride ? new Vector3(w.player.x, w.player.y + 1.1, w.player.z) : hands[side].palm(new Vector3())) : crowd.headOf(w.people[who - 1]).clone().add(a.set(0, 0.02, 0)));
    const string = (p: Vector3, q: Vector3, much: number, sag: number): void => {
      const far = p.distanceTo(q);
      const shake = 0.012 + this.surge * 0.09;
      for (const strand of [0, 1]) lines.add((t, out) => {
        out.lerpVectors(p, q, t);
        const mid = Math.sin(t * Math.PI);
        out.y += -mid * sag + Math.sin(t * far * 2.6 + seconds * 26 + strand * 3) * shake * mid;
        out.x += Math.cos(t * far * 2.1 + seconds * 21 + strand * 3) * shake * mid;
      }, WIRE, () => 0.024 + this.surge * 0.02, () => much * (1.25 + this.surge * 1.2), 1.6, 0.5, (strand ? 1 : -1) * seconds * (1.4 + this.surge * 9));
    };
    for (const { a: from, b: to, tick } of s.wires) {
      const [p, q] = [ends(from, 'right'), ends(to, 'right')];
      const fresh = Math.max(0, 1 - (w.tick - tick) / 14);
      string(p, q, 1, 0.12 + fresh * 0.5);
      // It drips, like a cable somebody welds on.
      for (let n = sparks.rate((60 + this.surge * 420) * Math.min(4, p.distanceTo(q) / 4), dt); n > 0; n--) {
        const t = Math.random();
        sparks.add(c.lerpVectors(p, q, t).setY(p.y + (q.y - p.y) * t - Math.sin(t * Math.PI) * 0.12), b.set(chance(-1, 1), chance(-0.5, 1), chance(-1, 1)).multiplyScalar(0.3 + this.surge * 2), chance(0.4, 1), WIRE, MANNERS.wire, w.player.y);
      }
      // Each end is knotted.
      for (const [at, who] of [[p, from], [q, to]] as const) {
        if (who === PLAYER) continue;
        const [x, y, z] = [at.x, at.y, at.z];
        lines.add((t, out) => out.set(x + Math.cos(t * Math.PI * 2 + seconds * 2) * 0.2, y + Math.sin(t * Math.PI * 4) * 0.02, z + Math.sin(t * Math.PI * 2 + seconds * 2) * 0.2), WIRE, () => 0.012, () => 1.1 + this.surge, 1);
      }
    }
    if (s.loose > 0) string(hands.left.tip(1).clone(), ends(s.loose, 'left'), 0.7, 0.25);

    // A belief on its way, with a thread back to the mind it came out of.
    const { draft } = s;
    const { mesh } = this.ghost;
    mesh.visible = draft?.half === 'place';
    if (draft) {
      const from = crowd.headOf(w.people[draft.who - 1]);
      const to = draft.half === 'place' ? a.set(draft.x, draft.y + 1.3, draft.z).clone() : draft.to < 0 ? hands.right.palm(new Vector3()) : crowd.headOf(w.people[draft.to - 1]).clone();
      const [p, q] = [from.clone(), to];
      lines.add((t, out) => out.lerpVectors(p, q, t).setY(p.y + (q.y - p.y) * t + Math.sin(t * Math.PI) * 0.3), plain, () => 0.018, () => 1.3, 1.1, 0.8, -seconds * 5);
      const tip = hands[draft.hand].tip(1).clone();
      lines.add((t, out) => out.lerpVectors(tip, q, t), plain, () => 0.006, (t) => 0.35 + 0.3 * t, 0.8, 0.8, -seconds * 4);
      if (mesh.visible) {
        const u = mesh.material.uniforms;
        u.much.value = Math.min(1, draft.held / 8);
        u.sure.value = 0.85 + 0.15 * Math.sin(seconds * 9);
        u.time.value = seconds;
        mesh.position.set(draft.x, draft.y, draft.z);
        mesh.rotation.y = Math.atan2(p.x - draft.x, p.z - draft.z) + Math.PI;
      } else if (draft.to > 0) {
        const [x, y, z] = [q.x, q.y, q.z];
        lines.add((t, out) => out.set(x + Math.cos(t * Math.PI * 2) * 0.32, y, z + Math.sin(t * Math.PI * 2) * 0.32), plain, () => 0.016, () => 1.5, 1);
      }
    }

    // The street plays you once more. What is left of the way shows on the ground.
    const { echo } = s;
    this.echo.mesh.visible = echo !== null;
    if (echo) {
      const at = echo.trail[Math.min(echo.t, echo.trail.length - 1)];
      const left = echo.trail.length - echo.t;
      const u = this.echo.mesh.material.uniforms;
      u.much.value = Math.min(1, echo.t / 12, left / 16);
      u.time.value = seconds;
      this.echo.mesh.position.set(at.x, at.y, at.z);
      this.echo.mesh.rotation.y = at.yaw;
      lines.add((t, out) => {
        const o = echo.trail[Math.min(echo.trail.length - 1, echo.t + Math.floor(t * (left - 1)))];
        out.set(o.x, o.y + 0.06, o.z);
      }, WIRE, () => 0.02, (t) => 0.9 - 0.6 * t, 1.2, 0.8, -seconds * 5);
    }

    // What the office hides: somebody's memory in a bottle of nothing.
    if (w.prize) {
      const held = w.prize.by >= 0 && w.prize.by === (s.ride?.who ?? PLAYER);
      const at = held ? hands.left.palm(new Vector3()).add(b.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(0.08)) : new Vector3(w.prize.x, w.prize.y + (w.prize.by > 0 ? 0.35 : 0.1), w.prize.z);
      const size = held ? 0.045 : 0.22;
      for (const what of ['calm', 'longing'] as const) handful(shards, lines, at, what, size * (what === 'calm' ? 1.3 : 0.9), seconds, 0.9);
      // And where it goes: around the place you started from.
      // Where it fell, a thread of light stands up from it.
      if (w.prize.by < 0 && w.prize.woken && !w.prize.won) lines.add((t, out) => out.set(at.x + Math.sin(t * 9 + seconds * 2) * 0.05, at.y + 0.3 + t * 3.2, at.z + Math.cos(t * 9 + seconds * 2) * 0.05), WIRE, () => 0.03, (t) => 1.4 * (1 - t), 1.2, 0.6, -seconds * 2);
      if (held) {
        const { x, y, z } = w.place.start;
        for (const k of [0, 1, 2, 3]) for (const [up, much] of [[0.05, 1.4], [0.05 + ((seconds * 0.5) % 1) * 1.4, 1.1 * (1 - ((seconds * 0.5) % 1))]]) {
          lines.add((t, out) => out.set(x + Math.cos(((k + t) * Math.PI) / 2) * 3.4, y + up, z + Math.sin(((k + t) * Math.PI) / 2) * 3.4), WIRE, () => 0.03, () => much, 1);
        }
      }
    }
    this.systems.update(w, hands, crowd, camera, dt, seconds, input, this.mark);
    this.lucid.update(w, hands, crowd, camera, dt, seconds, part);
    this.vivid.update(w, hands, crowd, casts, camera, dt, seconds);
    this.orb.update(w, hands, casts, camera, dt, seconds, part);
    lines.end();
    shards.end();
  }
}
