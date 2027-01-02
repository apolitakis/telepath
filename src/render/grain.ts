/** Noise and tiles for surfaces. Everything fades to its average before it gets too fine to draw. */
export const GRAIN = /* glsl */ `
  float hash1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float soft(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    // Far from the middle of the map the numbers get too large for \`hash1\`, and fine noise turned into stripes there. So it repeats after 512.
    vec4 c = vec4(i, i + 1.0);
    c -= 512.0 * trunc(c / 512.0);
    return mix(mix(hash1(c.xy), hash1(c.zy), f.x), mix(hash1(c.xw), hash1(c.zw), f.x), f.y);
  }
  float cloudy(vec2 p) { return soft(p) * 0.5 + soft(p * 2.13 + 7.1) * 0.27 + soft(p * 4.31 + 3.7) * 0.15 + soft(p * 9.1 + 1.3) * 0.08; }
  /** 1 on the tile, 0 in the gap, for a grid of tiles. Also gives the tile's own number. */
  float tiles(vec2 p, vec2 size, float gap, out vec2 id, out vec2 lean) {
    vec2 q = p / size;
    id = floor(q);
    vec2 f = (fract(q) - 0.5) * size;
    vec2 edge = size * 0.5 - abs(f);
    vec2 w = fwidth(p) * 1.4 + 1e-4;
    // How much of a pixel the gap covers, so that thin gaps fade instead of breaking up into dots.
    vec2 on = 1.0 - max(vec2(0.0), min(edge + w * 0.5, vec2(gap)) - max(edge - w * 0.5, vec2(-gap))) / w;
    float fade = clamp(1.0 - max(w.x, w.y) / min(size.x, size.y) * 2.2, 0.0, 1.0);
    lean = sign(f) * (1.0 - smoothstep(gap, gap * 3.5, edge)) * fade;
    return mix(1.0 - 2.0 * gap / min(size.x, size.y), on.x * on.y, fade);
  }
  /**
   * Overlapping round scales, as on a fish. Gives the scale's number, how far from its middle in radii,
   * and which way that is.
   */
  float scales(vec2 p, float r, out vec2 id, out vec2 way) {
    float k0 = ceil((p.y - r) / (r * 0.5));
    for (int i = 0; i < 5; i++) {
      float k = k0 + float(i);
      float shift = mod(k, 2.0) * r;
      float j = floor((p.x - shift) / (2.0 * r) + 0.5);
      vec2 c = vec2(j * 2.0 * r + shift, k * r * 0.5);
      float d = length(p - c) / r;
      if (d < 1.0) {
        id = vec2(j, k);
        way = (p - c) / r;
        return d;
      }
    }
    id = vec2(0.0);
    way = vec2(0.0);
    return 1.0;
  }
  /** A line of a given half width around d = 0, where a pixel is w wide. When it gets thinner than that, it fades instead. */
  float line(float d, float half_, float w) {
    d = abs(d);
    return max(0.0, min(d + w * 0.5, half_) - max(d - w * 0.5, -half_)) / w;
  }
  float line(float d, float half_) { return line(d, half_, fwidth(d) * 1.4 + 1e-5); }
  /** Broken slabs: the slab's number, and how far to its nearest crack. */
  float cracks(vec2 p, out vec2 id) {
    vec2 g = floor(p), f = fract(p), near = vec2(0.0), to = vec2(0.0);
    float best = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 c = vec2(x, y);
      vec2 q = c + 0.15 + 0.7 * vec2(hash1(g + c), hash1(g + c + 17.3)) - f;
      float d = dot(q, q);
      if (d < best) { best = d; near = c; to = q; }
    }
    id = g + near;
    float edge = 9.0;
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
      vec2 c = near + vec2(x, y);
      vec2 q = c + 0.15 + 0.7 * vec2(hash1(g + c), hash1(g + c + 17.3)) - f;
      if (dot(to - q, to - q) > 1e-4) edge = min(edge, dot(0.5 * (to + q), normalize(q - to)));
    }
    return edge;
  }
`;
