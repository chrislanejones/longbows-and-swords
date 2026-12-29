// Local artwork and animated canvas sprites, cached at twice world resolution.
'use strict';
const Art = (() => {
  const SS = 2, TW = 32, TH = 16; // half tile sizes
  const cache = new Map();
  const TEAM = [
    { main: '#b3202c', dark: '#7c121d', light: '#dc4a4c', trim: '#f3ead6' },
    { main: '#2b4fae', dark: '#1a3176', light: '#5478d6', trim: '#f0cf5a' },
  ];
  const rnd = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9E3779B9 | 0) >>> 0) / 4294967296;

  function sprite(key, w, h, ox, oy, paint) {
    let s = cache.get(key);
    if (s) return s;
    const c = document.createElement('canvas');
    c.width = w * SS; c.height = h * SS;
    const g = c.getContext('2d');
    g.scale(SS, SS); g.translate(ox, oy); g.lineCap = g.lineJoin = 'round';
    paint(g);
    s = { c, w, h, ox, oy };
    cache.set(key, s);
    return s;
  }
  const put = (g, s, x, y) => g.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h);

  // ---- isometric drawing kit: x, y in tiles from the footprint's centre, z in pixels ----
  const P = (x, y, z = 0) => [(x - y) * TW, (x + y) * TH - z];
  function poly(g, pts, fill, stroke, lw = 0.8) {
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  }
  function seg(g, a, b, col, lw = 1) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const blob = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  function fleur(g, x, y, s, c) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath();
    g.moveTo(0, -10); g.bezierCurveTo(5, -5, 3, 0, 1.4, 3); g.lineTo(-1.4, 3); g.bezierCurveTo(-3, 0, -5, -5, 0, -10); g.fill();
    for (const k of [1, -1]) { g.beginPath(); g.moveTo(k * 1.6, 3); g.bezierCurveTo(k * 2, -4, k * 9, -7, k * 9, -1); g.bezierCurveTo(k * 9, 2, k * 5.5, 2, k * 6, -.5); g.bezierCurveTo(k * 4, -1, k * 3, 1, k * 2.8, 3); g.fill(); }
    g.fillRect(-4.5, 3, 9, 1.8); g.beginPath(); g.moveTo(-2, 5.4); g.lineTo(2, 5.4); g.lineTo(0, 10); g.fill();
    g.beginPath(); g.moveTo(1, 5); g.quadraticCurveTo(5, 6, 5, 9); g.quadraticCurveTo(2, 9, 1, 5); g.moveTo(-1, 5); g.quadraticCurveTo(-5, 6, -5, 9); g.quadraticCurveTo(-2, 9, -1, 5); g.fill();
    g.restore();
  }
  function shield(g, x, y, s, civ) {
    g.save(); g.translate(x, y); g.scale(s, s);
    const path = () => { g.beginPath(); g.moveTo(-10, -12); g.lineTo(10, -12); g.lineTo(10, 0); g.bezierCurveTo(10, 8, 4, 12, 0, 14); g.bezierCurveTo(-4, 12, -10, 8, -10, 0); g.closePath(); };
    path(); g.fillStyle = civ ? '#2b4fae' : '#f5efe0'; g.fill();
    g.save(); path(); g.clip();
    if (civ) { fleur(g, -4.6, -5.5, .42, '#f0cf5a'); fleur(g, 4.6, -5.5, .42, '#f0cf5a'); fleur(g, 0, 4.5, .46, '#f0cf5a'); }
    else { g.fillStyle = '#b3202c'; g.fillRect(-2.6, -12, 5.2, 28); g.fillRect(-10, -5.4, 20, 5.2); }
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(-10, -12, 10, 28);
    g.restore(); path(); g.strokeStyle = '#3a2413'; g.lineWidth = 1.6; g.stroke(); g.restore();
  }
  function logs(g, x, y, n, len = .8) {
    for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) {
      const yy = y + (i + r * .5) * .15, z = r * 4.4, a = P(x, yy, z + 2.4), b = P(x + len, yy, z + 2.4);
      seg(g, a, b, '#5b3a1e', 5); seg(g, [a[0], a[1] - 1], [b[0], b[1] - 1], '#7d5430', 2); blob(g, b[0], b[1], 2.5, 2.5, '#d8b27a'); blob(g, b[0], b[1], 1.1, 1.1, '#a87b45');
    }
  }
  function yard(g, n, col) {
    const h = n / 2 - .05, r = rnd(n * 31);
    poly(g, [P(-h, -h), P(h, -h), P(h, h), P(-h, h)], col || '#a98d5c');
    shade(g, 0, 0, n * 25, n * 12, '#58371b44');
    for (let i = 0; i < n * n * 145; i++) { const p = P((r() - .5) * 2 * h, (r() - .5) * 2 * h); blob(g, p[0], p[1], r() * 2.6, .3 + r(), r() < .6 ? '#4d361a4a' : '#ecd3a53b'); }
  }
  // One local atlas per material set. Decode before the first HUD or world sprite is cached.
  const images = {};
  const ready = Promise.all(['british', 'french', 'workshops', 'trees', 'resources', 'grass'].map(name => {
    const img = images[name] = new Image();
    img.src = 'art/' + name + '.webp';
    return img.decode();
  }));

  function shade(g, x, y, rx, ry, color) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(.55, color);
    grad.addColorStop(1, 'transparent');
    blob(g, 0, 0, 1, 1, grad);
    g.restore();
  }

  // Source rectangles in the civic and workshop sheets, then the projected
  // width, height and front edge relative to the centre of the occupied tiles.
  const buildings = {
    10: [0, 0, 631, 635, 220, 201, 47],
    11: [636, 60, 618, 575, 110, 96, 22],
    12: [4, 16, 284, 292, 68, 65, -6],
    13: [299, 22, 324, 286, 117, 92, 23],
    14: [628, 5, 332, 304, 115, 98, 23],
    16: [0, 650, 624, 604, 165, 139, 37],
    17: [626, 663, 628, 582, 174, 132, 35],
  };
  const HEIGHT = { 15: 4, 18: 116 };
  for (const [kind, rect] of Object.entries(buildings)) HEIGHT[kind] = rect[5] - rect[6];

  function building(kind, civ) {
    const [sx, sy, sw, sh, w, h, bottom] = buildings[kind], up = HEIGHT[kind];
    const workshop = kind >= 12 && kind <= 14, mill = kind === 12;
    const sheet = workshop ? images.workshops : civ ? images.french : images.british;
    const width = mill ? 144 : w + 64;
    return sprite(`b${kind}.${civ}`, width, up + (mill ? 40 : bottom + 15), width / 2, up + 2, g => {
      if (mill) {
        // Keep the foreground clear for the live goat and its sweep arm.
        shade(g, 0, 4, 63, 30, '#93784f');
        const r = rnd(45);
        for (let i = 0; i < 520; i++) {
          const a = r() * Math.PI * 2, radius = 23 + r() * 10;
          blob(g, Math.cos(a) * radius, 7 + Math.sin(a) * radius / 2, 1 + r() * 2, 1,
            i % 3 ? '#4a321f54' : '#c1a36a80');
        }
      }
      shade(g, 0, bottom - w * .19, w * .49, w * .21, '#261d1299');
      shade(g, w * .19, bottom - w * .22, w * .42, w * .18, '#211b1259');
      g.imageSmoothingQuality = 'high';
      g.drawImage(sheet, sx, sy + (workshop ? civ * 320 : 0), sw, sh, -w / 2, -up, w, h);
    });
  }

  // ---- houses: several shapes from one painted cottage, shown going up piece by piece ----
  // Corners of each cottage in its sheet cell. `long` and `gable` run from the front corner to the far ends of its two walls.
  const cottages = [
    { corner: [352, 478], long: [78, 407], gable: [528, 390], wall: 133, eaves: [[62, 262], [360, 335]], ridge: [[190, 22], [467, 105]], tip: [556, 246] },
    { corner: [250, 505], long: [528, 410], gable: [62, 460], wall: 160, eaves: [[543, 245], [250, 345]], ridge: [[447, 65], [152, 158]], tip: [38, 299] },
  ];
  const FLOOR = 98, CELL = [618, 575];
  // floors added, mirrored, width, height
  const shapes = [
    [0, 0, 1, 1], [0, 1, 1, 1], [1, 0, .92, .95], [1, 1, .8, 1], [0, 0, 1.1, .86], [0, 1, .84, 1.06],
  ];
  const TALL = [2, 0, 1, .98];
  const shapeOf = (v, civ) => { if (v === 'tall') return TALL; const s = shapes[v % shapes.length]; return civ ? [0, ...s.slice(1)] : s; };
  const houseTop = (v, civ = 0) => { const [n, , , h] = shapeOf(v, civ); return (74 + n * FLOOR * .178) * h; };

  // The finished house at sheet scale. Extra storeys repeat the cottage's own painted window bay, on the same
  // two wall angles as its eaves, so walls, floors and roof stay square with each other.
  const SL = .26, SR = -.5, BAY = [240, 98];
  function wholeHouse(g, civ, floors) {
    const img = civ ? images.french : images.british, paint = () => g.drawImage(img, 636, 60, ...CELL, 0, 0, ...CELL);
    if (!floors) return paint();
    const [cx, cy] = cottages[civ].corner, eaves = cy - cottages[civ].wall, line = x => eaves + (x - cx) * (x < cx ? SL : SR), clip = pts => { poly(g, pts, null); g.clip(); };
    g.save(); clip([[-9, line(-9)], [cx, eaves], [534, line(534)], [534, 292], [700, 292], [700, 700], [-9, 700]]); paint(); g.restore();
    for (let f = 0; f < floors; f++) {
      const up = (f + 1) * FLOOR;
      // One window bay at x..x+w on a wall; mirrored round the corner so the light falls the same way.
      const bay = (x, w, slope, mirror, n) => {
        const z = w / BAY[1] * (mirror ? -1 : 1), x0 = mirror ? x + w : x;
        g.save(); g.transform(z, slope * z - SL, 0, 1, x0 - BAY[0] * z, line(x0) - up - line(BAY[0]) - BAY[0] * (slope * z - SL));
        const top = x => line(x) - 1; clip([[BAY[0] - .5, top(BAY[0])], [BAY[0] + BAY[1] + .5, top(BAY[0] + BAY[1])], [BAY[0] + BAY[1] + .5, top(BAY[0] + BAY[1]) + FLOOR + 2], [BAY[0] - .5, top(BAY[0]) + FLOOR + 2]]); paint();
        if (n % 3 === 1) { g.globalCompositeOperation = 'overlay'; poly(g, [[284, 342], [311, 350], [311, 393], [284, 386]], '#ffc04acc'); g.globalCompositeOperation = 'source-over'; poly(g, [[284, 342], [311, 350], [311, 393], [284, 386]], '#ffb54a55'); }
        if (floors > 1 && n % 2 === 0) { // a window box planted from the cottage garden
          poly(g, [[268, 396], [322, 411], [322, 420], [268, 405]], '#6b4225', '#2f1c0b', 1.5);
          for (let i = 0; i < 9; i++) { const u = 271 + i * 6, v = 395 + i * 1.6; blob(g, u, v - 1, 5, 4.5, i % 2 ? '#4e6b35' : '#6b8746'); if (i % 3 !== 1) blob(g, u, v - 4, 2.6, 2.4, (i + f) % 2 ? '#c8483f' : '#e9d9a8'); }
        }
        g.restore();
      };
      const post = 14, L = cottages[civ].long[0], R = cottages[civ].gable[0], nl = 3, nr = 2, wl = (cx - L - post * 1.5) / nl, wr = (R - cx - post) / nr;
      for (let i = 0; i < nl; i++) bay(L + post / 2 + i * wl, wl, SL, false, i + f * 2);
      for (let i = 0; i < nr; i++) bay(cx + post / 2 + i * wr, wr, SR, true, i + f * 2 + 1);
      const wall = [[cx, eaves - up], [R, line(R) - up], [R, line(R) - up + FLOOR + 1], [cx, eaves - up + FLOOR + 1]]; poly(g, wall, '#2b170a4a');
      for (const [x, w] of [[L, post / 2 + 2], [cx - post, post * 1.5], [R - post / 2 - 2, post / 2 + 2]]) { // upright corner posts
        const y0 = x => line(x) - up - 2, pts = x < cx && x + w > cx ? [[x, y0(x)], [cx, y0(cx)], [x + w, y0(x + w)], [x + w, y0(x + w) + FLOOR + 3], [cx, y0(cx) + FLOOR + 3], [x, y0(x) + FLOOR + 3]] : [[x, y0(x)], [x + w, y0(x + w)], [x + w, y0(x + w) + FLOOR + 3], [x, y0(x) + FLOOR + 3]];
        poly(g, pts, x < cx ? '#54351f' : '#38210f'); if (x < cx) seg(g, [x + 2.5, y0(x) + 2], [x + 2.5, y0(x) + FLOOR], '#8b6240', 2.5); if (x < cx && x + w > cx) poly(g, [[cx, y0(cx)], pts[2], pts[3], pts[4]], '#38210f');
      }
    }
    // Everything above the eaves goes on top, with plain tiles where the porch met the roof.
    const roof = [[-9, line(-9) + 3], [cx, eaves + 3], [522, line(522) + 3], [530, 275], [700, 275], [700, -99], [-9, -99]];
    g.save(); g.translate(0, -floors * FLOOR); g.save(); clip(roof); paint(); g.restore();
    poly(g, [[364, line(364) - 11], [402, line(402) - 13], [402, line(402) + 4], [364, line(364) + 4]], '#38210f'); // over the top of the ground-floor banner
    for (const d of [140, 98]) { g.save(); g.translate(-d, -d * SL); clip([[252, line(252) - 54], [349, line(349) - 54], [349, line(349) + 3], [252, line(252) + 3]]); paint(); g.restore(); }
    g.restore();
    g.save(); clip([[111, 315], [163, 275], [206, 260], [253, 318], [214, 341], [168, 295], [121, 323]]); paint(); g.restore();
  }

  // Posts, beams and rafters. `up` and `roof` run 0..1 as they are raised.
  function houseFrame(g, civ, lift, up, roof) {
    const m = cottages[civ], [cx, cy] = m.corner, tall = m.wall + lift, h = tall * up;
    const beam = (a, b, w = 12) => { seg(g, a, b, '#3d2413', w); seg(g, [a[0] - w * .2, a[1] - w * .2], [b[0] - w * .2, b[1] - w * .2], '#b0763f', w * .4); };
    for (const [end, n] of [[m.long, 4], [m.gable, 3]]) {
      const base = t => [cx + (end[0] - cx) * t, cy + (end[1] - cy) * t], at = (t, z) => { const p = base(t); return [p[0], p[1] - z]; };
      for (let i = 0; i <= n; i++) beam(at(i / n, 0), at(i / n, h));
      for (let z = 66; z < h; z += 70) beam(at(0, z), at(1, z), 10);
      if (up >= 1) { beam(at(0, tall), at(1, tall)); beam(at(0, tall - 60), at(1 / n, tall), 8); beam(at(1, tall - 60), at(1 - 1 / n, tall), 8); }
    }
    if (roof <= 0) return;
    const n = 8, k = Math.ceil(roof * n), E = t => { const p = mix(...m.eaves, t); return [p[0], p[1] - lift]; }, R = t => { const p = mix(...m.ridge, t); return [p[0], p[1] - lift]; };
    beam(R(1), [m.tip[0], m.tip[1] - lift], 11);
    for (let i = 0; i < k; i++) { const t = 1 - i / (n - 1); beam(E(t), R(t), 10); }
    beam(R(1), R(Math.max(0, 1 - k / n)), 12); beam(E(1), E(Math.max(0, 1 - k / n)), 10);
  }

  const STAGES = 24;
  // v: a shape number or 'tall' for apartments; p: 0..1 how far the builders have got.
  function house(v, civ, p = 1) {
    const step = Math.min(STAGES, Math.max(0, Math.floor(p * STAGES))), [floors, flip, wide, high] = shapeOf(v, civ);
    const key = v === 'tall' ? v : v % shapes.length, lift = floors * FLOOR, k = .178, whole = q => wholeHouse(q, civ, floors), up = Math.ceil(houseTop(v, civ)) + 4;
    return sprite(`h${key}.${civ}.${step}`, 184, up + 40, 92, up + 2, g => {
      shade(g, 0, 1, 54 * wide, 23, '#261d1299'); if (step > 12) shade(g, 21, -2, 46 * wide, 20 + floors * 2, '#211b1259');
      const c = document.createElement('canvas'); c.width = 700; c.height = 600 + lift; const q = c.getContext('2d'); q.lineCap = q.lineJoin = 'round'; q.translate(40, lift + 10);
      const m = cottages[civ], [cx, cy] = m.corner, t = step / STAGES, part = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
      if (step === STAGES) whole(q);
      else {
        houseFrame(q, civ, lift, part(.1, .36), part(.58, .74));
        // Masonry and plaster climb the walls, then tiles climb the rafters.
        const h = 50 * part(0, .1) + (m.wall + lift - 50) * part(.36, .66) + 310 * part(.74, 1);
        const far = x => { const e = x < cx === m.long[0] < cx ? m.long : m.gable; return cy - h + (x - cx) * (e[1] - cy) / (e[0] - cx); };
        q.beginPath(); q.moveTo(-40, far(-40)); q.lineTo(cx, cy - h); q.lineTo(660, far(660)); q.lineTo(660, 600); q.lineTo(-40, 600); q.closePath(); q.clip(); whole(q);
      }
      g.imageSmoothingQuality = 'high'; if (flip) g.scale(-1, 1);
      const w = k * wide, z = k * high; g.drawImage(c, -(309 + 40) * w, 22 - (575 + lift + 10) * z, 700 * w, (600 + lift) * z);
    });
  }
  // A plot marked out with pegs and string.
  const lot = kind => sprite('lot' + kind, 140, 76, 70, 40, g => {
    const h = .9, c = [P(-h, -h), P(h, -h), P(h, h), P(-h, h)]; poly(g, c, kind === 18 ? '#c98f3a40' : '#d9c08c38'); g.setLineDash([4, 3]); poly(g, c, null, '#f4e6bd', 1.2); g.setLineDash([]);
    for (const p of c) { seg(g, p, [p[0], p[1] - 6], '#4a2d16', 2.6); seg(g, [p[0] - .5, p[1] - 1], [p[0] - .5, p[1] - 6], '#c49056', 1); }
  });

  function farm(stage) { // 0 bare .. 4 ripe
    return sprite('farm' + stage, 220, 130, 110, 65, g => {
      const r = rnd(77);
      const soil = ['#432e1d', '#795638', '#644831', '#9b7146', '#53341e'];
      const crop = [
        null, ['#435324', '#738336', '#a7ac52'], ['#485926', '#859639', '#bbbe56'],
        ['#696528', '#ac9b38', '#d9c769'], ['#876123', '#c09236', '#f6d57b'],
      ][stage];
      const h = 1.43;
      poly(g, [P(-h, -h), P(h, -h), P(h, h), P(-h, h)], '#583b24');
      for (let row = 0; row < 14; row++) {
        const y = -1.34 + row * .205;
        seg(g, P(-h, y), P(h, y), '#392714', 4);
        seg(g, P(-h, y + .07), P(h, y + .07), '#88623e', 2);
        for (let i = 0; i < 155; i++) {
          const [x, v] = P(r() * 2.86 - h, y + r() * .23 - .1);
          blob(g, x, v, r() * 2, .3 + r() * .8, soil[i % 5]);
        }
      }
      // Progressively taller grain. Draw each row from back to front.
      if (stage) for (let row = 0; row < 14; row++) {
        const y = -1.34 + row * .205;
        for (let i = 0; i < 85; i++) {
          const [x, v] = P(i / 30 - 1.4, y + r() * .12);
          const height = (2 + stage * 2.5) * (.52 + r() * .65);
          const tip = x + r() * 3 - 1;
          seg(g, [x, v], [tip, v - height], crop[0], 1.5);
          seg(g, [x, v - 1], [tip - 2, v - height * .77], crop[1], 1);
          seg(g, [x, v - 1], [tip + 1, v - height], crop[i % 3], .85);
          if (stage > 2) seg(g, [tip, v - height + 1], [tip + .8, v - height - 1.5], crop[1 + (i % 2)], 1.2);
        }
      }
      for (const side of [0, 1]) for (let i = 0; i <= 4; i++) {
        const t = i * .72 - 1.44, [x, y] = side ? P(t, 1.44) : P(1.44, t);
        seg(g, [x, y], [x - .6, y - 6], '#422c19', 2.5);
        seg(g, [x - .9, y - 1], [x - 1.4, y - 6], '#b28a52', .8);
      }
    });
  }
  function site(n) {
    return sprite('site' + n, n * 64 + 20, n * 32 + 50, n * 32 + 10, n * 16 + 36, g => {
      yard(g, n, '#9c8050'); const h = n / 2 - .12, c = [P(-h, -h), P(h, -h), P(h, h), P(-h, h)];
      poly(g, c, null, '#e6d5a5', .9); for (const p of c) { seg(g, p, [p[0], p[1] - 9], '#5b3a1e', 2.6); }
      logs(g, -.4, -.1, 3, .7); const q = P(.2, .55); for (let i = 0; i < 5; i++) blob(g, q[0] + (i % 3) * 6 - 6, q[1] - (i > 2 ? 5 : 0), 4, 3, i % 2 ? '#a59b88' : '#c5bba6');
    });
  }
  function scaffold(n, h) {
    return sprite(`scaf${n}.${h}`, n * 64 + 20, n * 32 + h + 30, n * 32 + 10, n * 16 + h + 16, g => {
      const e = n / 2 - .1;
      for (const f of [(t,z) => P(-e + 2*e*t, e, z), (t,z) => P(e, e - 2*e*t, z)]) {
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          limb(g, f(u,0), f(u,h), 2.1, '#684122', '#c49056');
          if (i === n) continue;
          for (let z = 0; z < h; z += 16) {
            const a = i % 2 ? u : u + 1 / n, b = i % 2 ? u + 1 / n : u;
            seg(g, f(a,z), f(b,z+14), '#54351d', 1.8);
            seg(g, f(a,z+.5), f(b,z+14.5), '#a87b47', .8);
          }
        }
        for (let z = 14; z <= h; z += 16) {
          limb(g, f(0,z), f(1,z), 2.4, '#79502d', '#c79962');
          for (let i = 0; i <= n; i++) seg(g, f(i/n,z-1.5), f(i/n,z+1.6), '#d2ac71', 1.3);
        }
      }
    });
  }
  const rubble = n => sprite('rub' + n, n * 64 + 20, n * 32 + 40, n * 32 + 10, n * 16 + 24, g => {
    yard(g, n, '#6f6048'); const r = rnd(n * 9); for (let i = 0; i < n * n * 12; i++) { const p = P((r() - .5) * (n - .4), (r() - .5) * (n - .4), r() * 6); if (i % 4) blob(g, p[0], p[1], 2 + r() * 4, 1.5 + r() * 3, ['#8d8370', '#5d5446', '#3f342a', '#a59b88'][i % 4]); else seg(g, p, [p[0] + r() * 16 - 8, p[1] - r() * 9], '#2f2015', 3); }
  });

  // ---- nature ----
  const treeHeight = v => [67, 86, 69, 76, 71, 84][v % 6] * (.87 + rnd(v * 87 + 1)() * .23);
  function tree(v) {
    return sprite('tree' + v, 112, 116, 48, 100, g => {
      const i = v % 6, h = treeHeight(v), w = h * (.9 + rnd(v * 163 + 4)() * .15);
      shade(g, 18, -2, 38, 13, '#181a0b6b');
      shade(g, 1, 0, 13, 5, '#12100588');
      g.imageSmoothingQuality = 'high';
      g.drawImage(images.trees, i % 3 * 256, i < 3 ? 0 : 256, 256, 256, -w / 2, 4 - h, w, h);
    });
  }
  function resource(v, berries) {
    return sprite((berries ? 'bush' : 'gold') + v, 76, 48, 36, 33, g => {
      const w = berries ? 51 : 59, h = berries ? 28 : 30;
      shade(g, 4, 0, w * .57, 10, '#1d190cab');
      g.imageSmoothingQuality = 'high';
      g.drawImage(images.resources, v % 3 * 192, berries ? 96 : 0, 192, 96, -w / 2, 6 - h, w, h);
    });
  }
  const gold = v => resource(v % 3, false), bush = v => resource(v % 3, true);

  // ---- people: facing right, frames 0..7 ----
  function bands(g, left, right, ...colors) {
    const grad = g.createLinearGradient(left, 0, right, 0);
    colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color));
    return grad;
  }
  function limb(g, a, b, w, base, light) {
    seg(g, a, b, '#271a14', w + .8);
    seg(g, a, b, base, w);
    seg(g, [a[0] - .5, a[1] - .5], [b[0] - .5, b[1] - .5], light, w * .36);
  }
  function arm(g, x, y, a, len, fabric) {
    const hand = [x + Math.cos(a) * len, y + Math.sin(a) * len];
    const elbow = [x + Math.cos(a + .48) * len * .56, y + Math.sin(a + .48) * len * .56];
    limb(g, [x, y], elbow, 3.1, fabric[0], fabric[1]);
    limb(g, elbow, hand, 2.15, fabric[2], fabric[3]);
    blob(g, ...hand, 1.45, 1.55, '#663a23');
    blob(g, hand[0] - .2, hand[1] - .3, 1.1, 1.2, '#e5ab75');
    return hand;
  }
  function legs(g, kind, t, walk, bob) {
    const cloth = ['','#846342','#797974','#6f4933','#987746','#68663a'][kind];
    for (const k of [1, -1]) {
      const stride = walk ? Math.sin(t) * k : 0;
      const lift = walk ? Math.max(0, Math.cos(t) * k) : 0;
      const x = k * (walk ? 1.35 : 2.4) + stride * 4.8;
      const y = -1.9 - k * .55 - lift * 3.3;
      const knee = [k * 1.8 + stride * 2.6 + lift * 2.3 + .6, -7 + bob - lift];
      limb(g, [k * 1.55, -13.5 + bob], knee, 3.1, k === 1 ? '#493320' : cloth, cloth);
      limb(g, knee, [x, y], 2.5, '#452915', k === 1 ? '#6e4932' : '#98653a');
      seg(g, [knee[0] - 1.3, knee[1]], [knee[0] + 1.2, knee[1] + .3], '#352417', 1.5);
      poly(g, [[x - 1.5, y - 1], [x + 1, y - 1.3], [x + 3.5, y + .2],
        [x + 3.6, y + 1.2], [x - 1.5, y + 1.2]], '#462b1b', '#211713', .65);
      seg(g, [x + .5, y - .7], [x + 2.8, y + .1], '#916339', .65);
    }
  }
  function tunic(g, kind, T, back) {
    const long = kind === 2 || kind === 5, hem = long ? -8 : -10.5;
    const cloth = bands(g, -5, 5, T.dark, T.light, T.main, T.dark, '#341f1a');
    if (kind === 2) {
      poly(g, [[-4,-20],[4,-20],[5.4,-6.8],[-5.5,-7]], '#474946', '#1f1814');
      for (let i = 0; i < 3; i++) for (let j = -4; j < 5; j += 1.6)
        blob(g, j + i % 2 * .7, -7.5 - i, .48, .36, '#d4cfbd');
    }
    poly(g, [[-4.7,-21.3],[-1,-23.8],[3,-23.3],[5.1,-21.6],[3.4,-15],
      [5,hem-.5],[2,hem],[.6,hem-2],[0,hem],[-3,hem+.4],[-5.3,hem-1],[-3.6,-15]],
      cloth, '#392316', .8);
    for (const x of [-3,-1,2]) seg(g, [x,-14], [x * 1.4,hem-.8], '#2b100e73', .85);
    if (kind === 1) {
      poly(g, [[-2,-23.1],[3,-23.3],[1.7,-19]], '#eee0b6');
      seg(g, [-2.6,-22], [3.5,-15.5], '#65331c', 1.25);
      if (back) seg(g, [3,-22], [-3.4,-15], '#924e28', 1.4);
    }
    if (kind === 3 || kind === 4 || kind === 5) {
      seg(g, [-3,-22], [4,-15], '#352315', 2.2);
      seg(g, [-3,-22.6], [4,-15.6], '#be874b', .7);
    }
    if (kind === 3) {
      for (const x of [-4,3.8]) {
        seg(g, [x,-21.5],[x*.8,-16.5], '#53311e', 2.4);
        for (let i = 0; i < 3; i++) blob(g, x * .9,-21 + i * 1.7, .42,.42, '#d5b678');
      }
    }
    if (kind === 5) poly(g, [[-5,-22],[-3,-25],[3,-24],[5.4,-20],[1,-18],[-5.8,-19.5]],
      bands(g,-5,5,'#383822','#8a9048','#4e532b','#262713'), '#352d18');
    seg(g, [-4,-15.1], [4,-14.6], '#321c10', 2);
    seg(g, [-3.8,-15.6], [3.8,-15.1], '#97623b', .65);
    if (!back) { g.fillStyle = '#ecbb5b'; g.fillRect(.7,-15.8,1.8,1.6); }
    if (kind === 1 || kind === 4) {
      blob(g, -3.6,-13.2, 2.2, 2.2, '#422512');
      blob(g, -3.8,-13.7, 1.8, 1.3, '#aa7138');
      blob(g, -3.5,-13.2, .4,.4, '#e0b96b');
    }
  }
  function head(g, kind, T, back) {
    const hair = bands(g,-3,3,'#39251b','#764222','#452314','#211714');
    seg(g, [.5,-23], [.6,-25], '#915232', 3.3);
    blob(g, 0,-26.6, 3.1,3.7,hair);
    if (!back) {
      poly(g, [[-.8,-28],[3.2,-28.2],[3.2,-26.5],[4.1,-25.2],[3.1,-25],
        [2.8,-23.6],[.7,-23.3],[-1.6,-25.6]], bands(g,-1,4,'#794022','#c27b47','#f7c18b','#ae683f'), '#552d1b',.45);
      blob(g, -.6,-25.9,.75,.95,'#d69966');
      seg(g, [1.5,-26.7], [2.9,-26.8], '#573422',.65);
      blob(g, 2.4,-26.3,.45,.4,'#251713');
      if (kind !== 4) poly(g, [[-.2,-25.6],[1,-24.6],[3.4,-24.9],[3.1,-23],[1.4,kind === 3 ? -21 : -22.5],[0,-23.2]],hair);
    }
    if (kind === 1) {
      const straw = bands(g,-5.5,5.5,'#79502a','#f3d783','#d5a454','#855321');
      blob(g, .1,-27.7,5.9,1.85,'#55321b');
      blob(g, .1,-28.25,5.8,1.65,straw);
      poly(g, [[-3.5,-28.5],[-2.4,-31.5],[1.9,-31.9],[3.3,-28.5]],straw,'#90612f',.6);
      blob(g, -.2,-31.5,2.2,.57,'#f7db98');
      seg(g, [-3,-29],[3,-29.3],T.dark,1.1);
      seg(g, [-5,-28.4],[-2.5,-27.9],'#ffe8a5',.6);
    } else if (kind === 2) {
      const steel = bands(g,-4,4,'#464b50','#f2f2e2','#9fa7ae','#474849','#242529');
      blob(g,0,-27.6,3.7,4.2,steel);
      blob(g,.2,-27.4,5,1.3,'#272526');
      blob(g,.2,-27.9,5,1.1,steel);
      seg(g, [-1.5,-31.5],[-2.3,-28.6],'#ffffed',.65);
      if (!back) seg(g, [3,-27.4],[3.4,-25.1],'#a1a4a1',1);
    } else if (kind === 5) {
      poly(g, [[-5.4,-22],[-4,-26],[-5.6,-28],[-1.5,-31],[1.2,-31],[3.6,-28.5],
        [back ? 3.5 : .7,-27.3],[back ? 3 : -.9,-24.5],[1,-22]],
        bands(g,-5,3,T.dark,T.light,T.main,T.dark),'#362012',.65);
    } else {
      blob(g,0,-28.5,3.35,2.25,hair);
      seg(g, [-3,-27.7],[3.2,-28.3],kind === 4 ? T.light : '#ab7042',1.15);
      if (kind === 4) seg(g, [-2.6,-27.7],[-5.5,-24.8],T.main,1.4);
    }
  }
  function pack(g, load) {
    if (load === 2) {
      for (let i = 0; i < 3; i++) {
        const y = -16 - i * 2.7;
        limb(g, [-11,y],[1,y-3],2.6,'#63361a','#ab7540');
        blob(g,1,y-3,1.3,1.35,'#e1b373');
      }
      seg(g, [-7,-22.5],[-5,-16.4],'#ceab6f',1.2);
    } else {
      poly(g, [[-11,-20],[-3,-20],[-4,-12],[-9,-12]],
        bands(g,-11,-3,'#4b2818','#b17e46','#63391b'), '#3e2414');
      for (let j = 0; j < 4; j++) seg(g, [-10.4+j*.3,-19+j*2],[-3.4-j*.25,-19+j*2],'#d5aa68',.55);
      for (let i = 0; i < 6; i++) blob(g,-10+i*1.2,-20-(i%3)*.6,1.2,1.1,
        load === 1 ? i%2 ? '#a82031' : '#61232b' : i%2 ? '#e4aa25' : '#ffe392');
    }
  }
  // ---- villagers: men and women with jointed limbs, posed for each job ----
  // look: even numbers are men, odd are women. tool: 1 axe, 2 pick, 3 hoe, 4 hammer, 5 bow, 6 picking berries, 7 butchering.
  // load: 1 grain, 2 wood, 3 gold, 4 berries, 5 meat.
  const LOOKS = [
    { skin: '#d9a27a', hair: '#5a3a22', top: '#8a6b45', legs: '#4d4236', wear: 'straw', beard: 1 },
    { skin: '#e8b994', hair: '#8a4f28', top: '#5f7a52', apron: '#e6dcc3', wear: 'coif' },
    { skin: '#c98d63', hair: '#2e2018', top: '#6f7a86', legs: '#5b4630', wear: 'hood', beard: 1 },
    { skin: '#d6a07a', hair: '#3a2417', top: '#8c5a3a', apron: '#cdb98e', wear: 'scarf' },
    { skin: '#e3b08a', hair: '#b07a3c', top: '#a08a5c', legs: '#3f4a45', wear: 'none', vest: '#5a3d26' },
    { skin: '#efc6a4', hair: '#c79a4e', top: '#6a5a83', apron: '#d8cba6', wear: 'braid' },
    { skin: '#d9a27a', hair: '#a9a197', top: '#6b5038', legs: '#4a4a4c', wear: 'cap', beard: 2 },
    { skin: '#b9805a', hair: '#24180f', top: '#a4773a', apron: '#e2d6b8', wear: 'straw' },
  ];
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const tone = (c, k) => { const v = hex(c).map(x => Math.round(k > 0 ? x + (255 - x) * k : x * (1 + k))); return `rgb(${v})`; };
  const INK = '#24170f';
  function shape2(g, pts, fill, lw = .55) { // a closed smooth outline through the points
    const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let p = m(pts[n - 1], pts[0]); g.beginPath(); g.moveTo(...p);
    for (let i = 0; i < n; i++) { p = m(pts[i], pts[(i + 1) % n]); g.quadraticCurveTo(...pts[i], ...p); } g.closePath(); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
  }
  const across = (g, x0, x1, c) => { const l = g.createLinearGradient(x0, 0, x1, 0); l.addColorStop(0, tone(c, .22)); l.addColorStop(.45, c); l.addColorStop(1, tone(c, -.42)); return l; };
  function joint(a, b, l1, l2, bend) { // where the elbow or knee goes
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), (l1 + l2) * .995) || .01, r = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * bend;
    return [[a[0] + Math.cos(r + k) * l1, a[1] + Math.sin(r + k) * l1], [a[0] + Math.cos(r) * d, a[1] + Math.sin(r) * d]];
  }
  function bone(g, a, b, wa, wb, c) { // a tapering, shaded limb
    const r = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, cx = Math.cos(r), sy = Math.sin(r), part = (e, col) => { g.fillStyle = col; g.beginPath(); g.arc(a[0], a[1], wa + e, r, r + Math.PI); g.lineTo(b[0] - cx * (wb + e), b[1] - sy * (wb + e)); g.arc(b[0], b[1], wb + e, r + Math.PI, r + Math.PI * 2); g.closePath(); g.fill(); };
    part(.32, INK); const l = g.createLinearGradient(a[0] - 1.6, a[1] - 1, a[0] + 1.8, a[1] + 1); l.addColorStop(0, tone(c, .2)); l.addColorStop(1, tone(c, -.34)); part(0, l);
  }
  function villager(look, civ, anim, f, tool, load, back) {
    const L = LOOKS[look % LOOKS.length], woman = look % 2 === 1, T = TEAM[civ];
    return sprite(`v${look}.${civ}.${anim}.${f}.${tool}.${load}.${back ? 1 : 0}`, 84, 72, 38, 58, g => {
      g.lineCap = g.lineJoin = 'round';
      const t = f / 8 * Math.PI * 2, walk = anim === 1, act = anim === 2, lift = [.2, .5, .82, 1, 1, .42, 0, .06][f], at = (a, b, k = lift) => a + (b - a) * k, pt = (a, b, k = lift) => [at(a[0], b[0], k), at(a[1], b[1], k)];
      const breath = anim ? 0 : Math.sin(t) * .25, kneel = act && tool >= 6;
      // Pose: hip height, lean, feet, hands, and the tool as (grip, direction).
      let hip = [0, (anim ? -14.6 : -15.3) + breath * .3], lean = 0, feet = [[-2.6, -.3], [2.6, .5]], near, far, grip, dir = 0;
      if (walk) {
        hip[1] -= Math.abs(Math.cos(t)) * .8; lean = load === 3 ? .2 : .07; feet = [0, Math.PI].map((o, i) => [Math.sin(t + o) * 5.4, -Math.max(0, Math.cos(t + o)) * 2.6 + i * .6 - .3]);
        const s = Math.sin(t); near = [-1.4 - s * 5, -14.6 + Math.abs(s)]; far = [2.6 + s * 5, -14.4 + Math.abs(s)];
      } else { near = woman ? [3.4, -15.4 + breath] : [-3.6, -13.4 + breath]; far = woman ? [4.8, -15.8 + breath] : [4.6, -13.2 + breath]; }
      if (act) {
        feet = [[-5, .2], [5, 0]];
        if (tool === 1) { lean = at(.36, -.14); grip = pt([8.5, -15.5], [-2, -30]); dir = at(.12, -2.35); hip = [at(1.5, -1), -14]; }
        if (tool === 2) { lean = at(.5, -.1); grip = pt([8, -13], [0, -32]); dir = at(.62, -2.15); hip = [at(1, -.6), at(-13, -14.6)]; }
        if (tool === 3) { lean = at(.42, .2); grip = pt([4.5, -16.5], [4, -21.5]); dir = at(.86, .02); feet = [[-4, .2], [3.4, 0]]; hip = [at(-.6, 0), -13.8]; }
        if (tool === 4) { lean = at(.22, .02); grip = pt([9, -19.5], [1.5, -29]); dir = at(-.35, -2.1); far = [10, -15.5]; }
        if (tool === 5) { lean = -.04; feet = [[-4, .3], [4.4, 0]]; }
        if (kneel) { hip = [-2, -8.2]; feet = [[-7.5, 0], [4, .3]]; const s = Math.sin(t); lean = tool === 6 ? .3 + s * .05 : .55; near = tool === 6 ? pt([4.5, -5], [12.5, -13 - (f % 2) * 2], (1 - Math.cos(t)) / 2) : [10 + s * 2.2, -3.4]; far = tool === 6 ? [13, -11.5 + s] : [12.5, -4.2]; }
        if (grip) { near = grip; if (tool !== 4) { const r = tool === 3 ? 7 : 5.5; far = [grip[0] + Math.cos(dir) * r, grip[1] + Math.sin(dir) * r]; } }
      }
      const spin = (x, y) => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
      const shF = spin(2.1, -9.6), shN = spin(-2.3, -9.3), neck = spin(.2, -11), skull = spin(kneel ? 1.2 : .7, -15.4), wide = woman ? .9 : 1.06;
      if (walk && load === 2) { near = spin(1, -13); far = spin(4, -11.5); } if (walk && load === 3) { near = spin(1.8, -9.8); far = spin(3.4, -10.6); } if (walk && load === 5) near = spin(1.6, -11);
      if (walk && (load === 1 || load === 4)) { near = spin(5.6, -3.2); far = spin(8.2, -3.6); }
      const draw = act && tool === 5 ? Math.min(1, f / 4) * (f < 5 ? 1 : 0) : 0; if (act && tool === 5) { far = spin(10.5, -9.8); near = spin(5.5 - draw * 6.5, -10.2); }
      shade(g, 5, -.4, 14, 4, '#20170d77'); shade(g, 0, 0, 7.5, 2.6, '#1810089c');

      const sleeve = L.vest ? '#d9c9a4' : L.top, armOf = (s, h) => { const [e, w] = joint(s, h, 5.2, 5.2, act && tool === 5 && h === near ? -1 : 1); bone(g, s, e, 1.75 * wide, 1.45 * wide, sleeve); bone(g, e, w, 1.3 * wide, .95, woman || L.vest ? L.skin : sleeve); blob(g, w[0], w[1], 1.35, 1.3, INK); blob(g, w[0] - .1, w[1] - .1, 1.1, 1.05, L.skin); return w; };
      const legOf = (foot, i) => { const h = [hip[0] + (i ? 1.5 : -1.5), hip[1]]; const [k, a] = joint(h, [foot[0], foot[1] - 1.6], 6.9, 6.9, -1); if (!woman) { bone(g, h, k, 2.15, 1.7, L.legs); bone(g, k, a, 1.6, 1.15, tone2(L.legs)); } shape2(g, [[a[0] - 1.6, a[1] - 1], [a[0] + 1.2, a[1] - 1.2], [a[0] + 3.7, a[1] + 1], [a[0] + 3.4, a[1] + 2], [a[0] - 1.8, a[1] + 1.9]], '#4a2e1b'); };
      const tone2 = c => '#' + hex(c).map(x => Math.min(255, x + 14).toString(16).padStart(2, '0')).join('');

      const basket = (x, y, fill, k = 1) => { g.save(); g.translate(x, y); g.scale(k, k); shape2(g, [[-4.6, -3.4], [4.6, -3.4], [3.6, 2.4], [-3.6, 2.4]], across(g, -4, 4, '#a9793f')); for (let i = -1; i < 2; i++) seg(g, [-3.8, i * 1.5], [3.8, i * 1.5], '#6d4822aa', .5); for (let i = -3; i < 4; i += 1.5) seg(g, [i * 1.1, -2.8], [i * .9, 2], '#d3a566aa', .5); for (let i = 0; i < 13; i++) { const u = -3.7 + (i % 7) * 1.23, v = -3.6 - (i > 6 ? 1.3 : 0) - (i % 2) * .4; if (fill === 1) seg(g, [u, v + 1], [u + (i % 3 - 1) * 1.2, v - 2.6], i % 2 ? '#e4c05c' : '#c79a36', 1); else blob(g, u, v, .95, .95, i % 3 ? '#a62243' : '#d8506a'); } g.restore(); };
      const wood = (x, y, r) => { g.save(); g.translate(x, y); g.rotate(r); for (const [a, b] of [[1.6, 1.5], [-1.2, 1.8], [.3, -1]]) { seg(g, [-9, b + a * .3], [9, b + a * .3], INK, 3.4); seg(g, [-9, b + a * .3], [9, b + a * .3], '#7a5230', 2.7); seg(g, [-8.5, b + a * .3 - .7], [8.5, b + a * .3 - .7], '#a97c4d', .7); blob(g, 9, b + a * .3, 1.2, 1.5, '#dcb77f'); blob(g, 9, b + a * .3, .5, .7, '#a9793f'); } g.restore(); };
      const tooling = () => {
        if (!grip) return; const len = tool === 3 ? 17 : tool === 4 ? 6.5 : 12.5; g.save(); g.translate(...grip); g.rotate(dir); const steel = '#aeb7bc';
        seg(g, [-3, 0], [len, 0], INK, 1.9); seg(g, [-3, 0], [len, 0], '#8a5e33', 1.35); seg(g, [-3, -.35], [len, -.35], '#c29259', .4);
        if (tool === 1) poly(g, [[len - 2.6, -1], [len + .8, -1], [len + 1.8, 5.2], [len - 4, 4.6]], across(g, len - 4, len + 2, steel), INK, .5);
        if (tool === 2) { g.beginPath(); g.moveTo(len - 3.4, 7.4); g.quadraticCurveTo(len + 2.6, 0, len - 3.4, -7.4); g.quadraticCurveTo(len + .2, 0, len - 3.4, 7.4); g.fillStyle = steel; g.fill(); g.strokeStyle = INK; g.lineWidth = .5; g.stroke(); }
        if (tool === 3) poly(g, [[len - 1, -.6], [len + .8, -.6], [len + .4, 5], [len - 3.2, 4.4]], '#8d969b', INK, .5);
        if (tool === 4) { poly(g, [[len - 1.2, -3], [len + 2, -3], [len + 2, 3.2], [len - 1.2, 3.2]], '#7b8389', INK, .5); seg(g, [len - .8, -2.4], [len - .8, 2.6], '#c9d1d5', .6); }
        g.restore();
      };
      const headgear = () => {
        const [x, y] = skull, accent = T.main; g.save(); g.translate(x, y); g.rotate(lean * .55 + (anim ? 0 : f === 5 || f === 6 ? .06 : 0));
        if (L.wear === 'braid' || (woman && L.wear === 'straw')) { for (let i = 0; i < 5; i++) blob(g, -2.7 - i * .15, 1 + i * 1.8, 1.25 - i * .08, 1.15, i % 2 ? tone(L.hair, -.2) : L.hair); blob(g, -3.4, 10, .8, .6, accent); }
        shape2(g, [[-1.7, 1.4], [1.3, 1.6], [1.1, 5.4], [-1.9, 5.2]], tone(L.skin, -.22), 0);
        if (back) shape2(g, [[-3.1, -3], [0, -4.4], [3, -3], [3.1, 1.4], [.4, 3.6], [-2.8, 2]], L.hair);
        else {
          shape2(g, [[-2.9, -2.8], [0, -4.3], [2.9, -3], [3.5, .3], [2.6, 2.8], [.9, 3.9], [-1.4, 3.1], [-3, .8]], across(g, -3.4, 4.4, L.skin));
          blob(g, 1, -.25, .42, .5, '#2a1a12'); blob(g, 2.65, -.2, .34, .46, '#2a1a12'); seg(g, [.3, -1.35], [1.5, -1.45], tone(L.hair, -.2), .45); seg(g, [2.3, -1.4], [3.1, -1.25], tone(L.hair, -.2), .4);
          seg(g, [2.1, -.1], [2.75, 1], tone(L.skin, -.32), .5); seg(g, [1.3, 2], [2.5, 1.95], woman ? '#a34a3f' : '#7a4434', .5); if (woman) blob(g, .5, 1.1, .75, .5, '#d9766044');
          if (L.beard) shape2(g, [[-2, .4], [-.4, 1.2], [1, 1.5], [2.8, 1.3], [2.8, 3.2], [1.1, L.beard > 1 ? 6.4 : 4.7], [-1.4, 3.4]], tone(L.hair, .02), .35), seg(g, [1.3, 2.2], [2.4, 2.15], '#6e352b', .45);
          if (L.wear !== 'coif' && L.wear !== 'scarf') shape2(g, [[-3.2, 1.8], [-3.7, -2], [-1.4, -4.8], [1.8, -4.5], [3, -2.6], [.6, -2.9], [-1, -1.9], [-1.7, .9]], L.hair, .35);
        }
        if (L.wear === 'straw') { g.save(); g.rotate(-.06); g.beginPath(); g.ellipse(0, -2.7, 6.6, 2.2, 0, 0, 7); g.fillStyle = across(g, -6, 7, '#d9b45f'); g.fill(); g.strokeStyle = INK; g.lineWidth = .5; g.stroke(); shape2(g, [[-3.4, -2.8], [-2.8, -6.4], [0, -7.2], [2.9, -6.3], [3.5, -2.8], [0, -2]], across(g, -3, 4, '#e2c274')); g.strokeStyle = accent; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3, -3.5); g.quadraticCurveTo(0, -2.6, 3.1, -3.5); g.stroke(); for (let i = 0; i < 4; i++) { g.strokeStyle = '#8f6c2a66'; g.lineWidth = .3; g.beginPath(); g.ellipse(0, -2.7, 5.8 - i * .8, 1.8 - i * .3, 0, 0, 7); g.stroke(); } g.restore(); }
        if (L.wear === 'coif' || L.wear === 'scarf') { const c = L.wear === 'coif' ? '#efe8d6' : accent; shape2(g, back ? [[-3.5, -2.6], [0, -5.2], [3.4, -2.8], [3.5, 1.8], [.3, 4.6], [-3.3, 2.4]] : [[-3.6, 2.6], [-4, -2.4], [-1.2, -5.4], [2, -4.8], [3.3, -2.5], [.8, -2.9], [-.9, -1.4], [-1.3, 1.8]], across(g, -4, 4, c)); if (L.wear === 'scarf') shape2(g, [[-3.6, 1.2], [-2, 1.8], [-2.6, 5.4], [-5, 4.6]], c, .4); }
        if (L.wear === 'hood') { shape2(g, back ? [[-3.8, -2.6], [0, -5.6], [3.6, -2.8], [4.2, 3], [.4, 6.6], [-4, 4]] : [[-4.2, 4.6], [-4.3, -2.2], [-1.4, -5.8], [2.2, -5], [3.3, -2.6], [.7, -3.1], [-1.2, -1.2], [-1.3, 2.4], [1.4, 4.9], [-.4, 6.2]], across(g, -4, 4, accent)); }
        if (L.wear === 'cap') { shape2(g, [[-3.6, -1.6], [-3.3, -4.6], [-.4, -6], [2.8, -5], [3.4, -2.6], [0, -2.4]], across(g, -4, 4, accent)); seg(g, [-3.4, -2], [3.2, -2.6], tone(accent, -.3), .9); }
        g.restore();
      };

      if (back && walk) { if (load === 1 || load === 4) basket(...spin(7, -4.4), load, .9); }
      const farHand = armOf(shF, far);
      if (act && tool === 5) { // a hunting bow
        g.save(); g.translate(farHand[0], farHand[1]); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -9.5); g.quadraticCurveTo(4.6, 0, -3, 9.5); g.stroke(); g.strokeStyle = '#96652f'; g.lineWidth = 1.3; g.stroke(); const n = f < 5 ? [near[0] - farHand[0], near[1] - farHand[1]] : [-3, 0]; g.strokeStyle = '#f4ecd8'; g.lineWidth = .45; g.beginPath(); g.moveTo(-3, -9.5); g.lineTo(...n); g.lineTo(-3, 9.5); g.stroke(); if (f < 5) { seg(g, n, [5, 0], '#d9c08c', .9); poly(g, [[5, -1.3], [8, 0], [5, 1.3]], '#c9d0d4'); } g.restore();
      }
      if (act && tool === 4) { seg(g, [9.5, -21], [11.6, 0], INK, 3); seg(g, [9.5, -21], [11.6, 0], '#b98a55', 2.3); }
      legOf(feet[1], 1); if (!woman || !kneel) legOf(feet[0], 0);
      const A = spin(-3.4 * wide, -10), B = spin(3.2 * wide, -10.2), W1 = spin(-2.9 * wide, -2.4), W2 = spin(2.8 * wide, -2.6);
      if (woman) { // gown to the ankles, swaying with the step
        const lo = Math.min(feet[0][0], feet[1][0]) - 2.6, hi = Math.max(feet[0][0], feet[1][0]) + 2.8, hem = kneel ? -.2 : -2.6, sway = walk ? Math.sin(t) * .7 : 0;
        shape2(g, [W1, W2, [hip[0] + 4.4, hip[1] + 3], [hi + sway, hem - 1], [(lo + hi) / 2 + 1, hem + 1.4], [lo + sway, hem - .6], [hip[0] - 4.4, hip[1] + 3]], across(g, lo, hi, L.top));
        for (const k of [.22, .45, .72]) { g.strokeStyle = '#1a0e0855'; g.lineWidth = .7; g.beginPath(); g.moveTo(hip[0] - 2 + k * 4, hip[1]); g.quadraticCurveTo(hip[0] - 4 + k * 8, hip[1] / 2, lo + (hi - lo) * k + sway, hem - .6); g.stroke(); }
        if (!back) { shape2(g, [spin(-1.4, -2.6), spin(2.9, -2.8), [hi - 1.6 + sway, hem - 3.6], [(lo + hi) / 2 + 1.4, hem - 1.6], [(lo + hi) / 2 - 1.4 + sway, hem - 3.2]], across(g, lo, hi + 3, L.apron), .4); }
      } else shape2(g, [W1, W2, [hip[0] + 3.7, hip[1] + 2.6], [hip[0] + 3.4, hip[1] + 5], [hip[0] - 3.5, hip[1] + 5], [hip[0] - 3.6, hip[1] + 2.4]], across(g, hip[0] - 4, hip[0] + 4.6, L.top));
      shape2(g, [A, spin(0, -11.4), B, spin(3.6 * wide, -7), W2, spin(0, -1.4), W1, spin(-3.8 * wide, -7)], across(g, A[0] - .5, B[0] + 1.6, L.vest ? '#d9c9a4' : L.top));
      if (L.vest) { shape2(g, [A, spin(-.6, -10.6), spin(-.2, -2), W1, spin(-3.8, -7)], L.vest, .4); if (!back) shape2(g, [spin(2.2, -10.4), B, spin(3.7, -7), W2, spin(1.6, -2)], tone(L.vest, -.2), .4); }
      if (woman && !back) shape2(g, [spin(-1.2, -10.4), spin(2.2, -10.6), spin(.8, -6.8)], '#eee4cd', .3); else if (!back && !L.vest) seg(g, spin(.8, -10.2), spin(1, -7), '#1a0e0866', .6);
      seg(g, spin(-3 * wide, -2.3), spin(2.9 * wide, -2.6), INK, 2); seg(g, spin(-3 * wide, -2.3), spin(2.9 * wide, -2.6), woman ? T.main : '#5e3d22', 1.4); if (!woman) { blob(g, ...spin(1.3, -2.5), .7, .7, '#d9b34a'); shape2(g, [spin(-3.4, -2), spin(-1.2, -2), spin(-1.4, 1), spin(-3.4, .8)], '#6d4726', .35); }
      if (L.wear !== 'hood' && !woman) { const c = T.main; shape2(g, [spin(-2.4, -11.2), spin(2, -11.6), spin(2.4, -9.8), spin(.4, -8.8), spin(-2.4, -9.8)], across(g, neck[0] - 3, neck[0] + 3, c), .35); }
      if (walk && load === 3 && !back) { const [x, y] = spin(-4.8, -9); shape2(g, [[x - 4, y - 3], [x + 1, y - 5.6], [x + 4, y - 1.6], [x + 3.4, y + 5], [x - 1.4, y + 6.8], [x - 5, y + 3.4]], across(g, x - 5, x + 5, '#b59862')); blob(g, x - 1.4, y - .4, 1.4, 1.1, '#f5cf4e'); blob(g, x + .6, y + 1.4, 1, .9, '#d9a42c'); }
      headgear();
      if (walk && load === 2) wood(...spin(-.6, -13.4), -.12 + lean); if (walk && load === 5) { const [x, y] = spin(-1.2, -13); shape2(g, [[x - 7, y - 1], [x - 3, y - 3.6], [x + 2.6, y - 2], [x + 3.4, y + 1.4], [x - 2, y + 2.6], [x - 6.6, y + 2]], across(g, x - 7, x + 4, '#9c3f36')); seg(g, [x + 3, y - .4], [x + 7.6, y - 1.6], INK, 2.2); seg(g, [x + 3, y - .4], [x + 7.6, y - 1.6], '#efe3cb', 1.5); }
      if (walk && load === 3 && back) { const [x, y] = spin(-2, -8); shape2(g, [[x - 4, y - 4], [x + 1, y - 5.6], [x + 5, y - 2], [x + 4.4, y + 5], [x, y + 6.8], [x - 4.6, y + 4]], across(g, x - 5, x + 5, '#b59862')); }
      if (!back && walk && (load === 1 || load === 4)) basket(...spin(7, -4.4), load, 1);
      if (kneel && tool === 6) basket(6.4, -2.2, 4, .85);
      tooling(); const nh = armOf(shN, near);
      if (kneel && tool === 7) { seg(g, nh, [nh[0] + 4, nh[1] + 1.6], INK, 1.8); seg(g, nh, [nh[0] + 4, nh[1] + 1.6], '#d5dcdf', 1.1); }
      if (kneel && tool === 6 && nh[0] > 8) blob(g, nh[0] + 1, nh[1] - .4, .9, .9, '#b8264a');
      // Chips, sparks and soil at the moment of impact.
      if (grip && (f === 6 || f === 7)) { const len = tool === 3 ? 17 : tool === 4 ? 7 : 12.5, x = grip[0] + Math.cos(dir) * len, y = grip[1] + Math.sin(dir) * len + 2, d = f === 6 ? 2.6 : 5; for (let i = 0; i < 6; i++) { const a = -2.8 + i * .5; blob(g, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, .75, .6, ['#e8c890', '#ffd96a', '#6b4a2c', '#d9c08c'][tool - 1]); } }
    });
  }
  function person(kind, civ, anim, f, tool, load, back, look = 0) {
    if (kind === 1) return villager(look, civ, anim, f, tool, load, back);
    return sprite(`u${kind}.${civ}.${anim}.${f}.${tool}.${load}.${back ? 1 : 0}`, 76, 66, 34, 54, g => {
      const T = TEAM[civ], t = f / 8 * Math.PI * 2, walk = anim === 1, act = anim === 2;
      const bob = walk ? -Math.abs(Math.cos(t)) * 1.3 : 0;
      shade(g, 5, -.4, 14, 4, '#20170d77');
      shade(g, 0, 0, 7.5, 2.6, '#1810089c');
      legs(g, kind, t, walk, bob);
      g.save();
      g.translate(0, bob);
      const swing = act ? (f < 5 ? -2.1 + f * .12 : [-.9, .5, .15][f - 5]) : 0;
      if (act && kind < 4 && tool !== 5) {
        g.translate(0,-14);
        g.rotate(f >= 5 ? .28 : -.14);
        g.translate(0,14);
      }
      const armCol = kind === 2 ? ['#646971','#d7dbd4','#626260','#b3babe']
        : kind === 1 ? ['#b99d73','#fff0cc','#b97648','#efbd85']
        : kind === 5 ? ['#535529','#a5a460','#59321c','#ab7341']
        : ['#aa693e','#edb27c','#6b4021','#b87d4a'];
      if (kind < 5 && tool !== 5) arm(g, 3,-21, walk ? 1.15 - Math.sin(t)*.6 : 1.14, 8.5, armCol);
      // far arm and what is held behind the body
      if (kind === 5 || tool === 5) {
        const bow = kind === 5 && civ === 0, xbow = kind === 5 && civ === 1, a = act ? -.1 : .5, h = [Math.cos(a) * 9 + 1, -21 + Math.sin(a) * 9], draw = act && f < 5 ? f * 1.9 : 0;
        g.save(); g.translate(h[0], h[1]); g.rotate(act ? 0 : .35);
        if (xbow) { // stock along the aim, short steel bow across the front
          seg(g, [-9, 1.4], [6, 0], '#6b3f1a', 3); g.strokeStyle = '#8b949b'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(1.5, -8.5); g.quadraticCurveTo(8.5, 0, 1.5, 8.5); g.stroke();
          const s = act && f < 5 ? -5 : 1; g.strokeStyle = '#f4ecd8'; g.lineWidth = .7; g.beginPath(); g.moveTo(1.5, -8.5); g.lineTo(s, 0); g.lineTo(1.5, 8.5); g.stroke(); if (act && f < 5) seg(g, [-5, -.4], [8, -.6], '#d9c08c', 1.5);
        } else {
          const H = bow ? 15 : 9; g.strokeStyle = '#6b3f1a'; g.lineWidth = bow ? 2.2 : 1.7; g.beginPath(); g.moveTo(-3, -H); g.quadraticCurveTo(5, 0, -3, H); g.stroke();
          g.strokeStyle = '#f4ecd8'; g.lineWidth = .6; g.beginPath(); g.moveTo(-3, -H); g.lineTo(-3 - draw, 0); g.lineTo(-3, H); g.stroke();
          if (act && f < 5) { seg(g, [-3 - draw, 0], [8, 0], '#d9c08c', 1.1); poly(g, [[8, -1.8], [12, 0], [8, 1.8]], '#c9d0d4'); }
        }
        g.restore();
      }
      tunic(g, kind, T, back);
      head(g, kind, T, back);
      if (kind === 5) {
        limb(g, [-5,-12],[-7.6,-22],3.2,'#613e22','#a4763c');
        for (const k of [-1,0,1]) seg(g, [-7.6+k,-22],[-8.2+k*1.6,-26],'#f4ecd8',.8);
      }
      if (load) pack(g, load);
      // near arm and weapon
      const rest = kind === 1 ? 1.38 + (walk ? Math.sin(t) * .5 : 0) : kind === 2 ? .35 : .7;
      if (kind === 4) { // the sling whirls overhead, then snaps forward
        const up = act && f < 5, h = arm(g, -1, -21, up ? -1.3 : act ? -.2 : 1, 7.6, armCol), a = up ? f * 1.35 : act ? .1 : 1.7, r = act ? 9 : 7;
        const e = [h[0] + Math.cos(a) * r, h[1] + Math.sin(a) * r * (up ? .45 : 1)]; seg(g, h, e, '#d9c08c', 1.1); if (!act || up) blob(g, e[0], e[1], 2, 1.8, '#8b8473');
      }
      else if (kind === 5 || tool === 5) { if (act && f < 5) arm(g, -1, -21, Math.PI - .15, 4 + f, armCol); arm(g, 1, -21, act ? -.05 : .55, 8.4, armCol); }
      else {
        const a = act ? swing + .5 : rest, hand = arm(g, -1.8, -21, a, 9.6, armCol);
        g.save(); g.translate(hand[0], hand[1]);
        g.rotate(act ? swing + 1.1 : kind === 1 ? .45 : kind === 2 ? -.25 : .35);
        if (kind === 2) { seg(g, [0, 3], [0, -2], '#5b3a1e', 2.2); seg(g, [-3, -2], [3, -2], '#d9b33f', 1.8); poly(g, [[-1.5, -2], [1.5, -2], [1.2, -16], [0, -19], [-1.2, -16]], '#e3e9ed', '#7b848b', .5); seg(g, [0, -3], [0, -15], '#a9b2b8', .6); }
        else if (kind === 3) { seg(g, [0, 8], [0, -14], '#7b5128', 2.2); g.fillStyle = bands(g,0,10,'#525456','#838990','#e7e3d5'); g.strokeStyle = '#69737a'; g.lineWidth = .6; g.beginPath(); g.moveTo(0, -14.5); g.quadraticCurveTo(5, -16.5, 8.5, -18); g.quadraticCurveTo(11, -11, 8, -5); g.quadraticCurveTo(5, -8.5, 0, -9.5); g.closePath(); g.fill(); g.stroke(); poly(g, [[0, -14], [-3.4, -12], [0, -10]], '#9aa4ab'); }
        else if (tool) {
          seg(g, [0, 4], [0, -11], '#7b5128', 1.8);
          if (tool === 1) poly(g, [[0, -11.5], [5.5, -13.5], [5.5, -5.5], [0, -8]], '#c9d0d4', '#5e676d', .6);
          if (tool === 2) { g.strokeStyle = '#9aa4ab'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-6, -8); g.quadraticCurveTo(0, -13.5, 6, -8); g.stroke(); }
          if (tool === 3) seg(g, [0, -11], [5, -9.5], '#9aa4ab', 2.6);
          if (tool === 4) { g.fillStyle = '#7e868c'; g.fillRect(-3.6, -13.5, 7.6, 4.4); }
        }
        g.restore();
        if (kind === 3) arm(g, 2, -20, a + .35, 6.4, armCol);
        if (kind === 2) { const x = act ? -4 : -5; g.save(); g.translate(x, -15.5); if (back) g.scale(.8, 1); g.fillStyle = civ ? bands(g,-5,5,T.main,T.light,T.dark) : bands(g,-5,5,'#bfaf92','#fff6db','#a2937b'); g.beginPath(); g.moveTo(-4.6, -6); g.lineTo(4.6, -6); g.lineTo(4.4, 1); g.quadraticCurveTo(3, 6, 0, 8); g.quadraticCurveTo(-3, 6, -4.4, 1); g.closePath(); g.fill(); g.strokeStyle = civ ? T.trim : '#7c121d'; g.lineWidth = 1.1; g.stroke(); if (civ) fleur(g, 0, .2, .36, T.trim); else { seg(g, [0, -5], [0, 6], T.main, 2); seg(g, [-4, -1.5], [4, -1.5], T.main, 2); } g.restore(); }
      }
      g.restore();
    });
  }

  // ---- animals: facing right ----
  function animal(g, goat, moving, f) {
    const t = f / 8 * Math.PI * 2, graze = !moving && f > 3;
    const y = moving ? -Math.abs(Math.sin(t)) * (goat ? .7 : 2.1) : 0;
    const coat = goat ? '#d8c6a5' : '#ac6436', dark = goat ? '#826c51' : '#6d391f';
    const light = goat ? '#fff2db' : '#e6a05d';
    shade(g, 4, 0, 17, 4.8, '#1e170b80');
    g.save();
    if (goat) g.scale(.77,.79);
    for (const side of [1,-1]) for (const end of [-1,1]) {
      const phase = t + (side === 1 ? Math.PI : 0) + end * 1.25;
      const stride = moving ? Math.sin(phase) * (goat ? 2.6 : 4.8) : side * 1.5;
      const lift = moving ? Math.max(0, Math.cos(phase)) * 2.8 : 0;
      const x = end * 6.4 + side * 1.1, foot = x + stride, ground = -1.3 - lift - side * .5;
      const joint = [x + end * 1.2 + stride * .5, -6.2 + y + lift * .3];
      const color = side === 1 ? dark : coat;
      seg(g, [x, -12 + y], joint, dark, 2.9);
      seg(g, [x, -12 + y], joint, color, 2.1);
      seg(g, joint, [foot,ground], dark, 1.65);
      seg(g, [foot,ground], [foot+.9,ground+.3], '#302419', 1.65);
    }
    g.translate(0,y);
    const fur = g.createLinearGradient(0,-19,0,-8);
    for (const [p,c] of [[0,light],[.34,coat],[.69,dark],[.9,'#dfc69e'],[1,dark]]) fur.addColorStop(p,c);
    poly(g, [[-10,-15],[-8,-18],[-5,-18.5],[3,-17.6],[8,-18.4],[10,-15],
      [8,-11],[5,-9.5],[-2,-10],[-6,-9.5],[-9,-11]],fur,dark,.6);
    blob(g,-6.8,-13.7,3.5,4.5,fur);
    seg(g, [-9,-15],[-11,goat ? -18 : -13], '#eee1c7', 2.3);
    const neck = graze ? [13,-5] : [11.5,-23];
    seg(g,[7,-14],neck,dark,5);
    seg(g,[6.7,-15.1],neck,coat,4);
    seg(g,[7,-16.9],[neck[0]-.8,neck[1]], light,1);
    g.translate(...neck);
    if (graze) g.rotate(.76);
    poly(g,[[-2,-1],[-.2,-3.2],[3,-2.8],[6.4,.7],[5,2.3],[1,1.8]],coat,dark,.6);
    seg(g,[1,1.4],[4.6,1.9],'#e6d4b3',1.1);
    blob(g,5.7,1.2,1,.85,'#342319');
    blob(g,2.2,-1,.65,.75,'#211712');
    if (goat) {
      poly(g,[[2,1],[4,2],[2.4,5]],'#ede2c9');
      for (const k of [0,2]) {
        g.strokeStyle = '#6d5636'; g.lineWidth = 1.4; g.beginPath();
        g.moveTo(k,-2); g.quadraticCurveTo(k-1,-8,k-6,-6); g.stroke();
      }
    } else {
      for (const k of [-1.5,1]) {
        const a = [k,-2], b = [k-3,-9];
        seg(g,a,b,'#d5b889',1.1);
        seg(g,mix(a,b,.55),[k+2,-8],'#e2ca9e',.85);
        seg(g,mix(a,b,.75),[k-5,-8],'#d5b889',.85);
      }
    }
    poly(g,[[0,-2],[-4,-4.5],[-2.8,-1.6],[0,-.6]],light,dark,.6);
    g.restore();
    if (goat) seg(g,[2,-14],[3,-8],'#6a371e',1.6);
  }
  const deer = (anim, f) => sprite(`deer${anim}.${f}`, 56, 50, 28, 38, g => {
    if (anim !== 3) return animal(g, false, anim === 1, f);
    shade(g, 0, 0, 15, 5, '#511d1480');
    blob(g, 0, -4, 10, 5, '#94522e');
    blob(g, 1, -2.4, 7, 2.6, '#d5b187');
    seg(g, [8,-5], [14,-3], '#a8703c', 3.4);
    blob(g, 15,-3,3,2.2,'#a8703c');
    for (const x of [-7,-3,4]) seg(g, [x,-2], [x+5,2], '#7d4f28', 1.6);
  });
  const goat = f => sprite('goat' + f, 44, 40, 22, 29, g => animal(g, true, true, f));
  const millstone = sprite.bind(null, 'stone', 50, 50, 25, 36, g => {
    const r = rnd(82);
    shade(g, 3, 1, 21, 10, '#1d130da8');
    for (const [w,y] of [[15,-4],[9,-10]]) {
      const stone = bands(g,-w,w,'#5f5043','#b4a188','#827260','#504539');
      blob(g,0,y+5,w,w*.47,stone);
      g.fillStyle = stone;
      g.fillRect(-w,y,2*w,5);
      blob(g,0,y,w,w*.47,'#caba9d');
      blob(g,0,y,w-1,w*.47-.7,w === 15 ? '#a68a53' : '#a0917d');
      for (let i = 0; i < 90; i++) {
        const a = r()*6.28, radius = r()*w;
        blob(g,Math.cos(a)*radius,y+Math.sin(a)*radius*.47,.6,.45,i%2 ? '#3f342a66' : '#ffe6b885');
      }
    }
    limb(g, [0,-10], [0,-24], 3, '#58321a', '#b9874d');
    seg(g, [-1.7,-21],[1.7,-21],'#33291e',1.8);
  });
  const stump = () => sprite('stump', 24, 18, 12, 12, g => { blob(g, 1, 1, 7, 3.4, 'rgba(20,28,8,.3)'); seg(g, [0, 0], [0, -4], '#523719', 7); blob(g, 0, -5, 3.8, 2.4, '#d8b27a'); blob(g, 0, -5, 1.7, 1, '#a87b45'); });

  // ---- ground ----
  function ground(terrain, N, seed) {
    const q = 10, m = N * q, src = document.createElement('canvas'); src.width = src.height = m;
    const sg = src.getContext('2d'), img = sg.createImageData(m, m), d = img.data;
    const G = 97, lat = new Float32Array(G * G), r = rnd(seed); for (let i = 0; i < lat.length; i++) lat[i] = r();
    const ns = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, L = (a, b) => lat[((b % G + G) % G) * G + ((a % G + G) % G)]; return (L(ix, iy) * (1 - fx) + L(ix + 1, iy) * fx) * (1 - fy) + (L(ix, iy + 1) * (1 - fx) + L(ix + 1, iy + 1) * fx) * fy; };
    const C = [[143, 155, 83], [199, 166, 92], [68, 113, 69], [160, 128, 82], [51, 105, 116], [177, 159, 104]];
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
      let R = 0, Gc = 0, B = 0, opacity = 0;
      for (let k = 0; k < 3; k++) { // jittered lookups feather one ground into the next
        const jx = (ns(x * .21 + k * 31, y * .21) - .5) * 1.05, jy = (ns(x * .21, y * .21 + k * 17) - .5) * 1.05;
        const tx = Math.min(N - 1, Math.max(0, x / q + jx | 0)), ty = Math.min(N - 1, Math.max(0, y / q + jy | 0)), type = terrain[ty * N + tx], c = C[type];
        opacity += type < 3 ? .38 : type === 3 ? .88 : 1;
        R += c[0]; Gc += c[1]; B += c[2];
      }
      const l = .65 + ns(x * .034, y * .034) * .43 + ns(x * .23, y * .23) * .22 + r() * .12, i = (y * m + x) * 4;
      d[i] = R / 3 * l; d[i + 1] = Gc / 3 * l; d[i + 2] = B / 3 * l; d[i + 3] = 85 * opacity;
    }
    sg.putImageData(img, 0, 0);
    const c = document.createElement('canvas'); c.width = N * 64; c.height = N * 32;
    const g = c.getContext('2d');
    // The meadow repeats in world space. The seeded map above tints it and
    // covers the texture completely at rivers and banks.
    g.save();
    g.translate(N * 32, 0);
    poly(g, [P(0, 0), P(N, 0), P(N, N), P(0, N)], null);
    g.clip();
    g.scale(1, .62);
    g.fillStyle = g.createPattern(images.grass, 'repeat');
    g.fillRect(-N * 32, 0, N * 64, N * 32 / .62);
    g.restore();
    g.setTransform(32 / q, 16 / q, -32 / q, 16 / q, N * 32, 0); g.drawImage(src, 0, 0); g.setTransform(1, 0, 0, 1, N * 32, 0);
    g.lineCap = 'round';
    for (let i = 0; i < N * N * 3; i++) {
      const x = r() * N, y = r() * N, t = terrain[(y | 0) * N + (x | 0)], sx = (x - y) * 32, sy = (x + y) * 16, k = r();
      if (t === 4) { if (k < .5) { g.strokeStyle = k < .25 ? 'rgba(190,222,222,.35)' : 'rgba(24,66,86,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx - 9, sy); g.quadraticCurveTo(sx, sy - 3, sx + 9, sy); g.stroke(); } continue; }
      if (t === 5) { if (k < .3) for (let j = -2; j < 3; j++) seg(g, [sx + j * 2, sy], [sx + j * 3, sy - 8 - r() * 5], '#7d8c3c', 1.2); else if (k < .5) blob(g, sx, sy, 2.6, 1.7, '#948b78'); continue; }
      if (t === 3) { blob(g, sx, sy, 1 + r() * 2, .7 + r(), k < .5 ? 'rgba(90,68,36,.45)' : 'rgba(226,203,156,.5)'); continue; }
      if (k < .025) { for (let j = 0; j < 4; j++) blob(g, sx + r() * 12 - 6, sy + r() * 6 - 3, .85, .7, ['#f2e9c9', '#e6c445', '#d56a6a', '#f2e9c9'][(i + (j >> 1)) % 4]); continue; }
      if (k < .038) { blob(g, sx, sy, 4, 2.6, '#8b8473'); blob(g, sx - 1, sy - .8, 2.6, 1.4, '#b2aa97'); continue; }
      if (k > .42) continue;
      const col = k < .23 ? '#33401f77' : '#d4c16b73';
      for (let j = 0; j < 7; j++) {
        const a = sx + r() * 10, b = sy + r() * 4;
        seg(g, [a, b], [a + r() * 4 - 1.5, b - 1 - r() * 4], col, .75);
      }
    }
    return c;
  }
  return { ready, SS, TEAM, put, person, building, house, houseTop, lot, farm, site, scaffold, rubble, tree, treeHeight, gold, bush, deer, goat, millstone, stump, ground, shield, fleur, blob, seg, poly, P, HEIGHT, sprite };
})();
