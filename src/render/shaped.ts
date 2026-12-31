import { PROBES } from '../content/probes.ts';

/** Which way the picture's axes run on the skin, worked out per pixel, so the mirrored hand needs nothing of its own. */
export const SHAPED = /* glsl */ `
  void axes(vec3 place, vec2 uv, vec3 n, out vec3 right, out vec3 up) {
    vec3 px = dFdx(place), py = dFdy(place);
    vec2 ux = dFdx(uv), uy = dFdy(uv);
    vec3 a = cross(py, n), b = cross(n, px);
    right = a * ux.x + b * uy.x;
    up = a * ux.y + b * uy.y;
    float most = inversesqrt(max(max(dot(right, right), dot(up, up)), 1e-20));
    right *= most;
    up *= most;
  }
  /** The bounced light remembers roughly where most of it comes from. Treated as one soft lamp, it gives small shapes an edge. */
  vec4 lampOf(vec3 place) {
    vec3 at = (place - vec3(${PROBES.x0.toFixed(1)}, ${PROBES.y0.toFixed(1)}, ${PROBES.z0.toFixed(1)})) / (${PROBES.cell} * vec3(${PROBES.nx}.0, ${PROBES.ny}.0, ${PROBES.nz}.0));
    vec4 k = texture(airR, at) * 0.3 + texture(airG, at) * 0.55 + texture(airB, at) * 0.15;
    float far_ = length(k.yzw);
    return vec4(k.yzw / max(far_, 1e-5), clamp(far_ / max(k.x, 1e-5), 0.0, 1.0));
  }
  float glint(vec3 n, vec3 look, vec3 way, float rough) {
    vec3 h = normalize(way + look);
    float a = rough * rough, d = dot(n, h) * dot(n, h) * (a * a - 1.0) + 1.0;
    float v = 0.25 / mix(1.0, max(dot(h, way), 0.05) * max(dot(h, way), 0.05), 0.8);
    return a * a / (3.1416 * d * d) * v * max(dot(n, way), 0.0);
  }`;
