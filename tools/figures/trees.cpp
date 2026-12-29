// Grows the game's trees and renders them: branches reach for points scattered through a crown, thicken towards the
// trunk like real ones, and carry thousands of separate leaves or needles. Ray traced with sun, sky and shade.
// Usage: trees <species 0..13 | stump0..2> <individual> <out.raw> [scale] [turn in degrees]
// One unit is one world pixel, as in buildings.cpp: x runs down-right on screen, y down-left, z up.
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

// ---- shapes: tapered limbs, and flat leaves cut to a point at both ends ----
enum { LIMB, LEAF, DISC }; enum { OAKBARK, SMOOTH, BIRCH, PINE, DEAD, CUT };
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
// Spruce and fir: a straight stem with rings of boughs, each a spray of needled twigs.
static void conifer(F H, F w, F low, F gap, int per, F droop, F lift, V a, V b, V bark, F needle, F power) {
  V bend = v(rnd(-1.5f, 1.5f), rnd(-1.5f, 1.5f), 0); auto stem = [&](F z) { F k = z / H; return v(bend.x * sinf(k * 3), bend.y * sinf(k * 3), z); }; for (F z = 0; z < H; z += H / 14) limb(stem(z), stem(min(H, z + H / 14)), mix(H * .026f, .3f, z / H) * (z < 1 ? 1.5f : 1), mix(H * .026f, .3f, min(1.f, z / H + 1 / 14.f)), PINE, bark);
  for (int i = 0; i < 6; i++) { F t = i * 1.047f + rnd(-.3f, .3f); limb(v(0, 0, 3), v(cosf(t) * 5, sinf(t) * 5, -.4f), 1.4f, .3f, PINE, bark); }
  F ph = rnd(0, 6); for (F z = low; z < H - 1.5f; z += gap * mix(1, .55f, z / H)) { F k = (z - low) / (H - low), R = w * powf(1 - k, power) * (k < .08f ? .8f : 1) + 1.2f; ph += 1.1f; int n = max(4, int(per * (1 - k * .5f))); for (int i = 0; i < n; i++) { F t = ph + i * 6.2832f / n + rnd(-.25f, .25f), r = R * rnd(.72f, 1.12f); V d = v(cosf(t), sinf(t), 0), side = v(-d.y, d.x, 0), p = stem(z + rnd(-1, 1) * gap * .3f); F tone = rnd(.75f, 1.18f); V last = p; int m = max(3, int(r / 1.5f));
      for (int j = 1; j <= m; j++) { F u = j / F(m); V q = p + d * (r * u) + v(0, 0, -droop * r * u * (1 - .55f * u) + lift * r * u * u); limb(last, q, mix(.7f, .22f, u) * (r / w + .3f), mix(.7f, .2f, u) * (r / w + .3f), PINE, bark); F W = r * .42f * sinf(min(1.f, u * 1.15f) * 2.6f + .35f) + .8f; V go = norm(q - last);
        for (int s = -1; s < 2; s += 2) for (int f = 0; f < 2; f++) { V o = last + (q - last) * rnd(), e = norm(side * F(s) + go * .75f + v(0, 0, -.22f + rnd(-.12f, .12f))); F L = W * rnd(.7f, 1.1f); int c = max(3, int(L / .62f)); for (int x = 0; x < c; x++) { V at = o + e * (L * x / c) + v(0, 0, -.05f * x * x * .12f); for (int y = -1; y < 2; y += 2) { V nd = norm(e * .7f + go * (y * .8f) + v(0, 0, rnd(-.35f, .3f))); leaf(at, nd * (needle * rnd(.8f, 1.15f)), norm(cross(nd, v(rnd(-.3f, .3f), rnd(-.3f, .3f), 1))) * (needle * .2f), mix(a, b, clampf(u * .55f + rnd() * .5f, 0, 1)) * (tone * rnd(.8f, 1.15f)), norm(d * .5f + v(0, 0, .8f))); } } }
        last = q; } } }
  for (int i = 0; i < 40; i++) { F t = rnd(0, 6.283f); V nd = norm(v(cosf(t), sinf(t), rnd(.3f, 1.4f))); leaf(stem(H - rnd(0, 5)), nd * needle, norm(cross(nd, v(0, 0, 1))) * (needle * .2f), mix(a, b, rnd()), v(0, 0, 1)); }
}
static F HEIGHT = 80;
static void tree(int kind, F g) { // g: how big this one is
  const V oak = rgb(0x6e5b45), dark = rgb(0x55463a), grey = rgb(0x8b8577);
  switch (kind) {
    case 0: { auto l = crown(54 * g, 34 * g, 24 * g, 11, 13 * g); grow(l, v(0, 0, 0), 15 * g, .25f, 520, 3.1f, 4.4f); limbs(.36f, 2.15f, .55f, OAKBARK, oak); leaves({34, 4.4f, 2.5f, .34f, rgb(0x3f5a22), rgb(0x82953c), .1f}, v(0, 0, 46)); break; } // oak
    case 1: conifer(88 * g, 23 * g, 9, 5.4f, 9, .62f, .34f, rgb(0x27411f), rgb(0x567338), rgb(0x5e4a38), 2.3f, .92f); break; // spruce
    case 2: { auto l = crown(52 * g, 28 * g, 29 * g, 9, 14 * g, .9f); grow(l, v(0, 0, 0), 17 * g, .08f, 560, 3, 4.2f); limbs(.34f, 2.2f, .35f, SMOOTH, grey); leaves({36, 4.2f, 2.3f, .4f, rgb(0x55722a), rgb(0x93a848), 0}, v(0, 0, 44)); break; } // beech
    case 3: { vector<Lobe> l; for (int i = 0; i < 9; i++) { F k = i / 8.f, a = i * 2.4f; F w = 13 * g * sinf(.5f + k * 2.3f); l.push_back({v(cosf(a) * w * .75f, sinf(a) * w * .75f, mix(43, 88, k) * g), v(9, 9, 8) * g}); } grow(l, v(0, 0, 0), 36 * g, .1f, 250, 3.1f, 4.6f); limbs(.3f, 2.02f, .25f, BIRCH, rgb(0xd9d5c6)); leaves({9, 3.6f, 1.9f, .42f, rgb(0x5e7d2c), rgb(0x9cb14a), .4f}, v(0, 0, 50)); strands(2, 7, 21, 1.25f, 1.8f, .42f, rgb(0x587829), rgb(0x9db24b), .5f); break; } // silver birch
    case 4: { auto l = crown(50 * g, 30 * g, 26 * g, 13, 11 * g, .8f); grow(l, v(0, 0, 0), 13 * g, .15f, 560, 3, 4.2f); limbs(.36f, 2.1f, .6f, OAKBARK, dark); leaves({36, 4, 2.4f, .4f, rgb(0x263f20), rgb(0x56713a), .1f}, v(0, 0, 42)); break; } // elm: dark and dense
    case 5: { vector<Lobe> l; F a0 = rnd(0, 6); for (int i = 0; i < 9; i++) { F k = i / 8.f, a = a0 + i * 2.4f, w = mix(22, 5, k * k) * g; l.push_back({v(cosf(a) * w, sinf(a) * w, mix(44, 86, k) * g), v(mix(13, 9, k), mix(13, 9, k), 3.6f) * g}); } grow(l, v(0, 0, 0), 38 * g, .22f, 300, 2.9f, 4); limbs(.32f, 2.15f, .3f, PINE, rgb(0x96603c), 3.6f); // Scots pine
      for (size_t i = 0; i < T.size(); i++) if (T[i].r < .7f) { F tone = rnd(.75f, 1.2f); for (int j = 0; j < 58; j++) { V d = norm(ball() + T[i].dir * .5f + v(0, 0, .45f)), p = T[i].p + ball() * v(2.6f, 2.6f, 1.3f); leaf(p, d * rnd(2.2f, 3.4f), norm(cross(d, ball())) * .42f, mix(rgb(0x2b4630), rgb(0x688258), rnd()) * tone, norm(T[i].dir * .4f + v(0, 0, 1))); } } break; }
    case 6: { auto l = crown(48 * g, 27 * g, 15 * g, 8, 11 * g, .8f); grow(l, v(0, 0, 0), 13 * g, .5f, 300, 3, 4.4f); limbs(.32f, 2.1f, .5f, OAKBARK, rgb(0x73644c)); leaves({12, 4, 2.6f, .22f, rgb(0x64803a), rgb(0xa9b85e), .6f}, v(0, 0, 40)); strands(1, 16, 44, 1.3f, 2.5f, .22f, rgb(0x5f7c36), rgb(0xb0be62), .55f); break; } // weeping willow
    case 7: { vector<Lobe> l; for (int i = 0; i < 9; i++) { F k = i / 8.f; l.push_back({v(rnd(-2, 2), rnd(-2, 2), mix(17, 97, k) * g), v(1, 1, .9f) * (9 * sinf(.75f + k * 2.05f) * g + 1.5f)}); } grow(l, v(0, 0, 0), 9 * g, .03f, 420, 2.8f, 3.8f); limbs(.26f, 2.3f, .3f, OAKBARK, rgb(0x7d7462)); leaves({30, 3, 2, .48f, rgb(0x466428), rgb(0x8ea545), -.6f}, v(0, 0, 50)); break; } // poplar
    case 8: { auto l = crown(47 * g, 27 * g, 24 * g, 9, 13 * g, .85f); grow(l, v(0, 0, 0), 14 * g, .15f, 480, 3, 4.2f); limbs(.34f, 2.15f, .35f, SMOOTH, rgb(0x7a7268)); leaves({36, 4.1f, 2.4f, .42f, rgb(0x3a1a1f), rgb(0x74382f), 0}, v(0, 0, 40)); break; } // copper beech
    case 9: { auto l = crown(33 * g, 21 * g, 14 * g, 8, 9 * g, .8f); grow(l, v(0, 0, 0), 9 * g, .5f, 330, 2.6f, 3.6f); limbs(.3f, 2.1f, .4f, OAKBARK, dark); leaves({13, 3.3f, 1.9f, .45f, rgb(0x55702f), rgb(0x91a753), 0}, v(0, 0, 28)); leaves({24, 3.5f, 1.35f, .8f, rgb(0xd9a9a6), rgb(0xf6ece2), -.2f}, v(0, 0, 24)); break; } // apple in blossom
    case 10: { auto l = crown(46 * g, 26 * g, 23 * g, 7, 10 * g); grow(l, v(0, 0, 0), 17 * g, .35f, 230, 2.9f, 4.4f); limbs(.26f, 2.1f, .6f, DEAD, rgb(0x9a8f7f)); break; } // dead oak
    case 11: { auto l = crown(43 * g, 21 * g, 21 * g, 8, 10 * g, .85f); grow(l, v(0, 0, 0), 14 * g, .2f, 330, 2.8f, 4); limbs(.28f, 2.15f, .3f, SMOOTH, rgb(0x8a7f6c)); leaves({24, 3.8f, 2.2f, .26f, rgb(0x4a6a2a), rgb(0x8ba346), .2f}, v(0, 0, 38)); fruit(4, .6f, rgb(0x96180f), rgb(0xd0401f), .5f, 13); break; } // rowan with berries
    case 12: { auto l = crown(48 * g, 28 * g, 24 * g, 10, 12 * g, .85f); grow(l, v(0, 0, 0), 14 * g, .2f, 500, 3, 4.2f); limbs(.34f, 2.15f, .4f, OAKBARK, rgb(0x6d5f50)); leaves({34, 4.2f, 2.5f, .46f, rgb(0x9a6a26), rgb(0xd0a03c), 0}, v(0, 0, 42)); break; } // field maple turning gold
    case 13: { V b = rgb(0x5f564c); for (int s = 0; s < 6; s++) { F a = s * 1.05f + rnd(-.3f, .3f); V o = v(cosf(a) * 3, sinf(a) * 3, 0); vector<Lobe> l{{v(cosf(a) * 13, sinf(a) * 13, 27) * g, v(9, 9, 10) * g}}; grow(l, o, 9 * g, .3f, 75, 2.6f, 3.8f); limbs(.26f, 2.2f, 0, SMOOTH, b); leaves({30, 3.8f, 2.7f, .52f, rgb(0x496b2b), rgb(0x8fa84a), .1f}, v(0, 0, 14)); } break; } // hazel, many stemmed
  }
}
static void stump(int bark) { // the cut face, its rim, and roots
  V c = rgb(bark == BIRCH ? 0xd9d5c6 : bark == PINE ? 0x7e553a : 0x6e5b45); F r = bark == BIRCH ? 3 : 4.2f; for (int i = 0; i < 10; i++) { F a = i * .628f; V d = v(cosf(a), sinf(a), 0) * (r * .28f); limb(d * 1.3f + v(0, 0, -1), d * 1.1f + v(0, 0, 3.2f), r * .95f, r * .78f, bark, c); }
  Shape s{}; s.t = DISC; s.bark = CUT; s.a = v(0, 0, 3.2f + r * .82f); s.r0 = r * 1.04f; s.n = v(0, 0, 1); s.c = rgb(0xd9b27a); S.push_back(s); for (int i = 0; i < 6; i++) { F a = i * 1.05f + rnd(-.3f, .3f), l = r * rnd(1.7f, 2.5f); V d = v(cosf(a), sinf(a), 0); limb(d * (r * .7f) + v(0, 0, 2.2f), d * l + v(0, 0, -.4f), r * .42f, .3f, bark, c); }
  for (int i = 0; i < 26; i++) { F a = rnd(0, 6.28f), q = rnd(r, r * 3.2f); V d = norm(v(rnd(-1, 1), rnd(-1, 1), .15f)); leaf(v(cosf(a) * q, sinf(a) * q, .3f), d * rnd(1, 2.2f), norm(cross(d, v(0, 0, 1))) * .5f, rgb(0xcfa869) * rnd(.7f, 1.1f), v(0, 0, 1)); }
}

// ---- rays ----
struct Box { V lo, hi; }; static vector<Box> bb; struct Node { V lo, hi; int a, b, l, r; }; static vector<Node> N; static vector<int> idx;
static Box boxOf(const Shape& s) { V lo, hi; auto put = [&](V p, F r) { lo = v(min(lo.x, p.x - r), min(lo.y, p.y - r), min(lo.z, p.z - r)); hi = v(max(hi.x, p.x + r), max(hi.y, p.y + r), max(hi.z, p.z + r)); }; lo = v(1e9f, 1e9f, 1e9f); hi = lo * -1; if (s.t == LIMB) { put(s.a, s.r0); put(s.b, max(s.r1, .01f)); } else if (s.t == DISC) put(s.a, s.r0); else { V m = s.a + s.b * .5f; put(s.a, .01f); put(s.a + s.b, .01f); put(m + s.s, .01f); put(m - s.s, .01f); } return {lo, hi}; }
static int build(int a, int b) { Node n; n.lo = v(1e9f, 1e9f, 1e9f); n.hi = n.lo * -1; for (int i = a; i < b; i++) { const Box& p = bb[idx[i]]; n.lo = v(min(n.lo.x, p.lo.x), min(n.lo.y, p.lo.y), min(n.lo.z, p.lo.z)); n.hi = v(max(n.hi.x, p.hi.x), max(n.hi.y, p.hi.y), max(n.hi.z, p.hi.z)); } n.a = a; n.b = b; n.l = n.r = -1; int me = N.size(); N.push_back(n); if (b - a > 4) { V d = n.hi - n.lo; int ax = d.x > d.y && d.x > d.z ? 0 : d.y > d.z ? 1 : 2; auto key = [&](int i) { const Box& p = bb[i]; return ax == 0 ? p.lo.x + p.hi.x : ax == 1 ? p.lo.y + p.hi.y : p.lo.z + p.hi.z; }; int m = (a + b) / 2; nth_element(idx.begin() + a, idx.begin() + m, idx.begin() + b, [&](int i, int j) { return key(i) < key(j); }); int l = build(a, m), r = build(m, b); N[me].l = l; N[me].r = r; } return me; }
struct Hit { F t; int p; V n; F u, w; };
static void hit(int i, V o, V d, Hit& h) {
  const Shape& s = S[i];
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
int main(int argc, char** argv) {
  const string name = argv[1]; const int one = atoi(argv[2]); const F scale = argc > 4 ? atof(argv[4]) : 3, turn = argc > 5 ? atof(argv[5]) * 3.14159265f / 180 : 0; const bool shown = argc > 5;
  seed = 9001 + one * 7717; for (char c : name) seed = seed * 31 + c; for (int i = 0; i < 9; i++) rnd(); static const F SIZE[3] = {1, .84f, 1.12f};
  if (name[0] == 's') { static const int B[3] = {OAKBARK, PINE, BIRCH}; stump(B[name.back() - '0']); } else tree(atoi(name.c_str()), SIZE[one]);
  for (size_t i = 0; i < S.size(); i++) idx.push_back(i), bb.push_back(boxOf(S[i])); build(0, S.size());
  auto spin = [&](V a) { F c = cosf(turn), s = sinf(turn); return v(a.x * c - a.y * s, a.x * s + a.y * c, a.z); };
  const V fw = spin(v(-.6123724f, -.6123724f, -.5f)), rt = spin(v(.7071068f, -.7071068f, 0)), up = spin(v(-.3535534f, -.3535534f, .8660254f)), L = norm(spin(v(.10f, .74f, .80f)));
  const int half = 92, above = 118, below = 44, WD = half * 2 * scale, HT = (above + below) * scale; vector<unsigned char> img(WD * HT * 4), shd(half * 2 * (above + below));
  static const F AX[8] = {.5f, .17f, .83f, .33f, .67f, .05f, .95f, .45f}, AY[8] = {.06f, .4f, .33f, .7f, .62f, .85f, .93f, .2f}; const int K = 8;
  auto shade = [&](V q) { F s = 0; for (int k = 0; k < 3; k++) { Hit h{1e9f, -1}; if (trace(q, norm(L + ball() * .05f), h, true)) s += 1 / 3.f; } return s; };
  for (int py = 0; py < HT; py++) for (int px = 0; px < WD; px++) { V sum{}; F cov = 0; for (int k = 0; k < K; k++) {
      V o = rt * ((px + AX[k]) / scale - half) + up * (above - (py + AY[k]) / scale) - fw * 500; Hit h{1e9f, -1}; trace(o, fw, h); F gt = -o.z / fw.z;
      if (h.p < 0 || gt < h.t - .4f) { if (shown) cov += .5f * shade(o + fw * gt + v(0, 0, .1f)); continue; }
      const Shape& s = S[h.p]; V q = o + fw * h.t, n = h.n, c = s.c; if (dot(n, fw) > 0) n = n * -1; F thin = 0, rough = 1; V B = n;
      if (s.t == LEAF) { c = c * mix(.82f, 1.12f, h.u) * (fabsf(h.w) < .1f ? 1.12f : 1); B = norm(n * .55f + s.n * .75f); thin = 1; } else if (s.t == LIMB) { c = bark(s, q, n, h.u, rough); B = norm(n + (v(noise(q * 1.3f), noise(q * 1.3f + v(5, 5, 5)), .5f) - v(.5f, .5f, .5f)) * .9f); } else if (s.bark == CUT) c = h.u > .86f ? rgb(0x4d3826) : c * (sinf(h.u * 26) > .3f ? .78f : 1) * mix(.85f, 1.1f, noise(q * 1.4f));
      F sh = 0; for (int i = 0; i < 2; i++) { Hit g{1e9f, -1}; if (!trace(q + n * .05f, norm(L + ball() * .04f), g, true)) sh += .5f; }
      F ao = 0; V x = norm(cross(B, fabsf(B.z) > .9f ? v(1, 0, 0) : v(0, 0, 1))), y = cross(B, x); for (int i = 0; i < 4; i++) { F u = rnd(), w = 6.2832f * (rnd() + i) / 4, r = sqrtf(u); V d = x * (r * cosf(w)) + y * (r * sinf(w)) + B * sqrtf(1 - u); Hit g{26, -1}; ao += trace(q + B * .3f, d, g) ? .25f * .5f * smooth(0, 26, g.t) : d.z > -.1f ? .25f : .1f; }
      F di = max(dot(B, L), 0.f), through = thin * max(-dot(n, L), 0.f) * .5f; V light = v(1.62f, 1.42f, 1.10f) * ((di * (thin ? .95f : 1) + through) * sh * rough) + v(.32f, .37f, .47f) * ((.66f + .34f * B.z) * ao * 1.15f) + v(.05f, .055f, .03f) * (thin ? 1.3f : 1);
      if (thin) light = light + v(.16f, .2f, .05f) * (di * ao * .7f); V col = c * light; if (s.t == DISC && s.bark != CUT) col = col + v(1, .95f, .9f) * (powf(max(dot(n, norm(L - fw)), 0.f), 30) * .6f * sh); sum = sum + col; cov += 1; }
    unsigned char* o = &img[(py * WD + px) * 4]; if (cov <= 0) continue; V c = sum * (1 / cov); { F y = dot(c, v(.25f, .65f, .1f)); c = mix(v(y, y, y), c, .74f) * v(1.02f, 1, .96f); } auto enc = [](F x) { x *= .74f; x = x * (2.51f * x + .03f) / (x * (2.43f * x + .59f) + .14f); return (unsigned char)(255 * powf(clampf(x, 0, 1), 1 / 2.2f) + .5f); }; o[0] = enc(c.x); o[1] = enc(c.y); o[2] = enc(c.z); o[3] = 255 * min(1.f, cov / K) + .5f; }
  for (int y = 0; y < above + below && !shown; y++) for (int x = 0; x < half * 2; x++) { F s = 0; for (int k = 0; k < 3; k++) { V o = rt * (x + rnd() - half) + up * (above - y - rnd()) - fw * 500; s += shade(o + fw * (-o.z / fw.z) + v(0, 0, .1f)); } shd[y * half * 2 + x] = 255 * s / 3; }
  FILE* f = fopen(argv[3], "wb"); int hd[5] = {WD, HT, half, above, above + below}; fwrite(hd, 4, 5, f); fwrite(img.data(), 1, img.size(), f); fwrite(shd.data(), 1, shd.size(), f); fclose(f);
}
