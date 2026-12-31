import { ShaderMaterial, type IUniform } from 'three';
import { air, boxed, rooms } from './glsl.ts';

const vertex = /* glsl */ `
attribute vec2 uv1;
varying vec3 vWorld, vNormalW; varying vec2 vAt; flat varying vec2 vExtra;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz; vNormalW = normal; vAt = uv; vExtra = uv1;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const head = /* glsl */ `
varying vec3 vWorld, vNormalW; varying vec2 vAt; flat varying vec2 vExtra;
uniform samplerCube street; uniform sampler2D grimePicture; uniform float time, mirrorOn;
${air} ${boxed} ${rooms}
vec3 mirrored(vec3 dir, float blur) {
  vec3 sky = skyGlow(dir.y);
  if (mirrorOn < 0.5) return sky;
  return textureLod(street, alongStreet(dir, vWorld), blur).rgb;
}
/** Which way is right, seen from outside. */
vec3 rightOf(vec3 n) { return normalize(cross(vec3(0.0, 1.0, 0.0), n)); }
/** How much of a pixel lies in the band 0 to w of a pattern that repeats every 1, however small it gets. */
float band(float x, float w, float px) {
  px = max(px, 1e-4); float a = x - px * 0.5, b = x + px * 0.5;
  return clamp(((floor(b) * w + min(fract(b), w)) - (floor(a) * w + min(fract(a), w))) / px, 0.0, 1.0);
}
`;
const tail = /* glsl */ `
  gl_FragColor = vec4(haze(color, cameraPosition, vWorld), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * Whole towers from flat walls. Every window has a photographed room behind it when you're near, and the average of its
 * light when you aren't. Floors, fins and lit rooms keep their right share of a pixel at any distance, so nothing flickers.
 */
export const towers = (uniforms: Record<string, IUniform>): ShaderMaterial => new ShaderMaterial({
  uniforms, vertexShader: vertex, fragmentShader: `${head}
void main() {
  vec3 n = normalize(vNormalW), eye = normalize(vWorld - cameraPosition), right = rightOf(n);
  float style = floor(vExtra.y + 0.5), seed = vExtra.x, far = distance(vWorld, cameraPosition);
  // Panel width, floor height, glass share across and up, share of lit rooms.
  vec4 grid = vec4(1.5, 3.9, 0.965, 0.80); float lit = 0.30, whole = 0.35; vec3 frame = vec3(0.020, 0.021, 0.024);
  if (style < 1.5) { grid = vec4(3.2, 3.0, 0.52, 0.48); lit = 0.42; whole = 0.0; frame = vec3(0.15, 0.142, 0.13); }
  else if (style < 2.5) { grid = vec4(1.4, 4.0, 0.93, 0.70); lit = 0.34; whole = 0.45; frame = vec3(0.035, 0.037, 0.042); }
  else if (style < 3.5) { grid = vec4(2.8, 3.6, 0.72, 0.62); lit = 0.28; whole = 0.25; frame = vec3(0.09, 0.088, 0.085); }
  else if (style < 4.5) { grid = vec4(3.6, 2.9, 0.66, 0.50); lit = 0.40; whole = 0.0; frame = vec3(0.12, 0.112, 0.10); }
  vec2 g = vAt / grid.xy, px = fwidth(g), cell = floor(g), in1 = fract(g);
  float glassX = 1.0 - band(g.x + grid.z * 0.5 + 0.5, 1.0 - grid.z, px.x), glassY = band(g.y - 0.12, grid.w, px.y);
  float glass = clamp(glassX * glassY, 0.0, 1.0);
  // Offices light up by the floor or by the room, homes one by one.
  bool office = style > 1.5 && style < 3.5 || style > 6.5;
  float span = office ? 4.0 : 1.0; vec2 room = vec2(floor(cell.x / span), cell.y);
  float story = hash1(vec2(cell.y, seed * 1.7)), one = hash1(room + seed * 3.1);
  float on = office && story < whole * lit * 1.4 ? 1.0 : step(one, lit * (office ? 0.6 : 1.0));
  float plant = step(0.93, hash1(vec2(floor(cell.y / 14.0) * 14.0 - cell.y, 2.0)) ) * 0.0 + step(mod(cell.y + seed, 23.0), 1.5);
  on *= 1.0 - plant;
  vec3 warm = office ? mix(vec3(0.60, 0.66, 0.72), vec3(0.78, 0.62, 0.42), step(0.55, hash1(vec2(cell.y, seed)))) : mix(vec3(0.85, 0.50, 0.23), vec3(0.62, 0.66, 0.70), step(0.72, hash1(room + 9.0)));
  float level = 0.12 + 0.75 * pow(hash1(room + 3.3), 2.0);
  vec3 inside = warm * level * on * 0.75;
  float near = 1.0 - smoothstep(0.10, 0.28, max(px.x, px.y));
  if (near > 0.0) {
    vec3 v = vec3(dot(eye, right), eye.y, dot(eye, n));
    vec2 p = vec2((cell.x - room.x * span + in1.x) * grid.x, in1.y * grid.y);
    float pick = office ? 8.0 + floor(hash1(room + 5.0) * 8.0) : floor(hash1(room + 5.0) * 8.0);
    vec3 seen = lookIntoRoom(p, v, vec3(span * grid.x, grid.y, office ? 7.0 : 4.5), pick, clamp(log2(max(px.x, px.y) * 60.0), 0.0, 5.0));
    // Blinds, half down on many.
    float blind = step(0.45, hash1(room + 7.7)) * step(1.0 - 0.75 * hash1(room + 8.8), in1.y);
    seen = mix(seen * (0.35 + 1.5 * level), warm * level * (0.55 + 0.25 * band(vAt.y * 16.0, 0.5, px.y * 60.0)), blind * 0.85);
    inside = mix(inside, seen * mix(0.012, 1.0, on), near);
  }
  // Every pane hangs a little crooked, which breaks up what it mirrors.
  vec3 tilt = (hash3(cell + seed) - 0.5) * vec3(0.022, 0.030, 0.022) * (1.0 - smoothstep(0.3, 1.2, max(px.x, px.y)));
  vec3 m = reflect(eye, normalize(n + tilt)); float facing = clamp(dot(-eye, n), 0.0, 1.0), f = 0.045 + 0.955 * pow(1.0 - facing, 5.0);
  if (style > 1.5) f = max(f, 0.09);
  vec3 seenOut = mirrored(m, 0.5);
  vec3 dirt = texture2D(grimePicture, vec2(vAt.x * 0.021, vAt.y * 0.013) + seed * 0.13).rgb;
  // Walls get what the street throws up, and less of it with height.
  vec3 upLight = vec3(0.30, 0.24, 0.27) * exp(-max(vWorld.y, 0.0) * 0.016) + vec3(0.030, 0.029, 0.036); vec3 lamps = vec3(0.0);
  for (int i = 0; i < 16; i++) { if (i >= lampAt.length() || lampOne[i] < 0.5) continue; vec3 L = lampAt[i] - vWorld; float d2 = dot(L, L); float s = 4.0 * length(lampRight[i]) * length(lampUp[i]); lamps += lampColor[i] * s / (d2 + s) * max(dot(L, n) * inversesqrt(d2), 0.0) * (max(dot(normalize(cross(lampRight[i], lampUp[i])), -L * inversesqrt(d2)), 0.0)); }
  vec3 wall = frame * (upLight + lamps) * (0.65 + 0.7 * dirt.b) * (1.0 - 0.45 * dirt.r);
  float shade = 1.0 - 0.45 * band(g.y + 0.38, 0.10, px.y); wall *= shade;
  if (style < 1.5 || style > 3.5 && style < 4.5) wall *= 1.0 - 0.35 * band(g.x * 0.5, 0.22, px.x * 0.5);
  vec3 pane = inside * (1.0 - f) + seenOut * f + vec3(0.002, 0.0025, 0.003);
  vec3 color = mix(wall, pane, glass);
  ${tail}`,
});

/** Windows of the old housing, a room behind each. */
export const panes = (uniforms: Record<string, IUniform>): ShaderMaterial => new ShaderMaterial({
  uniforms, vertexShader: vertex, fragmentShader: `${head}
void main() {
  vec3 n = normalize(vNormalW), eye = normalize(vWorld - cameraPosition), right = rightOf(n);
  int kind = int(vExtra.y + 0.5); float seed = vExtra.x; vec3 q = hash3(vec2(seed, 4.0));
  vec3 v = vec3(dot(eye, right), eye.y, dot(eye, n));
  vec3 inside = lookIntoRoom(vAt, v, vec3(3.3, 3.0, 4.2), floor(q.x * 8.0), 0.0);
  float px = length(fwidth(vAt));
  float fold = sin(vAt.x * 38.0 + sin(vAt.y * 1.7 + seed) * 1.2 + seed) * 0.5 + 0.5; fold = mix(fold, 0.5, clamp(px * 14.0, 0.0, 1.0));
  if (kind == 0) inside *= 0.018;
  else if (kind == 1) { float part = smoothstep(0.02, 0.0, vAt.x - 0.62 - 0.35 * q.y); inside = mix(inside * (0.5 + 0.8 * q.z), vec3(0.50, 0.30, 0.15) * (0.25 + 0.5 * fold) * 0.7, part); }
  else if (kind == 2) inside = mix(vec3(0.62, 0.34, 0.15), vec3(0.55, 0.44, 0.30), q.y) * (0.30 + 0.55 * fold) * (0.55 + 0.45 * smoothstep(0.6, 2.2, vAt.y)) * (0.45 + 0.6 * q.z);
  else if (kind == 3) inside = inside * vec3(0.10, 0.20, 0.50) * (0.8 + 0.35 * sin(floor(time * 5.0 + seed) * 12.9898));
  vec3 dirt = texture2D(grimePicture, vWorld.zy * 0.31).rgb;
  vec3 wobble = (texture2D(grimePicture, vWorld.zy * 0.4 + seed).rgb - 0.5) * 0.02 + (q - 0.5) * 0.02;
  vec3 m = reflect(eye, normalize(n + wobble)); float f = 0.05 + 0.95 * pow(1.0 - clamp(dot(-eye, n), 0.0, 1.0), 5.0);
  float film = clamp(dirt.g * 0.35 + dirt.r * 0.5, 0.0, 0.7);
  vec3 color = inside * (1.0 - f) * (1.0 - film * 0.7) + mirrored(m, 0.0) * f * (1.0 - film * 0.5) + film * vec3(0.010, 0.009, 0.009);
  ${tail}`,
});

/** The large screen: a wall of lamps, each one a point you can count from below. */
export const screen = (uniforms: Record<string, IUniform>): ShaderMaterial => new ShaderMaterial({
  uniforms, vertexShader: vertex, fragmentShader: `${head}
uniform sampler2D facePicture; uniform vec2 faceGrid; uniform float faceFrames;
vec3 face(vec2 p, float k) { float i = mod(floor(k), faceFrames); vec2 c = vec2(mod(i, faceGrid.x), faceGrid.y - 1.0 - floor(i / faceGrid.x)); return texture2D(facePicture, (c + clamp(p, 0.004, 0.996)) / faceGrid).rgb; }
void main() {
  vec3 eye = normalize(vWorld - cameraPosition);
  vec2 dots = vec2(480.0, 280.0), g = vAt * dots, px = fwidth(g); vec2 at = (floor(g) + 0.5) / dots; at = mix(at, vAt, clamp(max(px.x, px.y) - 0.6, 0.0, 1.0));
  float t = time * 3.5; float torn = step(0.93, hash1(vec2(floor(at.y * 28.0), floor(time * 9.0)))) * step(0.82, hash1(vec2(floor(time * 1.3), 3.0)));
  at.x += torn * 0.05; vec3 c = mix(face(at, t), face(at, t + 1.0), fract(t));
  c = pow(c, vec3(1.25)) * vec3(0.72, 0.62, 1.55) * 2.6; c += vec3(0.012, 0.010, 0.03);
  c *= 0.86 + 0.14 * sin(at.y * 60.0 - time * 2.0);
  float point = 1.0 - smoothstep(0.18, 0.5, length(fract(g) - 0.5)); c *= mix(point * 2.4 + 0.08, 1.0, clamp(max(px.x, px.y) * 1.6 - 0.3, 0.0, 1.0));
  vec2 seam = fract(vAt * vec2(12.0, 7.0)); vec2 sp = fwidth(vAt * vec2(12.0, 7.0)); c *= 1.0 - 0.5 * max(band(seam.x, 0.012, sp.x), band(seam.y, 0.012, sp.y));
  vec3 color = c * (0.45 + 0.55 * abs(dot(eye, vNormalW))) + mirrored(reflect(eye, normalize(vNormalW)), 4.0) * 0.03;
  ${tail}`,
});

/** Shop and lobby glass that you see through. */
export const glass = (uniforms: Record<string, IUniform>): ShaderMaterial => new ShaderMaterial({
  uniforms, vertexShader: vertex, transparent: true, depthWrite: false, premultipliedAlpha: true, fragmentShader: `${head}
void main() {
  vec3 n = normalize(vNormalW), eye = normalize(vWorld - cameraPosition); if (dot(eye, n) > 0.0) n = -n;
  vec2 pane = floor(vAt / 2.0); vec3 tilt = (hash3(pane + 3.0) - 0.5) * vec3(0.012, 0.016, 0.012);
  vec3 dirt = texture2D(grimePicture, vAt * 0.23).rgb; float film = vExtra.x > 0.5 ? dirt.r * 0.12 + dirt.g * 0.03 : dirt.r * 0.35 + dirt.g * 0.12;
  float f = 0.075 + 0.925 * pow(1.0 - clamp(dot(-eye, n), 0.0, 1.0), 5.0);
  vec3 color = mirrored(reflect(eye, normalize(n + tilt)), 0.0) * f + film * vec3(0.02, 0.02, 0.022);
  gl_FragColor = vec4(color, clamp(f + film * 0.5, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
});

export const sky = (uniforms: Record<string, IUniform>): ShaderMaterial => new ShaderMaterial({
  uniforms, depthWrite: false, side: 1, vertexShader: /* glsl */ `varying vec3 vWorld; void main() { vWorld = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
  fragmentShader: /* glsl */ `varying vec3 vWorld; uniform sampler2D grimePicture; uniform float time;
${air}
void main() {
  vec3 dir = normalize(vWorld - cameraPosition); vec3 color = skyGlow(dir.y);
  vec2 p = dir.xz / max(dir.y + 0.12, 0.05); float c = texture2D(grimePicture, p * 0.035 + time * 0.0006).b * 0.65 + texture2D(grimePicture, p * 0.11 - time * 0.0011).b * 0.35;
  float cloud = smoothstep(0.42, 0.72, c) * smoothstep(-0.02, 0.25, dir.y); color += vec3(0.030, 0.021, 0.024) * cloud * (1.1 - dir.y * 0.7);
  color += airlight(cameraPosition, dir, 400.0) * 0.0004;
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
});
