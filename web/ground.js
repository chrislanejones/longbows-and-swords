// The land under everything: eight patches of ground modelled and rendered by tools/figures, laid over one another by how
// high each blade and stone stands, on hills that are lit from the same sun. Put together here, piece by piece, as needed.
'use strict';
const Ground = (() => {
  const NAMES = ['grass', 'dry', 'meadow', 'road', 'bank', 'water', 'rock', 'cobbles'], M = NAMES.length, TW = 1024, RES = 2; // textures repeat every 512 world pixels
  const GRASS = 0, DRY = 1, MEADOW = 2, ROAD = 3, BANK = 4, WATER = 5, ROCK = 6, COBBLES = 7, OF = [GRASS, DRY, MEADOW, ROAD, WATER, BANK, ROCK, WATER]; // by the sim's numbers
  const CW = 512, CH = 256, GX = 4, GY = 2, MQ = 8; // a chunk and a cell of the grid, in world pixels; MQ street squares to a tile
  let tex = [];
  const load = () => Promise.all(NAMES.map(async (name, i) => { // colour, with the height of each spot kept where alpha would be
    const img = new Image(); img.src = SOIL[name]; await img.decode(); const c = document.createElement('canvas'); c.width = TW; c.height = TW * 1.5; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, TW, TW).data, h = g.getImageData(0, TW, TW / 2, TW / 2).data; for (let y = 0; y < TW; y++) for (let x = 0; x < TW; x++) d[(y * TW + x) * 4 + 3] = h[((y >> 1) * (TW / 2) + (x >> 1)) * 4];
    if (i < 3) { const mean = [0, 1, 2].map(c => { let s = 0; for (let k = c; k < d.length; k += 64) s += d[k]; return s / (d.length / 64); }); for (let k = 0; k < d.length; k++) if ((k & 3) < 3) d[k] = mean[k & 3] + (d[k] - mean[k & 3]) * .7; } // calmer grass, so that people stand out on it
    if (i === ROCK) for (let k = 0; k < d.length; k++) if ((k & 3) < 3) d[k] *= .74;
    tex[i] = d;
  }));

  function make(terrain, land, N, seed, trees) {
    const S = N + 1, lat = new Float32Array(97 * 97); let q = seed * 7919 + 17 >>> 0; const rnd = () => { q = Math.imul(q, 1664525) + 1013904223 >>> 0; return (q >>> 8) / 16777216; }; for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b); const u = (i % 97 + 97) % 97, w = (j % 97 + 97) % 97 * 97, u1 = (u + 1) % 97, w1 = (w + 97) % 9409; return (lat[w + u] * (1 - a) + lat[w + u1] * a) * (1 - b) + (lat[w1 + u] * (1 - a) + lat[w1 + u1] * a) * b; };
    const raised = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (land[y * S + x] | land[y * S + x + 1] | land[y * S + x + S] | land[y * S + x + S + 1]) raised[y * N + x] = 1;
    // How high the land stands at a point, in pixels on screen.
    const high = (x, y) => { const i = x | 0, j = y | 0; if (x < 0 || y < 0 || i >= N || j >= N || !raised[j * N + i]) return 0; const a = x - i, b = y - j, k = j * S + i; return (land[k] * (1 - a) + land[k + 1] * a) * (1 - b) + (land[k + S] * (1 - a) + land[k + S + 1] * a) * b; };

    // For every spot of the picture, which x + y it shows: looking down each column from the front, nearer land hides what is behind.
    const BW = N * 64 / GX + 1, BH = N * 32 / GY + 1, back = new Float32Array(BW * BH);
    for (let c = 0; c < BW; c++) {
      const a = (c * GX - N * 32) / 32, m = Math.abs(a); for (let r = 0; r < BH; r++) back[r * BW + c] = r * GY / 16;
      let seen = 1e9, was = 0; for (let b = 2 * N - m; b >= m; b -= .125) { const h = high((a + b) / 2, (b - a) / 2), y = (b * 16 - h) / GY; if (y < seen) { if (seen < 1e9 && (h || seen * GY !== was * 16)) for (let r = Math.ceil(y); r < seen && r < BH; r++) if (r >= 0) back[r * BW + c] = b + (was - b) * (r - y) / (seen - y); seen = y; was = b; } }
    }
    // The point of the land under a spot of the picture.
    const under = (X, Y) => { const c = Math.max(0, Math.min(BW - 1.001, (X + N * 32) / GX)), r = Y / GY; let b = Y / 16; if (r >= 0 && r < BH - 1) { const i = c | 0, j = r | 0, u = c - i, w = r - j, k = j * BW + i; b = (back[k] * (1 - u) + back[k + 1] * u) * (1 - w) + (back[k + BW] * (1 - u) + back[k + BW + 1] * u) * w; } const a = X / 32; return [(a + b) / 2, (b - a) / 2]; };

    // Sunlight on the hills, four spots to a tile: brighter on slopes that face it, darker behind them.
    const Q = 4, LS = N * Q + 1, lit = new Float32Array(LS * LS).fill(1), T = 45.25;
    for (let j = 0; j < LS; j++) for (let i = 0; i < LS; i++) {
      const x = i / Q, y = j / Q; let near = 0; for (const [a, b] of [[0, 0], [2, 0], [0, 3], [-2, 0], [0, -2], [2, 3]]) { const u = x + a | 0, w = y + b | 0; if (u >= 0 && w >= 0 && u < N && w < N && raised[w * N + u]) near = 1; } if (!near) continue;
      const e = .45, dx = (high(x + e, y) - high(x - e, y)) / (2 * e * T) * 2.3, dy = (high(x, y + e) - high(x, y - e)) / (2 * e * T) * 2.3, face = Math.max(0, (-dx * .091 - dy * .676 + .731) / Math.hypot(dx, dy, 1)); let sun = 1; const h0 = high(x, y);
      for (let t = .35; t < 3; t += .35) sun = Math.min(sun, 1 - (high(x + t * .134, y + t * .99) - h0 - t * T * 1.07 * .8 - 1) / 9); sun = Math.max(0, Math.min(1, sun)); lit[j * LS + i] = Math.min(1.24, (.36 + .95 * face * sun) / 1.055);
    }

    // What lies where. Water is also blurred, which gives its depth; the fords (7) are so shallow that the bed shows.
    const wet = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const u = Math.max(0, Math.min(N - 1, x + a)), w = Math.max(0, Math.min(N - 1, y + b)); const t = terrain[w * N + u]; s += t === 4 ? 1 : t === 7 ? .3 : 0; n++; } wet[y * N + x] = s / n; }
    const MS = N * MQ; let streets = new Uint8Array(MS * MS * 2); // how much dirt road and how much cobble the town has laid

    // ---- small plants and stones, standing wherever nothing is built ----
    const ford = (x, y) => { for (let b = Math.max(0, y - 2); b <= Math.min(N - 1, y + 2); b++) for (let a = Math.max(0, x - 2); a <= Math.min(N - 1, x + 2); a++) if (terrain[b * N + a] === 7) return true; return false; };
    const open = terrain.reduce((n, t) => n + (t === 4), 0) > N * N * .2; // by the sea the banks are beaches, with few reeds
    const decor = []; const free = (x, y) => terrain[(y | 0) * N + (x | 0)], put = (kind, n, x, y) => decor.push({ x, y, X: (x - y) * 32, Y: (x + y) * 16 - high(x, y), s: Art.thing(kind + '.' + n) }), any = n => rnd() * n | 0;
    for (let i = 0; i < N * N * .55; i++) {
      const x = rnd() * N, y = rnd() * N, t = free(x, y), wild = ns(x * .4 + 11, y * .4), wood = trees[(y | 0) * N + (x | 0)];
      if (t === 6 || t === 3 || t === 4 || t === 7) continue; if (t === 5) { if (open && rnd() > .07) continue; if (wild > .42 && !ford(x | 0, y | 0)) for (let k = 0; k < 3; k++) put('reed', any(3), x + rnd() * .8, y + rnd() * .8); continue; }
      if (wood) { if (rnd() < .5) put('fern', any(3), x, y); else put('tuft', any(2) * 2, x, y); } else if (t === 2 && rnd() < .5) put('flower', any(4), x, y); else if (wild > .5) put('tuft', t === 1 ? 1 + any(2) * 2 : any(2) * 2, x, y); else if (rnd() < .12) put('flower', any(4), x, y);
    }
    decor.sort((a, b) => a.Y - b.Y);

    // ---- cliffs: crags along every broken edge, and boulders where only the brink can be seen ----
    const crags = [], tall = [26, 34, 42, 30, 38, 46];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = terrain[y * N + x], k = y * S + x;
      if (t === 4 && terrain[y * N + x + 1] === 5 && rnd() < .16) { const u = x + .3 + rnd() * .4, w = y + .3 + rnd() * .4; crags.push({ x: u, y: w, X: (u - w) * 32, Y: (u + w) * 16, s: Art.thing('rock.' + any(3)) }); }
      if (t !== 6) continue; const a = land[k], b = land[k + 1], c = land[k + S], d = land[k + S + 1], lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d); let dx = a + c - b - d, dy = a + b - c - d; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; // downhill
      const add = (u, w, h, name) => crags.push({ x: u, y: w, X: (u - w) * 32, Y: (u + w) * 16 - h, s: Art.thing(name), cliff: true });
      if (dx + dy > -.25) { let best = 0; const need = hi - lo + 3; for (let i = 0; i < 6; i++) if (Math.abs(tall[i] - need) < Math.abs(tall[best] - need) + (rnd() < .3 ? 4 : 0)) best = i; add(x + .5 + dx * .3, y + .5 + dy * .3, lo, 'crag.' + best); if (rnd() < .35) add(x + .5 + dx * .85 + rnd() * .3, y + .5 + dy * .85 + rnd() * .3, high(x + .5 + dx * .85, y + .5 + dy * .85), 'rock.' + any(3)); }
      else add(x + .5 - dx * .25, y + .5 - dy * .25, high(x + .5 - dx * .25, y + .5 - dy * .25), 'rock.' + any(3));
    }

    // ---- putting a piece of the picture together ----
    const VW = CW / GX + 1, VH = CH / GY + 1, W8 = new Float32Array(VW * VH * M), TONE = new Float32Array(VW * VH * 3), DEEP = new Float32Array(VW * VH), HAS = new Uint8Array(VW * VH);
    function vertex(o, c, r) { // the ground at one crossing of the grid
      const X = c * GX - N * 32, b = back[Math.max(0, Math.min(BH - 1, r)) * BW + Math.max(0, Math.min(BW - 1, c))], a = X / 32, x = (a + b) / 2, y = (b - a) / 2; for (let m = 0; m < M; m++) W8[o * M + m] = 0;
      const jx = (ns(x * 1.6, y * 1.6) - .5) * 1.1 + (ns(x * 5, y * 5 + 40) - .5) * .5, jy = (ns(x * 1.6 + 50, y * 1.6) - .5) * 1.1 + (ns(x * 5 + 70, y * 5) - .5) * .5;
      const p = Math.max(0, Math.min(N - 1.001, x + jx - .5)), q = Math.max(0, Math.min(N - 1.001, y + jy - .5)), i = p | 0, j = q | 0, u = p - i, w = q - j, k = j * N + i; const put = (t, v) => { W8[o * M + OF[t]] += v; };
      put(terrain[k], (1 - u) * (1 - w)); put(terrain[k + 1], u * (1 - w)); put(terrain[k + N], (1 - u) * w); put(terrain[k + N + 1], u * w); DEEP[o] = (wet[k] * (1 - u) + wet[k + 1] * u) * (1 - w) + (wet[k + N] * (1 - u) + wet[k + N + 1] * u) * w;
      const sx = (x + jx * .1) * MQ - .5, sy = (y + jy * .1) * MQ - .5; if (sx > 0 && sy > 0 && sx < MS - 1 && sy < MS - 1) { const e = sx | 0, f = sy | 0, s = sx - e, t = sy - f, z = (f * MS + e) * 2, get = n => ((streets[z + n] * (1 - s) + streets[z + 2 + n] * s) * (1 - t) + (streets[z + MS * 2 + n] * (1 - s) + streets[z + MS * 2 + 2 + n] * s) * t) / 255, dirt = get(0), stone = get(1); if (dirt || stone) { for (let m = 0; m < M; m++) W8[o * M + m] *= (1 - dirt) * (1 - stone); W8[o * M + ROAD] += dirt * (1 - stone); W8[o * M + COBBLES] += stone; } }
      let has = 0; for (let m = 0; m < M; m++) if (W8[o * M + m] > .02) has |= 1 << m; HAS[o] = has;
      const lx = Math.max(0, Math.min(N, x)) * Q, ly = Math.max(0, Math.min(N, y)) * Q, li = Math.min(LS - 2, lx | 0), lj = Math.min(LS - 2, ly | 0), lu = lx - li, lw = ly - lj, z = lj * LS + li, sun = (lit[z] * (1 - lu) + lit[z + 1] * lu) * (1 - lw) + (lit[z + LS] * (1 - lu) + lit[z + LS + 1] * lu) * lw;
      const big = ns(x * .13 + 7, y * .13), mid = ns(x * .5, y * .5 + 90), l = sun * (.8 + big * .24 + mid * .14) * 256, warm = (ns(x * .2 + 33, y * .2 + 8) - .5) * .14; TONE[o * 3] = l * (1 + warm); TONE[o * 3 + 1] = l; TONE[o * 3 + 2] = l * (1 - warm);
      return b;
    }
    let begun = false; const chunks = new Map(), jobs = [], NX = N * 64 / CW, NY = N * 32 / CH, inside = (cx, cy) => { if (cx < 0 || cy < 0 || cx >= NX || cy >= NY) return false; const X0 = cx * CW - N * 32, Y0 = cy * CH, ax = X0 > 0 ? X0 : X0 + CW < 0 ? -X0 - CW : 0; return Y0 + CH + 60 > ax / 2 && Y0 - 60 < N * 32 - ax / 2; };
    const ROWB = new Float32Array(VW * VH), SCORE = new Float32Array(M), ACT = new Int32Array(M);
    function compose(g, cx, cy, c0, r0, cn, rn) { // cells c0.. r0.. of a chunk, cn by rn of them
      const w = cn * GX * RES, h = rn * GY * RES, img = g.createImageData(w, h), D = img.data, vw = cn + 1, oc = cx * CW / GX + c0, or = cy * CH / GY + r0, SX = GX * RES, SY = GY * RES, X0 = oc * GX * RES;
      for (let r = 0; r <= rn; r++) for (let c = 0; c <= cn; c++) ROWB[r * vw + c] = vertex(r * vw + c, oc + c, or + r);
      for (let r = 0; r < rn; r++) for (let c = 0; c < cn; c++) {
        const o = r * vw + c, o1 = o + 1, o2 = o + vw, o3 = o2 + 1; let has = HAS[o] | HAS[o1] | HAS[o2] | HAS[o3], n = 0; for (let m = 0; m < M; m++) if (has >> m & 1) ACT[n++] = m; const river = DEEP[o] + DEEP[o1] + DEEP[o2] + DEEP[o3] > 0, soft = has & ~7 ? .17 : .34; // grasses run into one another more gently
        for (let y = 0; y < SY; y++) {
          const t = y / SY, s = 1 - t, b0 = ROWB[o] * s + ROWB[o2] * t, b1 = ROWB[o1] * s + ROWB[o3] * t; let R = TONE[o * 3] * s + TONE[o2 * 3] * t, G = TONE[o * 3 + 1] * s + TONE[o2 * 3 + 1] * t, B = TONE[o * 3 + 2] * s + TONE[o2 * 3 + 2] * t; const dR = (TONE[o1 * 3] * s + TONE[o3 * 3] * t - R) / SX, dG = (TONE[o1 * 3 + 1] * s + TONE[o3 * 3 + 1] * t - G) / SX, dB = (TONE[o1 * 3 + 2] * s + TONE[o3 * 3 + 2] * t - B) / SX;
          let at = ((r * SY + y) * w + c * SX) * 4; const X = X0 + c * SX;
          for (let x = 0; x < SX; x++, at += 4, R += dR, G += dG, B += dB) {
            const u = x / SX, k = (((b0 + (b1 - b0) * u) * 16 * RES & TW - 1) * TW + (X + x & TW - 1)) * 4; let cr, cg, cb;
            if (n === 1 && !river) { const T = tex[ACT[0]]; cr = T[k]; cg = T[k + 1]; cb = T[k + 2]; }
            else {
              let top = 0; for (let i = 0; i < n; i++) { const m = ACT[i], v = (W8[o * M + m] * (1 - u) + W8[o1 * M + m] * u) * s + (W8[o2 * M + m] * (1 - u) + W8[o3 * M + m] * u) * t, z = v < .02 ? 0 : v * (1 + tex[m][k + 3] / 150) + (m === WATER ? .1 : 0); SCORE[i] = z; if (z > top) top = z; }
              top -= soft; let sum = 0; cr = cg = cb = 0; for (let i = 0; i < n; i++) { const e = SCORE[i] - top; if (e <= 0 || !SCORE[i]) continue; const m = ACT[i], T = tex[m]; let a = T[k], b = T[k + 1], c = T[k + 2];
                if (river) { const d = (DEEP[o] * (1 - u) + DEEP[o1] * u) * s + (DEEP[o2] * (1 - u) + DEEP[o3] * u) * t; if (m === WATER) { let z = (d - .42) * 2.6; z = z > 1 ? 1 : z > .3 ? z : d < .25 ? .1 : z > 0 ? .3 : .1 + (d - .25) * 1.18; const P = tex[BANK], f = 1 - z; a = a * z + P[k] * .5 * f; b = b * z + P[k + 1] * .66 * f; c = c * z + P[k + 2] * .72 * f; } else { const f = 1 - .42 * Math.min(1, d * 1.7); a *= f; b *= f; c *= f; } }
                cr += a * e; cg += b * e; cb += c * e; sum += e; }
              cr /= sum; cg /= sum; cb /= sum;
            }
            D[at] = cr * R >> 8 > 255 ? 255 : cr * R >> 8; D[at + 1] = cg * G >> 8 > 255 ? 255 : cg * G >> 8; D[at + 2] = cb * B >> 8 > 255 ? 255 : cb * B >> 8; D[at + 3] = 255;
          }
        }
      }
      g.putImageData(img, c0 * GX * RES, r0 * GY * RES);
      g.save(); g.setTransform(RES, 0, 0, RES, -(cx * CW - N * 32) * RES, -cy * CH * RES); const L = oc * GX - N * 32, U = or * GY; g.beginPath(); g.rect(L, U, cn * GX, rn * GY); g.clip();
      for (const d of decor) { if (d.X < L - 26 || d.X > L + cn * GX + 26 || d.Y < U - 10 || d.Y > U + rn * GY + 34) continue; const z = ((d.y * MQ | 0) * MS + (d.x * MQ | 0)) * 2; if (streets[z] > 60 || streets[z + 1] > 60) continue; g.globalAlpha = .4; Art.put(g, d.s.shadow, d.X, d.Y); g.globalAlpha = 1; Art.put(g, d.s, d.X, d.Y); }
      g.restore();
    }
    const VX = CW / GX, VY = CH / GY;
    function chunk(cx, cy, now) {
      const key = cy * 100 + cx; let c = chunks.get(key); if (!c) { c = document.createElement('canvas'); c.width = CW * RES; c.height = CH * RES; c.g = c.getContext('2d', { willReadFrequently: true }); c.left = 8; for (let i = 0; i < 8; i++) { const X = ((cx + (i % 4 + .5) / 4) * CW - N * 32) / 32, Y = (cy + ((i >> 2) + .5) / 2) * CH / 16; c.g.fillStyle = terrain[((Y - X) / 2 | 0) * N + ((X + Y) / 2 | 0)] === 4 ? '#55808a' : '#6a7434'; c.g.fillRect(i % 4 * c.width / 4, (i >> 2) * c.height / 2, c.width / 4, c.height / 2); } // until it is painted: the colour of the sea or of grass
        chunks.set(key, c); for (let i = 0; i < 8; i++) jobs.push([cx, cy, i % 4 * VX / 4, (i >> 2) * VY / 2, VX / 4, VY / 2, c, 1]); }
      if (c.left) for (let i = jobs.length; i-- > 0 && performance.now() < now;) if (jobs[i][6] === c) run(jobs.splice(i, 1)[0]); return c;
    }
    function run([cx, cy, a, b, w, h, c, first]) { compose(c.g, cx, cy, a, b, w, h); if (first) c.left--; }
    for (let cy = 0; cy < NY; cy++) for (let cx = 0; cx < NX; cx++) if (inside(cx, cy)) chunk(cx, cy, 0);
    return {
      // The pieces stay in main memory: on the graphics card alone they would be gone, and the land black, whenever it resets.
      high, under, crags, raised, drop() { jobs.length = 0; for (const c of chunks.values()) c.width = c.height = 0; chunks.clear(); },
      // Draws what lies between two corners of the picture; anything there that is not ready is put together
      // first: all of it for the first picture, after that for a moment in each frame, with plain green until its turn comes.
      draw(g, l, t, r, b, sharp) { const now = begun ? performance.now() + 14 : Infinity; begun = true; g.imageSmoothingQuality = sharp ? 'low' : 'medium'; for (let cy = Math.max(0, Math.floor(t / CH)); cy <= Math.min(NY - 1, Math.floor(b / CH)); cy++) for (let cx = Math.max(0, Math.floor((l + N * 32) / CW)); cx <= Math.min(NX - 1, Math.floor((r + N * 32) / CW)); cx++) if (inside(cx, cy)) g.drawImage(chunk(cx, cy, now), cx * CW - N * 32, cy * CH, CW + .3, CH + .3); },
      work(ms) { const end = performance.now() + ms; while (jobs.length && performance.now() < end) run(jobs.shift()); return jobs.length; },
      // The town's streets as a picture from above, red for dirt and green for cobbles. Only what changed is laid again.
      pave(d) {
        const now = new Uint8Array(MS * MS * 2), dirty = new Set(); for (let i = 0; i < MS * MS; i++) { const a = now[i * 2] = d[i * 4], b = now[i * 2 + 1] = d[i * 4 + 1]; if (Math.abs(a - streets[i * 2]) > 6 || Math.abs(b - streets[i * 2 + 1]) > 6) dirty.add((i / MS / MQ | 0) * N + (i % MS / MQ | 0)); } streets = now;
        const cells = new Set(), CX = 32, CY = 32; for (const k of dirty) { const x = k % N, y = k / N | 0, X = (x - y) * 32 + N * 32, Y = (x + y) * 16, h = Math.max(high(x + .5, y + .5), high(x, y), high(x + .99, y + .99)) + 6; for (let r = Math.floor((Y - h) / GY / CY); r <= Math.floor((Y + 36) / GY / CY); r++) for (let c = Math.floor((X - 38) / GX / CX); c <= Math.floor((X + 38) / GX / CX); c++) cells.add(r * 1000 + c); }
        for (const k of cells) { const r = k / 1000 | 0, c = k % 1000, cx = c * CX / VX | 0, cy = r * CY / VY | 0; if (!inside(cx, cy)) continue; const p = chunks.get(cy * 100 + cx); jobs.unshift([cx, cy, c * CX % VX, r * CY % VY, CX, CY, p]); }
      },
    };
  }
  return { load, make, MQ };
})();
