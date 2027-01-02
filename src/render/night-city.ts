import { BoxGeometry, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3, Vector4, WebGLCubeRenderTarget, type BufferGeometry, type Frustum, type Object3D, type Scene, type Texture, type WebGLRenderer } from 'three';
import type { Area } from '../content/area.ts';
import { cityLanes } from '../content/city/index.ts';
import { SHINES } from '../content/city/shore/index.ts';
import { mile, mileLanes, mileSigns, type Mile } from '../content/mile/index.ts';
import { growScreen, growSigns, type Sign } from '../lab/art/grow/boards.ts';
import { EYE, FACE, SEA } from '../lab/art/grow/screen.ts';
import { growCity } from '../lab/art/grow/city.ts';
import type { Ground } from './craters.ts';
import { GRAIN } from './grain.ts';
import { mileGround } from './block.ts';
import { Lights } from './lights.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { CityLight, ISLAND_LIGHT, mileUniforms } from './mile-light.ts';
import { CityStream } from './city-stream.ts';
import { cityWater } from './water.ts';
import { FarCity } from './far-city.ts';
import { IslandStream } from './island/stream.ts';
import { MileStreets } from './mile-streets.ts';
import { Shore } from './shore.ts';
import { growSignage } from './signage.ts';
import { spills } from './lots.ts';
import { glowOf, TOWER_PHOTOS } from './night-towers.ts';
import { RIPPLES, rings } from './ripples.ts';
import { Rooms } from './rooms/index.ts';
import { steam } from './street-life.ts';
import { Traffic } from './traffic.ts';
import { ownOf } from './waking.ts';

/** Everything past the block: a black canal, its far bank, towers on every side and the lit smog over them. */
export class NightCity {
  readonly group = new Group();
  /** What the towers and houses are made of, for the shadows they throw by day. */
  readonly shapes: readonly BufferGeometry[];
  /** How much of the towers is built: 0 plain, 1 usual, 2 everything. */
  readonly level: (much: number) => void;
  /** The furnished rooms behind the windows near you. */
  readonly rooms: Rooms;
  private readonly nothing = new WebGLCubeRenderTarget(1).texture;
  private readonly mirrors: (renderer: WebGLRenderer, scene: Scene, side: number, face?: number) => Texture;
  /** Brings out the edges of the towers around `eye`: only of what is `seen`, if that is known. */
  readonly look: (eye: Vector3, seen?: Frustum | null, mirror?: number) => void;
  /** What the traffic lights show. */
  lights: Lights | null = null;
  /** Cars that fly, and those that have landed. */
  readonly traffic: Traffic;
  private readonly step: (seconds: number) => void;
  private readonly picture = { value: null as Texture | null };
  /** The picture that windows mirror, and where it was taken from, for others with windows. */
  readonly around = { value: null as Texture | null };
  readonly aroundAt = { value: new Vector4() };

  /** The streets around a place, on a map that has any. */
  ground: ((x: number, z: number) => readonly Ground[]) | null = null;
  /** Everything around the crossing, which comes and goes with you. */
  stream: CityStream | IslandStream | null = null;
  /** The picture of the light on its streets. */
  light: CityLight | null = null;
  private readonly canal: Area['canal'];
  private readonly island: boolean;

  constructor(renderer: WebGLRenderer, area: Area) {
    this.canal = area.canal;
    this.island = !!area.island;
    // Signs color the towers they hang on. What shines in a shop or under the street doesn't get up there.
    const glows = [...area.shines.filter((h) => h.way !== 'down' && h.at[1] > 5).map((h) => glowOf(h.at, h.size, h.color, h.power, h.seed === undefined ? undefined : ownOf(...h.at))), ...area.farSigns.map(([x, y, z, wide, high, , color]) => glowOf([x, y, z], [wide, high], color ?? 0xffffff, 2.5, ownOf(x, y, z)))];
    const away = (x: number, z: number): number => Math.hypot(x - area.middle[0], z - area.middle[1]);
    const around = area.mile && !area.island ? mile() : null;
    const towers = around ? [...area.towers, ...around.houses.flatMap((h) => h.tower ?? [])] : area.towers;
    this.rooms = new Rooms({ ...mileUniforms });
    const city = growCity(renderer, towers.map((t) => ({ x: t.x, z: t.z, wide: t.w, deep: t.d, high: t.h, seed: t.seed, y: t.y ?? -3, plan: t.plan, bare: t.bare, gaps: t.gaps, detail: around ? 1 : away(t.x, t.z) < 135 ? 2 : away(t.x, t.z) < 330 ? 1 : 0 })), true, { photos: TOWER_PHOTOS, glows, houses: around?.houses, grows: !!around || !!area.island, walls: this.rooms.add.bind(this.rooms) });
    this.level = city.level;
    this.shapes = city.object.children.slice(0, 3).map((m) => (m as Mesh).geometry);
    this.look = city.look;
    const mid = area.canal ? new Vector3(0, area.canal.y + 1, (area.canal.z0 + area.canal.z1) / 2) : new Vector3(area.middle[0], 16, area.middle[1]);
    this.mirrors = (r, scene, side, face) => {
      this.around.value = null;
      this.aroundAt.value.set(0, 0, 0, 0);
      const taken = city.lookAround(r, scene, mid, side, face);
      this.around.value = taken;
      this.aroundAt.value.set(mid.x, mid.y, mid.z, 1);
      return taken;
    };
    for (const m of city.object.children) m.frustumCulled = false;
    const own = area.shines.flatMap((h): Sign[] => (h.seed === undefined || h.way === 'down' ? [] : [{ at: [...h.at], wide: h.size[0], high: h.size[1], yaw: h.way, seed: h.seed, kind: 'tubes', color: h.color, both: h.both, wall: h.wall ?? 0.1 }]));
    const far = area.farSigns.map(([x, y, z, wide, high, yaw, color], i): Sign => ({ at: [x, y, z], wide, high, yaw, seed: 200 + i, kind: color === null ? 'box' : 'tubes', color: color ?? undefined, wall: 0.4, power: 0.8 }));
    const signs = growSigns(renderer, [...own, ...far]);
    const screens = area.shines.filter((h) => h.kind === 'screen').map((h, i) => {
      const a = h.way === 'down' ? 0 : (h.way * Math.PI) / 180;
      return growScreen(renderer, [h.at[0] + Math.sin(a) * 0.06, h.at[1], h.at[2] + Math.cos(a) * 0.06], h.size[0], h.size[1], h.way === 'down' ? 0 : h.way, [FACE, EYE, SEA][i % 3]);
    });
    for (const m of [...signs.object.children, ...screens.map((s) => s.object)]) m.frustumCulled = false;
    this.traffic = around ? new Traffic([...area.lanes, ...mileLanes(), ...cityLanes()], around.landed, around.stops, true) : new Traffic(area.lanes, area.landed, area.stops);
    const many = around ? growSignage(renderer, mileSigns()) : null;
    if (around && many) {
      const ground = mileGround(around, area), streets = new MileStreets(area), light = (this.light = new CityLight(renderer, 4096)), far = new FarCity(renderer);
      for (const steps = streets.add(around); !steps.next().done;);
      light.add(around, [...many.lamps, ...spills()], area);
      const shore = new Shore(renderer), lit = { lamps: [], houses: [], props: [], floods: SHINES, solids: [] } as unknown as Mile;
      light.add(lit, []);
      light.widen([around, lit]);
      shore.lanterns([around], false);
      this.stream = new CityStream(renderer, area, { city, streets, traffic: this.traffic, light, far, shore }, ground);
      this.ground = this.stream.ground;
      this.lights = new Lights();
      this.group.add(ground, many.object, streets.group, this.stream.group, this.lights.object, cityWater(area));
    }
    if (area.island) {
      this.light = new CityLight(renderer, 4096, ISLAND_LIGHT);
      this.stream = new IslandStream(renderer, area, city, this.light);
      this.ground = this.stream.ground;
      this.group.add(this.stream.group);
    }
    this.step = (seconds) => {
      city.update(seconds);
      signs.update(seconds);
      many?.update(seconds);
      for (const s of screens) s.update(seconds);
    };
    this.group.add(city.object, signs.object, ...screens.map((s) => s.object), steam(area.vents), this.traffic.group);
    if (area.canal) this.group.add(this.water(area.canal), this.bank(area.canal));
  }

  /** The clock of the streets, for cars on the road and the lights they stop for. */
  streets(time: number, cars: boolean): void {
    this.traffic.street = cars ? time : null;
    this.lights?.update(time);
  }

  update(seconds: number): void {
    this.step(seconds);
  }

  /** Takes the picture that windows and water mirror, `side` pixels wide. */
  lookAround(renderer: WebGLRenderer, scene: Scene, keep: readonly Object3D[], side: number, face?: number): void {
    const hidden = scene.children.filter((o) => o.visible && !keep.includes(o));
    for (const o of hidden) o.visible = false;
    // Over the canal, one picture from its middle does for the water and for the windows.
    if (this.canal) this.picture.value = this.nothing;
    // On the lowest level, windows away from the canal mirror only the sky.
    // Not on the island: one picture from its middle is no use miles away, and shows in far panes as a round dark spot.
    if (!this.island && (this.canal || side > 512)) {
      const taken = this.mirrors(renderer, scene, side, face);
      if (this.canal) this.picture.value = taken;
    }
    for (const o of hidden) o.visible = true;
  }

  private water(CANAL: NonNullable<Area['canal']>): Mesh {
    const g = new PlaneGeometry(CANAL.wide * 2, CANAL.z1 - CANAL.z0);
    g.rotateX(-Math.PI / 2);
    g.translate(0, CANAL.y, (CANAL.z0 + CANAL.z1) / 2);
    const mesh = new Mesh(g, new ShaderMaterial({
      uniformsGroups: [sharedBlock], uniforms: { ...shared, ...rings, picture: this.picture },
      vertexShader: 'varying vec3 vPlace; void main() { vPlace = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float time, waterSamples;
        uniform samplerCube picture;
        varying vec3 vPlace;
        ${LIGHT_PARS}
        ${GRAIN}
        ${RIPPLES}
        /** What comes from that way. The banks are where they are, not at the end of the world. */
        vec3 from(vec3 way, float lod) {
          vec3 mid = vec3(0.0, ${(CANAL.y + 1).toFixed(1)}, ${((CANAL.z0 + CANAL.z1) / 2).toFixed(1)});
          float wall = way.z > 0.0 ? ${(CANAL.z1 + 6).toFixed(1)} : ${(CANAL.z0 - 6).toFixed(1)};
          float reach = min((wall - vPlace.z) / (abs(way.z) < 1e-3 ? 1e-3 : way.z), 160.0);
          return min(textureLod(picture, vPlace + way * max(reach, 0.0) - mid, lod).rgb, vec3(16.0));
        }
        void main() {
          vec3 eye = cameraPosition - vPlace;
          float far = length(eye);
          vec3 look = eye / far;
          vec2 p = vPlace.xz;
          vec2 px = dFdx(p), py = dFdy(p);
          // The same wind as in the puddles, on water deep enough for longer waves. What is too fine to see blurs, as in render/night-paint.ts.
          float rest, rest2;
          vec2 lean = waves(p / 3.7 + 20.0, px / 3.7, py / 3.7, 2.4, time * 0.52, rest) + waves(p, px, py, 1.7, time, rest2);
          float lean_ = sqrt(rest + rest2 + 1.2e-4);
          vec3 n = normalize(vec3(lean.x, 1.0, lean.y));
          vec3 along = normalize(vec3(look.x, 0.0, look.z) + vec3(1e-4, 0.0, 0.0)), across = vec3(-along.z, 0.0, along.x);
          float jump = spin(gl_FragCoord.xy) / 6.2831853;
          float tall = 2.0 * lean_ * float(textureSize(picture, 0).x) / 1.5708, lod = clamp(log2(max(tall * max(max(0.06, look.y) * 1.3, 4.6 / waterSamples), 1.0)), 0.0, 7.0);
          vec3 seen = vec3(0.0);
          float all_ = 0.0;
          for (float i = 0.0; i < waterSamples; i += 1.0) {
            float t = ((i + 0.5 + (jump - 0.5) * 0.7) / waterSamples - 0.5) * 4.6, side = (fract(i * 0.618034 + jump * 0.3) - 0.5) * 2.0, w = exp(-0.5 * t * t);
            vec3 way = reflect(-look, normalize(n + (along * t + across * side) * lean_));
            way.y = abs(way.y) + 0.004;
            seen += w * from(way, lod);
            all_ += w;
          }
          seen /= all_;
          float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
          vec3 c = vec3(0.004, 0.006, 0.007) + seen * (0.05 + 1.3 * edgeOn);
          // Oil, thin and only in places.
          float oil = smoothstep(0.6, 0.8, cloudy(p * 0.13 + 5.0));
          c *= mix(vec3(1.0), 0.75 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + cloudy(p * 0.5 + time * 0.02) * 16.0), oil * 0.5);
          gl_FragColor = vec4(hazed(c, far), 1.0);
        }`,
    }));
    mesh.frustumCulled = false;
    return mesh;
  }

  /** The other quay. */
  private bank(CANAL: NonNullable<Area['canal']>): Mesh {
    const g = new BoxGeometry(CANAL.wide * 2, 4.4, 34);
    g.translate(0, CANAL.y + 1.9, CANAL.z1 + 17);
    const mesh = new Mesh(g, new ShaderMaterial({
      uniformsGroups: [sharedBlock], uniforms: shared,
      vertexShader: 'varying vec3 vPlace, vNormal; void main() { vPlace = position; vNormal = normal; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec3 vPlace, vNormal;
        ${LIGHT_PARS}
        ${GRAIN}
        void main() {
          vec2 p = vec2(vPlace.x, abs(vNormal.y) > 0.5 ? vPlace.z : vPlace.y);
          vec2 id, lean;
          float on = tiles(p, vec2(2.4, 1.1), 0.02, id, lean);
          vec3 c = vec3(0.05, 0.048, 0.045) * (0.6 + 0.8 * cloudy(p * 0.6)) * mix(0.5, 1.0, on) * smoothstep(-3.4, 0.5, vPlace.y);
          // Lamps along the edge.
          float along = abs(fract(vPlace.x / 11.0) - 0.5) * 11.0;
          c *= 0.35 + 5.0 / (0.6 + along * along + (vPlace.y - 1.2) * (vPlace.y - 1.2)) * vec3(1.0, 0.86, 0.66);
          gl_FragColor = vec4(hazed(c, distance(cameraPosition, vPlace)), 1.0);
        }`,
    }));
    mesh.frustumCulled = false;
    return mesh;
  }
}
