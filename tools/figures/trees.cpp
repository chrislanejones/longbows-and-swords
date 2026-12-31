// Grows the game's trees and stumps and renders them. Branches reach for points scattered through a crown, thicken towards
// the trunk like real ones, and carry thousands of separate leaves or needles.
// Usage: trees <species 0..13 | stump0..2 | log0..13> <individual, or for a felled tree its state * 2 + which way it fell> <out.raw> [scale] [turn in degrees]
#include "plants.h"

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

// A felled tree beside its stump, along the screen: 0 as it came down, 1 with the branches off, 2 the last of the trunk.
static void lay(int kind, int stage, F way) {
  static const F KEEP[3] = {200, 62, 27}; const F cut = 6, across = .7071f; const V along = v(across * way, -across * way, 0), side = v(across, across, 0), wood = rgb(0xd9b27a);
  vector<Shape> was; was.swap(S); F thick = 0; int stem = OAKBARK; auto to = [&](V p) { const F l = (p.z - cut) * .84f, h = p.x * across - p.y * across, w = p.x * across + p.y * across; V q = along * (l + 9) + side * (w * .8f) + v(0, 0, h * way * .7f + 2.6f + l * (stage ? .01f : .13f)); if (q.z < .8f) q.z = .8f + fmodf(fabsf(q.z) * .37f, 1.6f); return q; };
  auto dir = [&](V d) { return along * (d.z * .84f) + side * (d.x * across + d.y * across) + v(0, 0, (d.x - d.y) * across * way); };
  F cutAt = 0; for (Shape& s : was) { const F lo = min(s.a.z, s.t == LIMB ? s.b.z : s.a.z); if (lo < cut || lo > KEEP[stage]) continue; if (stage && (s.t != LIMB || s.r0 < (kind == 13 ? .5f : 1.25f))) continue;
    if (s.t == LIMB) { if (s.r0 > thick) thick = s.r0, stem = s.bark; if (s.r0 > thick * .8f) cutAt = max(cutAt, s.b.z); s.a = to(s.a); s.b = to(s.b); if (stage && s.r0 < 2.2f && len(s.b - along * dot(s.b, along)) > 9) continue; } else if (s.t == LEAF) { s.a = to(s.a); s.b = dir(s.b); s.s = dir(s.s); s.n = norm(dir(s.n) + v(0, 0, .8f)); if (s.a.z + s.b.z < .4f) s.b.z = .4f - s.a.z; } else s.a = to(s.a); S.push_back(s); }
  if (stage && kind != 13 && cutAt < KEEP[stage] - 4) { const F r = max(thick, 2.4f); thick = r; limb(to(v(0, 0, cut)) + v(0, 0, r - 2.4f), to(v(0, 0, KEEP[stage])) + v(0, 0, r - 2.4f), r, r * .8f, stem, was[0].c); }
  const V f = along * 9 + v(0, 0, 2.8f); limb(f - along * 1.1f, f + along * 2, thick * .84f, thick * .84f, SMOOTH, wood);
  for (int i = 0; i < (stage ? 70 : 26); i++) { const F l = rnd(2, stage ? 60 : 20); const V d = norm(v(rnd(-1, 1), rnd(-1, 1), .15f)); leaf(along * l + side * rnd(-9, 9) + v(0, 0, .3f), d * rnd(1, 2.4f), norm(cross(d, v(0, 0, 1))) * .5f, rgb(0xcfa869) * rnd(.7f, 1.1f), v(0, 0, 1)); }
  if (stage) for (int i = 0; i < (stage > 1 ? 3 : 2); i++) { const V p = along * (stage > 1 ? 40 + i * 5.f : 62 + i * 6.f) + side * (i % 2 ? 4.f : -4.f) + v(0, 0, 2.4f), d = norm(side + along * rnd(-.3f, .3f)) * 6; limb(p - d, p + d, 2.4f, 2.3f, stem == BIRCH ? SMOOTH : stem, was[0].c); limb(p + d, p + d * 1.12f, 2, 2, SMOOTH, wood); } // billets already split off
}

int main(int argc, char** argv) {
  const string name = argv[1]; const int one = atoi(argv[2]); const F scale = argc > 4 ? atof(argv[4]) : 3, turn = argc > 5 ? atof(argv[5]) * 3.14159265f / 180 : 0; const bool shown = argc > 5;
  seed = 9001 + one * 7717; for (char c : name) seed = seed * 31 + c; for (int i = 0; i < 9; i++) rnd(); static const F SIZE[3] = {1, .84f, 1.12f};
  if (name[0] == 's') { static const int B[3] = {OAKBARK, PINE, BIRCH}; stump(B[name.back() - '0']); } else if (name[0] == 'l') { const int k = atoi(name.c_str() + 3); tree(k, .9f); lay(k, one / 2, one % 2 ? -1 : 1); shoot(argv[3], scale, turn, shown, 132, 60, 60); return 0; } else tree(atoi(name.c_str()), SIZE[one]);
  shoot(argv[3], scale, turn, shown);
}
