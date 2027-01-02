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
  float lampsPart(vec3 place, float much) {
    if (dayHow.x <= 0.0) return 1.0;
    float sky = dayOpenAt(place).x;
    much *= mix(1.0, dayHow.y, clamp(sky * 5.0, 0.0, 1.0));
    return much / (much + sky * dot(dayLow + dayTop, vec3(0.5)) + 1e-4);
  }
  vec4 lampOf(vec3 place) {
    if (mileOut(place.xz) > 0.5) {
      // Out in the mile: toward where the ground is brighter, and up.
      vec3 k = vec3(0.3, 0.55, 0.15);
      float e = dot(mileAt(place.xz + vec2(1.5, 0.0), 1.0), k), w = dot(mileAt(place.xz - vec2(1.5, 0.0), 1.0), k), s = dot(mileAt(place.xz + vec2(0.0, 1.5), 1.0), k), n = dot(mileAt(place.xz - vec2(0.0, 1.5), 1.0), k);
      return vec4(normalize(vec3((e - w) * 3.0, (e + w + s + n) * 0.5 + 1e-4, (s - n) * 3.0)), 0.55 * lampsPart(place, (e + w + s + n) * 0.25));
    }
    vec3 at = airAt(place);
    vec4 k = texture(airR, at) * 0.3 + texture(airG, at) * 0.55 + texture(airB, at) * 0.15;
    float far_ = length(k.yzw);
    return vec4(k.yzw / max(far_, 1e-5), clamp(far_ / max(k.x, 1e-5), 0.0, 1.0) * lampsPart(place, k.x));
  }
  float glint(vec3 n, vec3 look, vec3 way, float rough) {
    vec3 h = normalize(way + look);
    float a = rough * rough, d = dot(n, h) * dot(n, h) * (a * a - 1.0) + 1.0;
    float v = 0.25 / mix(1.0, max(dot(h, way), 0.05) * max(dot(h, way), 0.05), 0.8);
    return a * a / (3.1416 * d * d) * v * max(dot(n, way), 0.0);
  }`;
