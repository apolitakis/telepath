import { Color, Group, Mesh, Vector3, type PerspectiveCamera } from 'three';
import { HALVES, KITS } from '../content/kits.ts';
import { THINGS } from '../sim/powers.ts';
import type { World } from '../sim/world.ts';
import { flat } from './block.ts';
import { bodyMaterial } from './body.ts';
import { sculpt, type Lump } from './clay.ts';
import { Hand, POSES } from './hands.ts';
import { Ribbons, Shards } from './light-lines.ts';
import { handful, sign, WIRE } from './powers.ts';

/** A pot of clay with a neck, for two hands to float over. */
const POT: readonly Lump[] = [
  { a: [0, 0.05, 0], r: 0.3, flat: [1, 0.2, 1], bone: 0, paint: 1, melt: 0.02 },
  { a: [0, 0.12, 0], b: [0, 0.55, 0], r: 0.23, rb: 0.12, bone: 0, paint: 0, melt: 0.05 },
  { a: [0, 0.6, 0], b: [0, 0.8, 0], r: 0.1, rb: 0.2, bone: 0, paint: 0, melt: 0.06 },
  { a: [0, 0.86, 0], r: 0.23, flat: [1, 0.22, 1], bone: 0, paint: 1, melt: 0.02 },
];
/** A striped post with a wheel on top: turn it, and somebody else comes to the plaza. */
const POLE: readonly Lump[] = [
  { a: [0, 0.06, 0], r: 0.26, flat: [1, 0.25, 1], bone: 0, paint: 1, melt: 0.02 },
  ...[0, 1, 2, 3, 4].map((i): Lump => ({ a: [0, 0.16 + i * 0.2, 0], b: [0, 0.3 + i * 0.2, 0], r: 0.075, bone: 0, paint: i % 2, melt: 0.006 })),
  { a: [0, 1.28, 0], r: 0.24, flat: [1, 1, 0.3], bone: 0, paint: 0, melt: 0.01 },
  { a: [0, 1.28, 0], r: 0.14, flat: [1, 1, 0.62], bone: 0, paint: 1, melt: 0.006 },
  ...[0, 1, 2, 3, 4, 5].map((i): Lump => ({ a: [Math.cos(i * 1.047) * 0.26, 1.28 + Math.sin(i * 1.047) * 0.26, 0], r: 0.045, bone: 0, paint: 1, melt: 0.01 })),
];

/** The four kits at the start: a pair of painted hands over a pot, each showing what it does. */
export class Stands {
  readonly group = new Group();
  readonly shade = new Group();
  private readonly hands: { left: Hand; right: Hand; at: Vector3; kit: (typeof KITS)[number]; root: Group }[] = [];
  private readonly lines = new Ribbons();
  private readonly shards = new Shards();

  constructor(w: World) {
    const pot = sculpt(POT, 0.015);
    for (const s of w.place.stands ?? []) {
      const kit = KITS.find((k) => k.id === s.kit)!;
      const paint = [{ color: kit.color, shine: 0.5 }, { color: 0xfff3d6, shine: 0.3 }];
      const base = new Mesh(pot, bodyMaterial(paint));
      const base2 = new Mesh(pot, flat);
      base.position.set(s.x, s.y, s.z);
      base2.position.copy(base.position);
      const root = new Group();
      root.position.set(s.x, s.y + 1.22, s.z);
      root.rotation.y = Math.atan2(w.place.start.x - s.x, w.place.start.z - s.z) + Math.PI;
      const hands = { left: new Hand(-1, true), right: new Hand(1, true) };
      for (const h of [hands.left, hands.right]) {
        h.paint(kit.color);
        root.add(h.root);
      }
      this.group.add(base, root);
      this.shade.add(base2);
      this.hands.push({ ...hands, at: root.position, kit, root });
    }
    if (w.place.post) {
      const pole = sculpt(POLE, 0.018);
      const base = new Mesh(pole, bodyMaterial([{ color: 0xff5a36, shine: 0.5 }, { color: 0xfff3d6, shine: 0.3 }]));
      const base2 = new Mesh(pole, flat);
      base.position.set(w.place.post.x, w.place.post.y, w.place.post.z);
      base.rotation.y = Math.atan2(w.place.start.x - w.place.post.x, w.place.start.z - w.place.post.z);
      base2.position.copy(base.position);
      base2.rotation.copy(base.rotation);
      this.group.add(base);
      this.shade.add(base2);
    }
    this.group.add(this.lines.mesh, this.shards.mesh);
  }

  update(w: World, camera: PerspectiveCamera, dt: number, seconds: number): void {
    this.lines.begin(camera);
    this.shards.begin();
    // Far away nobody sees fingers move.
    const near = Math.hypot(camera.position.x - w.place.start.x, camera.position.z - w.place.start.z) < 26;
    for (const { root } of this.hands) root.visible = near;
    if (near) this.hands.forEach(({ left, right, at, kit, root }, i) => {
      const float = Math.sin(seconds * 1.3 + i * 1.7) * 0.02;
      root.position.y = at.y;
      root.updateMatrixWorld(true);
      const has = { left: w.powers.left === kit.left, right: w.powers.right === kit.right };
      for (const [side, h] of [['left', left], ['right', right]] as const) {
        const s = side === 'left' ? -1 : 1;
        const beat = Math.max(0, Math.sin(seconds * 1.1 + i * 1.4 + (s < 0 ? 0 : 2.2)));
        h.root.visible = !has[side];
        h.go(beat > 0.55 ? SHOW[kit[side]] : POSES.offer, 90, 0.65);
        h.update(dt, [0, float + s * 0.004, 0.36], [0, 0, 0]);
        h.root.updateMatrixWorld(true);
      }
      const mid = new Vector3(at.x, at.y + 0.02 + float, at.z);
      if (kit.id === 'throw') handful(this.shards, this.lines, mid, (['fear', 'anger', 'calm', 'grief', 'longing'] as const)[Math.floor(seconds / 1.6 + i) % 5], 0.07, seconds, 1);
      else if (kit.id === 'wire') for (const f of [1, 2, 3]) {
        const [p, q] = [left.tip(f).clone(), right.tip(f).clone()];
        if (left.root.visible && right.root.visible) this.lines.add((t, out) => out.lerpVectors(p, q, t).add(new Vector3(0, Math.sin(t * Math.PI * 3 + seconds * 9 + f) * 0.012 * Math.sin(t * Math.PI), 0)), WIRE, () => 0.004, () => 1.2, 1, 3, seconds * 2);
      } else if (kit.id === 'edit') {
        // A little you that hops from place to place.
        const hop = Math.floor(seconds * 0.9) % 3;
        const x = mid.x + [-0.12, 0.02, 0.13][hop];
        for (const [y, long, thick] of [[0.0, 0.05, 0.022], [0.075, 0.022, 0.018]]) this.shards.add(new Vector3(x, mid.y + y, mid.z), UP, long, thick, PLAIN, 1.6);
      } else if (kit.id === 'memory') {
        // A walk, and the same walk fading behind it.
        for (let n = 0; n < 5; n++) {
          const t = (seconds * 0.45 - n * 0.07 + 10) % 1;
          const x = mid.x + (t - 0.5) * 0.3;
          for (const [y, long, thick] of [[0.0, 0.05, 0.022], [0.075, 0.022, 0.018]]) this.shards.add(new Vector3(x, mid.y + y + Math.abs(Math.sin(t * 12)) * 0.01, mid.z), UP, long * (1 - n * 0.1), thick * (1 - n * 0.16), PLAIN, (1.6 - n * 0.32) * Math.sin(t * Math.PI));
        }
      } else if (kit.id === 'borrow') sign(this.lines, THINGS[Math.floor(seconds / 1.3) % 4], mid, new Vector3(1, 0, 0).applyQuaternion(root.quaternion), UP, 0.085, seconds, 0.9);
      else for (const r of [0.1, 0.055, 0.02]) {
        // An eye that looks around.
        const look = r < 0.09 ? Math.sin(seconds * 1.6) * 0.03 : 0;
        const across = new Vector3(1, 0, 0).applyQuaternion(root.quaternion);
        this.lines.add((t, out) => {
          const turn = t * Math.PI * 2;
          const x = Math.cos(turn) * r * (r > 0.09 ? 1.25 : 1) + look;
          out.set(mid.x + across.x * x, mid.y + Math.sin(turn) * r * (r > 0.09 ? 0.6 : 1), mid.z + across.z * x);
        }, PLAIN, () => 0.005, () => 1.4, 1);
      }
    });
    this.lines.end();
    this.shards.end();
  }
}

const UP = new Vector3(0, 1, 0);
const PLAIN = new Color(0xfff3c8);
const SHOW = {
  whom: POSES.point, wish: POSES.point, dream: POSES.plant, send: POSES.fling, join: POSES.beckon, conduct: POSES.raise, borrow: POSES.pull, give: POSES.fling, take: POSES.pull, throw: POSES.fling, tie: POSES.pinch, knot: POSES.wrist, place: POSES.plant, trade: POSES.flip, forget: POSES.wipe, echo: POSES.snap, enter: POSES.reach, twitch: POSES.claw,
} as const satisfies Record<keyof typeof HALVES, unknown>;
