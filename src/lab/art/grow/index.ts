import { BackSide, BoxGeometry, Color, CubeCamera, GLSL3, HalfFloatType, LinearMipmapLinearFilter, Mesh, ShaderMaterial, SphereGeometry, Vector3, Vector4, WebGLCubeRenderTarget, type BufferGeometry, type Material } from 'three';
import type { Art, Stage } from '../../art.ts';
import { CORNER } from '../../corner.ts';
import { bar, shopfronts } from './bar.ts';
import { Finish } from './finish.ts';
import { clearGlass, windowGlass, Windows } from './glass.ts';
import { housing } from './housing.ts';
import { Kit } from './kit.ts';
import { growLight, SKY, type Lamp, type Solid } from './light.ts';
import { Mirror } from './mirror.ts';
import { NOISE } from './noise.ts';
import { breathe, guard, passerby, stand } from './people.ts';
import { lamp, signs } from './signs.ts';
import { shared, skin } from './skin.ts';
import { furniture, road, walks } from './street.ts';
import { growSurfaces } from './surfaces.ts';
import { lobby, tower } from './tower.ts';
import { skyline } from './towers.ts';

const wait = (): Promise<void> => new Promise((done) => setTimeout(done));

function sky(): Mesh {
  const m = new Mesh(new SphereGeometry(1200, 48, 24), new ShaderMaterial({
    glslVersion: GLSL3, side: BackSide, depthWrite: false, uniforms: shared,
    vertexShader: 'out vec3 way; void main() { way = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `in vec3 way; out vec4 result; uniform float seconds; ${NOISE} ${SKY}
      void main() {
        vec3 d = normalize(way); vec3 c = skyGlow(d);
        // Torn cloud at 420 m drags its lit belly over the roofs.
        vec2 at = d.xz / max(d.y, 0.05) * 0.42 + vec2(seconds * 0.004, 0.0);
        float a = fbm(at * 0.11 + 0.5, ivec2(6), 6, 0.55, 3), b = fbm(at * 0.11 + 0.5 + a * 0.05, ivec2(17), 5, 0.6, 9);
        c *= 1.0 + smoothstep(0.02, 0.3, d.y) * (0.9 * a + 0.5 * b);
        result = vec4(max(c, 0.0), 1.0);
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}

/** What light bounces off, in boxes. */
function solids(): Solid[] {
  const { road: r, walks: w, housing: h, bar: b, tower: t, lobby: l, rail } = CORNER;
  const grey = (v: number): Color => new Color(v, v, v);
  const out: Solid[] = [{ block: [r[0], -1, r[2], r[3], 0, r[5]], color: grey(0.04) }];
  for (const k of w) out.push({ block: [k[0], -1, k[2], k[3], 0.15, k[5]], color: grey(0.12) });
  // Housing, with the bar cut out of it.
  const lit = new Color(0.05, 0.036, 0.022);
  out.push({ block: [h[0], 3.7, h[2], h[3], h[4], h[5]], color: new Color(0.24, 0.225, 0.19), glow: lit });
  out.push({ block: [h[0], 0, h[2], h[3], 3.7, b[2]], color: grey(0.22) }, { block: [h[0], 0, b[5], h[3], 3.7, h[5]], color: grey(0.24) }, { block: [h[0], 0, b[2], b[0], 3.7, b[5]], color: grey(0.35) });
  out.push({ block: [b[0], 0, b[2], b[3], 0.16, b[5]], color: new Color(0.12, 0.08, 0.06) }, { block: [b[3] - 1.6, 0.15, b[2] + 0.6, b[3] - 1.1, 1.15, b[5] - 1.3], color: new Color(0.2, 0.12, 0.07) });
  for (let level = 0; level < 13; level++) out.push({ block: [-9, 3.95 + level * 3.2, h[2], -8.3, 4.1 + level * 3.2, h[5]], color: grey(0.2) });
  // The tower, with the lobby and the parking hall cut out.
  const cool = new Color(0.045, 0.05, 0.052);
  out.push({ block: [t[0], 7.2, t[2], t[3], t[4], t[5]], color: grey(0.05), glow: cool });
  out.push({ block: [t[0], 0, l[5], t[3], 7.2, t[5]], color: grey(0.05) }, { block: [t[0], 0, -19.4, t[3], 7.2, l[2]], color: grey(0.05) }, { block: [t[0], 0, t[2], t[3], 7.2, -24.6], color: grey(0.05) }, { block: [t[0], 3.9, -24.6, t[3], 7.2, -19.4], color: grey(0.05) });
  out.push({ block: [l[3], 0, l[2], t[3], 7.2, l[5]], color: new Color(0.2, 0.12, 0.07) }, { block: [t[0], 0, l[2], l[3], 0.15, l[5]], color: grey(0.08) }, { block: [6.7, 4.55, -13.4, 9.1, 4.83, -2.6], color: grey(0.05) }, { block: [18, 0, -24.6, t[3], 3.9, -19.4], color: grey(0.25) });
  out.push({ block: [rail[0], rail[1], rail[2], rail[3], rail[4], rail[5]], color: grey(0.12) });
  for (const x of [-6.6, 6.6]) out.push({ block: [x - 0.8, 0, -43.7, x + 0.8, rail[1], -41.3], color: grey(0.25) });
  out.push({ block: [-22, 0, -39, -9, 27, -30.6], color: grey(0.2), glow: lit }, { block: [-34, 0, -62, -9, 38, -47], color: grey(0.2), glow: lit }, { block: [9, 0, -60, 24, 32, -47], color: grey(0.1), glow: cool });
  // Boards that throw shadows.
  out.push({ block: [-8.36, 3.95, -10.2, -8.2, 5.25, -3.8], color: grey(0.04) }, { block: [-8.1, 6, -14.17, -6.7, 13, -13.83], color: grey(0.5) }, { block: [-8.4, 12.5, -20.14, -6.8, 21.5, -19.86], color: grey(0.04) });
  return out;
}

function lamps(): Lamp[] {
  const out: Lamp[] = [];
  const flat = (x: number, y: number, z: number, wide: number, deep: number, color: number, much: number): void =>
    void out.push({ at: new Vector3(x, y, z), right: new Vector3(wide / 2, 0, 0), up: new Vector3(0, 0, deep / 2), color: new Color(color).multiplyScalar(much) });
  // The bar's tubes and lanterns, the lobby's ceiling and wall, the canopy, the parking hall.
  for (const z of [-9.1, -6.8, -4.6]) flat(-10.96, 3.3, z, 0.4, 1.4, 0xffbe7a, 7);
  flat(-13.6, 2.6, -8, 0.6, 2.6, 0xffc98a, 3);
  for (let i = 0; i < 3; i++) flat(11 + i * 3.4, 6.9, -8, 1.2, 8, 0xdfeaff, 2.1);
  out.push(lamp([20.8, 3.4, -8], -90, 9, 6, 0xffa860, 0.5));
  for (const z of [-11.5, -8, -4.5]) flat(7.8, 4.53, z, 1.4, 1.6, 0xfff0d8, 1.9);
  for (const z of [-23.3, -20.7]) flat(13, 3.7, z, 6, 0.4, 0xeef2e0, 4);
  return out;
}

/** The corner as the graphics card grows it: no picture and no model is downloaded. */
export async function build({ scene, renderer, camera, progress }: Stage): Promise<Art> {
  const ask = new URLSearchParams(location.search);
  const side = Number(ask.get('side') ?? 2048);
  const rays = Number(ask.get('rays') ?? 64);
  const auto = renderer.autoClear;
  const clock = (what: string): void => void (ask.has('times') && console.info(what, Math.round(performance.now())));
  const surfaces = await growSurfaces(renderer, side, async (much) => {
    progress(much * 0.4);
    await wait();
  });
  clock('surfaces');
  Object.assign(shared.skins, { value: surfaces.color });
  Object.assign(shared.reliefs, { value: surfaces.relief });
  const put = (g: BufferGeometry, m: Material): Mesh => {
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const near = new Kit();
  const far = new Kit();
  const windows = new Windows();
  const board = signs(near, scene, renderer);
  housing(near, windows);
  shopfronts(near);
  bar(near);
  furniture(near, windows);
  await wait();
  tower(near, windows);
  lobby(near);
  skyline(far, windows);
  progress(0.5);
  await wait();
  const plain = skin();
  put(near.geometry(), plain);
  put(far.geometry(), plain);
  put(windows.geometry(), windowGlass());
  const ground = [new Kit(), new Kit()];
  road(ground[0]);
  walks(ground[1]);
  const mirror = new Mirror();
  mirror.hidden.push(put(ground[0].geometry(), skin({ ground: 'road' })));
  mirror.hidden.push(put(ground[1].geometry(), skin({ ground: 'walk' })));
  const pane = new Mesh(new BoxGeometry(0.02, 7.1, 10), clearGlass());
  pane.position.set(9, 3.7, -8);
  scene.add(pane, sky());

  const them = [guard(), passerby()];
  await wait();
  CORNER.people.forEach(({ at, yaw }, i) => {
    stand(them[i], at, yaw, scene);
    const [low, high] = [shared.rodLow.value as Vector4[], shared.rodHigh.value as Vector4[]];
    low[i * 2].set(at[0], at[1] + 0.12, at[2], 0.14);
    high[i * 2].set(at[0], at[1] + 0.75, at[2], 0.2);
    low[i * 2 + 1].set(at[0], at[1] + 0.8, at[2], 0.22);
    high[i * 2 + 1].set(at[0], at[1] + 1.65, at[2], 0.16);
  });
  clock('shapes');
  progress(0.6);

  const light = await growLight(renderer, solids(), [...board.lamps, ...lamps()], rays, async (much) => {
    progress(0.6 + much * 0.35);
    await wait();
  });
  clock('light');
  light.textures.forEach((t, i) => (shared[`field${i}`].value = t));

  // One look around from the middle of the street, for everything that shines.
  const around = new WebGLCubeRenderTarget(512, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  const at = shared.aroundAt.value as Vector3;
  at.set(0.6, 2.2, -2.2);
  const eye = new CubeCamera(0.1, 1500, around);
  eye.position.copy(at);
  const everybody = them.flat().map((p) => p.mesh);
  const look = (): void => {
    for (const m of everybody) m.visible = false;
    eye.update(renderer, scene);
    for (const m of everybody) m.visible = true;
    renderer.setRenderTarget(null);
  };
  shared.aroundOn.value = 0;
  shared.mirrorOn.value = 0;
  board.update(1);
  look();
  shared.around.value = around.texture;
  const here = light.at(at);
  shared.aroundMean.value = Math.max(0.01, here.r * 0.25 + here.g * 0.6 + here.b * 0.15);
  // A second look, now that things shine in the first.
  progress(1);
  renderer.autoClear = auto;

  clock('around');
  const finish = new Finish(renderer);
  return {
    update: (seconds) => {
      shared.seconds.value = seconds;
      them.forEach((parts, i) => parts.forEach((p) => breathe(p, seconds, i * 2.1)));
      board.update(seconds);
      mirror.draw(renderer, scene, camera);
    },
    draw: (seconds) => finish.draw(scene, camera, seconds),
    resize: (w, h) => {
      mirror.resize(w, h);
      finish.resize(w, h);
    },
    dispose: () => {
      finish.dispose();
      mirror.dispose();
      around.dispose();
      surfaces.dispose();
      for (const t of light.textures) t.dispose();
      scene.traverse((o) => o instanceof Mesh && o.geometry.dispose());
    },
  };
}
