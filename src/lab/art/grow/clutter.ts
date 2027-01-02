import { AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, type Object3D } from 'three';
import { base, panel } from './glass.ts';
import { dice, type Kit } from './kit.ts';
import { board } from './script.ts';
import { shared, skin } from './skin.ts';

type P3 = [number, number, number];
const rad = Math.PI / 180;

/** A lit or unlit picture on a wall. */
export function hang(into: Object3D, map: Parameters<typeof panel>[0], glow: number, w: number, h: number, at: P3, yaw: number, roll = 0, tilt = 0): void {
  const m = new Mesh(new PlaneGeometry(w, h, 1, 1), panel(map, glow));
  m.position.set(...at);
  m.rotation.set(tilt * rad, yaw * rad, roll * rad, 'YXZ');
  into.add(m);
}

/** Bills by the meter boxes, menus over the counter, the vending machine's window. */
export function prints(into: Object3D): void {
  const rnd = dice(55);
  const X = -9;
  const inks: [string, string, string][] = [['#c9bf9f', '#8e1f1a', '#22201c'], ['#b7bfb6', '#1d3f5c', '#1a1d20'], ['#c7a93a', '#1b1a17', '#7a1a14'], ['#a9a294', '#2b2b2b', '#2b2b2b'], ['#bd5a3a', '#efe6cf', '#1c1614']];
  const bill = (i: number): Parameters<typeof panel>[0] => board(512, 724, (c, write) => {
    const [paper, big, small] = inks[i % inks.length];
    c.fillStyle = paper;
    c.fillRect(0, 0, 512, 724);
    c.fillStyle = c.strokeStyle = big;
    if (i % 2) c.fillRect(0, 0, 512, 250);
    if (i % 2) c.strokeStyle = paper;
    for (let k = 0; k < 3; k++) write(700 + i * 11 + k, 36 + k * 152, 50, 136, 0.13);
    c.strokeStyle = c.fillStyle = small;
    for (let r = 0; r < 7; r++) for (let k = 0; k < 11; k++) if (rnd() > 0.12) write(800 + ((i * 31 + r * 13 + k * 7) % 60), 40 + k * 40, 300 + r * 44, 27, 0.09);
    c.lineWidth = 3;
    c.strokeRect(30, 632, 452, 62);
    for (let k = 0; k < 7; k++) write(860 + k, 48 + k * 60, 640, 44, 0.12);
    // Rain, thumbs and somebody's key.
    for (let k = 0; k < 900; k++) {
      c.fillStyle = `rgba(${rnd() > 0.5 ? '40,34,26' : '214,206,186'},${rnd() * 0.16})`;
      const s = 1 + rnd() * rnd() * 46;
      c.fillRect(rnd() * 512, rnd() * 724, s, s * (0.3 + rnd() * 3));
    }
    for (let k = 0; k < 6; k++) {
      c.strokeStyle = 'rgba(235,228,210,0.35)';
      c.lineWidth = 1 + rnd() * 3;
      c.beginPath();
      c.moveTo(rnd() * 512, rnd() * 724);
      c.lineTo(rnd() * 512, rnd() * 724);
      c.stroke();
    }
  });
  const bills: [number, number, number, number, number][] = [[0, 1.52, 2.0, 0.3, 2], [1, 1.78, 1.93, 0.21, -3], [2, 1.12, 2.02, 0.21, 1], [3, 1.36, 2.78, 0.21, -2], [4, 1.18, 2.81, 0.15, 4], [0, 1.6, 3.4, 0.3, -1], [2, 1.75, 3.75, 0.3, 2], [1, 1.35, 3.8, 0.21, 0], [4, 1.5, 4.4, 0.42, 1], [3, 1.62, -1.8, 0.42, -1], [0, 1.4, -2.3, 0.3, 2]];
  bills.forEach(([i, y, z, w, roll], k) => hang(into, bill(i), 0, w, w * 1.414, [X + 0.004 + k * 0.0004, y, z], 90, roll));
  // Menus: paper strips that glow a little from the lamps behind you, on the wall over the shelves.
  for (let i = 0; i < 13; i++) hang(into, board(96, 384, (c, write) => {
    c.fillStyle = i % 4 === 1 ? '#a8261c' : '#e4d9b8';
    c.fillRect(0, 0, 96, 384);
    c.strokeStyle = i % 4 === 1 ? '#f4ead0' : '#1d1a16';
    for (let k = 0; k < 4; k++) write(900 + i * 5 + k, 16, 14 + k * 76, 64, 0.13);
    c.strokeStyle = '#a8261c';
    for (let k = 0; k < 2; k++) write(990 + i + k, 14 + k * 36, 330, 32, 0.12);
  }), 0.05, 0.16, 0.64, [-14.495, 2.72 + (i % 2) * 0.02, -9.4 + i * 0.3], 90, (rnd() - 0.5) * 4);
  // Two light boxes with pictures of bowls.
  for (let i = 0; i < 3; i++) hang(into, board(512, 300, (c, write) => {
    c.fillStyle = ['#f3e3b4', '#f0d9c0', '#e9e6cf'][i];
    c.fillRect(0, 0, 512, 300);
    const g = c.createRadialGradient(150, 130, 20, 150, 150, 120);
    g.addColorStop(0, '#f1c66a');
    g.addColorStop(0.6, '#b8621f');
    g.addColorStop(0.62, '#8e1a16');
    g.addColorStop(1, '#5a0f0e');
    c.fillStyle = g;
    c.beginPath();
    c.arc(150, 150, 112, 0, 7);
    c.fill();
    c.strokeStyle = '#ffe9a8';
    c.lineWidth = 5;
    for (let k = 0; k < 26; k++) {
      c.beginPath();
      c.ellipse(150 + (rnd() - 0.5) * 60, 150 + (rnd() - 0.5) * 60, 20 + rnd() * 34, 12 + rnd() * 20, rnd() * 3, 0, 4);
      c.stroke();
    }
    c.fillStyle = '#4c8a34';
    for (let k = 0; k < 22; k++) c.fillRect(110 + rnd() * 80, 110 + rnd() * 80, 9, 4);
    c.strokeStyle = '#7e1712';
    for (let k = 0; k < 2; k++) write(640 + i * 3 + k, 292 + k * 104, 40, 92, 0.13);
    c.strokeStyle = '#2b2018';
    for (let k = 0; k < 5; k++) write(660 + i * 7 + k, 290 + k * 40, 168, 32, 0.1);
  }), 1.7, 1.25, 0.72, [-14.49, 2.62, -5 + (i - 1) * 1.3 + 0.1], 90);
}

/** Red, lit from inside, humming. The one thing on the street that is always awake. It faces +z. */
export function vending(kit: Kit, into: Object3D, x: number, y: number, z: number, yaw: number): void {
  const rnd = dice(8);
  kit.put(x, y, z, yaw, () => {
    kit.pen.dirt = 0.5;
    kit.use('enamel', 0xb01c18).box(-0.5, 0.06, -0.36, 0.5, 1.83, 0.34, 0.03);
    kit.use('polymer', 0x111214).box(-0.46, 0, -0.32, 0.46, 0.07, 0.3, 0.01);
    kit.use('polymer', 0xd8d8d2).box(-0.45, 0.86, 0.33, 0.45, 1.76, 0.36, 0.015);
    kit.use('polymer', 0xf4f8ff, { glow: 5 }).box(-0.42, 1.715, 0.356, 0.42, 1.735, 0.366, 0.004);
    for (let row = 0; row < 3; row++) {
      const h = 1.44 - row * 0.255;
      kit.use('polymer', 0xe9f3ff, { glow: 1.6 }).box(-0.41, h - 0.02, 0.361, 0.41, h + 0.215, 0.363, 0);
      kit.use('polymer', 0xc9ccd0).box(-0.42, h - 0.035, 0.36, 0.42, h - 0.015, 0.42, 0.004);
      for (let i = 0; i < 9; i++) {
        const cx = -0.36 + i * 0.09;
        const tint = [0x1f6b3a, 0xc8a21c, 0x23467c, 0xb5342a, 0xe4e0d2, 0x3a2418, 0xd86a1c][Math.floor(rnd() * 7)];
        const tall = rnd() > 0.5;
        kit.use('enamel', tint, { rough: 0.6 }).spin(tall ? [[0.027, 0], [0.03, 0.01], [0.03, 0.1], [0.012, 0.145], [0.012, 0.17], [0, 0.17]] : [[0.024, 0], [0.029, 0.01], [0.029, 0.11], [0.023, 0.122], [0, 0.12]], cx, h - 0.015, 0.392, 14);
        kit.use('polymer', i % 5 === 2 ? 0xff3a20 : 0x6bd0ff, { glow: 3 }).box(cx - 0.022, h - 0.032, 0.42, cx + 0.022, h - 0.02, 0.424, 0.002);
      }
    }
    kit.use('steel').box(0.2, 0.6, 0.34, 0.42, 0.82, 0.352, 0.006).use('polymer', 0x0a0a0a).box(0.29, 0.72, 0.35, 0.33, 0.78, 0.356, 0.002).box(-0.38, 0.2, 0.335, 0.32, 0.42, 0.346, 0.01);
    kit.use('polymer', 0x55ff9a, { glow: 3 }).box(0.24, 0.79, 0.351, 0.3, 0.805, 0.355, 0.001);
  });
  const g = new Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw * rad;
  hang(g, board(512, 220, (c, write) => {
    c.fillStyle = '#b01c18';
    c.fillRect(0, 0, 512, 220);
    c.strokeStyle = '#fff4e0';
    for (let k = 0; k < 3; k++) write(1200 + k, 40 + k * 150, 40, 134, 0.13);
  }), 0.5, 0.86, 0.36, [0, 0.55, 0.343], 0);
  into.add(g);
}

export function set(into: Object3D, g: BufferGeometry, at: P3, yaw: number): Mesh {
  const m = new Mesh(g, skin({ threeway: true }));
  m.position.set(...at);
  m.rotation.y = yaw * rad;
  into.add(m);
  return m;
}

/** An umbrella of clear film on eight ribs. Signs show through it. Its handle's end is where it's held. */
export function umbrella(kit: Kit): BufferGeometry {
  kit.pen.dirt = 0;
  const [r, top] = [0.52, 0.92];
  const drop = (t: number): number => top - 0.235 * (t * t * 0.8 + t * 0.2);
  kit.use('steel').tube([[0, 0.05, 0], [0, top + 0.06, 0]], 0.0052, 8);
  kit.use('leather', 0x16161a).tube([[0, 0.09, 0], [0, -0.03, 0], [0, -0.07, 0.025], [0, -0.06, 0.06], [0, -0.03, 0.068]], 0.0115, 8, 0.03);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = (s: number, dy = 0): P3 => [Math.sin(a) * r * s, drop(s) + dy, Math.cos(a) * r * s];
    kit.use('steel').tube([rib(0.02), rib(0.25), rib(0.5), rib(0.75), rib(1), rib(1.03)], 0.0021, 5).tube([[0, top - 0.33, 0], rib(0.52, -0.004)], 0.0019, 5);
    kit.use('polymer', 0xd8d8d8).tube([rib(1), rib(1.035)], 0.0042, 6);
  }
  const [across, down] = [96, 16];
  const p: number[] = [];
  const n: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) {
    const [t, a] = [j / down, (i / across) * Math.PI * 2];
    // Between ribs the film pulls in and sags.
    const between = Math.sin(((i / across) * 8 % 1) * Math.PI);
    const q = r * t * (1 - 0.075 * between * t);
    p.push(Math.sin(a) * q, drop(t) - 0.018 * between * t, Math.cos(a) * q);
    n.push(Math.sin(a) * t * 0.6, 1, Math.cos(a) * t * 0.6);
    if (i < across && j < down) {
      const k = j * (across + 1) + i;
      index.push(k, k + across + 1, k + 1, k + 1, k + across + 1, k + across + 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
  g.setIndex(index);
  return g;
}

/** Clear film with drops on it. */
export function film(): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms: shared, transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'out vec3 vWorld, vN, vAt; void main() { vAt = position; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0); }',
    fragmentShader: /* glsl */ `${base()} in vec3 vWorld, vN, vAt;
      void main() {
        vec3 n = normalize(vN), v = normalize(cameraPosition - vWorld); if (dot(n, v) < 0.0) n = -n;
        vec4 k = cells(vAt.xz * 95.0, ivec2(4096), 0.9, 4), s = cells(vAt.xz * 220.0, ivec2(4096), 0.9, 8);
        float drop = step(0.62, k.z) * smoothstep(0.36, 0.2, k.x / (0.5 + k.w)), fine = step(0.6, s.z) * smoothstep(0.4, 0.2, s.x);
        vec3 bent = normalize(n + 0.05 * vec3(grad(vAt.xz * 14.0, ivec2(4096), 2), 0.0, grad(vAt.xz * 14.0 + 31.0, ivec2(4096), 3)) + drop * 0.6 * vec3(cos(k.w * 40.0), 0.0, sin(k.w * 40.0)));
        float facing = clamp(dot(bent, v), 0.0, 1.0), mirror = 0.07 + 0.6 * pow(1.0 - facing, 3.0);
        vec3 from, mean, e = lit(vWorld, n, from, mean);
        vec3 c = mirrored(vWorld, reflect(-v, bent), 0.06) * mirror + mean * (0.05 + 0.5 * drop + 0.16 * fine + 0.25 * pow(1.0 - facing, 2.0));
        result = vec4(hazed(c, vWorld, cameraPosition), clamp(0.07 + 0.35 * mirror + 0.2 * drop + 0.05 * fine, 0.0, 1.0));
      }`,
  });
}

/** Fine rain, seen only where there is light behind or around it, and rings where it lands. It moves with whoever looks. */
export function rain(): Mesh {
  const many = 5200;
  const rnd = dice(3);
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('own', new InstancedBufferAttribute(Float32Array.from({ length: many * 4 }, rnd), 4));
  g.instanceCount = many;
  const m = new Mesh(g, new ShaderMaterial({
    glslVersion: GLSL3, uniforms: shared, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `in vec4 own; uniform float seconds; out vec3 vWorld; out float vAcross, vMuch;
      void main() {
        vec3 size = vec3(16.0, 11.0, 16.0);
        vec3 p = own.xyz * size; p.y -= seconds * (6.5 + own.w * 2.0); p.x += seconds * 0.5;
        p = mod(p - cameraPosition + size * 0.5, size) - size * 0.5 + cameraPosition;
        vec3 fall_ = normalize(vec3(0.07, -1.0, 0.0)), side = normalize(cross(fall_, cameraPosition - p));
        float d = length(cameraPosition - p), w = max(0.0009, d * 0.00042);
        // Under the housing's balconies, the canopy and the bar's roof it's dry.
        float dry = max(step(p.x, -8.0), step(6.6, p.x) * step(-13.5, p.z) * step(p.z, -2.5) * step(p.y, 4.6)); dry = max(dry, step(8.9, p.x));
        vMuch = (0.0009 / w) * smoothstep(0.35, 1.2, d) * (1.0 - dry) * step(0.0, p.y);
        vAcross = position.x; vWorld = p + side * position.x * w - fall_ * position.y * (0.10 + 0.05 * own.w);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `${base()} in vec3 vWorld; in float vAcross, vMuch;
      void main() {
        vec3 from, mean, v = normalize(cameraPosition - vWorld); lit(vWorld, v, from, mean);
        // Drops throw light forward, so they shine against a lamp.
        float ahead = max(0.0, dot(normalize(from), -v));
        result = vec4(squeezed(mean * (0.55 + 2.6 * pow(ahead, 6.0)) * vMuch * (1.0 - vAcross * vAcross)), 0.0);
      }`,
  }));
  m.frustumCulled = false;
  return m;
}

/** Steam over the pots and from a vent: soft sheets that turn toward you, lit by what is near. */
export function steam(places: { at: P3; wide: number; high: number; much: number }[]): Mesh {
  const each = 9;
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const at: number[] = [];
  const own: number[] = [];
  for (const [k, p] of places.entries()) for (let i = 0; i < each; i++) {
    at.push(...p.at, p.much);
    own.push(p.wide, p.high, i / each, k * 7.7 + i * 1.3);
  }
  g.setAttribute('at', new InstancedBufferAttribute(new Float32Array(at), 4));
  g.setAttribute('own', new InstancedBufferAttribute(new Float32Array(own), 4));
  g.instanceCount = places.length * each;
  const m = new Mesh(g, new ShaderMaterial({
    glslVersion: GLSL3, uniforms: shared, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `in vec4 at, own; uniform float seconds; out vec3 vWorld; out vec2 vAt; out float vMuch, vOwn;
      void main() {
        float t = fract(own.z + seconds * 0.11); vec3 p = at.xyz + vec3(sin(own.w + t * 4.0) * 0.12 * own.x, t * own.y, cos(own.w * 1.7 + t * 3.0) * 0.12 * own.x);
        vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); float size = own.x * (0.3 + 0.9 * t);
        vAt = position.xy; vOwn = own.w; vMuch = at.w * smoothstep(0.0, 0.18, t) * smoothstep(1.0, 0.35, t);
        vWorld = p + right * position.x * size + vec3(0.0, position.y * size * 1.2, 0.0); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `${base()} in vec3 vWorld; in vec2 vAt; in float vMuch, vOwn;
      void main() {
        vec2 q = vAt * 1.4 + vOwn; float n = 0.5 + 0.6 * grad(q + vec2(0.0, -seconds * 0.3), ivec2(4096), 3) + 0.35 * grad(q * 2.3 + vec2(3.0, -seconds * 0.5), ivec2(4096), 5) + 0.2 * grad(q * 5.1, ivec2(4096), 7);
        float a = clamp(n, 0.0, 1.0) * smoothstep(1.0, 0.15, length(vAt)) * vMuch; vec3 from, mean; lit(vWorld, vec3(0.0, 1.0, 0.0), from, mean);
        result = vec4(squeezed(mean * a * 0.9), a);
      }`,
  }));
  m.frustumCulled = false;
  return m;
}

