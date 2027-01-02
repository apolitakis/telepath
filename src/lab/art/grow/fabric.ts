import { DoubleSide, FrontSide, GLSL3, ShaderMaterial, Vector4, type IUniform } from 'three';
import { MOST_GLOWS, type Glow } from './cells.ts';
import { base, ROOMS } from './glass.ts';
import { NOISE } from './noise.ts';
import { LAYER, type Skin } from './surfaces.ts';
import { WAKE_PARS } from '../../../render/waking.ts';

/** One photographed surface for a skin: its place in the pictures, meters across, its average color, and how it takes light. */
export interface Photo { layer: number; wide: number; mean: readonly [number, number, number]; /** How much of its own hue stays. */ hue: number; /** Times its own roughness. */ rough: number; metal?: number; /** How strongly it shows. */ much?: number }
/** Photographs for the towers: two arrays of pictures (color, and normal in rg with roughness in b), and which one each skin wears. */
export interface Photos { uniforms: { surfColor: IUniform; surfNormal: IUniform }; of(skin: Skin): Photo }

/** Passes the lights on the fronts to the shader. */
export function glowUniforms(glows: readonly Glow[]): Record<string, IUniform> {
  const pad = (pick: (g: Glow) => readonly number[]): Vector4[] => Array.from({ length: MOST_GLOWS }, (_, i) => (i < glows.length ? new Vector4(...(pick(glows[i]) as [number, number, number]), glows[i].own ?? -1) : new Vector4()));
  return { glowAt: { value: pad((g) => g.at) }, glowColor: { value: pad((g) => g.color) } };
}

/** Concrete, steel, enamel and everything else a tower is built of. `copied` is for parts that stand there many times. */
export function fabric(uniforms: Record<string, IUniform>, copied: boolean, photos?: Photos): ShaderMaterial {
  const skins = Object.entries(LAYER).toSorted((a, b) => a[1] - b[1]).map(([s]) => s as Skin);
  const table = photos ? skins.map((s) => photos.of(s)) : [];
  const four = (v: number[]): string => `vec4(${v.map((x) => x.toFixed(4)).join(', ')})`;
  const list = (name: string, rows: string[]): string => `const vec4 ${name}[${rows.length}] = vec4[${rows.length}](${rows.join(', ')});`;
  return new ShaderMaterial({
    glslVersion: GLSL3, side: copied ? DoubleSide : FrontSide,
    uniforms: photos ? { ...uniforms, ...photos.uniforms } : uniforms,
    defines: { ...(copied ? { COPIED: 1 } : {}), ...(photos ? { PHOTOS: 1 } : {}) },
    vertexShader: /* glsl */ `
      in vec4 pen, tint;
      #ifdef COPIED
      in vec3 iCorner, iRight, iUp; in vec4 iCell, iPaint, iLights; in vec3 iSize; in float small;
      uniform vec2 reaches; uniform float seconds;
      uniform vec4 glowAt[${MOST_GLOWS}], glowColor[${MOST_GLOWS}];
      ${NOISE}
      ${ROOMS}
      ${WAKE_PARS}
      #endif
      out vec3 vWorld, vN, vT, vB, vLight; out vec2 vAt; out vec4 vPen, vTint; out float vDeep; flat out float vPiece;
      void main() {
        vPen = pen; vTint = vec4(pow(tint.rgb, vec3(2.2)), tint.a); vLight = vec3(0.0); vDeep = 1.0; vPiece = 0.5;
        vec3 a = abs(normal);
      #ifdef COPIED
        vec3 ux = normalize(iRight), uy = normalize(iUp), uz = normalize(cross(iRight, iUp));
        // Nothing pops in. At the end of what is drawn, a part grows out of its wall while the glass stops painting it.
        vec3 o = position; float off = distance(cameraPosition, (modelMatrix * vec4(iCorner, 1.0)).xyz), end = mix(reaches.y, reaches.x, small);
        float out1 = 1.0 - smoothstep(end * 0.84, end - 4.0, off);
        if (iPaint.a < 1.5 || iPaint.a > 2.5) o.z = mix(-0.06, o.z, out1);
        // A parapet grows up from its roof, a post at a corner out of the corner.
        else if (iSize.z == 1.0) o.y *= out1; else o.xz *= out1;
        vec3 w = (modelMatrix * vec4(iCorner + iRight * o.x + iUp * o.y + uz * o.z * iSize.z, 1.0)).xyz;
        vN = normalize(ux * normal.x + uy * normal.y + uz * normal.z);
        if (dot(tint.rgb, vec3(1.0)) > 2.999) vTint.rgb = iPaint.rgb;
        vec3 p = vec3(dot(w, ux), w.y, position.z);
        vDeep = position.z;
        ivec2 cell = ivec2(floor(iCell.xy + 0.5)); int kind = int(iPaint.a + 0.5), sd = int(iCell.z);
        vPiece = h3(ivec3(cell, sd + 31)).x;
        // Light from the room falls on the frame, the sill and whatever stands in front of it.
        RoomLight room = roomLight(kind, cell, sd, iCell.w);
        // Lamps outside burn where somebody is home.
        vPen.w *= step(0.3, room.lamp);
        vec4 hole = opening(kind); vec2 size = iSize.xy;
        vec3 mid = vec3((hole.x + hole.z) * 0.5 * size.x, (hole.y + hole.w) * 0.5 * size.y, -0.25), to = mid - position;
        float d2 = dot(to, to), face = max(0.0, dot(normal, to) / sqrt(d2) + 0.12) * smoothstep(-0.1, 0.25, position.z);
        vLight = mood(fract(room.own.x * 53.7 + room.own.z * 91.3), room.own.y) * warmth(room.tone) * room.lamp * 0.85 * face * (size.x * size.y * 0.16) / (0.35 + d2);
        for (int k = 0; k < 4; k++) {
          int i = int(iLights[k]); if (i < 0) break;
          vec3 l = glowAt[i].xyz - w; float r2 = dot(l, l); l /= sqrt(r2);
          // A sign is wide, so it reaches around corners a little.
          vec4 glow = glowColor[i];
          vLight += (glow.w < 0.0 ? faded(glow.rgb) : wakeLight(glow.rgb, glow.w)) * max(0.0, dot(vN, l) * 0.8 + 0.2) / (3.0 + r2) * 0.32;
        }
      #else
        vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; vN = mat3(modelMatrix) * normal;
        // A burning line is never thinner than two pixels or so. It pales as much as it grew.
        if (pen.w > 0.01 && pen.z > 1.0) {
          float thick = pen.z - 1.0, least = distance(cameraPosition, w) * 0.0011;
          if (least > thick) { w += normalize(vN) * (least - thick); vDeep = pow(thick / least, 0.8); vPen.w *= vDeep; }
        }
        // On a roof with a slope the rows of tiles follow its ridge.
        vec3 uz = normalize(abs(normal.y) > 0.99 ? vec3(0.0, 0.0, 1.0) : vec3(normal.x, 0.0, normal.z)), uy = vec3(0.0, 1.0, 0.0), ux = cross(uy, uz), p = vec3(dot(w, ux), w.y, dot(w, uz));
        a = abs(vec3(dot(normal, ux), normal.y, dot(normal, uz)));
      #endif
        if (a.z >= a.x && a.z >= a.y) { vAt = p.xy; vT = ux; vB = uy; } else if (a.x > a.y) { vAt = p.zy; vT = uz; vB = uy; } else { vAt = p.xz; vT = ux; vB = uz; }
        vWorld = w; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `${base(true)}
      precision highp sampler2DArray; uniform float tidy;
      in vec3 vWorld, vN, vT, vB, vLight; in vec2 vAt; in vec4 vPen, vTint; in float vDeep; flat in float vPiece;
      #ifdef PHOTOS
      uniform sampler2DArray surfColor, surfNormal;
      ${photos ? `${list('PHOTO_A', table.map((t) => four([t.layer, t.wide, t.hue, t.rough])))}\n${list('PHOTO_B', table.map((t) => four([...t.mean, t.metal ?? 0])))}\n${list('PHOTO_C', table.map((t) => four([t.much ?? 1, 0, 0, 0])))}` : ''}
      #endif
      void main() {
        vec3 n0 = normalize(vN), v = normalize(cameraPosition - vWorld), tone = vTint.rgb; if (dot(n0, v) < 0.0 && !gl_FrontFacing) n0 = -n0;
        vec3 n = n0; float rough = 0.7 * vPen.y, metal = vTint.a;
        if (vPen.w > 0.01) {
          float blink = vPen.z < -0.5 ? smoothstep(0.5, 0.62, abs(fract(seconds * 0.55 + dot(vWorld.xz, vec2(0.013, 0.027))) - 0.5) * 2.0) : 1.0;
          if (vPen.z < -1.5) blink = value(vec2(seconds * 13.0 + dot(floor(vWorld.xz), vec2(3.7, 9.1)), 0.5), ivec2(9999), 5) > 0.24 ? 1.0 : 0.12;
          // Where a line has grown, its edges are soft.
          if (vPen.z > 1.0) blink = mix(0.25 + 1.1 * abs(dot(n0, v)), 1.0, vDeep);
          // Red lamps on masts blink in red, whoever sleeps below.
        #ifndef COPIED
          if (vPen.z > -0.5 || vPen.z < -1.5) tone = wakeLoud(tone, vTint.a);
        #endif
          result = vec4(hazed(tone * vPen.w * blink, vWorld, cameraPosition), 1.0); return;
        }
        vec3 c = tone;
      #ifdef PHOTOS
        int skin = int(vPen.x + 0.5); vec4 A = PHOTO_A[skin], B = PHOTO_B[skin]; float much = PHOTO_C[skin].x;
        // Every piece was cast on another day.
        vec2 uv = (vAt + floor(vPiece * 97.0) * vec2(0.37, 0.61)) / A.y;
        vec4 map = texture(surfColor, vec3(uv, A.x)), relief = texture(surfNormal, vec3(uv, A.x));
        vec3 own = map.rgb / max(B.rgb, 0.01), gray = vec3(dot(map.rgb, vec3(0.25, 0.6, 0.15)) / dot(B.rgb, vec3(0.25, 0.6, 0.15)));
        c *= mix(vec3(1.0), min(mix(gray, own, A.z), 2.6), much * (1.0 - 0.67 * tidy));
        vec2 lean = (relief.xy * 2.0 - 1.0) * much;
        n = normalize(n0 + vT * lean.x + vB * lean.y); rough = clamp(relief.z * A.w * vPen.y, 0.05, 1.0); metal = max(metal, B.w);
      #endif
        c *= 1.25 + 0.6 * vPiece;
        float side = 1.0 - abs(n0.y);
        vec4 weather = texture(rain, vAt / 9.0), close = texture(rain, vAt / 2.3 + 0.37); weather.rgb *= weather.rgb; close.rgb *= close.rgb;
        // Dirt runs down the fronts and lies on what points up.
        float dirt = clamp(max(vPen.z, 0.0) * (0.7 * weather.r + 0.3 * weather.g + 0.45 * close.r * side + 0.15 * close.g), 0.0, 0.75) * (1.0 - 0.67 * tidy);
        dirt = max(dirt, 0.35 * smoothstep(0.5, 1.0, n0.y));
        c = mix(c, vec3(0.030, 0.026, 0.021), dirt); rough = mix(rough, 0.8, dirt * 0.7); metal *= 1.0 - dirt;
        rough = mix(rough, 0.25, 0.5 * weather.b * side);
        // Between things that stand out, less of the city gets in.
        float open = mix(0.5, 1.0, smoothstep(-0.02, 0.32, vDeep));
        vec3 sum = shade(vWorld, n0, n, v, c, rough, metal, open, 1.0) + c * (1.0 - 0.6 * metal) * vLight;
        // Lacquer and wet steel throw the lights back.
        float nv = max(dot(n, v), 0.0); sum += vLight * (0.04 + 0.5 * pow(1.0 - nv, 4.0)) * (1.0 - rough) * 0.5;
        result = vec4(hazed(sum, vWorld, cameraPosition), 1.0);
      }`,
  });
}
