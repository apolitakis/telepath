import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { YOU } from '../sim/health.ts';
import { PLAYER } from '../sim/mind.ts';
import { asideOf, newPerson, stepOf, type Person } from '../sim/people.ts';
import type { World } from '../sim/world.ts';
import { EMPTY } from './figures.ts';
import { Flier } from './flier.ts';
import type { Hands } from './hands.ts';
import type { Eyes } from './view.ts';

/*
 * You, as the camera behind you sees you. On the ground you walk like everybody else, with somebody from the rules as the
 * dummy. Off it `flier.ts` has you. And your arms follow the hands you would see in first person, so that every power, gun
 * and ledge has its gesture here as well, and no gesture has to be made twice.
 */

const ease = (from: number, to: number, rate: number, dt: number): number => from + (to - from) * (1 - Math.exp(-rate * dt));
const clamp = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const soft = (t: number): number => t * t * (3 - 2 * t);

/** How far a head turns on its neck before the feet have to follow. */
const NECK = 1.15;

type Side = 'left' | 'right';
const SIDES = ['left', 'right'] as const;

/** Where an arm seen from outside wants its wrist, in the world, and how much it wants that. */
export interface Reach { at: Vector3; turn: Quaternion; much: number; curls: number[] }

export class Self {
  readonly flier = new Flier();
  /** Somebody from the rules who stands where you stand. */
  readonly dummy: Person = newPerson(PLAYER, YOU, { kind: EMPTY, at: [0, 0, 0] });
  /** What the first-person hands hang before: your own eyes. */
  readonly eyes = new PerspectiveCamera(52, 16 / 9, 0.01, 10);
  /** 0 on your feet to 1 in the air. */
  air = 1;
  readonly reach: Record<Side, Reach> = { left: { at: new Vector3(), turn: new Quaternion(), much: 0, curls: [0, 0, 0, 0, 0] }, right: { at: new Vector3(), turn: new Quaternion(), much: 0, curls: [0, 0, 0, 0, 0] } };
  /** Left and right, in the world, once the figure has taken its pose. */
  readonly palms: readonly [Vector3, Vector3] = [new Vector3(), new Vector3()];
  /** You lean away from a wall that you run on: around the way you go, in radians. */
  lean = 0;
  on = false;
  /** Both hands are on an edge, which is where it is. */
  climbs = false;
  /** Your feet in this frame, and how long that was. */
  readonly feet = new Vector3();
  passed = 0;
  yaw = 0;
  private fade = 1;
  private hard = 0;
  private aim = { yaw: 0, pitch: 0 };
  private hurt = -9999;

  rest(): void {
    this.on = false;
    this.flier.rest();
    for (const side of SIDES) this.reach[side].much = 0;
  }

  /** Before the hands: where your eyes are, and where they aim. */
  look(body: NonNullable<Eyes['body']>, eyes: Eyes, dt: number): PerspectiveCamera {
    const to = body.aim ?? eyes;
    if (!this.on) this.aim = { yaw: to.yaw, pitch: to.pitch };
    // What the crosshair covers changes from one frame to the next, and arms have weight.
    const k = 1 - Math.exp(-26 * dt);
    this.aim.yaw += wrap(to.yaw - this.aim.yaw) * k;
    this.aim.pitch += (to.pitch - this.aim.pitch) * k;
    this.eyes.position.set(body.x, body.y + (body.tall ?? 1.62), body.z);
    this.eyes.rotation.set(this.aim.pitch, this.aim.yaw, 0, 'YXZ');
    this.eyes.updateMatrixWorld(true);
    return this.eyes;
  }

  /** After the hands have moved, and before anybody is drawn. */
  update(w: World, body: NonNullable<Eyes['body']>, eyes: Eyes, hands: Hands, dt: number): void {
    const me = w.player;
    const { dummy, feet } = this;
    const fresh = !this.on;
    this.on = true;
    this.passed = dt;
    const [ox, oz] = fresh ? [body.x, body.z] : [feet.x, feet.z];
    feet.set(body.x, body.y, body.z);
    const speed = Math.hypot(me.vx, me.vz);
    this.climbs = me.climb !== null;

    // --- What the hands are at ---
    let busy = 0;
    for (const side of SIDES) {
      const [reach, hand] = [this.reach[side], hands[side]];
      const wants = (hand.busy || me.climb !== null) && !me.flying ? 1 : 0;
      reach.much = fresh ? wants : ease(reach.much, wants, wants ? 17 : 6.5, dt);
      busy = Math.max(busy, reach.much);
      hand.curls(reach.curls);
      place.multiplyMatrices(hands.root.matrixWorld, hand.kept).decompose(reach.at, reach.turn, size);
      // The left hand is a mirrored right one, which no turn can say: across stays across.
      if (side === 'left') reach.turn.setFromRotationMatrix(place.multiply(FLIP).extractRotation(place));
      if (me.climb) {
        // The edge is a real place, and from outside one sees whether a hand is on it.
        const { x, z, dx, dz } = me.climb.edge;
        const s = side === 'right' ? 0.22 : -0.22;
        reach.at.set(x - dz * s - dx * 0.05, me.climb.to.y + 0.05, z + dx * s - dz * 0.05);
        reach.turn.setFromAxisAngle(UP, Math.atan2(-dx, -dz));
      }
    }

    // --- Which way you face ---
    // Free, you turn to where you go, and standing you stay as you are. With a hand up you face what it is for.
    const along = Math.atan2(-me.vx, -me.vz);
    let want = this.yaw;
    if (me.climb) want = Math.atan2(-me.climb.edge.dx, -me.climb.edge.dz);
    else if (me.flying) want = eyes.yaw;
    else if (me.wall) want = along;
    else if (busy > 0.15) want = this.aim.yaw;
    else if (speed > 0.7) want = along;
    else if (Math.abs(wrap(eyes.yaw - this.yaw)) > 2.2) want = eyes.yaw;
    if (fresh) this.yaw = me.flying || speed < 0.7 ? eyes.yaw : want;
    this.yaw += wrap(want - this.yaw) * (1 - Math.exp(-dt * (busy > 0.15 ? 17 : me.climb ? 14 : speed > 0.7 ? 10 : 5)));
    const side = me.wall ? -(me.wall.nx * Math.cos(this.yaw) - me.wall.nz * Math.sin(this.yaw)) : 0;
    this.lean = ease(this.lean, side * 0.42, 9, dt);

    // --- Feet or air ---
    const off = (!me.grounded && !me.wall && (me.offGround > 4 || me.vy > 1.5 || me.flying)) || me.climb !== null;
    if (off) this.hard = me.flying ? 1 : me.climb ? 0 : clamp((-me.vy - 5) / 13, 0, 1);
    const rate = off ? 1 / 0.13 : 1 / (0.15 + 0.4 * this.hard);
    this.fade = fresh ? (off || !me.grounded ? 1 : 0) : clamp(this.fade + (off ? 1 : -1) * rate * dt, 0, 1);
    this.air = soft(this.fade);

    // --- The dummy ---
    Object.assign(dummy, { x: feet.x, y: feet.y, z: feet.z, yaw: this.yaw, vx: me.vx, vz: me.vz, low: me.low * 0.85, pitch: clamp(eyes.pitch, -0.9, 0.9), look: clamp(wrap(eyes.yaw - this.yaw), -NECK, NECK), grounded: me.grounded });
    // Somebody who faces you from that far around looks ahead again.
    if (Math.abs(wrap(eyes.yaw - this.yaw)) > 2) dummy.look = 0;
    const far = Math.hypot(feet.x - ox, feet.z - oz);
    if (far < 2) dummy.steps += (me.wall ? Math.max(far, Math.hypot(far, me.vy * dt)) : far) / stepOf(speed, asideOf(dummy));
    if (me.hurtAt !== this.hurt && !fresh && me.hurtAt > 0) dummy.knock = { tick: w.tick, x: me.hurtX, z: me.hurtZ, how: 30 };
    this.hurt = me.hurtAt;

    this.flier.update(me, { ...body, hard: this.hard }, me.flying ? eyes.yaw : this.yaw, eyes.pitch, dt);
  }
}
const UP = new Vector3(0, 1, 0);
const FLIP = new Matrix4().makeScale(-1, 1, 1);
const place = new Matrix4();
const size = new Vector3();
