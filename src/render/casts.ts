import { Color, Group, Vector3, type PerspectiveCamera } from 'three';
import type { Settings } from '../app/settings.ts';
import { PLAIN_THOUGHT } from '../content/feelings.ts';
import { AIM } from '../sim/people.ts';
import type { Happening, World } from '../sim/world.ts';
import { BUTTON } from '../sim/input.ts';
import { Arms, aside, type Move } from './arms.ts';
import type { Guns } from './guns.ts';
import type { Hands } from './hands.ts';
import { onEdge, onRungs, paddling, POSES, tempo } from './hands.ts';
import { Ribbons, Shards } from './light-lines.ts';
import type { Crowd } from './people.ts';
import { everywhere } from './light.ts';
import type { Works } from './powers.ts';
import { mannerOf, MANNERS, type Sparks } from './sparks.ts';
import { feelingColor } from './thoughts.ts';

interface Bit {
  at: Vector3;
  go: Vector3;
  age: number;
  life: number;
  long: number;
  thick: number;
  color: Color;
  much: number;
  drag: number;
  fall: number;
}
interface Flash {
  at: Vector3;
  color: Color;
  age: number;
  life: number;
  power: number;
  reach: number;
}

const INK = new Color(0.004, 0.002, 0.01);
const plain = new Color(PLAIN_THOUGHT);
/** Light that has gone out. */
const dull = new Color(0x5a4a86);
const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

/** Everything that flies: the needle of a Spike, what bursts out of a mind, and the ink that guns shoot. */
export class Casts {
  readonly group = new Group();
  private readonly lines = new Ribbons();
  private readonly shards = new Shards();
  private readonly bits: Bit[] = [];
  private readonly flashes: Flash[] = [];
  /** The needle on its way: from the fingers to a mind or a wall. */
  private needle: { to: Vector3; age: number; color: Color; found: boolean; deep: boolean; who: number } | null = null;
  /** Seconds left in which the right hand belongs to the cast. */
  private busy = 0;
  /** The color of what was hit last. */
  private last = plain;
  private readonly arms = new Arms();
  /** A moment of light over the whole picture, 0 to 1. */
  flash = 0;
  /** How hard the last hit rattled, for those who want the view to feel it. */
  shake = 0;

  /** Light that stays as long as somebody sets it each frame: what you hold in your hand. */
  steady: { at: Vector3; color: Color; power: number; reach: number } | null = null;
  /** The same for somebody else's hand. */
  other: { at: Vector3; color: Color; power: number; reach: number } | null = null;
  private readonly sparks: Sparks;

  constructor(sparks: Sparks) {
    this.sparks = sparks;
    this.group.add(this.lines.mesh, this.shards.mesh);
  }

  reset(): void {
    this.bits.length = this.flashes.length = 0;
    this.needle = null;
    this.busy = 0;
    this.arms.reset();
  }

  /** Called every tick with what happened in it. */
  happen(w: World, events: readonly Happening[], hands: Hands, crowd: Crowd): void {
    const { pressed } = w.player;
    if (pressed & (BUTTON.spike | BUTTON.right)) hands.right.near();
    if (pressed & BUTTON.left) hands.left.near();
    for (const e of events) {
      if (e.what === 'cast') {
        const s = w.spike;
        const target = w.people[s.to - 1];
        this.needle = { to: new Vector3(s.x, s.y, s.z), age: 0, color: target ? feelingColor(target.mind.feels.what) : plain, found: target !== undefined, deep: false, who: s.to };
        this.busy = 0.3;
        hands.right.hold = 0;
        hands.right.go(POSES.jab, 2600, 0.85);
        hands.right.push(-1.2, 0.8, -7.5, 0, 0, -1.5);
      } else if (e.what === 'jab' || e.what === 'crack') {
        const deep = e.what === 'crack';
        const p = w.people[e.who - 1];
        const at = crowd.headOf(p).clone();
        const color = feelingColor(p.mind.feels.what);
        this.last = color;
        if (this.needle) Object.assign(this.needle, { age: 0, found: true, deep });
        // The hand sticks in the wound for a moment, then tears loose.
        hands.right.hold = deep ? 0.1 : 0.045;
        this.busy = deep ? 0.34 : 0.2;
        this.shake = deep ? 1 : 0.35;
        this.flash = deep ? 0.14 : 0;
        const way = new Vector3(p.knock.x, 0.12, p.knock.z).normalize();
        this.burst(at, way, color, deep);
        this.sparks.burst(at, deep ? 700 : 190, color, mannerOf(color), p.y, { way: way.multiplyScalar(deep ? 1.5 : 1), speed: deep ? 1.5 : 1, round: 0.12 });
        this.sparks.burst(at, deep ? 260 : 70, plain, MANNERS.wire, p.y, { speed: deep ? 2 : 1.3 });
        this.light(at, color, deep ? 2.2 : 1.2, deep ? 6 : 4, deep ? 0.36 : 0.2);
      } else if (e.what === 'miss') {
        // It goes to pieces at the fingers, so you know it found nobody.
        const tip = hands.right.tip(1).clone();
        for (let i = 0; i < 16; i++) this.bit(tip, b.set(chance(-0.5, 0.5), chance(-0.1, 0.6), chance(-0.5, 0.5)), 0.016, 0.0022, i % 3 ? dull : plain, 1, chance(0.2, 0.45), 2.5, 3);
        for (let i = 0; i < 7; i++) this.bit(a.set(e.x, e.y, e.z), b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).multiplyScalar(1.4), 0.025, 0.004, plain, 0.9, 0.22, 6);
        this.sparks.burst(a.set(e.x, e.y, e.z), 50, plain, MANNERS.plain, e.y - 1.5);
        this.busy = 0.12;
      } else if (e.what === 'shot') {
        const body = crowd.bodies.get(e.who);
        const at = body ? body.muzzle : a.set(e.x, e.y, e.z);
        for (let i = 0; i < 9; i++) this.bit(at, b.set(chance(-1, 1), chance(-0.6, 1.2), chance(-1, 1)).multiplyScalar(chance(1, 3.4)), chance(0.02, 0.06), 0.011, INK, 1, chance(0.12, 0.3), 7);
      } else if (e.what === 'impact') {
        for (let i = 0; i < 12; i++) this.bit(a.set(e.x, e.y, e.z), b.set(chance(-1, 1), chance(-0.2, 1.4), chance(-1, 1)).multiplyScalar(chance(0.8, 3)), chance(0.015, 0.05), 0.012, INK, 1, chance(0.2, 0.5), 3, 6);
      } else if (e.what === 'hurt') {
        for (const hand of [hands.left, hands.right]) {
          hand.near();
          hand.push(0.15, 0.25, 1.4, 2.2, 0, chance(-2, 2));
        }
        hands.left.flick(9);
        this.shake = 1;
        this.arms.hurt();
      } else if (e.what === 'doubt') {
        // A lie falls to pieces.
        for (let i = 0; i < 22; i++) this.bit(a.set(e.x, e.y + 0.1, e.z), b.set(chance(-1, 1), chance(-0.3, 1), chance(-1, 1)).multiplyScalar(1.6), 0.05, 0.006, plain, 1.4, chance(0.3, 0.7), 4, 2);
      } else if (e.what === 'call') {
        const [x, y, z] = [e.x, e.y, e.z];
        for (let i = 0; i < 26; i++) {
          const t = (i / 26) * Math.PI * 2;
          this.bit(a.set(x, y, z), b.set(Math.cos(t) * 9, 0, Math.sin(t) * 9), 0.13, 0.008, plain, 0.9, 0.5, 3.2);
        }
      } else if (e.what === 'land' || e.what === 'slam') {
        this.arms.land(e.how);
        if (e.how > 5) for (const hand of [hands.left, hands.right]) hand.push(0, -0.6, 0, -0.8);
      } else if (e.what === 'dash') {
        this.arms.dash();
        for (const hand of [hands.left, hands.right]) {
          hand.near();
          hand.push(0.35, -0.1, 0.9, 0.6);
        }
      }
    }
  }

  /** What a jab knocks out of a mind, mostly through the far side. */
  private burst(at: Vector3, way: Vector3, color: Color, deep: boolean): void {
    // A star right where it went in, longest across the blow.
    for (let i = 0; i < (deep ? 18 : 12); i++) {
      b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize();
      b.addScaledVector(way, -0.7 * b.dot(way)).normalize().multiplyScalar(deep ? 7 : 5.5);
      this.bit(at, b, deep ? 0.2 : 0.15, deep ? 0.013 : 0.01, i % 3 === 0 ? plain : color, 2.4, deep ? 0.2 : 0.14, 16);
    }
    const n = deep ? 64 : 30;
    for (let i = 0; i < n; i++) {
      b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize().multiplyScalar(deep ? chance(0.6, 1.6) : 0.55).add(way).multiplyScalar(deep ? chance(1.5, 7.5) : chance(1.5, 6));
      this.bit(a.copy(at).addScaledVector(way, 0.05), b, chance(0.03, deep ? 0.13 : 0.085), chance(0.007, 0.018), i % 4 === 0 ? plain : color, 2, chance(0.16, deep ? 0.75 : 0.4), 5.5);
    }
    if (deep) for (let i = 0; i < 40; i++) {
      // And a ring, straight across the blow.
      const t = (i / 40) * Math.PI * 2;
      b.set(-way.z * Math.cos(t), Math.sin(t), way.x * Math.cos(t)).multiplyScalar(6.5);
      this.bit(at, b, 0.06, 0.011, color, 1.8, 0.34, 6);
    }
  }

  bit(at: Vector3, go: Vector3, long: number, thick: number, color: Color, much: number, life: number, drag: number, fall = 0): void {
    if (this.bits.length > 620) this.bits.shift();
    this.bits.push({ at: at.clone(), go: go.clone(), age: 0, life, long, thick, color, much, drag, fall });
  }

  light(at: Vector3, color: Color, power: number, reach: number, life: number): void {
    if (this.flashes.length > 3) this.flashes.shift();
    this.flashes.push({ at: at.clone(), color, age: 0, life, power, reach });
  }

  /** Poses the hands for what the body does, whenever no cast needs them. */
  private pose(w: World, hands: Hands, listening: boolean, dt: number, works: Works, guns: Guns, camera: PerspectiveCamera, seconds: number, swing: number): void {
    const p = w.player;
    const { arms } = this;
    arms.pass(p, w.powers.ride !== null, dt);
    const idle = (side: 'right' | 'left'): Move => {
      // Who listens, or bends time, needs both hands for it.
      const at: Move = listening ? { pose: w.powers.slow > 0 ? POSES.slow : POSES.listen, stiff: 190, damp: 0.75 } : arms.pose(p, side, hands.stride, seconds, swing);
      if (p.swims && !listening) return { pose: aside(paddling((p.strode / 1.9) % 1, Math.hypot(p.vx, p.vz) > 0.7, seconds, side === 'right' ? 1 : -1), camera.aspect), stiff: 90, damp: 0.9 };
      return { ...at, pose: aside(at.pose, camera.aspect) };
    };
    const go = (side: 'right' | 'left', power: Move | null, gun: Move | null): void => {
      // After a power the hand stays up for a moment. A gun takes it down with it.
      if (power && !gun) arms.used(side);
      const { pose, stiff, damp } = gun ?? power ?? idle(side);
      hands[side].go(pose, stiff, damp);
    };
    if (this.busy > 0) {
      arms.used('right');
      if (hands.right.hold <= 0) this.busy -= dt;
      if (this.busy <= 0.17 && w.spike.t > 3 && hands.right.hold <= 0) hands.right.go(POSES.ready, 210, 0.62);
    } else {
      const power = works.pose(w, 'right');
      go('right', power, power ? null : guns.pose(w, 'right'));
    }
    const gun = works.busy('left') ? null : guns.pose(w, 'left');
    const own = gun ?? works.pose(w, 'left');
    go('left', works.pose(w, 'left'), gun);
    if (!p.climb || w.powers.ride) return;
    // They reach for the edge, and then they stay on it while you go up.
    const firm = p.climb.t < 0.14 ? 900 : 3000;
    for (const [hand, side, free] of [[hands.right, 1, this.busy <= 0], [hands.left, -1, !own]] as const) if (free) hand.go((p.climb.over === undefined ? onEdge : onRungs)(p.climb, side, camera, hand.wider), p.climb.over === undefined ? firm : 1100, 1);
  }

  update(w: World, hands: Hands, crowd: Crowd, camera: PerspectiveCamera, dt: number, part: number, listening: boolean, works: Works, guns: Guns, seconds: number, swing: number): void {
    this.pose(w, hands, listening, dt * tempo.hand, works, guns, camera, seconds, swing);
    this.lines.begin(camera);
    this.shards.begin();
    this.flash *= Math.exp(-dt * 13);
    this.shake *= Math.exp(-dt * 9);

    const { needle } = this;
    let heat = 0;
    if (needle) {
      needle.age += dt;
      const life = needle.deep ? 0.2 : 0.11;
      if (needle.age > life) this.needle = null;
      else {
        const target = w.people[needle.who - 1];
        if (target) needle.to.copy(crowd.headOf(target));
        const left = 1 - needle.age / life;
        heat = left;
        const from = a.copy(hands.right.tip(1)).lerp(b.copy(hands.right.tip(2)), 0.5);
        const [fx, fy, fz, tx, ty, tz] = [from.x, from.y, from.z, needle.to.x, needle.to.y, needle.to.z];
        const far = from.distanceTo(needle.to);
        c.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).multiplyScalar(0.012);
        const [jx, jy, jz] = [c.x, c.y, c.z];
        const strands = needle.deep ? 3 : 1;
        for (let k = 0; k < strands; k++) {
          const curl = needle.deep ? 0.05 + (1 - left) * 0.16 : 0.008 + (1 - left) * 0.03;
          this.lines.add((t, out) => {
            const wave = Math.sin(t * Math.PI) * curl;
            out.set(fx + (tx - fx) * t + (jx + Math.sin(t * far * 2 + k * 2.1) * wave), fy + (ty - fy) * t + jy + Math.cos(t * far * 2 + k * 2.1) * wave, fz + (tz - fz) * t + jz);
          }, k === 0 ? plain : needle.color, (t) => (0.009 + 0.024 * t) * (0.4 + left) * (needle.found ? 1 : 0.6), () => (needle.found ? 2.6 : 1.3) * left, 0.9);
        }
        this.light(from, needle.color, 0.35, 1.6, 0.05);
      }
    }
    // The rings fill up as jabs in a row find the same mind. Full means the next one goes deep.
    const row = w.spike.t < 55 && w.spike.row < 3 ? w.spike.row : 0;
    heat = Math.max(heat, row === 2 ? 0.75 + 0.25 * Math.sin(w.tick * 0.5) : row * 0.3);
    for (const hand of [hands.right, hands.left]) {
      const mine = hand === hands.right ? heat : 0;
      hands.glow(hand, needle?.color ?? this.last, mine * 1.4 + (listening ? 0.35 : 0));
    }

    // Guns speak in ink. A line that thickens says where, and how soon.
    for (const p of w.people) {
      if (p.gun.phase !== 'aim' && p.gun.phase !== 'fire') continue;
      const body = crowd.bodies.get(p.id);
      if (!body) continue;
      const soon = p.gun.phase === 'fire' ? 1 : Math.max(0, 1 - p.gun.t / AIM);
      const { x: mx, y: my, z: mz } = body.muzzle;
      const far = Math.hypot(p.gun.x - mx, p.gun.y - my, p.gun.z - mz);
      // It stops short of your face.
      const k = Math.max(0.1, (far - 0.6) / far);
      const [tx, ty, tz] = [mx + (p.gun.x - mx) * k, my + (p.gun.y - my) * k, mz + (p.gun.z - mz) * k];
      this.lines.add((t, out) => out.set(mx + (tx - mx) * t, my + (ty - my) * t, mz + (tz - mz) * t), INK, (t) => (0.004 + 0.022 * soon * soon) * (1 - t * 0.55), () => 0.35 + 0.65 * soon, 1.4);
      const swell = 0.02 + 0.05 * soon * soon;
      this.shards.add(a.set(mx, my, mz), b.set(0, 1, 0), swell, swell, INK, 1);
    }
    for (const s of w.shots) {
      if (s.shell) continue;
      const ahead = s.held ? 0 : (part - 1) * 0.7;
      const [x, y, z] = [s.x + s.dx * ahead, s.y + s.dy * ahead, s.z + s.dz * ahead];
      const long = s.held ? 0.12 : Math.min(1.7, s.age * 0.7 + 0.2);
      this.lines.add((t, out) => out.set(x - s.dx * long * t, y - s.dy * long * t, z - s.dz * long * t), INK, (t) => 0.034 * (1 - t), () => 1, 1.6);
      this.shards.add(a.set(x, y, z), b.set(s.dx, s.dy, s.dz).normalize(), 0.12, 0.03, INK, 1);
    }

    for (let i = this.bits.length - 1; i >= 0; i--) {
      const o = this.bits[i];
      o.age += dt;
      if (o.age >= o.life) {
        this.bits.splice(i, 1);
        continue;
      }
      o.go.multiplyScalar(Math.exp(-o.drag * dt));
      o.go.y -= o.fall * dt;
      o.at.addScaledVector(o.go, dt);
      const k = 1 - o.age / o.life;
      const speed = o.go.length();
      this.shards.add(o.at, b.copy(o.go).divideScalar(speed || 1), o.long * (0.35 + Math.min(1.6, speed * 0.3)), o.thick * k, o.color, o.much * Math.min(1, k * 2.2));
    }
    this.lines.end();
    this.shards.end();

    // The brightest few flashes light the walls.
    for (let i = this.flashes.length - 1; i >= 0; i--) if ((this.flashes[i].age += dt) >= this.flashes[i].life) this.flashes.splice(i, 1);
    for (let i = 0; i < 4; i++) {
      // The steady one takes the last place, unless something louder needs it.
      const held = this.flashes[i] ? null : i === 3 ? this.steady : i === 2 ? this.other : null;
      const f = held ? { ...held, age: 0, life: 1 } : this.flashes[i];
      everywhere.thoughtAt.value[i].set(f?.at.x ?? 0, f?.at.y ?? -99, f?.at.z ?? 0, f?.reach ?? 1);
      everywhere.thoughtColor.value[i].copy(f?.color ?? INK).multiplyScalar(f ? f.power * (1 - f.age / f.life) ** 2 : 0);
    }
  }

  /** How the settings let this reach the eyes. */
  mood(settings: Settings): { flash: number; shake: number } {
    return { flash: this.flash * [0.35, 1, 2.4][settings.flash], shake: this.shake * [0, 0.5, 1.6][settings.shake] };
  }
}
