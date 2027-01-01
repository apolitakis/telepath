import { Skeleton } from 'three';

/**
 * A skeleton that is worked out once for the mirror in the street and the picture itself, since nobody moves between the two. Three.js does it again
 * for every picture, which on a street full of people was a quarter of a frame's work.
 */
export class Bones extends Skeleton {
  private static pose = 0;
  private done = -1;

  /** Call when bones may have moved since the last picture. */
  static moved(): void { Bones.pose++; }

  override update(): void {
    if (this.done === Bones.pose) return;
    this.done = Bones.pose;
    super.update();
  }
}
