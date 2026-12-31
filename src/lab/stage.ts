import { AgXToneMapping, HalfFloatType, PCFShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Approach, Art } from './art.ts';

/** Draws one approach. Light may be brighter than white until the very end, so signs bleed and colors roll off softly. */
export class Theater {
  readonly renderer = new WebGLRenderer({ powerPreference: 'high-performance', antialias: false });
  readonly camera = new PerspectiveCamera(70, 1, 0.05, 1500);
  scene = new Scene();
  art: Art | null = null;
  private composer: EffectComposer | null = null;
  private turn = 0;

  constructor() {
    this.renderer.toneMapping = AgXToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.info.autoReset = false;
  }

  /** True when it's up, false when another one was asked for meanwhile. */
  async show(approach: Approach, progress: (much: number) => void): Promise<boolean> {
    const turn = ++this.turn;
    const { build } = await approach.load();
    if (turn !== this.turn) return false;
    this.art?.dispose?.();
    this.art = null;
    const scene = new Scene();
    const art = await build({ renderer: this.renderer, scene, camera: this.camera, progress });
    if (turn !== this.turn) return false;
    [this.scene, this.art] = [scene, art];
    const composer = new EffectComposer(this.renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, this.camera));
    composer.addPass(new UnrealBloomPass(new Vector2(1, 1), 0.42, 0.75, 0.9));
    composer.addPass(new OutputPass());
    this.composer?.dispose();
    this.composer = composer;
    this.resize(innerWidth, innerHeight, Math.min(devicePixelRatio, 2));
    return true;
  }

  resize(width: number, height: number, ratio: number): void {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.art?.resize?.(width * ratio, height * ratio);
  }

  draw(seconds: number): void {
    if (!this.art) return;
    this.renderer.info.reset();
    this.art.update?.(seconds, this.camera);
    if (this.art.draw) this.art.draw(seconds);
    else this.composer!.render();
  }
}
