import { Group, Quaternion, Texture, Vector3, type Bone, type IUniform, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { modelLoader } from '../render/files.ts';
import { somebody } from './material.ts';

/** The game's people, standing around in a landmark. Each one has its own way to stand, breathes, and looks about. */
export interface Person { group: Group; look(eye: Vector3, seconds: number): void }

const models = new Map<string, Promise<Object3D>>();
const model = (file: string): Promise<Object3D> => {
  let m = models.get(file);
  if (!m) models.set(file, (m = modelLoader().loadAsync(new URL(`people/${file}.glb`, document.baseURI).href).then((g) => g.scene)));
  return m;
};

type Way = readonly [x: number, y: number, z: number];
/** Where the upper arms and the lower arms point, left then right. The file looks along +z. */
const STANCES: readonly (readonly [Way, Way, Way, Way])[] = [
  [[0.13, -1, 0.02], [0.05, -1, 0.2], [-0.13, -1, 0.02], [-0.05, -1, 0.2]],
  // Reading something in one hand.
  [[0.14, -1, 0.03], [0.05, -1, 0.24], [-0.2, -1, 0.22], [0.42, 0.5, 0.8]],
  // Hands together in front.
  [[0.2, -1, 0.12], [-0.72, -0.5, 0.75], [-0.2, -1, 0.12], [0.72, -0.42, 0.8]],
  // One hand in a pocket.
  [[0.3, -1, -0.16], [-0.3, -1, 0.42], [-0.12, -1, 0.04], [-0.04, -1, 0.22]],
];

const nothing = new Texture();
function dressed(o: Object3D, uniforms: Record<string, IUniform>): void {
  o.traverse((m) => {
    const mesh = m as SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    const from = mesh.material as MeshStandardMaterial;
    const c = from.color;
    mesh.material = somebody(uniforms, {
      map: { value: from.map ?? nothing }, bumps: { value: from.normalMap ?? nothing }, rough: { value: from.roughnessMap ?? nothing },
      has: new Vector3(Number(Boolean(from.map)), Number(Boolean(from.normalMap)), Number(Boolean(from.roughnessMap))),
      tint: new Vector3(c.r, c.g, c.b), much: new Vector3(from.roughness, from.metalness, from.normalScale.x), hole: from.alphaTest, skin: from.name === 'skin',
    });
    mesh.frustumCulled = false;
  });
}

const [a, b, q, w] = [new Vector3(), new Vector3(), new Quaternion(), new Quaternion()];
/** Turns a bone so that the next one lies in direction `way`, as seen from the model itself. */
function point(root: Object3D, bone: Object3D, next: Object3D, way: Way): void {
  root.updateMatrixWorld(true);
  bone.getWorldPosition(a);
  next.getWorldPosition(b).sub(a).normalize();
  q.setFromUnitVectors(b, a.set(...way).normalize());
  bone.getWorldQuaternion(w).premultiply(q);
  bone.parent!.getWorldQuaternion(q).invert();
  bone.quaternion.copy(q.multiply(w));
}

export async function bring(who: string, uniforms: Record<string, IUniform>, at: Vector3, turn: number, seed: number): Promise<Person> {
  const files = await Promise.all([model(who), model(`${who}-far`)]);
  const group = new Group();
  const both = files.map((f) => {
    const o = clone(f);
    dressed(o, uniforms);
    const bones = new Map<string, Bone>();
    o.traverse((m) => { if ((m as Bone).isBone) bones.set(m.name, m as Bone); });
    const [ul, ll, ur, lr] = STANCES[(seed * 3 + who.length) % STANCES.length];
    for (const [from, to, way] of [['upperarm_l', 'lowerarm_l', ul], ['lowerarm_l', 'hand_l', ll], ['upperarm_r', 'lowerarm_r', ur], ['lowerarm_r', 'hand_r', lr], ['thigh_l', 'calf_l', [0.05, -1, seed % 2 ? 0.05 : -0.01]], ['calf_l', 'foot_l', [0.04, -1, -0.04]], ['thigh_r', 'calf_r', [-0.05, -1, seed % 2 ? -0.02 : 0.06]], ['calf_r', 'foot_r', [-0.05, -1, -0.05]]] as const) point(o, bones.get(from)!, bones.get(to)!, way as Way);
    // Feet lie flat again after the legs were turned.
    o.updateMatrixWorld(true);
    const low = Math.min(...['ball_l', 'ball_r'].map((n) => bones.get(n)!.getWorldPosition(new Vector3()).y));
    o.position.y -= low - 0.02;
    const still = new Map(['spine_02', 'neck_01', 'head', 'spine_01'].map((n) => [n, bones.get(n)!.quaternion.clone()]));
    group.add(o);
    return { o, bones, still };
  });
  group.position.copy(at);
  group.rotation.y = (turn * Math.PI) / 180;
  group.scale.setScalar(0.93 + ((seed * 37) % 10) * 0.006);
  const across = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0), out = new Vector3(0, 0, 1);
  return {
    group,
    look(eye, seconds) {
      const far = group.position.distanceTo(eye);
      group.visible = far < 140;
      if (!group.visible) return;
      both[0].o.visible = far < 16;
      both[1].o.visible = far >= 16;
      const { bones, still } = both[far < 16 ? 0 : 1];
      const t = seconds + seed * 11.7, slow = Math.sin(t * 0.31) * Math.sin(t * 0.13 + seed);
      const set = (n: string, x: number, y: number, z: number): void => { bones.get(n)!.quaternion.copy(still.get(n)!).multiply(q.setFromAxisAngle(across, x)).multiply(q.setFromAxisAngle(up, y)).multiply(q.setFromAxisAngle(out, z)); };
      set('spine_02', Math.sin(t * 1.5) * 0.012, slow * 0.05, Math.sin(t * 0.23) * 0.012);
      set('neck_01', 0.02, slow * 0.25, 0);
      set('head', 0.05 + Math.sin(t * 0.4) * 0.03, slow * 0.35, Math.sin(t * 0.17) * 0.03);
    },
  };
}
