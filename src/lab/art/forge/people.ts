import { CustomBlending, GLSL3, Group, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, SrcColorFactor, Vector3, ZeroFactor, type Bone, type Material, type Object3D, type SkinnedMesh } from 'three';
import type { Baked } from './props.ts';

type Way = 'x' | 'y' | 'z';
const AXES: Record<Way, Vector3> = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };

/** Slow noise between -1 and 1, the same at the same second. */
const drift = (t: number, seed: number): number => (Math.sin(t * 0.61 + seed * 1.7) + Math.sin(t * 1.07 + seed * 4.1) * 0.6 + Math.sin(t * 0.23 + seed * 9.3)) / 2.6;

/** The baked light doesn't know that people stand here, so each brings the dark under their feet along. */
function shade(): Mesh {
  const g = new PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2);
  const m = new ShaderMaterial({
    glslVersion: GLSL3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor,
    vertexShader: 'out vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      in vec2 vAt; layout(location = 0) out vec4 color;
      float soft(vec2 p, vec2 size) { return exp(-dot(p / size, p / size)); }
      void main() {
        float under = 1.0 - 0.52 * soft(vAt, vec2(0.46, 0.40));
        for (float s = -1.0; s < 2.0; s += 2.0) under *= 1.0 - 0.62 * soft(vAt - vec2(s * 0.11, 0.05), vec2(0.085, 0.17));
        color = vec4(vec3(under), 1.0);
      }`,
  });
  const mesh = new Mesh(g, m);
  mesh.position.y = 0.006;
  mesh.renderOrder = 1;
  mesh.layers.set(1);
  return mesh;
}

/** Somebody who stands there: breathes, shifts their weight, looks around. The file's own pose is the pose they come back to. */
export class Person {
  readonly root = new Group();
  private readonly bones = new Map<string, { bone: Bone; at: Vector3 }>();
  private readonly turn = new Quaternion();
  private readonly seed: number;
  /** How much the right arm joins in. */
  private still = 1;

  constructor(near: Baked, far: Baked, material: (b: Baked) => Material, [x, y, z, yaw]: number[], seed: number) {
    this.seed = seed;
    const mesh = near.mesh as SkinnedMesh, light = far.mesh as SkinnedMesh;
    mesh.material = material(near);
    light.material = material(far);
    // One skeleton moves both: what the eye sees and what the puddles see.
    light.bind(mesh.skeleton, light.bindMatrix);
    mesh.layers.set(1);
    light.layers.set(2);
    mesh.frustumCulled = light.frustumCulled = false;
    this.root.add(near.root, light, shade());
    this.root.position.set(x, y, z);
    this.root.rotation.y = (yaw * Math.PI) / 180;
    for (const bone of mesh.skeleton.bones) this.bones.set(bone.name, { bone, at: bone.position.clone() });
  }

  /** Puts something into the right fist. `at` and `up` are where the fist closed when the pose was made. The arm keeps still from then on. */
  hold(thing: Object3D, at: number[], up: number[]): void {
    const hand = this.bones.get('hand.R') ?? this.bones.get('handR');
    if (!hand) return;
    this.root.updateMatrixWorld(true);
    // Bones have no turn of their own in the file, so the body's directions are the hand's too.
    thing.position.fromArray(at).sub(this.root.worldToLocal(hand.bone.getWorldPosition(new Vector3())));
    thing.quaternion.setFromUnitVectors(AXES.y, new Vector3().fromArray(up).normalize());
    hand.bone.add(thing);
    this.still = 0.25;
  }

  private lean(name: string, ...turns: [Way, number][]): void {
    // The loader drops the dots from names.
    const b = this.bones.get(name) ?? this.bones.get(name.replace('.', ''));
    if (!b) return;
    b.bone.quaternion.identity();
    for (const [axis, degrees] of turns) b.bone.quaternion.multiply(this.turn.setFromAxisAngle(AXES[axis], (degrees * Math.PI) / 180));
  }

  update(seconds: number): void {
    const t = seconds + this.seed * 13.7;
    // In for a third of the breath, out for the rest.
    const beat = (t / 3.9) % 1, air = beat < 0.36 ? 0.5 - 0.5 * Math.cos((beat / 0.36) * Math.PI) : 0.5 + 0.5 * Math.cos(((beat - 0.36) / 0.64) * Math.PI);
    const weight = drift(t * 0.45, this.seed), look = drift(t * 0.5, this.seed + 3), nod = drift(t * 0.62, this.seed + 5);
    const hips = this.bones.get('hips')!;
    hips.bone.position.copy(hips.at).add(new Vector3(weight * 0.009, 0, 0));
    this.lean('hips', ['z', weight * 0.7]);
    for (const s of ['L', 'R']) {
      this.lean(`thigh.${s}`, ['z', -weight * 1.25]);
      this.lean(`foot.${s}`, ['z', weight * 0.55]);
      const side = s === 'L' ? 1 : -1;
      this.lean(`clavicle.${s}`, ['z', side * air * 1.3]);
      const free = s === 'R' ? this.still : 1;
      this.lean(`arm.${s}`, ['z', -side * air * free + drift(t * 0.7, side) * 0.5], ['x', drift(t * 0.5, 7 + side) * 0.9]);
      this.lean(`fore.${s}`, ['x', drift(t * 0.6, 11 + side) * 1.4]);
      this.lean(`hand.${s}`, ['x', drift(t * 0.8, 15 + side) * 2.4 * free]);
      for (let k = 2; k <= 5; k++) this.lean(`finger${k}-1.${s}`, ['x', free < 1 ? 0 : drift(t * 0.9, 20 + k + side * 3) * 3]);
    }
    this.lean('spine', ['x', -air * 0.5], ['z', -weight * 0.5]);
    this.lean('chest', ['x', -air * 1.1], ['y', look * 1.2]);
    this.lean('neck', ['x', air * 0.9 + nod * 0.8], ['y', look * 3]);
    this.lean('head', ['x', air * 0.6 + nod * 1.6], ['y', look * 6], ['z', drift(t * 0.4, this.seed + 8) * 1.2]);
  }
}
