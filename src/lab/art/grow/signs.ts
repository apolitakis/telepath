import { Color, Mesh, PlaneGeometry, Vector3, WebGLRenderTarget, type Scene, type WebGLRenderer } from 'three';
import { CORNER } from '../../corner.ts';
import { panel } from './glass.ts';
import { dice, type Kit } from './kit.ts';
import type { Lamp } from './light.ts';
import { board, glyph, neon } from './script.ts';
import { Press } from './surfaces.ts';

const rad = Math.PI / 180;
export function lamp(at: [number, number, number], yaw: number, wide: number, high: number, color: number, much: number, both = false): Lamp {
  const c = new Color(color).multiplyScalar(much * 2.3);
  return { at: new Vector3(...at), right: new Vector3(Math.cos(yaw * rad), 0, -Math.sin(yaw * rad)).multiplyScalar(wide / 2), up: new Vector3(0, high / 2, 0), color: c, both };
}

const FACE = /* glsl */ `out vec4 o; uniform float seconds;
  float ball(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
  float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * h * k / 6.0; }
  float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
  float blink; float speak;
  float head(vec3 p) {
    vec3 q = vec3(abs(p.x), p.yz);
    float d = ball(p - vec3(0.0, 0.18, -0.15), vec3(0.72, 0.86, 0.86));
    d = melt(d, ball(p - vec3(0.0, -0.42, 0.12), vec3(0.46, 0.52, 0.5)), 0.42);
    d = melt(d, ball(q - vec3(0.38, -0.12, 0.38), vec3(0.2, 0.17, 0.18)), 0.3);
    d = melt(d, rod(q, vec3(0.13, 0.22, 0.66), vec3(0.46, 0.23, 0.46), 0.05), 0.14);
    d = melt(d, rod(p, vec3(0.0, 0.16, 0.68), vec3(0.0, -0.16, 0.86), 0.055), 0.13);
    d = melt(d, ball(q - vec3(0.075, -0.19, 0.76), vec3(0.06, 0.05, 0.07)), 0.07);
    d = -melt(-d, ball(q - vec3(0.27, 0.08, 0.72), vec3(0.17, 0.10, 0.16)), 0.16);
    d = melt(d, ball(p - vec3(0.0, -0.40, 0.62), vec3(0.19, 0.13, 0.12)), 0.14);
    d = melt(d, rod(q, vec3(0.0, -0.355, 0.745), vec3(0.15, -0.395, 0.64), 0.03), 0.045);
    d = melt(d, rod(q, vec3(0.0, -0.455 - speak, 0.74), vec3(0.13, -0.42 - speak * 0.5, 0.645), 0.038), 0.04);
    d = -melt(-d, rod(q, vec3(0.0, -0.405 - speak * 0.5, 0.79), vec3(0.15, -0.408 - speak * 0.2, 0.67), 0.006 + speak * 0.4), 0.02);
    d = melt(d, ball(p - vec3(0.0, -0.68, 0.52), vec3(0.16, 0.13, 0.14)), 0.16);
    d = melt(d, rod(p, vec3(0.0, -0.6, -0.15), vec3(0.0, -1.7, -0.25), 0.36), 0.2);
    // Lids over the eyes.
    float lid = ball(q - vec3(0.27, 0.075, 0.545), vec3(0.128));
    float open_ = abs(q.y - 0.075 + 0.25 * (q.x - 0.27) * (q.x - 0.27)) - 0.05 * blink * sqrt(max(0.0, 1.0 - pow((q.x - 0.27) / 0.12, 2.0)));
    d = melt(d, max(lid, -open_), 0.02);
    return d;
  }
  float n(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 at = (u - 0.5) * vec2(12.0 / 7.0, 1.0) * 2.0;
    float t = seconds; vec3 c = vec3(0.0);
    blink = smoothstep(0.0, 0.10, abs(fract(t / 4.3) - 0.5) * 4.3 - 0.04); speak = 0.035 * max(0.0, sin(t * 5.0) * sin(t * 1.3));
    float turn = 0.42 + 0.16 * sin(t * 0.31), nod = 0.05 * sin(t * 0.47) - 0.04;
    // Slices of the picture slip now and then, as on a tired screen.
    float slip = step(0.985, n(vec2(floor(u.y * 24.0), floor(t * 7.0)))) * 0.08; at.x += slip;
    vec3 ro = vec3(-0.12, -0.02, 4.4), rd = normalize(vec3(at.x - 0.42, at.y - 0.02, -3.6));
    float a = 0.0; bool hit = false; vec3 p;
    for (int i = 0; i < 70; i++) {
      p = ro + rd * a; p.yz = mat2(cos(nod), sin(nod), -sin(nod), cos(nod)) * p.yz; p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz;
      float d = min(head(p), length(vec3(abs(p.x), p.yz) - vec3(0.27, 0.075, 0.545)) - 0.112);
      if (d < 0.002) { hit = true; break; } a += d * 0.85; if (a > 8.0) break;
    }
    if (hit) {
      vec2 e = vec2(0.004, 0.0);
      vec3 nn = normalize(vec3(head(p + e.xyy) - head(p - e.xyy), head(p + e.yxy) - head(p - e.yxy), head(p + e.yyx) - head(p - e.yyx)));
      vec3 q = vec3(abs(p.x), p.yz); bool eye = length(q - vec3(0.27, 0.075, 0.545)) < 0.1135;
      if (eye) nn = normalize(q - vec3(0.27, 0.075, 0.545)) * vec3(sign(p.x), 1.0, 1.0);
      vec3 l = normalize(vec3(-0.75, 0.5, 0.45)), back = normalize(vec3(0.95, 0.1, -0.25));
      float dif = max(dot(nn, l), 0.0), rim = pow(max(dot(nn, back), 0.0), 1.6);
      float shut = clamp(head(p + nn * 0.09) / 0.09, 0.0, 1.0) * 0.6 + clamp(head(p + nn * 0.22) / 0.22, 0.0, 1.0) * 0.4;
      vec3 tone = vec3(0.95, 0.60, 0.50); float lips = smoothstep(0.075, 0.035, length((q.xy - vec2(0.0, -0.405)) * vec2(0.42, 1.0))) * step(0.5, p.z);
      tone = mix(tone, vec3(0.85, 0.10, 0.22), lips);
      float shade_ = smoothstep(0.10, 0.02, abs(q.y - 0.155 - 0.10 * (q.x - 0.2))) * smoothstep(0.07, 0.15, q.x) * smoothstep(0.48, 0.38, q.x) * step(0.3, p.z);
      tone *= 1.0 - 0.35 * shade_;
      float brow = smoothstep(0.028, 0.014, abs(q.y - 0.27 - 0.12 * (q.x - 0.15) + 0.5 * max(0.0, q.x - 0.36))) * smoothstep(0.1, 0.14, q.x) * smoothstep(0.5, 0.42, q.x) * step(0.2, p.z); tone *= 1.0 - 0.85 * brow;
      if (eye) { float iris = length(nn.xy * vec2(sign(p.x), 1.0) - vec2(sign(p.x) * 0.02 + 0.1, 0.02)); tone = mix(vec3(0.05, 0.02, 0.06), mix(vec3(0.25, 0.55, 0.9), vec3(0.9), smoothstep(0.42, 0.46, iris)), smoothstep(0.17, 0.2, iris)); }
      c = tone * (vec3(1.0, 0.72, 0.95) * dif * 0.95 * shut + vec3(0.12, 0.08, 0.34) * shut) + vec3(0.15, 0.45, 1.0) * rim * 1.1 * shut;
      float hl = pow(max(dot(reflect(rd, nn), l), 0.0), eye ? 60.0 : 18.0); c += hl * (eye ? 1.4 : 0.22 + lips * 0.6);
      // Hair, cut straight.
      float hair = step(0.44 - 0.12 * q.x * q.x, p.y - 0.32 * smoothstep(0.35, 0.62, q.x) * -1.6) * step(-0.2, -p.z + 0.86);
      hair = max(hair, step(p.z, 0.14)); c = mix(c, vec3(0.10, 0.03, 0.22) * (0.4 + 2.2 * pow(abs(dot(nn, normalize(vec3(0.2, 0.9, 0.4)))), 14.0)) + vec3(0.2, 0.4, 0.9) * rim * 0.5, hair);
    } else {
      vec2 g = at * 3.0; float k = n(vec2(g.x * 2.0, floor(t * 0.5))); float rise = fract(u.y * 0.6 - t * 0.05 + k);
      c = mix(vec3(0.10, 0.02, 0.24), vec3(0.42, 0.10, 0.62), u.y) * (0.5 + 0.5 * smoothstep(0.8, 1.0, rise));
    }
    // Lines of the city's script run along the foot.
    if (u.y < 0.12) { float x = u.x * 26.0 + t * 1.4; float m = step(0.35, n(vec2(x * 4.0, u.y * 70.0))) * step(0.18, fract(x)) * step(0.02, u.y) * step(u.y, 0.10); c = mix(vec3(0.02, 0.01, 0.05), vec3(1.0, 0.85, 0.95), m); }
    o = vec4(c * c * 1.6, 1.0);
  }`;

export interface Signs {
  lamps: Lamp[];
  update(seconds: number): void;
}

export function signs(kit: Kit, scene: Scene, renderer: WebGLRenderer): Signs {
  const lamps: Lamp[] = [];
  const press = new Press(renderer);
  kit.pen.dirt = 0.6;
  const [noodle, pharmacy, hotel, screen, rail, parking] = CORNER.signs;
  const plate = (map: Parameters<typeof panel>[0], glow: number, w: number, h: number, at: [number, number, number], yaw: number, dots?: [number, number]): void => {
    const m = new Mesh(new PlaneGeometry(w, h), panel(map, glow, dots));
    m.position.set(...at);
    m.rotation.y = yaw * rad;
    scene.add(m);
  };

  // The noodle bar: red tubes on a black steel case, a warm line around it.
  {
    const [w, h] = noodle.size;
    kit.put(...noodle.at, noodle.yaw, () => {
      kit.use('worn', 0x1a1718).box(-w / 2, -h / 2, -0.16, w / 2, h / 2, 0, 0.02);
      for (let i = 0; i < 5; i++) neon(kit, glyph(11 + i), -w / 2 + 0.35 + i * 1.02, -0.42, 0.84, 0.085, 0xff1f3a, 15, 0.0125);
      const x = w / 2 - 0.98;
      kit.use('polymer', 0xff9a3c, { glow: 11 });
      // A bowl with steam.
      kit.tube([[x - 0.42, 0.02, 0.085], [x - 0.34, -0.28, 0.085], [x - 0.14, -0.42, 0.085], [x + 0.2, -0.42, 0.085], [x + 0.4, -0.28, 0.085], [x + 0.48, 0.02, 0.085], [x - 0.42, 0.02, 0.085]], 0.0125, 7, 0.08);
      kit.use('polymer', 0xf2f6ff, { glow: 8 });
      for (let k = 0; k < 3; k++) kit.tube([[x - 0.2 + k * 0.22, 0.12, 0.085], [x - 0.26 + k * 0.22, 0.22, 0.085], [x - 0.14 + k * 0.22, 0.34, 0.085], [x - 0.2 + k * 0.22, 0.46, 0.085]], 0.011, 7, 0.06);
      kit.use('polymer', 0xff7a2a, { glow: 9 }).tube([[-w / 2 + 0.06, -h / 2 + 0.06, 0.05], [w / 2 - 0.06, -h / 2 + 0.06, 0.05], [w / 2 - 0.06, h / 2 - 0.06, 0.05], [-w / 2 + 0.06, h / 2 - 0.06, 0.05], [-w / 2 + 0.06, -h / 2 + 0.06, 0.05]], 0.01, 7, 0.05);
      kit.use('rust');
      for (const a of [-2.8, -0.9, 0.9, 2.8]) kit.tube([[a, h / 2 - 0.1, -0.1], [a, h / 2 + 0.45, -0.8]], 0.022, 7).box(a - 0.025, -h / 2, -0.8, a + 0.025, -h / 2 + 0.05, -0.1, 0.004);
      kit.use('worn', 0x4a4c4c).box(-0.3, h / 2, -0.3, 0.1, h / 2 + 0.2, -0.05, 0.01);
    });
    lamps.push(lamp([noodle.at[0] + 0.12, noodle.at[1], noodle.at[2]], 90, w, h, 0xff3b30, 2.1));
  }
  // The pharmacy: an upright light box, seen from both ways along the street.
  {
    const [w, h] = pharmacy.size;
    const [x, y, z] = pharmacy.at;
    kit.use('zinc').box(x - w / 2 - 0.03, y - h / 2 - 0.03, z - 0.17, x + w / 2 + 0.03, y + h / 2 + 0.03, z + 0.17, 0.02);
    kit.use('rust');
    for (const k of [-0.42, 0, 0.42]) kit.box(-9, y + h * k - 0.03, z - 0.03, x - w / 2, y + h * k + 0.03, z + 0.03, 0.004).tube([[-9, y + h * k + 0.6, z], [x - w / 2, y + h * k, z]], 0.012, 6);
    const map = board(512, 2560, (c, write) => {
      c.fillStyle = '#eefbff';
      c.fillRect(0, 0, 512, 2560);
      c.fillStyle = '#0a9ab4';
      c.fillRect(0, 0, 512, 470);
      c.fillStyle = '#ffffff';
      c.fillRect(196, 95, 120, 280);
      c.fillRect(116, 175, 280, 120);
      c.strokeStyle = '#0b7f98';
      for (let i = 0; i < 4; i++) write(40 + i, 86, 540 + i * 390, 340, 0.13);
      c.fillStyle = '#d43a3a';
      c.fillRect(0, 2130, 512, 430);
      c.strokeStyle = '#ffffff';
      for (let i = 0; i < 2; i++) write(60 + i, 62 + i * 206, 2240, 180, 0.12);
      // Tubes behind the sheet, one of them dying.
      for (let i = 0; i < 7; i++) {
        const g = c.createLinearGradient(0, i * 366, 0, i * 366 + 366);
        const dark = i === 4 ? 0.62 : 0.2;
        g.addColorStop(0, `rgba(0,20,40,${dark})`);
        g.addColorStop(0.5, `rgba(0,20,40,${i === 4 ? 0.45 : 0})`);
        g.addColorStop(1, `rgba(0,20,40,${dark})`);
        c.fillStyle = g;
        c.fillRect(0, i * 366, 512, 366);
      }
    });
    plate(map, 3.4, w - 0.08, h - 0.08, [x, y, z + 0.175], 0);
    plate(map, 3.4, w - 0.08, h - 0.08, [x, y, z - 0.175], 180);
    lamps.push(lamp([x, y, z + 0.2], 0, w, h, 0x8fe6f5, 1.7), lamp([x, y, z - 0.2], 180, w, h, 0x8fe6f5, 1.7));
  }
  // The hotel: amber tubes, letters one under the other, an arrow that beckons.
  {
    const [w, h] = hotel.size;
    const [x, y, z] = hotel.at;
    kit.use('worn', 0x231d1a).box(x - w / 2, y - h / 2, z - 0.14, x + w / 2, y + h / 2, z + 0.14, 0.02);
    kit.use('rust');
    for (const k of [-0.4, 0, 0.4]) kit.box(-9, y + h * k - 0.04, z - 0.04, x - w / 2, y + h * k + 0.04, z + 0.04, 0.004).tube([[-9, y + h * k + 0.9, z], [x - w / 2, y + h * k, z]], 0.014, 6);
    for (const [turn, s] of [[0, 1], [180, -1]] as const) kit.put(x, y, z + s * 0.14, turn, () => {
      for (let i = 0; i < 5; i++) neon(kit, glyph(80 + i), -0.52, 2.95 - i * 1.32, 1.04, 0.09, 0xffa01c, 14, 0.015);
      kit.use('polymer', 0xff4f8a, { glow: 10 });
      kit.tube([[-0.7, -4.4, 0.06], [0.7, -4.4, 0.06], [0.7, 4.4, 0.06], [-0.7, 4.4, 0.06], [-0.7, -4.4, 0.06]], 0.013, 7, 0.12);
      kit.use('polymer', 0xff4f8a, { glow: 13 }).tube([[0.45, -3.2, 0.09], [0.45, -3.75, 0.09], [-0.4, -3.75, 0.09]], 0.014, 7, 0.1).tube([[-0.2, -3.55, 0.09], [-0.42, -3.75, 0.09], [-0.2, -3.95, 0.09]], 0.014, 7);
    });
    lamps.push(lamp([x, y, z + 0.2], 0, w, h, 0xff8a2a, 1.5), lamp([x, y, z - 0.2], 180, w, h, 0xff8a2a, 1.5));
  }
  // The rail line: a row of amber-green lamps that spells.
  {
    const [w, h] = rail.size;
    const [x, y, z] = rail.at;
    kit.use('worn', 0x14171a).box(x - w / 2 - 0.1, y - h / 2 - 0.1, z - 0.3, x + w / 2 + 0.1, y + h / 2 + 0.1, z - 0.02, 0.02);
    kit.use('zinc');
    for (const k of [-4, 0, 4]) kit.tube([[x + k, y + 0.4, z - 0.2], [x + k, y + 1.4, z - 0.2]], 0.04, 7);
    const map = board(288, 32, (c, write) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, 288, 32);
      c.strokeStyle = c.fillStyle = '#36ff94';
      for (let i = 0; i < 8; i++) write(120 + i, 6 + i * 25, 6, 20, 0.12);
      c.strokeStyle = c.fillStyle = '#ffc23a';
      for (let i = 0; i < 3; i++) write(140 + i, 214 + i * 24, 6, 20, 0.12);
    }, true);
    plate(map, 5, w, h, [x, y, z], 0, [288, 32]);
    lamps.push(lamp([x, y, z + 0.1], 0, w, h, 0x5dff9a, 0.9));
  }
  // The parking hall.
  {
    const [w, h] = parking.size;
    const [x, y, z] = parking.at;
    kit.put(x, y, z, parking.yaw, () => kit.use('worn', 0x20201e).box(-w / 2 - 0.03, -h / 2 - 0.03, -0.24, w / 2 + 0.03, h / 2 + 0.03, -0.01, 0.015));
    plate(board(768, 256, (c, write) => {
      c.fillStyle = '#ffd21e';
      c.fillRect(0, 0, 768, 256);
      c.strokeStyle = c.fillStyle = '#17150c';
      for (let i = 0; i < 2; i++) write(160 + i, 260 + i * 178, 48, 160, 0.13);
      c.beginPath();
      c.moveTo(610, 128); c.lineTo(690, 60); c.lineTo(690, 196); c.fill();
      c.fillRect(40, 30, 180, 196);
      c.strokeStyle = '#ffd21e';
      write(170, 62, 60, 136, 0.15);
    }), 2.6, w, h, [x, y, z], parking.yaw);
    lamps.push(lamp([x - 0.05, y, z], parking.yaw, w, h, 0xffc83a, 1.5));
  }
  // The face, on a screen of real lamps.
  const picture = new WebGLRenderTarget(384, 224, { depthBuffer: false, type: 1016, generateMipmaps: true, minFilter: 1008 });
  const show = Press.shader(FACE, { seconds: { value: 0 } });
  {
    const [w, h] = screen.size;
    const [x, y, z] = screen.at;
    kit.use('worn', 0x17191c).box(x + 0.02, y - h / 2 - 0.22, z - w / 2 - 0.22, x + 0.42, y + h / 2 + 0.22, z + w / 2 + 0.22, 0.03);
    kit.use('zinc');
    for (let k = -5; k <= 5; k += 2.5) kit.box(x + 0.1, y + h / 2 + 0.2, z + k - 0.05, x + 0.3, y + h / 2 + 0.9, z + k + 0.05, 0.01).box(x - 0.55, y + h / 2 + 0.5, z + k - 0.02, x + 0.2, y + h / 2 + 0.54, z + k + 0.02, 0.004);
    const m = new Mesh(new PlaneGeometry(w, h), panel(picture.texture, 2.6, [384, 224]));
    m.position.set(x, y, z);
    m.rotation.y = screen.yaw * rad;
    scene.add(m);
    lamps.push(lamp([x - 0.1, y, z], screen.yaw, w, h, 0xa07cff, 0.75));
  }
  // Smaller boards, farther down on both sides. Their light is guessed into the rooms' glow.
  const rnd = dice(404);
  const more: [number, number, number, number, number, string, string][] = [
    [-7.9, 6.6, -26.5, 1.2, 3.2, '#d8322a', '#fff3d8'], [-7.7, 12, -29.2, 1.3, 4.4, '#f4f1e6', '#1c4f9a'], [-7.9, 7.4, -52, 1.6, 5, '#ffcf2e', '#a01818'], [-7.6, 14, -56, 1.8, 6, '#13233f', '#6fd3ff'],
    [7.9, 7.5, -50, 1.5, 4, '#f7f7f2', '#c3262e'], [7.7, 13, -55, 1.7, 6, '#123c2b', '#c6ffd4'], [-7.8, 9, -68, 1.8, 7, '#fff', '#e0457b'], [7.6, 9, -70, 1.6, 6, '#ff7d26', '#fff'], [-7.4, 20, -74, 2, 9, '#2a1030', '#ff8ad0'], [7.5, 19, -80, 2, 8, '#e9f6ff', '#2456b8'],
  ];
  more.forEach(([x, y, z, w, h, back, front], i) => {
    kit.use('worn', 0x2a2a2a).box(x - w / 2 - 0.03, y - h / 2 - 0.03, z - 0.12, x + w / 2 + 0.03, y + h / 2 + 0.03, z + 0.12, 0.01);
    for (const k of [-0.35, 0.35]) kit.use('rust').box(x < 0 ? -9.2 : x + w / 2, y + h * k - 0.03, z - 0.03, x < 0 ? x - w / 2 : 9.6, y + h * k + 0.03, z + 0.03, 0.004);
    const many = Math.max(2, Math.round(h / w));
    plate(board(256, Math.round((256 * h) / w), (c, write) => {
      c.fillStyle = back;
      c.fillRect(0, 0, 256, 4096);
      c.strokeStyle = front;
      const step = (256 * h) / w / many;
      for (let k = 0; k < many; k++) write(200 + i * 9 + k, 38, k * step + (step - 180) / 2, 180, 0.12);
      if (i % 3 === 0) c.strokeRect(12, 12, 232, (256 * h) / w - 24);
    }), 1.5 + rnd() * 1.6, w, h, [x, y, z + 0.125], 0);
    if (z > -40) lamps.push(lamp([x, y, z + 0.2], 0, w, h, Number(`0x${back.slice(1)}`), 1.1));
  });
  return {
    lamps,
    update: (seconds) => {
      show.uniforms.seconds.value = seconds;
      press.run(show, picture);
    },
  };
}
