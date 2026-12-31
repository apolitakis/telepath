import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, ShaderMaterial } from 'three';
import { facesOf, LIGHT_WIDTH, SPREAD } from '../content/faces.ts';
import type { Look } from '../content/looks.ts';
import type { Box, Skin } from '../content/shape.ts';
import { LIGHT_PARS, shared } from './light.ts';

const SKINS: readonly Skin[] = [
  'paving', 'road', 'plaster', 'plaster2', 'plaster3', 'trim', 'tile', 'floor', 'wood', 'counter', 'metal', 'pipe', 'roof', 'glass', 'cloth', 'cloth2',
  'crate', 'planter', 'leaf', 'sign', 'screen', 'prize', 'lamp',
];

const paint = { value: SKINS.map(() => new Color()) };
/** 0 bare gray boxes, 1 every surface with its own grain. */
const grain = { value: 1 };
const lamps = { value: 1 };

export function paintBlock(look: Look): void {
  SKINS.forEach((s, i) => paint.value[i].setHex(look.skins[s]));
  lamps.value = look.lamps * 0.6;
  grain.value = look.id === 'gray' ? 0.25 : 1;
}

/** Everything that stands still as one mesh, drawn in one go. What each surface looks like is worked out in its shader, so it stays sharp up close. */
export function blockMesh(boxes: readonly Box[]): Mesh<BufferGeometry, ShaderMaterial> {
  const { faces, height } = facesOf(boxes);
  const n = faces.length;
  const position = new Float32Array(n * 12);
  const normal = new Int8Array(n * 12);
  const sheet = new Float32Array(n * 8);
  const edges = new Float32Array(n * 16);
  const skin = new Uint8Array(n * 4);
  const foot = new Float32Array(n * 8);
  const index = new Uint32Array(n * 6);
  faces.forEach((f, i) => {
    const [ku, kv] = SPREAD[f.axis];
    const b = boxes[f.box];
    [[f.u0, f.v0], [f.u1, f.v0], [f.u1, f.v1], [f.u0, f.v1]].forEach(([u, v], k) => {
      const o = i * 4 + k;
      position[o * 3 + f.axis] = f.at;
      position[o * 3 + ku] = u;
      position[o * 3 + kv] = v;
      normal[o * 3 + f.axis] = f.sign * 127;
      sheet[o * 2] = (f.lx + 0.5 + (u === f.u0 ? 0 : f.lw - 1)) / LIGHT_WIDTH;
      sheet[o * 2 + 1] = (f.ly + 0.5 + (v === f.v0 ? 0 : f.lh - 1)) / height;
      [u - f.u0, f.u1 - u, v - f.v0, f.v1 - v].forEach((d, e) => (edges[o * 4 + e] = f.open[e] ? d : 9));
      skin[o] = SKINS.indexOf(f.skin) + (f.v1 - f.v0 > f.u1 - f.u0 ? 64 : 0);
      foot[o * 2] = position[o * 3 + 1] - b.y0;
      foot[o * 2 + 1] = b.y1 - position[o * 3 + 1];
    });
    const q = i * 4;
    // Which way round the corners go depends on the axis.
    const way = (f.axis === 2 ? 1 : -1) * f.sign > 0;
    index.set(way ? [q, q + 1, q + 2, q, q + 2, q + 3] : [q, q + 2, q + 1, q, q + 3, q + 2], i * 6);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3, true));
  g.setAttribute('sheet', new BufferAttribute(sheet, 2));
  g.setAttribute('edges', new BufferAttribute(edges, 4));
  g.setAttribute('foot', new BufferAttribute(foot, 2));
  g.setAttribute('skin', new BufferAttribute(skin, 1));
  g.setIndex(new BufferAttribute(index, 1));
  const mesh = new Mesh(g, new ShaderMaterial({ uniforms: { ...shared, paint, grain, lamps }, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  mesh.frustumCulled = false;
  return mesh;
}

export const flat = new MeshBasicMaterial({ side: DoubleSide });

const VERTEX = /* glsl */ `
  attribute vec2 sheet, foot;
  attribute vec4 edges;
  attribute float skin;
  varying vec3 vPlace, vNormal;
  varying vec2 vSheet, vFoot;
  varying vec4 vEdges;
  flat varying int vSkin, vTall;
  void main() {
    vPlace = position;
    vNormal = normal;
    vSheet = sheet;
    vFoot = foot;
    vEdges = edges;
    vSkin = int(skin + 0.5) & 63;
    vTall = int(skin + 0.5) >> 6;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }`;

/** Noise and tiles for surfaces. Everything fades to its average before it gets too fine to draw. */
export const GRAIN = /* glsl */ `
  float hash1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float soft(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash1(i), hash1(i + vec2(1, 0)), f.x), mix(hash1(i + vec2(0, 1)), hash1(i + vec2(1, 1)), f.x), f.y);
  }
  float cloudy(vec2 p) { return soft(p) * 0.5 + soft(p * 2.13 + 7.1) * 0.27 + soft(p * 4.31 + 3.7) * 0.15 + soft(p * 9.1 + 1.3) * 0.08; }
  /** 1 on the tile, 0 in the gap, for a grid of tiles. Also gives the tile's own number. */
  float tiles(vec2 p, vec2 size, float gap, out vec2 id, out vec2 lean) {
    vec2 q = p / size;
    id = floor(q);
    vec2 f = (fract(q) - 0.5) * size;
    vec2 edge = size * 0.5 - abs(f);
    vec2 w = fwidth(p) * 0.75 + 1e-4;
    vec2 on = smoothstep(vec2(gap) - w, vec2(gap) + w, edge);
    float fade = clamp(1.0 - max(w.x, w.y) / min(size.x, size.y) * 2.2, 0.0, 1.0);
    lean = sign(f) * (1.0 - smoothstep(gap, gap * 3.5, edge)) * fade;
    return mix(1.0 - 2.0 * gap / min(size.x, size.y), on.x * on.y, fade);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D lightMap;
  uniform vec3 paint[${SKINS.length}];
  uniform float grain, time, lamps;
  varying vec3 vPlace, vNormal;
  varying vec2 vSheet, vFoot;
  varying vec4 vEdges;
  flat varying int vSkin, vTall;
  ${LIGHT_PARS}
  ${GRAIN}

  void main() {
    vec3 n = normalize(vNormal);
    vec3 a = abs(n);
    // The surface laid flat: right and up along it, in meters.
    vec3 right = a.x > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    vec3 up = a.y > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    vec2 p = vec2(dot(vPlace, right), dot(vPlace, up));
    float wall = 1.0 - a.y;
    vec3 eye = cameraPosition - vPlace;
    float far = length(eye);
    vec3 look = eye / far;

    vec3 color = paint[vSkin];
    vec2 lean = vec2(0.0), id = vec2(0.0);
    float rough = 0.85, shine = 0.0;
    float big = cloudy(p * 0.45), fine = cloudy(p * 6.0);
    vec3 base = color;

    if (vSkin == 0) {
      // Paving: long slabs in broken rows, each cut from slightly different stone.
      vec2 q = p;
      q.x += floor(p.y / 0.62) * 0.47;
      float on = tiles(q, vec2(1.24, 0.62), 0.008, id, lean);
      float tone = hash1(id);
      color *= mix(0.86, 1.1, tone) * mix(vec3(1.0), vec3(1.05, 0.99, 0.93), hash1(id + 3.0));
      color *= mix(0.62, 1.0, on);
      rough = 0.55 + 0.3 * fine;
      shine = 0.25;
    } else if (vSkin == 1) {
      color *= 0.9 + 0.25 * fine * big;
      rough = 0.9;
    } else if (vSkin <= 4) {
      // Plaster: brushed by hand, darker near the ground and streaked under edges.
      float streak = cloudy(vec2(p.x * 5.0, p.y * 0.35));
      color *= 0.88 + 0.2 * big + 0.06 * fine;
      float low = smoothstep(1.1, 0.0, vFoot.x) * wall, high = smoothstep(1.4, 0.0, vFoot.y) * wall;
      color = mix(color, color * color * 0.8, clamp(low * (0.35 + 0.5 * streak) + high * smoothstep(0.42, 0.75, streak) * 0.55, 0.0, 0.7));
      lean = (vec2(cloudy(p * 3.0 + 0.05), cloudy(p * 3.0 + 9.0)) - 0.5) * 0.22;
    } else if (vSkin == 5) {
      color *= 0.94 + 0.1 * fine;
      rough = 0.6;
      shine = 0.2;
    } else if (vSkin == 6) {
      // Glazed tiles, never quite the same color twice.
      float on = tiles(p, vec2(0.15), 0.004, id, lean);
      color *= mix(0.7, 1.25, hash1(id)) * mix(0.55, 1.0, on);
      color = mix(color, color.gbr, 0.14 * step(0.86, hash1(id + 11.0)));
      lean += (vec2(hash1(id + 1.0), hash1(id + 2.0)) - 0.5) * 0.08;
      rough = 0.18;
      shine = 1.0;
    } else if (vSkin == 7) {
      // Floors in large squares, two tones.
      float on = tiles(p, vec2(0.6), 0.003, id, lean);
      float odd = mod(id.x + id.y, 2.0);
      float fade = clamp(1.0 - fwidth(p.x) * 1.6, 0.0, 1.0);
      color *= mix(1.0, mix(0.84, 1.08, odd), fade) * mix(0.8, 1.0, on);
      rough = 0.35;
      shine = 0.6;
    } else if (vSkin == 8 || vSkin == 9 || vSkin == 16) {
      // Planks along the longer way.
      vec2 q = vTall == 1 ? p.yx : p;
      float on = tiles(vec2(q.x + floor(q.y / 0.16) * 0.7, q.y), vec2(2.2, 0.16), 0.004, id, lean);
      float ring = cloudy(vec2(q.x * 1.4 + hash1(id) * 40.0, q.y * 26.0));
      color *= mix(0.78, 1.14, hash1(id)) * mix(0.78, 1.1, ring) * mix(0.45, 1.0, on);
      rough = 0.55;
      shine = 0.35;
    } else if (vSkin == 10 || vSkin == 11) {
      float on = tiles(p, vec2(0.9, 0.9), 0.005, id, lean);
      color *= mix(0.92, 1.06, hash1(id)) * mix(0.6, 1.0, on) * (0.95 + 0.08 * soft(vec2(p.x * 2.0, p.y * 220.0)));
      rough = 0.32;
      shine = 0.8;
    } else if (vSkin == 12) {
      color *= 0.86 + 0.24 * big + 0.1 * soft(p * 40.0);
      rough = 0.95;
    } else if (vSkin == 14 || vSkin == 15) {
      // Cloth in wide stripes, with the weave showing up close.
      float w = fwidth(p.x) * 0.7;
      float s = smoothstep(-w, w, abs(fract(p.x / 0.7) - 0.5) - 0.25);
      color = mix(color, mix(color, vec3(0.95, 0.9, 0.82), 0.8), s * grain);
      color *= 0.94 + 0.08 * sin(p.x * 260.0) * sin(p.y * 260.0) * clamp(1.0 - fwidth(p.x) * 120.0, 0.0, 1.0);
      lean = vec2(sin(p.x * 2.4 + p.y) * 0.1, 0.0);
      rough = 0.95;
    } else {
      color *= 0.9 + 0.2 * fine;
    }
    color = mix(base, color, mix(0.45, 1.0, step(0.9, grain)));

    // Edges in the open are rounded and rubbed pale.
    vec4 e = 1.0 - smoothstep(vec4(0.0), vec4(0.028), vEdges);
    lean += vec2(e.y - e.x, e.w - e.z) * 0.9;
    float worn = max(max(e.x, e.y), max(e.z, e.w));
    color = mix(color, mix(color, vec3(0.9), 0.35), worn * (0.4 + 0.6 * fine));
    n = normalize(n + right * lean.x + up * lean.y);

    vec3 bounced = texture2D(lightMap, vSheet).rgb;
    float sun = max(0.0, dot(n, sunWay));
    if (sun > 0.0) sun *= sunny(vPlace, normalize(vNormal));
    // Leaning surfaces catch the bounced light a little differently, or bumps vanish in the shade.
    bounced *= 1.0 + dot(n - normalize(vNormal), vec3(0.2, 0.9, 0.2)) * 0.8;
    vec3 c = color * (bounced + sunColor * sun + thoughts(vPlace, n));

    vec3 mirror = reflect(-look, n);
    float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
    float amount = shine * (0.04 + 0.6 * edgeOn) * (1.0 - rough * 0.6);
    // What it mirrors is guessed: sky where the surface sees sky, else the light in the air.
    float open = clamp(dot(bounced, vec3(0.5)), 0.0, 1.0);
    c += amount * mix(air(vPlace, mirror), skyLight(normalize(mirror + vec3(0.0, 0.08, 0.0))), open * step(0.0, mirror.y));
    float tight = mix(900.0, 14.0, sqrt(rough));
    c += sunColor * sun * shine * pow(max(0.0, dot(mirror, sunWay)), tight) * tight * 0.02 * (0.06 + edgeOn);

    if (vSkin == 19 || vSkin == 20) c += color * 0.35;
    if (vSkin == 22) c = color * lamps;
    if (vSkin == 21) c += color * (1.1 + 0.4 * sin(time * 2.0));
    gl_FragColor = vec4(hazed(c, far), 1.0);
  }`;
