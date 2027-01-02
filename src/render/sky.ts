import { BackSide, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry } from 'three';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** The sky with its sun and slow clouds. */
export function skyMesh(): Mesh {
  const mesh = new Mesh(new SphereGeometry(400, 48, 24), new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: shared, side: BackSide, depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWay;
      void main() {
        vWay = position;
        gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
        gl_Position.z = gl_Position.w * 0.99999;
      }`,
    fragmentShader: /* glsl */ `
      uniform float time;
      varying vec3 vWay;
      ${LIGHT_PARS}
      ${GRAIN}
      void main() {
        vec3 d = normalize(vWay);
        vec3 c = skyLight(vec3(d.x, max(d.y, 0.0), d.z));
        float near = dot(d, sunWay);
        c += sunColor * 6.0 * smoothstep(0.9993, 0.9996, near);
        if (d.y > 0.0) {
          // Clouds in flat brush strokes, lit from the side the sun is on.
          vec2 p = d.xz / (d.y + 0.16) * 1.1 + vec2(time * 0.004, 0.0);
          p.x *= 0.62;
          float body = cloudy(p * 1.5 + 4.0) + 0.35 * cloudy(p * 5.0);
          float lit = cloudy((p + sunWay.xz * 0.12) * 1.5 + 4.0) + 0.35 * cloudy((p + sunWay.xz * 0.12) * 5.0);
          float cover = smoothstep(0.76, 0.9, body) * smoothstep(0.02, 0.22, d.y);
          vec3 cloud = mix(skyRim * 1.02, vec3(1.0) + skyGlow * 0.35, smoothstep(0.1, -0.12, lit - body));
          c = mix(c, cloud, cover * 0.88);
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  return mesh;
}

/** The sea past the wall, down to the horizon. */
export function seaMesh(): Mesh {
  const g = new PlaneGeometry(900, 440);
  g.rotateX(-Math.PI / 2);
  g.translate(0, -3.2, 243.4);
  const mesh = new Mesh(g, new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: shared,
    vertexShader: /* glsl */ `
      varying vec3 vPlace;
      void main() {
        vPlace = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time;
      uniform vec3 seaNear;
      varying vec3 vPlace;
      ${LIGHT_PARS}
      ${GRAIN}
      void main() {
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        vec2 p = vPlace.xz;
        float calm = 1.0 / (1.0 + far * 0.02);
        vec2 lean = vec2(0.0);
        lean += (vec2(soft(p * 0.5 + time * 0.35), soft(p * 0.5 + 40.0 - time * 0.3)) - 0.5) * 0.32;
        lean += (vec2(soft(p * 1.7 - time * 0.8), soft(p * 1.7 + 20.0 + time * 0.7)) - 0.5) * 0.24 * calm;
        lean += (vec2(soft(p * 5.0 + time), soft(p * 5.0 + 9.0 - time)) - 0.5) * 0.14 * calm * calm;
        vec3 n = normalize(vec3(lean.x, 1.0, lean.y));
        float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 4.0);
        vec3 mirror = reflect(-look, n);
        mirror.y = abs(mirror.y);
        vec3 c = mix(seaNear * (0.55 + 0.5 * soft(p * 0.12)), skyLight(mirror), 0.06 + 0.8 * edgeOn);
        float glint = pow(max(0.0, dot(mirror, sunWay)), 420.0);
        c += sunColor * glint * 9.0;
        // Foam along the wall.
        float foam = smoothstep(4.5, 0.0, p.y - 23.4 + soft(p * 0.8 + time * 0.4) * 2.0) * smoothstep(0.45, 0.62, soft(p * 2.6 + vec2(time * 0.5, 0.0)));
        c = mix(c, vec3(0.95), foam * 0.7);
        gl_FragColor = vec4(hazed(c, far * 0.7), 1.0);
      }`,
  }));
  mesh.frustumCulled = false;
  return mesh;
}
