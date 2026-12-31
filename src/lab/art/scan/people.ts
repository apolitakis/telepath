import { type Bone, type Group, MathUtils, Mesh, type MeshStandardMaterial, type Object3D, Quaternion, SkinnedMesh, Vector3 } from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { air, boxed } from './glsl.ts';
import { GAIN } from './lights.ts';
import { env, lampLoop } from './surface.ts';

/** Lets every sign and lamp of the corner light something that moves. */
function live(m: MeshStandardMaterial): void {
  const skin = m.name === 'skin';
  const hair = m.name.startsWith('hair');
  m.envMapIntensity = 2.2;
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
          float open = clamp(vColor.g * 1.1, 0.0, 1.0);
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

export interface Stance { at: [number, number, number]; yaw: number; pose: Record<string, [x: number, y: number, z: number]>; breath?: number; glance?: number }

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

/** Arms hang, elbows give a little. */
export const RELAXED: Stance['pose'] = {
  upperarm_l: [4, 0, -33], upperarm_r: [4, 0, 33], lowerarm_l: [-10, 0, -6], lowerarm_r: [-12, 0, 6], hand_l: [0, 0, -6], hand_r: [0, 0, 6],
  thigh_l: [0, 0, -4], thigh_r: [0, 0, 4], calf_l: [0, 0, 1], calf_r: [0, 0, -1],
};
