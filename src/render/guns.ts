import { Color, CustomBlending, Group, Matrix4, Mesh, OneFactor, PlaneGeometry, Quaternion, ShaderMaterial, Vector3, type PerspectiveCamera } from 'three';
import type { Settings } from '../app/settings.ts';
import { PLAIN_THOUGHT } from '../content/feelings.ts';
import type { Bullet } from '../sim/guns.ts';
import type { Happening, World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { GRIPS, type Hold } from './grips.ts';
import { POSES, type Hands, type Pose } from './hands.ts';
import { Ribbons } from './light-lines.ts';
import { caseShape, hard, Holes, Litter, Puffs, splinterShape } from './litter.ts';
import type { Crowd } from './people.ts';
import type { Move } from './powers.ts';
import type { Manner, Sparks } from './sparks.ts';
import { thing } from './things.ts';

/** How the player's gun looks: in the hand, in the air, and in whatever it hits. The rules are in src/sim/guns.ts. */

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

/** Ends of the two guns, in their own space. */
const MUZZLE = { pistol: [0, 0.052, -0.14], taken: [0, 0.05, -0.29] } as const;
const PORT = { pistol: [0.014, 0.057, -0.022], taken: [0.022, 0.05, -0.05] } as const;
/** Where the left elbow is, seen from a hand on a gun. */
const ELBOW = [-0.42, -0.5, 0.76] as const;
const BACK = 0.038;
/** Meters over which a bullet, which starts at your eyes, seems to come out of the barrel. */
const MERGE = 9;

interface Trail { of: Bullet; from: Vector3; off: Vector3; age: number; far: number }

export class Guns {
  /** Everything in the street. */
  readonly group = new Group();
  /** What the hand holds. Its place is worked out from the palm. */
  readonly held = new Group();
  private readonly slide = new Group();
  private readonly mag = new Group();
  private readonly pistol = new Group();
  private readonly taken = new Group();
  private readonly lamps: ShaderMaterial;
  private readonly flash: { mesh: Mesh; material: ShaderMaterial; age: number; size: number }[];
  private readonly lines = new Ribbons();
  private readonly puffs = new Puffs();
  private readonly holes = new Holes();
  private readonly brass = new Litter(caseShape(), hard(0xc9963f, 0.28, 1), 90, 0.005);
  private readonly splinters = [1, 2, 3].map((k) => new Litter(splinterShape(0.05 - k * 0.006, 0.006, k), hard(0x26282c, 0.4, 0.3), 24, 0.002));
  private readonly chips = new Litter(splinterShape(0.011, 0.003, 7), hard(0x2a2b2e, 0.5, 0.3), 130, 0.002);
  /** Magazines and a gun, once their files are here. */
  private dropped: Litter | null = null;
  private thrown: Litter | null = null;
  private readonly trails: Trail[] = [];
  /** 0 shut, 1 all the way back. */
  private open = 0;
  private cycle = 1;
  /** Heat in the barrel: it smokes for a while after a few shots. */
  private heat = 0;
  /** The gun falls out of view when the hand needs to cast. */
  private fall = 1;
  private was = false;
  private magIn = true;
  private seconds = 0;
  private readonly sparks: Sparks;

  constructor(sparks: Sparks) {
    this.sparks = sparks;
    this.held.matrixAutoUpdate = false;
    this.held.visible = false;
    this.pistol.add(this.slide, this.mag);
    this.held.add(this.pistol, this.taken);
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
    const strip = new Mesh(new PlaneGeometry(0.0176, 0.0036), this.lamps);
    strip.position.set(0, 0.045, 0.0506);
    this.slide.add(strip);
    this.flash = Array.from({ length: 2 }, () => {
      const material = flame();
      const mesh = new Mesh(new PlaneGeometry(2, 2), material);
      mesh.frustumCulled = mesh.visible = false;
      mesh.renderOrder = 44;
      this.group.add(mesh);
      return { mesh, material, age: 9, size: 1 };
    });
    this.group.add(this.lines.mesh, this.puffs.mesh, this.holes.mesh, this.brass.mesh, this.chips.mesh, ...this.splinters.map((x) => x.mesh));
  }

  /** Puts the parts together, when their files are here. */
  arm(): void {
    if (this.dropped || !thing('pistol')[0]) return;
    const add = (to: Group, file: string): void => {
      for (const { shape, material } of thing(file)) {
        const mesh = new Mesh(shape, material);
        mesh.frustumCulled = false;
        to.add(mesh);
      }
    };
    add(this.pistol, 'pistol');
    add(this.slide, 'pistol-slide');
    add(this.mag, 'pistol-mag');
    add(this.taken, 'gun');
    const [mag, gun] = [thing('pistol-mag')[0], thing('gun')[0]];
    this.dropped = new Litter(mag.shape, mag.material, 12, 0.012);
    this.thrown = new Litter(gun.shape, gun.material, 4, 0.03);
    this.group.add(this.dropped.mesh, this.thrown.mesh);
  }

  reset(): void {
    for (const x of [this.brass, this.chips, ...this.splinters, this.dropped, this.thrown, this.puffs, this.holes]) x?.clear();
    this.trails.length = 0;
    this.open = this.heat = 0;
    this.cycle = this.fall = 1;
    this.magIn = true;
  }

  /** The pose the gun wants from a hand right now, if any. */
  pose(w: World, side: 'left' | 'right'): Omit<Move, 'left'> | null {
    const { arm } = w;
    if (!arm.kinds || w.powers.ride || w.powers.echo || w.player.climb) return null;
    const t = arm.load > 0 ? 1 - arm.load / arm.loads : -1;
    if (side === 'left') {
      // Down for the new one. Once it has it, `help` takes over.
      return t < 0 || t > 0.86 ? null : { pose: POSES.feed, stiff: 260, damp: 0.9 };
    }
    if (arm.up === 0 && !arm.out) return null;
    const base: Pose = arm.kind === 'taken' ? POSES.grip : t > 0.04 && t < 0.9 ? POSES.reload : POSES.pistol;
    const low = 1 - arm.up;
    const s = arm.steady;
    const run = w.player.running ? 0.16 : 0;
    return {
      pose: {
        ...base,
        at: [base.at[0] - 0.05 * s + low * 0.02, base.at[1] + 0.022 * s - low * 0.3 - run * 0.2, base.at[2] + low * 0.1 - s * 0.02],
        turn: [base.turn[0] + arm.pitch - low * 0.9 - run * 1.6, base.turn[1] + arm.yaw + run, base.turn[2]],
      },
      stiff: arm.up < 1 ? 620 : t >= 0 ? 190 : 1100, damp: t >= 0 ? 0.72 : 0.85,
    };
  }

  /** Called every tick with what happened in it. */
  happen(w: World, events: readonly Happening[], hands: Hands, crowd: Crowd, casts: Casts): void {
    const { arm } = w;
    const { pistol, taken } = MUZZLE;
    for (const e of events) {
      if (e.what === 'fire') {
        const loud = arm.kind === 'pistol' ? 1 : 0.78;
        hands.right.push(chance(-0.25, 0.25), 1 * loud, 3.4 * loud, 9 * loud * (1 - arm.steady * 0.5), chance(-0.9, 0.7), chance(-1.6, 1.2));
        hands.right.squeeze = 1;
        this.cycle = 0;
        this.heat = Math.min(1, this.heat + 0.16);
        const tip = this.place(hands, arm.kind === 'pistol' ? pistol : taken, new Vector3());
        const ahead = b.set(0, 0, -1).applyQuaternion(hands.root.quaternion).clone();
        const wide = hands.right.wider;
        for (const f of this.flash) if (f.age > 1) {
          Object.assign(f, { age: 0, size: loud * wide * chance(0.85, 1.15) });
          f.mesh.position.copy(tip).addScaledVector(ahead, 0.02);
          f.material.uniforms.seed.value = chance(0, 40);
          break;
        }
        casts.shake = Math.max(casts.shake, 0.4 * loud);
        casts.light(tip.clone().addScaledVector(ahead, 0.6), HOT, 0.55 * loud, 9, 0.075);
        for (let i = 0; i < 3; i++) this.puffs.add(a.copy(tip).addScaledVector(ahead, 0.03 + i * 0.05), b.copy(ahead).multiplyScalar(chance(0.8, 2.2)).add(c.set(chance(-0.3, 0.3), chance(0, 0.4), chance(-0.3, 0.3))), 0.02, chance(0.1, 0.2), chance(0.5, 1), 0.2, SMOKE);
        this.sparks.burst(tip, 9, BRASS, RICOCHET, w.player.y, { way: ahead, speed: 0.9, round: 0.01, size: 0.7 });
        // The case goes over your right shoulder.
        const port = this.place(hands, PORT[arm.kind], new Vector3());
        const right = c.set(1, 0, 0).applyQuaternion(hands.root.quaternion);
        this.brass.add(port, b.set(w.player.vx, 0, w.player.vz).addScaledVector(right, chance(1.1, 1.9)).addScaledVector(ahead, chance(-0.9, -0.2)).add(a.set(0, chance(1.5, 2.3), 0)), chance(18, 34), wide * 0.75);
        for (const of of arm.bullets) this.trail(w, of, tip);
      } else if (e.what === 'toss') {
        hands.right.push(-1, 1.5, -7, -5);
        for (const of of arm.bullets) if (of.thrown && !this.trails.some((t) => t.of === of)) this.trail(w, of, hands.right.palm(new Vector3()));
      } else if (e.what === 'dry') {
        hands.right.push(0, 0, 0.3, -0.6);
        hands.right.flick(2);
      } else if (e.what === 'load') this.magIn = false;
      else if (e.what === 'loaded') {
        hands.right.push(0, 0.1, -0.7, -1.4);
        this.open = Math.max(this.open, 0.6);
      } else if (e.what === 'hole') this.hole(w, e);
      else if (e.what === 'clatter') this.land(e);
      else if (e.what === 'ping' || e.what === 'plate' || e.what === 'flesh') this.hit(w, e, crowd, casts);
      else if (e.what === 'rob') crowd.bodies.get(e.who)?.disarm?.();
      if (arm.struck?.thrown && arm.struck.who === e.who && e.what === 'shove') this.land(e);
    }
  }

  private trail(w: World, of: Bullet, tip: Vector3): void {
    if (this.trails.some((t) => t.of === of)) return;
    const from = new Vector3(of.x, of.y, of.z);
    const back = (of.age * 130) / 60;
    from.addScaledVector(a.set(of.dx, of.dy, of.dz), of.thrown ? 0 : -back);
    this.trails.push({ of, from, off: tip.clone().sub(from), age: 0, far: 0 });
    if (of.thrown) return;
    // What is clear lets it through, and keeps a hole.
    const pane = w.space.ray(from.x, from.y, from.z, of.dx, of.dy, of.dz, 60, false);
    if (pane?.box.clear && pane.box.skin === 'glass') this.holes.add(from.clone().addScaledVector(a, pane.t), new Vector3(pane.nx, pane.ny, pane.nz), true);
  }

  /** In a wall: a crater, dust out of it, and grit. */
  private hole(w: World, e: Happening): void {
    const at = new Vector3(e.x, e.y, e.z);
    const s = w.arm.struck;
    if (!s) return;
    const hit = w.space.ray(at.x - s.dx * 0.1, at.y - s.dy * 0.1, at.z - s.dz * 0.1, s.dx, s.dy, s.dz, 0.3);
    const n = hit ? new Vector3(hit.nx, hit.ny, hit.nz) : new Vector3(-s.dx, -s.dy, -s.dz);
    if (hit && !hit.box.soft) this.holes.add(at, n);
    const metal = hit && ['metal', 'pipe', 'crate', 'screen', 'sign'].includes(hit.box.skin);
    for (let i = 0; i < 5; i++) this.puffs.add(a.copy(at).addScaledVector(n, 0.03), b.copy(n).multiplyScalar(chance(0.4, 2)).add(c.randomDirection().multiplyScalar(0.5)), 0.03, chance(0.16, 0.38), chance(0.5, 1.3), metal ? 0.16 : 0.42, DUST, 0.05);
    this.sparks.burst(at, metal ? 34 : 7, BRASS, RICOCHET, w.player.y, { way: n, speed: metal ? 1 : 0.6, round: 0.01 });
    this.sparks.burst(at, 26, DUST, GRIT, w.player.y, { way: n, round: 0.02 });
    for (let i = 0; i < 4; i++) this.chips.add(a.copy(at).addScaledVector(n, 0.03), b.copy(n).multiplyScalar(chance(0.8, 2.4)).add(c.randomDirection()), chance(6, 20), chance(0.3, 0.7));
  }

  private hit(w: World, e: Happening, crowd: Crowd, casts: Casts): void {
    const s = w.arm.struck;
    const p = w.people[e.who - 1];
    if (!s || !p) return;
    const at = new Vector3(e.x, e.y, e.z);
    const way = new Vector3(s.dx, s.dy, s.dz);
    crowd.bodies.get(e.who)?.mark?.(at, way, s.zone, e.what === 'ping' ? 'dent' : e.what === 'plate' ? 'broken' : 'wound');
    const back = way.clone().multiplyScalar(-1);
    if (e.what === 'flesh') {
      for (let i = 0; i < 4; i++) this.puffs.add(at, b.copy(way).multiplyScalar(chance(-0.6, 1)).add(c.randomDirection().multiplyScalar(0.4)), 0.02, chance(0.08, 0.17), chance(0.25, 0.5), 0.5, SOAKED, -0.25);
      return;
    }
    const broken = e.what === 'plate';
    back.y += 0.35;
    this.sparks.burst(at, broken ? 90 : 30, BRASS, RICOCHET, p.y, { way: back, speed: broken ? 0.9 : 0.75, round: 0.02 });
    casts.light(at.clone().addScaledVector(back, 0.15), HOT, broken ? 1.1 : 0.45, 2.6, broken ? 0.14 : 0.07);
    for (let i = 0; i < (broken ? 6 : 2); i++) this.puffs.add(at, b.copy(back).multiplyScalar(chance(0.3, 1.4)).add(c.randomDirection().multiplyScalar(0.7)), 0.03, chance(0.12, broken ? 0.36 : 0.18), chance(0.4, 0.9), 0.3, SMOKE);
    for (let i = 0; i < (broken ? 26 : 3); i++) this.chips.add(at, b.copy(back).multiplyScalar(chance(0.6, 3)).add(c.randomDirection().multiplyScalar(1.6)), chance(8, 30), chance(0.6, 1.5));
    if (broken) for (const [i, kind] of this.splinters.entries()) for (let k = 0; k < 3; k++) kind.add(a.copy(at).add(c.randomDirection().multiplyScalar(0.05)), b.copy(back).multiplyScalar(chance(0.8, 2.6)).add(c.randomDirection().multiplyScalar(1.3)).add(d.set(0, 1.1, 0)), chance(5, 18), chance(0.7, 1.15) + i * 0.05);
  }

  /** An empty gun hits something and falls. */
  private land(e: Happening): void {
    const trail = this.trails.find((t) => t.of.thrown);
    if (!trail) return;
    this.trails.splice(this.trails.indexOf(trail), 1);
    const { dx, dz } = trail.of;
    this.thrown?.add(a.set(e.x - dx * 0.08, e.y, e.z - dz * 0.08), b.set(-dx * 1.6, 1.2, -dz * 1.6), chance(5, 9), 1, this.tumble(trail.age));
  }

  private tumble(age: number): Quaternion {
    return new Quaternion().setFromAxisAngle(a.set(0.9, 0.3, 0.2).normalize(), -age * 15);
  }

  /** A place on the gun, for the street. */
  private place(hands: Hands, at: readonly [number, number, number], out: Vector3): Vector3 {
    out.set(...at).applyMatrix4(this.held.matrix).applyMatrix4(hands.root.matrixWorld);
    return hands.right.seen(out);
  }

  update(w: World, hands: Hands, crowd: Crowd, camera: PerspectiveCamera, dt: number, part: number, settings: Settings, casting: boolean, free: boolean): void {
    const { arm } = w;
    this.seconds += dt;
    const own = arm.kinds !== null && !w.powers.ride && !w.powers.echo;
    const wanted = own && arm.up > 0.5 && !casting;
    if (this.was && !wanted && arm.out && casting) this.fall = 0;
    this.was = wanted;
    this.fall = Math.min(1, this.fall + dt / 0.22);
    this.held.visible = wanted || (own && this.fall < 1);
    if (wanted) {
      // The palm carries it.
      this.held.matrix.copy(hands.root.matrixWorld).invert().multiply(hands.right.held).multiply(GRIPS[arm.kind].thing);
    } else if (this.held.visible) {
      // Let go of, because that hand has something better to do.
      this.held.matrix.premultiply(m.makeTranslation(dt * 0.35, -dt * (0.4 + this.fall * 4.5), dt * 0.3)).multiply(m.makeRotationX(dt * 5));
    }
    this.pistol.visible = arm.kind === 'pistol';
    this.taken.visible = arm.kind === 'taken';
    this.parts(w, hands, dt);
    this.held.matrixWorldNeedsUpdate = true;
    this.grasp(w, hands, dt, wanted, free);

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
      this.puffs.add(this.place(hands, MUZZLE[arm.kind], c), b.set(chance(-0.04, 0.04), 0.14, chance(-0.04, 0.04)), 0.008, chance(0.04, 0.09), chance(0.7, 1.3), 0.13 * this.heat, SMOKE, 0.22);
    }
    this.puffs.update(dt);
    for (const x of [this.brass, this.chips, ...this.splinters, this.dropped, this.thrown]) x?.update(w.space, dt);
  }

  /** Both hands on it. The left one helps while it is free, and lets go to cast, to carry and to load. */
  private grasp(w: World, hands: Hands, dt: number, wanted: boolean, free: boolean): void {
    const { arm } = w;
    const { left, right } = hands;
    const theirs = w.powers.ride !== null && hands.gun.visible;
    const kind = theirs ? 'taken' : arm.kind;
    right.grasp(theirs || wanted ? kind : null);
    const t = arm.load > 0 ? 1 - arm.load / arm.loads : -1;
    let on: string | null = null;
    let hold: Hold = `${kind}Help`;
    m.copy(theirs ? hands.gun.matrix : this.held.matrix);
    if (free && !w.player.climb && (theirs || wanted)) {
      if (t < 0 || t > 0.86) on = theirs || arm.up > 0.8 ? kind : null;
      else if (t > 0.16 && t < 0.78) {
        on = hold = 'magazine';
        // The fingers slide down as it goes in, until only the palm pushes.
        const out = -this.mag.position.y / 0.978;
        m.multiply(this.mag.matrix).multiply(n.makeTranslation(0, -Math.max(0, 0.085 - out), 0));
      }
    }
    if (on) left.grasp(hold);
    else left.grasp(null);
    left.lay(on, hold, m, ELBOW, dt);
  }

  /** The slide, the magazine and the lamps. */
  private parts(w: World, hands: Hands, dt: number): void {
    const { arm } = w;
    const t = arm.load > 0 ? 1 - arm.load / arm.loads : -1;
    // Back with the shot, and forward again by its spring. Empty, it stays back.
    this.cycle = Math.min(1, this.cycle + dt / 0.085);
    const back = this.cycle < 1 ? Math.min(1, Math.sin(Math.min(1, this.cycle * 1.15) * Math.PI) * 1.25) : 0;
    const locked = arm.kind === 'pistol' && arm.rounds === 0 && this.cycle > 0.35;
    this.open = locked ? Math.max(this.open, 0.9) : Math.max(back, this.open - dt * 16);
    this.slide.position.z = this.open * BACK;
    this.lamps.uniforms.left.value = t >= 0 ? (t > 0.9 ? 9 : 0) : arm.rounds;
    this.lamps.uniforms.blink.value = Math.sin(this.seconds * 11) > 0 ? 1 : 0.15;

    // The old one drops, and a new one comes up, misses, and goes in.
    if (t < 0) {
      this.magIn = true;
      this.mag.visible = true;
      this.mag.position.set(0, 0, 0);
      this.mag.rotation.set(0, 0, 0);
      this.mag.updateMatrix();
      return;
    }
    const clumsy = 1 - arm.steady;
    let out = 0;
    let aside = 0;
    if (t < 0.15) out = (Math.max(0, t - 0.05) / 0.1) ** 2 * 0.13;
    else {
      if (!this.magIn) {
        this.magIn = true;
        this.mag.updateMatrix();
        const at = m.multiplyMatrices(hands.root.matrixWorld, this.held.matrix).multiply(this.mag.matrix);
        this.dropped?.add(hands.right.seen(a.setFromMatrixPosition(at)), b.set(w.player.vx * 0.8, -1.6, w.player.vz * 0.8), chance(2, 5), 1, q.setFromRotationMatrix(at));
      }
      const ease = (from: number, to: number): number => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * (3 - 2 * k); };
      // Up to the edge, a knock against it, off to the side, and then in, with a slap.
      out = 0.24 - 0.155 * ease(0.2, 0.42) + 0.03 * clumsy * ease(0.43, 0.48) - 0.03 * clumsy * ease(0.5, 0.62) - 0.055 * ease(0.62, 0.7) - 0.03 * ease(0.74, 0.77);
      aside = clumsy * (0.016 * ease(0.3, 0.42) + 0.012 * ease(0.43, 0.49) - 0.028 * ease(0.5, 0.63));
    }
    this.mag.visible = true;
    // The way in leans back with the grip.
    this.mag.position.set(-aside, -out * 0.978, out * 0.208 + aside * 0.5);
    this.mag.rotation.set(0, 0, -aside * 9);
    this.mag.updateMatrix();
    if (t > 0.745 && t < 0.745 + 1.01 / arm.loads) hands.right.push(0, 0.55, 0, 1.1);
    if (clumsy > 0.5 && t > 0.43 && t < 0.43 + 1.01 / arm.loads) hands.right.push(0.1, 0.2, 0, 0.5, 0, 0.8);
  }

  /** Thin warm lines after bullets, from the barrel to where you looked. */
  private trace(w: World, dt: number, part: number): void {
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i];
      const { of, from, off } = t;
      t.age += dt;
      const flying = w.arm.bullets.includes(of);
      const way = a.set(of.dx, of.dy, of.dz).clone();
      const ahead = flying ? ((part - 1) * (of.thrown ? 15 : 130)) / 60 : 0;
      const far = Math.max(0.01, Math.hypot(of.x - from.x, of.y - from.y, of.z - from.z) + ahead);
      if (of.thrown) {
        if (!flying) continue;
        // It turns over as it goes.
        const at = b.set(of.x, of.y, of.z).addScaledVector(way, ahead).addScaledVector(off, Math.max(0, 1 - far / 4));
        this.spinning(at, t.age);
        continue;
      }
      const tail = Math.max(0, (t.age - 0.03) * 130);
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
    this.flying.visible = this.trails.some((t) => t.of.thrown && w.arm.bullets.includes(t.of));
  }

  /** The gun on its way through the air. */
  private readonly flying = new Group();
  private spinning(at: Vector3, age: number): void {
    if (!this.flying.parent) {
      for (const { shape, material } of thing('gun')) this.flying.add(new Mesh(shape, material));
      this.group.add(this.flying);
    }
    this.flying.position.copy(at);
    this.flying.quaternion.copy(this.tumble(age));
  }
}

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
