import { CanvasTexture, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh, ShaderMaterial, SRGBColorSpace, Vector2, Vector4 } from 'three';
import { SIGNALS } from '../content/district.ts';
import { mile } from '../content/mile/index.ts';
import { lightAt, walkAt, WALK, type Light } from '../content/streets.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/**
 * What the traffic lights show. The masts are props with painted lamps, and over each lamp lies one that can go on and off: three for cars, and two
 * people with bars at their sides that run out with the time. Sizes are those in art/props/signal.py.
 */

const EYE = { x: 3.62, apart: 0.365, y: 5.685, z: 0.193, r: 0.152 } as const;
const MEN = { y: [2.72, 2.38], z: 0.2685, r: 0.146 } as const;
const COLORS = [[0.08, 1, 0.55], [1, 0.55, 0.06], [1, 0.07, 0.03]] as const;

/** Somebody who stands, and somebody who walks, side by side in one picture. */
function men(): CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [512, 256];
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, 512, 256);
  c.fillStyle = c.strokeStyle = '#fff';
  c.lineCap = 'round';
  const limb = (x: number, list: readonly (readonly [number, number, number, number])[], wide: number): void => {
    c.lineWidth = wide;
    for (const [a, b, d, e] of list) {
      c.beginPath();
      c.moveTo(x + a, b);
      c.lineTo(x + d, e);
      c.stroke();
    }
  };
  for (const x of [0, 256]) {
    c.beginPath();
    c.arc(x + 128, 48, 21, 0, Math.PI * 2);
    c.fill();
  }
  c.fillRect(97, 77, 62, 82);
  limb(0, [[96, 88, 96, 150], [160, 88, 160, 150]], 17);
  limb(0, [[111, 150, 111, 228], [145, 150, 145, 228]], 22);
  c.beginPath();
  for (const [x, y] of [[362, 78], [406, 78], [414, 148], [392, 156], [360, 146]] as const) c.lineTo(x, y);
  c.fill();
  limb(256, [[112, 86, 68, 134], [146, 86, 190, 128]], 17);
  limb(256, [[120, 144, 78, 228], [140, 146, 184, 226]], 21);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  return t;
}

const LEVEL: Record<Light, number> = { green: 0, amber: 1, red: 2 };

export class Lights {
  readonly object: Mesh;
  /** Which eye is on for those who go north and south, and for the others. What people see: whether they may go, whether it's dark for a blink, and how much is left. */
  private readonly eyes = new Vector2();
  private readonly walk = new Vector4();

  constructor() {
    const all = [...SIGNALS.map(([x, z, turn]) => [x, 0, z, turn] as const), ...mile().props.filter((p) => p.file === 'signal').map(({ at: [x, y, z], turn = 0 }) => [x, y, z, turn] as const)];
    const g = new InstancedBufferGeometry(), place: number[] = [], index: number[] = [];
    for (let i = 0; i < 5; i++) {
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) place.push(x, y, i);
      index.push(...[0, 1, 2, 0, 2, 3].map((n) => i * 4 + n));
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
    g.setIndex(index);
    g.setAttribute('at', new InstancedBufferAttribute(new Float32Array(all.flatMap(([x, y, z, turn]) => [x, y, z, (turn * Math.PI) / 180])), 4));
    g.instanceCount = all.length;
    this.object = new Mesh(g, this.paint());
    this.object.frustumCulled = false;
  }

  /** `time` is the streets' own clock. */
  update(time: number): void {
    this.eyes.set(LEVEL[lightAt('ns', time)], LEVEL[lightAt('ew', time)]);
    const { go, blinks, left } = walkAt(time);
    const whole = go ? WALK.to - WALK.from : 30;
    this.walk.set(go || blinks ? 1 : 0, blinks && (time * 2) % 1 > 0.5 ? 0 : 1, Math.min(1, left / whole), 0);
  }

  private paint(): ShaderMaterial {
    return new ShaderMaterial({
      uniformsGroups: [sharedBlock], uniforms: { ...shared, eyes: { value: this.eyes }, walk: { value: this.walk }, men: { value: men() } },
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: /* glsl */ `
        attribute vec4 at;
        uniform vec2 eyes;
        varying vec2 vOn;
        varying vec3 vPlace, vNormal;
        flat varying int vWhat;
        flat varying float vLit;
        void main() {
          int i = int(position.z + 0.5);
          vWhat = i;
          vOn = position.xy;
          float s = sin(at.w), c = cos(at.w);
          vec3 mid = i < 3 ? vec3(${EYE.x} + (float(i) - 1.0) * ${EYE.apart}, ${EYE.y}, ${EYE.z}) : vec3(0.0, i == 3 ? ${MEN.y[0]} : ${MEN.y[1]}, ${MEN.z});
          float on = abs(c) > 0.5 ? eyes.x : eyes.y;
          vLit = i < 3 && abs(on - float(i)) < 0.5 ? 1.0 : 0.0;
          float r = i < 3 ? ${EYE.r} : ${MEN.r};
          vec3 world = at.xyz + vec3(mid.x * c + mid.z * s, mid.y, -mid.x * s + mid.z * c);
          // A light that's on is never smaller than a pixel.
          if (vLit > 0.5) r = max(r, distance(cameraPosition, world) * 0.0011);
          vPlace = world + vec3(position.x * r * c, position.y * r, -position.x * r * s);
          vNormal = vec3(s, 0.0, c);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec4 walk;
        uniform sampler2D men;
        varying vec2 vOn;
        varying vec3 vPlace, vNormal;
        flat varying int vWhat;
        flat varying float vLit;
        ${LIGHT_PARS}
        /** Small lamps in rows, like a honeycomb. They run together from afar. */
        float lamps(vec2 p) {
          float fine = length(fwidth(p));
          p.x += 0.5 * mod(floor(p.y + 0.5), 2.0);
          return mix(0.16 + 0.84 * smoothstep(0.46, 0.24, length(p - floor(p + 0.5))), 0.5, smoothstep(0.3, 0.9, fine));
        }
        void main() {
          float far = distance(cameraPosition, vPlace);
          vec3 c;
          if (vWhat < 3) {
            if (length(vOn) > 1.0) discard;
            vec3 color = vWhat == 0 ? vec3(${COLORS[0].map((v) => v.toFixed(2)).join(', ')}) : vWhat == 1 ? vec3(${COLORS[1].map((v) => v.toFixed(2)).join(', ')}) : vec3(${COLORS[2].map((v) => v.toFixed(2)).join(', ')});
            float dots = lamps(vOn * vec2(12.0, 14.0));
            c = color * (0.006 + 0.02 * dots) + color * dots * vLit * 9.0 * max(0.25, dot(vNormal, normalize(cameraPosition - vPlace)));
          } else {
            bool goes = vWhat == 4;
            float on = goes ? walk.x * walk.y : 1.0 - walk.x;
            vec3 color = goes ? vec3(0.06, 1.0, 0.5) : vec3(1.0, 0.1, 0.03);
            vec2 uv = vOn * 0.5 + 0.5;
            float man = texture(men, vec2((uv.x + (goes ? 1.0 : 0.0)) * 0.5, uv.y)).r;
            // Two columns of bars say how long it lasts.
            float side = abs(vOn.x), row = (vOn.y * 0.5 + 0.5) * 9.0;
            float bar = step(0.78, side) * step(side, 0.93) * step(0.25, fract(row)) * step(floor(row) + 0.5, walk.z * 9.0);
            float fine = lamps(vOn * 17.0);
            c = color * 0.004 + color * max(man, bar) * fine * (0.03 + on * 6.0);
          }
          gl_FragColor = vec4(hazed(c, far), 1.0);
        }`,
    });
  }
}
