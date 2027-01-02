import { ClampToEdgeWrapping, DataTexture, LinearFilter, Mesh, PlaneGeometry, RedFormat, ShaderMaterial, UnsignedByteType, Vector4, type Texture } from 'three';
import type { Area } from '../content/area.ts';
import { CITY_HALF, landAt, rectOf, shore, TILE, TILES } from '../content/city/index.ts';
import { sharedBlock } from './light.ts';
import { nightCommon, nightUniforms } from './night-paint.ts';

/** How high the harbor and the rivers stand. A street lies 3 meters above them. */
export const WATER = -3.2;
/** Points of the chart each way, and how many meters off the shore it still knows how far that is. */
const SIDE = 1200, REACH = 64;

/** Rings on the harbor and the rivers where somebody fell in or swims: where, when it began by the clock of the shaders, and how hard. */
const SWELLS = 10;
const swells = { value: Array.from({ length: SWELLS }, () => new Vector4(0, 0, -1e6, 0)) };
let next = 0;
export function ripple(x: number, z: number, much: number): void {
  swells.value[next].set(x, z, nightUniforms.time.value, much);
  next = (next + 1) % SWELLS;
}

let chart: DataTexture | null = null;
/** How far every place of the map is from the shore: 0 far out on the water, 1 far inland, and the shore in between. Shared by all who draw the water or the ground under the city. */
export function shoreChart(): Texture {
  if (chart) return chart;
  const data = new Uint8Array(SIDE * SIDE), step = (CITY_HALF * 2) / SIDE, per = SIDE / TILES;
  for (let j = 0; j < TILES; j++) for (let i = 0; i < TILES; i++) {
    const sea = landAt(i, j) === 'sea', [x0, z0, x1, z1] = rectOf(i, j);
    // The sides where it changes from land to sea. Corners matter too, or the shore would be cut there.
    const edges: [dx: number, dz: number][] = [];
    for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) if ((landAt(i + dx, j + dz) === 'sea') !== sea) edges.push([dx, dz]);
    for (let b = 0; b < per; b++) for (let a = 0; a < per; a++) {
      const x = i * TILE - CITY_HALF + (a + 0.5) * step, z = j * TILE - CITY_HALF + (b + 0.5) * step;
      let far = REACH;
      for (const [dx, dz] of edges) far = Math.min(far, Math.hypot(dx < 0 ? x - x0 : dx > 0 ? x1 - x : 0, dz < 0 ? z - z0 : dz > 0 ? z1 - z : 0));
      const d = sea ? -far : Math.min(far, shore(x, z));
      data[(j * per + b) * SIDE + i * per + a] = Math.round(127.5 + (Math.max(-REACH, Math.min(REACH, d)) / REACH) * 127.5);
    }
  }
  chart = new DataTexture(data, SIDE, SIDE, RedFormat, UnsignedByteType);
  chart.minFilter = chart.magFilter = LinearFilter;
  chart.wrapS = chart.wrapT = ClampToEdgeWrapping;
  chart.unpackAlignment = 1;
  chart.needsUpdate = true;
  return chart;
}
/** How far a place is from the shore in meters, as GLSL: less than 0 on the water. Past the edge of the map there is only water. */
export const SHORE = /* glsl */ `
  float shoreAt(sampler2D chart, vec2 p) {
    vec2 k = p / ${(CITY_HALF * 2).toFixed(1)} + 0.5, out_ = max(abs(p) - ${CITY_HALF.toFixed(1)}, 0.0);
    return out_.x + out_.y > 0.0 ? -length(out_) : (texture(chart, k).r * 255.0 - 127.5) / 127.5 * ${REACH.toFixed(1)};
  }`;

/**
 * All water of the city as one sheet: the harbor, the rivers and the canals. It mirrors what the wet streets mirror, smeared by waves of three
 * sizes. Waves too fine for a pixel aren't drawn but blur what lies in the water, so nothing in it is sharp and nothing flickers.
 */
export function cityWater(area: Area): Mesh {
  const g = new PlaneGeometry(CITY_HALF * 2 + 6000, CITY_HALF * 2 + 6000, 24, 24);
  g.rotateX(-Math.PI / 2);
  g.translate(0, WATER, 0);
  const mesh = new Mesh(g, new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...nightUniforms, shores: { value: shoreChart() }, swells }, defines: { MILE: 1, SWELLS },
    vertexShader: 'varying vec3 vPlace; void main() { vPlace = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D shores;
      uniform vec4 swells[SWELLS];
      varying vec3 vPlace;
      ${nightCommon({ ...area, id: 'mile' })}
      ${SHORE}
      void main() {
        vec2 p = vPlace.xz;
        float off = shoreAt(shores, p);
        // A little under the quays, whose walls stand in it.
        if (off > 1.5) discard;
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        vec2 px = dFdx(p), py = dFdy(p);
        // Between walls the water is short and choppy, and out in the harbor there is room for a swell.
        float open = smoothstep(8.0, 60.0, -off);
        float fine, middle, wide;
        vec2 lean = waves(p, px, py, 1.5, time, fine) + waves(p / 3.7 + 20.0, px / 3.7, py / 3.7, 2.6 + 1.2 * open, time * 0.52, middle) + waves(p.yx / 14.0 + 7.0, px.yx / 14.0, py.yx / 14.0, 1.0 + 3.2 * open, time * 0.27, wide).yx;
        // Rings run off from whoever swims, each a little wider and weaker, and leave froth behind.
        float froth = 0.0;
        if (far < 90.0) for (int k = 0; k < SWELLS; k++) {
          float age = time - swells[k].z;
          if (age < 0.0 || age > 6.0) continue;
          vec2 to = p - swells[k].xy;
          float d = length(to), front = 0.2 + age * 1.3, wide_ = 0.3 + 0.24 * age, off_ = (d - front) / wide_;
          float much = swells[k].w * exp(-off_ * off_ - age * 0.85);
          lean += to / max(d, 0.05) * sin((d - front) * 17.0 / (1.0 + 0.4 * age) + 1.5 * soft(p * 2.0)) * much * (0.12 + 0.12 * soft(p * 3.1 + age));
          froth += swells[k].w * smoothstep(0.55 + 0.35 * age, 0.1, d) * exp(-age * 1.1) + 0.3 * much * exp(-age);
        }
        float rest = fine + middle + wide + 1.6e-4;
        // Seen from far off, each pixel holds many waves that lean every way.
        vec3 n = normalize(vec3(lean.x, 1.0, lean.y));
        vec3 way = reflect(-look, n);
        way.y = max(way.y, 0.02);
        vec3 seen;
        if (wetOn > 0.5) seen = mirrored(vPlace, n, look, rest);
        else {
          vec2 out_ = normalize(way.xz + 1e-4);
          seen = reflected(vPlace + vec3(0.0, 3.0, 0.0), way, 0.5, mileSmog(0.0, 1.0)) + mileAt(p + out_ * 30.0, 4.0) * 0.5 + mileAt(p + out_ * 110.0, 5.5) * 0.8 + mileAt(p + out_ * 300.0, 6.5) * 0.9;
        }
        float facing = max(0.0, dot(n, look)), edgeOn = pow(1.0 - facing, 5.0);
        // The river brings mud along, and the lamps on the quay reach a little way into it.
        vec3 body = mix(vec3(0.016, 0.019, 0.013), vec3(0.006, 0.011, 0.013), open) * (0.7 + 0.6 * cloudy(p * 0.05 + 3.0));
        vec3 from_ = mileHere(p) * 0.55 + mileAt(p, 4.0) * 0.4 + mileSmog(0.0, 1.0);
        vec3 c = body * daylit(from_, vPlace + vec3(0.0, 3.5, 0.0), vec3(0.0, 1.0, 0.0)) + seen * (0.035 + 0.965 * edgeOn);
        // Scum and froth where it laps at the walls.
        float lap = smoothstep(-1.5, -0.2, off + 0.5 * soft(p * 1.3 + time * 0.1)) * smoothstep(0.42, 0.62, cloudy(p * 2.1 + vec2(time * 0.05, 0.0))) * smoothstep(60.0, 15.0, far);
        c = mix(c, c * 0.6 + vec3(0.05, 0.05, 0.042) * from_, lap * 0.5);
        c = mix(c, c * 0.7 + vec3(0.16, 0.17, 0.165) * from_, clamp(froth, 0.0, 1.0) * smoothstep(0.3, 0.7, soft(p * 7.0 + time * 0.4) * 0.6 + soft(p * 17.0 - time * 0.3) * 0.5));
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  }));
  mesh.frustumCulled = false;
  return mesh;
}
