import { BoxGeometry, Color, CubeCamera, HalfFloatType, LinearMipmapLinearFilter, Mesh, Vector3, Vector4, WebGLCubeRenderTarget, type BufferGeometry, type Material, type ShaderMaterial } from 'three';
import type { Art, Stage } from '../../art.ts';
import { CORNER } from '../../corner.ts';
import { growCity, type Plan, type Tower } from './city.ts';
import { bar, shopfronts } from './bar.ts';
import { Finish } from './finish.ts';
import { clearGlass, windowGlass, Windows } from './glass.ts';
import { housing } from './housing.ts';
import { blocks, Kit } from './kit.ts';
import { film, prints, rain, set, steam, umbrella, vending } from './clutter.ts';
import { growLight, type Lamp, type Solid } from './light.ts';
import { Mirror } from './mirror.ts';
import { Key } from './key.ts';
import { equip } from './gear.ts';
import { breathe, rig, stand } from './rig.ts';
import { sculptAll } from './sculptor.ts';
import { lamp, signs } from './signs.ts';
import { shared, skin } from './skin.ts';
import { furniture, road, STREET_LAMPS, walks } from './street.ts';
import { growSurfaces } from './surfaces.ts';
import { lobby, tower } from './tower.ts';

const wait = (): Promise<void> => new Promise((done) => setTimeout(done));

/** The towers down the street and behind you. The nearest show every post, and each plan is picked for what it looks like from here. */
function skyline(): Tower[] {
  const plans: Plan[] = ['homes', 'curtain', 'drum', 'twins', 'stepped', 'spire', 'stack', 'frame', 'homes', 'stepped', 'stack', 'homes'];
  const more: [number, number, number, number][] = [[-120, -190, 40, 260], [120, -200, 38, 220], [4, -330, 46, 300], [-60, -330, 50, 330], [90, -330, 50, 280], [-150, -90, 40, 170], [140, -60, 40, 200], [-64, 24, 30, 160], [66, 40, 30, 190], [-110, 40, 40, 250], [20, 90, 40, 270], [-40, 100, 44, 200], [110, 90, 50, 310]];
  return [...CORNER.far, ...more].map(([x, z, wide, high], i) => ({ x, z, wide, deep: wide * (i % 4 === 1 ? 0.85 : 1), high, seed: i + 3, plan: plans[i], detail: Math.hypot(x, z) < 180 ? 2 : 1 }));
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
  // The taxi, and boards that throw shadows.
  out.push({ block: [-4.15, 0.3, -19.7, -2.45, 1.3, -15.3], color: new Color(0.3, 0.18, 0.02) });
  out.push({ block: [-8.36, 3.95, -10.2, -8.2, 5.25, -3.8], color: grey(0.04) }, { block: [-8.1, 6, -14.17, -6.7, 13, -13.83], color: grey(0.5) }, { block: [-8.4, 12.5, -20.14, -6.8, 21.5, -19.86], color: grey(0.04) });
  return out;
}

function lamps(): Lamp[] {
  const out: Lamp[] = [];
  const flat = (x: number, y: number, z: number, wide: number, deep: number, color: number, much: number): void =>
    void out.push({ at: new Vector3(x, y, z), right: new Vector3(wide / 2, 0, 0), up: new Vector3(0, 0, deep / 2), color: new Color(color).multiplyScalar(much * 1.8) });
  // The bar's tubes and lanterns, the lobby's ceiling and wall, the canopy, the parking hall.
  for (const z of [-9.1, -6.8, -4.6]) flat(-10.96, 3.3, z, 0.4, 1.4, 0xffbe7a, 7);
  flat(-13.6, 2.6, -8, 0.6, 2.6, 0xffc98a, 3);
  for (let i = 0; i < 3; i++) flat(11 + i * 3.4, 6.9, -8, 1.2, 8, 0xdfeaff, 2.1);
  out.push(lamp([20.8, 3.4, -8], -90, 9, 6, 0xffa860, 0.5));
  for (const z of [-11.5, -8, -4.5]) flat(7.8, 4.53, z, 1.4, 1.6, 0xfff0d8, 1.9);
  // The vending machine, and the taxi's tail lamps on the wet road.
  out.push(lamp([-8.2, 1.2, -12.35], 90, 0.86, 0.9, 0xe8f2ff, 2.2), lamp([-3.3, 0.66, -15.2], 0, 1.4, 0.15, 0xff2010, 7));
  // A caged lamp over the meters.
  flat(-8.8, 2.86, 2.2, 0.16, 0.3, 0xffc88a, 26);
  for (const z of [-23.3, -20.7]) flat(13, 3.7, z, 6, 0.4, 0xeef2e0, 4);
  for (const [i, [x, y, z]] of STREET_LAMPS.entries()) {
    flat(x, y, z, 0.7, 0.3, 0xffe9d0, 62);
    if (!i) out.at(-1)!.key = true;
  }
  return out;
}

/** The corner as the graphics card grows it: no picture and no model is downloaded. */
export async function build({ scene, renderer, camera, progress }: Stage): Promise<Art> {
  const ask = new URLSearchParams(location.search);
  const side = Number(ask.get('side') ?? 2048);
  const rays = Number(ask.get('rays') ?? 64);
  const auto = renderer.autoClear;
  const clock = (what: string): void => void (ask.has('times') && console.info(what, Math.round(performance.now())));
  const shapes = sculptAll(['guardHead', 'guardBody', 'walkerBody', 'walkerHead', 'cookBody', 'cookHead', 'taxi', 'trash', 'guardBody/far', 'guardHead/far', 'walkerBody/far', 'walkerHead/far', 'cookBody/far', 'cookHead/far']);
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
  const city = growCity(renderer, skyline());
  scene.add(city.object);
  shared.rain.value = (city.object.children[0] as Mesh<BufferGeometry, ShaderMaterial>).material.uniforms.rain.value;
  clock('city');
  const near = new Kit();
  // Nobody gets nearer than 11 meters to these.
  near.coarse = (_x, y, z) => Math.hypot(Math.max(0, -22 - z, z - 9), Math.max(0, y - 6)) > 11;
  const windows = new Windows();
  const board = signs(near, scene, renderer);
  housing(near, windows);
  shopfronts(near);
  bar(near);
  furniture(near, windows);
  await wait();
  vending(near, scene, -8.62, 0.15, -12.35, 90);
  clock('street');
  tower(near, windows);
  lobby(near);
  progress(0.5);
  await wait();
  const plain = skin({ threeway: true });
  const street = blocks(near.geometry(), 20).map((g) => put(g, plain));
  for (const m of street) m.frustumCulled = true;
  put(windows.geometry(), windowGlass());
  const ground = [new Kit(), new Kit()];
  road(ground[0]);
  walks(ground[1]);
  const mirror = new Mirror();
  mirror.hidden.push(put(ground[0].geometry(), skin({ ground: 'road' })));
  mirror.hidden.push(put(ground[1].geometry(), skin({ ground: 'walk' })));
  const [x0, y0, z0, x1, , z1] = CORNER.lobby;
  mirror.hidden.push(put(new Kit().use('granite').sheet(1, 1, (s, t) => [x0 + s * (x1 - x0), y0, z1 - t * (z1 - z0)]).geometry(), skin({ ground: 'floor' })));
  const pane = new Mesh(new BoxGeometry(0.02, 7.1, 10), clearGlass());
  pane.position.set(9, 3.7, -8);
  scene.add(pane);

  clock('buffers');
  const g = await shapes;
  const them = ask.has('nobody') ? [] : ([['guardBody', 'guardHead'], ['walkerBody', 'walkerHead'], ['cookBody', 'cookHead']] as const).map(([body, head]) => [rig(g[body], g[`${body}/far`]), rig(g[head], g[`${head}/far`], 'head')]);
  await wait();
  CORNER.people.forEach(({ at, yaw }, i) => {
    if (!them[i]) return;
    stand(them[i], at, yaw, scene);
    const [low, high] = [shared.rodLow.value as Vector4[], shared.rodHigh.value as Vector4[]];
    low[i * 2].set(at[0], at[1] + 0.12, at[2], 0.14);
    high[i * 2].set(at[0], at[1] + 0.75, at[2], 0.2);
    low[i * 2 + 1].set(at[0], at[1] + 0.8, at[2], 0.22);
    high[i * 2 + 1].set(at[0], at[1] + 1.65, at[2], 0.16);
  });
  if (them[0]) {
    const [[body, head], [, hood]] = them;
    equip(body, plain, [['chest'], ['leftArm'], ['rightArm']]);
    equip(head, plain, [['head']]);
    equip(hood, plain, [['head', 'shield']]);
  }
  clock('shapes');
  if (them[2]) stand(them[2], [-12.05, 0.15, -6.9], 62, scene);
  // The passer-by's umbrella follows the hand.
  const held = new Kit();
  const cover = new Mesh(umbrella(held), film());
  const stick = new Mesh(held.geometry(), plain);
  scene.add(cover, stick);
  const carry = (): void => {
    if (!them[1]) return;
    const { mesh, bones } = them[1][0];
    mesh.updateMatrixWorld(true);
    const hand = bones.rightHand.localToWorld(new Vector3(0.012, -0.09, 0.02));
    for (const m of [cover, stick]) {
      m.position.copy(hand);
      m.rotation.set(-0.1, 0.4, 0.12);
    }
  };
  prints(scene);
  const car = set(scene, g.taxi, [-3.3, 0, -17.5], 1.5);
  const bags = set(scene, g.trash, [-8.75, 0.15, -14.4], 20);
  scene.add(steam([{ at: [-14, 1.25, -8.9], wide: 0.5, high: 1.3, much: 0.32 }, { at: [-14, 1.25, -7.4], wide: 0.45, high: 1.2, much: 0.28 }, { at: [-4.2, 0, -7.5], wide: 0.6, high: 2.6, much: 0.16 }, { at: [0.9, 0, 0.2], wide: 0.4, high: 1.6, much: 0.07 }]), rain());
  progress(0.6);

  const light = await growLight(renderer, solids(), [...board.lamps, ...lamps()], rays, async (much) => {
    progress(0.6 + much * 0.35);
    await wait();
  });
  clock('light');
  light.textures.forEach((t, i) => (shared[`field${i}`].value = t));

  const [lx, ly, lz] = STREET_LAMPS[0];
  const key = new Key(new Vector3(lx, ly - 0.02, lz), new Color(0xffe9d0).multiplyScalar(62 * 1.8 * 0.21));
  key.draw(renderer, scene, [...street, car, bags], false);

  // A look around from the middle of the street, for everything that shines. Then another, with what shone in the first.
  const [once, around] = [256, 1024].map((side) => new WebGLCubeRenderTarget(side, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }));
  const at = shared.aroundAt.value as Vector3;
  at.set(0.6, 2.2, -2.2);
  const everybody = them.flat().flatMap((p) => [p.mesh, p.far]);
  /** Which of the two bodies is seen: the fine one only from close by. */
  const dress = (from: Vector3 | null): void => {
    for (const { mesh, far } of them.flat()) {
      mesh.visible = !!from && Math.hypot(from.x - mesh.position.x, from.z - mesh.position.z) < 5;
      far.visible = !mesh.visible;
    }
  };
  const look = (into: WebGLCubeRenderTarget): void => {
    const eye = new CubeCamera(0.1, 1500, into);
    eye.position.copy(at);
    for (const m of everybody) m.visible = false;
    eye.update(renderer, scene);
    for (const m of everybody) m.visible = true;
    renderer.setRenderTarget(null);
  };
  shared.aroundOn.value = 0;
  shared.mirrorOn.value = 0;
  board.update(1);
  const here = light.at(at);
  shared.aroundMean.value = Math.max(0.01, here.r * 0.25 + here.g * 0.6 + here.b * 0.15);
  look(once);
  shared.around.value = once.texture;
  shared.aroundOn.value = 1;
  look(around);
  shared.around.value = around.texture;
  once.dispose();
  progress(1);
  renderer.autoClear = auto;

  clock('around');
  const finish = new Finish(renderer);
  return {
    update: (seconds) => {
      shared.seconds.value = seconds;
      them.forEach((parts, i) => parts.forEach((p) => breathe(p, seconds, i * 2.1, Number(i === 1))));
      carry();
      board.update(seconds);
      city.update(seconds);
      key.draw(renderer, scene, [...them.flat().map((p) => p.far), cover, stick], true);
      dress(null);
      mirror.draw(renderer, scene, camera);
      dress(camera.getWorldPosition(new Vector3()));
    },
    draw: (seconds) => finish.draw(scene, camera, seconds),
    resize: (w, h) => {
      mirror.resize(w, h);
      finish.resize(w, h);
    },
    dispose: () => {
      finish.dispose();
      mirror.dispose();
      key.dispose();
      around.dispose();
      city.dispose();
      surfaces.dispose();
      for (const t of light.textures) t.dispose();
      scene.traverse((o) => o instanceof Mesh && o.geometry.dispose());
    },
  };
}
