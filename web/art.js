// Every sprite is drawn here in code and cached: no image files.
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
  function shadow(g, x0, y0, x1, y1, h) {
    poly(g, [P(x0, y1), P(x1, y1), P(x1, y0), P(x1 + h, y0 - h * .35), P(x1 + h, y1 - h * .35), P(x0 + h, y1 + .02)], 'rgba(20,24,8,.28)');
  }
  // Wall faces as (u, v) -> point, u along the wall, v from ground (0) to eaves (1).
  const faceL = (x0, x1, y, z0, z1) => (u, v) => P(x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * v);
  const faceR = (x, y0, y1, z0, z1) => (u, v) => P(x, y1 + (y0 - y1) * u, z0 + (z1 - z0) * v);
  const quad = (g, f, u0, v0, u1, v1, fill, stroke, lw) => poly(g, [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)], fill, stroke, lw);

  function wall(g, f, civ, shade, len, plain) {
    if (civ === 0) { // whitewashed wattle with dark timbers
      quad(g, f, 0, 0, 1, 1, shade ? '#c9b48f' : '#ecdcb8');
      quad(g, f, 0, 0, 1, .16, shade ? '#7d705d' : '#9a8d76');
      if (plain) return;
      const t = shade ? '#3a2413' : '#52341c', n = Math.max(2, Math.round(len * 2));
      for (let i = 0; i <= n; i++) seg(g, f(i / n, .14), f(i / n, 1), t, 1.7);
      seg(g, f(0, .98), f(1, .98), t, 2); seg(g, f(0, .55), f(1, .55), t, 1.4);
      seg(g, f(0, .14), f(1 / n, .55), t, 1.2); seg(g, f(1, .14), f(1 - 1 / n, .55), t, 1.2);
    } else { // coursed limestone
      quad(g, f, 0, 0, 1, 1, shade ? '#a59b88' : '#ddd3bd');
      const m = shade ? 'rgba(70,60,45,.38)' : 'rgba(120,105,80,.38)', rows = 6;
      for (let r = 1; r < rows; r++) seg(g, f(0, r / rows), f(1, r / rows), m, .6);
      const n = Math.max(3, Math.round(len * 4));
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const u = (i + (r % 2) * .5) / n; if (u > 0) seg(g, f(u, r / rows), f(u, (r + 1) / rows), m, .6); }
      quad(g, f, 0, 0, 1, .1, shade ? '#857b69' : '#b5aa93');
    }
  }
  const ROOF = [
    { l: '#c99a4e', r: '#96682c', back: '#77501f', line: 'rgba(84,50,12,.4)', cap: '#dfb768' },
    { l: '#6577a8', r: '#3f4d7c', back: '#313c62', line: 'rgba(20,26,56,.45)', cap: '#8c9bc6' },
  ];
  function plane(g, a, b, c, d, fill, line, rows) { // a-b eave, d-c ridge
    poly(g, [a, b, c, d], fill, fill, .6);
    for (let i = 1; i < rows; i++) seg(g, mix(a, d, i / rows), mix(b, c, i / rows), line, .7);
    const n = Math.max(4, Math.hypot(b[0] - a[0], b[1] - a[1]) / 5 | 0);
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const u = (i + (r % 2) * .5 + .25) / n, p = mix(a, b, u), q = mix(d, c, u);
      seg(g, mix(p, q, r / rows), mix(p, q, (r + .75) / rows), line, .5);
    }
  }
  function gable(g, civ, x0, y0, x1, y1, zw, zr, alongX, shadeWall) {
    const R = ROOF[civ], o = .12, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2, drop = 3;
    if (alongX) {
      plane(g, P(x0 - o, y0 - o, zw - drop), P(x1 + o, y0 - o, zw - drop), P(x1 + o, ym, zr), P(x0 - o, ym, zr), R.back, R.line, 3);
      poly(g, [P(x1, y0, zw), P(x1, y1, zw), P(x1, ym, zr - 2)], civ ? '#a59b88' : '#c9b48f');
      if (!civ) { seg(g, P(x1, ym, zw), P(x1, ym, zr - 2), '#3a2413', 1.4); seg(g, P(x1, y0, zw), P(x1, y1, zw), '#3a2413', 1.6); }
      plane(g, P(x0 - o, y1 + o, zw - drop), P(x1 + o, y1 + o, zw - drop), P(x1 + o, ym, zr), P(x0 - o, ym, zr), R.l, R.line, 6);
      seg(g, P(x1 + o, y1 + o, zw - drop), P(x1 + o, ym, zr), R.cap, 1.8); seg(g, P(x1 + o, y0 - o, zw - drop), P(x1 + o, ym, zr), R.r, 1.8);
      seg(g, P(x0 - o, ym, zr), P(x1 + o, ym, zr), R.cap, 2.4);
    } else {
      plane(g, P(x0 - o, y0 - o, zw - drop), P(x0 - o, y1 + o, zw - drop), P(xm, y1 + o, zr), P(xm, y0 - o, zr), R.back, R.line, 3);
      poly(g, [P(x0, y1, zw), P(x1, y1, zw), P(xm, y1, zr - 2)], civ ? '#ddd3bd' : '#ecdcb8');
      if (!civ) { seg(g, P(xm, y1, zw), P(xm, y1, zr - 2), '#52341c', 1.4); seg(g, P(x0, y1, zw), P(x1, y1, zw), '#52341c', 1.6); }
      plane(g, P(x1 + o, y1 + o, zw - drop), P(x1 + o, y0 - o, zw - drop), P(xm, y0 - o, zr), P(xm, y1 + o, zr), R.r, R.line, 6);
      seg(g, P(x0 - o, y1 + o, zw - drop), P(xm, y1 + o, zr), R.cap, 1.8); seg(g, P(x1 + o, y1 + o, zw - drop), P(xm, y1 + o, zr), R.cap, 1.8);
      seg(g, P(xm, y0 - o, zr), P(xm, y1 + o, zr), R.cap, 2.4);
    }
  }
  function spire(g, civ, x0, y0, x1, y1, zw, zr) {
    const R = ROOF[civ], o = .1, t = P((x0 + x1) / 2, (y0 + y1) / 2, zr);
    const a = P(x0 - o, y1 + o, zw - 2), b = P(x1 + o, y1 + o, zw - 2), c = P(x1 + o, y0 - o, zw - 2), d = P(x0 - o, y0 - o, zw - 2);
    poly(g, [d, c, t], R.back); poly(g, [d, a, t], R.back);
    plane(g, a, b, t, t, R.l, R.line, 6); plane(g, b, c, t, t, R.r, R.line, 6);
    seg(g, b, t, R.cap, 1.4);
  }
  function hall(g, civ, x0, y0, x1, y1, zw, zr, alongX, z0 = 0) {
    wall(g, faceL(x0, x1, y1, z0, zw), civ, false, x1 - x0); wall(g, faceR(x1, y0, y1, z0, zw), civ, true, y1 - y0);
    if (zr) gable(g, civ, x0, y0, x1, y1, zw, zr, alongX);
  }
  function door(g, f, u, w, h, civ) {
    quad(g, f, u - w, 0, u + w, h, civ ? '#6a5436' : '#3f2712', civ ? '#8d8370' : '#2a1808', 1.2);
    const a = f(u - w, h), b = f(u + w, h), m = f(u, h * 1.28);
    g.fillStyle = civ ? '#6a5436' : '#3f2712'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], b[0], b[1]); g.fill();
    seg(g, f(u, 0), f(u, h * 1.08), 'rgba(0,0,0,.35)', .8);
  }
  const windowAt = (g, f, u, v, w = .05, h = .2) => { quad(g, f, u - w, v, u + w, v + h, '#2b2118', '#6d5636', 1); seg(g, f(u, v), f(u, v + h), '#6d5636', .7); };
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
  function banner(g, x, y, civ, h = 26) {
    const T = TEAM[civ];
    seg(g, [x, y], [x, y - h], '#4a3119', 1.8); blob(g, x, y - h, 1.6, 1.6, '#e2bd57');
    g.fillStyle = civ ? T.main : '#f8f2e4'; g.beginPath(); g.moveTo(x + 1, y - h + 2); g.quadraticCurveTo(x + 8, y - h - 1, x + 16, y - h + 3); g.lineTo(x + 13, y - h + 7); g.lineTo(x + 16, y - h + 12); g.quadraticCurveTo(x + 8, y - h + 8, x + 1, y - h + 11); g.fill();
    if (civ) fleur(g, x + 7, y - h + 5.8, .32, T.trim); else { seg(g, [x + 1.5, y - h + 6.3], [x + 13.4, y - h + 6.6], T.main, 2); seg(g, [x + 6.5, y - h + 1.6], [x + 6.5, y - h + 9.4], T.main, 2); }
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
    for (let i = 0; i < n * n * 9; i++) { const p = P((r() - .5) * 2 * h, (r() - .5) * 2 * h); blob(g, p[0], p[1], 1 + r() * 2, .6 + r(), r() < .5 ? 'rgba(80,60,25,.22)' : 'rgba(230,205,150,.25)'); }
  }
  function posts(g, x0, y0, x1, y1, z) { for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) seg(g, P(x, y), P(x, y, z), '#4d3018', 3); }

  const HEIGHT = { 10: 90, 11: 50, 12: 40, 13: 42, 14: 42, 15: 4, 16: 62, 17: 58 };
  const PAINT = {
    10(g, c) { // town centre: a long timber hall for the British, a tall slate-roofed manor for the French
      yard(g, 4, '#b39a6b'); const T = TEAM[c];
      const awning = (x, y, w) => {
        posts(g, x, y, x + w, y + w, 17);
        blob(g, ...P(x + .3, y + .3, 3), 6, 4, '#8a5b2b'); blob(g, ...P(x + .2, y + .45, 6), 2.6, 2.2, '#c5492d'); blob(g, ...P(x + .45, y + .25, 6), 2.6, 2.2, '#d8a63a');
        for (let i = 0; i < 4; i++) { const a = x + w * i / 4, b = x + w * (i + 1) / 4; poly(g, [P(a, y + w + .1, 14), P(b, y + w + .1, 14), P(b, y + .1, 25), P(a, y + .1, 25)], i % 2 ? T.trim : T.main); }
        poly(g, [P(x + w, y + w + .1, 14), P(x + w, y + .1, 25), P(x + w, y - .1, 16)], T.dark);
      };
      if (!c) {
        shadow(g, -1.8, -1.6, 1.4, .6, .8);
        hall(g, 0, .3, -1.7, 1.5, -.3, 32, 60, true);
        hall(g, 0, -1.8, -1.25, .95, .7, 36, 84, true);
        const fl = faceL(-1.8, .95, .7, 0, 36), fr = faceR(.95, -1.25, .7, 0, 36);
        door(g, fl, .5, .08, .66, 0); for (const u of [.14, .3, .7, .86]) windowAt(g, fl, u, .6, .03, .24);
        windowAt(g, fr, .25, .6, .05, .22); windowAt(g, fr, .75, .6, .05, .22);
        const s = fr(.5, .7); shield(g, s[0], s[1], .66, 0); const t = P(-1.8, -.27, 84); banner(g, t[0], t[1] + 2, 0, 24);
        awning(-1.55, 1.1, .62); awning(1.2, .45, .6);
      } else {
        shadow(g, -1.4, -1.4, .9, .9, 1);
        hall(g, 1, -1.45, -1.45, .85, .85, 50, 0);
        const fl = faceL(-1.45, .85, .85, 0, 50), fr = faceR(.85, -1.45, .85, 0, 50);
        for (const f of [fl, fr]) { quad(g, f, 0, .5, 1, .55, '#f0e8d4'); for (const u of [.18, .5, .82]) windowAt(g, f, u, .64, .05, .22); }
        door(g, fl, .5, .1, .4, 1); for (const u of [.18, .82]) windowAt(g, fl, u, .2, .05, .2);
        const s = fr(.5, .3); shield(g, s[0], s[1], .72, 1);
        spire(g, 1, -1.45, -1.45, .85, .85, 50, 112);
        for (const [x, y, z] of [[-.3, .55, 64], [.55, -.3, 64]]) { const p = P(x, y, z); poly(g, [[p[0] - 6, p[1] + 6], [p[0] + 6, p[1] + 6], [p[0] + 6, p[1] - 5], [p[0], p[1] - 13], [p[0] - 6, p[1] - 5]], '#e6ddc8', '#7a705d', .8); blob(g, p[0], p[1] + 1, 2.4, 4, '#2b2118'); }
        const t = P(-.3, -.3, 112); banner(g, t[0], t[1] + 2, 1, 22);
        awning(-1.4, 1.2, .56); awning(1.25, -.2, .56); awning(1.2, .85, .56);
      }
      const b = P(1.65, 1.65); banner(g, b[0], b[1], c, 36);
    },
    11(g, c) {
      yard(g, 2, '#93894f'); shadow(g, -.7, -.7, .6, .6, .45);
      hall(g, c, -.72, -.62, .7, .62, 21, 47, true);
      const f = faceL(-.72, .7, .62, 0, 21); door(g, f, .34, .09, .68, c); windowAt(g, f, .74, .48, .07, .28);
      windowAt(g, faceR(.7, -.62, .62, 0, 21), .5, .5, .1, .28);
      const ch = P(-.35, -.2, 0); poly(g, [[ch[0] - 3, -30], [ch[0] + 4, -28], [ch[0] + 4, -48], [ch[0] - 3, -50]], '#8c8172', '#5d5446');
      blob(g, ...P(.82, .3, 2), 4, 3, '#5d7a33'); blob(g, ...P(.85, .05, 2), 3, 2.4, '#6d8c3b');
    },
    12(g, c) { // the goat mill: the goat itself is drawn live, walking its circle
      yard(g, 2, '#a08a55'); const o = P(.22, .22);
      g.strokeStyle = 'rgba(92,68,32,.55)'; g.lineWidth = 7; g.beginPath(); g.ellipse(o[0], o[1], 28, 14, 0, 0, 7); g.stroke();
      shadow(g, -.92, -.92, -.3, -.3, .3); hall(g, c, -.95, -.95, -.25, -.25, 20, 40, true);
      door(g, faceL(-.95, -.25, -.25, 0, 20), .5, .17, .7, c);
      for (const [x, y] of [[-.85, .45], [-.92, .78], [-.7, .72]]) { const p = P(x, y, 4); blob(g, p[0], p[1], 4.4, 5, '#c9ab6c'); blob(g, p[0] - 1, p[1] - 4, 1.8, 1.3, '#8f7440'); }
    },
    13(g, c) {
      yard(g, 2, '#93784a'); shadow(g, -.8, -.8, .3, .1, .4);
      wall(g, faceL(-.8, .3, -.75, 0, 24), c, false, 1); posts(g, -.8, -.75, .3, .1, 22); gable(g, c, -.85, -.8, .35, .15, 22, 40, true);
      logs(g, -.7, .35, 4); 
      const s = P(.62, -.1); blob(g, s[0], s[1], 7, 4.5, '#6b4526'); blob(g, s[0], s[1] - 3, 7, 4.3, '#d8b27a'); seg(g, [s[0] + 1, s[1] - 4], [s[0] + 9, s[1] - 17], '#6d4a28', 2); poly(g, [[s[0] - 3, s[1] - 8], [s[0] + 3, s[1] - 9], [s[0] + 1, s[1] - 3]], '#c9d0d4', '#5e676d');
    },
    14(g, c) {
      yard(g, 2, '#8c7d62'); shadow(g, -.8, -.8, .3, .1, .4);
      wall(g, faceL(-.8, .3, -.75, 0, 24), c, false, 1); posts(g, -.8, -.75, .3, .1, 22); gable(g, c, -.85, -.8, .35, .15, 22, 40, false);
      const r = rnd(5); for (let i = 0; i < 20; i++) { const p = P(-.55 + r() * .8, .4 + r() * .4, r() * 7); blob(g, p[0], p[1], 3.4, 2.7, ['#e2b32f', '#b98418', '#f6d765', '#7e7668'][i % 4]); }
      const w = P(.7, .1); poly(g, [[w[0] - 10, w[1] - 13], [w[0] + 9, w[1] - 11], [w[0] + 6, w[1] - 2], [w[0] - 8, w[1] - 3]], '#6b4526', '#3a2413'); blob(g, w[0], w[1] - 12, 8, 3, '#e2b32f'); for (const x of [-5, 5]) { blob(g, w[0] + x, w[1] - 1, 3.4, 3.4, '#2f1d0f'); blob(g, w[0] + x, w[1] - 1, 1.3, 1.3, '#a88655'); }
    },
    16(g, c) {
      const S = 0; // training buildings share one look
      yard(g, 3, '#a78a58'); shadow(g, -1.35, -1.35, .2, .5, .6); const T = TEAM[c];
      hall(g, S, .1, -1.35, 1.3, -.35, 28, 52, true); windowAt(g, faceR(1.3, -1.35, -.35, 0, 28), .5, .5, .1, .24); windowAt(g, faceL(.1, 1.3, -.35, 0, 28), .7, .5, .07, .24);
      hall(g, S, -1.35, -1.35, .1, .75, 34, 66, false);
      const f = faceL(-1.35, .1, .75, 0, 34); door(g, f, .5, .13, .56, S); const s = f(.5, 1.12); shield(g, s[0], s[1], .55, c);
      const r = faceR(.1, -1.35, .75, 0, 34); for (const u of [.18, .42]) { const p = r(u, .55); blob(g, p[0], p[1], 4.4, 5.4, T.dark); blob(g, p[0], p[1], 3.2, 4.2, T.main); blob(g, p[0], p[1], 1.1, 1.3, '#e8d9a8'); }
      const d = P(.85, .55); seg(g, d, [d[0], d[1] - 24], '#5b3a1e', 3); seg(g, [d[0] - 9, d[1] - 17], [d[0] + 9, d[1] - 17], '#5b3a1e', 2.4); blob(g, d[0], d[1] - 14, 5, 7, '#cfa75b'); blob(g, d[0], d[1] - 25, 3.6, 3.8, '#dcb96f');
      const w = P(1.2, 1.1); for (let i = -1; i < 2; i++) { seg(g, [w[0] + i * 5 - 1, w[1]], [w[0] + i * 3, w[1] - 20], '#8b8f94', 1.6); blob(g, w[0] + i * 5 - 1, w[1], 1.4, 1.4, '#5b3a1e'); } seg(g, [w[0] - 9, w[1] - 9], [w[0] + 9, w[1] - 9], '#5b3a1e', 2);
      const b = P(-1.1, 1.25); banner(g, b[0], b[1], c, 34);
    },
    17(g, c) {
      const S = 0;
      yard(g, 3, '#9b9554'); shadow(g, -1.35, -1.35, 1.1, -.35, .5);
      hall(g, S, -1.35, -1.35, 1.2, -.4, 27, 54, true);
      const f = faceL(-1.35, 1.2, -.4, 0, 27); door(g, f, .22, .06, .66, S); for (const u of [.45, .62, .8]) windowAt(g, f, u, .46, .035, .28);
      const s = faceR(1.2, -1.35, -.4, 0, 27)(.5, .75); shield(g, s[0], s[1], .5, c);
      for (const [x, y] of [[-.95, .75], [-.15, .95], [.65, 1.1]]) {
        const p = P(x, y); seg(g, [p[0] - 6, p[1]], [p[0], p[1] - 14], '#5b3a1e', 2); seg(g, [p[0] + 6, p[1] + 1], [p[0], p[1] - 14], '#5b3a1e', 2);
        blob(g, p[0], p[1] - 15, 8, 9.4, '#c49a50'); [['#f4ecd8', 6.6, 8], [TEAM[c].main, 5, 6], ['#f4ecd8', 3.3, 4], [TEAM[c].main, 1.7, 2]].forEach(([k, a, b]) => blob(g, p[0], p[1] - 15, a, b, k));
        seg(g, [p[0] + 1, p[1] - 14], [p[0] + 10, p[1] - 19], '#3a2413', 1.1); poly(g, [[p[0] + 10, p[1] - 21], [p[0] + 13, p[1] - 20], [p[0] + 9, p[1] - 17]], '#f4ecd8');
      }
      const b = P(1.25, .3); banner(g, b[0], b[1], c, 34);
    },
  };
  function building(kind, civ) {
    const n = { 10: 4, 11: 2, 12: 2, 13: 2, 14: 2, 16: 3, 17: 3 }[kind], w = n * 64 + 40, up = 90 + n * 16 + 30;
    return sprite(`b${kind}.${civ}`, w, up + n * 16 + 24, w / 2, up, g => PAINT[kind](g, civ));
  }
  function farm(stage) { // 0 bare .. 4 ripe
    return sprite('farm' + stage, 220, 130, 110, 65, g => {
      const r = rnd(77 + stage); poly(g, [P(-1.45, -1.45), P(1.45, -1.45), P(1.45, 1.45), P(-1.45, 1.45)], '#6d4a28', '#54381d', 2);
      for (let i = 0; i < 11; i++) {
        const y = -1.3 + i * .26; seg(g, P(-1.4, y), P(1.4, y), i % 2 ? '#7f5a34' : '#5c3d20', 3);
        if (stage) for (let x = -1.35; x < 1.4; x += .085) {
          const p = P(x + r() * .04, y + r() * .06), h = 2 + stage * 2.2 + r() * 2;
          seg(g, p, [p[0] + (r() - .5) * 2, p[1] - h], ['', '#6f9a3a', '#86a83c', '#b3a83e', '#d9b345'][stage], 1.1); if (stage > 2) blob(g, p[0], p[1] - h, 1, 1.8, stage > 3 ? '#efcf68' : '#cdbb4e');
        }
      }
      for (let t = -1.45; t <= 1.46; t += .725) for (const q of [P(t, 1.45), P(1.45, t)]) seg(g, q, [q[0], q[1] - 6], '#4d3018', 2);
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
      const e = n / 2 - .1, W = '#9b7444'; for (const f of [t => P(-e + 2 * e * t, e), t => P(e, e - 2 * e * t)]) {
        for (let i = 0; i <= n; i++) { const p = f(i / n); seg(g, p, [p[0], p[1] - h], W, 2.2); }
        for (let z = 14; z <= h; z += 16) { const a = f(0), b = f(1); seg(g, [a[0], a[1] - z], [b[0], b[1] - z], '#7b5831', 2.4); }
      }
    });
  }
  const rubble = n => sprite('rub' + n, n * 64 + 20, n * 32 + 40, n * 32 + 10, n * 16 + 24, g => {
    yard(g, n, '#6f6048'); const r = rnd(n * 9); for (let i = 0; i < n * n * 12; i++) { const p = P((r() - .5) * (n - .4), (r() - .5) * (n - .4), r() * 6); if (i % 4) blob(g, p[0], p[1], 2 + r() * 4, 1.5 + r() * 3, ['#8d8370', '#5d5446', '#3f342a', '#a59b88'][i % 4]); else seg(g, p, [p[0] + r() * 16 - 8, p[1] - r() * 9], '#2f2015', 3); }
  });

  // ---- nature ----
  function tree(v) {
    return sprite('tree' + v, 70, 92, 35, 80, g => {
      const r = rnd(v * 97 + 3); blob(g, 9, 0, 19, 7, 'rgba(20,28,8,.3)');
      if (v % 3 === 2) { // pine
        seg(g, [0, 1], [0, -16], '#4b321c', 5); const h = 60 + r() * 9;
        for (let i = 0; i < 5; i++) { const y = -10 - i * h * .165, w = 17 - i * 3.1, t = y - h * .3; poly(g, [[-w, y], [0, y + 4], [w, y], [0, t]], '#23492c'); poly(g, [[-w, y], [0, y + 4], [-1, t]], '#39693a'); seg(g, [-w * .7, y - 1], [-2, t + 7], 'rgba(170,205,120,.35)', 1.2); }
        return;
      }
      seg(g, [0, 1], [0, -26], '#523719', 6); seg(g, [-1, 0], [-1, -24], '#7b5831', 2); seg(g, [0, -20], [9, -32], '#523719', 3); seg(g, [0, -18], [-9, -30], '#523719', 3);
      const tone = v % 3 ? ['#2f5a24', '#44762c', '#5f943a', '#87b551'] : ['#39591f', '#557a28', '#749a38', '#a0bf58'];
      const L = []; for (let i = 0; i < 15; i++) { const a = r() * 6.3, d = Math.sqrt(r()); L.push([Math.cos(a) * d * 17, -45 + Math.sin(a) * d * 15, 8 + r() * 4]); }
      for (const [x, y, s] of L) blob(g, x + 1.5, y + 3, s + 1, s, tone[0]); for (const [x, y, s] of L) blob(g, x, y, s * .92, s * .85, tone[1]);
      for (const [x, y, s] of L) blob(g, x - 2.5, y - 3, s * .6, s * .5, tone[2]); for (const [x, y, s] of L) if (y < -44) blob(g, x - 4, y - 5, s * .26, s * .2, tone[3]);
    });
  }
  const gold = v => sprite('gold' + v, 60, 48, 30, 32, g => {
    const r = rnd(v * 13 + 1); blob(g, 5, 2, 22, 8, 'rgba(20,24,8,.3)');
    for (const [x, y, s] of [[-9, 0, 11], [9, 1, 12], [0, -7, 13], [-2, 5, 9]]) { poly(g, [[x - s, y + 3], [x - s * .7, y - s * .7], [x, y - s], [x + s * .8, y - s * .5], [x + s, y + 4], [x, y + 7]], '#6f675b'); poly(g, [[x - s, y + 3], [x - s * .7, y - s * .7], [x, y - s], [x - s * .1, y + 1]], '#a29a8b'); }
    for (let i = 0; i < 20; i++) { const x = (r() - .5) * 34, y = r() * 20 - 15; poly(g, [[x - 3, y], [x, y - 3], [x + 3, y - .5], [x, y + 2.4]], '#dca820'); poly(g, [[x - 3, y], [x, y - 3], [x + .4, y]], '#ffe88a'); }
  });
  const bush = v => sprite('bush' + v, 50, 40, 25, 28, g => {
    const r = rnd(v * 7 + 2); blob(g, 3, 2, 18, 6, 'rgba(20,24,8,.3)');
    for (let i = 0; i < 12; i++) blob(g, (r() - .5) * 26, -r() * 14, 7, 6, ['#2f5a24', '#3f6d2a', '#528236'][i % 3]);
    for (let i = 0; i < 20; i++) { const x = (r() - .5) * 28, y = -r() * 17; blob(g, x, y, 1.9, 1.9, '#a3173a'); blob(g, x - .6, y - .7, .6, .6, '#ffb3c0'); }
  });

  // ---- people: facing right, frames 0..7 ----
  function arm(g, x, y, a, len, col, w = 3) { const e = [x + Math.cos(a) * len, y + Math.sin(a) * len]; seg(g, [x, y], e, col, w); blob(g, e[0], e[1], 1.6, 1.6, '#e3b48c'); return e; }
  function person(kind, civ, anim, f, tool, load, back) {
    return sprite(`u${kind}.${civ}.${anim}.${f}.${tool}.${load}.${back ? 1 : 0}`, 64, 60, 30, 48, g => {
      const T = TEAM[civ], t = f / 8 * Math.PI * 2, walk = anim === 1, act = anim === 2;
      const sw = walk ? Math.sin(t) * 5 : 0, bob = walk ? -Math.abs(Math.cos(t)) * 1.4 : 0;
      blob(g, 1, 0, 8, 3.6, 'rgba(15,18,5,.35)');
      const hose = kind === 1 ? '#6a5236' : kind === 2 ? '#777d85' : kind === 3 ? '#5a4128' : kind === 4 ? '#7a5f3d' : '#4a5130';
      for (const k of [-1, 1]) { const x = k * 1.8; seg(g, [x, -10 + bob], [x + sw * k * .8, -1.2 - (walk ? Math.max(0, Math.cos(t) * k) * 2.4 : 0)], hose, 3.4); blob(g, x + sw * k * .8 + .8, -1 - (walk ? Math.max(0, Math.cos(t) * k) * 2.4 : 0), 2.5, 1.5, '#33210f'); }
      g.save(); g.translate(0, bob);
      const swing = act ? (f < 5 ? -2.1 + f * .12 : [-.9, .5, .15][f - 5]) : 0;
      if (act && kind < 4) g.rotate(f >= 5 ? .14 : -.06);
      const armCol = kind === 2 ? '#8d949c' : kind === 1 ? '#e8dcc0' : kind === 3 ? '#8a6238' : kind === 4 ? '#e3b48c' : '#6f7a40';
      // far arm and what is held behind the body
      if (kind === 5 || tool === 5) {
        const bow = kind === 5 && civ === 0, xbow = kind === 5 && civ === 1, a = act ? -.1 : .5, h = [Math.cos(a) * 9 + 1, -18 + Math.sin(a) * 9], draw = act && f < 5 ? f * 1.9 : 0;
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
      // body
      const body = kind === 2 ? '#a5acb4' : kind === 1 ? '#d6c39a' : T.main;
      g.fillStyle = body; g.beginPath(); g.moveTo(-5, -20); g.quadraticCurveTo(0, -22.5, 5, -20); g.lineTo(5.8, -7.5); g.quadraticCurveTo(0, -5.4, -5.8, -7.5); g.closePath(); g.fill();
      if (kind === 2) { for (let y = -18; y < -7; y += 2.4) for (let x = -4; x < 5; x += 2.2) blob(g, x, y, .6, .6, '#6d747c'); }
      if (kind === 1 || kind === 2) { g.fillStyle = T.main; g.beginPath(); g.moveTo(-3.6, -20.6); g.lineTo(3.6, -20.6); g.lineTo(4, -6.8); g.lineTo(-4, -6.8); g.fill(); }
      if (kind === 2 && !back) { if (civ) fleur(g, 0, -14.6, .3, T.trim); else { seg(g, [0, -18.5], [0, -11], T.trim, 1.4); seg(g, [-2.6, -15.6], [2.6, -15.6], T.trim, 1.4); } }
      if (kind === 3) { g.fillStyle = '#6b4526'; g.fillRect(-5, -20.5, 3, 12); g.fillRect(2.4, -20.5, 3, 12); }
      if (kind === 5) { g.fillStyle = '#6f7a40'; g.fillRect(-5.2, -20.4, 10.4, 5); }
      if (kind === 4) { seg(g, [-4, -20], [4.5, -11], '#6b4526', 1.8); blob(g, 4.8, -9.4, 3, 3.2, '#8a6238'); }
      g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(-5, -20); g.lineTo(-1.6, -21); g.lineTo(-2.2, -6.6); g.lineTo(-5.8, -7.5); g.fill();
      seg(g, [-5, -11.6], [5, -11.6], '#3a2413', 1.8);
      // head
      blob(g, .6, -25.6, 4.1, 4.5, back ? '#5a3a1e' : '#e8bd95');
      if (!back) { blob(g, 2.6, -25.8, .7, .8, '#2a1808'); blob(g, 4.6, -24.8, 1, .8, '#dda57c'); }
      if (kind === 1) { blob(g, .4, -28.4, 6.6, 2.1, '#d9b45c'); g.fillStyle = '#e8c878'; g.beginPath(); g.ellipse(.3, -29, 3.8, 3.4, 0, Math.PI, 0); g.fill(); seg(g, [-3.4, -29], [4, -29], T.main, 1.3); }
      if (kind === 2) { g.fillStyle = '#c3cad0'; g.beginPath(); g.ellipse(.4, -27.2, 4.7, 5.2, 0, Math.PI, 0); g.fill(); blob(g, .4, -27.2, 6.2, 1.5, '#8d949c'); seg(g, [-1.5, -31], [-2.6, -28.4], '#f3f6f8', 1.1); }
      if (kind === 3) { g.fillStyle = '#6b4526'; g.beginPath(); g.ellipse(.4, -27, 4.6, 4.4, 0, Math.PI, 0); g.fill(); if (!back) { g.fillStyle = civ ? '#7a4a20' : '#b0602a'; g.beginPath(); g.ellipse(2, -22.6, 3.4, 3.4, 0, 0, 7); g.fill(); } }
      if (kind === 4) { g.fillStyle = '#5a3a1e'; g.beginPath(); g.ellipse(.2, -27, 4.6, 4.4, 0, Math.PI, 0); g.fill(); seg(g, [-4, -27.4], [4.6, -27.4], T.trim, 1.6); }
      if (kind === 5) { g.fillStyle = T.main; g.beginPath(); g.moveTo(-5.6, -20.4); g.quadraticCurveTo(-7, -32, 1, -31.4); g.quadraticCurveTo(3, -31, 3.4, -28.6); g.quadraticCurveTo(-1, -28, -.6, -21); g.fill(); seg(g, [-5, -9], [-7.6, -21], '#5b3a1e', 3.6); for (const k of [-1, 0, 1]) seg(g, [-7.6 + k, -21], [-8.2 + k * 1.4, -25], '#f4ecd8', 1); }
      if (load) { const c = ['', '#8a5b2b', '#5b3a1e', '#dca820', '#8c3b2e'][load]; if (load === 2) for (let i = 0; i < 3; i++) { seg(g, [-10, -17 - i * 3], [4, -21 - i * 3], c, 3); blob(g, 4, -21 - i * 3, 1.4, 1.5, '#d8b27a'); } else { blob(g, -6.5, -16, 5, 5.6, '#a07b48'); blob(g, -6.5, -20.4, 3.8, 1.8, load === 1 ? '#c23a4a' : c); } }
      // near arm and weapon
      const rest = kind === 1 ? 1.15 + (walk ? Math.sin(t) * .5 : 0) : kind === 2 ? .35 : .7;
      if (kind === 4) { // the sling whirls overhead, then snaps forward
        const up = act && f < 5, h = arm(g, 2, -18, up ? -1.3 : act ? -.2 : 1, 7.6, armCol), a = up ? f * 1.35 : act ? .1 : 1.7, r = act ? 9 : 7;
        const e = [h[0] + Math.cos(a) * r, h[1] + Math.sin(a) * r * (up ? .45 : 1)]; seg(g, h, e, '#d9c08c', 1.1); if (!act || up) blob(g, e[0], e[1], 2, 1.8, '#8b8473');
      }
      else if (kind === 5 || tool === 5) { if (act && f < 5) arm(g, 1, -18, Math.PI - .15, 4 + f, armCol); arm(g, 1.5, -18, act ? -.05 : .55, 8.4, armCol); }
      else {
        const a = act ? swing + .5 : rest, hand = arm(g, 2, -18, a, 7.6, armCol);
        g.save(); g.translate(hand[0], hand[1]);
        g.rotate(act ? swing + 1.1 : kind === 1 ? -.5 : kind === 2 ? -.25 : .35);
        if (kind === 2) { seg(g, [0, 3], [0, -2], '#5b3a1e', 2.2); seg(g, [-3, -2], [3, -2], '#d9b33f', 1.8); poly(g, [[-1.5, -2], [1.5, -2], [1.2, -16], [0, -19], [-1.2, -16]], '#e3e9ed', '#7b848b', .5); seg(g, [0, -3], [0, -15], '#a9b2b8', .6); }
        else if (kind === 3) { seg(g, [0, 8], [0, -14], '#7b5128', 2.2); g.fillStyle = '#d3dade'; g.strokeStyle = '#69737a'; g.lineWidth = .6; g.beginPath(); g.moveTo(0, -14.5); g.quadraticCurveTo(5, -16.5, 8.5, -18); g.quadraticCurveTo(11, -11, 8, -5); g.quadraticCurveTo(5, -8.5, 0, -9.5); g.closePath(); g.fill(); g.stroke(); poly(g, [[0, -14], [-3.4, -12], [0, -10]], '#9aa4ab'); }
        else if (tool) {
          seg(g, [0, 4], [0, -11], '#7b5128', 1.8);
          if (tool === 1) poly(g, [[0, -11.5], [5.5, -13.5], [5.5, -5.5], [0, -8]], '#c9d0d4', '#5e676d', .6);
          if (tool === 2) { g.strokeStyle = '#9aa4ab'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-6, -8); g.quadraticCurveTo(0, -13.5, 6, -8); g.stroke(); }
          if (tool === 3) seg(g, [0, -11], [5, -9.5], '#9aa4ab', 2.6);
          if (tool === 4) { g.fillStyle = '#7e868c'; g.fillRect(-3.6, -13.5, 7.6, 4.4); }
        }
        g.restore();
        if (kind === 3) arm(g, -1, -17.6, a + .25, 6.4, armCol);
        if (kind === 2) { const x = act ? -4 : -5; g.save(); g.translate(x, -14); if (back) g.scale(.8, 1); g.fillStyle = civ ? T.main : '#f8f2e4'; g.beginPath(); g.moveTo(-4.6, -6); g.lineTo(4.6, -6); g.lineTo(4.4, 1); g.quadraticCurveTo(3, 6, 0, 8); g.quadraticCurveTo(-3, 6, -4.4, 1); g.closePath(); g.fill(); g.strokeStyle = civ ? T.trim : '#7c121d'; g.lineWidth = 1.1; g.stroke(); if (civ) fleur(g, 0, .2, .36, T.trim); else { seg(g, [0, -5], [0, 6], T.main, 2); seg(g, [-4, -1.5], [4, -1.5], T.main, 2); } g.restore(); }
      }
      g.restore();
    });
  }

  // ---- animals: facing right ----
  function deer(anim, f) { // 0 graze, 1 run, 3 carcass
    return sprite(`deer${anim}.${f}`, 56, 50, 28, 38, g => {
      if (anim === 3) { blob(g, 0, 0, 13, 5, 'rgba(110,20,16,.3)'); blob(g, 0, -4, 10, 5, '#a8703c'); blob(g, 1, -2.4, 7, 2.6, '#e6cfa6'); seg(g, [8, -5], [14, -3], '#a8703c', 3.4); blob(g, 15, -3, 3, 2.2, '#a8703c'); for (const x of [-7, -3, 4]) seg(g, [x, -2], [x + 5, 2], '#7d4f28', 1.6); return; }
      const t = f / 8 * 6.283, run = anim === 1, s = run ? 5 : 0, y = run ? -Math.abs(Math.sin(t)) * 2.5 : 0, eat = !run && f > 3;
      blob(g, 0, 0, 11, 4, 'rgba(15,18,5,.3)');
      for (const [x, k] of [[-7, 0], [-5, 2], [5, 1], [7, 3]]) seg(g, [x, -10 + y], [x + Math.sin(t + k * 1.5) * s, -.6 + y * .4], k > 1 ? '#7d4f28' : '#9a6535', 1.9);
      blob(g, 0, -13 + y, 10, 5.4, '#b47a42'); blob(g, 0, -10.6 + y, 8, 2.6, '#e6cfa6'); for (const [x, q] of [[-5, -15], [-1, -16], [3, -15], [-3, -13]]) blob(g, x, q + y, .9, .8, '#f0dcb4'); blob(g, -10, -14 + y, 2, 2.6, '#f7efdc');
      const n = eat ? [14, -4] : [12, -23 + y]; seg(g, [7, -14 + y], n, '#b47a42', 4.4); blob(g, n[0] + 2, n[1], 4, 2.7, '#b47a42'); blob(g, n[0] + 5.4, n[1] + .5, 1.2, 1, '#2a1808'); blob(g, n[0] + 1.8, n[1] - .7, .7, .7, '#1a1008');
      for (const k of [0, 3]) { const a = [n[0] - k, n[1] - 2], b = [n[0] - 3 - k, n[1] - 9]; seg(g, a, b, '#d8c49a', 1.3); seg(g, mix(a, b, .55), [b[0] + 5, b[1] + 1], '#d8c49a', 1.1); }
    });
  }
  const goat = f => sprite('goat' + f, 44, 36, 22, 28, g => {
    const t = f / 8 * 6.283; blob(g, 0, 0, 9, 3.4, 'rgba(15,18,5,.35)');
    for (const [x, k] of [[-5, 0], [-3.4, 2], [4, 1], [5.6, 3]]) seg(g, [x, -7], [x + Math.sin(t + k * 1.57) * 2.4, -.4], '#8d8474', 1.8);
    blob(g, 0, -9.4, 7.6, 4.6, '#efe9dc'); blob(g, -1, -7.4, 6, 2.6, '#cfc6b3'); seg(g, [-7, -11], [-9.6, -13.6], '#efe9dc', 2);
    seg(g, [5, -11], [8.4, -15], '#efe9dc', 4); blob(g, 9.6, -15.6, 3.2, 2.4, '#efe9dc'); blob(g, 12, -15, 1, .9, '#b98d80'); blob(g, 9.6, -16.2, .7, .7, '#1a1008');
    seg(g, [10.4, -13.6], [9.8, -10.6], '#cfc6b3', 1.5); g.strokeStyle = '#6d5636'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(8.6, -17.4); g.quadraticCurveTo(7.6, -22, 3.6, -21); g.stroke(); seg(g, [7, -16], [5, -14.4], '#cfc6b3', 1.6);
    seg(g, [3, -13], [3, -6], '#7d3a22', 1.7);
  });
  const millstone = sprite.bind(null, 'stone', 50, 50, 25, 36, g => {
    blob(g, 0, 2, 15, 7.4, '#5d5446'); blob(g, 0, -3, 15, 7.4, '#8d8370'); g.fillStyle = '#8d8370'; g.fillRect(-15, -3, 30, 5); blob(g, 0, -4, 15, 7.2, '#b5aa93'); blob(g, 0, -4, 11, 5, '#d9bd78');
    blob(g, 0, -4, 9, 4, '#8d8370'); blob(g, 0, -9, 9, 4, '#a59b88'); g.fillStyle = '#8d8370'; g.fillRect(-9, -9, 18, 5); blob(g, 0, -9.5, 9, 4, '#c5bba6'); seg(g, [0, -9], [0, -24], '#5b3a1e', 3.4);
  });
  const stump = () => sprite('stump', 24, 18, 12, 12, g => { blob(g, 1, 1, 7, 3.4, 'rgba(20,28,8,.3)'); seg(g, [0, 0], [0, -4], '#523719', 7); blob(g, 0, -5, 3.8, 2.4, '#d8b27a'); blob(g, 0, -5, 1.7, 1, '#a87b45'); });

  // ---- ground ----
  function ground(terrain, N, seed) {
    const q = 8, m = N * q, src = document.createElement('canvas'); src.width = src.height = m;
    const sg = src.getContext('2d'), img = sg.createImageData(m, m), d = img.data;
    const G = 97, lat = new Float32Array(G * G), r = rnd(seed); for (let i = 0; i < lat.length; i++) lat[i] = r();
    const ns = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, L = (a, b) => lat[((b % G + G) % G) * G + ((a % G + G) % G)]; return (L(ix, iy) * (1 - fx) + L(ix + 1, iy) * fx) * (1 - fy) + (L(ix, iy + 1) * (1 - fx) + L(ix + 1, iy + 1) * fx) * fy; };
    const C = [[112, 139, 58], [147, 146, 72], [88, 126, 50], [171, 141, 91], [58, 112, 128], [186, 168, 112]];
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
      let R = 0, Gc = 0, B = 0;
      for (let k = 0; k < 3; k++) { // jittered lookups feather one ground into the next
        const jx = (ns(x * .21 + k * 31, y * .21) - .5) * 1.7, jy = (ns(x * .21, y * .21 + k * 17) - .5) * 1.7;
        const tx = Math.min(N - 1, Math.max(0, x / q + jx | 0)), ty = Math.min(N - 1, Math.max(0, y / q + jy | 0)), c = C[terrain[ty * N + tx]];
        R += c[0]; Gc += c[1]; B += c[2];
      }
      const l = .86 + ns(x * .05, y * .05) * .2 + ns(x * .5, y * .5) * .1, i = (y * m + x) * 4;
      d[i] = R / 3 * l; d[i + 1] = Gc / 3 * l; d[i + 2] = B / 3 * l; d[i + 3] = 255;
    }
    sg.putImageData(img, 0, 0);
    const c = document.createElement('canvas'); c.width = N * 64; c.height = N * 32;
    const g = c.getContext('2d'); g.setTransform(32 / q, 16 / q, -32 / q, 16 / q, N * 32, 0); g.drawImage(src, 0, 0); g.setTransform(1, 0, 0, 1, N * 32, 0);
    g.lineCap = 'round';
    for (let i = 0; i < N * N * 3; i++) {
      const x = r() * N, y = r() * N, t = terrain[(y | 0) * N + (x | 0)], sx = (x - y) * 32, sy = (x + y) * 16, k = r();
      if (t === 4) { if (k < .5) { g.strokeStyle = k < .25 ? 'rgba(190,222,222,.35)' : 'rgba(24,66,86,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx - 9, sy); g.quadraticCurveTo(sx, sy - 3, sx + 9, sy); g.stroke(); } continue; }
      if (t === 5) { if (k < .3) for (let j = -2; j < 3; j++) seg(g, [sx + j * 2, sy], [sx + j * 3, sy - 8 - r() * 5], '#7d8c3c', 1.2); else if (k < .5) blob(g, sx, sy, 2.6, 1.7, '#948b78'); continue; }
      if (t === 3) { blob(g, sx, sy, 1 + r() * 2, .7 + r(), k < .5 ? 'rgba(90,68,36,.45)' : 'rgba(226,203,156,.5)'); continue; }
      if (k < .06) { for (let j = 0; j < 4; j++) blob(g, sx + r() * 12 - 6, sy + r() * 6 - 3, 1.2, 1, ['#f2e9c9', '#e6c445', '#d56a6a', '#f2e9c9'][(i + (j >> 1)) % 4]); continue; }
      if (k < .09) { blob(g, sx, sy, 4, 2.6, '#8b8473'); blob(g, sx - 1, sy - .8, 2.6, 1.4, '#b2aa97'); continue; }
      const col = k < .5 ? 'rgba(62,88,28,.6)' : 'rgba(172,184,92,.55)'; for (let j = -1; j < 2; j++) seg(g, [sx + j * 1.6, sy], [sx + j * 2.8, sy - 3 - r() * 3], col, .9);
    }
    return c;
  }
  return { SS, TEAM, put, person, building, farm, site, scaffold, rubble, tree, gold, bush, deer, goat, millstone, stump, ground, shield, fleur, blob, seg, poly, P, HEIGHT, sprite };
})();
