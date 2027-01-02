import { ShaderMaterial } from 'three';
import { GRAIN } from './grain.ts';
import { COVERS } from './light-lines.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** Clear plastic or glass in front of something: what's behind stays as it is, and the street, fingers and dried rain lie on top. */
export function paneOf(): ShaderMaterial {
  return new ShaderMaterial({
    ...COVERS, uniformsGroups: [sharedBlock], uniforms: shared, side: 2,
    vertexShader: /* glsl */ `
      varying vec3 vPlace, vNormal;
      varying vec2 vUv;
      void main() {
        mat4 to = modelMatrix;
        #ifdef USE_INSTANCING
          to = to * instanceMatrix;
        #endif
        vec4 p = to * vec4(position, 1.0);
        vPlace = p.xyz;
        vNormal = mat3(to) * normal;
        vUv = uv;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vPlace, vNormal;
      varying vec2 vUv;
      ${LIGHT_PARS}
      ${GRAIN}
      void main() {
        vec3 look = cameraPosition - vPlace;
        float far = length(look);
        look /= far;
        vec3 n = normalize(vNormal);
        // Seen from both sides, like the walls of a bus stop.
        if (dot(n, look) < 0.0) n = -n;
        vec2 p = vec2(dot(vPlace.xz, vec2(-n.z, n.x)), vPlace.y);
        // A big sheet of plastic is never flat, and bends what it mirrors.
        vec2 lean = vec2(cloudy(p * 2.3) - 0.5, cloudy(p * 2.3 + 7.0) - 0.5) * 0.035;
        n = normalize(n + vec3(-n.z, 0.0, n.x) * lean.x + vec3(0.0, 1.0, 0.0) * lean.y);
        float edgeOn = 0.045 + 0.955 * pow(1.0 - max(0.0, dot(n, look)), 5.0);
        vec3 there = air(vPlace + n * 0.1, n);
        // Grease where hands point at things, runs of dried rain, dust along the lower rim.
        float fingers = smoothstep(0.60, 0.80, cloudy(p * 9.0)) * smoothstep(0.35, 0.65, cloudy(p * 60.0));
        float runs = smoothstep(0.66, 0.90, cloudy(vec2(p.x * 48.0, p.y * 1.6))) * smoothstep(0.4, 0.7, cloudy(p * 5.0));
        float dust = smoothstep(0.07, 0.0, vUv.y) + 0.5 * smoothstep(0.03, 0.0, min(vUv.x, 1.0 - vUv.x));
        float dirt = clamp(0.5 * fingers + 0.45 * runs + 0.6 * dust * cloudy(p * 40.0), 0.0, 1.0);
        vec3 c = edgeOn * reflected(vPlace, reflect(-look, n), 0.04 + 0.5 * dirt, there) * 1.3;
        c += dirt * 0.10 * there + edgeOn * thoughts(vPlace, reflect(-look, n)) * 2.0;
        gl_FragColor = vec4(hazed(c, far) * 1.0, min(0.9, 0.10 * dirt + edgeOn * 0.8));
      }`,
  });
}
