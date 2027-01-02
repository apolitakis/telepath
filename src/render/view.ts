import { Color, DepthTexture, FramebufferTexture, Frustum, Group, Matrix4, Mesh, PerspectiveCamera, Scene, Texture, WebGLRenderer, Vector3, Vector4, type Material, type Object3D, type ShaderMaterial } from 'three';
import type { Area } from '../content/area.ts';
import { level } from './ink.ts';
import { Sparks } from './sparks.ts';
import type { Settings } from '../app/settings.ts';
import { FEELING } from '../content/feelings.ts';
import { STILL } from '../sim/input.ts';
import { AIM } from '../sim/people.ts';
import { DT } from '../sim/player.ts';
import type { Place, World } from '../sim/world.ts';
import { blockMesh, flat, paintBlock } from './block.ts';
import { Bones } from './bones.ts';
import { onlyVisible } from './places.ts';
import { Casts } from './casts.ts';
import { Dressing } from './dressing.ts';
import { Finish, sampled } from './finish.ts';
import { FlatRoom } from './flat.ts';
import { Flier } from './flier.ts';
import { FLAT } from './street-life.ts';
import { clouds } from './smoke.ts';
import { warps } from './lucid.ts';
import { pace } from '../sim/lucid.ts';
import { Guns } from './guns.ts';
import { loadHands } from './hand-skin.ts';
import { lighter, loadPeople } from './real.ts';
import { Hands, tempo } from './hands.ts';
import { arriving } from './files.ts';
import { loadLetters } from './signage.ts';
import { loadShopLetters } from './island/lettering.ts';
import { everywhere, lookOf, shared, standIn, Sun } from './light.ts';
import { figureOf } from './figures.ts';
import { loadFilms } from '../lab/art/grow/boards.ts';
import { BIRDS, Flocks } from './birds.ts';
import { NightCity } from './night-city.ts';
import { ROOM_PROPS, type Neighbor } from './rooms/index.ts';
import { farBoxes } from '../content/mile/index.ts';
import { IN_PLACES } from '../content/mile/places.ts';
import { ON_ROOFS } from '../content/mile/rooftops.ts';
import { ON_SIDEWALKS } from '../content/city/sidewalks.ts';
import { mile } from '../content/mile/index.ts';
import { cityHome, Entrances } from './entrances.ts';
import { ISLAND_PROPS } from '../content/island/index.ts';
import { setTraffic } from '../content/island/drive.ts';
import { LEVELS as LOT_LEVELS, loadLots, Lots } from './lots.ts';
import { BANK, loadThings, Props, thing } from './things.ts';
import { Mirror } from './mirror.ts';
import { rings, tread } from './ripples.ts';
import { wet } from './night-paint.ts';
import { loadSurfaces } from './night-surfaces.ts';
import { COURSE, ISLAND_COURSE } from '../content/hours.ts';
import { Day, dayPlain, tidy } from './day.ts';
import { Crowd } from './people.ts';
import { Works } from './powers.ts';
import { Stands } from './stands.ts';
import { Craters, type Ground } from './craters.ts';
import { Doors, glassMesh, glassTint } from './props.ts';
import { Vehicles } from './vehicles.ts';
import { Wake } from './wake.ts';
import { dull, Waking } from './waking.ts';
import { seaMesh, skyMesh } from './sky.ts';
import { Thoughts } from './thoughts.ts';
import { Tokens, TOKENS } from './keepsakes.ts';
import { Rival } from './rival.ts';
import { Trials } from './trials.ts';
import { ROOM, wardrobe } from './wardrobe.ts';

/** Where the eyes are this frame, between two ticks. */
export interface Eyes {
  x: number; y: number; z: number;
  yaw: number; pitch: number; roll: number;
  /** 0 to 1 in the middle of a flight into somebody else's head. */
  rush?: number;
  /** How far along a step is, and how low you crouch, smooth between two ticks. */
  stride?: number;
  low?: number;
  /** You can't lift a hand yet. */
  bare?: boolean;
  /** Degrees more than usual, for speed. */
  wide?: number;
  /** Where your feet are, while you look at yourself from outside. */
  body?: { x: number; y: number; z: number; shown: boolean; /** How far you lean into a turn: right is positive, in radians. */ bank: number };
}

/** How thick the smog is between somebody at a height and the street, against what it is down there. As in src/lab/art/grow/air.ts. */
const smog = (y: number): number => {
  const k = Math.max(0.01, y) / 95;
  return ((1 - Math.exp(-k)) / k + 0.16) / 1.16;
};

const rest = (ms: number): Promise<void> => new Promise((go) => setTimeout(go, ms));

/** The pictures on everything that shows now. The whole city's would fill 11 GB, so the others wait until somebody comes near. */
function texturesOf(scenes: readonly Scene[]): Set<Texture> {
  const out = new Set<Texture>();
  const keep = (v: unknown): void => {
    if (v instanceof Texture && !v.isRenderTargetTexture && !(v instanceof FramebufferTexture) && !(v instanceof DepthTexture) && v.version > 0) out.add(v);
  };
  const seen = new Set<Material>();
  for (const scene of scenes) scene.traverseVisible((o) => {
    const { material, count } = o as Partial<Mesh> & { count?: number };
    if (count === 0) return;
    for (const m of [material ?? []].flat()) {
      if (seen.has(m)) continue;
      seen.add(m);
      Object.values(m).forEach(keep);
      for (const u of Object.values((m as Partial<ShaderMaterial>).uniforms ?? {})) keep(u.value);
    }
  });
  return out;
}

/** One map as it is drawn: its walls, what hangs on them, its doors, and the city around it. Made when you first go there, and kept. */
/** How far from the crossing nothing of its own small things can be made out, in meters. */
const FAR_OFF = 2000;
/** Between these heights over the street its own mirror fades out. */
const HIGH = [45, 75];
class Stage {
  readonly block: ReturnType<typeof blockMesh>;
  readonly dressing = new Dressing();
  readonly doors: Doors;
  readonly props = new Props();
  /** The landmarks among its blocks. */
  lots: Lots | null = null;
  /** Doors that open, and elevators. */
  entrances: Entrances | null = null;
  /** The pigeons. */
  flocks: Flocks | null = null;
  readonly shade = new Group();
  /** What never moves, and so shows in mirrors. */
  readonly standing: Object3D[];
  city: NightCity | null = null;
  readonly area: Area;

  constructor(area: Area) {
    this.area = area;
    this.block = blockMesh(area);
    this.doors = new Doors(area.doors.map((def) => ({ def })));
    this.standing = [this.block, this.dressing.group, glassMesh(area.boxes)];
    const blockShade = new Mesh(this.block.geometry, flat);
    blockShade.frustumCulled = false;
    this.shade.add(blockShade, this.dressing.shade);
  }
}

/** Draws the world. Reads it, never changes it. */
export class View {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(75, 1, 0.05, 1500);
  /** Hands have their own lens, so a wide view doesn't stretch them. */
  readonly handScene = new Scene();
  readonly handCamera = new PerspectiveCamera(52, 1, 0.01, 10);
  readonly finish: Finish;
  readonly hands = new Hands();
  readonly crowd = new Crowd();
  readonly sparks = new Sparks();
  readonly casts = new Casts(this.sparks);
  readonly thoughts = new Thoughts();
  readonly works = new Works(this.sparks);
  readonly guns = new Guns(this.sparks);
  readonly vehicles = new Vehicles(this.sparks);
  readonly craters: Craters;
  readonly flier = new Flier();
  readonly trials = new Trials(this.sparks);
  /** What moves in the flat of the opening. */
  readonly flat = new FlatRoom(this.sparks);
  readonly rival = new Rival(this.sparks, (at, far, much, life, way) => this.works.lucid.shock(at, far, much, life, way));
  private readonly tokens = new Tokens(this.sparks, this.trials);
  private readonly wake = new Wake(this.sparks);
  /** How much of the city's neon has its color back. */
  readonly neon = new Waking();
  /** How much was asleep in the pictures that windows and puddles mirror. */
  private dulled = 0;
  /** The stands of the place you are in. */
  stands: Stands;
  private readonly places = new Map<Place['boxes'], Stands>();
  private readonly sun = new Sun();
  /** The hour, which only the night city has. Set its `hour` and everything follows. */
  readonly hours = new Day();
  /** What the light was like when the mirrored pictures were taken, and which side of them is taken next. */
  private readonly echoed = new Vector4(-1, 0, 0, 0);
  private echo = 99;
  private readonly stillShade = new Scene();
  private readonly movingShade = new Scene();
  private readonly ray = new Vector3();
  private readonly stages = new Map<string, Stage>();
  private stage: Stage;
  private readonly wet: Mirror;
  private night = false;
  private readonly day = new Group();
  private readonly settings: Settings;
  private size = [0, 0, 0, 0];
  /** How sharp the picture may be right now, 0 to 1. */
  scale = 1;
  /** Called while a look arrives: the step it is at, and how much of that is done, 0 to 1. */
  coming: (step: 'files' | 'shaders' | 'textures', much: number) => void = () => {};
  /** Called before a step that holds up the page. Waits until that can be seen. */
  /** Somebody draws one picture at a time and looks at each, so each has to be finished. */
  still = false;
  holding: (step: 'city' | 'first') => Promise<void> = () => Promise.resolve();
  private stale = true;
  /** The hour has changed since the last picture, and the sun's shadows have moved. */
  private turned = false;
  private shady = false;
  private rest = 0;
  private warmed = false;
  private readonly seen = new Frustum();
  private readonly reach = new Matrix4();
  private open = 1;
  private eyes = 0.62;
  private seconds = -1;
  private pace = 0;
  private air = 0;
  private listen = 0;
  private edge = 0;
  /** Whose hands these are. */
  private worn = 0;
  /** Whether they hold a gun. */
  private gun = false;

  constructor(world: World, settings: Settings, area: Area) {
    this.settings = settings;
    this.renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.info.autoReset = false;
    this.canvas = this.renderer.domElement;
    this.finish = new Finish(this.renderer);
    this.wet = new Mirror(this.renderer);
    this.craters = new Craters(this.renderer, this.sparks);
    this.stage = this.stageOf(area);
    this.day.add(seaMesh(), skyMesh());
    this.stands = new Stands(world.place);
    this.places.set(world.place.boxes, this.stands);
    onlyVisible(this.scene);
    onlyVisible(this.movingShade);
    this.scene.add(...this.stage.standing, this.day, this.stands.group, this.flat.group, this.stage.doors.group, this.crowd.group, this.thoughts.group, this.casts.group, this.works.group, this.guns.group, this.vehicles.group, this.craters.group, this.craters.loose, this.sparks.ink.mesh, this.sparks.mesh, this.wake.group, this.trials.group, this.tokens.group, this.rival.lines.mesh, this.rival.shards.mesh);
    this.stillShade.add(this.stands.shade, this.stage.shade);
    this.stillShade.overrideMaterial = null;
    this.movingShade.overrideMaterial = flat;
    this.hands.root.add(this.guns.held, this.guns.second);
    this.handScene.add(this.hands.root);
    this.movingShade.add(this.crowd.shade, this.vehicles.shade);
  }

  private stageOf(area: Area): Stage {
    const old = this.stages.get(area.id);
    if (old) return old;
    const stage = new Stage(area);
    this.stages.set(area.id, stage);
    return stage;
  }

  /** You are somewhere else now: on the roof across the canal, back from it, or on another map. */
  enter(place: Place, y: number, z: number): void {
    for (const s of this.places.values()) s.group.visible = s.shade.visible = false;
    let stands = this.places.get(place.boxes);
    if (!stands) {
      this.places.set(place.boxes, (stands = new Stands(place)));
      this.scene.add(stands.group);
      this.stillShade.add(stands.shade);
    }
    this.stands = stands;
    standIn(this.stage.area, y, z);
    this.stale = true;
    this.seconds = -1;
  }

  /**
   * How much of the street's own mirror is to be seen, 0 to 1. It costs nearly as much as the picture itself, so it's left out where nothing shows it.
   * Everything wet lies at `wet.y`. Another surface that reads the mirror, such as a river, belongs in here with its height and the way to its nearest place.
   */
  private needsMirror(): number {
    if (this.settings.mirrors === 0) return 0;
    const { camera } = this, high = camera.position.y - this.wet.y;
    // The lowest line of sight, through one of the picture's lower corners. Ground that is farther away than this is haze.
    const low = Math.min(...[-1, 1].map((x) => this.ray.set(x, -1, 0.5).unproject(camera).sub(camera.position).normalize().y));
    if (high < 0 || low > -high / 300) return 0;
    return Math.max(0, Math.min(1, (HIGH[1] - high) / (HIGH[1] - HIGH[0])));
  }

  /** Draws the street once more from under the ground, for everything wet to mirror. */
  private soak(much: number): void {
    const { wetOn, wetPicture, wetMatrix } = wet;
    wetOn.value = 0;
    wetPicture.value = null;
    this.craters.group.visible = false;
    this.stage.lots?.dry();
    // It's small and blurred, so what is small and far off is left out of it, unless the setting asks for everything.
    const few = this.settings.mirrors === 1, { props, city } = this.stage;
    if (few) for (const o of [props, city!.stream, this.crowd]) o?.lighten(true);
    this.wet.draw(this.renderer, this.scene, this.camera);
    if (few) for (const o of [props, city!.stream, this.crowd]) o?.lighten(false);
    this.craters.group.visible = true;
    wetPicture.value = this.wet.picture;
    wetMatrix.value.copy(this.wet.toPicture);
    this.stage.lots?.soak(this.wet.picture, this.wet.toPicture, this.wet.y, this.wet.target.width, this.wet.target.height);
    wetOn.value = much;
  }

  /** Puts on a look, and a map. Everything is fetched first and then changes at once, so it can be called while playing. */
  async wear(id: string, area: Area): Promise<void> {
    const look = lookOf(id);
    const night = look.style === 4;
    const next = this.stageOf(area);
    arriving.begin((much) => this.coming('files', much));
    const [light, , , , , dress, , , lots] = await Promise.all([
      this.sun.load(look, area, next.block.userData.rows as number),
      night ? loadSurfaces(this.renderer, this.settings.detail === 0 || this.settings.pictures === 0 ? 1024 : 2048) : null,
      arriving.of(loadHands(), 5), night ? loadPeople(this.renderer) : null,
      night ? Promise.all([loadThings(area.mile && !area.island ? [...area.props, ...mile().props] : area.props, area.island ? [...ROOM_PROPS, ...ISLAND_PROPS, ...ON_ROOFS, ...BIRDS] : area.mile ? [...ROOM_PROPS, ...ON_SIDEWALKS, ...ON_ROOFS, ...IN_PLACES, ...BIRDS, 'cradle', 'glasslift', ...TOKENS] : [...ROOM_PROPS, ...BANK]), arriving.of(loadFilms(this.settings.detail === 0 ? 0.5 : 1), 4)]) : null,
      // Last, because it thinks for a while before it fetches anything.
      next.dressing.load(look, area),
      area.mile && !area.island ? loadLetters() : null,
      area.island ? loadShopLetters() : null,
      night && area.mile && !area.island ? loadLots(this.renderer, this.settings.detail === 0 || this.settings.pictures === 0 ? 512 : 1024) : null,
    ]);
    await this.holding('city');
    light();
    dress();
    if (next !== this.stage) this.change(next);
    // Over the whole city one sees as far as the smog lets one.
    this.camera.far = area.island ? 9000 : area.mile ? 5200 : 1500;
    this.camera.updateProjectionMatrix();
    paintBlock(look, area, next.block);
    this.finish.wear(look.grade);
    this.finish.enter(area);
    this.night = night;
    if (night) {
      this.furnish(next);
      next.city!.light?.enter();
      if (lots && !next.lots) {
        next.lots = new Lots(lots, { around: next.city!.around, aroundAt: next.city!.aroundAt });
        next.standing.push(next.lots.group);
        const streets = cityHome({ around: next.city!.around, aroundAt: next.city!.aroundAt }), here = next.lots;
        next.entrances = new Entrances(area.entrances ?? [], area.lifts ?? [], (lot) => (lot ? here.home(lot) : streets));
        next.lots.group.add(next.entrances.group);
        this.scene.add(next.lots.group);
      }
      if (next.lots) this.sun.lend(next.lots.flatAir);
      if (area.island && !next.entrances) {
        const streets = cityHome({ around: next.city!.around, aroundAt: next.city!.aroundAt });
        next.entrances = new Entrances([], area.lifts ?? [], () => streets, 420);
        next.standing.push(next.entrances.group);
        this.scene.add(next.entrances.group);
      }
      const towers = [...area.towers.map((t) => ({ x0: t.x - t.w / 2, x1: t.x + t.w / 2, z0: t.z - t.d / 2, z1: t.z + t.d / 2, y1: (t.y ?? 0) + t.h })), ...area.boxes.filter((b) => !b.hidden && !b.clear)];
      this.hours.enter(area, [...next.city!.shapes, ...(next.lots?.shapes ?? []), next.block.geometry], area.island ? [] : area.mile ? [...farBoxes(), ...towers] : towers, this.sun.sky, next.city!.stream?.around);
      const gun = thing('gun')[0];
      if (gun) this.hands.arm(gun);
      this.guns.arm();
      if (area.mile) this.tokens.arm();
      if (area.mile) this.flat.arm();
    }
    this.craters.group.visible = night;
    if (night) this.craters.enter(area, next.block.userData.ground as Ground, next.city?.ground ?? null);
    if (next.city) next.city.group.visible = night;
    if (next.lots) next.lots.group.visible = night;
    next.doors.group.visible = !next.entrances || !night;
    this.day.visible = !night;
    next.doors.paint(look);
    this.eyes = look.eyes;
    this.crowd.forget();
    glassTint.value = new Color(look.skins.glass);
    this.stale = true;
  }

  /** What only the night has: towers, signs, traffic and props. */
  private furnish(stage: Stage): void {
    if (!stage.city) {
      stage.city = new NightCity(this.renderer, stage.area);
      stage.flocks = new Flocks();
      stage.city.group.add(stage.props.group, stage.flocks.group);
      stage.standing.push(stage.city.group);
      this.scene.add(stage.city.group);
    }
    stage.props.fill(stage.area.props, stage.dressing.things, stage.area.sheet.deep, stage.area.rooms);
  }

  /** Builds all of the city that one can see from here at once. */
  settle(): void {
    const stream = this.stage.city?.stream;
    if (!stream) return;
    stream.finish(this.camera.position, this.settings.things);
    if (this.hours.follow(this.camera.position, stream.full, 1e6)) this.turned = true;
  }

  /** Goes to another part of the city and builds what stands there, a little at a time. `says` hears how much of it is done, 0 to 1. */
  async arrive(x: number, y: number, z: number, says: (much: number) => Promise<void>): Promise<void> {
    const stream = this.stage.city?.stream;
    if (!stream) return;
    this.camera.position.set(x, y, z);
    const all = stream.arrive(this.camera.position, this.settings.things, 0);
    for (let left = all; left > 0; left = stream.arrive(this.camera.position, this.settings.things, 50)) await says(1 - left / all);
    await this.stage.lots?.come(this.camera.position, 900);
    if (this.hours.follow(this.camera.position, stream.full, 1e6)) this.turned = true;
  }

  /** What the light is like now, in four numbers. */
  private light(): Vector4 {
    const { dayLow, dayTop, daySun, dayHow } = dayPlain;
    return new Vector4(dayLow.value.r + dayLow.value.b, dayTop.value.g * 2, daySun.value.r * 0.5 + daySun.value.b * 0.5, dayHow.value.y * 0.3);
  }
  private remember(): void {
    this.echoed.copy(this.light());
    this.dulled = dull.value.x;
    this.echo = 99;
  }
  /** What windows and puddles mirror is a picture. When the light has become another, it's taken again, one side in each frame. */
  private keepUp(stage: Stage): void {
    if (this.echo > 11) {
      const now = this.light();
      if (now.clone().sub(this.echoed).length() < 0.02 + now.length() * 0.07 && Math.abs(dull.value.x - this.dulled) < 0.05) return;
      this.echoed.copy(now);
      this.dulled = dull.value.x;
      this.sun.forget();
      stage.lots?.forget();
      this.echo = 0;
    }
    // Each side is another picture of the whole city, so there are frames in between.
    if (++this.rest < [20, 5, 2][this.settings.water]) return;
    this.rest = 0;
    const keep = [...stage.standing, this.day];
    const face = this.echo % 6;
    if (this.echo < 6) stage.lots?.look(this.camera.position, null, 0, this.settings.landmarks, shared.time.value);
    if (this.echo < 6) stage.city!.lookAround(this.renderer, this.scene, keep, [512, 1024, 2048][this.settings.detail], face);
    else this.sun.lookAround(this.renderer, this.scene, keep, false, face);
    this.echo++;
  }

  /** One map goes, another comes. */
  private change(next: Stage): void {
    this.scene.remove(...this.stage.standing, this.stage.doors.group);
    this.stillShade.remove(this.stage.shade);
    this.stage = next;
    this.scene.add(...next.standing, next.doors.group);
    this.stillShade.add(next.shade);
    next.dressing.enter();
  }

  /** Waits until the card has drawn everything it was given. */
  async drawn(): Promise<void> {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!done) return;
    for (let tries = 0; tries < 4000; tries++) {
      if (gl.isContextLost() || gl.getSyncParameter(done, gl.SYNC_STATUS) === gl.SIGNALED) break;
      await rest(15);
    }
    gl.deleteSync(done);
  }

  /** Whether a look and a map are here already, so that changing to them takes no time. */
  has(id: string, area: Area): boolean {
    return this.stages.has(area.id) && (lookOf(id).style !== 4 || this.stages.get(area.id)!.city !== null);
  }

  /**
   * Builds everything the first picture and a cast will need, seen or not. Otherwise the first one of each stutters, and the first picture
   * holds up the page for seconds. Call it after everybody in the world was drawn once without paint. `calmly` leaves the page time to move.
   */
  async warm(calmly: boolean): Promise<void> {
    const { stage, renderer, camera } = this;
    if (this.night) {
      stage.props.update(camera.position, null, 0, 0.004);
      stage.city!.look(camera.position);
      this.seen.setFromProjectionMatrix(this.reach.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      stage.city!.stream?.update(camera.position, this.seen, this.wet.y, this.settings.things, shared.time.value, 0);
      stage.lots?.look(camera.position, null, this.wet.y, this.settings.landmarks, 0);
    }
    renderer.setRenderTarget(this.finish.frame);
    const early = this.warmed ? [] : this.works.warm();
    this.warmed = true;
    this.scene.add(...early);
    renderer.compile(this.scene, camera);
    this.scene.remove(...early);
    renderer.compile(this.handScene, this.handCamera);
    const rooms = this.night && this.settings.rooms > 0 && stage.city ? stage.city.rooms.warm(renderer, camera) : [];
    renderer.setRenderTarget(null);
    if (!calmly) return;
    // The card's driver builds shaders beside the page, and says which are done.
    const programs = (renderer.info.programs ?? []) as unknown as { isReady(): boolean }[];
    for (let tries = 0; tries < 1200; tries++) {
      const ready = programs.filter((p) => p.isReady()).length;
      this.coming('shaders', ready / programs.length);
      if (ready === programs.length) break;
      await rest(50);
    }
    const all = [...texturesOf([this.scene, this.handScene, ...rooms])];
    let since = performance.now();
    for (const [i, t] of all.entries()) {
      renderer.initTexture(t);
      if (performance.now() - since < 30) continue;
      this.coming('textures', i / all.length);
      await rest(0);
      since = performance.now();
    }
    this.coming('textures', 1);
  }

  /** How much of the light map's work is still to do. Called once a frame before drawing. */
  private fit(): void {
    sampled(this.wet.target, this.settings.msaa);
    const [w, h] = [innerWidth, innerHeight];
    const ratio = Math.min(devicePixelRatio, [1, 1.5, 2][this.settings.detail]) * (this.settings.detail === 0 ? 0.8 : 1) * this.scale;
    const fine = ratio * this.finish.larger;
    const size = [w, h, ratio, fine, this.settings.water];
    if (size.every((v, i) => v === this.size[i])) return;
    this.size = size;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.finish.resize(Math.round(w * fine), Math.round(h * fine));
    this.wet.scale = [0.4, 0.6, 0.8][this.settings.detail] * [0.75, 1, 1.25][this.settings.water];
    this.wet.resize(Math.round(w * ratio), Math.round(h * ratio));
    this.camera.aspect = this.handCamera.aspect = w / h;
  }

  /** What a tick did. Call it after every one. */
  happen(world: World): void {
    this.casts.happen(world, world.happened, this.hands, this.crowd);
    this.works.happen(world, world.happened, this.hands, this.crowd, this.casts);
    this.wake.happen(world, this.casts);
    this.trials.happen(world, this.casts);
    this.rival.happen(world, this.crowd, this.casts);
    this.tokens.happen(world, this.casts);
    this.guns.happen(world, world.happened, this.hands, this.crowd, this.casts);
    this.vehicles.happen(world, this.crowd, this.casts);
    this.craters.happen(world, this.casts, this.night);
  }

  /** The world starts over. */
  reset(): void {
    this.casts.reset();
    this.works.reset();
    this.guns.reset();
    this.vehicles.reset();
    this.craters.reset();
    this.sparks.reset();
    this.wake.reset();
    this.trials.reset();
    this.rival.reset();
    this.tokens.reset();
    this.thoughts.reset();
  }

  /** Behind somebody's eyes you see their hands. */
  private skin(world: World): void {
    const who = world.powers.ride?.who ?? 0;
    if (who === this.worn) return;
    this.worn = who;
    this.gun = who > 0 && world.people[who - 1].kind.gun;
    const paints = who > 0 ? figureOf(world.people[who - 1]).paints : null;
    for (const h of [this.hands.left, this.hands.right]) h.wear(paints?.[2].color, paints?.[0].color, paints?.[1].color);
  }

  /** Who is home behind the windows close by, for those who hear them. */
  neighbors(reach: number): Neighbor[] {
    return this.night && this.settings.rooms > 0 ? this.stage?.city?.rooms.neighbors(this.camera.position, reach) ?? [] : [];
  }

  /** How badly the picture breaks up, 0 to 1: src/app/signal.ts. */
  broken = 0;

  /** Without `paint` everything moves on and nothing is drawn, for tools that skip ahead. */
  draw(world: World, eyes: Eyes, seconds: number, part = 1, listening = false, paint = true): void {
    this.finish.use(this.settings);
    this.fit();
    clouds.length = warps.length = 0;
    // While the world is slow, your eyes are as quick as ever, and your hands nearly.
    const quick = 1 / pace(world);
    tempo.hand = world.arm.shelves ? quick : Math.min(3, quick);
    shared.time.value = seconds;
    tread(world.player, Math.floor(world.player.strode / 0.95), seconds, eyes.yaw);
    for (const p of world.people) if (!p.kind.flies) tread(p, Math.floor(p.steps), seconds, p.yaw);
    rings.waterSamples.value = [6, 14, 24][this.settings.water];
    this.finish.mood.time.value = seconds;
    this.camera.layers[this.settings.smoke === 0 ? 'enable' : 'disable'](FLAT);
    // The setting names the width of the view on an ordinary screen, which is what players compare. A wider one shows more at the sides, and never less above and below.
    const wide = (this.settings.fov * Math.PI) / 180;
    this.camera.fov = (2 * Math.atan(Math.tan(wide / 2) / Math.max(1.2, Math.min(16 / 9, this.camera.aspect))) * 180) / Math.PI + (eyes.rush ?? 0) * [6, 16, 26][this.settings.flash] + (eyes.wide ?? 0);
    this.camera.position.set(eyes.x, eyes.y, eyes.z);
    const rattle = this.casts.mood(this.settings).shake * 0.012;
    this.camera.rotation.set(eyes.pitch + Math.sin(seconds * 71) * rattle, eyes.yaw + Math.sin(seconds * 83) * rattle, eyes.roll, 'YXZ');
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    const lots = this.night ? this.stage.lots : null;
    this.wet.y = wet.wetLevel.value = lots?.floor(this.camera.position) ?? this.stage.area.wet(eyes.y, eyes.z, eyes.x);
    this.handCamera.updateProjectionMatrix();
    // Eyes take a moment to get used to a dim room. They never quite make it look like noon.
    // The air over the real city is far clearer than over the one that drowns in smog.
    this.hours.course = this.stage.area.island ? ISLAND_COURSE : COURSE;
    // It has rained there not long ago at night. By day its streets are dry.
    tidy.value = this.stage.area.island ? 1 : 0;
    wet.soaked.value = this.stage.area.island ? 0.6 - 0.56 * Math.min(1, dayPlain.dayHow.value.x) : 1;
    this.hours.smog = (this.stage.area.island ? [0.1, 0.24, 0.7] : [0.5, 1, 1.8])[this.settings.smog];
    if (this.hours.level !== this.settings.shade) [this.hours.level, this.turned] = [this.settings.shade, true];
    if (this.hours.turn(this.night)) this.turned = true;
    const { x: day, y: lamps } = dayPlain.dayHow.value;
    const dim = (lots?.lit(this.camera.position) ? 0.37 : this.sun.brightness(eyes.x, eyes.y, eyes.z)) * (1 - day * (1 - lamps)) + this.hours.brightness(eyes.x, eyes.y, eyes.z);
    const want = Math.max(this.eyes * 1.45 * (1 - day) + 1.15 * day, Math.min(this.night ? 2.6 : 1.9, this.eyes / Math.max(this.night ? 0.08 : 0.12, dim)));
    const passed = Math.max(0, Math.min(0.1, seconds - this.seconds));
    this.neon.update(passed, seconds, this.seconds < 0 || this.stale);
    this.open += (want - this.open) * (this.seconds < 0 ? 1 : 1 - Math.exp(-passed * quick * 2.2));
    this.seconds = seconds;
    const me = world.player;
    this.pace += (Math.min(1, Math.hypot(me.vx, me.vz) / 5) * (me.grounded ? 1 : 0) - this.pace) * Math.min(1, passed * 9);
    this.air += ((me.grounded ? 0 : Math.max(-1, Math.min(1, -me.vy / 8))) - this.air) * Math.min(1, passed * 9);
    this.hands.update(passed * tempo.hand, this.camera, eyes, { stride: eyes.stride ?? 0, pace: this.pace, air: this.air, low: eyes.low ?? me.low, health: me.health }, seconds, this.settings);
    this.handCamera.position.copy(this.camera.position);
    this.handCamera.quaternion.copy(this.camera.quaternion);
    this.finish.mood.open.value = this.open;
    const { stage } = this;
    stage.doors.update(world.space.doors);
    stage.entrances?.update(world, this.camera.position, LOT_LEVELS[this.settings.landmarks].reach, passed);
    const body = me.gone ? undefined : eyes.body;
    if (body) this.flier.update(me, body, eyes.yaw, eyes.pitch, passed);
    else this.flier.rest();
    this.crowd.update(world, part, seconds, this.camera.position, body?.shown ? this.flier : undefined, this.night ? this.seen : undefined);
    this.vehicles.update(world, this.crowd, this.camera, passed, part, seconds);
    const { palms } = this.flier;
    [this.hands.left.afar, this.hands.right.afar] = body ? palms : [null, null];
    this.wake.update(world, body?.shown ? palms : null, this.camera, passed, seconds, this.settings.rush);
    this.tokens.update(world, this.camera, passed, part, seconds);
    this.trials.update(world, this.camera, passed, part, seconds, this.settings.guide > 0, this.settings.ghost > 0, body ?? null);
    // With the basic powers the button slows time and reads nobody.
    this.listen += ((listening && !world.powers.basic ? 1 : 0) - this.listen) * (1 - Math.exp(-passed * quick * 12));
    this.rival.update(world, this.crowd, this.casts, this.camera, passed, seconds);
    this.casts.update(world, this.hands, this.crowd, this.camera, passed, part, listening, this.works, this.guns, seconds, [0.6, 1, 1.15][this.settings.bob]);
    this.hands.left.root.visible = this.hands.right.root.visible = !world.powers.echo && !body && !me.gone && !eyes.bare;
    this.hands.gun.visible = this.gun && !this.works.busy('right');
    this.works.update(world, this.hands, this.crowd, this.casts, this.camera, passed, seconds, { ...STILL, yaw: eyes.yaw, pitch: eyes.pitch, help: 0.07 }, part);
    this.guns.update(world, this.hands, this.crowd, this.camera, passed, part, this.settings, this.works.busy('right'), !this.works.busy('left') && !this.works.pose(world, 'left'));
    this.flat.update(world, this.camera.position, this.stage.area.mile && this.night ? passed : -1);
    this.craters.use(this.settings.damage);
    this.craters.update(world.space, passed);
    this.sparks.much = [0.3, 1, 2.2][this.settings.sparks];
    const film = this.finish.mood.film.value;
    level.value = film > 0 ? Math.min(2, 1.2 / (film * this.open)) : 1;
    this.sparks.inky = [0, 0.4, 0.9][this.settings.ink];
    this.sparks.update(seconds, this.hands.left.palm(new Vector3()), this.hands.right.palm(new Vector3()));
    this.stands.update(world, this.camera, passed, seconds);
    this.skin(world);
    this.thoughts.update(world, this.crowd, this.camera, passed, seconds, this.listen, this.settings.known > 0);
    const { mood } = this.finish;
    // In slow time the look of it takes the place of the listening one.
    const { slow } = world.powers;
    mood.slow.value = slow;
    mood.listen.value = this.listen * (1 - slow * 0.55);
    this.finish.broken = this.broken * [0, 0.85, 1.15][this.settings.bend];
    this.finish.warp(this.camera, [0.35, 1, 1.5][this.settings.bend]);
    // What you carry stands at the edge of your eyes.
    const { carry } = world.powers;
    this.edge += ((carry ? 0.2 + 0.25 * Math.min(1, carry.much) : 0) - this.edge) * (1 - Math.exp(-passed * 5));
    mood.edge.value = this.edge * (this.night ? 0.35 : 1) * [0.5, 1, 1.5][this.settings.flash];
    mood.bend.value = this.edge * (carry?.what === 'fear' || carry?.what === 'anger' ? 1.6 : 0.7) * [0, 0.6, 1.8][this.settings.bend];
    if (carry) mood.tint.value.setHex(FEELING[carry.what].color);
    mood.flash.value = this.casts.mood(this.settings).flash;
    // Ink comes in from the side the last bullet came from, and stays while you are badly hurt.
    const since = (world.tick - me.hurtAt) / 60;
    const worn = 1 - me.health / 100;
    const [s, c] = [Math.sin(eyes.yaw), Math.cos(eyes.yaw)];
    mood.ink.value.set(-(me.hurtX * c - me.hurtZ * s), me.hurtX * s + me.hurtZ * c, me.gone ? 0.42 * Math.exp(-since * 0.8) : Math.max(worn * 0.34, 0.32 * Math.exp(-since * 2.4) * (me.hurtAt > 0 ? 1 : 0)), 0.8 * Math.exp(-since * 0.9));
    // And before the shot, from the side of whoever aims at you from where you can't see.
    for (const p of world.people) {
      if (p.gun.phase !== 'aim' && p.gun.phase !== 'fire') continue;
      if (me.gone || Math.hypot(p.gun.x - me.x, p.gun.z - me.z) > 2) continue;
      const [dx, dz] = [p.x - me.x, p.z - me.z];
      const [side, ahead] = [dx * c - dz * s, -dx * s - dz * c];
      if (Math.abs(Math.atan2(side, ahead)) < wide / 2) continue;
      const much = 0.1 + 0.22 * (p.gun.phase === 'fire' ? 1 : Math.max(0, 1 - p.gun.t / AIM)) ** 2;
      if (much > mood.ink.value.z) mood.ink.value.set(side, ahead, much, 1.1);
    }
    if (!paint) return;
    this.renderer.info.reset();
    Bones.moved();
    const { stream } = stage.city ?? {};
    if (stream && this.hours.follow(this.camera.position, stream.full)) this.turned = true;
    if (this.night && this.turned) {
      this.hours.cast(this.renderer);
      if (this.sun.follow(this.hours)) this.shady = true;
      this.turned = false;
    }
    if (this.stale || this.shady) this.sun.drawStill(this.renderer, this.stillShade);
    this.shady = false;
    // Things can have one parent, so doors visit the shadow scene and come back.
    this.movingShade.add(stage.doors.group);
    this.sun.drawMoving(this.renderer, this.movingShade);
    this.scene.add(stage.doors.group);
    // Cars come and go by the rules' own clock, since those that have landed are solid.
    const now = world.sky + (world.tick + part) * DT;
    // A train's walls are where the rules had them when they last moved whoever is in it, and that's between two and one ticks ago.
    stage.city?.level(this.settings.towers);
    stage.city?.rooms.level(this.settings.rooms);
    stage.city?.rooms.off();
    stage.city?.update(seconds);
    stage.city?.streets(world.street.time + (world.street.held && world.place.streets?.rests(world.street.time) ? 0 : part * DT), world.place.streets !== undefined);
    // Smog lies on the ground. Seen from above, less of it is in the way.
    if (stage.area.mile) everywhere.thick.value = this.sun.thick * smog(eyes.y);
    const moved = standIn(stage.area, eyes.y, eyes.z);
    // Mirrors are far smaller than the screen, so what stands in them wears small pictures.
    const first = this.stale;
    wardrobe.plain();
    if (this.stale || moved) {
      if (this.night) stage.props.update(this.camera.position, null, 0, [0.012, 0.008, 0.004][this.settings.detail]);
      if (this.night) stage.city!.look(this.camera.position);
      if (this.night) stage.lots?.look(this.camera.position, null, 0, this.settings.landmarks, seconds);
      if (this.night) stage.city!.traffic.update(now, this.camera.position, null, 0, this.settings.traffic);
      const keep = [...stage.standing, this.day];
      if (this.night && this.stale) stage.city!.lookAround(this.renderer, this.scene, keep, [512, 1024, 2048][this.settings.detail]);
      this.sun.lookAround(this.renderer, this.scene, keep, this.stale);
      if (this.stale) this.remember();
    } else if (this.night) this.keepUp(stage);
    this.stale = false;
    Bones.moved();
    if (this.night) {
      this.seen.setFromProjectionMatrix(this.reach.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
      // Without the second picture of the city, nothing is kept for it either: the ground it would be mirrored in lies far out of sight.
      const mirrors = this.needsMirror();
      lighter.on = this.settings.bodies === 0;
      const under = mirrors ? this.wet.y : -1e9;
      stage.props.update(this.camera.position, this.seen, under, [0.006, 0.0025, 0.001][this.settings.things]);
      stage.city!.look(this.camera.position, this.seen, under);
      stage.flocks?.update(world.birds, this.camera.position, this.seen, (part - 1) * DT);
      stage.city!.traffic.update(now, this.camera.position, this.seen, under, this.settings.traffic);
      setTraffic(this.settings.traffic);
      stage.city!.stream?.update(this.camera.position, this.seen, under, this.settings.things, shared.time.value, now - 2 * DT);
      if (stage.lots) {
        stage.lots.enter(this.renderer, this.scene, [...stage.standing, this.day], this.camera.position, this.settings.landmarks, seconds);
        stage.lots.look(this.camera.position, this.seen, under, this.settings.landmarks, seconds);
      }
      if (mirrors) this.soak(mirrors);
      else {
        wet.wetOn.value = 0;
        stage.lots?.dry();
      }
      wardrobe.settle(ROOM[this.settings.pictures], first || this.still);
      stage.city!.rooms.draw(this.renderer, this.camera, this.finish.frame.width, this.finish.frame.height, seconds);
      // The second picture has just worked out where everything stands, and nothing has moved since.
      this.scene.matrixWorldAutoUpdate = !mirrors;
    }
    // From a few districts away the crossing is its towers, which are drawn with the city's. What mirrors it still needs the rest.
    const away = !!stage.area.mile && !stage.area.island && Math.hypot(this.camera.position.x, this.camera.position.z) > FAR_OFF;
    const near = away ? [stage.block, stage.dressing.group, stage.standing[2], stage.props.group, stage.doors.group].filter((o) => o.visible) : [];
    for (const o of near) o.visible = false;
    this.finish.render(this.scene, this.camera, this.handScene, this.handCamera);
    this.scene.matrixWorldAutoUpdate = true;
    for (const o of near) o.visible = true;
  }
}