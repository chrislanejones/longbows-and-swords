// Sprites: people and buildings from rendered sheets, animals and terrain painted on canvases at twice world resolution.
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
  function put(g, s, x, y, bare) {
    if (!s.img) return g.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h);
    if (!bare && !s.bare) put(g, shadow(), x, y);
    if (s.img.ok) g.drawImage(s.img.img, s.x, s.y, s.pw, s.ph, x - s.ox, y - s.oy, s.w, s.h);
  }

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
  // One local atlas per material set. Decode before the first HUD or world sprite is cached.
  const images = {};
  const ready = Promise.all(['trees', 'resources', 'grass'].map(name => {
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

  const files = {};
  function need(name) { // asked for the first time, a sheet starts to load
    let s = files[name]; if (s) return s; s = files[name] = { img: new Image(), ok: false }; s.img.src = 'art/' + name + '.webp'; s.done = s.img.decode().then(() => { s.ok = true; }, () => {}); return s;
  }

  // ---- buildings: rendered from 3D models by tools/figures, one sheet for each side and stage ----
  // stage: 0 a tenth built, 1 half built, 2 finished, 3 a tenth destroyed, 4 half destroyed, 5 burnt out, 6 rubble.
  const NAMES = { 10: 'town', 12: 'mill', 13: 'lumber', 14: 'mine', 16: 'barr', 17: 'range' }, stages = new Map();
  function structure(name, civ, stage) {
    const key = name + '.' + (civ ? 'f' : 'b') + '.' + stage; let f = stages.get(key); if (f) return f;
    const [file, x, y, w, h, ox, oy, sx, sy, sw, sh, sox, soy, fires] = BUILDINGS.at[key], k = BUILDINGS.scale;
    f = { img: need('buildings/' + file), x, y, pw: w, ph: h, w: w / k, h: h / k, ox: ox / k, oy: oy / k, bare: true, stage, fires, shadow: { img: need('buildings/shadows'), x: sx, y: sy, pw: sw, ph: sh, w: sw * 2, h: sh * 2, ox: sox, oy: soy, bare: true } };
    stages.set(key, f); return f;
  }
  // Until its own sheet has arrived a building is shown finished.
  const settled = (name, civ, stage) => { const f = structure(name, civ, stage); return f.img.ok ? f : structure(name, civ, 2); };
  const building = (kind, civ, stage = 2) => settled(NAMES[kind], civ, stage);
  const house = (v, civ, stage = 2) => settled(v === 'tall' ? 'h6' : 'h' + v % 6, civ, stage);
  const farm = stage => settled('farm', 0, stage);
  const HEIGHT = { 15: 4, 18: 0 }; for (const k in NAMES) HEIGHT[k] = structure(NAMES[k], 0, 2).oy;
  const houseTop = (v, civ = 0) => house(v, civ).oy; HEIGHT[18] = houseTop('tall');
  // A flame, or with row 2 a column of smoke, standing on x, y.
  function fire(g, x, y, size, clock, row) { const s = need('fire'); if (s.ok) g.drawImage(s.img, (clock / 62 | 0) % 16 * 100, row * 150, 100, 150, x - size / 2, y - size * 1.44, size, size * 1.5); }

  // A plot marked out with pegs and string.
  const lot = kind => sprite('lot' + kind, 140, 76, 70, 40, g => {
    const h = .9, c = [P(-h, -h), P(h, -h), P(h, h), P(-h, h)]; poly(g, c, kind === 18 ? '#c98f3a40' : '#d9c08c38'); g.setLineDash([4, 3]); poly(g, c, null, '#f4e6bd', 1.2); g.setLineDash([]);
    for (const p of c) { seg(g, p, [p[0], p[1] - 6], '#4a2d16', 2.6); seg(g, [p[0] - .5, p[1] - 1], [p[0] - .5, p[1] - 6], '#c49056', 1); }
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
  // ---- people: rendered from 3D figures by tools/figures, five facings each and mirrored for the rest ----
  const FRAMES = [4, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8], START = {}, figures = new Map();
  for (const [group, anims] of [['base', [0, 1, 14]], ['work', [2, 3, 4, 5, 6, 7, 8]], ['load', [9, 10, 11, 12, 13]]]) { let n = 0; for (const a of anims) { START[a] = [group, n]; n += FRAMES[a] * 5; } }
  const shadow = () => sprite('shadow', 40, 16, 16, 8, g => { shade(g, 5, -.4, 14, 4.6, '#14100a70'); shade(g, 0, 0, 8.5, 3.4, '#100c0880'); });
  function frameOf(name, n, scale) {
    const key = name + n, s = need('people/' + name); let f = figures.get(key); if (f) return f;
    const [x, y, w, h, ox, oy] = PEOPLE.sheets[name].slice(n * 6, n * 6 + 6);
    f = { img: s, x, y, pw: w, ph: h, w: w / scale, h: h / scale, ox: ox / scale, oy: oy / scale }; figures.set(key, f); return f;
  }
  // The French have four of the eight villagers, so that each side needs fewer pictures.
  const setOf = (kind, civ, look) => kind === 1 ? `v${civ ? 4 + look % 4 : look % 6}${civ ? 'f' : 'b'}` : `s${kind}${civ ? 'f' : 'b'}`;
  // look: even numbers are men, odd are women. tool: 1 axe, 2 pick, 3 hoe, 4 hammer, 5 bow, 6 picking berries, 7 butchering.
  // load: 1 grain, 2 wood, 3 gold, 4 berries, 5 meat. anim: 0 idle, 1 walk, 2 act. dir: 0 towards the viewer .. 2 right .. 4 away.
  function person(kind, civ, anim, f, tool, load, dir, look = 0) {
    const set = setOf(kind, civ, look); let a = anim === 2 ? kind === 1 ? 1 + (tool || 1) : 14 : anim === 1 && load ? 8 + load : anim, [group, start] = START[a];
    if (!need('people/' + set + '-' + group).ok) { a = anim === 1 ? 1 : 0; [group, start] = START[a]; }
    return frameOf(set + '-' + group, start + (f % FRAMES[a]) * 5 + dir, PEOPLE.scale);
  }
  const portrait = (kind, civ, look = 0) => frameOf('portraits', PEOPLE.sets.indexOf(setOf(kind, civ, look)), PEOPLE.big);
  const first = ['portraits', ...[0, 1, 2, 3, 4, 5].map(v => `v${v}b-base`), 's3b-base', 's4b-base', 's3f-base'].map(n => 'people/' + n).concat('buildings/b2', 'buildings/f2', 'buildings/shadows', 'buildings/farm', 'fire');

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
  return { ready: Promise.all([ready, ...first.map(n => need(n).done)]), rest: () => { for (const s of ['b0', 'b1', 'b3', 'b4', 'b5', 'b6', 'f0', 'f1', 'f3', 'f4', 'f5', 'f6']) need('buildings/' + s); for (const n in PEOPLE.sheets) need('people/' + n); }, SS, TEAM, put, person, portrait, building, house, houseTop, lot, farm, fire, tree, treeHeight, gold, bush, deer, goat, millstone, stump, ground, shield, fleur, blob, seg, poly, P, HEIGHT, sprite };
})();
