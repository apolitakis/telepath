import { Color, Mesh, PerspectiveCamera, Scene, WebGLRenderer, type Object3D } from 'three';
import type { Settings } from '../app/settings.ts';
import type { World } from '../sim/world.ts';
import { blockMesh, flat, paintBlock } from './block.ts';
import { Dressing } from './dressing.ts';
import { Finish } from './finish.ts';
import { lookOf, shared, Sun } from './light.ts';
import { Doors, glassMesh, glassTint } from './props.ts';
import { seaMesh, skyMesh } from './sky.ts';

/** Where the eyes are this frame, between two ticks. */
export interface Eyes {
  x: number; y: number; z: number;
  yaw: number; pitch: number; roll: number;
}

/** Draws the world. Reads it, never changes it. */
export class View {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(75, 1, 0.05, 900);
  /** Hands have their own lens, so a wide view doesn't stretch them. */
  readonly handScene = new Scene();
  readonly handCamera = new PerspectiveCamera(52, 1, 0.01, 10);
  readonly finish: Finish;
  private readonly sun = new Sun();
  private readonly stillShade = new Scene();
  private readonly movingShade = new Scene();
  private readonly doors: Doors;
  private readonly dressing = new Dressing();
  /** What never moves, and so shows in mirrors. */
  private readonly standing: Object3D[];
  private readonly settings: Settings;
  private size = [0, 0, 0];
  private stale = true;
  private open = 1;
  private seconds = -1;

  constructor(world: World, settings: Settings) {
    this.settings = settings;
    this.renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.info.autoReset = false;
    this.canvas = this.renderer.domElement;
    this.finish = new Finish(this.renderer);
    const { boxes } = world.place;
    const block = blockMesh(boxes);
    this.doors = new Doors(world.space.doors);
    this.standing = [block, this.dressing.group, seaMesh(), skyMesh(), glassMesh(boxes)];
    this.scene.add(...this.standing, this.doors.group);
    const blockShade = new Mesh(block.geometry, flat);
    blockShade.frustumCulled = false;
    this.stillShade.add(blockShade, this.dressing.shade);
    this.stillShade.overrideMaterial = null;
    this.movingShade.overrideMaterial = flat;
  }

  async wear(id: string): Promise<void> {
    const look = lookOf(id);
    paintBlock(look);
    this.doors.paint(look);
    glassTint.value = new Color(look.skins.glass);
    await Promise.all([this.sun.shine(look), this.dressing.wear(look)]);
    this.stale = true;
  }

  /** How much of the light map's work is still to do. Called once a frame before drawing. */
  private fit(): void {
    const [w, h] = [innerWidth, innerHeight];
    const ratio = Math.min(devicePixelRatio, [1, 1.5, 2][this.settings.detail]) * (this.settings.detail === 0 ? 0.8 : 1);
    if (this.size[0] === w && this.size[1] === h && this.size[2] === ratio) return;
    this.size = [w, h, ratio];
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.finish.resize(Math.round(w * ratio), Math.round(h * ratio));
    this.camera.aspect = this.handCamera.aspect = w / h;
  }

  draw(world: World, eyes: Eyes, seconds: number): void {
    this.fit();
    shared.time.value = seconds;
    this.finish.mood.time.value = seconds;
    this.finish.use(this.settings);
    // The setting names the width of the view, which is what players compare.
    const wide = (this.settings.fov * Math.PI) / 180;
    this.camera.fov = (2 * Math.atan(Math.tan(wide / 2) / Math.max(1.2, this.camera.aspect)) * 180) / Math.PI;
    this.camera.position.set(eyes.x, eyes.y, eyes.z);
    this.camera.rotation.set(eyes.pitch, eyes.yaw, eyes.roll, 'YXZ');
    this.camera.updateProjectionMatrix();
    this.handCamera.updateProjectionMatrix();
    // Eyes take a moment to get used to a dim room. They never quite make it look like noon.
    const dim = this.sun.brightness(eyes.x, eyes.y, eyes.z);
    const want = Math.max(0.9, Math.min(1.9, 0.62 / Math.max(0.12, dim)));
    const passed = Math.max(0, Math.min(0.1, seconds - this.seconds));
    this.open += (want - this.open) * (this.seconds < 0 ? 1 : 1 - Math.exp(-passed * 2.2));
    this.seconds = seconds;
    this.finish.mood.open.value = this.open;
    this.doors.update(world.space.doors);
    this.renderer.info.reset();
    if (this.stale) this.sun.drawStill(this.renderer, this.stillShade);
    // Things can have one parent, so doors visit the shadow scene and come back.
    this.movingShade.add(this.doors.group);
    this.sun.drawMoving(this.renderer, this.movingShade);
    this.scene.add(this.doors.group);
    if (this.stale) this.sun.lookAround(this.renderer, this.scene, this.standing);
    this.stale = false;
    this.finish.render(this.scene, this.camera, null, this.handCamera);
  }
}
