// What trees.cpp and land.cpp share: growing plants from limbs and leaves, solid rock as triangles, and tracing the lot
// with sun, sky and shade. One unit is one world pixel: x runs down-right on screen, y down-left, z up.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
using namespace std;
typedef float F;
struct V { F x, y, z; };
static V v(F x, F y, F z) { return {x, y, z}; }
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V operator*(V a, F k) { return {a.x * k, a.y * k, a.z * k}; }
static V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static F dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static F len(V a) { return sqrtf(dot(a, a)); }
static V norm(V a) { F l = len(a); return l > 1e-9f ? a * (1 / l) : v(0, 0, 1); }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static F mix(F a, F b, F t) { return a + (b - a) * t; }
static V mix(V a, V b, F t) { return a + (b - a) * t; }
static F clampf(F x, F a, F b) { return x < a ? a : x > b ? b : x; }
static F smooth(F a, F b, F x) { F t = clampf((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static V rgb(int h) { return {powf((h >> 16 & 255) / 255.f, 2.2f), powf((h >> 8 & 255) / 255.f, 2.2f), powf((h & 255) / 255.f, 2.2f)}; }
static F h3(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u * 3u + 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffff) / 65535.f; }
static F noise(V p) {
  int x = floorf(p.x), y = floorf(p.y), z = floorf(p.z); F a = p.x - x, b = p.y - y, c = p.z - z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  auto h = [&](int i, int j, int k) { return h3(x + i, y + j, z + k); };
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), a), mix(h(0, 1, 0), h(1, 1, 0), a), b), mix(mix(h(0, 0, 1), h(1, 0, 1), a), mix(h(0, 1, 1), h(1, 1, 1), a), b), c);
}
static unsigned seed = 1;
static F rnd() { seed = seed * 1664525u + 1013904223u; return (seed >> 8 & 0xffff) / 65535.f; }
static F rnd(F a, F b) { return a + (b - a) * rnd(); }
static V ball() { for (;;) { V p = v(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); if (dot(p, p) < 1) return p; } }

// ---- shapes: tapered limbs, flat leaves cut to a point at both ends, balls, and triangles for rock and earth ----
enum { LIMB, LEAF, DISC, TRI }; enum { OAKBARK, SMOOTH, BIRCH, PINE, DEAD, CUT };
struct Shape { int t, bark; V a, b, s, c, n; F r0, r1; }; // a leaf runs from a along b, s wide; n is the way its bough faces
static vector<Shape> S;
static void limb(V a, V b, F r0, F r1, int bark, V c) { Shape s{}; s.t = LIMB; s.bark = bark; s.a = a; s.b = b; s.r0 = r0; s.r1 = r1; s.c = c; S.push_back(s); }
static void leaf(V a, V along, V side, V c, V out) { Shape s{}; s.t = LEAF; s.a = a; s.b = along; s.s = side; s.c = c; s.n = out; S.push_back(s); }
static void anyLeaf(V p, F size, F wide, V c, V out, F droop = 0) { V d = norm(ball() + out * .5f - v(0, 0, droop)), s = norm(cross(d, ball() + v(0, 0, .01f))); leaf(p, d * size, s * (size * wide), c, out); }

// ---- growing ----
struct Lobe { V c, r; }; struct Twig { V p; int up; F r; int kids; V dir; };
static vector<Twig> T;
// Branches grow from the trunk towards points spread through the lobes until every point is reached.
static void grow(const vector<Lobe>& lobes, V foot, F fork, F lean, int points, F step, F reach) {
  T.clear(); V p = foot, d = norm(v(lean * rnd(-1, 1), lean * rnd(-1, 1), 1)); T.push_back({p, -1, 0, 0, d});
  while (p.z < fork) { d = norm(d + v(rnd(-.1f, .1f), rnd(-.1f, .1f), .12f)); p = p + d * step; T.push_back({p, int(T.size()) - 1, 0, 0, d}); }
  vector<V> goal; F total = 0; for (auto& l : lobes) total += l.r.x * l.r.y * l.r.z;
  for (auto& l : lobes) for (int i = 0, n = max(6, int(points * l.r.x * l.r.y * l.r.z / total)); i < n; i++) { V q = ball(); F k = len(q); q = q * (powf(k, .4f) / max(k, .01f)); goal.push_back(l.c + q * l.r); }
  for (int turn = 0; turn < 170 && !goal.empty(); turn++) {
    vector<V> pull(T.size(), v(0, 0, 0)); vector<int> n(T.size(), 0);
    for (V g : goal) { int best = 0; F bd = 1e9f; for (size_t i = 0; i < T.size(); i++) { V o = T[i].p - g; F q = dot(o, o); if (q < bd) bd = q, best = i; } pull[best] = pull[best] + norm(g - T[best].p); n[best]++; }
    size_t was = T.size(); for (size_t i = 0; i < was; i++) if (n[i] && T[i].kids < 4) { V d = norm(norm(pull[i]) + T[i].dir * .55f + ball() * .22f); T.push_back({T[i].p + d * step, int(i), 0, 0, d}); T[i].kids++; }
    goal.erase(remove_if(goal.begin(), goal.end(), [&](V g) { for (size_t i = was; i < T.size(); i++) if (len(T[i].p - g) < reach) return true; return false; }), goal.end());
  }
}
static void limbs(F twig, F power, F flare, int bark, V c, F most = 99) { // each limb is as thick as all it feeds
  for (auto& t : T) t.r = 0, t.kids = 0; for (size_t i = T.size(); i-- > 0;) { T[i].r = T[i].r ? powf(T[i].r, 1 / power) : twig; if (T[i].up >= 0) { T[T[i].up].r += powf(T[i].r, power); T[T[i].up].kids++; } }
  for (auto& t : T) t.r = min(t.r, most) * (1 + flare * smooth(9, 0, t.p.z));
  for (auto& t : T) if (t.up >= 0) limb(T[t.up].p, t.p, T[t.up].up >= 0 && T[t.up].r > t.r * 1.6f ? t.r * 1.25f : T[t.up].r, t.r, bark, c);
  F r = T[0].r; int n = 5 + rnd() * 3; F a0 = rnd(0, 6); for (int i = 0; i < n && flare > 0; i++) { F a = a0 + i * 6.283f / n + rnd(-.3f, .3f), l = r * rnd(1.5f, 2.6f); V d = v(cosf(a), sinf(a), 0), m = d * (l * .55f) + v(0, 0, r * .35f); limb(v(0, 0, r * 1.5f) + d * (r * .3f), m, r * .5f, r * .36f, bark, c); limb(m, d * l + v(0, 0, -r * .2f), r * .36f, r * .1f, bark, c); }
}
struct Look { int n; F spread, size, wide; V a, b; F droop; };
static void leaves(const Look& k, V mid, F tips = 1.6f) { // clumps at the outer twigs
  for (size_t i = 0; i < T.size(); i++) { const Twig& t = T[i]; if (t.r > tips || t.kids > 1 && rnd() < .5f) continue; V out = norm(t.p - mid + v(0, 0, 6)); F tone = rnd(.62f, 1.12f), warm = rnd();
    for (int j = 0; j < k.n * 3; j++) { V q = ball(); q = v(q.x, q.y, q.z * .62f) * k.spread; anyLeaf(t.p + q, k.size * .6f * rnd(.7f, 1.2f), k.wide, mix(k.a, k.b, clampf(warm * .5f + rnd() * .6f, 0, 1)) * (tone * rnd(.8f, 1.2f)), norm(out + norm(q) * .8f), k.droop); } }
}
static void strands(int every, F least, F most, F gap, F size, F wide, V a, V b, F r) { // hanging twigs, as on birch and willow
  size_t n = T.size(); for (size_t i = 0; i < n; i++) { const Twig t = T[i]; if (t.r > r || i % every) continue; F l = min(rnd(least, most), t.p.z - 5); V p = t.p, d = norm(v(t.p.x, t.p.y, 0) * .05f + ball() * .5f); F tone = rnd(.75f, 1.2f); V out = norm(v(t.p.x, t.p.y, 9));
    for (F s = 0; s < l; s += gap) { d = norm(d + v(0, 0, -.28f)); V q = p + d * gap; if (int(s / gap) % 3 == 0) limb(p, p + d * (gap * 3), .22f, .16f, SMOOTH, rgb(0x5a4a2e)); p = q; for (int j = 0; j < 4; j++) { V e = norm(d * .8f + ball() * .75f), w = norm(cross(e, ball())); leaf(p + ball() * .5f, e * (size * .72f * rnd(.7f, 1.2f)), w * (size * .72f * wide), mix(a, b, rnd()) * tone, out); } } }
}
static void fruit(int every, F size, V a, V b, F r, int each) { for (size_t i = 0; i < T.size(); i += every) if (T[i].r < r) for (int j = 0; j < each; j++) { V q = T[i].p + ball() * 3.6f, o = norm(T[i].p - v(0, 0, 30)); q = q + o * 2.2f; Shape s{}; s.t = DISC; s.a = q; s.r0 = size * rnd(.75f, 1.15f); s.c = mix(a, b, rnd()); S.push_back(s); } }

static vector<Lobe> crown(F z, F w, F h, int n, F size, F flat = .75f) { // a cloud of lobes round a middle one
  vector<Lobe> l{{v(0, 0, z), v(w * .6f, w * .6f, h * .62f)}}; for (int i = 0; i < n; i++) { F a = i * 2.4f + rnd(-.4f, .4f), k = (i + .5f) / n, e = mix(-.45f, .95f, k), c = sqrtf(max(0.f, 1 - e * e)); F s = size * rnd(.8f, 1.2f); l.push_back({v(cosf(a) * c * w * rnd(.7f, .92f), sinf(a) * c * w * rnd(.7f, .92f), z + e * h * .78f), v(s, s, s * flat)}); } return l; }
// ---- rays ----
struct Box { V lo, hi; }; static vector<Box> bb; struct Node { V lo, hi; int a, b, l, r; }; static vector<Node> N; static vector<int> idx;
static Box boxOf(const Shape& s) { if (s.t == TRI) { V p = s.a + s.b, q = s.a + s.s; return {v(min(s.a.x, min(p.x, q.x)), min(s.a.y, min(p.y, q.y)), min(s.a.z, min(p.z, q.z))) - v(.01f, .01f, .01f), v(max(s.a.x, max(p.x, q.x)), max(s.a.y, max(p.y, q.y)), max(s.a.z, max(p.z, q.z))) + v(.01f, .01f, .01f)}; } V lo, hi; auto put = [&](V p, F r) { lo = v(min(lo.x, p.x - r), min(lo.y, p.y - r), min(lo.z, p.z - r)); hi = v(max(hi.x, p.x + r), max(hi.y, p.y + r), max(hi.z, p.z + r)); }; lo = v(1e9f, 1e9f, 1e9f); hi = lo * -1; if (s.t == LIMB) { put(s.a, s.r0); put(s.b, max(s.r1, .01f)); } else if (s.t == DISC) put(s.a, s.r0); else { V m = s.a + s.b * .5f; put(s.a, .01f); put(s.a + s.b, .01f); put(m + s.s, .01f); put(m - s.s, .01f); } return {lo, hi}; }
static int build(int a, int b) { Node n; n.lo = v(1e9f, 1e9f, 1e9f); n.hi = n.lo * -1; for (int i = a; i < b; i++) { const Box& p = bb[idx[i]]; n.lo = v(min(n.lo.x, p.lo.x), min(n.lo.y, p.lo.y), min(n.lo.z, p.lo.z)); n.hi = v(max(n.hi.x, p.hi.x), max(n.hi.y, p.hi.y), max(n.hi.z, p.hi.z)); } n.a = a; n.b = b; n.l = n.r = -1; int me = N.size(); N.push_back(n); if (b - a > 4) { V d = n.hi - n.lo; int ax = d.x > d.y && d.x > d.z ? 0 : d.y > d.z ? 1 : 2; auto key = [&](int i) { const Box& p = bb[i]; return ax == 0 ? p.lo.x + p.hi.x : ax == 1 ? p.lo.y + p.hi.y : p.lo.z + p.hi.z; }; int m = (a + b) / 2; nth_element(idx.begin() + a, idx.begin() + m, idx.begin() + b, [&](int i, int j) { return key(i) < key(j); }); int l = build(a, m), r = build(m, b); N[me].l = l; N[me].r = r; } return me; }
// Triangles keep the numbers of their corners in r0, r1 and n.x, and look their normals up here.
struct Mesh { vector<V> p, n; int first = 0; V normal(const Shape& s, F u, F w) const { return norm(n[int(s.r0)] * (1 - u - w) + n[int(s.r1)] * u + n[int(s.n.x)] * w); } };
static vector<Mesh> MESH;
static void tri(int m, int a, int b, int c, V col) { const Mesh& g = MESH[m]; Shape s{}; s.t = TRI; s.bark = m; s.a = g.p[a]; s.b = g.p[b] - g.p[a]; s.s = g.p[c] - g.p[a]; s.r0 = a; s.r1 = b; s.n = v(c, 0, 0); s.c = col; S.push_back(s); }
static void round(int m, const vector<int>& f) { Mesh& g = MESH[m]; g.n.assign(g.p.size(), v(0, 0, 0)); for (size_t i = 0; i < f.size(); i += 3) { V n = cross(g.p[f[i + 1]] - g.p[f[i]], g.p[f[i + 2]] - g.p[f[i]]); for (int k = 0; k < 3; k++) g.n[f[i + k]] = g.n[f[i + k]] + n; } for (V& n : g.n) n = norm(n); }
struct Hit { F t; int p; V n; F u, w; };
static void hit(int i, V o, V d, Hit& h) {
  const Shape& s = S[i];
  if (s.t == TRI) { V p = cross(d, s.s); F k = dot(s.b, p); if (fabsf(k) < 1e-9f) return; k = 1 / k; V o1 = o - s.a; F u = dot(o1, p) * k; if (u < 0 || u > 1) return; V q = cross(o1, s.b); F w = dot(d, q) * k; if (w < 0 || u + w > 1) return; F t = dot(s.s, q) * k; if (t < 1e-3f || t > h.t) return; h = {t, i, MESH[s.bark].normal(s, u, w), u, w}; return; }
  if (s.t == LEAF) { V n = cross(s.b, s.s); F k = dot(n, d); if (fabsf(k) < 1e-7f) return; F t = dot(n, s.a - o) / k; if (t < 1e-3f || t > h.t) return; V q = o + d * t - s.a; F u = dot(q, s.b) / dot(s.b, s.b), w = dot(q, s.s) / dot(s.s, s.s); if (u < 0 || u > 1 || fabsf(w) > 4 * u * (1 - u) * (1.25f - .5f * u)) return; h = {t, i, norm(n), u, w}; return; }
  if (s.t == DISC && s.bark == CUT) { if (fabsf(d.z) < 1e-6f) return; F t = (s.a.z - o.z) / d.z; if (t < 1e-3f || t > h.t) return; V q = o + d * t - s.a; F r = len(q) / s.r0; if (r > 1 + .06f * sinf(atan2f(q.y, q.x) * 5)) return; h = {t, i, v(0, 0, 1), r, 0}; return; }
  if (s.t == DISC) { V q = o - s.a; F b = dot(q, d), c = dot(q, q) - s.r0 * s.r0, D = b * b - c; if (D < 0) return; F t = -b - sqrtf(D); if (t < 1e-3f || t > h.t) return; h = {t, i, norm(q + d * t), 0, 0}; return; }
  V ba = s.b - s.a, oa = o - s.a, ob = o - s.b; F rr = s.r0 - s.r1, m0 = dot(ba, ba), m1 = dot(ba, oa), m2 = dot(ba, d), m3 = dot(d, oa), m5 = dot(oa, oa), m6 = dot(ob, d), m7 = dot(ob, ob), d2 = m0 - rr * rr; if (d2 < 1e-6f) return; // rounded cone
  F k2 = d2 - m2 * m2, k1 = d2 * m3 - m1 * m2 + m2 * rr * s.r0, k0 = d2 * m5 - m1 * m1 + m1 * rr * s.r0 * 2 - m0 * s.r0 * s.r0, D = k1 * k1 - k0 * k2; if (D < 0) return; F t = (-sqrtf(D) - k1) / k2, y = m1 - s.r0 * rr + t * m2; if (y > 0 && y < d2) { if (t < 1e-3f || t > h.t) return; h = {t, i, norm((oa + d * t) * d2 - ba * y), y / d2, 0}; return; }
  F h1 = m3 * m3 - m5 + s.r0 * s.r0, h2 = m6 * m6 - m7 + s.r1 * s.r1; if (max(h1, h2) < 0) return; F best = 1e9f; V n{}; F u = 0; if (h1 > 0) { best = -m3 - sqrtf(h1); n = (oa + d * best) * (1 / s.r0); } if (h2 > 0) { F t2 = -m6 - sqrtf(h2); if (t2 < best) best = t2, n = (ob + d * t2) * (1 / s.r1), u = 1; } if (best < 1e-3f || best > h.t) return; h = {best, i, norm(n), u, 0}; }
static bool trace(V o, V d, Hit& h, bool any = false) { auto f = [](F x) { return 1 / (fabsf(x) < 1e-9f ? 1e-9f : x); }; V q = {f(d.x), f(d.y), f(d.z)}; int st[64], sp = 0; st[sp++] = 0; F t = h.t; while (sp) { const Node& n = N[st[--sp]]; V a = (n.lo - o) * q, b = (n.hi - o) * q; F lo = max(max(min(a.x, b.x), min(a.y, b.y)), min(a.z, b.z)), hi = min(min(max(a.x, b.x), max(a.y, b.y)), max(a.z, b.z)); if (hi < max(lo, 0.f) || lo > h.t) continue; if (n.l >= 0) { st[sp++] = n.l; st[sp++] = n.r; } else for (int i = n.a; i < n.b; i++) { hit(idx[i], o, d, h); if (any && h.t < t) return true; } } return h.t < t; }

static V bark(const Shape& s, V q, V n, F u, F& rough) {
  V ax = norm(s.b - s.a); F r = mix(s.r0, s.r1, u); V c = s.c; F a = atan2f(n.y, n.x) * max(r, .8f), z = q.z; rough = 1;
  if (s.bark == BIRCH) { F k = noise(v(a * .5f, z * 1.7f, 3)), p = noise(v(a * .25f + 9, z * .22f, 5)); c = c * mix(.82f, 1.05f, noise(v(a, z * 2, 1))); if (k > .7f || p > .78f || z < 5 && noise(v(a, z * .6f, 2)) > .4f) c = rgb(0x2b2622); if (r < 1.1f) c = rgb(0x6a4b35); return c; }
  if (s.bark == SMOOTH) return c * mix(.7f, 1.12f, noise(v(a * .8f, z * .7f, 2)));
  if (s.bark == DEAD) return c * mix(.55f, 1.15f, noise(v(a * 1.7f, dot(q, ax) * .22f, 2)));
  F g = noise(v(a * 1.9f, z * .42f, 4)), k = smooth(.28f, .6f, g); rough = mix(.45f, 1, k); c = c * mix(.42f, 1.2f, g); if (s.bark == PINE) c = mix(c * .8f, mix(c, rgb(0xb06a3c), .5f), smooth(30, 60, z)); else c = mix(c, rgb(0x59602f), smooth(.55f, .8f, noise(q * .16f)) * .55f); return c;
}
// What a hit triangle is made of: its colour, how it takes light and how much it shines. land.cpp sets this.
struct Skin { V c; F rough, shine; }; static Skin (*skin)(const Shape&, V, V&) = 0;
// Draws everything grown so far, turned by so many radians, and its shadow on the ground. sun is where the light comes from.
static void shoot(const char* file, F scale, F turn, bool shown, int half = 92, int above = 118, int below = 44) {
  for (size_t i = 0; i < S.size(); i++) idx.push_back(i), bb.push_back(boxOf(S[i])); build(0, S.size());
  auto spin = [&](V a) { F c = cosf(turn), s = sinf(turn); return v(a.x * c - a.y * s, a.x * s + a.y * c, a.z); };
  const V fw = spin(v(-.6123724f, -.6123724f, -.5f)), rt = spin(v(.7071068f, -.7071068f, 0)), up = spin(v(-.3535534f, -.3535534f, .8660254f)), L = norm(spin(v(.10f, .74f, .80f)));
  const int WD = half * 2 * scale, HT = (above + below) * scale; vector<unsigned char> img(WD * HT * 4), shd(half * 2 * (above + below));
  static const F AX[8] = {.5f, .17f, .83f, .33f, .67f, .05f, .95f, .45f}, AY[8] = {.06f, .4f, .33f, .7f, .62f, .85f, .93f, .2f}; const int K = 8;
  auto shade = [&](V q) { F s = 0; const int n = shown ? 1 : 3; for (int k = 0; k < n; k++) { Hit h{1e9f, -1}; if (trace(q, norm(L + ball() * .05f), h, true)) s += 1.f / n; } return s; };
  for (int py = 0; py < HT; py++) for (int px = 0; px < WD; px++) { V sum{}; F cov = 0; for (int k = 0; k < K; k++) {
      V o = rt * ((px + AX[k]) / scale - half) + up * (above - (py + AY[k]) / scale) - fw * 500; Hit h{1e9f, -1}; trace(o, fw, h); F gt = -o.z / fw.z;
      if (h.p < 0 || gt < h.t - .4f) { if (shown) cov += .5f * shade(o + fw * gt + v(0, 0, .1f)); continue; }
      const Shape& s = S[h.p]; V q = o + fw * h.t, n = h.n, c = s.c; if (dot(n, fw) > 0) n = n * -1; F thin = 0, rough = 1, shine = 0; V B = n;
      if (s.t == LEAF) { c = c * mix(.82f, 1.12f, h.u) * (fabsf(h.w) < .1f ? 1.12f : 1); B = norm(n * .55f + s.n * .75f); thin = 1; } else if (s.t == LIMB) { c = bark(s, q, n, h.u, rough); B = norm(n + (v(noise(q * 1.3f), noise(q * 1.3f + v(5, 5, 5)), .5f) - v(.5f, .5f, .5f)) * .9f); } else if (s.bark == CUT) c = h.u > .86f ? rgb(0x4d3826) : c * (sinf(h.u * 26) > .3f ? .78f : 1) * mix(.85f, 1.1f, noise(q * 1.4f));
      else if (s.t == TRI && skin) { Skin k = skin(s, q, B); c = k.c; rough = k.rough; shine = k.shine; }
      F sh = 0; for (int i = 0; i < 2; i++) { Hit g{1e9f, -1}; if (!trace(q + n * .05f, norm(L + ball() * .04f), g, true)) sh += .5f; }
      F ao = 0; V x = norm(cross(B, fabsf(B.z) > .9f ? v(1, 0, 0) : v(0, 0, 1))), y = cross(B, x); for (int i = 0; i < 4; i++) { F u = rnd(), w = 6.2832f * (rnd() + i) / 4, r = sqrtf(u); V d = x * (r * cosf(w)) + y * (r * sinf(w)) + B * sqrtf(1 - u); Hit g{26, -1}; ao += trace(q + B * .3f, d, g) ? .25f * .5f * smooth(0, 26, g.t) : d.z > -.1f ? .25f : .1f; }
      F di = max(dot(B, L), 0.f), through = thin * max(-dot(n, L), 0.f) * .5f; V light = v(1.62f, 1.42f, 1.10f) * ((di * (thin ? .95f : 1) + through) * sh * rough) + v(.32f, .37f, .47f) * ((.66f + .34f * B.z) * ao * 1.15f) + v(.05f, .055f, .03f) * (thin ? 1.3f : 1);
      if (thin) light = light + v(.16f, .2f, .05f) * (di * ao * .7f); V col = c * light; if (s.t == DISC && s.bark != CUT) col = col + v(1, .95f, .9f) * (powf(max(dot(n, norm(L - fw)), 0.f), 30) * .6f * sh); if (shine > 0) col = col + v(1, .9f, .7f) * (powf(max(dot(B, norm(L - fw)), 0.f), 24) * shine * sh); sum = sum + col; cov += 1; }
    unsigned char* o = &img[(py * WD + px) * 4]; if (cov <= 0) continue; V c = sum * (1 / cov); { F y = dot(c, v(.25f, .65f, .1f)); c = mix(v(y, y, y), c, .74f) * v(1.02f, 1, .96f); } auto enc = [](F x) { x *= .74f; x = x * (2.51f * x + .03f) / (x * (2.43f * x + .59f) + .14f); return (unsigned char)(255 * powf(clampf(x, 0, 1), 1 / 2.2f) + .5f); }; o[0] = enc(c.x); o[1] = enc(c.y); o[2] = enc(c.z); o[3] = 255 * min(1.f, cov / K) + .5f; }
  for (int y = 0; y < above + below && !shown; y++) for (int x = 0; x < half * 2; x++) { F s = 0; for (int k = 0; k < 3; k++) { V o = rt * (x + rnd() - half) + up * (above - y - rnd()) - fw * 500; s += shade(o + fw * (-o.z / fw.z) + v(0, 0, .1f)); } shd[y * half * 2 + x] = 255 * s / 3; }
  FILE* f = fopen(file, "wb"); int hd[5] = {WD, HT, half, above, above + below}; fwrite(hd, 4, 5, f); fwrite(img.data(), 1, img.size(), f); fwrite(shd.data(), 1, shd.size(), f); fclose(f);
}
