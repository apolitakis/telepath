import { AdditiveBlending, CustomBlending, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, type IUniform } from 'three';
import { AIR } from './glsl.ts';

const corners = (g: InstancedBufferGeometry): InstancedBufferGeometry => {
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};

/** Thin rain in a box around the eye. Each drop is a line as long as it falls while a shutter is open, lit by what's around it and brightest in front of a sign. */
export function rain(shared: Record<string, IUniform>, count = 9000): Mesh {
  const g = corners(new InstancedBufferGeometry());
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) for (let k = 0; k < 4; k++) seeds[i * 4 + k] = (Math.sin(i * 12.9898 + k * 78.233 + 1) * 43758.5453) % 1 + ((Math.sin(i * 12.9898 + k * 78.233 + 1) * 43758.5453) % 1 < 0 ? 1 : 0);
  g.setAttribute('seed', new InstancedBufferAttribute(seeds, 4));
  g.instanceCount = count;
  const m = new ShaderMaterial({
    glslVersion: GLSL3, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: shared,
    vertexShader: /* glsl */ `
      in vec4 seed; uniform float time; out vec3 vAt; out float vAcross, vAlong, vMuch;
      const vec3 BOX = vec3(22.0, 15.0, 22.0);
      void main() {
        float fast = 7.0 + 2.2 * seed.w;
        vec3 wind = vec3(0.55, -fast, 0.30);
        vec3 p = seed.xyz * BOX + wind * time;
        vec3 low = cameraPosition - BOX * vec3(0.5, 0.42, 0.5);
        p = low + mod(p - low, BOX);
        vec3 along = normalize(wind), eye = normalize(cameraPosition - p);
        float far = distance(cameraPosition, p);
        // Never thinner than most of a pixel. What it gains in width it loses in light.
        float thick = 0.0011 + 0.0007 * seed.w, wide = max(thick, far * 0.0011);
        vec3 q = p + along * (position.y - 0.5) * fast * 0.021 + normalize(cross(along, eye)) * position.x * wide * 2.0;
        vAt = q; vAcross = position.x * 2.0; vAlong = position.y;
        // Not under the canopy, in the bar, in the lobby or in the tower.
        float open = step(-7.72, p.x) * step(p.x, 8.95) + step(4.1, p.y) * step(-8.9, p.x) * step(p.x, -7.72);
        vMuch = min(1.0, open) * thick / wide * smoothstep(0.35, 0.9, far) * step(0.0, p.y);
        gl_Position = vMuch > 0.0 ? projectionMatrix * viewMatrix * vec4(q, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `${AIR}
      in vec3 vAt; in float vAcross, vAlong, vMuch; layout(location = 0) out vec4 color;
      void main() {
        vec3 V = normalize(cameraPosition - vAt);
        vec3 lit = (volumeLight(vAt, V) + volumeLight(vAt, -V) * 1.6) * 0.06;
        for (int i = 0; i < LAMPS; i++) {
          vec3 L = lampAt[i] - vAt; float d2 = max(dot(L, L), 1.0); L /= sqrt(d2);
          lit += lampColor[i] * max(dot(-L, lampAxis[i]), 0.0) / d2 * (0.02 + 0.40 * pow(max(dot(L, -V), 0.0), 9.0)) * 0.35;
        }
        float k = (1.0 - vAcross * vAcross) * smoothstep(0.0, 0.25, vAlong) * smoothstep(1.0, 0.6, vAlong);
        color = vec4(lit * k * vMuch * 0.9, 1.0);
      }`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.layers.set(1);
  return mesh;
}

/** Where steam comes from: x, y, z, how wide it gets, how high it climbs, how thick it is. */
const VENTS = [[-8.55, 3.75, -11.95, 1.5, 3.4, 0.55], [1.6, 0.05, -13.5, 1.7, 3.2, 0.42], [-10.9, 1.5, -5.6, 0.7, 1.1, 0.5], [-10.9, 1.5, -6.3, 0.7, 1.1, 0.5], [6.6, 0.16, -20.5, 1.6, 3.0, 0.4]];

/** Steam: soft cards that rise, turn, widen and thin out. They take their light from the street, so a red sign makes red steam. */
export function steam(shared: Record<string, IUniform>, each = 14): Mesh {
  const g = corners(new InstancedBufferGeometry()), n = VENTS.length * each;
  const from = new Float32Array(n * 4), way = new Float32Array(n * 4);
  VENTS.forEach(([x, y, z, wide, high, thick], v) => {
    for (let i = 0; i < each; i++) {
      from.set([x, y, z, i / each + v * 0.137], (v * each + i) * 4);
      way.set([wide, high, thick, ((i * 0.618 + v * 0.31) % 1) * 6.283], (v * each + i) * 4);
    }
  });
  g.setAttribute('source', new InstancedBufferAttribute(from, 4));
  g.setAttribute('way', new InstancedBufferAttribute(way, 4));
  g.instanceCount = n;
  const m = new ShaderMaterial({
    glslVersion: GLSL3, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: shared,
    vertexShader: /* glsl */ `
      in vec4 source, way; uniform float time; out vec3 vAt; out vec2 vUv; out float vAge, vThick, vTurn;
      void main() {
        float age = fract(source.w + time / (2.6 + way.y * 0.9));
        float climb = 1.0 - (1.0 - age) * (1.0 - age);
        vec3 p = source.xyz + vec3(0.28 * age * age * way.y + 0.10 * sin(way.w + time * 0.7) * age, climb * way.y, 0.12 * age * way.y + 0.14 * sin(way.w * 2.0 + time * 0.5) * age);
        float size = way.x * (0.22 + 0.78 * pow(age, 0.7));
        vec3 eye = normalize(cameraPosition - p), side = normalize(cross(vec3(0.0, 1.0, 0.0), eye)), up = cross(eye, side);
        vec3 q = p + (side * position.x + up * (position.y - 0.5)) * size;
        vAt = q; vUv = vec2(position.x + 0.5, position.y); vAge = age; vThick = way.z; vTurn = way.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
      }`,
    fragmentShader: `${AIR}
      uniform sampler2D cloud; uniform float time;
      in vec3 vAt; in vec2 vUv; in float vAge, vThick, vTurn; layout(location = 0) out vec4 color;
      void main() {
        vec2 p = vUv - 0.5;
        float c = cos(vTurn + vAge), s = sin(vTurn + vAge);
        vec2 q = mat2(c, s, -s, c) * p;
        float n = texture(cloud, q * 0.22 + vTurn).r * 0.6 + texture(cloud, q * 0.55 - vec2(0.0, vAge * 0.12) + vTurn * 0.7).r * 0.4;
        float round1 = smoothstep(0.5, 0.05, length(p));
        float a = round1 * smoothstep(0.32, 0.75, n + round1 * 0.12) * smoothstep(0.0, 0.10, vAge) * pow(1.0 - vAge, 1.3) * vThick;
        a *= smoothstep(0.25, 1.2, distance(cameraPosition, vAt));
        if (a < 0.003) discard;
        vec3 lit = vec3(0.0);
        lit += volumeLight(vAt, vec3(0.0, 1.0, 0.0)) + volumeLight(vAt, vec3(0.0, -1.0, 0.0));
        lit += volumeLight(vAt, vec3(1.0, 0.0, 0.0)) + volumeLight(vAt, vec3(-1.0, 0.0, 0.0));
        color = vec4(lit * 0.25 * 0.75 * a, a);
      }`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}
