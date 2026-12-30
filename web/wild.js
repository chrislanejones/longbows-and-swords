// Wild animals, each in its own kind of country: alligators on the river banks, ducks on the water, boar and foxes in
// the woods, hares in the meadows and goats on the high ground. Looks only, like the birds: the simulation knows nothing of them.
'use strict';
const Wild = (() => {
  // herd: how many stand together; packs: how many herds; reach: how far they stray; shy: how near people may come;
  // walk and run in tiles a second; stride: milliseconds a picture, walking and running
  const KINDS = {
    gator: { name: 'Alligator', herd: [1, 2], packs: 9, reach: 4, shy: 2.6, walk: .4, run: 1.5, stride: [130, 95], rest: [5000, 14000], apart: 7 },
    duck: { name: 'Duck', herd: [2, 4], packs: 6, reach: 3.5, shy: 2.2, walk: .45, run: 2.6, stride: [140, 50], rest: [1500, 7000], apart: 9 },
    boar: { name: 'Wild boar', herd: [1, 3], packs: 5, reach: 4, shy: 2.4, walk: .6, run: 2.6, stride: [95, 55], rest: [3000, 9000], apart: 12 },
    fox: { name: 'Fox', herd: [1, 1], packs: 5, reach: 8, shy: 4, walk: 1, run: 3, stride: [85, 50], rest: [2000, 7000], apart: 14 },
    hare: { name: 'Hare', herd: [2, 3], packs: 6, reach: 3.5, shy: 3, walk: .8, run: 3.4, stride: [80, 48], rest: [2000, 8000], apart: 10 },
    goat: { name: 'Wild goat', herd: [2, 4], packs: 4, reach: 4, shy: 2.6, walk: .6, run: 2.6, stride: [105, 70], rest: [3000, 9000], apart: 11 },
  };
  const WATER = 4, BANK = 5, CLIFF = 6, FORD = 7, MEADOW = 2, ROAD = 3, rnd = (a, b) => a + (b - a) * Math.random();
  let all = [], N = 0, land = null, foot = () => false;
  const tile = (x, y) => x < 1 || y < 1 || x >= N - 1 || y >= N - 1 ? -1 : land[(y | 0) * N + (x | 0)];
  const wet = (x, y) => tile(x, y) === WATER;
  // Ducks keep to the water, alligators to the river and its banks, everyone else to dry land.
  const fits = { duck: wet, gator: (x, y) => { const t = tile(x, y); return t === WATER || (t === BANK && foot(x, y)); } };
  const free = (kind, x, y) => (fits[kind] || foot)(x, y);
  function go(p, reach, from, away) {
    for (let i = 0; i < 9; i++) { const a = away === undefined ? Math.random() * 6.283 : away + rnd(-.3, .3) * (i + 1), r = away === undefined ? reach * Math.sqrt(Math.random()) : reach * rnd(.7, 1), x = from.x + Math.cos(a) * r, y = from.y + Math.sin(a) * r;
      if (free(p.kind, x, y) && free(p.kind, (p.x + x) / 2, (p.y + y) / 2)) return { x, y }; } return null;
  }
  return {
    KINDS,
    // terrain: a code for every tile. trees: [x, y] of each. high: how far a spot is raised. homes: where the towns begin. stand: whether feet can stand there.
    start(n, terrain, trees, high, homes, stand) {
      N = n; land = terrain; foot = stand; all = []; const wood = new Uint8Array(N * N); for (const [x, y] of trees) for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const i = ((y | 0) + b) * N + (x | 0) + a; if (i >= 0 && i < wood.length) wood[i]++; }
      const around = (x, y, r, code) => { let c = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (tile(x + a, y + b) === code) c++; return c; }, t = tile;
      const LIKES = {
        gator: (x, y) => t(x, y) === BANK && around(x, y, 1, WATER) > 1,
        duck: (x, y) => wet(x, y) && around(x, y, 1, WATER) > 6,
        boar: (x, y) => wood[(y | 0) * N + (x | 0)] > 4,
        fox: (x, y) => { const w = wood[(y | 0) * N + (x | 0)]; return w > 1 && w < 7; },
        hare: (x, y) => t(x, y) === MEADOW && wood[(y | 0) * N + (x | 0)] < 2,
        goat: (x, y) => t(x, y) !== ROAD && (around(x, y, 2, CLIFF) > 1 || high(x, y) > 30),
      };
      for (const [kind, k] of Object.entries(KINDS)) {
        const spots = [];
        for (let tries = 0; tries < 6000 && spots.length < k.packs; tries++) { const x = rnd(2, N - 2), y = rnd(2, N - 2); if (!LIKES[kind](x, y) || !free(kind, x, y) || homes.some(h => Math.hypot(h[0] - x, h[1] - y) < 8) || spots.some(s => Math.hypot(s.x - x, s.y - y) < k.apart)) continue; spots.push({ x, y }); }
        for (const home of spots) for (let i = 0, n = Math.round(rnd(...k.herd)); i < n; i++) { const p = { kind, home, x: home.x, y: home.y, face: rnd(0, 6.283), to: null, run: false, step: 0, wait: rnd(0, k.rest[1]), look: rnd(0, 400), i: all.length }, at = i ? go(p, 1.8, home) : home; if (at) { p.x = at.x; p.y = at.y; } all.push(p); }
      }
    },
    // units: everyone about. cry: called with the name of a sound and the animal that makes it.
    step(dt, units, cry) {
      for (const p of all) {
        const k = KINDS[p.kind]; p.wait -= dt; p.look -= dt;
        if (p.look <= 0) {
          p.look = 280 + p.i % 7 * 20; let best = null, d = k.shy; for (const u of units) { const q = Math.hypot(u.x - p.x, u.y - p.y); if (q < d) { d = q; best = u; } }
          if (best && !p.run && !(p.kind === 'gator' && wet(p.x, p.y))) {
            const away = Math.atan2(p.y - best.y, p.x - best.x); p.to = null;
            if (p.kind === 'gator') { for (let i = 0; i < 24 && !p.to; i++) { const a = i * 2.4, r = 1 + i * .15, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (wet(x, y)) p.to = { x, y }; } } // into the river
            p.to ||= go(p, 4.5, p, away) || go(p, 3, p); p.run = !!p.to; if (p.run) cry({ gator: 'splash', duck: 'quack', boar: 'grunt' }[p.kind], p);
          }
        }
        if (p.to) {
          const dx = p.to.x - p.x, dy = p.to.y - p.y, d = Math.hypot(dx, dy), v = (p.run ? k.run : k.walk) * dt / 1000; if (d <= v) { p.to = null; p.run = false; p.wait = rnd(...k.rest); continue; }
          const x = p.x + dx / d * v, y = p.y + dy / d * v; if (!free(p.kind, x, y) && free(p.kind, p.x, p.y)) { p.to = null; p.run = false; p.wait = 400; continue; }
          const to = Math.atan2(dy, dx), by = Math.atan2(Math.sin(to - p.face), Math.cos(to - p.face)); p.face += by * Math.min(1, dt / 140); p.x = x; p.y = y; p.step += dt / k.stride[+p.run];
        } else if (p.wait <= 0) { p.to = go(p, k.reach, p.home); p.wait = 900; }
      }
    },
    // Gives each animal, its picture (kind, pace, frame, facing 0..7) and where it stands.
    each(clock, f) {
      for (const p of all) { const dir = Math.round(Math.atan2(Math.cos(p.face) - Math.sin(p.face), Math.cos(p.face) + Math.sin(p.face)) / (Math.PI / 4)) & 7, t = (clock / 230 + p.i * 7 | 0) % 34;
        if (p.kind === 'gator' && wet(p.x, p.y)) f(p, p.kind, 2, p.to ? p.step & 7 : (clock / 420 + p.i | 0) & 7, dir); // swims, or floats like a log
        else f(p, p.kind, p.to ? p.run && p.kind !== 'gator' ? 2 : 1 : 0, p.to ? p.step & 7 : p.kind === 'gator' ? t < 5 ? t : t < 24 ? 5 + t % 5 : t < 25 ? 10 : 0 : t < 12 ? t : 2, dir); }
    },
    clear() { all = []; },
    get count() { return all.length; }, get all() { return all; },
  };
})();
