import { Color, CustomBlending, Group, Matrix4, Mesh, OneFactor, PlaneGeometry, Quaternion, ShaderMaterial, Vector3, type PerspectiveCamera } from 'three';
import type { Settings } from '../app/settings.ts';
import { PLAIN_THOUGHT } from '../content/feelings.ts';
import type { Bullet, GunId, Strike } from '../sim/guns.ts';
import type { Happening, World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { ARMS, assemble, type Gear, type Now, type Touch } from './armory.ts';
import { GRIPS, type Hold } from './grips.ts';
import { POSES, tempo, type Hands, type Pose } from './hands.ts';
import { Ribbons } from './light-lines.ts';
import { caseShape, hard, Holes, Litter, Puffs, splinterShape } from './litter.ts';
import type { Crowd } from './people.ts';
import type { Move } from './powers.ts';
import { Shelves } from './shelves.ts';
import type { Manner, Sparks } from './sparks.ts';
import { thing } from './things.ts';

/** How the player's guns look: in the hand, in the air, and in whatever they hit. What each is made of is in armory.ts, the rules are in src/sim/guns.ts. */

const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
const [a, b, c, d] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const [m, n, q] = [new Matrix4(), new Matrix4(), new Quaternion()];
const HOT = new Color(1, 0.62, 0.26);
const BRASS = new Color(1, 0.72, 0.36);
const plain = new Color(PLAIN_THOUGHT);
const SMOKE = new Color(0.62, 0.62, 0.66);
const DUST = new Color(0.5, 0.47, 0.43);
const SOAKED = new Color(0.16, 0.012, 0.01);
/** Lead on steel: they shoot off and bounce, and are gone at once. */
const RICOCHET: Manner = { life: [0.12, 0.5], size: 0.0045, speed: 6, drag: 2.2, fall: 9, stray: 0, flicker: 0.1, hot: 1, glow: 2.6 };
/** Grains of stone that nothing lights but the street. */
const GRIT: Manner = { life: [0.2, 0.55], size: 0.004, speed: 2.6, drag: 2, fall: 9, stray: 0, flicker: 0, hot: 0, glow: 0.35 };

/** Where the left elbow is, seen from a hand on a gun. */
const ELBOW = [-0.42, -0.5, 0.76] as const;
const ELBOW_RIGHT = [0.3, -0.55, 0.78] as const;
/** In the left hand everything is mirrored. */
const MIRROR = new Matrix4().makeScale(-1, 1, 1);
/** Guns that are thrown, and the file that flies. */
const THROWN: Partial<Record<GunId, string>> = { taken: 'gun', twins: 'twin' };
/** Meters over which a bullet, which starts at your eyes, seems to come out of the barrel. */
const MERGE = 9;

interface Trail { of: Bullet; from: Vector3; off: Vector3; age: number; far: number }

export class Guns {
  /** Everything in the street. */
  readonly group = new Group();
  /** What the hand holds. Its place is worked out from the palm. */
  readonly held = new Group();
  /** The one in the left hand, when there are two. */
  readonly second = new Group();
  /** While you look at yourself from outside, both are things in the street like any other. */
  readonly outside = [new Group(), new Group()] as const;
  readonly shelves = new Shelves();
  private readonly gear = new Map<GunId, Gear>();
  private twin: Gear | null = null;
  private readonly lamps: ShaderMaterial;
  private readonly flash: { mesh: Mesh; material: ShaderMaterial; age: number; size: number }[];
  private readonly lines = new Ribbons();
  private readonly puffs = new Puffs();
  private readonly holes = new Holes();
  private readonly brass = new Litter(caseShape(), hard(0xc9963f, 0.28, 1), 90, 0.005);
  private readonly splinters = [1, 2, 3].map((k) => new Litter(splinterShape(0.05 - k * 0.006, 0.006, k), hard(0x26282c, 0.4, 0.3), 24, 0.002));
  private readonly chips = new Litter(splinterShape(0.011, 0.003, 7), hard(0x2a2b2e, 0.5, 0.3), 130, 0.002);
  /** Magazines, empty hulls, a loader and guns, once their files are here. */
  private readonly loose = new Map<string, Litter>();
  private readonly trails: Trail[] = [];
  /** Where the slide or bolt is on its way back and forth, and seconds since the last shot, for both guns. */
  private readonly cycle = [1, 1];
  private since = 9;
  /** What the parts do right now, and how far the picture is between two ticks. */
  private part = 1;
  private out = true;
  private touch: { left?: Touch | null; right?: Touch | null } = {};
  /** Heat in the barrel: it smokes for a while after a few shots. */
  private heat = 0;
  /** A gun falls out of view when its hand needs to cast: how far it has, right and left. */
  private readonly fall = [1, 1];
  private readonly was = [false, false];
  private seconds = 0;
  private readonly sparks: Sparks;

  constructor(sparks: Sparks) {
    this.sparks = sparks;
    for (const g of [this.held, this.second]) g.matrixAutoUpdate = g.visible = false;
    for (const g of this.outside) g.matrixAutoUpdate = false;
    this.lamps = new ShaderMaterial({
      uniforms: { left: { value: 9 }, blink: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float left, blink;
        varying vec2 vUv;
        void main() {
          float x = vUv.x * 9.0, k = floor(x);
          vec2 p = vec2(fract(x) - 0.5, (vUv.y - 0.5) * 1.5);
          float lamp = smoothstep(0.36, 0.22, max(abs(p.x), abs(p.y)));
          float on = step(k + 0.5, left);
          vec3 c = left < 3.5 ? vec3(1.0, 0.16, 0.05) : vec3(0.25, 1.0, 0.5);
          gl_FragColor = vec4(c * lamp * (on * 1.5 + 0.03) * mix(1.0, blink, step(left, 0.5)) + vec3(0.9, 0.1, 0.04) * step(left, 0.5) * lamp * blink * 0.9, 1.0);
        }`,
    });
    this.flash = Array.from({ length: 2 }, () => {
      const material = flame();
      const mesh = new Mesh(new PlaneGeometry(2, 2), material);
      mesh.frustumCulled = mesh.visible = false;
      mesh.renderOrder = 44;
      this.group.add(mesh);
      return { mesh, material, age: 9, size: 1 };
    });
    this.group.add(...this.outside, this.lines.mesh, this.puffs.mesh, this.holes.mesh, this.brass.mesh, this.chips.mesh, ...this.splinters.map((x) => x.mesh));
  }

  /** Puts the parts together, when their files are here. */
  arm(): void {
    if (this.gear.size > 0 || !thing('pistol')[0]) return;
    for (const id of Object.keys(ARMS) as GunId[]) {
      const gear = assemble(id);
      this.gear.set(id, gear);
      this.held.add(gear.root);
    }
    this.twin = assemble('twins');
    this.second.add(this.twin.root);
    const strip = new Mesh(new PlaneGeometry(0.0176, 0.0036), this.lamps);
    strip.position.set(0, 0.045, 0.0506);
    this.gear.get('pistol')!.parts['pistol-slide'].add(strip);
    for (const [file, most, flat] of [['pistol-mag', 12, 0.012], ['carbine-mag', 8, 0.012], ['rifle-mag', 8, 0.013], ['shell', 30, 0.01], ['revolver-loader', 6, 0.012], ['gun', 4, 0.03], ['twin', 10, 0.02]] as const) {
      const part = thing(file)[0];
      if (!part) continue;
      const litter = new Litter(part.shape, part.material, most, flat);
      this.loose.set(file, litter);
      this.group.add(litter.mesh);
    }
    this.shelves.fill();
  }

  /** Hangs them in the hands of the body that you see, or back before your eyes. */
  show(hands: Hands, body: boolean): void {
    for (const [gun, out, { slip }] of [[this.held, this.outside[0], hands.right], [this.second, this.outside[1], hands.left]] as const) {
      const home = body ? out : hands.root;
      if (gun.parent !== home) home.add(gun);
      if (!body) continue;
      out.matrix.makeTranslation(slip).multiply(hands.root.matrixWorld);
      out.matrixWorldNeedsUpdate = true;
    }
  }

  private get litter(): Litter[] {
    return [this.brass, this.chips, ...this.splinters, ...this.loose.values()];
  }

  reset(): void {
    for (const x of [...this.litter, this.puffs, this.holes]) x.clear();
    this.trails.length = 0;
    this.heat = 0;
    this.since = 9;
    this.cycle.fill(1);
    this.fall.fill(1);
    this.out = true;
  }

  /** How far loading and the pump are, 0 to 1, or -1. */
  private times(w: World): { load: number; rack: number } {
    const { arm } = w;
    const cock = arm.kinds?.[arm.kind].cock;
    const late = Math.min(1, this.part);
    return { load: arm.load > 0 ? 1 - Math.max(0, arm.load - late) / arm.loads : -1, rack: cock && arm.cock > 0 && arm.cock <= cock[1] ? 1 - Math.max(0, arm.cock - late) / cock[1] : -1 };
  }

  /** Whether the left hand holds a gun of its own right now. */
  private both(w: World): boolean {
    return w.arm.kind === 'twins' && w.arm.leftAway === 0 && !w.powers.grip;
  }

  /** The pose the gun wants from a hand right now, if any. */
  pose(w: World, side: 'left' | 'right'): Omit<Move, 'left'> | null {
    const { arm } = w;
    if (!arm.kinds || w.powers.ride || w.powers.echo || w.player.climb) return null;
    // Out of the way while you choose.
    if (arm.shelves) return { pose: { ...POSES.feed, at: [0.2, -0.5, -0.3] }, stiff: 260, damp: 0.9 };
    const { load, rack } = this.times(w);
    const look = ARMS[arm.kind];
    const loading = load > 0.04 && load < 0.9;
    if (side === 'left') {
      // Down for the new one. Once it has it, `grasp` takes over.
      if (!this.both(w)) return load < 0 || load > 0.86 || arm.kind === 'twins' ? null : { pose: POSES.feed, stiff: 260, damp: 0.9 };
      if (arm.up === 0 && !arm.out) return null;
    } else if (arm.up === 0 && !arm.out) return null;
    const base: Pose = loading ? look.load : rack >= 0 && look.work ? look.work : look.up;
    const low = 1 - arm.up;
    const s = arm.steady;
    const run = w.player.running ? 0.16 : 0;
    // Trained hands bring long ones up to the eye, and pistols closer to the middle.
    const near = arm.kind === 'rifle' ? 1.6 : 1;
    const mirror = side === 'left' ? -1 : 1;
    return {
      pose: {
        ...base,
        at: [base.at[0] - 0.05 * s * near + low * 0.02, base.at[1] + 0.022 * s * near - low * 0.3 - run * 0.2, base.at[2] + low * 0.1 - s * 0.02],
        turn: [base.turn[0] + arm.pitch - low * 0.9 - run * 1.6, base.turn[1] + arm.yaw * mirror + run, base.turn[2]],
      },
      stiff: arm.up < 1 ? 620 : load >= 0 || rack >= 0 ? 190 : 1100, damp: load >= 0 ? 0.72 : 0.85,
    };
  }

  /** Called every tick with what happened in it. */
  happen(w: World, events: readonly Happening[], hands: Hands, crowd: Crowd, casts: Casts): void {
    const { arm } = w;
    const look = ARMS[arm.kind];
    for (const e of events) {
      if (e.what === 'fire') this.bang(w, e.hand === 'left', hands, casts);
      else if (e.what === 'toss') {
        for (const hand of arm.kind === 'twins' ? [hands.right, hands.left] : [hands.right]) hand.push(-1, 1.5, -7, -5);
        for (const of of arm.bullets) if (of.thrown && !this.trails.some((t) => t.of === of)) this.trail(w, of, hands.right.palm(new Vector3()));
      } else if (e.what === 'dry') {
        hands.right.push(0, 0, 0.3, -0.6);
        hands.right.flick(2);
      } else if (e.what === 'load') this.out = false;
      else if (e.what === 'feed') hands.right.push(0, 0.16, 0, 0.3);
      else if (e.what === 'loaded') {
        hands.right.push(0, 0.1, -0.7, -1.4);
        if (arm.kind === 'pistol') this.cycle[0] = 0.5;
      } else if (e.what === 'rack') {
        hands.right.push(0, 0.05, 0.4 * look.throws, 0.4, arm.kind === 'rifle' ? 0.3 : 0, arm.kind === 'rifle' ? -0.6 : 0);
        this.out = false;
      } else if (e.what === 'rob') crowd.bodies.get(e.who)?.disarm?.();
    }
    const many = 1 / Math.sqrt(Math.max(1, arm.strikes.length));
    arm.strikes.forEach((s, i) => {
      if (s.what === 'hole') this.hole(w, s, many);
      else if (s.what === 'clatter' || s.what === 'shove') this.land(s);
      else if (s.what === 'prick') crowd.bodies.get(s.who)?.stick?.(new Vector3(s.x, s.y, s.z), new Vector3(s.dx, s.dy, s.dz));
      else this.hit(w, s, crowd, casts, many, i);
    });
  }

  /** A shot, at the end of the gun it came from. */
  private bang(w: World, left: boolean, hands: Hands, casts: Casts): void {
    const { arm } = w;
    const look = ARMS[arm.kind];
    const hand = left ? hands.left : hands.right;
    const loud = look.throws;
    const calm = 1 - arm.steady * 0.5;
    hand.push(chance(-0.25, 0.25), loud, 3.4 * loud, 9 * loud * calm, chance(-0.9, 0.7), chance(-1.6, 1.2));
    hand.squeeze = 1;
    this.cycle[left ? 1 : 0] = 0;
    this.since = 0;
    this.out = look.port !== null && look.work === undefined;
    const tip = this.place(hands, look.muzzle, new Vector3(), left);
    const ahead = b.set(0, 0, -1).applyQuaternion(hands.root.quaternion).clone();
    for (const of of arm.bullets) this.trail(w, of, tip);
    if (look.flame === 0) {
      // Only a breath of gas.
      for (let i = 0; i < 4; i++) this.puffs.add(a.copy(tip).addScaledVector(ahead, 0.02), b.copy(ahead).multiplyScalar(chance(0.3, 1.1)), 0.012, chance(0.05, 0.1), chance(0.25, 0.5), 0.16, SMOKE);
      return;
    }
    const big = look.flame;
    this.heat = Math.min(1, this.heat + 0.16 * big);
    const wide = hands.right.wider;
    for (const f of this.flash) if (f.age > 1) {
      Object.assign(f, { age: 0, size: big * wide * chance(0.85, 1.15) });
      f.mesh.position.copy(tip).addScaledVector(ahead, 0.02);
      f.material.uniforms.seed.value = chance(0, 40);
      break;
    }
    casts.shake = Math.max(casts.shake, Math.min(0.8, 0.4 * loud));
    casts.light(tip.clone().addScaledVector(ahead, 0.6), HOT, 0.55 * Math.min(1.5, big), 9 + big * 2, 0.075);
    for (let i = 0; i < 3 * big; i++) this.puffs.add(a.copy(tip).addScaledVector(ahead, 0.03 + i * 0.05), b.copy(ahead).multiplyScalar(chance(0.8, 2.2) * Math.sqrt(big)).add(c.set(chance(-0.3, 0.3), chance(0, 0.4), chance(-0.3, 0.3))), 0.02, chance(0.1, 0.2) * Math.sqrt(big), chance(0.5, 1) * Math.sqrt(big), 0.2, SMOKE);
    this.sparks.burst(tip, Math.round(9 * big * big), BRASS, RICOCHET, w.player.y, { way: ahead, speed: 0.9 * Math.sqrt(big), round: 0.01, size: 0.7 });
    if (look.port && !look.work) this.eject(w, hands, left);
  }

  /** What is left of a cartridge goes over your shoulder, or out to the left from the left hand. */
  private eject(w: World, hands: Hands, left = false): void {
    const look = ARMS[w.arm.kind];
    if (!look.port) return;
    const port = this.place(hands, look.port, new Vector3(), left);
    const right = c.set(1, 0, 0).applyQuaternion(hands.root.quaternion);
    const ahead = d.set(0, 0, -1).applyQuaternion(hands.root.quaternion);
    const go = b.set(w.player.vx, 0, w.player.vz).addScaledVector(right, chance(1.1, 1.9)).addScaledVector(ahead, chance(-0.9, -0.2)).add(a.set(0, chance(1.5, 2.3), 0));
    if (w.arm.kind === 'shotgun') this.loose.get('shell')?.add(port, go, chance(10, 20));
    else this.brass.add(port, go, chance(18, 34), hands.right.wider * look.brass);
  }

  private speed(w: World, of: Bullet): number {
    return of.thrown ? 15 : w.arm.kinds?.[of.from].speed ?? 130;
  }

  private trail(w: World, of: Bullet, tip: Vector3): void {
    if (this.trails.some((t) => t.of === of)) return;
    const from = new Vector3(of.x, of.y, of.z);
    const back = (of.age * this.speed(w, of)) / 60;
    from.addScaledVector(a.set(of.dx, of.dy, of.dz), of.thrown ? 0 : -back);
    this.trails.push({ of, from, off: tip.clone().sub(from), age: 0, far: 0 });
    if (of.thrown || of.from === 'dart') return;
    // What is clear lets it through, and keeps a hole.
    const pane = w.space.ray(from.x, from.y, from.z, of.dx, of.dy, of.dz, 60, false);
    if (pane?.box.clear && pane.box.skin === 'glass') this.holes.add(from.clone().addScaledVector(a, pane.t), new Vector3(pane.nx, pane.ny, pane.nz), true);
  }

  /** In a wall: a crater, dust out of it, and grit. */
  private hole(w: World, s: Strike, many: number): void {
    const at = new Vector3(s.x, s.y, s.z);
    const hit = w.space.ray(at.x - s.dx * 0.1, at.y - s.dy * 0.1, at.z - s.dz * 0.1, s.dx, s.dy, s.dz, 0.3);
    const n = hit ? new Vector3(hit.nx, hit.ny, hit.nz) : new Vector3(-s.dx, -s.dy, -s.dz);
    if (hit && !hit.box.soft) this.holes.add(at, n);
    const metal = hit && ['metal', 'pipe', 'crate', 'screen', 'sign'].includes(hit.box.skin);
    if (s.from === 'dart') return;
    const some = (of: number): number => Math.max(1, Math.round(of * many));
    for (let i = 0; i < some(5); i++) this.puffs.add(a.copy(at).addScaledVector(n, 0.03), b.copy(n).multiplyScalar(chance(0.4, 2)).add(c.randomDirection().multiplyScalar(0.5)), 0.03, chance(0.16, 0.38), chance(0.5, 1.3), metal ? 0.16 : 0.42, DUST, 0.05);
    this.sparks.burst(at, some(metal ? 34 : 7), BRASS, RICOCHET, w.player.y, { way: n, speed: metal ? 1 : 0.6, round: 0.01 });
    this.sparks.burst(at, some(26), DUST, GRIT, w.player.y, { way: n, round: 0.02 });
    for (let i = 0; i < some(4); i++) this.chips.add(a.copy(at).addScaledVector(n, 0.03), b.copy(n).multiplyScalar(chance(0.8, 2.4)).add(c.randomDirection()), chance(6, 20), chance(0.3, 0.7));
  }

  private hit(w: World, e: Strike, crowd: Crowd, casts: Casts, many: number, nth: number): void {
    const s = e;
    const p = w.people[e.who - 1];
    if (!p) return;
    const some = (of: number): number => Math.max(1, Math.round(of * many));
    const at = new Vector3(e.x, e.y, e.z);
    const way = new Vector3(s.dx, s.dy, s.dz);
    crowd.bodies.get(e.who)?.mark?.(at, way, s.zone, e.what === 'ping' ? 'dent' : e.what === 'plate' ? 'broken' : 'wound');
    const back = way.clone().multiplyScalar(-1);
    if (e.what === 'flesh') {
      for (let i = 0; i < some(4); i++) this.puffs.add(at, b.copy(way).multiplyScalar(chance(-0.6, 1)).add(c.randomDirection().multiplyScalar(0.4)), 0.02, chance(0.08, 0.17), chance(0.25, 0.5), 0.5, SOAKED, -0.25);
      return;
    }
    const broken = e.what === 'plate';
    back.y += 0.35;
    this.sparks.burst(at, some(broken ? 90 : 30), BRASS, RICOCHET, p.y, { way: back, speed: broken ? 0.9 : 0.75, round: 0.02 });
    if (nth === 0) casts.light(at.clone().addScaledVector(back, 0.15), HOT, broken ? 1.1 : 0.45, 2.6, broken ? 0.14 : 0.07);
    for (let i = 0; i < some(broken ? 6 : 2); i++) this.puffs.add(at, b.copy(back).multiplyScalar(chance(0.3, 1.4)).add(c.randomDirection().multiplyScalar(0.7)), 0.03, chance(0.12, broken ? 0.36 : 0.18), chance(0.4, 0.9), 0.3, SMOKE);
    for (let i = 0; i < some(broken ? 26 : 3); i++) this.chips.add(at, b.copy(back).multiplyScalar(chance(0.6, 3)).add(c.randomDirection().multiplyScalar(1.6)), chance(8, 30), chance(0.6, 1.5));
    if (broken) for (const [i, kind] of this.splinters.entries()) for (let k = 0; k < 3; k++) kind.add(a.copy(at).add(c.randomDirection().multiplyScalar(0.05)), b.copy(back).multiplyScalar(chance(0.8, 2.6)).add(c.randomDirection().multiplyScalar(1.3)).add(d.set(0, 1.1, 0)), chance(5, 18), chance(0.7, 1.15) + i * 0.05);
  }

  /** An empty gun hits something and falls. */
  private land(e: Strike): void {
    const trail = this.trails.find((t) => t.of.thrown && Math.hypot(t.of.x - e.x, t.of.z - e.z) < 0.5) ?? this.trails.find((t) => t.of.thrown);
    if (!trail) return;
    this.trails.splice(this.trails.indexOf(trail), 1);
    const { dx, dz } = trail.of;
    this.loose.get(THROWN[trail.of.from] ?? 'gun')?.add(a.set(e.x - dx * 0.08, e.y, e.z - dz * 0.08), b.set(-dx * 1.6, 1.2, -dz * 1.6), chance(5, 9), 1, this.tumble(trail.age));
  }

  private tumble(age: number): Quaternion {
    return new Quaternion().setFromAxisAngle(a.set(0.9, 0.3, 0.2).normalize(), -age * 15);
  }

  /** A place on the gun, for the street. */
  private place(hands: Hands, at: readonly [number, number, number], out: Vector3, left = false): Vector3 {
    out.set(...at).applyMatrix4(left ? this.second.matrix : this.held.matrix).applyMatrix4(hands.root.matrixWorld);
    const hand = left ? hands.left : hands.right;
    return hand.afar ? out.add(hand.slip) : hand.seen(out);
  }

  /** Lies in the palm, or falls out of view because that hand has something better to do. */
  private carry(i: 0 | 1, own: boolean, wanted: boolean, casting: boolean, hands: Hands, dt: number, hold: Hold): void {
    const gun = i === 0 ? this.held : this.second;
    if (this.was[i] && !wanted && casting) this.fall[i] = 0;
    this.was[i] = wanted;
    this.fall[i] = Math.min(1, this.fall[i] + dt / 0.22);
    gun.visible = wanted || (own && this.fall[i] < 1);
    if (wanted) {
      gun.matrix.copy(hands.root.matrixWorld).invert().multiply(i === 0 ? hands.right.held : hands.left.held).multiply(GRIPS[hold].thing);
      if (i === 1) gun.matrix.multiply(MIRROR);
    } else if (gun.visible) gun.matrix.premultiply(m.makeTranslation(dt * (i === 0 ? 0.35 : -0.35), -dt * (0.4 + this.fall[i] * 4.5), dt * 0.3)).multiply(m.makeRotationX(dt * 5));
    gun.matrixWorldNeedsUpdate = true;
  }

  update(w: World, hands: Hands, crowd: Crowd, camera: PerspectiveCamera, dt: number, part: number, settings: Settings, casting: boolean, free: boolean): void {
    const { arm } = w;
    this.seconds += dt;
    this.part = part;
    const own = arm.kinds !== null && !w.powers.ride && !w.powers.echo;
    const { load } = this.times(w);
    // New ones come out of your coat.
    const gone = arm.kind === 'twins' && load >= 0 && load < 0.35;
    const wanted = own && arm.up > 0.5 && !casting && !gone;
    // Between the shelves the world stands still, and your hands and the shelves don't.
    const mine = arm.shelves ? dt * tempo.hand : dt;
    this.carry(0, own, wanted, casting && arm.out, hands, mine, arm.kind);
    this.carry(1, own && arm.kind === 'twins', wanted && free && this.both(w), arm.out, hands, mine, 'twins');
    for (const [id, gear] of this.gear) gear.root.visible = id === arm.kind;
    this.parts(w, hands, dt);
    this.grasp(w, hands, mine, wanted, free);
    this.shelves.update(w, hands, camera, mine);

    this.lines.begin(camera);
    this.trace(w, dt, part);
    if (arm.from > 0 && arm.steady > 0.05 && this.held.visible) {
      // Whose training it is: a thread from their head to your wrist.
      const from = crowd.headOf(w.people[arm.from - 1]).clone();
      const to = hands.right.palm(new Vector3());
      const sag = Math.min(0.5, from.distanceTo(to) * 0.05);
      this.lines.add((t, out) => out.lerpVectors(from, to, t).add(a.set(0, -Math.sin(t * Math.PI) * sag + Math.sin(t * 19 + this.seconds * 5) * 0.012, 0)), plain, () => 0.006, (t) => arm.steady * (0.35 + 0.5 * t), 0.5, 0.6, -this.seconds * 3);
    }
    this.lines.end();

    for (const f of this.flash) {
      f.age += dt;
      const k = f.age / 0.05;
      f.mesh.visible = k < 1;
      const level = [0.3, 1, 1.9][settings.flash];
      f.material.uniforms.much.value = (1 - k) * level;
      f.mesh.quaternion.copy(camera.quaternion);
      f.mesh.scale.setScalar(f.size * 0.15 * (0.75 + k * 0.5) * (settings.flash === 0 ? 0.6 : 1));
    }
    // The barrel smokes on.
    this.heat = Math.max(0, this.heat - dt * 0.22);
    if (this.held.visible && this.heat > 0.3 && Math.random() < dt * 22 * this.heat) {
      this.puffs.add(this.place(hands, ARMS[arm.kind].muzzle, c), b.set(chance(-0.04, 0.04), 0.14, chance(-0.04, 0.04)), 0.008, chance(0.04, 0.09), chance(0.7, 1.3), 0.13 * this.heat, SMOKE, 0.22);
    }
    this.puffs.update(dt);
    for (const x of this.litter) x.update(w.space, dt);
  }

  /** Both hands on it. The left one helps while it is free, and lets go to cast, to carry and to load. The right one works a bolt. */
  private grasp(w: World, hands: Hands, dt: number, wanted: boolean, free: boolean): void {
    const { arm } = w;
    const { left, right } = hands;
    const theirs = w.powers.ride !== null && hands.gun.visible;
    const kind = theirs ? 'taken' : arm.kind;
    const { load } = this.times(w);
    const from = theirs ? hands.gun.matrix : this.held.matrix;
    const at = (t: Touch): Matrix4 => m.multiplyMatrices(from, t.at);

    const work = wanted && !theirs ? this.touch.right ?? null : null;
    right.grasp(work ? work.hold : theirs || wanted ? kind : null);
    right.lay(work?.on ?? null, work?.hold ?? 'bolt', work ? at(work) : from, ELBOW_RIGHT, dt);

    if (kind === 'twins') {
      left.grasp(this.second.visible && this.was[1] ? 'twins' : null);
      return left.lay(null, 'pistolHelp', from, ELBOW, dt);
    }
    let on: Touch | null = null;
    if (free && !w.player.climb && (theirs || wanted)) {
      const own = theirs ? undefined : this.touch.left;
      if (own) on = own;
      else if ((load < 0 || load > 0.86) && (theirs || arm.up > 0.8)) on = { on: kind, hold: `${kind}Help`, at: HERE };
    }
    left.grasp(on?.hold ?? null);
    if (on) left.busy = true;
    left.lay(on?.on ?? null, on?.hold ?? 'pistolHelp', on ? at(on) : from, ELBOW, dt);
  }

  /** Slides, drums, bolts and magazines, the lamps, and what falls out of them. */
  private parts(w: World, hands: Hands, dt: number): void {
    const { arm } = w;
    const gear = this.gear.get(arm.kind);
    if (!gear) return;
    const { load, rack } = this.times(w);
    this.since += dt;
    // Back with the shot, and forward again by its spring.
    const open = this.cycle.map((k, i) => {
      this.cycle[i] = Math.min(1, k + dt / 0.085);
      return this.cycle[i] < 1 ? Math.max(0, Math.min(1, Math.sin(Math.min(1, this.cycle[i] * 1.15) * Math.PI) * 1.25)) : 0;
    });
    const now: Now = { arm, open: open[0], since: this.since, load, clumsy: 1 - arm.steady, rack, seconds: this.seconds };
    this.touch = ARMS[arm.kind].move(gear, now);
    if (this.twin && arm.kind === 'twins') ARMS.twins.move(this.twin, { ...now, open: open[1] });
    this.lamps.uniforms.left.value = load >= 0 ? (load > 0.9 ? 9 : 0) : arm.rounds;
    this.lamps.uniforms.blink.value = Math.sin(this.seconds * 11) > 0 ? 1 : 0.15;
    if (!this.held.visible) return;

    if (!this.out && rack > 0.3) {
      this.out = true;
      this.eject(w, hands);
    }
    if (arm.kind === 'revolver') this.empty(w, hands, load);
    const mag = gear.parts[`${arm.kind}-mag`];
    if (!this.out && mag && load >= 0.15) {
      this.out = true;
      mag.updateMatrix();
      const at = n.multiplyMatrices(hands.root.matrixWorld, this.held.matrix).multiply(mag.matrix);
      this.loose.get(`${arm.kind}-mag`)?.add(hands.right.seen(a.setFromMatrixPosition(at)), b.set(w.player.vx * 0.8, -1.6, w.player.vz * 0.8), chance(2, 5), 1, q.setFromRotationMatrix(at));
    }
    const at = (t: number): boolean => load > t && load < t + 1.01 / arm.loads;
    if (mag && at(0.745)) hands.right.push(0, 0.55, 0, 1.1);
    if (mag && now.clumsy > 0.5 && at(0.43)) hands.right.push(0.1, 0.2, 0, 0.5, 0, 0.8);
    if (arm.kind === 'revolver' && at(0.86)) hands.right.push(0.3, 0, 0, 0, 1.4, -4);
    if (arm.kind === 'dart' && at(0.82)) hands.right.push(0, 0.3, 0, 1.6);
  }

  /** Five cases fall out of the drum at once, and later the thing that held the new ones. */
  private empty(w: World, hands: Hands, load: number): void {
    const gear = this.gear.get('revolver')!;
    const drop = (part: Group, add: (at: Vector3, turn: Quaternion) => void): void => {
      const at = n.multiplyMatrices(hands.root.matrixWorld, this.held.matrix).multiply(part.matrix);
      const turn = new Quaternion().setFromRotationMatrix(at);
      add(hands.right.seen(new Vector3().setFromMatrixPosition(at)), turn);
    };
    const back = (): Vector3 => b.set(w.player.vx * 0.8 + chance(-0.25, 0.25), chance(-0.9, -0.3), w.player.vz * 0.8 + chance(-0.25, 0.25)).addScaledVector(c.set(0, 0, 1).applyQuaternion(hands.root.quaternion), chance(0.3, 0.8));
    if (!this.out && load >= 0.2) {
      this.out = true;
      this.dropped = false;
      drop(gear.parts['revolver-rounds'], (at) => {
        for (let i = 0; i < 5; i++) this.brass.add(a.copy(at).add(d.randomDirection().multiplyScalar(0.016)), back(), chance(6, 18), hands.right.wider * ARMS.revolver.brass);
      });
    }
    if (!this.dropped && load >= 0.68) {
      this.dropped = true;
      drop(gear.parts['revolver-loader'], (at, turn) => this.loose.get('revolver-loader')?.add(at, back(), chance(3, 8), hands.right.wider, turn));
    }
  }
  private dropped = true;

  /** Thin warm lines after bullets, from the barrel to where you looked. */
  private trace(w: World, dt: number, part: number): void {
    for (const all of this.flying.values()) for (const one of all) one.visible = false;
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i];
      const { of, from, off } = t;
      t.age += dt;
      const flying = w.arm.bullets.includes(of);
      const way = a.set(of.dx, of.dy, of.dz).clone();
      const fast = this.speed(w, of);
      const ahead = flying ? ((part - 1) * fast) / 60 : 0;
      const far = Math.max(0.01, Math.hypot(of.x - from.x, of.y - from.y, of.z - from.z) + ahead);
      if (of.thrown || of.from === 'dart') {
        if (!flying) {
          if (!of.thrown) this.trails.splice(i, 1);
          continue;
        }
        // A gun turns over as it goes, and a dart doesn't.
        const at = b.set(of.x, of.y, of.z).addScaledVector(way, ahead).addScaledVector(off, Math.max(0, 1 - far / 4));
        this.fly(of.thrown ? THROWN[of.from] ?? 'gun' : 'dart-needle', at, of.thrown ? this.tumble(t.age) : q.setFromUnitVectors(c.set(0, 0, -1), way));
        continue;
      }
      const tail = Math.max(0, (t.age - 0.03) * fast);
      if (tail > far && !flying) {
        this.trails.splice(i, 1);
        continue;
      }
      const start = Math.max(0.35, Math.min(far, Math.max(tail, far - 7)));
      if (far - start < 0.05) continue;
      this.lines.add((k, out) => {
        const l = start + (far - start) * k;
        out.copy(from).addScaledVector(way, l).addScaledVector(off, Math.max(0, 1 - l / MERGE) ** 1.5);
      }, HOT, (k) => 0.002 + 0.006 * k, (k) => 0.12 + 1.5 * k * k, 0.25);
    }
  }

  /** Guns and darts on their way through the air, by file. */
  private readonly flying = new Map<string, Group[]>();
  private fly(file: string, at: Vector3, turn: Quaternion): void {
    const all = this.flying.get(file) ?? [];
    this.flying.set(file, all);
    let one = all.find((g) => !g.visible);
    if (!one) {
      one = new Group();
      for (const { shape, material } of thing(file)) one.add(new Mesh(shape, material));
      all.push(one);
      this.group.add(one);
    }
    one.visible = true;
    one.position.copy(at);
    one.quaternion.copy(turn);
  }
}

const HERE = new Matrix4();

/** Burning gas, seen from behind: a white core, five ragged tongues, and a wide warm glow. */
function flame(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { much: { value: 0 }, seed: { value: 0 } }, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor,
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float much, seed;
      varying vec2 vAt;
      float h(float n) { return fract(sin(n * 127.1 + seed * 31.7) * 43758.5); }
      float smoothH(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
      void main() {
        float r = length(vAt), turn = atan(vAt.y, vAt.x);
        if (r > 1.0) discard;
        float tongues = 0.0;
        for (int i = 0; i < 5; i++) {
          float way = (float(i) + 0.5 * (h(float(i)) - 0.5)) * 1.2566 + 0.6 + seed;
          float off = abs(mod(turn - way + 3.14159, 6.28318) - 3.14159);
          float reach = 0.35 + 0.6 * h(float(i) + 9.0);
          float wide = (0.30 - 0.22 * r / reach) * (0.7 + 0.6 * smoothH(r * 14.0 + float(i) * 7.0));
          tongues += smoothstep(wide, wide * 0.2, off) * smoothstep(reach, reach * 0.25, r);
        }
        float core = smoothstep(0.24, 0.02, r * (0.85 + 0.3 * smoothH(turn * 3.0)));
        float glow = pow(1.0 - r, 3.0) * 0.28;
        vec3 c = vec3(1.0, 0.45, 0.13) * (tongues * 1.5 + glow) + vec3(1.0, 0.8, 0.5) * core * 3.2;
        gl_FragColor = vec4(c * much, 0.0);
      }`,
  });
}
