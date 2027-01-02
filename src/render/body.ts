import { Color, FrontSide, ShaderMaterial, Vector4, type IUniform } from 'three';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** How one paint on a body looks: its color, and how it takes light. */
export interface Paint {
  color: number;
  /** 0 cloth, 1 lacquer. */
  shine?: number;
  /** 0 smooth, 1 woven, 2 skin, 3 metal. */
  stuff?: 0 | 1 | 2 | 3;
  /** Gives off light of its own. */
  glow?: number;
}
export const PAINTS = 6;

const SKIN = /* glsl */ `
  attribute vec3 paint;
  varying vec3 vPlace, vNormal, vOwn, vRest;
  varying vec3 vPaint;
  #include <skinning_pars_vertex>
  void main() {
    #include <skinbase_vertex>
    vec3 objectNormal = normal;
    #include <skinnormal_vertex>
    vec3 transformed = position;
    #include <skinning_vertex>
    vec4 p = modelMatrix * vec4(transformed, 1.0);
    vPlace = p.xyz;
    vOwn = position;
    vRest = normal;
    vPaint = paint;
    vNormal = mat3(modelMatrix) * objectNormal;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
  }`;

const GRAIN = /* glsl */ `
  float speck(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float grain(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(mix(mix(speck(i), speck(i + e.yxx), f.x), mix(speck(i + e.xyx), speck(i + e.yyx), f.x), f.y),
               mix(mix(speck(i + e.xxy), speck(i + e.yxy), f.x), mix(speck(i + e.xyy), speck(i + e.yyy), f.x), f.y), f.z);
  }`;

/** Cloth, skin, lacquer and metal for everything that has bones. */
export function bodyMaterial(paints: readonly Paint[], extra: Record<string, IUniform> = {}): ShaderMaterial {
  const color = Array.from({ length: PAINTS }, (_, i) => new Color(paints[i]?.color ?? 0xff00ff));
  const kind = Array.from({ length: PAINTS }, (_, i) => new Vector4(paints[i]?.shine ?? 0.1, paints[i]?.stuff ?? 0, paints[i]?.glow ?? 0, 0));
  return new ShaderMaterial({
    side: FrontSide,
    defines: { STEADY: 1 },
    uniformsGroups: [sharedBlock], uniforms: {
      ...shared, paints: { value: color }, kinds: { value: kind },
      /** Black ink from the hands upward: how far it has come, 0 to 1. */
      ink: { value: 0 },
      /** Light inside: its color, and where along the body it sits. */
      inner: { value: new Color(0, 0, 0) },
      /** A shiver of light over the whole body when a mind is struck. */
      struck: { value: new Color(0, 0, 0) },
      ...extra,
    },
    vertexShader: SKIN,
    fragmentShader: /* glsl */ `
      uniform vec3 paints[${PAINTS}];
      uniform vec4 kinds[${PAINTS}];
      uniform float ink, time, muted;
      uniform vec3 inner, struck;
      varying vec3 vPlace, vNormal, vOwn, vRest;
      varying vec3 vPaint;
      ${LIGHT_PARS}
      ${GRAIN}
      float line(float v, float at, float half_) { return smoothstep(half_ + 0.0005, half_ - 0.0002, abs(v - at)); }
      void main() {
        int which = int((vPaint.z < 0.0 ? vPaint.x : vPaint.y) + 0.5);
        vec3 color = paints[which];
        vec4 kind = kinds[which];
        vec3 n = normalize(vNormal);
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        if (muted > 0.0 && (kind.y < 1.5 || kind.y > 2.5)) color = mix(vec3(dot(color, vec3(0.25, 0.6, 0.15))), color, 0.28) * 0.4;
        float shine = kind.x;
        float rings = 0.0;
        if (kind.y > 0.5 && kind.y < 1.5) {
          // Cloth: slow folds, and a weave that fades before it can flicker.
          float fold = grain(vOwn * vec3(9.0, 2.2, 9.0));
          color *= 0.86 + 0.28 * fold;
          vec2 thread = vec2(vOwn.x + vOwn.y, vOwn.z - vOwn.y) * 2600.0;
          color *= 1.0 + 0.16 * sin(thread.x) * sin(thread.y) * smoothstep(2.2, 0.6, max(fwidth(thread.x), fwidth(thread.y)));
        } else if (kind.y > 1.5 && kind.y < 2.5) {
          float mottle = grain(vOwn * 60.0) * 0.6 + grain(vOwn * 190.0) * 0.4;
          color *= vec3(0.93, 0.88, 0.86) + vec3(0.14, 0.2, 0.22) * mottle;
          n = normalize(n + (grain(vOwn * 700.0) - 0.5) * 0.1);
          // Rings of old ink around the fingers and the wrist. They light up from inside.
          rings = max(max(line(vOwn.z, -0.1165, 0.0022), line(vOwn.z, -0.123, 0.0009)), max(line(vOwn.z, 0.026, 0.003), line(vOwn.z, 0.034, 0.0011)));
          // A row of dots down the back of each finger bone.
          float back = smoothstep(0.35, 0.6, vRest.y);
          for (int f = 0; f < 4; f++) {
            float along = (vOwn.z + 0.012) / -0.08;
            float x = mix(0.55, 1.0, along) * (-0.03 + 0.0202 * float(f));
            float z = (fract(vOwn.z / 0.009) - 0.5) * 0.009;
            float size = 0.0021 * smoothstep(-0.02, -0.075, vOwn.z);
            if (vOwn.z > -0.088 && vOwn.z < -0.022) rings = max(rings, back * smoothstep(size, size - 0.0006, length(vec2(vOwn.x - x, z))));
          }
          color = mix(color, vec3(0.02, 0.02, 0.12), rings * 0.85);
        }
        float facing = dot(n, sunWay);
        float shade = facing > -0.3 ? sunny(vPlace, n) : 0.0;
        float sun = max(0.0, facing) * shade;
        vec3 light = air(vPlace, n) + sunColor * sun + thoughts(vPlace, n);
        // Light gets into skin and cloth, and comes out redder round the edge of the shadow.
        if (kind.y > 1.5 && kind.y < 2.5) light += sunColor * vec3(0.34, 0.11, 0.07) * shade * (max(0.0, facing * 0.6 + 0.4) - max(0.0, facing)) + sunColor * vec3(0.3, 0.06, 0.04) * shade * pow(max(0.0, dot(-look, sunWay)), 3.0) * 0.6;
        else if (kind.y > 0.5 && kind.y < 1.5) light += sunColor * 0.12 * shade * max(0.0, facing * 0.5 + 0.5);
        vec3 c = color * light;
        vec3 mirror = reflect(-look, n);
        float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
        float metal = kind.y > 2.5 ? 1.0 : 0.0;
        vec3 seen = mix(air(vPlace, mirror), skyLight(mirror), 0.55 * smoothstep(0.1, 0.5, shine)) ;
        c = mix(c, color * seen * 1.1 + color * sunColor * sun * 0.4, metal * 0.85);
        c += mix(vec3(1.0), color, metal) * shine * ((0.05 + 0.75 * edgeOn) * seen + sunColor * sun * (pow(max(0.0, dot(mirror, sunWay)), mix(14.0, 180.0, shine)) * mix(0.25, 2.2, shine)));
        // Rim of sky, so that people stand out from what is behind them.
        c += color * edgeOn * air(vPlace, -look) * 0.5;
        c += color * kind.z;
        if (ink > 0.0) {
          float reach = -vOwn.z * 4.6 + (grain(vOwn * 60.0) - 0.5) * 0.32 + (grain(vOwn * 210.0) - 0.5) * 0.12;
          float wet = smoothstep(1.02 - ink * 1.35, 0.9 - ink * 1.35 + 0.16, reach);
          c = mix(c, vec3(0.006, 0.004, 0.012) + 0.25 * edgeOn * air(vPlace, mirror), wet);
        }
        c += inner * (rings * 2.4 + smoothstep(0.03, 0.2, -vOwn.z) * (0.06 + 0.9 * edgeOn));
        c += struck * (0.12 + edgeOn + 0.25 * step(0.985, sin(vPlace.y * 90.0 - time * 60.0)));
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}
