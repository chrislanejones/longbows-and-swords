// Renders the game's people: posed 3D bodies built from smooth-blended solids, lit and shadowed, one image per
// facing and frame. Usage: render <name> <out.raw> [scale] [only-anim]. See build.sh.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <algorithm>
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
static V norm(V a) { F l = len(a); return l > 1e-9f ? a * (1 / l) : v(0, 1, 0); }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V mix(V a, V b, F t) { return a + (b - a) * t; }
static F mix(F a, F b, F t) { return a + (b - a) * t; }
static F clampf(F x, F a, F b) { return x < a ? a : x > b ? b : x; }
static F smooth(F a, F b, F x) { F t = clampf((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static F smin(F a, F b, F k) { if (k <= 0) return min(a, b); F h = max(k - fabsf(a - b), 0.f) / k; return min(a, b) - h * h * k * .25f; }
struct M { V x, y, z; }; // columns
static V operator*(const M& m, V a) { return m.x * a.x + m.y * a.y + m.z * a.z; }
static V inv(const M& m, V a) { return {dot(m.x, a), dot(m.y, a), dot(m.z, a)}; }
static M operator*(const M& a, const M& b) { return {a * b.x, a * b.y, a * b.z}; }
static const M I = {{1, 0, 0}, {0, 1, 0}, {0, 0, 1}};
static M yaw(F a) { F c = cosf(a), s = sinf(a); return {{c, 0, -s}, {0, 1, 0}, {s, 0, c}}; }
static M pitch(F a) { F c = cosf(a), s = sinf(a); return {{1, 0, 0}, {0, c, s}, {0, -s, c}}; } // leans forward
static M roll(F a) { F c = cosf(a), s = sinf(a); return {{c, s, 0}, {-s, c, 0}, {0, 0, 1}}; }
static M along(V y, V hint) { y = norm(y); V z = norm(hint - y * dot(hint, y)); return {cross(y, z), y, z}; }
static V rgb(int h) { return {powf((h >> 16 & 255) / 255.f, 2.2f), powf((h >> 8 & 255) / 255.f, 2.2f), powf((h & 255) / 255.f, 2.2f)}; }

static F hash3(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u * 3u + 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffff) / 65535.f; }
static F noise(V p) { int x = floorf(p.x), y = floorf(p.y), z = floorf(p.z); F a = p.x - x, b = p.y - y, c = p.z - z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  auto h = [&](int i, int j, int k) { return hash3(x + i, y + j, z + k); };
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), a), mix(h(0, 1, 0), h(1, 1, 0), a), b), mix(mix(h(0, 0, 1), h(1, 0, 1), a), mix(h(0, 1, 1), h(1, 1, 1), a), b), c); }

// ---- solids ----
enum { CONE, BALL, BOX, SKIRT, SHIELD, BAG, HULL, SAIL }; // round cone, ellipsoid, rounded box, flared folded cloth, heater shield
enum { SKIN, FACE, HAIR, CLOTH, GOWN, LEATHER, WOOD, STEEL, MAIL, GOLD, STRAW, WICKER, BERRY, GRAIN, SACK, MEAT, BLAZON, LOG, QUILT, PLAIN, FUR, STONE, SCALES, CANVAS, BASKET, HIDE, PLANKS, SAILCLOTH, NET };
struct Prim { int t, g, m; V a, b; M R; V s; F r1, r2, k; bool cut; F fold, nf; V c, c2; V mid; F rad; };
static vector<Prim> P; static vector<V> gc, glo, ghi; static vector<F> gr; static vector<pair<int, int>> gs;
static int G = 0; static V C, C2; static F K = 0;
static void group(V c, F k = 0, V c2 = {0, 0, 0}) { G++; C = c; C2 = c2; K = k; }
static Prim& push(int t, int m, V a, V b, M R, V s, F r1, F r2) { Prim p{t, G, m, a, b, R, s, r1, r2, K, false, 0, 0, C, C2, a, 0}; P.push_back(p); return P.back(); }
static Prim& rc(int m, V a, V b, F r1, F r2) { Prim& p = push(CONE, m, a, b, along(b - a + v(0, 1e-5f, 0), fabsf(norm(b - a).z) > .9f ? v(0, 1, 0) : v(0, 0, 1)), {}, r1, r2); p.mid = mix(a, b, .5); p.rad = len(b - a) * .5f + max(r1, r2); return p; }
static Prim& ball(int m, V c, M R, V s) { Prim& p = push(BALL, m, c, c, R, s, 0, 0); p.rad = max(s.x, max(s.y, s.z)); return p; }
static Prim& box(int m, V c, M R, V h, F r) { Prim& p = push(BOX, m, c, c, R, h, r, 0); p.rad = len(h) + r; return p; }
// a: top centre, shift: how far the hem drifts, top and hem radii (x, z)
static Prim& skirt(int m, V a, M R, F h, V shift, F tx, F tz, F bx, F bz, F fold, F nf) { Prim& p = push(SKIRT, m, a, shift, R, {bx, h, bz}, tx, tz); p.fold = fold; p.nf = nf; p.mid = a + R * (v(0, -h * .5f, 0) + shift * .5f); p.rad = h * .5f + max(max(bx, bz), max(tx, tz)) * 1.1f + len(shift) * .5f; return p; }

// The bag of a balloon: a ball drawn down to a mouth, twelve gores of cloth swelling between their seams, open below.
static const F BAGR = 1.75f, BAGY = 5.42f, MOUTH = 3.22f;
static F bag(V l) {
  const F rho = sqrtf(l.x * l.x + l.z * l.z), y = l.y - BAGY, r2 = .46f, h = BAGY - MOUTH - .3f, b = (BAGR - r2) / h, a = sqrtf(1 - b * b); // a round cone, large end up
  const F x = rho, w = -y, q = -b * x + a * w; F d = q < 0 ? sqrtf(x * x + w * w) - BAGR : q > a * h ? sqrtf(x * x + (w - h) * (w - h)) - r2 : x * a + w * b - BAGR;
  const F t = atan2f(l.x, l.z), low = smooth(BAGY - .6f, MOUTH, l.y); d -= .085f * min(1.f, rho / BAGR) * (sqrtf(fabsf(sinf(t * 6))) - .5f) * (1 - low * .5f) + .03f * low * sinf(t * 19 + 1.3f * sinf(t * 3)) + .03f * sinf(l.y * 2.1f + t * 2) * sinf(t * 3 + 1);
  d = max(d, -(d + .05f)); return max(d, MOUTH + .035f * sinf(t * 9) - l.y) * .7f;
}
static const F PI_ = 3.14159265f; static F hullD(const Prim& p, V l), sailD(const Prim& p, V l); static V hullPaint(const Prim& p, V l), sailPaint(const Prim& p, V l);
static F heater(F x, F y) { const F w = .2f, h = .54f, r = (h * h + w * w) / (2 * w), top = .2f; x = fabsf(x) + r - w; F yy = y - top; return max(sqrtf(x * x + min(yy, 0.f) * min(yy, 0.f)) - r, yy); }
static F sd(const Prim& p, V q) {
  if (p.t == CONE) { V pa = q - p.a, ba = p.b - p.a; F l2 = dot(ba, ba), rr = p.r1 - p.r2, a2 = l2 - rr * rr, il2 = 1 / l2, y = dot(pa, ba), z = y - l2; V xx = pa * l2 - ba * y; F x2 = dot(xx, xx), y2 = y * y * l2, z2 = z * z * l2, k = (rr > 0 ? 1 : -1) * rr * rr * x2;
    if ((z > 0 ? 1 : -1) * a2 * z2 > k) return sqrtf(x2 + z2) * il2 - p.r2; if ((y > 0 ? 1 : -1) * a2 * y2 < k) return sqrtf(x2 + y2) * il2 - p.r1; return (sqrtf(x2 * a2 * il2) + y * rr) * il2 - p.r1; }
  V l = inv(p.R, q - p.a);
  if (p.t == BALL) { V u = {l.x / p.s.x, l.y / p.s.y, l.z / p.s.z}, w = {u.x / p.s.x, u.y / p.s.y, u.z / p.s.z}; F k0 = len(u), k1 = len(w); return k1 > 1e-6f ? k0 * (k0 - 1) / k1 : -min(p.s.x, min(p.s.y, p.s.z)); }
  if (p.t == BOX) { V d = {fabsf(l.x) - p.s.x, fabsf(l.y) - p.s.y, fabsf(l.z) - p.s.z}; return len(v(max(d.x, 0.f), max(d.y, 0.f), max(d.z, 0.f))) + min(max(d.x, max(d.y, d.z)), 0.f) - p.r1; }
  if (p.t == BAG) return bag(l);
  if (p.t == HULL) return hullD(p, l);
  if (p.t == SAIL) return sailD(p, l);
  if (p.t == SHIELD) { F z = l.z + l.x * l.x * 1.5f; return max(heater(l.x, l.y), fabsf(z) - .014f) * .8f; }
  F t = clampf(-l.y / p.s.y, 0, 1), e = t * (1.6f - .6f * t), rx = mix(p.r1, p.s.x, e), rz = mix(p.r2, p.s.z, e); l.x -= p.b.x * t; l.z -= p.b.z * t;
  F ux = l.x / rx, uz = l.z / rz, L = sqrtf(ux * ux + uz * uz), f = 1; if (p.fold > 0) { F a = atan2f(ux, uz); f += p.fold * e * (sinf(a * p.nf + sinf(a * 2) * 1.3f) * .7f + .3f * sinf(a * (p.nf * 2 + 1) + 1)); }
  F side = (L - f) * min(rx, rz), cap = max(l.y, -p.s.y - l.y); F d = max(side, cap); return (d > 0 && side > 0 && cap > 0 ? sqrtf(side * side + cap * cap) : d) * .72f - .006f;
}
static F groupD(int g, V q, int* who) { F d = 1e9f, near = 1e9f; for (int i = gs[g].first; i < gs[g].second; i++) { const Prim& p = P[i]; V o = q - p.mid; F reach = p.rad + max(d, 0.f) * 1.45f + p.k * 1.45f; if (dot(o, o) > reach * reach && (p.cut || d < 1e8f)) continue; F e = sd(p, q); if (p.cut) { F h = max(p.k - fabsf(d + e), 0.f) / max(p.k, 1e-5f); d = max(d, -e) + h * h * p.k * .25f; } else { if (e < near) { near = e; if (who) *who = i; } d = smin(d, e, p.k); } }
  if (P[gs[g].first].m == HAIR && d < .05f) { V u = q * 34; d -= .010f * (noise(u) - .3f) + .004f * sinf(q.y * 95 + noise(q * 20) * 6); } return d; }
static F scene(V q, int* gg = nullptr, int* who = nullptr) { F best = 1e9f; for (size_t g = 0; g < gs.size(); g++) { F b = len(q - gc[g]) - gr[g]; if (b > best) continue; { const V o = v(max(max(glo[g].x - q.x, q.x - ghi[g].x), 0.f), max(max(glo[g].y - q.y, q.y - ghi[g].y), 0.f), max(max(glo[g].z - q.z, q.z - ghi[g].z), 0.f)); b = max(b, len(o)); if (b > best) continue; } if (b > .12f) { best = min(best, b); if (gg && best == b) *gg = -1; continue; } int w = 0; F d = groupD(g, q, &w); if (d < best) { best = d; if (gg) *gg = g; if (who) *who = w; } } return best; }
// Half the size of the upright box round a piece.
static V span(const Prim& p) { if (p.t == BOX) { const M& R = p.R; const V h = p.s; return v(fabsf(R.x.x) * h.x + fabsf(R.y.x) * h.y + fabsf(R.z.x) * h.z + p.r1, fabsf(R.x.y) * h.x + fabsf(R.y.y) * h.y + fabsf(R.z.y) * h.z + p.r1, fabsf(R.x.z) * h.x + fabsf(R.y.z) * h.y + fabsf(R.z.z) * h.z + p.r1); } if (p.t == CONE) { const V d = (p.b - p.a) * .5f; const F r = max(p.r1, p.r2); return v(fabsf(d.x) + r, fabsf(d.y) + r, fabsf(d.z) + r); } return v(p.rad, p.rad, p.rad); }
static void finish() { gs.clear(); gc.clear(); gr.clear(); glo.clear(); ghi.clear(); for (size_t i = 0; i < P.size();) { size_t j = i; while (j < P.size() && P[j].g == P[i].g) j++; V c{0, 0, 0}; int n = 0; for (size_t k = i; k < j; k++) if (!P[k].cut) c = c + P[k].mid, n++; c = c * (1.f / n); F r = 0; for (size_t k = i; k < j; k++) if (!P[k].cut) r = max(r, len(P[k].mid - c) + P[k].rad); V lo = v(1e9f, 1e9f, 1e9f), hi = lo * -1; for (size_t k = i; k < j; k++) if (!P[k].cut) { const V h = span(P[k]) + v(.03f, .03f, .03f), m = P[k].mid; lo = v(min(lo.x, m.x - h.x), min(lo.y, m.y - h.y), min(lo.z, m.z - h.z)); hi = v(max(hi.x, m.x + h.x), max(hi.y, m.y + h.y), max(hi.z, m.z + h.z)); } glo.push_back(lo); ghi.push_back(hi); gs.push_back({(int)i, (int)j}); gc.push_back(c); gr.push_back(r + .03f); i = j; } }

// ---- surfaces: colour, and height for bumps ----
static M headR; static V headC;
static int TEAMNO = 0; static V TEAM, TEAM2;
static F tex(const Prim& p, V q) { // relief in metres
  V l = p.t == CONE ? inv(p.R, q - p.a) : inv(p.R, q - p.a); F a = atan2f(l.x, l.z), r = max(sqrtf(l.x * l.x + l.z * l.z), .03f);
  switch (p.m) {
    case CLOTH: case GOWN: { F knit = sinf(l.y * 330 + 2.2f * fabsf(sinf(a * r * 150))) * .0005f; return knit + .012f * noise(v(l.x * 13, l.y * 7, l.z * 13)) + .004f * noise(l * 40); }
    case QUILT: { F s = fabsf(sinf(a * 7)); return .010f * sqrtf(s) + .003f * noise(l * 50); }
    case MAIL: { F row = floorf(l.y * 62); F u = a * r * 62 + (fmodf(fabsf(row), 2) > .5f ? .5f : 0), y = l.y * 62 - row - .5f, x = u - floorf(u) - .5f, d = sqrtf(x * x + y * y); return .0065f * smooth(.22f, 0, fabsf(d - .32f)); }
    case LEATHER: return .005f * noise(l * 45) + .003f * noise(l * 100);
    case WOOD: return .004f * noise(v(l.x * 90, l.y * 9, l.z * 90));
    case LOG: return .014f * noise(v(l.x * 45, l.y * 7, l.z * 45));
    case STRAW: return .0008f * sinf(sqrtf(l.x * l.x + l.z * l.z) * 300) + .003f * noise(l * 80);
    case WICKER: return .007f * sinf(l.y * 170) * (sinf(a * 14) > 0 ? 1 : -1);
    case SACK: return .012f * noise(l * 18) + .002f * noise(l * 90);
    case FUR: return .007f * noise(v(l.x * 60, l.y * 60, l.z * 24)) + .002f * noise(l * 130);
    case HIDE: return .0035f * noise(l * 9) + .0012f * noise(v(l.x * 90, l.y * 90, l.z * 30));
    case STONE: return .012f * noise(l * 24) + .006f * noise(l * 70);
    case SCALES: { F u = q.x * 17, w = q.z * 17; u += fmodf(fabsf(floorf(w)), 2) * .5f; F x = u - floorf(u) - .5f, y = w - floorf(w) - .5f; return .012f * smooth(.55f, .2f, sqrtf(x * x + y * y)) + .003f * noise(q * 60); }
    case CANVAS: { F seam = 1 - min(1.f, fabsf(sinf(a * 6)) * 2.2f), s = atan2f(l.y - BAGY, r) * BAGR; return .02f * seam * sinf(s * 26 + a * 7) + .05f * noise(l * 2.6f) + .008f * noise(l * 14) + .012f * smooth(.985f, 1, 1 - fabsf(sinf(a * 6)) * .3f); }
    case BASKET: { F u = fabsf(l.x) > fabsf(l.z) ? l.z : l.x, up = u / .13f, row = l.y / .062f; F over = fmodf(fabsf(floorf(row)), 2) > .5f ? 1 : -1; return .016f * fabsf(sinf(row * 3.14159f)) * (.75f + .5f * over * sinf(up * 3.14159f)); }
    case NET: { F u = a * .5f / .16f * 1.6f, w = l.y / .07f; return .01f * max(fabsf(sinf((u + w) * 1.57f)), fabsf(sinf((u - w) * 1.57f))); }
    case PLANKS: return .004f * noise(v(l.x * 40, l.y * 40, l.z * 7));
    case SAILCLOTH: return .02f * noise(l * 3) + .004f * noise(l * 30);
    case HAIR: return .006f * sinf(l.y * 60 + a * 9 + noise(l * 25) * 5);
    case SKIN: case FACE: return .0012f * noise(l * 90);
    case MEAT: return .006f * noise(l * 40);
    case GRAIN: return .006f * noise(l * 90);
  } return 0; }
static bool fleur(F x, F y) { x = fabsf(x); auto e = [&](F cx, F cy, F a, F b) { F u = (x - cx) / a, w = (y - cy) / b; return u * u + w * w < 1; }; return e(0, .04f, .024f, .085f) || (e(.05f, .03f, .036f, .06f) && !e(.028f, .058f, .024f, .045f)) || (fabsf(y + .035f) < .012f && x < .06f) || (y < -.03f && y > -.1f && x < .012f + (-.03f - y) * .35f) ; }
static bool lily(F x, F y) { x = fabsf(x); auto e = [&](F cx, F cy, F a, F b) { F u = (x - cx) / a, w = (y - cy) / b; return u * u + w * w < 1; }; return x / .075f + fabsf(y - .09f) / .19f < 1 || (y > -.05f && e(.11f, .03f, .105f, .115f) && !e(.13f, .0f, .066f, .085f)) || (fabsf(y + .07f) < .024f && x < .115f) || (y < -.07f && y > -.2f && x < .022f + (-.07f - y) * .42f); }
// The cloth of the balloon: striped, sooty at the mouth, and mended with whatever was to hand.
static V canvas(const Prim& p, V l) {
  const F PI2 = 6.2831853f, a = atan2f(l.x, l.z), rho = sqrtf(l.x * l.x + l.z * l.z), s = atan2f(l.y - BAGY, rho) * BAGR, seam = fabsf(sinf(a * 6)), one = PI2 / 12; const int g = (int)floorf(a / one) + 12; const bool pale = g & 1; V c = pale ? p.c2 : p.c;
  if (pale) { F u = (a - (floorf(a / one) + .5f) * one) * rho, w = s - .1f; if (TEAMNO ? lily(u, w) : (fabsf(u) < .055f && fabsf(w) < .24f) || (fabsf(w - .04f) < .055f && fabsf(u) < .2f)) c = p.c * .95f; }
  struct Patch { F a, s, w, h, r; int c; }; static const Patch T[8] = {{.35f, .75f, .27f, .22f, .25f, 0x8a7a4c}, {1.25f, -.55f, .24f, .28f, -.3f, 0x6f5636}, {2.1f, .55f, .3f, .2f, .15f, 0xb08a4a}, {2.9f, -.7f, .22f, .22f, .5f, 0x7d8a5a}, {3.75f, .95f, .24f, .24f, -.2f, 0x94663c}, {4.5f, -.4f, .28f, .22f, .35f, 0x7a7f86}, {5.15f, .7f, .22f, .28f, -.4f, 0x6f5636}, {5.85f, -.75f, .26f, .2f, .1f, 0xb59a5c}};
  bool sewn = false; for (const Patch& t : T) { F d = a - t.a; d -= PI2 * floorf(d / PI2 + .5f); F u = d * rho, w = s - t.s, x = u * cosf(t.r) + w * sinf(t.r), y = w * cosf(t.r) - u * sinf(t.r), in = max(fabsf(x) - t.w, fabsf(y) - t.h); if (in > .035f) continue; F run = fabsf(x) - t.w > fabsf(y) - t.h ? y : x; if (in < 0) { c = rgb(t.c) * (.9f + .1f * sinf(x * 60) * sinf(y * 60)); sewn = true; } if (in > -.035f && sinf(run * 62) > .1f) c = rgb(0x2f1c0b); else if (in > 0) c = c * .8f; }
  { F d = a - .95f, u = d * rho, w = s - 1.25f; if (u * u / .012f + w * w / .03f < 1) c = rgb(0x1a0f08); } // a hole nobody has got to yet
  if (!sewn) c = c * mix(.62f, 1.f, smooth(0, .16f, seam)); c = mix(c, rgb(0x6b5638), smooth(.45f, .85f, noise(l * 2.1f)) * .3f + smooth(.5f, .9f, noise(v(l.x * 7, l.y * 1.4f, l.z * 7))) * .22f) * mix(.72f, 1.06f, noise(l * 1.7f)) * mix(.88f, 1.05f, noise(v(l.x * 9, l.y * 4, l.z * 9)));
  return mix(c, rgb(0x2a1c12), smooth(MOUTH + .75f, MOUTH - .1f, l.y + .3f * noise(l * 5)) * .8f);
}
static V paint(const Prim& p, V q, F& gloss, F& shine) {
  V l = inv(p.R, q - p.a), c = p.c; F n = noise(l * 22), a = atan2f(l.x, l.z); gloss = 6; shine = .03f;
  switch (p.m) {
    case FACE: { V h = inv(headR, q - headC); F ax = fabsf(h.x); gloss = 14; shine = .07f; c = c * mix(.94f, 1.06f, n);
      if (h.z > .03f) { c = mix(c, c * v(1.12f, .74f, .66f), smooth(.035f, .01f, len(v(ax - .045f, h.y + .03f, 0))) * .6f); F eye = len(v((ax - .034f) / .0165f, (h.y - .014f) / .0085f, 0)); if (eye < 1) c = eye < .55f ? rgb(0x2a1c14) : rgb(0xd8cdbd); if (fabsf(h.y - .036f - ax * .02f) < .0048f && ax > .017f && ax < .053f) c = mix(c, p.c2, .75f); if (fabsf(h.y + .062f) < .0085f && ax < .027f) c = c * v(.86f, .42f, .4f); } return c; }
    case SKIN: gloss = 14; shine = .06f; return c * mix(.92f, 1.06f, n);
    case HIDE: { F low = p.t == BALL ? smooth(-.45f, -.95f, l.y / p.s.y) : 0; gloss = 26; shine = .13f; const F dap = smooth(.52f, .7f, noise(q * 9)) * smooth(0, .3f, p.c.x) * smooth(.12f, .02f, p.c.x - p.c.z); return mix(mix(c, p.c2, low * .6f), p.c2 * 1.15f, dap * .6f) * mix(.9f, 1.08f, noise(l * 7)) * mix(.95f, 1.04f, noise(v(l.x * 70, l.y * 70, l.z * 25))); }
    case FUR: { F low = p.t == BALL ? smooth(-.35f, -.75f, l.y / p.s.y) : 0, back = p.t == BALL ? smooth(.45f, .95f, l.y / p.s.y) : 0; gloss = 16; shine = .05f; return mix(c * (1 - .35f * back), p.c2, low * .85f) * mix(.72f, 1.18f, noise(v(l.x * 55, l.y * 55, l.z * 22))); }
    case SCALES: { F low = p.t == BALL ? smooth(-.2f, -.6f, l.y / p.s.y) : smooth(.0f, -.7f, (q.y - mix(p.a.y, p.b.y, clampf(dot(q - p.a, p.b - p.a) / max(dot(p.b - p.a, p.b - p.a), 1e-6f), 0, 1))) / max(p.r1, .01f)); gloss = 26; shine = .16f; F band = smooth(.35f, .75f, noise(v(q.x * 3, 0, q.z * 7))); return mix(c * mix(.62f, 1.15f, band), p.c2, low * .8f) * mix(.78f, 1.14f, noise(q * 34)); }
    case CANVAS: gloss = 9; shine = .05f; return canvas(p, l);
    case PLANKS: gloss = 16; shine = .07f; return hullPaint(p, l);
    case SAILCLOTH: gloss = 7; shine = .03f; return sailPaint(p, l);
    case NET: { F u = a * 1.6f * 3, w = l.y / .07f; const F k = max(fabsf(sinf((u + w) * 1.57f)), fabsf(sinf((u - w) * 1.57f))); return c * (k > .9f ? 1.1f : .32f); }
    case BASKET: { gloss = 14; shine = .07f; F u = fabsf(l.x) > fabsf(l.z) ? l.z : l.x; return c * mix(.6f, 1.15f, noise(v(u * 9, l.y / .062f, 3))) * mix(.5f, 1.05f, smooth(0, .5f, fabsf(sinf(l.y / .062f * 3.14159f)))); }
    case STONE: return c * mix(.68f, 1.15f, noise(l * 20)) * mix(.88f, 1.06f, noise(l * 75));
    case HAIR: gloss = 22; shine = .16f; return c * mix(.55f, 1.3f, noise(v(l.x * 70, l.y * 14, l.z * 70)));
    case CLOTH: case QUILT: return c * mix(.78f, 1.1f, noise(l * 11)) * mix(.93f, 1.05f, noise(l * 70));
    case GOWN: { F t = clampf(-l.y / p.s.y, 0, 1), w = .42f + .05f * t; F e = fabsf(a); if (p.c2.x >= 0) { if (e < w) c = p.c2; else if (e < w + .13f) c = rgb(0xd9ac3c); } if (t > .955f) c = p.c2.x >= 0 ? rgb(0xd9ac3c) : c * .7f; return c * mix(.78f, 1.1f, noise(l * 11)) * mix(.93f, 1.05f, noise(l * 70)); }
    case LEATHER: gloss = 18; shine = .1f; return c * mix(.65f, 1.15f, noise(l * 28));
    case WOOD: gloss = 14; shine = .06f; return c * mix(.65f, 1.2f, noise(v(l.x * 80, l.y * 10, l.z * 80)));
    case LOG: { F L = len(p.b - p.a); if (l.y < -.0f || l.y > L) { F r = sqrtf(l.x * l.x + l.z * l.z); return rgb(0xd9b27a) * (sinf(r * 330) > .3f ? .72f : 1); } return c * mix(.45f, 1.2f, noise(v(l.x * 60, l.y * 9, l.z * 60))); }
    case STEEL: gloss = 46; shine = .75f; return c * mix(.8f, 1.05f, noise(l * 30));
    case MAIL: gloss = 26; shine = .5f; return c * mix(.6f, 1.1f, noise(l * 40));
    case GOLD: gloss = 34; shine = .7f; return c;
    case STRAW: return c * mix(.68f, 1.15f, noise(v(l.x * 60, l.y * 60, l.z * 60)));
    case WICKER: return c * mix(.6f, 1.15f, noise(l * 55));
    case BERRY: gloss = 40; shine = .35f; return c * mix(.6f, 1.3f, n);
    case GRAIN: return c * mix(.6f, 1.2f, noise(l * 90));
    case SACK: return c * mix(.7f, 1.1f, noise(l * 16));
    case MEAT: gloss = 24; shine = .2f; return mix(c, rgb(0xe8cfae), smooth(.6f, 1.f, noise(l * 9)) * .5f);
    case BLAZON: { gloss = 26; shine = .16f; F d = heater(l.x, l.y); if (l.z < -l.x * l.x * 1.5f - .004f) return rgb(0x6f4a2a) * mix(.7f, 1.1f, noise(l * 30)); if (d > -.024f) return rgb(0xc79a3a); if (TEAMNO) return fleur(l.x * .72f, (l.y - .02f) * .72f) ? rgb(0xe9c04e) : TEAM; return fabsf(l.x) < .038f || fabsf(l.y - .03f) < .038f ? TEAM : rgb(0xe9e0cc) * mix(.85f, 1.03f, n); }
  } return c; }

// ---- people ----
struct Who { bool woman; int skin, hair, top, panel, legs; int hat; int beard; int kind; }; // kind 0 villager, else soldier
enum { NONE, STRAWHAT, HOOD, COIF, KERCHIEF, CAP, HELM, KETTLE, BAND, LCAP, GREAT, FEATHER, TONSURE };
enum { IDLE, WALK, CHOP, MINE, HOE, HAMMER, HUNT, PICK, BUTCHER, C_GRAIN, C_WOOD, C_GOLD, C_BERRY, C_MEAT, FIGHT, STAB, FORK, FALL, C_STONE };
static bool STONES = false; // the sack holds cut stone, not gold
static void move(size_t from, M r, V o); static const F PI = 3.14159265f;
static V bend(V a, V b, F l1, F l2, V pole, V* end) { V d = b - a; F L = min(len(d), (l1 + l2) * .998f); V u = norm(d); *end = a + u * L; F x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = sqrtf(max(l1 * l1 - x * x, 0.f)); return a + u * x + norm(pole - u * dot(pole, u)) * h; }

static bool GUN = false; static F AIM = 0; // up in the balloon: a villager at the ready with a hand gun, sweeping it from side to side
static const V* HOLD = nullptr; // where a crewman's hands are, and then (lean, turn of the head, nod); their places are the figure's own
static bool MOUNT = false; static V REIN; static const F ACROSS = .62f; // astride a horse; where the hand with the reins is; how far a mounted archer aims past the horse's neck
static void figure(const Who& w, int anim, int f) {
  P.clear(); G = 0; K = 0; const bool W = w.woman, S = w.kind > 0; const F t = f / 8.f * 2 * PI;
  const bool walk = anim == WALK || (anim >= C_GRAIN && anim <= C_MEAT), kneel = anim == PICK || anim == BUTCHER, act = anim >= CHOP && !walk && anim != FALL;
  static const F LIFT[8] = {.25f, .55f, .85f, 1, 1, .42f, 0, .07f}; const F up = LIFT[f]; auto at = [&](F low, F high) { return mix(low, high, up); };
  V pel = v(0, .95f, 0), hand[2], foot[2] = {v(-.12f, .08f, -.02f), v(.12f, .08f, .05f)}, kp[2] = {v(-.12f, 0, 1), v(.12f, 0, 1)}, ep[2] = {v(-.55f, -.6f, -.6f), v(.55f, -.6f, -.6f)}; F lean = .03f, turn = 0, tilt = 0, nod = 0, look = 0, fp[2] = {0, 0};
  bool tool = false; V grip{0, 0, 0}, dir{0, 1, 0}; F draw = 0;
  hand[0] = v(-.27f, .86f, .1f); hand[1] = v(.27f, .86f, .1f);
  if (anim == IDLE) { F b = sinf(f * PI / 2); pel.y += b * .004f; tilt = .02f; look = b * .12f; if (W && !S) { hand[0] = v(-.03f, 1.0f, .22f); hand[1] = v(.05f, .99f, .23f); ep[0] = v(-1, -.4f, -.2f); ep[1] = v(1, -.4f, -.2f); } }
  if (walk) { F s = sinf(t), c = cosf(t); foot[0] = v(-.09f, .08f + max(0.f, c) * .11f, s * .3f); foot[1] = v(.09f, .08f + max(0.f, -c) * .11f, -s * .3f); fp[0] = s < -.3f ? .5f : s > .5f ? -.25f : 0; fp[1] = -s < -.3f ? .5f : -s > .5f ? -.25f : 0; pel.y = .93f - fabsf(s) * .035f; pel.x = c * .015f; turn = -s * .12f; lean = .08f; hand[0] = v(-.26f, .93f, -s * .27f + .06f); hand[1] = v(.26f, .93f, s * .27f + .06f); }
  if (act && !kneel) { foot[0] = v(-.15f, .08f, -.2f); foot[1] = v(.14f, .08f, .22f); pel.y = .9f; }
  // Struck down: a start, the knees give, and over backwards to lie with one knee up and the arms flung wide.
  static const F DROP[8] = {.93f, .86f, .74f, .7f, .76f, .84f, .88f, .88f}, BACK[8] = {.1f, .16f, .36f, .68f, 1.06f, 1.4f, 1.53f, 1.5f}; const F gone = anim == FALL ? f / 7.f : 0;
  if (anim == FALL) { pel.y = DROP[f]; lean = mix(-.2f, -.02f, gone); turn = .22f * gone; look = .6f * gone; nod = mix(-.3f, .05f, gone); F fling = min(1.f, f / 4.f); hand[0] = mix(v(-.34f, 1.2f, .3f), v(-.56f, 1.3f, -.02f), fling); hand[1] = mix(v(.3f, 1.1f, .34f), v(.5f, .95f, -.04f), fling); ep[0] = v(-1, -.3f, -.2f); ep[1] = v(1, -.3f, -.2f); foot[0] = v(-.14f - .05f * gone, .08f, -.02f); foot[1] = v(.14f + .06f * gone, .08f + .2f * gone, .04f); kp[0] = v(-.4f, 0, 1); kp[1] = v(.35f, 0, 1); }
  F ang = 0; // tool angle above the horizon
  if (anim == CHOP || (anim == FIGHT && (w.kind == 3 || w.kind == 7))) { tool = true; lean = at(.42f, -.12f); turn = at(.15f, -.45f); grip = mix(v(-.02f, 1.02f, .38f), v(-.2f, 1.62f, .02f), up); ang = at(-.12f, 2.25f); pel.y = at(.86f, .92f); }
  if (anim == MINE) { tool = true; lean = at(.55f, -.1f); grip = mix(v(-.02f, .9f, .42f), v(-.1f, 1.72f, .06f), up); ang = at(-.62f, 2.2f); pel.y = at(.82f, .92f); }
  if (anim == HOE) { tool = true; lean = at(.45f, .2f); grip = mix(v(-.06f, 1.02f, .22f), v(-.06f, 1.18f, .26f), up); ang = at(-.82f, -.02f); pel.y = .88f; }
  if (anim == HAMMER) { tool = true; lean = at(.2f, .02f); turn = at(.25f, -.3f); grip = mix(v(-.08f, 1.22f, .42f), v(-.24f, 1.62f, .12f), up); ang = at(.2f, 2.0f); hand[1] = v(.06f, 1.02f, .42f); }
  if (anim == FIGHT && w.kind == 2) { tool = true; lean = at(.25f, -.02f); turn = at(.45f, -.5f); grip = mix(v(-.02f, 1.2f, .5f), v(-.32f, 1.66f, -.02f), up); ang = at(.05f, 2.1f); hand[1] = v(.2f, 1.14f, .33f); }
  if (anim == STAB) { tool = true; lean = at(.38f, .02f); turn = at(.6f, -.6f); look = -turn * .7f; grip = mix(v(-.02f, 1.2f, .68f), v(-.3f, 1.22f, -.02f), up); ang = at(.02f, .3f); hand[1] = v(.24f, 1.24f, at(.12f, .4f)); }
  if (anim == FORK) { tool = true; lean = at(.32f, .04f); turn = at(-.15f, -.5f); look = -turn * .8f; grip = mix(v(-.12f, 1.08f, .34f), v(-.2f, 1.08f, -.12f), up); ang = at(-.02f, .1f); }
  if (tool) dir = norm(v(anim == HAMMER ? .05f : .12f * up, sinf(ang), cosf(ang)));
  if (anim == HUNT || (anim == FIGHT && w.kind == 5)) { draw = f < 5 ? (f + 1) / 5.f : 0; turn = -1.05f; look = .95f; hand[1] = v(.1f, 1.45f, .66f); hand[0] = f < 5 ? v(.06f - draw * .06f, 1.45f, .5f - draw * .42f) : v(-.14f, 1.47f, -.02f); ep[0] = v(-1, .25f, -.3f); ep[1] = v(.6f, -1, 0); lean = -.02f; }
  if (anim == FIGHT && w.kind == 6) { bool shot = f == 5; turn = -.45f; look = .4f; nod = .12f; grip = v(-.07f, 1.4f, .22f - shot * .04f); dir = norm(v(.05f, shot ? .06f : 0, 1)); hand[0] = grip + v(0, -.05f, 0); hand[1] = grip + dir * .3f + v(.02f, -.04f, 0); }
  if (anim == FIGHT && w.kind == 11) { const bool go = f < 5; const F d = (f + 1) / 5.f, e = (f - 5) / 2.f; turn = go ? -1.f * d : mix(.55f, .3f, e); look = -turn * .85f; lean = go ? -.16f * d : mix(.34f, .2f, e); hand[0] = grip = go ? mix(v(-.22f, 1.42f, .26f), v(-.34f, 1.66f, -.34f), d) : mix(v(-.06f, 1.5f, .6f), v(-.14f, 1.05f, .46f), e); dir = norm(v(.05f, .1f, 1)); hand[1] = go ? v(.2f, 1.32f, .46f) : v(.34f, 1.06f, .06f); ep[0] = v(-1, .1f, -.3f); }
  if (GUN) { turn = -.5f; look = .45f; nod = .16f; lean = .1f; grip = v(-.1f, 1.36f, .27f); dir = norm(v(.05f, -.16f, 1)); hand[0] = grip + v(0, -.05f, 0); hand[1] = grip + dir * .4f + v(.01f, -.06f, 0); ep[0] = v(-1, -.35f, -.3f); ep[1] = v(.7f, -1, 0); }
  if (anim == FIGHT && w.kind == 4) { bool go = f < 5; F a = f * 1.35f; turn = go ? -.4f : .4f; lean = go ? -.05f : .3f; look = -turn * .8f; hand[0] = go ? v(-.2f + cosf(a) * .05f, 1.92f, sinf(a) * .05f) : v(-.05f, 1.55f - (f - 5) * .14f, .55f); hand[1] = go ? v(.24f, 1.3f, .4f) : v(.32f, 1.0f, -.1f); if (go) ep[0] = v(-1, .2f, 0); }
  if (w.kind == 8 && anim != FALL) { auto beat = [&](int k) { return anim == FIGHT ? LIFT[(f * 2 + k) % 8] : 0.f; }; hand[0] = v(-.15f, 1.12f + beat(0) * .3f, .36f); hand[1] = v(.15f, 1.12f + beat(4) * .3f, .36f); ep[0] = v(-1, -.2f, -.3f); ep[1] = v(1, -.2f, -.3f); nod = anim == FIGHT ? .1f * beat(0) : .05f; if (anim == FIGHT) { lean = .04f; pel.y = .94f; foot[0] = v(-.12f, .08f, -.04f); foot[1] = v(.12f, .08f, .06f); } }
  if (w.kind == 9 && anim == FIGHT) { F k = .5f - .5f * cosf(t); nod = -.12f * k; hand[0] = v(-.3f, 1.2f + .16f * k, .3f); hand[1] = v(.2f, 1.25f + .3f * k, .42f); ep[1] = v(1, -.5f, 0); pel.y = .94f; foot[0] = v(-.12f, .08f, -.06f); foot[1] = v(.12f, .08f, .1f); }
  if (kneel) { pel = v(0, .5f, -.05f); foot[0] = v(-.13f, .07f, -.42f); foot[1] = v(.15f, .08f, .26f); kp[0] = v(-.1f, -1, .8f); kp[1] = v(.2f, 1, 1); fp[0] = 1.1f; F c = (1 - cosf(t)) / 2; lean = anim == PICK ? .25f + .12f * c : .62f;
    if (anim == PICK) { hand[0] = mix(v(-.14f, .34f, .34f), v(-.06f, .82f - (f & 1) * .05f, .56f), c); hand[1] = v(.12f, .74f + .03f * sinf(t), .54f); nod = .1f; } else { hand[0] = v(-.03f, .2f, .5f + sinf(t) * .07f); hand[1] = v(.14f, .17f, .55f); nod = .25f; } }
  if (anim == C_GRAIN || anim == C_BERRY) { hand[0] = v(-.19f, 1.0f, .36f); hand[1] = v(.19f, 1.0f, .36f); lean = .0f; ep[0] = v(-1, -.6f, -.4f); ep[1] = v(1, -.6f, -.4f); }
  if (anim == C_WOOD || anim == C_MEAT) { hand[0] = v(-.23f, 1.6f, .2f); ep[0] = v(-.7f, -.8f, .5f); lean = .1f; look = .1f; tilt = .05f; }
  if (anim == C_GOLD) { hand[0] = v(-.14f, 1.46f, .16f); hand[1] = v(.1f, 1.38f, .18f); lean = .34f; nod = -.15f; ep[0] = v(-.8f, -.9f, .3f); ep[1] = v(.8f, -.9f, .3f); }
  if (S && !act) { // weapons at rest
    if (w.kind == 3) { grip = hand[0] = v(-.24f, .98f, .2f); dir = norm(v(.08f, .95f, .2f)); hand[0] = grip; tool = false; }
    if (w.kind == 2) { hand[0] = grip = v(-.29f, .96f, .18f + (walk ? -sinf(t) * .1f : 0)); dir = norm(v(-.05f, .75f, .7f)); hand[1] = v(.24f, 1.12f, .27f); }
    if (w.kind == 7) { grip = v(-.17f, 1.04f, .24f + (walk ? -sinf(t) * .04f : 0)); dir = norm(v(-.12f, .95f, -.42f)); hand[0] = grip; hand[1] = grip - dir * .13f + v(.03f, 0, .02f); }
    if (w.kind == 11) { grip = hand[0] = v(-.3f, 1.06f, .2f + (walk ? -sinf(t) * .07f : 0)); dir = norm(v(-.05f, .95f, walk ? .42f : .2f)); hand[1] = v(.27f, 1.08f, .26f); }
    if (w.kind == 9) hand[0] = v(-.33f, 1.12f, .24f + (walk ? -sinf(t) * .1f : 0));
    if (w.kind == 5) { hand[1] = v(.29f, 1.05f, .2f + (walk ? sinf(t) * .06f : 0)); }
    if (w.kind == 6) { grip = v(-.14f, 1.06f, .22f); dir = norm(v(.6f, .1f, .62f)); hand[0] = grip + v(0, -.03f, 0); hand[1] = grip + dir * .3f + v(0, -.03f, .01f); }
  }
  if (tool) { hand[0] = grip; if (anim != HAMMER && anim != STAB && !(anim == FIGHT && w.kind == 2)) hand[1] = grip + dir * (w.kind == 7 ? -1.f : 1.f) * (anim == FORK ? .44f : anim == HOE ? .32f : .22f) + v(.03f, 0, 0), hand[0] = grip - dir * .06f; }

  if (MOUNT) { // seated: the feet in the stirrups, one hand on the reins
    pel = v(0, .95f, 0); for (int i = 0; i < 2; i++) { const F s = i ? 1 : -1; foot[i] = v(s * .37f, .4f, .14f); kp[i] = v(s * .9f, .25f, 1); fp[i] = -.12f; } lean = act ? lean * .7f : walk ? .2f : .02f; const F bump = walk ? .02f * sinf(t) : 0;
    if (w.kind == 10) { grip = act ? mix(v(-.24f, 1.2f, .56f), v(-.36f, 1.36f, -.1f), up) : v(-.33f, 1.06f + bump, .24f); dir = act ? norm(v(.06f, at(-.3f, -.05f), 1)) : norm(v(-.06f, .97f, walk ? .42f : .16f)); hand[0] = grip; hand[1] = v(.1f, 1.12f + bump, .42f); ep[1] = v(.9f, -.5f, -.3f); if (act) { turn = at(.4f, -.35f); look = -turn * .8f; } }
    if (w.kind == 2) { if (act) { grip = mix(v(-.12f, 1.12f, .56f), v(-.34f, 1.72f, -.04f), up); const F a = at(-.5f, 2.0f); dir = norm(v(-.1f, sinf(a), cosf(a))); look = -turn * .7f; } else { grip = v(-.36f, 1.12f + bump, .26f); dir = norm(v(-.1f, .95f, walk ? .5f : .3f)); } hand[0] = grip; hand[1] = v(.27f, 1.17f, .3f); }
    if (w.kind == 12) { grip = act ? mix(v(-.3f, 1.16f, .34f), v(-.33f, 1.16f, -.06f), up) : v(-.35f, 1.1f + bump, .26f); dir = act ? norm(v(.05f, at(-.16f, -.05f), 1)) : norm(v(-.05f, .95f, walk ? .44f : .14f)); hand[0] = grip; hand[1] = v(.26f, 1.16f, .32f); if (act) { lean = at(.3f, .06f); turn = at(.24f, -.2f); look = -turn * .8f; ep[0] = v(-1, .2f, -.5f); } }
    if (w.kind == 5) { if (act) { const M A = yaw(ACROSS); turn += ACROSS; for (int i = 0; i < 2; i++) { hand[i] = A * hand[i]; ep[i] = A * ep[i]; } } else { hand[0] = v(-.07f, 1.1f + bump, .42f); hand[1] = v(.35f, 1.14f + bump, .2f); } }
  }
  if (HOLD) { hand[0] = HOLD[0]; hand[1] = HOLD[1]; lean = HOLD[2].x; look = HOLD[2].y; nod = HOLD[2].z; turn = 0; }
  M Rp = yaw(MOUNT ? 0 : turn * .4f) * pitch(lean * .3f), Rc = yaw(turn) * roll(tilt) * pitch(lean); V waist = pel + Rp * v(0, .1f, 0); auto ch = [&](F x, F y, F z) { return waist + Rc * v(x, y, z); };
  const F sw = W ? .158f : S ? .2f : .185f; V sh[2] = {ch(-sw, .36f, 0), ch(sw, .36f, 0)}, el[2], wr[2], hip[2] = {pel + Rp * v(-.09f, -.02f, 0), pel + Rp * v(.09f, -.02f, 0)}, kn[2], an[2];
  for (int i = 0; i < 2; i++) { V e; el[i] = bend(sh[i], hand[i], .28f, .27f, ep[i], &e); wr[i] = e; kn[i] = bend(hip[i], foot[i], .43f, .43f, kp[i], &e); an[i] = e; } REIN = wr[w.kind == 5 ? 0 : 1];
  headR = yaw(turn + look) * pitch(lean * .45f + nod) ; headC = ch(0, .585f, .02f + lean * .02f); auto hd = [&](F x, F y, F z) { return headC + headR * (v(x, y, z) * 1.1f); }; auto hr = [&](F x, F y, F z) { return v(x, y, z) * 1.1f; };
  const V skin = rgb(w.skin), hair = rgb(w.hair), top = rgb(w.top), boot = rgb(0x4a2f1c), belt = rgb(0x553419), steel = rgb(0x8b949b), wood = rgb(0x8a5d33), gold = rgb(0xd9a93a);
  const bool mail = w.kind == 2 || w.kind == 7 || w.kind == 12, bare = w.kind == 3 || w.kind == 4 || w.kind == 0 || w.kind == 11;

  // legs and feet
  if (!W) { group(rgb(w.legs), .03f); for (int i = 0; i < 2; i++) { int m = mail ? MAIL : CLOTH; rc(m, hip[i], kn[i], .088f, .064f); rc(m, kn[i], an[i], .062f, .043f); ball(m, mix(kn[i], an[i], .3f) + v(0, 0, -.018f), along(an[i] - kn[i], v(0, 0, 1)), v(.056f, .12f, .056f)); } }
  group(boot, .035f); for (int i = 0; i < 2; i++) { M r = pitch(fp[i]); V d = norm(kn[i] - an[i]); rc(LEATHER, an[i], an[i] + d * (W ? .08f : .17f), .05f, .056f); ball(LEATHER, an[i] + r * v(0, -.035f, .065f), r, v(.05f, .044f, .125f)); }
  if (mail) { group(steel, .01f); for (int i = 0; i < 2; i++) ball(STEEL, kn[i] + norm(kp[i]) * .02f, along(an[i] - kn[i], v(0, 0, 1)), v(.066f, .075f, .066f)); }

  // body
  const V drift = v((foot[0].x + foot[1].x) * .3f, 0, (foot[0].z + foot[1].z) * .5f); const int cloth = w.kind == 5 || w.kind == 6 ? QUILT : CLOTH; const V body = w.kind == 12 ? rgb(0xe9dfc4) : mail ? TEAM : top;
  if (W) {
    group(body, .05f, w.panel ? rgb(w.panel) : v(-1, 0, 0)); F h = kneel ? pel.y + .06f : waist.y - .07f, wide = walk ? .06f * fabsf(sinf(t)) : 0;
    if (kneel) skirt(GOWN, waist + v(0, .0f, 0), I, waist.y - .02f, v(0, 0, -.02f), .125f, .115f, .3f, .43f, .05f, 7); else skirt(GOWN, waist + Rp * v(0, .02f, 0), I, h, drift, .122f, .1f, .27f, .27f + wide, .075f, 8);
    ball(GOWN, pel + Rp * v(0, -.01f, -.01f), Rp, v(.155f, .12f, .125f)).c2 = v(-1, 0, 0);
    group(body, .045f); ball(CLOTH, ch(0, .24f, -.005f), Rc, v(.148f, .19f, .1f)); ball(CLOTH, ch(0, .05f, 0), Rc, v(.12f, .14f, .09f)); for (int i = -1; i < 2; i += 2) ball(CLOTH, ch(i * .058f, .235f, .07f), Rc, v(.066f, .07f, .062f));
    if (w.panel) { group(rgb(w.panel), .03f); ball(CLOTH, ch(0, .325f, .035f), Rc, v(.105f, .075f, .085f)); rc(CLOTH, ch(-.09f, .4f, 0), ch(-.05f, .28f, .1f), .025f, .022f); rc(CLOTH, ch(.09f, .4f, 0), ch(.05f, .28f, .1f), .025f, .022f); }
  } else {
    F L = w.kind == 9 ? .8f : w.kind ? .34f : .36f; group(body, .05f);
    if (mail) { group(rgb(0x747d84), .04f); skirt(MAIL, waist, Rp, .5f, drift * .55f, .155f, .125f, .215f, .2f, .03f, 9); group(body, .05f); }
    skirt(cloth, waist + Rp * v(0, .02f, 0), Rp, kneel ? .3f : L + .05f, drift * .4f, .155f, .122f, .212f, .185f, .06f, 9);
    group(body, .05f); ball(cloth, ch(0, .25f, 0), Rc, v(.19f, .2f, .125f)); ball(cloth, ch(0, .06f, .005f), Rc, v(.155f, .17f, .115f)); rc(cloth, ch(-sw * .75f, .355f, 0), ch(sw * .75f, .355f, 0), .075f, .075f);
  }
  if (w.kind == 7 || w.kind == 12) { // plate over the mail: greaves, shoulders and gauntlets, and a gold hem to the coat
    group(rgb(0xa3adb4), .015f); for (int i = 0; i < 2; i++) { rc(STEEL, mix(kn[i], an[i], .12f) + v(0, 0, .012f), mix(kn[i], an[i], .8f) + v(0, 0, .012f), .068f, .054f); M r = Rc * roll(i ? -.35f : .35f); ball(STEEL, sh[i] + Rc * v(i ? .035f : -.035f, .035f, 0), r, v(.115f, .075f, .115f)); ball(STEEL, sh[i] + Rc * v(i ? .06f : -.06f, -.035f, 0), r, v(.1f, .06f, .1f)); ball(STEEL, el[i], I, v(.066f, .066f, .066f)); rc(STEEL, mix(el[i], wr[i], .3f), mix(el[i], wr[i], .95f), .058f, .052f); }
    group(gold, 0); skirt(GOLD, waist + Rp * v(0, -.345f, 0) + drift * .36f, Rp, .03f, v(0, 0, 0), .208f, .182f, .216f, .19f, .055f, 9); }
  if (w.kind == 9) { group(TEAM, .01f); for (int i = -1; i < 2; i += 2) { V q = ch(i * .1f, .43f, .0f); const V to[4] = {ch(i * .088f, .33f, .118f), ch(i * .07f, .12f, .14f), waist + Rp * v(i * .07f, -.12f, .175f), waist + Rp * v(i * .075f, -.42f, .2f) + drift * .3f}; for (V n : to) { V m = mix(q, n, .5f); box(CLOTH, m, along(n - q, Rc * v(0, 0, 1)), v(.034f, len(n - q) * .5f, .006f), .008f); q = n; } group(gold, 0); box(GOLD, q + v(0, .03f, .012f), I, v(.03f, .008f, .006f), .004f); group(TEAM, .01f); }
    group(rgb(0xe6dcc0), .01f); rc(PLAIN, waist + Rp * v(.12f, .0f, .13f), waist + Rp * v(.13f, -.34f, .19f), .014f, .012f); ball(PLAIN, waist + Rp * v(.13f, -.34f, .19f), I, v(.022f, .03f, .022f)); }
  // sleeves, arms, hands
  const V sleeve = mail ? rgb(0x747d84) : w.kind == 3 ? skin : W && w.panel ? body : body; const int sm = mail ? MAIL : w.kind == 3 ? SKIN : cloth;
  group(sleeve, .03f); for (int i = 0; i < 2; i++) { F r = W ? .056f : .066f; ball(sm, sh[i] + v(0, -.005f, 0), Rc, v(r * 1.25f, r * 1.2f, r * 1.2f)); rc(sm, sh[i], el[i], r * 1.02f, r * .82f); if (!bare) rc(sm, el[i], mix(el[i], wr[i], .82f), r * .82f, r * .62f); else if (sm != SKIN) rc(sm, el[i], mix(el[i], wr[i], .22f), r * .92f, r * .95f); }
  if (W && w.panel && w.hat != STRAWHAT) { group(rgb(w.panel), .02f); for (int i = 0; i < 2; i++) rc(CLOTH, mix(el[i], wr[i], .1f), mix(el[i], wr[i], .72f), .048f, .042f); }
  group(skin, .02f); for (int i = 0; i < 2; i++) { if (bare) rc(SKIN, el[i], wr[i], W ? .04f : .048f, .031f); V d = norm(wr[i] - el[i]); if (mail) { C = rgb(0x6d4527); } ball(mail ? LEATHER : SKIN, wr[i] + d * .035f, along(d, v(0, 1, .3f)), v(.036f, .056f, .034f)); rc(mail ? LEATHER : SKIN, wr[i] + d * .05f, wr[i] + d * .078f + v(i ? -.02f : .02f, -.012f, 0), .024f, .02f); }
  if (w.kind == 9) { group(body, .02f); for (int i = 0; i < 2; i++) skirt(CLOTH, mix(el[i], wr[i], .1f), along(el[i] - wr[i], v(0, 0, 1)), .2f, v(0, 0, 0), .07f, .07f, .092f, .092f, .04f, 5); } else if (w.kind >= 3 && w.kind != 7 && w.kind != 12) { group(rgb(0x5d3a20), .01f); for (int i = 0; i < 2; i++) rc(LEATHER, mix(el[i], wr[i], .42f), mix(el[i], wr[i], .92f), w.kind == 5 || w.kind == 6 ? .054f : .052f, .043f); }
  // belt
  group(W ? TEAM : belt, 0); { V a = waist + Rp * v(0, .045f, 0); skirt(LEATHER, a, Rp, .062f, v(0, 0, 0), W ? .132f : .166f, W ? .108f : .134f, W ? .134f : .17f, W ? .11f : .136f, 0, 0); } if (!W) { group(gold); box(GOLD, waist + Rp * v(0, .013f, .142f), Rp, v(.026f, .026f, .006f), .004f); group(rgb(0x6b4527)); ball(LEATHER, waist + Rp * v(-.14f, -.05f, .07f), Rp, v(.05f, .06f, .04f)); }

  // head
  group(skin, .022f, w.beard || !W ? hair : hair * .8f); ball(FACE, hd(0, .012f, -.008f), headR, hr(.076f, .1f, .092f)); ball(FACE, hd(0, -.045f, .02f), headR, hr(.058f, .062f, .066f)); rc(FACE, hd(0, .012f, .083f), hd(0, -.018f, .094f), .0105f, .0145f); ball(FACE, hd(0, .036f, .066f), headR, hr(.048f, .012f, .021f)); ball(FACE, hd(0, -.092f, .056f), headR, hr(.022f, .017f, .02f)); for (int i = -1; i < 2; i += 2) { ball(FACE, hd(i * .078f, -.002f, -.004f), headR, hr(.01f, .024f, .016f)); Prim& e = ball(FACE, hd(i * .035f, .013f, .096f), headR, hr(.02f, .013f, .016f)); e.cut = true; e.k = .012f; }
  rc(FACE, ch(0, .38f, -.005f), hd(0, -.05f, -.02f), W ? .047f : .06f, W ? .043f : .054f);
  if (w.beard) { group(hair, .03f); ball(HAIR, hd(0, -.078f, .045f), headR, hr(.056f, .045f + w.beard * .012f, .048f)); if (w.beard > 1) ball(HAIR, hd(0, -.13f, .055f), headR, hr(.036f, .06f, .03f)); rc(HAIR, hd(-.026f, -.046f, .094f), hd(.026f, -.046f, .094f), .011f, .011f); for (int i = -1; i < 2; i += 2) rc(HAIR, hd(i * .068f, .0f, .018f), hd(i * .05f, -.07f, .04f), .017f, .024f); }
  bool covered = w.hat == HOOD || w.hat == HELM || w.hat == COIF || w.hat == KERCHIEF || w.hat == GREAT; if (w.kind == 6) covered = true;
  if (!covered) { group(hair, .035f); ball(HAIR, hd(0, .042f, -.022f), headR, hr(.086f, .086f, .094f)); Prim& c = ball(HAIR, hd(0, -.005f, .1f), headR, hr(.064f, .062f, .062f)); c.cut = true; c.k = .02f;
    if (W) { for (int i = -1; i < 2; i += 2) { rc(HAIR, hd(i * .07f, .04f, .02f), hd(i * .088f, -.08f, .0f), .03f, .036f); rc(HAIR, hd(i * .086f, -.08f, .0f), hd(i * .082f, -.17f, .012f), .036f, .026f); } rc(HAIR, hd(0, .02f, -.075f), hd(0, -.15f, -.07f), .06f, .062f); rc(HAIR, hd(-.05f, -.13f, -.06f), hd(-.045f, -.21f, -.05f), .04f, .024f); rc(HAIR, hd(.05f, -.13f, -.06f), hd(.045f, -.21f, -.05f), .04f, .024f); } else ball(HAIR, hd(0, -.02f, -.05f), headR, hr(.076f, .06f, .056f)); }
  auto open = [&](F w0, F h0) { Prim& c = ball(CLOTH, hd(0, -.012f, .1f), headR, hr(w0, h0, .085f)); c.cut = true; c.k = .015f; };
  if (w.hat == STRAWHAT) { group(rgb(0xd8b568), .012f); M r = headR * pitch(-.08f); skirt(STRAW, hd(0, .068f, -.01f), r, .022f, v(0, 0, 0), .1f, .11f, .215f, .225f, .03f, 5); ball(STRAW, hd(0, .09f, -.012f), r, hr(.086f, .078f, .094f)); group(TEAM); skirt(CLOTH, hd(0, .1f, -.012f), r, .032f, v(0, 0, 0), .097f, .105f, .1f, .108f, 0, 0); }
  if (w.hat == HOOD) { group(S ? TEAM2 : TEAM, .03f); ball(CLOTH, hd(0, .014f, -.018f), headR, hr(.104f, .122f, .118f)); rc(CLOTH, hd(0, .07f, -.09f), hd(0, .0f, -.17f), .045f, .016f); open(.066f, .09f); K = .05f; skirt(CLOTH, ch(0, .47f, -.0f), Rc, .15f, v(0, 0, 0), .085f, .09f, W ? .18f : .215f, .165f, .05f, 7); }
  if (w.hat == COIF || w.hat == KERCHIEF) { group(w.hat == COIF ? rgb(0xe8e1d0) : TEAM, .03f); ball(CLOTH, hd(0, .022f, -.022f), headR, hr(.096f, .108f, .108f)); open(.068f, .09f); if (w.hat == KERCHIEF) { rc(CLOTH, hd(0, -.05f, -.09f), hd(.02f, -.2f, -.11f), .042f, .02f); rc(CLOTH, hd(0, -.05f, -.09f), hd(-.05f, -.18f, -.1f), .036f, .014f); } }
  if (w.hat == CAP) { group(TEAM, .025f); ball(CLOTH, hd(0, .075f, -.016f), headR, hr(.098f, .058f, .104f)); skirt(CLOTH, hd(0, .078f, -.012f), headR, .034f, v(0, 0, 0), .098f, .108f, .102f, .112f, 0, 0); }
  if (w.hat == LCAP) { group(rgb(0x6b4527), .02f); ball(LEATHER, hd(0, .055f, -.014f), headR, hr(.092f, .078f, .102f)); group(steel, .004f); skirt(STEEL, hd(0, .062f, -.01f), headR, .022f, v(0, 0, 0), .1f, .11f, .102f, .112f, 0, 0); rc(STEEL, hd(0, .135f, -.01f), hd(0, .06f, .088f), .011f, .011f); }
  if (w.hat == BAND) { group(TEAM, .01f); skirt(CLOTH, hd(0, .062f, -.008f), headR, .032f, v(0, 0, 0), .098f, .11f, .1f, .112f, 0, 0); rc(CLOTH, hd(0, .045f, -.105f), hd(.03f, -.05f, -.15f - (walk ? .03f : 0)), .018f, .012f); rc(CLOTH, hd(0, .045f, -.105f), hd(-.025f, -.09f, -.14f), .018f, .01f); }
  if (w.hat == GREAT) { // a bucket of a helm, with a gold cross round the eye slit and a plume
    group(rgb(0x747d84), .04f); skirt(MAIL, ch(0, .48f, 0), Rc, .15f, v(0, 0, 0), .09f, .095f, .205f, .16f, .03f, 7);
    group(rgb(0xa8b2b9), .02f); skirt(STEEL, hd(0, .09f, .005f), headR, .25f, v(0, 0, 0), .112f, .128f, .118f, .134f, 0, 0); ball(STEEL, hd(0, .082f, .004f), headR, hr(.101f, .062f, .116f)); { Prim& c = box(STEEL, hd(0, .012f, .13f), headR, v(.078f, .0085f, .04f), 0); c.cut = true; c.k = .002f; }
    group(rgb(0x17130f), 0); skirt(PLAIN, hd(0, .05f, .005f), headR, .08f, v(0, 0, 0), .1f, .116f, .1f, .116f, 0, 0); group(gold, 0); box(GOLD, hd(0, -.045f, .122f), headR, v(.0095f, .058f, .006f), .004f); for (F y : {.03f, -.007f}) skirt(GOLD, hd(0, y, .005f), headR, .011f, v(0, 0, 0), .1185f, .1345f, .119f, .135f, 0, 0);
    group(TEAM * 1.25f, .035f); const F sway = walk ? .03f * sinf(t * 2) : 0; for (int i = 0; i < 6; i++) { F u = i / 5.f; ball(HAIR, hd(sway * u, .165f + .055f * sinf(u * 2.6f) - u * u * .09f, .05f - u * .24f), headR * pitch(-u), hr(.024f, .05f - u * .012f, .042f)); } }
  if (w.hat == FEATHER) { group(TEAM, .025f); ball(CLOTH, hd(0, .078f, -.016f), headR * roll(.18f), hr(.115f, .05f, .115f)); skirt(CLOTH, hd(0, .07f, -.012f), headR, .03f, v(0, 0, 0), .098f, .108f, .102f, .112f, 0, 0); group(rgb(0xf2ead6), .02f); V q = hd(.085f, .08f, .03f); for (int i = 1; i <= 5; i++) { F u = i / 5.f; V n = hd(.085f + .035f * u, .08f + .2f * sinf(u * 1.7f), .03f - .2f * u * u); rc(HAIR, q, n, .02f + .012f * sinf(u * 3), .012f + .014f * sinf(u * 3)); q = n; } }
  if (w.hat == TONSURE) { group(skin, .01f); ball(FACE, hd(0, .076f, -.026f), headR, hr(.064f, .06f, .066f)); group(body, .04f); K = .05f; skirt(CLOTH, ch(0, .47f, 0), Rc, .13f, v(0, 0, 0), .085f, .09f, .2f, .16f, .05f, 7); ball(CLOTH, ch(0, .43f, -.12f), Rc, v(.12f, .1f, .07f)); rc(CLOTH, ch(0, .4f, -.15f), ch(0, .22f, -.17f), .06f, .02f); }
  if (w.hat == HELM) { group(rgb(0x747d84), .03f); ball(MAIL, hd(0, .0f, -.014f), headR, hr(.1f, .115f, .108f)); { Prim& c = ball(MAIL, hd(0, -.012f, .1f), headR, hr(.06f, .072f, .08f)); c.cut = true; c.k = .012f; } K = .04f; skirt(MAIL, ch(0, .47f, 0), Rc, .13f, v(0, 0, 0), .08f, .085f, .2f, .155f, .03f, 7);
    group(rgb(0x949da4), .01f); ball(STEEL, hd(0, .055f, -.012f), headR, hr(.102f, .108f, .115f)); { Prim& c = box(STEEL, hd(0, -.05f, 0), headR, v(.2f, .098f, .2f), 0); c.cut = true; c.k = .002f; } rc(STEEL, hd(0, .06f, .115f), hd(0, -.022f, .122f), .012f, .013f); group(gold); skirt(GOLD, hd(0, .062f, -.01f), headR, .024f, v(0, 0, 0), .113f, .127f, .115f, .129f, 0, 0); }
  if (w.hat == KETTLE) { group(TEAM2, .03f); ball(CLOTH, hd(0, .0f, -.018f), headR, hr(.1f, .115f, .112f)); open(.064f, .085f); K = .05f; skirt(CLOTH, ch(0, .47f, 0), Rc, .15f, v(0, 0, 0), .085f, .09f, .215f, .165f, .05f, 7); group(rgb(0x8d969d), .015f); skirt(STEEL, hd(0, .075f, -.008f), headR, .026f, v(0, 0, 0), .11f, .12f, .19f, .2f, 0, 0); ball(STEEL, hd(0, .088f, -.01f), headR, hr(.098f, .086f, .106f)); }

  // ---- what they hold ----
  auto haft = [&](V a, V d, F back, F fwd, F r) { group(wood); rc(WOOD, a - d * back, a + d * fwd, r, r); };
  if (anim == HUNT || w.kind == 5) { V h = hand[1]; bool on = act; V fwd = on ? (MOUNT ? yaw(ACROSS) * v(0, 0, 1) : v(0, 0, 1)) : norm(v(.25f, .05f, 1)), u = on ? v(0, 1, 0) : norm(v(.0f, 1, .06f)); F H = MOUNT ? .62f : w.kind == 5 ? .84f : .56f, bd = w.kind == 5 ? .2f : .16f, e = bd + draw * .1f; h = h + norm(wr[1] - el[1]) * .04f; group(rgb(0x9c6a35), .01f); V q = h; for (int s = -1; s < 2; s += 2) { q = h; for (int i = 1; i <= 5; i++) { F k = i / 5.f; V n = h + u * (s * H * k * (1 - draw * .06f)) - fwd * (e * k * k); rc(WOOD, q, n, mix(.02f, .011f, k - .2f), mix(.02f, .011f, k)); q = n; } }
    group(rgb(0xe9e0c8)); V nock = on && f < 5 ? hand[0] + norm(wr[0] - el[0]) * .06f : h - fwd * e; for (int s = -1; s < 2; s += 2) rc(PLAIN, h + u * (s * H * (1 - draw * .06f)) - fwd * e, nock, .0055f, .0055f); if (on && f < 5) { group(rgb(0xcdb07a)); rc(PLAIN, nock, h + fwd * .12f, .008f, .008f); group(steel); rc(STEEL, h + fwd * .11f, h + fwd * .19f, .018f, .002f); } }
  if (w.kind == 5 || w.kind == 6) { V a = ch(.1f, .42f, -.16f), b = ch(-.06f, .06f, -.17f); group(rgb(0x7a4c28)); rc(LEATHER, b, a, .05f, .058f); group(rgb(0xece2ca), 0); for (int i = 0; i < 5; i++) { V o = Rc * v((i - 2) * .02f, 0, (i % 2) * .024f - .012f), d = norm(a - b); rc(PLAIN, a + o, a + o + d * .15f, .007f, .007f); box(PLAIN, a + o + d * .13f, along(d, v(1, 0, 0)), v(.004f, .035f, .017f), .003f).c = i % 2 ? TEAM : rgb(0xece2ca); } }
  if (w.kind == 6) { V d = dir, side = norm(cross(v(0, 1, 0), d)), u = cross(d, side); group(wood, .01f); rc(WOOD, grip - d * .3f - u * .03f, grip + d * .1f, .034f, .026f); rc(WOOD, grip + d * .1f, grip + d * .44f, .026f, .024f); group(rgb(0x868f96), .01f); V o = grip + d * .43f + u * .01f; bool cocked = !(act && f >= 5); for (int s = -1; s < 2; s += 2) { V q = o; for (int i = 1; i <= 4; i++) { F k = i / 4.f; V n = o + side * (s * .34f * k) - d * (.13f * k * k); rc(STEEL, q, n, .018f, .014f); q = n; } } group(rgb(0xe9e0c8)); V nut = cocked ? grip + d * .16f + u * .03f : o - d * .12f + u * .02f; for (int s = -1; s < 2; s += 2) rc(PLAIN, o + side * (s * .34f) - d * .13f, nut, .006f, .006f); if (cocked) { rc(PLAIN, nut, o + d * .06f + u * .02f, .009f, .009f); group(steel); rc(STEEL, o + d * .05f + u * .02f, o + d * .12f + u * .02f, .018f, .003f); } }
  if (anim == CHOP || w.kind == 3) { bool war = w.kind == 3; V d = dir, b = war && !act ? norm(v(.1f, -.2f, 1) - d * dot(v(.1f, -.2f, 1), d)) : norm(cross(v(1, 0, 0), d)) ; if (act && dot(b, v(0, -1, .3f)) < 0 && up < .5f) b = b * -1; F L = war ? .62f : .52f, back = war && !act ? .5f : .16f; if (war && !act) L = .42f; haft(grip, d, back, L, .018f); V e = grip + d * (L - .06f); M r = along(d, b); group(rgb(war ? 0x8f989e : 0x9aa3a9), .02f); box(STEEL, e, r, v(.02f, .045f, .035f), .006f); F s = war ? 1.55f : 1; for (int i = -6; i <= 6; i++) { F u = i / 6.f; box(STEEL, e + b * (.07f * s) + d * (u * .05f * s), r * pitch(u * -.34f), v(.004f, .008f * s, (.074f - .010f * u * u) * s), .005f); } }
  if (anim == STAB) { V d = dir, b = norm(cross(v(1, 0, 0), d)); group(rgb(0x4a2d1a)); rc(LEATHER, grip - d * .07f, grip + d * .05f, .019f, .019f); group(gold, .004f); ball(GOLD, grip - d * .085f, I, v(.024f, .024f, .024f)); rc(GOLD, grip + d * .055f - v(.05f, 0, 0), grip + d * .055f + v(.05f, 0, 0), .012f, .012f); group(rgb(0xb9c2c8)); box(STEEL, grip + d * .19f, along(d, b), v(.02f, .13f, .004f), .003f); rc(STEEL, grip + d * .3f, grip + d * .4f, .017f, .003f); }
  if (anim == FORK) { haft(grip, dir, .42f, .86f, .017f); V e = grip + dir * .86f, x = v(1, 0, 0); group(rgb(0x868f95), .008f); rc(STEEL, e - dir * .06f, e, .022f, .016f); rc(STEEL, e - x * .085f, e + x * .085f, .014f, .014f); for (int i = -1; i < 2; i++) rc(STEEL, e + x * (i * .085f), e + x * (i * .1f) + dir * .27f + v(0, .02f, 0), .013f, .004f); }
  if (anim == MINE) { haft(grip, dir, .16f, .6f, .018f); V e = grip + dir * .56f, b = norm(cross(v(1, 0, 0), dir)); group(rgb(0x8f989e), .015f); for (int s = -1; s < 2; s += 2) { rc(STEEL, e, e + b * (s * .15f) - dir * .02f, .026f, .02f); rc(STEEL, e + b * (s * .15f) - dir * .02f, e + b * (s * .28f) - dir * .09f, .02f, .006f); } }
  if (anim == HOE) { haft(grip, dir, .3f, .92f, .016f); V b = norm(v(0, -1, -.25f) - dir * dot(v(0, -1, -.25f), dir)); group(rgb(0x858e94), .01f); V e = grip + dir * .92f; rc(STEEL, e - dir * .04f, e + b * .05f, .018f, .014f); box(STEEL, e + b * .12f, along(b, dir), v(.075f, .06f, .005f), .004f); }
  if (GUN) { V d = dir, side = norm(cross(v(0, 1, 0), d)), u = cross(d, side); group(rgb(0x7a4a26), .02f); rc(WOOD, grip - d * .36f - u * .075f, grip - d * .08f - u * .02f, .062f, .04f); rc(WOOD, grip - d * .08f - u * .02f, grip + d * .62f - u * .012f, .04f, .03f); group(rgb(0x59626a), .008f); rc(STEEL, grip + u * .03f, grip + d * .95f + u * .03f, .034f, .028f); rc(STEEL, grip + d * .95f + u * .03f, grip + d * 1.06f + u * .03f, .03f, .056f); group(gold, 0); for (F k : {.2f, .52f, .92f}) rc(GOLD, grip + d * k + u * .01f, grip + d * (k + .03f) + u * .01f, .047f, .047f); group(rgb(0x3b3630), .006f); rc(STEEL, grip + side * .045f + u * .02f, grip + side * .05f + u * .11f - d * .06f, .014f, .012f); }
  if (anim == HAMMER) { haft(grip, dir, .1f, .3f, .017f); group(rgb(0x7d868c), 0); box(STEEL, grip + dir * .3f, along(dir, v(0, sinf(ang - PI / 2), cosf(ang - PI / 2))), v(.036f, .036f, .075f), .008f); group(rgb(0xb48a55)); rc(WOOD, v(.08f, 0, .5f), v(.08f, 1.2f, .5f), .04f, .04f); }
  if (w.kind == 2) { V d = dir, b = norm(cross(v(1, 0, 0), d)); M r = along(d, b); group(rgb(0x5a3820), 0); rc(LEATHER, grip - d * .08f, grip + d * .04f, .018f, .018f); group(gold, .005f); ball(GOLD, grip - d * .1f, I, v(.028f, .028f, .028f)); rc(GOLD, grip + d * .055f - b * .1f, grip + d * .055f + b * .1f, .016f, .016f); group(rgb(0xb3bcc2), .004f); box(STEEL, grip + d * .4f, r, v(.006f, .34f, .024f), .004f); K = .03f; for (int i = 0; i < 6; i++) box(STEEL, grip + d * (.74f + i * .018f), r, v(.004f, .012f, .022f - i * .0038f), .003f);
    group(TEAM); V sc = hand[1] + norm(v(.45f, 0, 1)) * .085f + v(.02f, -.03f, 0); M sr = yaw(act ? .5f : .62f) * pitch(-.06f); Prim& p = push(SHIELD, BLAZON, sc, sc, sr, {}, 0, 0); p.rad = .42f; group(steel); ball(STEEL, sc + sr * v(0, .03f, .02f), sr, v(.034f, .034f, .022f)); }
  if (w.kind == 4) { V h = hand[0] + norm(wr[0] - el[0]) * .06f; bool go = act && f < 5; F a = f * 1.35f; V e = go ? h + v(cosf(a) * .36f, .06f, sinf(a) * .36f) : act ? h + norm(v(.05f, .15f, 1)) * .4f : h + v(0, -.34f, walk ? sinf(t) * .1f : .02f); group(rgb(0xcbb488)); rc(PLAIN, h, e, .009f, .009f); if (!act || go) { group(rgb(0x8c8577)); ball(SACK, e, I, v(.042f, .038f, .042f)); } group(rgb(0x7a4c28)); ball(LEATHER, waist + Rp * v(.17f, -.1f, .04f), Rp, v(.065f, .085f, .075f)); group(TEAM, .04f); skirt(CLOTH, ch(0, .47f, 0), Rc, .15f, v(0, 0, 0), .08f, .085f, .215f, .17f, .05f, 7); }
  if (w.kind == 3) { group(rgb(0x5d3a20), .01f); for (int i = -1; i < 2; i += 2) { V q = ch(i * .15f, .36f, .09f); for (int k = 1; k <= 4; k++) { F u = k / 4.f; V n = ch(i * (.15f - .27f * u), .36f - .32f * u, .09f + .055f * sinf(u * 2.6f)); rc(LEATHER, q, n, .019f, .019f); q = n; } }
    group(rgb(0x7a6248), .03f); for (int i = 0; i < 7; i++) { F a = -1.5f + i * .5f; ball(HAIR, ch(sinf(a) * .19f, .4f, cosf(a) * .1f - .02f), Rc, v(.062f, .05f, .06f)); } }
  if (w.kind == 7) { V d = dir, b = norm(cross(v(1, 0, 0), d)); M r = along(d, b); group(rgb(0x4a2d1a), 0); rc(LEATHER, grip - d * .2f, grip + d * .06f, .019f, .02f); group(gold, .005f); ball(GOLD, grip - d * .23f, I, v(.034f, .034f, .034f)); rc(GOLD, grip + d * .075f - b * .16f, grip + d * .075f + b * .16f, .018f, .013f); group(rgb(0xc0c9cf), .004f); box(STEEL, grip + d * .56f, r, v(.008f, .47f, .034f), .004f); K = .03f; for (int i = 0; i < 6; i++) box(STEEL, grip + d * (1.03f + i * .022f), r, v(.005f, .015f, .032f - i * .0055f), .003f); }
  if (w.kind == 8) { const M r = Rc * pitch(.3f); const V top = waist + Rc * v(0, .1f, .33f), ax = r * v(0, 1, 0); const F R = .19f, H = .27f; // the drum, its cords and strap
    group(TEAM * 1.15f, 0); skirt(CLOTH, top, r, H, v(0, 0, 0), R, R, R, R, 0, 0); group(rgb(0xefe4c8), 0); skirt(PLAIN, top + ax * .012f, r, .02f, v(0, 0, 0), R * .95f, R * .95f, R * .95f, R * .95f, 0, 0); group(gold, 0); for (F y : {.006f, -H + .024f}) skirt(GOLD, top + ax * y, r, .034f, v(0, 0, 0), R * 1.06f, R * 1.06f, R * 1.06f, R * 1.06f, 0, 0);
    group(rgb(0xf0e7d0), 0); for (int i = 0; i < 16; i++) { F a = i * PI / 8, a2 = a + PI / 8, y1 = i & 1 ? -.03f : -H + .03f, y2 = i & 1 ? -H + .03f : -.03f; rc(PLAIN, top + r * v(sinf(a) * R * 1.03f, y1, cosf(a) * R * 1.03f), top + r * v(sinf(a2) * R * 1.03f, y2, cosf(a2) * R * 1.03f), .009f, .009f); }
    group(rgb(0x5d3a20), .01f); { V q = top + r * v(R, -.02f, 0); for (V n : {ch(.15f, .3f, .1f), ch(.13f, .42f, .0f), ch(.0f, .36f, -.1f), ch(-.15f, .12f, -.03f), top + r * v(-R, -.02f, 0)}) { rc(LEATHER, q, n, .017f, .017f); q = n; } }
    if (anim != FALL) for (int i = 0; i < 2; i++) { V h = hand[i] + norm(wr[i] - el[i]) * .05f, e = h + norm(v(i ? -.35f : .35f, anim == FIGHT ? (hand[i].y - 1.25f) * 2.2f : -.25f, .8f)) * .24f; group(rgb(0xb98a50), .01f); rc(WOOD, h, e, .013f, .013f); ball(WOOD, e, I, v(.026f, .026f, .026f)); } }
  if (w.kind == 10) { const bool lost = anim == FALL; if (!lost) { haft(grip, dir, act ? .7f : .62f, act ? .95f : 1.42f, .018f); V e = grip + dir * (act ? .95f : 1.42f); group(steel, .006f); rc(STEEL, e - dir * .05f, e + dir * .03f, .024f, .02f); box(STEEL, e + dir * .12f, along(dir, v(1, 0, .2f)), v(.034f, .06f, .005f), .004f); rc(STEEL, e + dir * .16f, e + dir * .26f, .024f, .003f); group(TEAM * 1.2f, .02f); for (int i = 0; i < 5; i++) { const F u = i / 4.f; ball(CLOTH, e - dir * (.17f + .01f * i) + v(-.02f * i, .012f * sinf(u * 5 + t), -.05f - .062f * i), I, v(.012f, .068f * (1 - u * .72f), .045f)); } }
    group(rgb(0x7a4c28)); rc(LEATHER, ch(-.15f, .38f, .1f), ch(.15f, .05f, .13f), .022f, .022f); group(TEAM * .8f, .05f); skirt(CLOTH, ch(0, .47f, 0), Rc, .13f, v(0, 0, 0), .08f, .085f, .21f, .165f, .05f, 7); }
  if (w.kind == 11) { const bool has = anim != FALL && !(act && f >= 5); auto dart = [&](V c, V d, F l) { group(wood); rc(WOOD, c - d * l, c + d * l, .016f, .016f); group(steel, .004f); rc(STEEL, c + d * (l - .03f), c + d * (l + .04f), .024f, .026f); rc(STEEL, c + d * (l + .04f), c + d * (l + .22f), .028f, .003f); group(TEAM * 1.15f); rc(CLOTH, c - d * .06f, c + d * .1f, .023f, .023f); };
    if (has) dart(grip + dir * (act ? .1f : .05f), dir, .68f); const V a = ch(.13f, .5f, -.16f), b = ch(-.1f, -.02f, -.19f), d = norm(a - b); for (int i = 0; i < 3; i++) dart(mix(a, b, .45f) + Rc * v((i - 1) * .05f, 0, (i % 2) * -.035f), norm(d + Rc * v((i - 1) * .07f, 0, 0)), .5f); group(rgb(0x6b4527), .01f); rc(LEATHER, mix(a, b, .5f) - d * .15f, mix(a, b, .5f) + d * .06f, .068f, .074f);
    if (anim != FALL) { const V n = norm(act ? v(.5f, .1f, 1) : v(.62f, .05f, 1)), c = hand[1] + n * .08f; const M R = along(n, v(0, 1, 0)); group(TEAM * 1.05f, .01f); skirt(CLOTH, c + n * .03f, R, .05f, v(0, 0, 0), .2f, .2f, .2f, .2f, 0, 0); group(rgb(0xe6d9b8), 0); skirt(CLOTH, c + n * .04f, R, .05f, v(0, 0, 0), .11f, .11f, .11f, .11f, 0, 0); group(steel, .004f); ball(STEEL, c + n * .04f, R, v(.05f, .035f, .05f)); for (int i = 0; i < 12; i++) { const F p = i * PI / 6, q = p + PI / 6; rc(STEEL, c + R * v(cosf(p) * .2f, .01f, sinf(p) * .2f), c + R * v(cosf(q) * .2f, .01f, sinf(q) * .2f), .016f, .016f); } } }
  if (w.kind == 12 && anim != FALL) { const F back = .62f, fwd = act ? 1.85f : 1.72f; group(rgb(0xe6d9b8), 0); rc(WOOD, grip - dir * back, grip + dir * fwd, .034f, .02f); group(TEAM * 1.15f, 0); for (F u : {.34f, .78f, 1.22f}) rc(CLOTH, grip + dir * u, grip + dir * (u + .2f), .036f - u * .007f, .035f - u * .007f); group(steel, .006f); rc(STEEL, grip + dir * .13f, grip + dir * .07f, .05f, .1f); { const V e = grip + dir * fwd; rc(STEEL, e - dir * .05f, e + dir * .04f, .028f, .03f); rc(STEEL, e + dir * .04f, e + dir * .24f, .03f, .003f); }
    group(TEAM * 1.2f, .02f); for (int i = 0; i < 6; i++) { const F u = i / 5.f; ball(CLOTH, grip + dir * (fwd - .16f - .012f * i) + v(-.02f * i, .014f * sinf(u * 5 + t) - .01f * i, 0) + norm(v(0, act ? -.5f : 0, -1)) * (.05f + .066f * i), I, v(.012f, .085f * (1 - u * .7f), .05f)); }
    group(TEAM); const V sc = hand[1] + norm(v(.6f, 0, 1)) * .085f; Prim& p = push(SHIELD, BLAZON, sc, sc, yaw(.75f) * pitch(-.06f), {}, 0, 0); p.rad = .42f; }
  if (w.kind == 9 && anim != FALL) { V h = hand[0] + norm(wr[0] - el[0]) * .05f, d = norm(v(0, 1, .04f)); F low = h.y - .02f; group(rgb(0x7a5230), 0); rc(WOOD, h - d * low, h + d * .72f, .02f, .018f); group(gold, .008f); V e = h + d * .72f; rc(GOLD, e, e + d * .2f, .02f, .018f); rc(GOLD, e + d * .11f - v(.085f, 0, 0), e + d * .11f + v(.085f, 0, 0), .018f, .018f); ball(GOLD, e, I, v(.034f, .034f, .034f)); }
  auto basket = [&](V c, F s, int m, V col) { group(rgb(0xa87a42), 0); Prim& b = skirt(WICKER, c + v(0, .0f, 0), I, .15f * s, v(0, 0, 0), .17f * s, .15f * s, .125f * s, .11f * s, 0, 0); (void)b; group(rgb(0xc2935a)); for (int i = 0; i < 12; i++) { F a = i * PI / 6, a2 = a + PI / 6; rc(WICKER, c + v(sinf(a) * .17f * s, 0, cosf(a) * .15f * s), c + v(sinf(a2) * .17f * s, 0, cosf(a2) * .15f * s), .016f * s, .016f * s); }
    group(col, .004f); for (int i = 0; i < 16; i++) { F a = i * 2.4f, q = sqrtf(i / 16.f) * .125f * s; V o = c + v(sinf(a) * q, .022f + (.13f * s - q) * .35f, cosf(a) * q); if (m == BERRY) ball(BERRY, o, I, v(.032f, .03f, .032f)); else rc(GRAIN, o, o + v(sinf(a) * .05f, .2f, cosf(a) * .05f), .009f, .021f); } };
  if (anim == C_GRAIN) basket(v(0, 1.06f, .37f), 1.1f, GRAIN, rgb(0xdcb24a)); if (anim == C_BERRY) basket(v(0, 1.06f, .37f), 1.1f, BERRY, rgb(0x9c1f3c));
  if (anim == PICK) basket(v(-.16f, .2f, .42f), .95f, BERRY, rgb(0x9c1f3c));
  if (anim == BUTCHER) { group(rgb(0xc9d0d5)); rc(STEEL, wr[0] + v(0, -.02f, .06f), wr[0] + v(.02f, -.06f, .22f), .014f, .006f); }
  if (anim == C_WOOD) { group(rgb(0x6d4a2d), 0); V o = v(-.2f, 1.62f, .04f); for (int i = 0; i < 4; i++) { V q = o + v((i % 2) * .1f - .08f, (i / 2) * .085f + (i % 2) * .01f, (i * 7 % 3) * .03f); rc(LOG, q - v(0, .05f, .46f), q + v(0, .05f, .46f), .05f, .046f); } }
  if (anim == C_GOLD) { group(rgb(0xb0915c), .06f); ball(SACK, ch(-.02f, .2f, -.27f), Rc, v(.19f, .24f, .17f)); rc(SACK, ch(-.04f, .38f, -.2f), ch(-.1f, .44f, .02f), .08f, .035f); if (STONES) { for (int i = 0; i < 4; i++) { group(rgb(i % 2 ? 0xb9b6ac : 0x9fa0a0), 0); box(PLAIN, ch(-.15f + i * .085f, .45f + (i % 2) * .05f, -.24f - (i % 3) * .035f), Rc * roll(i * .7f - .9f), v(.06f, .05f, .055f), .012f); } } else { group(gold); for (int i = 0; i < 4; i++) ball(GOLD, ch(-.12f + i * .06f, .43f + (i % 2) * .02f, -.22f - (i % 3) * .03f), Rc, v(.035f, .03f, .035f)); } }
  if (anim == C_MEAT) { group(rgb(0x8f342c), .05f); ball(MEAT, v(-.2f, 1.64f, -.08f), pitch(PI / 2 + .1f), v(.1f, .22f, .1f)); ball(MEAT, v(-.2f, 1.62f, -.22f), I, v(.11f, .1f, .13f)); group(rgb(0xe9dcc2), .01f); rc(PLAIN, v(-.2f, 1.62f, .08f), v(-.21f, 1.6f, .32f), .026f, .022f); ball(PLAIN, v(-.21f, 1.6f, .33f), I, v(.036f, .034f, .03f)); }
  if (anim == FALL) { const M R = yaw(.3f * gone) * pitch(-BACK[f]); const V o = v(0, .2f * sinf(BACK[f]) * gone, .75f * gone * gone); move(0, R, o); headC = R * headC + o; headR = R * headR; }
  finish();
}

// ---- animals ----
static void move(size_t from, M r, V o) { for (size_t i = from; i < P.size(); i++) { Prim& p = P[i]; p.a = r * p.a + o; p.b = p.t == SKIRT ? r * p.b : r * p.b + o; p.mid = r * p.mid + o; p.R = r * p.R; } }
enum { STAG, DOE, GOAT };
// Four legs, z forwards. pace: 0 standing, 1 walking, 2 bounding. down: 0 head up .. 1 grazing. t runs through a stride.
static void beast(int kind, int pace, F t, F down, F look, bool limp = false) {
  const bool goat = kind == GOAT; const F k = goat ? .74f : kind == DOE ? .92f : 1; const V coat = rgb(goat ? 0xc9b998 : kind == DOE ? 0x866547 : 0x6e4b31), pale = rgb(goat ? 0xe4d9c0 : 0xb99e78), dark = rgb(goat ? 0x6d5a43 : 0x55331f), horn = rgb(goat ? 0x5d4d3b : 0x8c7350), hoof = rgb(0x2a211a); const size_t from = P.size();
  F bob = pace == 2 ? .09f * sinf(t + .9f) + .05f : pace ? .012f * sinf(2 * t) : 0, tip = pace == 2 ? .15f * sinf(t - .4f) : 0; const M B = pitch(tip); const V c = v(0, .98f + bob, 0); auto at = [&](F x, F y, F z) { return c + B * v(x, y, z); };
  group(coat, .16f, pale); ball(FUR, at(0, .0f, .27f), B, v(goat ? .19f : .2f, .27f, .3f)); ball(FUR, at(0, .02f, -.05f), B, v(goat ? .22f : .19f, .235f, .4f)); ball(FUR, at(0, .03f, -.38f), B, v(.19f, .245f, .26f));
  // neck and head
  const M H = yaw(look) * pitch(goat ? mix(.42f, 1.0f, down) : mix(.32f, 1.15f, down)); V n0 = at(0, .1f, .47f), h = mix(at(look * .15f, goat ? .52f : .62f, goat ? .72f : .74f), v(look * .2f, .24f, 1.02f), down); if (pace == 2) h = h + v(0, -.08f, .12f); auto hd = [&](F x, F y, F z) { return h + H * v(x, y, z); };
  K = .16f; rc(FUR, n0, mix(n0, h, .5f) + v(0, .03f * (1 - down), 0), kind == STAG ? .2f : .165f, kind == STAG ? .135f : .105f); rc(FUR, mix(n0, h, .5f) + v(0, .03f * (1 - down), 0), hd(0, -.02f, -.03f), kind == STAG ? .135f : .105f, .085f); K = .05f;
  ball(FUR, hd(0, .01f, .01f), H, v(.088f, .095f, .12f)); rc(FUR, hd(0, -.005f, .08f), hd(0, -.045f, .27f), .073f, .046f);
  // legs: upper part, joint, cannon bone and hoof
  V ends[4]; K = .07f;   for (int i = 0; i < 4; i++) { const bool front = i < 2; const F s = i & 1 ? 1 : -1; F ph = t + (pace == 2 ? (front ? 2.7f : 0) + (s > 0 ? .5f : 0) : (front ? PI * .5f : 0) + (s > 0 ? PI : 0)), swing = pace == 2 ? .42f : pace ? .2f : 0, lift = pace == 2 ? .26f : .1f; V hip = at(s * .12f, front ? -.1f : -.02f, front ? .36f : -.42f);
    V foot = v(s * .1f, .05f + (pace ? max(0.f, cosf(ph)) * lift + (pace == 2 ? max(0.f, bob) * .8f : 0) : 0), (front ? .38f : -.5f) + sinf(ph) * swing + (pace ? 0 : s * (front ? .05f : -.07f))); if (limp) foot = v(s * .12f, .16f, (front ? .62f : -.72f) + s * .05f); V e, j = bend(hip, foot, front ? .44f : .47f, front ? .42f : .5f, front ? v(0, 0, 1) : v(0, 0, -1), &e);
    ends[i] = e; rc(FUR, hip, j, front ? .088f : .115f, front ? .046f : .05f); rc(FUR, j, e, front ? .044f : .047f, .029f); }
  group(hoof, .01f); for (V e : ends) rc(LEATHER, e, e + v(0, -.045f, .035f), .034f, .038f);
  group(hoof, .01f); ball(BERRY, hd(0, -.035f, .305f), H, v(.034f, .026f, .022f)); for (int s = -1; s < 2; s += 2) ball(BERRY, hd(s * .073f, .025f, .085f), H, v(.015f, .017f, .02f));
  group(coat, .02f, pale); for (int s = -1; s < 2; s += 2) { V d = norm(v(s * 1.f, goat ? -.25f : .45f, -.35f)); ball(FUR, hd(s * .12f, .05f, -.03f) + H * d * .03f, H * along(d, v(0, 0, 1)), v(.042f, .1f, .018f)); }
  if (kind == STAG) { group(horn, .012f); for (int s = -1; s < 2; s += 2) { V a = hd(s * .045f, .085f, -.03f), b = hd(s * .17f, .3f, -.17f), c2 = hd(s * .28f, .55f, -.16f), e = hd(s * .22f, .76f, -.04f); rc(PLAIN, a, b, .024f, .021f); rc(PLAIN, b, c2, .021f, .017f); rc(PLAIN, c2, e, .017f, .007f); rc(PLAIN, a + (b - a) * .15f, hd(s * .08f, .22f, .14f), .016f, .006f); rc(PLAIN, b, hd(s * .2f, .42f, .04f), .015f, .006f); rc(PLAIN, c2, hd(s * .4f, .7f, -.2f), .014f, .006f); rc(PLAIN, mix(b, c2, .6f), hd(s * .34f, .5f, .02f), .013f, .006f); } }
  if (goat) { group(horn, .01f); for (int s = -1; s < 2; s += 2) { V a = hd(s * .035f, .08f, -.01f), b = hd(s * .06f, .25f, -.09f), e = hd(s * .1f, .28f, -.27f), g = hd(s * .13f, .17f, -.38f); rc(PLAIN, a, b, .032f, .026f); rc(PLAIN, b, e, .026f, .018f); rc(PLAIN, e, g, .018f, .007f); } group(pale, .03f, pale); rc(HAIR, hd(0, -.08f, .19f), hd(0, -.26f, .15f), .034f, .008f); }
  group(goat ? coat : pale, .03f, pale); { V a = at(0, .14f, -.61f); if (goat) rc(FUR, a, a + v(0, .13f, -.1f), .045f, .025f); else ball(FUR, a + v(0, -.06f, 0), B, v(.05f, .1f, .04f)); } if (!goat) { group(pale, .06f, pale); ball(FUR, at(0, .02f, -.56f), B, v(.12f, .16f, .09f)); }
  for (size_t i = from; i < P.size(); i++) { Prim& p = P[i]; p.a = p.a * k; if (p.t != SKIRT) p.b = p.b * k; p.s = p.s * k; p.r1 *= k; p.r2 *= k; p.k *= k; p.mid = p.mid * k; p.rad *= k; } (void)dark;
}
// A town dog: trots, sniffs about, and holds his tail high.
static void hound(int pace, F t, F down, F look) {
  const V coat = rgb(0x9a6a3c), pale = rgb(0xe6d6b8), dark = rgb(0x33241a); const F bob = pace ? .015f * sinf(2 * t) : 0; const V c = v(0, .56f + bob, 0); auto at = [&](F x, F y, F z) { return c + v(x, y, z); };
  group(coat, .1f, pale); ball(FUR, at(0, 0, .17f), I, v(.13f, .165f, .19f)); ball(FUR, at(0, .02f, -.06f), I, v(.115f, .13f, .26f)); ball(FUR, at(0, .02f, -.25f), I, v(.12f, .14f, .15f));
  const M H = yaw(look) * pitch(mix(.1f, .85f, down)); const V h = mix(at(look * .1f, .28f, .42f), v(look * .15f, .2f, .6f), down); auto hd = [&](F x, F y, F z) { return h + H * v(x, y, z); };
  K = .08f; rc(FUR, at(0, .06f, .27f), hd(0, -.02f, -.04f), .105f, .078f); K = .04f; ball(FUR, hd(0, .01f, 0), H, v(.09f, .085f, .1f)); rc(FUR, hd(0, -.015f, .06f), hd(0, -.035f, .19f), .056f, .038f);
  K = .05f; for (int i = 0; i < 4; i++) { const bool front = i < 2; const F s = i & 1 ? 1 : -1, ph = t + (front ? PI * .5f : 0) + (s > 0 ? PI : 0), sw = pace == 2 ? .2f : pace ? .13f : 0; V hip = at(s * .08f, -.03f, front ? .2f : -.27f), foot = v(s * .075f, .03f + (pace ? max(0.f, cosf(ph)) * .08f : 0), (front ? .22f : -.32f) + sinf(ph) * sw), e, j = bend(hip, foot, .27f, .27f, front ? v(0, 0, -1) : v(0, 0, -1), &e); rc(FUR, hip, j, front ? .055f : .075f, .033f); rc(FUR, j, e, .032f, .026f); ball(FUR, e + v(0, -.005f, .025f), I, v(.03f, .024f, .045f)); }
  group(dark, .01f); ball(BERRY, hd(0, -.02f, .225f), H, v(.024f, .02f, .016f)); for (int s = -1; s < 2; s += 2) ball(BERRY, hd(s * .042f, .03f, .085f), H, v(.013f, .014f, .012f));
  group(rgb(0x5b3a20), .02f, rgb(0x5b3a20)); for (int s = -1; s < 2; s += 2) ball(FUR, hd(s * .092f, -.005f, -.005f), H * roll(s * .25f), v(.02f, .075f, .042f));
  group(coat, .03f, pale); const F wag = sinf(t * 2) * .1f; V a = at(0, .1f, -.37f), b = at(wag * .5f, .24f, -.46f), e = at(wag, .38f, -.42f); rc(FUR, a, b, .035f, .028f); rc(FUR, b, e, .028f, .014f); group(rgb(0x9c262b), 0); skirt(CLOTH, at(0, .18f, .335f), pitch(.95f), .035f, v(0, 0, 0), .105f, .1f, .108f, .103f, 0, 0);
}
static void hen(int pace, F t, F down) { // drawn half as big again as life, or nobody would see her
  const V coat = rgb(0xb5652c), tail = rgb(0x3d2a20), red = rgb(0xc4281f), leg = rgb(0xd9a03a); const F bob = pace ? .012f * sinf(2 * t) : 0; const M B = pitch(down * .35f); const V c = v(0, .3f + bob, 0); auto at = [&](F x, F y, F z) { return c + B * v(x, y, z); };
  group(coat, .07f, rgb(0xd99a55)); ball(FUR, at(0, 0, 0), B, v(.125f, .13f, .18f)); ball(FUR, at(0, .03f, .1f), B, v(.1f, .11f, .1f)); const V h = mix(at(0, .25f, .17f + (pace ? .03f * sinf(2 * t) : 0)), v(0, .1f, .36f), down); rc(FUR, at(0, .07f, .11f), h, .078f, .05f); ball(FUR, h, I, v(.05f, .052f, .055f));
  group(tail, .04f, tail); for (int i = -1; i < 2; i++) rc(FUR, at(i * .03f, .06f, -.14f), at(i * .06f, .24f - abs(i) * .04f, -.28f), .05f, .022f); group(rgb(0x8f4a1f), .02f, coat); for (int s = -1; s < 2; s += 2) ball(FUR, at(s * .118f, .015f, -.02f), B * pitch(.2f), v(.022f, .075f, .13f));
  group(red, .012f); for (int i = 0; i < 3; i++) ball(PLAIN, h + v(0, .058f - i * .006f, .035f - i * .034f), I, v(.011f, .026f, .019f)); ball(PLAIN, h + v(0, -.055f, .048f), I, v(.014f, .026f, .014f)); group(leg, .01f); rc(PLAIN, h + v(0, -.005f, .045f), h + v(0, -.02f, .1f), .02f, .004f);
  group(rgb(0x1b1410), 0); for (int s = -1; s < 2; s += 2) ball(BERRY, h + v(s * .046f, .012f, .018f), I, v(.01f, .011f, .01f)); group(leg, .006f); for (int s = -1; s < 2; s += 2) { F ph = t + (s > 0 ? PI : 0), z = pace ? sinf(ph) * .1f : s * .02f, y = pace ? max(0.f, cosf(ph)) * .06f : 0; V f = v(s * .055f, .015f + y, z); rc(PLAIN, at(s * .055f, -.09f, 0), f, .02f, .014f); for (int k = -1; k < 2; k++) rc(PLAIN, f, f + v(k * .04f, -.004f, .06f), .012f, .007f); }
}
// ---- wild animals, one or two for each kind of country ----
// Two pairs of legs under a body: hips at x, front and back; len is the length of a thigh and of a shin.
static void legs(const V& c, F x, F y, F front, F back, F len, F r, F t, F sw, F lift, V paw) {
  for (int i = 0; i < 4; i++) { const bool f = i < 2; const F s = i & 1 ? 1 : -1, ph = t + (f ? PI * .5f : 0) + (s > 0 ? PI : 0); V hip = c + v(s * x, y, f ? front : back), foot = v(s * x * .95f, paw.y + (sw > 0 ? max(0.f, cosf(ph)) * lift : 0), (f ? front + .02f : back - .05f) + sinf(ph) * sw), e, j = bend(hip, foot, len, len, v(0, 0, -1), &e);
    rc(FUR, hip, j, f ? r : r * 1.35f, r * .6f); rc(FUR, j, e, r * .58f, r * .46f); ball(FUR, e + v(0, 0, paw.z * .4f), I, paw); }
}
// An alligator: basks with its jaws open, crawls, or swims with only its back and eyes above water.
static void gator(int pace, F t, F jaw) {
  const V hide = rgb(0x4d5a34), belly = rgb(0xb9b084), dark = rgb(0x333d24); const bool swim = pace == 2; const F sway = pace ? .16f : .05f, y = .23f; auto spine = [&](F z) { return v(sinf(t - z * 2.1f) * sway * (z > .5f ? .35f : .25f + max(0.f, -z) * .55f), y + (z < -.6f ? (z + .6f) * .09f : 0), z); };
  group(hide, .12f, belly); ball(SCALES, spine(.25f), I, v(.27f, .165f, .44f)); ball(SCALES, spine(-.25f), I, v(.28f, .17f, .46f)); K = .08f; rc(SCALES, spine(.5f), spine(.9f), .19f, .155f);
  for (int i = 0; i < 6; i++) { const F a = -.5f - i * .26f, b = a - .26f; rc(SCALES, spine(a), spine(b), .17f - i * .025f, .145f - i * .025f); }
  const V h = spine(.98f); const M H = yaw(sinf(t) * sway * .3f); auto hd = [&](F x, F yy, F z) { return h + H * v(x, yy, z); }; const M up = H * pitch(-jaw * .5f); auto top = [&](F x, F yy, F z) { return h + up * v(x, yy, z); };
  group(hide, .05f, belly); ball(SCALES, top(0, .035f, .04f), up, v(.165f, .1f, .2f)); rc(SCALES, top(0, .03f, .12f), top(0, .015f, .56f), .108f, .082f); ball(SCALES, top(0, .05f, .59f), up, v(.07f, .045f, .06f)); for (int s = -1; s < 2; s += 2) ball(SCALES, top(s * .085f, .125f, .08f), up, v(.045f, .05f, .06f));
  group(belly, .04f, belly); rc(SCALES, hd(0, -.055f, .02f), hd(0, -.06f, .54f), .1f, .062f);
  if (jaw > .2f) { group(rgb(0xc77a6a), .02f); ball(PLAIN, hd(0, -.005f, .3f), H, v(.075f, .03f, .24f)); }
  group(rgb(0xefe8d2), 0); for (int s = -1; s < 2; s += 2) for (int i = 0; i < 6; i++) { const F z = .17f + i * .075f, w = .098f - i * .006f; rc(PLAIN, top(s * w, -.035f, z), top(s * w, -.085f, z), .013f, .003f); if (jaw > .2f) rc(PLAIN, hd(s * w * .85f, -.01f, z + .03f), hd(s * w * .85f, .045f, z + .03f), .012f, .003f); }
  group(rgb(0xd9b53a), 0); for (int s = -1; s < 2; s += 2) ball(BERRY, top(s * .115f, .135f, .1f), up, v(.02f, .024f, .024f));
  group(dark, .012f, dark); for (int i = 0; i < 17; i++) { const F z = .66f - i * .145f; const V p = spine(z); const F r = z > -.5f ? .165f : max(.03f, .17f - (-z - .5f) * .1f); for (int s = -1; s < 2; s += 2) { const F x = z < -1.1f ? 0 : s * (z > -.5f ? .085f : .05f); rc(SCALES, p + v(x, r * .8f, 0), p + v(x * 1.05f, r + .032f, -.04f), .036f, .012f); if (z < -1.1f) break; } }
  group(hide, .05f, belly); for (int i = 0; i < 4; i++) { const bool f = i < 2; const F s = i & 1 ? 1 : -1, ph = t + (f ? PI * .5f : 0) + (s > 0 ? PI : 0), z = f ? .48f : -.42f; const V hip = spine(z) + v(s * .2f, -.02f, 0), knee = hip + v(s * .19f, .02f, (f ? -.06f : .08f)), foot = v(hip.x + s * .22f, .035f + (pace == 1 ? max(0.f, cosf(ph)) * .05f : 0), z + .08f + (pace == 1 ? sinf(ph) * .12f : 0)); rc(SCALES, hip, knee, .085f, .06f); rc(SCALES, knee, foot, .06f, .042f); for (int k = -1; k < 2; k++) rc(SCALES, foot, foot + v(k * .045f + s * .03f, -.015f, .09f), .025f, .01f); }
  if (swim) move(0, I, v(0, -.225f + .012f * sinf(t), 0));
}
// A mallard on the water: paddles, dips its head, and beats across the surface when it is chased.
static void duck(int pace, F t, F down) {
  const V grey = rgb(0xb3aa99), brown = rgb(0x5f3724), green = rgb(0x1f5a38), bill = rgb(0xd9a62e); const M B = pitch(pace == 2 ? -.45f : down * .3f + .03f * sinf(t)); const V c = v(0, (pace == 2 ? .2f : .1f) + .008f * sinf(t), 0); auto at = [&](F x, F y, F z) { return c + B * v(x, y, z); };
  group(grey, .06f, rgb(0xe6dfcf)); ball(FUR, at(0, 0, -.04f), B, v(.13f, .11f, .23f)); group(brown, .05f, brown); ball(FUR, at(0, .02f, .12f), B, v(.112f, .105f, .12f)); group(rgb(0x2a2420), .03f, rgb(0xe6dfcf)); rc(FUR, at(0, .05f, -.2f), at(0, .11f, -.34f), .06f, .014f);
  const V h = mix(at(0, .27f, .2f), v(0, .06f, .4f), down); group(rgb(0xf2ede0), .01f); rc(PLAIN, at(0, .1f, .15f), mix(at(0, .1f, .15f), h, .45f), .062f, .054f); group(green, .03f, green); rc(FUR, mix(at(0, .1f, .15f), h, .45f), h, .05f, .05f); ball(FUR, h, I, v(.058f, .058f, .07f)); group(bill, .015f); rc(PLAIN, h + v(0, -.012f, .05f), h + v(0, -.03f, .14f), .026f, .02f); group(rgb(0x120e0b), 0); for (int s = -1; s < 2; s += 2) ball(BERRY, h + v(s * .05f, .014f, .03f), I, v(.011f, .012f, .011f));
  if (pace == 2) { const F a = sinf(t) * .95f + .2f; for (int s = -1; s < 2; s += 2) { const V r = at(s * .09f, .06f, .04f), e = r + v(s * cosf(a) * .3f, sinf(a) * .3f, -.02f); group(grey * .85f, .03f, rgb(0xe6dfcf)); for (int k = 0; k < 4; k++) rc(FUR, r + v(0, 0, -k * .045f), e + v(-s * k * .02f, 0, -k * .075f), .034f, .018f); { const V d = norm(e - r); ball(FUR, mix(r, e, .52f) + v(0, 0, -.085f), along(d, v(0, 0, 1)), v(.02f, .17f, .11f)); } group(rgb(0x2f4f98), .01f); ball(PLAIN, mix(r, e, .55f) + v(0, .02f, -.13f), I, v(.07f, .02f, .035f)); } }
  else { group(grey * .8f, .02f, grey); for (int s = -1; s < 2; s += 2) ball(FUR, at(s * .115f, .035f, -.07f), B * pitch(-.08f), v(.026f, .07f, .19f)); group(rgb(0x2f4f98), .01f); for (int s = -1; s < 2; s += 2) ball(PLAIN, at(s * .135f, .03f, -.12f), B, v(.012f, .025f, .05f)); }
}
// A wild boar: all shoulder, with a ridge of bristles and a pair of tusks. Roots about with its snout.
static void boar(int pace, F t, F down, F look) {
  const V coat = rgb(0x4a3a2c), pale = rgb(0x6f5a44), dark = rgb(0x231a14); const F bob = pace ? (pace == 2 ? .035f : .012f) * sinf(2 * t) : 0; const V c = v(0, .58f + bob, 0); auto at = [&](F x, F y, F z) { return c + v(x, y, z); };
  group(coat, .14f, pale); ball(FUR, at(0, .06f, .2f), I, v(.215f, .29f, .29f)); ball(FUR, at(0, 0, -.12f), I, v(.2f, .245f, .32f)); ball(FUR, at(0, -.01f, -.36f), I, v(.18f, .22f, .19f));
  const M H = yaw(look) * pitch(mix(.38f, .8f, down)); const V h = mix(at(look * .1f, .02f, .52f), v(look * .12f, .36f, .6f), down); auto hd = [&](F x, F y, F z) { return h + H * v(x, y, z); }; K = .12f; rc(FUR, at(0, .06f, .32f), hd(0, 0, 0), .21f, .15f); rc(FUR, hd(0, 0, .02f), hd(0, -.03f, .3f), .14f, .068f);
  K = .06f; legs(c, .115f, -.08f, .26f, -.36f, .28f, .078f, t, pace == 2 ? .24f : pace ? .12f : 0, pace == 2 ? .14f : .06f, v(.04f, .035f, .05f));
  group(rgb(0x8c6a5c), .01f); ball(PLAIN, hd(0, -.035f, .355f), H, v(.066f, .058f, .024f)); group(dark, 0); for (int s = -1; s < 2; s += 2) { ball(BERRY, hd(s * .024f, -.032f, .378f), H, v(.013f, .018f, .008f)); ball(BERRY, hd(s * .1f, .06f, .12f), H, v(.016f, .018f, .02f)); }
  group(rgb(0xf0e6cc), .005f); for (int s = -1; s < 2; s += 2) { rc(PLAIN, hd(s * .06f, -.07f, .25f), hd(s * .115f, -.03f, .3f), .02f, .015f); rc(PLAIN, hd(s * .115f, -.03f, .3f), hd(s * .12f, .06f, .29f), .015f, .004f); }
  group(coat * .8f, .02f, coat); for (int s = -1; s < 2; s += 2) { const V d = norm(v(s * .75f, .9f, -.25f)); ball(FUR, hd(s * .105f, .12f, -.02f) + H * d * .04f, H * along(d, v(0, 0, 1)), v(.055f, .1f, .02f)); }
  group(dark, .025f, dark); for (int i = 0; i < 11; i++) { const F z = .42f - i * .075f, yy = .33f - fabsf(z - .2f) * .16f; rc(FUR, at(0, yy - .04f, z), at(0, yy + .065f, z - .05f), .035f, .006f); } rc(FUR, at(0, .08f, -.53f), at(sinf(t * 2) * .04f, -.12f, -.6f), .022f, .015f); ball(FUR, at(sinf(t * 2) * .04f, -.15f, -.605f), I, v(.026f, .05f, .026f));
}
static void fox(int pace, F t, F down, F look) {
  const V coat = rgb(0xc4602a), pale = rgb(0xf0e4d0), dark = rgb(0x2c1c16); const F bob = pace ? (pace == 2 ? .04f : .014f) * sinf(2 * t) : 0; const V c = v(0, .48f + bob, 0); auto at = [&](F x, F y, F z) { return c + v(x, y, z); };
  group(coat, .1f, pale); ball(FUR, at(0, 0, .17f), I, v(.105f, .14f, .17f)); ball(FUR, at(0, .015f, -.06f), I, v(.1f, .115f, .25f)); ball(FUR, at(0, .01f, -.24f), I, v(.105f, .125f, .14f));
  const M H = yaw(look) * pitch(mix(.12f, .75f, down)); const V h = mix(at(look * .1f, .2f, .4f), v(look * .14f, .2f, .56f), down); auto hd = [&](F x, F y, F z) { return h + H * v(x, y, z); }; K = .07f; rc(FUR, at(0, .05f, .25f), hd(0, -.02f, -.03f), .095f, .07f); K = .03f; ball(FUR, hd(0, 0, 0), H, v(.088f, .075f, .09f)); rc(FUR, hd(0, -.015f, .05f), hd(0, -.035f, .2f), .046f, .02f);
  group(pale, .03f, pale); ball(FUR, at(0, -.02f, .29f), I, v(.07f, .1f, .06f)); for (int s = -1; s < 2; s += 2) ball(FUR, hd(s * .05f, -.035f, .055f), H, v(.036f, .034f, .06f));
  group(dark, .05f, dark); legs(c, .07f, -.05f, .19f, -.25f, .235f, .046f, t, pace == 2 ? .24f : pace ? .12f : 0, pace == 2 ? .12f : .06f, v(.026f, .022f, .04f)); group(dark, .01f); ball(BERRY, hd(0, -.028f, .222f), H, v(.017f, .015f, .014f)); for (int s = -1; s < 2; s += 2) ball(BERRY, hd(s * .042f, .022f, .072f), H, v(.012f, .013f, .012f));
  for (int s = -1; s < 2; s += 2) { group(coat, .01f, coat); rc(FUR, hd(s * .055f, .05f, -.02f), hd(s * .078f, .16f, -.03f), .038f, .009f); group(dark, 0, dark); rc(FUR, hd(s * .076f, .135f, -.032f), hd(s * .081f, .178f, -.034f), .018f, .006f); }
  const F wag = sinf(t) * .05f; const V a = at(0, .03f, -.35f), b = at(wag, pace ? -.02f : -.12f, -.58f), e = at(wag * 2, pace ? 0 : -.2f, -.82f); group(coat, .06f, coat); rc(FUR, a, b, .04f, .088f); rc(FUR, b, mix(b, e, .7f), .088f, .066f); group(pale, .03f, pale); rc(FUR, mix(b, e, .72f), e, .062f, .018f);
}
// A hare, half as big again as life like the hens. It sits up, nibbles, and goes in leaps.
static void hare(int pace, F t, F down) {
  const V coat = rgb(0x9b7a52), pale = rgb(0xe9dfc9), dark = rgb(0x33261a); const F leap = pace ? max(0.f, sinf(t)) * (pace == 2 ? .22f : .1f) : 0, open = pace ? sinf(t + .6f) * (pace == 2 ? .22f : .13f) : 0; const M B = pitch(pace ? .22f * cosf(t) * (pace == 2 ? 1 : .6f) : -.42f * (1 - down)); const V c = v(0, .22f + leap, 0); auto at = [&](F x, F y, F z) { return c + B * v(x, y, z); };
  group(coat, .08f, pale); ball(FUR, at(0, .01f, -.09f), B, v(.125f, .14f, .17f)); ball(FUR, at(0, .02f, .1f), B, v(.095f, .11f, .14f)); const V h = mix(at(0, .17f, .23f), v(0, .13f, .3f), down); rc(FUR, at(0, .06f, .16f), h, .075f, .056f); K = .03f; ball(FUR, h, I, v(.062f, .066f, .08f)); ball(FUR, h + v(0, -.018f, .05f), I, v(.044f, .04f, .046f));
  K = .04f; for (int s = -1; s < 2; s += 2) { const V hip = at(s * .09f, -.05f, -.13f), foot = v(s * .095f, .025f + leap * .75f, -.1f - open); ball(FUR, mix(hip, foot, .3f), B, v(.055f, .095f, .1f)); rc(FUR, foot + v(0, 0, -.05f), foot + v(0, 0, .1f), .03f, .026f); const V f2 = v(s * .05f, .025f + leap * .8f, .15f + open); rc(FUR, at(s * .05f, -.03f, .13f), f2, .038f, .024f); }
  for (int s = -1; s < 2; s += 2) { const F back = pace == 2 ? .8f : pace ? .5f : .25f; const V a = h + v(s * .028f, .05f, -.02f), e = a + norm(v(s * .22f, 1 - back * .6f, -back)) * .22f; group(coat, .01f, pale); rc(FUR, a, mix(a, e, .55f), .02f, .032f); rc(FUR, mix(a, e, .55f), e, .032f, .012f); group(dark, 0, dark); rc(FUR, mix(a, e, .88f), e + (e - a) * .04f, .021f, .009f); }
  group(pale, .02f, pale); ball(FUR, at(0, .04f, -.265f), B, v(.048f, .052f, .045f)); group(dark, 0); ball(BERRY, h + v(0, -.008f, .096f), I, v(.012f, .01f, .008f)); for (int s = -1; s < 2; s += 2) ball(BERRY, h + v(s * .056f, .014f, .03f), I, v(.012f, .016f, .015f));
}
static bool wild(const string& n) { return n == "gator" || n == "duck" || n == "boar" || n == "fox" || n == "hare"; }
static void animal(const string& n, int anim, int f) { // stag, doe and goat; anim 0 looks up, grazes and looks up again
  if (wild(n)) { static const F DIP[12] = {0, 0, 0, 0, .5f, 1, .82f, 1, .82f, 1, .5f, 0}; P.clear(); G = 0; K = 0; const F t = f * PI / 4, d = anim ? 0 : DIP[f % 12], look = anim || f > 3 ? 0 : f < 2 ? .35f : -.35f;
    if (n == "gator") gator(anim, anim ? t : f * PI / 6, anim ? 0 : min(1.f, d * 1.25f)); else if (n == "duck") duck(anim, t, d); else if (n == "boar") boar(anim, t, anim ? .1f : d, look); else if (n == "fox") fox(anim, t, d, look); else hare(anim, t, d); finish(); return; }
  if (n == "dog" || n == "hen") { static const F DIP[12] = {0, 0, 0, 0, .5f, 1, .82f, 1, .82f, 1, .5f, 0}; P.clear(); G = 0; K = 0; const F t = f * PI / 4; if (n == "dog") hound(anim, t, anim ? .1f : DIP[f % 12], anim || f > 3 ? 0 : f < 2 ? .35f : -.35f); else hen(anim, t, anim ? 0 : DIP[f % 12]); finish(); return; }
  P.clear(); G = 0; K = 0; const int kind = n == "stag" ? STAG : n == "doe" ? DOE : GOAT; static const F DOWN[12] = {0, 0, 0, .35f, .8f, 1, .96f, 1, .96f, 1, .7f, .25f}, LOOK[12] = {0, .35f, .1f, 0, 0, .12f, .12f, 0, 0, -.12f, 0, 0};
  if (anim == 3) { beast(kind, 0, 0, .25f, .5f, true); move(0, yaw(.4f) * roll(PI / 2 - .12f), v(.75f, .17f, 0)); } else beast(kind, anim, f / 8.f * 2 * PI, anim ? 0 : DOWN[f % 12], anim ? 0 : LOOK[f % 12]); finish();
}
// The goat walks its circle, the beam turns the post, and the edge stone rolls round the trough.
static void goatMill(F a, F step) {
  P.clear(); G = 0; K = 0; const V out = v(cosf(a), 0, sinf(a)); beast(GOAT, 1, step, .12f, -.12f); group(rgb(0x5a3520), .01f); for (F z : {.3f, .16f}) skirt(LEATHER, v(0, .73f, z) , pitch(PI / 2), .035f, v(0, 0, 0), .168f, .225f, .168f, .225f, 0, 0); for (int s = -1; s < 2; s += 2) rc(LEATHER, v(s * .165f, .75f, .28f), v(s * .165f, .8f, -.16f), .014f, .014f); move(0, yaw(-a), out * 1.24f);
  const V stone = rgb(0x9b8f7c), oak = rgb(0x7b5232); group(stone, .012f); skirt(STONE, v(0, .24f, 0), I, .24f, v(0, 0, 0), .68f, .68f, .7f, .7f, 0, 0); { Prim& c = skirt(STONE, v(0, .3f, 0), I, .16f, v(0, 0, 0), .56f, .56f, .54f, .54f, 0, 0); c.cut = true; c.k = .02f; } group(rgb(0xd2ab55)); skirt(GRAIN, v(0, .175f, 0), I, .06f, v(0, 0, 0), .56f, .56f, .56f, .56f, .012f, 9);
  group(stone * 1.12f, .02f); skirt(STONE, v(0, .3f, 0), I, .2f, v(0, 0, 0), .15f, .15f, .19f, .19f, 0, 0); const V w = out * -.37f + v(0, .46f, 0); M R = along(out, v(0, 1, 0)); R = R * yaw(a * 1.3f); group(stone * 1.05f, .015f); skirt(STONE, w + out * .085f, R, .17f, v(0, 0, 0), .285f, .285f, .285f, .285f, .012f, 5);
  group(oak, .02f); rc(WOOD, v(0, .2f, 0), v(0, 1.2f, 0), .07f, .058f); rc(WOOD, out * .06f + v(0, .46f, 0), out * -.56f + v(0, .46f, 0), .034f, .034f); K = .01f; rc(WOOD, out * -.34f + v(0, 1.02f, 0), out * 1.2f + v(0, .9f, 0), .046f, .038f); group(rgb(0x3b3630), .01f); for (F y : {.94f, 1.1f}) skirt(STEEL, v(0, y, 0), I, .03f, v(0, 0, 0), .076f, .076f, .076f, .076f, 0, 0);
  group(rgb(0x5a3520), .01f); V side = v(-sinf(a), 0, cosf(a)); for (int s = -1; s < 2; s += 2) rc(LEATHER, out * 1.2f + v(0, .9f, 0), out * (1.24f + s * .165f) + side * -.16f + v(0, .8f, 0), .012f, .012f); finish();
}

// ---- the spy balloon ----
// It hangs with the floor of its basket over (0, 0). a: how far the lookout has swung his gun.
static void balloon(const Who& w, F a) {
  GUN = true; figure(w, IDLE, 0); GUN = false; const F S = .56f; move(0, yaw(a), v(0, .07f, 0) + yaw(a) * v(.06f, 0, -.2f));
  group(TEAM, 0, rgb(0xe0d2ae)); { Prim& p = push(BAG, CANVAS, v(0, 0, 0), v(0, 0, 0), I, {}, 0, 0); p.mid = v(0, BAGY - .3f, 0); p.rad = 2.35f; }
  group(rgb(0xb98448), .02f); box(BASKET, v(0, .5f, 0), I, v(S - .05f, .4f, S - .05f), .06f); { Prim& c = box(BASKET, v(0, .62f, 0), I, v(S - .1f, .5f, S - .1f), .05f); c.cut = true; c.k = .01f; }
  group(rgb(0x6a3f20), .02f); const V R4[4] = {v(S, .96f, S), v(S, .96f, -S), v(-S, .96f, -S), v(-S, .96f, S)}; for (int i = 0; i < 4; i++) { rc(LEATHER, R4[i], R4[(i + 1) % 4], .062f, .062f); rc(LEATHER, R4[i], v(R4[i].x, .09f, R4[i].z), .04f, .04f); V lo = v(R4[i].x, .09f, R4[i].z), l2 = v(R4[(i + 1) % 4].x, .09f, R4[(i + 1) % 4].z); rc(LEATHER, lo, l2, .045f, .045f); }
  group(rgb(0xb09768), .01f); for (int i = 0; i < 8; i++) { F t = (i + .5f) * PI / 4; V top = v(sinf(t) * .53f, MOUTH + .12f, cosf(t) * .53f), low = v(sinf(t) > 0 ? S : -S, .98f, cosf(t) > 0 ? S : -S); rc(PLAIN, low, top, .019f, .017f); }
  group(rgb(0x8f7f5c), .03f); for (int i = 0; i < 4; i++) { F t = i * PI / 2; V o = v(sinf(t), 0, cosf(t)), s = v(cosf(t), 0, -sinf(t)); for (F x : {-.24f, .22f}) { V c = o * (S + .13f) + s * x + v(0, .58f, 0); ball(SACK, c, I, v(.105f, .15f, .105f)); rc(SACK, c + v(0, .12f, 0), c + v(0, .19f, 0), .035f, .05f); rc(PLAIN, c + v(0, .17f, 0), o * (S + .03f) + s * x + v(0, .99f, 0), .014f, .014f); } }
  group(rgb(0x3b3630), .01f); skirt(STEEL, v(0, 2.32f, 0), I, .17f, v(0, 0, 0), .2f, .2f, .1f, .1f, 0, 0); for (int i = 0; i < 4; i++) { F t = (i + .5f) * PI / 2; rc(STEEL, v(sinf(t) * .19f, 2.3f, cosf(t) * .19f), v(sinf(t) * .5f, MOUTH + .1f, cosf(t) * .5f), .011f, .011f); } group(rgb(0xff7a20)); ball(PLAIN, v(0, 2.32f, 0), I, v(.16f, .07f, .16f));
  finish();
}

// ---- horses ----
struct Mount { int coat, pale, mane, sock; bool blaze; };
// A saddled horse, z forwards. pace: 0 standing, 1 cantering. rear: how far the forehand lifts. gone: 0 on its feet .. 1 lying down.
// dress: 0 a plain blanket, 1 a longer one with tassels, 2 covered to the knees with a steel plate over the face. reins: the hand that holds them.
static void horse(const Mount& m, int pace, F t, F rear, F gone, int dress, V reins, bool held, F look) {
  const V coat = rgb(m.coat), pale = rgb(m.pale), mane = rgb(m.mane), hoof = rgb(0x2a211a), hide = rgb(0x57331b), dark = rgb(0x3a2414), steel = rgb(0x98a2a9), gold = rgb(0xd9a93a), cloth = TEAM * 1.1f;
  const F bob = pace ? .06f * sinf(t + .9f) + .03f : 0, tip = (pace ? .09f * sinf(t - .4f) : 0) - rear + .35f * sinf(gone * PI), nodd = pace ? .08f * sinf(t + 1.8f) : 0; const M B = pitch(tip); const V c = v(0, 1.1f + bob + rear * .32f - .28f * sinf(gone * PI), 0); auto at = [&](F x, F y, F z) { return c + B * v(x, y, z); };
  // trunk: barrel, deep chest, shoulders, round quarters
  const int skin = dress == 2 ? CLOTH : HIDE; group(dress == 2 ? cloth : coat, .17f, pale); ball(skin, at(0, 0, -.02f), B, v(.255f, .305f, .56f)); ball(skin, at(0, .0f, .4f), B, v(.235f, .33f, .28f)); ball(skin, at(0, .13f, .34f), B, v(.15f, .27f, .27f)); ball(skin, at(0, .06f, -.47f), B, v(.265f, .315f, .34f)); for (int s = -1; s < 2; s += 2) { ball(skin, at(s * .13f, -.06f, -.5f), B, v(.14f, .3f, .24f)); ball(skin, at(s * .13f, -.05f, .42f), B, v(.12f, .27f, .17f)); } if (dress == 2) group(coat, .15f, pale); // covered: what is under the cloth is cloth too
  // neck and head
  const M H = B * yaw(look) * pitch((pace ? .62f : .86f) + nodd); const V p0 = at(0, .1f, .48f), p1 = at(look * .05f, .4f, .74f), p2 = at(look * .14f, .7f + (pace ? -.1f : 0), .9f + (pace ? .1f : 0)); auto hd = [&](F x, F y, F z) { return p2 + H * v(x, y, z); };
  K = .15f; rc(HIDE, p0, p1, .235f, .165f); rc(HIDE, at(0, .22f, .36f), p1 + B * v(0, .02f, -.04f), .15f, .13f); rc(HIDE, p1, hd(0, -.0f, -.02f), .16f, .112f); K = .06f;
  ball(HIDE, hd(0, -.015f, .06f), H, v(.095f, .125f, .15f)); rc(HIDE, hd(0, .015f, .1f), hd(0, -.012f, .43f), .088f, .058f); ball(HIDE, hd(0, -.022f, .45f), H, v(.062f, .066f, .075f)); K = .03f; for (int s = -1; s < 2; s += 2) ball(HIDE, hd(s * .062f, .05f, .13f), H, v(.032f, .03f, .05f));
  // legs: shoulder or thigh, joint, cannon bone, fetlock, hoof
  V ends[4], ankle[4]; K = .08f; for (int i = 0; i < 4; i++) { const bool front = i < 2; const F s = i & 1 ? 1 : -1; const F ph = t + (front ? 2.7f : 0) + (s > 0 ? .8f : 0), sw = pace ? .46f : 0; V hip = at(s * .145f, front ? -.14f : -.08f, front ? .4f : -.47f);
    V foot = v(s * .13f, .1f + (pace ? max(0.f, cosf(ph)) * .3f + max(0.f, bob) * .6f : 0), (front ? .44f : -.62f) + sinf(ph) * sw + (pace ? 0 : s * (front ? .06f : -.08f))); if (front && rear > 0) foot = foot + v(0, rear * (s > 0 ? 1.9f : 1.2f), rear * .5f); if (gone > 0) foot = mix(foot, v(s * .08f, .24f + (front ? .1f : 0) + s * .04f, front ? .74f + s * .1f : -.42f + s * .14f), smooth(0, .8f, gone));
    V e, j = bend(hip, foot, front ? .45f : .5f, front ? .43f : .475f, front ? v(0, 0, 1) : v(0, 0, -1), &e); ends[i] = e; const V down = norm(e - j), toe = pace || gone > 0 ? norm(down + v(0, -.2f, .35f)) : norm(v(0, -1, .35f)); ankle[i] = e;
    rc(HIDE, hip, j, front ? .125f : .17f, front ? .056f : .066f); rc(HIDE, j, e, front ? .049f : .054f, .036f); ball(HIDE, j, I, v(.05f, .06f, .055f)); ball(HIDE, e, I, v(.043f, .045f, .046f)); ends[i] = e + toe * .075f; }
  group(rgb(m.sock), .03f, rgb(m.sock)); for (int i = 0; i < 4; i++) { rc(HIDE, ankle[i], ends[i], .046f, .045f); ball(HAIR, ankle[i] + v(0, -.02f, -.035f), I, v(.034f, .05f, .03f)); }
  group(hoof, .01f); for (int i = 0; i < 4; i++) { const V d = norm(ends[i] - ankle[i]); rc(LEATHER, ends[i], ends[i] + d * .045f + v(0, 0, .008f), .05f, .062f); }
  // face: eyes, nostrils, ears, forelock
  group(rgb(0x17100b), .005f); for (int s = -1; s < 2; s += 2) { ball(BERRY, hd(s * .086f, .052f, .13f), H, v(.018f, .021f, .026f)); ball(PLAIN, hd(s * .042f, -.0f, .497f), H, v(.014f, .018f, .018f)); }
  if (m.blaze) { group(rgb(0xe9e0cf), .01f, rgb(0xe9e0cf)); rc(HIDE, hd(0, .088f, .13f), hd(0, .036f, .42f), .02f, .013f); }
  group(coat, .015f, coat); for (int s = -1; s < 2; s += 2) { const V a = hd(s * .055f, .09f, -.03f), d = H * norm(v(s * .28f, .9f, pace ? -.75f : -.12f)); rc(HIDE, a, a + d * .07f, .03f, .034f); rc(HIDE, a + d * .07f, a + d * .16f, .034f, .006f); }
  group(mane, .035f); const F stream = pace ? .16f : 0; for (int i = 0; i <= 9; i++) { const F u = i / 9.f; const V o = u < .5f ? mix(at(0, .37f, .3f), p1 + B * v(0, .15f, -.12f), u * 2) : mix(p1 + B * v(0, .15f, -.12f), hd(0, .11f, -.07f), u * 2 - 1); const F len1 = .2f - .05f * u; const V q = o + B * v(-.11f, -.035f, -.02f - stream * .4f), r = q + B * v(-.075f, -len1 + stream * .7f, -.03f - stream + .02f * sinf(t + i)); rc(HAIR, o, q, .05f, .044f); rc(HAIR, q, r, .044f, .014f); }
  rc(HAIR, hd(0, .11f, -.03f), hd(-.01f, .1f, .13f), .036f, .012f);
  // tail
  { const V a = at(0, .24f, -.77f); const F lift = pace ? .5f : 0, wag = .05f * sinf(t + 1); V q = a; for (int i = 1; i <= 6; i++) { const F u = i / 6.f; const V n = a + B * v(wag * u * 1.6f, -.78f * u * (1 - lift * .55f) + .05f * sinf(u * 3), -.16f * sinf(min(1.f, u * 1.7f) * 1.5f) - lift * .75f * u); rc(HAIR, q, n, .045f + .045f * sinf(u * 2.7f), .045f + .045f * sinf((u + .12f) * 2.6f) * (u > .95f ? .1f : 1)); q = n; } }
  // cloth under the saddle
  if (dress == 2) { group(cloth, .05f); skirt(CLOTH, at(0, .335f, -.05f), B, .74f - .2f * gone, v(0, 0, pace ? -.06f : 0), .17f, .66f, .38f, .92f, .05f, 9); ball(CLOTH, at(0, .02f, -.05f), B, v(.287f, .335f, .6f)); ball(CLOTH, at(0, .08f, -.48f), B, v(.285f, .32f, .36f)); ball(CLOTH, at(0, .02f, .42f), B, v(.265f, .345f, .3f)); for (int s = -1; s < 2; s += 2) { ball(CLOTH, at(s * .13f, -.08f, -.5f), B, v(.175f, .36f, .275f)); ball(CLOTH, at(s * .13f, -.07f, .42f), B, v(.155f, .33f, .205f)); rc(CLOTH, at(s * .145f, -.08f, -.47f), at(s * .15f, -.3f, -.42f), .205f, .19f); rc(CLOTH, at(s * .145f, -.14f, .4f), at(s * .15f, -.3f, .43f), .16f, .15f); } K = .1f; rc(CLOTH, at(0, .14f, .47f), p1 + B * v(0, -.02f, -.02f), .25f, .186f); rc(CLOTH, p1 + B * v(0, -.02f, -.02f), mix(p1, hd(0, 0, -.02f), .62f), .186f, .145f); K = .03f;
    group(steel, .01f); { const M F2 = H * pitch(.08f); ball(STEEL, hd(0, .042f, .17f), F2, v(.088f, .07f, .22f)); ball(STEEL, hd(0, .03f, .04f), F2, v(.1f, .09f, .1f)); for (int s = -1; s < 2; s += 2) { Prim& e = ball(STEEL, hd(s * .09f, .052f, .135f), H, v(.034f, .034f, .042f)); e.cut = true; e.k = .006f; } } group(gold, .004f); ball(GOLD, hd(0, .115f, .14f), H, v(.026f, .014f, .026f)); rc(GOLD, hd(0, .11f, .05f), hd(0, .072f, .34f), .009f, .007f);
    group(rgb(0xe8dcbc), 0); for (int s = -1; s < 2; s += 2) for (int k = 0; k < 2; k++) { const V o = at(s * (k ? .345f : .3f), -.09f, k ? -.5f : .42f); if (TEAMNO) { ball(PLAIN, o + B * v(0, .02f, 0), B, v(.03f, .085f, .028f)); for (int j = -1; j < 2; j += 2) ball(PLAIN, o + B * v(0, .0f, j * .045f), B * pitch(j * .5f), v(.028f, .055f, .02f)); ball(PLAIN, o + B * v(0, -.05f, 0), B, v(.03f, .012f, .06f)); } else { ball(PLAIN, o, B, v(.034f, .09f, .022f)); ball(PLAIN, o + B * v(0, .015f, 0), B, v(.034f, .022f, .075f)); } } }
  else { group(cloth, .02f); const F L = dress ? .46f : .42f; ball(CLOTH, at(0, .03f, -.05f), B, v(.312f, .345f, L)); { Prim& c2 = box(CLOTH, at(0, dress ? -.42f : -.34f, -.05f), B, v(.6f, .3f, .7f), 0); c2.cut = true; c2.k = .01f; } group(rgb(0xe8dcbc), .01f); for (int s = -1; s < 2; s += 2) for (int i = 0; i < 9; i++) { const F z = -.05f + (i - 4) / 4.4f * L * .92f, k = sqrtf(max(0.f, 1 - (z + .05f) * (z + .05f) / (L * L))), y = dress ? -.12f : -.04f, x = .314f * sqrtf(max(0.f, k * k - (y - .03f) * (y - .03f) / .119f)); if (x > .1f) { ball(CLOTH, at(s * x, y + .005f, z), B, v(.016f, .02f, .03f)); if (dress) rc(HAIR, at(s * x, y, z), at(s * x, y - .06f, z), .012f, .016f); } } }
  // saddle, girth, breast strap, stirrups
  group(hide, .05f); ball(LEATHER, at(0, .325f, -.05f), B, v(.2f, .06f, .27f)); K = .03f; for (int s = -1; s < 2; s += 2) ball(LEATHER, at(s * .27f, .12f, -.02f), B * roll(s * .28f), v(.045f, .2f, .14f)); rc(LEATHER, at(0, .36f, .17f), at(0, .46f, .21f), .06f, .035f); rc(LEATHER, at(-.13f, .37f, -.27f), at(0, .45f, -.31f), .05f, .045f); rc(LEATHER, at(.13f, .37f, -.27f), at(0, .45f, -.31f), .05f, .045f);
  if (dress < 2) { group(dark, 0); skirt(LEATHER, at(0, .0f, .16f), B * pitch(PI / 2), .06f, v(0, 0, 0), .284f, .332f, .284f, .332f, 0, 0); group(dark, .01f); for (int s = -1; s < 2; s += 2) { rc(LEATHER, at(s * .27f, .1f, .16f), at(s * .19f, .04f, .58f), .016f, .016f); rc(LEATHER, at(s * .19f, .04f, .58f), at(0, -.02f, .7f), .016f, .016f); } group(gold, 0); ball(GOLD, at(0, -.02f, .705f), B, v(.03f, .03f, .018f)); }
  group(dark, .006f); for (int s = -1; s < 2; s += 2) rc(LEATHER, at(s * .3f, .12f, .06f), at(s * .375f, -.1f, .13f), .013f, .013f); group(steel, .004f); for (int s = -1; s < 2; s += 2) { const V a = at(s * .375f, -.1f, .13f); for (int k = -1; k < 2; k += 2) rc(STEEL, a, a + B * v(k * .062f, -.13f, .02f), .01f, .01f); rc(STEEL, a + B * v(-.062f, -.13f, .02f), a + B * v(.062f, -.13f, .02f), .014f, .014f); }
  // bridle and reins
  group(dark, .004f); const M ring = H * pitch(PI / 2); skirt(LEATHER, hd(0, -.0f, .36f), ring, .026f, v(0, 0, 0), .078f, .082f, .078f, .082f, 0, 0); for (int s = -1; s < 2; s += 2) { const V bit = hd(s * .07f, -.04f, .4f); rc(LEATHER, hd(s * .1f, .05f, .03f), hd(s * .078f, .0f, .35f), .011f, .011f); rc(LEATHER, hd(s * .1f, .05f, .03f), hd(s * .05f, .13f, -.04f), .011f, .011f); rc(LEATHER, hd(s * .1f, .05f, .03f), hd(s * .06f, -.1f, .02f), .011f, .011f);
    const V hold = held ? reins : at(s * .06f, .43f, .3f), side = mix(p0, p1, .75f) + B * v(s * .215f, .0f, -.02f); rc(LEATHER, bit, mix(bit, side, .5f) + v(0, -.04f, 0), .01f, .01f); rc(LEATHER, mix(bit, side, .5f) + v(0, -.04f, 0), side, .01f, .01f); rc(LEATHER, side, hold, .01f, .01f); }
  group(gold, 0); for (int s = -1; s < 2; s += 2) ball(GOLD, hd(s * .074f, -.04f, .4f), H, v(.018f, .026f, .026f));
}
// Rider and horse together. kind: 24 the light rider, 25 the horse archer, 26 the mounted swordsman.
static void rider(const Who& w, int kind, int anim, int f) {
  static const Mount COATS[2][4] = {{{0x7c4a28, 0xa87a50, 0x2b1a10, 0xd8cbb4, true}, {0x9d9a92, 0xc9c6bc, 0x4f4a44, 0x5a554e, false}, {0x452a1a, 0x6a4a32, 0x16100c, 0x1f1610, true}, {0xa5612c, 0xc98b52, 0x3a2012, 0xe4dac6, true}}, {{0x9a6a38, 0xc9a472, 0xd9c7a0, 0xe4dac6, false}, {0x5d3a24, 0x86603f, 0x1c120c, 0xd8cbb4, true}, {0xb9b4a8, 0xd9d5ca, 0x8d877c, 0x8f897e, false}, {0x2c211b, 0x4a3a30, 0x120d0a, 0xd8cbb4, true}}};
  const int of = kind == 47 ? 3 : kind - 24; const Mount& m = COATS[TEAMNO][of]; const F t = f / 8.f * 2 * PI, seat = .57f; const int dress = kind == 26 ? 2 : kind == 25 || kind == 47; static const F LIFT[8] = {.25f, .55f, .85f, 1, 1, .42f, 0, .07f};
  if (anim != FALL) { const bool go = anim == WALK, hit = anim == FIGHT && kind != 25; const F rear = hit ? .13f * LIFT[f] : 0, tip = (go ? .09f * sinf(t - .4f) : 0) - rear, bob = go ? .06f * sinf(t + .9f) + .03f : 0;
    MOUNT = true; figure(w, anim, f); MOUNT = false; const M R = pitch(tip * .6f); const V o = v(0, seat + bob + rear * .32f, 0) + pitch(tip) * v(0, .85f, -.04f) - v(0, .85f, 0) + (v(0, .95f, 0) - R * v(0, .95f, 0)); move(0, R, o); headC = R * headC + o; headR = R * headR; const V hold = R * REIN + o;
    horse(m, go, go ? t : f * PI / 2, rear, 0, dress, hold, !(anim == FIGHT && kind == 25), go ? 0 : anim == IDLE ? .05f * sinf(f * PI / 2) : hit ? -.12f : -.3f); if (anim == FIGHT && kind == 25) { const M T = yaw(-ACROSS); move(0, T, v(0, 0, 0)); headC = T * headC; headR = T * headR; } }
  else { // the horse goes down on its side, the rider is thrown clear
    static const F OVER[8] = {.04f, .14f, .34f, .68f, 1.08f, 1.42f, 1.56f, 1.52f}, UP[8] = {.55f, .52f, .5f, .38f, .16f, .02f, 0, 0}, OUT[8] = {0, .1f, .46f, .86f, 1.2f, 1.42f, 1.5f, 1.5f}; const F k = f / 7.f, mid = .62f * k;
    if (f < 2) { MOUNT = true; figure(w, IDLE, 0); MOUNT = false; } else figure(w, FALL, f); const M T = f < 2 ? roll(OVER[f]) : yaw(-1.0f * k); const V o = v(mid - OUT[f], f < 2 ? seat : UP[f], -.1f - .35f * k); move(0, T, o); headC = T * headC + o; headR = T * headR; const size_t from = P.size();
    horse(m, 0, 0, 0, k, dress, v(0, 0, 0), false, .1f * k); const M R = roll(OVER[f]); const V piv = v(-.26f, 0, 0); move(from, R, piv - R * piv + v(mid, 0, 0)); }
  finish();
}

// ---- siege machines: a battering ram, a catapult and a trebuchet, each with its crew ----
// In FIGHT the frames 0 to 4 wind the machine up, 4 is ready to strike, and 5 to 7 let go. FALL breaks it up into its timbers.
static void crewman(const Who& w, int anim, int f, M R, V o) { vector<Prim> before; before.swap(P); const int g0 = G; figure(w, anim, f); for (Prim& p : P) p.g += g0 + 1; move(0, R, o); headC = R * headC + o; headR = R * headR; const int top = G + g0 + 1; before.insert(before.end(), P.begin(), P.end()); P.swap(before); G = top; }
static const V ASH = {.27f, .155f, .075f}, IRONC = {.055f, .057f, .062f}, ROPEC = {.46f, .33f, .17f};
static void beam(V a, V b, F w, F t, V up = {0, 1, 0}) { const M R = along(b - a, fabsf(norm(b - a).y) > .9f ? v(0, 0, 1) : up); Prim& p = box(WOOD, mix(a, b, .5f), R, v(w, len(b - a) * .5f, t), .014f); (void)p; }
static void wheel(V c, F r, F turn) { // the axle runs along x
  const M A = along(v(1, 0, 0), v(0, 1, 0)), R = pitch(turn) * A; const F s = c.x > 0 ? 1 : -1; group(rgb(0x6a4527), .01f); skirt(WOOD, c + v(.05f, 0, 0), A, .1f, v(0, 0, 0), r, r, r, r, 0, 0); { Prim& h = skirt(WOOD, c + v(.1f, 0, 0), A, .2f, v(0, 0, 0), r * .72f, r * .72f, r * .72f, r * .72f, 0, 0); h.cut = true; h.k = .01f; }
  group(rgb(0x8a6038), .01f); for (int i = 0; i < 4; i++) { const V d = R * v(i % 2 ? 0 : 1, 0, i % 2 ? 1 : 0) * (i < 2 ? 1 : -1); rc(WOOD, c, c + d * (r * .86f), .05f, .04f); } group(IRONC * 1.6f, .006f); rc(STEEL, c - v(.1f, 0, 0), c + v(.1f, 0, 0), .07f, .07f); rc(STEEL, c, c + v(s * .17f, 0, 0), .035f, .03f);
  for (int i = 0; i < 16; i++) { const F a = i * PI / 8, b = a + PI / 8; rc(STEEL, c + v(0, cosf(a), sinf(a)) * (r + .005f), c + v(0, cosf(b), sinf(b)) * (r + .005f), .024f, .024f); }
}
static void axle(F z, F x, F r, F turn) { group(rgb(0x5a3a20), .01f); rc(WOOD, v(-x, r, z), v(x, r, z), .05f, .05f); wheel(v(-x, r, z), r, turn); wheel(v(x, r, z), r, turn); }
static void boulder(V c, F r) { group(rgb(0x9a948a), .05f); ball(STONE, c, I, v(r, r * .9f, r * .95f)); ball(STONE, c + v(r * .2f, r * .12f, -r * .15f), yaw(.7f), v(r * .8f, r * .82f, r * .85f)); }
static void lash(V c, F r, V along1) { group(ROPEC, .006f); const V d = norm(along1); for (int i = -1; i < 2; i++) { const M R = along(d, fabsf(d.y) > .9f ? v(0, 0, 1) : v(0, 1, 0)); skirt(LEATHER, c + d * (i * .045f + .02f), R, .04f, v(0, 0, 0), r, r, r, r, 0, 0); } }
static void pennant(V foot, F h, F t) { group(rgb(0x6b4a2c), 0); rc(WOOD, foot, foot + v(0, h, 0), .022f, .018f); group(TEAM * 1.15f, .02f); for (int i = 0; i < 7; i++) { const F u = i / 7.f, w = u + 1 / 7.f; const V a = foot + v(.05f * sinf(u * 7 + t) * u, h - .13f - u * .05f, -u * .62f), b = foot + v(.05f * sinf(w * 7 + t) * w, h - .13f - w * .05f, -w * .62f); Prim& p = box(CLOTH, mix(a, b, .5f), along(v(0, 1, 0), b - a), v(.008f, .12f * (1 - u * .8f), .052f), .008f); (void)p; } }
static void ramMachine(F turn, F swing, F t) {
  const F W = .62f, L = 1.25f, H = 1.5f; for (F z : {-.85f, .85f}) axle(z, W + .14f, .36f, turn);
  group(ASH, .012f); for (int s = -1; s < 2; s += 2) { beam(v(s * W, .5f, -L), v(s * W, .5f, L), .07f, .08f); beam(v(s * W, H, -L - .12f), v(s * W, H, L + .12f), .06f, .07f); for (F z : {-L + .08f, 0.f, L - .08f}) beam(v(s * W, .5f, z), v(s * W, H, z), .06f, .06f); beam(v(s * W, .55f, -L + .1f), v(s * W, H - .05f, -.1f), .035f, .05f, v(1, 0, 0)); beam(v(s * W, .55f, L - .1f), v(s * W, H - .05f, .1f), .035f, .05f, v(1, 0, 0)); }
  for (F z : {-L + .08f, L - .08f}) { beam(v(-W, .5f, z), v(W, .5f, z), .06f, .06f); beam(v(-W, H, z), v(W, H, z), .05f, .05f); } beam(v(0, H + .62f, -L - .2f), v(0, H + .62f, L + .2f), .05f, .06f);
  for (int s = -1; s < 2; s += 2) { const V ridge = v(0, H + .66f, 0), eave = v(s * (W + .24f), H - .12f, 0), d = norm(eave - ridge), n = norm(v(s * .78f, .86f, 0)); const F len1 = len(eave - ridge); // planks under wet hides, or under cloth and planks for the French
    for (int i = 0; i < 9; i++) { const F z = -L - .1f + (i + .5f) * (2 * L + .2f) / 9; group((TEAMNO ? rgb(0x7f6a50) : rgb(0x6f4a2c)) * (.82f + .3f * hash3(i, s, 4)), .01f); box(WOOD, mix(ridge, eave, .5f) + v(0, 0, z), M{n, d, v(0, 0, 1)}, v(.03f, len1 * .5f, .138f), .012f); }
    if (TEAMNO) { group(TEAM * 1.05f, .02f); box(CLOTH, mix(ridge, eave, .5f) + n * .05f, M{n, d, v(0, 0, 1)}, v(.016f, len1 * .5f + .03f, .46f), .012f); group(rgb(0xe2c26a), .01f); for (int k = -1; k < 2; k += 2) box(CLOTH, mix(ridge, eave, .5f) + n * .062f + v(0, 0, k * .4f), M{n, d, v(0, 0, 1)}, v(.014f, len1 * .5f + .03f, .03f), .008f); }
    else { const int HC[4] = {0x8a5c38, 0xb18a62, 0x5c3a22, 0x9c7048}; for (int i = 0; i < 4; i++) { const F z = -L + .3f + i * .63f; group(rgb(HC[(i + (s > 0)) % 4]), .05f); box(LEATHER, mix(ridge, eave, .48f) + n * .05f + v(0, 0, z), M{n, d, v(0, 0, 1)} * yaw(.0f), v(.014f, len1 * .46f, .25f), .03f); ball(LEATHER, mix(ridge, eave, .92f) + n * .05f + v(0, -.04f, z + .08f), M{n, d, v(0, 0, 1)}, v(.03f, .13f, .11f)); } group(TEAM, .02f); box(CLOTH, mix(ridge, eave, .5f) + n * .07f, M{n, d, v(0, 0, 1)}, v(.014f, len1 * .5f + .03f, .15f), .012f); } }
  // the ram on its ropes
  const V o = v(0, .92f + swing * swing * .12f, swing); group(ROPEC, .01f); for (F z : {-.75f, .7f}) for (int s = -1; s < 2; s += 2) rc(LEATHER, v(s * .07f, H + .55f, z), o + v(s * .13f, .05f, z), .022f, .022f);
  group(rgb(0x6b4a2e), .02f); rc(LOG, o + v(0, 0, -1.35f), o + v(0, 0, 1.45f), .15f, .165f); group(IRONC * 1.7f, .03f); for (F z : {-.75f, .0f, .7f, 1.2f}) skirt(STEEL, o + v(0, 0, z + .04f), pitch(PI / 2), .08f, v(0, 0, 0), .18f, .18f, .18f, .18f, 0, 0);
  group(rgb(0x6c6a68), .05f); ball(STEEL, o + v(0, 0, 1.58f), I, v(.19f, .2f, .24f)); ball(STEEL, o + v(0, -.05f, 1.8f), I, v(.12f, .13f, .14f)); K = .02f; for (int s = -1; s < 2; s += 2) { V q = o + v(s * .15f, .13f, 1.58f); for (int i = 1; i < 8; i++) { const F a = i * .62f; const V n = o + v(s * (.17f + .035f * i), .0f + .17f * cosf(a), 1.5f - .15f * sinf(a)); rc(STEEL, q, n, .066f - i * .005f, .06f - i * .005f); q = n; } }
  pennant(v(0, H + .6f, -L - .1f), .8f, t);
}
static void catapult(F turn, F arm, bool stone, F t) { // arm: 0 wound right back, PI / 2 upright
  const F W = .5f; for (F z : {-.72f, .72f}) axle(z, W + .16f, .34f, turn);
  group(ASH, .012f); for (int s = -1; s < 2; s += 2) { beam(v(s * W, .52f, -1.25f), v(s * W, .52f, 1.2f), .085f, .1f); beam(v(s * W, .5f, .3f), v(s * W, 1.62f, .3f), .07f, .09f); beam(v(s * W, .6f, 1.1f), v(s * W, 1.5f, .36f), .045f, .06f, v(1, 0, 0)); beam(v(s * W, .6f, -.45f), v(s * W, 1.35f, .24f), .045f, .06f, v(1, 0, 0)); }
  for (F z : {-1.16f, 1.1f}) beam(v(-W, .52f, z), v(W, .52f, z), .07f, .07f); beam(v(-W - .12f, 1.64f, .3f), v(W + .12f, 1.64f, .3f), .09f, .09f); group(rgb(0x7a4a2a), .03f); rc(LEATHER, v(-.3f, 1.62f, .18f), v(.3f, 1.62f, .18f), .11f, .11f); // where the arm is stopped
  const V p = v(0, .6f, .12f), d = v(0, sinf(arm), -cosf(arm)), n = v(0, cosf(arm), sinf(arm)); group(ROPEC * .9f, .02f); rc(LEATHER, v(-W - .05f, .6f, .12f), v(W + .05f, .6f, .12f), .15f, .15f); for (int i = 0; i < 9; i++) { const F x = -W + .08f + i * (2 * W - .16f) / 8; skirt(LEATHER, v(x + .02f, .6f, .12f), along(v(1, 0, 0), v(0, 1, 0)), .04f, v(0, 0, 0), .168f, .168f, .168f, .168f, 0, 0); }
  group(rgb(0x8a5f38), .02f); rc(WOOD, p - d * .1f, p + d * 1.35f, .085f, .065f); const V cup = p + d * 1.48f; { Prim& b = ball(WOOD, cup, along(n, d), v(.23f, .13f, .23f)); (void)b; Prim& c = ball(WOOD, cup + n * .09f, along(n, d), v(.18f, .13f, .18f)); c.cut = true; c.k = .01f; } group(IRONC * 1.6f, .01f); for (F u : {.5f, .9f, 1.24f}) skirt(STEEL, p + d * (u + .03f), along(d, v(1, 0, 0)), .06f, v(0, 0, 0), .094f, .094f, .09f, .09f, 0, 0);
  if (stone) boulder(cup + n * .15f, .185f);
  // windlass, and the rope that hauls the arm down
  group(rgb(0x6a4527), .01f); rc(WOOD, v(-W - .16f, .72f, -1.02f), v(W + .16f, .72f, -1.02f), .075f, .075f); for (int s = -1; s < 2; s += 2) for (int i = 0; i < 2; i++) { const F a = arm * 2.5f + i * PI / 2; const V q = v(0, cosf(a), sinf(a)) * .3f; rc(WOOD, v(s * (W + .14f), .72f, -1.02f) - q, v(s * (W + .14f), .72f, -1.02f) + q, .025f, .025f); } group(ROPEC, .006f); if (arm < 1.3f) rc(LEATHER, p + d * 1.2f, v(0, .74f, -1.0f), .02f, .02f);
  boulder(v(.24f, .66f, .86f), .13f); boulder(v(-.02f, .65f, .95f), .125f); // two more to hand
  for (int s = -1; s < 2; s += 2) { const M S = M{v(0, 0, -s), v(0, 1, 0), v(s, 0, 0)}; group(TEAM * 1.05f, .01f); skirt(CLOTH, v(s * (W + .12f), .0f, 0) + v(0, 1.02f, .3f), along(v(s, 0, 0), v(0, 1, 0)), .05f, v(0, 0, 0), .24f, .24f, .24f, .24f, 0, 0); group(rgb(0xd9b457), .01f); ball(GOLD, v(s * (W + .14f), 1.02f, .3f), I, v(.05f, .07f, .07f)); (void)S; }
  pennant(v(W, 1.7f, .3f), .62f, t);
}
static void trebuchet(F turn, F arm, int load, F t) { // arm: how far the long end is above level, behind. load: 0 an empty sling, 1 a stone lying ready, 2 a stone swinging
  const F W = .66f, H = 2.5f; for (F z : {-1.05f, 1.05f}) axle(z, W + .2f, .4f, turn); const V p = v(0, H, 0);
  group(ASH, .012f); for (int s = -1; s < 2; s += 2) { beam(v(s * W, .56f, -1.7f), v(s * W, .56f, 1.55f), .09f, .11f); beam(v(s * W, .6f, -1.15f), v(s * W * .78f, H + .1f, -.03f), .065f, .08f, v(1, 0, 0)); beam(v(s * W, .6f, 1.15f), v(s * W * .78f, H + .1f, .03f), .065f, .08f, v(1, 0, 0)); beam(v(s * W, .6f, 0), v(s * W * .78f, H, 0), .055f, .07f, v(1, 0, 0)); beam(v(s * W * .9f, 1.45f, -.66f), v(s * W * .9f, 1.45f, .66f), .04f, .06f); beam(v(s * (W + .34f), .58f, 0), v(s * W * .84f, 1.7f, 0), .035f, .05f, v(0, 0, 1)); beam(v(0, .58f, 0), v(s * (W + .38f), .58f, 0), .05f, .06f); }
  for (F z : {-1.6f, -.55f, .55f, 1.45f}) beam(v(-W, .56f, z), v(W, .56f, z), .07f, .07f); group(rgb(0x7f5a38), .01f); for (int i = -1; i < 2; i++) beam(v(i * .13f, .66f, -1.6f), v(i * .13f, .66f, .4f), .055f, .02f); // the trough the stone slides along
  group(IRONC * 1.7f, .01f); rc(STEEL, v(-W * .95f, H, 0), v(W * .95f, H, 0), .06f, .06f); for (int s = -1; s < 2; s += 2) box(STEEL, v(s * W * .78f, H, 0), I, v(.07f, .12f, .1f), .02f);
  const V d = v(0, sinf(arm), -cosf(arm)); group(rgb(0x8a5f38), .02f); beam(p - d * .85f, p + d * 1.3f, .1f, .12f, v(1, 0, 0)); rc(WOOD, p + d * 1.1f, p + d * 2.65f, .1f, .05f); lash(p + d * 1.2f, .135f, d); lash(p + d * .55f, .16f, d); lash(p - d * .5f, .16f, d); lash(p + d * 2.f, .09f, d);
  // the counterweight hangs from the short end: a box of earth and stones
  const V h = p - d * .85f, box0 = h - v(0, .48f, 0); group(IRONC * 1.7f, .01f); rc(STEEL, h - v(.3f, 0, 0), h + v(.3f, 0, 0), .05f, .05f); for (int s = -1; s < 2; s += 2) rc(STEEL, h + v(s * .26f, 0, 0), box0 + v(s * .26f, .12f, 0), .032f, .032f);
  group(rgb(TEAMNO ? 0x7f6a50 : 0x74492a), .015f); box(WOOD, box0, I, v(.38f, .3f, .36f), .03f); group(IRONC * 1.5f, .01f); for (F y : {-.2f, .18f}) box(STEEL, box0 + v(0, y, 0), I, v(.4f, .03f, .38f), .02f); group(TEAM * 1.1f, .01f); for (int s = -1; s < 2; s += 2) { box(CLOTH, box0 + v(s * .405f, -.01f, 0), I, v(.012f, .13f, .17f), .01f); } box(CLOTH, box0 + v(0, -.01f, .385f), I, v(.18f, .13f, .012f), .01f); for (int i = 0; i < 6; i++) boulder(box0 + v((i % 3 - 1) * .22f, .33f, (i / 3 - .5f) * .3f), .11f);
  const V tip = p + d * 2.68f; V sl; if (load == 1) sl = v(0, .84f, -.35f); else if (load == 2) { const V b = v(0, -d.z, d.y); sl = tip - b * .75f + d * .35f; } else sl = arm > .6f ? tip + v(0, -.62f, arm > 1.5f ? .3f : -.15f) : tip + v(0, min(-.05f, .7f - tip.y), .45f);
  group(ROPEC, .008f); for (int s = -1; s < 2; s += 2) rc(LEATHER, tip, sl + v(s * .12f, .02f, 0), .018f, .018f); group(rgb(0x6a4327), .02f); ball(LEATHER, sl - v(0, .1f, 0), I, v(.19f, .05f, .2f)); if (load) boulder(sl, .2f);
  group(rgb(0x6a4527), .01f); rc(WOOD, v(-W - .2f, .86f, -1.5f), v(W + .2f, .86f, -1.5f), .08f, .08f); for (int s = -1; s < 2; s += 2) for (int i = 0; i < 2; i++) { const F a = arm * 3 + i * PI / 2; const V q = v(0, cosf(a), sinf(a)) * .36f; rc(WOOD, v(s * (W + .17f), .86f, -1.5f) - q, v(s * (W + .17f), .86f, -1.5f) + q, .028f, .028f); } if (arm < 1.f && load != 2) { group(ROPEC, .006f); rc(LEATHER, p + d * 1.7f, v(0, .9f, -1.5f), .022f, .022f); }
  pennant(v(W * .78f, H + .1f, 0), .75f, t);
}
// Every timber drops and turns as it goes, and comes to rest lying about. k: 0 whole .. 1 all of it down.
static void wreck(F k) {
  for (size_t i = 0; i < P.size(); i++) { Prim& p = P[i]; const int g = p.g; const F a = hash3(g, i, 1), b = hash3(g, i, 2), c = hash3(g, 7, 3), late = clampf(k * 1.5f - .3f * c, 0, 1), fall = late * late; const V m = p.mid; const F lie = .07f + .1f * a + min(m.y, 2.6f) * .05f; const V to = v(m.x * 1.12f + (b - .5f) * .7f, min(m.y, lie), m.z * 1.05f + (a - .5f) * .7f);
    const V ax = p.t == CONE ? norm(p.b - p.a) : p.R.y; M T = I; if (fabsf(ax.y) > .3f && p.t != BALL) { const V flat = norm(v(ax.x + (b - .5f) * .9f, 0, ax.z + (a - .5f) * 1.1f)); const V now = norm(mix(ax * (ax.y < 0 ? -1.f : 1.f), flat, fall)); const V from = ax * (ax.y < 0 ? -1.f : 1.f), h1 = norm(cross(from, now) + v(1e-4f, 0, 0)); const M A = along(from, h1), B = along(now, h1); T = M{B * inv(A, v(1, 0, 0)), B * inv(A, v(0, 1, 0)), B * inv(A, v(0, 0, 1))}; } else T = yaw((a - .5f) * 1.4f * fall);
    const V o = mix(m, to, fall) - T * m; p.a = T * p.a + o; p.b = p.t == SKIRT ? T * p.b : T * p.b + o; p.mid = T * p.mid + o; p.R = T * p.R; p.k = min(p.k, .002f); }
  // what was cut out of something goes: each piece is on its own now
  P.erase(remove_if(P.begin(), P.end(), [](const Prim& p) { return p.cut; }), P.end());
}
// A crewman with each hand on something: h0 and h1 are places on the machine.
static void worker(const Who& w, int anim, int f, M R, V o, V h0, V h1, F lean = .1f, F look = 0, F nod = 0) { const V H[3] = {inv(R, h0 - o), inv(R, h1 - o), v(lean, look, nod)}; HOLD = H; crewman(w, anim, f, R, o); HOLD = nullptr; }
static void step(V lo, V hi) { group(rgb(0x8a6038), .01f); const int n = 3; for (int i = 0; i < n; i++) { const F x = mix(lo.x, hi.x, (i + .5f) / n); box(WOOD, v(x, lo.y, (lo.z + hi.z) * .5f), I, v(fabsf(hi.x - lo.x) / n * .47f, .035f, (hi.z - lo.z) * .5f), .008f); } group(ASH, .01f); for (F u : {.15f, .85f}) { const F z = mix(lo.z, hi.z, u); beam(v(lo.x, lo.y - .06f, z), v(hi.x, lo.y - .06f, z), .035f, .03f); beam(v(lo.x, lo.y - .3f, z), v(mix(lo.x, hi.x, .8f), lo.y - .07f, z), .025f, .03f); } }
// A cannon: a banded barrel between two tall wheels, a split trail with a step for the gunner, and balls and powder to hand.
static const F BORE = .98f; // how high the barrel lies
static void cannon(F turn, F back, F t, bool pile) {
  const V o = v(0, 0, -back), d = norm(v(0, .07f, 1)); const V m = rgb(TEAMNO ? 0x5a6066 : 0x9a6c34) * (TEAMNO ? 1.f : 1.15f); axle(.1f - back, .54f, .58f, turn - back / .58f);
  group(ASH, .012f); for (int s = -1; s < 2; s += 2) { beam(o + v(s * .27f, .88f, .55f), o + v(s * .27f, .3f, -1.35f), .06f, .15f); beam(o + v(s * .27f, .58f, .1f), o + v(s * .27f, .95f, .1f), .07f, .12f); } for (F z : {.5f, -.45f, -1.3f}) beam(o + v(-.3f, z > 0 ? .84f : z > -1 ? .55f : .31f, z), o + v(.3f, z > 0 ? .84f : z > -1 ? .55f : .31f, z), .06f, .05f);
  group(rgb(0x8a6038), .01f); for (int i = -1; i < 2; i++) box(WOOD, o + v(i * .17f, .4f, -1.14f), pitch(-.0f), v(.078f, .03f, .3f), .008f); group(IRONC * 1.6f, .01f); rc(STEEL, o + v(0, .3f, -1.34f), o + v(0, .22f, -1.52f), .045f, .05f);
  const V p = o + v(0, BORE, .1f); auto at = [&](F z) { return p + d * z; }; const M A = along(d, v(0, 1, 0)); group(m, .03f); rc(STEEL, at(-.72f), at(-.1f), .215f, .2f); rc(STEEL, at(-.1f), at(1.2f), .185f, .135f); ball(STEEL, at(-.76f), A, v(.19f, .1f, .19f)); rc(STEEL, at(-.84f), at(-.95f), .045f, .04f); ball(STEEL, at(-1.0f), I, v(.075f, .075f, .075f)); rc(STEEL, at(1.16f), at(1.3f), .15f, .185f);
  { Prim& c = skirt(STEEL, at(1.5f), A, .5f, v(0, 0, 0), .1f, .1f, .1f, .1f, 0, 0); c.cut = true; c.k = .012f; } group(m * .72f, .01f); for (F z : {-.66f, -.12f, .42f, .9f}) { const F r0 = z < 0 ? .228f : .2f - (z * .045f); skirt(STEEL, at(z + .035f), A, .07f, v(0, 0, 0), r0, r0, r0, r0, 0, 0); } group(IRONC * 1.7f, .01f); rc(STEEL, at(0) - v(.36f, 0, 0), at(0) + v(.36f, 0, 0), .065f, .065f);
  group(TEAM * 1.05f, .01f); skirt(CLOTH, at(.24f), A, .1f, v(0, 0, 0), .196f, .196f, .2f, .2f, 0, 0); pennant(o + v(-.27f, .5f, -.55f), 1.15f, t);
  if (pile) for (int i = 0; i < 4; i++) { group(rgb(0x3a3d42), .004f); ball(STEEL, v(-.98f + (i == 3 ? 0 : (i - 1) * .15f), i == 3 ? .2f : .075f, -1.05f + (i == 1 ? .07f : 0)), I, v(.085f, .085f, .085f)); }
}
static void siege(const Who& w, int kind, int anim, int f) {
  P.clear(); G = 0; K = 0; const bool go = anim == WALK, hit = anim == FIGHT, down = anim == FALL; const F turn = go ? f * PI / 16 : 0, t = f * (anim == IDLE ? PI / 2 : PI / 4), jolt = go ? .02f * fabsf(sinf(t)) : 0, br = anim == IDLE ? .03f * sinf(t) : 0;
  Who mate = w; mate.hat = CAP; mate.hair = 0x2c1c12; mate.top = TEAMNO ? 0x8a8f6a : 0x8b6b42; const Who lass = Who{true, TEAMNO ? 0xe0ac88 : 0xcf9870, TEAMNO ? 0x8a4420 : 0x2c1c12, TEAMNO ? 0x2f4f98 : 0x98282d, 0xe2d8c0, 0, KERCHIEF, 0, 0};
  const V up = v(0, 1, 0); const int feet = go ? WALK : IDLE, ff = anim == FIGHT ? 0 : f; (void)up;
  if (kind == 37) {
    static const F SWING[8] = {.05f, -.1f, -.25f, -.42f, -.55f, .5f, .32f, .12f}, ARM[8] = {.2f, .5f, .8f, 1, 1, 0, 0, .1f}; const F a = hit ? ARM[f] : go ? .3f : .12f; ramMachine(turn, hit ? SWING[f] : go ? .05f * sinf(t) : 0, t); if (down) wreck(f / 7.f);
    if (down) { crewman(w, FALL, f, yaw(1.2f), v(.5f + f * .11f, 1.25f * max(0.f, 1 - f / 5.f), -.1f)); crewman(lass, FALL, f, I, v(-.3f, 0, -1.7f)); }
    else { // one of them rides on the roof and calls the stroke, the other puts her back into it from behind
      const V o = v(0, 1.24f + jolt, .25f); MOUNT = true; worker(w, IDLE, ff, I, o, o + mix(v(-.3f, 1.25f, .5f), v(-.3f, 1.95f, .08f), a), o + v(.2f, 1.0f, .3f), .1f - .1f * a, br * 3, 0); MOUNT = false;
      const V p = v(-.0f, 0, -1.84f); worker(lass, feet, ff, I, p, v(-.24f, 1.05f, -1.36f), v(.24f, 1.05f, -1.36f), go ? .34f : .22f); } }
  else if (kind == 38) {
    static const F ARM[8] = {1.42f, 1.1f, .72f, .36f, .06f, .8f, 1.56f, 1.48f}; const F arm = hit ? ARM[f] : .06f; catapult(turn, arm, hit ? f == 4 || f == 5 : !go, t); step(v(.56f, .76f, -.98f), v(1.0f, .76f, -.12f)); if (down) wreck(f / 7.f);
    if (down) { crewman(lass, FALL, f, yaw(1.1f), v(.9f + f * .05f, .78f * max(0.f, 1 - f / 4.f), -.5f)); crewman(w, FALL, f, yaw(-.5f), v(-.6f, 0, -1.6f)); }
    else { // she stands on the step and loads it, he winds
      const V o = v(.79f, .8f + jolt, -.56f); const bool load = hit && f < 4; const M R = yaw(load ? -1.2f : hit ? -.1f : .25f); const V st = o + R * v(0, 1.12f + (f == 3) * .1f, .36f); if (load) { worker(lass, IDLE, 0, R, o, st + R * v(-.13f, 0, 0), st + R * v(.13f, 0, 0), .1f, 0, .15f); boulder(st, .15f); } else worker(lass, IDLE, ff, R, o, v(.5f, 1.52f, .22f), o + R * v(.25f, hit ? 1.5f : .98f, hit ? .4f : .12f), .06f, br * 4, 0);
      const F a = arm * 2.5f; const V c = v(-.64f, .72f, -1.02f), q = v(0, cosf(a), sinf(a)) * .26f * (cosf(a) < 0 ? -1.f : 1.f); worker(w, feet, ff, yaw(.0f), v(-.72f, 0, -1.56f), c + q + v(-.07f, 0, 0), c + q + v(.06f, 0, 0), go ? .36f : .3f, 0, .1f); } }
  else if (kind == 39) {
    static const F ARM[8] = {1.5f, 1.02f, .48f, -.15f, -.82f, .05f, 1.15f, 1.85f}; const F arm = hit ? ARM[f] : -.82f; trebuchet(turn, arm, hit ? f == 4 ? 1 : f == 5 || f == 6 ? 2 : 0 : go ? 0 : anim == IDLE, t); step(v(.74f, .9f, .48f), v(1.2f, .9f, 1.36f)); if (down) wreck(f / 7.f);
    if (down) { crewman(lass, FALL, f, yaw(1.1f), v(1.1f + f * .05f, .9f * max(0.f, 1 - f / 4.f), .8f)); crewman(w, FALL, f, yaw(-.5f), v(-.7f, 0, -2.1f)); }
    else { // she stands up front and lets it go, he winds
      const V o = v(.98f, .94f + jolt, .9f); const F pull = hit && f > 3 ? 1 : 0; worker(lass, IDLE, ff, yaw(hit ? -.5f : .2f), o, v(.63f, 2.05f, .46f), o + v(.26f, pull ? 1.55f : .98f, pull ? .3f : .14f), .05f, br * 4, 0);
      const F a = arm * 3; const V c = v(-.83f, .86f, -1.5f), q = v(0, cosf(a), sinf(a)) * .3f * (cosf(a) < 0 ? -1.f : 1.f); worker(w, feet, ff, I, v(-.9f, 0, -2.04f), c + q + v(-.07f, 0, 0), c + q + v(.06f, 0, 0), go ? .34f : .28f, 0, .1f); } }
  else { // the gunner stands on the trail with a burning match on a stick, and she rams the next charge home
    static const F KICK[8] = {.06f, 0, 0, 0, 0, .34f, .24f, .14f}; const F kick = hit ? KICK[f] : 0; cannon(turn, kick, t, !go); if (down) wreck(f / 7.f);
    if (down) { crewman(w, FALL, f, yaw(.3f), v(-.1f, .42f * max(0.f, 1 - f / 4.f), -1.3f)); crewman(lass, FALL, f, yaw(1.2f), v(1.1f, 0, .7f)); }
    else {
      const V o = v(-.0f, .43f + jolt, -1.16f - kick); const bool fire = hit && (f == 4 || f == 5); const V h = o + (fire ? v(-.26f, 1.16f, .42f) : v(-.32f, 1.05f, .2f)), e = fire ? v(-.02f, BORE + .24f, -.46f - kick) : o + v(-.42f, 2.0f, .34f); worker(w, IDLE, ff, I, o, h, o + (fire ? v(.24f, 1.5f, .2f) : v(.24f, .95f, .14f)), fire ? .16f : .03f, br * 4, 0);
      { const V d = norm(e - h); group(rgb(0x8a5d33), 0); rc(WOOD, h - d * .4f, e, .018f, .016f); group(ROPEC, .004f); for (int i = 0; i < 3; i++) rc(LEATHER, e - d * (.05f + i * .05f), e - d * (.08f + i * .05f), .03f, .03f); group(rgb(0xff7a20)); ball(PLAIN, e + d * .02f, I, v(.03f, .03f, .03f)); }
      const bool ram = hit && f < 4; static const F IN[4] = {.0f, .5f, .15f, .6f}; if (ram) { const V a = v(0, BORE + .1f, 1.95f - IN[f]), b = a + v(.02f, -.03f, 1.5f); group(rgb(0x8a5d33), 0); rc(WOOD, a, b, .022f, .022f); group(rgb(0xb0a68c), .02f); rc(LEATHER, a, a + v(0, 0, .18f), .085f, .085f); const V p = v(.5f, 0, 2.45f); worker(lass, IDLE, 0, yaw(-PI + .55f), p, mix(a, b, .66f), mix(a, b, .36f), .14f); }
      else { const M R = yaw(go ? 0 : hit ? -.5f : .35f); const V p = go ? v(.94f, 0, -.62f) : v(1.02f, 0, hit ? 1.75f : 1.1f); if (go) worker(lass, WALK, f, I, p, v(.4f, .72f, -.3f), v(.66f, 1.1f, -.14f), .3f); else if (hit) worker(lass, IDLE, 0, R, p, p + R * v(-.1f, 1.62f, .06f), p + R * v(.1f, 1.62f, .06f), .2f, 0, .25f); else { worker(lass, IDLE, f, R, p, p + R * v(-.26f, 1.12f, .24f), p + R * v(.26f, .9f, .1f)); const V a = p + R * v(-.28f, .03f, .28f), b = p + R * v(-.25f, 2.0f, .22f); group(rgb(0x8a5d33), 0); rc(WOOD, a, b, .022f, .022f); group(rgb(0xb0a68c), .02f); rc(LEATHER, b - v(0, .18f, 0), b, .085f, .085f); } } } }
  (void)mate; finish();
}

static const Who V8_[1] = {{false, 0xd09a72, 0x4f3220, 0x9a7748, 0, 0x5a4c3c, STRAWHAT, 1, 0}}; static const int CARRY_ = C_MEAT;
#include "ships.h"

// ---- camera and light ----
int main(int argc, char** argv) {
  const string name = argv[1]; const F scale = argc > 3 ? atof(argv[3]) : 3; const int only = argc > 4 ? atoi(argv[4]) : -1, oneF = argc > 5 ? atoi(argv[5]) : -1, oneD = argc > 6 ? atoi(argv[6]) : -1;
  // name: v0..v7 look, or s2..s9 kind (s24..s26 on horseback, s37..s39 siege machines, s42..s44 and s49 ships), then b or f for the side; or stag, doe, goat, goatmill; or balloonb, balloonf; or wreck, crabs, lobsters, mussels. Anim 99 turns the figure round in 192 steps.
  const bool mill = name == "goatmill", tame = mill || name.compare(0, 7, "balloon") == 0 || name == "stag" || name == "doe" || name == "goat" || name == "dog" || name == "hen" || wild(name) || onShore(name), spun = only == 99;
  const bool beach = onShore(name), hulk = name == "wreck", fly = name.compare(0, 7, "balloon") == 0, fr = name.back() == 'f'; TEAMNO = fr; TEAM = rgb(fr ? 0x2f4f98 : 0x9c262b); TEAM2 = rgb(fr ? 0x243d78 : 0x7a2024); const int n = atoi(name.c_str() + 1); const bool boat = name[0] == 's' && ((n >= 42 && n <= 44) || n == 49), engine = boat || (name[0] == 's' && ((n >= 37 && n <= 39) || n == 48)), horsed = engine || (name[0] == 's' && n >= 24 && n != 46); Who w{};
  static const Who V8[8] = {
    {false, 0xd09a72, 0x4f3220, 0x9a7748, 0, 0x5a4c3c, STRAWHAT, 1, 0}, {true, 0xe0ac88, 0x7d3f1f, 0x2f5a9a, 0xe6dfd0, 0, NONE, 0, 0},
    {false, 0xc48a60, 0x2a1c14, 0x667a88, 0, 0x5b4630, HOOD, 1, 0}, {true, 0xd49e78, 0x3a2417, 0x5c7a44, 0xe2d8c0, 0, COIF, 0, 0},
    {false, 0xdcaa84, 0xa06c34, 0xb59a68, 0, 0x4a5550, NONE, 0, 0}, {true, 0xcf9870, 0x2c1c12, 0x9a5a34, 0xd8c8a2, 0, KERCHIEF, 0, 0},
    {false, 0xd09a72, 0x9c948a, 0x6d4f34, 0, 0x4c4c4e, CAP, 2, 0}, {true, 0xe6b896, 0xb8873f, 0x74507f, 0xe0d4b8, 0, STRAWHAT, 0, 0} };
  if (tame) {} else if (name[0] == 'v') { w = V8[n]; if (n == 1) w.top = fr ? 0x2f4f98 : 0x98282d; }
  else { int k = n == 5 && fr ? 6 : n; w = Who{false, 0xd09a72, 0x4f3220, k == 3 ? (fr ? 0x2c4a8e : 0x90262a) : k == 4 ? 0xb39d74 : fr ? 0x2f4f98 : 0x9c262b, 0, k == 2 ? 0x858e94 : 0x66543c, k == 2 ? HELM : k == 3 ? LCAP : k == 4 ? BAND : k == 5 ? HOOD : KETTLE, k == 4 ? 0 : 1, k};
    if (k == 7) w.hat = GREAT, w.beard = 0; if (k == 8) w = Who{true, 0xe0ac88, 0x8a4420, 0xc99a3c, fr ? 0x2f4f98 : 0x9c262b, 0, FEATHER, 0, 8}; if (k == 9) w = Who{false, 0xdcaa84, fr ? 0x5a4030 : 0x9c948a, fr ? 0xcfc4ac : 0x6b4a30, 0, 0x4a3a2c, TONSURE, 0, 9};
    if (k == 46) w = Who{false, 0xc48a60, 0x3a2417, fr ? 0x2f4f98 : 0x9c262b, 0, 0x6b5a44, LCAP, 1, 11}; if (k == 47) w = Who{false, 0xd09a72, 0x4f3220, 0xe9dfc4, 0, 0x858e94, GREAT, 0, 12};
    if (k == 24) w = Who{false, 0xd09a72, 0x6a3a1c, fr ? 0xb0986c : 0xa88a58, 0, 0x5b4630, LCAP, 0, 10}; if (k == 25) w = Who{false, 0xc48a60, 0x2a1c14, fr ? 0x2f4f98 : 0x9c262b, 0, 0x5a4c3c, HOOD, 1, 5}; if (k == 26) w = Who{false, 0xd09a72, 0x4f3220, fr ? 0x2f4f98 : 0x9c262b, 0, 0x858e94, HELM, 1, 2}; if (engine) w = Who{false, 0xd09a72, 0x4f3220, fr ? 0x2f4f98 : 0x9c262b, 0, 0x5b4630, KETTLE, 1, 0}; }
  if (fly) w = fr ? Who{true, 0xcf9870, 0x2c1c12, 0x9a5a34, 0xd8c8a2, 0, KERCHIEF, 0, 0} : Who{false, 0xd09a72, 0x6a3a1c, 0x9a7748, 0, 0x4c4c4e, CAP, 2, 0};
  vector<int> anims; if (spun) anims = {99}; else if (mill || fly || beach) anims = {0}; else if (tame) anims = {0, 1, 2, 3}; else if (name[0] == 'v') { for (int i = IDLE; i <= C_MEAT; i++) anims.push_back(i); anims.push_back(STAB); anims.push_back(FORK); anims.push_back(FALL); anims.push_back(C_STONE); } else anims = {IDLE, WALK, FIGHT, FALL};
  const F PX = 23 * scale; const F FAR = fly ? 11 : engine || hulk ? 8 : tame || horsed ? 5 : 3; const V Lc = norm(v(-.62f, .82f, .5f)), Fc = norm(v(.8f, .25f, .35f)); static const F AX[5] = {.5f, .2f, .6f, .8f, .4f}, AY[5] = {.5f, .4f, .15f, .6f, .85f};
  const bool LOW = getenv("LOW"); // for the cards on the start screen: seen nearly level, not from the game's height
  FILE* out = fopen(argv[2], "wb");
  for (int an : anims) { if (only >= 0 && an != only) continue; STONES = an == C_STONE; if (STONES) an = C_GOLD; const bool big = (w.kind == 7 || w.kind == 11) && an == FIGHT; const int TALL = fly ? 172 : engine || hulk ? 190 : horsed ? 124 : tame || an == FALL || big ? 88 : 70, FEET = fly ? 156 : engine || hulk ? 136 : horsed ? 86 : big ? 74 : tame || an == FALL ? 62 : 56; const int WIDE = fly ? 92 : engine || hulk ? 210 : horsed ? 132 : tame || an == FALL ? 124 : an == FORK || big ? 100 : spun ? 64 : 58, WD = WIDE * scale, HT = TALL * scale, OX = WD / 2, OY = FEET * scale; vector<unsigned char> img(WD * HT * 4); const bool ground = !fly && (tame || spun || getenv("PRINT")); int frames = fly || mill ? 128 : spun ? 192 : hulk ? 1 : beach ? 8 : tame ? (an == 0 ? 12 : an == 3 ? 1 : 8) : an == IDLE ? 4 : 8; const int dirs = mill || fly || spun || beach ? 1 : tame ? 8 : 5; for (int f = 0; f < frames; f++) { if (oneF >= 0 && f != oneF) continue; if (fly) balloon(w, .5f * sinf(f * 4 * PI / 128)); else if (mill) goatMill(f * 2 * PI / 128, f * 2 * PI / 16); else if (beach) shore(name, spun ? 0 : f); else if (tame) animal(name, spun ? 0 : an, spun ? 0 : f); else if (boat) ship(w, n, spun ? IDLE : an, spun ? 0 : f); else if (engine) siege(w, n, spun ? IDLE : an, spun ? 0 : f); else if (horsed) rider(w, n, spun ? IDLE : an, spun ? 0 : f); else figure(w, spun ? IDLE : an, spun ? 0 : f); for (int d = 0; d < dirs; d++) { if (oneD >= 0 && d != oneD) continue;
    const M view = yaw(fly ? f * 2 * PI / 128 : spun && !mill ? -f * 2 * PI / 192 : d * PI / 4); const F s30 = LOW ? .17f : .5f, c30 = LOW ? .9854f : .8660254f; const V fw = inv(view, v(0, -s30, -c30)), upv = inv(view, v(0, c30, -s30)), rt = inv(view, v(1, 0, 0)), L = inv(view, Lc), Fl = inv(view, Fc), eye = fw * -1;
    vector<unsigned char> near(WD * HT, ground); for (const Prim& p : P) if (!p.cut) { const F pad = (p.k * .3f + .03f) * PX + 1; F r = (p.rad + p.k * .3f + .03f) * PX, cx = OX + dot(p.mid, rt) * PX, cy = OY - dot(p.mid, upv) * PX; for (int y = max(0, int(cy - r)); y < min(HT, int(cy + r) + 2); y++) for (int x = max(0, int(cx - r)); x < min(WD, int(cx + r) + 2); x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < (r + 1) * (r + 1)) {
        const F X = x - cx, Y = y - cy; // long pieces cover much less than the circle round them
        if (p.t == CONE) { const V d = (p.b - p.a) * .5f; const F ex = dot(d, rt) * PX, ey = -dot(d, upv) * PX, l = ex * ex + ey * ey, t = l > 0 ? clampf((X * ex + Y * ey) / l, -1, 1) : 0; if (hypotf(X - ex * t, Y - ey * t) > max(p.r1, p.r2) * PX + pad) continue; }
        if (p.t == BOX) { const V e[3] = {p.R.x * p.s.x, p.R.y * p.s.y, p.R.z * p.s.z}; F u[3], w[3]; for (int i = 0; i < 3; i++) u[i] = dot(e[i], rt) * PX, w[i] = -dot(e[i], upv) * PX; bool off = false; for (int i = 0; i < 3 && !off; i++) { const F l = hypotf(u[i], w[i]); if (l < 1e-3f) continue; const F nx = -w[i] / l, ny = u[i] / l; F reach = p.r1 * PX + pad; for (int j = 0; j < 3; j++) reach += fabsf(u[j] * nx + w[j] * ny); off = fabsf(X * nx + Y * ny) > reach; } if (off) continue; }
        near[y * WD + x] = 1; } }
    for (int py = 0; py < HT; py++) for (int px = 0; px < WD; px++) { V sum{0, 0, 0}; F cov = 0; if (!near[py * WD + px]) { memset(&img[(py * WD + px) * 4], 0, 4); continue; }
      for (int k = 0; k < 5; k++) { F X = (px + AX[k] - OX) / PX, Y = (OY - (py + AY[k])) / PX; V o = rt * X + upv * Y - fw * FAR; F T = tame || horsed ? 1.5f : 1.2f; int g = -1, id = 0; bool hit = false; F near1 = 9; // the ground point under (0,0) sits at the origin
        for (int i = 0; i < (tame || horsed ? 170 : 110) + 90 * boat && T < FAR * 2 - 1.2f; i++) { V q = o + fw * T; F e = scene(q, &g, &id); if (e < .0011f && g >= 0) { hit = true; break; } near1 = min(near1, e); T += max(e * .82f, .0009f); } if (!hit || (ground && (o + fw * T).y < .004f)) { if (!ground) continue; V q = o + fw * (-o.y / fw.y) + v(0, .012f, 0); F sh = 1, s = .02f; const V soft = norm(L + v(AX[k] - .5f, 0, AY[k] - .5f) * .05f); for (int i = 0; i < 60 && s < 3; i++) { F e = scene(q + soft * s); if (e < .006f) { sh = 0; break; } near1 = min(near1, e - s * .05f); s += clampf(e * .9f, .008f, .4f); } cov += .5f * (1 - sh); if (!k && !hit && near1 > .04f && sh > 0) break; continue; }
        V q = o + fw * T; if (q.y < -.02f) continue; const Prim& p = P[id]; const F h = .0025f; auto D = [&](V z) { return groupD(g, z, nullptr); }; F d0 = D(q); V N = norm(v(D(q + v(h, 0, 0)) - d0, D(q + v(0, h, 0)) - d0, D(q + v(0, 0, h)) - d0));
        const F b = .004f; F t0 = tex(p, q); V gr = v(tex(p, q + v(b, 0, 0)) - t0, tex(p, q + v(0, b, 0)) - t0, tex(p, q + v(0, 0, b)) - t0) * (1 / b); gr = gr - N * dot(gr, N); F gl = len(gr); if (gl > 1.1f) gr = gr * (1.1f / gl); V B = norm(N - gr * .8f);
        F gloss, shine; V c = paint(p, q, gloss, shine); F sun = max(dot(B, L), 0.f), sh = 1; if (dot(N, L) > 0) { F s = .02f; for (int i = 0; i < 26 && s < (engine ? 2.2f : .9f); i++) { F e = scene(q + N * .008f + L * s); sh = min(sh, 9 * e / s); if (sh < .02f) { sh = 0; break; } s += clampf(e, .012f, .09f); } } else sh = 0; sh = clampf(sh, 0, 1);
        F ao = 0, wt = 1; for (int i = 1; i <= 4; i++) { F s = .028f * i; ao += (s - scene(q + N * s)) * wt; wt *= .7f; } ao = clampf(1 - ao * 5.5f, .18f, 1);
        F fill = max(dot(B, Fl), 0.f); V light = v(1.5f, 1.34f, 1.08f) * (sun * sh) + v(.27f, .31f, .39f) * ((.62f + .38f * B.y) * ao) + v(.13f, .11f, .085f) * (fill * ao); if (p.m == CANVAS) light = light * v(1.05f, 1.03f, 1) + v(.12f, .1f, .07f) + v(1.5f, .62f, .16f) * (smooth(MOUTH + 1.5f, MOUTH, q.y) * .55f); if (fly && p.m == PLAIN && p.c.x > .9f) light = v(2.2f, 1.6f, 1); if (p.m == SKIN || p.m == FACE) light = light + v(.09f, .03f, .015f) * ao;
        V H = norm(L + eye); F sp = powf(max(dot(B, H), 0.f), gloss) * shine * sh * 1.1f; if (p.m == STEEL || p.m == MAIL || p.m == GOLD) { V r = fw - B * (2 * dot(fw, B)); sp += shine * .26f * smooth(.15f, .95f, r.y) * ao; if (p.m != GOLD) light = light * mix(.5f, 1.f, smooth(-.7f, .6f, r.y)); } V col = c * light + (p.m == GOLD ? c * 1.6f : v(1, .97f, .9f)) * sp; sum = sum + col; cov++; }
      unsigned char* o = &img[(py * WD + px) * 4]; if (cov == 0) { o[0] = o[1] = o[2] = o[3] = 0; continue; } V c = sum * (1 / cov); { F y = dot(c, v(.25f, .65f, .1f)); c = mix(v(y, y, y), c, .84f); } auto enc = [](F x) { x = x * .92f; x = x * (2.51f * x + .03f) / (x * (2.43f * x + .59f) + .14f); return (unsigned char)(255 * powf(clampf(x, 0, 1), 1 / 2.2f) + .5f); }; o[0] = enc(c.x); o[1] = enc(c.y); o[2] = enc(c.z); o[3] = 255 * cov / 5; }
    int hd[6] = {an, f, d, WD, HT, OY}; fwrite(hd, 4, 6, out); fwrite(img.data(), 1, img.size(), out); } } }
  fclose(out);
}
