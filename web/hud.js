// The HUD's materials, drawn in code: limestone, oak, parchment, the carved frieze and the map frame.
'use strict';
const Hud = (() => {
  const make = (w, h, seed, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; let s = seed;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647; draw(c.getContext('2d'), r, w, h); return c;
  };
  const grain = (g, r, w, h, amt) => { const I = g.getImageData(0, 0, w, h), d = I.data; for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; } g.putImageData(I, 0, 0); };
  // Soft stains that wrap round the edges, so the tiles repeat without a seam.
  const stain = (g, r, w, h, n, size, cols) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, R = size * (.4 + r()), c = cols[r() * cols.length | 0]; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R); } } };

  const stone = make(384, 192, 11, (g, r, w, h) => {
    g.fillStyle = '#857b69'; g.fillRect(0, 0, w, h); stain(g, r, w, h, 46, 46, ['rgba(176,164,138,.28)', 'rgba(64,56,44,.24)', 'rgba(116,112,82,.2)']);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4; i++) {
      const x = (i * 96 + (row % 2) * 48) % w, y = row * 48;
      for (const ox of [0, -w]) { const a = x + ox; g.fillStyle = `rgba(${r() < .5 ? '255,240,205' : '30,22,12'},${r() * .07})`; g.fillRect(a, y, 96, 48); g.fillStyle = 'rgba(34,26,16,.62)'; g.fillRect(a, y, 96, 2); g.fillRect(a, y, 2, 48); g.fillStyle = 'rgba(255,243,212,.3)'; g.fillRect(a + 2, y + 2, 94, 1.4); g.fillRect(a + 2, y + 2, 1.4, 46); g.fillStyle = 'rgba(30,22,12,.26)'; g.fillRect(a + 2, y + 46, 94, 2); }
    }
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(40,30,18,.35)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r()); }
    grain(g, r, w, h, 20);
  });
  const oak = make(256, 192, 23, (g, r, w, h) => {
    for (let p = 0; p < 4; p++) {
      const y = p * 48, t = r() * 14; g.fillStyle = `rgb(${66 + t},${41 + t * .7},${23 + t * .5})`; g.fillRect(0, y, w, 48);
      for (let i = 0; i < 26; i++) { const yy = y + 3 + r() * 42, k = 1 + (r() * 3 | 0), a = r() * 2.2, ph = r() * 6; g.strokeStyle = r() < .6 ? `rgba(24,12,4,${.12 + r() * .3})` : `rgba(160,108,62,${.08 + r() * .14})`; g.lineWidth = .6 + r() * 1.2; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, yy + Math.sin(x / w * 6.2832 * k + ph) * a); g.stroke(); }
      g.fillStyle = 'rgba(12,5,1,.75)'; g.fillRect(0, y + 46, w, 2); g.fillStyle = 'rgba(196,142,88,.2)'; g.fillRect(0, y, w, 1);
    }
    grain(g, r, w, h, 10);
  });
  const parch = make(320, 320, 37, (g, r, w, h) => {
    g.fillStyle = '#dcc596'; g.fillRect(0, 0, w, h); stain(g, r, w, h, 40, 70, ['rgba(244,228,186,.4)', 'rgba(160,118,62,.16)', 'rgba(196,158,98,.24)']);
    for (let i = 0; i < 240; i++) { const x = r() * w, y = r() * h, a = r() * 6; g.strokeStyle = `rgba(110,74,32,${r() * .15})`; g.lineWidth = .6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); }
    grain(g, r, w, h, 12);
  });

  const GOLD = ['#5a3a0c', '#b98a2c', '#f3d784', '#c1902f', '#4b2f08'];
  // One bay of the frieze: a pointed arch with a trefoil head, between gilded mouldings.
  const frieze = make(96, 60, 5, (g, r, w, h) => { // drawn at 2x, repeats every 48px
    g.fillStyle = '#6f6655'; g.fillRect(0, 0, w, h);
    const band = (y, t) => GOLD.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, y + i * t / 5, w, t / 5 + .5); });
    for (const x of [0, 48]) {
      g.fillStyle = '#2a2117'; g.beginPath(); g.moveTo(x + 7, 50); g.lineTo(x + 7, 34); g.quadraticCurveTo(x + 8, 20, x + 24, 13); g.quadraticCurveTo(x + 40, 20, x + 41, 34); g.lineTo(x + 41, 50); g.fill();
      g.strokeStyle = '#c7b996'; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = 'rgba(20,14,8,.6)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#a5987d'; g.fillRect(x + 22.5, 34, 3, 16); for (const [a, b] of [[24, 23], [17, 32], [31, 32]]) { g.fillStyle = '#c0b291'; g.beginPath(); g.arc(x + a, b, 5, 0, 7); g.fill(); g.fillStyle = '#2a2117'; g.beginPath(); g.arc(x + a, b, 3, 0, 7); g.fill(); }
      g.fillStyle = '#c7b996'; g.beginPath(); g.arc(x, 20, 4, 0, 7); g.arc(x + 48, 20, 4, 0, 7); g.fill();
    }
    band(0, 10); band(50, 8); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 10, w, 2); g.fillRect(0, 58, w, 2);
    grain(g, r, w, h, 14);
  });

  // The gilded diamond round the map; the map canvas sits on top of its opening.
  function frame(c, mw, mh) {
    const d = 2, W = c.clientWidth, H = c.clientHeight; if (!W) return; c.width = W * d; c.height = H * d; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(d, d); g.translate(W / 2, H / 2);
    const path = k => { g.beginPath(); g.moveTo(0, -mh / 2 - k); g.lineTo(mw / 2 + 2 * k, 0); g.lineTo(0, mh / 2 + k); g.lineTo(-mw / 2 - 2 * k, 0); g.closePath(); };
    const ring = (k, w, col) => { path(k); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    g.lineJoin = 'miter'; g.miterLimit = 8; g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 10; g.shadowOffsetY = 3; path(20); g.fillStyle = '#1d1208'; g.fill(); g.restore();
    path(19); g.fillStyle = g.createPattern(oak, 'repeat'); g.fill();
    const lg = g.createLinearGradient(-mw / 2, -mh / 2, mw / 2, mh / 2); [[0, '#f7e09a'], [.3, '#b98a2c'], [.5, '#f3d784'], [.75, '#9a6d1c'], [1, '#d9ad4c']].forEach(([a, b]) => lg.addColorStop(a, b));
    ring(18, 4.6, '#2a1804'); ring(18, 3, lg); ring(3, 5.4, '#2a1804'); ring(3, 3.4, lg); ring(18.6, .7, 'rgba(255,248,214,.8)'); ring(3.6, .7, 'rgba(255,248,214,.8)');
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 1; i < 9; i++) { const t = i / 9, x = sx * (mw / 2 + 21) * t, y = sy * (mh / 2 + 10.5) * (1 - t); g.fillStyle = '#2a1804'; g.beginPath(); g.arc(x, y + .8, 2.7, 0, 7); g.fill(); g.fillStyle = lg; g.beginPath(); g.arc(x, y, 2.1, 0, 7); g.fill(); }
    path(0); g.fillStyle = '#0f0d0a'; g.fill();
  }

  const S = document.documentElement.style; for (const [k, c] of Object.entries({ stone, oak, parch, frieze })) S.setProperty('--' + k, `url(${c.toDataURL()})`);
  return { frame };
})();
