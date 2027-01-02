import { GLSL3, Mesh, ShaderMaterial, type IUniform } from 'three';
import type { IslandHouse } from '../../../content/island/index.ts';
import { base } from '../../../lab/art/grow/glass.ts';
import { Kit } from '../../../lab/art/grow/kit.ts';
import type { Landmark } from './common.ts';

/** The crowns that show from any distance: flat colors, floodlight at night, and on glass the sky and some lit floors. */
export const crownPaint = (uniforms: Record<string, IUniform>): ShaderMaterial => new ShaderMaterial({
  glslVersion: GLSL3, uniforms,
  vertexShader: /* glsl */ `
    in vec4 pen, tint;
    out vec3 vWorld, vN;
    flat out vec4 vTint;
    flat out float vGlow;
    void main() {
      vWorld = position; vN = normal; vTint = tint; vGlow = pen.w;
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0);
    }`,
  fragmentShader: /* glsl */ `${base(true)}
    in vec3 vWorld, vN;
    flat in vec4 vTint;
    flat in float vGlow;
    void main() {
      vec3 n = normalize(vN), from, mean, light = lit(vWorld, n, from, mean);
      light += sunOn(vWorld, n);
      vec3 own = pow(vTint.rgb, vec3(2.2)), c = own * light;
      if (vTint.a > 0.5) {
        vec3 look = normalize(vWorld - cameraPosition), back = reflect(look, n);
        // Glass: its own tint in the light, and over it the sky it mirrors, more of it along the surface.
        float graze = pow(1.0 - abs(dot(look, n)), 4.0);
        c = c * 0.6 + (dayHow.x > 0.0 ? daySmog(back) * (0.3 + 0.6 * graze) * (own * 1.5 + 0.35) : vec3(0.012, 0.016, 0.025));
        float floor_ = floor(vWorld.y / 4.0), bay = floor((vWorld.x + vWorld.z) / 7.0);
        float on = fract(sin(floor_ * 12.99 + bay * 78.23) * 43758.5);
        c += vec3(1.0, 0.82, 0.55) * step(0.72, on) * 0.12 * (1.0 - dayHow.x) * step(0.3, fract(vWorld.y / 4.0));
      }
      c += own * vGlow * mix(0.22, 0.02, dayHow.x);
      result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
    }`,
});

export function crownMesh(h: IslandHouse, how: Landmark, paint: ShaderMaterial): Mesh | null {
  if (!how.crown) return null;
  const kit = new Kit();
  kit.put(h.x, 0, h.z, 0, () => how.crown!(kit, h));
  return new Mesh(kit.geometry(), paint);
}
