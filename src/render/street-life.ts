import { BufferAttribute, BufferGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial } from 'three';
import type { Area, Lane } from '../content/area.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** The layer of flat smoke, which puddles mirror, and eyes see only when the Smoke setting is at its lowest. */
export const FLAT = 1;

/** What moves by itself: steam from grates and kitchens, and cars that fly between the towers. */
export class StreetLife {
  readonly group = new Group();
  private readonly cars: InstancedMesh;
  private readonly rides: { lane: Lane; at: number; pace: number; off: [number, number] }[] = [];

  constructor({ lanes, vents }: Area) {
    lanes.forEach((lane, l) => {
      for (let i = 0; i < lane.cars; i++) {
        const k = (n: number): number => { const v = Math.sin((l * 31 + i * 7 + n) * 78.233) * 43758.5453; return v - Math.floor(v); };
        this.rides.push({ lane, at: (i + k(1) * 0.7) / lane.cars, pace: 1 + (k(2) - 0.5) * 0.06, off: [(k(3) - 0.5) * 2.2, (k(4) - 0.5) * 3.5] });
      }
    });
    this.cars = new InstancedMesh(carShape(), carPaint(), this.rides.length);
    this.cars.frustumCulled = false;
    this.group.add(this.cars, steam(vents));
  }

  update(seconds: number): void {
    const m = new Matrix4();
    this.rides.forEach(({ lane, at, pace, off }, i) => {
      const t = (((at + (seconds * lane.speed * pace) / lane.long) % 1) + 1) % 1;
      const s = (t - 0.5) * lane.long;
      const yaw = (lane.way * Math.PI) / 180;
      const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
      m.makeRotationY(yaw).setPosition(lane.at[0] + dx * s + dz * off[1], lane.at[1] + off[0] + Math.sin(seconds * 0.4 + i) * 0.25, lane.at[2] + dz * s - dx * off[1]);
      this.cars.setMatrixAt(i, m);
    });
    this.cars.instanceMatrix.needsUpdate = true;
  }
}

/** A car of 5 meters that looks to +z: a hull with a dark cabin, two fans, lamps in front and a red bar behind. */
function carShape(): BufferGeometry {
  const at: number[] = [];
  const out: number[] = [];
  const glow: number[] = [];
  const index: number[] = [];
  // Width, bottom and top of the hull along its length.
  const RIBS = [[-2.5, 0.7, 0.15, 0.62], [-2.3, 0.92, 0, 0.78], [-1.2, 1, -0.05, 0.95], [-0.5, 0.98, -0.08, 1.28], [0.5, 0.95, -0.08, 1.25], [1.35, 0.94, -0.05, 0.72], [2.2, 0.84, 0.02, 0.55], [2.55, 0.62, 0.16, 0.42]];
  const N = 16;
  const ring = (k: number, a: number): number[] => {
    const [z, w, lo, hi] = RIBS[k];
    const soft = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.62;
    return [soft(Math.cos(a)) * w * (Math.sin(a) > 0 ? 1 - 0.22 * Math.sin(a) : 1), (lo + hi) / 2 + (soft(Math.sin(a)) * (hi - lo)) / 2, z];
  };
  for (let k = 0; k < RIBS.length; k++) for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    at.push(...ring(k, a));
    const [z0, z1] = [RIBS[Math.max(0, k - 1)], RIBS[Math.min(RIBS.length - 1, k + 1)]];
    const n = [Math.cos(a), Math.sin(a), ((z0[1] - z1[1]) * Math.abs(Math.cos(a)) + (z0[3] - z1[3]) * Math.max(0, Math.sin(a))) / (z1[0] - z0[0])];
    const len = Math.hypot(...n);
    out.push(...n.map((v) => v / len));
    // The cabin's glass is 1.
    glow.push(k >= 3 && k <= 4 && Math.sin(a) > 0.35 ? 1 : 0);
    if (k > 0 && i > 0) {
      const b = at.length / 3 - 1;
      index.push(b - N - 2, b - N - 1, b - 1, b - 1, b - N - 1, b);
    }
  }
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, what: number): void => {
    for (const [ax, dir] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]] as const) {
      const first = at.length / 3;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const p = ax === 0 ? [dir > 0 ? x1 : x0, u ? y1 : y0, v ? z1 : z0] : ax === 1 ? [v ? x1 : x0, dir > 0 ? y1 : y0, u ? z1 : z0] : [u ? x1 : x0, v ? y1 : y0, dir > 0 ? z1 : z0];
        at.push(...p);
        out.push(ax === 0 ? dir : 0, ax === 1 ? dir : 0, ax === 2 ? dir : 0);
        glow.push(what);
      }
      index.push(...(dir > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => first + i));
    }
  };
  for (const s of [-1, 1]) {
    box(s * 0.62 - 0.2, 0.24, 2.36, s * 0.62 + 0.2, 0.36, 2.52, 2);
    for (const z of [-1.7, 1.5]) {
      box(s * 1.12 - 0.3, -0.1, z - 0.5, s * 1.12 + 0.3, 0.26, z + 0.5, 0);
      box(s * 1.12 - 0.22, -0.13, z - 0.4, s * 1.12 + 0.22, -0.1, z + 0.4, 4);
    }
  }
  box(-0.72, 0.5, -2.52, 0.72, 0.58, -2.4, 3);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(out), 3));
  g.setAttribute('what', new BufferAttribute(new Float32Array(glow), 1));
  g.setIndex(index);
  return g;
}

const carPaint = (): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared,
  vertexShader: /* glsl */ `
    attribute float what;
    varying vec3 vPlace, vNormal, vPaint, vOn, vUp;
    varying float vWhat;
    void main() {
      vOn = position;
      vUp = normal;
      vec4 p = instanceMatrix * vec4(position, 1.0);
      vPlace = p.xyz;
      vNormal = mat3(instanceMatrix) * normal;
      vWhat = what;
      float k = fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
      vPaint = k < 0.35 ? vec3(0.03) : k < 0.6 ? vec3(0.16, 0.16, 0.17) : k < 0.75 ? vec3(0.22, 0.05, 0.03) : k < 0.88 ? vec3(0.25, 0.16, 0.03) : vec3(0.03, 0.07, 0.12);
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    uniform float time;
    varying vec3 vPlace, vNormal, vPaint, vOn, vUp;
    varying float vWhat;
    ${LIGHT_PARS}
    ${GRAIN}
    /** A line of some width that is never thinner than a pixel, only fainter. */
    float seamAt(float off, float wide) { float px = fwidth(off) + 1e-4; return (1.0 - smoothstep(0.0, max(wide, px), abs(off))) * min(1.0, wide / px); }
    void main() {
      vec3 n = normalize(vNormal);
      vec3 eye = cameraPosition - vPlace;
      float far = length(eye);
      vec3 look = eye / far;
      // The street below and the towers beside light it.
      vec3 below = vec3(0.30, 0.17, 0.14), beside = vec3(0.13, 0.13, 0.19);
      vec3 light = mix(beside, below, smoothstep(0.2, -0.9, n.y));
      float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
      vec3 c = vPaint * light * 2.0 + (0.03 + 0.5 * edgeOn) * mix(beside, below, smoothstep(0.3, -0.6, reflect(-look, n).y)) * 1.6;
      if (vWhat < 0.5) {
        // Whoever flies sees them from every side: doors and hatches above, below a tray of plates with a spine, screws and road dirt.
        float under = smoothstep(-0.25, -0.7, vUp.y), z = vOn.z, x = abs(vOn.x);
        float seam = max(max(seamAt(z - 0.52, 0.012), seamAt(z + 0.5, 0.012)), max(seamAt(z - 1.38, 0.014), seamAt(z + 1.62, 0.014)));
        float plate = max(seamAt(mod(z + 0.31, 0.62) - 0.31, 0.016), seamAt(x - 0.34, 0.018));
        float spine = 1.0 - smoothstep(0.1, 0.13, x), ribs = smoothstep(0.35, 0.5, abs(fract(z * 9.0) - 0.5) * 2.0);
        vec2 screw = vec2(mod(z + 0.155, 0.31) - 0.155, x - 0.4);
        float dirt = cloudy(vOn.xz * vec2(2.6, 0.9) + vPaint.xy * 90.0);
        vec3 tray = vec3(0.05, 0.05, 0.054) * (0.55 + 0.9 * dirt) * mix(1.0, 0.5 + 0.5 * ribs, spine);
        tray += vec3(0.05) * (1.0 - smoothstep(0.012, 0.022, length(screw)));
        tray = tray * light * 2.6 + 0.03 * edgeOn * below + below * 0.012;
        // The fans light the plates beside them.
        float fan = min(length(vec2(x - 1.12, z - 1.5)), length(vec2(x - 1.12, z + 1.7)));
        tray += vec3(0.25, 0.7, 1.0) * 0.05 * exp(-fan * fan * 3.5);
        c = mix(c * (1.0 - 0.85 * seam), tray * (1.0 - 0.85 * plate), under);
        // A beacon in the middle of the belly, one short blink each.
        float beat = fract(time * 0.8 + vPaint.r * 37.0 + vPaint.b * 11.0);
        c += vec3(1.0, 0.16, 0.08) * 14.0 * under * (1.0 - smoothstep(0.035, 0.06, length(vec2(x, z + 0.2)))) * step(beat, 0.14);
      } else if (vWhat < 1.5) c = vec3(0.02, 0.022, 0.026) + (0.08 + edgeOn) * beside * 2.0;
      else if (vWhat > 1.5 && vWhat < 2.5) c = vec3(1.0, 0.95, 0.85) * 26.0;
      else if (vWhat > 2.5 && vWhat < 3.5) c = vec3(1.0, 0.05, 0.03) * 12.0;
      else if (vWhat > 3.5) c = vec3(0.25, 0.7, 1.0) * 2.2;
      gl_FragColor = vec4(hazed(c, far), 1.0);
    }`,
});

/** Every vent sends up a string of soft clouds. They take the light of the place they drift through. */
function steam(vents: Area['vents']): Mesh {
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
        gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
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
