import { Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, type IUniform } from 'three';
import { air } from './glsl.ts';

/** Where steam rises: its foot, how wide and high it gets, what light it catches, how thick it is. */
export interface Plume { at: [number, number, number]; size: [number, number]; color: [number, number, number]; much: number }

/** Steam as standing sheets that turn toward the eye. Noise climbs through them, thins out and frays at the edges. */
export function steam(plumes: Plume[], time: IUniform<number>): Mesh {
  const g = new InstancedBufferGeometry();
  const quad = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  const put = (name: string, n: number, of: (p: Plume) => number[]): void => void g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(plumes.flatMap(of)), n));
  put('foot', 3, (p) => p.at);
  put('size', 2, (p) => p.size);
  put('lit', 4, (p) => [...new Color(...p.color).toArray(), p.much]);
  const m = new Mesh(g, new ShaderMaterial({
    uniforms: { time }, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 foot; attribute vec2 size; attribute vec4 lit; varying vec2 vAt; varying vec4 vLit; varying vec3 vWorld; varying float vSeed;
      void main() {
        vec2 to = normalize(cameraPosition.xz - foot.xz + 1e-4); vec3 p = foot + vec3(to.y, 0.0, -to.x) * position.x * size.x + vec3(0.0, position.y * size.y, 0.0);
        vAt = vec2(position.x, position.y); vLit = lit; vWorld = p; vSeed = dot(foot, vec3(3.1, 7.7, 1.3)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${air}
      uniform float time; varying vec2 vAt; varying vec4 vLit; varying vec3 vWorld; varying float vSeed;
      float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash1(i), hash1(i + vec2(1.0, 0.0)), f.x), mix(hash1(i + vec2(0.0, 1.0)), hash1(i + vec2(1.0)), f.x), f.y); }
      float cloud(vec2 p) { return soft(p) * 0.5 + soft(p * 2.1 + 3.7) * 0.27 + soft(p * 4.3 + 9.1) * 0.15 + soft(p * 8.9 + 1.3) * 0.08; }
      void main() {
        float t = time * 0.42 + vSeed, y = vAt.y;
        // It leans and curls more the higher it gets.
        float x = vAt.x + (cloud(vec2(y * 2.0 - t, vSeed)) - 0.5) * 0.75 * y;
        float body = cloud(vec2(x * 4.0 + vSeed, y * 2.6 - t * 1.5) + cloud(vec2(x * 3.0, y * 3.0 - t)) * 0.9);
        float wide = 0.10 + 0.30 * pow(y, 0.7), side = 1.0 - smoothstep(wide * 0.2, wide, abs(x));
        float a = smoothstep(0.36, 0.78, body) * side * smoothstep(0.0, 0.10, y) * pow(1.0 - y, 1.3) * vLit.a;
        gl_FragColor = vec4(vLit.rgb * (0.7 + 0.6 * body), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}
