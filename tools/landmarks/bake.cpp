// Works out the light on a landmark: follows rays from every corner of it to its lamps and off everything around, three bounces deep.
//   g++ -O3 -march=native -ffast-math -pthread -o out/landmarks/bake tools/landmarks/bake.cpp
//   bake in.bin out.bin <rays to lamps> <rays around>
// In: two counts, then triangles (9 corners, 3 paint, 3 light), then points (place, way). A point without a way looks to all sides.
// Out, for each point: light over pi (3), where most of it comes from (3), how much of what it sees is the inside of something, sky seen.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <memory>
#include <mutex>
#include <thread>
#include <unordered_map>
#include <vector>
struct V { float x, y, z; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float k) { return {a.x * k, a.y * k, a.z * k}; }
static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V a) { return std::sqrt(dot(a, a)); }
static inline V unit(V a) { float l = len(a); return l > 0 ? a * (1 / l) : a; }
static inline float luma(V c) { return 0.25f * c.x + 0.6f * c.y + 0.15f * c.z; }
static inline float at(V v, int k) { return k == 0 ? v.x : k == 1 ? v.y : v.z; }
struct Tri { V a, b, c, paint, glow; };
struct Flat { V a, e1, e2; uint32_t id; };
struct Node { V lo; uint32_t left; V hi; uint32_t many; };
static std::vector<Tri> tris;
static std::vector<Flat> flats;
static std::vector<Node> nodes;

static void build() {
  size_t n = tris.size();
  std::vector<uint32_t> order(n);
  std::vector<V> mid(n), lo(n), hi(n);
  for (size_t i = 0; i < n; i++) {
    order[i] = i;
    const Tri &t = tris[i];
    lo[i] = {std::min({t.a.x, t.b.x, t.c.x}), std::min({t.a.y, t.b.y, t.c.y}), std::min({t.a.z, t.b.z, t.c.z})};
    hi[i] = {std::max({t.a.x, t.b.x, t.c.x}), std::max({t.a.y, t.b.y, t.c.y}), std::max({t.a.z, t.b.z, t.c.z})};
    mid[i] = (lo[i] + hi[i]) * 0.5f;
  }
  nodes.reserve(n);
  nodes.push_back({});
  struct Job { uint32_t node, from, to; };
  std::vector<Job> jobs{{0, 0, (uint32_t)n}};
  auto area = [](V l, V h) { V d = h - l; return d.x * d.y + d.y * d.z + d.z * d.x; };
  while (!jobs.empty()) {
    Job j = jobs.back(); jobs.pop_back();
    V l{1e30f, 1e30f, 1e30f}, h{-1e30f, -1e30f, -1e30f}, cl = l, ch = h;
    auto grow = [](V &l, V &h, V a, V b) { l = {std::min(l.x, a.x), std::min(l.y, a.y), std::min(l.z, a.z)}; h = {std::max(h.x, b.x), std::max(h.y, b.y), std::max(h.z, b.z)}; };
    for (uint32_t i = j.from; i < j.to; i++) { grow(l, h, lo[order[i]], hi[order[i]]); grow(cl, ch, mid[order[i]], mid[order[i]]); }
    Node &me = nodes[j.node]; me.lo = l; me.hi = h;
    uint32_t many = j.to - j.from;
    int axis = -1, cut = 0; float best = many * area(l, h);
    if (many > 3) {
      const int B = 16;
      for (int k = 0; k < 3; k++) {
        float from = at(cl, k), wide = at(ch, k) - from; if (wide < 1e-6f) continue;
        V bl[B], bh[B]; uint32_t bn[B] = {};
        for (int b = 0; b < B; b++) { bl[b] = {1e30f, 1e30f, 1e30f}; bh[b] = {-1e30f, -1e30f, -1e30f}; }
        for (uint32_t i = j.from; i < j.to; i++) { uint32_t o = order[i]; int b = std::min(B - 1, (int)((at(mid[o], k) - from) / wide * B)); bn[b]++; grow(bl[b], bh[b], lo[o], hi[o]); }
        float right[B]; V rl{1e30f, 1e30f, 1e30f}, rh{-1e30f, -1e30f, -1e30f}; uint32_t rn = 0;
        for (int b = B - 1; b > 0; b--) { if (bn[b]) grow(rl, rh, bl[b], bh[b]); rn += bn[b]; right[b] = rn ? rn * area(rl, rh) : 1e30f; }
        V ll{1e30f, 1e30f, 1e30f}, lh{-1e30f, -1e30f, -1e30f}; uint32_t ln = 0;
        for (int b = 0; b < B - 1; b++) { if (bn[b]) grow(ll, lh, bl[b], bh[b]); ln += bn[b]; if (!ln || ln == many) continue; float c = ln * area(ll, lh) + right[b + 1] + area(l, h) * 0.6f; if (c < best) { best = c; axis = k; cut = b; } }
      }
    }
    if (axis < 0 && many <= 12) { me.left = j.from; me.many = many; continue; }
    uint32_t m;
    if (axis < 0) { m = (j.from + j.to) / 2; }
    else {
      float from = at(cl, axis), wide = at(ch, axis) - from;
      m = std::partition(order.begin() + j.from, order.begin() + j.to, [&](uint32_t o) { return std::min(15, (int)((at(mid[o], axis) - from) / wide * 16)) <= cut; }) - order.begin();
      if (m == j.from || m == j.to) m = (j.from + j.to) / 2;
    }
    uint32_t left = nodes.size();
    me.left = left; me.many = 0;
    nodes.push_back({}); nodes.push_back({});
    jobs.push_back({left, j.from, m}); jobs.push_back({left + 1, m, j.to});
  }
  flats.resize(n);
  for (size_t i = 0; i < n; i++) { const Tri &t = tris[order[i]]; flats[i] = {t.a, t.b - t.a, t.c - t.a, order[i]}; }
}

struct Hit { float t; uint32_t id; bool back; };
template <bool ANY> static bool trace(V o, V d, float far, Hit &hit) {
  V inv{1 / (std::fabs(d.x) > 1e-9f ? d.x : 1e-9f), 1 / (std::fabs(d.y) > 1e-9f ? d.y : 1e-9f), 1 / (std::fabs(d.z) > 1e-9f ? d.z : 1e-9f)};
  uint32_t stack[64]; int top = 0; stack[top++] = 0; bool found = false; hit.t = far;
  auto enter = [&](const Node &n) {
    float x0 = (n.lo.x - o.x) * inv.x, x1 = (n.hi.x - o.x) * inv.x, y0 = (n.lo.y - o.y) * inv.y, y1 = (n.hi.y - o.y) * inv.y, z0 = (n.lo.z - o.z) * inv.z, z1 = (n.hi.z - o.z) * inv.z;
    float a = std::max(std::max(std::min(x0, x1), std::min(y0, y1)), std::max(std::min(z0, z1), 0.f)), b = std::min(std::min(std::max(x0, x1), std::max(y0, y1)), std::min(std::max(z0, z1), hit.t));
    return a <= b ? a : 1e30f;
  };
  while (top) {
    const Node &n = nodes[stack[--top]];
    if (n.many) {
      for (uint32_t i = n.left; i < n.left + n.many; i++) {
        const Flat &f = flats[i];
        V p = cross(d, f.e2); float det = dot(f.e1, p); if (std::fabs(det) < 1e-12f) continue;
        float k = 1 / det; V s = o - f.a; float u = dot(s, p) * k; if (u < 0 || u > 1) continue;
        V q = cross(s, f.e1); float v = dot(d, q) * k; if (v < 0 || u + v > 1) continue;
        float t = dot(f.e2, q) * k; if (t <= 1e-4f || t >= hit.t) continue;
        hit = {t, f.id, det < 0}; found = true; if (ANY) return true;
      }
      continue;
    }
    float a = enter(nodes[n.left]), b = enter(nodes[n.left + 1]);
    if (a < b) { if (b < 1e29f) stack[top++] = n.left + 1; if (a < 1e29f) stack[top++] = n.left; }
    else { if (a < 1e29f) stack[top++] = n.left; if (b < 1e29f) stack[top++] = n.left + 1; }
  }
  return found;
}

struct Lamp { V a, e1, e2, n, light; float area, much; V mid; };
static std::vector<Lamp> lamps;
struct Odds { std::vector<float> sum; };
static Odds oddsAt(V p, float round) {
  Odds o; o.sum.resize(lamps.size()); float all = 0;
  for (size_t i = 0; i < lamps.size(); i++) {
    const Lamp &l = lamps[i]; V d = p - l.mid; float far = std::max(len(d) - round, 0.0f), face = dot(l.n, d);
    float k = l.much / (far * far + round * round * 0.3f + 0.3f);
    if (face < -round) k *= 0.0f; 
    all += k; o.sum[i] = all;
  }
  return o;
}
static const float ROUGH = 14;
static std::unordered_map<uint64_t, std::unique_ptr<Odds>> far_; static std::mutex gate[64]; static std::unordered_map<uint64_t, std::unique_ptr<Odds>> shard[64];
static const Odds &roughly(V p) {
  int x = std::floor(p.x / ROUGH), y = std::floor(p.y / ROUGH), z = std::floor(p.z / ROUGH);
  uint64_t key = ((uint64_t)(x + 100000) << 42) | ((uint64_t)(y + 100000) << 21) | (uint64_t)(z + 100000);
  int s = (x * 7 + y * 13 + z * 29) & 63; std::lock_guard<std::mutex> hold(gate[s]);
  auto &slot = shard[s][key]; if (!slot) slot = std::make_unique<Odds>(oddsAt({(x + 0.5f) * ROUGH, (y + 0.5f) * ROUGH, (z + 0.5f) * ROUGH}, ROUGH * 0.6f));
  return *slot;
}
struct Rng { uint64_t s; float operator()() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return (s >> 40) / 16777216.0f; } };
/** Light from one lamp picked by the odds: what arrives and from where. `n` of length 0 takes it from all sides. */
static inline bool oneLamp(const Odds &o, V p, V n, bool all, float pick, float u, float v, V &e, V &way) {
  if (o.sum.empty() || o.sum.back() <= 0) return false;
  float want = pick * o.sum.back(); size_t i = std::lower_bound(o.sum.begin(), o.sum.end(), want) - o.sum.begin(); if (i >= o.sum.size()) i = o.sum.size() - 1;
  float odds = (o.sum[i] - (i ? o.sum[i - 1] : 0)) / o.sum.back(); if (odds <= 0) return false;
  const Lamp &l = lamps[i]; if (u + v > 1) { u = 1 - u; v = 1 - v; }
  V to = l.a + l.e1 * u + l.e2 * v - p; float d2 = dot(to, to), d = std::sqrt(d2); if (d < 1e-4f) return false; way = to * (1 / d);
  float face = -dot(l.n, way), mine = all ? 1.f : dot(n, way); if (face <= 0 || mine <= 0) return false;
  Hit h; if (trace<true>(p, way, d - 2e-3f, h)) return false;
  // Very close to a lamp one sample would be far too bright.
  float k = mine * face * l.area / std::max(d2, l.area * 0.05f) / odds; e = l.light * k; return true;
}
static inline V sky(V d) {
  float up = std::max(d.y, 0.0f); auto mix = [](V a, V b, float t) { return a * (1 - t) + b * t; }; auto step = [](float a, float b, float x) { x = std::clamp((x - a) / (b - a), 0.f, 1.f); return x * x * (3 - 2 * x); };
  V low{0.060f, 0.059f, 0.063f}, mid{0.031f, 0.034f, 0.042f}, high{0.0165f, 0.0185f, 0.027f};
  float north = 0.5f - 0.5f * d.z / std::max(std::sqrt(d.x * d.x + d.z * d.z), 1e-3f);
  low = mix(low * V{1.3f, 1.f, .8f}, low * V{.84f, 1.f, 1.16f}, north);
  return mix(mix(low, mid, step(0, .34f, up)), high, step(.2f, .95f, up));
}
static V follow(V p, V n, Rng &r, int deep) {
  // Radiance over pi that a surface at p sends out per paint: lamps, then one more bounce.
  V sum{0, 0, 0}, e, w; const Odds &o = roughly(p);
  for (int i = 0; i < 2; i++) if (oneLamp(o, p, n, false, r(), r(), r(), e, w)) sum = sum + V{std::min(e.x, 40.f), std::min(e.y, 40.f), std::min(e.z, 40.f)} * (0.5f / 3.14159f);
  if (deep > 0) {
    float a = r() * 6.2831853f, k = r(), s = std::sqrt(k); V t = unit(std::fabs(n.y) > .9f ? cross(n, {1, 0, 0}) : cross(n, {0, 1, 0})), b = cross(n, t);
    V d = t * (std::cos(a) * s) + b * (std::sin(a) * s) + n * std::sqrt(1 - k); Hit h;
    if (!trace<false>(p, d, 1e4f, h)) sum = sum + sky(d);
    else if (!h.back) { const Tri &q = tris[h.id]; V m = unit(cross(q.b - q.a, q.c - q.a)); sum = sum + q.paint * follow(p + d * h.t + m * 2e-3f, m, r, deep - 1); }
  }
  return sum;
}
int main(int argc, char **argv) {
  if (argc < 5) return 1;
  FILE *f = fopen(argv[1], "rb"); uint32_t head[2]; if (!f || fread(head, 4, 2, f) != 2) return 2;
  tris.resize(head[0]); if (fread(tris.data(), sizeof(Tri), head[0], f) != head[0]) return 2;
  std::vector<V> points(head[1] * 2); if (fread(points.data(), sizeof(V), points.size(), f) != points.size()) return 2; fclose(f);
  int L = atoi(argv[3]), H = atoi(argv[4]);
  for (const Tri &t : tris) if (luma(t.glow) > 0) { V c = cross(t.b - t.a, t.c - t.a); float l = len(c); if (l < 1e-8f) continue; lamps.push_back({t.a, t.b - t.a, t.c - t.a, c * (1 / l), t.glow, l / 2, luma(t.glow) * l / 2, (t.a + t.b + t.c) * (1 / 3.f)}); }
  build();
  size_t n = head[1]; std::vector<float> out(n * 8);
  printf("%zu triangles, %zu lamps, %zu points\n", tris.size(), lamps.size(), n); fflush(stdout);
  // Points close together share the odds of their lamps.
  const float CELL = 3.5f; std::vector<std::pair<uint64_t, uint32_t>> order(n);
  for (size_t i = 0; i < n; i++) { V p = points[i * 2]; order[i] = {((uint64_t)(std::floor(p.x / CELL) + 50000) << 40) | ((uint64_t)(std::floor(p.y / CELL) + 50000) << 20) | (uint64_t)(std::floor(p.z / CELL) + 50000), (uint32_t)i}; }
  std::sort(order.begin(), order.end()); std::vector<size_t> starts; for (size_t i = 0; i < n; i++) if (!i || order[i].first != order[i - 1].first) starts.push_back(i); starts.push_back(n);
  std::atomic<size_t> next{0}; std::vector<std::thread> crew;
  auto work = [&]() {
    for (size_t c; (c = next++) + 1 < starts.size();) {
      V mid{0, 0, 0}; for (size_t i = starts[c]; i < starts[c + 1]; i++) mid = mid + points[order[i].second * 2]; mid = mid * (1.f / (starts[c + 1] - starts[c]));
      Odds o = oddsAt(mid, 1.6f);
      for (size_t i = starts[c]; i < starts[c + 1]; i++) {
        uint32_t id = order[i].second; V p = points[id * 2], m = points[id * 2 + 1]; bool all = dot(m, m) < 0.01f; Rng r{0x9E3779B97F4A7C15ull ^ ((uint64_t)id * 0x2545F4914F6CDD1Dull | 1)}; r(); r();
        V from = all ? p : p + m * 0.012f, sum{0, 0, 0}, way{0, 0, 0}, e, w; float inside = 0, open = 0, close = 0;
        // The same pattern for every point leaves no grain between neighbors, only the softest of steps. A little of each point's own hides those.
        float s0 = r() * 0.12f, s1 = r() * 0.12f, s2 = r() * 0.12f;
        for (int k = 0; k < L; k++) {
          float a = std::fmod((k + .5f) / L + s0, 1.f), b = std::fmod(k * 0.7548776662f + s1, 1.f), d = std::fmod(k * 0.5698402910f + s2, 1.f);
          if (oneLamp(o, from, m, all, a, b, d, e, w)) { e = e * ((all ? 1 / 12.566371f : 1 / 3.14159f) / L); sum = sum + e; way = way + w * luma(e); }
        }
        V t = all ? V{1, 0, 0} : unit(std::fabs(m.y) > .9f ? cross(m, {1, 0, 0}) : cross(m, {0, 1, 0})), b = all ? V{0, 0, 1} : cross(m, t);
        for (int k = 0; k < H; k++) {
          float u = (k + .5f) / H, a = (k * 0.61803398875f + s1) * 6.2831853f; V d;
          if (all) { float y = 1 - 2 * u, s = std::sqrt(std::max(0.f, 1 - y * y)); d = {std::cos(a) * s, y, std::sin(a) * s}; }
          else { float s = std::sqrt(u); d = t * (std::cos(a) * s) + b * (std::sin(a) * s) + m * std::sqrt(1 - u); }
          Hit h; V c{0, 0, 0};
          if (!trace<false>(from, d, 1e4f, h)) { c = sky(d); open += 1; }
          else if (h.back) inside += 1;
          else { if (h.t < 0.03f) close += 1; const Tri &q = tris[h.id]; V g = unit(cross(q.b - q.a, q.c - q.a)); c = q.paint * follow(from + d * h.t + g * 2e-3f, g, r, 2); }
          c = c * (1.f / H); sum = sum + c; way = way + d * luma(c);
        }
        float *q = &out[id * 8]; q[0] = sum.x; q[1] = sum.y; q[2] = sum.z; float l = std::max(luma(sum), 1e-9f); q[3] = way.x / l; q[4] = way.y / l; q[5] = way.z / l; q[6] = (inside + (all ? 0 : close * 0.9f)) / H; q[7] = open / H;
      }
    }
  };
  for (unsigned i = 0; i < std::max(1u, std::thread::hardware_concurrency()); i++) crew.emplace_back(work);
  for (auto &t : crew) t.join();
  f = fopen(argv[2], "wb"); fwrite(out.data(), 4, out.size(), f); fclose(f); return 0;
}
