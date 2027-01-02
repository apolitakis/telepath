import { BufferAttribute, BufferGeometry, Color, LinearFilter, LinearMipmapLinearFilter, ShaderMaterial, SRGBColorSpace, Texture, ImageBitmapLoader, Vector4 } from 'three';
import { unpacked } from './files.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { SHAPED } from './shaped.ts';

/** What tools/hand.py made: the hand up close, the same with fewer corners, and the sleeve. Empty until they have come. */
export const shapes = { fine: new BufferGeometry(), plain: new BufferGeometry(), sleeve: new BufferGeometry() };
const pictures = { skin: { value: null as Texture | null }, relief: { value: null as Texture | null } };
let coming: Promise<void> | null = null;

export function loadHands(): Promise<void> {
  return (coming ??= Promise.all([shape(), picture('skin'), picture('relief')]).then(() => {}));
}

const from = (name: string): string => new URL(`hand/${name}`, document.baseURI).href;

async function picture(name: 'skin' | 'relief'): Promise<void> {
  const image = await new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).loadAsync(from(`${name}.webp`));
  const t = new Texture(image as unknown as HTMLImageElement);
  if (name === 'skin') t.colorSpace = SRGBColorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 8;
  t.flipY = false;
  t.needsUpdate = true;
  pictures[name].value = t;
}

async function shape(): Promise<void> {
  const raw = await unpacked(await (await fetch(from('hand.glb'))).arrayBuffer());
  const long = new Uint32Array(raw, 12, 1)[0];
  const head = (JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 20, long))) as { extras: { levels: { corners: number; triangles: number }[] } }).extras;
  let at = 28 + long;
  const base = at;
  const take = <T>(make: new (b: ArrayBuffer, o: number, n: number) => T, bytes: number, n: number): T => {
    at = base + Math.ceil((at - base) / 4) * 4;
    const out = new make(raw, at, n);
    at += n * bytes;
    return out;
  };
  head.levels.forEach(({ corners, triangles }, i) => {
    const g = [shapes.fine, shapes.plain, shapes.sleeve][i];
    const places = take(Float32Array, 4, corners * 3);
    // The scanned arm hangs down from the wrist, and the sleeve runs straight on. So the arm does as well.
    if (i < 2) for (let k = 2; k < places.length; k += 3) places[k - 1] += 0.25 * Math.max(0, places[k] - 0.006);
    g.setAttribute('position', new BufferAttribute(places, 3));
    g.setAttribute('normal', new BufferAttribute(take(Int16Array, 2, corners * 3), 3, true));
    g.setAttribute('uv', new BufferAttribute(take(Uint16Array, 2, corners * 2), 2, true));
    g.setAttribute('skinIndex', new BufferAttribute(take(Uint8Array, 1, corners * 4), 4));
    g.setAttribute('skinWeight', new BufferAttribute(take(Uint8Array, 1, corners * 4), 4, true));
    g.setAttribute('part', new BufferAttribute(take(Uint8Array, 1, corners), 1));
    g.setIndex(new BufferAttribute(take(Uint32Array, 4, triangles * 3), 1));
  });
}

export interface HandUniforms {
  /** Black ink from the hands upward: how far it has come, 0 to 1. */
  ink: { value: number };
  /** Light in the tracks under the skin. */
  inner: { value: Color };
  struck: { value: Color };
  /** Somebody else's glove, or the color of a projected hand, with 1 for a glove and 2 for a hand of light. */
  glove: { value: Vector4 };
  shell: { value: Color };
  hem: { value: Color };
}
export const handUniforms = (): HandUniforms => ({
  ink: { value: 0 }, inner: { value: new Color(0, 0, 0) }, struck: { value: new Color(0, 0, 0) }, glove: { value: new Vector4(0, 0, 0, 0) }, shell: { value: new Color(0x17181a) }, hem: { value: new Color(0x0b0b0c) },
});

const VERTEX = /* glsl */ `
  attribute float part;
  varying vec3 vPlace, vNormal, vOwn;
  varying vec2 vUv;
  varying float vPart;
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
    vUv = uv;
    vPart = part;
    vNormal = mat3(modelMatrix) * objectNormal;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
  }`;

/** Skin: light goes in and comes out red a little further on, oil on top mirrors the street, and the tracks can light up. */
export function skinMaterial(own: HandUniforms): ShaderMaterial {
  return new ShaderMaterial({
    defines: { STEADY: 1 }, uniformsGroups: [sharedBlock], uniforms: { ...shared, ...pictures, ...own }, vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D skin, relief;
      uniform float ink, time;
      uniform vec3 inner, struck;
      uniform vec4 glove;
      varying vec3 vPlace, vNormal, vOwn;
      varying vec2 vUv;
      varying float vPart;
      ${LIGHT_PARS}
      ${GRAIN}
      ${SHAPED}
      void main() {
        vec3 n0 = normalize(vNormal);
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        vec4 deep = texture2D(relief, vUv);
        vec3 color = texture2D(skin, vUv).rgb;
        vec3 right, up;
        axes(vPlace, vUv, n0, right, up);
        vec2 lean = (deep.xy - 0.5) * 2.0;
        float rough = deep.z, tracks = smoothstep(0.25, 0.75, deep.w), nail = smoothstep(0.3, 0.7, vPart);
        float skinny = 1.0;
        if (glove.w > 1.5) {
          // Thrown into the air by a projector: brightest at its edges, in lines that crawl, and now and then a line jumps.
          vec3 m = normalize(n0 + right * lean.x * 0.7 + up * lean.y * 0.7);
          float thin = pow(1.0 - max(0.0, dot(m, look)), 1.6);
          float sharp = smoothstep(0.004, 0.0012, fwidth(vPlace.y));
          float lines = mix(0.75, 0.5 + 0.5 * smoothstep(-0.2, 0.5, sin(vPlace.y * 1100.0 - time * 9.0)), sharp);
          float jump = step(0.985, sin(vPlace.y * 23.0 + time * 2.1)) * 0.8;
          float much = 0.10 + 1.15 * thin + tracks * 1.6 + nail * 0.35 + jump;
          vec3 g = (glove.rgb * 0.85 + 0.06 + 0.25 * glove.rgb * thin) * much * lines * 2.1;
          gl_FragColor = vec4(g + struck * 0.3, clamp(0.25 + 0.5 * thin, 0.0, 0.8) * lines);
          return;
        } else if (glove.w > 0.5) {
          color = glove.rgb * (0.7 + 0.6 * cloudy(vUv * 24.0));
          lean = lean * 0.6 + (vec2(soft(vUv * 420.0), soft(vUv * 420.0 + 7.0)) - 0.5) * 0.35;
          rough = 0.5;
          tracks = nail = skinny = 0.0;
        }
        vec3 n = normalize(n0 + right * lean.x + up * lean.y);
        // Red light spreads furthest under skin, so it sees the soft shape, and blue the fine one.
        vec3 nr = normalize(mix(n, n0, 0.75 * skinny)), ng = normalize(mix(n, n0, 0.35 * skinny));
        color = mix(color, vec3(0.018, 0.022, 0.03), tracks * 0.82);
        vec3 light = vec3(air(vPlace, nr).r, air(vPlace, ng).g, air(vPlace, n).b);
        vec4 lamp = lampOf(vPlace);
        lamp.xyz = normalize(lamp.xyz + look * 0.15);
        vec3 strong = air(vPlace, lamp.xyz) * lamp.w;
        // Skin turns away from a lamp red, not black.
        vec3 toward = max(vec3(0.0), (vec3(dot(nr, lamp.xyz), dot(ng, lamp.xyz), dot(n, lamp.xyz)) + vec3(0.3, 0.1, 0.05) * skinny) / (1.0 + vec3(0.3, 0.1, 0.05) * skinny));
        // A cast burns right between the fingers. It lights them, and never drowns them.
        vec3 held = thoughts(vPlace, ng);
        held /= 1.0 + 13.0 * max(held.r, max(held.g, held.b));
        // In a dark street that is still more than all the lamps together, and a hand would turn to plastic.
        float most = max(light.r, max(light.g, light.b)) + lamp.w * max(strong.r, max(strong.g, strong.b));
        float tame = min(1.0, (most * 0.06 + 0.001) / max(1e-4, max(held.r, max(held.g, held.b))));
        held *= tame;
        light = max(light, 0.0) * mix(1.0, 0.5, lamp.w) + strong * toward * 0.8 + held;
        float facing = dot(n, sunWay);
        float shade = facing > -0.3 ? sunny(vPlace, n0) : 0.0;
        light += sunColor * shade * mix(vec3(max(0.0, facing)), max(vec3(0.0), (facing + vec3(0.35, 0.12, 0.07)) / (1.0 + vec3(0.35, 0.12, 0.07))), skinny);
        // Between the fingers and under the hand it is darker. Skin fills those places with red.
        vec3 c = color * light;
        vec3 way = reflect(-look, n);
        float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
        vec3 bounced = air(vPlace, n0);
        float sheen = 0.028 + (1.0 - rough) * 0.5 * edgeOn + nail * 0.02;
        // Two coats: a wide soft one, and a thin film of oil that catches lamps.
        vec3 seen = reflected(vPlace, way, rough, bounced) * 0.65 + reflected(vPlace, way, max(rough - 0.25, 0.08), bounced) * 0.35;
        c += sheen * seen * (1.0 + tracks * 1.5);
        c += strong * (0.65 * glint(n, look, lamp.xyz, rough) + 0.35 * glint(n, look, lamp.xyz, rough * 0.6)) * (0.04 + nail * 0.02 + tracks * 0.1) * 3.1416 * 0.95;
        c += sheen * min(thoughts(vPlace, way), 0.7) * (1.0 - rough) * 3.5 * max(tame, 0.05);
        c += sunColor * shade * sheen * pow(max(0.0, dot(way, sunWay)), mix(120.0, 12.0, rough)) * 3.0;
        c += color * edgeOn * air(vPlace, -look) * 0.35;
        if (ink > 0.0) {
          float reach = -vOwn.z * 4.6 + (cloudy(vOwn.xz * 60.0) - 0.5) * 0.4;
          float wet = smoothstep(1.02 - ink * 1.35, 0.9 - ink * 1.35 + 0.16, reach);
          c = mix(c, vec3(0.006, 0.004, 0.012) + (0.05 + 0.3 * edgeOn) * seen, wet);
        }
        // A pulse runs out along the tracks, and skin around them glows with it.
        float beat = 0.55 + 0.45 * pow(0.5 + 0.5 * sin(-vOwn.z * 90.0 * -1.0 + time * 9.0), 3.0);
        float halo = texture2D(relief, vUv, 4.5).w;
        c += inner * (tracks * 5.0 * beat + halo * vec3(1.6, 0.9, 0.8) * color * 5.0 + (0.006 + 0.3 * edgeOn) * smoothstep(0.03, 0.2, -vOwn.z));
        c += vec3(0.012, 0.055, 0.065) * tracks * skinny * (0.3 + 0.7 * beat);
        c += struck * (0.05 + edgeOn);
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}

/** The sleeve: a waterproof shell with a fine rib in it, a rubber hem, and one thin line of light. */
export function sleeveMaterial(own: HandUniforms): ShaderMaterial {
  return new ShaderMaterial({
    defines: { STEADY: 1 }, uniformsGroups: [sharedBlock], uniforms: { ...shared, ...own }, vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform vec3 shell, hem, inner;
      uniform float time;
      varying vec3 vPlace, vNormal, vOwn;
      varying vec2 vUv;
      varying float vPart;
      ${LIGHT_PARS}
      ${GRAIN}
      ${SHAPED}
      void main() {
        vec3 n0 = normalize(vNormal);
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        vec2 p = vUv * vec2(0.3, 0.45);
        vec3 right, up;
        axes(vPlace, vUv, n0, right, up);
        float rubber = smoothstep(2.4, 2.6, vPart);
        // Twill, with a stronger thread every five millimeters.
        vec2 q = vec2(p.x + p.y, p.y) * 1300.0;
        float clear = smoothstep(2.4, 0.7, max(fwidth(q.x), fwidth(q.y)));
        vec2 grid = abs(fract(p / 0.0055) - 0.5);
        float rib = smoothstep(0.44, 0.48, max(grid.x, grid.y)) * smoothstep(0.0022, 0.0006, max(fwidth(p.x), fwidth(p.y)));
        vec2 lean = vec2(cos(q.x), cos(q.y) * 0.5) * 0.16 * clear * (1.0 - rubber);
        lean += (vec2(cloudy(p * 260.0), cloudy(p * 260.0 + 9.0)) - 0.5) * 0.25;
        float ridge = sin(p.y * 2.0 * 3.14159 / 0.0021);
        lean.y += rubber * ridge * 0.5 * smoothstep(0.0016, 0.0004, fwidth(p.y));
        vec3 n = normalize(n0 + right * lean.x + up * lean.y);
        float worn = cloudy(p * 40.0);
        vec3 color = mix(shell * (0.75 + 0.5 * worn) * (1.0 + 0.5 * rib), hem, rubber);
        float rough = mix(0.62 - 0.12 * worn, 0.42, rubber);
        vec3 bounced = air(vPlace, n0);
        float facing = max(0.0, dot(n, sunWay));
        vec3 own = air(vPlace, n), held = thoughts(vPlace, n);
        held *= min(1.0, (max(own.r, max(own.g, own.b)) * 0.3 + 0.004) / max(1e-4, max(held.r, max(held.g, held.b))));
        vec3 c = color * (own + held + (facing > 0.0 ? sunColor * facing * sunny(vPlace, n0) : vec3(0.0)));
        vec3 way = reflect(-look, n);
        float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
        float sheen = 0.04 + (1.0 - rough) * edgeOn;
        c += sheen * reflected(vPlace, way, rough, bounced);
        c += sheen * min(thoughts(vPlace, way), 0.1) * (1.0 - rough) * 3.0;
        vec4 lamp = lampOf(vPlace);
        c += air(vPlace, lamp.xyz) * lamp.w * (color * max(0.0, dot(n, lamp.xyz)) * 0.6 + 0.04 * 3.1416 * glint(n, look, lamp.xyz, rough));
        // Fuzz at the edge of cloth.
        c += color * (1.0 - rubber) * pow(1.0 - max(0.0, dot(n0, look)), 3.0) * bounced * 1.2;
        float seam = smoothstep(0.0011, 0.0007, abs(fract(vUv.x + 0.02) - 0.42) * 0.3) * step(0.09, vOwn.z);
        c = mix(c, vec3(0.02, 0.24, 0.28) * 1.4 + inner * 2.5, seam);
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}
