import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';

/** What an art approach gets. It fills the scene, and may replace the way it is drawn altogether. */
export interface Stage {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  /** Says how far loading is, 0 to 1. */
  progress(much: number): void;
}

export interface Art {
  /** Called before every frame, with seconds since the start. */
  update?(seconds: number, camera: PerspectiveCamera): void;
  /** Takes over drawing from the shared finish in stage.ts. */
  draw?(seconds: number): void;
  resize?(width: number, height: number): void;
  dispose?(): void;
}

export interface Approach {
  id: string;
  name: string;
  /** One line on how things are made here. */
  how: string;
  load(): Promise<{ build(stage: Stage): Promise<Art> }>;
}

/** Each approach is its own download, and only loads when it's looked at. */
export const APPROACHES: Approach[] = [
  { id: 'clay', name: 'Clay', how: 'Bare shapes, to see sizes', load: () => import('./art/clay/index.ts') },
  { id: 'grow', name: 'Grown', how: 'Nothing is downloaded. The graphics card makes every surface and lights it at the start', load: () => import('./art/grow/index.ts') },
  { id: 'scan', name: 'Scanned', how: 'Photographed surfaces and rooms, scanned props and a measured human body', load: () => import('./art/scan/index.ts') },
  { id: 'forge', name: 'Forged', how: 'Real objects rebuilt in Blender by script, their light baked by Cycles', load: () => import('./art/forge/index.ts') },
];
