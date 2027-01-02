import { BufferAttribute, BufferGeometry, GLSL3, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Sphere, Vector3, type IUniform, type WebGLRenderer } from 'three';
import { shores, WATER, type ShoreBox, type Shores } from '../../content/island/shores.ts';
import { base, ROOMS } from '../../lab/art/grow/glass.ts';
import { PARK } from '../markings.ts';
import { mileUniforms } from '../mile-light.ts';
import { rainOf } from '../signage.ts';

/** One draw of houses covers a square this wide, in meters. */
const REGION = 3500;
/** Long Island City, Jersey City, Hoboken and Downtown Brooklyn, where a tower is more likely glass than a housing project. */
const GLASSY: readonly (readonly [number, number])[] = [[3000, -1400], [-1950, 5000], [-2900, 2700], [2500, 5100], [2900, -800]];
const WHAT = { land: 0, park: 1, street: 2, wall: 3 } as const;

/** Lamps of the streets as they light walls and ground from close under. */
const STREETLIGHT = 'vec3 streetLight(float up) { return vec3(0.11, 0.07, 0.035) * exp(-max(up, 0.0) / 8.0) * dayHow.y; }';

const GROUND_VERTEX = /* glsl */ `
  in float what;
  out vec3 vWorld, vN;
  flat out float vWhat;
  void main() { vWorld = position; vN = normal; vWhat = what; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0); }`;

const groundFragment = (): string => /* glsl */ `${base(true)}
  in vec3 vWorld, vN;
  flat in float vWhat;
  ${PARK}
  ${STREETLIGHT}
  void main() {
    vec2 p = vWorld.xz;
    vec3 n = normalize(vN), c, glow = vec3(0.0);
    // How much of one pixel a meter is.
    float px = max(length(fwidth(vWorld)), 1e-3);
    if (vWhat < 0.5) {
      // Far from any house that stands there, the ground itself reads as blocks: roofs, yards, lots.
      vec2 q = mat2(0.88, -0.47, 0.47, 0.88) * p, cell = floor(q / vec2(17.0, 31.0));
      float one = parkHash(cell), sharp = 1.0 - smoothstep(6.0, 22.0, px);
      vec3 tone = one < 0.34 ? vec3(0.085, 0.07, 0.062) : one < 0.6 ? vec3(0.12, 0.112, 0.1) : one < 0.8 ? vec3(0.055, 0.056, 0.06) : one < 0.88 ? vec3(0.2, 0.19, 0.17) : vec3(0.05, 0.075, 0.032);
      vec2 in_ = fract(q / vec2(17.0, 31.0));
      float lane = max(step(in_.x, 0.16), step(in_.y, 0.1));
      c = mix(vec3(0.075, 0.07, 0.062), mix(tone * 0.8, vec3(0.062), lane), sharp * 0.55) * (0.8 + 0.4 * parkNoise(p / 90.0));
      // Lamps here and there, which far off add up to a warm floor.
      vec2 l = floor(p / 34.0), at = (l + 0.25 + 0.5 * vec2(parkHash(l + 7.0), parkHash(l + 19.0))) * 34.0;
      float lamp = smoothstep(2.6, 1.0, length(p - at)) * step(0.42, parkHash(l + 3.0));
      glow = vec3(1.0, 0.62, 0.28) * mix(0.012, lamp * 1.1, 1.0 - smoothstep(1.5, 8.0, px)) * dayHow.y;
    } else if (vWhat < 1.5) {
      c = parkGreen(p);
    } else if (vWhat < 2.5) {
      c = vec3(0.16, 0.155, 0.145) * (0.85 + 0.3 * parkNoise(p / 23.0));
      float row = floor((p.x + p.y) / 27.0);
      glow = vec3(1.0, 0.6, 0.26) * (0.045 + 0.4 * step(abs(fract((p.x + p.y) / 27.0) - 0.5), 0.06) * step(0.2, parkHash(vec2(row, 5.0))) * (1.0 - smoothstep(2.0, 9.0, px))) * dayHow.y;
    } else {
      float along = abs(n.x) > abs(n.z) ? p.y : p.x;
      if (vWorld.y <= 0.01) {
        // A bulkhead of old stone and concrete, dark and wet at the foot.
        float piece = parkHash(vec2(floor(along / 9.0), 2.0));
        c = vec3(0.13, 0.12, 0.105) * (0.65 + 0.7 * piece) * mix(0.4, 1.0, smoothstep(-2.9, -1.6, vWorld.y)) * (vWorld.y > -0.45 ? 1.7 : 1.0);
      } else {
        // The Palisades: columns of brown rock, and trees wherever one can hold on.
        float crack = parkNoise(vec2(along / 5.0, vWorld.y / 26.0)), ledge = parkNoise(vec2(along / 31.0, vWorld.y / 6.0));
        c = mix(vec3(0.07, 0.05, 0.038), vec3(0.15, 0.115, 0.085), crack) * (0.7 + 0.6 * ledge);
        float wood = smoothstep(0.24, 0.48, parkNoise(vec2(along / 17.0, vWorld.y / 9.0)) + 0.35 * parkNoise(vec2(along / 4.0, vWorld.y / 3.0)) - 0.16 - vWorld.y * 0.001);
        c = mix(c, vec3(0.042, 0.072, 0.024) * (0.6 + 0.9 * parkNoise(vec2(along, vWorld.y) / 2.6)), wood);
      }
    }
    vec3 from, mean, light = lit(vWorld, n, from, mean);
    light += sunOn(vWorld, n) + streetLight(0.0) * 0.4;
    result = vec4(hazed(c * light + glow, vWorld, cameraPosition), 1.0);
  }`;

const HOUSE_VERTEX = /* glsl */ `
  // x, z, width, depth; turn, ground, height, kind.
  in vec4 at, how;
  out vec3 vWorld;
  out vec2 vCell;
  flat out vec3 vN, vRoof;
  /** Kind, seed, height of the house, width of this wall in m. */
  flat out vec4 vHouse;
  void main() {
    float c = cos(how.x), s = sin(how.x);
    mat2 turn = mat2(c, s, -s, c);
    float low = how.y > 0.5 ? how.y - 1.0 : ${WATER.toFixed(1)};
    vec2 p = at.xy + turn * (position.xz * at.zw);
    vWorld = vec3(p.x, position.y > 0.5 ? how.y + how.z : low, p.y);
    vec2 side = turn * normal.xz;
    vN = vec3(side.x, normal.y, side.y);
    float wide = abs(normal.x) > 0.5 ? at.w : at.z;
    float along = abs(normal.x) > 0.5 ? position.z : position.x;
    // Which way along the wall goes doesn't matter, as long as it counts up in meters.
    vCell = vec2((along + 0.5) * wide, vWorld.y - how.y);
    vRoof = vec3(position.xz * at.zw, 0.0);
    vHouse = vec4(how.w, fract(sin(dot(at.xy, vec2(0.0917, 0.1373))) * 43758.5453), how.z, wide);
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
  }`;

const houseFragment = (): string => /* glsl */ `${base(true)}
  in vec3 vWorld;
  in vec2 vCell;
  flat in vec3 vN, vRoof;
  flat in vec4 vHouse;
  ${ROOMS}
  ${STREETLIGHT}
  float inside(float x, float lo, float hi, float w) { return clamp((min(x + w * 0.5, hi) - max(x - w * 0.5, lo)) / max(w, 1e-5), 0.0, 1.0); }
  float hash1(float a) { return fract(sin(a * 91.17) * 43758.5453); }
  void main() {
    int kind = int(vHouse.x + 0.5);
    float seed = vHouse.y, high = vHouse.z;
    // A long box of row houses is several houses, each in its own brick.
    if (kind == 0 || kind == 5) seed = fract(seed + hash1(floor(vCell.x / 6.4) + seed * 13.0));
    float a = fract(seed * 7.13), b = fract(seed * 3.71);
    vec3 wall = kind == 0 ? (a < 0.4 ? vec3(0.22, 0.085, 0.055) : a < 0.6 ? vec3(0.15, 0.075, 0.055) : a < 0.82 ? vec3(0.32, 0.22, 0.13) : vec3(0.42, 0.39, 0.32))
      : kind == 1 ? (a < 0.4 ? vec3(0.26, 0.11, 0.07) : a < 0.75 ? vec3(0.36, 0.26, 0.16) : vec3(0.45, 0.42, 0.36))
      : kind == 2 ? (a < 0.45 ? vec3(0.2, 0.095, 0.06) : a < 0.75 ? vec3(0.3, 0.29, 0.27) : vec3(0.42, 0.4, 0.34))
      : kind == 3 || kind == 7 ? (a < 0.65 ? vec3(0.24, 0.1, 0.062) : vec3(0.3, 0.17, 0.095))
      : kind == 4 ? (a < 0.55 ? vec3(0.09, 0.17, 0.27) : a < 0.8 ? vec3(0.11, 0.2, 0.22) : vec3(0.2, 0.23, 0.27))
      : kind == 5 ? (a < 0.3 ? vec3(0.5, 0.49, 0.45) : a < 0.55 ? vec3(0.27, 0.32, 0.38) : a < 0.75 ? vec3(0.36, 0.3, 0.19) : vec3(0.28, 0.1, 0.07))
      : a < 0.5 ? vec3(0.3, 0.25, 0.18) : vec3(0.22, 0.11, 0.075);
    wall *= 0.82 + 0.36 * b;
    vec3 from, mean, light = lit(vWorld, vN, from, mean);
    light += sunOn(vWorld, vN) + streetLight(vCell.y) * (1.0 - vN.y);
    vec3 c, glow = vec3(0.0);
    float px = max(length(fwidth(vWorld)), 1e-3);
    if (kind == 8) {
      // Stair heads, machines and tanks on the roofs.
      c = mix(vec3(0.07, 0.055, 0.045), vec3(0.22, 0.2, 0.18), a) * light;
    } else if (vN.y > 0.5) {
      float r = fract(seed * 11.3);
      vec3 roof = r < 0.45 ? vec3(0.055, 0.052, 0.052) : r < 0.7 ? vec3(0.16, 0.155, 0.15) : r < 0.86 ? vec3(0.34, 0.34, 0.33) : vec3(0.15, 0.08, 0.055);
      vec2 q = vWorld.xz;
      roof *= 0.75 + 0.5 * mix(0.5, value(q / 3.1, ivec2(9999), 3), 1.0 - smoothstep(0.8, 4.0, px));
      c = roof * light;
    } else {
      bool glass = kind == 4;
      float floor_ = glass ? 3.9 : kind == 2 || kind == 6 ? 4.4 : 3.15, bay = glass ? 1.7 : kind == 2 || kind == 6 ? 4.2 : kind == 0 ? 2.1 : kind == 5 ? 2.4 : 2.9;
      vec2 cell = vec2(vCell.x / bay, vCell.y / floor_);
      int front = glass ? 0 : kind == 0 ? 5 : kind == 5 ? 6 : kind == 2 || kind == 6 ? 4 : 1;
      c = wall * light * (0.93 + 0.14 * mix(0.5, value(vec2(vCell.x * 0.6, vWorld.y / 6.0) + seed * 31.0, ivec2(9999), 3), 1.0 - smoothstep(1.0, 6.0, px)));
      // The parapet or cornice at the top, and shops along the foot of what is not a house.
      float top = smoothstep(high - 0.8, high - 0.6, vCell.y);
      vec2 w = fwidth(cell);
      vec4 hole = opening(front);
      vec2 in_ = fract(cell);
      float open = inside(in_.x, hole.x, hole.z, min(w.x, 1.0)) * inside(in_.y, hole.y, hole.w, min(w.y, 1.0));
      float blur = clamp(max(w.x, w.y) - 0.6, 0.0, 1.0);
      int sd = int(seed * 977.0) + int(vN.x * 7.0 + vN.z * 5.0 + 13.0);
      float awake = glass ? 0.08 + 0.4 * b * b : kind == 2 ? 0.14 : kind == 6 ? 0.1 : 0.3 + 0.35 * b;
      RoomLight one = roomLight(front, ivec2(floor(cell)), sd, awake);
      vec3 rooms = warmth(one.tone) * one.lamp;
      float all_ = awake * (glass ? 0.55 : 0.34), patchy = 0.5 + value(vec2(cell / 7.0) + seed * 17.0, ivec2(9999), 3);
      rooms = mix(rooms, warmth(glass ? 0.72 : 0.3) * all_ * patchy, blur);
      vec3 pane = rooms * (glass ? 0.6 : 0.7) * mix(1.0, 0.5, dayHow.x);
      if (dayHow.x > 0.0) { vec3 look = normalize(vWorld - cameraPosition), back = reflect(look, vN); pane += daySmog(back) * (0.09 + 0.7 * pow(1.0 - abs(dot(look, vN)), 4.0)); }
      if (glass) pane *= wall * 2.6 + 0.08;
      float shown = open * (1.0 - 0.3 * blur) * (1.0 - top);
      c = mix(c * (1.0 + 0.35 * top), pane, shown);
      if (kind == 1 || kind == 2) glow = vec3(1.0, 0.7, 0.4) * step(0.45, hash1(floor(vCell.x / 7.0) + seed * 5.0)) * step(vCell.y, 2.9) * step(0.8, vCell.y) * 0.22 * dayHow.y;
      // A few towers wear a lit crown.
      if (high > 90.0 && fract(seed * 5.3) > 0.72) glow += mix(vec3(0.2, 0.55, 1.0), vec3(1.0, 0.35, 0.6), step(0.5, b)) * step(high - 3.0, vCell.y) * 0.55 * dayHow.y;
    }
    result = vec4(hazed(c + glow, vWorld, cameraPosition), 1.0);
  }`;

const CROWN_VERTEX = /* glsl */ `
  // x, z, height, ground.
  in vec4 tree;
  out vec3 vWorld, vN;
  flat out float vSeed;
  float hash(float a) { return fract(sin(a) * 43758.5453); }
  void main() {
    float seed = hash(dot(tree.xy, vec2(0.1317, 0.0971))), high = tree.z;
    float bump = 0.72 + 0.56 * hash(seed * 91.7 + float(gl_VertexID % 12) * 7.31);
    vec3 radius = vec3(high * 0.48, high * 0.38, high * 0.48), p = position * bump * radius;
    vWorld = p + vec3(tree.x, tree.w + high * 0.52, tree.y);
    vN = normalize(position * bump / radius);
    vSeed = seed;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
  }`;
const crownFragment = (): string => /* glsl */ `${base(true)}
  in vec3 vWorld, vN;
  flat in float vSeed;
  ${STREETLIGHT}
  void main() {
    float sharp = 1.0 - smoothstep(0.5, 2.5, length(fwidth(vWorld)));
    float clump = mix(0.5, value(vWorld.xz * 0.8 + vWorld.y * 0.6, ivec2(9999), 3), sharp);
    vec3 n = normalize(vN + (clump - 0.5) * 1.2);
    vec3 color = mix(vec3(0.062, 0.11, 0.028), vec3(0.032, 0.076, 0.028), fract(vSeed * 7.7)) * (0.6 + 0.8 * clump);
    vec3 from, mean, light = lit(vWorld, n, from, mean);
    light += sunOn(vWorld, n) * (0.7 + 0.6 * clump);
    light = light * mix(0.55, 1.0, smoothstep(-0.7, 0.5, n.y)) + streetLight(6.0) * 0.3;
    result = vec4(hazed(color * light * 1.3, vWorld, cameraPosition), 1.0);
  }`;

/** Land, its edges and its streets in one mesh. */
function groundShape({ pieces, walls, streets }: Shores): BufferGeometry {
  const at: number[] = [], normal: number[] = [], what: number[] = [], index: number[] = [];
  const corner = (x: number, y: number, z: number, n: readonly number[], w: number): number => {
    at.push(x, y, z);
    normal.push(n[0], n[1], n[2]);
    what.push(w);
    return what.length - 1;
  };
  const UP = [0, 1, 0];
  /** Which way round a flat has to go to be seen from above. */
  const flat = (a: number, b: number, c: number): void => {
    const turn = (at[b * 3] - at[a * 3]) * (at[c * 3 + 2] - at[a * 3 + 2]) - (at[b * 3 + 2] - at[a * 3 + 2]) * (at[c * 3] - at[a * 3]);
    index.push(a, turn < 0 ? b : c, turn < 0 ? c : b);
  };
  for (const p of pieces) {
    const ids = [];
    for (let k = 0; k < p.at.length; k += 2) ids.push(corner(p.at[k], p.y, p.at[k + 1], UP, p.park ? WHAT.park : WHAT.land));
    for (let k = 2; k < ids.length; k++) flat(ids[0], ids[k - 1], ids[k]);
  }
  /** Which land lies under a place, to lay streets on it. */
  const level = levels(pieces);
  for (const s of streets) {
    for (let k = 0; k + 3 < s.at.length; k += 2) {
      const [x0, z0, x1, z1] = s.at.slice(k, k + 4), l = Math.hypot(x1 - x0, z1 - z0) || 1, [nx, nz] = [((z1 - z0) / l) * (s.wide / 2), (-(x1 - x0) / l) * (s.wide / 2)];
      const y0 = level(x0, z0) + 0.25, y1 = level(x1, z1) + 0.25;
      const ids = [corner(x0 + nx, y0, z0 + nz, UP, WHAT.street), corner(x0 - nx, y0, z0 - nz, UP, WHAT.street), corner(x1 - nx, y1, z1 - nz, UP, WHAT.street), corner(x1 + nx, y1, z1 + nz, UP, WHAT.street)];
      flat(ids[0], ids[1], ids[2]);
      flat(ids[0], ids[2], ids[3]);
    }
  }
  for (const { y0, y1, at: q } of walls) {
    // Land is on the left of each edge from above, so the drop is on the right. A cliff spreads at its foot as rock and wood do.
    const many = q.length / 2, out: [number, number][] = [];
    for (let k = 0; k < many; k++) {
      const m = (k + 1) % many, [dx, dz] = [q[m * 2] - q[k * 2], q[m * 2 + 1] - q[k * 2 + 1]], l = Math.hypot(dx, dz) || 1;
      out.push([dz / l, -dx / l]);
    }
    const lean = y1 > 0.5 ? (y1 - y0) * 0.45 : 0;
    const foot = (k: number): [number, number] => {
      const a = out[(k + many - 1) % many], b = out[k], x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z) || 1;
      return [q[k * 2] + (x / l) * lean, q[k * 2 + 1] + (z / l) * lean];
    };
    for (let k = 0; k < many; k++) {
      const m = (k + 1) % many, [ax, az] = foot(k), [bx, bz] = foot(m);
      const slope = Math.atan2(lean, y1 - y0), n = [out[k][0] * Math.cos(slope), Math.sin(slope), out[k][1] * Math.cos(slope)];
      const a = corner(ax, y0, az, n, WHAT.wall), b = corner(bx, y0, bz, n, WHAT.wall), c = corner(q[m * 2], y1, q[m * 2 + 1], n, WHAT.wall), d = corner(q[k * 2], y1, q[k * 2 + 1], n, WHAT.wall);
      index.push(a, c, b, a, d, c);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('what', new BufferAttribute(new Float32Array(what), 1));
  g.setIndex(new BufferAttribute(new Uint32Array(index), 1));
  return g;
}

/** The height of the land at a place, looked up by squares of 100 m. */
function levels(pieces: Shores['pieces']): (x: number, z: number) => number {
  const high = new Map<string, number>();
  for (const p of pieces) {
    if (!p.y) continue;
    let [x, z] = [0, 0];
    for (let k = 0; k < p.at.length; k += 2) { x += p.at[k]; z += p.at[k + 1]; }
    const key = `${Math.floor((x * 2) / p.at.length / 100)} ${Math.floor((z * 2) / p.at.length / 100)}`;
    high.set(key, Math.max(high.get(key) ?? 0, p.y));
  }
  return (x, z) => high.get(`${Math.floor(x / 100)} ${Math.floor(z / 100)}`) ?? 0;
}

/** Four walls and a roof of a box one wide and deep, from 0 to 1 high. */
function boxShape(): InstancedBufferGeometry {
  const at: number[] = [], normal: number[] = [], index: number[] = [];
  const face = (n: readonly number[], ...q: number[][]): void => {
    const from = at.length / 3;
    for (const p of q) { at.push(...p); normal.push(...n); }
    index.push(from, from + 1, from + 2, from, from + 2, from + 3);
  };
  const h = 0.5;
  face([0, 0, 1], [-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h]);
  face([0, 0, -1], [h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h]);
  face([1, 0, 0], [h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h]);
  face([-1, 0, 0], [-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h]);
  face([0, 1, 0], [-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h]);
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setIndex(index);
  return g;
}

/** What one box gives the shader. Some of them carry something on the roof, which is one more box. */
function instances(q: ShoreBox, into: { at: number[]; how: number[] }): void {
  const dice = Math.abs(Math.sin(q.x * 12.9898 + q.z * 78.233) * 43758.5453) % 1;
  let kind = q.kind;
  if (kind === 4 && q.high < 110 && dice < 0.6 && !GLASSY.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < 900)) kind = 7;
  into.at.push(q.x, q.z, q.wide, q.deep);
  into.how.push(q.turn, q.base, q.high, kind);
  const often = q.high > 30 ? 1 : q.high > 12 ? 0.45 : 0.16;
  if (dice >= often || Math.min(q.wide, q.deep) < 5) return;
  const [u, v] = [((dice * 97) % 1) - 0.5, ((dice * 389) % 1) - 0.5], [c, s] = [Math.cos(q.turn), Math.sin(q.turn)];
  const wide = Math.min(q.wide * 0.45, 2.5 + ((dice * 53) % 1) * (q.high > 40 ? 14 : 3)), deep = Math.min(q.deep * 0.6, wide);
  into.at.push(q.x + c * u * (q.wide - wide) * 0.9 - s * v * (q.deep - deep) * 0.9, q.z + s * u * (q.wide - wide) * 0.9 + c * v * (q.deep - deep) * 0.9, wide, deep);
  into.how.push(q.turn, q.base + q.high + 0.9, 1.6 + ((dice * 131) % 1) * (q.high > 40 ? 7 : 2.4), 8);
}

/** The land across the water: Brooklyn, Queens, the Bronx, New Jersey and the islands, each house a box. None of it changes. */
export function shoreGroup(renderer: WebGLRenderer): Group {
  const group = new Group(), all = shores();
  if (!all.pieces.length) return group;
  const uniforms: Record<string, IUniform> = { ...mileUniforms, rain: { value: rainOf(renderer) }, seconds: { value: 0 } };
  const material = (vertexShader: string, fragmentShader: string): ShaderMaterial => new ShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader, fragmentShader });
  const ground = new Mesh(groundShape(all), material(GROUND_VERTEX, groundFragment()));
  group.add(ground);

  const regions = new Map<string, { at: number[]; how: number[] }>();
  for (const q of all.boxes) {
    const key = `${Math.floor(q.x / REGION)} ${Math.floor(q.z / REGION)}`;
    let r = regions.get(key);
    if (!r) regions.set(key, (r = { at: [], how: [] }));
    instances(q, r);
  }
  const houses = material(HOUSE_VERTEX, houseFragment()), box = boxShape();
  for (const [key, { at, how }] of regions) {
    const [i, j] = key.split(' ').map(Number);
    const g = new InstancedBufferGeometry();
    for (const name of ['position', 'normal']) g.setAttribute(name, box.getAttribute(name));
    g.setIndex(box.index);
    g.setAttribute('at', new InstancedBufferAttribute(new Float32Array(at), 4));
    g.setAttribute('how', new InstancedBufferAttribute(new Float32Array(how), 4));
    g.instanceCount = at.length / 4;
    // A box that hangs over the edge of its square, and the tallest tower.
    g.boundingSphere = new Sphere(new Vector3((i + 0.5) * REGION, 100, (j + 0.5) * REGION), Math.hypot(REGION * 0.75 + 130, 260));
    group.add(new Mesh(g, houses));
  }

  const crowns = new InstancedBufferGeometry(), ico = new IcosahedronGeometry(1, 0);
  crowns.setAttribute('position', ico.getAttribute('position'));
  crowns.setAttribute('tree', new InstancedBufferAttribute(new Float32Array(all.trees.flatMap((t) => [t.x, t.z, t.high, t.base])), 4));
  crowns.instanceCount = all.trees.length;
  const trees = new Mesh(crowns, material(CROWN_VERTEX, crownFragment()));
  trees.frustumCulled = false;
  group.add(trees);
  for (const m of group.children) m.matrixAutoUpdate = false;
  return group;
}
