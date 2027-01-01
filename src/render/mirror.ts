import { DepthTexture, FramebufferTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, RGBAFormat, WebGLRenderTarget, type PerspectiveCamera, type RawShaderMaterial, type Scene, type Texture, type WebGLRenderer } from 'three';
import { Press } from '../lab/art/grow/surfaces.ts';
import { Wet } from '../lab/wet.ts';

/** How many times the picture is halved. The last one is a smear. */
const LEVELS = 8;

/**
 * The street seen from under the water, ready to be blurred. Its edges are smoothed like the picture's own. Then it's made softer and
 * smaller step by step, and every step also keeps how far away things are (one over the distance), because what touches the water
 * stays sharp in it and what is high above blurs.
 */
export class Mirror extends Wet {
  /** Color, and one over the way from the eye. */
  picture: Texture | null = null;
  private readonly press: Press;
  private readonly back = { value: new Matrix4() };
  private readonly from = { value: null as Texture | null };
  private readonly first: RawShaderMaterial;
  private readonly next: RawShaderMaterial;
  private levels: WebGLRenderTarget[] = [];

  constructor(renderer: WebGLRenderer) {
    super(0, new WebGLRenderTarget(8, 8, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(8, 8), minFilter: LinearFilter, magFilter: LinearFilter }));
    // What a wave shows from just outside the picture has to be there.
    this.margin = 1.12;
    this.press = new Press(renderer);
    this.first = Press.shader(/* glsl */ `out vec4 o; uniform sampler2D from, depth; uniform mat4 back;
      void main() {
        vec3 c = texture(from, u).rgb;
        if (!(dot(c, vec3(1.0)) < 1e4)) c = vec3(0.0);
        float d = texture(depth, u).r;
        vec4 p = back * vec4(vec3(u, d) * 2.0 - 1.0, 1.0);
        o = vec4(min(c, vec3(16.0)), d >= 1.0 ? 0.0 : 1.0 / max(length(p.xyz / p.w), 0.1));
      }`, { from: { value: this.target.texture }, depth: { value: this.target.depthTexture }, back: this.back });
    this.next = Press.shader(/* glsl */ `out vec4 o; uniform sampler2D from;
      void main() {
        // A soft bell of 16 taps. Plain halving leaves squares, and a sign in the water would have stairs again.
        vec2 px = 1.0 / vec2(textureSize(from, 0));
        vec4 sum = vec4(0.0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) sum += texture(from, u + vec2(x, y) * 1.35 * px) * float((2 - abs(x)) * (2 - abs(y)));
        o = sum / 16.0;
      }`, { from: this.from });
  }

  override resize(width: number, height: number): void {
    super.resize(width, height);
    const { width: w, height: h } = this.target;
    if (this.levels[0]?.width === w && this.levels[0].height === h) return;
    for (const t of this.levels) t.dispose();
    this.picture?.dispose();
    const many = Math.min(LEVELS, Math.floor(Math.log2(Math.min(w, h))) + 1);
    this.levels = Array.from({ length: many }, (_, i) => new WebGLRenderTarget(Math.max(1, w >> i), Math.max(1, h >> i), { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }));
    const all = new FramebufferTexture(w, h);
    all.format = RGBAFormat;
    all.type = HalfFloatType;
    all.minFilter = LinearMipmapLinearFilter;
    all.magFilter = LinearFilter;
    this.picture = all;
  }

  override draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
    super.draw(renderer, scene, camera);
    const old = renderer.getRenderTarget();
    this.back.value.copy(this.eye.projectionMatrixInverse);
    this.levels.forEach((level, i) => {
      if (i > 0) this.from.value = this.levels[i - 1].texture;
      this.press.run(i > 0 ? this.next : this.first, level);
      renderer.setRenderTarget(level);
      renderer.copyFramebufferToTexture(this.picture as FramebufferTexture, null, i);
    });
    renderer.setRenderTarget(old);
  }
}
