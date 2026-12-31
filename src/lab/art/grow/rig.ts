import { Bone, BufferAttribute, Skeleton, SkinnedMesh, type BufferGeometry, type Object3D } from 'three';
import { JOINTS } from './people.ts';
import { limb } from './sculpt.ts';
import { skin } from './skin.ts';

type P3 = [number, number, number];

export interface Person {
  mesh: SkinnedMesh;
  /** The same with a fifth of the triangles, for mirrors, shadows and across the street. */
  far: SkinnedMesh;
  bones: Record<string, Bone>;
}

/** Hangs a mesh on the skeleton: each point follows the bones nearest to it. */
export function rig(near: BufferGeometry, distant: BufferGeometry, only?: string): Person {
  const names = Object.keys(JOINTS);
  const bones = Object.fromEntries(names.map((name) => [name, new Bone()]));
  for (const name of names) {
    const { at, parent } = JOINTS[name];
    const from = parent ? JOINTS[parent].at : [0, 0, 0];
    bones[name].position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
    bones[name].name = name;
    if (parent) bones[parent].add(bones[name]);
  }
  for (const g of [near, distant]) weigh(g, names, only);
  const look = skin({ threeway: true, shaded: false });
  const skeleton = new Skeleton(names.map((n) => bones[n]));
  const [mesh, far] = [near, distant].map((g) => {
    const m = new SkinnedMesh(g, look);
    m.frustumCulled = false;
    return m;
  });
  mesh.add(bones.hips);
  for (const m of [mesh, far]) m.bind(skeleton);
  return { mesh, far, bones };
}

function weigh(g: BufferGeometry, names: string[], only?: string): void {
  const { position } = g.attributes;
  const index = new Uint8Array(position.count * 4);
  const weight = new Float32Array(position.count * 4);
  const fields = names.map((name) => limb(JOINTS[name].at, JOINTS[name].end, 0, 0));
  for (let i = 0; i < position.count; i++) {
    if (only) {
      index[i * 4] = names.indexOf(only);
      weight[i * 4] = 1;
      continue;
    }
    const near = fields.map((f, k) => [k, 1 / (f(position.getX(i), position.getY(i), position.getZ(i)) + 0.01) ** 5]).toSorted((a, b) => b[1] - a[1]).slice(0, 4);
    const all = near.reduce((sum, [, w]) => sum + w, 0);
    near.forEach(([k, w], j) => {
      index[i * 4 + j] = k;
      weight[i * 4 + j] = w / all;
    });
  }
  g.setAttribute('skinIndex', new BufferAttribute(index, 4));
  g.setAttribute('skinWeight', new BufferAttribute(weight, 4));
}

/** Everybody breathes, shifts their weight and looks about a little. `hold` lifts the right hand, as for an umbrella. */
export function breathe({ bones }: Person, t: number, own: number, hold = 0): void {
  const breath = Math.sin(t * 1.5 + own);
  bones.chest.scale.setScalar(1 + 0.008 * breath);
  bones.chest.rotation.x = -0.008 * breath;
  bones.spine.rotation.z = 0.012 * Math.sin(t * 0.37 + own * 2);
  bones.hips.position.x = 0.008 * Math.sin(t * 0.37 + own * 2);
  bones.neck.rotation.y = 0.12 * Math.sin(t * 0.23 + own) + 0.05 * Math.sin(t * 0.71 + own);
  bones.head.rotation.x = 0.02 * Math.sin(t * 0.5 + own);
  for (const [side, s] of [['left', 1], ['right', -1]] as const) bones[`${side}Arm`].rotation.z = s * (0.01 + 0.008 * breath);
  if (!hold) return;
  bones.rightArm.rotation.x = -0.35 * hold;
  bones.rightFore.rotation.set(-1.75 * hold, 0, 0.35 * hold);
}

export function stand(them: Person[], at: P3, yaw: number, into: Object3D): void {
  for (const { mesh: near, far } of them) for (const mesh of [near, far]) {
    mesh.position.set(...at);
    mesh.rotation.y = (yaw * Math.PI) / 180;
    into.add(mesh);
  }
}
