import { type Bone, type Group, MathUtils, Matrix4, Mesh, type MeshStandardMaterial, type Object3D, PlaneGeometry, Quaternion, ShaderMaterial, SkinnedMesh, Vector3 } from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { air, boxed } from './glsl.ts';
import { GAIN } from './lights.ts';
import { env, lampLoop } from './surface.ts';

/** Lets every sign and lamp of the corner light something that moves. */
function live(m: MeshStandardMaterial): void {
  const skin = m.name === 'skin';
  const hair = m.name.startsWith('hair');
  m.envMapIntensity = 2.2;
  // Edges of hair are cut in as many steps as a pixel has samples.
  if (m.alphaTest > 0) m.alphaToCoverage = true;
  if (m.transparent) m.depthWrite = false;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorld; varying vec3 vFlat;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz; vFlat = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorld; varying vec3 vFlat;\n${air} ${boxed}`)
      .replace('#include <envmap_physical_pars_fragment>', env)
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
        {
          vec3 flatN = normalize(vFlat) * (gl_FrontFacing ? 1.0 : -1.0);
          ${lampLoop(true)}
          float open = ${m.vertexColors ? 'clamp(vColor.g * 1.1, 0.0, 1.0)' : '1.0'};
          vec3 light = bentE; light *= ${(GAIN * 1.8).toFixed(1)} / (1.0 + dot(light, vec3(0.3, 0.6, 0.1)) * 1.2); shine *= ${GAIN.toFixed(1)};
          // Light goes a few millimeters into skin and comes out red.
          ${skin ? 'light = mix(light, light * vec3(1.25, 0.92, 0.85), 0.6);' : ''}
          reflectedLight.indirectDiffuse += light * RECIPROCAL_PI * material.diffuseColor;
          reflectedLight.directSpecular += min(shine, vec3(${hair ? '6.0' : '30.0'})) * open * smoothstep(0.08, 0.3, sqrt(a)) ${hair ? '* 0.6' : ''};
          reflectedLight.indirectSpecular *= mix(0.25, 1.0, open);
        }`)
      .replace('#include <opaque_fragment>', 'outgoingLight = haze(outgoingLight, cameraPosition, vWorld);\n#include <opaque_fragment>')
      .replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => `scan live ${m.name}`;
}

export interface Stance { at: [number, number, number]; yaw: number; pose: Record<string, [x: number, y: number, z: number]>; breath?: number; glance?: number; holds?: { side: 'l' | 'r'; at: [number, number, number]; elbow: [number, number, number]; fingers: [number, number, number]; lean: [number, number, number] } }

/** A person who stands and breathes. Angles are in degrees round the world's own axes, from the pose with arms held away. */
export class Standing {
  readonly root: Group;
  readonly bones = new Map<string, Object3D>();
  private readonly rest = new Map<string, Quaternion>();
  private readonly turn = new Quaternion();
  private readonly axis = new Vector3();
  private readonly stance: Stance;
  constructor(root: Group, stance: Stance) {
    [this.root, this.stance] = [root, stance];
    root.position.set(...stance.at);
    root.rotation.y = MathUtils.degToRad(stance.yaw);
    root.traverse((o) => {
      if ((o as Bone).isBone) this.bones.set(o.name, o);
      if (!(o instanceof SkinnedMesh || o instanceof Mesh)) return;
      o.frustumCulled = false;
      live(o.material as MeshStandardMaterial);
    });
    for (const [name, [x, y, z]] of Object.entries(stance.pose)) this.bend(name, x, y, z);
    for (const [name, bone] of this.bones) this.rest.set(name, bone.quaternion.clone());
  }

  /** Where a bone is, seen from the person's own feet. */
  private spot(name: string): Vector3 {
    return this.root.worldToLocal(this.bones.get(name)!.getWorldPosition(new Vector3()));
  }

  private face(name: string, to: Quaternion): void {
    const bone = this.bones.get(name)!;
    const up = bone.parent!.getWorldQuaternion(new Quaternion()).premultiply(this.root.getWorldQuaternion(new Quaternion()).invert());
    bone.quaternion.copy(up.invert().multiply(to));
    bone.updateMatrixWorld(true);
  }

  /** Brings a hand to a place, closes it round something upright, and puts that thing into it. */
  hold(thing: Object3D): void {
    const { side, at, elbow, fingers, lean } = this.stance.holds!;
    const n = (x: string): string => `${x}_${side}`;
    this.root.updateMatrixWorld(true);
    // The bones rest without a turn, so where they lie before any pose is in their own offsets.
    const lay = (name: string): Vector3 => {
      const v = new Vector3();
      for (let b: Object3D | null = this.bones.get(name)!; b && this.bones.has(b.name); b = b.parent) v.add(b.position);
      return v;
    };
    const [s0, e0, h0] = [lay(n('upperarm')), lay(n('lowerarm')), lay(n('hand'))];
    const [a, b] = [e0.distanceTo(s0), h0.distanceTo(e0)];
    const from = this.spot(n('upperarm'));
    const to = new Vector3(...at);
    const way = to.clone().sub(from);
    const far = Math.min(way.length(), (a + b) * 0.995);
    way.normalize();
    const out = new Vector3(...elbow).addScaledVector(way, -new Vector3(...elbow).dot(way)).normalize();
    const along = (a * a - b * b + far * far) / (2 * far);
    const mid = from.clone().addScaledVector(way, along).addScaledVector(out, Math.sqrt(Math.max(a * a - along * along, 0)));
    const end = from.clone().addScaledVector(way, far);
    this.face(n('upperarm'), new Quaternion().setFromUnitVectors(e0.clone().sub(s0).normalize(), mid.clone().sub(from).normalize()));
    this.face(n('lowerarm'), new Quaternion().setFromUnitVectors(h0.clone().sub(e0).normalize(), end.clone().sub(mid).normalize()));
    // The hand: fingers forward, thumb on top.
    const [index, small, middle] = [lay(n('index_01')), lay(n('pinky_01')), lay(n('middle_01'))];
    const basis = (f: Vector3, u: Vector3): Quaternion => {
      const x = f.clone().normalize();
      const y = u.clone().addScaledVector(x, -u.dot(x)).normalize();
      return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y)));
    };
    const reach = middle.clone().sub(h0);
    const across = index.clone().sub(small);
    this.face(n('hand'), basis(new Vector3(...fingers), new Vector3(0, 1, 0)).multiply(basis(reach, across).invert()));
    // Fingers close towards the side the thumb is on.
    const palm = lay(n('thumb_03')).sub(index);
    for (const v of [reach, across]) palm.addScaledVector(v.clone().normalize(), -palm.dot(v.clone().normalize()));
    palm.normalize();
    const curl = new Vector3().crossVectors(reach, palm).normalize();
    for (const [k, much] of [['_01', 62], ['_02', 78], ['_03', 48]] as const) for (const f of ['index', 'middle', 'ring', 'pinky']) this.bones.get(n(f + k))!.quaternion.setFromAxisAngle(curl, MathUtils.degToRad(much));
    for (const [k, much] of [['_02', 28], ['_03', 34]] as const) this.bones.get(n(`thumb${k}`))!.quaternion.setFromAxisAngle(curl, MathUtils.degToRad(much));
    const hand = this.bones.get(n('hand'))!;
    thing.position.copy(index).add(small).multiplyScalar(0.5).sub(h0).addScaledVector(palm, 0.026).addScaledVector(reach.normalize(), 0.012);
    hand.updateMatrixWorld(true);
    thing.quaternion.copy(hand.getWorldQuaternion(new Quaternion()).invert()).multiply(this.root.getWorldQuaternion(new Quaternion())).multiply(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...lean).normalize()));
    hand.add(thing);
    for (const [name, bone] of this.bones) this.rest.set(name, bone.quaternion.clone());
  }

  private bend(name: string, x: number, y: number, z: number): void {
    const bone = this.bones.get(name);
    if (!bone) return;
    for (const [i, much] of [x, y, z].entries()) if (much) bone.quaternion.premultiply(this.turn.setFromAxisAngle(this.axis.set(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0), MathUtils.degToRad(much)));
  }

  update(t: number): void {
    for (const [name, q] of this.rest) this.bones.get(name)!.quaternion.copy(q);
    const { breath = 1, glance = 1 } = this.stance;
    // In is quicker than out, and nobody holds quite still.
    const phase = (t * 0.23 * breath) % 1;
    const air2 = phase < 0.4 ? Math.sin((phase / 0.4 - 0.5) * Math.PI) : Math.cos(((phase - 0.4) / 0.6) * Math.PI);
    const sway = Math.sin(t * 0.37) + Math.sin(t * 0.61 + 1.3) * 0.6;
    this.bend('spine_03', -0.9 * air2, 0, 0.25 * sway);
    this.bend('spine_01', 0.35 * air2, 0, -0.35 * sway);
    this.bend('clavicle_l', 0, 0, 1.1 * air2);
    this.bend('clavicle_r', 0, 0, -1.1 * air2);
    const look = Math.sin(t * 0.21) * 9 + Math.sin(t * 0.083 + 2) * 7;
    this.bend('neck_01', 0.6 * air2, look * 0.35 * glance, 0);
    this.bend('head', Math.sin(t * 0.17) * 2, look * 0.65 * glance, 0);
  }
}

export async function person(loader: GLTFLoader, url: string, stance: Stance): Promise<Standing> {
  const { scene } = await loader.loadAsync(url);
  return new Standing(scene, stance);
}

export async function thing(loader: GLTFLoader, url: string): Promise<Object3D> {
  const { scene } = await loader.loadAsync(url);
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.frustumCulled = false;
    live(o.material as MeshStandardMaterial);
  });
  return scene;
}

/** A car at the curb, its lamps on, with the dark that lies under it. Front toward `yaw`. */
export function parked(car: Object3D, at: [number, number, number], yaw: number, paint = 0.62): Object3D {
  car.position.set(...at);
  car.rotation.y = MathUtils.degToRad(yaw);
  car.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.frustumCulled = false;
    const m = o.material as MeshStandardMaterial;
    m.emissiveIntensity = 5;
    m.color.multiplyScalar(paint);
    live(m);
  });
  const dark = new Mesh(new PlaneGeometry(2.7, 5.7).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vAt; void main() { vec2 q = abs(vAt) - vec2(0.55, 2.0); float d = length(max(q, 0.0)); gl_FragColor = vec4(0.0, 0.0, 0.0, 0.93 * (1.0 - smoothstep(0.0, 0.75, d))); }',
  }));
  dark.position.y = 0.008;
  car.add(dark);
  return car;
}

/** Arms hang, elbows give a little. */
export const RELAXED: Stance['pose'] = {
  upperarm_l: [4, 0, -33], upperarm_r: [4, 0, 33], lowerarm_l: [-10, 0, -6], lowerarm_r: [-12, 0, 6], hand_l: [0, 0, -6], hand_r: [0, 0, 6],
  thigh_l: [0, 0, -4], thigh_r: [0, 0, 4], calf_l: [0, 0, 1], calf_r: [0, 0, -1],
};
