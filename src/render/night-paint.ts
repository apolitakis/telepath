import { DoubleSide, Matrix4, ShaderMaterial, type Texture } from 'three';
import { ROOMS } from '../content/rooms.ts';
import { INDOORS } from '../content/night.ts';
import { linear } from '../content/looks.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared } from './light.ts';
import { SURFACE_PARS, surfaces } from './night-surfaces.ts';

/** The street seen from under the ground, for everything flat and wet. */
export const wet = { wetPicture: { value: null as Texture | null }, wetMatrix: { value: new Matrix4() }, wetOn: { value: 0 } };

const v3 = (v: readonly number[]): string => `vec3(${v.map((c) => c.toFixed(4)).join(', ')})`;
const rooms = (name: string, call: (r: (typeof ROOMS)[number]) => readonly number[]): string => `const vec3 ${name}[${ROOMS.length}] = vec3[${ROOMS.length}](${ROOMS.map((r) => v3(call(r))).join(', ')});`;

const COMMON = /* glsl */ `
  uniform sampler2D wetPicture;
  uniform mat4 wetMatrix;
  uniform float wetOn, time;
  ${LIGHT_PARS}
  ${GRAIN}
  ${SURFACE_PARS}
  ${rooms('ROOM_LO', (r) => r.lo)}
  ${rooms('ROOM_HI', (r) => r.hi)}
  ${rooms('ROOM_LAMP', (r) => linear(INDOORS[r.id].lamp).map((c) => c * INDOORS[r.id].power))}
  int roomOf(vec3 at) {
    for (int i = 0; i < ${ROOMS.length}; i++) if (all(greaterThan(at, ROOM_LO[i])) && all(lessThan(at, ROOM_HI[i]))) return i;
    return -1;
  }

  /** What lies in water at a place: sharp when calm, drawn out toward you when the ground is rough. */
  vec3 mirrored(vec3 place, vec3 n, float rough) {
    vec4 q = wetMatrix * vec4(place, 1.0);
    vec2 at = q.xy / q.w + (viewMatrix * vec4(n.x, 0.0, n.z, 0.0)).xy * vec2(0.16, 0.5);
    float lod = rough * 7.5;
    vec3 sum = vec3(0.0);
    float all_ = 0.0;
    float jump = spin(gl_FragCoord.xy) / 6.2831853 - 0.5;
    for (int i = -5; i <= 5; i++) {
      float t = (float(i) + jump * 0.6) * 0.6;
      float w = exp(-t * t * 0.22);
      sum += w * min(textureLod(wetPicture, at + vec2(0.0, t * rough * 0.05), lod).rgb, vec3(12.0));
      all_ += w;
    }
    return sum / all_;
  }

  /** Light on a surface: what bounced here, the glow from the south, casts, and what it mirrors. */
  vec3 lit(vec3 place, vec3 flat_, vec3 n, vec3 look, vec3 color, float rough, float metal, vec3 bounced, float mirror) {
    float facing = max(0.0, dot(n, sunWay));
    float shade = facing > 0.0 ? sunny(place, flat_) : 0.0;
    vec3 c = color * (1.0 - metal) * (bounced + sunColor * facing * shade + thoughts(place, n));
    vec3 way = reflect(-look, n);
    float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
    vec3 f = mix(vec3(0.04), color, metal);
    f += (max(vec3(1.0 - rough), f) - f) * edgeOn;
    vec3 seen = mirror > 0.0 ? mirrored(place, n - flat_, rough) : reflected(place, way, rough, bounced);
    // Cracks and folds don't mirror the open street.
    c += f * seen * (mirror > 0.0 ? mirror : 1.0);
    c += f * thoughts(place, way) * (1.0 - rough) * 3.0;
    return c;
  }
`;

const uniforms = { ...shared, ...surfaces, ...wet };

/** The block at night. Its corners come from render/block.ts, its surfaces from photographs. */
export function nightBlock(vertexShader: string, lamps: { value: number }): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...uniforms, lamps }, vertexShader,
    fragmentShader: /* glsl */ `
      uniform sampler2D lightMap;
      uniform float lamps;
      varying vec3 vPlace, vNormal;
      varying vec2 vSheet, vFoot;
      varying vec4 vEdges;
      flat varying int vSkin, vTall;
      ${COMMON}
      void main() {
        vec3 n0 = normalize(vNormal), a = abs(n0);
        vec3 right = a.x > 0.5 ? vec3(0.0, 0.0, -sign(n0.x)) : vec3(a.y > 0.5 ? 1.0 : sign(n0.z), 0.0, 0.0);
        vec3 up = a.y > 0.5 ? vec3(0.0, 0.0, -sign(n0.y)) : vec3(0.0, 1.0, 0.0);
        vec2 p = vec2(dot(vPlace, right), dot(vPlace, up));
        float wall = 1.0 - a.y;
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        int room = roomOf(vPlace + n0 * 0.1);
        int which = vSkin;
        if (room >= 0 && ((vSkin >= 2 && vSkin <= 4) || vSkin == 6 || vSkin == 7 || vSkin == 12)) which = ${23} + room * 3 + (n0.y > 0.5 ? 1 : n0.y < -0.5 ? 2 : 0);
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
        float worn = max(max(e.x, e.y), max(e.z, e.w));
        float mirror = 0.0;
        bool outside = room < 0;
        if (wall > 0.5) {
          // Rain runs down from every ledge and takes the dirt with it. Below, feet and spray.
          float streak = cloudy(vec2(p.x * 3.1, p.y * 0.18) + big);
          float under = outside ? smoothstep(2.6, 0.0, vFoot.y) * smoothstep(0.45, 0.7, streak) : 0.0;
          float low = smoothstep(outside ? 0.9 : 0.25, 0.0, vFoot.x + 0.3 * fine - 0.15) * step(vPlace.y, 1.4);
          color *= 1.0 - 0.55 * under - 0.5 * low;
          if (outside) rough = mix(rough, 0.28, clamp(low * 0.8 + under * 0.35, 0.0, 1.0));
        } else if (n0.y > 0.5) {
          bool ground = vPlace.y < 0.05;
          if (outside) {
            // Water stands where the ground is low, and in the joints. Everything else is only damp.
            float deep = cloudy(p * 0.23 + 3.0) * 0.8 + 0.28 * soft(p * 0.9) + 0.1 * (1.0 - rough);
            float pool = smoothstep(0.55, 0.64, deep + (vPlace.y > 0.05 ? -0.06 : 0.0));
            float damp = 0.55 + 0.45 * big;
            color *= mix(1.0, 0.5, damp);
            color = mix(color, color * 0.45, pool);
            rough = mix(mix(rough, rough * 0.42 + 0.06, damp), 0.025, pool);
            vec2 ripple = (vec2(soft(p * 7.0 + time * 0.6), soft(p * 7.0 + 9.0 - time * 0.5)) - 0.5) * 0.016;
            lean = mix(lean, ripple, pool);
            if (ground) mirror = 1.0;
          } else if (ground) mirror = 1.0;
          // Along a wall the ground sees half the street only, and dirt gathers.
        }
        // Relief that is finer than a pixel only flickers.
        lean *= (smoothstep(26.0, 6.0, far) * 0.85 + 0.15) * smoothstep(0.03, 0.006, max(fwidth(p.x), fwidth(p.y)));
        lean += vec2(e.y - e.x, e.w - e.z) * 0.8 * (dot(right, vec3(1.0, 0.0, -1.0)) < 0.0 ? vec2(-1.0, 1.0) : vec2(1.0)) * vec2(1.0, a.y > 0.5 && n0.y > 0.0 ? -1.0 : 1.0);
        color = mix(color, color * 1.7 + 0.01, worn * (0.25 + 0.6 * fine));
        vec3 n = normalize(n0 + right * lean.x + up * lean.y);

        vec3 bounced = texture2D(lightMap, vSheet).rgb;
        // Bumps in light that comes from one side. The probes know which.
        vec3 flat_ = air(vPlace + n0 * 0.3, n0), bent = air(vPlace + n0 * 0.3, n);
        bounced *= clamp((bent + 0.004) / (flat_ + 0.004), 0.3, 2.2);
        if (wetOn < 0.5) mirror = 0.0;
        vec3 c = lit(vPlace, n0, n, look, color, rough, metal, bounced, mirror);

        if (vSkin == 22) c = (room >= 0 ? ROOM_LAMP[room] : vec3(1.0)) * lamps;
        if (vSkin == 21) c = lit(vPlace, n0, n, look, vec3(0.02), 0.1, 0.0, bounced, 0.0) + vec3(1.0, 0.36, 0.1) * (1.3 + 0.5 * sin(time * 2.0)) * (0.25 + step(0.94, max(fract(vPlace.y * 3.2), fract((vPlace.x + vPlace.z) * 3.2))) * 3.0);
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}

/** Everything that hangs and stands on the block at night, by what it's made of (the order is MATS in dress/shape.ts). */
export function nightDress(vertexShader: string, art: { value: Texture | null }): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...uniforms, art }, side: DoubleSide, vertexShader,
    fragmentShader: /* glsl */ `
      uniform sampler2D art;
      varying vec3 vPlace, vNormal, vPaint, vLight;
      varying vec2 vUv;
      flat varying int vKind;
      ${COMMON}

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

      /** An eye as large as a house, in rows of colored lamps. It looks at you. */
      vec3 eyeOf(vec2 uv, vec3 toward, float wide) {
        vec2 q = (uv - vec2(0.5, 0.56)) * vec2(wide, 1.0) * 2.0;
        float blink = smoothstep(0.0, 0.12, abs(fract(time * 0.083) - 0.5) * 2.0 - 0.0);
        float slow = sin(time * 0.23) * 0.04;
        vec2 aim = clamp(toward.xy / max(0.35, toward.z) * 0.32, vec2(-0.55, -0.2), vec2(0.55, 0.2));
        float open = mix(0.02, 1.0, blink);
        float upper = (0.62 + slow) * (1.0 - pow(abs(q.x) / 1.55, 2.0)) * open, lower = -0.42 * (1.0 - pow(abs(q.x) / 1.55, 2.0)) * (0.6 + 0.4 * open);
        vec3 skin = vec3(0.10, 0.15, 0.3) * (0.7 + 0.5 * soft(q * 3.0)) * (1.0 - 0.35 * length(q));
        skin += vec3(0.2, 0.26, 0.42) * exp(-abs(q.y - upper - 0.12) * 16.0) * 0.5;
        // Lashes.
        float lash = smoothstep(0.06, 0.0, abs(fract(q.x * 9.0 + (q.y - upper) * (q.x > 0.0 ? 1.4 : -1.4)) - 0.5) - 0.08) * smoothstep(0.2, 0.0, q.y - upper) * step(upper, q.y);
        skin *= 1.0 - 0.9 * lash;
        vec2 i = q - aim - vec2(0.0, 0.04);
        float r = length(i), a = atan(i.y, i.x);
        float fibers = soft(vec2(a * 14.0, r * 5.0)) * 0.6 + soft(vec2(a * 37.0, r * 9.0)) * 0.4;
        vec3 iris = mix(vec3(1.0, 0.45, 0.1), vec3(0.1, 0.55, 0.85), smoothstep(0.16, 0.4, r)) * (0.35 + 1.3 * fibers) * smoothstep(0.5, 0.42, r);
        float pupil = 0.15 + 0.02 * sin(time * 0.9);
        iris *= smoothstep(pupil, pupil + 0.03, r);
        vec3 white = vec3(0.62, 0.68, 0.76) * (0.95 - 0.4 * abs(q.x)) * (1.0 - 0.5 * smoothstep(0.24, 0.0, upper - q.y));
        vec3 ball = mix(iris, white, smoothstep(0.455, 0.5, r));
        ball += vec3(1.0) * smoothstep(0.08, 0.05, length(i - vec2(-0.14, 0.15)));
        float in_ = smoothstep(-0.012, 0.012, upper - q.y) * smoothstep(-0.012, 0.012, q.y - lower);
        return mix(skin, ball, in_);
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
        int layer = vKind == 18 || vKind == 0 || vKind == 1 ? 11 : vKind == 22 ? 17 : vKind == 20 ? 8 : vKind == 21 ? 3 : vKind == 6 ? 4 : vKind == 11 ? 12 : -1;
        if (layer >= 0) {
          vec3 seen;
          float scale = layer == 11 ? 1.1 : layer == 17 ? 0.8 : layer == 8 ? 1.8 : 2.2;
          photo(layer, p / scale + floor(vPlace.xz * 0.21) * 0.37, seen, lean, rough);
          vec3 mean = SURF_MEAN[layer];
          vec3 near = seen / mean;
          if (layer != 17) near = mix(vec3(dot(near, vec3(0.333))), near, 0.35);
          color *= clamp(mix(vec3(1.0), near, 0.85), 0.0, 4.0);
          metal = vKind == 18 || vKind == 1 ? 0.35 : vKind == 20 ? 0.5 : vKind == 22 ? 0.2 : 0.0;
          rough = clamp(rough * (vKind == 18 ? 0.9 : 0.85), 0.12, 1.0);
          color *= 0.65 + 0.6 * big;
        } else if (vKind == 14) {
          // Gas in a tube: white where you look through the most of it.
          float core = pow(max(0.0, dot(n0, look)), 2.2);
          glow = vPaint * 5.5 + (vPaint + 0.25) * 5.0 * core;
          if (fwidth(vPlace.x) + fwidth(vPlace.y) > 0.03) glow = vPaint * 7.0;
          color = vec3(0.05);
          rough = 0.1;
        } else if (vKind == 15) {
          float id = floor((p.x + 8.0) / 16.0);
          vec2 q = vec2(p.x - id * 16.0, p.y);
          vec3 d = -look;
          vec3 in_ = vec3(dot(d, right), dot(d, up), max(0.03, dot(d, -n0)));
          float k = hash1(vec2(id, vPlace.y));
          vec3 room = behind(q, in_, id + floor(vPlace.y * 0.33) * 7.0);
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
          glow = t.rgb * lamp * 2.3 * (vPaint * 0.4 + 0.6);
          color = t.rgb * 0.4;
          rough = 0.18;
        } else if (vKind == 17) {
          bool main_ = vUv.x < 1.5;
          vec2 size = main_ ? vec2(13.0, 7.0) : vec2(1.16, 4.3);
          vec2 uv = main_ ? vUv : vec2(fract(vUv.x), vUv.y);
          float pitch = main_ ? 0.034 : 0.012;
          vec2 dots = uv * size / pitch;
          float sharp = clamp(1.4 - max(fwidth(dots.x), fwidth(dots.y)) * 1.6, 0.0, 1.0);
          vec2 at = mix(uv, (floor(dots) + 0.5) * pitch / size, sharp);
          vec3 toward = vec3(dot(look, right), dot(look, up), dot(look, n0));
          vec3 pic;
          if (main_) {
            // Now and then a row slips.
            float slip = step(0.985, hash1(vec2(floor(at.y * 22.0), floor(time * 9.0)))) * step(0.9, sin(time * 0.7)) * 0.05;
            pic = eyeOf(at + vec2(slip, 0.0), toward, size.x / size.y);
            vec2 line_ = (at - vec2(0.06, 0.05)) / vec2(0.88, 0.17);
            if (all(greaterThan(line_, vec2(0.0))) && all(lessThan(line_, vec2(1.0)))) pic = mix(pic, vec3(1.3), texture2D(art, vec2((1.0 + 1022.0 * line_.x), 2048.0 - 1889.0 + 158.0 * line_.y) / 2048.0).r);
          } else {
            // A crowd's thoughts, as rings that rise.
            vec2 q = (at - vec2(0.5, 0.0)) * size;
            float side = floor(vUv.x);
            float field = cloudy(vec2(q.x * 1.6 + side * 5.0, q.y * 0.9 - time * 0.12)) + 0.1 * sin(q.y * 2.0 - time * 0.4);
            float bands = abs(fract(field * 11.0) - 0.5);
            pic = mix(vec3(1.0, 0.42, 0.2), vec3(1.0, 0.86, 0.7), soft(vec2(q.y * 0.6 - time * 0.1, side))) * smoothstep(0.17, 0.05, bands) * smoothstep(0.5, 0.42, abs(at.x - 0.5)) * 1.2;
          }
          vec2 cell = fract(dots) - 0.5;
          vec3 lamp = smoothstep(0.42, 0.2, length(cell)) * vec3(2.6);
          glow = pic * mix(vec3(1.0), lamp, sharp) * 1.7;
          color = vec3(0.01);
          rough = 0.35;
        } else if (vKind == 19) {
          color *= 0.8 + 0.4 * fine;
          rough = 0.45 + 0.3 * big;
          lean = (vec2(soft(p * 30.0), soft(p * 30.0 + 4.0)) - 0.5) * 0.1;
        } else if (vKind == 4) {
          color *= 0.9 + 0.2 * big;
          rough = 0.12 + 0.2 * smoothstep(0.55, 0.8, fine);
          lean = (vec2(soft(p * 16.0), soft(p * 16.0 + 4.0)) - 0.5) * 0.12;
        } else if (vKind == 3 || vKind == 5) {
          float weave = sin(p.x * 900.0) * sin(p.y * 900.0) * clamp(1.0 - fwidth(p.x) * 420.0, 0.0, 1.0);
          color *= (0.8 + 0.4 * big) * (0.95 + 0.1 * weave);
          color = mix(color, color * 0.4, smoothstep(0.55, 0.75, cloudy(p * 1.8 + 5.0)) * 0.6);
          lean = vec2(cloudy(vec2(p.x * 4.0, p.y * 0.9)) - 0.5, cloudy(p * 1.7) - 0.5) * 0.4;
          through = 0.5;
          rough = 0.4 + 0.3 * big;
        } else if (vKind == 9) {
          vec4 t = texture2D(art, vUv);
          if (t.a < 0.5) discard;
          color = t.rgb * t.rgb * 0.5 * (0.7 + 0.5 * cloudy(vPlace.xy * 4.0 + vPlace.zz));
          lean = (vec2(cloudy(vPlace.xy * 9.0 + vPlace.zz), cloudy(vPlace.xy * 9.0 + 4.0 + vPlace.zz)) - 0.5) * 0.25;
          rough = 0.55;
        } else {
          color *= 0.85 + 0.3 * fine;
        }
        lean *= smoothstep(22.0, 5.0, far) * 0.9 + 0.1;
        vec3 n = normalize(n0 + right * lean.x + up * lean.y);
        vec3 bounced = vLight.x < 0.0 ? air(vPlace, n) : vLight;
        if (vLight.x >= 0.0 && layer >= 0) bounced *= clamp((air(vPlace + n0 * 0.2, n) + 0.004) / (air(vPlace + n0 * 0.2, n0) + 0.004), 0.3, 2.2);
        vec3 c = lit(vPlace, n0, n, look, color, rough, metal, bounced, 0.0);
        if (through > 0.0) c += color * air(vPlace, -n0) * through;
        c += glow;
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}
