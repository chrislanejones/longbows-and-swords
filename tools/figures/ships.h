// ---- ships: a fishing boat, a transport, a galley of archers and a galleon with a great gun. Included by render.cpp. ----
// They point along z and float with the water at y = 0: what is below it is not drawn. FIGHT hauls the net or shoots, FALL sinks.
struct Form { F B, H, L, rise, full, castle; }; // half the beam, height of the side, half the length, how far the ends sweep up, how round the stern is
static const Form FORMS[5] = {{.72f, .58f, 2.0f, .42f, 3.2f, 0}, {1.18f, .95f, 2.75f, .7f, 5.f, 0}, {.88f, .92f, 3.35f, .75f, 3.4f, 1}, {1.12f, 1.06f, 3.45f, .46f, 4.2f, 1}, {.92f, .8f, 2.25f, .62f, 4.2f, 0}};
static const F DECKS[5] = {.16f, .5f, .5f, .55f, -.25f};
static V hullAt(const Form& s, F z, F y) { // x: half the beam there, y: the top of the side, z: how long the ship is at that height
  const F u0 = clampf(z / s.L, -1, 1), top = s.H + s.rise * powf(fabsf(u0), 2.6f) * (u0 > 0 ? 1.15f : 1), t = clampf((y + .45f) / (top + .45f), 0, 1), L = s.L * (.84f + .16f * t), u = clampf(z / L, -1, 1);
  const F b = s.B * (u > 0 ? powf(1 - powf(u, 2.3f), .8f) : powf(1 - .82f * powf(-u, s.full), .7f)); return v(b * (.58f + .42f * powf(t, .6f)), top, L);
}
static Form formOf(const Prim& p) { return {p.s.x, p.s.y, p.s.z, p.r1, p.fold, 0}; }
static F hullD(const Prim& p, V l) {
  const Form s = formOf(p); const V h = hullAt(s, l.z, l.y); const F ax = fabsf(l.x), az = fabsf(l.z); F d = max(max((ax - h.x) * .8f, l.y - h.y), max(-.5f - l.y, az - h.z));
  return max(d, -max(max((ax - h.x + .075f) * .8f, p.r2 - l.y), az - h.z + .1f)) * .72f;
}
static F sailD(const Prim& p, V l) { // hangs from the yard at y = 0, filled towards z
  const F t = clampf(-l.y / p.s.y, 0, 1), w = p.s.x * mix(1, p.r1, t), x = clampf(l.x / w, -1, 1), full = p.s.z * sinf(PI_ * powf(t, .75f) * .92f) * (1 - .7f * x * x) + .03f * sinf(l.x * 5 + p.fold) * t, foot = p.s.y * (1 - .1f * (1 - x * x));
  return max(fabsf(l.z - full) - .016f, max(fabsf(l.x) - w, max(l.y, -l.y - foot))) * .6f;
}
static V hullPaint(const Prim& p, V l) {
  const Form s = formOf(p); const V h = hullAt(s, l.z, l.y); const bool deck = fabsf(l.x) < h.x - .05f && l.y < p.r2 + .03f; F a, b; if (deck) a = l.x / .15f, b = l.z; else a = (h.y - l.y) / .135f, b = l.z;
  const int row = (int)floorf(a), one = (int)floorf(b / .95f + row * .37f); const F gap = a - row; V c = p.c * mix(.74f, 1.16f, hash3(row, one, 5)); if (deck) c = c * 1.25f; else if (row == 1) c = TEAM * mix(.85f, 1.1f, hash3(one, 2, 7));
  const F end = b / .95f + row * .37f; if (gap < .13f || end - floorf(end) < .02f) c = c * .45f; c = c * mix(.72f, 1.14f, noise(v(l.x * 26, l.y * 26, l.z * 3.5f)));
  if (!deck) { c = mix(c, rgb(0x2c2a1c), smooth(.34f, .1f, l.y + .1f * noise(l * 5)) * .75f); c = mix(c, rgb(0x55653c), smooth(.17f, .06f, l.y + .06f * noise(l * 8)) * .6f); } return c;
}
static V sailPaint(const Prim& p, V l) {
  const int kind = (int)p.r2; const F W = p.s.x, h = p.s.y; V cream = rgb(0xe6dcc2), c = cream; const F y = l.y + h * .5f;
  if (kind == 0) { if (TEAMNO) { c = TEAM * 1.15f; const F g = .62f; const F r = floorf(y / g + .5f); const F u = l.x / g + (fmodf(fabsf(r), 2) > .5f ? .5f : 0); const F x = (u - floorf(u) - .5f) * g, w = y - r * g; if (lily(x * 1.05f, w * 1.05f)) c = rgb(0xe6b93c); if (W - fabsf(l.x) < .1f || fabsf(y) > h * .5f - .08f) c = rgb(0xe6b93c); }
    else if (fabsf(l.x) < .2f || fabsf(y - .05f) < .2f) c = TEAM * 1.25f; }
  else if (kind == 1) { const F u = l.x / .46f + .5f; if ((int)floorf(u) & 1) c = TEAM * 1.2f; }
  else { c = rgb(0xc9b083); if (fabsf(y + h * .18f) < .15f) c = TEAM * 1.2f; if (fabsf(l.x - .3f) < .17f && fabsf(y - .32f) < .14f) c = rgb(0xa98a58); }
  const F seam = l.x / .46f; if (fabsf(seam - floorf(seam + .5f)) < .03f) c = c * .78f; if (fabsf(y - h * .24f) < .018f) c = c * .7f;
  return mix(c, rgb(0x7a6848), smooth(.5f, .9f, noise(l * 2.3f)) * .28f) * mix(.84f, 1.06f, noise(v(l.x * 3, l.y * 1.2f, 2)));
}
static void hull(int i) {
  const Form& s = FORMS[i]; group(rgb(TEAMNO ? 0x7d5f3c : 0x76492a), 0); { Prim& p = push(HULL, PLANKS, v(0, 0, 0), v(0, 0, 0), I, v(s.B, s.H, s.L), s.rise, DECKS[i]); p.fold = s.full; p.mid = v(0, .5f, 0); p.rad = s.L + .5f; }
  // a rail along the top of each side, and a heavy strake below it
  for (int k = 0; k < 2; k++) { group(rgb(TEAMNO ? 0x5f4427 : 0x53301a), .01f); for (int sd = -1; sd < 2; sd += 2) { V last{}; const int N = 15; for (int j = 0; j <= N; j++) { const F u = -1 + 2.f * j / N, z = u * s.L * .985f, top = hullAt(s, z, 9).y, y = k ? top - .32f : top + .01f, zz = z * (k ? .955f : 1); const V q = v(sd * (hullAt(s, zz, y).x + (k ? .012f : -.02f)), y, zz); if (j) rc(WOOD, last, q, k ? .034f : .05f, k ? .034f : .05f); last = q; } } }
  const F ty = hullAt(s, s.L, 9).y, sy = hullAt(s, -s.L, 9).y; group(rgb(TEAMNO ? 0x5f4427 : 0x53301a), .03f); rc(WOOD, v(0, -.2f, s.L * .87f), v(0, ty * .6f, s.L * .96f), .07f, .075f); rc(WOOD, v(0, ty * .6f, s.L * .96f), v(0, ty + .3f, s.L * 1.04f), .075f, .06f); rc(WOOD, v(0, -.2f, -s.L * .87f), v(0, sy + .1f, -s.L), .06f, .06f);
  if (i == 2) { group(rgb(0xd0a13a), .03f); ball(GOLD, v(0, ty + .38f, s.L * 1.06f), I, v(.1f, .13f, .12f)); ball(GOLD, v(0, ty + .44f, s.L * 1.06f + .1f), I, v(.055f, .05f, .09f)); }
}
static void rope(V a, V b, F r = .016f) { rc(PLAIN, a, b, r, r); }
static void rigging(int i, F z, F H, F W, F h, int kind, F wind, bool furled = false) { // the mast, its yard and sail, and the ropes that hold them
  const Form& s = FORMS[i]; const F deck = DECKS[i]; const M R = yaw(.42f); const V top = v(0, H, z), y0 = v(0, H - .32f, z + .09f); group(rgb(0x8a6238), .01f); rc(WOOD, v(0, deck - .1f, z), top, .085f, .05f); rc(WOOD, y0 - R * v(W + .14f, 0, 0), y0 + R * v(W + .14f, 0, 0), .05f, .05f);
  group(rgb(0xffffff), 0); { Prim& p = push(SAIL, SAILCLOTH, y0 + v(0, -.04f, 0), v(0, 0, 0), R, v(W, h, .44f), 1.06f, kind); p.fold = wind; p.mid = y0 + R * v(0, -h * .5f, .2f); p.rad = sqrtf(W * W + h * h * .25f) * 1.12f + .2f; }
  group(rgb(0x8f7a52), .004f); rope(top, v(0, hullAt(s, s.L, 9).y + .12f, s.L * .98f)); rope(top, v(0, hullAt(s, -s.L, 9).y, -s.L * .95f)); for (int sd = -1; sd < 2; sd += 2) { for (F dz : {-.55f, -.25f}) { const V e = v(0, 0, z + dz); rope(top - v(0, .1f, 0), v(sd * (hullAt(s, e.z, 9).x - .02f), hullAt(s, e.z, 9).y, e.z)); } const V foot = y0 + v(0, -.04f, 0) + R * v(sd * W * 1.04f, -h * .97f, .05f); rope(foot, v(sd * (hullAt(s, z - .9f, 9).x - .05f), hullAt(s, z - .9f, 9).y, z - .9f), .013f); }
  pennant(top - v(0, .05f, 0), .55f, wind);
}
static void cask(V o, F r = .17f, F h = .44f) { group(rgb(0x8a5c34), .01f); rc(WOOD, o + v(0, r * .6f, 0), o + v(0, h * .5f, 0), r * .9f, r); rc(WOOD, o + v(0, h * .5f, 0), o + v(0, h - r * .3f, 0), r, r * .88f); group(IRONC * 1.8f, .005f); for (F y : {h * .22f, h * .78f}) skirt(STEEL, o + v(0, y + .02f, 0), I, .04f, v(0, 0, 0), r * 1.02f, r * 1.02f, r * 1.02f, r * 1.02f, 0, 0); }
static void fishy(V o, M R, F k = 1) { ball(STEEL, o, R, v(.035f * k, .05f * k, .15f * k)); ball(STEEL, o - R * v(0, 0, .17f * k), R, v(.012f * k, .055f * k, .045f * k)); }
static void creel(V o, int fish) { group(rgb(0xa97b42), .01f); skirt(WICKER, o + v(0, .3f, 0), I, .3f, v(0, 0, 0), .2f, .2f, .15f, .15f, 0, 0); group(v(.34f, .4f, .46f), .01f); for (int i = 0; i < fish; i++) fishy(o + v((hash3(i, 1, 1) - .5f) * .2f, .31f + .03f * (i % 2), (hash3(i, 2, 1) - .5f) * .16f), yaw(i * 1.3f)); }
static void steer(int i, F sway) { const Form& s = FORMS[i]; group(rgb(0x6d4828), .02f); const F z = -s.L * .86f, x = hullAt(s, z, 9).x + .08f, y = hullAt(s, z, 9).y; const V a = v(x, y + .45f, z + .1f), b = v(x + .05f, -.35f, z - .25f + sway); rc(WOOD, a, b, .035f, .045f); box(WOOD, mix(a, b, .84f), along(b - a, v(1, 0, 0)), v(.13f, .26f, .025f), .01f); rc(WOOD, a, a + v(-.5f, .02f, .12f), .028f, .025f); }

// The great gun in the bow, on a low carriage that runs back when it goes off, and the mouths of the smaller ones along the side.
static const V GUNP = v(0, 2.06f, 1.95f);
static void bowgun(F back) {
  const V o = GUNP - v(0, 0, back), d = norm(v(0, .05f, 1)); const V m = rgb(TEAMNO ? 0x5a6066 : 0x9a6c34) * (TEAMNO ? 1.f : 1.15f); auto at = [&](F z) { return o + d * z; }; const M A = along(d, v(0, 1, 0));
  group(ASH, .012f); for (int s = -1; s < 2; s += 2) { box(WOOD, o + v(s * .25f, -.16f, -.12f), I, v(.05f, .13f, .56f), .015f); box(WOOD, o + v(s * .25f, .02f, .12f), I, v(.05f, .08f, .2f), .015f); } for (F z : {-.5f, .3f}) { beam(o + v(-.36f, -.3f, z), o + v(.36f, -.3f, z), .04f, .04f); for (int s = -1; s < 2; s += 2) rc(WOOD, o + v(s * .32f, -.29f, z), o + v(s * .39f, -.29f, z), .11f, .11f); }
  group(m, .03f); rc(STEEL, at(-.78f), at(-.1f), .23f, .215f); rc(STEEL, at(-.1f), at(1.4f), .2f, .15f); ball(STEEL, at(-.82f), A, v(.2f, .1f, .2f)); rc(STEEL, at(-.9f), at(-1.f), .045f, .04f); ball(STEEL, at(-1.06f), I, v(.075f, .075f, .075f)); rc(STEEL, at(1.36f), at(1.5f), .165f, .2f);
  { Prim& c = skirt(STEEL, at(1.7f), A, .5f, v(0, 0, 0), .115f, .115f, .115f, .115f, 0, 0); c.cut = true; c.k = .012f; } group(m * .72f, .01f); for (F z : {-.7f, -.12f, .5f, 1.05f}) { const F r0 = z < 0 ? .245f : .216f - z * .034f; skirt(STEEL, at(z + .035f), A, .07f, v(0, 0, 0), r0, r0, r0, r0, 0, 0); } group(IRONC * 1.7f, .01f); rc(STEEL, at(0) - v(.3f, 0, 0), at(0) + v(.3f, 0, 0), .06f, .06f);
  group(ROPEC, .005f); for (int s = -1; s < 2; s += 2) rope(at(-.8f) + v(s * .2f, -.05f, 0), v(s * .6f, GUNP.y - .2f, GUNP.z + .35f), .02f);
}
static void ports(const Form& s) { for (int sd = -1; sd < 2; sd += 2) for (int k = 0; k < 4; k++) { const F z = -1.3f + k * .62f, x = hullAt(s, z, .66f).x; group(rgb(0x1c1512), .005f); box(WOOD, v(sd * (x + .005f), .68f, z), I, v(.03f, .12f, .13f), .01f); group(rgb(TEAMNO ? 0x5a6066 : 0x9a6c34), .01f); rc(STEEL, v(sd * (x - .1f), .67f, z), v(sd * (x + .22f), .69f, z), .07f, .06f); rc(STEEL, v(sd * (x + .18f), .69f, z), v(sd * (x + .25f), .69f, z), .075f, .078f); group(TEAM * 1.1f, .008f); box(WOOD, v(sd * (x + .11f), .87f, z), roll(sd * .5f), v(.12f, .016f, .15f), .008f); } }

static void ship(const Who& w, int kind, int anim, int f) {
  P.clear(); G = 0; K = 0; const int i = kind == 49 ? 3 : kind - 42; const Form& s = FORMS[i]; const bool go = anim == WALK, hit = anim == FIGHT, sink = anim == FALL; const F t = f * (anim == IDLE ? PI / 2 : PI / 4), sway = go ? .08f * sinf(t) : 0;
  Who hand = w; hand.hat = CAP; hand.hair = 0x2c1c12; hand.kind = 0; hand.top = TEAMNO ? 0x8a8f6a : 0x8b6b42; hull(i); steer(i, sway);
  if (i == 0) {
    rigging(0, .35f, 3.05f, .82f, 1.5f, 2, t); for (F z : {-.5f, 1.05f}) { group(rgb(0x8d6840), .01f); beam(v(-hullAt(s, z, .45f).x + .04f, .44f, z), v(hullAt(s, z, .45f).x - .04f, .44f, z), .11f, .025f); } creel(v(-.24f, .18f, -.95f), 5); creel(v(.2f, .18f, 1.35f), 4);
    // the net: down in the water, hauled up full, and tipped out again
    static const F UP[8] = {-.3f, -.1f, .15f, .4f, .62f, .68f, .3f, -.2f}; const F y = hit ? UP[f] : .34f, x = hullAt(s, -.3f, .5f).x + (hit ? .34f : .1f); const V n = v(x, y, -.3f); group(rgb(0x7a4e28), .01f); beam(v(-.1f, 1.02f, -.3f), v(x + .02f, 1.3f, -.3f), .03f, .03f); beam(v(-.1f, .2f, -.3f), v(-.1f, 1.05f, -.3f), .035f, .035f); group(ROPEC, .01f); rope(v(x, 1.3f, -.3f), n + v(0, .24f, 0)); for (int k = -1; k < 2; k += 2) rope(v(x, .9f, -.3f), n + v(0, .1f, k * .25f), .012f);
    group(rgb(0xb79a63), .06f); ball(NET, n, I, hit ? v(.24f, .26f, .3f) : v(.1f, .32f, .42f)); ball(NET, n - v(0, .12f, 0), I, hit ? v(.2f, .22f, .25f) : v(.09f, .24f, .5f)); if (hit && f > 1) { group(v(.34f, .4f, .46f), .01f); for (int k = 0; k < 6; k++) fishy(n + v(.12f + .1f * hash3(k, 4, 1), .05f - .1f * (k % 3), (k - 2.5f) * .09f), yaw(k * 2.1f), .9f); }
    for (int k = 0; k < 4; k++) { group(rgb(0xc98a48), 0); ball(PLAIN, v(hullAt(s, .1f + k * .2f, .6f).x + .03f, .52f - .03f * (k % 2), .15f + k * .2f), I, v(.05f, .05f, .06f)); }
    if (!sink) { Who m = V8_[0]; m.top = TEAMNO ? 0x4a66a8 : 0xa8443c; crewman(m, go ? IDLE : hit ? CARRY_ : IDLE, hit ? f : f % 4, yaw(hit ? 1.25f : go ? 0 : .5f), v(-.28f, .16f, -.28f - (hit ? .1f : 0))); }
  } else if (i == 1) {
    rigging(1, .55f, 4.7f, 1.55f, 2.35f, 1, t); cask(v(-.6f, .5f, 1.5f)); cask(v(-.28f, .5f, 1.72f), .15f, .4f); group(rgb(0x9a7344), .01f); box(WOOD, v(.5f, .68f, 1.5f), yaw(.2f), v(.2f, .17f, .22f), .01f); box(WOOD, v(.5f, .97f, 1.48f), yaw(.5f), v(.14f, .11f, .15f), .01f); group(ROPEC, .02f); for (int k = 0; k < 3; k++) skirt(LEATHER, v(.62f, .58f + k * .05f, .65f), I, .05f, v(0, 0, 0), .2f - k * .02f, .2f - k * .02f, .2f - k * .02f, .2f - k * .02f, 0, 0);
    // the boarding plank, drawn up along the side, and benches for those who are carried
    group(rgb(0xa27a48), .005f); { const F x = hullAt(s, -.1f, .95f).x; beam(v(-x - .07f, .86f, -1.25f), v(-x - .07f, .86f, .75f), .04f, .2f, v(0, 1, 0)); for (int k = 0; k < 7; k++) beam(v(-x - .13f, .68f, -1.1f + k * .28f), v(-x - .13f, 1.04f, -1.1f + k * .28f), .02f, .025f, v(1, 0, 0)); }
    for (F z : {-1.25f, -.65f, -.05f}) { group(rgb(0x8d6840), .01f); beam(v(-.95f, .74f, z), v(.95f, .74f, z), .1f, .03f); for (F x : {-.7f, .7f}) beam(v(x, .5f, z), v(x, .74f, z), .04f, .04f); }
    group(rgb(0x6d4828), .01f); beam(v(-.72f, .98f, -2.1f), v(.72f, .98f, -2.1f), .5f, .04f, v(0, 1, 0)); if (!sink) { crewman(hand, IDLE, f % 4, yaw(.1f), v(.3f, 1.02f, -2.15f)); crewman(w, IDLE, (f + 2) % 4, yaw(-.3f), v(.05f, .5f, 2.0f)); }
  } else if (i == 3) {
    const Who lass = Who{true, TEAMNO ? 0xe0ac88 : 0xcf9870, TEAMNO ? 0x8a4420 : 0x2c1c12, TEAMNO ? 0x2f4f98 : 0x98282d, 0xe2d8c0, 0, KERCHIEF, 0, 0}; static const F KICK[8] = {.1f, .03f, 0, 0, 0, .42f, .32f, .2f};
    rigging(3, -.12f, 5.3f, 1.5f, 2.35f, 0, t); rigging(3, -2.3f, 4.3f, .85f, 1.25f, 1, t + 1); ports(s); bowgun(hit ? KICK[f] : 0);
    // a gun deck in the bow, open in front, and a high stern for the one who steers
    for (int e = 0; e < 2; e++) { const F z = e ? -s.L * .7f : 1.9f, hz = e ? .72f : .95f, hx = e ? .8f : .74f, y = e ? 1.9f : 1.64f; group(rgb(TEAMNO ? 0x84673f : 0x7c5130), .01f); box(WOOD, v(0, y, z), I, v(hx, .04f, hz), .01f); for (int a = -1; a < 2; a += 2) for (int b = -1; b < 2; b++) { const F pz = z + b * (hz - .08f); beam(v(a * min(hx - .08f, max(.1f, hullAt(s, pz, .9f).x - .13f)), .6f, pz), v(a * (hx - .08f), y, pz), .045f, .045f); }
      for (int sd = 0; sd < 4; sd++) { if (!e && sd == 3) continue; const bool side = sd < 2; const F sg = sd % 2 ? 1 : -1; if (!side && (e == 0) == (sg < 0)) continue; const F hh = e ? .2f : .13f; const V o = side ? v(sg * hx, y + hh, z) : v(0, y + hh, z + sg * hz); const F half = side ? hz : hx; group(rgb(TEAMNO ? 0x7d5f3c : 0x76492a), .01f); box(WOOD, o, I, side ? v(.028f, hh - .02f, half) : v(half, hh - .02f, .028f), .01f);
        group(TEAM * 1.1f, .01f); box(CLOTH, o + (side ? v(sg * .035f, .0f, 0) : v(0, .0f, sg * .035f)), I, side ? v(.01f, hh * .55f, half - .06f) : v(half - .06f, hh * .55f, .01f), .008f); } }
    // the stern: a row of windows under a gilded rail, and a lantern
    { const F z = -s.L * .7f - .72f; group(rgb(0xd0a13a), .01f); beam(v(-.8f, 1.84f, z - .02f), v(.8f, 1.84f, z - .02f), .03f, .035f); group(rgb(TEAMNO ? 0x7d5f3c : 0x76492a), .01f); box(WOOD, v(0, 1.45f, z + .05f), I, v(.66f, .36f, .05f), .01f); group(rgb(0xffcf7a) * 1.1f, .005f); for (int k = -1; k < 2; k++) box(PLAIN, v(k * .38f, 1.47f, z - .01f), I, v(.12f, .17f, .02f), .008f); group(IRONC * 1.4f, .01f); rc(STEEL, v(0, 2.2f, z), v(0, 2.62f, z - .08f), .025f, .025f); group(rgb(0xffcf7a) * 1.2f, .01f); ball(PLAIN, v(0, 2.74f, z - .08f), I, v(.1f, .13f, .1f)); group(rgb(0xd0a13a), .01f); rc(GOLD, v(0, 2.86f, z - .08f), v(0, 2.95f, z - .08f), .08f, .02f); }
    for (int k = 0; k < 4; k++) { group(rgb(0x3a3d42), .004f); ball(STEEL, v(-.52f + (k == 3 ? 0 : (k - 1) * .14f), 1.69f + (k == 3 ? .2f : .08f), 1.12f), I, v(.08f, .08f, .08f)); } cask(v(.52f, 1.68f, 1.12f), .13f, .34f);
    if (!sink) { // he puts the match to it, she hands up the next ball, and a third steers
      const bool fire = hit && (f == 4 || f == 5); const F kick = hit ? KICK[f] : 0; const V o = v(-.48f, 1.68f, 1.5f), h = o + (fire ? v(.14f, 1.1f, .34f) : v(-.1f, 1.08f, .24f)), e = fire ? GUNP + v(0, .26f, -.62f - kick) : o + v(-.16f, 1.95f, .36f); const M R = yaw(fire ? .5f : .2f); worker(w, IDLE, hit ? 0 : f % 4, R, o, h, o + R * v(.24f, hit ? 1.4f : .95f, .16f), fire ? .14f : .03f);
      { const V d = norm(e - h); group(rgb(0x8a5d33), 0); rc(WOOD, h - d * .35f, e, .018f, .016f); group(rgb(0xff7a20)); ball(PLAIN, e + d * .02f, I, v(.035f, .035f, .035f)); }
      const V p = v(.5f, 1.68f, 1.42f); const M Q = yaw(hit && f < 4 ? .1f : -.35f); if (hit && f < 4) { const V b = p + Q * v(-.02f, .98f + .1f * f, .34f); worker(lass, IDLE, 0, Q, p, b + Q * v(-.1f, 0, 0), b + Q * v(.1f, 0, 0), .1f, 0, .15f); group(rgb(0x3a3d42), .004f); ball(STEEL, b, I, v(.095f, .095f, .095f)); } else worker(lass, IDLE, hit ? 0 : (f + 2) % 4, Q, p, p + Q * v(-.12f, hit ? 1.6f : 1.0f, .12f), p + Q * v(.12f, hit ? 1.6f : 1.0f, .12f), .05f);
      crewman(hand, IDLE, f % 4, yaw(.1f), v(.34f, 1.94f, -s.L * .7f)); }
  } else {
    rigging(2, .15f, 5.f, 1.4f, 2.2f, 0, t);
    // the castles fore and aft, with a parapet, where the archers stand
    for (int e = 0; e < 2; e++) { const F z = e ? -s.L * .68f : s.L * .6f, hz = .56f, hx = e ? .74f : .66f, y = e ? 1.62f : 1.52f; group(rgb(TEAMNO ? 0x84673f : 0x7c5130), .01f); box(WOOD, v(0, y, z), I, v(hx, .04f, hz), .01f); for (int a = -1; a < 2; a += 2) for (int b = -1; b < 2; b += 2) { const F pz = z + b * (hz - .08f); beam(v(a * min(hx - .08f, hullAt(s, pz, .9f).x - .13f), .55f, pz), v(a * (hx - .08f), y, pz), .045f, .045f); }
      for (int sd = 0; sd < 4; sd++) { const bool side = sd < 2; const F sg = sd % 2 ? 1 : -1; const V o = side ? v(sg * hx, y + .2f, z) : v(0, y + .2f, z + sg * hz); const F half = side ? hz : hx; group(rgb(TEAMNO ? 0x7d5f3c : 0x76492a), .01f); box(WOOD, o, I, side ? v(.028f, .17f, half) : v(half, .17f, .028f), .01f); for (int m = -1; m < 2; m++) box(WOOD, o + (side ? v(0, .24f, m * (half - .11f)) : v(m * (half - .11f), .24f, 0)), I, side ? v(.028f, .09f, .11f) : v(.11f, .09f, .028f), .01f);
        group(TEAM * 1.1f, .01f); box(CLOTH, o + (side ? v(sg * .035f, .02f, 0) : v(0, .02f, sg * .035f)), I, side ? v(.01f, .1f, half - .06f) : v(half - .06f, .1f, .01f), .008f); } }
    for (int sd = -1; sd < 2; sd += 2) { for (int k = 0; k < 5; k++) { const F z = -1.15f + k * .52f, x = hullAt(s, z, .7f).x, ph = t, sw = go ? .46f * sinf(ph) : .05f, lift = go ? max(0.f, cosf(ph)) * .4f : .14f; group(rgb(0xa8804c), .01f); const V a = v(sd * (x - .3f), .86f, z - sw * .25f), b = v(sd * (x + 1.25f), -.14f + lift, z + sw); rc(WOOD, a, b, .028f, .026f); box(WOOD, mix(a, b, .9f), along(b - a, v(0, 0, 1)), v(.06f, .18f, .014f), .01f); }
      for (int k = 0; k < 4; k++) { const F z = -.89f + k * .52f, x = hullAt(s, z, .9f).x; group(TEAM, 0, TEAM2); const M R{v(0, 0, -sd), v(0, 1, 0), v(sd, 0, 0)}; push(SHIELD, BLAZON, v(sd * (x + .05f), .93f, z), v(0, 0, 0), R, {}, 0, 0); P.back().mid = P.back().a; P.back().rad = .5f; } }
    if (!sink) { Who a = w; a.kind = 5; a.hat = HOOD; a.top = TEAMNO ? 0x2f4f98 : 0x9c262b; crewman(a, hit ? FIGHT : IDLE, hit ? f : f % 4, yaw(0), v(-.12f, 1.66f, s.L * .58f)); Who b = a; b.hair = 0x7a4a20; crewman(b, hit ? FIGHT : IDLE, hit ? (f + 7) % 8 : (f + 1) % 4, yaw(0), v(.1f, 1.76f, -s.L * .68f)); }
  }
  if (sink) { const F k = f / 7.f; const M R = roll(.55f * smooth(0, .8f, k)) * pitch(-.5f * k * k); P.erase(remove_if(P.begin(), P.end(), [](const Prim& p) { return p.cut; }), P.end()); move(0, R, v(0, -.25f * k - 3.1f * k * k * (i ? 1.25f : .85f), 0)); for (int n = 0; n < 5 && f > 2; n++) { const F a = n * 1.9f, r = .7f + .25f * n + .5f * k; if (n % 2) cask(v(sinf(a) * r, -.2f, cosf(a) * r), .16f, .4f); else { group(rgb(0x7c5430), .01f); beam(v(sinf(a) * r - .5f, .0f, cosf(a) * r), v(sinf(a) * r + .4f, .02f, cosf(a) * r + .3f), .07f, .025f); } } }
  finish();
}

// ---- what lies on the beach: a shipwreck with gold in it, crabs, lobsters and mussels ----
static bool onShore(const string& n) { return n == "wreck" || n == "crabs" || n == "lobsters" || n == "mussels"; }
static void weed(V o, F a, F l) { V p = o; for (int i = 0; i < 5; i++) { const V q = p + v(sinf(a + .5f * sinf(i * 1.9f)) * l / 5, i ? -.0f : .01f, cosf(a + .5f * sinf(i * 1.9f)) * l / 5); rc(PLAIN, p, q, .035f - i * .004f, .032f - i * .005f); p = q; } }
static void wreckage() {
  TEAMNO = false; TEAM = rgb(0x6e6250); hull(4); const V hole = v(-.86f, .5f, -.2f), top = v(-.75f, 1.f, .35f), stern = v(-.3f, 1.3f, -2.3f); const V at[3] = {hole, top, stern}; const F r[3] = {.5f, .42f, .78f};
  P.erase(remove_if(P.begin() + 1, P.end(), [&](const Prim& p) { for (int i = 0; i < 3; i++) if (len(p.mid - at[i]) < r[i] + .05f) return true; return false; }), P.end());
  for (int i = 2; i >= 0; i--) { Prim c = P[0]; c.t = BALL; c.m = PLAIN; c.a = c.b = c.mid = at[i]; c.R = yaw(i * .7f); c.s = v(r[i], r[i] * (i ? .9f : .75f), r[i] * 1.15f); c.rad = r[i] * 1.2f; c.cut = true; c.k = .02f; P.insert(P.begin() + 1, c); }
  // her ribs stand bare where the planks have gone
  const Form& s = FORMS[4]; group(rgb(0x6a4a2c), .01f); for (int k = 0; k < 8; k++) { const F z = -1.75f + k * .48f; for (int sd = -1; sd < 2; sd += 2) { V last = v(0, -.2f, z); const int n = k == 7 || (k + sd) % 3 == 0 ? 5 : 6; for (int j = 1; j <= n; j++) { const F y = -.2f + j * .19f, x = (hullAt(s, z, y).x - .1f) * min(1.f, .55f + j * .16f); const V q = v(sd * x, y, z); rc(WOOD, last, q, .045f, .042f); last = q; } } }
  group(rgb(0x6d4a2a), .01f); for (F z : {-.9f, .1f}) beam(v(-.72f, .42f, z), v(.72f, .46f, z + .05f), .07f, .04f); rc(WOOD, v(0, -.2f, -.25f), v(.1f, 1.55f, -.35f), .1f, .085f); for (int k = 0; k < 5; k++) rc(WOOD, v(.1f + (k - 2) * .025f, 1.5f, -.35f + (k % 2) * .05f), v(.12f + (k - 2) * .045f, 1.68f + .1f * (k % 3), -.36f + (k % 2) * .07f), .03f, .008f);
  move(0, yaw(1.12f) * roll(-.42f) * pitch(-.1f), v(-.1f, .12f, 0));
  // the rest of the mast lies over the side, with what is left of the sail
  const V m0 = v(-.75f, 1.12f, .25f), m1 = v(1.1f, .1f, 1.9f); group(rgb(0x8a6238), .01f); rc(WOOD, m0, m1, .08f, .055f); rc(WOOD, v(.15f, .5f, 1.75f), v(1.35f, .22f, .85f), .045f, .04f); { const V a = v(.15f, .5f, 1.75f), b = v(1.35f, .22f, .85f), x = norm(b - a), y = norm(v(-.34f, .8f, -.5f) - x * dot(v(-.34f, .8f, -.5f), x)); const M Q{x, y, cross(x, y)}; group(rgb(0xffffff), 0); Prim& p = push(SAIL, SAILCLOTH, mix(a, b, .5f) - y * .05f, v(0, 0, 0), Q, v(.72f, .72f, .16f), .8f, 2); p.fold = 2; p.mid = p.a - y * .4f; p.rad = 1.15f; }
  group(rgb(0x8f7a52), .004f); rope(m0 + v(.05f, 0, .05f), v(.1f, .03f, 2.1f), .016f); rope(m1, v(1.9f, .02f, 1.5f), .016f); rope(v(1.9f, .02f, 1.5f), v(2.1f, .02f, .9f), .016f);
  // a chest burst open, and the gold it held
  const V c = v(-1.25f, .17f, 1.35f); const M R = yaw(.5f); group(rgb(0x6b4423), .01f); box(WOOD, c, R, v(.32f, .17f, .2f), .02f); { Prim& q = box(WOOD, c + v(0, .1f, 0), R, v(.27f, .13f, .15f), .01f); q.cut = true; q.k = .01f; } group(rgb(0x6b4423), .01f); box(WOOD, c + R * v(0, .33f, -.25f), R * pitch(-1.15f), v(.32f, .05f, .2f), .03f); group(IRONC * 1.7f, .005f); for (F x : {-.2f, .2f}) { box(STEEL, c + R * v(x, 0, .2f), R, v(.03f, .17f, .015f), .005f); box(STEEL, c + R * v(x, .33f, -.235f), R * pitch(-1.15f), v(.03f, .06f, .2f), .005f); }
  group(rgb(0xe0a92c), .004f); ball(GOLD, c + v(0, .1f, 0), R, v(.25f, .13f, .14f)); for (int k = 0; k < 46; k++) { const F a = 6.283f * hash3(k, 1, 7), d = .12f + .75f * powf(hash3(k, 2, 7), 1.3f); const bool in = k < 16; const V p = in ? c + R * v((hash3(k, 4, 4) - .5f) * .42f, .17f + .07f * hash3(k, 5, 4), (hash3(k, 6, 4) - .5f) * .22f) : c + v(sinf(a) * d * .9f, -.14f + .05f * max(0.f, 1 - d * 2) , .32f + cosf(a) * d * .55f); ball(GOLD, p, yaw(a) * pitch(.5f * (hash3(k, 8, 2) - .5f)), v(.055f, .016f, .055f)); }
  cask(v(-1.95f, 0, .35f), .2f, .48f); { const size_t n = P.size(); cask(v(0, 0, 0), .19f, .48f); move(n, yaw(.7f) * pitch(PI / 2), v(1.9f, .14f, -.1f)); } group(rgb(0x7c5430), .01f); for (int k = 0; k < 9; k++) { const F a = hash3(k, 9, 1) * 6.283f, x = -2.3f + 4.6f * hash3(k, 9, 2), z = 1.1f + 1.2f * hash3(k, 9, 3); beam(v(x, .03f, z), v(x + .5f * sinf(a), .05f, z + .4f * cosf(a)), .06f, .02f); }
  group(rgb(0x4c5f2c), .01f); for (int k = 0; k < 6; k++) weed(v(-1.9f + k * .72f, .02f, 1.5f + .5f * hash3(k, 7, 7)), k * 2.3f, .5f);
}
static void crab(V o, F a, F up, V c, F k = 1) { // up: how high it holds its claws
  const size_t n = P.size(); group(c, .025f, c * 1.5f); ball(PLAIN, v(0, .13f, 0), I, v(.2f, .085f, .15f)); ball(PLAIN, v(0, .16f, -.02f), I, v(.16f, .07f, .11f)); group(c * .85f, .01f);
  for (int s = -1; s < 2; s += 2) { for (int i = 0; i < 4; i++) { const F z = .07f - i * .065f, r = .36f - .03f * abs(i - 1), q = z * 2.4f; rc(PLAIN, v(s * .15f, .12f, z), v(s * .27f, .2f, z * 1.7f), .026f, .022f); rc(PLAIN, v(s * .27f, .2f, z * 1.7f), v(s * r, .01f, q), .022f, .009f); }
    const F lift = s > 0 ? up : up * .45f; const V e = v(s * .25f, .14f + .06f * lift, .17f), w = v(s * .2f, .15f + .2f * lift, .31f - .05f * lift); rc(PLAIN, v(s * .15f, .13f, .1f), e, .03f, .032f); rc(PLAIN, e, w, .034f, .036f); const V d = norm(v(-s * .35f, .35f * lift, 1)); ball(PLAIN, w + d * .07f, along(d, v(0, 1, 0)), v(.062f, .085f, .05f)); rc(PLAIN, w + d * .11f + v(s * .03f, .015f, 0), w + d * .23f + v(s * .01f, .02f, 0), .028f, .008f); rc(PLAIN, w + d * .11f - v(s * .035f, .01f, 0), w + d * .21f - v(s * .012f, 0, 0), .022f, .008f); }
  group(rgb(0x15100e), 0); for (int s = -1; s < 2; s += 2) { rc(PLAIN, v(s * .055f, .19f, .11f), v(s * .06f, .25f, .14f), .01f, .01f); ball(BERRY, v(s * .06f, .26f, .14f), I, v(.02f, .02f, .02f)); } for (size_t i = n; i < P.size(); i++) { Prim& p = P[i]; p.a = p.a * k; p.b = p.b * k; p.mid = p.mid * k; p.s = p.s * k; p.r1 *= k; p.r2 *= k; p.rad *= k; } move(n, yaw(a), o);
}
static void lobster(V o, F a, F up, V c) {
  const size_t n = P.size(); group(c, .02f, c * 1.4f); ball(PLAIN, v(0, .12f, .12f), I, v(.1f, .09f, .2f)); rc(PLAIN, v(0, .13f, .22f), v(0, .14f, .36f), .06f, .015f); for (int i = 0; i < 6; i++) { const F u = i / 5.f; ball(PLAIN, v(0, .115f - .03f * u, -.09f - i * .085f), I, v(.092f - .03f * u, .075f - .025f * u, .058f)); } group(c * .9f, .01f); for (int i = -2; i < 3; i++) ball(PLAIN, v(i * .05f, .06f, -.62f + fabsf(i) * .03f), yaw(i * -.42f), v(.035f, .014f, .09f));
  for (int s = -1; s < 2; s += 2) { for (int i = 0; i < 3; i++) { const F z = .2f - i * .1f; rc(PLAIN, v(s * .07f, .1f, z), v(s * .19f, .15f, z + .01f), .018f, .016f); rc(PLAIN, v(s * .19f, .15f, z + .01f), v(s * .27f, .01f, z - .03f), .016f, .007f); }
    const F l = s > 0 ? up : up * .3f; const V e = v(s * .2f, .12f + .05f * l, .36f), w = v(s * .17f, .11f + .14f * l, .5f); rc(PLAIN, v(s * .07f, .11f, .26f), e, .026f, .03f); rc(PLAIN, e, w, .03f, .034f); const V d = norm(v(-s * .12f, .3f * l, 1)); ball(PLAIN, w + d * .1f, along(d, v(0, 1, 0)), v(.075f, .13f, .045f)); rc(PLAIN, w + d * .17f + v(s * .035f, 0, 0), w + d * .32f + v(s * .01f, 0, 0), .035f, .008f); rc(PLAIN, w + d * .17f - v(s * .04f, 0, 0), w + d * .29f - v(s * .015f, 0, 0), .024f, .008f); }
  group(c * 1.1f, 0); for (int s = -1; s < 2; s += 2) { const V m = v(s * .18f, .32f + .04f * up, .52f); rc(PLAIN, v(s * .03f, .14f, .32f), m, .011f, .008f); rc(PLAIN, m, v(s * .42f, .24f, .2f + .06f * up), .008f, .004f); } group(rgb(0x15100e), 0); for (int s = -1; s < 2; s += 2) ball(BERRY, v(s * .045f, .18f, .3f), I, v(.018f, .018f, .018f)); move(n, yaw(a), o);
}
static void reef(V o, F r, int seed) { for (int i = 0; i < 4; i++) { const F a = i * 1.7f + seed, d = i ? r * .8f : 0, q = i ? r * .55f : r; group(rgb(0x7d776b) * mix(.85f, 1.1f, hash3(i, seed, 3)), .05f); ball(STONE, o + v(sinf(a) * d, q * .28f, cosf(a) * d), yaw(a) * roll(.2f), v(q, q * .62f, q * .86f)); } }
static void shore(const string& n, int f) {
  P.clear(); G = 0; K = 0; const F t = f * PI / 4, up = .5f + .5f * sinf(t), dn = .5f - .5f * sinf(t + .8f);
  if (n == "wreck") wreckage();
  else if (n == "crabs") { reef(v(-.5f, 0, -.35f), .3f, 2); crab(v(.35f, 0, .25f), .5f, up, rgb(0xc4421f), 1.35f); crab(v(-.55f, 0, .5f), -.7f, dn, rgb(0xb5531f), 1.15f); crab(v(.55f, 0, -.55f), 1.9f, dn, rgb(0xa83a22), 1.1f); crab(v(-.47f, .28f, -.33f), .2f, up * .6f, rgb(0xcf5a28), .9f); group(rgb(0x4c5f2c), .01f); weed(v(-.9f, .02f, -.1f), 1, .5f); weed(v(.95f, .02f, .1f), 4, .4f); }
  else if (n == "lobsters") { reef(v(.5f, 0, -.45f), .32f, 5); lobster(v(-.25f, 0, .35f), .7f, up, rgb(0x8c2416)); lobster(v(.62f, 0, .35f), -.5f, dn, rgb(0x34466e)); lobster(v(-.75f, 0, -.45f), 2.2f, dn, rgb(0x9a3018)); group(rgb(0x4c5f2c), .01f); weed(v(0, .02f, -.7f), 2, .6f); weed(v(1.f, .02f, 0), 5, .4f); }
  else { reef(v(0, 0, -.1f), .46f, 1); reef(v(.72f, 0, .3f), .26f, 4); for (int k = 0; k < 46; k++) { const bool far = k > 33; const F a = hash3(k, 3, 3) * 6.283f, d = sqrtf(hash3(k, 4, 3)) * (far ? .26f : .5f); const V o = far ? v(.72f, 0, .3f) : v(0, 0, -.1f); const V p = o + v(sinf(a) * d, .02f, cosf(a) * d); const F y = (far ? .24f : .42f) * sqrtf(max(0.f, 1 - powf(d / (far ? .29f : .55f), 2))); group(mix(rgb(0x1f2740), rgb(0x3b4668), hash3(k, 5, 5)), .004f, rgb(0x6a7394)); ball(PLAIN, p + v(0, y, 0), yaw(a * 3) * pitch(-.7f + .5f * hash3(k, 6, 6)), v(.05f, .034f, .1f)); }
    for (int k = 0; k < 3; k++) { const V o = v(-.75f + k * .42f, .03f, .55f + .12f * (k % 2)); const M R = yaw(k * 1.9f); group(rgb(0xb9ae98), .01f); ball(STONE, o, R, v(.13f, .035f, .16f)); group(rgb(0xe9e3d6), .004f); ball(PLAIN, o + v(0, .025f, 0), R, v(.1f, .02f, .125f)); group(rgb(0xa79c86), .01f); ball(STONE, o + R * v(0, .1f, -.14f), R * pitch(-1.05f), v(.13f, .03f, .15f)); group(rgb(0xf7f3ea), 0); ball(STEEL, o + v(0, .06f, 0), I, v(.035f, .035f, .035f)); }
    const V c = v(.3f, .035f, .72f); group(rgb(0xd8762e), .03f); for (int k = 0; k < 5; k++) { const F a = k * 1.2566f + .3f; rc(PLAIN, c, c + v(sinf(a) * .22f, -.01f, cosf(a) * .22f), .055f, .018f); } group(rgb(0x4c5f2c), .01f); weed(v(-.7f, .02f, -.1f), 3, .5f); weed(v(.6f, .02f, -.45f), 1, .5f); }
  finish();
}
