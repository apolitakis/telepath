import type { Ctx } from './synth.ts';

export interface Ears { x: number; y: number; z: number; yaw: number }
/** A place seen from the ears: to the right, up and behind, in meters. */
export interface Spot { x: number; y: number; z: number }

/** Yaw 0 looks toward -z and grows to the left, as the player's does. */
export function seenFrom(ears: Ears, x: number, y: number, z: number): Spot {
  const [dx, dz] = [x - ears.x, z - ears.z];
  const [c, s] = [Math.cos(ears.yaw), Math.sin(ears.yaw)];
  return { x: dx * c - dz * s, y: y - ears.y, z: dx * s + dz * c };
}

/** Places a sound around the head, so front and back differ on headphones. Loudness is up to whoever calls. */
export function panner(ctx: Ctx, at: Spot): PannerNode {
  const node = ctx.createPanner();
  node.panningModel = 'HRTF';
  node.rolloffFactor = 0;
  const to = onSphere(at);
  node.positionX.value = to.x;
  node.positionY.value = to.y;
  node.positionZ.value = to.z;
  return node;
}

/** Only the direction matters. Right on top of the ears there is none, so it leans to the front. */
export function onSphere({ x, y, z }: Spot): Spot {
  const far = Math.hypot(x, y, z);
  const near = Math.max(0, 1 - far / 0.6);
  const l = Math.hypot(x, y, z - near) || 1;
  return { x: x / l, y: y / l, z: (z - near) / l };
}
