import { BoxGeometry, BufferAttribute, BufferGeometry, Color, Group, Mesh, ShaderMaterial, type Object3D } from 'three';
import type { Look } from '../content/looks.ts';
import type { Box, Skin } from '../content/shape.ts';
import type { Door } from '../sim/solid.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** Paint for things that move: lit by the sun and by the light in the air around them. */
export function movingMaterial(color: number, shine = 0.3): ShaderMaterial {
  return new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...shared, color: { value: new Color(color) }, shine: { value: shine } },
    vertexShader: /* glsl */ `
      varying vec3 vPlace, vNormal, vOwn;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.0);
        vPlace = p.xyz;
        vOwn = position;
        vNormal = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform float shine;
      varying vec3 vPlace, vNormal, vOwn;
      ${LIGHT_PARS}
      void main() {
        vec3 n = normalize(vNormal);
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        float sun = max(0.0, dot(n, sunWay));
        if (sun > 0.0) sun *= sunny(vPlace, n);
        vec3 c = color * (air(vPlace, n) + sunColor * sun + thoughts(vPlace, n));
        vec3 mirror = reflect(-look, n);
        float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
        c += shine * (0.05 + 0.6 * edgeOn) * air(vPlace, mirror) + shine * sunColor * sun * pow(max(0.0, dot(mirror, sunWay)), 60.0) * 0.6;
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}

/** Window panes: a thin skin of sky. */
export function glassMesh(boxes: readonly Box[]): Mesh {
  const position: number[] = [];
  const normal: number[] = [];
  for (const b of boxes) {
    if (b.skin !== 'glass' || b.hidden) continue;
    const [mx, mz] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
    const alongX = b.x1 - b.x0 > b.z1 - b.z0;
    const q = alongX
      ? [[b.x0, b.y0, mz], [b.x1, b.y0, mz], [b.x1, b.y1, mz], [b.x0, b.y1, mz]]
      : [[mx, b.y0, b.z0], [mx, b.y0, b.z1], [mx, b.y1, b.z1], [mx, b.y1, b.z0]];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      position.push(...q[k]);
      normal.push(...(alongX ? [0, 0, 1] : [1, 0, 0]));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  const mesh = new Mesh(g, new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...shared, tint: glassTint }, transparent: true, depthWrite: false, side: 2,
    vertexShader: /* glsl */ `
      varying vec3 vPlace, vNormal;
      void main() {
        vPlace = position;
        vNormal = normal;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 tint;
      varying vec3 vPlace, vNormal;
      ${LIGHT_PARS}
      void main() {
        vec3 look = normalize(cameraPosition - vPlace);
        vec3 n = faceforward(vNormal, -look, vNormal);
        // Old glass is never quite flat.
        n = normalize(n + 0.012 * vec3(sin(vPlace.y * 5.0 + vPlace.x * 2.0), sin(vPlace.x * 4.0 + vPlace.z * 4.0), sin(vPlace.y * 4.0)));
        vec3 mirror = reflect(-look, n);
        float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 4.0);
        // From inside, the pane mirrors the room and not the sky.
        vec3 sky = roofed(vPlace + n * 0.3) ? air(vPlace + n * 0.4, mirror) : mix(air(vPlace + n * 0.4, mirror), skyLight(mirror), step(0.0, mirror.y) * step(0.3, dot(air(vPlace + n * 0.8, n), vec3(0.4))));
        sky += sunColor * 3.0 * pow(max(0.0, dot(mirror, sunWay)), 1200.0) * sunny(vPlace, n);
        float k = 0.1 + 0.75 * edgeOn;
        gl_FragColor = vec4(mix(tint * air(vPlace, n), sky, 0.35 + 0.65 * k), 0.16 + 0.8 * k);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  return mesh;
}
export const glassTint = { value: new Color() };

/** Doors, each on its hinge. */
export class Doors {
  readonly group = new Group();
  private readonly hinges: Group[] = [];
  private readonly wood = movingMaterial(0xffffff);
  private readonly brass = movingMaterial(0xffffff, 0.9);

  constructor(doors: readonly Pick<Door, 'def'>[]) {
    for (const { def } of doors) {
      const hinge = new Group();
      const [w, d] = [def.x1 - def.x0, def.z1 - def.z0];
      const h = def.y1 - def.y0;
      hinge.position.set(def.x0 + (w < d ? w / 2 : 0), def.y0, def.z0 + (w < d ? 0 : d / 2));
      const leaf = new Mesh(new BoxGeometry(Math.max(w - 0.02, 0.05), h - 0.02, Math.max(d - 0.02, 0.05)), this.wood);
      leaf.position.set(w < d ? 0 : w / 2, h / 2, w < d ? d / 2 : 0);
      hinge.add(leaf);
      const long = Math.max(w, d);
      for (const side of [-1, 1]) {
        const knob = new Mesh(new BoxGeometry(w < d ? 0.05 : 0.04, 0.22, w < d ? 0.04 : 0.05), this.brass);
        knob.position.set(w < d ? side * 0.065 : long - 0.14, 1.02, w < d ? long - 0.14 : side * 0.065);
        hinge.add(knob);
      }
      this.group.add(hinge);
      this.hinges.push(hinge);
    }
  }

  paint(look: Look): void {
    (this.wood.uniforms.color.value as Color).setHex(look.skins.wood);
    (this.brass.uniforms.color.value as Color).setHex(look.skins.trim);
  }

  update(doors: readonly Door[]): void {
    this.hinges.forEach((h, i) => {
      // On the roof the plaza is still drawn, and its doors aren't anybody's.
      const swing = doors[i]?.swing ?? 0;
      h.rotation.y = swing * swing * (3 - 2 * swing) * 1.75;
    });
  }
}

/** Copies of meshes for the shadow map, where paint doesn't matter. */
export function everyMesh(o: Object3D, call: (m: Mesh) => void): void {
  o.traverse((c) => {
    if (c instanceof Mesh) call(c);
  });
}

export function skinColor(look: Look, skin: Skin): Color {
  return new Color(look.skins[skin]);
}
