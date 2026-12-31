import { MeshStandardMaterial, type Vector3, ShaderChunk, type Side, type Texture, FrontSide, DoubleSide } from 'three';
import { GAIN } from './lights.ts';
import { air, boxed, glows, LAMP_COUNT, neons, rooms, tints } from './glsl.ts';

/** Pictures and numbers that every surface shares. */
export interface Shared {
  light: { value: Texture | null };
  grime: { value: Texture | null };
  roomPicture: { value: Texture | null };
  time: { value: number };
  /** Where people stand, seen from above. */
  feet: { value: Vector3[] };
}

export interface Look {
  /** The scan: color, normal, and soft shadow, roughness and height. Without one it's plain. */
  color?: Texture; normal?: Texture; surface?: Texture;
  /** Meters that one picture covers. */
  size?: number;
  metal?: number;
  /** Added to the scanned roughness after scaling it. */
  rough?: [scale: number, add: number];
  bump?: number;
  tint?: [number, number, number];
  /** How much rain has run down it, and how much soot sits on it, 0 to 1. */
  streaks?: number; soot?: number;
  /** Breaks up the tiling. Not for tiles and bricks. */
  mix?: boolean;
  /** Lies in the rain: darker, smoother, with puddles in its hollows. */
  wet?: number; puddles?: number;
  /** Where its light is kept: in the light map, in its corners, or nowhere, as for people. */
  lit: 'map' | 'corners' | 'live' | 'far';
  /** Its texture coordinates are pictures' own, not meters. The third picture then has metal in red. */
  own?: boolean;
  cut?: boolean; side?: Side; glow?: 'neon' | 'lamp' | 'box' | 'through'; clear?: number;
}

export const env = ShaderChunk.envmap_physical_pars_fragment.replaceAll(
  'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );',
  'reflectVec = alongStreet( transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ), vWorld );',
);

/** Light and shine from every lamp, for one point. Things that move get it whole, the rest only its direction. */
export const lampLoop = (live: boolean): string => /* glsl */ `
          vec3 N = normalize((vec4(normal, 0.0) * viewMatrix).xyz), eyeTo = normalize(cameraPosition - vWorld), mirror = reflect(-eyeTo, N);
          vec3 flatE = vec3(0.0), bentE = vec3(0.0), shine = vec3(0.0);
          vec3 bends = fwidth(N); float a = min(1.0, sqrt(pow(material.roughness, 4.0) + min(dot(bends, bends) * 0.5, 0.3))), NV = clamp(dot(N, eyeTo), 0.02, 1.0);
          for (int i = 0; i < ${LAMP_COUNT}; i++) {
            vec3 to = lampAt[i] - vWorld; float rr = dot(lampRight[i], lampRight[i]), uu = dot(lampUp[i], lampUp[i]);
            // Diffuse: from the nearest part of the sign.
            vec3 near = lampAt[i] - lampRight[i] * clamp(dot(to, lampRight[i]) / rr, -0.7, 0.7) - lampUp[i] * clamp(dot(to, lampUp[i]) / uu, -0.7, 0.7);
            vec3 L = near - vWorld; float d2 = dot(L, L); L *= inversesqrt(d2);
            vec3 out3 = normalize(cross(lampRight[i], lampUp[i])); float face = dot(out3, -L); face = lampOne[i] > 0.5 ? max(face, 0.0) : abs(face) * 0.6 + 0.4;
            float size = 4.0 * sqrt(rr * uu), power = size * face / (d2 + size * 0.35);
            flatE += lampColor[i] * power * max(dot(flatN, L), 0.0);
            bentE += lampColor[i] * power * ${live ? 'max((dot(N, L) + 0.12) / 1.12, 0.0)' : 'max(dot(N, L), 0.0)'};
            // Shine: from the part nearest to the mirrored line of sight.
            vec3 hitP = vWorld + mirror * max(dot(to, mirror), 0.0) - lampAt[i];
            vec3 S = lampAt[i] + lampRight[i] * clamp(dot(hitP, lampRight[i]) / rr, -1.0, 1.0) + lampUp[i] * clamp(dot(hitP, lampUp[i]) / uu, -1.0, 1.0) - vWorld;
            float s2 = dot(S, S); S *= inversesqrt(s2); vec3 H = normalize(S + eyeTo); float NH = clamp(dot(N, H), 0.0, 1.0), NS = clamp(dot(N, S), 0.0, 1.0);
            float wide = clamp(a + sqrt(size) / (3.0 * sqrt(s2)), 0.0, 1.0), q = NH * NH * (a * a - 1.0) + 1.0, D = a * a / (3.14159 * q * q) * (a * a) / (wide * wide);
            float V = 0.5 / (NS * (NV * (1.0 - a) + a) + NV * (NS * (1.0 - a) + a) + 1e-4);
            vec3 F = material.specularColor + (1.0 - material.specularColor) * pow(1.0 - clamp(dot(H, eyeTo), 0.0, 1.0), 5.0);
            shine += lampColor[i] * size * face / (s2 + size * 0.35) * D * V * F * NS;
          }`;

let made = 0;
export function surface(shared: Shared, look: Look): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ side: look.side ?? (look.cut ? DoubleSide : FrontSide), metalness: look.metal ?? 0, roughness: 1 });
  // Paper and lamps lie on things. The depth picture isn't fine enough to say so by itself.
  if (look.own && look.metal === 0) [m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits] = [true, -2, -8];
  const id = `scan ${made++}`;
  const [scale, add] = look.rough ?? [1, 0];
  const textured = Boolean(look.color);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      lightPicture: shared.light, grimePicture: shared.grime, roomPicture: shared.roomPicture, time: shared.time, feet: shared.feet,
      scanColor: { value: look.color ?? null }, scanNormal: { value: look.normal ?? null }, scanSurface: { value: look.surface ?? null },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        ${look.lit === 'live' ? '' : 'attribute vec2 uv1;'}
        ${look.lit === 'corners' ? 'attribute vec4 color;' : ''}
        varying vec3 vWorld; varying vec3 vFlat; varying vec2 vAt; varying vec2 vExtra; varying vec3 vKept;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vFlat = normalize(mat3(modelMatrix) * objectNormal);
        vAt = uv; vExtra = ${look.lit === 'live' ? 'vec2(0.0)' : 'uv1'}; vKept = ${look.lit === 'corners' ? 'color.rgb' : 'vec3(0.0)'};`);
    const at = look.own ? 'vAt' : `vAt / ${(look.size ?? 1).toFixed(3)}`;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D lightPicture, grimePicture, scanColor, scanNormal, scanSurface; uniform float time; uniform vec3 feet[2];
        varying vec3 vWorld; varying vec3 vFlat; varying vec2 vAt; varying vec2 vExtra; varying vec3 vKept;
        ${air} ${boxed} ${tints} ${look.glow === 'neon' ? neons : ''} ${look.glow === 'lamp' ? glows : ''} ${rooms}
        vec2 turned(vec2 p) { return mat2(0.8, 0.6, -0.6, 0.8) * p * 0.93 + 0.37; }`)
      .replace('#include <envmap_physical_pars_fragment>', env)
      .replace('#include <map_fragment>', /* glsl */ `
        vec2 at = ${at};
        vec3 scan = vec3(1.0), kinds = vec3(1.0, 0.6, 0.5), bump = vec3(0.0, 0.0, 1.0);
        vec3 big = texture2D(grimePicture, vWorld.xz * 0.031 + vWorld.y * 0.047).rgb;
        ${textured ? `
          vec4 full = texture2D(scanColor, at);
          ${look.cut ? 'if (full.a < 0.5) discard;' : ''}
          scan = full.rgb; kinds = texture2D(scanSurface, at).rgb; bump = texture2D(scanNormal, at).xyz * 2.0 - 1.0;
          ${look.mix ? `
            vec2 at2 = turned(at); float w = smoothstep(0.42, 0.58, big.b);
            scan = mix(scan, texture2D(scanColor, at2).rgb, w); kinds = mix(kinds, texture2D(scanSurface, at2).rgb, w);
            vec3 b2 = texture2D(scanNormal, at2).xyz * 2.0 - 1.0; b2.xy = mat2(0.8, -0.6, 0.6, 0.8) * b2.xy; bump = mix(bump, b2, w);` : ''}` : ''}
        ${look.tint ? `scan *= vec3(${look.tint.map((x) => x.toFixed(3)).join(', ')});` : ''}
        ${look.lit === 'corners' && !look.own && !look.glow ? 'scan *= tintColor[int(vExtra.x + 0.5)];' : ''}
        float roughHere = clamp(kinds.g * ${scale.toFixed(3)} + ${add.toFixed(3)}, 0.03, 1.0);
        vec3 flatN = normalize(vFlat) * (gl_FrontFacing ? 1.0 : -1.0);
        float upright = 1.0 - smoothstep(0.35, 0.8, abs(flatN.y));
        ${look.streaks || look.soot ? /* glsl */ `{
          vec2 g = vec2(abs(flatN.x) > abs(flatN.z) ? vWorld.z : vWorld.x, vWorld.y);
          vec3 d = texture2D(grimePicture, g * 0.29).rgb, e = texture2D(grimePicture, g * 0.083 + 0.4).rgb;
          float low = exp(-max(vWorld.y - 0.15, 0.0) * 2.6) * upright;
          float run = (d.r * 1.1 + e.r * 0.7) * upright * ${(look.streaks ?? 0).toFixed(2)};
          float soot = clamp((d.g * 0.55 + e.g * 0.75) * (0.35 + low * 1.4) * ${(look.soot ?? 0).toFixed(2)} + low * 0.25, 0.0, 1.0);
          scan *= mix(vec3(1.0), vec3(0.36, 0.32, 0.27), clamp(run, 0.0, 0.85)); scan = mix(scan, scan * vec3(0.30, 0.28, 0.25), soot);
          roughHere = mix(roughHere, 0.82, soot * 0.6); roughHere *= 1.0 - run * 0.25;
        }` : ''}
        float pool = 0.0;
        ${look.wet ? /* glsl */ `if (flatN.y > 0.5) {
          float deep = texture2D(grimePicture, vWorld.xz * 0.043 + 0.21).b * 0.65 + texture2D(grimePicture, vWorld.xz * 0.17).b * 0.35;
          float line = ${(look.puddles ?? 0.4).toFixed(3)};
          // Shallow at the rim: the stones come through first, then the film closes over them.
          float level = deep - (1.0 - line); pool = smoothstep(-0.02, 0.05, level + (0.5 - kinds.b) * 0.07 * (1.0 - smoothstep(0.0, 0.07, level)));
          float damp = ${look.wet.toFixed(2)} * smoothstep(-0.25, 0.05, deep - (1.0 - line) + 0.12);
          scan *= 1.0 - 0.5 * damp; roughHere = mix(roughHere, roughHere * 0.42, damp);
          scan *= 1.0 - 0.35 * pool; roughHere = mix(roughHere, 0.035, pool); bump.xy *= 1.0 - (1.0 - (1.0 - pool) * (1.0 - pool)) * 0.985;
        }` : ''}
        diffuseColor.rgb = scan;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughHere;')
      .replace('#include <metalnessmap_fragment>', look.own && look.metal === undefined ? 'float metalnessFactor = kinds.r;' : 'float metalnessFactor = metalness;')
      .replace('#include <normal_fragment_maps>', textured ? /* glsl */ `{
          vec3 dpx = dFdx(vViewPosition), dpy = dFdy(vViewPosition); vec2 dx = dFdx(at), dy = dFdy(at);
          vec3 a = cross(dpy, normal), b = cross(normal, dpx); vec3 T = a * dx.x + b * dy.x, B = a * dx.y + b * dy.y;
          float s = max(dot(T, T), dot(B, B)); bump.xy *= ${(look.bump ?? 1).toFixed(2)};
          if (s > 0.0) normal = normalize(-T * inversesqrt(s) * bump.x * faceDirection - B * inversesqrt(s) * bump.y * faceDirection + normal * bump.z);
        }` : '')
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
        {
${lampLoop(look.lit === 'live')}
          float lum = dot(flatE, vec3(0.3, 0.6, 0.1)) + 0.02, lumBent = dot(bentE, vec3(0.3, 0.6, 0.1)) + 0.02;
          ${look.lit === 'live' ? /* glsl */ `
            vec3 light = bentE; float open = 1.0;` : look.lit === 'far' ? 'vec3 light = vec3(0.10, 0.09, 0.11); float open = 0.0;' : /* glsl */ `
            vec3 kept = ${look.lit === 'map' ? 'texture2D(lightPicture, vExtra).rgb' : 'vKept'}; kept *= kept * 2.0 * 3.14159;
            // The bake knows how much light arrives, the lamps know from where. Together they light the bumps.
            vec3 light = kept * clamp(mix(1.0, lumBent / lum, 0.85), 0.0, 3.0);
            float open = clamp(dot(kept, vec3(0.3, 0.6, 0.1)) / lum, 0.0, 1.2);`}
          ${look.lit === 'map' ? /* glsl */ `if (flatN.y > 0.5) for (int i = 0; i < 2; i++) {
            // People don't move the baked light, so the ground under them darkens here.
            vec2 off = (vWorld.xz - feet[i].xy) / 0.34; light *= 1.0 - 0.8 * exp(-dot(off, off)) - 0.15 * exp(-dot(off, off) * 0.12);
          }` : ''}
          light *= ${GAIN.toFixed(1)} / (1.0 + dot(light, vec3(0.3, 0.6, 0.1)) * 1.6); shine *= ${GAIN.toFixed(1)};
          reflectedLight.indirectDiffuse ${look.lit === 'live' ? '+=' : '='} light * RECIPROCAL_PI * material.diffuseColor * kinds.${look.own ? 'b' : 'r'};
          float gloss = smoothstep(0.12, 0.36, sqrt(a));
          reflectedLight.directSpecular += min(shine, vec3(30.0)) * open * gloss;
          ${look.lit === 'live' ? '' : /* glsl */ `
          // A mirrored street is only as bright as what can reach this place.
          float lumKept = ${look.lit === 'far' ? '0.05' : 'dot(kept, vec3(0.3, 0.6, 0.1))'}; reflectedLight.indirectSpecular *= mix(1.0, clamp(lumKept * 3.0 + 0.08, 0.0, 1.0), smoothstep(0.05, 0.5, material.roughness));`}
        }`)
      .replace('#include <emissivemap_fragment>', glowing(look))
      .replace('#include <opaque_fragment>', `outgoingLight = haze(outgoingLight, cameraPosition, vWorld);\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => id;
  return m;
}

function glowing({ glow }: Look): string {
  if (glow === 'neon') {
    return /* glsl */ `{
      int hue = int(vExtra.x + 0.5); float rim = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      float beat = hue == 0 ? 1.0 - 0.75 * step(0.985, fract(sin(floor(time * 13.0)) * 43758.5)) * step(vWorld.z, -8.0) : 1.0;
      totalEmissiveRadiance = mix(neonColor[hue], vec3(dot(neonColor[hue], vec3(0.4))) + neonColor[hue] * 0.6, rim * rim * 0.75) * (0.55 + 0.6 * rim) * beat; diffuseColor.rgb *= 0.05;
    }`;
  }
  if (glow === 'lamp') {
    return /* glsl */ `{
      int hue = int(vExtra.x + 0.5); float on = 1.0;
      if (hue == 14) on = 0.35 + 0.65 * step(fract(time * 1.6 - vExtra.y / 3.0), 0.66);
      if (hue == 15) on = 0.15 + 0.85 * smoothstep(0.2, 0.9, sin(time * 2.2 + vExtra.y * 6.28) * 0.5 + 0.5);
      totalEmissiveRadiance = glowColor[hue] * on; diffuseColor.rgb *= 0.05;
    }`;
  }
  if (glow === 'box') return 'totalEmissiveRadiance = scan * min(vExtra.x, 1.6) * 0.55; diffuseColor.rgb *= 0.4;';
  // Light that comes through cloth from behind.
  if (glow === 'through') return 'totalEmissiveRadiance = scan * 0.05;';
  return '';
}
