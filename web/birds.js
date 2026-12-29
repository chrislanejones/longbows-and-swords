// Birds: looks only, nothing in the game can see them. Loose bands of rooks and doves, geese in a wedge, and a buzzard
// that circles over the hills. They fly over the ground in tiles and cast their shadows on it.
'use strict';
const Birds = (() => {
  const ROOK = 0, DOVE = 1, BUZZARD = 2, GOOSE = 3, PACE = [2.5, 3, 1.7, 3], BEAT = [105, 78, 170, 115], HIGH = [105, 85, 165, 150], MOST = 4, rnd = (a, b) => a + (b - a) * Math.random();
  let bands = [], next = 0, tops = [];
  function band(kind, x, y, way, at) {
    const n = kind === BUZZARD ? 1 : kind === GOOSE ? 5 + Math.random() * 5 | 0 : 3 + Math.random() * 6 | 0, b = { kind, x, y, way, at, high: HIGH[kind] * rnd(.85, 1.2), bend: rnd(-.05, .05), all: [] };
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, k = (i + 1) >> 1; b.all.push({ back: kind === GOOSE ? k * .8 : rnd(-1.4, 1.4) * (n > 1), out: kind === GOOSE ? k * side * .72 : rnd(-1.5, 1.5) * (n > 1), up: rnd(-9, 9) * (n > 1), ph: rnd(0, 8), way, sway: rnd(0, 6) }); } bands.push(b); return b;
  }
  function arrive(N) { // somewhere over the edge, heading across
    const r = Math.random(), kind = r < .38 ? ROOK : r < .66 ? DOVE : r < .84 ? GOOSE : BUZZARD; if (kind === BUZZARD && tops.length && !bands.some(b => b.kind === BUZZARD)) { const [x, y] = tops[Math.random() * tops.length | 0], b = band(kind, x + 5, y, rnd(0, 6.28), 0); b.over = [x, y]; b.until = 60; b.high = 0; b.climb = HIGH[kind]; return; }
    const a = rnd(0, 6.283), c = N / 2; band(kind === BUZZARD ? ROOK : kind, c - Math.cos(a) * c * 1.5 + rnd(-14, 14), c - Math.sin(a) * c * 1.5 + rnd(-14, 14), a + rnd(-.25, .25), 0);
  }
  return {
    // hills: where the land is high, for the buzzard to circle
    start(N, hills) { bands = []; next = 0; tops = hills; for (let i = 0; i < 3; i++) { arrive(N); const b = bands[bands.length - 1], t = rnd(5, 24) * PACE[b.kind]; if (!b.over) { b.x += Math.cos(b.way) * t; b.y += Math.sin(b.way) * t; } } },
    // A tree comes down and whatever sat in it flies off.
    startle(x, y) { if (bands.length > MOST + 2 || Math.random() > .4) return; const b = band(Math.random() < .6 ? ROOK : DOVE, x, y, rnd(0, 6.283), 0); b.climb = b.high; b.high = 46; b.all.length = Math.min(4, b.all.length); },
    step(ms, N) {
      const s = Math.min(.1, ms / 1000); next -= s; if (next < 0) { next = rnd(5, 14); if (bands.length < MOST) arrive(N); }
      for (const b of bands) {
        b.at += s; if (b.climb && b.high < b.climb) b.high += s * 26;
        if (b.over && b.at < b.until) { const dx = b.x - b.over[0], dy = b.y - b.over[1], r = Math.hypot(dx, dy), want = Math.atan2(dy, dx) + Math.PI / 2 + (r - 5) * .16; b.way += Math.atan2(Math.sin(want - b.way), Math.cos(want - b.way)) * s * 1.2; } else b.way += (b.bend + Math.sin(b.at * .5 + b.high) * .06) * s;
        b.x += Math.cos(b.way) * PACE[b.kind] * s; b.y += Math.sin(b.way) * PACE[b.kind] * s;
      }
      bands = bands.filter(b => Math.hypot(b.x - N / 2, b.y - N / 2) < N * .95);
    },
    // Gives each bird: its picture, where it flies, and where its shadow falls. All in tiles, with the height in pixels.
    each(clock, f) {
      for (const b of bands) { const c = Math.cos(b.way), s = Math.sin(b.way), dir = Math.round((.7854 - b.way) / .7854) & 7;
        for (const m of b.all) { const back = m.back + Math.sin(b.at * .7 + m.sway) * .12, out = m.out + Math.sin(b.at * .9 + m.sway * 2) * .16, x = b.x - c * back - s * out, y = b.y - s * back + c * out, high = b.high + m.up + Math.sin(b.at * 1.1 + m.sway) * 3;
          const t = clock / BEAT[b.kind] + m.ph, rest = b.kind === BUZZARD ? (t / 8 | 0) % 6 > 0 : b.kind !== GOOSE && (t / 8 | 0) % 5 > 3, wing = rest ? 0 : t & 7; f(b.kind, dir * 8 + wing, x, y, high, (high - 14) / 45.25); } }
    },
    get count() { return bands.reduce((n, b) => n + b.all.length, 0); }, band, clear() { bands = []; },
  };
})();
