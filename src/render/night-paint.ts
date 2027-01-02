import { DoubleSide, Matrix4, ShaderMaterial, type Texture } from 'three';
import type { Area, AreaRoom } from '../content/area.ts';
import { linear } from '../content/looks.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock, STANDING } from './light.ts';
import { groundOf } from './markings.ts';
import { RIPPLES, rings } from './ripples.ts';
import { SHAPED } from './shaped.ts';
import { surfaceParts, surfaces } from './night-surfaces.ts';

/** The street seen from under the ground, for everything flat and wet. */
export const wet = { wetPicture: { value: null as Texture | null }, wetMatrix: { value: new Matrix4() }, wetOn: { value: 0 }, wetLevel: { value: 0 }, soaked: { value: 1 } };

const v3 = (v: readonly number[]): string => `vec3(${v.map((c) => c.toFixed(4)).join(', ')})`;
const inRooms = (rooms: readonly AreaRoom[], name: string, call: (r: AreaRoom) => readonly number[]): string => `const vec3 ${name}[${rooms.length}] = vec3[${rooms.length}](${rooms.map((r) => v3(call(r))).join(', ')});`;

/** What every shader of the night's surfaces begins with. */
export const nightCommon = ({ id, rooms }: Area): string => /* glsl */ `
  uniform sampler2D wetPicture;
  uniform mat4 wetMatrix;
  uniform float wetOn, wetLevel, soaked, time, waterSamples;
  ${LIGHT_PARS}
  ${GRAIN}
  ${RIPPLES}
  ${surfaceParts(rooms)}
  ${groundOf(id)}
  ${inRooms(rooms, 'ROOM_LO', (r) => r.lo)}
  ${inRooms(rooms, 'ROOM_HI', (r) => r.hi)}
  ${inRooms(rooms, 'ROOM_LAMP', (r) => linear(r.lamp).map((c) => c * r.power))}
  int roomOf(vec3 at) {
    for (int i = 0; i < ${rooms.length}; i++) if (all(greaterThan(at, ROOM_LO[i])) && all(lessThan(at, ROOM_HI[i]))) return i;
    return -1;
  }

  /**
   * What lies in water at a place. "n" is how the water leans here, "rest" the slopes too fine to see, squared. Every sample is a way the light
   * could have come: bounced off a slope, out to where the street is, and looked up in the picture from below. So a lamp's foot stays sharp,
   * its head blurs, and lights far down the street turn into long streaks, as they do in real water.
   */
  vec3 mirrored(vec3 place, vec3 n, vec3 look, float rest) {
    vec3 below = vec3(cameraPosition.x, 2.0 * wetLevel - cameraPosition.y, cameraPosition.z);
    float far = distance(below, place);
    vec3 way = reflect(-look, n);
    way.y = max(way.y, 0.02);
    // A curb higher than the mirror: things a few steps away are still where they belong.
    vec4 q = wetMatrix * vec4(place + way * 2.5, 1.0);
    float reach = clamp(1.0 / max(textureLod(wetPicture, q.xy / q.w, 3.0).a, 2e-3) - far, 0.02, 400.0);
    float lean_ = sqrt(rest);
    vec3 along = normalize(vec3(look.x, 0.0, look.z) + vec3(1e-4, 0.0, 0.0)), across = vec3(-along.z, 0.0, along.x);
    // How wide one standard step of slope smears things, in points of the picture: lengthwise, and sideways, where it's as much less as you look along the water.
    float points = float(textureSize(wetPicture, 0).y) * length(vec3(wetMatrix[0].y, wetMatrix[1].y, wetMatrix[2].y));
    float tall = 2.0 * lean_ * reach / (reach + far) * points, wide = tall * max(0.06, look.y);
    float many = waterSamples, jump = spin(gl_FragCoord.xy) / 6.2831853;
    float lod = clamp(log2(max(max(wide * 1.3, tall * 4.6 / many), 1.0)), 0.0, 7.0);
    vec3 sum = vec3(0.0);
    float all_ = 0.0;
    for (float i = 0.0; i < many; i += 1.0) {
      float t = ((i + 0.5 + (jump - 0.5) * 0.7) / many - 0.5) * 4.6, side = (fract(i * 0.618034 + jump * 0.3) - 0.5) * 2.0;
      float w = exp(-0.5 * t * t);
      vec3 r = reflect(-look, normalize(n + (along * t + across * side) * lean_));
      r.y = max(r.y, 0.01);
      q = wetMatrix * vec4(place + r * reach, 1.0);
      sum += w * textureLod(wetPicture, q.xy / q.w, lod).rgb;
      all_ += w;
    }
    // A rough surface has a wide, faint skirt around its streaks.
    q = wetMatrix * vec4(place + way * reach, 1.0);
    return mix(sum / all_, textureLod(wetPicture, q.xy / q.w, min(lod + 2.5, 7.0)).rgb, smoothstep(0.01, 0.08, lean_) * 0.22);
  }

  ${SHAPED}
  /** How much light people who stand close leave: less of all of it near their feet, and a soft shade away from the lamps. */
  float beside(vec3 place, vec3 n) {
    float open = 1.0, way_ = 1.0;
    vec4 lamp = vec4(0.0);
    for (int i = 0; i < ${STANDING}; i++) {
      vec3 a = standA[i].xyz, ab = standB[i].xyz - a, pa = place - a;
      if (dot(pa.xz, pa.xz) > 12.0 || abs(pa.y) > 4.0) continue;
      if (lamp.w == 0.0) lamp = lampOf(place + n * 0.3) + vec4(0.0, 0.0, 0.0, 1e-3);
      float r = standA[i].w, long_ = dot(ab, ab);
      vec3 to = ab * clamp(dot(pa, ab) / long_, 0.0, 1.0) - pa;
      float l2 = dot(to, to);
      open *= 1.0 - 0.75 * clamp(max(0.0, dot(n, to) / sqrt(l2 + 1e-5) + 0.15) * r * r / l2 * 1.6, 0.0, 1.0);
      // The closest a ray toward the lamps comes to the body, as an angle.
      float bard = dot(ab, lamp.xyz), bapa = dot(ab, pa), rdpa = dot(lamp.xyz, pa);
      float s_ = clamp((long_ * -rdpa + bapa * bard) / max(long_ - bard * bard, 1e-3), 0.0, 9.0);
      float h = clamp((bapa + s_ * bard) / long_, 0.0, 1.0);
      float near = length(pa + lamp.xyz * s_ - ab * h);
      way_ *= mix(0.25, 1.0, smoothstep(0.0, 1.0, (near - r * 0.4) / (r * 0.7 + s_ * 0.3)));
    }
    return open * (1.0 - min(1.0, lamp.w * 1.3) * (1.0 - way_));
  }

  /** Light on a surface: what bounced here, the glow from the south, casts, and what it mirrors. */
  vec3 lit(vec3 place, vec3 flat_, vec3 n, vec3 look, vec3 color, float rough, float metal, vec3 bounced, float mirror, float rest) {
    float facing = max(0.0, dot(n, sunWay));
    float shade = facing > 0.0 ? sunny(place, flat_) : 0.0;
    bounced *= beside(place, flat_);
    vec3 c = color * (1.0 - metal) * (bounced + sunColor * facing * shade + thoughts(place, n));
    vec3 way = reflect(-look, n);
    // A pipe a few pixels wide shows all its sides in each of them, so its shine is a blurred one. Otherwise it's a row of dots.
    vec3 du = dFdx(flat_), dv = dFdy(flat_);
    float bends = min(1.0, dot(du, du) + dot(dv, dv));
    rough = mirror > 0.0 ? rough : pow(min(1.0, rough * rough * rough * rough + bends * 0.5), 0.25);
    float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0) * (1.0 - min(1.0, bends * 2.0));
    vec3 f = mix(vec3(0.04), color, metal);
    f += (max(vec3(1.0 - rough), f) - f) * edgeOn;
    // The light in the air is kept at points more than a meter apart. Asked from a step away, a floor doesn't shine with the lamps under it.
    // From higher up the street's own mirror makes way for the picture all surfaces share. See needsMirror in view.ts.
    vec3 seen = mirror > 0.0 ? mirrored(place, n, look, rest) * mirror : vec3(0.0);
    if (mirror <= 0.0 || wetOn < 1.0) seen = mix(reflected(place + flat_ * 0.45, way, rough, bounced), seen, mirror > 0.0 ? wetOn : 0.0);
    // Cracks and folds don't mirror the open street.
    c += f * seen;
    c += f * thoughts(place, way) * (1.0 - rough) * 3.0;
    return c;
  }

  /** Light on cloth and paper. They scatter all of it: a fuzz of fibers at the edge, a glow from behind, and no mirror. */
  vec3 woven(vec3 place, vec3 flat_, vec3 n, vec3 look, vec3 color, vec3 bounced, float through) {
    float facing = dot(n, sunWay);
    vec3 front = bounced * beside(place, flat_) + sunColor * max(0.0, facing) * (facing > 0.0 ? sunny(place, flat_) : 0.0) + thoughts(place, n);
    // Most of the light comes from one side, and that's what draws a crease.
    vec4 lamp = lampOf(place);
    front *= clamp(1.0 + 1.9 * lamp.w * dot(n - flat_, lamp.xyz), 0.25, 2.2);
    float fuzz = pow(1.0 - max(0.0, dot(n, look)), 3.0);
    vec3 behind_ = air(place, -n) + thoughts(place, -n);
    return color * front + (color * 0.5 + 0.02) * front * fuzz * 0.45 + color * mix(vec3(1.0), color / (max(color.r, max(color.g, color.b)) + 0.02), 0.3) * behind_ * through;
  }
`;

export const nightUniforms = { ...shared, ...surfaces, ...wet, ...rings };

/** The block at night. Its corners come from render/block.ts, its surfaces from photographs. */
export function nightBlock(vertexShader: string, lamps: { value: number }, area: Area, mile = false): ShaderMaterial {
  return new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...nightUniforms, lamps }, defines: mile ? { OWN: 1, MILE: 1 } : { OWN: 1 }, vertexShader,
    fragmentShader: /* glsl */ `
      uniform sampler2D lightMap;
      uniform float lamps;
      varying vec3 vPlace, vNormal;
      varying vec2 vSheet, vFoot;
      varying vec4 vEdges;
      flat varying int vSkin, vTall;
      ${nightCommon(area)}
      void main() {
        vec3 n0 = normalize(vNormal), a = abs(n0);
        vec3 right = a.x > 0.5 ? vec3(0.0, 0.0, -sign(n0.x)) : vec3(a.y > 0.5 ? 1.0 : sign(n0.z), 0.0, 0.0);
        vec3 up = a.y > 0.5 ? vec3(0.0, 0.0, -sign(n0.y)) : vec3(0.0, 1.0, 0.0);
        vec2 p = vec2(dot(vPlace, right), dot(vPlace, up));
        vec2 px = dFdx(p), py = dFdy(p);
        float wall = 1.0 - a.y;
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        int room = roomOf(vPlace + n0 * 0.1);
        int which = vSkin;
        if (room >= 0 && ((vSkin >= 2 && vSkin <= 4) || vSkin == 6 || vSkin == 7 || vSkin == 12)) which = 23 + room * 3 + (n0.y > 0.5 ? 1 : n0.y < -0.5 ? 2 : 0);
        vec4 wa = WEAR_A[which], wb = WEAR_B[which];

        vec3 color;
        vec2 lean;
        float rough;
        vec2 q = vTall == 1 && (vSkin == 8 || vSkin == 16) ? p.yx : p;
        photo(int(wa.x), q / wa.y, color, lean, rough);
        color = mix(vec3(dot(color, LUMA)), color, wb.w) * wb.rgb;
        rough = clamp(rough * wa.z, 0.04, 1.0);
        float metal = wa.w;
        float big = cloudy(p * 0.31 + float(which)), fine = cloudy(p * 5.0);
        // The same wall is never equally dirty twice.
        color *= 0.7 + 0.6 * big;

        vec4 e = 1.0 - smoothstep(vec4(0.0), vec4(0.03), vEdges);
        // A road has no edge where one slab of it ends and the next begins.
        if (vSkin == 1 && n0.y > 0.5) e = vec4(0.0);
        float worn = max(max(e.x, e.y), max(e.z, e.w));
        float mirror = 0.0, pool = 0.0, rest = 0.0;
        vec2 ripple = vec2(0.0);
        bool outside = room < 0;
        if (wall > 0.5) {
          // Rain runs down from every ledge and takes the dirt with it. Below, feet and spray.
          float streak = cloudy(vec2(p.x * 3.1, p.y * 0.18) + big);
          float under = outside ? smoothstep(2.6, 0.0, vFoot.y) * smoothstep(0.45, 0.7, streak) : 0.0;
          float low = smoothstep(outside ? 0.9 : 0.25, 0.0, vFoot.x + 0.3 * fine - 0.15) * splashed(vPlace.y);
          color *= 1.0 - 0.55 * under - 0.5 * low;
          if (outside) rough = mix(rough, 0.28, clamp(low * 0.8 + under * 0.35, 0.0, 1.0));
        } else if (n0.y > 0.5) {
          bool ground = wetAt(vPlace), low = lowAt(vPlace);
          painted(vPlace, vSkin, color, rough, lean);
          if (vSkin == 18) color *= 0.8;
          else if (outside) {
            // Water stands where the ground is low, and in the joints. Everything else is only damp.
            float deep = cloudy(p * 0.23 + 3.0) * 0.8 + 0.28 * soft(p * 0.9) + 0.1 * (1.0 - rough);
            pool = smoothstep(0.55, 0.64, deep + (low ? 0.0 : -0.06) - 0.45 * (1.0 - soaked));
            float damp = (0.55 + 0.45 * big) * soaked;
            color *= mix(1.0, 0.5, damp);
            color = mix(color, color * 0.45, pool);
            rough = mix(mix(rough, rough * 0.42 + 0.06, damp), 0.025, pool);
            // Water is thin at its rim and can't wave there.
            if (wetOn > 0.0 && pool > 0.0) ripple = waves(p, px, py, pool, time, rest) + (ground ? stirred(p, max(length(px), length(py)), time) * pool : vec2(0.0));
            lean *= 1.0 - pool;
            if (ground) mirror = 1.0;
          } else if (ground) mirror = 1.0;
          // Along a wall the ground sees half the street only, and dirt gathers.
        }
        // Relief that is finer than a pixel only flickers.
        vec2 whole = lean;
        lean *= (smoothstep(26.0, 6.0, far) * 0.85 + 0.15) * smoothstep(0.03, 0.006, max(fwidth(p.x), fwidth(p.y)));
        if (mirror > 0.0) {
          // What the eye can't make out in wet stone smears what it mirrors.
          rest = rest * pool + 0.15 * pow(rough, 4.0) * (1.0 - pool) + dot(whole, whole) * 0.03 + 5e-5;
          lean *= 0.8;
        }
        lean += ripple;
        lean += vec2(e.y - e.x, e.w - e.z) * 0.8 * (dot(right, vec3(1.0, 0.0, -1.0)) < 0.0 ? vec2(-1.0, 1.0) : vec2(1.0)) * vec2(1.0, a.y > 0.5 && n0.y > 0.0 ? -1.0 : 1.0);
        color = mix(color, color * 1.7 + 0.01, worn * (0.25 + 0.6 * fine));
        vec3 n = normalize(n0 + right * lean.x + up * lean.y);

        #ifdef MILE
          // The picture from above has the lamps themselves. What the houses send back comes on top, and less of it close to their walls.
          vec3 bounced = n0.y > 0.5 ? mileHere(vPlace.xz) + mileAt(vPlace.xz, 5.0) * 0.3 + mileSmog(0.0, 1.0) : airNight(vPlace + n0 * 0.1, n0);
        #else
          vec3 bounced = faded(texture2D(lightMap, vSheet).rgb);
        #endif
        bounced = daylit(bounced, vPlace + n0 * 0.45, n0);
        // Bumps in light that comes from one side. The probes know which.
        vec3 flat_ = air(vPlace + n0 * 0.45, n0), bent = air(vPlace + n0 * 0.45, n);
        bounced *= clamp((bent + 0.004) / (flat_ + 0.004), 0.3, 2.2);
        if (wetOn <= 0.0) mirror = 0.0;
        vec3 c = lit(vPlace, n0, n, look, color, rough, metal, bounced, mirror, rest);

        if (vSkin == 22) c = (room >= 0 ? ROOM_LAMP[room] : vec3(1.0)) * lamps;
        if (vSkin == 21) c = lit(vPlace, n0, n, look, vec3(0.02), 0.1, 0.0, bounced, 0.0, 0.0) + vec3(1.0, 0.36, 0.1) * (1.3 + 0.5 * sin(time * 2.0)) * (0.25 + step(0.94, max(fract(vPlace.y * 3.2), fract((vPlace.x + vPlace.z) * 3.2))) * 3.0);
        #ifdef MILE
          // From far off and above, the smog that hangs in the lamplight is brighter than the street under it.
          c += mileAt(vPlace.xz, 2.0) * 0.07 * smoothstep(40.0, 180.0, far);
        #endif
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}

/** Everything that hangs and stands on the block at night, by what it's made of (the order is MATS in dress/shape.ts). */
export function nightDress(vertexShader: string, art: { value: Texture | null }, area: Area): ShaderMaterial {
  return new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...nightUniforms, art }, side: DoubleSide, vertexShader,
    fragmentShader: /* glsl */ `
      uniform sampler2D art;
      varying vec3 vPlace, vNormal, vPaint, vLight;
      varying vec2 vUv;
      flat varying int vKind;
      flat varying float vOwn;
      ${nightCommon(area)}

      /** A room behind a pane, worked out from where you look in. */
      vec3 behind(vec2 p, vec3 d, float id) {
        vec3 size = vec3(1.7, 1.35, 3.0 + 2.0 * hash1(vec2(id, 3.0)));
        vec3 from = vec3(p, 0.0);
        vec3 t = vec3((sign(d.x) * size.x - from.x) / d.x, (sign(d.y) * size.y - from.y) / d.y, size.z / max(d.z, 0.02));
        float far = min(t.x, min(t.y, t.z));
        vec3 at = from + d * far;
        vec3 wall = mix(vec3(0.5, 0.42, 0.34), vec3(0.34, 0.42, 0.4), hash1(vec2(id, 7.0)));
        vec3 c = wall * (0.8 + 0.3 * soft(at.xy * 3.0 + id));
        if (far == t.y) c = d.y > 0.0 ? vec3(0.55) : vec3(0.12, 0.09, 0.07);
        else if (far == t.z) {
          // A cupboard, a door or shelves on the far wall.
          float k = hash1(vec2(id, 9.0));
          vec2 q = at.xy - vec2(k - 0.5, -0.4);
          if (abs(q.x) < 0.45 && q.y < 0.8) c *= 0.25 + 0.5 * step(0.5, fract(at.y * 3.0 + k)) * step(k, 0.6);
        } else if (at.y < -0.5 && fract(at.z * 0.7 + id * 0.37) < 0.6) c *= 0.3;
        vec3 lamp = vec3(0.0, size.y - 0.35, size.z * 0.5) - at;
        float near = 1.0 / (0.35 + dot(lamp, lamp));
        return c * near * 1.6;
      }

      void main() {
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        vec3 n0 = normalize(vNormal);
        bool thin = vKind == 3 || vKind == 5 || vKind == 7 || vKind == 9;
        if (thin ? dot(n0, look) < 0.0 : !gl_FrontFacing) n0 = -n0;
        vec3 px = dFdx(vPlace), py = dFdy(vPlace);
        vec2 ux = dFdx(vUv), uy = dFdy(vUv);
        vec3 right = px * uy.y - py * ux.y, up = py * ux.x - px * uy.x;
        float turned = sign(ux.x * uy.y - uy.x * ux.y);
        right = normalize(right * turned + 1e-9);
        up = normalize(up * turned + 1e-9);
        vec2 p = vUv;
        vec3 color = vPaint, glow = vec3(0.0);
        vec2 lean = vec2(0.0);
        float rough = 0.6, metal = 0.0, through = 0.0;
        float big = cloudy(p * 0.7 + vPlace.xy * 0.3), fine = cloudy(p * 8.0);
        int layer = vKind == 18 || vKind == 0 || vKind == 1 ? 11 : vKind == 22 ? 17 : vKind == 20 ? 8 : vKind == 21 ? 3 : vKind == 6 ? 4 : vKind == 11 ? 12 : vKind == 23 ? 18 : vKind == 24 ? 22 : vKind == 25 ? 21 : vKind == 26 ? 20 : -1;
        if (layer >= 0) {
          vec3 seen;
          float scale = layer == 11 ? 1.1 : layer == 17 ? 0.8 : layer == 8 ? 1.8 : layer == 18 ? 1.45 : layer == 21 ? 1.9 : layer == 22 ? 1.7 : layer == 20 ? 2.6 : 2.2;
          photo(layer, p / scale + floor(vPlace.xz * 0.21) * 0.37, seen, lean, rough);
          vec3 mean = SURF_MEAN[layer];
          vec3 near = seen / mean;
          if (layer != 17 && layer < 18) near = mix(vec3(dot(near, vec3(0.333))), near, 0.35);
          color *= clamp(mix(vec3(1.0), near, 0.85), 0.0, 4.0);
          metal = vKind == 18 || vKind == 1 ? 0.35 : vKind == 20 ? 0.5 : vKind == 22 ? 0.2 : 0.0;
          rough = clamp(rough * (vKind == 18 ? 0.9 : 0.85), 0.12, 1.0);
          color *= 0.65 + 0.6 * big;
        } else if (vKind == 14) {
          // Gas in a tube: white where you look through the most of it.
          float core = pow(max(0.0, dot(n0, look)), 2.2);
          vec3 gas = wakeLoud(vPaint, vOwn);
          glow = gas * 5.5 + (gas + 0.25 * max(gas.r, max(gas.g, gas.b))) * 5.0 * core;
          if (fwidth(vPlace.x) + fwidth(vPlace.y) > 0.03) glow = gas * 7.0;
          color = vec3(0.05);
          rough = 0.1;
        } else if (vKind == 15) {
          float id = floor((p.x + 8.0) / 16.0);
          vec2 q = vec2(p.x - id * 16.0, p.y);
          vec3 d = -look;
          // Glass is flat, so its own right and up follow from the way it faces. Worked out from corner to corner of a pixel, they'd tremble.
          vec3 level = normalize(cross(vec3(0.0, 1.0, 0.0), n0));
          right = level * (dot(level, right) < 0.0 ? -1.0 : 1.0);
          up = cross(n0, level);
          vec3 in_ = vec3(dot(d, right), dot(d, up), max(0.03, dot(d, -n0)));
          // The height of the pane's middle, the same all over it.
          float mid = floor((vPlace.y - p.y) * 4.0 + 0.37);
          float k = hash1(vec2(id, mid));
          vec3 room = behind(q, in_, id + floor(mid * 0.083) * 7.0);
          // Curtains, half drawn or shut.
          float shut = k < 0.4 ? 9.0 : k < 0.75 ? (0.62 - abs(q.x)) * -1.0 + 0.24 : -1.0;
          float fold = 0.75 + 0.25 * sin(q.x * 42.0 + sin(q.y * 2.0));
          room = mix(room, vec3(0.5, 0.42, 0.33) * fold * (0.55 + 0.35 * soft(q * 1.4 + id)), smoothstep(0.0, 0.03, shut));
          glow = room * vPaint * 1.7;
          color = vec3(0.012);
          rough = 0.06;
          lean = (vec2(soft(p * 1.3), soft(p * 1.3 + 5.0)) - 0.5) * 0.03;
        } else if (vKind == 16) {
          vec4 t = texture2D(art, vUv);
          // Lamps stand behind the sheet, and it is grimy at the rim.
          float lamp = 0.82 + 0.25 * soft(vPlace.yx * 2.4 + 3.0);
          t.rgb = mix(t.rgb, wakeSheet(t.rgb, vOwn), loudness(t.rgb));
          glow = t.rgb * lamp * 2.3 * (vPaint * 0.4 + 0.6);
          color = t.rgb * 0.4;
          rough = 0.18;
        } else if (vKind == 17) {
          // The mood of the square, as somebody at the company reads it: every band a feeling, rising as long as people have it.
          vec2 size = vec2(1.16, 4.3);
          vec2 uv = vec2(fract(vUv.x), vUv.y);
          const float pitch = 0.012;
          vec2 dots = uv * size / pitch;
          float sharp = clamp(1.4 - max(fwidth(dots.x), fwidth(dots.y)) * 1.6, 0.0, 1.0);
          vec2 at = mix(uv, (floor(dots) + 0.5) * pitch / size, sharp);
          float side = floor(vUv.x), row = at.y * 46.0 - time * 0.55;
          float id = floor(row), k = hash1(vec2(id, 3.0)), much = 0.25 + 0.75 * soft(vec2(id * 0.21, time * 0.13));
          float wide = much * (0.55 + 0.45 * sin(id * 1.7 + time * 0.9 + side));
          vec3 hue = k < 0.3 ? vec3(0.15, 0.75, 1.0) : k < 0.5 ? vec3(1.0, 0.18, 0.12) : k < 0.68 ? vec3(0.42, 0.25, 1.0) : k < 0.85 ? vec3(1.0, 0.62, 0.12) : vec3(1.0, 0.9, 0.8);
          float bar = step(abs(at.x - 0.5), 0.46 * wide) * step(0.22, fract(row));
          vec3 pic = hue * bar * (0.1 + 0.3 * much * much) + hue * 0.004;
          vec2 cell = fract(dots) - 0.5;
          vec3 lamp = smoothstep(0.42, 0.2, length(cell)) * vec3(2.6);
          glow = pic * mix(vec3(1.0), lamp, sharp) * 1.7;
          color = vec3(0.01);
          rough = 0.35;
        } else if (vKind == 27) {
          // Pebbles as long as a thumb, each with its own gray. Too far off to tell them apart, only the patches stay.
          vec2 id, under;
          float wide = max(fwidth(p.x), fwidth(p.y)), close = smoothstep(0.5, 0.1, wide * 21.0);
          // Stones on top, and between them smaller ones that lie deeper.
          vec2 bent = p + 0.012 * (vec2(soft(p * 31.0), soft(p * 31.0 + 9.0)) - 0.5);
          float gap = cracks(bent * 21.0, id), low = cracks(bent * 47.0 + 3.0, under), one = hash1(id), up = smoothstep(0.1, 0.3, gap) * step(0.3, one);
          float top = (0.72 + 0.62 * hash1(id + 3.0)) * (0.8 + 0.2 * smoothstep(0.1, 0.5, gap)), deep = (0.3 + 0.5 * hash1(under)) * (0.4 + 0.6 * smoothstep(0.0, 0.2, low));
          // From afar: where feet went it is thinner and darker, and nothing is even.
          float grain = mix(1.0, 0.72 + 0.56 * cloudy(p * 11.0), smoothstep(0.12, 0.02, wide)), worn = smoothstep(0.42, 0.68, cloudy(p * 0.34 + 5.0));
          color *= mix(0.72 * grain, mix(deep, top, up), close) * (0.72 + 0.56 * cloudy(p * 1.3)) * (1.0 - 0.3 * worn);
          color = mix(color, color * vec3(1.06, 0.98, 0.86), hash1(id + 5.0) * close);
          lean = (vec2(one, hash1(id + 7.0)) - 0.5) * 0.9 * close * up;
          rough = 0.6 + 0.25 * one * close;
        } else if (vKind == 19) {
          color *= 0.8 + 0.4 * fine;
          rough = 0.45 + 0.3 * big;
          lean = (vec2(soft(p * 30.0), soft(p * 30.0 + 4.0)) - 0.5) * 0.1;
        } else if (vKind == 4) {
          color *= 0.9 + 0.2 * big;
          rough = 0.12 + 0.2 * smoothstep(0.55, 0.8, fine);
          lean = (vec2(soft(p * 16.0), soft(p * 16.0 + 4.0)) - 0.5) * 0.12;
        } else if (vKind == 3 || vKind == 5) {
          // Threads over and under each other, each a little different, then creases from wear. Nothing in cloth or paper mirrors.
          vec2 thread = p * 420.0, turn_ = floor(thread);
          float close = clamp(1.3 - max(fwidth(thread.x), fwidth(thread.y)) * 1.6, 0.0, 1.0) * (vKind == 3 ? 1.0 : 0.0);
          float over = mod(turn_.x + turn_.y, 2.0);
          vec2 round_ = fract(thread) - 0.5;
          float slub = soft(vec2(p.x * 420.0, p.y * 14.0)) + soft(vec2(p.x * 14.0, p.y * 420.0)) - 1.0;
          color *= 0.86 + 0.28 * big;
          color *= 1.0 + close * (0.16 * slub - 0.5 * dot(round_, round_) + 0.05);
          color = mix(color, color * 0.5, smoothstep(0.55, 0.8, cloudy(p * 1.8 + 5.0)) * 0.25);
          lean = vec2(cloudy(vec2(p.x * 7.0, p.y * 1.4)) - 0.5, cloudy(vec2(p.x * 2.1, p.y * 3.4) + 7.0) - 0.5) * 0.45 + (vec2(soft(vec2(p.x * 26.0, p.y * 7.0)), soft(vec2(p.x * 9.0, p.y * 24.0) + 4.0)) - 0.5) * 0.07;
          lean += close * 0.5 * (over > 0.5 ? vec2(round_.x, 0.0) : vec2(0.0, round_.y));
          through = 0.5;
          rough = 1.0;
        } else if (vKind == 9) {
          vec4 t = texture2D(art, vUv);
          if (t.a < 0.5) discard;
          color = t.rgb * t.rgb * 0.5 * (0.7 + 0.5 * cloudy(vPlace.xy * 4.0 + vPlace.zz));
          lean = (vec2(cloudy(vPlace.xy * 9.0 + vPlace.zz), cloudy(vPlace.xy * 9.0 + 4.0 + vPlace.zz)) - 0.5) * 0.25;
          rough = 0.55;
        } else if (vKind == 7 && p.x < -5.0) {
          // Leaves cut out of a square: a maple's, or a cherry's blossom. From farther off than one can see that, the square stays whole.
          bool rose = p.x < -15.0;
          vec2 q = p + vec2(rose ? 20.0 : 10.0, 0.0);
          float a = atan(q.x, q.y), r = length(q), wide = rose ? 0.5 + 0.5 * cos(a * 5.0) : 0.5 + 0.5 * cos(a * 3.5);
          float edge = rose ? 0.5 + 0.46 * sqrt(wide) - 0.16 * smoothstep(0.9, 1.0, wide) : (0.3 + 0.7 * wide * sqrt(wide)) * (1.05 - 0.16 * abs(a));
          float seen = fwidth(r);
          if (r > edge + seen * 0.8 && !(abs(q.x) < 0.045 && q.y < 0.0) && seen < 0.7) discard;
          color *= rose ? mix(vec3(0.95, 0.4, 0.5), vec3(1.05), smoothstep(0.08, 0.5, r)) : vec3(0.75 + 0.35 * r) * (1.0 - 0.25 * smoothstep(0.96, 1.0, wide) * step(r, edge));
        } else {
          color *= 0.85 + 0.3 * fine;
        }
        lean *= smoothstep(22.0, 5.0, far) * 0.9 + 0.1;
        vec3 n = normalize(n0 + right * lean.x + up * lean.y);
        // Below zero is the light in the air, and what lamps of its own add to it: how far it lies under -1.
        vec3 bounced = vLight.x < 0.0 ? air(vPlace, n) + max(-vLight - 1.0, 0.0) : daylit(faded(vLight), vPlace + n0 * 0.2, n0);
        if (vLight.x >= 0.0 && (layer >= 0 || through > 0.0)) bounced *= clamp((air(vPlace + n0 * 0.2, n) + 0.004) / (air(vPlace + n0 * 0.2, n0) + 0.004), 0.3, 2.2);
        vec3 c = through > 0.0 ? woven(vPlace, n0, n, look, color, bounced, through) : lit(vPlace, n0, n, look, color, rough, metal, bounced, 0.0, 0.0);
        c += glow;
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}
