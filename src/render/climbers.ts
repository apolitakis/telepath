import { AdditiveBlending, BufferAttribute, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, ShaderMaterial, Vector3, type Frustum } from 'three';
import { CLIMBER, climbers, climbs, type Climber } from '../content/climbers.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { Scatter, type Heap } from './things.ts';

/** Cradles and glass elevators on the walls of towers, where src/content/climbers.ts has them, and the light they throw on the wall. */
export class Climbers {
  readonly group = new Group();
  private readonly scatter = new Scatter();
  private readonly all: { c: Climber; heap: Heap; turn: Matrix4 }[];
  private readonly at: InstancedBufferAttribute;

  constructor() {
    this.all = climbers().map((c) => {
      const turn = new Matrix4().makeRotationY(c.turn).setPosition(c.x, c.y0, c.z);
      return { c, turn, heap: this.scatter.add([{ file: c.kind, turn }]) };
    });
    const g = new InstancedBufferGeometry(), place: number[] = [];
    // The pool on the wall, two lamps, and the glow around it from afar.
    for (let k = 0; k < 4; k++) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) place.push(x, y, k);
    g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
    this.at = new InstancedBufferAttribute(new Float32Array(this.all.length * 4), 4).setUsage(DynamicDrawUsage);
    g.setAttribute('at', this.at);
    g.setAttribute('kind', new InstancedBufferAttribute(new Float32Array(this.all.flatMap(({ c }) => [c.kind === 'cradle' ? 0 : 1, (c.seed % 97) / 97])), 2));
    this.all.forEach(({ c }, i) => this.at.setXYZW(i, c.x, c.y0, c.z, c.turn));
    g.instanceCount = this.all.length;
    const lights = new Mesh(g, shine(this.seconds));
    lights.frustumCulled = false;
    lights.renderOrder = 22;
    this.group.add(this.scatter.group, lights);
  }

  private readonly seconds = { value: 0 };

  /** `time` is the city's own, and the rest as for `Scatter`. */
  update(time: number, eye: Vector3, seen: Frustum | null, wet: number, least: number, most: number): void {
    this.seconds.value = time % 3600;
    this.all.forEach(({ c, heap, turn }, i) => {
      const y = climbs(c, time), sway = c.kind === 'cradle' ? Math.sin(time * 0.7 + c.seed) * 0.004 : 0;
      turn.makeRotationY(c.turn + sway).setPosition(c.x, y, c.z);
      const spot = heap.spots[0], mid = this.scatter.ballOf(c.kind);
      spot.ball.center.copy(mid.center).applyMatrix4(turn);
      this.at.setY(i, y);
    });
    this.at.needsUpdate = true;
    this.scatter.update(eye, seen, wet, least, most);
  }
}

const { cradle, glasslift } = CLIMBER;
const shine = (seconds: { value: number }): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: { ...shared, seconds }, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute vec4 at;
    attribute vec2 kind;
    uniform float seconds;
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec4 vGlow;
    void main() {
      int k = int(position.z + 0.5);
      float lift = kind.x, s = sin(at.w), c = cos(at.w);
      // From its own space, where the wall is toward +z.
      mat3 turn = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
      vec3 mid = at.xyz, look;
      vGlow = vec4(0.0);
      if (k == 0) {
        // A pool of light on the wall behind it. Its front faces the wall, so the material draws both sides.
        vec2 wide = lift > 0.5 ? vec2(3.6, 4.2) : vec2(4.6, 3.0);
        vec3 on = vec3(position.x * wide.x, position.y * wide.y + (lift > 0.5 ? 1.3 : 1.5), lift > 0.5 ? ${(glasslift.back + 0.36).toFixed(2)} : ${(cradle.back + 0.24).toFixed(2)});
        vPlace = mid + turn * on;
        vGlow = vec4((lift > 0.5 ? vec3(1.0, 0.66, 0.36) * 0.12 : vec3(1.0, 0.80, 0.52) * 0.16), 0.0);
      } else {
        float side = k == 1 ? -1.0 : 1.0;
        vec3 on = k == 3 ? vec3(0.0, lift > 0.5 ? 1.5 : 1.1, 0.0) : lift > 0.5 ? vec3(0.0, k == 1 ? -0.2 : 2.5, -0.9) : vec3(side * 3.05, 1.15, ${(-cradle.front).toFixed(2)});
        mid += turn * on;
        look = cameraPosition - mid;
        float far = length(look);
        look /= far;
        float blinks = smoothstep(0.80, 0.9, sin(seconds * 2.6 + kind.y * 40.0 + side * 0.4));
        vec3 color = k == 3 ? (lift > 0.5 ? vec3(1.0, 0.68, 0.38) * 0.55 * smoothstep(25.0, 90.0, far) : vec3(1.0, 0.8, 0.5) * 0.25 * smoothstep(40.0, 120.0, far))
          : lift > 0.5 ? vec3(1.0, 0.62, 0.30) * 0.6 * smoothstep(12.0, 45.0, far) : vec3(1.0, 0.10, 0.03) * 4.5 * blinks;
        float wide = k == 3 ? 2.6 : lift > 0.5 ? 1.5 : 0.3, grown = max(1.0, far * 0.0022 / wide);
        vGlow = vec4(color / pow(grown, 1.2), 1.0);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vPlace = mid + look * 0.3 + (right * position.x + up * position.y) * wide * grown;
      }
      vOn = position.xy;
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec4 vGlow;
    ${LIGHT_PARS}
    void main() {
      float r = length(vOn), pool = pow(max(0.0, 1.0 - r), 1.7), lamp = (1.5 * exp(-r * r * 26.0) + 0.28 * exp(-r * 5.0)) * smoothstep(1.0, 0.6, r);
      gl_FragColor = vec4(vGlow.rgb * mix(pool, lamp, vGlow.a) * exp(-distance(cameraPosition, vPlace) * thick), 1.0);
    }`,
});
