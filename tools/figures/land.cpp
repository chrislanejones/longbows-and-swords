// Builds and renders the land: patches of ground that repeat without a seam, rocks, gold, stone, cliffs, bushes, small plants
// and the birds overhead. Real blades of grass, real pebbles and real cobbles, traced like the trees.
// Usage: land <ground0..7 | bush | gold | stone | rock | crag | tuft | flower | fern | reed | bird0..3> <individual> <out.raw> [scale] [turn in degrees]
// Ground: 0 grass, 1 dry grass, 2 meadow, 3 dirt road, 4 cobbles, 5 river bank, 6 water, 7 bare rock.
// A bird's individual is its facing (0..7) * 8 + the beat of its wings (0..7).
#include "plants.h"

enum { ROCK, GOLDROCK, SOIL, COBBLE, SAND, WATER, SCREE, PEBBLE, PLUME, NUGGET, PALE };
static const V RT = {.7071068f, -.7071068f, 0}, NEAR = {.7071068f, .7071068f, 0};
static const int P = 512; // a patch of ground is this many pixels each way on screen, so twice as deep as it is wide
static F fbm(V p, int n = 4) { F s = 0, a = .5f; for (int i = 0; i < n; i++) s += a * noise(p), p = p * 2.03f + v(7, 3, 5), a *= .5f; return s / (1 - a * 2); }
static F ridge(V p) { return 1 - fabsf(noise(p) * 2 - 1); }

// ---- rock: a ball cut by random planes, then weathered ----
static void stone(V at, V r, int cuts, int fine, int mat, V col, F rough = .05f, F beds = 0, F low = .62f, int joints = 0) {
  static vector<V> P0; static vector<int> F0[6]; if (P0.empty()) { // an icosahedron, split finer and finer
    F t = 1.618034f; V q[12] = {v(-1, t, 0), v(1, t, 0), v(-1, -t, 0), v(1, -t, 0), v(0, -1, t), v(0, 1, t), v(0, -1, -t), v(0, 1, -t), v(t, 0, -1), v(t, 0, 1), v(-t, 0, -1), v(-t, 0, 1)}; for (V a : q) P0.push_back(norm(a));
    F0[0] = {0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1};
    for (int l = 1; l < 6; l++) { vector<vector<pair<int, int>>> seen(P0.size()); auto mid = [&](int a, int b) { if (a > b) swap(a, b); for (auto& e : seen[a]) if (e.first == b) return e.second; P0.push_back(norm(P0[a] + P0[b])); seen[a].push_back({b, int(P0.size()) - 1}); return int(P0.size()) - 1; };
      auto& f = F0[l - 1]; for (size_t i = 0; i < f.size(); i += 3) { int a = f[i], b = f[i + 1], c = f[i + 2], x = mid(a, b), y = mid(b, c), z = mid(c, a); for (int k : {a, x, z, b, y, x, c, z, y, x, y, z}) F0[l].push_back(k); } } }
  vector<V> pn(cuts); vector<F> pd(cuts); for (int k = 0; k < cuts; k++) pn[k] = norm(ball()), pd[k] = rnd(low, .95f); pn[0] = norm(v(rnd(-.2f, .2f), rnd(-.2f, .2f), 1)), pd[0] = rnd(.7f, .85f); for (int k = 1; k <= joints; k++) { F a = k * 6.283f / joints + rnd(-.35f, .35f); pn[k] = norm(v(cosf(a), sinf(a), rnd(-.1f, .16f))); pd[k] = rnd(.52f, .74f); }
  int m = MESH.size(); MESH.push_back({}); int n = 0; for (int i : F0[fine]) n = max(n, i + 1); V o = ball() * 50; F spin = rnd(0, 6.28f), cs = cosf(spin), sn = sinf(spin);
  for (int i = 0; i < n; i++) { V d = P0[i]; F k = 1; for (int j = 0; j < cuts; j++) { F a = dot(d, pn[j]); if (a > .01f) k = min(k, pd[j] / a); }
    V p = d * k * r; F big = max(r.x, max(r.y, r.z)); if (beds > 0) { F z = p.z * .13f + noise(p * .06f + o) * 2.2f, s = z - floorf(z); k *= 1 - beds * (smooth(.82f, .95f, s) * (1 - smooth(.95f, 1, s)) + .6f * h3(int(floorf(z)), m, 7)); }
    k += rough * (fbm(p * (5 / big) + o) - .5f) * 2 + rough * .5f * (fbm(p * (17 / big) + o, 3) - .5f); p = d * k * r; MESH[m].p.push_back(v(p.x * cs - p.y * sn, p.x * sn + p.y * cs, p.z) + at); }
  round(m, F0[fine]); for (size_t i = 0; i < F0[fine].size(); i += 3) { tri(m, F0[fine][i], F0[fine][i + 1], F0[fine][i + 2], col); S.back().n.y = mat; }
}

// ---- ground ----
static F lat(int x, int y, int k, int n, int m) { return h3(((x % n) + n) % n, ((y % m) + m) % m, k * 97 + 13); }
static F pn(F u, F w, int n, int k) { // noise that repeats after one patch, n lumps across it
  F x = u * n, y = w * n * 2; int i = floorf(x), j = floorf(y); F a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); auto h = [&](int p, int q) { return lat(i + p, j + q, k, n, n * 2); };
  return mix(mix(h(0, 0), h(1, 0), a), mix(h(0, 1), h(1, 1), a), b);
}
static F pf(F u, F w, int n, int k, int oct = 4) { F s = 0, a = .5f; for (int i = 0; i < oct; i++) s += a * pn(u, w, n, k + i), n *= 2, a *= .5f; return s / (1 - a * 2); }
struct Cell { F near, edge, id; }; // the nearest stone, how far in from its edge, and which it is
static Cell cells(F u, F w, int n, int k, F loose) {
  F x = u * n, y = w * n * 2; int i = floorf(x), j = floorf(y); F a = 9, b = 9, id = 0; V pa{}, pb{}; for (int q = j - 1; q < j + 2; q++) for (int p = i - 2; p < i + 3; p++) { F ox = (q & 1) * .5f + .25f, cx = p + ox + (lat(p, q, k, n, n * 2) - .5f) * loose, cy = q + .5f + (lat(p, q, k + 1, n, n * 2) - .5f) * loose; F d = hypotf(cx - x, cy - y); if (d < a) b = a, pb = pa, a = d, pa = v(cx, cy, 0), id = lat(p, q, k + 2, n, n * 2); else if (d < b) b = d, pb = v(cx, cy, 0); }
  V m = (pa + pb) * .5f; return {a, dot(m - v(x, y, 0), norm(pb - pa)), id};
}
static int GROUND = 0;
static F rise(F u, F w) {
  switch (GROUND) {
    case 3: return pf(u, w, 14, 1) * 9 + pf(u, w, 44, 9, 4) * 5;
    case 4: { Cell c = cells(u, w, 62, 3, .72f); return smooth(0, .34f, c.edge) * (2.1f + c.id * 1.2f) - c.near * c.near * 1.4f + pf(u, w, 90, 5, 2) * .8f; }
    case 5: return pf(u, w, 12, 1) * 5 + pf(u, w, 90, 9, 2) * .9f;
    case 6: { F s = 0; for (int i = 0; i < 16; i++) { int a = int(h3(i, 1, 0) * 25) - 12, b = 7 + int(h3(i, 2, 0) * 40); F q = 6.2832f * (a * u + b * w + h3(i, 3, 0)) + (pn(u, w, 6, 40 + i) - .5f) * 5; s += (1 - fabsf(sinf(q * .5f + 0) * 1)) * 1.5f / sqrtf(F(b)); } return s; }
    case 7: { Cell c = cells(u, w, 11, 3, .9f); return smooth(0, .12f, c.edge) * (5 + c.id * 7) + pf(u, w, 30, 5) * 5; }
    default: return pf(u, w, 20, 1) * 4;
  }
}
static V where(F u, F w) { return RT * (u * P) + NEAR * (w * P * 2); }
static void soil(F step, int mat, V col) {
  int nx = P / step, ny = P * 2 / step, e = 44 / step; MESH.push_back({}); int m = MESH.size() - 1, wd = nx + 2 * e + 1, hg = ny + 4 * e + 1; vector<int> f; f.reserve(wd * hg * 6);
  for (int j = 0; j < hg; j++) for (int i = 0; i < wd; i++) { F u = F(i - e) / nx, w = F(j - 2 * e) / ny; MESH[m].p.push_back(where(u, w) + v(0, 0, rise(u, w))); }
  for (int j = 0; j < hg - 1; j++) for (int i = 0; i < wd - 1; i++) { int a = j * wd + i; for (int k : {a, a + wd, a + 1, a + 1, a + wd, a + wd + 1}) f.push_back(k); }
  round(m, f); if (MESH[m].n[wd * 9 + 9].z < 0) for (V& n : MESH[m].n) n = n * -1; S.reserve(f.size() / 3 + 900000); for (size_t i = 0; i < f.size(); i += 3) { tri(m, f[i], f[i + 1], f[i + 2], col); S.back().n.y = mat; }
}
// Puts whatever make() builds down at u, w and again across any edge of the patch it could reach over.
template <class M> static void sow(F u, F w, F reach, M make) {
  size_t a = S.size(), ma = MESH.size(); V p = where(u, w) + v(0, 0, rise(u, w)); make(p); size_t b = S.size(), mb = MESH.size(); F r = reach / P;
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { if (!i && !j) continue; if (i > 0 && u > r || i < 0 && u < 1 - r || j > 0 && w > r || j < 0 && w < 1 - r) continue; V o = where(i, j); int dm = MESH.size() - ma;
    for (size_t m = ma; m < mb; m++) { Mesh g = MESH[m]; for (V& q : g.p) q = q + o; MESH.push_back(g); } for (size_t k = a; k < b; k++) { Shape s = S[k]; s.a = s.a + o; if (s.t == LIMB) s.b = s.b + o; if (s.t == TRI) s.bark += dm; S.push_back(s); } }
}
static void blades(V p, int n, F tall, F spread, F wide, V a, V b, F lean, F dry = .06f) {
  F tone = rnd(.72f, 1.15f), t0 = rnd(); V comb = norm(v(rnd(-1, 1), rnd(-1, 1), 0)); for (int i = 0; i < n; i++) { V o = v(rnd(-1, 1), rnd(-1, 1), 0), d = norm(v(o.x, o.y, 0) * lean + comb * (lean * .5f) + ball() * .22f + v(0, 0, 1)); F h = tall * rnd(.55f, 1.15f); V s = norm(cross(d, ball() + v(.01f, 0, 0)));
    V c = (rnd() < dry ? mix(b, rgb(0xc8b56e), .7f) : mix(a, b, clampf(t0 * .5f + rnd() * .6f, 0, 1))) * (tone * rnd(.85f, 1.15f)); leaf(p + o * spread - v(0, 0, .3f), d * h, s * wide, c, norm(d * .5f + v(0, 0, 1))); }
}
static void flower(V p, F tall, V c, F size) {
  V d = norm(ball() * .3f + v(0, 0, 1)), q = p + d * tall; limb(p, q, .22f, .16f, SMOOTH, rgb(0x5f7a34)); V x = norm(cross(d, v(1, .2f, 0))), y = cross(d, x); int n = 6; for (int i = 0; i < n; i++) { F a = i * 6.283f / n; V o = x * cosf(a) + y * sinf(a); leaf(q, (o + d * .35f) * size, norm(cross(o, d)) * (size * .42f), c * rnd(.9f, 1.1f), v(0, 0, 1)); }
  Shape s{}; s.t = LIMB; s.bark = SMOOTH; s.a = q; s.b = q + d * (size * .3f); s.r0 = s.r1 = size * .26f; s.c = rgb(0xd9a92c); S.push_back(s);
}
static const V PETAL[5] = {rgb(0xf6f1df), rgb(0xe9c53e), rgb(0xc9474a), rgb(0xf6f1df), rgb(0x7d74c4)};
static V pebbleCol() { static const int C[6] = {0x9a9282, 0xb3a68c, 0x7d7669, 0xc2b69c, 0x8c7a62, 0xa8a59b}; return rgb(C[int(rnd() * 5.99f)]) * rnd(.8f, 1.1f); }
static void pebbles(int n, F a, F b, F few = 0) { for (int i = 0; i < n; i++) { F u = rnd(), w = rnd(); if (pf(u, w, 8, 30) < few) continue; F r = mix(a, b, powf(rnd(), 4)); sow(u, w, 12, [&](V p) { stone(p + v(0, 0, r * .1f), v(r * rnd(.8f, 1.3f), r * rnd(.8f, 1.2f), r * rnd(.5f, .75f)), 6, r > 3 ? 3 : r > 1.4f ? 2 : 1, PEBBLE, pebbleCol(), .05f); }); } }
static void ground(int k) {
  GROUND = k; const V earth = rgb(0x5c4a30);
  auto turf = [&](int n, F tall, V a, V b, F few, F dry, F lean) { for (int i = 0; i < n; i++) { F u = rnd(), w = rnd(), q = pf(u, w, 16, 50); if (q < few + rnd() * .12f) continue; F h = tall * mix(.55f, 1.35f, smooth(.3f, .72f, q)); sow(u, w, 14, [&](V p) { blades(p, 7, h, 2.6f, .42f, a, b, .55f * lean, dry); }); } };
  switch (k) {
    case 0: soil(3, SOIL, earth); turf(56000, 5.2f, rgb(0x4f6529), rgb(0x8f9a4c), .06f, .05f, 1); for (int i = 0; i < 240; i++) sow(rnd(), rnd(), 20, [&](V p) { blades(p, 22, 8, 3, .5f, rgb(0x46642a), rgb(0x7d9640), .5f, .12f); }); pebbles(130, .8f, 3); break;
    case 1: soil(3, SOIL, rgb(0x7d6642)); turf(44000, 4.8f, rgb(0x868042), rgb(0xbcad68), .2f, .3f, 1.2f); for (int i = 0; i < 320; i++) sow(rnd(), rnd(), 20, [&](V p) { blades(p, 20, 9, 3, .45f, rgb(0x7f8242), rgb(0xcfc07e), .6f, .3f); }); pebbles(700, .7f, 3); break;
    case 2: soil(3, SOIL, rgb(0x574a2c)); turf(60000, 6.4f, rgb(0x3c5a28), rgb(0x768d44), .05f, .02f, .8f); for (int i = 0; i < 5200; i++) { F u = rnd(), w = rnd(); sow(u, w, 14, [&](V p) { for (int j = 0; j < 3; j++) { F a = j * 2.094f + rnd(), r = 1.5f; V o = v(cosf(a), sinf(a), .3f); leaf(p + v(0, 0, 4.4f), o * r * 1.5f, norm(cross(o, v(0, 0, 1))) * r * .7f, mix(rgb(0x4d7036), rgb(0x809c52), rnd()), v(0, 0, 1)); } }); }
      for (int i = 0; i < 90; i++) { F u = rnd(), w = rnd(); V c = PETAL[int(rnd() * 4.99f)]; int n = 3 + rnd() * 7; for (int j = 0; j < n; j++) sow(fmodf(u + rnd(-.016f, .016f) + 1, 1), fmodf(w + rnd(-.012f, .012f) + 1, 1), 14, [&](V p) { flower(p, rnd(6, 8.5f), c, rnd(1.1f, 1.7f)); }); } break;
    case 3: soil(2, SOIL, rgb(0x927553)); pebbles(5200, .5f, 3.4f, .3f); for (int i = 0; i < 500; i++) { F u = rnd(), w = rnd(); if (pf(u, w, 9, 70) < .56f) continue; sow(u, w, 14, [&](V p) { blades(p, 8, 4, 2, .4f, rgb(0x6f7a3a), rgb(0xb3ab62), .8f, .3f); }); } break;
    case 4: soil(1.3f, COBBLE, rgb(0x8d8576)); for (int i = 0; i < 30000; i++) { F u = rnd(), w = rnd(); if (cells(u, w, 62, 3, .72f).edge > .07f || pf(u, w, 7, 70) < .5f) continue; sow(u, w, 14, [&](V p) { blades(p, 4, 2.6f, 1, .36f, rgb(0x5f7431), rgb(0x99a556), .8f, .1f); }); } break;
    case 5: soil(2.4f, SAND, rgb(0xb09a72)); pebbles(17000, .6f, 5.5f, .34f); for (int i = 0; i < 700; i++) { F u = rnd(), w = rnd(); if (pf(u, w, 9, 70) < .55f) continue; sow(u, w, 20, [&](V p) { blades(p, 12, 8, 2.4f, .5f, rgb(0x5d7434), rgb(0x9ba557), .5f, .15f); }); } break;
    case 6: soil(2, WATER, rgb(0x2f5a5c)); break;
    case 7: soil(1.8f, SCREE, rgb(0x8c8475)); pebbles(3600, .7f, 7, .25f); for (int i = 0; i < 1500; i++) { F u = rnd(), w = rnd(); if (pf(u, w, 9, 70) < .54f) continue; sow(u, w, 14, [&](V p) { blades(p, 9, 4.6f, 2, .42f, rgb(0x5d7030), rgb(0xa3a35a), .7f, .2f); }); } break;
  }
}

// ---- what things are made of ----
static Skin clad(const Shape& s, V q, V& n) {
  const int mat = s.n.y; V c = s.c; F u = dot(q, RT) / P, w = dot(q, NEAR) / P / 2; auto dent = [&](F scale, F deep) { n = norm(n + (v(noise(q * scale), noise(q * scale + v(5, 5, 5)), noise(q * scale + v(9, 1, 7))) - v(.5f, .5f, .5f)) * deep); };
  switch (mat) {
    case ROCK: case GOLDROCK: { F a = fbm(q * .16f), b = fbm(q * .7f + v(3, 9, 1)), bed = noise(v(q.x * .03f, q.y * .03f, q.z * .55f)); c = c * mix(.62f, 1.18f, a * .5f + b * .5f) * mix(.84f, 1.08f, bed); c = mix(c, c * v(1.12f, .96f, .76f), smooth(.45f, .7f, fbm(q * .09f + v(1, 2, 3))));
      F crack = smooth(.93f, .99f, ridge(q * .13f + v(4, 4, 4)) * mix(.95f, 1.02f, b)); c = c * (1 - .2f * crack); F lichen = smooth(.62f, .7f, fbm(q * .5f + v(20, 0, 0))); c = mix(c, rgb(0xb9b98c), lichen * .35f); F moss = smooth(.35f, .8f, n.z) * smooth(.5f, .62f, fbm(q * .22f + v(0, 30, 0))); if (mat == ROCK) c = mix(c, rgb(0x66733a) * mix(.7f, 1.2f, b), moss * .8f); dent(1.3f, .55f);
      if (mat == GOLDROCK) { c = c * .6f; F vein = max(smooth(.76f, .84f, ridge(q * v(.13f, .13f, .2f) + v(2, 8, 5)) * mix(.9f, 1.08f, noise(q * 1.1f))), smooth(.66f, .7f, fbm(q * .42f + v(8, 1, 3)))); if (vein > .3f) { V o = n; n = norm(n + (v(noise(q * 2.2f), noise(q * 2.2f + v(5, 5, 5)), noise(q * 2.2f + v(9, 1, 7))) - v(.5f, .5f, .5f)) * 1.3f); (void)o; return {mix(rgb(0xa86a08), rgb(0xf2ae1e), noise(q * 1.6f)) * 1.15f, 1, 1.1f}; } }
      return {c, 1, .05f}; }
    case PALE: { F a = fbm(q * .2f), b = fbm(q * .9f + v(3, 9, 1)), bed = noise(v(q.x * .03f, q.y * .03f, q.z * .7f)); c = c * mix(.78f, 1.12f, a * .4f + b * .6f) * mix(.88f, 1.05f, bed); c = c * (1 - .3f * smooth(.93f, .99f, ridge(q * .15f + v(4, 4, 4)) * mix(.95f, 1.02f, b))); dent(1.4f, .35f); return {c, 1, .06f}; }
    case PEBBLE: dent(1.6f, .3f); return {c * mix(.72f, 1.15f, fbm(q * .9f)), 1, .08f};
    case SOIL: { F a = pf(u, w, 24, 80), b = pf(u, w, 150, 85, 2); dent(1.1f, .5f); return {c * mix(.66f, 1.2f, a * .55f + b * .45f), 1, 0}; }
    case SAND: { F a = pf(u, w, 18, 80), b = pf(u, w, 220, 85, 2); dent(1.4f, .35f); return {mix(c * v(.82f, .8f, .74f), c * 1.12f, a * .6f + b * .4f), 1, 0}; }
    case COBBLE: { Cell k = cells(u, w, 62, 3, .72f); static const int C[5] = {0x8f8573, 0x7b7263, 0x9d917b, 0x85765f, 0x6f685e}; V st = rgb(C[int(k.id * 4.99f)]) * mix(.78f, 1.12f, pf(u, w, 130, 85, 3)); F in = smooth(.02f, .12f, k.edge); dent(1.5f, .3f); return {mix(rgb(0x5d4c35) * mix(.7f, 1.1f, pf(u, w, 160, 60, 2)), st, in), 1, .1f * in}; }
    case SCREE: { Cell k = cells(u, w, 11, 3, .9f); F a = pf(u, w, 26, 80), b = pf(u, w, 120, 85, 3); dent(1.1f, .6f); return {mix(rgb(0x574a34), c * mix(.62f, 1.2f, a * .5f + b * .5f) * mix(.85f, 1.1f, k.id), smooth(0, .07f, k.edge)), 1, .04f}; }
    case WATER: { V fw = v(-.6123724f, -.6123724f, -.5f), r = fw - n * (2 * dot(fw, n)); F fr = .05f + .95f * powf(1 - clampf(-dot(fw, n), 0, 1), 5) * 1.0f, sky = smooth(0, 1, r.z); V deep = mix(rgb(0x1d4446), rgb(0x32625f), smooth(1, 5, q.z)); return {deep + mix(rgb(0xd9dccb), rgb(0x86aec2), sky) * (fr * 1.4f + .05f), .8f, .9f}; }
    case NUGGET: dent(1.6f, .5f); return {c * mix(.85f, 1.3f, noise(q * 1.5f)), 1, 1.7f};
    case PLUME: return {c * mix(.8f, 1.1f, noise(q * 1.5f)), 1, .1f};
  }
  return {c, 1, 0};
}

// ---- things that stand on the ground ----
static V grey() { static const int C[4] = {0x9c9484, 0x8f887c, 0xa59b86, 0x98907f}; return rgb(C[int(rnd() * 3.99f)]); }
static void skirt(F r, F squash, int n, F tall) { for (int i = 0; i < n; i++) { F a = rnd(0, 6.283f), q = r * rnd(.92f, 1.12f); blades(v(cosf(a) * q, sinf(a) * q * squash, 0), 8, tall, 1.8f, .42f, rgb(0x4f6a28), rgb(0x93a34d), .6f, .12f); } }
static void rocks(int mat, F size, int n) {
  F a0 = rnd(0, 6.28f); stone(v(0, 0, size * .3f), v(size * 1.02f, size * .9f, size * .95f), 15, 5, mat, grey(), .045f); for (int i = 0; i < n; i++) { F a = a0 + i * 6.283f / n + rnd(-.3f, .3f), r = size * rnd(.34f, .66f), d = size * rnd(.8f, 1.12f); stone(v(cosf(a) * d, sinf(a) * d, r * .3f), v(r * rnd(.9f, 1.3f), r, r * rnd(.75f, 1.1f)), 11, 4, mat, grey(), .05f); }
  for (int i = 0; i < 16; i++) { F a = rnd(0, 6.283f), d = size * rnd(1.2f, 1.75f), r = rnd(.8f, 2.4f); stone(v(cosf(a) * d, sinf(a) * d, r * .2f), v(r, r, r * .7f), 7, 2, mat, grey(), .05f); } if (mat == GOLDROCK) for (int i = 0; i < 26; i++) { F a = rnd(0, 6.283f), d = size * rnd(1.15f, 1.7f), r = rnd(.7f, 1.7f); stone(v(cosf(a) * d, sinf(a) * d, r * .4f), v(r, r, r * .8f), 7, 2, NUGGET, rgb(0xd9950f), .08f); } skirt(size * 1.35f, 1, mat == GOLDROCK ? 12 : 26, 5);
}
static void quarry(F size, int n) { // pale rock that splits into blocks, with squared pieces lying ready round it
  auto pale = [] { static const int C[4] = {0xb4b1a8, 0xaaa9a4, 0xbcb7aa, 0xa3a5a6}; return rgb(C[int(rnd() * 3.99f)]); }; F a0 = rnd(0, 6.28f); stone(v(0, 0, size * .34f), v(size, size * .85f, size * 1.05f), 9, 5, PALE, pale(), .02f, .05f, .8f, 5);
  for (int i = 0; i < n; i++) { F a = a0 + i * 6.283f / n + rnd(-.25f, .25f), r = size * rnd(.36f, .6f), d = size * rnd(.82f, 1.1f); stone(v(cosf(a) * d, sinf(a) * d, r * .32f), v(r * rnd(1, 1.3f), r, r * rnd(.8f, 1.05f)), 7, 4, PALE, pale(), .02f, .04f, .82f, 4); }
  for (int i = 0; i < 12; i++) { F a = rnd(0, 6.283f), d = size * rnd(1.2f, 1.7f), r = rnd(1, 2.6f); stone(v(cosf(a) * d, sinf(a) * d, r * .3f), v(r * 1.2f, r, r * .8f), 6, 2, PALE, pale(), .03f, 0, .8f, 4); } skirt(size * 1.35f, 1, 12, 5);
}
static void crag(int one) { // a broken face of layered rock, wide across the screen, with turf on its shoulders
  static const F H[6] = {26, 34, 42, 30, 38, 46}; F h = H[one % 6]; int n = 5; for (int i = 0; i < n; i++) { F k = (i - (n - 1) / 2.f) / (n - 1), x = k * 50 + rnd(-3, 3), z = h * rnd(.8f, 1.02f) * (1 - .5f * k * k); V p = RT * x + NEAR * (rnd(-7, 5)); stone(p + v(0, 0, z * .38f), v(rnd(17, 23), rnd(15, 20), z * .86f), 13, 5, ROCK, grey() * 1.05f, .055f, .05f, .72f, 5 + i % 2); }
  for (int i = 0; i < 7; i++) { F x = rnd(-31, 31), r = rnd(3, 7.5f); stone(RT * x + NEAR * rnd(9, 20) + v(0, 0, r * .3f), v(r * 1.2f, r, r * .9f), 10, 4, ROCK, grey(), .05f); } for (int i = 0; i < 26; i++) { F r = rnd(.8f, 2.2f); stone(RT * rnd(-36, 36) + NEAR * rnd(10, 27) + v(0, 0, r * .2f), v(r, r, r * .7f), 7, 2, ROCK, grey(), .05f); }
  for (int i = 0; i < 60; i++) { V p = RT * rnd(-30, 30) + NEAR * rnd(-12, 24); F z = 0; for (auto& g : MESH) for (size_t j = 0; j < g.p.size(); j += 3) if (fabsf(g.p[j].x - p.x) < 1.2f && fabsf(g.p[j].y - p.y) < 1.2f && g.n[j].z > .72f) z = max(z, g.p[j].z); blades(v(p.x, p.y, z), 10, 5, 2, .42f, rgb(0x55702c), rgb(0x9aa650), .7f, .14f); }
}
static void bush(int one) { // a low thicket hung with ripe red berries
  static const F W[3] = {17, 15, 18}, G[3] = {1, .92f, 1.06f}; F g = G[one % 3]; int n = 7; for (int s = 0; s < n; s++) { F a = s * 6.283f / n + rnd(-.3f, .3f), w = s ? W[one % 3] : 0; V o = v(cosf(a) * 3, sinf(a) * 3, 0); vector<Lobe> l{{v(cosf(a) * w, sinf(a) * w, s ? rnd(10, 14) : 17) * g, v(8.5f, 8.5f, 7.5f) * g}}; grow(l, o, 3, .4f, 80, 2, 3); limbs(.24f, 2.2f, 0, SMOOTH, rgb(0x5d4a38));
    leaves({15, 3.2f, 2.5f, .46f, rgb(0x33561f), rgb(0x7c9a41), .1f}, v(0, 0, 4)); fruit(2, .95f, rgb(0xa3121c), rgb(0xe0362c), .5f, 3); } skirt(22 * g, 1, 22, 5.5f);
}
static void fern(int) { int n = 11; F a0 = rnd(0, 6); for (int i = 0; i < n; i++) { F a = a0 + i * 6.283f / n + rnd(-.2f, .2f), l = rnd(12, 17); V o = v(cosf(a), sinf(a), 0), p = o * .8f, d = norm(o * .55f + v(0, 0, 1)), side = norm(cross(o, v(0, 0, 1))); V c = mix(rgb(0x4a7030), rgb(0x86a04a), rnd()); for (int k = 0; k < 16; k++) { d = norm(d + v(0, 0, -.13f) + o * .02f); V q = p + d * (l / 16); limb(p, q, .24f, .2f, SMOOTH, c * .8f); F u = k / 15.f, r = 4.6f * sinf(.35f + u * 2.6f); for (int s = -1; s < 2; s += 2) leaf(q, norm(side * F(s) + d * .4f) * r, norm(d) * .6f, c * rnd(.85f, 1.15f), v(0, 0, 1)); p = q; } } }
static void reed(int) { for (int i = 0; i < 46; i++) { V o = v(rnd(-9, 9), rnd(-9, 9), 0), d = norm(ball() * .24f + v(0, 0, 1)); leaf(o, d * rnd(15, 27), norm(cross(d, ball())) * .75f, mix(rgb(0x5a7434), rgb(0xa3a85c), rnd()), norm(d + v(0, 0, 1))); } for (int i = 0; i < 6; i++) { V o = v(rnd(-7, 7), rnd(-7, 7), 0), d = norm(ball() * .12f + v(0, 0, 1)); F h = rnd(21, 28); limb(o, o + d * h, .32f, .26f, SMOOTH, rgb(0x7c8446)); limb(o + d * (h - 6), o + d * (h - 1.6f), .95f, .95f, SMOOTH, rgb(0x5a3820)); } }

// ---- birds ----
struct Bird { F span, body; V back, wing, tip, belly, beak; F beat, chord, neck; };
static const Bird FLOCK[4] = {
  {17, 1, rgb(0x2b2b33), rgb(0x24242c), rgb(0x17171d), rgb(0x2f2f38), rgb(0x55534f), 1, 5.6f, 0},          // rook
  {15, .85f, rgb(0xe9e6de), rgb(0xf3f0e8), rgb(0xbfc0c4), rgb(0xf7f4ee), rgb(0xd79a72), 1.1f, 5, 0},       // white dove
  {23, 1.25f, rgb(0x66543f), rgb(0x725f47), rgb(0x3a3026), rgb(0xc9ab80), rgb(0xd0b04a), .22f, 7.4f, 0},   // buzzard, mostly gliding
  {21, 1.45f, rgb(0x8d7d69), rgb(0x9b8c78), rgb(0x4a4139), rgb(0xd8cdb9), rgb(0xe08a3c), .95f, 6, 1}};     // goose
static void bird(int kind, int f, F face) {
  const Bird& b = FLOCK[kind]; const F k = b.body, ph = f * 6.2832f / 8; const V up = v(0, 0, 14 + 1.1f * b.beat * -sinf(ph)); size_t from = S.size();
  auto ballAt = [&](V a, V e, F r0, F r1, V c) { limb(a, e, r0, r1, SMOOTH, c); }; auto quill = [&](V a, V d, F l, F w, V flat, V c) { leaf(a, d * l, norm(cross(flat, d)) * w, c, flat); };
  ballAt(v(-6 * k, 0, .2f), v(0, 0, 0), .9f * k, 2.2f * k, b.back); ballAt(v(0, 0, 0), v(3.6f * k, 0, .3f), 2.2f * k, 1.7f * k, b.back); ballAt(v(-1.5f * k, 0, -.7f * k), v(3 * k, 0, -.5f * k), 1.7f * k, 1.4f * k, b.belly);
  V head = b.neck ? v(11.5f * k * .8f, 0, 1.2f) : v(5.4f * k, 0, .9f * k); ballAt(v(3 * k, 0, .4f), head, 1.4f * k, b.neck ? .75f * k : 1.35f * k, b.neck ? b.tip : b.back); ballAt(head, head + v(.3f, 0, 0), 1.3f * k * (b.neck ? .8f : 1), 1.2f * k * (b.neck ? .8f : 1), b.neck ? b.tip : b.back); ballAt(head + v(1 * k, 0, -.1f), head + v(2.9f * k, 0, -.5f), .55f * k, .12f, b.beak);
  for (int i = -4; i < 5; i++) { V d = norm(v(-1, i * .1f, .02f)); quill(v(-5 * k, i * .2f, .3f), d, 6.4f * k, .85f * k, v(0, 0, 1), mix(b.tip, b.wing, .4f)); }
  for (int s = -1; s < 2; s += 2) { F lift = kind == 2 ? .16f : .1f, a1 = lift + .62f * b.beat * sinf(ph), a2 = a1 * .55f + .75f * b.beat * sinf(ph - 1.15f) - (kind == 2 ? -.08f : .12f); F half = b.span * .42f, out = b.span * .5f; // the hand trails the arm
    V root = v(1.8f * k, s * 1.2f * k, .8f * k), arm = v(.22f, s * cosf(a1), sinf(a1)), wrist = root + arm * half, hand = norm(v(-.22f, s * cosf(a2), sinf(a2))), n1 = norm(v(0, -s * sinf(a1), cosf(a1))), n2 = norm(v(0, -s * sinf(a2), cosf(a2)));
    limb(root, wrist, .95f * k, .65f * k, SMOOTH, b.wing); limb(wrist, wrist + hand * (out * .55f), .6f * k, .25f, SMOOTH, b.wing);
    for (int row = 0; row < 2; row++) for (int i = 0; i < 13; i++) { F t = i / 12.f; V p = root + (wrist - root) * t; quill(p + n1 * (row * .35f), norm(v(-1, s * .08f * t, 0) + n1 * -.04f), b.chord * (row ? .55f : 1) * mix(.9f, 1.05f, t), .8f * k, n1, mix(b.wing, b.tip, row ? .05f : .35f) * (i % 2 ? .92f : 1.04f)); }
    for (int row = 0; row < 2; row++) for (int i = 0; i < 11; i++) { F t = i / 10.f, a = mix(1.5f, .12f, powf(t, .8f)); V p = wrist + hand * (out * .5f * t); V d = norm(hand * cosf(a) + v(-1, 0, 0) * sinf(a)); quill(p + n2 * (row * .35f), d, mix(b.chord, out * .62f, t) * (row ? .5f : 1), (kind == 2 ? .62f : .75f) * k, n2, mix(b.wing, b.tip, row ? .15f : .45f + .5f * t) * (i % 2 ? .92f : 1.04f)); } }
  F c = cosf(face), sn = sinf(face); auto turn = [&](V a) { return v(a.x * c - a.y * sn, a.x * sn + a.y * c, a.z); }; for (size_t i = from; i < S.size(); i++) { Shape& s = S[i]; s.a = turn(s.a) + up; s.b = s.t == LIMB ? turn(s.b) + up : turn(s.b); s.s = turn(s.s); s.n = turn(s.n); }
}

// Pictures a patch of ground, and beneath the picture how high each spot stands, for laying one ground over another.
static void patch(const char* file, F scale) {
  for (size_t i = 0; i < S.size(); i++) idx.push_back(i), bb.push_back(boxOf(S[i])); build(0, S.size());
  const V fw = v(-.6123724f, -.6123724f, -.5f), up = v(-.3535534f, -.3535534f, .8660254f), L = norm(v(.10f, .74f, .80f)); const int W = P * scale, K = 8; vector<unsigned char> img(W * W * 4);
  static const F AX[8] = {.5f, .17f, .83f, .33f, .67f, .05f, .95f, .45f}, AY[8] = {.06f, .4f, .33f, .7f, .62f, .85f, .93f, .2f};
  for (int py = 0; py < W; py++) for (int px = 0; px < W; px++) { V sum{}; F tall = 0; for (int k = 0; k < K; k++) {
      V o = RT * ((px + AX[k]) / scale) - up * ((py + AY[k]) / scale) - fw * 2500; Hit h{1e9f, -1}; if (!trace(o, fw, h)) { sum = sum + v(.05f, .05f, .03f); continue; }
      const Shape& s = S[h.p]; V q = o + fw * h.t, n = h.n, c = s.c; if (dot(n, fw) > 0) n = n * -1; F thin = 0, shine = 0; V B = n; tall += q.z;
      if (s.t == LEAF) { c = c * mix(.8f, 1.12f, h.u); B = norm(n * .45f + s.n * .85f); thin = 1; } else if (s.t == TRI) { Skin z = clad(s, q, B); c = z.c; shine = z.shine; }
      F sh = 0; for (int i = 0; i < 2; i++) { Hit g{1e9f, -1}; if (!trace(q + n * .05f, norm(L + ball() * .04f), g, true)) sh += .5f; }
      F ao = 0; V x = norm(cross(B, fabsf(B.z) > .9f ? v(1, 0, 0) : v(0, 0, 1))), y = cross(B, x); for (int i = 0; i < 3; i++) { F u = rnd(), w = 6.2832f * (rnd() + i) / 3, r = sqrtf(u); V d = x * (r * cosf(w)) + y * (r * sinf(w)) + B * sqrtf(1 - u); Hit g{16, -1}; ao += trace(q + B * .2f, d, g) ? .33f * .5f * smooth(0, 16, g.t) : .33f; }
      F di = max(dot(B, L), 0.f), through = thin * max(-dot(n, L), 0.f) * .5f; V light = v(1.62f, 1.42f, 1.10f) * ((di + through) * sh) + v(.32f, .37f, .47f) * ((.66f + .34f * B.z) * ao * 1.15f) + v(.05f, .055f, .03f); if (thin) light = light + v(.16f, .2f, .05f) * (di * ao * .7f);
      V col = c * light; if (shine > 0) col = col + v(1, .9f, .7f) * (powf(max(dot(B, norm(L - fw)), 0.f), 40) * shine * sh); sum = sum + col; }
    V c = sum * (1.f / K); { F y = dot(c, v(.25f, .65f, .1f)); c = mix(v(y, y, y), c, .8f) * v(1.02f, 1, .96f); } auto enc = [](F x) { x *= .74f; x = x * (2.51f * x + .03f) / (x * (2.43f * x + .59f) + .14f); return (unsigned char)(255 * powf(clampf(x, 0, 1), 1 / 2.2f) + .5f); }; unsigned char* o = &img[(py * W + px) * 4]; o[0] = enc(c.x); o[1] = enc(c.y); o[2] = enc(c.z); o[3] = 255 * clampf(tall / K / 14, 0, 1); }
  FILE* f = fopen(file, "wb"); int hd[5] = {W, W, 0, 0, 0}; fwrite(hd, 4, 5, f); fwrite(img.data(), 1, img.size(), f); fclose(f);
}

int main(int argc, char** argv) {
  const string name = argv[1]; const int one = atoi(argv[2]); const F scale = argc > 4 ? atof(argv[4]) : 3, turn = argc > 5 ? atof(argv[5]) * 3.14159265f / 180 : 0; const int kind = name.back() - '0';
  seed = 4001 + one * 7717; for (char c : name) seed = seed * 31 + c; for (int i = 0; i < 9; i++) rnd(); skin = clad;
  if (name[0] == 'g' && name[1] == 'r') { ground(kind); patch(argv[3], scale); return 0; }
  if (name == "bush") bush(one); if (name == "gold") rocks(GOLDROCK, one % 2 ? 14 : 15.5f, 5 + one % 2); if (name == "stone") quarry(one % 2 ? 13.5f : 15, 5 + one % 2); if (name == "rock") rocks(ROCK, 9 + one * 1.7f, 3 + one % 3); if (name == "crag") crag(one);
  if (name == "tuft") for (int i = 0; i < 5; i++) blades(v(rnd(-6, 6), rnd(-6, 6), 0), 34, rnd(9, 14), 3, .5f, rgb(one % 2 ? 0x8f8a48 : 0x4c6a2a), rgb(one % 2 ? 0xd6c684 : 0x92a54c), .55f, .15f);
  if (name == "flower") { for (int i = 0; i < 9; i++) blades(v(rnd(-9, 9), rnd(-9, 9), 0), 12, 6, 2.4f, .42f, rgb(0x466a28), rgb(0x86a048), .6f); for (int i = 0; i < 13; i++) flower(v(rnd(-10, 10), rnd(-10, 10), 0), rnd(7, 11), PETAL[one % 5], rnd(1.5f, 2.1f)); }
  if (name == "fern") fern(one); if (name == "reed") reed(one); if (name.substr(0, 4) == "bird") bird(kind, one % 8, .7853982f - one / 8 * .7853982f);
  shoot(argv[3], scale, turn, argc > 5, 60, 72, 40);
}
