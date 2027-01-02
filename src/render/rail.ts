import { AdditiveBlending, BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, ShaderMaterial, Sphere, Vector3, Vector4, type Frustum } from 'three';
import { CAR, carAt, DOORS, FLOOR, RAILS, trainAt, TRAINS } from '../content/rail.ts';
import { carShape } from './dress/rail.ts';
import { shapeMesh } from './dressing.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { mileUniforms } from './mile-light.ts';
import { Scatter, thing, type Heap } from './things.ts';

/** Every file of a car, in its own space: where along it, where across, and its turn. Its doors slide, so their leaves are on their own. */
const PIECES: readonly (readonly [file: string, x: number, z: number, turn: number])[][] = [0, 1].map((car) => {
  const cab = car === 0 ? -1 : 1, l = CAR.long;
  return [
    ...[-7.2, -2.6, 2.6, 7.2].flatMap((x, k) => [[1.35, 0], [-1.35, 180]].flatMap(([z, turn]) => [[k % 3 ? 'trainside1' : 'trainside2', x, z, turn], [k % 3 ? 'trainseat1' : 'trainseat2', x, z, turn]] as const)),
    ...DOORS.flatMap((x) => [['traindoor1', x, 1.35, 0], ['traindoor1', x, -1.35, 180]] as const),
    ...[0, 1, 2, 3, 4].map((k) => ['trainroof', -6.8 + k * 3.4, 0, ((k + car) % 2) * 180] as const),
    ['trainend', -cab * (l - 0.05), 0, -cab * 90], ['traincab', cab * (l - 0.05), 0, cab * 90], ['trainnose', cab * l, 0, cab * 90],
  ];
});
/** How far each half of a door goes into the wall. */
const SLIDES = 0.655;
/** Meters up to which the leaves of the doors are drawn. */
const LEAVES = 160;

const unit = new Vector3(0, 1, 0), m = new Matrix4(), ball = new Sphere();

/** The two halves of a shut door, cut out of its file: what lies between its posts. The note that this door stays shut is a piece of its own, since those at the platforms open. */
function leaves(): { shape: BufferGeometry; material: ShaderMaterial; half: number; note: boolean }[] {
  return thing('traindoor2').flatMap(({ shape, material }) => ([[-1, false], [1, false], [1, true]] as const).map(([half, note]) => {
    const at = shape.getAttribute('position'), from = shape.index!, keep: number[] = [];
    for (let i = 0; i < from.count; i += 3) {
      const t = [0, 1, 2].map((k) => from.getX(i + k));
      const [x, y, z] = [0, 1, 2].map((k) => t.reduce((n, v) => n + at.getComponent(v, k), 0) / 3);
      const says = t.every((v) => at.getX(v) > 0.17 && at.getX(v) < 0.53 && at.getY(v) > 1.74 && at.getY(v) < 1.86 && at.getZ(v) < -0.03);
      if (says === note && x * half > 0 && Math.abs(x) < 0.7 && y > 0.011 && y < 2.052 && z > -0.06 && z < 0.02) keep.push(...t);
    }
    const g = new BufferGeometry();
    for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
    g.setIndex(keep);
    return { shape: g, material, half, note };
  }));
}

/** The trains of the Loop Line: where they are follows from the city's time, as src/content/rail.ts has it. */
export class Rail {
  readonly group = new Group();
  private readonly scatter = new Scatter();
  private readonly cars: { train: number; car: number; pieces: Matrix4[]; heap: Heap; own: Mesh; turn: Matrix4 }[] = [];
  private readonly doors: InstancedMesh[] = [];
  private readonly halves: { half: number; note: boolean }[] = [];
  private readonly glare: ShaderMaterial;
  private readonly lamps = { at: Array.from({ length: 4 }, () => new Matrix4()), run: Array.from({ length: 4 }, () => new Vector4()) };

  constructor(paint: ShaderMaterial) {
    this.group.add(this.scatter.group);
    const shapes = [0, 1].map((car) => shapeMesh(carShape(car), paint).geometry);
    for (const train of TRAINS) for (const car of [0, 1]) {
      const pieces = PIECES[car].map(([, x, z, turn]) => new Matrix4().makeRotationAxis(unit, (turn * Math.PI) / 180).setPosition(x, 0, z));
      const own = new Mesh(shapes[car], paint);
      own.matrixAutoUpdate = false;
      own.frustumCulled = false;
      this.group.add(own);
      this.cars.push({ train, car, pieces, heap: this.scatter.add(PIECES[car].map(([file]) => ({ file, turn: new Matrix4() }))), own, turn: new Matrix4() });
    }
    for (const { shape, material, half, note } of leaves()) {
      const mesh = new InstancedMesh(shape, material, 4 * 2 * DOORS.length);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      if (material.transparent) mesh.renderOrder = 20;
      this.doors.push(mesh);
      this.halves.push({ half, note });
      this.group.add(mesh);
    }
    this.glare = glarePaint(this.lamps);
    const lights = new Mesh(glares(), this.glare);
    lights.frustumCulled = false;
    lights.renderOrder = 22;
    this.group.add(lights);
  }

  /** `time` is the city's own, as the rules have it, and the rest as for `Scatter`. */
  update(time: number, eye: Vector3, seen: Frustum | null, wet: number, least: number, most: number): void {
    let n = 0;
    this.cars.forEach((c, i) => {
      const { s, open, speed } = trainAt(c.train, time), at = carAt(s, c.car);
      // It sways a little, more the faster it goes.
      const sway = (speed / 11) * 0.006 * Math.sin(time * 2.1 + i * 1.7);
      c.turn.makeRotationAxis(unit, at.turn).multiply(m.makeRotationX(sway)).setPosition(at.x, FLOOR, at.z);
      c.heap.x = at.x;
      c.heap.z = at.z;
      c.heap.r = 11;
      c.heap.spots.forEach((spot, k) => {
        const mid = this.scatter.ballOf(spot.file);
        spot.turn.multiplyMatrices(c.turn, c.pieces[k]);
        spot.ball.center.copy(mid.center).applyMatrix4(spot.turn);
        spot.ball.radius = mid.radius;
      });
      c.own.matrix.copy(c.turn);
      c.own.matrixWorldNeedsUpdate = true;
      const away = Math.hypot(at.x - eye.x, FLOOR - eye.y, at.z - eye.z);
      c.own.visible = away < most && (!seen || seen.intersectsSphere(ball.set(new Vector3(at.x, FLOOR + 1, at.z), 9.5)) || away < 40);
      if (away < LEAVES) for (const [z, turn, moves] of [[1.35, 0, open], [-1.35, Math.PI, 0]]) for (const x of DOORS) {
        this.doors.forEach((mesh, d) => {
          const { half, note } = this.halves[d];
          if (note && !turn) m.makeScale(0, 0, 0);
          else m.makeRotationAxis(unit, turn).setPosition(x + (turn ? -1 : 1) * half * SLIDES * ease(moves), 0, z);
          mesh.setMatrixAt(n, m.premultiply(c.turn));
        });
        n++;
      }
      mileUniforms.railCars.value[i].set(at.x, at.z, Math.cos(at.turn), Math.sin(at.turn));
      this.lamps.at[i].copy(c.turn);
      // Which end it is, how fast, and how much of a spark there is under it: none while it stands, and more where it turns.
      const bend = Math.abs(Math.sin(at.turn * 2)), jump = Math.sin(time * 31.7 + i * 4) * Math.sin(time * 13.1 + i) * Math.sin(time * 5.3 + i * 2);
      this.lamps.run[i].set(c.car === 0 ? 1 : -1, speed, Math.max(0, jump - 0.55 + bend * 0.25) * Math.min(1, speed / 5), time);
    });
    for (const mesh of this.doors) {
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.scatter.update(eye, seen, wet, least, most);
  }
}
const ease = (k: number): number => k * k * (3 - 2 * k);

/** Four lamps on every car: two at its cab, white ahead and red behind, one over its doors, and a spark at its shoe. Six corners each. */
function glares(): BufferGeometry {
  const g = new BufferGeometry(), place: number[] = [], lamp: number[] = [];
  for (let car = 0; car < 4; car++) for (let k = 0; k < 4; k++) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
    place.push(x, y, 0);
    lamp.push(car, k);
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
  g.setAttribute('lamp', new BufferAttribute(new Float32Array(lamp), 2));
  return g;
}

const glarePaint = ({ at, run }: { at: Matrix4[]; run: Vector4[] }): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: { ...shared, cars: { value: at }, run: { value: run } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute vec2 lamp;
    uniform mat4 cars[4];
    uniform vec4 run[4];
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec3 vGlow;
    void main() {
      int car = int(lamp.x + 0.5), k = int(lamp.y + 0.5);
      // The first car has its cab at -x and white lamps, the last one at +x and red ones.
      float first = run[car].x;
      vec3 on = k < 2 ? vec3(-first * ${(CAR.long + 0.62).toFixed(2)}, 0.5, k == 0 ? -1.06 : 1.06) : k == 2 ? vec3(0.0, 2.19, 1.44) : vec3(sin(floor(run[car].w * 9.0)) > 0.0 ? 6.0 : -6.0, ${(RAILS - FLOOR + 0.16).toFixed(2)}, -1.4);
      vec3 mid = (cars[car] * vec4(on, 1.0)).xyz, look = cameraPosition - mid;
      float far = length(look);
      look /= far;
      vec3 way = mat3(cars[car]) * (k < 2 ? vec3(-first, -0.03, 0.0) : vec3(0.0, 0.0, 1.0));
      float facing = max(0.0, dot(way, look)), much = 0.0, wide = 0.3;
      vec3 color = vec3(1.0);
      if (k < 2) {
        color = first > 0.0 ? vec3(1.0, 0.93, 0.8) * 7.0 : vec3(1.0, 0.05, 0.03) * 5.0;
        much = first > 0.0 ? 0.3 * facing + 1.5 * pow(facing, 12.0) : 0.45 * facing;
        wide = first > 0.0 ? 0.4 + 0.6 * pow(facing, 12.0) : 0.3;
        much *= smoothstep(1.0, 9.0, far);
      } else if (k == 2) {
        // A lamp over the middle door blinks while the train stands.
        color = vec3(1.0, 0.45, 0.08) * 3.0;
        much = facing * step(run[car].y, 0.01) * step(0.5, fract(run[car].w * 1.4));
        wide = 0.16;
      } else {
        color = vec3(0.45, 0.7, 1.0) * 26.0;
        much = run[car].z;
        wide = 0.9;
      }
      float least = far * 0.0016, grown = max(1.0, least / wide);
      vGlow = color * much / pow(grown, 1.2);
      vOn = position.xy;
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vPlace = mid + look * 0.12 + (right * position.x + up * position.y) * wide * grown * (much > 0.0 ? 1.0 : 0.0);
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec3 vGlow;
    ${LIGHT_PARS}
    void main() {
      float r = length(vOn);
      gl_FragColor = vec4(vGlow * (1.5 * exp(-r * r * 26.0) + 0.28 * exp(-r * 5.0)) * smoothstep(1.0, 0.6, r) * exp(-distance(cameraPosition, vPlace) * thick), 1.0);
    }`,
});
