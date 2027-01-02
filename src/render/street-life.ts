import { InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import type { Area } from '../content/area.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** The layer of flat smoke, which puddles mirror, and eyes see only when the Smoke setting is at its lowest. */
export const FLAT = 1;

/** Every vent sends up a string of soft clouds. They take the light of the place they drift through. */
export function steam(vents: Area['vents']): Mesh {
  const PUFFS = 9;
  const base = new PlaneGeometry(1, 1);
  const g = new InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute('position', base.getAttribute('position'));
  g.setAttribute('uv', base.getAttribute('uv'));
  const from: number[] = [];
  const how: number[] = [];
  vents.forEach(([x, y, z, wide, high, much], v) => {
    for (let i = 0; i < PUFFS; i++) {
      from.push(x, y, z, i / PUFFS);
      how.push(wide, high, much, v * 17 + i);
    }
  });
  g.setAttribute('from', new InstancedBufferAttribute(new Float32Array(from), 4));
  g.setAttribute('how', new InstancedBufferAttribute(new Float32Array(how), 4));
  g.instanceCount = from.length / 4;
  const mesh = new Mesh(g, new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: shared, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 from, how;
      uniform float time;
      varying vec3 vPlace;
      varying vec2 vUv;
      varying float vAge, vMuch, vSeed;
      void main() {
        float speed = 0.16 + 0.05 * fract(how.w * 0.37);
        float age = fract(from.w + time * speed), turn = floor(from.w + time * speed);
        float k = fract(sin((how.w + turn * 3.7) * 12.9898) * 43758.5453);
        vec3 at = from.xyz + vec3((k - 0.5) * how.x * 0.4 + age * age * 0.5, age * how.y, (fract(k * 7.3) - 0.5) * how.x * 0.4 + sin(age * 4.0 + k * 6.0) * 0.12);
        float size = how.x * (0.45 + 1.5 * age);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vPlace = at + right * position.x * size + vec3(0.0, 1.0, 0.0) * position.y * size * 1.25;
        vUv = uv - 0.5;
        vAge = age;
        vMuch = how.z;
        vSeed = k * 90.0 + how.w;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time;
      varying vec3 vPlace;
      varying vec2 vUv;
      varying float vAge, vMuch, vSeed;
      ${LIGHT_PARS}
      ${GRAIN}
      void main() {
        float round_ = smoothstep(0.5, 0.05, length(vUv));
        float puff = cloudy(vUv * 3.0 + vSeed + vec2(0.0, -time * 0.15)) * 0.7 + soft(vUv * 11.0 + vSeed - time * 0.2) * 0.3;
        float far = distance(cameraPosition, vPlace);
        // It thins out before your face, so nothing fills the screen.
        float a = round_ * smoothstep(0.25, 0.75, puff * round_ + 0.22) * smoothstep(0.0, 0.12, vAge) * (1.0 - vAge) * vMuch * smoothstep(0.5, 2.2, far);
        if (a < 0.004) discard;
        vec3 light = (air(vPlace, vec3(0.0, 1.0, 0.0)) + air(vPlace, vec3(0.0, -1.0, 0.0)) + air(vPlace, vec3(1.0, 0.0, 0.0)) + air(vPlace, vec3(-1.0, 0.0, 0.0))) * 0.25 + thoughts(vPlace, normalize(cameraPosition - vPlace));
        gl_FragColor = vec4(hazed(light * 0.9 + 0.004, far), a);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.layers.set(FLAT);
  return mesh;
}
